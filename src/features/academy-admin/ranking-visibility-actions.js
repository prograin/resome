"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAcademyAdmin } from "../../lib/student-auth/admin-session";
import { getStudentRuntime } from "../../lib/student-auth/server";
import { limitStudentAction } from "../../lib/student-auth/action-limit";
import { writeRankingsVisible } from "../../lib/db/academy-settings";
import { studentPaths } from "../../lib/student-auth/paths";

export async function setRankingVisibility(_previous, form) {
  const { user } = await requireAcademyAdmin();
  const limited = await limitStudentAction(user.id, "profile");
  if (limited) return limited;
  const parsed = z.enum(["true", "false"]).safeParse(form.get("visible"));
  if (!parsed.success) return "invalid";
  try {
    await writeRankingsVisible(getStudentRuntime().db, parsed.data === "true");
  } catch (error) {
    console.error("Ranking visibility update failed", error.cause?.code ?? error.code);
    return "failed";
  }
  revalidatePath(studentPaths.dashboard, "layout");
  return "saved";
}
