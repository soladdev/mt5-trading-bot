import { User } from '@prisma/client';
import { TwitterApi } from 'twitter-api-v2';

export class TwitterService {
  private twitterClient: TwitterApi;

  constructor() {
    this.twitterClient = new TwitterApi({
      clientId: process.env.TWITTER_CLIENT_ID!,
      clientSecret: process.env.TWITTER_CLIENT_SECRET!,
    });
  }

  async getAuthorizationUrl(
    redirectUri: string
  ): Promise<{ url: string; codeVerifier: any; state: any }> {
    const { url, codeVerifier, state } =
      await this.twitterClient.generateOAuth2AuthLink(
        redirectUri.replace('localhost', '127.0.0.1'),
        {
          scope: ['users.read', 'tweet.read'],
        }
      );
    return { url, codeVerifier, state };
  }

  async verifyAndGetTwitterUserInfo(
    wallet: string,
    code: string,
    redirectUri: string,
    codeVerifier: string
  ): Promise<any> {
    const { client, accessToken, refreshToken, expiresIn } =
      await this.twitterClient.loginWithOAuth2({
        code,
        redirectUri,
        codeVerifier,
      });
    const { data: user } = await client.v2.me();
    const updatedUser = await prisma.user.update({
      where: { walletAddress: wallet },
      data: {
        profile: {
          update: {
            twitterUsername: user.username,
            twitterId: user.id,
          },
        },
      },
      include: {
        profile: {
          select: {
            username: true,
            twitterUsername: true,
          },
        },
      },
    });

    return updatedUser;
  }
}
