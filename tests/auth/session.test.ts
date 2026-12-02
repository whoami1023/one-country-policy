import { eq } from "drizzle-orm";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { requireAdmin, requireAuth, requireSameOrigin } from "../../src/auth/middleware.js";
import { hashPassword } from "../../src/auth/password.js";
import { createSession, destroySession } from "../../src/auth/session.js";
import { db } from "../../src/db/client.js";
import { sessions, users } from "../../src/db/schema.js";

const ORIGIN = "http://localhost:5173";

function buildApp(): express.Express {
  const app = express();
  app.use(express.json());

  app.post("/login", requireSameOrigin, async (req, res) => {
    await createSession(String(req.body.userId), req, res);
    res.json({ ok: true });
  });

  app.post("/logout", async (req, res) => {
    await destroySession(req, res);
    res.status(204).end();
  });

  app.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  app.get("/admin", requireAuth, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  return app;
}

let counter = 0;

async function makeUser(
  overrides: Partial<typeof users.$inferInsert> = {},
): Promise<typeof users.$inferSelect> {
  counter += 1;
  const [row] = await db
    .insert(users)
    .values({
      email: `user${counter}@example.com`,
      passwordHash: await hashPassword("passw0rd!"),
      displayName: `用户${counter}`,
      role: "user",
      ...overrides,
    })
    .returning();

  if (!row) throw new Error("failed to create user");
  return row;
}

async function login(agent: ReturnType<typeof request.agent>, userId: string) {
  return agent.post("/login").set("Origin", ORIGIN).send({ userId });
}

describe("sessions", () => {
  it("sets an httpOnly SameSite=Lax cookie on login", async () => {
    const app = buildApp();
    const user = await makeUser();

    const res = await login(request.agent(app), user.id);

    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("sid=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
  });

  it("resolves the logged in user from the cookie", async () => {
    const app = buildApp();
    const user = await makeUser();
    const agent = request.agent(app);

    await login(agent, user.id);
    const res = await agent.get("/me");

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect(res.body.user.email).toBe(user.email);
  });

  it("rejects an expired session", async () => {
    const app = buildApp();
    const user = await makeUser();
    const agent = request.agent(app);

    await login(agent, user.id);
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.userId, user.id));

    const res = await agent.get("/me");
    expect(res.status).toBe(401);
  });

  it("rejects a disabled user with a live session", async () => {
    const app = buildApp();
    const user = await makeUser();
    const agent = request.agent(app);

    await login(agent, user.id);
    await db.update(users).set({ status: "disabled" }).where(eq(users.id, user.id));

    const res = await agent.get("/me");
    expect(res.status).toBe(401);
  });

  it("forbids non-admins from admin routes", async () => {
    const app = buildApp();
    const user = await makeUser();
    const agent = request.agent(app);

    await login(agent, user.id);
    const res = await agent.get("/admin");

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("需要管理员权限");
  });

  it("clears the cookie on logout", async () => {
    const app = buildApp();
    const user = await makeUser();
    const agent = request.agent(app);

    await login(agent, user.id);
    const res = await agent.post("/logout").set("Origin", ORIGIN);
    const cookie = res.headers["set-cookie"]?.[0] ?? "";

    expect(res.status).toBe(204);
    expect(cookie).toContain("sid=;");
    await expect(agent.get("/me").then((r) => r.status)).resolves.toBe(401);
  });

  it("rejects state-changing requests from another origin", async () => {
    const app = buildApp();
    const user = await makeUser();

    const bad = await request(app)
      .post("/login")
      .set("Origin", "http://evil.example")
      .send({ userId: user.id });
    const missing = await request(app).post("/login").send({ userId: user.id });
    const good = await request(app)
      .post("/login")
      .set("Origin", ORIGIN)
      .send({ userId: user.id });

    expect(bad.status).toBe(403);
    expect(missing.status).toBe(403);
    expect(good.status).toBe(200);
  });

  it("accepts an Origin that matches the request host", async () => {
    const app = buildApp();
    const user = await makeUser();

    const res = await request(app)
      .post("/login")
      .set("Host", "app.example.com")
      .set("Origin", "https://app.example.com")
      .send({ userId: user.id });

    expect(res.status).toBe(200);
  });

  it("accepts loopback origins on other ports outside production", async () => {
    const app = buildApp();
    const user = await makeUser();

    const res = await request(app)
      .post("/login")
      .set("Host", "localhost:5173")
      .set("Origin", "http://127.0.0.1:5174")
      .send({ userId: user.id });

    expect(res.status).toBe(200);
  });
});
