import { existsSync } from "node:fs";
import path from "node:path";

import express from "express";

import { requireSameOrigin } from "./auth/middleware.js";
import { env } from "./env.js";
import { adminCountriesRouter } from "./routes/admin-countries.js";
import { adminUsersRouter } from "./routes/admin-users.js";
import { authRouter } from "./routes/auth.js";
import { countriesRouter } from "./routes/countries.js";
import {
  adminReportsRouter,
  countryReportsRouter,
} from "./routes/reports.js";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", requireSameOrigin);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/countries", countryReportsRouter);
  app.use("/api/countries", countriesRouter);
  app.use("/api/admin/users", adminUsersRouter);
  app.use("/api/admin/countries", adminReportsRouter);
  app.use("/api/admin/countries", adminCountriesRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "接口不存在" });
  });

  if (env.isProduction) {
    const webRoot = path.resolve(process.cwd(), "dist/web");

    if (existsSync(webRoot)) {
      const indexHtml = path.join(webRoot, "index.html");

      app.use(express.static(webRoot, { index: false, maxAge: "1h" }));

      // Client-side routing: send index.html for any non-API GET request.
      app.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") {
          next();
          return;
        }
        res.sendFile(indexHtml);
      });
    }
  }

  app.use((_req, res) => {
    res.status(404).json({ error: "接口不存在" });
  });

  const errorHandler: express.ErrorRequestHandler = (error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: "服务器内部错误" });
  };
  app.use(errorHandler);

  return app;
}
// body limit raised for long-form article payloads
