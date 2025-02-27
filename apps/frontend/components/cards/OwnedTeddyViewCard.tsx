'use client';

import { extractColorFromImageName, getLoader } from '@/lib/utils';
import Image from 'next/image';
import { useState } from 'react';

const OwnedTeddyViewCard = ({
  teddy,
  onClick,
}: {
  teddy: any;
  onClick: any;
}) => {
  const loader = getLoader(teddy.imageUrl);

  const [isLoading, setIsLoading] = useState(true);

  const handleImageLoaded = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
  };

  return (
    <div
      onClick={onClick}
      className='w-40 h-40 aspect-square rounded-xl hover:rounded-3xl relative group cursor-pointer overflow-hidden custom-transition !duration-200'
      style={{ background: extractColorFromImageName(teddy.imageUrl) }}
    >
      {isLoading && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <Image
            src='/img/placeholder.webp'
            alt='Loading...'
            width={160}
            height={160}
            className='object-cover object-center animation-pulse-opacity'
          />
        </div>
      )}
      <Image
        src={teddy.imageUrl}
        alt='Teddies'
        loader={loader}
        width={160}
        height={160}
        className={`w-full h-full object-cover object-bottom group-hover:scale-110 origin-center custom-transition !duration-500 pointer-events-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        onLoad={handleImageLoaded}
        onError={handleImageError}
        priority={false}
      />
      {/* <Image
        loader={loader}
        src={teddy}
        alt='Teddies'
        width={160}
        height={160}
        className='absolute top-0 left-0 right-0 bottom-0 m-auto w-full h-full object-cover object-bottom group-hover:scale-110 origin-center custom-transition !duration-500 pointer-events-none'
      /> */}
      <div className='w-full absolute -bottom-full group-hover:-bottom-1 left-0 bg-white/80 backdrop-blur-sm text-black text-center truncate rounded-t-xl rounded-b-3xl px-1 py-2 text-s select-none pointer-events-none custom-transition font-title'>
        Teddies#{String(teddy.numberOfNft).padStart(4, '0')}
      </div>
    </div>
  );
};

export default OwnedTeddyViewCard;
