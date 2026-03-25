import { RequestHandler } from 'express';
import bcrypt from 'bcrypt';
import multer, { Multer } from 'multer';
import { randomUUID } from 'crypto';
import prisma from '../lib/prisma';
import { uploadFile, deleteObject } from '../lib/storage';
import { encrypt, decrypt } from '../lib/encryption';
import { UserDto } from '../types/dto';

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

// ── multer configuration ─────────────────────────────────────────────────────

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.'));
    }
  },
});

export const avatarUploadMiddleware: RequestHandler = upload.single('file');

// ── getProfile ───────────────────────────────────────────────────────────────

export const getProfile: RequestHandler = async (req, res) => {
  const userId = req.user!.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    res.status(404).json({ 
      error: { 
        code: 'user/not_found', 
        message: 'User not found' 
      } 
    });
    return;
  }

  // Fetch AI settings
  const aiSettings = await prisma.userAiSettings.findUnique({
    where: { userId },
  });

  // Fetch consents
  const consents = await prisma.userConsent.findMany({
    where: { userId },
  });

  const aiSettingsDto = aiSettings ? {
    preferredProvider: aiSettings.preferredProvider,
    preferredModel: aiSettings.preferredModel,
    hasOpenaiKey: !!aiSettings.openaiApiKey,
    hasAnthropicKey: !!aiSettings.anthropicApiKey,
    hasGrokKey: !!aiSettings.grokApiKey,
    hasDeepseekKey: !!aiSettings.deepseekApiKey,
    hasZhipuKey: !!aiSettings.zhipuApiKey,
    soundsEnabled: aiSettings.soundsEnabled,
    soundStyle: aiSettings.soundStyle,
    soundVolume: aiSettings.soundVolume,
  } : null;

  const consentsDto = consents.map(c => ({
    id: c.id.toString(),
    type: c.type,
    accepted: c.consented,
    acceptedAt: c.consentedAt ? c.consentedAt.toISOString() : null,
    version: '1.0', // Default version
  }));

  res.status(200).json({
    data: {
      user: toUserDto(user),
      aiSettings: aiSettingsDto,
      consents: consentsDto,
    },
  });
};

// ── updateProfile ────────────────────────────────────────────────────────────

export const updateProfile: RequestHandler = async (req, res) => {
  const userId = req.user!.id;
  const { name, locale } = req.body;

  const updateData: { name?: string; locale?: string } = {};
  
  if (name !== undefined) updateData.name = name;
  if (locale !== undefined) updateData.locale = locale;

  if (Object.keys(updateData).length === 0) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'No valid fields to update' 
      } 
    });
    return;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  res.status(200).json({
    data: {
      user: toUserDto(user),
    },
  });
};

// ── updatePassword ───────────────────────────────────────────────────────────

export const updatePassword: RequestHandler = async (req, res) => {
  const userId = req.user!.id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'currentPassword and newPassword are required' 
      } 
    });
    return;
  }

  if (newPassword.length < 8) {
    res.status(422).json({ 
      error: { 
        code: 'auth/weak_password', 
        message: 'Password must be at least 8 characters' 
      } 
    });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    res.status(404).json({ 
      error: { 
        code: 'user/not_found', 
        message: 'User not found' 
      } 
    });
    return;
  }

  // Verify current password
  const passwordMatch = await bcrypt.compare(currentPassword, user.password);
  if (!passwordMatch) {
    res.status(400).json({ 
      error: { 
        code: 'auth/wrong_password', 
        message: 'Current password is incorrect' 
      } 
    });
    return;
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  // Update password
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  res.status(200).json({ data: { success: true } });
};

// ── uploadAvatar ─────────────────────────────────────────────────────────────

export const uploadAvatar: RequestHandler = async (req, res) => {
  const userId = req.user!.id;
  const file = req.file;

  if (!file) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_input', 
        message: 'No file uploaded' 
      } 
    });
    return;
  }

  // Validate MIME type (already done by multer, but double-check)
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    res.status(422).json({ 
      error: { 
        code: 'validation/invalid_file_type', 
        message: 'Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.' 
      } 
    });
    return;
  }

  // Get current user to check for existing avatar
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    res.status(404).json({ 
      error: { 
        code: 'user/not_found', 
        message: 'User not found' 
      } 
    });
    return;
  }

  // Generate unique key for R2
  const ext = file.mimetype.split('/')[1];
  const key = `avatars/${userId}/${randomUUID()}.${ext}`;

  // Upload to R2
  const avatarUrl = await uploadFile(key, file.buffer, file.mimetype);

  // Delete old avatar from R2 if exists
  if (user.avatar) {
    try {
      // Extract key from URL
      const oldKey = user.avatar.replace(process.env.R2_PUBLIC_URL + '/', '');
      await deleteObject(oldKey);
    } catch (error) {
      // Log error but don't fail the request
      console.error('Failed to delete old avatar:', error);
    }
  }

  // Update user avatar in DB
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { avatar: avatarUrl },
  });

  res.status(200).json({
    data: {
      avatarUrl: updatedUser.avatar,
    },
  });
};

// ── deleteAvatar ─────────────────────────────────────────────────────────────

