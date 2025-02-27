'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '../ui/button';

import Lock from '../general/Lock';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSession } from 'next-auth/react';
import dynamic from 'next/dynamic';

const MyWallet = dynamic(() => import('./MyWallet'), {
  ssr: false,
});
const Header = () => {
  const [hasTeddies, setHasTeddies] = useState(false);
  const wallet = useWallet();
  const session = useSession();

  const params = useParams();

  const path = usePathname();

  useEffect(() => {
    if (session.status === 'authenticated' && wallet.connected) {
      setHasTeddies(true);
    } else {
      setHasTeddies(false);
    }
  }, [wallet]);

  // Automatically scroll to the top of the page when path changes
  useEffect(() => {
    if (window) window.scrollTo(0, 0);
  }, [path]);

  return (
    <div className='fixed top-0 left-0 right-0 mx-auto z-30 header-bar'>
      <div className='container py-3 flex justify-between items-center'>
        <div className='flex justify-start w-1/3'>
          <Link href={'/'} className='w-fit'>
            <Image
              src='/img/logo.svg'
              alt='Teddies'
              width={152}
              height={74}
              priority
            />
          </Link>
        </div>
        <div className='w-1/3 flex center gap-4'>
          {hasTeddies ? (
            <Link href={`/collectors/${wallet?.publicKey?.toString()}`}>
              <Button
                className={`${
                  params?.wallet === wallet.publicKey?.toString()
                    ? 'bg-white hover:bg-white/90 border border-black'
                    : ''
                }`}
              >
                My Profile
              </Button>
            </Link>
          ) : null}
          <Link href='/ranking'>
            <Button
              className={`${
                path === '/ranking'
                  ? 'bg-white hover:bg-white/90 border border-black'
                  : ''
              }`}
            >
              Ranking
            </Button>
          </Link>
          <TooltipProvider delayDuration={0.2}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button className='gap-1 cursor-default'>
                  Shop
                  <Lock color='#333333' />
                </Button>
              </TooltipTrigger>
              <TooltipContent className='mt-2'>
                <p className='text-white'>Feature Coming Soon</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div className='flex justify-end w-1/3'>
          <MyWallet />
        </div>
      </div>
    </div>
  );
};

export default Header;
