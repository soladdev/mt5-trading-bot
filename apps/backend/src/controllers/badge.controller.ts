import { Request, Response } from 'express';
import { BadgeService } from '../services/badge.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { promiseHandler } from '../middleware/promise-handler';

export class BadgeController {
  private badgeService: BadgeService;

  constructor() {
    this.badgeService = new BadgeService();
  }

  getBadges = promiseHandler(async (req: AuthRequest, res: Response) => {
    const { wallet } = req.params;
    const { allWithStatus } = req.query;
    const badges = await this.badgeService.getBadges(
      wallet,
      allWithStatus as string
    );
    res.json(badges);
  });
}
