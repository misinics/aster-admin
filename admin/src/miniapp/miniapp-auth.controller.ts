import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Public } from "../core/decorators/public.decorator";
import type { TracedRequest } from "../core/middleware/trace.middleware";
import type { AuthRequestContext } from "../auth/auth.service";
import { CurrentMiniAppUser } from "./decorators/current-miniapp-user.decorator";
import { MiniAppLoginDto, MiniAppRefreshTokenDto } from "./dto/miniapp-auth.dto";
import { MiniAppJwtAuthGuard } from "./guards/miniapp-jwt-auth.guard";
import { MiniAppAuthService } from "./miniapp-auth.service";
import type { MiniAppAuthUser } from "./types/miniapp-auth-user";

@Public()
@ApiTags("miniapp-auth")
@Controller("miniapp/auth")
export class MiniAppAuthController {
  constructor(private readonly miniappAuth: MiniAppAuthService) {}

  @Post("login")
  login(@Body() dto: MiniAppLoginDto, @Req() request: TracedRequest) {
    return this.miniappAuth.login(dto, this.requestContext(request));
  }

  @Post("refresh")
  refresh(@Body() dto: MiniAppRefreshTokenDto, @Req() request: TracedRequest) {
    return this.miniappAuth.refresh(dto.refreshToken, this.requestContext(request));
  }

  @ApiBearerAuth()
  @UseGuards(MiniAppJwtAuthGuard)
  @Post("logout")
  logout(@CurrentMiniAppUser() user: MiniAppAuthUser) {
    return this.miniappAuth.logout(user);
  }

  @ApiBearerAuth()
  @UseGuards(MiniAppJwtAuthGuard)
  @Get("me")
  me(@CurrentMiniAppUser() user: MiniAppAuthUser) {
    return this.miniappAuth.me(user);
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
