import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DataScopeService } from "./data-scope.service";
import { SystemController } from "./system.controller";
import { SystemService } from "./system.service";

@Module({
  imports: [AuthModule],
  controllers: [SystemController],
  providers: [SystemService, DataScopeService],
  exports: [SystemService, DataScopeService],
})
export class SystemModule {}
