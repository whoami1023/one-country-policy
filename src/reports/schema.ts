import { z } from "zod";

export const tagSchema = z.object({
  label: z.string().trim().min(1).max(20),
  tone: z.enum(["new", "talk", "gap", "out", "none"]),
});

const itemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
  tag: tagSchema.optional(),
});

const sourcedItemSchema = itemSchema.extend({
  date: z.string().trim().min(1).max(40),
  url: z.string().trim().url("原文链接需为完整 URL").max(500),
});

const hotItemSchema = sourcedItemSchema.extend({
  why: z.string().trim().min(1).max(600),
});

const pointItemSchema = sourcedItemSchema.extend({
  original: z.string().trim().min(1).max(50000),
  translation: z.string().trim().min(1).max(50000),
});
const judgmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
  confidence: z.enum(["高", "中", "低"]),
  chinaExposure: z.array(z.string().trim().min(1).max(300)).min(1).max(10),
  watch: z.array(z.string().trim().min(1).max(300)).min(1).max(10),
});

const eventSchema = z.object({
  date: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(300),
  note: z.string().trim().max(1000).optional(),
  category: z.enum(["project", "policy", "external", "china", "out"]),
  url: z.string().trim().url("原文链接需为完整 URL").max(500),
});

const topicSchema = z.object({
  title: z.string().trim().min(1).max(120),
  dek: z.string().trim().min(1).max(1000),
  status: z.string().trim().min(1).max(20),
  events: z.array(eventSchema).min(1).max(50),
});

const sectionBase = {
  no: z.string().trim().min(1).max(2),
  title: z.string().trim().min(1).max(20),
  hint: z.string().trim().max(80).optional(),
};

export const sectionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("hot"),
    ...sectionBase,
    items: z.array(hotItemSchema).min(1).max(30),
  }),
  z.object({
    kind: z.literal("topic"),
    ...sectionBase,
    topics: z.array(topicSchema).min(1).max(5),
  }),
  z.object({
    kind: z.literal("judgments"),
    ...sectionBase,
    overview: z.string().trim().max(1500).optional(),
    items: z.array(judgmentSchema).min(1).max(20),
  }),
  z.object({
    kind: z.literal("points"),
    ...sectionBase,
    items: z.array(pointItemSchema).min(1).max(30),
  }),
]);

export const reportInputSchema = z.object({
  issueLabel: z
    .string()
    .trim()
    .regex(/^\d{4}-w\d{2}$/i, "期次格式应为 2026-W49"),
  dateRange: z.string().trim().min(1).max(60),
  headline: z.string().trim().min(1).max(120),
  summary: z.string().trim().max(300).default(""),
  deck: z.string().trim().max(600).default(""),
  tags: z.array(tagSchema).max(6).default([]),
  sections: z.array(sectionSchema).min(1).max(12),
});

export type ReportInput = z.infer<typeof reportInputSchema>;
export type ReportSectionInput = z.infer<typeof sectionSchema>;
export type StoredSection = ReportSectionInput & { id: string };
export type StoredTag = z.infer<typeof tagSchema>;

/** Number of edit points, shown in the issue archive. */
export function countPoints(input: ReportInput): number {
  let total = 0;

  for (const section of input.sections) {
    if (section.kind === "topic") {
      total += section.topics.reduce(
        (sum, topic) => sum + topic.events.length,
        0,
      );
    } else {
      total += section.items.length;
    }
  }

  return total;
}

export function formatIssue(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "未知错误";
  const path = first.path.join(".");
  return path ? `${path}: ${first.message}` : first.message;
}
