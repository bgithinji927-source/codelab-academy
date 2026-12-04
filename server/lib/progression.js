const { isAdministrator } = require("./admin");
const courseConsolidation = require("../../src/data/courseConsolidation.json");

const DEFAULT_ENTRY_COURSE_ID = "python";

function entryCourseId() {
  return String(process.env.ENTRY_COURSE_ID || DEFAULT_ENTRY_COURSE_ID).trim() || DEFAULT_ENTRY_COURSE_ID;
}

function asPlainProgress(progress) {
  if (!progress) return null;
  return {
    courseId: String(progress.courseId || ""),
    courseTitle: progress.courseTitle || "",
    lessonsCompleted: Number(progress.lessonsCompleted) || 0,
    totalLessons: Number(progress.totalLessons) || 0,
    lastLessonIndex: Number(progress.lastLessonIndex) || 0,
    completedLessonIds: Array.isArray(progress.completedLessonIds) ? progress.completedLessonIds : [],
    lastAccessedAt: progress.lastAccessedAt || null,
    startedAt: progress.startedAt || null,
    completedAt: progress.completedAt || null,
    readyForNextCourse: Boolean(progress.readyForNextCourse),
    readinessSummary: progress.readinessSummary || "",
    readyAt: progress.readyAt || null,
    unlockedAt: progress.unlockedAt || null,
    unlockedBy: progress.unlockedBy || "",
  };
}

function isStarted(progress) {
  return Boolean(
    progress
    && (
      progress.startedAt
      || Number(progress.lessonsCompleted) > 0
      || Number(progress.lastLessonIndex) > 0
      || progress.lastAccessedAt
    )
  );
}

function isComplete(progress) {
  return Boolean(
    progress
    && Number(progress.totalLessons) > 0
    && Number(progress.lessonsCompleted) >= Number(progress.totalLessons)
  );
}

function isKaiReady(progress) {
  return Boolean(progress && progress.readyForNextCourse === true);
}

function getMigratedCourseProgress(user, courseId) {
  const course = courseConsolidation.courses.find((item) => String(item.id) === String(courseId));
  if (!course) return null;
  const targetLessonIds = course.lessons.map((lesson) => lesson.id);
  const targetLessonIdSet = new Set(targetLessonIds);
  const sourceProgress = (Array.isArray(user?.courseProgress) ? user.courseProgress : [])
    .filter((progress) => courseConsolidation.legacyCourseAliases[String(progress.courseId)] === String(courseId));
  if (!sourceProgress.length) return null;

  const mappedLessonIds = new Set();
  let estimatedCompleted = 0;
  sourceProgress.forEach((progress) => {
    const oldCourseId = String(progress.courseId);
    const completedIds = Array.isArray(progress.completedLessonIds) ? progress.completedLessonIds : [];
    let matchedCount = 0;
    completedIds.forEach((lessonId) => {
      const mapped = courseConsolidation.legacyLessonAliases[`${oldCourseId}:${lessonId}`];
      const newLessonId = mapped?.courseId === String(courseId) ? mapped.lessonId : null;
      if (newLessonId && targetLessonIdSet.has(newLessonId)) {
        mappedLessonIds.add(newLessonId);
        matchedCount += 1;
      } else if (oldCourseId === String(courseId) && targetLessonIdSet.has(String(lessonId))) {
        mappedLessonIds.add(String(lessonId));
        matchedCount += 1;
      }
    });
    const oldTotal = Math.max(1, Number(progress.totalLessons) || 36);
    const oldCompleted = Math.max(0, Number(progress.lessonsCompleted) || 0);
    const proportionalEstimate = Math.round((oldCompleted / oldTotal) * targetLessonIds.length);
    estimatedCompleted += Math.max(0, proportionalEstimate - matchedCount);
  });

  const completedLessonIds = targetLessonIds.filter((lessonId) => mappedLessonIds.has(lessonId));
  const lessonsCompleted = Math.min(
    targetLessonIds.length,
    Math.max(completedLessonIds.length + estimatedCompleted, 0)
  );
  const canonicalCompletedIds = targetLessonIds.slice(0, lessonsCompleted);
  const mostRecent = sourceProgress
    .map((progress) => progress.lastAccessedAt || progress.startedAt)
    .filter(Boolean)
    .sort((left, right) => new Date(right) - new Date(left))[0] || null;

  return {
    courseId: String(courseId),
    courseTitle: course.title,
    lessonsCompleted,
    totalLessons: targetLessonIds.length,
    lastLessonIndex: Math.max(0, lessonsCompleted - 1),
    completedLessonIds: canonicalCompletedIds,
    lastAccessedAt: mostRecent,
    startedAt: sourceProgress.find((progress) => progress.startedAt)?.startedAt || mostRecent,
    migratedFromCourseIds: sourceProgress.map((progress) => String(progress.courseId)),
  };
}

