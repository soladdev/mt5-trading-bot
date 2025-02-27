import { imageLoader } from '@/lib/utils';
import Image from 'next/image';
import React, { ReactElement } from 'react';

const Button2 = ({
  content,
  onClick,
}: {
  content: ReactElement;
  onClick?: any;
}) => {
  return (
    <div onClick={onClick} className='relative select-none'>
      <div className='px-5 py-3 min-h-[75px] flex center btn-2-animation'>
        <Image
          src='/elements/btn2-bg.png'
          alt=''
          width={184}
          height={73}
          className='w-full h-full object-fill pointer-events-none absolute left-0 top-0'
        />
        <div className='relative z-10 cursor-default'>{content}</div>
      </div>
      <Image
        src='/elements/shadow-btn2.svg'
        alt=''
        width={120}
        height={6}
        className='pointer-events-none absolute top-[110%] left-0 right-0 mx-auto transition-all btn2-shadow'
      />
    </div>
  );
};

export default Button2;
