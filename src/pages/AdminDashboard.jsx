import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileText,
  Globe2,
  LayoutDashboard,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Video as VideoIcon,
  X,
  Zap,
} from "lucide-react";
import fetchWithAuth from "../utils/fetchWithAuth";
import bundledCourseCatalog from "../data/course.mjs";
import bundledLessonCatalog from "../data/lessons.mjs";
import ThemeToggle from "../components/ThemeToggle";
import { DEFAULT_KAI_BACKGROUND, KAI_BACKGROUND_OPTIONS, normalizeKaiBackground } from "../utils/kaiBackground";
import "./AdminDashboard.css";

const sections = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "users", label: "Users", Icon: Users },
  { id: "waitlist", label: "Waitlist", Icon: UserRound },
  { id: "courses", label: "Courses & Lessons", Icon: BookOpen },
  { id: "videos", label: "Video Tutorials", Icon: VideoIcon },
  { id: "materials", label: "Teaching Materials", Icon: FileText },
  { id: "challenges", label: "Daily Challenges", Icon: ClipboardCheck },
  { id: "settings", label: "Settings", Icon: Settings },
];

const emptyChallenge = {
  title: "",
  type: "short_answer",
  prompt: "",
  canonicalAnswer: "",
  choices: "",
  requirements: "",
  starter: "",
  xpReward: 10,
  difficulty: "easy",
  active: true,
};

function getLessonDraft(lesson) {
  const sections = lesson.sections || [];
  const example = sections.find((section) => section.type === "example");
  const challenge = sections.find((section) => section.type === "challenge");
  const quiz = sections.find((section) => section.type === "quiz");

  return {
    ...lesson,
    objectivesText: (lesson.objectives || []).join("\\n"),
    exampleCode: example?.code || "",
    challengeInstructions: challenge?.instructions || "",
    starterCode: challenge?.starterCode || "",
    quizQuestion: quiz?.question || "",
    quizOptionsText: (quiz?.options || []).join("\n"),
    quizAnswer: quiz?.answer || "",
    status: lesson.contentStatus || lesson.status || "published",
  };
}

const bundledAdminCourses = bundledCourseCatalog.map((course) => ({
  ...course,
  active: true,
  lessons: bundledLessonCatalog[course.id] || [],
}));

const firstAdminCourse = bundledAdminCourses[0] || { id: "", title: "", lessons: [] };
const emptyVideo = {
  title: "",
  description: "",
  topics: "",
  courseId: firstAdminCourse.id,
  courseTitle: firstAdminCourse.title,
  lessonId: firstAdminCourse.lessons?.[0]?.id || "",
  lessonTitle: firstAdminCourse.lessons?.[0]?.title || "",
  videoUrl: "",
};

const waitForAdminDatabase = (milliseconds) => new Promise((resolve) => {
  window.setTimeout(resolve, milliseconds);
});

