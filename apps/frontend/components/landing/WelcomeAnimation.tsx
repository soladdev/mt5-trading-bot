'use client';

import Image from 'next/image';
import { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';
import { useRouter } from 'next/navigation';

const WelcomeAnimation = ({ session }: { session: any }) => {
  const [username, setUsername] = useState('');
  const welcomeRef = useRef<HTMLDivElement>(null);
  const usernameRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const [hasDisplayed, setHasDisplayed] = useState<string | null>('false');

  const router = useRouter();

  useEffect(() => {
    if (sessionStorage) {
      setHasDisplayed(sessionStorage.getItem('hasDisplayedWelcomeAnimation'));
    }
  }, []);

  useEffect(() => {
    setUsername(session?.user?.profile?.username);

    if (!username) return;

    if (
      welcomeRef.current &&
      usernameRef.current &&
      containerRef.current &&
      cloudsRef.current &&
      hasDisplayed !== 'true'
    ) {
      const timeline = gsap.timeline({
        onComplete: () => {
          sessionStorage.setItem('hasDisplayedWelcomeAnimation', 'true');
        },
      });

      timeline
        .fromTo(
          containerRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.5, ease: 'power2.out', delay: 0 }
        )
        .fromTo(
          welcomeRef.current,
          { y: '100%' },
          { y: '0%', duration: 0.3, ease: 'power2.out', delay: 0.5 }
        )
        .fromTo(
          usernameRef.current,
          { y: '100%' },
          { y: '0%', duration: 0.3, ease: 'power2.out' },
          '+=0.3'
        )
        .to(
          [welcomeRef.current, usernameRef.current],
          { y: '-100%', duration: 0.3, ease: 'power2.in' },
          '+=0.5'
        )
        .set([welcomeRef.current, usernameRef.current], { y: '100%' })
        .to([welcomeRef.current, usernameRef.current], {
          y: '0%',
          duration: 0.3,
          ease: 'power2.out',
        })
        .to([welcomeRef.current, usernameRef.current, cloudsRef.current], {
          opacity: 0,
          duration: 0.7,
          ease: 'power2.inOut',
          onComplete: () => {
            router.push(`/collectors/${session.user.walletAddress}`);
          },
        });
    }
  }, [username]);

  if (
    !username ||
    !session?.user?.profile?.changedUsername ||
    hasDisplayed === 'true'
  )
    return null;

  return (
    <div
      ref={containerRef}
      className='fixed top-0 left-0 w-screen h-screen bg-white text-black z-10 flex center'
    >
      <div ref={cloudsRef}>
        <Image
          src='/img/clouds2.svg'
          alt=''
          width={1920}
          height={1080}
          className='absolute left-0 top-12 bottom-0 pointer-events-none clouds-animation'
        />
        <Image
          src='/img/clouds2.svg'
          alt=''
          width={1920}
          height={1080}
          className='absolute -left-full top-12 bottom-0 pointer-events-none clouds-animation clouds-two'
        />
      </div>
      <div className='flex flex-wrap items-center drop-shadow-[3px_4px_0px_rgba(51,51,51,1)]'>
        <div
          className='overflow-hidden h-[50px] flex items-center'
          style={{ position: 'relative' }}
        >
          <div
            ref={welcomeRef}
            className='text-secondary font-title text-[50px] xl:text-[60px] uppercase leading-none select-none'
            style={{
              textShadow: `
                -1px -1px 0 #333,  
                 1px -1px 0 #333,
                -1px  1px 0 #333,
                 1px  1px 0 #333
              `,
            }}
          >
            <span className='text-primary'>&nbsp;Welcome</span>
          </div>
          <div
            ref={usernameRef}
            className='text-secondary font-title text-[50px] xl:text-[60px] uppercase leading-none select-none'
            style={{
              textShadow: `
                -1px -1px 0 #333,  
                 1px -1px 0 #333,
                -1px  1px 0 #333,
                 1px  1px 0 #333
              `,
              marginLeft: '10px',
            }}
          >
            {username}&nbsp;
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomeAnimation;
