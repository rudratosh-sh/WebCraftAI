import { Router, IRouter } from 'express';
import authMiddleware from '../middleware/auth.middleware';
import {
  getProfile,
  updateProfile,
  updatePassword,
  uploadAvatar,
  deleteAvatar,
  getAiSettings,
  updateAiSettings,
  avatarUploadMiddleware
} from '../controllers/profile.controller';

const profileRouter: IRouter = Router();

// All routes protected with authMiddleware
profileRouter.get('/', authMiddleware, getProfile);
profileRouter.put('/', authMiddleware, updateProfile);
profileRouter.put('/password', authMiddleware, updatePassword);
profileRouter.post('/avatar', authMiddleware, avatarUploadMiddleware, uploadAvatar);
profileRouter.delete('/avatar', authMiddleware, deleteAvatar);
profileRouter.get('/ai-settings', authMiddleware, getAiSettings);
profileRouter.put('/ai-settings', authMiddleware, updateAiSettings);

export default profileRouter;
