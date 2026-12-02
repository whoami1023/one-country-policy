import { eq } from "drizzle-orm";
import { Router } from "express";

import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "../auth/rate-limit.js";
import { requireAuth } from "../auth/middleware.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import {
  createSession,
  destroySession,
  type AuthUser,
} from "../auth/session.js";
import { db } from "../db/client.js";
import { users, type User } from "../db/schema.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;
const MAX_DISPLAY_NAME_LENGTH = 40;

/** Compared against when the account does not exist, to keep timing flat. */
const DUMMY_HASH =
  "scrypt$16384$8$1$O9TOdGwIZWFoHvVt9LUYGg==$3levvL1oQuHN9IENBe9CpHWhWvotSjAIWzW9mForKmpbI57wnwxIfeI9vE37F+FSFioWvf1Bb9gfdFWwFy0uHg==";

function toAuthUser(user: Pick<User, "id" | "email" | "displayName" | "role">): AuthUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

function parseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return EMAIL_PATTERN.test(email) && email.length <= 254 ? email : null;
}

function parsePassword(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    return null;
  }
  return value;
}

function parseDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length === 0 || name.length > MAX_DISPLAY_NAME_LENGTH) return null;
  return name;
}

function isUniqueViolation(error: unknown): boolean {
  // drizzle wraps driver errors in DrizzleQueryError, so walk the cause chain.
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (
      typeof current === "object" &&
      current !== null &&
      "code" in current &&
      (current as { code?: unknown }).code === "23505"
    ) {
      return true;
    }

    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause?: unknown }).cause
        : undefined;
  }

  return false;
}

export const authRouter: Router = Router();

authRouter.post("/register", async (req, res) => {
  const body: unknown = req.body ?? {};
  const input = body as {
    email?: unknown;
    password?: unknown;
    displayName?: unknown;
  };

  const email = parseEmail(input.email);
  const password = parsePassword(input.password);
  const displayName = parseDisplayName(input.displayName);

  if (!email) {
    res.status(400).json({ error: "请输入有效的邮箱地址" });
    return;
  }
  if (!password) {
    res.status(400).json({ error: "密码长度需为 8–72 位" });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: "显示名长度需为 1–40 个字符" });
    return;
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "该邮箱已注册" });
    return;
  }

  let created: User;

  try {
    const [row] = await db
      .insert(users)
      .values({
        email,
        passwordHash: await hashPassword(password),
        displayName,
        role: "user",
        status: "active",
      })
      .returning();

    if (!row) throw new Error("insert returned no row");
    created = row;
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "该邮箱已注册" });
      return;
    }
    throw error;
  }

  await createSession(created.id, req, res);
  res.status(201).json({ user: toAuthUser(created) });
});

authRouter.post("/login", async (req, res) => {
  const body: unknown = req.body ?? {};
  const input = body as { email?: unknown; password?: unknown };

  const email = parseEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || password.length === 0) {
    res.status(400).json({ error: "请输入邮箱和密码" });
    return;
  }

  const rateKey = `${req.ip ?? "unknown"}:${email}`;

  if (!checkLoginRateLimit(rateKey)) {
    res.status(429).json({ error: "尝试次数过多，请 15 分钟后再试" });
    return;
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const passwordMatches = await verifyPassword(
    password,
    user?.passwordHash ?? DUMMY_HASH,
  );

  if (!user || !passwordMatches) {
    recordLoginFailure(rateKey);
    res.status(401).json({ error: "邮箱或密码错误" });
    return;
  }

  if (user.status === "disabled") {
    res.status(403).json({ error: "账号已被停用" });
    return;
  }

  clearLoginFailures(rateKey);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id, req, res);
  res.json({ user: toAuthUser(user) });
});

authRouter.post("/logout", requireAuth, async (req, res) => {
  await destroySession(req, res);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
