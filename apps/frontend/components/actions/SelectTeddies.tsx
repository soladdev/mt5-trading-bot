'use client';

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import SmallCard from '../cards/SmallCard';
import { Profile, useCollector } from '../providers/CollectorProvider';
import { extractColorFromImageName } from '@/lib/utils';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import Loader from '../Loader';

const SelectTeddies = ({
  toggleSelectTeddies,
  setToggleSelectTeddies,
}: {
  toggleSelectTeddies: boolean;
  setToggleSelectTeddies: any;
}) => {
  const {
    ownedTeddies,
    profile: { diplayedNftsMints },
    setProfile,
  } = useCollector();

  const prioritizedTeddies = useMemo(
    () => [
      ...ownedTeddies.filter(teddy =>
        diplayedNftsMints.includes(teddy.imageUrl)
      ),
      ...ownedTeddies.filter(
        teddy => !diplayedNftsMints.includes(teddy.imageUrl)
      ),
    ],
    [ownedTeddies, diplayedNftsMints]
  );

  const {
    displayedItems: displayedTeddies,
    hasMore,
    loadingRef,
  } = useInfiniteScroll(prioritizedTeddies, {
    itemsPerBatch: 20,
    loadingDelay: 250,
  });

  const containerRef = useRef<HTMLDivElement>(null);

  const toggleTeddy = useCallback(
    (teddy: string) => {
      startTransition(() => {
        setProfile((prev: Profile) => {
          const isIncluded = prev.diplayedNftsMints.includes(teddy);

          if (isIncluded) {
            if (prev.diplayedNftsMints.length > 1) {
              const newDisplayedNftsMints = prev.diplayedNftsMints.filter(
                item => item !== teddy
              );
              return {
                ...prev,
                diplayedNftsMints: newDisplayedNftsMints,
              };
            }
          } else {
            if (prev.diplayedNftsMints.length < 5) {
              const newDisplayedNftsMints = [...prev.diplayedNftsMints, teddy];
              return {
                ...prev,
                diplayedNftsMints: newDisplayedNftsMints,
              };
            }
          }
          return prev;
        });
      });
    },
    [setProfile]
  );

  const handleClickOutside = useCallback(
    (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setToggleSelectTeddies(false);
      }
    },
    [setToggleSelectTeddies]
  );

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  return (
    <div
      className='bg-white border-2 border-primary rounded-3xl px-5 py-4 shrink-0 max-h-[250px] overflow-y-scroll w-[350px]'
      data-lenis-prevent
      ref={containerRef}
    >
      <div className='grid grid-cols-5 gap-1 '>
        {displayedTeddies.map((item, index) => (
          <SmallCard
            key={index}
            img={item.imageUrl}
            imgBackground={extractColorFromImageName(item.imageUrl)}
            checked={diplayedNftsMints.includes(item.imageUrl)}
            onClick={() => toggleTeddy(item.imageUrl)}
          />
        ))}
      </div>
      {hasMore && (
        <div ref={loadingRef} className='flex justify-center'>
          <Loader className='text-secondary w-8' />
        </div>
      )}
    </div>
  );
};

export default SelectTeddies;
