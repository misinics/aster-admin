import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AccountSecurityService } from "./account-security.service";
import { CaptchaService } from "./captcha.service";
import { MailService } from "./mail.service";
import { PasswordResetService } from "./password-reset.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { PermissionGuard } from "./guards/permission.guard";

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    AccountSecurityService,
    CaptchaService,
    MailService,
    PasswordResetService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
  exports: [AuthService, AccountSecurityService],
})
export class AuthModule {}
