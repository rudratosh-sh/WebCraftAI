import { RequestHandler } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../lib/prisma';
import { redis } from '../lib/redis';
import { signJwt, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { UserDto, PlanDto, SubscriptionDto } from '../types/dto';
import * as emailService from '../services/email.service';

const REFRESH_TOKEN_TTL = 30 * 24 * 60 * 60; // 30 days in seconds
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

// ── helpers ──────────────────────────────────────────────────────────────────

function toUserDto(user: {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  avatar: string | null;
  locale: string | null;
  planId: number | null;
  buildCredits: bigint;
  referralCreditBalance: { toString(): string };
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    avatar: user.avatar,
    locale: user.locale,
    planId: user.planId,
    buildCredits: (user.buildCredits ?? BigInt(0)).toString(),
    referralCreditBalance: user.referralCreditBalance.toString(),
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

// ── register ─────────────────────────────────────────────────────────────────

export const register: RequestHandler = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(422).json({ error: { code: 'validation/invalid_input', message: 'name, email, and password are required' } });
    return;
  }

  if (password.length < 8) {
    res.status(422).json({ error: { code: 'auth/weak_password', message: 'Password must be at least 8 characters' } });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    res.status(422).json({ error: { code: 'auth/email_taken', message: 'Email is already taken' } });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      status: 'active',
      role: 'user',
      planId: 1,
    },
  });

  // Sign verification token (24-hour expiry)
  const verificationToken = jwt.sign(
    { sub: user.id, email: user.email, purpose: 'email_verification' },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  // Send verification email
  await emailService.sendVerificationEmail(user, verificationToken);

  const jwtPayload = { sub: user.id, email: user.email, role: user.role };
  const token = signJwt(jwtPayload);
  const refreshToken = signRefreshToken(jwtPayload);

  res.status(201).json({
    data: {
      user: toUserDto(user),
      token,
      refreshToken,
    },
  });
};

// ── login ─────────────────────────────────────────────────────────────────────

export const login: RequestHandler = async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email: (email ?? '').toLowerCase() } });

  if (!user) {
    res.status(401).json({ error: { code: 'auth/invalid_credentials', message: 'Invalid credentials' } });
    return;
  }

  const passwordMatch = await bcrypt.compare(password ?? '', user.password);
  if (!passwordMatch) {
    res.status(401).json({ error: { code: 'auth/invalid_credentials', message: 'Invalid credentials' } });
    return;
  }

  if (user.status === 'suspended') {
    res.status(401).json({ error: { code: 'auth/account_suspended', message: 'Account is suspended' } });
    return;
  }

  if (user.status === 'banned') {
    res.status(401).json({ error: { code: 'auth/account_banned', message: 'Account is banned' } });
    return;
  }

  const jwtPayload = { sub: user.id, email: user.email, role: user.role };
  const token = signJwt(jwtPayload);
  const refreshToken = signRefreshToken(jwtPayload);

  // Track refresh token in Redis set for session invalidation on suspend
  await redis.sadd(`user_tokens:${user.id}`, refreshToken);
  await redis.expire(`user_tokens:${user.id}`, REFRESH_TOKEN_TTL);

  res.status(200).json({
    data: {
      user: toUserDto(user),
      token,
      refreshToken,
    },
  });
};

// ── refresh ───────────────────────────────────────────────────────────────────

export const refresh: RequestHandler = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    res.status(401).json({ error: { code: 'auth/invalid_refresh_token', message: 'Refresh token required' } });
    return;
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    res.status(401).json({ error: { code: 'auth/invalid_refresh_token', message: 'Invalid or expired refresh token' } });
    return;
  }

  const blacklisted = await redis.get('blacklist:' + refreshToken);
  if (blacklisted) {
    res.status(401).json({ error: { code: 'auth/invalid_refresh_token', message: 'Refresh token has been revoked' } });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    res.status(401).json({ error: { code: 'auth/invalid_refresh_token', message: 'User not found' } });
    return;
  }

  const jwtPayload = { sub: user.id, email: user.email, role: user.role };
  const newToken = signJwt(jwtPayload);
  const newRefreshToken = signRefreshToken(jwtPayload);

  await redis.set('blacklist:' + refreshToken, '1', 'EX', REFRESH_TOKEN_TTL);

  res.status(200).json({
    data: {
      token: newToken,
      refreshToken: newRefreshToken,
    },
  });
};

// ── logout ────────────────────────────────────────────────────────────────────

export const logout: RequestHandler = async (req, res) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await redis.set('blacklist:' + refreshToken, '1', 'EX', REFRESH_TOKEN_TTL);
  }

  res.status(200).json({ data: { success: true } });
};

// ── me ────────────────────────────────────────────────────────────────────────

