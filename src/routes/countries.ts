import { asc, eq } from "drizzle-orm";
import { Router } from "express";

import { requireAuth } from "../auth/middleware.js";
import { db } from "../db/client.js";
import { countries } from "../db/schema.js";

export const countriesRouter: Router = Router();

countriesRouter.get("/", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      id: countries.id,
      code: countries.code,
      name: countries.name,
      sortOrder: countries.sortOrder,
    })
    .from(countries)
    .orderBy(asc(countries.sortOrder), asc(countries.name));

  res.json({ countries: rows });
});

countriesRouter.get("/:code", requireAuth, async (req, res) => {
  const rawCode = req.params["code"];
  const code = (Array.isArray(rawCode) ? (rawCode[0] ?? "") : (rawCode ?? ""))
    .trim()
    .toUpperCase();

  const [row] = await db
    .select({
      id: countries.id,
      code: countries.code,
      name: countries.name,
      sortOrder: countries.sortOrder,
    })
    .from(countries)
    .where(eq(countries.code, code))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "国家不存在" });
    return;
  }

  res.json({ country: row });
});
