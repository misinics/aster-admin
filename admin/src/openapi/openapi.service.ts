import { Injectable } from "@nestjs/common";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateClientAppDto, UpdateClientAppDto } from "./dto/client-app.dto";

@Injectable()
export class OpenApiService {
  constructor(private readonly prisma: PrismaService) {}

  async page(query: PageQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.clientApp.findMany({
        where: { deletedAt: null },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.clientApp.count({ where: { deletedAt: null } }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async create(dto: CreateClientAppDto) {
    const secret = randomBytes(32).toString("hex");
    const app = await this.prisma.clientApp.create({
      data: {
        ...dto,
        accessKey: `ak_${randomUUID().replaceAll("-", "")}`,
        secretHash: this.hash(secret),
      },
    });
    return { ...app, secret };
  }

  update(id: string, dto: UpdateClientAppDto) {
    return this.prisma.clientApp.update({ where: { id }, data: dto });
  }

  async resetSecret(id: string) {
    const secret = randomBytes(32).toString("hex");
    const app = await this.prisma.clientApp.update({
      where: { id },
      data: { secretHash: this.hash(secret) },
    });
    return { ...app, secret };
  }

  verifySignature(accessKey: string, secret: string) {
    return this.prisma.clientApp.findFirst({
      where: { accessKey, secretHash: this.hash(secret), enabled: true, deletedAt: null },
    });
  }

  private hash(value: string) {
    return createHash("sha256").update(value).digest("hex");
  }
}
