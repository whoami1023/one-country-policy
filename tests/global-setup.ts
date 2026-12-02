import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const DEFAULT_TEST_DATABASE_URL =
  "postgres://postgres:postgres@localhost:5432/one_country_policy_test";

export default async function globalSetup(): Promise<void> {
  const testUrl = new URL(
    process.env["TEST_DATABASE_URL"] ?? DEFAULT_TEST_DATABASE_URL,
  );
  const databaseName = testUrl.pathname.replace(/^\//, "");

  if (!databaseName) {
    throw new Error("TEST_DATABASE_URL must include a database name");
  }

  const adminUrl = new URL(testUrl.toString());
  adminUrl.pathname = "/postgres";

  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();

  try {
    const existing = await admin.query(
      "select 1 from pg_database where datname = $1",
      [databaseName],
    );

    if (existing.rowCount === 0) {
      const quoted = `"${databaseName.replaceAll('"', '""')}"`;
      await admin.query(`create database ${quoted}`);
    }
  } finally {
    await admin.end();
  }

  const client = new Client({ connectionString: testUrl.toString() });
  await client.connect();

  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  } finally {
    await client.end();
  }
}
