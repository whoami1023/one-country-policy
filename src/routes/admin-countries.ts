import { max } from "drizzle-orm";
import { Router } from "express";

import { requireAdmin, requireAuth } from "../auth/middleware.js";
import { db } from "../db/client.js";
import { isUniqueViolation } from "../db/errors.js";
import { countries } from "../db/schema.js";
import { isIsoCountryCode } from "../lib/country-codes.js";

const CODE_PATTERN = /^[A-Z]{2}$/;
const MAX_NAME_LENGTH = 40;

export const adminCountriesRouter: Router = Router();

adminCountriesRouter.use(requireAuth, requireAdmin);

adminCountriesRouter.post("/", async (req, res) => {
  const body = (req.body ?? {}) as { code?: unknown; name?: unknown };

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!CODE_PATTERN.test(code)) {
    res.status(400).json({ error: "国家代码需为两位字母，如 TZ" });
    return;
  }
  if (!isIsoCountryCode(code)) {
    res.status(400).json({ error: "未知的国家代码" });
    return;
  }
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    res.status(400).json({ error: "国家名称长度需为 1–40 个字符" });
    return;
  }

  const [totals] = await db
    .select({ maxOrder: max(countries.sortOrder) })
    .from(countries);
  const sortOrder = Number(totals?.maxOrder ?? 0) + 1;

  try {
    const [created] = await db
      .insert(countries)
      .values({ code, name, sortOrder })
      .returning({
        id: countries.id,
        code: countries.code,
        name: countries.name,
        sortOrder: countries.sortOrder,
      });

    if (!created) throw new Error("insert returned no row");
    res.status(201).json({ country: created });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "该国家已存在" });
      return;
    }
    throw error;
  }
});
