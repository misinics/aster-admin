import { Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { HealthController } from "./health.controller";
import { TraceService } from "./trace/trace.service";
import { AuditLogInterceptor } from "./interceptors/audit-log.interceptor";

@Module({
  controllers: [HealthController],
  providers: [TraceService, { provide: APP_INTERCEPTOR, useClass: AuditLogInterceptor }],
  exports: [TraceService],
})
export class CoreModule {}
