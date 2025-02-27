'use client';

import { handleTwitterShare } from '@/lib/utils';
import { useWallet } from '@solana/wallet-adapter-react';
import { Fingerprint, Share2, Trophy } from 'lucide-react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import IconButton from '../general/IconButton';
import EditProfileModal from '../modals/EditProfileModal';
import { useCollector } from '../providers/CollectorProvider';
import { Button } from '../ui/button';

const ProfileCard = ({ isProfilePage }: { isProfilePage: boolean }) => {
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const {
    profile: { username, twitterUsername, rank, points },
    setProfile,
  } = useCollector();

  const wallet = useWallet();
  const params = useParams();

  const [copyText, setCopyText] = useState('');

  useEffect(() => {
    if (!copyText) {
      setCopyText(clampedAddress);
    }
  }, [wallet]);

  function clampWalletAddress(
    walletAddress: string,
    startLength = 5,
    endLength = 4
  ) {
    if (walletAddress.length > startLength + endLength) {
      return `${walletAddress.substring(
        0,
        startLength
      )}...${walletAddress.substring(walletAddress.length - endLength)}`;
    }
    return walletAddress;
  }

  const walletAddress = params.wallet.toString() || '';
  const clampedAddress = clampWalletAddress(walletAddress, 5, 4);

  const handleCopy = () => {
    navigator.clipboard
      .writeText(walletAddress)
      .then(() => {
        setCopyText('Copied!');
        setTimeout(() => {
          setCopyText(clampedAddress);
        }, 1500);
      })
      .catch(err => {
        console.error('Error copying wallet address to clipboard', err);
      });
  };

  function formatPoints(points: number): string {
    if (points >= 1000000) {
      return (points / 1000000).toFixed(1) + 'M';
    } else if (points >= 1000) {
      return (points / 1000).toFixed(1) + 'K';
    }
    return points.toString();
  }

  return (
    <>
      <div
        className='rounded-[30px] bg-gradient-to-r from-clear/60 to-clear/0 border border-clear px-6 py-6 min-w-[350px] w-full max-w-[400px] relative backdrop-blur-sm profile-card'
        style={{
          animation:
            '0.6s cubic-bezier(0.165, 0.84, 0.44, 1) 1.0s 1 normal forwards running fade-in-up',
          opacity: 0,
        }}
      >
        <Image
          src='/elements/stars.svg'
          alt=''
          width={35}
          height={35}
          className='absolute top-8 right-10 z-0 pointer-events-none'
        />
        <div className='drop-shadow-[3px_4px_0px_rgba(51,51,51,1)] relative z-10 flex'>
          <h1
            className='font-title text-[45px] text-clear uppercase leading-none truncate'
            style={{
              textShadow: `
              -1px -1px 0 #333,  
               1px -1px 0 #333,
              -1px  1px 0 #333,
               1px  1px 0 #333
            `,
            }}
          >
            &nbsp;{username}
          </h1>
        </div>
        <div className='my-4 flex items-center gap-4'>
          <div className='flex items-center gap-2 group cursor-default'>
            <div className='w-[36px] aspect-square rounded-full flex center bg-black group-hover:bg-black/90 text-white transition-all group-hover:outline group-hover:outline-2 group-hover:outline-secondary'>
              <Trophy
                size={20}
                className='group-hover:scale-90 transition-all'
              />
            </div>
            <div className='flex flex-col overflow-hidden h-[40px]'>
              <div className='transition-transform duration-300 group-hover:-translate-y-full'>
                <p className='font-title text-lg leading-none'>Rank</p>
                <p className='leading-none text-sm my-[2px] font-medium'>
                  #{String(rank).padStart(4, '0')}
                </p>
              </div>
              <div className='transition-transform duration-300 group-hover:-translate-y-[36px] translate-y-[36px]'>
                <p className='font-title text-lg leading-none'>Points</p>
                <p className='leading-none text-sm my-[2px] font-medium tracking-widest'>
                  {formatPoints(points)}
                </p>
              </div>
            </div>
          </div>

          <div
            className='flex items-center gap-2 cursor-pointer group'
            onClick={handleCopy}
          >
            <div className='w-[36px] aspect-square rounded-full flex center bg-black group-hover:bg-black/90 text-white transition-all group-hover:outline group-hover:outline-2 group-hover:outline-secondary'>
              <Fingerprint
                size={18}
                className='text-[#CFF9E3] group-hover:scale-90 transition-all'
              />
            </div>
            <div className='flex flex-col'>
              <p className='font-title text-lg leading-none'>Address</p>
              <p className='leading-none text-sm my-[2px] font-medium'>
                {copyText}
              </p>
            </div>
          </div>
        </div>

        <div className='flex items-center gap-2'>
          {twitterUsername && (
            <a
              href={`https://x.com/${twitterUsername}`}
              target='_blank'
              rel='noopener noreferrer'
            >
              <Button className='shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] h-fit hover:shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] bg-white hover:bg-white/90 font-text uppercase border border-primary'>
                <i className='bi bi-twitter-x text-[14px] mr-1' />
                <span className='font-bold max-w-[150px] truncate text-sm'>
                  {twitterUsername}
                </span>
              </Button>
            </a>
          )}
          <IconButton
            icon={<Share2 size={18} />}
            className='!w-[42px] !shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] hover:!shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] !bg-white border border-primary cursor-pointer'
            onClick={() =>
              handleTwitterShare(walletAddress, {
                twitterUsername,
                username,
                rank,
                myAddress: wallet.connected
                  ? wallet.publicKey?.toBase58()
                  : null,
              })
            }
          />
          {isProfilePage && (
            <IconButton
              icon={<i className='bi bi-pencil-square text-[20px]' />}
              className='!w-[42px] !shadow-[3px_3px_0px_0px_rgba(51,51,51,1)] hover:!shadow-[2px_2px_0px_0px_rgba(51,51,51,1)] !bg-white border border-primary cursor-pointer'
              onClick={() => setIsProfileModalOpen(prev => !prev)}
            />
          )}
        </div>
      </div>
      <EditProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        name={username}
        setName={setProfile}
        twitterUsername={twitterUsername}
      />
    </>
  );
};

export default ProfileCard;
