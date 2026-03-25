import rateLimit from 'express-rate-limit';

// 3 requests per minute per IP — for forgot-password
export const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  message: { error: { code: 'auth/rate_limited', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});

// 2 requests per minute per user — for resend-verification
// Applied after authMiddleware so req.user is available
export const resendVerificationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 2,
  keyGenerator: (req) => (req.user?.id?.toString() ?? req.ip ?? 'unknown'),
  message: { error: { code: 'auth/rate_limited', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});
