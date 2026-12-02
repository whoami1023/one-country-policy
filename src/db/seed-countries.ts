import { closeDb, db } from "./client.js";
import "./load-env.js";
import { countries } from "./schema.js";

const INITIAL_COUNTRIES = [
  { code: "TZ", name: "坦桑尼亚" },
  { code: "EG", name: "埃及" },
  { code: "NG", name: "尼日利亚" },
  { code: "ZA", name: "南非" },
  { code: "KE", name: "肯尼亚" },
  { code: "DZ", name: "阿尔及利亚" },
  { code: "MA", name: "摩洛哥" },
] as const;

async function seedCountries(): Promise<void> {
  let inserted = 0;

  for (const [index, item] of INITIAL_COUNTRIES.entries()) {
    const rows = await db
      .insert(countries)
      .values({ code: item.code, name: item.name, sortOrder: index + 1 })
      .onConflictDoNothing({ target: countries.code })
      .returning({ id: countries.id });

    if (rows.length > 0) inserted += 1;
  }

  console.log(
    `国家数据：新增 ${inserted} 条，已存在 ${INITIAL_COUNTRIES.length - inserted} 条`,
  );
}

seedCountries()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
