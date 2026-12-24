import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { MiniAppAuthService } from "../miniapp-auth.service";
import type { MiniAppAuthUser } from "../types/miniapp-auth-user";

@Injectable()
export class MiniAppJwtAuthGuard implements CanActivate {
  constructor(private readonly miniappAuth: MiniAppAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      miniappUser?: MiniAppAuthUser;
    }>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
    if (!token) {
      throw new UnauthorizedException("Missing miniapp bearer token");
    }
    request.miniappUser = await this.miniappAuth.verifyAccessToken(token);
    return true;
  }
}
