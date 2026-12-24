import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";

@Injectable()
export class TraceService {
  createTraceId() {
    return randomUUID();
  }
}
