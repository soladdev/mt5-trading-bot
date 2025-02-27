'use client';

import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ReactLenis } from '@studio-freight/react-lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import ScrollToPlugin from 'gsap/ScrollToPlugin';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Image from 'next/image';
import { TeddyType, useCollector } from '../providers/CollectorProvider';
import SmallCard from '../cards/SmallCard';
import AttributeCard from '../cards/AttributeCard';
import Underline from '../general/Underline';
import {
  extractColorFromImageName,
  getColorByRank,
  getColorByRankName,
  getLoader,
  getRarityByRank,
  RANK_RANGES,
  RarityType,
} from '@/lib/utils';
import dayjs from 'dayjs';
import StreakBadge from '../general/StreakBadge';
import BadgeCard from '../cards/BadgeCard';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const SectionTeddies = () => {
  const { ownedTeddies, ownedBadges } = useCollector();
  const [selectedTeddy, setSelectedTeddy] = useState<TeddyType | undefined>();
  const [selectedRarity, setSelectedRarity] = useState('rarity');

  const loader = getLoader(selectedTeddy?.imageUrl);
  const badgeContainerRef = useRef<HTMLDivElement | null>(null);
  const attributeContainerRef = useRef<HTMLDivElement | null>(null);

  const sortOrder = useMemo(
    () => ['Mythic', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'],
    []
  );

  const filteredBadges = useMemo(() => {
    const range = RANK_RANGES[selectedRarity as RarityType];
    if (!range) return ownedTeddies;
    return ownedTeddies.filter(
      teddy => teddy.rank <= range.max && teddy.rank >= range.min
    );
  }, [ownedTeddies, selectedRarity]);

  useEffect(() => {
    if (ownedTeddies.length > 0) {
      setSelectedTeddy(ownedTeddies[0]);
    }
  }, [ownedTeddies]);

  useEffect(() => {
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
          ease: 'power4.out',
        }
      );
    }

    if (attributeContainerRef.current) {
      gsap.killTweensOf(attributeContainerRef.current.children);
      gsap.fromTo(
        attributeContainerRef.current.children,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.07 }
      );
    }
  }, [selectedTeddy]);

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
        );
    },
    [ownedBadges, sortOrder]
  );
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
              onValueChange={(v: string) => setSelectedRarity(v)}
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
                    className='capitalize text-[#FF48A0]'
                    value='Mythic'
                  >
                    Mythic
                  </SelectItem>
                  <SelectItem
                    className='capitalize text-[#FF9246]'
                    value='Legendary'
                  >
                    Legendary
                  </SelectItem>
                  <SelectItem
                    className='capitalize text-[#CB83D8]'
                    value='Epic'
                  >
                    Epic
                  </SelectItem>
                  <SelectItem
                    className='capitalize text-[#65C5D8]'
                    value='Rare'
                  >
                    Rare
                  </SelectItem>
                  <SelectItem
                    className='capitalize text-[#68CC6F]'
                    value='Uncommon'
                  >
                    Uncommon
                  </SelectItem>
                  <SelectItem
                    className='capitalize text-[#A4A4A4]'
                    value='Common'
                  >
                    Common
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div
            data-lenis-prevent
            className={`${ownedTeddies.length > 6 ? '' : ''} pr-1 pt-1 grid grid-cols-3 gap-4 h-full overflow-y-scroll overflow-x-hidden min-h-[380px] max-h-[450px] mt-4 pb-6 relative z-10 max-w-[500px] mx-auto`}
          >
            {filteredBadges.map((item, index) => (
              <div
                className='flex flex-col gap-1 cursor-pointer group'
                key={index}
                onClick={() => setSelectedTeddy(item)}
              >
                <SmallCard
                  img={item.imageUrl}
                  imgBackground={extractColorFromImageName(item.imageUrl)}
                  className={`${item === selectedTeddy ? 'drop-shadow-[4px_2px_0px_rgba(237,83,146,1)]' : ''} hover:scale-95 -translate-y-1 transition-transform ease-in`}
                />
                <div className='flex items-center gap-1 leading-none text-sm font-bold flex-wrap'>
                  <p
                    className={`${item === selectedTeddy ? 'text-[#ED5392]' : ''} truncate`}
                  >
                    Teddies
                  </p>
                  <span
                    style={{ backgroundColor: getColorByRank(item.rank) }}
                    className={`p-1 bg-[${getColorByRank(item.rank)}] text-white rounded-md`}
                  >
                    #{String(item.numberOfNft).padStart(4, '0')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className='w-[26%] relative'>
          <div className='w-full flex flex-col center gap-2'>
            <p
              className={`text-[${getColorByRank(selectedTeddy?.rank)}] font-bold`}
            >
              {getRarityByRank(selectedTeddy?.rank)} Teddie
            </p>
            <p className='font-title text-2xl xl:text-4xl'>
              Teddies#{String(selectedTeddy?.numberOfNft).padStart(4, '0')}
            </p>
            <div>
              <Underline color={getColorByRank(selectedTeddy?.rank)} />
            </div>
            <div
              className='w-full aspect-square rounded-3xl mt-4 relative group overflow-hidden max-w-[320px] transition-colors duration-300'
              style={{
                background: extractColorFromImageName(
                  selectedTeddy?.imageUrl || ''
                ),
              }}
            >
              {selectedTeddy && (
                <Image
                  loader={loader}
                  src={selectedTeddy.imageUrl}
                  alt={selectedTeddy.imageUrl}
                  width={500}
                  height={500}
                  className='group-hover:scale-105 origin-bottom transition-transform pointer-events-none'
                />
              )}
              <StreakBadge
                className='absolute bottom-2 right-2 z-20 w-10 h-10 text-lg'
                streak={
                  dayjs(selectedTeddy?.streak).isValid()
                    ? dayjs().diff(dayjs(selectedTeddy?.streak), 'day')
                    : 0
                }
              />
            </div>
          </div>
        </div>

        <div className='w-[40%] relative'>
          <div className='w-full flex flex-col center gap-6'>
            <div className='flex items-center gap-6 justify-center w-full'>
              <p className='font-title text-2xl xl:text-4xl'>Attributes</p>
              <div className='flex items-center gap-2' ref={badgeContainerRef}>
                {getTeddyBadges(selectedTeddy).map((badge, index) => (
                  <BadgeCard
                    key={index}
                    img={badge?.badge?.imageUrl}
                    name={badge?.badge?.name}
                    className='w-12'
                  />
                ))}
              </div>
            </div>
            <div
              className='grid grid-cols-2 gap-2 w-full'
              ref={attributeContainerRef}
            >
              {selectedTeddy?.attributes.rank_explain
                .filter(a => a.attribute != '1/1')
                .map((attr, index) => (
                  <AttributeCard
                    key={index}
                    background={extractColorFromImageName(
                      selectedTeddy?.imageUrl || ''
                    )}
                    attribute={attr.value}
                    type={attr.attribute}
                    number={Number(attr.value_perc.toFixed(1))}
                  />
                ))}
            </div>
            {selectedTeddy && (
              <p className='text-sm font-bold'>
                Holder since&nbsp;
                {dayjs(selectedTeddy.streak).isValid()
                  ? dayjs(selectedTeddy.streak).format('MMMM YYYY')
                  : dayjs().format('MMMM YYYY')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SectionTeddies;
