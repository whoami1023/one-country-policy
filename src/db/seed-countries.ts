import { notInArray } from "drizzle-orm";

import { closeDb, db } from "./client.js";
import "./load-env.js";
import { countries } from "./schema.js";

const INITIAL_COUNTRIES = [
  { code: "NG", name: "尼日利亚" },
  { code: "GN", name: "几内亚" },
  { code: "NE", name: "尼日尔" },
  { code: "ET", name: "埃塞俄比亚" },
  { code: "SZ", name: "斯威士兰" },
  { code: "ZA", name: "南非" },
  { code: "CD", name: "刚果（金）" },
  { code: "ZW", name: "津巴布韦" },
  { code: "KE", name: "肯尼亚" },
  { code: "ZM", name: "赞比亚" },
  { code: "TZ", name: "坦桑尼亚" },
  { code: "AO", name: "安哥拉" },
] as const;

const CODES = INITIAL_COUNTRIES.map((country) => country.code);

async function seedCountries(): Promise<void> {
  const removed = await db
    .delete(countries)
    .where(notInArray(countries.code, [...CODES]))
    .returning({ code: countries.code });

  let synced = 0;

  for (const [index, item] of INITIAL_COUNTRIES.entries()) {
    await db
      .insert(countries)
      .values({ code: item.code, name: item.name, sortOrder: index + 1 })
      .onConflictDoUpdate({
        target: countries.code,
        set: { name: item.name, sortOrder: index + 1 },
      });

    synced += 1;
  }

  console.log(
    `国家列表已同步：写入 ${synced} 条，移除 ${removed.length} 条（${removed
      .map((row) => row.code)
      .join(", ")}）`,
  );
}

seedCountries()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
