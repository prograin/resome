import { boolean, integer, pgTable } from "drizzle-orm/pg-core";

export const academySettings = pgTable("academy_settings", {
  id: integer().primaryKey(),
  rankingsVisible: boolean("rankings_visible").notNull().default(true),
});
