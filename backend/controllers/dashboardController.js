import Conversation from '../models/Conversation.js';
import DailyGoal from '../models/DailyGoal.js';
import DsaProblem from '../models/DsaProblem.js';
import InterviewSession from '../models/InterviewSession.js';
import KnowledgeNote from '../models/KnowledgeNote.js';
import LearningRoadmap, { DEFAULT_ROADMAP_STAGES } from '../models/LearningRoadmap.js';
import QuizAttempt from '../models/QuizAttempt.js';
import {
  createResponseText,
  getDefaultModel,
  isAiConfigured,
} from '../services/aiService.js';

const getTodayDateKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const toDateKey = (dateInput) => {
  const dt = new Date(dateInput);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatShortDay = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getRangeDays = (rangeParam) => {
  if (rangeParam === '30d') return 30;
  if (rangeParam === '90d') return 90;
  return 7;
};

const ensureRoadmap = async (userId) => {
  let roadmap = await LearningRoadmap.findOne({ userId });
  if (!roadmap) {
    roadmap = await LearningRoadmap.create({
      userId,
      stages: DEFAULT_ROADMAP_STAGES.map((s) => ({ ...s })),
    });
  }
  return roadmap;
};

const ensureDailyGoal = async (userId, dateKey = getTodayDateKey()) => {
  let goal = await DailyGoal.findOne({ userId, dateKey });
  if (!goal) {
    goal = await DailyGoal.create({
      userId,
      dateKey,
      dsaTarget: 2,
      dsaCompleted: 0,
      studyMinutesTarget: 60,
      studyMinutesCompleted: 0,
      tasks: [],
    });
  }
  return goal;
};

const computeGoalCompletionPct = (goal) => {
  const ratios = [];
  if (goal.dsaTarget > 0) {
    ratios.push(Math.min(1, goal.dsaCompleted / goal.dsaTarget));
  }
  if (goal.studyMinutesTarget > 0) {
    ratios.push(Math.min(1, goal.studyMinutesCompleted / goal.studyMinutesTarget));
  }
  if (Array.isArray(goal.tasks) && goal.tasks.length > 0) {
    const doneCount = goal.tasks.filter((t) => t.completed).length;
    ratios.push(doneCount / goal.tasks.length);
  }
  if (ratios.length === 0) return 0;
  return Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100);
};

const computeWeakTopics = (quizzes, dsaProblems) => {
  const topicBuckets = new Map();

  for (const q of quizzes) {
    const key = `${q.subject}::${q.topic}`;
    if (!topicBuckets.has(key)) {
      topicBuckets.set(key, {
        subject: q.subject,
        topic: q.topic,
        quizAccuracies: [],
        dsaAttemptedOnly: 0,
        dsaSolved: 0,
      });
    }
    topicBuckets.get(key).quizAccuracies.push(q.accuracy);
  }

  for (const p of dsaProblems) {
    const key = `DSA::${p.topic}`;
    if (!topicBuckets.has(key)) {
      topicBuckets.set(key, {
        subject: 'DSA',
        topic: p.topic,
        quizAccuracies: [],
        dsaAttemptedOnly: 0,
        dsaSolved: 0,
      });
    }
    const bucket = topicBuckets.get(key);
    if (p.status === 'solved') {
      bucket.dsaSolved += 1;
    } else {
      bucket.dsaAttemptedOnly += 1;
    }
  }

  const weak = [];

  for (const bucket of topicBuckets.values()) {
    if (bucket.quizAccuracies.length > 0) {
      const avg = Math.round(
        bucket.quizAccuracies.reduce((a, b) => a + b, 0) /
          bucket.quizAccuracies.length
      );
      if (avg < 75) {
        weak.push({
          subject: bucket.subject,
          topic: bucket.topic,
          performanceLevel: avg < 50 ? 'Needs Attention' : 'Developing',
          scoreText: `${avg}% avg quiz accuracy`,
          scoreValue: avg,
          suggestedActivity: `Review ${bucket.topic} in Study Assistant & retake quiz`,
          actionRoute: '/tools/study',
          actionState: { subject: bucket.subject, topic: bucket.topic },
        });
      }
    } else if (bucket.dsaAttemptedOnly > bucket.dsaSolved) {
      const total = bucket.dsaAttemptedOnly + bucket.dsaSolved;
      const ratio = Math.round((bucket.dsaSolved / total) * 100);
      weak.push({
        subject: 'DSA',
        topic: bucket.topic,
        performanceLevel: bucket.dsaSolved === 0 ? 'Needs Attention' : 'Developing',
        scoreText: `${bucket.dsaSolved}/${total} solved`,
        scoreValue: ratio,
        suggestedActivity: `Practice ${bucket.topic} problems with optimal approaches`,
        actionRoute: '/tools/code',
        actionState: { mode: 'dsa', topic: bucket.topic },
      });
    }
  }

  return weak.sort((a, b) => a.scoreValue - b.scoreValue).slice(0, 6);
};

