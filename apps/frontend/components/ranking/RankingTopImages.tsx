'use client';

import Image from 'next/image';
import React from 'react';

const RankingTopImages = (topUsers: any) => {
  return (
    <div
      id='top-images'
      className='relative flex items-end'
      style={{
        animation:
          '0.6s cubic-bezier(0.165, 0.84, 0.44, 1) 0.2s 1 normal forwards running fade-in-up',
        opacity: 0,
      }}
    >
      <div className='relative flex flex-col -mr-10 translate-y-4'>
        <div className='flex items-center justify-center gap-1 absolute left-0 right-0 mx-auto -top-6 z-10'>
          <Image
            src='/elements/medal-three.svg'
            alt=''
            width={28}
            height={38}
            className='pointer-events-none'
          />
          <p className='font-title mt-1 select-none max-w-[100px] truncate'>
            {topUsers?.topUsers[2]?.username}
          </p>
        </div>
        <Image
          src={topUsers?.topUsers[2]?.diplayedNftsMints[0]}
          alt={topUsers?.topUsers[2]?.username}
          width={160}
          height={160}
          className='pointer-events-none origin-center'
          style={{ transform: 'rotate(-12deg) translateX(0px)' }}
        />
      </div>

      <div className='relative flex flex-col'>
        <div className='flex items-center justify-center gap-1 absolute left-0 right-0 mx-auto -top-6'>
          <Image
            src='/elements/medal-one.svg'
            alt=''
            width={28}
            height={38}
            className='pointer-events-none'
          />
          <p className='font-title mt-1 select-none max-w-[100px] truncate'>
            {topUsers?.topUsers[0]?.username}
          </p>
        </div>
        <Image
          src={topUsers?.topUsers[0]?.diplayedNftsMints[0]}
          alt={topUsers?.topUsers[0]?.username}
          width={220}
          height={220}
          className='pointer-events-none'
        />
      </div>

      <div className='relative flex flex-col -ml-12 translate-y-4'>
        <div className='flex items-center justify-center gap-1 absolute left-0 right-0 mx-auto -top-6 z-10'>
          <Image
            src='/elements/medal-two.svg'
            alt=''
            width={28}
            height={38}
            className='pointer-events-none'
          />
          <p className='font-title mt-1 select-none max-w-[100px] truncate'>
            {topUsers?.topUsers[1]?.username}
          </p>
        </div>
        <Image
          src={topUsers?.topUsers[1]?.diplayedNftsMints[0]}
          alt={topUsers?.topUsers[1]?.username}
          width={190}
          height={190}
          className='pointer-events-none origin-center'
          style={{ transform: 'scale(-1, 1) rotate(-12deg) translateX(-20px)' }}
        />
      </div>
      <p className='font-title opacity-80 select-none'>TOP 100</p>
    </div>
  );
};

export default RankingTopImages;
