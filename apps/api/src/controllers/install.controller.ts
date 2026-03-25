import { RequestHandler } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcrypt';

// GET /api/v1/install/status
export const getInstallStatus: RequestHandler = async (req, res) => {
  if (process.env.INSTALLER_ENABLED !== 'true') {
    res.status(403).json({ error: { code: 'install/disabled' } });
    return;
  }

  const installerComplete = await prisma.systemSetting.findUnique({
    where: { key: 'installer_complete' },
  });

  if (installerComplete?.value === 'true') {
    res.status(403).json({ error: { code: 'install/already_complete' } });
    return;
  }

  res.json({ data: { installed: false, step: 1 } });
};

// POST /api/v1/install/database
export const testDatabase: RequestHandler = async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ data: { success: true } });
  } catch (error) {
    res.status(500).json({ error: { code: 'install/database_error', message: 'Database connection failed' } });
  }
};

// POST /api/v1/install/admin
export const createAdminUser: RequestHandler = async (req, res) => {
  const { name, email, password, appName, appUrl } = req.body;

  // Check if admin already exists
  const existingAdmin = await prisma.user.findFirst({
    where: { role: 'admin' },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'admin',
        emailVerifiedAt: new Date(),
      },
    });
  }

  // Seed system settings
  await prisma.systemSetting.upsert({
    where: { key: 'app_name' },
    create: { key: 'app_name', value: appName, group: 'general' },
    update: { value: appName },
  });

  await prisma.systemSetting.upsert({
    where: { key: 'app_url' },
    create: { key: 'app_url', value: appUrl, group: 'general' },
    update: { value: appUrl },
  });

  res.json({ data: { success: true } });
};

// POST /api/v1/install/complete
export const completeInstall: RequestHandler = async (req, res) => {
  await prisma.systemSetting.upsert({
    where: { key: 'installer_complete' },
    create: { key: 'installer_complete', value: 'true', group: 'general' },
    update: { value: 'true' },
  });

  res.json({ data: { success: true } });
};
