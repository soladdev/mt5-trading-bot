'use client';

import ProfileCard from '@/components/cards/ProfileCard';
import DynamicBackground from '@/components/general/DynamicCustomBackground';
import TeddiesPreview from '@/components/general/TeddiesPreview';
import { useCollector } from '@/components/providers/CollectorProvider';
import FooterBar from '@/components/sections/FooterBar';
import SecondSection from '@/components/sections/SecondSection';
import SecondSectionView from '@/components/sections/SecondSectionView';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

export default function WalletPageComponent() {
  const {
    profile: { color, background },
  } = useCollector();
  const session = useSession();
  const [isProfilePage, setIsProfilePage] = useState(false);
  const [generating, setGenerating] = useState(false);
  const downloadRef = useRef(null);

  const wallet = useWallet();

  const params = useParams();

  useEffect(() => {
    setIsProfilePage(
      session.status === 'authenticated' &&
        wallet.connected &&
        params?.wallet === wallet.publicKey?.toString()
    );
  }, [wallet, params]);

  // const handleDownload = useCallback(async () => {
  //   if (!downloadRef.current) return;

  //   setGenerating(true);
  //   toPng(downloadRef.current, { cacheBust: true, backgroundColor: color })
  //     .then(dataUrl => {
  //       const link = document.createElement('a');
  //       link.download = 'myTeddoes.png';
  //       link.href = dataUrl;
  //       link.click();
  //     })
  //     .catch(err => {
  //       console.log(err);
  //     })
  //     .finally(() => {
  //       setGenerating(false);
  //     });
  // }, [downloadRef, color]);
  const handleDownload = useCallback(async () => {
    if (session.status === 'unauthenticated' || !wallet.connected) return;
    setGenerating(true);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/profile/screenshot`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${session.data?.user.token}`,
        },
      }
    );
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(new Blob([blob]));

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'profile-screenshot.png');
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
    setGenerating(false);
  }, [downloadRef, color, session.status, wallet.connected]);

  return (
    <main>
      <div
        className='fixed top-0 left-0 w-full h-screen transition-colors duration-500'
        style={{ background: color }}
      >
        <div
          ref={downloadRef}
          className='relative top-0 left-0 w-full h-screen'
        >
          <DynamicBackground type={background} />
          {/* <CustomBackground type={background} /> */}
          <Image
            src='/img/logo.svg'
            alt='Teddies'
            width={450}
            height={228}
            className='teddies-logo-home absolute top-0 bottom-1/3 left-0 right-0 m-auto pointer-events-none'
          />
          <TeddiesPreview />
          <div className='absolute left-12 bottom-[120px]'>
            <ProfileCard isProfilePage={isProfilePage} />
          </div>
        </div>
        {isProfilePage ? (
          <FooterBar downloadProfile={handleDownload} generating={generating} />
        ) : null}
      </div>

      {isProfilePage ? <SecondSection /> : <SecondSectionView />}
    </main>
  );
}