export const me: RequestHandler = async (req, res) => {
  const userId = req.user!.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { plan: true },
  });

  if (!user) {
    res.status(401).json({ error: { code: 'auth/unauthorized', message: 'User not found' } });
    return;
  }

  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: 'active' },
  });

  let planDto: PlanDto | null = null;
  if (user.plan) {
    const p = user.plan;
    planDto = {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price.toString(),
      billingPeriod: p.billingPeriod,
      features: p.features as string[] | null,
      isActive: p.isActive,
      isPopular: p.isPopular,
      monthlyBuildCredits: p.monthlyBuildCredits.toString(),
      maxProjects: p.maxProjects,
      enableSubdomains: p.enableSubdomains,
      enableCustomDomains: p.enableCustomDomains,
      enableFirebase: p.enableFirebase,
      enableFileStorage: p.enableFileStorage,
    };
  }

  let subscriptionDto: SubscriptionDto | null = null;
  if (subscription) {
    const s = subscription;
    subscriptionDto = {
      id: s.id,
      userId: s.userId,
      planId: s.planId,
      status: s.status,
      amount: s.amount.toString(),
      paymentMethod: s.paymentMethod,
      startsAt: s.startsAt ? s.startsAt.toISOString() : null,
      renewalAt: s.renewalAt ? s.renewalAt.toISOString() : null,
      endsAt: s.endsAt ? s.endsAt.toISOString() : null,
      createdAt: s.createdAt.toISOString(),
    };
  }

  res.status(200).json({
    data: {
      user: {
        ...toUserDto(user),
        plan: planDto,
        subscription: subscriptionDto,
        buildCredits: (user.buildCredits ?? BigInt(0)).toString(),
      },
    },
  });
};

// ── verifyEmail ───────────────────────────────────────────────────────────────

export const verifyEmail: RequestHandler = async (req, res) => {
  const { token, email } = req.body;

  // Validate input
  if (!token || !email) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'token and email are required' 
      } 
    });
    return;
  }

  // Verify JWT token
  let payload: any;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      res.status(400).json({ 
        error: { 
          code: 'auth/verification_token_expired', 
          message: 'Verification token has expired' 
        } 
      });
      return;
    }
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_verification_token', 
        message: 'Invalid verification token' 
      } 
    });
    return;
  }

  // Check purpose claim
  if (payload.purpose !== 'email_verification') {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_verification_token', 
        message: 'Invalid verification token' 
      } 
    });
    return;
  }

  // Check if token was already used (Redis single-use check)
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const alreadyUsed = await redis.get(`used_token:${tokenHash}`);
  
  if (alreadyUsed) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_verification_token', 
        message: 'Verification token has already been used' 
      } 
    });
    return;
  }

  // Find user
  const user = await prisma.user.findUnique({ 
    where: { id: payload.sub } 
  });

  if (!user || user.email.toLowerCase() !== email.toLowerCase()) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_verification_token', 
        message: 'Invalid verification token' 
      } 
    });
    return;
  }

  // Check if already verified
  if (user.emailVerifiedAt) {
    res.status(400).json({ 
      error: { 
        code: 'auth/already_verified', 
        message: 'Email is already verified' 
      } 
    });
    return;
  }

  // Update user - set emailVerifiedAt
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date() },
  });

  // Mark token as used in Redis (TTL = 24 hours to match token expiry)
  await redis.set(`used_token:${tokenHash}`, '1', 'EX', 86400);

  // Send welcome email
  await emailService.sendWelcomeEmail(updatedUser);

  // Sign JWT pair for auto-login
  const jwtPayload = { sub: updatedUser.id, email: updatedUser.email, role: updatedUser.role };
  const accessToken = signJwt(jwtPayload);
  const refreshToken = signRefreshToken(jwtPayload);

  res.status(200).json({
    data: {
      user: toUserDto(updatedUser),
      token: accessToken,
      refreshToken,
    },
  });
};

// ── resendVerification ────────────────────────────────────────────────────────

