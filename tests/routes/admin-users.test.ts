import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { resetLoginRateLimits } from "../../src/auth/rate-limit.js";
import { hashPassword } from "../../src/auth/password.js";
import { db } from "../../src/db/client.js";
import { users } from "../../src/db/schema.js";

const ORIGIN = "http://localhost:5173";
const PASSWORD = "passw0rd!";

let counter = 0;

async function makeUser(
  role: "admin" | "user",
  overrides: Partial<typeof users.$inferInsert> = {},
): Promise<typeof users.$inferSelect> {
  counter += 1;
  const [row] = await db
    .insert(users)
    .values({
      email: `${role}${counter}@example.com`,
      passwordHash: await hashPassword(PASSWORD),
      displayName: `${role}-${counter}`,
      role,
      ...overrides,
    })
    .returning();

  if (!row) throw new Error("failed to create user");
  return row;
}

async function loginAs(email: string) {
  const agent = request.agent(createApp());
  const res = await agent
    .post("/api/auth/login")
    .set("Origin", ORIGIN)
    .send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`);
  return agent;
}

beforeEach(() => {
  resetLoginRateLimits();
});

describe("GET /api/admin/users", () => {
  it("forbids normal users", async () => {
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent.get("/api/admin/users");

    expect(res.status).toBe(403);
  });

  it("lists only normal users and supports search", async () => {
    const admin = await makeUser("admin");
    await makeUser("user", { email: "alice@example.com", displayName: "爱丽丝" });
    await makeUser("user", { email: "bob@example.com", displayName: "鲍勃" });
    const agent = await loginAs(admin.email);

    const all = await agent.get("/api/admin/users");
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(2);
    expect(all.body.users.map((u: { email: string }) => u.email)).not.toContain(
      admin.email,
    );

    const filtered = await agent.get("/api/admin/users").query({ q: "alice" });
    expect(filtered.body.total).toBe(1);
    expect(filtered.body.users[0].email).toBe("alice@example.com");
  });
});

describe("PATCH /api/admin/users/:id", () => {
  it("disables a user, blocking their login and session", async () => {
    const admin = await makeUser("admin");
    const target = await makeUser("user");
    const targetAgent = await loginAs(target.email);
    const agent = await loginAs(admin.email);

    const res = await agent
      .patch(`/api/admin/users/${target.id}`).set("Origin", ORIGIN)
      .send({ status: "disabled" });

    expect(res.status).toBe(200);
    expect(res.body.user.status).toBe("disabled");
    await expect(targetAgent.get("/api/auth/me").then((r) => r.status)).resolves.toBe(
      401,
    );

    const relogin = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: target.email, password: PASSWORD });
    expect(relogin.status).toBe(403);
    expect(relogin.body.error).toBe("账号已被停用");
  });

  it("refuses to touch another admin account", async () => {
    const admin = await makeUser("admin");
    const otherAdmin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .patch(`/api/admin/users/${otherAdmin.id}`).set("Origin", ORIGIN)
      .send({ status: "disabled" });

    expect(res.status).toBe(404);
  });

  it("rejects an unknown status", async () => {
    const admin = await makeUser("admin");
    const target = await makeUser("user");
    const agent = await loginAs(admin.email);

    const res = await agent
      .patch(`/api/admin/users/${target.id}`).set("Origin", ORIGIN)
      .send({ status: "deleted" });

    expect(res.status).toBe(400);
  });
});

describe("POST /api/admin/users/:id/reset-password", () => {
  it("replaces the password and drops existing sessions", async () => {
    const admin = await makeUser("admin");
    const target = await makeUser("user");
    const targetAgent = await loginAs(target.email);
    const agent = await loginAs(admin.email);

    const res = await agent
      .post(`/api/admin/users/${target.id}/reset-password`).set("Origin", ORIGIN)
      .send({ password: "new-passw0rd!" });

    expect(res.status).toBe(200);
    await expect(targetAgent.get("/api/auth/me").then((r) => r.status)).resolves.toBe(
      401,
    );

    const oldLogin = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: target.email, password: PASSWORD });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: target.email, password: "new-passw0rd!" });
    expect(newLogin.status).toBe(200);
  });
});

describe("DELETE /api/admin/users/:id", () => {
  it("removes a normal user and their sessions", async () => {
    const admin = await makeUser("admin");
    const target = await makeUser("user");
    const targetAgent = await loginAs(target.email);
    const agent = await loginAs(admin.email);

    const res = await agent.delete(`/api/admin/users/${target.id}`).set("Origin", ORIGIN);

    expect(res.status).toBe(204);
    await expect(targetAgent.get("/api/auth/me").then((r) => r.status)).resolves.toBe(
      401,
    );

    const missing = await agent.delete(`/api/admin/users/${target.id}`).set("Origin", ORIGIN);
    expect(missing.status).toBe(404);
  });
});
