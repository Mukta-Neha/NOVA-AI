import { Router } from 'express';
import {
  codingAssistant,
  studyAssistant,
  interviewAssistant,
  textSummarizer,
  documentQuestion,
  resumeAnalyzer,
} from '../controllers/aiToolsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);
router.use(aiRateLimiter);

router.post('/code', codingAssistant);
router.post('/study', studyAssistant);
router.post('/interview', interviewAssistant);
router.post('/summarize', textSummarizer);
router.post('/document-question', uploadDocument.single('file'), documentQuestion);
router.post('/resume', uploadDocument.single('file'), resumeAnalyzer);

export default router;
