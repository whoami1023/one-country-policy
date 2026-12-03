import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ORIGIN = "http://localhost:5173";
const CACHE = "tmp-updates.json";

const targets: Record<string, string> = {
  "日本：TBA 与藤田建设洽谈投资合作":
    "https://www.tba.go.tz/news/tba-opens-doors-for-investment-partnership-with-japan-s-fujita-corporation",
  "中企协会发布首份 CSR 报告与“就业快车”":
    "https://www.chinadaily.com.cn/a/202611/27/WS6b093772e4b03ebf8519f0d5.html",
  "中方鼓励纺织与农产品本地加工":
    "https://www.chinadaily.com.cn/a/202611/27/WS6b08edebe4b03ebf8519eff3.html",
  "总统推进和解与修宪时间表，委员会成员尚未公布":
    "https://thechanzo.com/2026/11/25/chadema-sets-conditions-for-samias-reconciliation-talks-free-lissu-first-bring-in-neutral-mediator",
  "Lissu 案进入上诉拉锯":
    "https://www.dw.com/en/africas-opposition-voices-face-growing-pressure/a-80063893",
};

const BOILERPLATE =
  /(subscribe|newsletter|cookie|sign up|sign in|share this|advertisement|all rights reserved|copyright|read more|follow us|download the app|privacy policy|terms of service|accept all|cookie settings)/i;

function decode(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&mdash;/g, " - ")
    .replace(/&ndash;/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
}

function extract(html: string): string {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");
  const seen = new Set<string>();
  return [...cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => decode(match[1] ?? ""))
    .filter((text) => {
      if (text.length < 60 || BOILERPLATE.test(text)) return false;
      const key = text.slice(0, 80);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join("\n\n");
}

async function translate(text: string): Promise<string> {
  const parts: string[] = [];
  for (let index = 0; index < text.length; index += 800) {
    const chunk = text.slice(index, index + 800);
    let translated = "";
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        const url =
          "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" +
          encodeURIComponent(chunk);
        const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
        if (response.ok) {
          const data = (await response.json()) as unknown;
          if (Array.isArray(data) && Array.isArray(data[0])) {
            translated = (data[0] as Array<Array<unknown>>)
              .map((row) => (typeof row[0] === "string" ? row[0] : ""))
              .join("");
            break;
          }
        }
      } catch {
        // retry
      }
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
    if (!translated) throw new Error(`chunk ${index} failed`);
    parts.push(translated);
    await new Promise((resolve) => setTimeout(resolve, 800));
  }
  return parts.join("");
}

let updates = new Map<string, { original: string; translation: string }>();
if (existsSync(CACHE)) {
  updates = new Map(Object.entries(JSON.parse(readFileSync(CACHE, "utf8"))));
  console.log("loaded cache", updates.size);
} else {
  for (const [title, url] of Object.entries(targets)) {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });
    if (!response.ok) {
      console.log("fetch failed", title, response.status);
      continue;
    }
    const text = extract(await response.text());
    if (text.length < 300) continue;
    console.log("translating", title, text.length);
    updates.set(title, { original: text, translation: await translate(text) });
  }
  writeFileSync(CACHE, JSON.stringify(Object.fromEntries(updates), null, 2));
}

const login = await fetch(`${ORIGIN}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: ORIGIN },
  body: JSON.stringify({ email: "admin@example.com", password: "change-me-please" }),
});
const cookie = (login.headers.getSetCookie?.() ?? [])
  .find((value) => value.startsWith("sid="))
  ?.split(";")[0] ?? "";

const detail = await fetch(`${ORIGIN}/api/countries/tz/reports/2026-w49`, {
  headers: { Cookie: cookie },
});
const { report } = await detail.json();

const sections = report.sections.map((section: any) => {
  if (section.kind !== "points") return section;
  return {
    ...section,
    items: section.items.map((item: any) => {
      const update = updates.get(item.title);
      return update ? { ...item, ...update } : item;
    }),
  };
});

const body = {
  issueLabel: report.issueLabel,
  dateRange: report.dateRange,
  headline: report.headline,
  summary: report.summary,
  deck: report.deck,
  tags: report.tags,
  sections,
};

const saved = await fetch(`${ORIGIN}/api/admin/countries/tz/reports`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: ORIGIN, Cookie: cookie },
  body: JSON.stringify(body),
});
console.log("updated:", updates.size, "save:", saved.status, await saved.text());
