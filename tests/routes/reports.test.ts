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
      email: `report-${role}-${counter}@example.com`,
      passwordHash: await hashPassword(PASSWORD),
      displayName: `report-${counter}`,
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

async function makeCountry(code = "TZ", name = "坦桑尼亚") {
  const [row] = await db
    .insert(countries)
    .values({ code, name, sortOrder: 1 })
    .returning();
  if (!row) throw new Error("failed to create country");
  return row;
}

function payload(issueLabel = "2026-w49") {  return {
    issueLabel,
    dateRange: "11-23 — 11-30",
    headline: "测试焦点",
    summary: "测试摘要",
    deck: "测试导语",
    tags: [{ label: "涉华", tone: "new" }],
    sections: [
      {
        kind: "hot",
        no: "一",
        title: "风暴眼",
        hint: "本周头条",
        items: [
          {
            title: "头条一",
            body: "内容一",
            tag: { label: "涉华", tone: "new" },
            date: "2026-11-24",
            url: "https://example.com/a",
            why: "直接影响中资项目与本周舆论。",
          },
        ],
      },
      {
        kind: "topic",
        no: "二",
        title: "专题聚合",
        topics: [
          {
            title: "专题",
            dek: "描述",
            status: "跟踪中",
            events: [
              {
                date: "11-24",
                title: "事件",
                category: "project",
                url: "https://example.com/e1",
              },
            ],
          },
          {
            title: "第二个专题",
            dek: "描述二",
            status: "观望",
            events: [
              {
                date: "11-25",
                title: "事件二",
                category: "external",
                url: "https://example.com/e2",
              },
            ],
          },
        ],
      },
      {
        kind: "judgments",
        no: "三",
        title: "棋局前瞻",
        items: [
          {
            title: "判断",
            body: "内容",
            confidence: "中",
            chinaExposure: ["风暴眼：事件一"],
            watch: ["跟踪一"],
          },
        ],
      },
      {
        kind: "points",
        no: "四",
        title: "项目前线",
        items: [
          {
            title: "项目",
            body: "内容",
            date: "2026-11-24",
            url: "https://example.com/p",
            original: "Original source sentence.",
            translation: "原文的中文译文。",
          },
        ],
      },
    ],
  };
}

beforeEach(() => {
  resetLoginRateLimits();
});

