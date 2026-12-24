import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomUUID } from "node:crypto";
import type { StringValue } from "ms";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthRequestContext } from "../auth/auth.service";
import type { MiniAppLoginDto } from "./dto/miniapp-auth.dto";
import type { MiniAppAuthUser } from "./types/miniapp-auth-user";

interface MiniAppJwtPayload {
  sub: string;
  openId: string;
  typ: "miniapp";
  sid?: string;
  jti?: string;
}

interface DecodedRefreshToken {
  exp?: number;
}

interface Code2SessionResponse {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class MiniAppAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: MiniAppLoginDto, context: AuthRequestContext = {}) {
    const session = await this.code2Session(dto.code);
    if (!session.openid) {
      throw new UnauthorizedException("Miniapp login failed");
    }

    const user = await this.prisma.miniAppUser.upsert({
      where: { openId: session.openid },
      update: {
        unionId: session.unionid,
        nickname: this.nullable(dto.nickname),
        avatar: this.nullable(dto.avatar),
        lastLoginAt: new Date(),
      },
      create: {
        openId: session.openid,
        unionId: session.unionid,
        nickname: this.nullable(dto.nickname),
        avatar: this.nullable(dto.avatar),
        lastLoginAt: new Date(),
      },
    });

    if (user.deletedAt || user.status !== "ACTIVE") {
      throw new ForbiddenException("Miniapp user is disabled");
    }

    const authUser = this.toAuthUser(user);
    const refreshToken = await this.signRefreshToken(authUser);
    const refreshSession = await this.storeRefreshToken(user.id, refreshToken, context);
    const sessionUser = { ...authUser, sessionId: refreshSession.id };

    return {
      accessToken: await this.signAccessToken(sessionUser),
      refreshToken,
      user: this.safeUser(user),
    };
  }

  async refresh(refreshToken: string, context: AuthRequestContext = {}) {
    const payload = await this.jwt.verifyAsync<MiniAppJwtPayload>(refreshToken, {
      secret: this.config.getOrThrow<string>("jwt.refreshSecret"),
    });
    if (payload.typ !== "miniapp") {
      throw new UnauthorizedException("Miniapp refresh token is invalid");
    }

    const storedToken = await this.prisma.miniAppRefreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= new Date() ||
      storedToken.miniAppUserId !== payload.sub
    ) {
      throw new UnauthorizedException("Miniapp refresh token is invalid");
    }

    const authUser = await this.buildAuthUser(payload.sub, storedToken.id);
    const nextRefreshToken = await this.signRefreshToken(authUser);
    await this.prisma.miniAppRefreshToken.update({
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

  async logout(user: MiniAppAuthUser) {
    const { count } = await this.prisma.miniAppRefreshToken.updateMany({
      where: {
        id: user.sessionId,
        miniAppUserId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: "logout",
        lastUsedAt: new Date(),
      },
    });
    return { userId: user.id, sessionId: user.sessionId, revoked: count };
  }

  async me(user: MiniAppAuthUser) {
    const account = await this.prisma.miniAppUser.findFirst({
      where: { id: user.id, deletedAt: null },
    });
    if (!account) {
      throw new UnauthorizedException("Miniapp user not found");
    }
    return this.safeUser(account);
  }

  async verifyAccessToken(token: string): Promise<MiniAppAuthUser> {
    const payload = await this.jwt.verifyAsync<MiniAppJwtPayload>(token, {
      secret: this.config.getOrThrow<string>("jwt.accessSecret"),
    });
    if (payload.typ !== "miniapp" || !payload.sid) {
      throw new UnauthorizedException("Miniapp session is invalid");
    }

    const session = await this.prisma.miniAppRefreshToken.findUnique({
      where: { id: payload.sid },
    });
    if (
      !session ||
      session.miniAppUserId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException("Miniapp session is invalid");
    }

    await this.prisma.miniAppRefreshToken.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date() },
    });

    return this.buildAuthUser(payload.sub, session.id);
  }

  private async code2Session(code: string) {
    const appId = this.config.get<string>("wechat.miniapp.appId");
    const appSecret = this.config.get<string>("wechat.miniapp.appSecret");
    if (!appId || !appSecret) {
      throw new ServiceUnavailableException("Wechat miniapp is not configured");
    }

    const url = new URL("https://api.weixin.qq.com/sns/jscode2session");
    url.searchParams.set("appid", appId);
    url.searchParams.set("secret", appSecret);
    url.searchParams.set("js_code", code);
    url.searchParams.set("grant_type", "authorization_code");

    const response = await fetch(url);
    if (!response.ok) {
      throw new ServiceUnavailableException("Wechat miniapp login service unavailable");
    }
    const data = (await response.json()) as Code2SessionResponse;
    if (data.errcode && data.errcode !== 0) {
      throw new BadRequestException(data.errmsg || "Wechat miniapp code is invalid");
    }
    return data;
  }

  private async buildAuthUser(userId: string, sessionId?: string): Promise<MiniAppAuthUser> {
    const user = await this.prisma.miniAppUser.findFirst({
      where: { id: userId, deletedAt: null, status: "ACTIVE" },
    });
    if (!user) {
      throw new UnauthorizedException("Miniapp token user is invalid");
    }
    return this.toAuthUser(user, sessionId);
  }

  private toAuthUser(
    user: { id: string; openId: string; unionId?: string | null },
    sessionId?: string,
  ): MiniAppAuthUser {
    return {
      id: user.id,
      openId: user.openId,
      unionId: user.unionId,
      sessionId,
    };
  }

  private safeUser(user: {
    id: string;
    openId: string;
    unionId?: string | null;
    nickname?: string | null;
    avatar?: string | null;
    phone?: string | null;
    status: string;
    lastLoginAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      openId: user.openId,
      unionId: user.unionId,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private signAccessToken(user: MiniAppAuthUser) {
    if (!user.sessionId) {
      throw new UnauthorizedException("Miniapp session is invalid");
    }
    return this.jwt.signAsync(
      { sub: user.id, openId: user.openId, sid: user.sessionId, typ: "miniapp" },
      {
        secret: this.config.getOrThrow<string>("jwt.accessSecret"),
        expiresIn: this.config.getOrThrow<StringValue>("jwt.accessExpiresIn"),
      },
    );
  }

  private signRefreshToken(user: MiniAppAuthUser) {
    return this.jwt.signAsync(
      { sub: user.id, openId: user.openId, typ: "miniapp", jti: randomUUID() },
      {
        secret: this.config.getOrThrow<string>("jwt.refreshSecret"),
        expiresIn: this.config.getOrThrow<StringValue>("jwt.refreshExpiresIn"),
      },
    );
  }

  private async storeRefreshToken(
    miniAppUserId: string,
    token: string,
    context: AuthRequestContext,
  ) {
    return this.prisma.miniAppRefreshToken.create({
      data: {
        miniAppUserId,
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

  private nullable(value: string | undefined) {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
}
