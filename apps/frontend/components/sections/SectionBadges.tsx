'use client';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Image from 'next/image';
import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import BadgeCard from '../cards/BadgeCard';
import BadgeConditionCard from '../cards/BadgeConditionCard';
import Button2 from '../general/Button2';
import Underline from '../general/Underline';
import { useCollector, UserBadge } from '../providers/CollectorProvider';
import {
  getBadgeColorByRarity,
  getColorByRankName,
  getMatchingTeddyImages,
} from '@/lib/utils';
import gsap from 'gsap';

const SectionBadges = () => {
  const [selectedRarity, setSelectedRarity] = useState('rarity');
  const { ownedBadges, ownedTeddies } = useCollector();
  const [selectedBadge, setSelectedBadge] = useState<UserBadge>(ownedBadges[0]);

  const missionContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredBadges = useMemo(() => {
    let result =
      selectedRarity === 'rarity'
        ? ownedBadges
        : ownedBadges.filter(
            (badge: UserBadge) => badge.badge.rarity === selectedRarity
          );

    result.sort((a: UserBadge, b: UserBadge) => {
      if (a.status === 'locked' && b.status === 'unlocked') return 1;
      if (a.status === 'unlocked' && b.status === 'locked') return -1;
      return 0;
    });

    return result;
  }, [ownedBadges, selectedRarity]);

  useEffect(() => {
    setSelectedBadge(ownedBadges[0]);
  }, [ownedBadges]);

  useEffect(() => {
    if (missionContainerRef.current) {
      const ctx = gsap.context(() => {
        if (missionContainerRef.current) {
          // Ensure current is not null
          gsap.fromTo(
            missionContainerRef.current.children,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.3,
              stagger: 0.01,
              ease: 'linear',
            }
          );
        }
      }, missionContainerRef.current);

      return () => ctx.revert(); // Cleanup GSAP context on component unmount
    }
  }, [selectedBadge]);

  const handleBadgeSelect = useCallback((badge: UserBadge) => {
    setSelectedBadge(badge);
  }, []);
  return (
    <div className='relative container py-8'>
      <div className='w-full flex items-center gap-4'>
        <div className='w-[34%] px-6 relative'>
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
              <SelectTrigger
                className={`w-[150px] capitalize text-[${getColorByRankName(selectedRarity)}]`}
              >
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
                    className='capitalize text-[#717171]'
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
            className={`pr-1 pt-1 grid grid-cols-4 gap-2 2xl:gap-5 h-full overflow-y-scroll overflow-x-hidden min-h-[380px] max-h-[450px] mt-4 pb-6 relative z-10`}
          >
            {filteredBadges?.map((item, index) => (
              <BadgeCard
                key={index}
                img={item.badge?.imageUrl}
                className={`${item === selectedBadge ? 'animate-pulse shadow-[0_0_10px_0px_rgba(237,83,146,0.9)]' : ''} cursor-pointer hover:scale-105 transition-transform m-1 ${item.id ? 'opacity-100' : 'opacity-30'}`}
                onClick={() => setSelectedBadge(item)}
              />
            ))}
          </div>
        </div>

        <div className='w-[26%] relative'>
          <div className='w-full flex flex-col center gap-2'>
            <BadgeCard
              img={selectedBadge?.badge.imageUrl || ''}
              className={`max-w-[300px] ${selectedBadge?.id ? ' transition-all opacity-100' : 'opacity-30'}`}
            />
            {selectedBadge &&
            selectedBadge?.conditionsMet?.length > 0 &&
            selectedBadge?.conditionsMet[0]?.totalPoints ? (
              <p className='mt-1 font-title'>
                Total Points: {selectedBadge?.conditionsMet[0]?.totalPoints}
              </p>
            ) : null}
            <p className='text-[#868686] font-bold mb-4'>
              {selectedBadge?.userCount} Owners
            </p>
            <Button2
              content={
                <div className='flex items-center gap-2'>
                  <p className='font-title text-[#ED5392] text-2xl'>
                    {selectedBadge?.id ? 'Unlocked' : 'Locked'}
                  </p>
                  <Image
                    src={
                      selectedBadge?.status == 'locked'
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

        <div className='w-[40%] relative'>
          <div
            className='w-full flex flex-col center gap-2'
            ref={missionContainerRef}
          >
            <p
              className={`text-[${getBadgeColorByRarity(selectedBadge?.badge?.rarity)}] font-bold`}
            >
              {selectedBadge?.badge?.rarity} Badge
            </p>
            <p className='font-title text-2xl xl:text-4xl'>
              {selectedBadge?.badge.name}
            </p>
            <div className='mb-4'>
              <Underline
                color={getBadgeColorByRarity(selectedBadge?.badge?.rarity)}
              />
            </div>

            <div
              data-lenis-prevent
              className={`w-full flex items-center flex-col gap-3 ${selectedBadge?.badge?.conditions?.length > 1 ? 'overflow-y-scroll max-h-[350px] scrollbar' : 'overflow-visible'}`}
            >
              {// @ts-ignore
              selectedBadge?.badge?.conditions?.map((condition, index) => (
                <BadgeConditionCard
                  key={index}
                  title={condition.description}
                  description={'Mission'}
                  met={condition?.met}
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
  );
};

export default SectionBadges;
