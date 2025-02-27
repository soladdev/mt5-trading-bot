export class BadgeService {
  constructor() {}

  getBadges = async (
    walletAddress: string,
    allWithStatus: string | undefined
  ) => {
    const badges = await prisma.badge.findMany({
      include: {
        conditions: true,
        _count: {
          select: {
            UserBadge: true,
          },
        },
      },
    });

    const badgesWithUserCount = badges.map(badge => ({
      ...badge,
      userCount: badge._count.UserBadge,
    }));

    if (!walletAddress) {
      return badgesWithUserCount;
    }

    const user = await prisma.user.findUnique({
      where: {
        walletAddress,
      },
      include: {
        profile: {
          include: {
            badges: {
              include: {
                badge: {
                  include: {
                    conditions: true,
                  },
                },
                conditionsMet: {
                  include: {
                    condition: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user?.profile?.badges) {
      return badgesWithUserCount;
    }

    const userBadges = user.profile.badges.map(userBadge => {
      const badge = badgesWithUserCount.find(b => b.id === userBadge.badge.id);
      return {
        ...userBadge,
        userCount: badge?.userCount || 0,
      };
    });

    if (allWithStatus === '1') {
      const allBadgesWithStatus = badgesWithUserCount.map(badge => {
        const userBadge = userBadges.find(ub => ub.badgeId === badge.id);
        return {
          ...userBadge,
          badge: {
            ...badge,
            conditions: badge.conditions,
          },
          userCount: badge.userCount,
          status: userBadge ? 'unlocked' : 'locked',
        };
      });
      return allBadgesWithStatus;
    }

    return userBadges;
  };
}
