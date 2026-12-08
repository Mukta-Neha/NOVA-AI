import DailyGoal from '../models/DailyGoal.js';
import DsaProblem from '../models/DsaProblem.js';
import InterviewSession from '../models/InterviewSession.js';
import KnowledgeNote from '../models/KnowledgeNote.js';
import QuizAttempt from '../models/QuizAttempt.js';
import {
  createResponseText,
  getDefaultModel,
  handleAiControllerError,
  resolveSupportedModel,
} from '../services/aiService.js';
import { escapeRegex } from '../utils/textUtils.js';

const getTodayDateKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

const incrementTodayGoalProgress = async (
  userId,
  { dsaDelta = 0, studyMinutesDelta = 0 }
) => {
  const dateKey = getTodayDateKey();
  const inc = {};
  if (dsaDelta > 0) inc.dsaCompleted = dsaDelta;
  if (studyMinutesDelta > 0) inc.studyMinutesCompleted = studyMinutesDelta;

  if (Object.keys(inc).length === 0) return;

  await DailyGoal.findOneAndUpdate(
    { userId, dateKey },
    {
      $setOnInsert: {
        userId,
        dateKey,
        dsaTarget: 2,
        studyMinutesTarget: 60,
        tasks: [],
      },
      $inc: inc,
    },
    { upsert: true, new: true }
  );
};

/* =========================================================
 * DSA PROGRESS TRACKER
 * ======================================================= */

export const getDsaProblems = async (req, res, next) => {
  try {
    const problems = await DsaProblem.find({ userId: req.user._id })
      .sort({ practicedAt: -1, createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, problems });
  } catch (error) {
    next(error);
  }
};

export const createDsaProblem = async (req, res, next) => {
  try {
    const {
      title,
      topic,
      difficulty = 'Medium',
      status = 'solved',
      language = 'Java',
      timeSpentMinutes = 25,
      platform = 'Practice',
      notes = '',
    } = req.body || {};

    if (!title?.trim() || !topic?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Problem title and topic are required.',
      });
    }

    const problem = await DsaProblem.create({
      userId: req.user._id,
      title: title.trim().slice(0, 160),
      topic: topic.trim().slice(0, 60),
      difficulty: ['Easy', 'Medium', 'Hard'].includes(difficulty) ? difficulty : 'Medium',
      status: ['solved', 'attempted', 'needs_revision'].includes(status) ? status : 'solved',
      language: String(language || 'Java').trim().slice(0, 40),
      timeSpentMinutes: Math.min(600, Math.max(1, Number(timeSpentMinutes) || 25)),
      platform: String(platform || 'Practice').trim().slice(0, 40),
      notes: String(notes || '').trim().slice(0, 2000),
      practicedAt: new Date(),
    });

    await incrementTodayGoalProgress(req.user._id, {
      dsaDelta: problem.status === 'solved' ? 1 : 0,
      studyMinutesDelta: problem.timeSpentMinutes,
    });

    res.status(201).json({ success: true, problem });
  } catch (error) {
    next(error);
  }
};

export const updateDsaProblem = async (req, res, next) => {
  try {
    const existing = await DsaProblem.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'DSA problem not found.' });
    }

    const { status, notes, difficulty, language } = req.body || {};
    const wasSolved = existing.status === 'solved';

    if (status && ['solved', 'attempted', 'needs_revision'].includes(status)) {
      existing.status = status;
    }
    if (notes !== undefined) existing.notes = String(notes).trim().slice(0, 2000);
    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      existing.difficulty = difficulty;
    }
    if (language) existing.language = String(language).trim().slice(0, 40);

    await existing.save();

    if (!wasSolved && existing.status === 'solved') {
      await incrementTodayGoalProgress(req.user._id, { dsaDelta: 1 });
    }

    res.status(200).json({ success: true, problem: existing });
  } catch (error) {
    next(error);
  }
};

export const deleteDsaProblem = async (req, res, next) => {
  try {
    const deleted = await DsaProblem.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'DSA problem not found.' });
    }
    res.status(200).json({ success: true, message: 'DSA entry deleted.' });
  } catch (error) {
    next(error);
  }
};

