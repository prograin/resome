import { eq } from "drizzle-orm";
import { academySettings } from "./schema/settings.js";

export async function readRankingsVisible(db) {
  const [settings] = await db.select().from(academySettings).where(eq(academySettings.id, 1));
  return settings?.rankingsVisible ?? true;
}

export async function writeRankingsVisible(db, rankingsVisible) {
  await db
    .insert(academySettings)
    .values({ id: 1, rankingsVisible })
    .onConflictDoUpdate({ target: academySettings.id, set: { rankingsVisible } });
}
