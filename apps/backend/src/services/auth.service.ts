import { Nft, User } from '@prisma/client';
import {
  generateNonce as genNonce,
  verifySignature as verifySig,
} from '../utils/signature.utils';
import { generateToken } from '../utils/token.utils';
import bs58 from 'bs58';
import { getWalletTeddiesNFTs, processNftsOfUser } from '../utils/methods';
import logger from '../utils/logger';
import { ADJECTIVES, NOUNS } from '../utils/constants';

export class AuthService {
  generateNonce = async (walletAddress: string): Promise<string> => {
    const nonce = genNonce(walletAddress);
    await prisma.user.upsert({
      where: { walletAddress },
      update: { nonce },
      create: { walletAddress, nonce },
    });

    return nonce;
  };
  generateRandomUsername = async (): Promise<string> => {
    const randomAdjective =
      ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const randomNoun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const username = `${randomAdjective}${randomNoun}`;

    const existingUser = await prisma.userProfile.findUnique({
      where: { username },
    });

    if (existingUser) {
      return this.generateRandomUsername();
    }

    return username;
  };
  login = async (
    walletAddress: string,
    signature: { type: string; data: number[] },
    nonce: string,
    walletType: string = ''
  ): Promise<{ token: string; user: Partial<User>; error?: string }> => {
    const user = await prisma.user.findUnique({
      where: { walletAddress },
      include: { profile: true },
    });

    if (!user || user.nonce !== nonce) {
      throw new Error('Nonce mismatch or user not found');
    }

    const isValid = await verifySig(
      walletAddress,
      signature.data,
      nonce,
      walletType
    );

    if (!isValid) {
      throw new Error('Invalid signature');
    }

    const username =
      user.profile?.username || (await this.generateRandomUsername());
    // Fetch user's Teddies NFTs
    const nfts: Nft[] = (await getWalletTeddiesNFTs(walletAddress)) || [];

    if (nfts.length === 0) {
      return { token: '', user: {}, error: 'No teddies found' };
    }

    const userTeddies = nfts.map(nft => nft.mint);
    const updatedUser = await prisma
      .$transaction(async prisma => {
        await prisma.ownedNftMint.deleteMany({
          where: {
            mint: { in: userTeddies },
            userProfileId: { not: user.profile?.id },
          },
        });
        const getAlreadyOwnedTeddies = await prisma.ownedNftMint.findMany({
          where: { mint: { in: userTeddies } },
        });
        const ownedNftMints = userTeddies.map(teddy => ({
          mint: teddy,
          ...(getAlreadyOwnedTeddies.find(tOwned => tOwned.mint === teddy) ||
            {}),
          userProfileId: undefined,
          id: undefined,
        }));

        const currentDisplayedNftsMints = user.profile?.diplayedNftsMints || [];
        const diplayedNftsMints = currentDisplayedNftsMints.filter(url => {
          const parts = url.split('/');
          const segment = parts[parts.length - 1];
          const mint = segment.split('-')[0];
          return userTeddies.includes(mint);
        });

        const createObj: any = {
          ownedNftsMints: { create: ownedNftMints },
          username,
        };
        if (diplayedNftsMints.length === 0) {
          diplayedNftsMints.push(...nfts.slice(0, 5).map(nft => nft.imageUrl));
          createObj.diplayedNftsMints = diplayedNftsMints;
        }
        const updatedUser = await prisma.user.update({
          where: { walletAddress },
          data: {
            profile: {
              upsert: {
                create: createObj,
                update: {
                  ownedNftsMints: {
                    deleteMany: {},
                    create: ownedNftMints,
                  },
                  diplayedNftsMints,
                },
              },
            },
          },
          select: {
            id: true,
            walletAddress: true,
            profile: {
              select: {
                username: true,
                twitterUsername: true,
                changedUsername: true,
              },
            },
          },
        });
        return updatedUser;
      })
      .catch(error => {
        logger.error(
          error.message || 'Error updating NFT ownership and displayed mints'
        );
        throw new Error('Error updating NFT ownership and displayed mints');
      });
    if (!user.profile?.username) {
      await processNftsOfUser(nfts);
    }
    const token = generateToken(walletAddress);

    return { token, user: updatedUser };
  };
}
