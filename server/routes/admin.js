const fs = require("fs");
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const Challenge = require("../models/Challenge");
const User = require("../models/User");
const CourseOverride = require("../models/CourseOverride");
const LessonOverride = require("../models/LessonOverride");
const PlatformSettings = require("../models/PlatformSettings");
const Video = require("../models/Video");
const TeachingMaterial = require("../models/TeachingMaterial");
const ensureAuth = require("../middleware/ensureAuth");
const ensureAdmin = require("../middleware/ensureAdmin");
const { ensureChallengeBank, getPlatformSettings } = require("../lib/challenges");
const { getCatalogCourses, getCatalogLessons } = require("../lib/catalog");
const { CODELAB_APP_ID, getCodeLabUserScope } = require("../lib/appScope");
const {
  uploadVideoFile,
  deleteVideoFile,
  isCloudinaryConfigured,
  uploadCloudinaryVideo,
  deleteCloudinaryVideo,
  uploadKaiBackground,
  deleteKaiBackgroundFile,
} = require("../lib/videoStorage");
const { serializeVideo, parseTopics } = require("../lib/videoCatalog");
const { extractDocumentText } = require("../lib/teachingMaterials");
const { activeAIProvider: aiProvider, refreshAIProvider, getAIRequestHeaders } = require("../lib/aiProvider");

const router = express.Router();
router.use(ensureAuth, ensureAdmin);

const fetch = globalThis.fetch || ((...args) => import("node-fetch").then((module) => module.default(...args)));

router.use(async (req, res, next) => {
  await refreshAIProvider();
  return next();
});

function extractAssistantText(data) {
  const choice = data?.choices?.[0] || {};
  const message = choice.message || {};
  const content = message.content ?? choice.text ?? "";
  if (Array.isArray(content)) {
    return content
      .map((part) => typeof part === "string" ? part : part?.text || part?.content || "")
      .join(" ");
  }
  return String(content || "");
}

const videoUploadDirectory = "/tmp/codelab-academy-video-uploads";
fs.mkdirSync(videoUploadDirectory, { recursive: true });

const videoUpload = multer({
  storage: multer.diskStorage({
    destination: videoUploadDirectory,
    filename: (req, file, callback) => {
      const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, "-");
      callback(null, `${Date.now()}-${safeName}`);
    },
  }),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (String(file.mimetype || "").startsWith("video/")) return callback(null, true);
    return callback(new Error("Only video files can be uploaded"));
  },
});

const kaiBackgroundUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(String(file.mimetype || "").toLowerCase())) {
      return callback(null, true);
    }
    return callback(new Error("Only JPG, PNG, or WebP image files can be uploaded"));
  },
});

function parseVideoUpload(req, res, next) {
  videoUpload.single("videoFile")(req, res, (error) => {
    if (error) {
      return res.status(400).json({ success: false, message: error.message || "Video upload failed" });
    }
    return next();
  });
}

const teachingMaterialUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const type = String(file.mimetype || "").toLowerCase();
    const extension = path.extname(file.originalname || "").toLowerCase();
    if (["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/markdown"].includes(type)
      || [".pdf", ".docx", ".txt", ".md", ".markdown"].includes(extension)) return callback(null, true);
    return callback(new Error("Only PDF, DOCX, TXT, and Markdown files can be uploaded"));
  },
});

function parseTeachingMaterialUpload(req, res, next) {
  teachingMaterialUpload.single("materialFile")(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.message || "Teaching material upload failed" });
    return next();
  });
}

