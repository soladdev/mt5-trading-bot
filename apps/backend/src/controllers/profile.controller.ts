import { Request, Response } from 'express';
import { ProfileService } from '../services/profile.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { promiseHandler } from '../middleware/promise-handler';
import logger from '../utils/logger';

export class ProfileController {
  private profileService: ProfileService;

  constructor() {
    this.profileService = new ProfileService();
  }

  getProfile = promiseHandler(async (req: AuthRequest, res: Response) => {
    const { wallet } = req.params;
    const profile = await this.profileService.getProfile(wallet);
    res.json(profile);
  });

  updateProfile = promiseHandler(async (req: AuthRequest, res: Response) => {
    const { user } = req;
    const { settings } = req.body;
    const profile = await this.profileService.updateProfile(
      user!.walletAddress,
      settings
    );
    res.json(profile);
  });

  getLeaderboard = promiseHandler(async (req: AuthRequest, res: Response) => {
    const walletAddress = req.user ? req.user.walletAddress : null;
    const leaderboard = await this.profileService.getLeaderboard(walletAddress);
    res.json(leaderboard);
  });

  getProfileScreenShoot = promiseHandler(
    async (req: AuthRequest, res: Response) => {
      try {
        const { user } = req;
        if (!user || !user.walletAddress) {
          return res.status(401).send('User not authenticated.');
        }
        const width = parseInt(req.query.width as string) || 1920;
        const height = parseInt(req.query.height as string) || 1080;

        const { buffer, url } = await this.profileService.getProfileScreenShot(
          user?.walletAddress,
          width,
          height
        );
        // Set the response headers for downloading the image
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=${user.walletAddress}-profile.png`
        );
        res.setHeader('Content-Type', 'image/png');

        // Send the screenshot buffer as the response
        res.send(buffer);
      } catch (error) {
        logger.error('Error:', error);
        res.status(500).send('Internal Server Error');
      }
    }
  );
}
