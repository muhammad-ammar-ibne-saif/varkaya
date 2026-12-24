import { createHash } from "crypto";
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "@varkaya/database";
import { JWT_SECRET } from "../lib/config";

export interface AuthRequest extends Request {
  adminId?: string;
  adminRole?: string;
}

export function bearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7) : undefined;
}

/** Part of every session token. It changes with the password, so old sessions end when the password is changed. */
export const passwordStamp = (passwordHash: string) => createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);

/** Returns the active admin a token belongs to. Customer tokens share the signing key, so they must be refused here. */
export async function findAdminByToken(token: string) {
  let payload: { id?: unknown; type?: unknown; pw?: unknown };
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as typeof payload;
  } catch {
    return null;
  }
  if (typeof payload.id !== "string" || payload.type !== "admin") return null;

  // Read on every request so that disabling an admin or changing a role takes effect immediately.
  const admin = await prisma.adminUser.findUnique({
    where: { id: payload.id },
    select: { id: true, role: true, active: true, passwordHash: true },
  });
  return admin?.active && payload.pw === passwordStamp(admin.passwordHash) ? admin : null;
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = bearerToken(req);
    const admin = token ? await findAdminByToken(token) : null;
    if (!admin) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    req.adminId = admin.id;
    req.adminRole = admin.role;
    next();
  } catch (err) {
    next(err);
  }
}

/** For parts that not everyone in the team may see. */
export function readRoles(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (roles.includes(req.adminRole || "")) next();
    else res.status(403).json({ error: "Your role does not include this page" });
  };
}

/** Anyone signed in may read; only the listed roles may change things. */
export function writeRoles(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD" || roles.includes(req.adminRole || "")) {
      next();
      return;
    }
    res.status(403).json({ error: "Your role does not allow this change" });
  };
}