function safeUser(user, codeLabCourseIds) {
  const codeLabCourseIdSet = new Set(codeLabCourseIds || []);
  const courseProgress = (user.courseProgress || []).filter((item) => codeLabCourseIdSet.has(String(item.courseId || "")));
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role || "user",
    isActive: user.isActive !== false,
    xp: user.xp || 0,
    level: user.level || 1,
    dayStreak: user.dayStreak || 0,
    badges: user.badges || 0,
    completedLessons: courseProgress.reduce((total, item) => total + (Number(item.lessonsCompleted) || 0), 0),
    coursesStarted: courseProgress.length,
    courseProgress,
    dailyChallenge: user.dailyChallenge
      ? {
          attempts: user.dailyChallenge.attempts || 0,
          completed: Boolean(user.dailyChallenge.completed),
          closed: Boolean(user.dailyChallenge.closed),
          expiresAt: user.dailyChallenge.expiresAt,
        }
      : null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function safeChallenge(challenge) {
  const plain = typeof challenge.toObject === "function" ? challenge.toObject() : challenge;
  return {
    ...plain,
    id: String(plain._id || plain.id),
    xp: plain.xpReward || plain.xp || 0,
  };
}

function pickFields(source, allowed) {
  return allowed.reduce((result, field) => {
    if (source[field] !== undefined) result[field] = source[field];
    return result;
  }, {});
}

function serializePlatformSettings(settings) {
  const plain = typeof settings?.toObject === "function" ? settings.toObject() : { ...(settings || {}) };
  const imageId = plain.kaiBackgroundImageFileId ? String(plain.kaiBackgroundImageFileId) : "";
  const imageVersion = plain.kaiBackgroundImageUpdatedAt || plain.updatedAt || "";
  return {
    ...plain,
    kaiBackgroundImageFileId: imageId || null,
    kaiBackgroundImageUrl: imageId
      ? `/api/kai/background/image?v=${encodeURIComponent(new Date(imageVersion).getTime() || imageId)}`
      : "",
  };
}

router.get("/summary", async (req, res) => {
  try {
    const databaseReadyState = mongoose.connection.readyState;
    const database = {
      connected: databaseReadyState === 1,
      state: databaseReadyState === 1 ? "connected" : databaseReadyState === 2 ? "connecting" : "unavailable",
    };
    if (!database.connected) {
      return res.json({
        success: true,
        database,
        message: "MongoDB is not connected; database metrics are unavailable.",
        summary: { users: null, activeUsers: null, challenges: null, activeChallenges: null, courses: null, activeCourses: null },
      });
    }

    const { filter: codeLabUserFilter } = await getCodeLabUserScope();
    const [users, activeUsers, challengeCount, activeChallenges, courses] = await Promise.all([
      User.countDocuments(codeLabUserFilter).maxTimeMS(5000),
      User.countDocuments({ $and: [codeLabUserFilter, { isActive: { $ne: false } }] }).maxTimeMS(5000),
      Challenge.countDocuments({}).maxTimeMS(5000),
      Challenge.countDocuments({ active: true }).maxTimeMS(5000),
      getCatalogCourses({ includeInactive: true }),
    ]);

    return res.json({
      success: true,
        database,
        summary: {
        users,
        activeUsers,
        challenges: challengeCount,
        activeChallenges,
        courses: courses.length,
        activeCourses: courses.filter((course) => course.active !== false).length,
      },
    });
  } catch (error) {
    console.error("Admin summary error:", error);
    return res.status(500).json({ success: false, message: "Could not load admin summary" });
  }
});

router.get("/users", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, databaseUnavailable: true, message: "MongoDB is not connected; user records are unavailable." });
    }
    const { filter: codeLabUserFilter, courseIds } = await getCodeLabUserScope();
    const users = await User.find(codeLabUserFilter)
      .maxTimeMS(5000)
      .select("name email role isActive xp level dayStreak badges completedLessons coursesStarted courseProgress dailyChallenge createdAt updatedAt")
      .sort({ createdAt: -1 })
      .lean();
    return res.json({
      success: true,
      database: { connected: true, state: "connected", source: "mongodb" },
      count: users.length,
      users: users.map((user) => safeUser(user, courseIds)),
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({ success: false, message: "Could not load users" });
  }
});

router.get("/waitlist", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, databaseUnavailable: true, message: "MongoDB is not connected; waitlist records are unavailable." });
    }
    const { filter: codeLabUserFilter, courseIds } = await getCodeLabUserScope();
    const courseIdSet = new Set(courseIds);
    const users = await User.find({
      $and: [codeLabUserFilter, { "waitlistedCourses.courseId": { $in: courseIds } }],
    })
      .select("name email waitlistedCourses")
      .lean();
    const entries = users.flatMap((user) => (user.waitlistedCourses || [])
      .filter((item) => courseIdSet.has(String(item.courseId || "")))
      .map((item) => ({
        courseId: item.courseId,
        courseTitle: item.courseTitle,
        joinedAt: item.joinedAt,
        learner: {
          id: String(user._id),
          name: user.name,
          email: user.email,
        },
      }))).sort((a, b) => new Date(b.joinedAt || 0).getTime() - new Date(a.joinedAt || 0).getTime());
    return res.json({ success: true, count: entries.length, entries });
  } catch (error) {
    console.error("Admin waitlist error:", error);
    return res.status(500).json({ success: false, message: "Could not load the learner waitlist" });
  }
});

