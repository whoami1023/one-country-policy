import "./db/load-env.js";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Copy .env.example to .env and start the local database with \`npm run db:up\`.`,
    );
  }
  return value;
}

function positiveNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number, got "${raw}"`);
  }
  return value;
}

const nodeEnv = process.env["NODE_ENV"] ?? "development";

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: positiveNumber("PORT", 3000),
  databaseUrl: required("DATABASE_URL"),
  sessionTtlMs: positiveNumber("SESSION_TTL_HOURS", 168) * 60 * 60 * 1000,
  appOrigin: (process.env["APP_ORIGIN"] ?? "http://localhost:5173").replace(/\/+$/, ""),
} as const;
