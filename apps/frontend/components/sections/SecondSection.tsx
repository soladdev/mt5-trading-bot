'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Image from 'next/image';
import { useRef, useState } from 'react';
import Lock from '../general/Lock';
import SectionBadges from './SectionBadges';
import SectionTeddies from './SectionTeddies';

gsap.registerPlugin(ScrollTrigger);

const SecondSection = () => {
  const [section, setSection] = useState(2);
  const sectionContainerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const sectionContainer = sectionContainerRef.current;

    if (sectionContainer) {
      const ctx = gsap.context(() => {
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
      }, sectionContainer);

      return () => ctx.revert(); // Clean up GSAP context on component unmount
    }
  });

  return (
    <div className='pt-[calc(100vh+80px)]'>
      <div className='min-h-[80vh] bg-primary relative z-10 second-section-bg'>
        <div className='absolute left-0 right-0 bottom-[97%] w-full'>
          <Image
            src='/elements/footer-bar.png'
            alt=''
            width={1920}
            height={100}
            className='object-fill pointer-events-none w-full'
          />
          <div
            id='section2'
            className='container absolute top-3 bottom-0 left-0 right-0 m-auto flex items-center h-fit pointer-events-none select-none'
          ></div>
        </div>
        <div id='section-container' ref={sectionContainerRef}>
          <div
            id='section-badges'
            data-index={1}
            className={`${section === 1 ? 'opacity-100 delay-150 translate-y-0' : 'opacity-0 pointer-events-none translate-y-[60px]'} transition-all duration-300 absolute top-0 left-0 right-0 mx-auto`}
          >
            <SectionBadges />
          </div>
          <div
            id='section-teddies'
            data-index={2}
            className={`${section === 2 ? 'opacity-100 delay-150 translate-y-0' : 'opacity-0 pointer-events-none translate-y-[60px]'} transition-all duration-300 absolute top-0 left-0 right-0 mx-auto`}
          >
            <SectionTeddies />
          </div>
        </div>
        <div className='absolute left-0 bottom-0 w-full z-10 container right-0 mx-auto flex items-end'>
          <div className='relative z-0 hover:scale-105 transition-transform'>
            <div
              className={`${
                section === 1 ? 'h-[97px]' : 'h-[77px]'
              } relative w-[164px] px-6 py-5 flex center group cursor-pointer transition-all`}
              onClick={() => setSection(1)}
            >
              <Image
                src='/elements/section2-footer1.png'
                alt=''
                width={164}
                height={77}
                className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
              />
              <div
                className={`${section === 1 ? 'text-[#ED5392] group-hover:text-[#ED5392]/80' : 'text-[#5f5f5f] group-hover:text-[#5f5f5f]/70'} relative z-10 font-title text-[24px] transition-colors select-none`}
              >
                Badges
              </div>
            </div>
          </div>
          <div className='relative z-10 hover:scale-105 transition-transform'>
            <div
              className={`${
                section === 2 ? 'h-[98px]' : 'h-[78px]'
              } relative w-[187px]  px-6 py-5 flex center group cursor-pointer transition-all`}
              onClick={() => setSection(2)}
            >
              <Image
                src='/elements/section2-footer2.png'
                alt=''
                width={187}
                height={78}
                className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
              />
              <div
                className={`${section === 2 ? 'text-[#ED5392] group-hover:text-[#ED5392]/80' : 'text-[#5f5f5f] group-hover:text-[#5f5f5f]/70'} relative z-10 font-title text-[24px] transition-colors select-none`}
              >
                Teddies
              </div>
            </div>
          </div>
          <div className='relative z-0 -translate-x-1 hover:scale-105 transition-transform opacity-80'>
            <div
              className={`${
                section === 3 ? 'h-[100px]' : 'h-[80px]'
              } relative w-[189px] px-6 py-5 flex center group cursor-pointer transition-all`}
              /* onClick={() => setSection(3)} */
            >
              <Image
                src='/elements/section2-footer3.png'
                alt=''
                width={189}
                height={80}
                className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
              />
              <div
                className={`${section === 3 ? 'text-[#ED5392] group-hover:text-[#ED5392]/80' : 'text-[#5f5f5f] group-hover:text-[#5f5f5f]/70'} relative flex items-center gap-1 z-10 font-title text-[24px] transition-colors select-none`}
              >
                Cosmetics
                <Lock color='#5f5f5f' />
              </div>
            </div>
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
    </div>
  );
};

export default SecondSection;
