import { Router } from 'express';
import {
  getInstallStatus,
  testDatabase,
  createAdminUser,
  completeInstall,
} from '../controllers/install.controller';

const router: Router = Router();

// Install guard middleware
const installGuard = async (req: any, res: any, next: any) => {
  if (process.env.INSTALLER_ENABLED !== 'true') {
    res.status(403).json({ error: { code: 'install/disabled', message: 'Installer is disabled' } });
    return;
  }

  // Check if already installed
  const prisma = (await import('../lib/prisma')).default;
  const installerComplete = await prisma.systemSetting.findUnique({
    where: { key: 'installer_complete' },
  });

  if (installerComplete?.value === 'true') {
    res.status(403).json({ error: { code: 'install/already_complete', message: 'Installation already complete' } });
    return;
  }

  next();
};

router.get('/status', getInstallStatus);
router.post('/database', installGuard, testDatabase);
router.post('/admin', installGuard, createAdminUser);
router.post('/complete', installGuard, completeInstall);

export default router;
