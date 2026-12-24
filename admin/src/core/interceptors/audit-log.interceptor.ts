import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Observable, tap } from "rxjs";
import type { FastifyReply } from "fastify";
import { PrismaService } from "../../prisma/prisma.service";
import type { AuthUser } from "../../auth/types/auth-user";
import type { TracedRequest } from "../middleware/trace.middleware";

const SENSITIVE_KEYS = [
  "password",
  "oldPassword",
  "newPassword",
  "token",
  "accessToken",
  "refreshToken",
  "captchaCode",
];

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<TracedRequest & { user?: AuthUser }>();
    const reply = http.getResponse<FastifyReply>();

    return next.handle().pipe(
      tap({
        next: (responseBody: unknown) => {
          void this.writeLog(request, reply.statusCode, undefined, responseBody);
        },
        error: (error: unknown) => {
          const statusCode =
            typeof error === "object" &&
            error &&
            "status" in error &&
            typeof error.status === "number"
              ? error.status
              : reply.statusCode;
          void this.writeLog(request, statusCode, error);
        },
      }),
    );
  }

  private async writeLog(
    request: TracedRequest & { user?: AuthUser },
    statusCode: number,
    error?: unknown,
    responseBody?: unknown,
  ) {
    const path = request.url.split("?")[0];
    if (path.includes("/health") || path.includes("/auth/captcha")) {
      return;
    }
    await this.prisma.log.create({
      data: {
        type: request.user ? "OPERATION" : "SYSTEM",
        method: request.method,
        path,
        statusCode,
        durationMs: Date.now() - request.startedAt,
        ip: request.ip,
        userAgent: request.headers["user-agent"],
        userId: request.user?.id,
        traceId: request.id,
        message: error instanceof Error ? error.message : undefined,
        request: this.sanitize({
          query: request.query,
          params: request.params,
          body: request.body,
        }),
        response: error
          ? this.sanitize({ message: error instanceof Error ? error.message : "Request failed" })
          : this.sanitize(responseBody),
      },
    });
  }

  private sanitize(value: unknown): Prisma.InputJsonValue | undefined {
    if (value === undefined) {
      return undefined;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item) ?? null);
    }
    if (typeof value === "bigint") {
      return value.toString();
    }
    if (typeof value === "function" || typeof value === "symbol") {
      return undefined;
    }
    if (!value || typeof value !== "object") {
      return value as Prisma.InputJsonValue;
    }

    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>(
      (result, [key, fieldValue]) => {
        const lowerKey = key.toLowerCase();
        const sanitizedValue = SENSITIVE_KEYS.some((sensitiveKey) =>
          lowerKey.includes(sensitiveKey.toLowerCase()),
        )
          ? "[REDACTED]"
          : this.sanitize(fieldValue);
        if (sanitizedValue !== undefined) {
          result[key] = sanitizedValue;
        }
        return result;
      },
      {},
    ) as Prisma.InputJsonObject;
  }
}
