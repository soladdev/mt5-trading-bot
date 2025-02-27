'use client';

import gsap from 'gsap';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Share2 } from 'lucide-react';
import { handleTwitterShare, imageLoader } from '@/lib/utils';
import { Profile } from '../providers/CollectorProvider';
import { useSession } from 'next-auth/react';

const EditProfileModal = ({
  isOpen,
  onClose,
  name,
  twitterUsername,
  setName,
}: {
  isOpen: boolean;
  onClose: any;
  name: string;
  twitterUsername: string;
  setName: any;
}) => {
  const session = useSession();
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [displayedName, setDisplayedName] = useState('');

  useEffect(() => {
    setDisplayedName(name);
  }, [name]);

  useEffect(() => {
    if (isOpen) {
      gsap.to(backdropRef.current, {
        autoAlpha: 1,
        duration: 0.5,
      });
      gsap.fromTo(
        modalRef.current,
        { y: 40, autoAlpha: 0, scale: 0.6 },
        {
          y: 0,
          autoAlpha: 1,
          scale: 1,
          duration: 0.4,
          ease: 'power2.inOut',
        }
      );
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseAnimation();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const onCloseAnimation = () => {
    setDisplayedName(name);
    gsap.to(backdropRef.current, {
      autoAlpha: 0,
      duration: 0.5,
      ease: 'power2.inOut',
    });
    gsap.to(modalRef.current, {
      y: 50,
      autoAlpha: 0,
      scale: 0.9,
      duration: 0.3,
      ease: 'power2.inOut',
      onComplete: onClose,
    });
  };

  const handleSaveProfile = async () => {
    if (session.status === 'unauthenticated') return;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/profiles`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data?.user.token}`,
        },
        body: JSON.stringify({
          settings: {
            username: displayedName,
          },
        }),
      }
    );

    if (!res.ok) {
      const text = await res.json();
      setError(text.error || 'Error while saving!');
      return;
    }
    setName((prev: Profile) => ({ ...prev, username: displayedName }));
    setError('');
    onCloseAnimation();
  };

  const handleTwitterConnect = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/twitter/auth`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.data?.user.token}`,
          },
        }
      );
      if (!response.ok) {
        throw new Error('Failed to connect to Twitter');
      }
      // Depending on how your backend handles this, you might need to redirect manually.
      const url = await response.json(); // Assuming the backend sends back the redirect URL as a response
      window.location.href = url.url;
    } catch (error: any) {
      console.error('Error connecting to Twitter:', error?.message);
    }
  };
  const handleTwitterDisconnect = async () => {
    if (session.status === 'unauthenticated') return;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/profiles`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data?.user.token}`,
        },
        body: JSON.stringify({
          settings: {
            twitterUsername: '',
            twitterId: '',
          },
        }),
      }
    );

    if (!res.ok) {
      setError('Error while disconnecting!');
      return;
    }
    setName((prev: Profile) => ({ ...prev, twitterUsername: '' }));
    setError('');

    onCloseAnimation();
  };

  return (
    <div
      ref={backdropRef}
      onClick={e => {
        if (e.target === backdropRef.current) onCloseAnimation();
      }}
      className={`fixed z-40 inset-0 ${
        isOpen ? 'flex' : 'hidden'
      } items-center justify-center p-4 backdrop-blur-sm`}
      style={{ opacity: 0, backgroundColor: 'rgba(0,0,0,0.3)' }}
    >
      <div
        ref={modalRef}
        className='rounded-lg p-6 w-full max-w-[590px] mx-auto relative drop-shadow-[5px_7px_0px_rgba(51,51,51,1)] px-20 py-12'
        style={{ opacity: 0, transform: 'translateY(50px)' }}
      >
        <Image
          src='/elements/profile-modal-bg.png'
          alt=''
          width={590}
          height={430}
          className='absolute left-0 top-0 object-fill pointer-events-none z-0 w-full h-full'
        />
        <Image
          src='/elements/close.svg'
          alt=''
          width={22}
          height={20}
          onClick={onCloseAnimation}
          className='absolute right-10 top-10 z-20 cursor-pointer hover:scale-110 transition-all'
        />
        <div className='relative z-10'>
          <div className='drop-shadow-[3px_4px_0px_rgba(51,51,51,1)] relative z-10 flex'>
            <h1
              className='font-title text-[40px] lg:text-[64px] text-clear uppercase leading-none truncate'
              style={{
                textShadow: `
              -1px -1px 0 #333,  
               1px -1px 0 #333,
              -1px  1px 0 #333,
               1px  1px 0 #333
            `,
              }}
            >
              {displayedName}
            </h1>
          </div>
          <Input
            type='text'
            placeholder='Change username'
            className='w-full placeholder:text-center my-6'
            onChange={e => setDisplayedName(e.target.value)}
            autoFocus
          />
          {error && <p className='text-red-500 text-center'>{error}</p>}
          <div className='flex w-full justify-between mb-6'>
            <p className='font-title text-2xl'>
              {twitterUsername ? 'Disconnect X' : 'Connect X'}
            </p>
            <div className='flex flex-col gap-6'>
              {!twitterUsername ? (
                <Button
                  className='shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] hover:shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] bg-primary hover:bg-primary/90 font-text'
                  onClick={handleTwitterConnect}
                >
                  <span className='font-bold text-sm'>Connect</span>
                  <i className='bi bi-twitter-x text-[15px] ml-1' />
                </Button>
              ) : (
                <Button
                  className='shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] hover:shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] bg-primary hover:bg-primary/90 font-text'
                  onClick={handleTwitterDisconnect}
                >
                  <span className='font-bold text-sm'>Disconnect</span>
                  <i className='bi bi-twitter-x text-[15px] ml-1' />
                </Button>
              )}

              <Button className='shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] hover:shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] bg-primary hover:bg-primary/90 font-text'>
                <span
                  className='font-bold text-sm'
                  onClick={() =>
                    handleTwitterShare(session.data?.user.walletAddress)
                  }
                >
                  Share
                </span>
                <Share2 size={16} className='ml-1' />
              </Button>
            </div>
          </div>
          <div className='flex center'>
            <Button
              variant={'secondary'}
              className='uppercase min-w-[120px]'
              onClick={handleSaveProfile}
            >
              Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfileModal;
