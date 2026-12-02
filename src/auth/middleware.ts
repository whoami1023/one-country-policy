import type { NextFunction, Request, Response } from "express";

import { env } from "../env.js";
import { getSessionUser } from "./session.js";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await getSessionUser(req);

  if (!user) {
    res.status(401).json({ error: "请先登录" });
    return;
  }

  req.user = user;
  next();
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "需要管理员权限" });
    return;
  }

  next();
}

/** Blocks state-changing requests whose Origin is not our own frontend. */
export function requireSameOrigin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.method === "GET" || req.method === "HEAD") {
    next();
    return;
  }

  if (req.headers.origin !== env.appOrigin) {
    res.status(403).json({ error: "请求来源不合法" });
    return;
  }

  next();
}
