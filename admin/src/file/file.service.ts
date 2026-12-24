import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { MultipartFile } from "@fastify/multipart";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, extname } from "node:path";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { PrismaService } from "../prisma/prisma.service";
import { StorageDriver } from "../prisma/enums";

@Injectable()
export class FileService {
  private readonly s3Client: S3Client;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.s3Client = new S3Client({
      endpoint: this.config.get<string>("storage.s3.endpoint"),
      region: this.config.getOrThrow<string>("storage.s3.region"),
      credentials: {
        accessKeyId: this.config.getOrThrow<string>("storage.s3.accessKey"),
        secretAccessKey: this.config.getOrThrow<string>("storage.s3.secretKey"),
      },
      forcePathStyle: this.config.getOrThrow<boolean>("storage.s3.forcePathStyle"),
    });
  }

  async page(query: PageQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.fileObject.findMany({
        where: { deletedAt: null },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.fileObject.count({ where: { deletedAt: null } }),
    ]);
    return {
      items: items.map((item) => this.serialize(item)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async upload(file: MultipartFile | undefined, ownerId: string) {
    if (!file) {
      throw new BadRequestException("File is required");
    }
    const buffer = await file.toBuffer();
    return this.uploadBuffer(file.filename, file.mimetype, buffer, ownerId);
  }

  async uploadBuffer(filename: string, mimetype: string, buffer: Buffer, ownerId: string) {
    const storage = await this.prisma.storage.findFirst({
      where: { isDefault: true, enabled: true, deletedAt: null },
    });
    if (!storage) {
      throw new BadRequestException("Default storage is not configured");
    }
    const checksum = createHash("sha256").update(buffer).digest("hex");
    const objectName = `${randomUUID()}${extname(filename)}`;
    const stored =
      storage.driver === "S3"
        ? await this.writeS3(objectName, buffer, mimetype)
        : await this.writeLocal(objectName, buffer);
    const created = await this.prisma.fileObject.create({
      data: {
        storageId: storage.id,
        ownerId,
        name: filename,
        path: stored.path,
        mimeType: mimetype,
        size: BigInt(buffer.length),
        checksum,
        publicUrl: stored.publicUrl,
      },
    });
    return this.serialize(created);
  }

  async get(id: string) {
    const file = await this.prisma.fileObject.findFirst({ where: { id, deletedAt: null } });
    if (!file) {
      throw new NotFoundException("File not found");
    }
    return this.serialize(file);
  }

  async readBuffer(id: string) {
    const file = await this.prisma.fileObject.findFirst({
      where: { id, deletedAt: null },
      include: { storage: true },
    });
    if (!file) {
      throw new NotFoundException("附件不存在");
    }

    if (file.storage.driver === StorageDriver.LOCAL) {
      return readFile(file.path);
    }
    if (file.storage.driver === StorageDriver.S3) {
      const response = await this.s3Client.send(
        new GetObjectCommand({
          Bucket: this.config.getOrThrow<string>("storage.s3.bucket"),
          Key: file.path,
        }),
      );
      if (!response.Body) {
        throw new NotFoundException("附件内容不存在");
      }
      return Buffer.from(await response.Body.transformToByteArray());
    }

    throw new BadRequestException("不支持的附件存储类型");
  }

  private async writeLocal(objectName: string, buffer: Buffer) {
    const root = this.config.getOrThrow<string>("storage.localRoot");
    const path = join(root, objectName);
    await mkdir(root, { recursive: true });
    await writeFile(path, buffer);
    return { path, publicUrl: `/${path.replaceAll("\\", "/")}` };
  }

  private async writeS3(objectName: string, buffer: Buffer, contentType: string) {
    const bucket = this.config.getOrThrow<string>("storage.s3.bucket");
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectName,
        Body: buffer,
        ContentType: contentType,
      }),
    );
    const endpoint = this.config.get<string>("storage.s3.publicEndpoint");
    const publicUrl = endpoint ? `${endpoint}/${bucket}/${objectName}` : undefined;
    return { path: objectName, publicUrl };
  }

  private serialize<T extends { size: bigint }>(file: T) {
    return { ...file, size: Number(file.size) };
  }
}