export const resendVerification: RequestHandler = async (req, res) => {
  const userId = req.user!.id;

  // Find user
  const user = await prisma.user.findUnique({ 
    where: { id: userId } 
  });

  if (!user) {
    res.status(401).json({ 
      error: { 
        code: 'auth/unauthorized', 
        message: 'User not found' 
      } 
    });
    return;
  }

  // Check if already verified
  if (user.emailVerifiedAt) {
    res.status(400).json({ 
      error: { 
        code: 'auth/already_verified', 
        message: 'Email is already verified' 
      } 
    });
    return;
  }

  // Sign new verification token (24-hour expiry)
  const verificationToken = jwt.sign(
    { sub: user.id, email: user.email, purpose: 'email_verification' },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  // Send verification email
  await emailService.sendVerificationEmail(user, verificationToken);

  res.status(200).json({ data: { success: true } });
};

// ── forgotPassword ────────────────────────────────────────────────────────────

export const forgotPassword: RequestHandler = async (req, res) => {
  const { email } = req.body;

  // Always return 200 to not reveal if email exists
  if (!email) {
    res.status(200).json({ data: { success: true } });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  // If user exists, send reset email
  if (user) {
    // Sign password reset token (1-hour expiry)
    const resetToken = jwt.sign(
      { sub: user.id, email: user.email, purpose: 'password_reset' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    await emailService.sendPasswordResetEmail(user, resetToken);
  }

  // Always return success regardless
  res.status(200).json({ data: { success: true } });
};

// ── resetPassword ─────────────────────────────────────────────────────────────

export const resetPassword: RequestHandler = async (req, res) => {
  const { token, email, password, passwordConfirmation } = req.body;

  // Validate input
  if (!token || !email || !password || !passwordConfirmation) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'token, email, password, and passwordConfirmation are required' 
      } 
    });
    return;
  }

  if (password.length < 8) {
    res.status(422).json({ 
      error: { 
        code: 'auth/weak_password', 
        message: 'Password must be at least 8 characters' 
      } 
    });
    return;
  }

  if (password !== passwordConfirmation) {
    res.status(422).json({ 
      error: { 
        code: 'validation/password_mismatch', 
        message: 'Passwords do not match' 
      } 
    });
    return;
  }

  // Verify JWT token
  let payload: any;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      res.status(400).json({ 
        error: { 
          code: 'auth/reset_token_expired', 
          message: 'Reset token has expired' 
        } 
      });
      return;
    }
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_reset_token', 
        message: 'Invalid reset token' 
      } 
    });
    return;
  }

  // Check purpose claim
  if (payload.purpose !== 'password_reset') {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_reset_token', 
        message: 'Invalid reset token' 
      } 
    });
    return;
  }

  // Check if token was already used (Redis single-use check)
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const alreadyUsed = await redis.get(`used_token:${tokenHash}`);
  
  if (alreadyUsed) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_reset_token', 
        message: 'Reset token has already been used' 
      } 
    });
    return;
  }

  // Find user
  const user = await prisma.user.findUnique({ 
    where: { id: payload.sub } 
  });

  if (!user || user.email.toLowerCase() !== email.toLowerCase()) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_reset_token', 
        message: 'Invalid reset token' 
      } 
    });
    return;
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Update user password
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword },
  });

  // Mark token as used in Redis (TTL = 1 hour to match token expiry)
  await redis.set(`used_token:${tokenHash}`, '1', 'EX', 3600);

  res.status(200).json({ data: { success: true } });
};

// ── googleAuth ────────────────────────────────────────────────────────────────

export const googleAuth: RequestHandler = async (req, res) => {
  const { idToken } = req.body;

  if (!idToken) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'idToken is required' 
      } 
    });
    return;
  }

  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  
  if (!GOOGLE_CLIENT_ID) {
    res.status(500).json({ 
      error: { 
        code: 'server/configuration_error', 
        message: 'Google OAuth is not configured' 
      } 
    });
    return;
  }

  // Verify Google ID token
  const client = new OAuth2Client(GOOGLE_CLIENT_ID);
  
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (error) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_google_token', 
        message: 'Invalid Google ID token' 
      } 
    });
    return;
  }

  if (!payload || !payload.email) {
    res.status(400).json({ 
      error: { 
        code: 'auth/invalid_google_token', 
        message: 'Invalid Google ID token payload' 
      } 
    });
    return;
  }

  const { email, name } = payload;

  // Upsert user by email
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {
      // Set emailVerifiedAt if not already set (Google emails are pre-verified)
      emailVerifiedAt: {
        set: undefined, // This will be handled by the conditional below
      },
    },
    create: {
      email: email.toLowerCase(),
      name: name || email.split('@')[0],
      emailVerifiedAt: new Date(),
      password: await bcrypt.hash(randomUUID(), 12), // Random password for OAuth users
      role: 'user',
      status: 'active',
      planId: 1, // Assign free plan
    },
  });

  // If user exists but emailVerifiedAt is null, set it now
  let finalUser = user;
  if (!user.emailVerifiedAt) {
    finalUser = await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    });
  }

  // Sign JWT pair
  const jwtPayload = { sub: finalUser.id, email: finalUser.email, role: finalUser.role };
  const token = signJwt(jwtPayload);
  const refreshToken = signRefreshToken(jwtPayload);

  res.status(200).json({
    data: {
      user: toUserDto(finalUser),
      token,
      refreshToken,
    },
  });
};
