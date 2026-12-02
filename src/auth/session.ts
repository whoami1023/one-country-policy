import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, lt } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client.js";
import { sessions, users } from "../db/schema.js";
import { env } from "../env.js";

export const SESSION_COOKIE = "sid";

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  role: "admin" | "user";
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function parseCookies(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;

    const name = part.slice(0, separator).trim();
    if (!name) continue;

    const value = part.slice(separator + 1).trim();
    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }

  return result;
}

function readSessionToken(req: Request): string | undefined {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE];
}

export async function createSession(
  userId: string,
  req: Request,
  res: Response,
  now: Date = new Date(),
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + env.sessionTtlMs);

  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
    userAgent: req.get("user-agent") ?? null,
    ip: req.ip ?? null,
  });

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: env.isProduction,
    expires: expiresAt,
    maxAge: env.sessionTtlMs,
  });
}

export async function getSessionUser(
  req: Request,
  now: Date = new Date(),
): Promise<AuthUser | null> {
  const token = readSessionToken(req);
  if (!token) return null;

  const tokenHash = hashToken(token);
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, now),
        eq(users.status, "active"),
      ),
    )
    .limit(1);

  const row = rows[0];

  if (!row) {
    // Drop sessions that can never be valid again instead of letting them pile up.
    await db
      .delete(sessions)
      .where(and(eq(sessions.tokenHash, tokenHash), lt(sessions.expiresAt, now)));
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
  };
}

export async function destroySession(
  req: Request,
  res: Response,
): Promise<void> {
  const token = readSessionToken(req);
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}
