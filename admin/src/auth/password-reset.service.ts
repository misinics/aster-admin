import { BadRequestException, Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import * as bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AccountSecurityService } from "./account-security.service";
import { MailService } from "./mail.service";

const RESET_CODE_TTL_SECONDS = 10 * 60;
const RESET_REQUEST_COOLDOWN_SECONDS = 60;
const RESET_MAX_VERIFY_ATTEMPTS = 5;

@Injectable()
export class PasswordResetService implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly accountSecurity: AccountSecurityService,
  ) {
    this.redis = new Redis({
      host: this.config.getOrThrow<string>("redis.host"),
      port: this.config.getOrThrow<number>("redis.port"),
      password: this.config.get<string>("redis.password") || undefined,
      db: this.config.getOrThrow<number>("redis.db"),
      keyPrefix: "admin:",
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });
  }

  async requestReset(email: string) {
    const normalized = email.trim().toLowerCase();
    const cooldownKey = `pwd-reset:cooldown:${normalized}`;
    const cooldownAcquired = await this.redis.set(
      cooldownKey,
      "1",
      "EX",
      RESET_REQUEST_COOLDOWN_SECONDS,
      "NX",
    );
    if (!cooldownAcquired) {
      throw new BadRequestException("发送过于频繁，请稍后再试");
    }

    const user = await this.prisma.user.findFirst({
      where: { email: { equals: normalized, mode: "insensitive" }, deletedAt: null },
      select: { id: true, email: true, status: true },
    });

    // 无论邮箱是否存在都返回成功提示，避免枚举账户；仅对存在且启用的账户真正发信
    if (user && user.status === "ACTIVE" && user.email) {
      const code = String(randomInt(100000, 1000000));
      await this.redis.del(this.attemptKey(normalized));
      await this.redis.set(
        this.codeKey(normalized),
        JSON.stringify({ code, userId: user.id }),
        "EX",
        RESET_CODE_TTL_SECONDS,
      );
      await this.mail.sendPasswordResetCode(user.email, code, RESET_CODE_TTL_SECONDS / 60);
    }

    return { message: "若该邮箱已注册，验证码已发送，请查收邮件" };
  }

  async confirmReset(email: string, code: string, newPassword: string) {
    const normalized = email.trim().toLowerCase();
    const key = this.codeKey(normalized);
    const raw = await this.redis.get(key);
    if (!raw) {
      throw new BadRequestException("验证码已过期，请重新获取");
    }

    const payload = JSON.parse(raw) as { code: string; userId: string };
    if (payload.code !== code.trim()) {
      const attempts = await this.redis.incr(this.attemptKey(normalized));
      if (attempts === 1) {
        const ttl = await this.redis.ttl(key);
        await this.redis.expire(this.attemptKey(normalized), Math.max(ttl, 1));
      }
      if (attempts >= RESET_MAX_VERIFY_ATTEMPTS) {
        await this.redis.del(key);
        await this.redis.del(this.attemptKey(normalized));
        throw new BadRequestException("验证码错误次数过多，请重新获取");
      }
      throw new BadRequestException("验证码错误，请重新输入");
    }

    await this.accountSecurity.validatePassword(newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: payload.userId },
        data: {
          passwordHash: await bcrypt.hash(newPassword, 12),
          passwordResetAt: new Date(),
          loginFailedCount: 0,
          lockedUntil: null,
        },
      });
      await tx.refreshToken.updateMany({
        where: { userId: payload.userId, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedReason: "password_reset_by_email",
          lastUsedAt: new Date(),
        },
      });
    });
    await this.redis.del(key);
    await this.redis.del(this.attemptKey(normalized));

    return { message: "密码重置成功，请使用新密码登录" };
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }

  private codeKey(email: string) {
    return `pwd-reset:code:${email}`;
  }

  private attemptKey(email: string) {
    return `pwd-reset:attempts:${email}`;
  }
}
