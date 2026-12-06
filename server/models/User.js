const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      // Keep compatibility with accounts created by the earlier schema,
      // which stored regular learners as "student" instead of "user".
      enum: ["user", "student", "admin"],
      default: "user",
    },

    appMemberships: {
      type: [String],
      default: [],
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    appearancePreset: {
      type: String,
      enum: ["default", "midnight", "light", "cyber-purple", "matrix", "ocean", "sunset", "clean", "forest", "contrast", "white-purple"],
      default: "default",
    },

    designPreset: {
      type: String,
      enum: ["classic", "focus", "rail", "canvas"],
      default: "classic",
    },

    learningAssessments: [
      {
        courseId: { type: String, required: true },
        courseTitle: String,
        experience: String,
        programmingExperience: String,
        goal: String,
        learningPreference: String,
        studyTime: String,
        completedAt: { type: Date, default: Date.now },
      },
    ],

    waitlistedCourses: [
      {
        _id: false,
        courseId: { type: String, required: true },
        courseTitle: { type: String, required: true },
        joinedAt: { type: Date, default: Date.now },
      },
    ],

    kaiBackground: {
      type: String,
      enum: ["violet-aurora", "circuit-night", "neon-orbit", "terminal-green", "soft-study"],
      default: undefined,
    },

    xp: {
      type: Number,
      default: 0,
    },

    level: {
      type: Number,
      default: 1,
    },

    completedLessons: {
      type: Number,
      default: 0,
    },

    dayStreak: {
      type: Number,
      default: 0,
    },

    coursesStarted: {
      type: Number,
      default: 0,
    },

    badges: {
      type: Number,
      default: 0,
    },

    // ============================================
    // LESSON PROGRESS TRACKING
    // ============================================

    currentCourse: {
      id: String,
      title: String,
    },

    currentLesson: {
      id: String,
      title: String,
      index: Number,
      completed: {
        type: Boolean,
        default: false,
      },
    },

    courseProgress: [
      {
        courseId: String,
        courseTitle: String,
        lessonsCompleted: {
          type: Number,
          default: 0,
        },
        totalLessons: Number,
        lastLessonIndex: Number,
        completedLessonIds: [String],
        startedAt: Date,
        lastAccessedAt: Date,
        completedAt: Date,
        readinessStatus: {
          type: String,
          enum: ["not-reviewed", "ready", "needs-practice", "completed"],
          default: "not-reviewed",
        },
        readyForNextCourse: {
          type: Boolean,
          default: false,
        },
        readinessSummary: String,
        readyAt: Date,
        unlockedAt: Date,
        unlockedBy: {
          type: String,
          default: "kai",
        },
      },
    ],

    lessonSessions: [
      {
        courseId: String,
        lessonId: String,
        lessonIndex: Number,
        conversationHistory: [
          {
            role: String,
            content: String,
            contentBlocks: {
              type: mongoose.Schema.Types.Mixed,
              default: null,
            },
            video: {
              type: mongoose.Schema.Types.Mixed,
              default: null,
            },
            timestamp: Date,
          },
        ],
        startedAt: Date,
        lastAccessedAt: Date,
        completed: {
          type: Boolean,
          default: false,
        },
        completedAt: Date,
        summary: String,
        assessmentPassed: {
          type: Boolean,
          default: false,
        },
        assessmentScore: Number,
        assessmentAttempt: Number,
        assessmentFeedback: String,
        assessmentCompletedAt: Date,
      },
    ],

    kaiFeedback: [
      {
        courseId: { type: String, required: true },
        lessonId: { type: String, required: true },
        messageId: { type: String, required: true },
        rating: {
          type: String,
          enum: ["like", "dislike"],
          required: true,
        },
        messagePreview: String,
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],

    // ============================================
    // DAILY CHALLENGE
    // - Stores the assigned challenge for a rolling 24-hour window
    // - date: ISO date string (YYYY-MM-DD) for display/audit
    // - challengeId: references the challenge bank id
    // - assignedAt, expiresAt, viewedAt, attempts, completed, closed
    // ============================================

    dailyChallenge: {
      date: String,
      challengeId: String,
      courseId: String,
      assignedAt: Date,
      expiresAt: Date,
      viewedAt: Date,
      viewTokenHash: String,
      viewRequestId: String,
      attempts: {
        type: Number,
        default: 0,
      },
      completed: {
        type: Boolean,
        default: false,
      },
      closed: {
        type: Boolean,
        default: false,
      },
      completedAt: Date,
      closedAt: Date,
      lastResult: {
        type: String,
        enum: ["correct", "incorrect", "closed"],
      },
      // optional: last submitted answer (stored for audit/feedback)
      lastAnswer: String,
    },

    // total number of daily challenges completed historically
    dailyChallengesCompleted: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Support CodeLab's legacy membership filter and the admin's newest-first user list.
// appMemberships already has its own index above.
userSchema.index({ "currentCourse.id": 1 });
userSchema.index({ "courseProgress.courseId": 1 });
userSchema.index({ "lessonSessions.courseId": 1 });
userSchema.index({ "learningAssessments.courseId": 1 });
userSchema.index({ "waitlistedCourses.courseId": 1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model("User", userSchema);
