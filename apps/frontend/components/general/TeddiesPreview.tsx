'use client';

import { getLoader } from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { useCollector } from '../providers/CollectorProvider';

type TeddyStyle = {
  maxHeight: string;
  zIndex: number;
  transform: string;
};

const TeddiesPreview = () => {
  const {
    profile: { diplayedNftsMints },
  } = useCollector();
  const imagesRef = useRef<(HTMLDivElement | null)[]>([]);
  const [prevTeddies, setPrevTeddies] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const teddyStyles: Record<number, TeddyStyle[]> = {
    1: [{ maxHeight: '70vh', zIndex: 20, transform: 'translateX(0)' }],
    2: [
      { maxHeight: '70vh', zIndex: 20, transform: 'translateX(0)' },
      { maxHeight: '60vh', zIndex: 10, transform: 'translateX(200px)' },
    ],
    3: [
      { maxHeight: '70vh', zIndex: 20, transform: 'translateX(0)' },
      { maxHeight: '60vh', zIndex: 10, transform: 'translateX(200px)' },
      {
        maxHeight: '60vh',
        zIndex: 10,
        transform: 'translateX(-200px) scale(-1, 1)',
      },
    ],
    4: [
      { maxHeight: '70vh', zIndex: 20, transform: 'translateX(0)' },
      { maxHeight: '60vh', zIndex: 10, transform: 'translateX(200px)' },
      {
        maxHeight: '60vh',
        zIndex: 10,
        transform: 'translateX(-200px) scale(-1, 1)',
      },
      { maxHeight: '50vh', zIndex: 0, transform: 'translateX(360px)' },
    ],
    5: [
      { maxHeight: '70vh', zIndex: 20, transform: 'translateX(0)' },
      { maxHeight: '60vh', zIndex: 10, transform: 'translateX(200px)' },
      {
        maxHeight: '60vh',
        zIndex: 10,
        transform: 'translateX(-200px) scale(-1, 1)',
      },
      { maxHeight: '50vh', zIndex: 0, transform: 'translateX(360px)' },
      {
        maxHeight: '50vh',
        zIndex: 0,
        transform: 'translateX(-360px) scale(-1, 1)',
      },
    ],
  };

  useGSAP(() => {
    const newTeddies = diplayedNftsMints.filter(
      teddy => !prevTeddies.includes(teddy)
    );

    // Apply the fade animation to new teddies only
    newTeddies.forEach((teddy, index) => {
      const teddyIndex = diplayedNftsMints.indexOf(teddy);
      const el = imagesRef.current[teddyIndex];
      if (el) {
        gsap.fromTo(
          el,
          { opacity: 0, translateY: 100 },
          {
            opacity: 1,
            translateY: 0,
            duration: 0.8,
            ease: 'power2.out',
          }
        );
      }
    });

    // Update previous state with current array
    setPrevTeddies(diplayedNftsMints);
  }, [diplayedNftsMints]);

  const handleImageLoaded = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
  };

  return (
    <div className='home-teddies absolute left-0 right-0 bottom-0 top-0 w-full h-full z-0 container flex items-end justify-center pointer-events-none'>
      {diplayedNftsMints.length > 0 &&
        diplayedNftsMints.map((teddy, index) => {
          const styles = teddyStyles[diplayedNftsMints.length][index];
          const loader = getLoader(teddy);
          return (
            <div
              key={index}
              ref={el => {
                imagesRef.current[index] = el;
              }}
              className={`h-full absolute bottom-[50px] left-0 right-0 mx-auto`}
              style={{
                zIndex: styles.zIndex,
                transform: styles.transform,
                maxHeight: styles.maxHeight,
              }}
            >
              {isLoading && (
                <div className='absolute inset-0 flex items-center justify-center'>
                  <Image
                    src='/img/placeholder.webp'
                    alt='Loading...'
                    width={1000}
                    height={600}
                    className='shrink-0 object-contain h-full w-full'
                  />
                </div>
              )}
              <Image
                loader={loader}
                src={teddy}
                alt={teddy}
                width={1000}
                height={600}
                className={`shrink-0 object-contain h-full w-full ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                onLoad={handleImageLoaded}
                onError={handleImageError}
              />
            </div>
          );
        })}
    </div>
  );
};

export default TeddiesPreview;