describe("report API", () => {
  it("requires authentication to read", async () => {
    const res = await request(createApp()).get("/api/countries/TZ/reports");
    expect(res.status).toBe(401);
  });

  it("stores a pasted report as a draft and lists it after publishing", async () => {
    await makeCountry();
    const admin = await makeUser("admin");
    const adminAgent = await loginAs(admin.email);

    const created = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());

    expect(created.status).toBe(201);
    expect(created.body.report.issueLabel).toBe("2026-W49");
    expect(created.body.report.status).toBe("draft");

    const user = await makeUser("user");
    const userAgent = await loginAs(user.email);
    const draftList = await userAgent.get("/api/countries/tz/reports");
    expect(draftList.body.reports).toHaveLength(0);

    const published = await adminAgent
      .patch("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN)
      .send({ status: "published" });
    expect(published.status).toBe(200);

    const list = await userAgent.get("/api/countries/tz/reports");

    expect(list.status).toBe(200);
    expect(list.body.reports).toHaveLength(1);
    expect(list.body.reports[0].label).toBe("2026-W49");
    expect(list.body.reports[0].points).toBe(5);
    expect(list.body.reports[0].headline).toBe("测试焦点");
  });

  it("shows drafts to admins only", async () => {
    await makeCountry();
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);
    await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());

    const adminList = await agent.get("/api/admin/countries/tz/reports");
    expect(adminList.body.reports).toHaveLength(1);
    expect(adminList.body.reports[0].status).toBe("draft");

    const detail = await agent.get("/api/countries/tz/reports/2026-w49");
    expect(detail.status).toBe(404);

    await agent
      .patch("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN)
      .send({ status: "published" });

    const visible = await agent.get("/api/countries/tz/reports/2026-w49");
    expect(visible.status).toBe(200);

    await agent
      .patch("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN)
      .send({ status: "draft" });

    const hidden = await agent.get("/api/countries/tz/reports/2026-w49");
    expect(hidden.status).toBe(404);
  });

  it("returns the full report with section anchors", async () => {
    await makeCountry();
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);
    await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());
    await agent
      .patch("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN)
      .send({ status: "published" });

    const res = await agent.get("/api/countries/tz/reports/2026-w49");

    expect(res.status).toBe(200);
    expect(res.body.report.deck).toBe("测试导语");
    expect(res.body.report.sections).toHaveLength(4);
    expect(
      res.body.report.sections.map((section: { id: string }) => section.id),
    ).toEqual(["s1", "s2", "s3", "s4"]);
  });

  it("replaces an existing issue on the same label", async () => {
    await makeCountry();
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);

    await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());
    await agent
      .patch("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN)
      .send({ status: "published" });

    const updated = await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send({ ...payload(), headline: "改过的焦点" });

    expect(updated.status).toBe(201);

    const list = await agent.get("/api/countries/tz/reports");
    expect(list.body.reports).toHaveLength(1);
    expect(list.body.reports[0].headline).toBe("改过的焦点");
  });

  it("rejects normal users and invalid documents", async () => {
    await makeCountry();
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const forbidden = await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());
    expect(forbidden.status).toBe(403);

    const admin = await makeUser("admin");
    const adminAgent = await loginAs(admin.email);

    const missing = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send({ issueLabel: "2026-w49", headline: "x" });
    expect(missing.status).toBe(400);

    const badLabel = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send({ ...payload(), issueLabel: "第49期" });
    expect(badLabel.status).toBe(400);

    const missingUrl = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstHot = missingUrl.sections[0]?.items[0];
    if (firstHot) delete firstHot["url"];

    const badSource = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingUrl);
    expect(badSource.status).toBe(400);

    const badUrl = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstBad = badUrl.sections[0]?.items[0];
    if (firstBad) firstBad["url"] = "not-a-url";
    const invalidUrl = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(badUrl);
    expect(invalidUrl.status).toBe(400);

    const missingPointsUrl = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstPoint = missingPointsUrl.sections[3]?.items[0];
    if (firstPoint) delete firstPoint["url"];
    const badPoint = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingPointsUrl);
    expect(badPoint.status).toBe(400);

    const missingOriginal = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstSource = missingOriginal.sections[3]?.items[0];
    if (firstSource) delete firstSource["original"];
    const badOriginal = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingOriginal);
    expect(badOriginal.status).toBe(400);

    const missingEventUrl = payload() as unknown as {
      sections: Array<{
        topics?: Array<{ events: Array<Record<string, unknown>> }>;
      }>;
    };
    const firstEvent = missingEventUrl.sections[1]?.topics?.[0]?.events[0];
    if (firstEvent) delete firstEvent["url"];
    const badEvent = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingEventUrl);
    expect(badEvent.status).toBe(400);

    const missingWhy = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstWhy = missingWhy.sections[0]?.items[0];
    if (firstWhy) delete firstWhy["why"];
    const badWhy = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingWhy);
    expect(badWhy.status).toBe(400);

    const missingExposure = payload() as unknown as {
      sections: Array<{ items: Array<Record<string, unknown>> }>;
    };
    const firstJudgment = missingExposure.sections[2]?.items[0];
    if (firstJudgment) delete firstJudgment["chinaExposure"];
    const badExposure = await adminAgent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(missingExposure);
    expect(badExposure.status).toBe(400);
  });

  it("deletes an issue", async () => {
    await makeCountry();
    const admin = await makeUser("admin");
    const agent = await loginAs(admin.email);
    await agent
      .post("/api/admin/countries/tz/reports")
      .set("Origin", ORIGIN)
      .send(payload());

    const removed = await agent
      .delete("/api/admin/countries/tz/reports/2026-w49")
      .set("Origin", ORIGIN);
    expect(removed.status).toBe(204);

    const detail = await agent.get("/api/countries/tz/reports/2026-w49");
    expect(detail.status).toBe(404);
    expect(detail.body.error).toBe("期次不存在");
  });

  it("returns 404 for an unknown country", async () => {
    const user = await makeUser("user");
    const agent = await loginAs(user.email);

    const res = await agent.get("/api/countries/ZZ/reports");
    expect(res.status).toBe(404);
  });
});
