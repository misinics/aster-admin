import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Queue } from "bullmq";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { JobStatus } from "../prisma/enums";
import { PrismaService } from "../prisma/prisma.service";
import type { EnqueueJobDto } from "./dto/job.dto";

@Injectable()
export class JobService {
  constructor(
    @InjectQueue("admin") private readonly queue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  async page(query: PageQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.jobRecord.findMany({
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.jobRecord.count(),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async enqueue(dto: EnqueueJobDto) {
    const record = await this.prisma.jobRecord.create({
      data: {
        queue: "admin",
        name: dto.name,
        payload: dto.payload as Prisma.InputJsonObject,
        status: dto.delayMs ? JobStatus.DELAYED : JobStatus.WAITING,
        runAt: dto.delayMs ? new Date(Date.now() + dto.delayMs) : new Date(),
      },
    });
    const job = await this.queue.add(
      dto.name,
      { recordId: record.id, payload: dto.payload },
      {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        delay: dto.delayMs ?? 0,
      },
    );
    return this.prisma.jobRecord.update({
      where: { id: record.id },
      data: { bullJobId: job.id },
    });
  }
}
