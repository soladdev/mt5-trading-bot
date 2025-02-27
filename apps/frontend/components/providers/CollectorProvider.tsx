'use client';

import useBatchedSave from '@/hooks/useBatchedSave';
import { buildParams, fetcher } from '@/lib/utils';
import { BackgroundTypes } from '@/utils/backgrounds';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import {
  createContext,
  ReactNode,
  startTransition,
  useContext,
  useEffect,
  useState,
} from 'react';

export type Profile = {
  username: string;
  twitterUsername: string;
  points: number;
  diplayedNftsMints: string[];
  color: string;
  rarestBadge: any;
  background: BackgroundTypes;
  rank: number;
};

const initialProfile: Profile = {
  username: '',
  twitterUsername: '',
  points: 0,
  diplayedNftsMints: [],
  color: '#FCF3DE',
  rarestBadge: {},
  background: 'circle',
  rank: 0,
};

type CollectorContextType = {
  profile: Profile;
  setProfile: (type: any) => void;
  ownedTeddies: TeddyType[];
  setOwnedTeddies?: (teddies: TeddyType[]) => void;
  ownedBadges: UserBadge[];
  setOwnedBadges?: (badges: UserBadge[]) => void;
};

export type TeddyType = {
  id: string;
  imageUrl: string;
  numberOfNft: number;
  attributes: {
    rarity: number;
    rank_explain: any[];
  };
  rank: number;
  mint: string;
  streak: string;
  neverlisted: boolean;
};

type Badge = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
  rarity: string;
  conditions: Condition[];
};

type Condition = {
  id: string;
  badgeId: string;
  description: string;
  points: number;
  createdAt: string;
  updatedAt: string;
  nftMints?: string[];
  totalPoints?: number;
  met?: boolean;
};

export type ConditionMet = {
  id: string;
  userBadgeId: string;
  conditionId: string;
  nftMints: string[];
  totalPoints: number;
  createdAt: string;
  updatedAt: string;
  condition: Condition;
};

export type UserBadge = {
  id: string;
  userProfileId: string;
  badgeId: string;
  createdAt: string;
  updatedAt: string;
  badge: Badge;
  conditionsMet: ConditionMet[];
  userCount: number;
  status: 'locked' | 'unlocked';
};

const CollectorContext = createContext<CollectorContextType>({
  profile: initialProfile,
  setProfile: () => {},
  ownedTeddies: [],
  setOwnedTeddies: () => {},
  ownedBadges: [],
  setOwnedBadges: () => {},
});

export const useCollector = () => useContext(CollectorContext);

const CollectorProvider = ({
  children,
  propOwnedBadges,
  propProfile,
  propOwnedNfts,
}: {
  children: ReactNode;
  propOwnedBadges: UserBadge[];
  propProfile: Profile;
  propOwnedNfts: TeddyType[];
}) => {
  const session = useSession();
  const wallet = useWallet();
  const params = useParams();
  const { queueChanges } = useBatchedSave(session.data?.user.token || '');
  const [profile, setProfile] = useState<Profile>(
    propProfile || initialProfile
  );
  const ownedTeddies: TeddyType[] = propOwnedNfts || [];

  const ownedBadges: UserBadge[] = propOwnedBadges || [];

  useEffect(() => {
    if (profile.diplayedNftsMints.length === 0 && ownedTeddies.length > 0) {
      startTransition(() => {
        setProfile(prev => ({
          ...prev,
          diplayedNftsMints: ownedTeddies.slice(0, 5).map(i => i.imageUrl),
        }));
      });
    }
  }, [ownedTeddies, profile.diplayedNftsMints]);

  useEffect(() => {
    if (
      !wallet.connected ||
      session.status === 'unauthenticated' ||
      params.wallet !== session.data?.user?.walletAddress
    ) {
      return;
    }
    queueChanges({
      background: profile.background,
      color: profile.color,
      diplayedNftsMints: profile.diplayedNftsMints,
    });
  }, [profile.background, profile.color, profile.diplayedNftsMints]);

  // useEffect(() => {
  //   const walletAddress = params.wallet;
  //   if (!walletAddress) return;

  //   const cacheKey = `profileData-${walletAddress}`;
  //   const cachedData = localStorage.getItem(cacheKey);

  //   if (cachedData) {
  //     const data = JSON.parse(cachedData);
  //     startTransition(() => {
  //       setProfile(prev => ({
  //         ...prev,
  //         background: data.background,
  //         color: data.color,
  //         diplayedNftsMints: data.nfts,
  //       }));
  //       setOwnedTeddies(data.ownedTeddies || []);
  //       setOwnedBadges(data.ownedBadges || []);
  //     });
  //   }

  //   async function fetchData() {
  //     try {
  //       const [profileResponse, nftsResponse, badgesResponse] =
  //         await Promise.all([
  //           fetcher(`/api/profiles/${walletAddress}`),
  //           fetcher(
  //             `/api/nfts?${buildParams({
  //               walletAddress: walletAddress,
  //               'select[id]': true,
  //               'select[imageUrl]': true,
  //               'select[numberOfNft]': true,
  //               'select[attributes]': true,
  //               'select[rank]': true,
  //               'select[mint]': true,
  //               pageSize: 1000,
  //             })}`
  //           ),
  //           fetcher(
  //             `/api/badges/${walletAddress}?${buildParams({
  //               allWithStatus: 1,
  //             })}`
  //           ),
  //         ]);

  //       const mappedBadges = processBadges(badgesResponse);

  //       startTransition(() => {
  //         setProfile(profileResponse);
  //         setOwnedTeddies(nftsResponse.documents || []);
  //         setOwnedBadges(mappedBadges || []);
  //       });

  //       const dataToCache = {
  //         background: profileResponse.background,
  //         color: profileResponse.color,
  //         nfts: profileResponse.diplayedNftsMints || [],
  //         ownedTeddies: nftsResponse.documents || [],
  //         ownedBadges: mappedBadges || [],
  //       };
  //       localStorage.setItem(cacheKey, JSON.stringify(dataToCache));
  //     } catch (error) {
  //       console.error('Error fetching data:', error);
  //     }
  //   }

  //   fetchData();
  // }, [
  //   wallet.connected,
  //   session.status,
  //   session.data?.user?.walletAddress,
  //   params?.wallet,
  // ]);

  return (
    <CollectorContext.Provider
      value={{
        profile,
        setProfile,
        ownedTeddies,
        // setOwnedTeddies,
        ownedBadges,
        // setOwnedBadges,
      }}
    >
      {children}
    </CollectorContext.Provider>
  );
};

export default CollectorProvider;
