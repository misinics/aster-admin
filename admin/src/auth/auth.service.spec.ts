import { UnauthorizedException } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";
import type { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import { AuthService } from "./auth.service";

describe("AuthService", () => {
  it("logs in with valid credentials", async () => {
    const user = {
      id: "u1",
      username: "13800000000",
      phone: "13800000000",
      passwordHash: await bcrypt.hash("Admin123456!", 4),
      status: "ACTIVE",
    };
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(user),
        update: jest.fn().mockResolvedValue(user),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: "rt1" }),
      },
    };
    const service = new AuthService(
      prisma as never,
      {
        signAsync: jest.fn().mockResolvedValue("token"),
        decode: jest.fn().mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
      } as unknown as JwtService,
      { getOrThrow: jest.fn().mockReturnValue("secret") } as unknown as ConfigService,
      {
        verify: jest.fn().mockResolvedValue(undefined),
      } as never,
      {
        ensureNotLocked: jest.fn(),
        recordLoginFailure: jest.fn(),
        resetLoginFailures: jest.fn().mockResolvedValue(undefined),
        validatePassword: jest.fn().mockResolvedValue(undefined),
      } as never,
    );
    jest.spyOn(service, "buildAuthUser").mockResolvedValue({
      id: "u1",
      username: "13800000000",
      roles: ["super_admin"],
      permissions: [],
    });

    await expect(
      service.login({
        phone: "13800000000",
        password: "Admin123456!",
        captchaId: "captcha-id",
        captchaCode: "7KPF",
      }),
    ).resolves.toEqual({
      accessToken: "token",
      refreshToken: "token",
      user: {
        id: "u1",
        username: "13800000000",
        sessionId: "rt1",
        roles: ["super_admin"],
        permissions: [],
      },
    });
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { deletedAt: null, phone: "13800000000" },
    });
  });

  it("maps an expired access token to unauthorized", async () => {
    const service = new AuthService(
      {} as never,
      {
        verifyAsync: jest.fn().mockRejectedValue(new Error("jwt expired")),
      } as unknown as JwtService,
      { getOrThrow: jest.fn().mockReturnValue("secret") } as unknown as ConfigService,
      {} as never,
      {} as never,
    );

    await expect(service.verifyAccessToken("expired-token")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("maps an invalid refresh token to unauthorized", async () => {
    const service = new AuthService(
      {} as never,
      {
        verifyAsync: jest.fn().mockRejectedValue(new Error("invalid signature")),
      } as unknown as JwtService,
      { getOrThrow: jest.fn().mockReturnValue("secret") } as unknown as ConfigService,
      {} as never,
      {} as never,
    );

    await expect(service.refresh("invalid-token")).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
