import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { JobStatus } from "../prisma/enums";
import { PrismaService } from "../prisma/prisma.service";

@Processor("admin")
export class JobProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ recordId: string; payload: Record<string, unknown> }>) {
    await this.prisma.jobRecord.update({
      where: { id: job.data.recordId },
      data: { status: JobStatus.ACTIVE, attempts: job.attemptsMade + 1 },
    });
    try {
      await this.prisma.jobRecord.update({
        where: { id: job.data.recordId },
        data: { status: JobStatus.COMPLETED, finishedAt: new Date() },
      });
      return { ok: true };
    } catch (error) {
      await this.prisma.jobRecord.update({
        where: { id: job.data.recordId },
        data: {
          status: JobStatus.FAILED,
          lastError: error instanceof Error ? error.message : String(error),
        },
      });
      throw error;
    }
  }
}
