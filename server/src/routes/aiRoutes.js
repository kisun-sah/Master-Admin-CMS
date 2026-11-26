import express from 'express';
import { getAiStatus, handleWritingAssist } from '../controllers/aiWritingController.js';
import {
  getStudioDashboard,
  listConversations,
  getConversationById,
  deleteConversation,
  sendAssistantMessage,
  getCrmIntelligenceOverview,
  queryCrmIntelligence,
  analyzeMediaIntelligence,
  getModuleSchemaInfo,
  getActivityHistory,
  getAiSettingsHandler,
  updateAiSettingsHandler,
  testAiConnectionHandler,
  generateDraftHandler,
  approveTaskHandler,
  rejectTaskHandler,
  contextAssistHandler,
  mediaAutofillHandler,
} from '../controllers/aiStudioController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Status & Inline Blog Writing Assistant
router.get('/status', requireAuth, getAiStatus);
router.post('/writing', requireAuth, aiRateLimiter, requirePermission('blogs:update'), handleWritingAssist);

// CRM AI Studio Dashboard & Read-Only Intelligence
router.get('/dashboard', requireAuth, getStudioDashboard);
router.get('/schemas/:moduleKey', requireAuth, getModuleSchemaInfo);
router.get('/intelligence/overview', requireAuth, getCrmIntelligenceOverview);
router.post('/intelligence/query', requireAuth, aiRateLimiter, queryCrmIntelligence);

// AI Assistant Conversations
router.get('/conversations', requireAuth, listConversations);
router.get('/conversations/:id', requireAuth, getConversationById);
router.delete('/conversations/:id', requireAuth, deleteConversation);
router.post('/assistant/chat', requireAuth, aiRateLimiter, sendAssistantMessage);

// Media Intelligence
router.post('/media/analyze', requireAuth, aiRateLimiter, requirePermission('media:read'), analyzeMediaIntelligence);

// Contextual Form Assist & Image Auto-Fill
router.post('/context-assist', requireAuth, aiRateLimiter, contextAssistHandler);
router.post('/media/autofill', requireAuth, aiRateLimiter, mediaAutofillHandler);

// Activity History, Approval Tasks & Settings
router.post('/generator/draft', requireAuth, aiRateLimiter, generateDraftHandler);
router.post('/tasks/:id/approve', requireAuth, approveTaskHandler);
router.post('/tasks/:id/reject', requireAuth, rejectTaskHandler);
router.get('/activity', requireAuth, getActivityHistory);
router.get('/settings', requireAuth, getAiSettingsHandler);
router.put('/settings', requireAuth, requirePermission('settings:update'), updateAiSettingsHandler);
router.post('/settings/test', requireAuth, aiRateLimiter, requirePermission('settings:update'), testAiConnectionHandler);

export default router;
