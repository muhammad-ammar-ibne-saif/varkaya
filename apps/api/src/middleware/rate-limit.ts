import { createHash } from "crypto";
import type { Request } from "express";
import { rateLimit, type Options, type Store } from "express-rate-limit";
import { prisma } from "@varkaya/database";

const MINUTE = 60 * 1000;

/**
 * Counts in the database, so a limit holds across every running copy of the API and after a restart.
 * Used where a request already costs a query or money. The general limits count in memory, which is faster.
 */
class DatabaseStore implements Store {
  localKeys = false;
  private windowMs = MINUTE;
  constructor(public prefix: string) {}

  init(options: Options) {
    this.windowMs = options.windowMs;
  }

  // Addresses are personal data, so only a fingerprint is saved.
  private id = (key: string) => `${this.prefix}:${createHash("sha256").update(key).digest("base64url")}`;

  async increment(key: string) {
    const now = new Date();
    const resetAt = new Date(now.getTime() + this.windowMs);
    const [row] = await prisma.$queryRaw<{ hits: number; resetAt: Date }[]>`
      INSERT INTO "rate_limit_hits" AS r ("key", "hits", "resetAt") VALUES (${this.id(key)}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "hits" = CASE WHEN r."resetAt" <= ${now} THEN 1 ELSE r."hits" + 1 END,
        "resetAt" = CASE WHEN r."resetAt" <= ${now} THEN EXCLUDED."resetAt" ELSE r."resetAt" END
      RETURNING "hits", "resetAt"`;
    return { totalHits: row.hits, resetTime: row.resetAt };
  }

  async decrement(key: string) {
    await prisma.rateLimitHit.updateMany({ where: { key: this.id(key), hits: { gt: 0 } }, data: { hits: { decrement: 1 } } });
  }

  async resetKey(key: string) {
    await prisma.rateLimitHit.deleteMany({ where: { key: this.id(key) } });
  }
}

/** For tests only. */
const limitsAreOff = () => process.env.RATE_LIMIT_DISABLED === "1" && process.env.NODE_ENV !== "production";

function limiter(windowMs: number, limit: number, error: string, extra: Partial<Options> = {}) {
  return rateLimit({
    windowMs,
    limit,
    message: { error },
    standardHeaders: true,
    legacyHeaders: false,
    skip: limitsAreOff,
    // When the database cannot count, the request goes on and meets the same problem itself.
    passOnStoreError: true,
    ...extra,
  });
}

const shared = (name: string, windowMs: number, limit: number, error: string, extra: Partial<Options> = {}) =>
  limiter(windowMs, limit, error, { store: new DatabaseStore(name), ...extra });

/** Mobile networks in Pakistan put many customers behind one address, so limits per address leave room for that. */
const TOO_MANY_ATTEMPTS = "Too many attempts, try again later";

/** Limits guesses for one account, no matter from how many addresses they come. Counts failures only. */
const perAccount = (name: string) => shared(name, 15 * MINUTE, 15, TOO_MANY_ATTEMPTS, {
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => String(req.body?.email ?? "").trim().toLowerCase().slice(0, 254),
});

// Counts failures only, so people who sign in normally are never locked out.
export const loginLimiter = shared("login", 15 * MINUTE, 30, TOO_MANY_ATTEMPTS, { skipSuccessfulRequests: true });
export const customerAccountLimiter = perAccount("account");
export const adminAccountLimiter = perAccount("admin");
export const registerLimiter = shared("register", 60 * MINUTE, 30, "Too many accounts created, try again later");
export const passwordResetLimiter = shared("reset", 60 * MINUTE, 10, "Too many reset requests, try again later");
export const orderLimiter = shared("order", MINUTE, 20, "Too many orders, slow down");
export const promoLimiter = shared("promo", MINUTE, 15, "Too many attempts, slow down");
/** The homepage checks the code of its banner here. Guessing codes stays slow. */
export const promoLookupLimiter = shared("promo-lookup", MINUTE, 60, "Too many attempts, slow down");
export const messageLimiter = shared("message", 60 * MINUTE, 10, "Too many messages, try again later");

export const webhookLimiter = limiter(MINUTE, 120, "Webhook rate limit exceeded");
const isPublicRead = (req: Request) => req.method === "GET" && /^\/api\/(content|products)(\/|\?|$)/.test(req.originalUrl);
export const apiLimiter = limiter(MINUTE, 600, "Too many requests", { skip: (req) => isPublicRead(req) || limitsAreOff() });
/** These answers come from memory. The shop renders its pages on a few servers, so many visitors arrive from one address. */
export const readLimiter = limiter(MINUTE, 6000, "Too many requests", { skip: (req) => !isPublicRead(req) || limitsAreOff() });

// Every try-on costs money: limit each visitor, and cap the total per day.
export const tryOnLimiter = shared("tryon", 60 * MINUTE, 10, "You have reached the try-on limit. Please try again later.");
export const tryOnDailyCap = shared("tryon-day", 24 * 60 * MINUTE, Number(process.env.TRYON_DAILY_LIMIT) || 200,
  "Virtual try-on is very busy today. Please try again tomorrow.", { keyGenerator: () => "all" });
