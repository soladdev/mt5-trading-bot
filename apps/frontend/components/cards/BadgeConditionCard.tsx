import { extractColorFromImageName, getLoader } from '@/lib/utils';
import Image from 'next/image';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import ModalTeddiesView from '../sections/ModalTeddiesView';
import { useCollector } from '../providers/CollectorProvider';

const BadgeConditionCard = ({
  title,
  description,
  teddies,
  points,
  totalPoints,
  met,
}: {
  title: string;
  description: string;
  teddies: string[];
  points: number;
  totalPoints: number;
  met?: boolean;
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const { ownedTeddies } = useCollector();
  const [selectedTeddy, setSelectedTeddy] = useState(null);

  const openModalTeddies = (teddy: any) => {
    setSelectedTeddy(teddy);
  };

  const closeModalTeddies = () => {
    setSelectedTeddy(null);
  };

  const calculateHeight = (teddiesLength: number) => {
    if (teddiesLength <= 5) {
      return 'h-[50px]';
    } else if (teddiesLength <= 10) {
      return 'h-[110px]';
    } else {
      return 'h-[165px]';
    }
  };

  const containerHeightClass = calculateHeight(teddies.length);

  const handleImageLoaded = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
  };

  return (
    <div
      className={`w-full px-4 py-5 rounded-2xl bg-white flex items-start gap-2 justify-between max-w-[600px] transition-all`}
      style={{ opacity: met ? '1' : '0.5' }}
    >
      {selectedTeddy &&
        createPortal(
          <ModalTeddiesView
            teddy={selectedTeddy}
            onClose={closeModalTeddies}
          />,
          document.body // Monta il popup direttamente nel body
        )}
      <div>
        <p className='leading-none text-sm mb-1'>{description}</p>
        <p className='text-lg font-bold leading-none max-w-[280px]'>{title}</p>
        <p className='text-lg font-title text-[#BABABA] text-left leading-tight'>
          + {points} {teddies.length > 0 ? 'each' : 'points'}
        </p>
      </div>
      <div className='flex flex-col w-[190px]'>
        <div
          data-lenis-prevent
          className={`flex items-center relative ${containerHeightClass} ${teddies.length > 15 ? 'scrollbar overflow-y-scroll' : 'overflow-y-hidden'} overflow-x-hidden`}
        >
          {teddies.map((item, index) => {
            const loader = getLoader(item);
            const row = Math.floor(index / 5);
            const col = index % 5;
            return (
              <div
                key={index}
                className={`teddy rounded-lg h-[50px] w-[50px] cursor-pointer absolute group overflow-visible hover:!z-[100] hover:!scale-105 transition-transform`}
                style={{
                  background: extractColorFromImageName(item),
                  top: row * 55,
                  left: col * 30,
                  zIndex: 10 - index,
                }}
                onClick={() =>
                  openModalTeddies(
                    ownedTeddies.find((v: any) => v.imageUrl === item)
                  )
                }
              >
                {isLoading && (
                  <div className='absolute inset-0 flex items-center justify-center'>
                    <Image
                      src='/img/placeholder.webp'
                      alt='Loading...'
                      width={50}
                      height={50}
                      className='w-full h-full object-cover pointer-events-none'
                    />
                  </div>
                )}
                <Image
                  loader={loader}
                  src={item}
                  alt='Teddies'
                  width={50}
                  height={50}
                  className={`w-full h-full object-cover pointer-events-none transition-transform ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                  onLoad={handleImageLoaded}
                  onError={handleImageError}
                  priority={false}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BadgeConditionCard;
