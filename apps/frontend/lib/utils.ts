import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { jwtDecode } from 'jwt-decode';
import { User } from 'next-auth';
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const storeToken = (token: string) => {
  localStorage.setItem('authToken', token);
};

export const getToken = () => {
  const token = localStorage.getItem('authToken');
  if (!token) return null;

  const decoded = jwtDecode(token);
  const expDate = new Date((decoded.exp || 0) * 1000 - 1000);
  const now = new Date();
  if (now >= expDate) {
    localStorage.removeItem('authToken');
    return null;
  }

  return token;
};

export const removeToken = () => {
  localStorage.removeItem('authToken');
};

export const buildParams = (
  data?: Record<string, any> | null | undefined
): string => {
  if (!data) return '';
  const params = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) => {
    Array.isArray(value)
      ? value.forEach(v => params.append(key, v.toString()))
      : params.append(key, value.toString());
  });
  return params.toString();
};

export const fetcher = async (url: string, token?: string) => {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}${url}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    return null;
  }
  return res.json();
};

export const extractColorFromImageName = (imageName: string): string => {
  if (!imageName) return '#FFFFFF';
  const match = imageName.match(/-teddies-([a-fA-F0-9]{6})/);
  return match ? `#${match[1]}` : '#FFFFFF';
};

export const imageLoader = ({ src, width, quality }: any) => {
  return `https://images.hsingh.site/?url=${src}&w=${width}&output=webp&q=${quality || 75}`;
};
export const getLoader = (src: string = '') =>
  src.startsWith('https://') ? imageLoader : undefined;

export type RarityType =
  | 'Mythic'
  | 'Legendary'
  | 'Epic'
  | 'Rare'
  | 'Uncommon'
  | 'Common';

export const RANK_RANGES: Record<RarityType, { min: number; max: number }> = {
  Mythic: { min: 1, max: 99 },
  Legendary: { min: 99, max: 499 },
  Epic: { min: 500, max: 1499 },
  Rare: { min: 1500, max: 3499 },
  Uncommon: { min: 3500, max: 5998 },
  Common: { min: 5999, max: 9998 },
};

export const getRarityByRank = (rank: number | undefined): RarityType => {
  if (rank === undefined) return 'Common';
  for (const rarity in RANK_RANGES) {
    const { min, max } = RANK_RANGES[rarity as RarityType];
    if (rank >= min && rank <= max) {
      return rarity as RarityType;
    }
  }
  return 'Common';
};

export const handleTwitterShare = async (
  walletAddress: string | undefined,
  user: {
    twitterUsername: string | undefined;
    username: string | undefined;
    rank: number | undefined;
    myAddress: string | null | undefined;
  } | null = null
) => {
  if (typeof window === 'undefined' || !walletAddress) return;

  let text = `Check out this Teddies profile!`;

  if (user && user.myAddress === walletAddress) {
    text = 'Check out my Teddies collector profile!';
  }
  if (user?.username) {
    text += ` - ${user.username}`;
  }
  if (user?.twitterUsername && user.myAddress !== walletAddress) {
    text += ` of @${user.twitterUsername}`;
  }
  const urls = [`${window.location.origin}/collectors/${walletAddress}`];
  const hashtags = 'teddies';
  const imageUrl = `https://r2.hsingh.site/profile/${walletAddress}.png`;
  let fullText = `${text}`;
  if (user && user.twitterUsername) {
    if (user.myAddress === walletAddress) {
      fullText += `\n\nFollow me on Twitter: @${user.twitterUsername}`;
    }
  }

  if (user && user.rank !== undefined) {
    fullText += `\n\nCurrently Ranked: ${user.rank}`;
  }

  fullText += `\n\n${urls.join('\n\n')}\n\n#${hashtags}`;

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(fullText)}`;
  window.open(twitterUrl, '_blank', 'width=600,height=400');
};
interface Teddy {
  mint: string;
  imageUrl: string;
}

/**
 * Retrieves image URLs for teddies that match the mint IDs specified in conditions.
 * @param ownedTeddies Array of Teddy objects that the user owns.
 * @param conditionMints Array of mint IDs from a condition to check against owned teddies.
 * @returns Array of image URLs for matching teddies.
 */
export const getMatchingTeddyImages = (
  ownedTeddies: Teddy[],
  conditionMints: string[]
): string[] => {
  const nftMintsSet = new Set(conditionMints);
  const teddyImages = ownedTeddies.reduce((images, teddy) => {
    if (nftMintsSet.has(teddy.mint)) {
      images.push(teddy.imageUrl);
    }
    return images;
  }, [] as string[]);

  // Clear the set to help with memory management, if it's no longer needed
  nftMintsSet.clear();

  return teddyImages;
};

export const ALL = '#6F6F6F';
export const MYTHIC = '#FF48A0';
export const LEGENDARY = '#FF9246';
export const EPIC = '#CB83D8';
export const RARE = '#65C5D8';
export const UNCOMMON = '#68CC6F';
export const COMMON = '#A4A4A4';

export const getColorByRank = (rank: number | undefined) => {
  if (rank === undefined) return ALL;
  if (rank >= RANK_RANGES.Mythic.min && rank <= RANK_RANGES.Mythic.max) {
    return MYTHIC;
  }
  if (rank >= RANK_RANGES.Legendary.min && rank <= RANK_RANGES.Legendary.max) {
    return LEGENDARY;
  }
  if (rank >= RANK_RANGES.Epic.min && rank <= RANK_RANGES.Epic.max) {
    return EPIC;
  }
  if (rank >= RANK_RANGES.Rare.min && rank <= RANK_RANGES.Rare.max) {
    return RARE;
  }
  if (rank >= RANK_RANGES.Uncommon.min && rank <= RANK_RANGES.Uncommon.max) {
    return UNCOMMON;
  }
  return COMMON;
};

export const getColorByRankName = (rarity: string) => {
  switch (rarity) {
    case 'Mythic':
      return MYTHIC;
    case 'Legendary':
      return LEGENDARY;
    case 'Epic':
      return EPIC;
    case 'Rare':
      return RARE;
    case 'Uncommon':
      return UNCOMMON;
    case 'Common':
      return COMMON;
    default:
      return ALL;
  }
};

/* #FF9246
#CB83D8
#65C5D8
#68CC6F
#717171 */

const BADGEALL = '#FF9246';
const BADGEEPIC = '#CB83D8';
const BADGERARE = '#65C5D8';
const BADGEUNCOMMON = '#68CC6F';
const BADGECOMMON = '#717171';

export const getBadgeColorByRarity = (rarity: string) => {
  switch (rarity) {
    case 'Epic':
      return BADGEEPIC;
    case 'Rare':
      return BADGERARE;
    case 'Uncommon':
      return BADGEUNCOMMON;
    default:
      return BADGECOMMON;
  }
};
