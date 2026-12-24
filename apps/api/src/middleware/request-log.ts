import { randomUUID } from "crypto";
import type { RequestHandler } from "express";

const SLOW_MS = 1000;

/**
 * Gives every request a number that also appears in the answer, so a customer's problem can be found in the logs.
 * Writes a line for changes, failures and slow answers. The query is left out, because it can hold personal data.
 */
export const requestLog: RequestHandler = (req, res, next) => {
  const given = req.headers["x-railway-request-id"];
  const id = typeof given === "string" && /^[\w-]{8,64}$/.test(given) ? given : randomUUID();
  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  const start = performance.now();
  const path = req.path;
  res.on("close", () => {
    const ms = Math.round(performance.now() - start);
    const changes = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
    if (process.env.NODE_ENV === "test" || !(changes || res.statusCode >= 500 || ms > SLOW_MS)) return;
    console.log(JSON.stringify({ id, method: req.method, path, status: res.statusCode, ms, ...(ms > SLOW_MS && { slow: true }), ...(!res.writableFinished && { aborted: true }) }));
  });
  next();
};
