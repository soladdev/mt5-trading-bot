import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3';
import {
  Badge,
  Condition,
  Nft,
  OwnedNftMint,
  UserProfile,
} from '@prisma/client';
import {
  capCriteria,
  earlyBirdCriteria,
  eliteCriteria,
  exhibitionistCriteria,
  farmerCriteria,
  floraCriteria,
  goldenCandyCriteria,
  neverlistedBadgeCriteria,
  ownerBadgeCriteria,
  simplePersonCriteria,
  smokerCriteria,
  stylishBadgeCriteria,
  sweetCriteria,
  teddiesKingCriteria,
  teddyStarCriteria,
  tenDayStreakCriteria,
  top100Criteria,
  top10Criteria,
  top500Criteria,
  worldwideCriteria,
} from './badge-criteria-functions';
import web3 from '@solana/web3.js';
import { ExtendedUser } from '../services/profile.service';
import { RARITY_SCORE_BADGE } from './constants';
import { BadgeRarity } from '../lib/types';
import client from '../lib/s3Client';

export interface ExtendedBadge extends Badge {
  conditions: Condition[]; // Extend the Badge type to include an array of Conditions
}

// Function to fetch files from an R2 bucket based on a prefix
const fetchR2Files = async (prefix: any, maxResults = 500) => {
  let totalResources = 0;
  let allResources: any = [];
  let continuationToken;

  do {
    const command = new ListObjectsV2Command({
      Bucket: process.env.BUCKET_NAME, // Replace with your actual bucket name
      Prefix: prefix,
      MaxKeys: maxResults,
      ContinuationToken: continuationToken,
    });

    try {
      const response: any = await client.send(command);

      if (response.Contents) {
        allResources = [...allResources, ...response.Contents];
        totalResources += response.Contents.length;
      } else {
        console.log('No contents found, check the bucket name or permissions.');
      }

      continuationToken = response.NextContinuationToken;
    } catch (error: any) {
      console.error('Error fetching objects:', error);
      if (error.name === 'AccessDeniedException') {
        console.error('Insufficient permissions to access the S3 bucket.');
      } else if (error.name === 'NoSuchBucket') {
        console.error('The specified S3 bucket does not exist.');
      } else {
        console.error('An unexpected error occurred:', error);
      }
      break; // Exit loop on error
    }

    console.log(`Fetched ${totalResources} files`);
  } while (continuationToken);

  return allResources;
};
// Function to fetch and process NFTs
export const fetchAndProcessNFTs = async () => {
  try {
    console.log(
      (
        await prisma.nft.findMany({
          where: {
            numberOfNft: null,
          },
        })
      ).map(nft => nft.mint)
    );

    const r2Files = await fetchR2Files('teddies/');
    console.log(`Total files fetched: ${r2Files.length}`);

    const operations = r2Files
      .map((object: any) => {
        const fileName = object.Key;
        const [mint, , backgroundColor, rank, numberOfNft] =
          fileName.split('-');
        const mintNft = mint.split('/')[1];
        if (
          ![
            '6DY1M9E7i97YqhVNKnfTZGiajtSQkQ5D2f6Vpa56ihbt',
            '9ad5f5Jjw6eXzYKSKfvs5h5KnT8Sf9UKwVafgFSSyfub',
          ].includes(mintNft)
        ) {
          return false;
        }
        return prisma.nft.upsert({
          where: { mint: mintNft },
          update: {
            mint: mintNft,
            backgroundColor,
            rank: parseInt(rank),
            numberOfNft: parseInt(numberOfNft),
            imageUrl: `https://r2.hsingh.site/${fileName}`,
            name: `Teddies #${parseInt(numberOfNft)}`,
          },
          create: {
            mint: mintNft,
            backgroundColor,
            rank: parseInt(rank),
            numberOfNft: parseInt(numberOfNft),
            imageUrl: `https://r2.hsingh.site/${fileName}`,
            name: `Teddies #${parseInt(numberOfNft)}`,
          },
        });
      })
      .filter((mint: any) => mint !== false);

    try {
      // Execute all upsert operations as a single transaction
      await prisma.$transaction(operations);
      console.log('All NFTs have been successfully upserted.');
    } catch (error) {
      console.error('Error during transaction:', error);
    }
  } catch (error) {
    console.error('Error fetching or processing NFTs:', error);
  }
};

