import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { resetLoginRateLimits } from "../../src/auth/rate-limit.js";

const ORIGIN = "http://localhost:5173";

function post(path: string) {
  return request(createApp()).post(path).set("Origin", ORIGIN);
}

function credentials() {
  return { email: "reader@example.com", password: "passw0rd!", displayName: "读者" };
}

beforeEach(() => {
  resetLoginRateLimits();
});

describe("POST /api/auth/register", () => {
  it("creates a normal user, logs them in and sets a cookie", async () => {
    const res = await post("/api/auth/register").send(credentials());

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("reader@example.com");
    expect(res.body.user.role).toBe("user");
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(res.headers["set-cookie"]?.[0]).toContain("sid=");
  });

  it("rejects a duplicate email regardless of case", async () => {
    await post("/api/auth/register").send(credentials());
    const res = await post("/api/auth/register").send({
      ...credentials(),
      email: "READER@example.com",
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("该邮箱已注册");
  });

  it("rejects a short password", async () => {
    const res = await post("/api/auth/register").send({
      ...credentials(),
      password: "1234567",
    });

    expect(res.status).toBe(400);
  });

  it("returns 409 when two registrations race", async () => {
    const payload = {
      email: "race@example.com",
      password: "passw0rd!",
      displayName: "竞争",
    };

    const [first, second] = await Promise.all([
      post("/api/auth/register").send(payload),
      post("/api/auth/register").send(payload),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password", async () => {
    await post("/api/auth/register").send(credentials());
    const res = await post("/api/auth/login").send({
      email: "reader@example.com",
      password: "passw0rd!",
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("reader@example.com");
  });

  it("rejects a wrong password with a generic message", async () => {
    await post("/api/auth/register").send(credentials());
    const res = await post("/api/auth/login").send({
      email: "reader@example.com",
      password: "wrong-password",
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("邮箱或密码错误");
  });

  it("rate limits after five failures, even for the right password", async () => {
    await post("/api/auth/register").send(credentials());

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const res = await post("/api/auth/login").send({
        email: "reader@example.com",
        password: "wrong-password",
      });
      expect(res.status).toBe(401);
    }

    const blocked = await post("/api/auth/login").send({
      email: "reader@example.com",
      password: "passw0rd!",
    });
    expect(blocked.status).toBe(429);
  });
});

describe("session endpoints", () => {
  it("returns the current user and logs out", async () => {
    const agent = request.agent(createApp());

    await agent.post("/api/auth/register").set("Origin", ORIGIN).send(credentials());
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.displayName).toBe("读者");

    const logout = await agent.post("/api/auth/logout").set("Origin", ORIGIN);
    expect(logout.status).toBe(204);

    const after = await agent.get("/api/auth/me");
    expect(after.status).toBe(401);
  });

  it("rejects /me without a session", async () => {
    const res = await request(createApp()).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("请先登录");
  });

  it("rejects state-changing requests without an Origin header", async () => {
    const res = await request(createApp()).post("/api/auth/register").send(credentials());
    expect(res.status).toBe(403);
  });
});