/* =========================================================
 * QUIZ CENTER (AI-GENERATED & PERSISTED)
 * ======================================================= */

export const getQuizHistory = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ userId: req.user._id })
      .sort({ completedAt: -1 })
      .limit(40)
      .lean();
    res.status(200).json({ success: true, attempts });
  } catch (error) {
    next(error);
  }
};

export const generateQuiz = async (req, res, next) => {
  try {
    const {
      subject = 'Java',
      topic = 'Collections Framework',
      difficulty = 'Intermediate',
      count = 5,
      model: requestedModel,
    } = req.body || {};

    if (!topic?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a quiz topic.',
      });
    }

    const questionCount = Math.min(10, Math.max(3, Number(count) || 5));
    const model = await resolveSupportedModel(requestedModel || getDefaultModel());

    const raw = await createResponseText({
      model,
      instructions: `You are NOVA AI's Technical Quiz Generator.
Generate exactly ${questionCount} high-quality multiple-choice questions for Subject "${subject}", Topic "${topic.trim()}", Difficulty "${difficulty}".
Return ONLY a valid JSON array (no markdown code fences, no extra prose).
Each element must strictly follow this schema:
{
  "question": "Clear question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Concise explanation of why this option is correct",
  "subtopic": "Specific subtopic name"
}`,
      input: `Create ${questionCount} ${difficulty} MCQs on ${subject} - ${topic.trim()}.`,
    });

    const cleaned = raw.replace(/```json|```/gi, '').trim();
    const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('AI returned an invalid quiz format. Please try again.');
    }

    const questions = parsed.slice(0, questionCount).map((q) => ({
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
      correctIndex:
        Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3
          ? q.correctIndex
          : 0,
      explanation: String(q.explanation || '').trim(),
      subtopic: String(q.subtopic || topic).trim(),
    }));

    res.status(200).json({
      success: true,
      quiz: {
        subject,
        topic: topic.trim(),
        difficulty,
        questions,
      },
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

export const submitQuizAttempt = async (req, res, next) => {
  try {
    const {
      subject,
      topic,
      difficulty = 'Intermediate',
      questions = [],
      answers = [],
      durationMinutes = 5,
    } = req.body || {};

    if (!subject || !topic || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quiz questions and answers are required.',
      });
    }

    let correctAnswers = 0;
    const weakSet = new Set();

    const gradedQuestions = questions.map((q, idx) => {
      const selectedIndex = Number.isInteger(answers[idx]) ? answers[idx] : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) {
        correctAnswers += 1;
      } else if (q.subtopic) {
        weakSet.add(q.subtopic);
      }
      return {
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex,
        explanation: q.explanation || '',
        subtopic: q.subtopic || topic,
      };
    });

    const totalQuestions = gradedQuestions.length;
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);
    const duration = Math.min(240, Math.max(1, Number(durationMinutes) || 5));

    const attempt = await QuizAttempt.create({
      userId: req.user._id,
      subject: String(subject).trim().slice(0, 60),
      topic: String(topic).trim().slice(0, 120),
      difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)
        ? difficulty
        : 'Intermediate',
      totalQuestions,
      correctAnswers,
      accuracy,
      durationMinutes: duration,
      weakTopics: Array.from(weakSet),
      questions: gradedQuestions,
      completedAt: new Date(),
    });

    await incrementTodayGoalProgress(req.user._id, {
      studyMinutesDelta: duration,
    });

    res.status(201).json({ success: true, attempt });
  } catch (error) {
    next(error);
  }
};

/* =========================================================
 * MOCK INTERVIEW TRACKING & AI SCORING
 * ======================================================= */

export const getInterviewSessions = async (req, res, next) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ completedAt: -1 })
      .limit(30)
      .lean();
    res.status(200).json({ success: true, sessions });
  } catch (error) {
    next(error);
  }
};

