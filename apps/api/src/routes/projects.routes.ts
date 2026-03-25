import { Router } from 'express';
import { getBuildCredits } from '../controllers/billing.controller';

const router: Router = Router();

// GET /api/v1/projects/:id/build-credits — auth
router.get('/:id/build-credits', getBuildCredits);

export default router;
