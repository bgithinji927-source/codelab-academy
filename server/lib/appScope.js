const { getStaticCourses } = require("./catalog");

const CODELAB_APP_ID = "codelab-academy";

async function getCodeLabUserScope() {
  const courses = await getStaticCourses();
  const courseIds = [...new Set((courses || []).map((course) => String(course?.id || "").trim()).filter(Boolean))];
  const legacyCourseMemberships = courseIds.length
    ? [
        { "currentCourse.id": { $in: courseIds } },
        { "courseProgress.courseId": { $in: courseIds } },
        { "lessonSessions.courseId": { $in: courseIds } },
        { "learningAssessments.courseId": { $in: courseIds } },
        { "waitlistedCourses.courseId": { $in: courseIds } },
      ]
    : [];
  const legacyUserMembership = legacyCourseMemberships.length
    ? {
        $and: [
          {
            $or: [
              { appMemberships: { $exists: false } },
              { appMemberships: null },
              { appMemberships: { $size: 0 } },
            ],
          },
          { $or: legacyCourseMemberships },
        ],
      }
    : null;

  return {
    filter: {
      $or: [
        { appMemberships: CODELAB_APP_ID },
        ...(legacyUserMembership ? [legacyUserMembership] : []),
      ],
    },
    courseIds,
  };
}

async function ensureCodeLabMembership(user) {
  if (!user) return user;
  const memberships = Array.isArray(user.appMemberships) ? user.appMemberships : [];
  if (memberships.includes(CODELAB_APP_ID)) return user;
  user.appMemberships = [...new Set([...memberships, CODELAB_APP_ID])];
  await user.save();
  return user;
}

module.exports = {
  CODELAB_APP_ID,
  ensureCodeLabMembership,
  getCodeLabUserScope,
};