router.patch("/users/:userId", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["role", "isActive", "xp", "level", "dayStreak", "badges"]);
    if (String(req.params.userId) === String(req.admin._id) && (updates.role === "user" || updates.isActive === false)) {
      return res.status(400).json({ success: false, message: "You cannot remove administrator access from your active session" });
    }
    if (updates.role && !["user", "admin"].includes(updates.role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    for (const field of ["xp", "level", "dayStreak", "badges"]) {
      if (updates[field] !== undefined) {
        updates[field] = Math.max(0, Number(updates[field]) || 0);
      }
    }

    if (req.body.resetProgress === true) {
      Object.assign(updates, {
        xp: 0,
        level: 1,
        dayStreak: 0,
        badges: 0,
        completedLessons: 0,
        coursesStarted: 0,
        courseProgress: [],
        lessonSessions: [],
        currentCourse: undefined,
        currentLesson: undefined,
      });
    }

    const { filter: codeLabUserFilter, courseIds } = await getCodeLabUserScope();
    const user = await User.findOneAndUpdate(
      { _id: req.params.userId, ...codeLabUserFilter },
      { $set: updates, $addToSet: { appMemberships: CODELAB_APP_ID } },
      { new: true, runValidators: true }
    )
      .select("name email role isActive xp level dayStreak badges completedLessons coursesStarted courseProgress dailyChallenge createdAt updatedAt")
      .lean();
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.json({ success: true, user: safeUser(user, courseIds) });
  } catch (error) {
    console.error("Admin update user error:", error);
    return res.status(500).json({ success: false, message: "Could not update user" });
  }
});

router.get("/courses", async (req, res) => {
  try {
    const courses = await getCatalogCourses({ includeInactive: true });
    const withLessons = await Promise.all(courses.map(async (course) => ({
      ...course,
      lessons: await getCatalogLessons(course.id, { includeInactive: true }),
    })));
    return res.json({ success: true, courses: withLessons });
  } catch (error) {
    console.error("Admin courses error:", error);
    return res.status(500).json({ success: false, message: "Could not load course content" });
  }
});

router.get("/teaching-materials", async (req, res) => {
  try {
    const materials = await TeachingMaterial.find({}).sort({ createdAt: -1 }).select("-extractedText").lean();
    return res.json({ success: true, materials: materials.map((material) => ({ ...material, id: String(material._id) })) });
  } catch (error) {
    console.error("Admin teaching materials error:", error);
    return res.status(500).json({ success: false, message: "Could not load teaching materials" });
  }
});

router.post("/teaching-materials", parseTeachingMaterialUpload, async (req, res) => {
  try {
    const { courseId, courseTitle, lessonId = "", lessonTitle = "", title } = req.body || {};
    if (!req.file) return res.status(400).json({ success: false, message: "Choose a PDF, DOCX, TXT, or Markdown file" });
    if (!String(courseId || "").trim()) return res.status(400).json({ success: false, message: "A course is required" });
    const extractedText = await extractDocumentText(req.file.buffer, req.file.mimetype, req.file.originalname);
    if (!extractedText) return res.status(400).json({ success: false, message: "No readable text was found in this document" });
    const material = await TeachingMaterial.create({
      courseId: String(courseId).trim(),
      courseTitle: String(courseTitle || "").trim(),
      lessonId: String(lessonId || "").trim(),
      lessonTitle: String(lessonTitle || "").trim(),
      title: String(title || path.basename(req.file.originalname, path.extname(req.file.originalname))).trim(),
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      extractedText,
      uploadedBy: String(req.admin._id),
      status: "ready",
      enabled: true,
    });
    const savedMaterial = material.toObject();
    delete savedMaterial.extractedText;
    return res.status(201).json({ success: true, material: { ...savedMaterial, id: String(material._id), extractedCharacters: extractedText.length } });
  } catch (error) {
    console.error("Admin teaching material upload error:", error);
    return res.status(400).json({ success: false, message: error.message || "Could not process teaching material" });
  }
});

router.patch("/teaching-materials/:materialId", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["title", "courseId", "courseTitle", "lessonId", "lessonTitle", "enabled"]);
    if (updates.title !== undefined && !String(updates.title).trim()) return res.status(400).json({ success: false, message: "Material title cannot be empty" });
    if (updates.enabled !== undefined) updates.enabled = Boolean(updates.enabled);
    const material = await TeachingMaterial.findByIdAndUpdate(req.params.materialId, { $set: updates }, { new: true, runValidators: true }).select("-extractedText").lean();
    if (!material) return res.status(404).json({ success: false, message: "Teaching material not found" });
    return res.json({ success: true, material: { ...material, id: String(material._id) } });
  } catch (error) {
    console.error("Admin teaching material update error:", error);
    return res.status(500).json({ success: false, message: "Could not update teaching material" });
  }
});

