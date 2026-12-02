import express from "express";

import { requireSameOrigin } from "./auth/middleware.js";
import { adminUsersRouter } from "./routes/admin-users.js";
import { authRouter } from "./routes/auth.js";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));
  app.use("/api", requireSameOrigin);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/admin/users", adminUsersRouter);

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