export const fetchAndStoreNfts = async () => {
  try {
    // Fetch data from the API using fetch
    const response = await fetch('https://moonrank.app/mints/teddies');
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const data = await response.json();
    const mints = data.mints;
    console.log(`Fetched ${mints.length} mints from the API`);

    // Iterate over each mint and upsert NFT entries in the database
    for (const mint of mints) {
      await prisma.nft.upsert({
        where: {
          mint: mint.mint,
        },
        update: {
          name: mint.name,
          imageUrl: mint.image,
          rank: mint.rank,
          attributes: {
            rank_explain: mint.rank_explain,
            rarity: mint.rarity,
          },
          updatedAt: new Date(),
        },
        create: {
          mint: mint.mint,
          name: mint.name,
          backgroundColor: '',
          rank: mint.rank,
          imageUrl: mint.image,
          attributes: {
            rank_explain: mint.rank_explain,
            rarity: mint.rarity,
          },
        },
      });
    }
    // const upsertPromises = mints.map((mint: any) => {
    //   return prisma.nft.upsert({
    //     where: {
    //       mint: mint.mint, // Using 'mint' as the unique identifier
    //     },
    //     update: {
    //       name: mint.name,
    //       imageUrl: mint.image,
    //       rank: mint.rank,
    //       attributes: JSON.stringify({
    //         rank_explain: mint.rank_explain,
    //         rarity: mint.rarity,
    //       }),
    //       updatedAt: new Date(),
    //     },
    //     create: {
    //       mint: mint.mint,
    //       name: mint.name,
    //       backgroundColor: '',
    //       rank: mint.rank,
    //       numberOfNft: 1,
    //       imageUrl: mint.image,
    //       attributes: JSON.stringify({
    //         rank_explain: mint.rank_explain,
    //         rarity: mint.rarity,
    //       }),
    //     },
    //   });
    // });

    // await Promise.all(upsertPromises);

    console.log('Successfully updated/created all mints!');
  } catch (error: any) {
    console.error('Error fetching or storing mints:', error.message);
  }
};

export const getUserRank = async (walletAddress: string) => {
  const usersProfiles = await prisma.userProfile.findMany({
    orderBy: { points: 'desc' },
    select: {
      user: {
        select: { walletAddress: true },
      },
    },
  });
  const ranking =
    usersProfiles.findIndex(
      profile => profile.user.walletAddress === walletAddress
    ) + 1;
  return ranking;
};
export const calculateBadges = async (): Promise<void> => {
  const users = await prisma.userProfile.findMany({
    include: { badges: true, ownedNftsMints: true, user: true },
  });

  for (const user of users) {
    await prisma.$transaction(
      async prisma => {
        const badges: ExtendedBadge[] = await prisma.badge.findMany({
          include: {
            conditions: true,
          },
        });

        let totalPoints = 0;
        const tenDayPoints = (await tenDayStreakCriteria(user)) || 0;
        totalPoints += tenDayPoints;

        const qualifiedBadges: {
          badgeId: string;
          points: number;
          conditionsMet: any[];
          rarity: BadgeRarity;
        }[] = [];

        for (const badge of badges) {
          const { points, conditionsMet } = await evaluateBadge(badge, user);

          if (points > 0) {
            qualifiedBadges.push({
              badgeId: badge.id,
              points,
              conditionsMet,
              rarity: badge.rarity as BadgeRarity,
            });
            totalPoints += points;

            // Ensure UserBadge entry is up-to-date
            const userBadge = await prisma.userBadge.upsert({
              where: {
                userProfileId_badgeId: {
                  userProfileId: user.id,
                  badgeId: badge.id,
                },
              },
              update: {},
              create: {
                userProfileId: user.id,
                badgeId: badge.id,
              },
            });

            for (const { conditionId, nftMints } of conditionsMet) {
              await prisma.userBadgeCondition.upsert({
                where: {
                  userBadgeId_conditionId: {
                    userBadgeId: userBadge.id,
                    conditionId,
                  },
                },
                update: { nftMints, totalPoints: points },
                create: {
                  userBadgeId: userBadge.id,
                  conditionId,
                  nftMints,
                  totalPoints: points,
                },
              });
            }
          }
        }
        let rarestBadge: {
          badgeId: string;
          points: number;
          rarity: BadgeRarity;
        } | null = null;
        if (qualifiedBadges.length > 0) {
          rarestBadge = qualifiedBadges.reduce((prev, current) => {
            const prevScore =
              RARITY_SCORE_BADGE[prev.rarity] * 100000000 + prev.points;
            const currentScore =
              RARITY_SCORE_BADGE[current.rarity] * 100000000 + current.points;

            return currentScore > prevScore ? current : prev;
          }, qualifiedBadges[0]);
        }

        await prisma.userProfile.update({
          where: { id: user.id },
          data: {
            points: totalPoints,
            rarestBadgeId: rarestBadge ? rarestBadge.badgeId : null,
          },
        });

        const currentBadgeIds = user.badges.map(b => b.badgeId);
        const qualifiedBadgeIds = qualifiedBadges.map(b => b.badgeId);

        const badgesToRemove = currentBadgeIds.filter(
          id => !qualifiedBadgeIds.includes(id)
        );

        // Remove badges no longer qualified for
        for (const badgeId of badgesToRemove) {
          await prisma.userBadge.delete({
            where: {
              userProfileId_badgeId: { userProfileId: user.id, badgeId },
            },
          });
        }
      },
      {
        timeout: 1000 * 60 * 2,
      }
    );
  }
};

