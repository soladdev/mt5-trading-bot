'use client';

import React, { useCallback, useRef, useState, useMemo } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { BadgeInfo } from 'lucide-react';
import Image from 'next/image';
import AddTeddiesSmallCard from '../cards/AddTeddiesSmallCard';
import SmallCard from '../cards/SmallCard';
import { useCollector } from '../providers/CollectorProvider';
import SelectTeddies from './SelectTeddies';
import { extractColorFromImageName } from '@/lib/utils';

const ChangeTeddies = () => {
  const [toggleSelectTeddies, setToggleSelectTeddies] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const {
    profile: { diplayedNftsMints },
  } = useCollector();

  const slots = useMemo(() => {
    const initialSlots: (string | null)[] = [null, null, null, null, null];
    const slotsOrder = [4, 2, 0, 1, 3];

    diplayedNftsMints.forEach((teddy, index) => {
      const correctPosition = slotsOrder.findIndex(pos => pos === index);
      if (correctPosition !== -1 && correctPosition < initialSlots.length) {
        initialSlots[correctPosition] = teddy;
      }
    });

    return initialSlots;
  }, [diplayedNftsMints]);

  const handleToggleSelectTeddies = useCallback((event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    setToggleSelectTeddies(prev => !prev);
  }, []);

  return (
    <div className='relative w-[301px] px-6 py-5'>
      <Image
        src='/elements/changeteddies-bg.png'
        alt=''
        width={301}
        height={163}
        className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
      />
      <div className='relative z-10'>
        <div className='flex items-center gap-2 mb-5'>
          <p className='font-title text-xl'>Select Teddies</p>
          <TooltipProvider delayDuration={0.2}>
            <Tooltip>
              <TooltipTrigger asChild>
                <BadgeInfo
                  size={20}
                  className={`${toggleSelectTeddies ? 'pointer-events-none' : 'pointer-events-auto'} text-secondary cursor-pointer`}
                  onClick={handleToggleSelectTeddies}
                />
              </TooltipTrigger>
              <TooltipContent>
                <p className='text-white'>Select your Teddies</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div
          className={`${toggleSelectTeddies ? 'pointer-events-none' : 'pointer-events-auto'} grid grid-cols-5 gap-1 h-[60px]`}
          ref={gridRef}
        >
          {slots.map((item, index) =>
            item ? (
              <SmallCard
                key={index}
                img={item}
                imgBackground={extractColorFromImageName(item)}
                className={`${toggleSelectTeddies ? 'pointer-events-none' : 'pointer-events-auto'} hover:-translate-y-1 transition-transform draggable`}
                onClick={handleToggleSelectTeddies}
              />
            ) : (
              <AddTeddiesSmallCard
                key={index}
                onClick={handleToggleSelectTeddies}
                className={`${toggleSelectTeddies ? 'pointer-events-none' : 'pointer-events-auto'}`}
              />
            )
          )}
        </div>
      </div>
      <div
        className={`${
          toggleSelectTeddies
            ? 'bottom-[105%] opacity-100 pointer-events-auto scale-100'
            : 'bottom-0 opacity-0 pointer-events-none scale-75'
        } absolute left-0 right-0 mx-auto flex center z-0 transition-all duration-300`}
      >
        <SelectTeddies
          setToggleSelectTeddies={setToggleSelectTeddies}
          toggleSelectTeddies={toggleSelectTeddies}
        />
      </div>
    </div>
  );
};

export default React.memo(ChangeTeddies);
