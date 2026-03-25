// Re-export webhook handlers from the controller
// index.ts imports these directly and registers them as route handlers
export { stripeWebhookHandler, paypalWebhookHandler } from '../controllers/webhooks.controller';
