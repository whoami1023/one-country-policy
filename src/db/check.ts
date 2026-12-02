import { eq } from "drizzle-orm";

import { closeDb, db, pool } from "./client.js";
import { appMeta } from "./schema.js";

const KEY = "health-check";

async function main(): Promise<void> {
  const { rows } = await pool.query<{ version: string }>("select version()");
  console.log(`connected: ${rows[0]?.version ?? "unknown"}`);

  const value = { ok: true, checkedAt: new Date().toISOString() };

  await db
    .insert(appMeta)
    .values({ key: KEY, value })
    .onConflictDoUpdate({
      target: appMeta.key,
      set: { value, updatedAt: new Date() },
    });

  const row = await db.query.appMeta.findFirst({
    where: eq(appMeta.key, KEY),
  });

  console.log(`round trip: ${JSON.stringify(row)}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
