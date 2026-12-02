import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Placeholder table used to verify the database wiring end to end.
 * Replace it with real domain tables, then delete this one.
 */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AppMeta = typeof appMeta.$inferSelect;
export type NewAppMeta = typeof appMeta.$inferInsert;
