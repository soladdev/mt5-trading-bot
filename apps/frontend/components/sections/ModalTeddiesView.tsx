'use client';

import {
  extractColorFromImageName,
  getColorByRank,
  getLoader,
  getRarityByRank,
} from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import dayjs from 'dayjs';
import gsap from 'gsap';
import Image from 'next/image';
import { useCallback, useMemo, useRef, useState } from 'react';
import AttributeCard from '../cards/AttributeCard';
import BadgeCard from '../cards/BadgeCard';
import Underline from '../general/Underline';
import { TeddyType, useCollector } from '../providers/CollectorProvider';
import StreakBadge from '../general/StreakBadge';
import { useLenis } from '../general/ReactLenisComponent';

const ModalTeddiesView = ({
  teddy,
  onClose,
}: {
  teddy: TeddyType;
  onClose: any;
}) => {
  const [imageLoading, setImageLoading] = useState(true);

  const { ownedBadges } = useCollector();
  const lenisRef = useLenis();
  const modalRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null); // Ref per il contenuto della modal
  const badgeContainerRef = useRef<HTMLDivElement | null>(null);
  const attributeContainerRef = useRef<HTMLDivElement | null>(null);
  const extractedColor = useMemo(
    () => extractColorFromImageName(teddy.imageUrl),
    [teddy.imageUrl]
  );
  const loader = useMemo(() => getLoader(teddy.imageUrl), [teddy.imageUrl]);
  const dayStreak = useMemo(() => dayjs(teddy.streak), [teddy.streak]);

  useGSAP(() => {
    const modalAnimation = gsap.timeline();

    if (teddy) {
      // Animate the background
      modalAnimation.to(modalRef.current, {
        autoAlpha: 1,
        duration: 0.3,
        blur: 10,
        ease: 'power2.out',
      });

      // Animate the modal content
      if (contentRef.current) {
        modalAnimation.fromTo(
          contentRef.current,
          {
            y: 100,
            autoAlpha: 0,
          },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.5,
            ease: 'power2.out',
          }
        );
        if (badgeContainerRef.current) {
          gsap.killTweensOf(badgeContainerRef.current.children);
          gsap.fromTo(
            badgeContainerRef.current.children,
            { opacity: 0, scale: 0.5 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.2,
              stagger: 0.07,
              ease: 'linear',
              delay: 0.3,
            }
          );
        }

        if (attributeContainerRef.current) {
          gsap.killTweensOf(attributeContainerRef.current.children);
          gsap.fromTo(
            attributeContainerRef.current.children,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.4, stagger: 0.07, delay: 0.3 }
          );
        }
      }

      // Stop Lenis when modal is open
      if (lenisRef?.current?.lenis) {
        lenisRef?.current?.lenis.stop();
      }
    }

    return () => {
      if (lenisRef?.current?.lenis) {
        lenisRef?.current?.lenis.start();
      }
      modalAnimation.kill();
    };
  }, [teddy]);

  const handleClose = useCallback(
    (e: any) => {
      if (e.target === e.currentTarget) {
        gsap.to(modalRef.current, {
          autoAlpha: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: onClose,
        });

        if (contentRef.current) {
          gsap.to(contentRef.current, {
            y: 100,
            autoAlpha: 0,
            duration: 0.5,
            ease: 'power2.in',
          });
        }
      }
    },
    [onClose]
  );

  const sortOrder = useMemo(
    () => ['Mythic', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'],
    []
  );
  const getTeddyBadges = useCallback(
    (teddy: TeddyType | undefined) => {
      if (!teddy) return [];
      return ownedBadges
        .filter(
          badge =>
            badge.status === 'unlocked' &&
            badge.conditionsMet.some(c => c.nftMints.includes(teddy.mint))
        )
        .sort(
          (a, b) =>
            sortOrder.indexOf(a.badge.rarity) -
            sortOrder.indexOf(b.badge.rarity)
        )
        .slice(0, 5);
    },
    [ownedBadges]
  );

  const [isLoading, setIsLoading] = useState(true);

  const handleImageLoaded = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
  };

  return (
    <div
      ref={modalRef}
      className='fixed inset-0 bg-black bg-opacity-50 z-[150] flex justify-center items-center'
      onClick={handleClose}
      style={{ opacity: 0, visibility: 'hidden' }}
    >
      <div
        ref={contentRef}
        className='w-[1050px] xl:w-[1300px] h-[600px] relative'
        onClick={e => e.stopPropagation()} // Stop propagation to prevent the modal content click from closing the modal
        style={{ transform: 'translateY(100%)', opacity: 0 }}
      >
        <div
          className='absolute right-10 top-6 z-20 p-2 hover:scale-110 transition-all cursor-pointer'
          onClick={handleClose}
        >
          <Image
            src='/elements/close.svg'
            alt=''
            width={30}
            height={30}
            className='pointer-events-none'
          />
        </div>
        <Image
          src='/elements/modal-bg-bg.png'
          alt=''
          width={2700}
          height={1450}
          className='absolute left-0 top-0 right-0 bottom-0 w-full h-full object-fill pointer-events-none'
        />
        <Image
          src='/elements/modal-bg-fg.webp'
          alt=''
          width={2700}
          height={1450}
          className='absolute left-0 top-0 right-0 bottom-0 w-full h-full object-fill pointer-events-none'
          priority
          onLoad={() => setImageLoading(false)}
        />
        <div
          className={`flex center gap-0 relative w-full h-full ${imageLoading ? 'hidden' : ''}`}
        >
          <div className='w-[45%] relative z-10 h-[570px] overflow-hidden'>
            <div
              className='w-3/4 rounded-full aspect-square absolute left-0 top-0 right-0 bottom-0 m-auto pointer-events-none'
              style={{ background: extractedColor }}
            />
            {isLoading && (
              <div className='absolute inset-0 flex items-center justify-center'>
                <Image
                  src='/img/placeholder.webp'
                  alt='Loading...'
                  width={500}
                  height={500}
                  className='w-full h-full object-contain relative z-10 pointer-events-none object-bottom'
                />
              </div>
            )}
            <Image
              src={teddy.imageUrl}
              loader={loader}
              alt='Teddies'
              width={500}
              height={500}
              className={`w-full h-full object-contain relative z-10 pointer-events-none object-bottom ${isLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={handleImageLoaded}
              onError={handleImageError}
            />
          </div>
          <div className='w-[55%] h-[550px] pr-5 xl:pr-10 flex center'>
            <div className='w-full flex flex-col center gap-3'>
              <div className='w-full flex flex-col center gap-1'>
                <p className={`text-[${getColorByRank(teddy.rank)}] font-bold`}>
                  {getRarityByRank(teddy.rank)} Teddie
                </p>
                <p className='font-title text-2xl xl:text-4xl'>
                  Teddies#{String(teddy?.numberOfNft).padStart(4, '0')}
                </p>
                <div className='mb-1'>
                  <Underline color={getColorByRank(teddy.rank)} />
                </div>
                <div
                  ref={badgeContainerRef}
                  className='flex gap-2 center flex-wrap'
                >
                  {getTeddyBadges(teddy).map((badge, index) => (
                    <BadgeCard
                      key={index}
                      img={badge.badge.imageUrl}
                      name={badge.badge.name}
                      className='max-w-[50px] shrink-0 border border-black/30'
                    />
                  ))}
                  <StreakBadge
                    className=' z-20 w-[50px] h-[50px] text-xl'
                    streak={
                      dayStreak.isValid() ? dayjs().diff(dayStreak, 'day') : 0
                    }
                  />
                </div>
              </div>
              <div
                ref={attributeContainerRef}
                className='grid grid-cols-2 gap-1 w-full'
              >
                {teddy?.attributes?.rank_explain
                  .filter(a => a.attribute != '1/1')
                  .map((attr, index) => (
                    <AttributeCard
                      key={index}
                      background={extractColorFromImageName(
                        teddy?.imageUrl || ''
                      )}
                      attribute={attr.value}
                      type={attr.attribute}
                      number={Number(attr.value_perc.toFixed(1))}
                    />
                  ))}
              </div>
              <p className='text-sm font-bold'>
                Holder since&nbsp;
                {dayStreak.isValid()
                  ? dayStreak.format('MMMM YYYY')
                  : dayjs().format('MMMM YYYY')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalTeddiesView;
