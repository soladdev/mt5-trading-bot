'use client';

import Image from 'next/image';
import { useState } from 'react';
import ChangeBackground from '../actions/ChangeBackground';
import ChangeTeddies from '../actions/ChangeTeddies';
import ChangeColor from '../actions/ChangeColor';
import Loader from '../Loader';

const FooterBar = ({ downloadProfile, generating }: any) => {
  const [toggleAction, setToggleAction] = useState(true);

  const handleDownload = () => {
    downloadProfile();
  };

  const handleToggleActions = () => {
    setToggleAction(prev => !prev);
  };

  return (
    <div
      className='absolute -bottom-1 left-0 right-0'
      style={{
        animation:
          '1s cubic-bezier(0.165, 0.84, 0.44, 1) 0s 1 normal forwards running fade-in-up',
        opacity: 0,
      }}
    >
      <Image
        src='/elements/footer-bar.png'
        alt=''
        width={1920}
        height={100}
        className='object-fill pointer-events-none w-full h-[90px]'
      />
      <div className='container absolute left-0 right-0 top-0 mx-auto'>
        <div className='absolute right-0 -top-2'>
          <Image
            src={
              toggleAction
                ? '/elements/actions-close.svg'
                : '/elements/actions.svg'
            }
            alt=''
            width={110}
            height={48}
            className='cursor-pointer animate-pulse'
            onClick={handleToggleActions}
          />
        </div>
        {!generating ? (
          <Image
            src='/elements/download.svg'
            alt=''
            width={77}
            height={41}
            className='absolute lg:left-0 xl:left-auto xl:right-[85px] lg:-top-2 xl:top-0 cursor-pointer'
            onClick={handleDownload}
          />
        ) : (
          <Loader className='absolute lg:left-0 xl:left-auto xl:right-[85px] lg:-top-2 xl:top-1 text-black h-8 w-8 mr-5' />
        )}
      </div>
      <div className='container absolute top-3 bottom-0 left-0 right-0 m-auto flex items-center h-fit select-none'>
        <div className='relative font-title lg:hidden xl:block flex items-center'>
          Scroll to explore your collection
          <div
            className='absolute left-[calc(100%+10px)] top-0 bottom-0'
            style={{ width: '18px', height: 'auto' }}
          >
            <svg
              id='scroll-mouse'
              viewBox='0 0 247 390'
              xmlns='http://www.w3.org/2000/svg'
              xmlnsXlink='http://www.w3.org/1999/xlink'
              style={{
                fillRule: 'evenodd',
                clipRule: 'evenodd',
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                strokeMiterlimit: 1.5,
              }}
            >
              <path
                id='wheel'
                d='M123.359,79.775l0,72.843'
                style={{ fill: 'none', stroke: '#1c1c1c', strokeWidth: '20px' }}
              />
              <path
                d='M236.717,123.359c0,-62.565 -50.794,-113.359 -113.358,-113.359c-62.565,0 -113.359,50.794 -113.359,113.359l0,143.237c0,62.565 50.794,113.359 113.359,113.359c62.564,0 113.358,-50.794 113.358,-113.359l0,-143.237Z'
                style={{ fill: 'none', stroke: '#1c1c1c', strokeWidth: '20px' }}
              />
            </svg>
          </div>
        </div>
      </div>
      <div className='drop-shadow-[2px_3px_0px_rgba(51,51,51,1)] absolute left-0 right-0 m-auto top-2 bottom-0 w-fit h-fit z-0 select-none'></div>
      <div
        className={`${
          toggleAction
            ? 'translate-y-5 opacity-100'
            : 'translate-y-full opacity-0'
        } absolute left-0 bottom-0 right-0 mx-auto flex center pointer-events-none transition-all duration-500`}
      >
        <div className='translate-x-4 relative z-0'>
          <ChangeBackground />
        </div>
        <div className='relative z-10'>
          <ChangeTeddies />
        </div>
        <div className='-translate-x-4 relative z-0'>
          <ChangeColor />
        </div>
      </div>
    </div>
  );
};

export default FooterBar;
