import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ANY_PERMISSIONS_KEY, PERMISSIONS_KEY } from "../../core/decorators/permissions.decorator";
import { IS_PUBLIC_KEY } from "../../core/decorators/public.decorator";
import type { AuthUser } from "../types/auth-user";

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const anyRequired = this.reflector.getAllAndOverride<string[]>(ANY_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length && !anyRequired?.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (user?.roles.includes("super_admin")) {
      return true;
    }
    const hasPermission =
      (!required?.length ||
        required.every((permission) => user?.permissions.includes(permission))) &&
      (!anyRequired?.length ||
        anyRequired.some((permission) => user?.permissions.includes(permission)));
    if (!hasPermission) {
      throw new ForbiddenException("没有操作权限");
    }
    return true;
  }
}
