import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';

// GET /api/v1/admin/settings
export const getSettings: RequestHandler = async (req, res) => {
  const settings = await prisma.systemSetting.findMany();

  // Group by group field
  const grouped: Record<string, Record<string, any>> = {};

  for (const setting of settings) {
    if (!grouped[setting.group]) {
      grouped[setting.group] = {};
    }
    grouped[setting.group][setting.key] = setting.value;
  }

  res.json({ data: grouped });
};

// PUT /api/v1/admin/settings/:group
export const updateSettingsGroup: RequestHandler = async (req, res) => {
  const group = req.params.group;
  const updates = req.body;

  for (const [key, value] of Object.entries(updates)) {
    await prisma.systemSetting.upsert({
      where: { key },
      create: {
        key,
        group,
        value: String(value),
      },
      update: {
        value: String(value),
      },
    });
  }

  res.json({ data: { success: true } });
};

// GET /api/v1/system/status (public)
export const getSystemStatus: RequestHandler = async (req, res) => {
  const maintenanceMode = await prisma.systemSetting.findUnique({
    where: { key: 'maintenance_mode' },
  });

  const maintenanceMessage = await prisma.systemSetting.findUnique({
    where: { key: 'maintenance_message' },
  });

  res.json({
    data: {
      maintenance: maintenanceMode?.value === 'true',
      message: maintenanceMessage?.value || null,
    },
  });
};
