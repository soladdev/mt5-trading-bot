'use client';

import { ScrollArea } from '@/components/ui/scroll-area';
import { colors } from '@/utils/colors';
import Image from 'next/image';
import SmallCard from '../cards/SmallCard';
import { Profile, useCollector } from '../providers/CollectorProvider';
import { imageLoader } from '@/lib/utils';

const ChangeColor = () => {
  const {
    profile: { color },
    setProfile,
  } = useCollector();

  const handleSelectColor = (color: string) => {
    setProfile((prev: Profile) => ({ ...prev, color }));
  };

  return (
    <div className='relative w-[275px] px-6 py-5'>
      <Image
        src='/elements/changecolor-bg.png'
        alt=''
        width={301}
        height={163}
        className='w-full h-full object-fill absolute top-0 left-0 pointer-events-none z-0'
      />
      <div className='relative z-10'>
        <div className='flex items-center gap-2 mb-1'>
          <p className='font-title text-xl'>Select Color</p>
        </div>
        <ScrollArea className='w-full'>
          <div className='grid grid-cols-5 gap-1 pointer-events-auto h-[110px] mb-1'>
            {colors.map((item, index) => (
              <SmallCard
                key={index}
                bg={item}
                className={`${
                  index === 0
                    ? 'drop-shadow-[1px_2px_0px_rgba(51,51,51,1)]'
                    : ''
                }`}
                onClick={() => handleSelectColor(item)}
                checked={item === color}
              />
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default ChangeColor;
