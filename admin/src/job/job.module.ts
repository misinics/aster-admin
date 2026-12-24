import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { JobController } from "./job.controller";
import { JobProcessor } from "./job.processor";
import { JobService } from "./job.service";

@Module({
  imports: [BullModule.registerQueue({ name: "admin" })],
  controllers: [JobController],
  providers: [JobService, JobProcessor],
})
export class JobModule {}
