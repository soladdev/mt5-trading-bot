import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { promiseHandler } from '../middleware/promise-handler';
import { TwitterService } from '../services/twitter.service';
import { AuthRequest } from '../middleware/auth.middleware';

export class AuthController {
  private authService: AuthService = new AuthService();
  private twitterService: TwitterService = new TwitterService();

  generateNonce = promiseHandler(async (req: Request, res: Response) => {
    const { walletAddress } = req.body;
    const nonce = await this.authService.generateNonce(walletAddress);
    res.json({ nonce });
  });

  login = promiseHandler(async (req: Request, res: Response) => {
    const { walletAddress, signature, nonce, walletType } = req.body;

    const { token, user, error } = await this.authService.login(
      walletAddress,
      JSON.parse(signature),
      nonce,
      walletType
    );
    if (!token && error) {
      return res.status(401).json({ error });
    }
    res.cookie('token', token, { httpOnly: true }).json({ token, user });
  });
  getTwitterAuthUrl = promiseHandler(
    async (req: AuthRequest, res: Response) => {
      const { user } = req;
      if (!user || !user.walletAddress) {
        return res.status(401).send('User not authenticated.');
      }
      const redirectUri = `${process.env.BACKEND_URL}/auth/twitter/callback`;
      const { url, codeVerifier, state } =
        await this.twitterService.getAuthorizationUrl(redirectUri);

      await prisma.user.update({
        where: { walletAddress: user?.walletAddress },
        data: { twitterCode: codeVerifier, twitterState: state },
      });

      res.status(200).json({ url });
    }
  );
  twitterCallback = promiseHandler(async (req: AuthRequest, res: Response) => {
    const { state, code } = req.query;

    if (!state || !code) {
      return res.status(400).send('Missing state or code.');
    }

    const user = await prisma.user.findFirst({
      where: { twitterState: state as string },
    });

    if (!user) {
      return res.status(400).send('Invalid state or code.');
    }

    if (user.twitterState !== state) {
      return res
        .status(400)
        .send('Stored state and returned state do not match.');
    }

    const redirectUri = `${process.env.BACKEND_URL}/auth/twitter/callback`;
    try {
      const updatedUser = await this.twitterService.verifyAndGetTwitterUserInfo(
        user.walletAddress,
        code as string,
        redirectUri,
        user.twitterCode as string
      );

      res.redirect(
        `${process.env.FRONTEND_URL}/collectors/${updatedUser.walletAddress}/`
      );
    } catch (error) {
      res.status(500).send(`Authentication failed: ${error}`);
    }
  });
}
