import express from 'express';
import { getDashboardStats, globalCrmSearch } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.get('/', requireAuth, getDashboardStats);
router.get('/search', requireAuth, globalCrmSearch);

export default router;