router.delete("/teaching-materials/:materialId", async (req, res) => {
  try {
    const material = await TeachingMaterial.findByIdAndDelete(req.params.materialId);
    if (!material) return res.status(404).json({ success: false, message: "Teaching material not found" });
    return res.json({ success: true });
  } catch (error) {
    console.error("Admin teaching material delete error:", error);
    return res.status(500).json({ success: false, message: "Could not delete teaching material" });
  }
});

router.patch("/courses/:courseId", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["title", "description", "category", "level", "active"]);
    if (updates.title !== undefined && !String(updates.title).trim()) {
      return res.status(400).json({ success: false, message: "Course title cannot be empty" });
    }

    const override = await CourseOverride.findOneAndUpdate(
      { courseId: req.params.courseId },
      { $set: { ...updates, updatedBy: String(req.admin._id) } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean();
    return res.json({ success: true, override });
  } catch (error) {
    console.error("Admin update course error:", error);
    return res.status(500).json({ success: false, message: "Could not update course" });
  }
});

router.patch("/courses/:courseId/lessons/:lessonId", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["title", "description", "level", "estimatedTime", "objectives", "exampleCode", "challengeInstructions", "starterCode", "quizQuestion", "quizOptions", "quizAnswer", "sections", "status", "active"]);
    if (updates.title !== undefined && !String(updates.title).trim()) {
      return res.status(400).json({ success: false, message: "Lesson title cannot be empty" });
    }
    if (updates.status !== undefined && !["draft", "published", "archived"].includes(updates.status)) {
      return res.status(400).json({ success: false, message: "Invalid lesson publication status" });
    }

    const override = await LessonOverride.findOneAndUpdate(
      { courseId: req.params.courseId, lessonId: req.params.lessonId },
      {
        $set: {
          ...updates,
          ...(updates.status === "published" ? { publishedAt: new Date(), publishedBy: String(req.admin._id) } : {}),
          updatedBy: String(req.admin._id),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean();
    return res.json({ success: true, override });
  } catch (error) {
    console.error("Admin update lesson error:", error);
    return res.status(500).json({ success: false, message: "Could not update lesson" });
  }
});

router.get("/videos", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, databaseUnavailable: true, message: "MongoDB is not connected; video records are unavailable." });
    }
    const videos = await Video.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, count: videos.length, videos: videos.map(serializeVideo) });
  } catch (error) {
    console.error("Admin videos error:", error);
    return res.status(500).json({ success: false, message: "Could not load videos" });
  }
});

