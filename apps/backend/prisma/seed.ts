import prisma from '../src/lib/db';

async function createBadgesAndConditions() {
  try {
    await prisma.badge.deleteMany({});
    await prisma.condition.deleteMany({});

    const createBadges = !!(await prisma.badge.findMany()).length;
    if (createBadges) {
      console.error('DB is already seeded!');

      process.exit(0);
    }

    await prisma.badge.createMany({
      data: [
        {
          id: '1',
          name: 'Owner',
          description: 'Points for each Teddy owned',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/ownerv2.png',
          rarity: 'Common',
        },
        {
          id: '2',
          name: 'Stylish',
          description: 'Points for each Cosmetic owned',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/stylishv2.png',
          rarity: 'Common',
        },
        {
          id: '3',
          name: 'Simple Person',
          description: 'Points for each Teddy with a maximum of 5 traits owned',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/simplePersonv2.png',
          rarity: 'Epic',
        },
        {
          id: '4',
          name: 'Neverlisted',
          description: 'Points for each teddy that was never listed',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/neverlistedv2.png',
          rarity: 'Rare',
        },
        {
          id: '5',
          name: 'Teddies King',
          description: 'Being the owner of at least 10 Teddies',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/teddieskingv2.png',
          rarity: 'Legendary',
        },
        {
          id: '6',
          name: 'Worldwide',
          description: 'Connect X and share',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/worldwidev2.png',
          rarity: 'Uncommon',
        },
        {
          id: '7',
          name: 'Elite',
          description: 'Points for each Teddy owned for 2 months',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/elitev2.png',
          rarity: 'Epic',
        },
        {
          id: '8',
          name: 'CAP',
          description: 'Points for each Teddy with a hat',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/capv2.png',
          rarity: 'Uncommon',
        },
        {
          id: '9',
          name: 'Golden Candy',
          description: 'Points for each Rare+ Teddy',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/goldencandyv2.png',
          rarity: 'Rare',
        },
        {
          id: '10',
          name: 'Teddy Star',
          description: 'Points for each Epic+ Teddy',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/teddystarv2.png',
          rarity: 'Epic',
        },
        {
          id: '11',
          name: 'Early Bird',
          description: 'Logged into the platform within the first week',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/earlybirdv2.png',
          rarity: 'Common',
        },
        {
          id: '12',
          name: 'Top 10',
          description: 'Placed in the top 10 on the leaderboard',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/top10v2.png',
          rarity: 'Legendary',
        },
        {
          id: '13',
          name: 'Top 100',
          description: 'Placed in the top 100 on the leaderboard',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/top100v2.png',
          rarity: 'Legendary',
        },
        {
          id: '14',
          name: 'Top 500',
          description: 'Placed in the top 500 on the leaderboard',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/top500v2.png',
          rarity: 'Epic',
        },
        {
          id: '15',
          name: 'Farmer',
          description: 'Unlock at least 10 badges',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/farmerv2.png',
          rarity: 'Rare',
        },
        {
          id: '16',
          name: 'Sweet',
          description:
            'Points awarded if your Teddie has "Ice Cream", "Cake" as Head trait or "Candy Suit" as Body trait',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/sweetv2.png',
          rarity: 'Uncommon',
        },
        {
          id: '17',
          name: 'Flora',
          description:
            'Points awarded if your Teddie has "Floral Shirt", "Daisy Overalls", "Leaf" as Body trait or "Nature" as Fur trait',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/florav2.png',
          rarity: 'Rare',
        },
        {
          id: '18',
          name: 'Smoker',
          description:
            'Points awarded if your Teddie has "Cigar", "Pipe" as Mouth trait',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/smokerv2.png',
          rarity: 'Epic',
        },
        {
          id: '19',
          name: 'Exhibitionist',
          description: 'Owning a Teddie with "None" as Body trait',
          imageUrl: 'https://r2.hsingh.site/teddies-badge/exhibitionistv2.png',
          rarity: 'Epic',
        },
      ],
    });

    // Creating multiple Conditions for each badge
    await prisma.condition.createMany({
      data: [
        {
          id: 'c1',
          badgeId: '1',
          description: 'Points for each Teddy owned',
          points: 100,
        },
        {
          id: 'c2',
          badgeId: '2',
          description: 'Points for each Cosmetic owned',
          points: 100,
        },
        {
          id: 'c3',
          badgeId: '3',
          description: 'Points for each Teddy with a maximum of 4 traits owned',
          points: 300,
        },
        {
          id: 'c4',
          badgeId: '4',
          description: 'Points for each teddy that was never listed',
          points: 200,
        },
        {
          id: 'c5',
          badgeId: '5',
          description: 'Being the owner of at least 10 Teddies',
          points: 1000,
        },
        {
          id: 'c6',
          badgeId: '6',
          description: 'Connect X and share your profile',
          points: 300,
        },
        {
          id: 'c7',
          badgeId: '7',
          description: 'Points for each Teddy owned for 2 months',
          points: 500,
        },
        {
          id: 'c8',
          badgeId: '8',
          description: 'Points for each Teddy with a hat',
          points: 100,
        },
        {
          id: 'c9',
          badgeId: '9',
          description: 'Points for each Rare+ Teddy',
          points: 300,
        },
        {
          id: 'c10',
          badgeId: '10',
          description: 'Points for each Epic+ Teddy',
          points: 1000,
        },
        {
          id: 'c11',
          badgeId: '11',
          description: 'Logged into the platform within the first week',
          points: 500,
        },
        {
          id: 'c12',
          badgeId: '12',
          description: 'Placed in the top 10 on the leaderboard',
          points: 1000,
        },
        {
          id: 'c13',
          badgeId: '13',
          description: 'Placed in the top 100 on the leaderboard',
          points: 750,
        },
        {
          id: 'c14',
          badgeId: '14',
          description: 'Placed in the top 500 on the leaderboard',
          points: 500,
        },
        {
          id: 'c15',
          badgeId: '15',
          description: 'Unlock at least 10 badges',
          points: 500,
        },
        {
          id: 'c16',
          badgeId: '16',
          description: 'Your Teddie has "Ice Cream" as Head trait',
          points: 125,
        },
        {
          id: 'c17',
          badgeId: '16',
          description: 'Your Teddie has "Cake" as Head trait',
          points: 125,
        },
        {
          id: 'c18',
          badgeId: '16',
          description: 'Your Teddie has "Candy Suit" as Body trait',
          points: 125,
        },
        {
          id: 'c19',
          badgeId: '17',
          description: 'Your Teddie has "Floral Shirt" as Body trait',
          points: 175,
        },
        {
          id: 'c20',
          badgeId: '17',
          description: 'Your Teddie has "Daisy Overalls" as Body trait',
          points: 175,
        },
        {
          id: 'c21',
          badgeId: '17',
          description: 'Your Teddie has "Leaf" as Body trait',
          points: 175,
        },
        {
          id: 'c22',
          badgeId: '17',
          description: 'Your Teddie has "Nature" as Fur trait',
          points: 175,
        },
        {
          id: 'c23',
          badgeId: '18',
          description: 'Your Teddie has "Cigar" as Mouth trait',
          points: 250,
        },
        {
          id: 'c24',
          badgeId: '18',
          description: 'Your Teddie has "Pipe" as Mouth trait',
          points: 250,
        },
        {
          id: 'c25',
          badgeId: '19',
          description: 'Your Teddie has "None" as Body trait',
          points: 300,
        },
      ],
    });

    console.log('Badges and conditions have been successfully created!');
  } catch (error) {
    console.error('Error creating badges and conditions:', error);
  } finally {
    await prisma.$disconnect();
  }
}
async function createMockNftsUser(wallet: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { walletAddress: wallet },
    });

    if (!user) {
      console.error('User not found!');

      process.exit(0);
    }
    const nfts = await prisma.nft.findMany({
      take: 444,
    });
    const ownedNFts = nfts.map(nft => ({ mint: nft.mint }));
    await prisma.user.update({
      where: {
        walletAddress: wallet,
      },
      data: {
        profile: {
          update: {
            ownedNftsMints: {
              create: ownedNFts,
            },
          },
        },
      },
    });

    console.log('NFTS have been successfully assigned!');
  } catch (error) {
    console.error('Error assignning nfts:', error);
  } finally {
    await prisma.$disconnect();
  }
}
const colors: { [key: string]: string } = {
  Alabaster: '#EDEEE9',
  Pink: '#FBC1FE',
  'Sea Glass': '#A9FED4',
  Aqua: '#D1FBFD',
  Cream: '#F0F1E1',
  'Gentle Breeze': '#EBFDFF',
  Thistle: '#F4DCF4',
  'Pale Pink': '#FADADD',
  'Mint Cream': '#F4FFF9',
  Lavender: '#E5E6FA',
  Marshmallow: '#F0EDE6',
  Vanilla: '#EFE8CD',
};
async function updateBackgroundColorForSpecificAttributes() {
  try {
    const nfts = await prisma.nft.findMany();

    for (const nft of nfts) {
      const attributes =
        typeof nft.attributes === 'string'
          ? JSON.parse(nft.attributes)
          : nft.attributes;
      for (const rank of attributes.rank_explain) {
        if (rank.attribute === 'Background' && colors[rank.value]) {
          await prisma.nft.update({
            where: { id: nft.id },
            data: { backgroundColor: colors[rank.value] },
          });
          console.log(
            `Updated NFT ID ${nft.id} with new background color ${colors[rank.value]}.`
          );
        }
      }
    }

    console.log('Updated all background colors.');
  } catch (error) {
    console.error('Error assignning nfts:', error);
  } finally {
    await prisma.$disconnect();
  }
}
async function main() {
  // await updateBackgroundColorForSpecificAttributes();
  //await createBadgesAndConditions();
  await createMockNftsUser('CPmQ1y1gKbfTpU4DDbsh7oySB2FwQrWMnC9KW1F7KgTQ');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async e => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
