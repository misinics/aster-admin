import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import type { MiniAppAuthUser } from "../types/miniapp-auth-user";

export const CurrentMiniAppUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): MiniAppAuthUser | undefined => {
    const request = ctx.switchToHttp().getRequest<{ miniappUser?: MiniAppAuthUser }>();
    return request.miniappUser;
  },
);
