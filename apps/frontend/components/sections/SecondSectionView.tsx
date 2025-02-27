'use client';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import { useRef, useState } from 'react';
import BadgeCard from '../cards/BadgeCard';
import DisplayedTeddyView from '../cards/DisplayedTeddyView';
import Lock from '../general/Lock';
import { useCollector, UserBadge } from '../providers/CollectorProvider';
import { Button } from '../ui/button';
import ModalBadgesView from './ModalBadgesView';
import ModalTeddiesView from './ModalTeddiesView';
import SectionDisplayedTeddiesView from './SectionDisplayedTeddiesView';

const SecondSectionView = () => {
  const sectionContainerRef = useRef<HTMLDivElement>(null);
  const {
    ownedBadges,
    profile: { diplayedNftsMints },
  } = useCollector();

  const [selected, setSelected] = useState('nft');
  const [selectedTeddy, setSelectedTeddy] = useState(null);

  const openModalTeddies = (teddy: any) => {
    setSelectedTeddy(teddy);
  };

  const closeModalTeddies = () => {
    setSelectedTeddy(null);
  };

  const [selectedBadge, setSelectedBadge] = useState<UserBadge | null>(null);

  const openModalBadges = (badge: any) => {
    setSelectedBadge(badge);
  };

  const closeModalBadges = () => {
    setSelectedBadge(null);
  };

  useGSAP(() => {
    const sectionContainer = sectionContainerRef.current;

    if (sectionContainer) {
      gsap.fromTo(
        sectionContainer,
        { y: 100, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.5,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: sectionContainer,
            start: 'top bottom-=100',
            end: 'top +=600',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }
  });
  const myBadges = ownedBadges?.filter(badge => !!badge.id);

  return (
    <div className='pt-[100vh] footer-bar-rem'>
      <div className='min-h-[80vh] bg-[#F9E5CE] relative z-10 second-section-view-bg'>
        <Image
          src='/elements/section-view-shape-bg.svg'
          alt=''
          width={1920}
          height={1080}
          className='absolute left-0 right-0 opacity-60 w-full h-full object-cover bottom-0 pointer-events-none'
        />
        <Image
          src='/img/teddy-left.png'
          alt=''
          width={262}
          height={394}
          className='absolute bottom-0 left-0 pointer-events-none z-20'
        />
        <div className='absolute left-0 right-0 bottom-[99%] w-full'>
          <Image
            src='/elements/footer-bar-view.png'
            alt=''
            width={1920}
            height={100}
            className='object-fill pointer-events-none w-full h-[90px]'
          />
          <div
            id='section2-view'
            className='container absolute top-3 left-0 right-0 m-auto flex justify-between h-fit select-none z-20'
          >
            <div className='relative font-title flex justify-between gap-2'>
              <div className='flex gap-6'>
                <div className='grid grid-cols-4 gap-2 h-fit'>
                  <h3 className='text-2xl mt-4'>Badges</h3>
                  {myBadges
                    ?.slice(0, 6)
                    .map((item, index) => (
                      <BadgeCard
                        key={index}
                        img={item.badge.imageUrl}
                        name={item.badge.name}
                        className={`${index > 2 ? 'translate-x-10' : ''} max-w-[60px] -translate-y-4 outline outline-8 outline-[#F9E5CE] cursor-pointer`}
                        onClick={() => openModalBadges(item)}
                      />
                    ))}
                  {myBadges.length > 6 && (
                    <div
                      className='flex center bg-primary text-black w-[60px] h-[60px] text-2xl aspect-square shrink-0 rounded-full select-none translate-x-10 -translate-y-4 cursor-pointer hover:bg-black/25 hover:opacity-75 duration-300'
                      style={{
                        boxShadow: 'inset 4px 4px 2px rgba(51, 51, 51, 0.8)',
                      }}
                      onClick={() => openModalBadges('none')}
                    >
                      +{myBadges.length > 6 ? myBadges.length - 6 : 0}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className='flex gap-2 items-start h-fit mt-4'>
              {diplayedNftsMints?.map((item, index) => (
                <DisplayedTeddyView
                  key={index}
                  img={item}
                  onClick={openModalTeddies}
                />
              ))}
            </div>
          </div>
        </div>
        <div
          id='section-container'
          className='relative z-10 container'
          ref={sectionContainerRef}
        >
          <div className='w-full flex flex-col gap-4 justify-between items-center text-center min-h-[80vh] pt-24'>
            <div className='flex flex-col gap-4 center'>
              <h4 className='text-5xl font-title'>Collection</h4>
              <div className='flex items-center gap-4'>
                <Button
                  onClick={() => setSelected('nft')}
                  className={`${selected === 'nft' ? 'border-secondary !text-secondary ' : 'border-primary text-black'} min-w-[150px] font-text font-bold bg-white hover:bg-white/80 border`}
                >
                  NFT
                </Button>
                <TooltipProvider delayDuration={0.2}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        /* onClick={() => setSelected('cosmetics')} */
                        className={`${selected === 'cosmetics' ? 'border-secondary !text-secondary text-shadow-secondary' : 'border-primary text-black'} cursor-default gap-1 min-w-[150px] font-text font-bold bg-white hover:bg-white/80 border`}
                      >
                        Cosmetics
                        <Lock color='#333333' />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className='text-white'>Feature Coming Soon</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
            <SectionDisplayedTeddiesView onClick={openModalTeddies} />
          </div>

          <div className='absolute right-0 bottom-3 font-title text-sm'>
            <a
              href='https://www.syndra.io/'
              target='_blank'
              rel='noopener noreferrer'
              className='hover:text-secondary transition-colors'
            >
              &#10084;
            </a>
          </div>
        </div>
      </div>
      {selectedTeddy && (
        <ModalTeddiesView teddy={selectedTeddy} onClose={closeModalTeddies} />
      )}
      {selectedBadge && (
        <ModalBadgesView badge={selectedBadge} onClose={closeModalBadges} />
      )}
    </div>
  );
};

export default SecondSectionView;
