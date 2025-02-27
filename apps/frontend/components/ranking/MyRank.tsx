import { extractColorFromImageName } from '@/lib/utils';
import Image from 'next/image';
import BadgeCard from '../cards/BadgeCard';
import SmallCard from '../cards/SmallCard';
import { SingleUserRank } from './RankingTable';

const MyRank = ({ me }: { me: SingleUserRank }) => {
  return (
    <div
      id='my-rank'
      className='w-full h-[70px] rounded-2xl px-6 py-2 fixed bottom-12 2xl:bottom-16 left-0 right-0 max-w-[1000px] 2xl:max-w-[1350px] mx-auto border-secondary bg-[#FFF2EB] border-2 drop-shadow-[0px_0px_4px_rgba(237,83,146,1)] grid grid-cols-5 gap-2 items-center z-20 '
      style={{
        animation: `
          fade-in-up 0.6s cubic-bezier(0.165, 0.84, 0.44, 1) 0.5s 1 normal forwards,
          my-rank-animation 2s infinite ease-in-out 1s
        `,
        opacity: 0,
      }}
    >
      <div className='flex items-center gap-2'>
        <p className='font-title text-2xl min-w-[50px]'>#{me.rank}</p>
        <BadgeCard
          img={me.rarestBadge?.imageUrl || '/img/badge1.png'}
          name={me.rarestBadge?.name}
          className='max-w-[48px] shrink-0'
        />
      </div>

      {me && me.diplayedNftsMints && (
        <div className='flex items-center gap-2'>
          <SmallCard
            img={me.diplayedNftsMints[0] || '/img/test-teddies-86C69E.png'}
            imgBackground={extractColorFromImageName(me.diplayedNftsMints[0])}
            className='w-[48px] cursor-default pointer-events-none shrink-0'
          />
          <p className='font-title text-2xl max-w-full truncate'>
            {me.username}
          </p>
        </div>
      )}

      <div className='flex center flex-col gap-1'>
        <p className='leading-none font-medium text-sm'>NFT Owned</p>
        <p className='font-title text-2xl leading-none'>{me.ownedNftsMints}</p>
      </div>

      <div className='flex center flex-col gap-1'>
        <p className='leading-none font-medium text-sm'>Rank Points</p>
        <p className='font-title text-2xl leading-none'>{me.points}</p>
      </div>
      {me.twitterUsername ? (
        <a
          href={`https://x.com/${me.twitterUsername}`}
          target='_blank'
          rel='noopener noreferrer'
          className='flex center'
          // onClick={e => e.stopPropagation()}
        >
          <i className='bi bi-twitter-x text-secondary transition-colors text-2xl' />
        </a>
      ) : null}

      <Image
        src='/elements/glow-pink.svg'
        alt=''
        width={36}
        height={36}
        className='absolute right-[99%] top-[78%] z-10 pointer-events-none'
      />
      <Image
        src='/elements/glow-pink.svg'
        alt=''
        width={36}
        height={36}
        className='absolute left-[99%] bottom-[78%] z-10 pointer-events-none'
        style={{ transform: 'scale(-1, -1)' }}
      />
    </div>
  );
};

export default MyRank;
