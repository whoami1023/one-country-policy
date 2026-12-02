import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Router } from "express";

import { requireAdmin, requireAuth } from "../auth/middleware.js";
import { hashPassword } from "../auth/password.js";
import { db } from "../db/client.js";
import { sessions, users } from "../db/schema.js";

const PAGE_SIZE = 20;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const userColumns = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
  status: users.status,
  createdAt: users.createdAt,
  lastLoginAt: users.lastLoginAt,
};

function readPage(value: unknown): number {
  const parsed = Number.parseInt(String(value ?? "1"), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function readPassword(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    return null;
  }
  return value;
}

export const adminUsersRouter: Router = Router();

adminUsersRouter.use(requireAuth, requireAdmin);

adminUsersRouter.get("/", async (req, res) => {
  const q = typeof req.query["q"] === "string" ? req.query["q"].trim() : "";
  const page = readPage(req.query["page"]);

  let where: SQL | undefined = eq(users.role, "user");

  if (q) {
    const pattern = `%${q}%`;
    where = and(
      eq(users.role, "user"),
      or(ilike(users.email, pattern), ilike(users.displayName, pattern)),
    );
  }

  const rows = await db
    .select(userColumns)
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const [totals] = await db
    .select({ total: count() })
    .from(users)
    .where(where);

  res.json({
    users: rows,
    total: Number(totals?.total ?? 0),
    page,
    pageSize: PAGE_SIZE,
  });
});

adminUsersRouter.patch("/:id", async (req, res) => {
  const id = req.params["id"] ?? "";
  const status = (req.body as { status?: unknown } | undefined)?.status;

  if (!UUID_PATTERN.test(id)) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }
  if (status !== "active" && status !== "disabled") {
    res.status(400).json({ error: "状态只能是 active 或 disabled" });
    return;
  }

  const [updated] = await db
    .update(users)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(users.id, id), eq(users.role, "user")))
    .returning(userColumns);

  if (!updated) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }

  res.json({ user: updated });
});

adminUsersRouter.post("/:id/reset-password", async (req, res) => {
  const id = req.params["id"] ?? "";
  const password = readPassword(
    (req.body as { password?: unknown } | undefined)?.password,
  );

  if (!UUID_PATTERN.test(id)) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }
  if (!password) {
    res.status(400).json({ error: "密码长度需为 8–72 位" });
    return;
  }

  const [updated] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password), updatedAt: new Date() })
    .where(and(eq(users.id, id), eq(users.role, "user")))
    .returning({ id: users.id });

  if (!updated) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }

  await db.delete(sessions).where(eq(sessions.userId, id));
  res.json({ ok: true });
});

adminUsersRouter.delete("/:id", async (req, res) => {
  const id = req.params["id"] ?? "";

  if (!UUID_PATTERN.test(id)) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }

  const [deleted] = await db
    .delete(users)
    .where(and(eq(users.id, id), eq(users.role, "user")))
    .returning({ id: users.id });

  if (!deleted) {
    res.status(404).json({ error: "用户不存在" });
    return;
  }

  res.status(204).end();
});
