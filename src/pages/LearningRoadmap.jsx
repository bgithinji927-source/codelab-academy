import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, LoaderCircle, Map as MapIcon, Play, Sparkles } from "lucide-react";
import fetchWithAuth from "../utils/fetchWithAuth";
import "./LearningRoadmap.css";

function getSelectedCourseIds(userData) {
  const candidates = [
    ...(userData?.learningAssessments || []).map((item) => ({ id: item.courseId, date: item.completedAt })),
    ...(userData?.courseProgress || []).map((item) => ({ id: item.courseId, date: item.lastAccessedAt || item.startedAt })),
    ...(userData?.currentCourse?.id ? [{ id: userData.currentCourse.id, date: new Date().toISOString(), active: true }] : []),
  ].filter((item) => item.id);
  candidates.sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || new Date(b.date || 0) - new Date(a.date || 0));
  return [...new Set(candidates.map((item) => String(item.id)))];
}

function LearningRoadmap({ user, onBack, onOpenCourse }) {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [userProgress, setUserProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadRoadmap() {
      setLoading(true);
      setError("");
      try {
        const [progressResponse, catalogResponse] = await Promise.all([
          fetchWithAuth(`/api/kai/progress/${user?.id}`),
          fetch("/api/catalog/courses"),
        ]);
        const [progressData, catalogData] = await Promise.all([
          progressResponse.json(),
          catalogResponse.json(),
        ]);
        if (!progressResponse.ok || !progressData.success || !progressData.user) {
          throw new Error(progressData.message || "Could not load your course progress.");
        }
        if (!catalogResponse.ok || !catalogData.success) {
          throw new Error(catalogData.message || "Could not load the course catalog.");
        }

        const account = progressData.user;
        const courseIds = getSelectedCourseIds(account);
        const courseMap = new Map((catalogData.courses || []).map((course) => [String(course.id), course]));
        const progressByCourse = new Map((account.courseProgress || []).map((item) => [String(item.courseId), item]));
        const selectedCourses = await Promise.all(courseIds.map(async (courseId) => {
          const course = courseMap.get(courseId);
          if (!course) return null;
          const response = await fetch(`/api/catalog/courses/${encodeURIComponent(courseId)}/lessons`);
          const data = await response.json();
          if (!response.ok || !data.success) return { ...course, lessons: [], progress: progressByCourse.get(courseId) || null };
          return { ...course, lessons: data.lessons || [], progress: progressByCourse.get(courseId) || null };
        }));
        const availableCourses = selectedCourses.filter(Boolean);
        if (!mounted) return;
        setUserProgress(account);
        setCourses(availableCourses);
        setSelectedCourseId((current) => availableCourses.some((course) => String(course.id) === current)
          ? current
          : String(availableCourses[0]?.id || ""));
      } catch (loadError) {
        if (mounted) setError(loadError.message || "Could not load your personalized roadmap.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadRoadmap();
    return () => { mounted = false; };
  }, [user?.id]);

  const selectedCourse = useMemo(
    () => courses.find((course) => String(course.id) === selectedCourseId) || courses[0] || null,
    [courses, selectedCourseId]
  );
  const lessons = selectedCourse?.lessons || [];
  const progress = selectedCourse?.progress || {};
  const completedIds = new Set((progress.completedLessonIds || []).map(String));
  const completedLessons = Math.max(0, Number(progress.lessonsCompleted) || 0);
  const totalProgress = lessons.length ? Math.min(100, Math.round((completedLessons / lessons.length) * 100)) : 0;

  const getLessonStatus = (lesson, index) => {
    if (completedIds.has(String(lesson.id)) || index < completedLessons) return "Completed";
    if (String(userProgress?.currentCourse?.id || "") === String(selectedCourse?.id)
      && String(userProgress?.currentLesson?.id || "") === String(lesson.id)) return "In progress";
    if (index === completedLessons) return "Up next";
    return "Later";
  };

  return (
    <div className="roadmap-page">
      <header className="roadmap-header">
        <button className="roadmap-back-btn" onClick={onBack} type="button">
          <ArrowLeft size={20} /> Back to Dashboard
        </button>
        <div className="roadmap-title">
          <MapIcon size={32} className="roadmap-icon" />
          <div>
            <h1>Your Learning Roadmap</h1>
            <p>Courses you chose, organized into their real lesson sequence.</p>
          </div>
        </div>
      </header>

      <main className="roadmap-main roadmap-personalized-main">
        {loading ? (
          <div className="roadmap-empty"><LoaderCircle className="roadmap-loading-icon" size={24} /><span>Building your roadmap from your courses…</span></div>
        ) : error ? (
          <div className="roadmap-empty roadmap-error">{error}</div>
        ) : courses.length === 0 ? (
          <div className="roadmap-empty">
            <BookOpen size={28} />
            <h2>Choose a course to build your roadmap</h2>
            <p>When you choose a course and complete its short learning assessment, its lessons and progress will appear here automatically.</p>
          </div>
        ) : (
          <>
            <section className="roadmap-course-section">
              <div className="roadmap-section-heading">
                <div>
                  <span className="roadmap-section-kicker"><Sparkles size={14} /> PERSONALIZED PATHS</span>
                  <h2>Your selected courses</h2>
                  <p>Choose a course to see its ordered lessons and current progress.</p>
                </div>
                <span className="roadmap-course-count">{courses.length} course{courses.length === 1 ? "" : "s"}</span>
              </div>
              <div className="roadmap-course-grid">
                {courses.map((course) => {
                  const courseProgress = course.progress || {};
                  const completed = Math.max(0, Number(courseProgress.lessonsCompleted) || 0);
                  const total = (course.lessons || []).length;
                  const percent = total ? Math.min(100, Math.round((completed / total) * 100)) : 0;
                  const selected = String(course.id) === String(selectedCourse?.id);
                  return (
                    <button
                      className={`roadmap-course-card${selected ? " active" : ""}`}
                      key={course.id}
                      onClick={() => setSelectedCourseId(String(course.id))}
                      type="button"
                    >
                      <span className="roadmap-course-category">{course.category || "COURSE"}</span>
                      <strong>{course.title}</strong>
                      <span className="roadmap-course-level">{course.level || "All levels"} · {total} lessons</span>
                      <span className="roadmap-course-progress"><i style={{ width: `${percent}%` }} /></span>
                      <span className="roadmap-course-progress-copy">{completed} of {total} lessons complete · {percent}%</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {selectedCourse && (
              <section className="roadmap-selected-course">
                <div className="roadmap-selected-heading">
                  <div>
                    <span className="roadmap-section-kicker"><BookOpen size={14} /> COURSE ROADMAP</span>
                    <h2>{selectedCourse.title}</h2>
                    <p>{selectedCourse.description || "Follow the lesson sequence and continue learning with Kai."}</p>
                  </div>
                  {onOpenCourse && <button className="roadmap-continue-btn" type="button" onClick={() => onOpenCourse(selectedCourse)}><Play size={15} /> Continue with Kai</button>}
                </div>
                <div className="roadmap-lesson-list">
                  {lessons.map((lesson, index) => {
                    const status = getLessonStatus(lesson, index);
                    const done = status === "Completed";
                    return (
                      <article className={`roadmap-lesson-row${done ? " completed" : ""}`} key={lesson.id}>
                        <span className="roadmap-lesson-number">{done ? <CheckCircle2 size={19} /> : String(index + 1).padStart(2, "0")}</span>
                        <div className="roadmap-lesson-copy">
                          <strong>{lesson.title}</strong>
                          <span>{lesson.description || lesson.objectives?.[0] || "Course lesson"}</span>
                        </div>
                        <span className="roadmap-lesson-meta"><Clock3 size={14} /> {lesson.estimatedTime || "Lesson"}</span>
                        <span className={`roadmap-lesson-status ${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>
                      </article>
                    );
                  })}
                  {lessons.length === 0 && <div className="roadmap-empty">No published lessons are available for this course yet.</div>}
                </div>
                <div className="roadmap-progress-footer">
                  <span>{completedLessons} / {lessons.length} lessons completed</span>
                  <div className="roadmap-progress-track"><i style={{ width: `${totalProgress}%` }} /></div>
                  <strong>{totalProgress}%</strong>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default LearningRoadmap;