function buildLearnerCourseAccess(user, courses = []) {
  const activeCourses = (Array.isArray(courses) ? courses : [])
    .filter((course) => course && course.active !== false);
  const progressList = Array.isArray(user?.courseProgress) ? user.courseProgress : [];
  const progressById = new Map();
  activeCourses.forEach((course) => {
    const normalized = getMigratedCourseProgress(user, course.id);
    if (normalized) progressById.set(String(course.id), normalized);
  });
  const configuredEntryId = entryCourseId();
  const entryIndex = Math.max(
    0,
    activeCourses.findIndex((course) => String(course.id) === configuredEntryId)
  );

  // Existing learners may already have started a later course before the
  // teacher-led gate existed. Preserve their recorded path rather than
  // deleting or hiding work they have already completed.
  const highestRecordedIndex = activeCourses.reduce((highest, course, index) => {
    const progress = progressById.get(String(course.id));
    return isStarted(progress) ? Math.max(highest, index) : highest;
  }, -1);

  const access = [];
  activeCourses.forEach((course, index) => {
    const progressRecord = progressById.get(String(course.id));
    const progress = asPlainProgress(progressRecord);
    // Only deliberately published courses can be started by learners. Admins
    // retain access to every catalog entry so they can review content before
    // publication.
    const unlocked = isAdministrator(user) || course.enrollmentStatus === "open";
    const completed = isComplete(progressRecord);
    const started = isStarted(progressRecord);
    const previousCourse = activeCourses[index - 1] || null;
    const previousProgress = previousCourse
      ? progressById.get(String(previousCourse.id))
      : null;

    const status = unlocked
      ? (completed ? "completed" : started ? "in-progress" : "available")
      : "coming-soon";

    access.push({
      courseId: String(course.id),
      courseTitle: course.title || "",
      category: course.category || "",
      level: course.level || "",
      index,
      isEntry: index === entryIndex,
      locked: !unlocked,
      status,
      enrollmentStatus: course.enrollmentStatus || "coming-soon",
      progress,
      unlockReason: unlocked
        ? (index === entryIndex
          ? "Start here with Kai, or explore any available course."
          : (started ? "Kai is tracking your progress." : "This course is open. Lessons unlock one at a time with Kai."))
        : "Coming soon. Join the waitlist to be notified when this course opens.",
      requiredCourseId: null,
      requiredCourseTitle: null,
      previousCourseReady: index === entryIndex ? true : isKaiReady(previousProgress),
      unlockedAt: progress?.unlockedAt || (index <= highestRecordedIndex ? progress?.startedAt || null : null),
    });
  });

  const entryCourse = access[entryIndex] || access[0] || null;
  const activeCourseId = user?.currentCourse?.id ? String(user.currentCourse.id) : null;
  const activeCourse = activeCourseId
    ? access.find((course) => course.courseId === activeCourseId) || null
    : null;
  const nextLockedCourse = access.find((course) => course.locked) || null;

  return {
    entryCourse,
    activeCourse,
    nextLockedCourse,
    courses: access,
  };
}

function findCourseAccess(courseAccess, courseId) {
  return courseAccess?.courses?.find((course) => String(course.courseId) === String(courseId)) || null;
}

module.exports = {
  DEFAULT_ENTRY_COURSE_ID,
  entryCourseId,
  asPlainProgress,
  isStarted,
  isComplete,
  isKaiReady,
  getMigratedCourseProgress,
  buildLearnerCourseAccess,
  findCourseAccess,
};
