import Image from 'next/image';
import DynamicBackground from './DynamicCustomBackground';

const MobileView = () => {
  return (
    <div className='flex flex-col gap-2 justify-between items-center h-screen py-6'>
      <DynamicBackground type='triangle' />
      <Image
        src='/img/logo.svg'
        alt='Teddies'
        width={159}
        height={80}
        className='pointer-events-none relative z-20'
      />
      <div className='flex flex-col gap-6 center relative z-20'>
        <div className='bg-[#FEE8A5] rounded-xl font-title px-6 py-4 max-w-[260px] text-center drop-shadow-[4px_5px_0px_rgba(51,51,51,1)]'>
          <h3>The website is viewable on desktop only.</h3>
        </div>
        <Image
          src='/elements/mobile-img.png'
          alt='Teddies'
          width={220}
          height={425}
          className='pointer-events-none'
        />
      </div>
    </div>
  );
};

export default MobileView;
