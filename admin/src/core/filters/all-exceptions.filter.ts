import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { FastifyReply } from "fastify";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<{
      id?: string;
      startedAt?: number;
      headers?: Record<string, string | string[] | undefined>;
    }>();
    const headerTraceId = request.headers?.["x-trace-id"];
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const response = exception instanceof HttpException ? exception.getResponse() : null;
    const message =
      typeof response === "object" && response && "message" in response
        ? response.message
        : exception instanceof Error
          ? exception.message
          : "Internal server error";

    void reply.status(status).send({
      code: status,
      message,
      data: null,
      traceId: request.id ?? (Array.isArray(headerTraceId) ? headerTraceId[0] : headerTraceId),
      durationMs: request.startedAt ? Date.now() - request.startedAt : undefined,
    });
  }
}
