import { Router } from 'express';
import {
  getDashboardOverview,
  getPersonalizedRecommendations,
  getRoadmap,
  updateRoadmap,
  getDailyGoals,
  updateDailyGoals,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(protect);

router.get('/overview', getDashboardOverview);
router.get('/recommendations', aiRateLimiter, getPersonalizedRecommendations);
router.get('/roadmap', getRoadmap);
router.put('/roadmap', updateRoadmap);
router.get('/goals', getDailyGoals);
router.put('/goals', updateDailyGoals);

export default router;
