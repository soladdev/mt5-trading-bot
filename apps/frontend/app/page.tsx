import { auth } from '@/auth';
import DynamicBackground from '@/components/general/DynamicCustomBackground';
import WelcomeAnimation from '@/components/landing/WelcomeAnimation';
import SocialButtons from '@/components/navigation/SocialButtons';
import Image from 'next/image';

export default async function Home() {
  const session = await auth();
  return (
    <main>
      <div
        className='relative w-screen h-screen overflow-hidden'
        style={{ backgroundColor: '#FFE49F' }}
      >
        <div className='absolute inset-0'></div>
        <Image
          src='/elements/landing-bg.png'
          alt='Teddies'
          width={750}
          height={900}
          quality={100}
          className='absolute pointer-events-none right-0 top-0 bottom-0 object-fit h-full w-fit z-0 opacity-50'
          style={{
            animation: '4s cubic-bezier(.11,.73,.33,.94) infinite',
          }}
        />
        <DynamicBackground type='circle' />
        <Image
          src='/img/logofull.svg'
          alt='Teddies'
          width={500}
          height={500}
          quality={100}
          className='absolute top-0 bottom-0 left-0 right-0 m-auto pointer-events-none z-1'
          style={{
            animation: 'perspective 6s cubic-bezier(.11,.73,.33,.94) infinite',
          }}
        />
        <img
          src='/elements/sign.gif'
          alt='Teddies'
          width={423}
          height={356}
          className='absolute bottom-0 left-4 pointer-events-none max-w-[300px] lg:max-w-[450px] xl:max-w-[650px] z-20'
        />
        <div className='container flex center flex-col gap-4 absolute left-0 bottom-0 right-0 mx-auto pb-12 z-20'>
          <SocialButtons />
          <div className='drop-shadow-[3px_4px_0px_rgba(51,51,51,1)] relative z-20 flex'></div>
        </div>
      </div>
      <WelcomeAnimation session={session} />
    </main>
  );
}