async function fetchAdminWithTimeout(url, options = {}, timeout = 7000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try {
    return await fetchWithAuth(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function AdminDashboard({ user, onBack, onReauthenticate }) {
  const [section, setSection] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [databaseStatus, setDatabaseStatus] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersStatus, setUsersStatus] = useState("loading");
  const [waitlistEntries, setWaitlistEntries] = useState([]);
  const [courses, setCourses] = useState(bundledAdminCourses);
  const [videos, setVideos] = useState([]);
  const [teachingMaterials, setTeachingMaterials] = useState([]);
  const [materialFile, setMaterialFile] = useState(null);
  const [materialForm, setMaterialForm] = useState({ title: "", courseId: firstAdminCourse.id, lessonId: "" });
  const [videoForm, setVideoForm] = useState(emptyVideo);
  const [videoInputMode, setVideoInputMode] = useState("upload");
  const [videoFile, setVideoFile] = useState(null);
  const [videoFileInputKey, setVideoFileInputKey] = useState(0);
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [descriptionGenerating, setDescriptionGenerating] = useState(false);
  const [challenges, setChallenges] = useState([]);
  const [settings, setSettings] = useState(null);
  const [kaiBackgroundFile, setKaiBackgroundFile] = useState(null);
  const [kaiBackgroundFileInputKey, setKaiBackgroundFileInputKey] = useState(0);
  const [isUploadingKaiBackground, setIsUploadingKaiBackground] = useState(false);
  const [challengeForm, setChallengeForm] = useState(emptyChallenge);
  const [userSearch, setUserSearch] = useState("");
  const [courseSearch, setCourseSearch] = useState("");
  const [courseDrafts, setCourseDrafts] = useState({});
  const [lessonDrafts, setLessonDrafts] = useState({});
  const [expandedCourses, setExpandedCourses] = useState({});
  const [editingLesson, setEditingLesson] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState("");
  const [notice, setNotice] = useState(null);

  const notify = (type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 3200);
  };

  const loadBundledCatalog = async () => bundledAdminCourses;

  const setLoadedCourses = (loadedCourses) => {
    setCourses(loadedCourses);
    setExpandedCourses((current) => Object.keys(current).length > 0
      ? current
      : Object.fromEntries(loadedCourses.map((course) => [course.id, true])));
  };

  const loadAdminData = async () => {
    setLoading(true);
    setUsersStatus("loading");

    const loadHealthStatus = async () => {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const response = await fetchAdminWithTimeout("/api/health", {}, 5000);
          const data = await response.json();
          if (data.success && data.database) {
            setDatabaseStatus(data.database);
            if (data.database.connected) return;
          }
        } catch (error) {
          console.error("Could not read database health:", error);
        }
        await waitForAdminDatabase(1000);
      }
    };
    loadHealthStatus();

    // Load the complete course/lesson inventory independently. A failure in a
    // secondary widget must never prevent the catalog from appearing.
    try {
      const coursesResponse = await fetchAdminWithTimeout("/api/admin/courses");
      const coursesData = await coursesResponse.json().catch(() => ({}));
      if (coursesResponse.status === 401 || coursesResponse.status === 403) {
        throw new Error("Administrator authorization is required");
      }
      if (coursesResponse.ok && coursesData.success && Array.isArray(coursesData.courses) && coursesData.courses.length > 0) {
        setLoadedCourses(coursesData.courses);
      } else {
        const bundledCourses = await loadBundledCatalog();
        setLoadedCourses(bundledCourses);
        notify("error", "Managed catalog unavailable; showing the built-in course and lesson catalog");
      }
    } catch (error) {
      if (error.message === "Administrator authorization is required") {
        notify("error", error.message);
      } else {
        try {
          const bundledCourses = await loadBundledCatalog();
          setLoadedCourses(bundledCourses);
          notify("error", "Managed catalog unavailable; showing the built-in course and lesson catalog");
        } catch (fallbackError) {
          notify("error", fallbackError.message || "Could not load course catalog");
        }
      }
    }

    try {
      const videosResponse = await fetchAdminWithTimeout("/api/admin/videos");
      const videosData = await videosResponse.json().catch(() => ({}));
      if (videosResponse.ok && videosData.success && Array.isArray(videosData.videos)) {
        setVideos(videosData.videos);
      } else if (videosResponse.status === 401 || videosResponse.status === 403) {
        notify("error", "Administrator authorization is required to manage videos");
      } else {
        notify("error", videosData.message || "Video library is unavailable");
      }
    } catch (error) {
      notify("error", error.message || "Video library is unavailable");
    }

    try {
      const materialsResponse = await fetchAdminWithTimeout("/api/admin/teaching-materials");
      const materialsData = await materialsResponse.json().catch(() => ({}));
      if (materialsResponse.ok && materialsData.success) setTeachingMaterials(materialsData.materials || []);
      else if (materialsResponse.status !== 401 && materialsResponse.status !== 403) notify("error", materialsData.message || "Teaching materials are unavailable");
    } catch (error) {
      notify("error", error.message || "Teaching materials are unavailable");
    }

    try {
      let results = [];
      let payloads = [];
      for (let attempt = 0; attempt < 5; attempt += 1) {
        results = await Promise.allSettled([
          fetchAdminWithTimeout("/api/admin/summary"),
          fetchAdminWithTimeout("/api/admin/users"),
          fetchAdminWithTimeout("/api/admin/waitlist"),
          fetchAdminWithTimeout("/api/admin/challenges"),
          fetchAdminWithTimeout("/api/admin/settings"),
        ]);
        payloads = await Promise.all(results.map((result) => result.status === "fulfilled"
          ? result.value.json().catch(() => ({}))
          : Promise.resolve({})));
        const hasDatabaseRetryResponse = results.some((result) => result.status === "fulfilled" && result.value.status === 503);
        if (!hasDatabaseRetryResponse || attempt === 4) break;
        await waitForAdminDatabase(1000);
      }
      const [summaryResult, usersResult, waitlistResult, challengesResult, settingsResult] = results;
      const [summaryData, usersData, waitlistData, challengesData, settingsData] = payloads;
      const responses = [summaryResult, usersResult, waitlistResult, challengesResult, settingsResult]
        .map((result) => result.status === "fulfilled" ? result.value : null)
        .filter(Boolean);

      if (responses.some((response) => response.status === 401 || response.status === 403)) {
        setUsersStatus("auth-required");
        throw new Error("Administrator authorization is required");
      }
      if (summaryResult.status === "fulfilled" && summaryResult.value.ok && summaryData.success) {
        setSummary(summaryData.summary);
        setDatabaseStatus(summaryData.database || null);
      }
      if (usersResult.status === "fulfilled" && usersResult.value.ok && usersData.success) {
        setUsers(usersData.users || []);
        setUsersStatus("ready");
      } else {
        setUsersStatus("unavailable");
      }
      if (waitlistResult.status === "fulfilled" && waitlistResult.value.ok && waitlistData.success) {
        setWaitlistEntries(waitlistData.entries || []);
      }
      if (challengesResult.status === "fulfilled" && challengesResult.value.ok && challengesData.success) setChallenges(challengesData.challenges || []);
      if (settingsResult.status === "fulfilled" && settingsResult.value.ok && settingsData.success) setSettings(settingsData.settings);
    } catch (error) {
      setUsersStatus((current) => current === "ready" ? current : error.message === "Administrator authorization is required" ? "auth-required" : "unavailable");
      notify("error", error.message || "Some admin controls could not be loaded");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return users;
    return users.filter((item) => `${item.name} ${item.email} ${item.role}`.toLowerCase().includes(query));
  }, [users, userSearch]);

  const filteredCourses = useMemo(() => {
    const query = courseSearch.trim().toLowerCase();
    if (!query) return courses;
    return courses.filter((course) => {
      const courseText = `${course.title} ${course.category} ${course.id}`.toLowerCase();
      const lessonText = (course.lessons || []).map((lesson) => `${lesson.title} ${lesson.id}`).join(" ").toLowerCase();
      return `${courseText} ${lessonText}`.includes(query);
    });
  }, [courses, courseSearch]);

  const updateUser = async (target, patch, action = "update") => {
    setSavingKey(`user-${target.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update user");
      setUsers((current) => current.map((item) => item.id === target.id ? data.user : item));
      notify("success", action === "reset" ? "User progress reset" : "User updated");
    } catch (error) {
      notify("error", error.message || "Could not update user");
    } finally {
      setSavingKey("");
    }
  };

  const saveCourse = async (course) => {
    const draft = courseDrafts[course.id] || course;
    setSavingKey(`course-${course.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          category: draft.category,
          level: draft.level,
          active: draft.active,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save course");
      notify("success", `${draft.title} saved`);
      await loadAdminData();
    } catch (error) {
      notify("error", error.message || "Could not save course");
    } finally {
      setSavingKey("");
    }
  };

  const saveLesson = async (courseId, lesson) => {
    const key = `${courseId}:${lesson.id}`;
    const draft = lessonDrafts[key] || lesson;
    setSavingKey(`lesson-${key}`);
    try {
      const response = await fetchWithAuth(`/api/admin/courses/${courseId}/lessons/${lesson.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          estimatedTime: draft.estimatedTime,
          level: draft.level,
          objectives: String(draft.objectivesText || "").split("\n").map((line) => line.trim()).filter(Boolean),
          exampleCode: draft.exampleCode,
          challengeInstructions: draft.challengeInstructions,
          starterCode: draft.starterCode,
          quizQuestion: draft.quizQuestion,
          quizOptions: String(draft.quizOptionsText || "").split("\n").map((line) => line.trim()).filter(Boolean),
          quizAnswer: draft.quizAnswer,
          status: draft.status || "published",
          active: draft.active,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save lesson");
      notify("success", `${draft.title} saved`);
      setEditingLesson(null);
      await loadAdminData();
    } catch (error) {
      notify("error", error.message || "Could not save lesson");
    } finally {
      setSavingKey("");
    }
  };

  const createChallenge = async (event) => {
    event.preventDefault();
    setSavingKey("challenge-new");
    try {
      const choices = String(challengeForm.choices || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((label, index) => ({ id: String.fromCharCode(97 + index), label }));
      const payload = {
        ...challengeForm,
        xpReward: Number(challengeForm.xpReward) || 0,
        requirements: String(challengeForm.requirements || "").split("\n").map((line) => line.trim()).filter(Boolean),
        choices,
      };
      const response = await fetchWithAuth("/api/admin/challenges", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not create challenge");
      setChallenges((current) => [data.challenge, ...current]);
      setChallengeForm(emptyChallenge);
      notify("success", "Daily challenge created");
      setSection("challenges");
    } catch (error) {
      notify("error", error.message || "Could not create challenge");
    } finally {
      setSavingKey("");
    }
  };

  const seedChallenges = async () => {
    setSavingKey("challenge-seed");
    try {
      const response = await fetchWithAuth("/api/admin/challenges/seed", { method: "POST", body: JSON.stringify({}) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not seed challenges");
      setChallenges(data.challenges || []);
      notify("success", "Default challenge bank is ready");
      await loadAdminData();
    } catch (error) {
      notify("error", error.message || "Could not seed challenges");
    } finally {
      setSavingKey("");
    }
  };

  const toggleChallenge = async (challenge) => {
    setSavingKey(`challenge-${challenge.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/challenges/${challenge.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !challenge.active }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update challenge");
      setChallenges((current) => current.map((item) => item.id === challenge.id ? data.challenge : item));
      notify("success", challenge.active ? "Challenge archived" : "Challenge activated");
    } catch (error) {
      notify("error", error.message || "Could not update challenge");
    } finally {
      setSavingKey("");
    }
  };

  const deleteChallenge = async (challenge) => {
    if (!window.confirm(`Delete ${challenge.title}?`)) return;
    setSavingKey(`challenge-${challenge.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/challenges/${challenge.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not delete challenge");
      setChallenges((current) => current.filter((item) => item.id !== challenge.id));
      notify("success", "Challenge deleted");
    } catch (error) {
      notify("error", error.message || "Could not delete challenge");
    } finally {
      setSavingKey("");
    }
  };

  const resetVideoEditor = () => {
    setEditingVideoId(null);
    setVideoForm(emptyVideo);
    setVideoInputMode("upload");
    setVideoFile(null);
    setVideoFileInputKey((current) => current + 1);
    setDescriptionGenerating(false);
  };

  const startEditVideo = (video) => {
    setEditingVideoId(video.id);
    setVideoForm({
      title: video.title || "",
      description: video.description || "",
      topics: Array.isArray(video.topics) ? video.topics.join(", ") : "",
      courseId: video.courseId || firstAdminCourse.id,
      courseTitle: video.courseTitle || "",
      lessonId: video.lessonId || "",
      lessonTitle: video.lessonTitle || "",
      videoUrl: video.sourceType === "url" ? video.sourceUrl || "" : "",
      active: video.active !== false,
    });
    setVideoInputMode(video.sourceType === "url" ? "url" : "upload");
    setVideoFile(null);
    setVideoFileInputKey((current) => current + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const generateVideoDescription = async () => {
    const hasContext = [videoForm.title, videoForm.courseTitle, videoForm.lessonTitle, videoForm.topics]
      .some((value) => String(value || "").trim());
    if (!hasContext) {
      notify("error", "Add a title, course, lesson, or topic first");
      return;
    }

    setDescriptionGenerating(true);
    try {
      const response = await fetchAdminWithTimeout("/api/admin/videos/generate-description", {
        method: "POST",
        body: JSON.stringify({
          title: videoForm.title,
          courseTitle: videoForm.courseTitle,
          lessonTitle: videoForm.lessonTitle,
          topics: videoForm.topics,
        }),
      }, 30000);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Kai could not generate the description");
      setVideoForm((current) => ({ ...current, description: data.description || "" }));
      notify("success", "Kai drafted a short description");
    } catch (error) {
      notify("error", error.message || "Kai could not generate the description");
    } finally {
      setDescriptionGenerating(false);
    }
  };

  const saveVideo = async (event) => {
    event.preventDefault();
    const isEditing = Boolean(editingVideoId);
    if (!videoForm.title.trim() || !videoForm.description.trim() || !videoForm.courseId || !videoForm.lessonId) {
      notify("error", "Title, description, course, and lesson are required");
      return;
    }
    if (videoInputMode === "upload" && !isEditing && !videoFile) {
      notify("error", "Choose a video file to upload");
      return;
    }
    if (videoInputMode === "url" && !String(videoForm.videoUrl || "").trim()) {
      notify("error", "Enter a video URL");
      return;
    }

    const saveKey = isEditing ? `video-${editingVideoId}` : "video-new";
    setSavingKey(saveKey);
    try {
      const formData = new FormData();
      Object.entries(videoForm).forEach(([key, value]) => {
        if (key !== "videoUrl" || videoInputMode === "url") formData.append(key, value ?? "");
      });
      if (videoInputMode === "upload" && videoFile) formData.append("videoFile", videoFile);

      const response = await fetchAdminWithTimeout(
        isEditing ? `/api/admin/videos/${editingVideoId}` : "/api/admin/videos",
        { method: isEditing ? "PATCH" : "POST", body: formData },
        120000
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || `Could not ${isEditing ? "update" : "create"} video`);

      if (isEditing) {
        setVideos((current) => current.map((item) => item.id === editingVideoId ? data.video : item));
        notify("success", "Video tutorial updated");
      } else {
        setVideos((current) => [data.video, ...current]);
        notify("success", "Video added to the learner tutorials");
      }
      resetVideoEditor();
    } catch (error) {
      notify("error", error.message || `Could not ${isEditing ? "update" : "create"} video`);
    } finally {
      setSavingKey("");
    }
  };

  const toggleVideo = async (video) => {
    setSavingKey(`video-${video.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !video.active }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update video");
      setVideos((current) => current.map((item) => item.id === video.id ? data.video : item));
      notify("success", video.active ? "Tutorial hidden from learners" : "Tutorial made available to learners");
    } catch (error) {
      notify("error", error.message || "Could not update video");
    } finally {
      setSavingKey("");
    }
  };

  const deleteVideo = async (video) => {
    if (!window.confirm(`Delete ${video.title}?`)) return;
    setSavingKey(`video-${video.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/videos/${video.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not delete video");
      setVideos((current) => current.filter((item) => item.id !== video.id));
      notify("success", "Video deleted");
    } catch (error) {
      notify("error", error.message || "Could not delete video");
    } finally {
      setSavingKey("");
    }
  };

  const handleVideoCourseChange = (courseId) => {
    const selectedCourse = courses.find((item) => item.id === courseId) || {};
    const firstLesson = selectedCourse.lessons?.[0] || {};
    setVideoForm((current) => ({
      ...current,
      courseId,
      courseTitle: selectedCourse.title || "",
      lessonId: firstLesson.id || "",
      lessonTitle: firstLesson.title || "",
    }));
  };

  const handleVideoLessonChange = (lessonId) => {
    const selectedCourse = courses.find((item) => item.id === videoForm.courseId) || {};
    const selectedLesson = (selectedCourse.lessons || []).find((item) => item.id === lessonId) || {};
    setVideoForm((current) => ({ ...current, lessonId, lessonTitle: selectedLesson.title || "" }));
  };

  const uploadKaiBackground = async () => {
    if (!kaiBackgroundFile) {
      notify("error", "Choose a JPG, PNG, or WebP image first");
      return;
    }

    setIsUploadingKaiBackground(true);
    try {
      const formData = new FormData();
      formData.append("backgroundImage", kaiBackgroundFile);
      const response = await fetchAdminWithTimeout("/api/admin/settings/kai-background-image", {
        method: "POST",
        body: formData,
      }, 120000);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save the Kai background image");
      setSettings(data.settings);
      setKaiBackgroundFile(null);
      setKaiBackgroundFileInputKey((current) => current + 1);
      notify("success", "Kai background image saved for learners");
    } catch (error) {
      notify("error", error.message || "Could not save the Kai background image");
    } finally {
      setIsUploadingKaiBackground(false);
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setSavingKey("settings");
    try {
      const response = await fetchWithAuth("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save settings");
      setSettings(data.settings);
      notify("success", "Platform settings saved");
    } catch (error) {
      notify("error", error.message || "Could not save settings");
    } finally {
      setSavingKey("");
    }
  };

  const selectedMaterialCourse = courses.find((item) => item.id === materialForm.courseId) || {};
  const uploadTeachingMaterial = async (event) => {
    event.preventDefault();
    if (!materialFile) return notify("error", "Choose a PDF, DOCX, TXT, or Markdown file first");
    setSavingKey("material-new");
    try {
      const course = courses.find((item) => item.id === materialForm.courseId) || {};
      const lesson = (course.lessons || []).find((item) => item.id === materialForm.lessonId) || {};
      const formData = new FormData();
      formData.append("materialFile", materialFile);
      formData.append("title", materialForm.title || materialFile.name.replace(/\.[^.]+$/, ""));
      formData.append("courseId", course.id || "");
      formData.append("courseTitle", course.title || "");
      formData.append("lessonId", lesson.id || "");
      formData.append("lessonTitle", lesson.title || "");
      const response = await fetchAdminWithTimeout("/api/admin/teaching-materials", { method: "POST", body: formData }, 120000);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not process teaching material");
      setTeachingMaterials((current) => [data.material, ...current]);
      setMaterialFile(null);
      setMaterialForm((current) => ({ ...current, title: "" }));
      notify("success", "Teaching material extracted and connected to Kai");
    } catch (error) { notify("error", error.message || "Could not process teaching material"); }
    finally { setSavingKey(""); }
  };
  const toggleTeachingMaterial = async (material) => {
    setSavingKey(`material-${material.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/teaching-materials/${material.id}`, { method: "PATCH", body: JSON.stringify({ enabled: !material.enabled }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update teaching material");
      setTeachingMaterials((current) => current.map((item) => item.id === material.id ? data.material : item));
    } catch (error) { notify("error", error.message || "Could not update teaching material"); }
    finally { setSavingKey(""); }
  };
  const deleteTeachingMaterial = async (material) => {
    if (!window.confirm(`Delete ${material.title}? Kai will stop using this material.`)) return;
    setSavingKey(`material-${material.id}`);
    try {
      const response = await fetchWithAuth(`/api/admin/teaching-materials/${material.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not delete teaching material");
      setTeachingMaterials((current) => current.filter((item) => item.id !== material.id));
      notify("success", "Teaching material deleted");
    } catch (error) { notify("error", error.message || "Could not delete teaching material"); }
    finally { setSavingKey(""); }
  };
  const selectedVideoCourse = courses.find((item) => item.id === videoForm.courseId) || {};

  const pageTitle = section === "new-challenge"
    ? "Create Daily Challenge"
    : sections.find((item) => item.id === section)?.label || "Overview";

  const statCards = [
    { label: "Total Users", value: summary?.users ?? "—", Icon: Users },
    { label: "Active Users", value: summary?.activeUsers ?? "—", Icon: Activity },
    { label: "Live Courses", value: summary?.activeCourses ?? "—", Icon: BookOpen },
    { label: "Active Challenges", value: summary?.activeChallenges ?? "—", Icon: ClipboardCheck },
  ];

  if (loading && courses.length === 0) {
    return <div className="admin-page admin-loading"><RefreshCw className="admin-spin" size={28} /><p>Loading administrator controls...</p></div>;
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <button type="button" className="admin-back" onClick={onBack}><ChevronRight size={17} className="admin-back-icon" /> Back to learner dashboard</button>
        <div className="admin-topbar-title"><ShieldCheck size={20} /><span>ADMIN CONTROL CENTER</span></div>
        <div className="admin-operator"><span className="admin-operator-dot" />{user?.name || user?.email || "Administrator"}</div>
        <ThemeToggle />
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-brand"><span className="admin-brand-mark"><LockKeyhole size={18} /></span><div><strong>Control Room</strong><small>CodeLab Academy</small></div></div>
          <div className="admin-sidebar-label">PLATFORM MANAGEMENT</div>
          <nav className="admin-nav" aria-label="Admin sections">
            {sections.map(({ id, label, Icon }) => <button key={id} type="button" className={section === id ? "active" : ""} onClick={() => setSection(id)}><Icon size={17} /><span>{label}</span>{section === id && <ChevronRight size={15} />}</button>)}
          </nav>
          <div className="admin-sidebar-footer"><span>ADMIN SESSION</span><strong>{user?.email}</strong><small>Protected by server authorization</small></div>
        </aside>

        <main className="admin-main">
          <div className="admin-heading-row"><div><span className="admin-eyebrow">SYSTEM CONSOLE</span><h1>{pageTitle}</h1><p>Manage CodeLab Academy data and learner experiences from one protected interface.</p></div><button type="button" className="admin-refresh" onClick={loadAdminData}><RefreshCw size={16} /> Refresh data</button></div>

          {notice && <div className={`admin-notice ${notice.type}`}><Check size={16} /><span>{notice.message}</span>{usersStatus === "auth-required" && onReauthenticate && <button type="button" className="admin-notice-action" onClick={onReauthenticate}>Sign in again</button>}</div>}

          {section === "overview" && <section className="admin-section"><div className="admin-stat-grid">{statCards.map(({ label, value, Icon }) => <div className="admin-stat-card" key={label}><Icon size={21} /><div><strong>{value}</strong><span>{label}</span></div></div>)}</div><div className="admin-overview-grid"><article className="admin-panel admin-quick-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">QUICK CONTROL</span><h2>What do you want to manage?</h2></div><Settings size={22} /></div><div className="admin-quick-grid">{sections.slice(1).map(({ id, label, Icon }) => <button type="button" key={id} onClick={() => setSection(id)}><Icon size={20} /><span>{label}</span><ChevronRight size={15} /></button>)}</div></article><article className="admin-panel admin-health-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">PLATFORM HEALTH</span><h2>Control summary</h2></div><Globe2 size={22} /></div><div className="admin-health-row"><span><i className={`health-dot ${databaseStatus?.connected ? "" : "disconnected"}`} />MongoDB database</span><strong className={databaseStatus?.connected ? "" : "health-unavailable"}>{databaseStatus?.connected ? "CONNECTED" : databaseStatus?.state?.toUpperCase() || "UNAVAILABLE"}</strong></div><div className="admin-health-row"><span><i className="health-dot" />Learner catalog</span><strong>{summary?.activeCourses ?? "—"} {summary?.activeCourses === null ? "UNAVAILABLE" : "LIVE"}</strong></div><div className="admin-health-row"><span><i className={`health-dot ${usersStatus === "ready" ? "" : "disconnected"}`} />Users and XP records</span><strong className={usersStatus === "ready" ? "" : "health-unavailable"}>{usersStatus === "ready" ? "AVAILABLE" : usersStatus === "loading" ? "LOADING" : usersStatus === "auth-required" ? "AUTH REQUIRED" : "UNAVAILABLE"}</strong></div><div className="admin-health-row"><span><i className="health-dot" />Daily challenge bank</span><strong>{summary?.activeChallenges ?? "—"} {summary?.activeChallenges === null ? "UNAVAILABLE" : "ACTIVE"}</strong></div><p className="admin-muted-copy">Changes made here are persisted on the server and are visible to learners after refresh.</p></article></div></section>}

          {section === "users" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">ACCOUNT DIRECTORY</span><h2>Users and learner progress</h2></div><input className="admin-search" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search name, email, or role" /></div><div className="admin-table-wrap admin-user-table-wrap"><table className="admin-table"><thead><tr><th>Learner</th><th>Role</th><th>Status</th><th>XP</th><th>Level</th><th>Progress</th><th>Actions</th></tr></thead><tbody>{filteredUsers.map((item) => <tr key={item.id}><td><div className="admin-user-cell"><span className="admin-avatar">{String(item.name || "U").slice(0, 1).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.email}</small></div></div></td><td><select value={item.role || "user"} onChange={(event) => setUsers((current) => current.map((userItem) => userItem.id === item.id ? { ...userItem, role: event.target.value } : userItem))}><option value="user">Learner</option><option value="admin">Admin</option></select></td><td><button type="button" className={`admin-status-toggle ${item.isActive ? "on" : "off"}`} onClick={() => updateUser(item, { isActive: !item.isActive })}>{item.isActive ? "Active" : "Disabled"}</button></td><td><input className="admin-number-input" type="number" min="0" value={item.xp || 0} onChange={(event) => setUsers((current) => current.map((userItem) => userItem.id === item.id ? { ...userItem, xp: event.target.value } : userItem))} /></td><td>{item.level || 1}</td><td><span className="admin-progress-copy">{item.coursesStarted || 0} courses<br />{item.completedLessons || 0} lessons</span></td><td><div className="admin-row-actions"><button type="button" className="admin-icon-action" title="Save user" onClick={() => updateUser(item, { role: item.role, xp: Number(item.xp) || 0 })} disabled={savingKey === `user-${item.id}`}><Save size={15} /></button><button type="button" className="admin-text-action" onClick={() => updateUser(item, { resetProgress: true }, "reset")} disabled={savingKey === `user-${item.id}`}>Reset progress</button></div></td></tr>)}</tbody></table>{filteredUsers.length === 0 && <div className="admin-empty">{usersStatus === "auth-required" ? "This session is not authorized for admin data. Sign out and sign back in with the administrator account." : usersStatus === "unavailable" ? "MongoDB user records are unavailable. Check the MONGODB_URI deployment variable and database connection." : usersStatus === "loading" ? "Loading user records..." : "No users match this search."}</div>}</div></div></section>}

          {section === "waitlist" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">LEARNER INTEREST</span><h2>Course waitlist</h2><p>{waitlistEntries.length} learner{waitlistEntries.length === 1 ? "" : "s"} waiting for a coming-soon course.</p></div><UserRound size={23} /></div><div className="admin-table-wrap admin-waitlist-table-wrap"><table className="admin-table"><thead><tr><th>Course</th><th>Learner</th><th>Email</th><th>Joined</th></tr></thead><tbody>{waitlistEntries.map((entry) => <tr key={`${entry.learner?.id}-${entry.courseId}`}><td><strong>{entry.courseTitle || entry.courseId}</strong><small>{entry.courseId}</small></td><td>{entry.learner?.name || "Unknown learner"}</td><td>{entry.learner?.email || "—"}</td><td>{entry.joinedAt ? new Date(entry.joinedAt).toLocaleString() : "—"}</td></tr>)}</tbody></table>{waitlistEntries.length === 0 && <div className="admin-empty">No learners have joined a course waitlist yet.</div>}</div></div></section>}

          {section === "courses" && <section className="admin-section"><div className="admin-toolbar admin-toolbar-standalone"><div><span className="admin-eyebrow">CONTENT MANAGEMENT</span><h2>All courses and Kai lessons</h2><p>{filteredCourses.length} of {courses.length} courses shown · {filteredCourses.reduce((total, course) => total + (course.lessons?.length || 0), 0)} lessons in view. Every course below includes the ordered lessons Kai teaches, their timing, visibility, examples, challenges, and quizzes.</p></div><div className="admin-toolbar-actions"><input className="admin-search" value={courseSearch} onChange={(event) => setCourseSearch(event.target.value)} placeholder="Search courses or lessons" /><div className="admin-row-actions"><button type="button" className="admin-secondary-button" onClick={() => setExpandedCourses(Object.fromEntries(filteredCourses.map((course) => [course.id, true])))}>Expand shown</button><button type="button" className="admin-secondary-button" onClick={() => setExpandedCourses({})}>Collapse all</button></div></div></div><div className="admin-course-list">{filteredCourses.map((course) => { const draft = courseDrafts[course.id] || course; const expanded = expandedCourses[course.id]; return <article className="admin-panel admin-course-panel" key={course.id}><div className="admin-course-summary"><button type="button" className="admin-expand-button" onClick={() => setExpandedCourses((current) => ({ ...current, [course.id]: !expanded }))}>{expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</button><div className="admin-course-icon"><BookOpen size={18} /></div><div className="admin-course-summary-copy"><strong>{draft.title}</strong><span>{draft.category} · {course.lessons?.length || 0} lessons · {draft.active !== false ? "Live" : "Hidden"}</span></div><button type="button" className="admin-secondary-button" onClick={() => setExpandedCourses((current) => ({ ...current, [course.id]: true }))}><Pencil size={15} /> Edit course</button></div>{expanded && <div className="admin-course-editor"><div className="admin-form-grid"><label>Course title<input value={draft.title || ""} onChange={(event) => setCourseDrafts((current) => ({ ...current, [course.id]: { ...draft, title: event.target.value } }))} /></label><label>Category<input value={draft.category || ""} onChange={(event) => setCourseDrafts((current) => ({ ...current, [course.id]: { ...draft, category: event.target.value } }))} /></label><label>Level<select value={draft.level || "Beginner"} onChange={(event) => setCourseDrafts((current) => ({ ...current, [course.id]: { ...draft, level: event.target.value } }))}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label className="admin-checkbox-label"><input type="checkbox" checked={draft.active !== false} onChange={(event) => setCourseDrafts((current) => ({ ...current, [course.id]: { ...draft, active: event.target.checked } }))} /> Visible to learners</label></div><label className="admin-wide-field">Description<textarea rows="2" value={draft.description || ""} onChange={(event) => setCourseDrafts((current) => ({ ...current, [course.id]: { ...draft, description: event.target.value } }))} /></label><div className="admin-editor-actions"><button type="button" className="admin-primary-button" onClick={() => saveCourse(course)} disabled={savingKey === `course-${course.id}`}><Save size={15} />{savingKey === `course-${course.id}` ? "Saving..." : "Save course"}</button></div><div className="admin-lesson-heading"><div><span className="admin-eyebrow">LESSON CONTENT</span><h3>{course.lessons?.length || 0} lessons in this course</h3></div></div><div className="admin-table-wrap admin-lesson-table-wrap"><table className="admin-table"><thead><tr><th>Lesson</th><th>Duration</th><th>Status</th><th>Content</th><th>Actions</th></tr></thead>{(course.lessons || []).map((lesson, lessonIndex) => { const key = `${course.id}:${lesson.id}`; const lessonDraft = lessonDrafts[key] || getLessonDraft(lesson); return <tbody key={lesson.id}><tr><td><strong>{lesson.title}</strong><small>Lesson {lessonIndex + 1}</small></td><td>{lesson.estimatedTime || "Lesson"}</td><td>{lesson.active !== false ? "Live" : "Hidden"}</td><td><span className="admin-progress-copy">Kai: {(lesson.sections || []).map((section) => ({ explanation: "concepts", example: "example", deepDive: "deep dive", challenge: "practice", quiz: "quiz", summary: "summary" }[section.type] || section.type)).join(" · ") || "guided teaching"}</span></td><td><button type="button" className="admin-text-action" onClick={() => setEditingLesson(editingLesson === key ? null : key)}>{editingLesson === key ? "Close" : "Edit lesson"}</button></td></tr>{editingLesson === key && <tr><td colSpan="5"><div className="admin-lesson-editor"><div className="admin-form-grid"><label>Lesson title<input value={lessonDraft.title || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, title: event.target.value } }))} /></label><label>Estimated time<input value={lessonDraft.estimatedTime || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, estimatedTime: event.target.value } }))} /></label></div><label className="admin-wide-field">Description<textarea rows="2" value={lessonDraft.description || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, description: event.target.value } }))} /></label><label className="admin-wide-field">Objectives<textarea rows="3" value={lessonDraft.objectivesText || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, objectivesText: event.target.value } }))} placeholder="One objective per line" /></label><div className="admin-content-editor-grid"><label>Example code<textarea rows="6" value={lessonDraft.exampleCode || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, exampleCode: event.target.value } }))} /></label><label>Challenge instructions<textarea rows="6" value={lessonDraft.challengeInstructions || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, challengeInstructions: event.target.value } }))} /></label><label>Starter code<textarea rows="5" value={lessonDraft.starterCode || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, starterCode: event.target.value } }))} /></label><label>Quiz question<textarea rows="3" value={lessonDraft.quizQuestion || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, quizQuestion: event.target.value } }))} /></label><label>Quiz options<textarea rows="4" value={lessonDraft.quizOptionsText || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, quizOptionsText: event.target.value } }))} placeholder="One option per line" /></label><label>Quiz answer<input value={lessonDraft.quizAnswer || ""} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, quizAnswer: event.target.value } }))} /></label></div><label>Publication status<select value={lessonDraft.status || "published"} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, status: event.target.value } }))}><option value="draft">Draft — keep current learner content</option><option value="published">Published — make prepared content live</option><option value="archived">Archived — hide this lesson</option></select></label><label className="admin-checkbox-label"><input type="checkbox" checked={lessonDraft.active !== false} onChange={(event) => setLessonDrafts((current) => ({ ...current, [key]: { ...lessonDraft, active: event.target.checked } }))} /> Visible to learners</label><button type="button" className="admin-primary-button" onClick={() => saveLesson(course.id, lesson)} disabled={savingKey === `lesson-${key}`}><Save size={15} /> Save lesson</button></div></td></tr>}</tbody>; })}</table></div></div>}</article>; })}</div></section>}

          {section === "materials" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">KAI KNOWLEDGE CONTEXT</span><h2>Upload teaching materials</h2><p>Upload a PDF, DOCX, TXT, or Markdown file. Kai uses only relevant excerpts for the active lesson and learner question; it does not teach the whole document.</p></div><FileText size={23} /></div><form className="admin-form" onSubmit={uploadTeachingMaterial}><div className="admin-form-grid"><label>Material title<input value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, title: event.target.value }))} placeholder="JavaScript Fundamentals" /></label><label>Course<select required value={materialForm.courseId} onChange={(event) => setMaterialForm((current) => ({ ...current, courseId: event.target.value, lessonId: "" }))}>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label>Optional lesson<select value={materialForm.lessonId} onChange={(event) => setMaterialForm((current) => ({ ...current, lessonId: event.target.value }))}><option value="">Entire course</option>{(selectedMaterialCourse.lessons || []).map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label><label>Document file<input required type="file" accept=".pdf,.docx,.txt,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={(event) => setMaterialFile(event.target.files?.[0] || null)} /><small className="admin-field-help">Maximum 25 MB. Text is extracted and stored in MongoDB; the original file is not sent to the AI provider.</small></label></div>{materialFile && <span className="admin-selected-file">Selected: {materialFile.name}</span>}<div className="admin-editor-actions"><button type="submit" className="admin-primary-button" disabled={savingKey === "material-new"}><FileText size={15} />{savingKey === "material-new" ? "Extracting text..." : "Connect material to Kai"}</button></div></form></div><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">UPLOADED SOURCES</span><h2>{teachingMaterials.length} material{teachingMaterials.length === 1 ? "" : "s"}</h2></div></div><div className="admin-video-list">{teachingMaterials.map((material) => <div className="admin-video-row" key={material.id}><div className="admin-video-icon"><FileText size={18} /></div><div className="admin-video-copy"><strong>{material.title}</strong><span>{material.courseTitle || material.courseId} · {material.lessonTitle || "Entire course"}</span><p>{material.originalFilename} · {Math.round((material.fileSize || 0) / 1024)} KB</p><small>{material.status === "ready" ? "Ready for Kai" : material.status} · {material.enabled ? "Enabled" : "Disabled"}</small></div><div className="admin-video-actions"><button type="button" className={`admin-status-toggle ${material.enabled ? "on" : "off"}`} onClick={() => toggleTeachingMaterial(material)} disabled={savingKey === `material-${material.id}`}>{material.enabled ? "Enabled" : "Disabled"}</button><button type="button" className="admin-icon-action danger" title="Delete material" onClick={() => deleteTeachingMaterial(material)} disabled={savingKey === `material-${material.id}`}><Trash2 size={15} /></button></div></div>)}</div>{teachingMaterials.length === 0 && <div className="admin-empty">No teaching materials uploaded yet.</div>}</div></section>}
          {section === "videos" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">LEARNER SIDEBAR VIDEOS</span><h2>{editingVideoId ? "Edit video tutorial" : "Add a video tutorial"}</h2><p>{editingVideoId ? "Update this tutorial's details, source, lesson, or availability. Changes appear in the learner sidebar after saving." : "Upload a video file directly or add a hosted video URL. Active tutorials appear in the learner sidebar under Video Tutorials and can also be recommended by Kai when relevant."}</p></div><VideoIcon size={23} /></div><form className="admin-form admin-video-form" onSubmit={saveVideo}><div className="admin-video-mode-switch"><button type="button" className={videoInputMode === "upload" ? "active" : ""} onClick={() => setVideoInputMode("upload")}><VideoIcon size={15} /> Upload video file</button><button type="button" className={videoInputMode === "url" ? "active" : ""} onClick={() => setVideoInputMode("url")}><Globe2 size={15} /> Use video URL</button></div><div className="admin-form-grid"><label>Video title<input required value={videoForm.title} onChange={(event) => setVideoForm((current) => ({ ...current, title: event.target.value }))} placeholder="CSS Flexbox Explained" /></label><label>Topics / tags<input value={videoForm.topics} onChange={(event) => setVideoForm((current) => ({ ...current, topics: event.target.value }))} placeholder="CSS, Flexbox, Alignment" /></label><label>Course<select required value={videoForm.courseId} onChange={(event) => handleVideoCourseChange(event.target.value)}>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label>Lesson<select required value={videoForm.lessonId} onChange={(event) => handleVideoLessonChange(event.target.value)}>{(selectedVideoCourse.lessons || []).map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label></div><div className="admin-wide-field"><div className="admin-field-label-row"><label htmlFor="admin-video-description">Detailed description</label><button type="button" className="admin-secondary-button admin-generate-description" onClick={generateVideoDescription} disabled={descriptionGenerating}>{descriptionGenerating ? <RefreshCw className="admin-spin" size={14} /> : <Zap size={14} />}{descriptionGenerating ? "Kai is writing..." : "Generate by Kai"}</button></div><textarea id="admin-video-description" required rows="4" value={videoForm.description} onChange={(event) => setVideoForm((current) => ({ ...current, description: event.target.value }))} placeholder="Explain the concepts demonstrated in this video so Kai can search it accurately." /></div>{videoInputMode === "upload" ? <label className="admin-wide-field">Video file<input key={videoFileInputKey} type="file" accept="video/*" onChange={(event) => setVideoFile(event.target.files?.[0] || null)} /><small className="admin-field-help">Accepted video files up to 500 MB. The file is stored in MongoDB GridFS. When editing, choose a file only if you want to replace the current video.</small>{videoFile && <span className="admin-selected-file">Selected: {videoFile.name}</span>}</label> : <label className="admin-wide-field">Video URL<input required type="url" value={videoForm.videoUrl} onChange={(event) => setVideoForm((current) => ({ ...current, videoUrl: event.target.value }))} placeholder="https://www.youtube.com/watch?v=..." /><small className="admin-field-help">YouTube and Vimeo links open in an embedded player; direct video URLs use the native player.</small></label>}<label className="admin-checkbox-label"><input type="checkbox" checked={videoForm.active !== false} onChange={(event) => setVideoForm((current) => ({ ...current, active: event.target.checked }))} /> Visible to learners</label><div className="admin-editor-actions"><button type="submit" className="admin-primary-button" disabled={savingKey === "video-new" || savingKey === `video-${editingVideoId}`}><Save size={15} />{savingKey === "video-new" ? "Adding tutorial..." : savingKey === `video-${editingVideoId}` ? "Saving tutorial..." : editingVideoId ? "Save tutorial changes" : "Add to learner tutorials"}</button>{editingVideoId && <button type="button" className="admin-secondary-button" onClick={resetVideoEditor} disabled={savingKey === `video-${editingVideoId}`}>Cancel edit</button>}</div></form></div><div className="admin-panel admin-video-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">LEARNER VIDEO TUTORIALS</span><h2>{videos.length} tutorial{videos.length === 1 ? "" : "s"}</h2></div></div><div className="admin-video-list">{videos.map((video) => <div className="admin-video-row" key={video.id}><div className="admin-video-icon"><VideoIcon size={18} /></div><div className="admin-video-copy"><strong>{video.title}</strong><span>{video.courseTitle || video.courseId} · {video.lessonTitle || video.lessonId}</span><p>{video.description}</p><small>{video.sourceType === "upload" ? `Uploaded file · ${video.originalFilename || "video"}` : "External URL"} · {(video.topics || []).join(" · ") || "No topics"}</small></div><div className="admin-video-actions"><button type="button" className="admin-secondary-button admin-video-edit-button" onClick={() => startEditVideo(video)} disabled={savingKey === `video-${video.id}`}><Pencil size={15} /> Edit</button><button type="button" className={`admin-status-toggle ${video.active ? "on" : "off"}`} onClick={() => toggleVideo(video)} disabled={savingKey === `video-${video.id}`}>{video.active ? "Available" : "Hidden"}</button><button type="button" className="admin-icon-action danger" title="Delete video" onClick={() => deleteVideo(video)} disabled={savingKey === `video-${video.id}`}><Trash2 size={15} /></button></div></div>)}</div>{videos.length === 0 && <div className="admin-empty">No videos yet. Add an uploaded file or a URL above.</div>}</div></section>}

          {section === "challenges" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">CHALLENGE BANK</span><h2>Daily challenge controls</h2><p>Create, activate, archive, and delete the exercises served to learners.</p></div><div className="admin-row-actions"><button type="button" className="admin-secondary-button" onClick={seedChallenges} disabled={savingKey === "challenge-seed"}><Database size={15} /> Seed defaults</button><button type="button" className="admin-primary-button" onClick={() => setSection("new-challenge")}><Plus size={16} /> New challenge</button></div></div><div className="admin-table-wrap admin-challenge-table-wrap"><table className="admin-table"><thead><tr><th>Challenge</th><th>Type</th><th>Difficulty</th><th>XP</th><th>Status</th><th>Actions</th></tr></thead><tbody>{challenges.map((challenge) => <tr key={challenge.id}><td><strong>{challenge.title}</strong><small>{challenge.prompt}</small></td><td>{challenge.type}</td><td>{challenge.difficulty || "—"}</td><td>+{challenge.xp} XP</td><td><button type="button" className={`admin-status-toggle ${challenge.active ? "on" : "off"}`} onClick={() => toggleChallenge(challenge)} disabled={savingKey === `challenge-${challenge.id}`}>{challenge.active ? "Active" : "Archived"}</button></td><td><button type="button" className="admin-icon-action danger" aria-label={`Delete ${challenge.title}`} onClick={() => deleteChallenge(challenge)} disabled={savingKey === `challenge-${challenge.id}`}><Trash2 size={15} /></button></td></tr>)}</tbody></table>{challenges.length === 0 && <div className="admin-empty">No challenges yet. Create one or seed the default challenge bank.</div>}</div></div></section>}

          {section === "new-challenge" && <section className="admin-section"><div className="admin-panel"><div className="admin-toolbar"><div><span className="admin-eyebrow">CHALLENGE BANK</span><h2>Create a daily challenge</h2><p>The canonical answer is stored server-side and is never sent to learners.</p></div><button type="button" className="admin-secondary-button" onClick={() => setSection("challenges")}><X size={15} /> Cancel</button></div><form className="admin-form" onSubmit={createChallenge}><div className="admin-form-grid"><label>Title<input required value={challengeForm.title} onChange={(event) => setChallengeForm((current) => ({ ...current, title: event.target.value }))} /></label><label>Type<select value={challengeForm.type} onChange={(event) => setChallengeForm((current) => ({ ...current, type: event.target.value }))}><option value="short_answer">Short answer</option><option value="mcq">Multiple choice</option><option value="regex">Command / pattern</option><option value="code">Code answer</option></select></label><label>Difficulty<select value={challengeForm.difficulty} onChange={(event) => setChallengeForm((current) => ({ ...current, difficulty: event.target.value }))}><option>easy</option><option>medium</option><option>hard</option></select></label><label>XP reward<input type="number" min="0" max="10000" value={challengeForm.xpReward} onChange={(event) => setChallengeForm((current) => ({ ...current, xpReward: event.target.value }))} /></label></div><label className="admin-wide-field">Prompt<textarea required rows="4" value={challengeForm.prompt} onChange={(event) => setChallengeForm((current) => ({ ...current, prompt: event.target.value }))} /></label><div className="admin-form-grid"><label>Canonical answer<input required value={challengeForm.canonicalAnswer} onChange={(event) => setChallengeForm((current) => ({ ...current, canonicalAnswer: event.target.value }))} /></label><label className="admin-checkbox-label"><input type="checkbox" checked={challengeForm.active} onChange={(event) => setChallengeForm((current) => ({ ...current, active: event.target.checked }))} /> Activate immediately</label></div><label className="admin-wide-field">Choices<textarea rows="4" value={challengeForm.choices} onChange={(event) => setChallengeForm((current) => ({ ...current, choices: event.target.value }))} placeholder="For MCQ only: one choice per line" /></label><label className="admin-wide-field">Requirements<textarea rows="3" value={challengeForm.requirements} onChange={(event) => setChallengeForm((current) => ({ ...current, requirements: event.target.value }))} placeholder="One requirement per line" /></label><label className="admin-wide-field">Starter code<textarea rows="5" value={challengeForm.starter} onChange={(event) => setChallengeForm((current) => ({ ...current, starter: event.target.value }))} /></label><button type="submit" className="admin-primary-button" disabled={savingKey === "challenge-new"}><Save size={15} />{savingKey === "challenge-new" ? "Creating..." : "Create challenge"}</button></form></div></section>}

          {section === "settings" && settings && <section className="admin-section"><div className="admin-panel admin-settings-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">PLATFORM SETTINGS</span><h2>Control the learner experience</h2><p>These values are stored centrally and applied by the server.</p></div><Settings size={23} /></div><form className="admin-form" onSubmit={saveSettings}><div className="admin-form-grid"><label>Academy name<input value={settings.academyName || ""} onChange={(event) => setSettings((current) => ({ ...current, academyName: event.target.value }))} /></label><label>Challenge window hours<input type="number" min="1" max="168" value={settings.challengeWindowHours || 24} onChange={(event) => setSettings((current) => ({ ...current, challengeWindowHours: event.target.value }))} /></label><label>Default challenge XP<input type="number" min="0" max="10000" value={settings.defaultChallengeXP ?? 10} onChange={(event) => setSettings((current) => ({ ...current, defaultChallengeXP: event.target.value }))} /></label><label className="admin-checkbox-label"><input type="checkbox" checked={settings.dailyChallengesEnabled !== false} onChange={(event) => setSettings((current) => ({ ...current, dailyChallengesEnabled: event.target.checked }))} /> Enable daily challenges</label><label>AI provider<select value={settings.aiProvider || "auto"} onChange={(event) => setSettings((current) => ({ ...current, aiProvider: event.target.value }))}><option value="auto">Automatic (Groq first, then OpenRouter)</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option></select></label><label>AI model override<input value={settings.aiModel || ""} onChange={(event) => setSettings((current) => ({ ...current, aiModel: event.target.value }))} placeholder="Leave blank for provider default" /><small className="admin-field-help">Example: openai/gpt-oss-120b, or another model ID supported by the selected provider.</small></label></div><div className="admin-settings-callout"><Zap size={18} /><div><strong>Attempt policy</strong><p>The learner-facing daily challenge keeps the existing five-attempt protection. Correct answers award XP; five incorrect attempts close the challenge.</p></div></div><div className="admin-kai-background-image-control">
                <div className="admin-kai-background-heading">
                  <div>
                    <span className="admin-eyebrow">REAL IMAGE WALLPAPER</span>
                    <h3>Upload Kai’s background image</h3>
                    <p>Upload an image once, then choose “Uploaded Image” below when you want learners to use it.</p>
                  </div>
                  <Bot size={22} />
                </div>
                {settings.kaiBackgroundImageUrl ? (
                  <img className="admin-kai-background-image-preview" src={settings.kaiBackgroundImageUrl} alt={settings.kaiBackgroundImageFilename || "Current Kai background"} />
                ) : (
                  <div className="admin-kai-background-image-empty">No custom image uploaded yet. The built-in Neon Orbit avatar is still available as the fallback.</div>
                )}
                <div className="admin-kai-background-upload">
                  <label className="admin-wide-field">Choose image file
                    <input
                      key={kaiBackgroundFileInputKey}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => setKaiBackgroundFile(event.target.files?.[0] || null)}
                    />
                    <small className="admin-field-help">JPG, PNG, or WebP only; maximum 15 MB. The image is stored in the server database and served to Kai’s teaching page.</small>
                  </label>
                  {kaiBackgroundFile && <span className="admin-selected-file">Selected: {kaiBackgroundFile.name}</span>}
                  <button type="button" className="admin-primary-button" onClick={uploadKaiBackground} disabled={isUploadingKaiBackground || !kaiBackgroundFile}>
                    <Save size={15} />{isUploadingKaiBackground ? "Uploading image..." : "Save image background"}
                  </button>
                </div>
              </div>
              <div className="admin-kai-background-control">
                <div className="admin-kai-background-heading">
                  <div>
                    <span className="admin-eyebrow">KAI TEACHING SPACE</span>
                    <h3>Set the learner Kai background</h3>
                    <p>Choose the exact default wallpaper learners should see. Generated options replace the uploaded image until “Uploaded Image” is selected.</p>
                  </div>
                  <Bot size={22} />
                </div>
                <div className="admin-kai-background-options" role="group" aria-label="Default Kai background">
                  {KAI_BACKGROUND_OPTIONS.map((option) => {
                    const selectedBackground = normalizeKaiBackground(settings.kaiBackground || DEFAULT_KAI_BACKGROUND);
                    const isSelected = selectedBackground === option.id;
                    return (
                      <button
                        type="button"
                        key={option.id}
                        className={`admin-kai-background-option${isSelected ? " selected" : ""}`}
                        onClick={() => setSettings((current) => ({ ...current, kaiBackground: option.id }))}
                        aria-pressed={isSelected}
                      >
                        <span
                          className={`admin-kai-background-preview admin-kai-background-preview-${option.id}`}
                          style={{ "--kai-preview-accent": option.swatches[2] }}
                          aria-hidden="true"
                        >
                          <Bot size={25} strokeWidth={1.25} />
                        </span>
                        <span className="admin-kai-background-copy">
                          <strong>{option.name}</strong>
                          <small>{option.description}</small>
                        </span>
                        <span className="admin-kai-background-status">{isSelected ? "Selected" : "Choose"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="admin-primary-button" disabled={savingKey === "settings"}><Save size={15} />{savingKey === "settings" ? "Saving..." : "Save platform settings"}</button></form></div></section>}
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
