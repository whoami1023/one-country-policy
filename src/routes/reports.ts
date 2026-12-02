import { and, desc, eq } from "drizzle-orm";import { Router } from "express";

import { requireAdmin, requireAuth } from "../auth/middleware.js";
import { db } from "../db/client.js";
import { countries, reports } from "../db/schema.js";
import {
  countPoints,
  formatIssue,
  reportInputSchema,
  type StoredSection,
} from "../reports/schema.js";

function readParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""))
    .trim()
    .toUpperCase();
}

function normalizeIssue(value: string | string[] | undefined): string {
  return readParam(value);
}

async function findCountry(code: string) {
  const [row] = await db
    .select({ id: countries.id, code: countries.code, name: countries.name })
    .from(countries)
    .where(eq(countries.code, code))
    .limit(1);

  return row ?? null;
}

export const countryReportsRouter: Router = Router();

countryReportsRouter.get("/:code/reports", requireAuth, async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const rows = await db
    .select({
      id: reports.id,
      label: reports.issueLabel,
      dateRange: reports.dateRange,
      headline: reports.headline,
      summary: reports.summary,
      tags: reports.tags,
      points: reports.points,
      status: reports.status,
      publishedAt: reports.publishedAt,
    })
    .from(reports)
    .where(
      and(eq(reports.countryId, country.id), eq(reports.status, "published")),
    )
    .orderBy(desc(reports.publishedAt), desc(reports.issueLabel));

  res.json({ reports: rows });
});

countryReportsRouter.get("/:code/reports/:issue", requireAuth, async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const [row] = await db
    .select()
    .from(reports)
    .where(
      and(
        eq(reports.countryId, country.id),
        eq(reports.issueLabel, normalizeIssue(req.params["issue"])),
        eq(reports.status, "published"),
      ),
    )
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "期次不存在" });
    return;
  }

  res.json({
    report: {
      id: row.id,
      issueLabel: row.issueLabel,
      dateRange: row.dateRange,
      headline: row.headline,
      summary: row.summary,
      deck: row.deck,
      tags: row.tags,
      points: row.points,
      status: row.status,
      sections: row.sections,
      publishedAt: row.publishedAt,
    },
  });
});

export const adminReportsRouter: Router = Router();

adminReportsRouter.use(requireAuth, requireAdmin);

adminReportsRouter.get("/:code/reports", async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const rows = await db
    .select({
      id: reports.id,
      label: reports.issueLabel,
      dateRange: reports.dateRange,
      headline: reports.headline,
      summary: reports.summary,
      tags: reports.tags,
      points: reports.points,
      status: reports.status,
      publishedAt: reports.publishedAt,
      updatedAt: reports.updatedAt,
    })
    .from(reports)
    .where(eq(reports.countryId, country.id))
    .orderBy(desc(reports.updatedAt));

  res.json({ reports: rows });
});

adminReportsRouter.post("/:code/reports", async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const parsed = reportInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: `内容格式不正确：${formatIssue(parsed.error)}` });
    return;
  }

  const input = parsed.data;
  const issueLabel = input.issueLabel.toUpperCase();
  const sections: StoredSection[] = input.sections.map((section, index) => ({
    ...section,
    id: `s${index + 1}`,
  }));
  const points = countPoints(input);

  const [saved] = await db
    .insert(reports)
    .values({
      countryId: country.id,
      issueLabel,
      dateRange: input.dateRange,
      headline: input.headline,
      summary: input.summary,
      deck: input.deck,
      tags: input.tags,
      sections,
      points,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [reports.countryId, reports.issueLabel],
      set: {
        dateRange: input.dateRange,
        headline: input.headline,
        summary: input.summary,
        deck: input.deck,
        tags: input.tags,
        sections,
        points,
        publishedAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning({
      id: reports.id,
      issueLabel: reports.issueLabel,
      headline: reports.headline,
      status: reports.status,
    });

  if (!saved) {
    res.status(500).json({ error: "保存失败" });
    return;
  }

  res.status(201).json({ report: saved });
});

adminReportsRouter.patch("/:code/reports/:issue", async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const status = (req.body as { status?: unknown } | undefined)?.status;

  if (status !== "draft" && status !== "published") {
    res.status(400).json({ error: "状态只能是 draft 或 published" });
    return;
  }

  const [updated] = await db
    .update(reports)
    .set({
      status,
      publishedAt: status === "published" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(reports.countryId, country.id),
        eq(reports.issueLabel, normalizeIssue(req.params["issue"])),
      ),
    )
    .returning({
      id: reports.id,
      issueLabel: reports.issueLabel,
      status: reports.status,
      publishedAt: reports.publishedAt,
    });

  if (!updated) {
    res.status(404).json({ error: "期次不存在" });
    return;
  }

  res.json({ report: updated });
});

adminReportsRouter.delete("/:code/reports/:issue", async (req, res) => {
  const country = await findCountry(readParam(req.params["code"]));

  if (!country) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  const [deleted] = await db
    .delete(reports)
    .where(
      and(
        eq(reports.countryId, country.id),
        eq(reports.issueLabel, normalizeIssue(req.params["issue"])),
      ),
    )
    .returning({ id: reports.id });

  if (!deleted) {
    res.status(404).json({ error: "期次不存在" });
    return;
  }

  res.status(204).end();
});
