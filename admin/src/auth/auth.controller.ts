import { Body, Controller, Get, Header, Patch, Post, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Public } from "../core/decorators/public.decorator";
import { CurrentUser } from "../core/decorators/current-user.decorator";
import type { TracedRequest } from "../core/middleware/trace.middleware";
import type { AuthUser } from "./types/auth-user";
import { AuthService, type AuthRequestContext } from "./auth.service";
import { PasswordResetService } from "./password-reset.service";
import {
  ChangePasswordDto,
  ConfirmPasswordResetDto,
  LoginDto,
  RefreshTokenDto,
  RequestPasswordResetDto,
  UpdateProfileDto,
} from "./dto/auth.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Public()
  @Header("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate")
  @Header("Pragma", "no-cache")
  @Header("Expires", "0")
  @Get("captcha")
  captcha() {
    return this.authService.captchaImage();
  }

  @Public()
  @Post("login")
  login(@Body() dto: LoginDto, @Req() request: TracedRequest) {
    return this.authService.login(dto, this.requestContext(request));
  }

  @Public()
  @Post("refresh")
  refresh(@Body() dto: RefreshTokenDto, @Req() request: TracedRequest) {
    return this.authService.refresh(dto.refreshToken, this.requestContext(request));
  }

  @Public()
  @Post("password-reset/request")
  requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.passwordReset.requestReset(dto.email);
  }

  @Public()
  @Post("password-reset/confirm")
  confirmPasswordReset(@Body() dto: ConfirmPasswordResetDto) {
    return this.passwordReset.confirmReset(dto.email, dto.code, dto.newPassword);
  }

  @ApiBearerAuth()
  @Post("logout")
  logout(@CurrentUser() user: AuthUser, @Req() request: TracedRequest) {
    return this.authService.logout(user, this.requestContext(request));
  }

  @ApiBearerAuth()
  @Post("logout-all")
  logoutAll(@CurrentUser() user: AuthUser, @Req() request: TracedRequest) {
    return this.authService.logoutAll(user, this.requestContext(request));
  }

  @ApiBearerAuth()
  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user.id);
  }

  @ApiBearerAuth()
  @Patch("profile")
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(user.id, dto);
  }

  @ApiBearerAuth()
  @Patch("password")
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user, dto);
  }

  @ApiBearerAuth()
  @Get("routes")
  routes(@CurrentUser() user: AuthUser) {
    return this.authService.routes(user.id);
  }

  private requestContext(request: TracedRequest): AuthRequestContext {
    const userAgent = request.headers["user-agent"];
    return {
      ip: request.ip,
      userAgent: Array.isArray(userAgent) ? userAgent.join(" ") : userAgent,
      traceId: request.id,
      path: request.url.split("?")[0],
      method: request.method,
      startedAt: request.startedAt,
    };
  }
}
