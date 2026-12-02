import { afterAll, beforeEach } from "vitest";

process.env["DATABASE_URL"] =
  process.env["TEST_DATABASE_URL"] ??
  "postgres://postgres:postgres@localhost:5432/one_country_policy_test";
process.env["NODE_ENV"] = "test";
process.env["APP_ORIGIN"] = "http://localhost:5173";

beforeEach(async () => {
  const { pool } = await import("../src/db/client.js");
  await pool.query("truncate table sessions, users, countries, reports cascade");
});

afterAll(async () => {
  const { pool } = await import("../src/db/client.js");
  await pool.end();
});