router.post("/videos", parseVideoUpload, async (req, res) => {
  let storageFileId = null;
  let cloudinaryAsset = null;
  let temporaryFilePath = null;
  try {
    temporaryFilePath = req.file?.path || null;
    const {
      title,
      description,
      topics,
      courseId,
      courseTitle,
      lessonId,
      lessonTitle,
      videoUrl,
    } = req.body || {};

    if (!String(title || "").trim() || !String(description || "").trim() || !String(courseId || "").trim() || !String(lessonId || "").trim()) {
      return res.status(400).json({ success: false, message: "Title, description, course, and lesson are required" });
    }
    if (req.file && videoUrl) {
      return res.status(400).json({ success: false, message: "Choose either an uploaded file or a video URL, not both" });
    }
    if (!req.file && !String(videoUrl || "").trim()) {
      return res.status(400).json({ success: false, message: "Upload a video file or provide a video URL" });
    }

    let normalizedUrl = "";
    if (!req.file) {
      try {
        const parsedUrl = new URL(String(videoUrl).trim());
        if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new Error("Unsupported protocol");
        normalizedUrl = parsedUrl.toString();
      } catch {
        return res.status(400).json({ success: false, message: "Video URL must be a valid http or https URL" });
      }
    }

    if (req.file) {
      const metadata = { uploadedBy: String(req.admin._id), courseId: String(courseId), lessonId: String(lessonId) };
      if (isCloudinaryConfigured()) {
        cloudinaryAsset = await uploadCloudinaryVideo(req.file.path, req.file.originalname, metadata);
      } else {
        storageFileId = await uploadVideoFile(req.file.path, req.file.originalname, req.file.mimetype, metadata);
      }
    }

    const video = await Video.create({
      title: String(title).trim(),
      description: String(description).trim(),
      topics: parseTopics(topics),
      courseId: String(courseId).trim(),
      courseTitle: String(courseTitle || "").trim(),
      lessonId: String(lessonId).trim(),
      lessonTitle: String(lessonTitle || "").trim(),
      sourceType: req.file ? "upload" : "url",
      videoUrl: normalizedUrl,
      storageFileId,
      cloudinaryPublicId: cloudinaryAsset?.publicId || "",
      cloudinaryUrl: cloudinaryAsset?.secureUrl || "",
      cloudinaryResourceType: cloudinaryAsset?.resourceType || "video",
      originalFilename: req.file?.originalname || "",
      mimeType: req.file?.mimetype || "",
      fileSize: cloudinaryAsset?.bytes || req.file?.size || 0,
      duration: cloudinaryAsset?.duration || 0,
      active: true,
      createdBy: String(req.admin._id),
      updatedBy: String(req.admin._id),
    });

    return res.status(201).json({ success: true, video: serializeVideo(video) });
  } catch (error) {
    if (storageFileId) {
      try { await deleteVideoFile(storageFileId); } catch (cleanupError) { console.error("Video cleanup error:", cleanupError); }
    }
    if (cloudinaryAsset?.publicId) {
      try { await deleteCloudinaryVideo(cloudinaryAsset.publicId); } catch (cleanupError) { console.error("Cloudinary video cleanup error:", cleanupError); }
    }
    console.error("Admin create video error:", error);
    return res.status(500).json({ success: false, message: error.message || "Could not create video" });
  } finally {
    if (temporaryFilePath) {
      try { await fs.promises.unlink(temporaryFilePath); } catch (cleanupError) { console.error("Temporary video cleanup error:", cleanupError); }
    }
  }
});

router.post("/videos/generate-description", async (req, res) => {
  try {
    if (!aiProvider.configured) {
      return res.status(503).json({ success: false, message: "Kai description generation is not configured" });
    }

    const title = String(req.body?.title || "").trim();
    const courseTitle = String(req.body?.courseTitle || "").trim();
    const lessonTitle = String(req.body?.lessonTitle || "").trim();
    const topics = String(req.body?.topics || "").trim();
    if (!title && !courseTitle && !lessonTitle && !topics) {
      return res.status(400).json({ success: false, message: "Add a title, course, lesson, or topic first" });
    }

    const requestBody = {
      model: aiProvider.model,
      messages: [
        {
          role: "system",
          content: "You are Kai, a concise technical instructor. Write exactly one short sentence, no more than 24 words, describing an educational coding video. Do not use quotation marks, headings, or bullet points.",
        },
        {
          role: "user",
          content: `Write a short description for this tutorial. Title: ${title || "Untitled tutorial"}. Course: ${courseTitle || "General development"}. Lesson: ${lessonTitle || "General lesson"}. Topics: ${topics || "technical concepts"}.`,
        },
      ],
      temperature: 0.35,
      // Reasoning models can spend the entire small budget thinking and leave
      // no visible answer. Give Kai enough room for a final short sentence.
      max_tokens: 256,
    };
    if (aiProvider.name === "groq" && /gpt-oss/i.test(aiProvider.model)) requestBody.reasoning_effort = "low";

    const response = await fetch(aiProvider.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAIRequestHeaders(aiProvider),
      },
      body: JSON.stringify(requestBody),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Kai description API error:", response.status, data);
      return res.status(502).json({ success: false, message: "Kai could not generate the description right now" });
    }

    const description = extractAssistantText(data)
      .replace(/^\s*["'`]+|["'`]+\s*$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!description) {
      console.error("Kai returned no visible description text:", {
        model: aiProvider.model,
        finishReason: data?.choices?.[0]?.finish_reason || null,
        hasChoices: Array.isArray(data?.choices) && data.choices.length > 0,
      });
      return res.status(502).json({ success: false, message: "Kai did not return a visible description. Please try again." });
    }

    return res.json({ success: true, description: description.slice(0, 240) });
  } catch (error) {
    console.error("Kai description generation error:", error);
    return res.status(502).json({ success: false, message: "Kai could not generate the description right now" });
  }
});

