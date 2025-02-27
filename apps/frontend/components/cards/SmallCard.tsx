'use client';

import { getLoader } from '@/lib/utils';
import { Check } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

const SmallCard = ({
  img,
  bg,
  onClick,
  className,
  style,
  imgBackground,
  checked,
}: {
  img?: string;
  bg?: string;
  onClick?: any;
  className?: string;
  style?: any;
  imgBackground?: string;
  checked?: boolean;
}) => {
  const [isLoading, setIsLoading] = useState(true);
  let loader = getLoader(img);

  const handleImageLoaded = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
  };

  return (
    <div
      className={`${className} aspect-square relative cursor-pointer`}
      style={style}
      onClick={onClick}
    >
      {img ? (
        <>
          {isLoading && (
            <div className='absolute top-0 left-0 w-full h-full flex items-center justify-center'>
              <Image
                src='/img/placeholder.webp'
                alt='Loading...'
                width={100}
                height={100}
                className='object-contain'
              />
            </div>
          )}
          <Image
            src={img}
            loader={loader}
            alt=''
            width={150}
            height={150}
            priority
            className={`absolute top-0 left-0 w-full h-full object-fill ${isLoading ? 'opacity-0' : 'opacity-100'}`}
            style={{
              clipPath: 'url(/elements/action-box.svg)',
              maskImage: 'url(/elements/action-box.svg)',
              maskMode: 'alpha',
              maskRepeat: 'no-repeat',
              maskPosition: 'center',
              maskSize: '100%',
              background: imgBackground ? imgBackground : 'transparent',
            }}
            onLoad={handleImageLoaded}
            onError={handleImageError}
          />
        </>
      ) : (
        <div
          className='absolute top-0 left-0 w-full h-full object-fill'
          style={{
            clipPath: 'url(/elements/action-box.svg)',
            maskImage: 'url(/elements/action-box.svg)',
            maskMode: 'alpha',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            maskSize: '100%',
            background: bg,
          }}
        />
      )}
      {checked ? (
        <div
          className='w-full h-full bg-black/40 absolute top-0 left-0 bottom-0 right-0 m-auto flex center'
          style={{
            clipPath: 'url(/elements/action-box.svg)',
            maskImage: 'url(/elements/action-box.svg)',
            maskMode: 'alpha',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            maskSize: '100%',
          }}
        >
          <Check className='text-clear' size={35} />
        </div>
      ) : null}
    </div>
  );
};

export default SmallCard;
