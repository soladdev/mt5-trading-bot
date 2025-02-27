'use client';

import RankingRow from './RankingRow';
import gsap from 'gsap';
import { useEffect, useRef } from 'react';

export interface SingleUserRank {
  id: string;
  twitterUsername: string;
  walletAddress: string;
  points: number;
  username: string;
  rarestBadge: {
    imageUrl: string;
    name: string;
    rarity: string;
  };
  ownedNftsMints: number;
  diplayedNftsMints: string[];
  color: string;
  user: { walletAddress: string };
  rank: number;
}

const RankingTable = ({ ranking }: { ranking: SingleUserRank[] }) => {
  const rankingRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (rankingRef.current) {
      gsap.killTweensOf(rankingRef.current.children);
      gsap.fromTo(
        rankingRef.current.children,
        { opacity: 0, scale: 0.9 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          stagger: 0.07,
          ease: 'power2.out',
        }
      );
    }
  }, [ranking]);

  const getBackgroundColor = (index: number): string => {
    switch (index) {
      case 0:
        return '#FAEE7F'; // First
      case 1:
        return '#7BD5EE'; // Second
      case 2:
        return '#E69999'; // Third
      default:
        return index % 2 === 0 ? '#FEE8A5' : '#FDF0CD'; // Alternated
    }
  };

  return (
    <div
      ref={rankingRef}
      id='ranking-table'
      className='w-full flex flex-col items-center mb-48'
    >
      {ranking.map((item, index) => (
        <RankingRow
          key={index}
          wallet={item.user?.walletAddress}
          rank={`#${item.rank}`}
          background={getBackgroundColor(index)}
          badge={item.rarestBadge || '/img/badge1.png'}
          img={item.diplayedNftsMints[0] || '/img/badge1.png'}
          name={item.username}
          nftOwned={item.ownedNftsMints}
          rankPoints={item.points}
          twitterLink={
            item.twitterUsername
              ? `https://twitter.com/${item.twitterUsername}`
              : ''
          }
          animation={`0.3s ease ${index * 0.07}s 1 normal forwards running fadeIn`}
        />
      ))}
    </div>
  );
};

export default RankingTable;
