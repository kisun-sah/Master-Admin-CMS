import express from 'express';
import {
  getDashboardStats,
  listItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  duplicateItem,
  bulkUpdate,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listTechnologies,
  createTechnology,
  updateTechnology,
  deleteTechnology,
} from '../controllers/portfolioController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

// Dashboard Metrics (Admin Only)
router.get('/dashboard', requireAuth, requirePermission('services:read'), getDashboardStats);

// Categories Management
router.get('/categories', requireAuth, requirePermission('services:read'), listCategories);
router.post('/categories', requireAuth, requirePermission('services:create'), createCategory);
router.put('/categories/:id', requireAuth, requirePermission('services:update'), updateCategory);
router.delete('/categories/:id', requireAuth, requirePermission('services:delete'), deleteCategory);

// Technologies Management
router.get('/technologies', requireAuth, requirePermission('services:read'), listTechnologies);
router.post('/technologies', requireAuth, requirePermission('services:create'), createTechnology);
router.put('/technologies/:id', requireAuth, requirePermission('services:update'), updateTechnology);
router.delete('/technologies/:id', requireAuth, requirePermission('services:delete'), deleteTechnology);

// Bulk Operations
router.patch('/bulk', requireAuth, requirePermission('services:update'), bulkUpdate);

// Portfolio Items CRUD
router.get('/', requireAuth, requirePermission('services:read'), listItems);
router.get('/:id', requireAuth, requirePermission('services:read'), getItemById);
router.post('/', requireAuth, requirePermission('services:create'), createItem);
router.put('/:id', requireAuth, requirePermission('services:update'), updateItem);
router.delete('/:id', requireAuth, requirePermission('services:delete'), deleteItem);
router.post('/:id/duplicate', requireAuth, requirePermission('services:create'), duplicateItem);

export default router;
