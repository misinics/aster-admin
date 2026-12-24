import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { map, Observable } from "rxjs";

interface RequestWithTrace {
  id?: string;
  startedAt?: number;
  headers?: Record<string, string | string[] | undefined>;
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithTrace>();
    const headerTraceId = request.headers?.["x-trace-id"];
    const traceId = request.id ?? (Array.isArray(headerTraceId) ? headerTraceId[0] : headerTraceId);
    return next.handle().pipe(
      map((data: unknown) => ({
        code: 0,
        message: "ok",
        data,
        traceId,
        durationMs: request.startedAt ? Date.now() - request.startedAt : undefined,
      })),
    );
  }
}
