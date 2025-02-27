import CollectorProvider, {
  ConditionMet,
  UserBadge,
} from '@/components/providers/CollectorProvider';
import WalletPageComponent from './WalletPageComponent';
import { buildParams, fetcher } from '@/lib/utils';
import { redirect } from 'next/navigation';

export const revalidate = 0;

const processBadges = (badgesResponse: UserBadge[]) => {
  // Create a map of conditions met for quick lookup
  let conditionsMetMap: any = {};

  badgesResponse.forEach(badge => {
    badge.conditionsMet?.forEach((conditionMet: ConditionMet) => {
      const key: string = `${badge.badgeId}-${conditionMet.conditionId}`;
      conditionsMetMap[key] = conditionMet;
    });
  });

  // Map the badges to include condition details from the map
  const mappedBadges = badgesResponse.map(badge => ({
    ...badge,
    badge: {
      ...badge.badge,
      imageUrl: badge.badge.imageUrl || '/img/badge1.png',
      conditions: badge.badge.conditions.map(condition => {
        const key = `${badge.badgeId}-${condition.id}`;
        const conditionMet = conditionsMetMap[key];
        return {
          ...condition,
          totalPoints: conditionMet ? conditionMet.totalPoints : 0,
          nftMints: conditionMet ? conditionMet.nftMints : [],
          met: !!conditionMet, // Indicates whether the condition was met
        };
      }),
    },
  }));

  // Clean up the map to free memory
  conditionsMetMap = null;

  return mappedBadges;
};
export default async function Wallet({
  params,
}: {
  params: { wallet: string };
}) {
  const [profileResponse, nftsResponse, badgesResponse] = await Promise.all([
    fetcher(`/api/profiles/${params.wallet}`),
    fetcher(
      `/api/nfts?${buildParams({
        walletAddress: params.wallet,
        'select[id]': true,
        'select[imageUrl]': true,
        'select[numberOfNft]': true,
        'select[attributes]': true,
        'select[rank]': true,
        'select[mint]': true,
        pageSize: 1000,
      })}`
    ),
    fetcher(
      `/api/badges/${params.wallet}?${buildParams({
        allWithStatus: 1,
      })}`
    ),
  ]);
  if (!profileResponse) {
    redirect('/404');
  }
  const mappedBadges = processBadges(badgesResponse);

  return (
    <CollectorProvider
      propOwnedBadges={mappedBadges}
      propProfile={profileResponse}
      propOwnedNfts={nftsResponse.documents || []}
    >
      <WalletPageComponent />
    </CollectorProvider>
  );
}
