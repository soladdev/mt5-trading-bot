'use client';

import { extractColorFromImageName, getLoader, imageLoader } from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import { TeddyType, useCollector } from '../providers/CollectorProvider';

gsap.registerPlugin(ScrollTrigger);

const DisplayedTeddyView = ({
  img,
  onClick,
}: {
  img: string;
  onClick: (teddy: TeddyType) => void;
}) => {
  const displayedTeddyRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { ownedTeddies } = useCollector();

  useGSAP(() => {
    const teddyElement = displayedTeddyRef.current;
    if (teddyElement) {
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: teddyElement,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
          markers: false,
          onUpdate: self => {
            const height = gsap.utils.mapRange(0, 1, 50, 140, self.progress);
            gsap.set(teddyElement, { height });
          },
        });
      }, teddyElement);

      return () => ctx.revert(); // Clean up GSAP context on component unmount
    }
  }, []);

  const loader = getLoader(img);

  const handleImageLoaded = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleImageError = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleClick = useCallback(() => {
    const teddy = ownedTeddies.find(teddy => teddy.imageUrl === img);
    if (teddy) {
      onClick(teddy);
    }
  }, [img, onClick, ownedTeddies]);

  return (
    <div
      onClick={handleClick}
      ref={displayedTeddyRef}
      className='rounded-xl relative w-[130px]'
      style={{ background: extractColorFromImageName(img), height: '50px' }}
    >
      {isLoading && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <Image
            src='/img/placeholder.webp'
            alt='Loading...'
            width={150}
            height={150}
            className='object-contain absolute left-0 bottom-0'
          />
        </div>
      )}
      <Image
        loader={loader}
        src={img}
        alt='Teddies'
        width={150}
        height={150}
        className={`absolute left-0 bottom-0 cursor-pointer hover:scale-105 origin-bottom transition-transform right-0 mx-auto ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        onLoad={handleImageLoaded}
        onError={handleImageError}
      />
    </div>
  );
};

export default DisplayedTeddyView;