/**
 * @desc    Fetch real dashboard statistics, analytics, weak topics, recent activity
 * @route   GET /api/dashboard/overview
 * @access  Private
 */
export const getDashboardOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const days = getRangeDays(req.query.range);
    const sinceDate = new Date();
    sinceDate.setHours(0, 0, 0, 0);
    sinceDate.setDate(sinceDate.getDate() - (days - 1));

    const [
      roadmap,
      todayGoal,
      allDsa,
      allQuizzes,
      allInterviews,
      recentNotes,
      recentConversations,
      rangeGoals,
    ] = await Promise.all([
      ensureRoadmap(userId),
      ensureDailyGoal(userId),
      DsaProblem.find({ userId }).sort({ practicedAt: -1 }).lean(),
      QuizAttempt.find({ userId }).sort({ completedAt: -1 }).lean(),
      InterviewSession.find({ userId }).sort({ completedAt: -1 }).lean(),
      KnowledgeNote.find({ userId }).sort({ updatedAt: -1 }).limit(10).lean(),
      Conversation.find({ userId })
        .select('-messages')
        .sort({ lastMessageAt: -1 })
        .limit(10)
        .lean(),
      DailyGoal.find({ userId, createdAt: { $gte: sinceDate } }).lean(),
    ]);

    // 1. Overview Statistics (strictly from real MongoDB records)
    const totalStages = roadmap.stages.length;
    const completedStages = roadmap.stages.filter((s) => s.status === 'completed').length;
    const inProgressStages = roadmap.stages.filter((s) => s.status === 'in_progress').length;
    const learningPct =
      totalStages > 0
        ? Math.round(((completedStages + inProgressStages * 0.5) / totalStages) * 100)
        : 0;

    const dsaSolved = allDsa.filter((p) => p.status === 'solved').length;
    const dsaAttempted = allDsa.length;

    const totalQuizzes = allQuizzes.length;
    const avgQuizAccuracy =
      totalQuizzes > 0
        ? Math.round(
            allQuizzes.reduce((sum, q) => sum + (q.accuracy || 0), 0) / totalQuizzes
          )
        : 0;

    const totalInterviews = allInterviews.length;
    const avgInterviewScore =
      totalInterviews > 0
        ? Math.round(
            allInterviews.reduce((sum, i) => sum + (i.score || 0), 0) / totalInterviews
          )
        : null;

    // 2. Analytics series over selected range
    const dateMap = new Map();
    for (let i = 0; i < days; i += 1) {
      const dt = new Date(sinceDate);
      dt.setDate(sinceDate.getDate() + i);
      const key = toDateKey(dt);
      dateMap.set(key, {
        date: key,
        label: formatShortDay(key),
        studyMinutes: 0,
        activities: 0,
        dsaSolved: 0,
        dsaAttempted: 0,
      });
    }

    const dsaInRange = allDsa.filter((p) => new Date(p.practicedAt) >= sinceDate);
    const quizzesInRange = allQuizzes.filter((q) => new Date(q.completedAt) >= sinceDate);
    const interviewsInRange = allInterviews.filter((i) => new Date(i.completedAt) >= sinceDate);
    const notesInRange = recentNotes.filter((n) => new Date(n.createdAt) >= sinceDate);
    const convsInRange = recentConversations.filter((c) => new Date(c.lastMessageAt) >= sinceDate);

    for (const p of dsaInRange) {
      const entry = dateMap.get(toDateKey(p.practicedAt));
      if (entry) {
        entry.activities += 1;
        entry.studyMinutes += p.timeSpentMinutes || 20;
        entry.dsaAttempted += 1;
        if (p.status === 'solved') entry.dsaSolved += 1;
      }
    }

    for (const q of quizzesInRange) {
      const entry = dateMap.get(toDateKey(q.completedAt));
      if (entry) {
        entry.activities += 1;
        entry.studyMinutes += q.durationMinutes || 5;
      }
    }

    for (const iv of interviewsInRange) {
      const entry = dateMap.get(toDateKey(iv.completedAt));
      if (entry) {
        entry.activities += 1;
        entry.studyMinutes += iv.durationMinutes || 15;
      }
    }

    for (const n of notesInRange) {
      const entry = dateMap.get(toDateKey(n.createdAt));
      if (entry) {
        entry.activities += 1;
        entry.studyMinutes += n.timeSpentMinutes || 10;
      }
    }

    for (const c of convsInRange) {
      const entry = dateMap.get(toDateKey(c.lastMessageAt));
      if (entry) {
        entry.activities += 1;
      }
    }

    // Merge manual study minutes logged in DailyGoal if higher than derived minutes
    for (const g of rangeGoals) {
      const entry = dateMap.get(g.dateKey);
      if (entry && g.studyMinutesCompleted > entry.studyMinutes) {
        entry.studyMinutes = g.studyMinutesCompleted;
      }
    }

    const weeklyActivity = Array.from(dateMap.values());
    const hasActivityInRange = weeklyActivity.some(
      (d) => d.activities > 0 || d.studyMinutes > 0
    );

    const quizPerformanceChart = quizzesInRange
      .slice()
      .reverse()
      .map((q) => ({
        label: formatShortDay(toDateKey(q.completedAt)),
        subject: q.subject,
        topic: q.topic,
        accuracy: q.accuracy,
      }));

    // Subject-wise performance from real QuizAttempt + DsaProblem
    const subjectMap = new Map();
    for (const q of quizzesInRange) {
      if (!subjectMap.has(q.subject)) {
        subjectMap.set(q.subject, { subject: q.subject, scores: [], count: 0 });
      }
      const b = subjectMap.get(q.subject);
      b.scores.push(q.accuracy);
      b.count += 1;
    }
    if (dsaInRange.length > 0) {
      const solvedRate = Math.round(
        (dsaInRange.filter((p) => p.status === 'solved').length / dsaInRange.length) * 100
      );
      if (!subjectMap.has('DSA')) {
        subjectMap.set('DSA', { subject: 'DSA', scores: [], count: 0 });
      }
      subjectMap.get('DSA').scores.push(solvedRate);
      subjectMap.get('DSA').count += dsaInRange.length;
    }
    const subjectPerformance = Array.from(subjectMap.values()).map((b) => ({
      subject: b.subject,
      score: Math.round(b.scores.reduce((x, y) => x + y, 0) / b.scores.length),
      sessions: b.count,
    }));

    // Learning time distribution (real logged minutes)
    const dsaMinutes = dsaInRange.reduce((s, p) => s + (p.timeSpentMinutes || 20), 0);
    const quizMinutes = quizzesInRange.reduce((s, q) => s + (q.durationMinutes || 5), 0);
    const interviewMinutes = interviewsInRange.reduce((s, i) => s + (i.durationMinutes || 15), 0);
    const studyMinutes = notesInRange.reduce((s, n) => s + (n.timeSpentMinutes || 10), 0);

    const timeDistribution = [
      { name: 'DSA Practice', minutes: dsaMinutes },
      { name: 'Quizzes', minutes: quizMinutes },
      { name: 'Mock Interviews', minutes: interviewMinutes },
      { name: 'Study & Notes', minutes: studyMinutes },
    ].filter((item) => item.minutes > 0);

    // 3. Weak Topics (strictly from real quiz & DSA records)
    const weakTopics = computeWeakTopics(allQuizzes, allDsa);

    // 4. Recent Activity Feed (real MongoDB items)
    const recentItems = [
      ...allDsa.slice(0, 4).map((p) => ({
        id: `dsa-${p._id}`,
        type: 'dsa',
        title: `${p.status === 'solved' ? 'Solved' : 'Attempted'}: ${p.title}`,
        subtitle: `${p.topic} • ${p.difficulty} (${p.language})`,
        timestamp: p.practicedAt || p.createdAt,
        link: '/dsa',
      })),
      ...allQuizzes.slice(0, 4).map((q) => ({
        id: `quiz-${q._id}`,
        type: 'quiz',
        title: `Quiz: ${q.subject} — ${q.topic}`,
        subtitle: `Score ${q.correctAnswers}/${q.totalQuestions} (${q.accuracy}%) • ${q.difficulty}`,
        timestamp: q.completedAt || q.createdAt,
        link: '/quiz',
      })),
      ...allInterviews.slice(0, 4).map((iv) => ({
        id: `interview-${iv._id}`,
        type: 'interview',
        title: `Mock Interview: ${iv.category}`,
        subtitle: `${iv.topic} • Score: ${iv.score}/100`,
        timestamp: iv.completedAt || iv.createdAt,
        link: '/tools/interview',
      })),
      ...recentNotes.slice(0, 4).map((n) => ({
        id: `note-${n._id}`,
        type: 'study',
        title: `Note: ${n.title}`,
        subtitle: `${n.subject} • Knowledge Base`,
        timestamp: n.updatedAt || n.createdAt,
        link: '/knowledge',
      })),
      ...recentConversations.slice(0, 4).map((c) => ({
        id: `chat-${c._id}`,
        type: 'chat',
        title: c.title || 'AI Chat Session',
        subtitle: 'NOVA AI Conversation',
        timestamp: c.lastMessageAt || c.updatedAt,
        link: `/chat?c=${c._id}`,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    // 5. Real Notifications
    const goalPct = computeGoalCompletionPct(todayGoal);
    const notifications = [];
    if (weakTopics.length > 0) {
      notifications.push({
        id: 'weak-topic',
        title: `${weakTopics.length} topic${weakTopics.length > 1 ? 's' : ''} need improvement`,
        detail: `Focus next on ${weakTopics[0].subject}: ${weakTopics[0].topic}`,
        link: '/tools/study',
      });
    }
    if (goalPct < 100) {
      notifications.push({
        id: 'daily-goal',
        title: `Today's goal progress: ${goalPct}%`,
        detail: `${todayGoal.dsaCompleted}/${todayGoal.dsaTarget} DSA problems • ${todayGoal.studyMinutesCompleted}/${todayGoal.studyMinutesTarget} study mins`,
        link: '/#daily-goals',
      });
    }
    if (completedStages < totalStages) {
      const nextStage = roadmap.stages.find((s) => s.status !== 'completed');
      if (nextStage) {
        notifications.push({
          id: 'roadmap-next',
          title: `Next Roadmap Milestone`,
          detail: `${nextStage.title} (${nextStage.status.replace('_', ' ')})`,
          link: '/roadmap',
        });
      }
    }

    res.status(200).json({
      success: true,
      stats: {
        learningProgress: {
          percentage: learningPct,
          completedStages,
          inProgressStages,
          totalStages,
        },
        dsaPractice: {
          solved: dsaSolved,
          attempted: dsaAttempted,
          needsRevision: allDsa.filter((p) => p.status === 'needs_revision').length,
        },
        quizPerformance: {
          averageAccuracy: avgQuizAccuracy,
          totalQuizzes,
        },
        interviewPreparation: {
          totalInterviews,
          averageScore: avgInterviewScore,
        },
      },
      analytics: {
        range: `${days}d`,
        hasActivity: hasActivityInRange,
        weeklyActivity,
        dsaProgress: weeklyActivity.map((d) => ({
          label: d.label,
          solved: d.dsaSolved,
          attempted: d.dsaAttempted,
        })),
        quizPerformance: quizPerformanceChart,
        subjectPerformance,
        timeDistribution,
      },
      weakTopics,
      recentActivity: recentItems,
      roadmap: {
        _id: roadmap._id,
        stages: roadmap.stages,
      },
      dailyGoal: {
        ...todayGoal.toJSON(),
        completionPercentage: goalPct,
      },
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate personalized AI recommendations from real user MongoDB records
 * @route   GET /api/dashboard/recommendations
 * @access  Private
 */
export const getPersonalizedRecommendations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [roadmap, allDsa, allQuizzes, allInterviews, convCount] = await Promise.all([
      ensureRoadmap(userId),
      DsaProblem.find({ userId }).sort({ practicedAt: -1 }).limit(30).lean(),
      QuizAttempt.find({ userId }).sort({ completedAt: -1 }).limit(20).lean(),
      InterviewSession.find({ userId }).sort({ completedAt: -1 }).limit(10).lean(),
      Conversation.countDocuments({ userId }),
    ]);

    const weakTopics = computeWeakTopics(allQuizzes, allDsa);
    const pendingStages = roadmap.stages.filter((s) => s.status !== 'completed');

    const hasRealHistory =
      allDsa.length > 0 || allQuizzes.length > 0 || allInterviews.length > 0 || convCount > 0;

    // Deterministic fallback derived strictly from real DB state
    const buildDataDrivenRecommendations = () => {
      const items = [];

      if (weakTopics.length > 0) {
        for (const w of weakTopics.slice(0, 2)) {
          items.push({
            title: `Improve ${w.subject}: ${w.topic}`,
            reason: `Your recorded performance is ${w.scoreText}.`,
            actionLabel: w.subject === 'DSA' ? 'Practice in Coding Assistant' : 'Revise in Study Assistant',
            route: w.actionRoute,
          });
        }
      }

      if (allDsa.length === 0) {
        items.push({
          title: 'Start Your DSA Practice Streak',
          reason: 'You have 0 DSA problems logged so far. Solve your first Array or String problem.',
          actionLabel: 'Open DSA Progress',
          route: '/dsa',
        });
      }

      if (allQuizzes.length === 0) {
        items.push({
          title: 'Take a Baseline CS Quiz',
          reason: 'Complete a quick quiz in Quiz Center to measure your topic accuracy and identify weak areas.',
          actionLabel: 'Open Quiz Center',
          route: '/quiz',
        });
      }

      if (allInterviews.length === 0) {
        items.push({
          title: 'Attempt a Technical Mock Interview',
          reason: 'No mock interviews recorded yet. Practice a placement round with instant AI scoring.',
          actionLabel: 'Start Mock Interview',
          route: '/mock-interview',
        });
      }

      if (pendingStages.length > 0 && items.length < 4) {
        const nextStage = pendingStages[0];
        items.push({
          title: `Continue Roadmap: ${nextStage.title}`,
          reason: `${pendingStages.length} of ${roadmap.stages.length} learning roadmap stages remain.`,
          actionLabel: 'View Roadmap',
          route: '/roadmap',
        });
      }

      return items.slice(0, 4);
    };

    if (!hasRealHistory || !isAiConfigured()) {
      return res.status(200).json({
        success: true,
        source: hasRealHistory ? 'analytics-rules' : 'onboarding',
        recommendations: buildDataDrivenRecommendations(),
      });
    }

    // Use OpenAI Responses API grounded strictly in the user's real DB stats
    const summarySnapshot = {
      dsaTotal: allDsa.length,
      dsaSolved: allDsa.filter((p) => p.status === 'solved').length,
      recentDsaTopics: Array.from(new Set(allDsa.map((p) => `${p.topic} (${p.status})`))).slice(0, 8),
      quizzesCompleted: allQuizzes.length,
      recentQuizzes: allQuizzes
        .slice(0, 5)
        .map((q) => `${q.subject}/${q.topic}: ${q.accuracy}%`),
      weakTopics: weakTopics.map((w) => `${w.subject}/${w.topic} (${w.scoreText})`),
      mockInterviewsCompleted: allInterviews.length,
      avgInterviewScore:
        allInterviews.length > 0
          ? Math.round(allInterviews.reduce((s, i) => s + i.score, 0) / allInterviews.length)
          : null,
      pendingRoadmapStages: pendingStages.map((s) => s.title),
    };

    const allowedRoutes = [
      '/chat',
      '/tools/code',
      '/tools/study',
      '/tools/interview',
      '/tools/resume',
      '/quiz',
      '/dsa',
      '/roadmap',
      '/mock-interview',
    ];

    try {
      const raw = await createResponseText({
        model: getDefaultModel(),
        instructions: `You are NOVA AI's Personalized Learning Recommender.
Given ONLY the student's real performance snapshot below, output a valid JSON array (no markdown fences) of 3 to 4 personalized recommendations.
Each object must have:
- "title": short action-oriented title (max 55 chars)
- "reason": 1 sentence referencing their actual recorded numbers/topics
- "actionLabel": short button label (max 24 chars)
- "route": must be one of ${JSON.stringify(allowedRoutes)}`,
        input: `Student Performance Snapshot:\n${JSON.stringify(summarySnapshot)}`,
      });

      const cleaned = raw.replace(/```json|```/gi, '').trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed.slice(0, 4).map((item) => ({
          title: String(item.title || 'Continue Learning').slice(0, 70),
          reason: String(item.reason || '').slice(0, 200),
          actionLabel: String(item.actionLabel || 'Open Module').slice(0, 32),
          route: allowedRoutes.includes(item.route) ? item.route : '/tools/study',
        }));

        return res.status(200).json({
          success: true,
          source: 'ai',
          recommendations: sanitized,
        });
      }
    } catch {
      // Fall back cleanly to deterministic data-driven recommendations if JSON parse/API fails
    }

    res.status(200).json({
      success: true,
      source: 'analytics-rules',
      recommendations: buildDataDrivenRecommendations(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's customizable learning roadmap
 * @route   GET /api/dashboard/roadmap
 * @access  Private
 */
export const getRoadmap = async (req, res, next) => {
  try {
    const roadmap = await ensureRoadmap(req.user._id);
    res.status(200).json({ success: true, roadmap });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update learning roadmap stages (toggle status, add, edit, delete)
 * @route   PUT /api/dashboard/roadmap
 * @access  Private
 */
export const updateRoadmap = async (req, res, next) => {
  try {
    const { stages } = req.body || {};
    if (!Array.isArray(stages) || stages.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Roadmap must contain at least one stage.',
      });
    }

    const sanitizedStages = stages.slice(0, 30).map((s) => {
      const status = ['pending', 'in_progress', 'completed'].includes(s.status)
        ? s.status
        : 'pending';
      return {
        ...(s._id ? { _id: s._id } : {}),
        title: String(s.title || 'Untitled Stage').trim().slice(0, 120),
        category: String(s.category || 'General').trim().slice(0, 60),
        description: String(s.description || '').trim().slice(0, 500),
        status,
        targetHours: Math.min(500, Math.max(1, Number(s.targetHours) || 10)),
        notes: String(s.notes || '').trim().slice(0, 1000),
        completedAt: status === 'completed' ? s.completedAt || new Date() : null,
      };
    });

    const roadmap = await ensureRoadmap(req.user._id);
    roadmap.stages = sanitizedStages;
    await roadmap.save();

    res.status(200).json({
      success: true,
      roadmap,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get today's daily goals (or specific dateKey)
 * @route   GET /api/dashboard/goals
 * @access  Private
 */
export const getDailyGoals = async (req, res, next) => {
  try {
    const dateKey =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : getTodayDateKey();

    const goal = await ensureDailyGoal(req.user._id, dateKey);
    res.status(200).json({
      success: true,
      dailyGoal: {
        ...goal.toJSON(),
        completionPercentage: computeGoalCompletionPct(goal),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update daily goals, progress counters, or checklist tasks
 * @route   PUT /api/dashboard/goals
 * @access  Private
 */
export const updateDailyGoals = async (req, res, next) => {
  try {
    const {
      dateKey: requestedDate,
      dsaTarget,
      dsaCompleted,
      studyMinutesTarget,
      studyMinutesCompleted,
      tasks,
    } = req.body || {};

    const dateKey =
      typeof requestedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
        ? requestedDate
        : getTodayDateKey();

    const goal = await ensureDailyGoal(req.user._id, dateKey);

    if (dsaTarget !== undefined) {
      goal.dsaTarget = Math.min(50, Math.max(0, Number(dsaTarget) || 0));
    }
    if (dsaCompleted !== undefined) {
      goal.dsaCompleted = Math.min(100, Math.max(0, Number(dsaCompleted) || 0));
    }
    if (studyMinutesTarget !== undefined) {
      goal.studyMinutesTarget = Math.min(720, Math.max(0, Number(studyMinutesTarget) || 0));
    }
    if (studyMinutesCompleted !== undefined) {
      goal.studyMinutesCompleted = Math.min(1440, Math.max(0, Number(studyMinutesCompleted) || 0));
    }
    if (Array.isArray(tasks)) {
      goal.tasks = tasks.slice(0, 30).map((t) => ({
        ...(t._id ? { _id: t._id } : {}),
        title: String(t.title || '').trim().slice(0, 160),
        completed: Boolean(t.completed),
        createdAt: t.createdAt || new Date(),
      })).filter((t) => t.title.length > 0);
    }

    await goal.save();

    res.status(200).json({
      success: true,
      dailyGoal: {
        ...goal.toJSON(),
        completionPercentage: computeGoalCompletionPct(goal),
      },
    });
  } catch (error) {
    next(error);
  }
};
