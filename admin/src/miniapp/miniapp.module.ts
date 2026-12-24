import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { MiniAppJwtAuthGuard } from "./guards/miniapp-jwt-auth.guard";
import { MiniAppAuthController } from "./miniapp-auth.controller";
import { MiniAppAuthService } from "./miniapp-auth.service";

@Module({
  imports: [JwtModule.register({})],
  controllers: [MiniAppAuthController],
  providers: [MiniAppAuthService, MiniAppJwtAuthGuard],
  exports: [MiniAppAuthService],
})
export class MiniAppModule {}
