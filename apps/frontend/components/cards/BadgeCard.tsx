'use client';

import { getLoader } from '@/lib/utils';
import Image from 'next/image';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useState } from 'react';

const BadgeCard = ({
  style,
  img,
  name,
  tooltipSide,
  onClick,
  className,
}: {
  style?: any;
  img: string;
  name?: string;
  tooltipSide?: any;
  onClick?: any;
  className?: string;
}) => {
  const loader = getLoader(img);
  return (
    <div
      className={`${className} relative aspect-square rounded-full select-none group transition-all hover:outline hover:outline-2 hover:outline-secondary bg-white`}
      style={style}
      onClick={onClick}
    >
      {img && (
        <TooltipProvider delayDuration={0.2}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Image
                loader={loader}
                src={img}
                width={500}
                height={500}
                alt='Teddies'
                className='w-full h-full object-cover rounded-full group-hover:scale-90 transition-all'
              />
            </TooltipTrigger>
            {name && (
              <TooltipContent side={tooltipSide ? tooltipSide : 'top'}>
                <p className='text-white font-text'>{name}</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
};

export default BadgeCard;
