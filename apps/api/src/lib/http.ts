import { Router, Request, Response, NextFunction, RequestHandler } from "express";
import multer from "multer";
import { Prisma } from "@varkaya/database";

/**
 * Express 4 ignores rejected promises from async handlers, which turns any
 * database error into an unhandled rejection and kills the process. Routers
 * made here forward those rejections to the error handler instead.
 */
export function createRouter(): Router {
  const router = Router();
  for (const method of ["get", "post", "put", "patch", "delete"] as const) {
    const original = router[method].bind(router) as (path: string, ...handlers: RequestHandler[]) => Router;
    (router as unknown as Record<string, unknown>)[method] = (path: string, ...handlers: RequestHandler[]) =>
      original(path, ...handlers.map(forwardErrors));
  }
  return router;
}

export function forwardErrors(handler: RequestHandler): RequestHandler {
  return (req, res, next) => {
    try {
      Promise.resolve(handler(req, res, next)).catch(next);
    } catch (err) {
      next(err);
    }
  };
}

/** Error whose message is safe to show to the client. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function toInt(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export function parsePagination(query: Request["query"], defaultLimit = 20, maxLimit = 50) {
  const take = Math.min(Math.max(toInt(query.limit, defaultLimit), 1), maxLimit);
  const page = Math.min(Math.max(toInt(query.page, 1), 1), 10_000);
  return { page, take, skip: (page - 1) * take };
}

/** Finds the text anywhere, in any capitals. The signs % and _ have a special meaning there, so they are made ordinary. */
export const containsText = (text: string) => ({ contains: text.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const });

/** Query values can arrive as arrays or objects; only plain strings are usable. */
export function queryString(value: unknown, maxLength = 200): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, maxLength) || undefined;
}

/** No free connection in time, a lost connection, a deadlock or a query that was stopped. Trying again later can help. */
function isOverloaded(err: unknown): err is Error {
  if (err instanceof Prisma.PrismaClientInitializationError) return true;
  if (err instanceof Prisma.PrismaClientUnknownRequestError) return /57014|40P01/.test(err.message);
  return err instanceof Prisma.PrismaClientKnownRequestError
    && (["P1001", "P1002", "P1008", "P1017", "P2024", "P2028", "P2034"].includes(err.code) || (err.code === "P2010" && /57014|40P01/.test(err.message)));
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    res.status(tooBig ? 413 : 400).json({ error: tooBig ? "File is too large (max 10 MB)" : "Invalid upload" });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") { res.status(404).json({ error: "Not found" }); return; }
    if (err.code === "P2002") { res.status(409).json({ error: "That value is already in use" }); return; }
    if (err.code === "P2003") { res.status(409).json({ error: "This item is linked to other records" }); return; }
  }
  if (isOverloaded(err)) {
    console.error(`${req.method} ${req.path} turned away, the database is busy or unreachable:`, err.message.split("\n").pop());
    res.setHeader("Retry-After", "5");
    res.status(503).json({ error: "The shop is very busy at the moment. Please try again in a few seconds." });
    return;
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    console.error(`${req.method} ${req.path} rejected:`, err.message.split("\n").pop());
    res.status(400).json({ error: "Invalid request data" });
    return;
  }
  // body-parser errors (malformed JSON, body too large) carry their own status
  const status = (err as { status?: number })?.status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: status === 413 ? "Request is too large" : "Malformed request" });
    return;
  }

  console.error(`${req.method} ${req.path} failed (${res.locals.requestId}):`, err);
  res.status(500).json({ error: "Something went wrong", requestId: res.locals.requestId });
}
