import React from 'react';
import IconButton from '../general/IconButton';

const SocialButtons = () => {
  return (
    <div className='w-full flex center gap-4'>
      <a
        href='https://discord.com/invite/teddies'
        target='_blank'
        rel='noopener noreferrer'
      >
        <IconButton
          icon={
            <i className='bi bi-discord text-3xl group-hover:text-4xl transition-all' />
          }
        />
      </a>
      <a
        href='https://twitter.com/playteddies'
        target='_blank'
        rel='noopener noreferrer'
      >
        <IconButton
          icon={
            <i className='bi bi-twitter-x text-3xl group-hover:text-4xl transition-all' />
          }
        />
      </a>
    </div>
  );
};

export default SocialButtons;
