import { Router } from 'express';
import authMiddleware from '../middleware/auth.middleware';
import adminMiddleware from '../middleware/admin.middleware';
import { getStatsOverview, getSystemHealth } from '../controllers/admin/stats.controller';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  suspendUser,
  impersonateUser,
  exitImpersonation,
  adjustCredits,
  deleteUser,
} from '../controllers/admin/users.controller';
import {
  getSettings,
  updateSettingsGroup,
} from '../controllers/admin/settings.controller';
import {
  getSections,
  createSection,
  updateSection,
  deleteSection,
  upsertContent,
  createItem,
  updateItem,
  deleteItem,
} from '../controllers/admin/landing.controller';
import {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
  reorderPlans,
  assignTemplate,
  removeTemplate,
} from '../controllers/admin/plans.controller';
import {
  getPlugins,
  savePluginConfig,
  togglePlugin,
} from '../controllers/admin/plugins.controller';
import { approveTransaction, rejectTransaction, listTransactions, getTransaction } from '../controllers/admin/transactions.controller';
import { listSubscriptions, getSubscription, updateSubscription, cancelSubscription as cancelAdminSubscription, exportSubscriptions } from '../controllers/admin/subscriptions.controller';

const router: Router = Router();

// Apply auth + admin middleware to all routes
router.use(authMiddleware);
router.use(adminMiddleware);

// Stats routes
router.get('/stats/overview', getStatsOverview);
router.get('/stats/system-health', getSystemHealth);

// User management routes
router.get('/users', listUsers);
router.post('/users', createUser);
router.get('/users/:id', getUser);
router.put('/users/:id', updateUser);
router.post('/users/:id/suspend', suspendUser);
router.post('/users/:id/impersonate', impersonateUser);
router.post('/users/exit-impersonation', exitImpersonation);
router.post('/users/:id/build-credits/adjust', adjustCredits);
router.delete('/users/:id', deleteUser);

// Settings routes
router.get('/settings', getSettings);
router.put('/settings/:group', updateSettingsGroup);

// Landing page routes
router.get('/landing/sections', getSections);
router.post('/landing/sections', createSection);
router.put('/landing/sections/:id', updateSection);
router.delete('/landing/sections/:id', deleteSection);
router.put('/landing/sections/:id/content', upsertContent);
router.post('/landing/sections/:id/items', createItem);
router.put('/landing/sections/:id/items/:itemKey', updateItem);
router.delete('/landing/sections/:id/items/:itemKey', deleteItem);

// Sprint 3 — Plans management routes
router.get('/plans', getPlans);
router.post('/plans', createPlan);
router.put('/plans/reorder', reorderPlans);
router.put('/plans/:id', updatePlan);
router.delete('/plans/:id', deletePlan);
router.post('/plans/:id/templates', assignTemplate);
router.delete('/plans/:id/templates/:templateId', removeTemplate);

// Sprint 3 — Plugins management routes
router.get('/plugins', getPlugins);
router.put('/plugins/:slug/config', savePluginConfig);
router.put('/plugins/:slug/toggle', togglePlugin);

// Sprint 3 — Subscriptions management routes
router.get('/subscriptions', listSubscriptions);
router.get('/subscriptions/export', exportSubscriptions);
router.get('/subscriptions/:id', getSubscription);
router.put('/subscriptions/:id', updateSubscription);
router.delete('/subscriptions/:id', cancelAdminSubscription);

// Sprint 3 — Transactions management routes
router.get('/transactions', listTransactions);
router.get('/transactions/:id', getTransaction);
router.post('/transactions/:id/approve', approveTransaction);
router.post('/transactions/:id/reject', rejectTransaction);

export default router;
