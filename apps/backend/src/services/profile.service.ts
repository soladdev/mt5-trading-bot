import { PutObjectCommand } from '@aws-sdk/client-s3';
import {
  Badge,
  OwnedNftMint,
  User,
  UserBadge,
  UserProfile,
} from '@prisma/client';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import s3Client from '../lib/s3Client';
import { getUserRank } from '../utils/methods';

export interface ExtendedUser extends UserProfile {
  rank?: number;
  user?: User;
  badges?: UserBadge[];
  ownedNftsMints: OwnedNftMint[];
}
const ALLOWED_FIELDS = [
  'background',
  'color',
  'username',
  'diplayedNftsMints',
  'twitterId',
  'twitterUsername',
];

export class ProfileService {
  constructor() {}

  getProfile = async (walletAddress: string) => {
    if (!walletAddress) {
      throw new Error('Invalid wallet address');
    }
    const user = await prisma.user.findUnique({
      where: { walletAddress },
      include: {
        profile: {
          select: {
            username: true,
            twitterUsername: true,
            points: true,
            diplayedNftsMints: true,
            color: true,
            rarestBadge: true,
            background: true,
          },
        },
      },
    });

    // this can be expensive if there are many users but in this case it should be fine
    // we are talking about 10000 users max
    const rank = await getUserRank(walletAddress);
    (user?.profile as any).rank = rank;
    return user?.profile;
  };

  updateProfile = async (walletAddress: string, settings: any) => {
    // Find the user by wallet address
    const user = await prisma.user.findUnique({
      where: { walletAddress },
      include: { profile: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Filter the settings to ensure only allowed fields are updated
    const filteredSettings: any = Object.keys(settings)
      .filter(key => ALLOWED_FIELDS.includes(key))
      .reduce((obj: any, key) => {
        obj[key] = settings[key];
        return obj;
      }, {});
    if (filteredSettings.username) {
      if (filteredSettings.username.length > 12) {
        throw new Error('Username is too long! Maxium 12 characters allowed');
      }
      const existingUser = await prisma.userProfile.findUnique({
        where: { username: filteredSettings.username },
      });
      if (existingUser && existingUser.userId !== user.id) {
        throw new Error('Username already exists');
      }
      filteredSettings.changedUsername = true;
    }

    return prisma.userProfile.update({
      where: { userId: user.id },
      data: filteredSettings,
    });
  };
  getLeaderboard = async (walletAddress?: string | null) => {
    // Fetch top 100 users
    const topUsers = await prisma.userProfile.findMany({
      where: {
        ownedNftsMints: {
          some: {},
        },
      },
      take: 100,
      orderBy: { points: 'desc' },
      select: {
        id: true,
        twitterUsername: true,
        points: true,
        username: true,
        rarestBadge: true,
        ownedNftsMints: {
          select: {
            mint: true,
          },
        },
        diplayedNftsMints: true,
        color: true,
        user: {
          select: {
            walletAddress: true,
          },
        },
      },
    });

    let userRanking: ExtendedUser | null = null;
    if (walletAddress) {
      // Find the rank of the logged-in user
      const rank: any = await prisma.userProfile.findMany({
        where: {
          user: {
            walletAddress,
          },
        },
        select: {
          id: true,
          twitterUsername: true,
          points: true,
          username: true,
          rarestBadge: true,
          diplayedNftsMints: true,
          ownedNftsMints: {
            select: {
              mint: true,
            },
          },
          color: true,
          user: {
            select: {
              walletAddress: true,
            },
          },
        },
      });
      if (rank && rank.length > 0) {
        userRanking = rank[0];
        if (userRanking) {
          userRanking.rank = await getUserRank(walletAddress);
        }
      }
    }

    return {
      topUsers: topUsers.map((user, i) => ({
        ...user,

        ownedNftsMints: user.ownedNftsMints.length,
        rank: i + 1,
      })),
      userRanking: {
        ...userRanking,
        ownedNftsMints: userRanking ? userRanking.ownedNftsMints.length : 0,
      },
    };
  };

  getProfileScreenShot = async (
    walletAddress: string,
    width: number,
    height: number,
    cropHeight: number = 90
  ) => {
    const browser = await puppeteer.launch();

    const page = await browser.newPage();

    await page.setViewport({ width, height });

    await page.goto(`${process.env.FRONTEND_URL}/collectors/${walletAddress}`, {
      waitUntil: 'networkidle0',
    });
    // await page.evaluate(() => {
    //   return new Promise(resolve => {
    //     setTimeout(resolve, 5000);
    //   });
    // });
    await page.waitForSelector('.profile-card', { visible: true });

    await page.evaluate(() => {
      const homeTeddiesDiv: any = document.querySelector('.home-teddies');
      if (homeTeddiesDiv) {
        homeTeddiesDiv.style.height = '42%';
        homeTeddiesDiv.style.top = '42.5%';
      }
      const homeLogoImage: any = document.querySelector('.teddies-logo-home');
      if (homeLogoImage) {
        homeLogoImage.style.width = '550px';
      }
      const elementsToRemove = document.querySelectorAll(
        '.profile-card, .footer-bar-rem, .header-bar'
      );
      elementsToRemove.forEach((el: any) => {
        el.parentNode.removeChild(el);
      });
    });
    // await page.evaluate(() => window.scrollBy(0, 35));

    const screenshotBuffer = await page.screenshot({
      type: 'png',
      fullPage: false,
    });
    await browser.close();
    const metadata = await sharp(screenshotBuffer).metadata();

    if (!metadata.width || !metadata.height) {
      throw new Error('Unable to retrieve image dimensions');
    }

    const targetWidth = 1500;
    const targetHeight = 500;

    // Resize the image while maintaining the aspect ratio
    const resizedBuffer = await sharp(screenshotBuffer)
      .resize({
        width: targetWidth,
        height: targetHeight,
      })
      .toBuffer();

    // Extract the central part of the resized image to ensure it fits the desired dimensions
    const croppedBuffer = await sharp(resizedBuffer)
      .extract({
        left: 0,
        top: 0,
        width: targetWidth,
        height: targetHeight,
      })
      .toBuffer();

    const uploadParams = {
      Bucket: process.env.BUCKET_NAME,
      Key: `profile/${walletAddress}.png`,
      Body: croppedBuffer,
      ContentType: 'image/png',
    };
    const putObjectCommand = new PutObjectCommand(uploadParams);
    const res = await s3Client.send(putObjectCommand);
    let url = '';
    if (res.$metadata.httpStatusCode === 200) {
      url = `https://r2.hsingh.site/profile/${walletAddress}.png`;
    }

    return { buffer: croppedBuffer, url };
  };
}
