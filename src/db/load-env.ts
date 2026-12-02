import { existsSync } from "node:fs";

// Load .env when DATABASE_URL is not already provided by the environment.
if (!process.env["DATABASE_URL"] && existsSync(".env")) {
  process.loadEnvFile(".env");
}
