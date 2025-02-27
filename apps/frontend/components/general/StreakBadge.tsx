'use client';

import React from 'react';
import Image from 'next/image';
import dayjs from 'dayjs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export default function StreakBadge({
  className,
  streak,
}: {
  className: string;
  streak: number;
}) {
  const daysFromStreak = () => {
    // console.log(streak);
    // console.log(dayjs(streak));
    // console.log(dayjs().diff(dayjs(streak), 'day'));
  };
  daysFromStreak();
  return (
    <div
      className={`${className} aspect-square rounded-full select-none group hover:outline hover:outline-2 hover:outline-secondary bg-white`}
    >
      <TooltipProvider delayDuration={0.2}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className='relative w-full h-full group-hover:scale-90 transition-all'>
              <Image
                src={
                  streak <= 30
                    ? '/img/streak30.svg'
                    : streak <= 90
                      ? '/img/streak90.svg'
                      : '/img/streak365.svg'
                }
                width={30}
                height={30}
                alt='Streak'
                className='w-full h-full object-cover rounded-full pointer-events-none'
              />
              <div className='w-full h-full absolute top-0 left-0 text-center flex items-center justify-center'>
                <h1
                  className='font-title  text-clear uppercase leading-none overflow-visible'
                  style={{
                    textShadow: `
              -1px -1px 0 #333,  
               1px -1px 0 #333,
              -1px  1px 0 #333,
               1px  1px 0 #333
            `,
                  }}
                >
                  {streak}
                </h1>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p className='text-white font-text'>Holding for {streak} days</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