router.patch("/videos/:videoId", parseVideoUpload, async (req, res) => {
  let replacementFileId = null;
  let replacementCloudinaryAsset = null;
  let temporaryFilePath = null;
  try {
    temporaryFilePath = req.file?.path || null;
    const video = await Video.findById(req.params.videoId);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });

    const updates = pickFields(req.body || {}, ["title", "description", "topics", "courseId", "courseTitle", "lessonId", "lessonTitle", "active"]);
    if (updates.title !== undefined && !String(updates.title).trim()) {
      return res.status(400).json({ success: false, message: "Video title cannot be empty" });
    }
    if (updates.description !== undefined && !String(updates.description).trim()) {
      return res.status(400).json({ success: false, message: "Video description cannot be empty" });
    }
    if (updates.courseId !== undefined && !String(updates.courseId).trim()) {
      return res.status(400).json({ success: false, message: "Video course cannot be empty" });
    }
    if (updates.lessonId !== undefined && !String(updates.lessonId).trim()) {
      return res.status(400).json({ success: false, message: "Video lesson cannot be empty" });
    }
    if (updates.topics !== undefined) updates.topics = parseTopics(updates.topics);
    if (updates.active !== undefined) updates.active = updates.active === true || String(updates.active).toLowerCase() === "true";

    const incomingUrl = String(req.body?.videoUrl || "").trim();
    if (req.file && incomingUrl) {
      return res.status(400).json({ success: false, message: "Choose either an uploaded file or a video URL, not both" });
    }

    if (req.file) {
      const metadata = { uploadedBy: String(req.admin._id), courseId: String(req.body?.courseId || video.courseId), lessonId: String(req.body?.lessonId || video.lessonId) };
      if (isCloudinaryConfigured()) {
        replacementCloudinaryAsset = await uploadCloudinaryVideo(req.file.path, req.file.originalname, metadata);
      } else {
        replacementFileId = await uploadVideoFile(req.file.path, req.file.originalname, req.file.mimetype, metadata);
      }
      updates.sourceType = "upload";
      updates.videoUrl = "";
      updates.storageFileId = replacementFileId;
      updates.cloudinaryPublicId = replacementCloudinaryAsset?.publicId || "";
      updates.cloudinaryUrl = replacementCloudinaryAsset?.secureUrl || "";
      updates.cloudinaryResourceType = replacementCloudinaryAsset?.resourceType || "video";
      updates.originalFilename = req.file.originalname || "";
      updates.mimeType = req.file.mimetype || "video/mp4";
      updates.fileSize = replacementCloudinaryAsset?.bytes || req.file.size || 0;
      updates.duration = replacementCloudinaryAsset?.duration || 0;
    } else if (incomingUrl) {
      try {
        const parsedUrl = new URL(incomingUrl);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new Error("Unsupported protocol");
        updates.sourceType = "url";
        updates.videoUrl = parsedUrl.toString();
        updates.storageFileId = null;
        updates.cloudinaryPublicId = "";
        updates.cloudinaryUrl = "";
        updates.originalFilename = "";
        updates.mimeType = "";
        updates.fileSize = 0;
      } catch {
        return res.status(400).json({ success: false, message: "Video URL must be a valid http or https URL" });
      }
    }

    updates.updatedBy = String(req.admin._id);
    const updatedVideo = await Video.findByIdAndUpdate(req.params.videoId, { $set: updates }, { new: true, runValidators: true });
    if (!updatedVideo) {
      if (replacementFileId) {
        try { await deleteVideoFile(replacementFileId); } catch (cleanupError) { console.error("Replacement video cleanup error:", cleanupError); }
      }
      if (replacementCloudinaryAsset?.publicId) {
        try { await deleteCloudinaryVideo(replacementCloudinaryAsset.publicId); } catch (cleanupError) { console.error("Replacement Cloudinary cleanup error:", cleanupError); }
      }
      return res.status(404).json({ success: false, message: "Video not found" });
    }

    if (replacementFileId && video.storageFileId) {
      try { await deleteVideoFile(video.storageFileId); } catch (cleanupError) { console.error("Previous video cleanup error:", cleanupError); }
    }
    if (replacementCloudinaryAsset?.publicId && video.cloudinaryPublicId) {
      try { await deleteCloudinaryVideo(video.cloudinaryPublicId); } catch (cleanupError) { console.error("Previous Cloudinary cleanup error:", cleanupError); }
    }
    if (incomingUrl && video.storageFileId) {
      try { await deleteVideoFile(video.storageFileId); } catch (cleanupError) { console.error("Previous video cleanup error:", cleanupError); }
    }
    if (incomingUrl && video.cloudinaryPublicId) {
      try { await deleteCloudinaryVideo(video.cloudinaryPublicId); } catch (cleanupError) { console.error("Previous Cloudinary cleanup error:", cleanupError); }
    }

    return res.json({ success: true, video: serializeVideo(updatedVideo) });
  } catch (error) {
    if (replacementFileId) {
      try { await deleteVideoFile(replacementFileId); } catch (cleanupError) { console.error("Replacement video cleanup error:", cleanupError); }
    }
    if (replacementCloudinaryAsset?.publicId) {
      try { await deleteCloudinaryVideo(replacementCloudinaryAsset.publicId); } catch (cleanupError) { console.error("Replacement Cloudinary cleanup error:", cleanupError); }
    }
    console.error("Admin update video error:", error);
    return res.status(500).json({ success: false, message: error.message || "Could not update video" });
  } finally {
    if (temporaryFilePath) {
      try { await fs.promises.unlink(temporaryFilePath); } catch (cleanupError) { console.error("Temporary video cleanup error:", cleanupError); }
    }
  }
});

