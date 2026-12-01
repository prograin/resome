import { PageFrame } from "../../../../components/page-frame";
import { visibleStudentEmail } from "../../../../lib/student-auth/student-email";
import { notFound, redirect } from "next/navigation";
import { studentPaths } from "../../../../lib/student-auth/paths";
import { StudentDashboard } from "../../../../features/students/student-dashboard";
import { requireStudentSession } from "../../../../lib/student-auth/session";
import { getStudentRuntime } from "../../../../lib/student-auth/server";
import { listCourseDefinitions } from "../../../../lib/db/course-definitions";
import { readStudentLinksPage } from "../../../../lib/db/student-links";
import { readManagedStudent } from "../../../../lib/db/managed-student";
import { adminUsername, isStudentAdmin } from "../../../../lib/student-progress";
import { readDashboardProgress } from "../../../../lib/student-dashboard-data";
import { canRecordStudentScores } from "../../../../lib/student-account";
import { readRankingsVisible } from "../../../../lib/db/academy-settings";
import { hideStudentRankings } from "../../../../lib/ranking-visibility";

export async function DashboardPage({ searchParams, view = "overview" }) {
  const rawParams = (await searchParams) ?? {};
  const { user } = await requireStudentSession(
    {
      notifications: studentPaths.notifications,
      history: studentPaths.history,
      courses: studentPaths.courses,
    }[view],
  );
  const admin = isStudentAdmin(user);
  const statisticsVisible = admin || canRecordStudentScores(user);
  const studentView =
    admin &&
    !["profile", "password", "links", "notifications"].includes(view) &&
    Boolean(rawParams.student);
  const params = studentView ? rawParams : {};
  if (admin && view === "overview" && !params?.student) redirect(studentPaths.admin);
  const selected = studentView
    ? await readManagedStudent(getStudentRuntime().db, params.student, adminUsername())
    : null;
  if (studentView && !selected) notFound();
  const definitions =
    admin && view === "overview" ? await listCourseDefinitions(getStudentRuntime().db) : [];
  const studentId = studentView ? selected?.id : user.id;
  const rankingsVisible = admin || (await readRankingsVisible(getStudentRuntime().db));
  const rawProgress = await readDashboardProgress(studentId, view, statisticsVisible);
  const progress = rankingsVisible ? rawProgress : hideStudentRankings(rawProgress);
  const page = {
    overview: "academy-dashboard",
    chart: "academy-chart",
    history: "academy-history",
    courses: "academy-courses",
    goals: "academy-goals",
    profile: "academy-profile",
    password: "academy-password",
    links: "academy-links",
    notifications: "academy-notifications",
  }[view];

  return (
    <PageFrame page={page}>
      <StudentDashboard
        key={user.id}
        userId={user.id}
        username={user.username}
        statisticsVisible={statisticsVisible}
        profile={
          view === "profile"
            ? {
                username: user.username,
                email: visibleStudentEmail(user.email),
                firstName: user.firstName,
                lastName: user.lastName,
                github: user.github,
                telegram: user.telegram,
                linkedin: user.linkedin,
                website: user.website,
              }
            : undefined
        }
        view={view}
        progress={progress}
        studentsLinks={
          view === "links"
            ? await readStudentLinksPage(getStudentRuntime().db, adminUsername())
            : undefined
        }
        management={admin ? { selected, definitions } : null}
      />
    </PageFrame>
  );
}
