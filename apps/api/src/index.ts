import 'dotenv/config';
import express, { Express } from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { logger } from './lib/logger';
import { redis } from './lib/redis';
import { validateEncryptionKey } from './lib/encryption';
import healthRouter from './routes/health.routes';
import authRouter from './routes/auth.routes';
import profileRouter from './routes/profile.routes';
import adminRouter from './routes/admin.routes';
import installRouter from './routes/install.routes';
import billingRouter from './routes/billing.routes';
import plansRouter from './routes/plans.routes';
import projectsRouter from './routes/projects.routes';
import { stripeWebhookHandler, paypalWebhookHandler } from './routes/webhooks.routes';
import { pluginManager } from './plugins/PluginManager';
import { startScheduler } from './jobs/scheduler';

const app: Express = express();
const port = parseInt(process.env.API_PORT || '4000', 10);

// Middleware
app.use(cors());

// Webhook routes MUST be registered BEFORE express.json() to preserve raw body for signature verification
app.post('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhookHandler);
app.post('/api/v1/webhooks/paypal', express.json(), paypalWebhookHandler);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTTP server (needed for Socket.io later)
const httpServer = createServer(app);

// Socket.io placeholder — will be implemented in Sprint 4
// const io = new Server(httpServer);

// BullMQ placeholder — will be implemented in Sprint 6
// const queues = initQueues();

app.get('/', (_req, res) => {
  res.json({ service: 'api', status: 'ok' });
});

app.use('/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/profile', profileRouter);
app.use('/api/v1/install', installRouter);

// Public plans endpoint (no auth required)
app.use('/api/v1/plans', plansRouter);

// Exit impersonation route (uses only authMiddleware, not adminMiddleware)
// Must be mounted BEFORE adminRouter to bypass adminMiddleware
import authMiddleware from './middleware/auth.middleware';
import { exitImpersonation } from './controllers/admin/users.controller';
app.post('/api/v1/admin/impersonate/exit', authMiddleware, exitImpersonation);

// Billing routes (authenticated)
app.use('/api/v1/billing', authMiddleware, billingRouter);

// Projects routes (authenticated)
app.use('/api/v1/projects', authMiddleware, projectsRouter);

app.use('/api/v1/admin', adminRouter);

// Public system status endpoint
import { getSystemStatus } from './controllers/admin/settings.controller';
app.get('/api/v1/system/status', getSystemStatus);

// Validate encryption key before starting server
validateEncryptionKey();

// Connect redis on startup
redis.connect().catch((err: Error) => logger.error({ err }, 'Redis connection failed'));

// Load active payment gateway plugins
pluginManager.loadActivePlugins().catch((err: Error) => 
  logger.error({ err }, 'Failed to load payment gateway plugins')
);

// Start cron job scheduler
startScheduler();

httpServer.listen(port, () => {
  logger.info(`Server started on port ${port}`);
});

export { app, httpServer, logger };
