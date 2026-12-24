import { BadRequestException, Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { randomInt, randomUUID } from "node:crypto";

const CAPTCHA_TTL_SECONDS = 300;
const CAPTCHA_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

@Injectable()
export class CaptchaService implements OnModuleInit, OnModuleDestroy {
  private readonly redis: Redis;

  constructor(private readonly config: ConfigService) {
    this.redis = new Redis({
      host: this.config.getOrThrow<string>("redis.host"),
      port: this.config.getOrThrow<number>("redis.port"),
      password: this.config.get<string>("redis.password") || undefined,
      db: this.config.getOrThrow<number>("redis.db"),
      keyPrefix: "admin:",
      lazyConnect: true,
      connectTimeout: 3000,
      commandTimeout: 3000,
      socketTimeout: 10000,
      keepAlive: 5000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
  }

  async onModuleInit() {
    await this.redis.connect();
  }

  async create() {
    const captchaId = randomUUID();
    const code = this.generateCode();

    await this.redis.set(this.key(captchaId), code.toLowerCase(), "EX", CAPTCHA_TTL_SECONDS);

    return {
      captchaId,
      image: this.renderSvgDataUrl(code),
      expiresIn: CAPTCHA_TTL_SECONDS,
    };
  }

  async verify(captchaId: string, captchaCode: string) {
    const code = captchaCode.trim().toLowerCase();
    if (!captchaId || !code) {
      throw new BadRequestException("请输入验证码");
    }

    const key = this.key(captchaId);
    const storedCode = await this.redis.get(key);
    if (storedCode) {
      await this.redis.del(key);
    }

    if (!storedCode) {
      throw new BadRequestException("验证码已过期，请刷新后重试");
    }

    if (storedCode !== code) {
      throw new BadRequestException("验证码错误，请重新输入");
    }
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }

  private key(captchaId: string) {
    return `captcha:${captchaId}`;
  }

  private generateCode() {
    return Array.from({ length: 4 }, () => CAPTCHA_CHARS[randomInt(CAPTCHA_CHARS.length)]).join("");
  }

  private renderSvgDataUrl(code: string) {
    const width = 128;
    const height = 48;
    const chars = [...code]
      .map((char, index) => {
        const x = 20 + index * 26 + randomInt(-2, 3);
        const y = 31 + randomInt(-4, 5);
        const rotate = randomInt(-16, 17);
        const color = ["#0f172a", "#1d4ed8", "#047857", "#7c3aed"][randomInt(4)];
        return `<text x="${x}" y="${y}" fill="${color}" font-size="25" font-weight="700" font-family="Arial, sans-serif" transform="rotate(${rotate} ${x} ${y})">${char}</text>`;
      })
      .join("");
    const lines = Array.from({ length: 4 }, () => {
      const x1 = randomInt(0, width);
      const y1 = randomInt(0, height);
      const x2 = randomInt(0, width);
      const y2 = randomInt(0, height);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="1" opacity="0.32" />`;
    }).join("");
    const dots = Array.from({ length: 24 }, () => {
      const cx = randomInt(0, width);
      const cy = randomInt(0, height);
      return `<circle cx="${cx}" cy="${cy}" r="1" fill="#94a3b8" opacity="0.45" />`;
    }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="8" fill="#f8fafc" />${dots}${lines}${chars}</svg>`;

    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  }
}
