import { useRouter } from 'next/navigation';
import BadgeCard from '../cards/BadgeCard';
import SmallCard from '../cards/SmallCard';
import { extractColorFromImageName } from '@/lib/utils';

const RankingRow = ({
  background,
  wallet,
  rank,
  badge,
  img,
  name,
  nftOwned,
  rankPoints,
  twitterLink,
  animation,
}: {
  background: string;
  wallet: string;
  rank: string;
  badge: any;
  img: string;
  name: string;
  nftOwned: number;
  rankPoints: number;
  twitterLink?: string;
  animation: string;
}) => {
  const router = useRouter();

  const handleRedirectProfile = (profile: string) => {
    router.push(`/collectors/${profile}`);
  };

  return (
    <div
      onClick={() => handleRedirectProfile(wallet)}
      className='w-full h-[65px] rounded-2xl px-6 py-2 grid grid-cols-5 gap-2 relative z-0 hover:z-10 hover:w-[102%] transition-all cursor-pointer'
      style={{
        background,
        color: background === '#292929' ? '#FFFFFF' : '',
        opacity: 0,
        animation: animation,
      }}
    >
      <div className='flex items-center gap-2'>
        <p className='font-title text-2xl min-w-[50px]'>{rank}</p>
        <BadgeCard
          img={badge?.imageUrl}
          name={badge?.name}
          className='max-w-[48px] shrink-0'
        />
      </div>

      <div className='flex items-center gap-2'>
        <SmallCard
          img={img}
          imgBackground={extractColorFromImageName(img)}
          className='w-[48px] cursor-default pointer-events-none shrink-0'
        />
        <p className='font-title text-2xl max-w-full truncate'>{name}</p>
      </div>

      <div className='flex center flex-col gap-1'>
        <p className='leading-none font-medium text-sm'>NFT Owned</p>
        <p className='font-title text-2xl leading-none'>{nftOwned}</p>
      </div>

      <div className='flex center flex-col gap-1'>
        <p className='leading-none font-medium text-sm'>Rank Points</p>
        <p className='font-title text-2xl leading-none'>{rankPoints}</p>
      </div>

      {twitterLink ? (
        <a
          href={twitterLink}
          target='_blank'
          rel='noopener noreferrer'
          className='flex center'
          onClick={e => e.stopPropagation()}
        >
          <i className='bi bi-twitter-x text-secondary transition-colors text-2xl' />
        </a>
      ) : null}
    </div>
  );
};

export default RankingRow;
