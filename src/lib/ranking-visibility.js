export function hideStudentRankings(progress) {
  if (!progress) return progress;
  const omitRanks = ({
    rank,
    overallRank,
    courseRank,
    previousRank,
    previousCourseRank,
    ...rest
  }) => rest;
  return {
    ...progress,
    rankingsVisible: false,
    ...(progress.score ? { score: omitRanks(progress.score) } : {}),
    ...(progress.courses
      ? {
          courses: progress.courses.map((course) => ({
            ...omitRanks(course),
            rankingsVisible: false,
          })),
        }
      : {}),
    ...(progress.weekly
      ? { weekly: { stats: progress.weekly.stats ? omitRanks(progress.weekly.stats) : null } }
      : {}),
  };
}