export const deleteAvatar: RequestHandler = async (req, res) => {
  const userId = req.user!.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    res.status(404).json({ 
      error: { 
        code: 'user/not_found', 
        message: 'User not found' 
      } 
    });
    return;
  }

  // Delete from R2 if exists
  if (user.avatar) {
    try {
      const key = user.avatar.replace(process.env.R2_PUBLIC_URL + '/', '');
      await deleteObject(key);
    } catch (error) {
      console.error('Failed to delete avatar from R2:', error);
    }
  }

  // Update user avatar to null
  await prisma.user.update({
    where: { id: userId },
    data: { avatar: null },
  });

  res.status(200).json({ data: { success: true } });
};

// ── getAiSettings ────────────────────────────────────────────────────────────

export const getAiSettings: RequestHandler = async (req, res) => {
  const userId = req.user!.id;

  const aiSettings = await prisma.userAiSettings.findUnique({
    where: { userId },
  });

  if (!aiSettings) {
    // Return default settings if none exist
    res.status(200).json({
      data: {
        preferredProvider: 'system',
        preferredModel: null,
        hasOpenaiKey: false,
        hasAnthropicKey: false,
        hasGrokKey: false,
        hasDeepseekKey: false,
        hasZhipuKey: false,
        soundsEnabled: true,
        soundStyle: 'minimal',
        soundVolume: 50,
      },
    });
    return;
  }

  // Return boolean flags only - NEVER return raw key values
  res.status(200).json({
    data: {
      preferredProvider: aiSettings.preferredProvider,
      preferredModel: aiSettings.preferredModel,
      hasOpenaiKey: !!aiSettings.openaiApiKey,
      hasAnthropicKey: !!aiSettings.anthropicApiKey,
      hasGrokKey: !!aiSettings.grokApiKey,
      hasDeepseekKey: !!aiSettings.deepseekApiKey,
      hasZhipuKey: !!aiSettings.zhipuApiKey,
      soundsEnabled: aiSettings.soundsEnabled,
      soundStyle: aiSettings.soundStyle,
      soundVolume: aiSettings.soundVolume,
    },
  });
};

// ── updateAiSettings ─────────────────────────────────────────────────────────

export const updateAiSettings: RequestHandler = async (req, res) => {
  const userId = req.user!.id;
  const {
    preferredProvider,
    preferredModel,
    openaiApiKey,
    anthropicApiKey,
    grokApiKey,
    deepseekApiKey,
    zhipuApiKey,
    soundsEnabled,
    soundStyle,
    soundVolume,
  } = req.body;

  // Build update data object
  const updateData: any = {};

  if (preferredProvider !== undefined) updateData.preferredProvider = preferredProvider;
  if (preferredModel !== undefined) updateData.preferredModel = preferredModel;
  if (soundsEnabled !== undefined) updateData.soundsEnabled = soundsEnabled;
  if (soundStyle !== undefined) updateData.soundStyle = soundStyle;
  if (soundVolume !== undefined) updateData.soundVolume = soundVolume;

  // Encrypt API keys before storing
  if (openaiApiKey !== undefined) {
    updateData.openaiApiKey = openaiApiKey ? encrypt(openaiApiKey) : null;
  }
  if (anthropicApiKey !== undefined) {
    updateData.anthropicApiKey = anthropicApiKey ? encrypt(anthropicApiKey) : null;
  }
  if (grokApiKey !== undefined) {
    updateData.grokApiKey = grokApiKey ? encrypt(grokApiKey) : null;
  }
  if (deepseekApiKey !== undefined) {
    updateData.deepseekApiKey = deepseekApiKey ? encrypt(deepseekApiKey) : null;
  }
  if (zhipuApiKey !== undefined) {
    updateData.zhipuApiKey = zhipuApiKey ? encrypt(zhipuApiKey) : null;
  }

  // Upsert UserAiSettings
  const aiSettings = await prisma.userAiSettings.upsert({
    where: { userId },
    update: updateData,
    create: {
      userId,
      preferredProvider: preferredProvider ?? 'system',
      preferredModel: preferredModel ?? null,
      openaiApiKey: openaiApiKey ? encrypt(openaiApiKey) : null,
      anthropicApiKey: anthropicApiKey ? encrypt(anthropicApiKey) : null,
      grokApiKey: grokApiKey ? encrypt(grokApiKey) : null,
      deepseekApiKey: deepseekApiKey ? encrypt(deepseekApiKey) : null,
      zhipuApiKey: zhipuApiKey ? encrypt(zhipuApiKey) : null,
      soundsEnabled: soundsEnabled ?? true,
      soundStyle: soundStyle ?? 'minimal',
      soundVolume: soundVolume ?? 50,
    },
  });

  // Return boolean flags only
  res.status(200).json({
    data: {
      preferredProvider: aiSettings.preferredProvider,
      preferredModel: aiSettings.preferredModel,
      hasOpenaiKey: !!aiSettings.openaiApiKey,
      hasAnthropicKey: !!aiSettings.anthropicApiKey,
      hasGrokKey: !!aiSettings.grokApiKey,
      hasDeepseekKey: !!aiSettings.deepseekApiKey,
      hasZhipuKey: !!aiSettings.zhipuApiKey,
      soundsEnabled: aiSettings.soundsEnabled,
      soundStyle: aiSettings.soundStyle,
      soundVolume: aiSettings.soundVolume,
    },
  });
};
