import { Response, NextFunction } from "express";
import { prisma } from "@varkaya/database";
import { AuthRequest } from "./auth";

const ACTIONS: Record<string, string> = { POST: "create", PUT: "update", PATCH: "update", DELETE: "delete" };

/** Records every successful admin change for the Activity Log page. */
export function activityLog(entity: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const action = ACTIONS[req.method];
    if (action) {
      const path = req.path;
      res.on("finish", () => {
        if (res.statusCode >= 400 || !req.adminId) return;
        const parts = path.split("/").filter(Boolean);
        prisma.activityLog
          .create({
            data: {
              action,
              entity: entity === "content" ? parts[0] || entity : entity,
              entityId: parts.find((p) => /^c[a-z0-9]{20,}$/.test(p)) ?? null,
              details: { path },
              adminId: req.adminId,
            },
          })
          .catch((err) => console.error("Activity log failed:", err));
      });
    }
    next();
  };
}
