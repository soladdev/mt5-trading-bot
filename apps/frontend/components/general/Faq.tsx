'use client';

import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

const Faq = () => {
  const [isOpen, setisOpen] = useState(false);
  const faqRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const handleClickOutside = (event: MouseEvent) => {
    if (faqRef.current && !faqRef.current.contains(event.target as Node)) {
      setisOpen(false);
    }
  };

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useGSAP(() => {
    if (isOpen) {
      gsap.to(overlayRef.current, {
        autoAlpha: 1,
        duration: 0.3,
        ease: 'power2.out',
      });
    } else {
      gsap.to(overlayRef.current, {
        autoAlpha: 0,
        duration: 0.3,
        ease: 'power2.out',
      });
    }
  }, [isOpen]);

  return (
    <>
      <div
        ref={overlayRef}
        className='fixed inset-0 bg-black bg-opacity-50 z-[150]'
        style={{ opacity: 0, pointerEvents: isOpen ? 'auto' : 'none' }}
      ></div>
      <div ref={faqRef} className='fixed right-4 bottom-2 z-[151] select-none'>
        <div
          className='w-8 h-8 flex center bg-black rounded-full cursor-pointer hover:scale-105 transition-all hover:bg-black/90 text-clear text-xl backdrop-blur-md'
          onClick={() => setisOpen(prev => !prev)}
        >
          {isOpen ? 'X' : '?'}
        </div>
        <div
          className={`${isOpen ? 'opacity-100 bottom-full' : 'pointer-events-none opacity-0 bottom-1/2'} mb-2 rounded-xl bg-[#252525] text-clear flex flex-col gap-2 px-4 py-4 absolute right-0 transition-all duration-300`}
        >
          <p className='whitespace-nowrap text-[20px] min-w-[300px] font-bold mb-1'>
            <span className='text-secondary'>Q&A</span> Collectors Platform
          </p>
          <div className='px-3 py-2 rounded-xl bg-[#2D2D2D]'>
            <p className='text-[16px] font-bold mb-1'>
              How do I edit my profile?
            </p>
            <p className='text-[13px] leading-snug font-semibold text-[#BCBCBC]'>
              In My Profile section you will be able to display your teddies,
              edit your banner and connect your socials. Don&apos;t forget to
              share your profile!
            </p>
          </div>
          <div className='px-3 py-2 rounded-xl bg-[#2D2D2D]'>
            <p className='text-[16px] font-bold mb-1'>How do I gain points?</p>
            <p className='text-[13px] leading-snug font-semibold text-[#BCBCBC]'>
              Points are calculated on a variety of factors: how many NFTs you
              own, how many badges, the rarity of the NFTs and the length of
              your holding streaks.
            </p>
          </div>
          <div className='px-3 py-2 rounded-xl bg-[#2D2D2D]'>
            <p className='text-[16px] font-bold mb-1'>
              Why my badges don&apos;t show up properly?
            </p>
            <p className='text-[13px] leading-snug font-semibold text-[#BCBCBC]'>
              Badges are calculated every 5/10 minutes so you just have to wait
              until you see them!
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Faq;
