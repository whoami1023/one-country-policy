import { asc } from "drizzle-orm";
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
