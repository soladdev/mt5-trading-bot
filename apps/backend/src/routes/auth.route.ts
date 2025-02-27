import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const authController = new AuthController();

router.post('/nonce', authController.generateNonce);
router.post('/login', authController.login);

router.get('/twitter/auth', authMiddleware, authController.getTwitterAuthUrl);
router.get('/twitter/callback', authController.twitterCallback);
export default router;