const evaluateBadge = async (
  badge: ExtendedBadge,
  user: ExtendedUser
): Promise<{
  points: number;
  conditionsMet: { conditionId: string; nftMints: string[]; points: number }[];
}> => {
  const criteriaFunctions: any = {
    Owner: ownerBadgeCriteria,
    Stylish: stylishBadgeCriteria,
    'Simple Person': simplePersonCriteria,
    Neverlisted: neverlistedBadgeCriteria,
    'Teddies King': teddiesKingCriteria,
    Worldwide: worldwideCriteria,
    Elite: eliteCriteria,
    CAP: capCriteria,
    'Golden Candy': goldenCandyCriteria,
    'Teddy Star': teddyStarCriteria,
    'Early Bird': earlyBirdCriteria,

    'Top 10': top10Criteria,
    'Top 100': top100Criteria,
    'Top 500': top500Criteria,
    Farmer: farmerCriteria,
    Sweet: sweetCriteria,
    Flora: floraCriteria,
    Smoker: smokerCriteria,
    Exhibitionist: exhibitionistCriteria,
  };

  const functionToCall = await criteriaFunctions[badge.name];
  return functionToCall ? functionToCall(user, badge) : 0;
};
export const customLogger = (
  level: 'error' | 'warn' | 'info' | '',
  ...messages: unknown[]
) => {
  if (process.env.NODE_ENV === 'development') {
    switch (level) {
      case 'error':
        // eslint-disable-next-line no-console
        console.error(...messages);
        break;
      case 'warn':
        // eslint-disable-next-line no-console
        console.warn(...messages);
        break;
      case 'info':
        // eslint-disable-next-line no-console
        console.info(...messages);
        break;
      default:
        // eslint-disable-next-line no-console
        console.log(...messages);
    }
  }
};

export const transformToBoolean = (Input: any): { [key: string]: boolean } => {
  const transformedInput: { [key: string]: boolean } = {};
  for (const key in Input) {
    transformedInput[key] = Input[key] === 'true' || Input[key] === true;
  }
  return transformedInput;
};

export const getWalletTeddiesNFTs = async (
  walletPublicKey: string,
  rpcEndpoint = process.env.RPC_NODE_URL ||
    'https://api.mainnet-beta.solana.com'
) => {
  try {
    // const connection = new web3.Connection(rpcEndpoint);
    // const parsedTokenAccounts = await connection.getParsedTokenAccountsByOwner(
    //   new web3.PublicKey(walletPublicKey),
    //   {
    //     programId: new web3.PublicKey(
    //       'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
    //     ),
    //   }
    // );

    // const nfts = parsedTokenAccounts.value.map(account => {
    //   return account.account.data.parsed.info.mint;
    // });
    const res = await fetch(
      `${process.env.BACKEND_WEB3_URL}/api/wallet/nfts/${walletPublicKey}` ||
        '',
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'api-key': process.env.BACKEND_WEB3_API_KEY || '',
        },
      }
    );
    const json: any = await res.json();
    if (!json || !json.mints || json.mints.length === 0) {
      return [];
    }

    const teddies = await prisma.nft.findMany({
      where: {
        mint: {
          in: json.mints.map(
            (nft: { mintAddress: string; metadata: any }) => nft.mintAddress
          ),
        },
      },
    });

    return teddies;
  } catch (err) {
    console.error('Error retrieving NFTs:', err);
    return [];
  }
};

export const processNftsOfUser = async (nfts: Nft[] | null = null) => {
  let mints = [];
  if (!nfts || nfts.length === 0) {
    mints = (
      await prisma.ownedNftMint.findMany({
        distinct: ['mint'],
      })
    ).map(nft => nft.mint);
  } else {
    mints = nfts.map(nft => nft.mint);
  }

  // console.log(nftMints);
  if (mints.length === 0) {
    return;
  }
  await fetch(`${process.env.BACKEND_WEB3_URL}/api/nft/nftStatus` || '', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.BACKEND_WEB3_API_KEY || '',
    },
    body: JSON.stringify({
      mints: mints,
      webhookUrl:
        `${process.env.BACKEND_URL}/api/nfts/webhook` ||
        'http://localhost:3001/api/nfts/webhook',
    }),
  });
};
