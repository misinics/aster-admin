CREATE TYPE "MiniAppUserStatus" AS ENUM ('ACTIVE', 'DISABLED');

CREATE TABLE "MiniAppUser" (
    "id" TEXT NOT NULL,
    "openId" TEXT NOT NULL,
    "unionId" TEXT,
    "nickname" TEXT,
    "avatar" TEXT,
    "phone" TEXT,
    "status" "MiniAppUserStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "MiniAppUser_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MiniAppRefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "miniAppUserId" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "loginAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MiniAppRefreshToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MiniAppUser_openId_key" ON "MiniAppUser"("openId");
CREATE UNIQUE INDEX "MiniAppUser_unionId_key" ON "MiniAppUser"("unionId");
CREATE UNIQUE INDEX "MiniAppUser_phone_key" ON "MiniAppUser"("phone");
CREATE UNIQUE INDEX "MiniAppRefreshToken_tokenHash_key" ON "MiniAppRefreshToken"("tokenHash");
CREATE INDEX "MiniAppRefreshToken_miniAppUserId_revokedAt_expiresAt_idx" ON "MiniAppRefreshToken"("miniAppUserId", "revokedAt", "expiresAt");

ALTER TABLE "MiniAppRefreshToken" ADD CONSTRAINT "MiniAppRefreshToken_miniAppUserId_fkey" FOREIGN KEY ("miniAppUserId") REFERENCES "MiniAppUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
