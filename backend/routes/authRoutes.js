import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateRegisterInput, validateLoginInput } from '../middleware/validateRequest.js';

const router = Router();

router.post('/register', authRateLimiter, validateRegisterInput, register);
router.post('/login', authRateLimiter, validateLoginInput, login);
router.get('/me', protect, getMe);
router.get('/profile', protect, getMe);

export default router;
