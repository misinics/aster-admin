import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export interface AccountSecurityPolicy {
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSymbol: boolean;
  loginMaxFailures: number;
  loginLockMinutes: number;
  failureWindowMinutes: number;
}

const DEFAULT_POLICY: AccountSecurityPolicy = {
  passwordMinLength: 8,
  passwordRequireUppercase: true,
  passwordRequireLowercase: true,
  passwordRequireNumber: true,
  passwordRequireSymbol: false,
  loginMaxFailures: 5,
  loginLockMinutes: 10,
  failureWindowMinutes: 15,
};

@Injectable()
export class AccountSecurityService {
  constructor(private readonly prisma: PrismaService) {}

  async policy(): Promise<AccountSecurityPolicy> {
    const config = await this.prisma.systemConfig.findUnique({
      where: { code: "account_security" },
    });
    if (!config || !this.isObject(config.value)) {
      return DEFAULT_POLICY;
    }

    return {
      ...DEFAULT_POLICY,
      ...config.value,
    };
  }

  async validatePassword(password: string) {
    const policy = await this.policy();
    if (password.length < policy.passwordMinLength) {
      throw new BadRequestException(
        `Password must be at least ${policy.passwordMinLength} characters`,
      );
    }
    if (policy.passwordRequireUppercase && !/[A-Z]/.test(password)) {
      throw new BadRequestException("Password must contain an uppercase letter");
    }
    if (policy.passwordRequireLowercase && !/[a-z]/.test(password)) {
      throw new BadRequestException("Password must contain a lowercase letter");
    }
    if (policy.passwordRequireNumber && !/\d/.test(password)) {
      throw new BadRequestException("Password must contain a number");
    }
    if (policy.passwordRequireSymbol && !/[^\da-zA-Z]/.test(password)) {
      throw new BadRequestException("Password must contain a symbol");
    }
  }

  async updatePolicy(input: Partial<AccountSecurityPolicy>) {
    const current = await this.policy();
    const next: AccountSecurityPolicy = {
      ...current,
      passwordMinLength: input.passwordMinLength ?? current.passwordMinLength,
      passwordRequireUppercase: input.passwordRequireUppercase ?? current.passwordRequireUppercase,
      passwordRequireLowercase: input.passwordRequireLowercase ?? current.passwordRequireLowercase,
      passwordRequireNumber: input.passwordRequireNumber ?? current.passwordRequireNumber,
      passwordRequireSymbol: input.passwordRequireSymbol ?? current.passwordRequireSymbol,
      loginMaxFailures: input.loginMaxFailures ?? current.loginMaxFailures,
      loginLockMinutes: input.loginLockMinutes ?? current.loginLockMinutes,
      failureWindowMinutes: input.failureWindowMinutes ?? current.failureWindowMinutes,
    };

    this.validatePolicy(next);

    await this.prisma.systemConfig.upsert({
      where: { code: "account_security" },
      update: { value: next as unknown as Prisma.InputJsonValue },
      create: {
        code: "account_security",
        name: "Account Security",
        value: next as unknown as Prisma.InputJsonValue,
        description: "Password and login lock policy.",
      },
    });

    return next;
  }

  unlockUser(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        loginFailedCount: 0,
        lastLoginFailedAt: null,
        lockedUntil: null,
      },
      select: {
        id: true,
        username: true,
        nickname: true,
        loginFailedCount: true,
        lastLoginFailedAt: true,
        lockedUntil: true,
      },
    });
  }

  ensureNotLocked(user: { lockedUntil: Date | null }) {
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException(`账号已锁定，请于 ${user.lockedUntil.toISOString()} 后重试`);
    }
  }

  async recordLoginFailure(user: {
    id: string;
    loginFailedCount: number;
    lastLoginFailedAt: Date | null;
  }) {
    const policy = await this.policy();
    const now = new Date();
    const windowStartedAt = new Date(now.getTime() - policy.failureWindowMinutes * 60 * 1000);
    const previousCount =
      user.lastLoginFailedAt && user.lastLoginFailedAt > windowStartedAt
        ? user.loginFailedCount
        : 0;
    const loginFailedCount = previousCount + 1;
    const lockedUntil =
      loginFailedCount >= policy.loginMaxFailures
        ? new Date(now.getTime() + policy.loginLockMinutes * 60 * 1000)
        : null;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        loginFailedCount,
        lastLoginFailedAt: now,
        lockedUntil,
      },
    });

    return { loginFailedCount, lockedUntil };
  }

  resetLoginFailures(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        loginFailedCount: 0,
        lastLoginFailedAt: null,
        lockedUntil: null,
      },
    });
  }

  private validatePolicy(policy: AccountSecurityPolicy) {
    if (policy.passwordMinLength < 8 || policy.passwordMinLength > 128) {
      throw new BadRequestException("Password minimum length must be between 8 and 128");
    }
    if (policy.loginMaxFailures < 1 || policy.loginMaxFailures > 20) {
      throw new BadRequestException("Login max failures must be between 1 and 20");
    }
    if (policy.loginLockMinutes < 1 || policy.loginLockMinutes > 1440) {
      throw new BadRequestException("Login lock minutes must be between 1 and 1440");
    }
    if (policy.failureWindowMinutes < 1 || policy.failureWindowMinutes > 1440) {
      throw new BadRequestException("Failure window minutes must be between 1 and 1440");
    }
  }

  private isObject(value: Prisma.JsonValue): value is Prisma.JsonObject {
    return Boolean(value && typeof value === "object" && !Array.isArray(value));
  }
}
