import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { createHash, randomUUID } from "node:crypto";
import type { StringValue } from "ms";
import { PrismaService } from "../prisma/prisma.service";
import { MenuType } from "../prisma/enums";
import type { ChangePasswordDto, LoginDto, UpdateProfileDto } from "./dto/auth.dto";
import type { AuthUser } from "./types/auth-user";
import { AccountSecurityService } from "./account-security.service";
import { CaptchaService } from "./captcha.service";

interface JwtPayload {
  sub: string;
  username: string;
  sid?: string;
  jti?: string;
}

interface DecodedRefreshToken {
  exp?: number;
}

export interface AuthRequestContext {
  ip?: string;
  userAgent?: string;
  traceId?: string;
  path?: string;
  method?: string;
  startedAt?: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly captcha: CaptchaService,
    private readonly accountSecurity: AccountSecurityService,
  ) {}

  captchaImage() {
    return this.captcha.create();
  }

  async login(dto: LoginDto, context: AuthRequestContext = {}) {
    try {
      await this.captcha.verify(dto.captchaId, dto.captchaCode);
    } catch (error) {
      await this.writeLoginLog({
        context,
        username: dto.phone,
        statusCode: this.statusFromError(error, 400),
        action: "captcha_error",
        message: error instanceof Error ? error.message : "验证码校验失败",
        request: this.loginLogRequest(dto),
      });
      throw error;
    }

    const user = await this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        phone: dto.phone,
      },
    });
    if (!user) {
      await this.writeLoginLog({
        context,
        username: dto.phone,
        statusCode: 401,
        action: "login_failed",
        message: "手机号或密码错误",
        request: this.loginLogRequest(dto),
      });
      throw new UnauthorizedException("手机号或密码错误");
    }

    try {
      this.accountSecurity.ensureNotLocked(user);
    } catch (error) {
      await this.writeLoginLog({
        context,
        username: dto.phone,
        userId: user.id,
        statusCode: 401,
        action: "login_locked",
        message: error instanceof Error ? error.message : "账号已锁定",
        request: this.loginLogRequest(dto),
      });
      throw error;
    }

    if (!(await bcrypt.compare(dto.password, user.passwordHash))) {
      const failure = await this.accountSecurity.recordLoginFailure(user);
      await this.writeLoginLog({
        context,
        username: dto.phone,
        userId: user.id,
        statusCode: 401,
        action: failure.lockedUntil ? "login_locked_by_failures" : "login_failed",
        message: failure.lockedUntil
          ? `密码错误，账号已锁定至 ${failure.lockedUntil.toISOString()}`
          : `手机号或密码错误，当前连续失败 ${failure.loginFailedCount} 次`,
        request: this.loginLogRequest(dto),
      });
      throw new UnauthorizedException("手机号或密码错误");
    }

    if (user.status !== "ACTIVE") {
      await this.writeLoginLog({
        context,
        username: dto.phone,
        userId: user.id,
        statusCode: 403,
        action: "login_disabled",
        message: "账号已停用",
        request: this.loginLogRequest(dto),
      });
      throw new ForbiddenException("账号已停用");
    }

    await this.accountSecurity.resetLoginFailures(user.id);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser = await this.buildAuthUser(user.id);
    const refreshToken = await this.signRefreshToken(authUser);
    const session = await this.storeRefreshToken(user.id, refreshToken, context);
    const sessionUser = { ...authUser, sessionId: session.id };

    await this.writeLoginLog({
      context,
      username: user.username,
      userId: user.id,
      statusCode: 200,
      action: "login_success",
      message: "登录成功",
      request: this.loginLogRequest(dto),
    });

    return {
      accessToken: await this.signAccessToken(sessionUser),
      refreshToken,
      user: sessionUser,
    };
  }

  async refresh(refreshToken: string, context: AuthRequestContext = {}) {
    const refreshSecret = this.config.getOrThrow<string>("jwt.refreshSecret");
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException("Refresh token is invalid");
    }
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= new Date() ||
      storedToken.userId !== payload.sub
    ) {
      throw new UnauthorizedException("Refresh token is invalid");
    }

    const authUser = await this.buildAuthUser(payload.sub, storedToken.id);
    const nextRefreshToken = await this.signRefreshToken(authUser);
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        tokenHash: this.hashToken(nextRefreshToken),
        expiresAt: this.refreshTokenExpiresAt(nextRefreshToken),
        lastUsedAt: new Date(),
        ip: context.ip ?? storedToken.ip,
        userAgent: context.userAgent ?? storedToken.userAgent,
      },
    });

    return {
      accessToken: await this.signAccessToken(authUser),
      refreshToken: nextRefreshToken,
    };
  }

  async logout(user: AuthUser, context: AuthRequestContext = {}) {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: {
        id: user.sessionId,
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: "logout",
        lastUsedAt: new Date(),
      },
    });
    await this.writeLoginLog({
      context,
      username: user.username,
      userId: user.id,
      statusCode: 200,
      action: "logout",
      message: "Logout success",
    });
    return { userId: user.id, sessionId: user.sessionId, revoked: count };
  }

  async logoutAll(user: AuthUser, context: AuthRequestContext = {}) {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: "logout_all",
        lastUsedAt: new Date(),
      },
    });
    await this.writeLoginLog({
      context,
      username: user.username,
      userId: user.id,
      statusCode: 200,
      action: "logout_all",
      message: "Logout all sessions",
    });
    return { userId: user.id, revoked: count };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { dept: true, userRoles: { include: { role: true } } },
    });
    if (!user || user.deletedAt) {
      throw new UnauthorizedException("User not found");
    }
    const authUser = await this.buildAuthUser(userId);
    const { passwordHash, ...safeUser } = user;
    void passwordHash;
    return {
      ...safeUser,
      roles: authUser.roles,
      permissions: authUser.permissions,
    };
  }

  updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        nickname: dto.nickname?.trim(),
        username: dto.phone?.trim(),
        phone: dto.phone?.trim(),
        avatar: this.nullable(dto.avatar),
      },
      select: this.safeUserSelect(),
    });
  }

  async changePassword(user: AuthUser, dto: ChangePasswordDto) {
    await this.accountSecurity.validatePassword(dto.newPassword);
    const account = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!account || account.deletedAt) {
      throw new UnauthorizedException("User not found");
    }
    const passwordMatched = await bcrypt.compare(dto.oldPassword, account.passwordHash);
    if (!passwordMatched) {
      throw new BadRequestException("Old password is incorrect");
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.newPassword, 12),
        passwordResetAt: new Date(),
      },
    });
    const { count } = await this.prisma.refreshToken.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
        id: user.sessionId ? { not: user.sessionId } : undefined,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: "password_changed",
        lastUsedAt: new Date(),
      },
    });
    return { userId: user.id, revokedOtherSessions: count };
  }

  async routes(userId: string) {
    const authUser = await this.buildAuthUser(userId);
    const where = authUser.roles.includes("super_admin")
      ? {
          deletedAt: null,
          hidden: false,
          type: { in: [MenuType.DIRECTORY, MenuType.MENU, MenuType.LINK] },
        }
      : {
          deletedAt: null,
          hidden: false,
          type: { in: [MenuType.DIRECTORY, MenuType.MENU, MenuType.LINK] },
          roleMenus: { some: { role: { userRoles: { some: { userId } } } } },
        };
    const menus = await this.prisma.menu.findMany({
      where,
      orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    });
    return this.toTree(menus);
  }

  async buildAuthUser(userId: string, sessionId?: string): Promise<AuthUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: "ACTIVE" },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                roleMenus: { include: { menu: true } },
              },
            },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException("Invalid token user");
    }
    const roles = user.userRoles.filter(({ role }) => !role.deletedAt).map(({ role }) => role.code);
    const permissions = new Set<string>();
    for (const userRole of user.userRoles) {
      for (const roleMenu of userRole.role.roleMenus) {
        if (roleMenu.menu.permission && !roleMenu.menu.deletedAt) {
          permissions.add(roleMenu.menu.permission);
        }
      }
    }
    return {
      id: user.id,
      username: user.username,
      sessionId,
      roles,
      permissions: [...permissions],
    };
  }

  async verifyAccessToken(token: string): Promise<AuthUser> {
    const accessSecret = this.config.getOrThrow<string>("jwt.accessSecret");
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret: accessSecret,
      });
    } catch {
      throw new UnauthorizedException("Access token is invalid or expired");
    }
    if (!payload.sid) {
      throw new UnauthorizedException("Session is invalid");
    }

    const session = await this.prisma.refreshToken.findUnique({
      where: { id: payload.sid },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException("Session is invalid");
    }

    await this.prisma.refreshToken.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date() },
    });

    return this.buildAuthUser(payload.sub, session.id);
  }

  private signAccessToken(user: AuthUser) {
    if (!user.sessionId) {
      throw new UnauthorizedException("Session is invalid");
    }
    return this.jwt.signAsync(
      { sub: user.id, username: user.username, sid: user.sessionId },
      {
        secret: this.config.getOrThrow<string>("jwt.accessSecret"),
        expiresIn: this.config.getOrThrow<StringValue>("jwt.accessExpiresIn"),
      },
    );
  }

  private signRefreshToken(user: AuthUser) {
    return this.jwt.signAsync(
      { sub: user.id, username: user.username, jti: randomUUID() },
      {
        secret: this.config.getOrThrow<string>("jwt.refreshSecret"),
        expiresIn: this.config.getOrThrow<StringValue>("jwt.refreshExpiresIn"),
      },
    );
  }

  private async storeRefreshToken(userId: string, token: string, context: AuthRequestContext) {
    return this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        expiresAt: this.refreshTokenExpiresAt(token),
        ip: context.ip,
        userAgent: context.userAgent,
        loginAt: new Date(),
        lastUsedAt: new Date(),
      },
    });
  }

  private refreshTokenExpiresAt(token: string) {
    const decoded = this.jwt.decode<DecodedRefreshToken>(token);
    const exp = decoded?.exp;
    return typeof exp === "number"
      ? new Date(exp * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }

  private async writeLoginLog(input: {
    context?: AuthRequestContext;
    username?: string;
    userId?: string;
    statusCode: number;
    action: string;
    message: string;
    request?: Prisma.InputJsonValue;
    response?: Prisma.InputJsonValue;
  }) {
    try {
      await this.prisma.log.create({
        data: {
          type: "LOGIN",
          module: "auth",
          action: input.action,
          method: input.context?.method,
          path: input.context?.path,
          ip: input.context?.ip,
          userAgent: input.context?.userAgent,
          statusCode: input.statusCode,
          durationMs: input.context?.startedAt ? Date.now() - input.context.startedAt : undefined,
          message: input.username ? `${input.message}: ${input.username}` : input.message,
          request: input.request,
          response: input.response,
          userId: input.userId,
          traceId: input.context?.traceId,
        },
      });
    } catch {
      return;
    }
  }

  private statusFromError(error: unknown, fallback: number) {
    if (
      typeof error === "object" &&
      error &&
      "status" in error &&
      typeof error.status === "number"
    ) {
      return error.status;
    }
    return fallback;
  }

  private loginLogRequest(dto: LoginDto): Prisma.InputJsonObject {
    return {
      phone: dto.phone,
      captchaId: dto.captchaId,
    };
  }

  private safeUserSelect() {
    return {
      id: true,
      username: true,
      nickname: true,
      email: true,
      phone: true,
      avatar: true,
      status: true,
      deptId: true,
      createdAt: true,
      updatedAt: true,
    } satisfies Prisma.UserSelect;
  }

  private nullable(value: string | undefined) {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }

  private toTree<T extends { id: string; parentId: string | null }>(items: T[]) {
    const map = new Map<string, T & { children: T[] }>();
    for (const item of items) {
      map.set(item.id, { ...item, children: [] });
    }
    const roots: Array<T & { children: T[] }> = [];
    for (const item of map.values()) {
      if (item.parentId && map.has(item.parentId)) {
        map.get(item.parentId)?.children.push(item);
      } else {
        roots.push(item);
      }
    }
    return roots;
  }
}
