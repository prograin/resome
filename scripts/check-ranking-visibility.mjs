import assert from "node:assert/strict";
import { createTestDatabase } from "./lib/test-database.mjs";
import { createStudentFixture } from "./students/fixture.mjs";
import { seedActivityData } from "./students/activity-data.mjs";
import { readRankingsVisible } from "../src/lib/db/academy-settings.js";
import { hideStudentRankings } from "../src/lib/ranking-visibility.js";
import { studentPaths } from "../src/lib/student-auth/paths.js";

const database = await createTestDatabase("ranking_visibility");
let fixture, student;
try {
  process.env.STUDENT_TEST_DATABASE_URL = database.url;
  fixture = await createStudentFixture();
  await seedActivityData(database.db, fixture);
  assert.equal(await readRankingsVisible(database.db), true);
  const sample = {
    score: { rank: 1, average: "4" },
    courses: [{ rank: 2, average: "3" }],
    weekly: {
      leaders: [{ username: "private" }],
      courseLeaders: [{ username: "private" }],
      stats: {
        overallRank: 1,
        previousRank: 3,
        courseRank: 2,
        previousCourseRank: 4,
        average: "4",
      },
    },
  };
  const hidden = hideStudentRankings(sample);
  for (const payload of [hidden.score, ...hidden.courses, hidden.weekly.stats]) {
    for (const key of ["rank", "overallRank", "previousRank", "courseRank", "previousCourseRank"])
      assert.equal(Object.hasOwn(payload, key), false);
  }
  assert.equal(hidden.weekly.leaders, undefined);
  assert.equal(hidden.weekly.courseLeaders, undefined);
  assert.equal(hidden.score.average, "4");
  assert.equal(sample.score.rank, 1, "redaction must not mutate admin data");
  const { page, context, browser, origin, admin, username, password, studentId } = fixture;
  const login = async (target, user) => {
    const response = await target.request.post(origin + "/api/auth/sign-in/username/", {
      headers: { Origin: origin },
      data: { username: user, password },
    });
    assert.equal(response.status(), 200);
  };
  await login(context, admin);
  student = await browser.newContext();
  await login(student, username);
  const studentPage = await student.newPage();
  await page.goto(origin + studentPaths.admin);
  const toggle = page.getByRole("switch", { name: "نمایش رتبه‌ها برای شاگردان" });
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  const capture = page.waitForRequest(
    (request) => request.method() === "POST" && Boolean(request.headers()["next-action"]),
  );
  await toggle.click();
  const request = await capture;
  await page.waitForFunction(
    () => document.querySelector('[role="switch"]')?.getAttribute("aria-checked") === "false",
  );
  assert.equal(await readRankingsVisible(database.db), false);
  await page.reload();
  assert.equal(await toggle.getAttribute("aria-checked"), "false");
  for (const route of [studentPaths.dashboard, studentPaths.chart]) {
    await studentPage.goto(origin + route);
    await studentPage.locator(".student-chart__metrics").waitFor();
    assert.equal(await studentPage.locator(".student-weekly-leaders").count(), 0);
    assert.equal(await studentPage.locator(".student-chart__average-value").count(), 2);
    assert.equal(await studentPage.locator(".student-chart--without-rankings").count(), 1);
  }
  await studentPage.goto(origin + studentPaths.courses);
  await studentPage.locator(".student-course").first().waitFor();
  assert.equal(
    (await studentPage.locator(".student-course").allTextContents()).some((text) =>
      text.includes("رتبهٔ شما"),
    ),
    false,
  );
  await page.goto(origin + studentPaths.dashboard + "?student=" + encodeURIComponent(studentId));
  await page.locator(".student-chart__metrics").waitFor();
  assert.equal(
    await page.locator(".student-chart__average-value").count(),
    4,
    "admin must retain ranks",
  );
  await student.request.post(request.url(), {
    headers: {
      Origin: origin,
      "next-action": request.headers()["next-action"],
      "content-type": request.headers()["content-type"],
    },
    data: request.postDataBuffer(),
  });
  assert.equal(
    await readRankingsVisible(database.db),
    false,
    "student replay must not change the setting",
  );
  await page.goto(origin + studentPaths.admin);
  await toggle.click();
  await page.waitForFunction(
    () => document.querySelector('[role="switch"]')?.getAttribute("aria-checked") === "true",
  );
  await studentPage.goto(origin + studentPaths.dashboard);
  await studentPage.locator(".student-weekly-leaders").waitFor();
  assert.equal(await studentPage.locator(".student-chart__average-value").count(), 4);
  console.log(
    "PASS persisted admin switch, student action replay denial, server redaction, hidden overall/course ranks and leaders, retained scores/admin access and restoring visibility.",
  );
} finally {
  await student?.close();
  try {
    await fixture?.close();
  } finally {
    await database.close();
  }
}
