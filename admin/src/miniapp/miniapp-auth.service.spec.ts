import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import { MiniAppAuthService } from "./miniapp-auth.service";

describe("MiniAppAuthService", () => {
  it("refreshes a valid miniapp session", async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    const prisma = {
      miniAppRefreshToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: "s1",
          tokenHash: "hash",
          miniAppUserId: "m1",
          expiresAt,
          revokedAt: null,
        }),
        update: jest.fn().mockResolvedValue({ id: "s1" }),
      },
      miniAppUser: {
        findFirst: jest.fn().mockResolvedValue({
          id: "m1",
          openId: "openid-1",
          unionId: null,
          status: "ACTIVE",
        }),
      },
    };
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({ sub: "m1", openId: "openid-1", typ: "miniapp" }),
      signAsync: jest
        .fn()
        .mockResolvedValueOnce("next-refresh")
        .mockResolvedValueOnce("next-access"),
      decode: jest.fn().mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    };
    const service = new MiniAppAuthService(
      prisma as never,
      jwt as unknown as JwtService,
      { getOrThrow: jest.fn().mockReturnValue("secret") } as unknown as ConfigService,
    );

    await expect(service.refresh("old-refresh")).resolves.toEqual({
      accessToken: "next-access",
      refreshToken: "next-refresh",
    });
    expect(prisma.miniAppRefreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "s1" } }),
    );
  });
});
