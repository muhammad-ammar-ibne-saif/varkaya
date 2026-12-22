import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "@varkaya/database";
import { JWT_SECRET } from "../lib/config";
import { bearerToken, passwordStamp } from "./auth";

export interface CustomerRequest extends Request {
  customerId?: string;
}

async function findCustomerId(req: Request): Promise<string | undefined> {
  const token = bearerToken(req);
  if (!token) return undefined;
  let payload: { id?: unknown; type?: unknown; pw?: unknown };
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as typeof payload;
  } catch {
    return undefined;
  }
  if (payload.type !== "customer" || typeof payload.id !== "string") return undefined;
  const customer = await prisma.customer.findUnique({ where: { id: payload.id }, select: { id: true, passwordHash: true } });
  return customer && payload.pw === passwordStamp(customer.passwordHash) ? customer.id : undefined;
}

export async function customerAuthMiddleware(req: CustomerRequest, res: Response, next: NextFunction) {
  try {
    req.customerId = await findCustomerId(req);
    if (!req.customerId) {
      res.status(401).json({ error: "Please sign in" });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

/** Guests may continue; a signed-in customer is recognised. */
export async function optionalCustomer(req: CustomerRequest, _res: Response, next: NextFunction) {
  try {
    req.customerId = await findCustomerId(req);
    next();
  } catch (err) {
    next(err);
  }
}
