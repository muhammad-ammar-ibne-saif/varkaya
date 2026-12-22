import { rateLimit, type Options } from "express-rate-limit";

const MINUTE = 60 * 1000;

function limiter(windowMs: number, limit: number, error: string, extra: Partial<Options> = {}) {
  return rateLimit({
    windowMs,
    limit,
    message: { error },
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.RATE_LIMIT_DISABLED === "1" && process.env.NODE_ENV !== "production",
    ...extra,
  });
}

// Counts failures only, so people who sign in normally are never locked out.
export const loginLimiter = limiter(15 * MINUTE, 10, "Too many attempts, try again later", { skipSuccessfulRequests: true });
export const registerLimiter = limiter(60 * MINUTE, 10, "Too many accounts created, try again later");
export const passwordResetLimiter = limiter(60 * MINUTE, 5, "Too many reset requests, try again later");
export const orderLimiter = limiter(MINUTE, 5, "Too many orders, slow down");
export const promoLimiter = limiter(MINUTE, 15, "Too many attempts, slow down");
export const messageLimiter = limiter(60 * MINUTE, 5, "Too many messages, try again later");
export const webhookLimiter = limiter(MINUTE, 120, "Webhook rate limit exceeded");

// The storefront renders on a server, so many shoppers can share one address.
export const apiLimiter = limiter(MINUTE, 600, "Too many requests");

// Every try-on costs money: limit each visitor, and cap the total per day.
export const tryOnLimiter = limiter(60 * MINUTE, 10, "You have reached the try-on limit. Please try again later.");
export const tryOnDailyCap = limiter(24 * 60 * MINUTE, Number(process.env.TRYON_DAILY_LIMIT) || 200,
  "Virtual try-on is very busy today. Please try again tomorrow.", { keyGenerator: () => "all" });