router.delete("/videos/:videoId", async (req, res) => {
  try {
    const video = await Video.findByIdAndDelete(req.params.videoId);
    if (!video) return res.status(404).json({ success: false, message: "Video not found" });
    if (video.storageFileId) {
      try { await deleteVideoFile(video.storageFileId); } catch (cleanupError) { console.error("Video file cleanup error:", cleanupError); }
    }
    if (video.cloudinaryPublicId) {
      try { await deleteCloudinaryVideo(video.cloudinaryPublicId); } catch (cleanupError) { console.error("Cloudinary video cleanup error:", cleanupError); }
    }
    return res.json({ success: true, id: String(video._id) });
  } catch (error) {
    console.error("Admin delete video error:", error);
    return res.status(500).json({ success: false, message: "Could not delete video" });
  }
});

router.get("/challenges", async (req, res) => {
  try {
    const challenges = await Challenge.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, challenges: challenges.map(safeChallenge) });
  } catch (error) {
    console.error("Admin challenges error:", error);
    return res.status(500).json({ success: false, message: "Could not load challenges" });
  }
});

router.post("/challenges", async (req, res) => {
  try {
    const payload = pickFields(req.body || {}, ["title", "type", "prompt", "choices", "canonicalAnswer", "requirements", "starter", "xpReward", "active", "difficulty"]);
    if (!payload.title || !payload.prompt || payload.canonicalAnswer === undefined) {
      return res.status(400).json({ success: false, message: "Title, prompt, and canonical answer are required" });
    }
    if (payload.xpReward === undefined) {
      const settings = await getPlatformSettings();
      payload.xpReward = settings.defaultChallengeXP;
    }
    const challenge = await Challenge.create(payload);
    return res.status(201).json({ success: true, challenge: safeChallenge(challenge) });
  } catch (error) {
    console.error("Admin create challenge error:", error);
    return res.status(500).json({ success: false, message: "Could not create challenge" });
  }
});

router.patch("/challenges/:challengeId", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["title", "type", "prompt", "choices", "canonicalAnswer", "requirements", "starter", "xpReward", "active", "difficulty"]);
    const challenge = await Challenge.findByIdAndUpdate(req.params.challengeId, { $set: updates }, { new: true, runValidators: true });
    if (!challenge) return res.status(404).json({ success: false, message: "Challenge not found" });
    return res.json({ success: true, challenge: safeChallenge(challenge) });
  } catch (error) {
    console.error("Admin update challenge error:", error);
    return res.status(500).json({ success: false, message: "Could not update challenge" });
  }
});

router.delete("/challenges/:challengeId", async (req, res) => {
  try {
    const challenge = await Challenge.findByIdAndDelete(req.params.challengeId);
    if (!challenge) return res.status(404).json({ success: false, message: "Challenge not found" });
    return res.json({ success: true });
  } catch (error) {
    console.error("Admin delete challenge error:", error);
    return res.status(500).json({ success: false, message: "Could not delete challenge" });
  }
});

router.post("/challenges/seed", async (req, res) => {
  try {
    await ensureChallengeBank();
    const challenges = await Challenge.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, challenges: challenges.map(safeChallenge) });
  } catch (error) {
    console.error("Admin seed challenges error:", error);
    return res.status(500).json({ success: false, message: "Could not seed challenges" });
  }
});