export const completeInterviewSession = async (req, res, next) => {
  try {
    const {
      category = 'Technical Interview',
      topic = 'Java',
      role = 'Software Engineer',
      messages = [],
      durationMinutes = 15,
      model: requestedModel,
    } = req.body || {};

    if (!Array.isArray(messages) || messages.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Answer at least one interview question before completing the session.',
      });
    }

    const userTurns = messages.filter((m) => m.role === 'user').length;
    const model = await resolveSupportedModel(requestedModel || getDefaultModel());

    const transcript = messages
      .slice(-20)
      .map((m) => `${m.role === 'user' ? 'Candidate' : 'Interviewer'}: ${m.content}`)
      .join('\n\n');

    const raw = await createResponseText({
      model,
      instructions: `You are a Senior Software Engineer evaluating a completed mock interview.
Analyze the candidate's answers honestly and return ONLY a valid JSON object (no markdown fences):
{
  "score": 78,
  "feedback": "2-3 concise sentences summarizing strengths and areas to improve",
  "weakAreas": ["Topic 1", "Topic 2"]
}
Score must be an integer from 0 to 100 based strictly on the quality of candidate answers.`,
      input: `Category: ${category} | Topic: ${topic} | Target Role: ${role}\n\nTranscript:\n${transcript}`,
    });

    const cleaned = raw.replace(/```json|```/gi, '').trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);

    const score = Math.min(100, Math.max(0, Math.round(Number(parsed.score) || 65)));
    const duration = Math.min(180, Math.max(1, Number(durationMinutes) || 15));

    const session = await InterviewSession.create({
      userId: req.user._id,
      category: String(category).trim().slice(0, 80),
      topic: String(topic).trim().slice(0, 80),
      role: String(role || 'Software Engineer').trim().slice(0, 120),
      score,
      feedback: String(parsed.feedback || '').trim().slice(0, 4000),
      weakAreas: Array.isArray(parsed.weakAreas)
        ? parsed.weakAreas.slice(0, 5).map(String)
        : [],
      durationMinutes: duration,
      questionsAnswered: Math.max(1, userTurns),
      completedAt: new Date(),
    });

    await incrementTodayGoalProgress(req.user._id, {
      studyMinutesDelta: duration,
    });

    res.status(201).json({ success: true, session });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/* =========================================================
 * KNOWLEDGE BASE NOTES
 * ======================================================= */

export const getKnowledgeNotes = async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';

    const filter = { userId: req.user._id };
    if (subject && subject !== 'All') {
      filter.subject = subject;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { subject: regex }];
    }

    const notes = await KnowledgeNote.find(filter).sort({ updatedAt: -1 }).lean();
    res.status(200).json({ success: true, notes });
  } catch (error) {
    next(error);
  }
};

export const createKnowledgeNote = async (req, res, next) => {
  try {
    const {
      title,
      subject = 'General CS',
      tags = [],
      content,
      source = 'manual',
      timeSpentMinutes = 15,
    } = req.body || {};

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note title and content are required.',
      });
    }

    const duration = Math.min(300, Math.max(1, Number(timeSpentMinutes) || 15));

    const note = await KnowledgeNote.create({
      userId: req.user._id,
      title: title.trim().slice(0, 160),
      subject: String(subject || 'General CS').trim().slice(0, 60),
      tags: Array.isArray(tags) ? tags.slice(0, 10).map((t) => String(t).trim()) : [],
      content: content.trim().slice(0, 30000),
      source: ['study', 'summarizer', 'resume', 'manual'].includes(source) ? source : 'manual',
      timeSpentMinutes: duration,
    });

    await incrementTodayGoalProgress(req.user._id, {
      studyMinutesDelta: duration,
    });

    res.status(201).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

export const updateKnowledgeNote = async (req, res, next) => {
  try {
    const note = await KnowledgeNote.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }

    const { title, subject, content, tags } = req.body || {};
    if (title !== undefined && title.trim()) note.title = title.trim().slice(0, 160);
    if (subject !== undefined) note.subject = String(subject).trim().slice(0, 60);
    if (content !== undefined && content.trim()) note.content = content.trim().slice(0, 30000);
    if (Array.isArray(tags)) note.tags = tags.slice(0, 10).map((t) => String(t).trim());

    await note.save();
    res.status(200).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

export const deleteKnowledgeNote = async (req, res, next) => {
  try {
    const deleted = await KnowledgeNote.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    res.status(200).json({ success: true, message: 'Note deleted.' });
  } catch (error) {
    next(error);
  }
};
