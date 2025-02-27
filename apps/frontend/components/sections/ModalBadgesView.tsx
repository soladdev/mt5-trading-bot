'use client';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getBadgeColorByRarity, getMatchingTeddyImages } from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BadgeCard from '../cards/BadgeCard';
import BadgeConditionCard from '../cards/BadgeConditionCard';
import Button2 from '../general/Button2';
import Underline from '../general/Underline';
import { useCollector, UserBadge } from '../providers/CollectorProvider';
import { useLenis } from '../general/ReactLenisComponent';

const ModalBadgesView = ({
  badge,
  onClose,
}: {
  badge: UserBadge;
  onClose: any;
}) => {
  const [imageLoading, setImageLoading] = useState(true);
  const lenisRef = useLenis();
  const modalRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentRef2 = useRef<HTMLDivElement>(null);
  const [selectedRarity, setSelectedRarity] = useState('rarity');
  const { ownedBadges, ownedTeddies } = useCollector();

  const [selectedBadge, setSelectedBadge] = useState<UserBadge>(() =>
    (badge as any) === 'none' ? ownedBadges[0] : badge
  );

  const filteredBadges = useMemo(() => {
    const badges =
      selectedRarity === 'rarity'
        ? ownedBadges
        : ownedBadges.filter(badge => badge.badge.rarity === selectedRarity);

    badges.sort((a, b) => {
      if (a.status === 'locked' && b.status === 'unlocked') return 1;
      if (a.status === 'unlocked' && b.status === 'locked') return -1;
      return 0;
    });

    return badges;
  }, [ownedBadges, selectedRarity]);

  useEffect(() => {
    if (contentRef2.current) {
      const elements = contentRef2.current.querySelectorAll('*');
      if (elements.length > 0) {
        gsap.context(() => {
          gsap.fromTo(
            elements,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.3,
              stagger: 0.01,
              ease: 'linear',
            }
          );
        }, contentRef2.current);
      }
    }
  }, [selectedBadge]);

  useGSAP(() => {
    const modalAnimation = gsap.timeline();

    if (badge) {
      modalAnimation.to(modalRef.current, {
        autoAlpha: 1,
        duration: 0.3,
        ease: 'power2.out',
      });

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
      }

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
  }, [badge, lenisRef]);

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

  return (
    <div
      ref={modalRef}
      className='fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center'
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
          className='absolute left-0 top-0 right-0 bottom-0 w-full h-full object-fill pointer-events-none'
          fill
        />
        <Image
          src='/elements/modal-bg-fg.webp'
          alt=''
          fill
          className='absolute left-0 top-0 right-0 bottom-0 w-full h-full object-fill pointer-events-none'
          priority
          onLoad={() => setImageLoading(false)}
        />
        <div
          className={`flex center gap-0 relative w-full h-full ${imageLoading ? 'hidden' : ''}`}
        >
          <div className='w-[29%] ml-6 px-3 relative'>
            <Image
              src='/elements/left-col-bg.png'
              width={460}
              height={514}
              alt=''
              className='pointer-events-none absolute top-0 left-0 w-full h-full object-fill'
            />
            <div className='flex justify-between items-center relative z-10 pt-7'>
              <Image
                src='/elements/face.svg'
                alt='Teddies'
                width={30}
                height={20}
                className='pointer-events-none ml-4'
              />
              <Select
                onValueChange={(v: string) => {
                  setSelectedRarity(v);
                }}
                value={selectedRarity}
              >
                <SelectTrigger className='w-[150px] capitalize'>
                  <SelectValue placeholder='Rarity' />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem
                      className='capitalize text-[#6f6f6f]'
                      value='rarity'
                    >
                      All
                    </SelectItem>
                    <SelectItem
                      className='capitalize text-[#FF9246]'
                      value='Legendary'
                    >
                      legendary
                    </SelectItem>
                    <SelectItem
                      className='capitalize text-[#CB83D8]'
                      value='Epic'
                    >
                      epic
                    </SelectItem>
                    <SelectItem
                      className='capitalize text-[#65C5D8]'
                      value='Rare'
                    >
                      rare
                    </SelectItem>
                    <SelectItem
                      className='capitalize text-[#68CC6F]'
                      value='Uncommon'
                    >
                      uncommon
                    </SelectItem>
                    <SelectItem
                      className='capitalize text-[#A4A4A4]'
                      value='Common'
                    >
                      common
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div
              data-lenis-prevent
              className={`${ownedBadges?.length > 12 ? '' : ''} pr-1 pt-1 grid grid-cols-3 gap-2 2xl:gap-5 h-full overflow-y-scroll overflow-x-hidden min-h-[200px] max-h-[400px] mt-4 pb-6 relative z-10`}
            >
              {filteredBadges?.map((item, index) => (
                <BadgeCard
                  key={index}
                  img={item.badge.imageUrl}
                  className={`${item?.badge?.imageUrl === selectedBadge?.badge?.imageUrl ? ' animate-pulse shadow-[0_0_10px_0px_rgba(237,83,146,0.9)]' : ''} cursor-pointer hover:scale-105 transition-transform m-1 ${item.id ? 'opacity-100' : 'opacity-30'}`}
                  onClick={() => setSelectedBadge(item)}
                />
              ))}
            </div>
          </div>
          <div className='w-[29%] px-3 relative'>
            <div className='w-full flex flex-col center gap-2'>
              <BadgeCard
                img={selectedBadge?.badge?.imageUrl}
                className={`max-w-[220px] ${selectedBadge.id ? 'opacity-100' : 'opacity-30'}`}
              />
              {selectedBadge &&
              selectedBadge?.conditionsMet?.length > 0 &&
              selectedBadge?.conditionsMet[0]?.totalPoints ? (
                <p className='mt-1 font-title'>
                  Total Points: {selectedBadge?.conditionsMet[0]?.totalPoints}
                </p>
              ) : null}
              <p className='text-[#868686] font-bold mb-2'>
                {selectedBadge?.userCount || 0} Owners
              </p>
              <Button2
                content={
                  <div className='flex items-center gap-2'>
                    <p className='font-title text-[#ED5392] text-2xl'>
                      {selectedBadge.id ? 'Unlocked' : 'Locked'}
                    </p>
                    <Image
                      src={
                        selectedBadge.status == 'locked'
                          ? '/elements/lock.svg'
                          : '/elements/unlock.svg'
                      }
                      alt=''
                      width={20}
                      height={20}
                      className='pointer-events-none'
                    />
                  </div>
                }
              />
            </div>
          </div>
          <div ref={contentRef2} className='w-[38%] px-3 relative'>
            <div className='w-full flex flex-col center gap-2'>
              <p
                className={`text-[${getBadgeColorByRarity(selectedBadge.badge?.rarity)}] font-bold`}
              >
                {selectedBadge.badge?.rarity} Badge
              </p>
              <p className='font-title text-2xl xl:text-4xl'>
                {selectedBadge.badge?.name}
              </p>
              <div className='mb-4'>
                <Underline
                  color={getBadgeColorByRarity(selectedBadge.badge?.rarity)}
                />
              </div>
              <div
                data-lenis-prevent
                className='w-full flex items-center flex-col gap-3 overflow-y-scroll max-h-[400px]'
              >
                {selectedBadge?.badge?.conditions?.map((condition, index) => (
                  <BadgeConditionCard
                    key={index}
                    title={condition.description}
                    met={condition?.met}
                    description={'Mission'}
                    points={condition.points}
                    teddies={getMatchingTeddyImages(
                      ownedTeddies,
                      condition?.nftMints || []
                    )}
                    totalPoints={condition.totalPoints || 0}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalBadgesView;
