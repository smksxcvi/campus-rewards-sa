import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { requestContext } from "./request-context.js";

const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

/**
 * Attach a correlation ID to every request and emit one structured access log
 * line when the response finishes. The path is logged without its query string
 * so search terms or personal data cannot leak into the log sink.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header("x-request-id");
  const requestId = incoming && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader("x-request-id", requestId);

  const startedAt = process.hrtime.bigint();
  requestContext.run({ requestId, sourceIp: req.ip }, () => {
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const line = JSON.stringify({
        level: res.statusCode >= 500 ? "error" : "info",
        time: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 10) / 10,
      });
      process.stdout.write(`${line}\n`);
    });
    next();
  });
}
