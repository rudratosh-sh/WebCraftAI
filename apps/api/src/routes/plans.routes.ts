import { Router } from 'express';
import { getPublicPlans } from '../controllers/billing.controller';

const router: Router = Router();

// GET /api/v1/plans — public, returns all active plans ordered by sortOrder
router.get('/', getPublicPlans);

export default router;
