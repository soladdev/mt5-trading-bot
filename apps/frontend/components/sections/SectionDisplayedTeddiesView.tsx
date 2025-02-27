'use client';
import { useState, useEffect, useRef } from 'react';
import OwnedTeddyViewCard from '../cards/OwnedTeddyViewCard';
import { useCollector } from '../providers/CollectorProvider';
import Loader from '../Loader';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';

const SectionDisplayedTeddiesView = ({ onClick }: { onClick: any }) => {
  const { ownedTeddies } = useCollector();
  const {
    displayedItems: displayedTeddies,
    hasMore,
    loadingRef,
  } = useInfiniteScroll(ownedTeddies, {
    itemsPerBatch: 20,
    loadingDelay: 500,
  });

  return (
    <div
      data-lenis-prevent
      className='relative mt-4 flex flex-wrap justify-center gap-4 content-start px-16 py-8 bg-white h-full flex-1 w-fit rounded-t-3xl outline outline-8 outline-clear max-w-[900px] xl:max-w-[1000px] overflow-y-auto max-h-[490px]'
    >
      {displayedTeddies.map((teddy, index) => (
        <OwnedTeddyViewCard
          key={index}
          teddy={teddy}
          onClick={() => onClick(teddy)}
        />
      ))}
      {hasMore && (
        <div ref={loadingRef}>
          <Loader className='text-secondary w-8' />
        </div>
      )}
    </div>
  );
};

export default SectionDisplayedTeddiesView;
