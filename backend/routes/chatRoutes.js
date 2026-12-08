import { Router } from 'express';
import { sendMessage, regenerateResponse } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import {
  validateChatSendInput,
  validateRegenerateInput,
} from '../middleware/validateRequest.js';

const router = Router();

router.use(protect);

router.post('/', aiRateLimiter, validateChatSendInput, sendMessage);
router.post('/send', aiRateLimiter, validateChatSendInput, sendMessage);
router.post('/regenerate', aiRateLimiter, validateRegenerateInput, regenerateResponse);

export default router;
