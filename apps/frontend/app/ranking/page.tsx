import { auth } from '@/auth';
import RankingTable from '@/components/ranking/RankingTable';
import Image from 'next/image';
import { fetcher } from '../../lib/utils';
import RankingTopImages from '@/components/ranking/RankingTopImages';
import MyRank from '@/components/ranking/MyRank';
export const revalidate = 60;
export default async function Ranking() {
  const session = await auth();
  const data = await fetcher(`/api/leaderboard`, session?.user.token);
  const topUsers = data.topUsers;
  const me = data.userRanking;
  // if (me.ranking && me.ranking <= 100) {
  //   topUsers.push(me);
  // }
  return (
    <main className='min-h-screen relative'>
      <Image
        src='/elements/ranking-shape-bg.svg'
        alt=''
        width={1920}
        height={1080}
        className='fixed -top-[22vw] left-0 right-0 w-full pointer-events-none'
        priority
      />
      <Image
        src='/elements/ranking-shape-bg.svg'
        alt=''
        width={1920}
        height={1080}
        className='fixed bottom-[5vw] left-0 right-0 w-full pointer-events-none'
        priority
        style={{ transform: 'scale(-1, 1)' }}
      />
      <div className='container pt-36 relative z-10 max-w-[1000px] 2xl:max-w-[1300px]'>
        <div className='flex justify-between gap-2 items-end'>
          <h1 className='font-title text-6xl mb-1'>Leaderboard</h1>
          <RankingTopImages topUsers={topUsers.slice(0, 3)} />
        </div>
        <RankingTable ranking={topUsers} />
        {session && <MyRank me={me} />}
      </div>
    </main>
  );
}
