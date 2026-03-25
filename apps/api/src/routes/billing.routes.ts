import { Router } from 'express';
import {
  getMySubscription,
  createCheckout,
  cancelSubscription,
  createPortalSession,
  downloadInvoice,
  getBuildCredits,
  createPayPalOrder,
  capturePayPalOrder,
  initiateBankTransfer,
} from '../controllers/billing.controller';

const router: Router = Router();

// GET /api/v1/billing/subscription — auth (applied at index.ts level)
router.get('/subscription', getMySubscription);

// POST /api/v1/billing/subscribe — auth, body: { planId, gateway }
router.post('/subscribe', createCheckout);

// POST /api/v1/billing/cancel — auth
router.post('/cancel', cancelSubscription);

// POST /api/v1/billing/portal — auth, Stripe only
router.post('/portal', createPortalSession);

// GET /api/v1/billing/invoice/:transactionId — auth (stub for T-19)
router.get('/invoice/:transactionId', downloadInvoice);

// POST /api/v1/billing/paypal/create-order — auth, body: { planId }
router.post('/paypal/create-order', createPayPalOrder);

// POST /api/v1/billing/paypal/capture-order — auth, body: { orderId }
router.post('/paypal/capture-order', capturePayPalOrder);

// POST /api/v1/billing/bank-transfer/initiate — auth, body: { planId }
router.post('/bank-transfer/initiate', initiateBankTransfer);

export default router;
