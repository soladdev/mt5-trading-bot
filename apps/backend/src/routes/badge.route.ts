import { Router } from 'express';
import { BadgeController } from '../controllers/badge.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const badgeController = new BadgeController();

router.get('/badges', badgeController.getBadges);
router.get('/badges/:wallet', badgeController.getBadges);

export default router;
