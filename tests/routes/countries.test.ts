import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { resetLoginRateLimits } from "../../src/auth/rate-limit.js";
import { hashPassword } from "../../src/auth/password.js";
import { db } from "../../src/db/client.js";
import { countries, users } from "../../src/db/schema.js";

const ORIGIN = "http://localhost:5173";
const PASSWORD = "passw0rd!";

let counter = 0;

async function makeUser(
  role: "admin" | "user",
): Promise<typeof users.$inferSelect> {
  counter += 1;
  const [row] = await db
    .insert(users)
    .values({
      email: `country-${role}-${counter}@example.com`,
      passwordHash: await hashPassword(PASSWORD),
      displayName: `country-${counter}`,
      role,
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

async function makeCountry(code: string, name: string, sortOrder: number) {
  await db.insert(countries).values({ code, name, sortOrder });
}

beforeEach(() => {
  resetLoginRateLimits();
});

describe("GET /api/countries", () => {
  it("requires a logged in user", async () => {
    const res = await request(createApp()).get("/api/countries");
    expect(res.status).toBe(401);
  });

  it("returns countries ordered by sortOrder", async () => {
    await makeCountry("KE", "肯尼亚", 2);
    await makeCountry("TZ", "坦桑尼亚", 1);
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent.get("/api/countries");

    expect(res.status).toBe(200);
    expect(res.body.countries.map((c: { code: string }) => c.code)).toEqual([
      "TZ",
      "KE",
    ]);
  });
});

describe("GET /api/countries/:code", () => {
  it("requires a logged in user", async () => {
    const res = await request(createApp()).get("/api/countries/TZ");
    expect(res.status).toBe(401);
  });

  it("returns a single country by code", async () => {
    await makeCountry("TZ", "坦桑尼亚", 1);
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent.get("/api/countries/tz");

    expect(res.status).toBe(200);
    expect(res.body.country.code).toBe("TZ");
    expect(res.body.country.name).toBe("坦桑尼亚");
  });

  it("returns 404 for an unknown code", async () => {
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent.get("/api/countries/ZZ");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("国家不存在");
  });
});

describe("POST /api/admin/countries", () => {
  it("forbids normal users", async () => {
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "GH", name: "加纳" });

    expect(res.status).toBe(403);
  });

  it("creates a country at the end of the list", async () => {
    await makeCountry("TZ", "坦桑尼亚", 1);
    await makeCountry("EG", "埃及", 2);
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "gh", name: " 加纳 " });

    expect(res.status).toBe(201);
    expect(res.body.country.code).toBe("GH");
    expect(res.body.country.name).toBe("加纳");
    expect(res.body.country.sortOrder).toBe(3);

    const list = await agent.get("/api/countries");
    expect(list.body.countries.map((c: { code: string }) => c.code)).toEqual([
      "TZ",
      "EG",
      "GH",
    ]);
  });

  it("rejects a duplicate code regardless of case", async () => {
    await makeCountry("GH", "加纳", 1);
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "gh", name: "加纳二" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("该国家已存在");
  });

  it("rejects a non two-letter code", async () => {
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "CHN", name: "中国" });

    expect(res.status).toBe(400);
  });

  it("rejects a two-letter code that is not an ISO country", async () => {
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "ZZ", name: "不存在的国家" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("未知的国家代码");
  });

  it("rejects a name longer than 40 characters", async () => {
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    const res = await agent
      .post("/api/admin/countries")
      .set("Origin", ORIGIN)
      .send({ code: "GH", name: "长".repeat(41) });

    expect(res.status).toBe(400);
  });
});
