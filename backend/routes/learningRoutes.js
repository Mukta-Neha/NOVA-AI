import { Router } from 'express';
import {
  getDsaProblems,
  createDsaProblem,
  updateDsaProblem,
  deleteDsaProblem,
  getQuizHistory,
  generateQuiz,
  submitQuizAttempt,
  getInterviewSessions,
  completeInterviewSession,
  getKnowledgeNotes,
  createKnowledgeNote,
  updateKnowledgeNote,
  deleteKnowledgeNote,
} from '../controllers/learningController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validateObjectIdParam } from '../middleware/validateRequest.js';

const router = Router();

router.use(protect);

// DSA Progress
router.get('/dsa', getDsaProblems);
router.post('/dsa', createDsaProblem);
router.put('/dsa/:id', validateObjectIdParam('id'), updateDsaProblem);
router.delete('/dsa/:id', validateObjectIdParam('id'), deleteDsaProblem);

// Quiz Center
router.get('/quiz', getQuizHistory);
router.post('/quiz/generate', aiRateLimiter, generateQuiz);
router.post('/quiz/submit', submitQuizAttempt);

// Mock Interviews
router.get('/interviews', getInterviewSessions);
router.post('/interviews/complete', aiRateLimiter, completeInterviewSession);

// Knowledge Base
router.get('/notes', getKnowledgeNotes);
router.post('/notes', createKnowledgeNote);
router.put('/notes/:id', validateObjectIdParam('id'), updateKnowledgeNote);
router.delete('/notes/:id', validateObjectIdParam('id'), deleteKnowledgeNote);

export default router;