router.get("/settings", async (req, res) => {
  try {
    const settings = await getPlatformSettings();
    return res.json({ success: true, settings: serializePlatformSettings(settings) });
  } catch (error) {
    console.error("Admin settings error:", error);
    return res.status(500).json({ success: false, message: "Could not load settings" });
  }
});

router.post("/settings/kai-background-image", (req, res) => {
  kaiBackgroundUpload.single("backgroundImage")(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({ success: false, message: uploadError.message || "Kai background upload failed" });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Choose a JPG, PNG, or WebP image first" });
    }

    let uploadedFileId = null;
    try {
      const safeFilename = path.basename(req.file.originalname || "kai-background").replace(/[^a-zA-Z0-9._-]/g, "-");
      uploadedFileId = await uploadKaiBackground(
        req.file.buffer,
        `${Date.now()}-${safeFilename}`,
        req.file.mimetype,
        { uploadedBy: String(req.admin._id), purpose: "kai-background" }
      );

      const currentSettings = await getPlatformSettings();
      const settings = await PlatformSettings.findOneAndUpdate(
        { _id: "platform" },
        {
          $set: {
            kaiBackgroundImageFileId: uploadedFileId,
            kaiBackgroundImageFilename: req.file.originalname,
            kaiBackgroundImageMimeType: req.file.mimetype,
            kaiBackgroundImageUpdatedAt: new Date(),
            updatedBy: String(req.admin._id),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
      ).lean();

      if (currentSettings?.kaiBackgroundImageFileId) {
        try {
          await deleteKaiBackgroundFile(currentSettings.kaiBackgroundImageFileId);
        } catch (cleanupError) {
          console.error("Old Kai background cleanup error:", cleanupError);
        }
      }

      return res.json({ success: true, settings: serializePlatformSettings(settings) });
    } catch (error) {
      if (uploadedFileId) {
        try { await deleteKaiBackgroundFile(uploadedFileId); } catch (cleanupError) { console.error("Kai background cleanup error:", cleanupError); }
      }
      console.error("Admin Kai background upload error:", error);
      return res.status(500).json({ success: false, message: error.message || "Could not save the Kai background image" });
    }
  });
});

router.patch("/settings", async (req, res) => {
  try {
    const updates = pickFields(req.body || {}, ["academyName", "challengeWindowHours", "defaultChallengeXP", "dailyChallengesEnabled", "aiProvider", "aiModel", "kaiBackground"]);
    if (updates.academyName !== undefined) {
      updates.academyName = String(updates.academyName).trim();
      if (!updates.academyName) return res.status(400).json({ success: false, message: "Academy name cannot be empty" });
    }
    if (updates.challengeWindowHours !== undefined) {
      updates.challengeWindowHours = Math.max(1, Math.min(168, Number(updates.challengeWindowHours) || 24));
    }
    if (updates.defaultChallengeXP !== undefined) {
      updates.defaultChallengeXP = Math.max(0, Math.min(10000, Number(updates.defaultChallengeXP) || 0));
    }
    if (updates.aiProvider !== undefined) {
      updates.aiProvider = String(updates.aiProvider || "auto").trim().toLowerCase();
      if (!["auto", "groq", "openrouter"].includes(updates.aiProvider)) {
        return res.status(400).json({ success: false, message: "Invalid AI provider" });
      }
    }
    if (updates.aiModel !== undefined) {
      updates.aiModel = String(updates.aiModel || "").trim().slice(0, 200);
    }
    if (updates.kaiBackground !== undefined) {
      const allowedKaiBackgrounds = new Set([
        "uploaded-image",
        "violet-aurora", "circuit-night", "neon-orbit", "terminal-green", "soft-study",
        "aurora-study", "circuit-study", "forest-study", "cosmic-study",
      ]);
      updates.kaiBackground = String(updates.kaiBackground || "");
      if (!allowedKaiBackgrounds.has(updates.kaiBackground)) {
        return res.status(400).json({ success: false, message: "Invalid Kai background" });
      }
    }

    const settings = await PlatformSettings.findOneAndUpdate(
      { _id: "platform" },
      { $set: { ...updates, updatedBy: String(req.admin._id) } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean();
    return res.json({ success: true, settings: serializePlatformSettings(settings) });
  } catch (error) {
    console.error("Admin update settings error:", error);
    return res.status(500).json({ success: false, message: "Could not update settings" });
  }
});

module.exports = router;
