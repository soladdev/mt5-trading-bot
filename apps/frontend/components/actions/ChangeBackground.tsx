'use client';

import Image from 'next/image';
import React, { startTransition } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BackgroundTypes, backgroundTypes } from '@/utils/backgrounds';
import SmallCard from '../cards/SmallCard';
import { Profile, useCollector } from '../providers/CollectorProvider';

const ChangeBackground = () => {
  const { setProfile } = useCollector();

  const handleSelectBackground = (background: BackgroundTypes) => {
    startTransition(() => {
      setProfile((prev: Profile) => ({ ...prev, background }));
    });
  };

  return (
    <div className='relative w-[275px] px-6 py-5'>
      <Image
        src='/elements/changebg-bg.png'
        alt=''
        width={275}
        height={153}
        className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
      />
      <div className='relative z-10'>
        <p className='font-title text-xl mb-1'>Select Background</p>
        <ScrollArea className='w-full'>
          <div className='grid grid-cols-4 gap-2 overflow-y-scroll pointer-events-auto h-[100px] pr-1'>
            {backgroundTypes.map((bg, index) => (
              <SmallCard
                key={index}
                img={`/elements/${bg}-preview.png`}
                onClick={() => handleSelectBackground(bg)}
              />
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default ChangeBackground;
