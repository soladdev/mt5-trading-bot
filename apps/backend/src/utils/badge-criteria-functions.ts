import { Badge, Nft, OwnedNftMint, UserProfile } from '@prisma/client';
import { ExtendedBadge, getUserRank } from './methods';
import dayjs from 'dayjs';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { ExtendedUser } from '../services/profile.service';
import { RARITY } from './constants';
dayjs.extend(isSameOrBefore);

interface IConditionsMet {
  conditionId: string;
  nftMints: string[];
  points: number;
}
[];

interface BadgeFunction {
  (
    user: ExtendedUser,
    badge: ExtendedBadge
  ): Promise<{
    points: number;
    conditionsMet: IConditionsMet[];
  }>;
}

export const ownerBadgeCriteria: BadgeFunction = async (user, badge) => {
  const points = user.ownedNftsMints.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: user.ownedNftsMints.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};

export const stylishBadgeCriteria: BadgeFunction = async (user, badge) => {
  return {
    points: 0,
    conditionsMet: [],
  };
};

export const simplePersonCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });
  const nftsWithFilter = nfts.filter((nft: any) => {
    const traits = nft?.attributes?.rank_explain || [];
    const nonEmptyTraits = traits.filter(
      (trait: any) => trait.value !== '' && trait.value !== 'None'
    );
    return nonEmptyTraits.length <= 5;
  });
  if (nftsWithFilter.length === 0) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = nftsWithFilter.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: nftsWithFilter.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};

export const neverlistedBadgeCriteria: BadgeFunction = async (user, badge) => {
  const neverListedTeddies = user.ownedNftsMints.filter(
    (nft: OwnedNftMint) => nft.neverListed === true
  );
  const points = neverListedTeddies.length * badge.conditions[0].points;

  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: neverListedTeddies.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};

export const teddiesKingCriteria: BadgeFunction = async (user, badge) => {
  if (user.ownedNftsMints.length < 10) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: user.ownedNftsMints.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};

export const worldwideCriteria: BadgeFunction = async (user, badge) => {
  if (!user.twitterUsername && !user.twitterId) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const eliteCriteria: BadgeFunction = async (user, badge) => {
  const twoMonthNfts = user.ownedNftsMints.filter((nft: OwnedNftMint) => {
    if (!nft.streak) {
      return false;
    }
    const streakDate = dayjs(nft.streak);
    if (!streakDate.isValid()) {
      return false;
    }
    return dayjs().diff(streakDate, 'month') >= 2;
  });

  const points = twoMonthNfts.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: twoMonthNfts.map((nft: OwnedNftMint) => nft.mint),
        points: points,
      },
    ],
  };
};
export const tenDayStreakCriteria = async (
  user: ExtendedUser
): Promise<number> => {
  const totalPoints = user.ownedNftsMints.reduce((total, nft: OwnedNftMint) => {
    if (!nft.streak) {
      return total;
    }
    const streakDate = dayjs(nft.streak);
    if (!streakDate.isValid()) {
      return total;
    }
    const daysStreak = dayjs().diff(streakDate, 'day');
    return total + Math.floor(daysStreak / 10) * 100;
  }, 0);

  return totalPoints;
};

export const capCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });

  const validHeadTraits = [
    'Viking Helmet',
    'Crown',
    'Jester',
    'Mushroom',
    'Pirate',
    'Wizard Hat',
    'Cowboy Hat',
    'Green Baseball Hat',
    'Green Beanie',
    'Orange Beanie',
    'Blue Beanie',
    'Pepe',
    'Gold Fedora',
    'Yellow bucket Hat',
    'Pork Pie',
    'Flatcap',
    'Graduation Cap',
    'Panama Hat',
    'Cap',
    'Fedora',
    'Sunny Bucket Hat',
    'Party Hat',
  ];

  const filteredNFTs = nfts
    .filter((nft: any) => {
      const rankExplain = nft.attributes?.rank_explain ?? [];
      return rankExplain.some(
        (trait: any) =>
          trait.attribute === 'Head' && validHeadTraits.includes(trait.value)
      );
    })
    .map((nft: any) => nft.mint);

  const points = filteredNFTs.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: filteredNFTs,
        points: points,
      },
    ],
  };
};

export const goldenCandyCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
      rank: {
        lte: RARITY.rare,
      },
    },
  });
  if (nfts.length === 0) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = nfts.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: nfts.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};
