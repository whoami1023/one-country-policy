import { readFileSync } from "node:fs";

import { reportInputSchema } from "../../../src/reports/schema.js";

const path = process.argv[2];

if (!path) {
  console.error("用法: npx tsx skills/tanzania-weekly-report/scripts/validate-report.ts <file.json>");
  process.exit(1);
}

let document: unknown;

try {
  document = JSON.parse(readFileSync(path, "utf8"));
} catch (error) {
  console.error(`JSON 解析失败: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}

const parsed = reportInputSchema.safeParse(document);

if (!parsed.success) {
  console.error("校验失败：");
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  }
  process.exit(1);
}

const report = parsed.data;
const kinds = report.sections.map((section) => section.kind);
const expected = [
  "hot",
  "topic",
  "judgments",
  "points",
  "points",
  "points",
  "points",
  "points",
];

if (report.sections.length !== 8) {
  console.error(`板块数量应为 8，当前 ${report.sections.length}`);
  process.exit(1);
}

if (kinds.join(",") !== expected.join(",")) {
  console.error(`板块顺序应为 ${expected.join(" / ")}，当前 ${kinds.join(" / ")}`);
  process.exit(1);
}

let hot = 0;
let topics = 0;
let events = 0;
let judgments = 0;
let points = 0;

for (const section of report.sections) {
  if (section.kind === "hot") hot += section.items.length;
  if (section.kind === "judgments") judgments += section.items.length;
  if (section.kind === "points") points += section.items.length;
  if (section.kind === "topic") {
    topics += section.topics.length;
    events += section.topics.reduce((sum, topic) => sum + topic.events.length, 0);
  }
}

if (hot < 3 || hot > 5) {
  console.error(`风暴眼条目应为 3-5 条，当前 ${hot}`);
  process.exit(1);
}

console.log(`✅ 校验通过: ${path}`);
console.log(
  `   ${report.issueLabel} · ${report.dateRange} · 风暴眼 ${hot} · 专题 ${topics}（节点 ${events}）· 棋局 ${judgments} · 要点 ${points}`,
);
