import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface TracedRequest extends FastifyRequest {
  id: string;
  startedAt: number;
}

@Injectable()
export class TraceMiddleware implements NestMiddleware {
  use(req: FastifyRequest, res: FastifyReply["raw"], next: () => void) {
    const tracedReq = req as TracedRequest;
    const incomingTrace = req.headers["x-trace-id"];
    tracedReq.id = Array.isArray(incomingTrace)
      ? incomingTrace[0]
      : (incomingTrace ?? randomUUID());
    tracedReq.startedAt = Date.now();
    res.setHeader("X-Trace-Id", tracedReq.id);
    next();
  }
}
