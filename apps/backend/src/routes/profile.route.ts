import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller';
import { authBypass, authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const profileController = new ProfileController();

router
  .get('/profiles/:wallet', profileController.getProfile)
  .put('/profiles', authMiddleware, profileController.updateProfile);

router.get(
  '/profile/screenshot',
  authMiddleware,
  profileController.getProfileScreenShoot
);

router.get('/leaderboard', authBypass, profileController.getLeaderboard);

export default router;