export const teddyStarCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
      rank: {
        lte: RARITY.epic,
      },
    },
  });
  if (nfts.length === 0) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = nfts.length * badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: nfts.map((nft: any) => nft.mint),
        points: points,
      },
    ],
  };
};
export const earlyBirdCriteria: BadgeFunction = async (user, badge) => {
  const targetDate = dayjs('2024-06-04');
  const userLoggedDate = dayjs(user.createdAt);

  if (!userLoggedDate.isSameOrBefore(targetDate)) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const top10Criteria: BadgeFunction = async (user, badge) => {
  const rank = await getUserRank(user.user?.walletAddress || '');
  if (rank > 10) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const top100Criteria: BadgeFunction = async (user, badge) => {
  const rank = await getUserRank(user.user?.walletAddress || '');
  if (rank > 100) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const top500Criteria: BadgeFunction = async (user, badge) => {
  const rank = await getUserRank(user.user?.walletAddress || '');
  if (rank > 500) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const farmerCriteria: BadgeFunction = async (user, badge) => {
  if (!user.badges || user.badges.length < 10) {
    return {
      points: 0,
      conditionsMet: [],
    };
  }
  const points = badge.conditions[0].points;
  return {
    points: points,
    conditionsMet: [
      {
        conditionId: badge.conditions[0].id,
        nftMints: [],
        points: points,
      },
    ],
  };
};

export const sweetCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });

  let points = 0;
  const conditionsMet: IConditionsMet[] = [];

  const conditionCheck = [
    {
      id: badge.conditions[0].id,
      attribute: 'Head',
      value: 'Ice Cream',
      points: badge.conditions[0].points,
    },
    {
      id: badge.conditions[1].id,
      attribute: 'Head',
      value: 'Cake',
      points: badge.conditions[1].points,
    },
    {
      id: badge.conditions[2].id,
      attribute: 'Body',
      value: 'Candy Suit',
      points: badge.conditions[2].points,
    },
  ];

  conditionCheck.forEach(condition => {
    const filteredNFTs = nfts.filter((nft: any) => {
      const traits = nft.attributes?.rank_explain || [];
      return traits.some(
        (trait: any) =>
          trait.attribute === condition.attribute &&
          (trait.value as string).includes(condition.value)
      );
    });

    if (filteredNFTs.length > 0) {
      points += filteredNFTs.length * condition.points;
      conditionsMet.push({
        conditionId: condition.id,
        nftMints: filteredNFTs.map((nft: any) => nft.mint),
        points: filteredNFTs.length * condition.points,
      });
    }
  });

  return {
    points: points,
    conditionsMet: conditionsMet,
  };
};

export const floraCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });

  let points = 0;
  const conditionsMet: IConditionsMet[] = [];

  const conditionCheck = [
    {
      id: badge.conditions[0].id,
      attribute: 'Body',
      value: 'Floral Shirt',
      points: badge.conditions[0].points,
    },
    {
      id: badge.conditions[1].id,
      attribute: 'Body',
      value: 'Daisy Overalls',
      points: badge.conditions[1].points,
    },
    {
      id: badge.conditions[2].id,
      attribute: 'Body',
      value: 'Leaf',
      points: badge.conditions[2].points,
    },
    {
      id: badge.conditions[3].id,
      attribute: 'Fur',
      value: 'Nature',
      points: badge.conditions[3].points,
    },
  ];

  conditionCheck.forEach(condition => {
    const filteredNFTs = nfts.filter((nft: any) => {
      const traits = nft.attributes?.rank_explain || [];
      return traits.some(
        (trait: any) =>
          trait.attribute === condition.attribute &&
          (trait.value as string).includes(condition.value)
      );
    });

    if (filteredNFTs.length > 0) {
      points += filteredNFTs.length * condition.points;
      conditionsMet.push({
        conditionId: condition.id,
        nftMints: filteredNFTs.map((nft: any) => nft.mint),
        points: filteredNFTs.length * condition.points,
      });
    }
  });

  return {
    points: points,
    conditionsMet: conditionsMet,
  };
};

export const smokerCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });

  let points = 0;
  const conditionsMet: IConditionsMet[] = [];

  const conditionCheck = [
    {
      id: badge.conditions[0].id,
      attribute: 'Mouth',
      value: 'Cigar',
      points: badge.conditions[0].points,
    },
    {
      id: badge.conditions[1].id,
      attribute: 'Mouth',
      value: 'Pipe',
      points: badge.conditions[1].points,
    },
  ];

  conditionCheck.forEach(condition => {
    const filteredNFTs = nfts.filter((nft: any) => {
      const traits = nft.attributes?.rank_explain || [];
      return traits.some(
        (trait: any) =>
          trait.attribute === condition.attribute &&
          (trait.value as string).includes(condition.value)
      );
    });

    if (filteredNFTs.length > 0) {
      points += filteredNFTs.length * condition.points;
      conditionsMet.push({
        conditionId: condition.id,
        nftMints: filteredNFTs.map((nft: any) => nft.mint),
        points: filteredNFTs.length * condition.points,
      });
    }
  });

  return {
    points: points,
    conditionsMet: conditionsMet,
  };
};

export const exhibitionistCriteria: BadgeFunction = async (user, badge) => {
  const nfts = await prisma.nft.findMany({
    where: {
      mint: {
        in: user.ownedNftsMints.map(nft => nft.mint),
      },
    },
  });

  let points = 0;
  const conditionsMet: IConditionsMet[] = [];

  const conditionCheck = [
    {
      id: badge.conditions[0].id,
      attribute: 'Body',
      value: 'None',
      points: badge.conditions[0].points,
    },
  ];

  conditionCheck.forEach(condition => {
    const filteredNFTs = nfts.filter((nft: any) => {
      const traits = nft.attributes?.rank_explain || [];
      return traits.some(
        (trait: any) =>
          trait.attribute === condition.attribute &&
          (trait.value as string).includes(condition.value)
      );
    });

    if (filteredNFTs.length > 0) {
      points += filteredNFTs.length * condition.points;
      conditionsMet.push({
        conditionId: condition.id,
        nftMints: filteredNFTs.map((nft: any) => nft.mint),
        points: filteredNFTs.length * condition.points,
      });
    }
  });

  return {
    points: points,
    conditionsMet: conditionsMet,
  };
};
