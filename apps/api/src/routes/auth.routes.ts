import { Router, IRouter } from 'express';
import authMiddleware from '../middleware/auth.middleware';
import { forgotPasswordLimiter, resendVerificationLimiter } from '../middleware/rateLimit';
import { 
  register, 
  login, 
  refresh, 
  logout, 
  me,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  googleAuth
} from '../controllers/auth.controller';

const authRouter: IRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/refresh', refresh);
authRouter.post('/logout', authMiddleware, logout);
authRouter.get('/me', authMiddleware, me);

// Email verification routes
authRouter.post('/verify-email', verifyEmail);
authRouter.post('/resend-verification', authMiddleware, resendVerificationLimiter, resendVerification);

// Password reset routes
authRouter.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
authRouter.post('/reset-password', resetPassword);

// Google OAuth route
authRouter.post('/google', googleAuth);

export default authRouter;
