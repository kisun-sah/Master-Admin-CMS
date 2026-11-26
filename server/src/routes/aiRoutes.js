import express from 'express';
import { getAiStatus, handleWritingAssist } from '../controllers/aiWritingController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.get('/status', requireAuth, getAiStatus);
router.post('/writing', requireAuth, aiRateLimiter, requirePermission('blogs:update'), handleWritingAssist);

export default router;
