import { BadRequestException, Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { PrismaService } from "../prisma/prisma.service";

export type ComponentStatus = "up" | "down" | "skipped";

export interface ComponentHealth {
  status: ComponentStatus;
  message?: string;
  latencyMs?: number;
}

const CACHE_PREFIXES = {
  captcha: {
    label: "验证码",
    pattern: "admin:captcha:*",
    clearable: true,
  },
} as const;

@Injectable()
export class MonitorService implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.redis = new Redis({
      host: this.config.getOrThrow<string>("redis.host"),
      port: this.config.getOrThrow<number>("redis.port"),
      password: this.config.get<string>("redis.password") || undefined,
      db: this.config.getOrThrow<number>("redis.db"),
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });
  }

  async health() {
    const [postgres, redis, minio] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
      this.checkMinio(),
    ]);
    return {
      status: [postgres, redis, minio].every((item) => item.status !== "down") ? "up" : "down",
      checkedAt: new Date(),
      app: {
        status: "up",
        name: this.config.get<string>("app.name"),
        uptimeSeconds: Math.floor(process.uptime()),
      },
      postgres,
      redis,
      minio,
    };
  }

  async cache() {
    const [info, dbSize, captchaCount, activeSessions] = await Promise.all([
      this.redisInfo(),
      this.redisDbSize(),
      this.countKeys(CACHE_PREFIXES.captcha.pattern),
      this.prisma.refreshToken.count({
        where: {
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
      }),
    ]);

    return {
      redis: {
        status: info.status,
        dbSize,
        usedMemory: info.data.used_memory_human,
        connectedClients: info.data.connected_clients,
        uptimeInSeconds: info.data.uptime_in_seconds,
      },
      prefixes: [
        {
          key: "captcha",
          label: CACHE_PREFIXES.captcha.label,
          pattern: CACHE_PREFIXES.captcha.pattern,
          count: captchaCount,
          clearable: CACHE_PREFIXES.captcha.clearable,
        },
        {
          key: "session",
          label: "在线会话",
          pattern: "database:RefreshToken",
          count: activeSessions,
          clearable: false,
        },
      ],
    };
  }

  async clearCache(prefix: string) {
    if (prefix !== "captcha") {
      throw new BadRequestException("Cache prefix is not allowed");
    }
    const deleted = await this.deleteByPattern(CACHE_PREFIXES.captcha.pattern);
    return { prefix, pattern: CACHE_PREFIXES.captcha.pattern, deleted };
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }

  private async checkPostgres(): Promise<ComponentHealth> {
    const startedAt = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: "up", latencyMs: Date.now() - startedAt };
    } catch (error) {
      return {
        status: "down",
        message: this.errorMessage(error),
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  private async checkRedis(): Promise<ComponentHealth> {
    const startedAt = Date.now();
    try {
      const pong = await this.redis.ping();
      return { status: pong === "PONG" ? "up" : "down", latencyMs: Date.now() - startedAt };
    } catch (error) {
      return {
        status: "down",
        message: this.errorMessage(error),
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  private async checkMinio(): Promise<ComponentHealth> {
    const endpoint = this.config.get<string>("storage.s3.endpoint");
    if (!endpoint) {
      return { status: "skipped", message: "S3 endpoint is not configured" };
    }

    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const url = new URL("/minio/health/live", endpoint);
      const response = await fetch(url, { signal: controller.signal });
      return {
        status: response.ok ? "up" : "down",
        message: response.ok ? undefined : `HTTP ${response.status}`,
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      return {
        status: "down",
        message: this.errorMessage(error),
        latencyMs: Date.now() - startedAt,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  private async redisInfo() {
    try {
      const raw = await this.redis.info();
      return { status: "up", data: this.parseRedisInfo(raw) };
    } catch {
      return { status: "down", data: {} as Record<string, string> };
    }
  }

  private async redisDbSize() {
    try {
      return await this.redis.dbsize();
    } catch {
      return 0;
    }
  }

  private async countKeys(pattern: string) {
    let cursor = "0";
    let count = 0;
    do {
      const [nextCursor, keys] = await this.redis.scan(cursor, "MATCH", pattern, "COUNT", 200);
      cursor = nextCursor;
      count += keys.length;
    } while (cursor !== "0");
    return count;
  }

  private async deleteByPattern(pattern: string) {
    let cursor = "0";
    let deleted = 0;
    do {
      const [nextCursor, keys] = await this.redis.scan(cursor, "MATCH", pattern, "COUNT", 200);
      cursor = nextCursor;
      if (keys.length) {
        deleted += await this.redis.del(...keys);
      }
    } while (cursor !== "0");
    return deleted;
  }

  private parseRedisInfo(raw: string) {
    return raw
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#") && line.includes(":"))
      .reduce<Record<string, string>>((result, line) => {
        const [key, ...rest] = line.split(":");
        result[key] = rest.join(":");
        return result;
      }, {});
  }

  private errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Unknown error";
  }
}
