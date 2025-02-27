import Image from 'next/image';

const AttributeCard = ({
  background,
  attribute,
  type,
  number,
}: {
  background?: string;
  attribute: string;
  type: string;
  number: number;
}) => {
  return (
    <div className='relative transition-colors duration-300 py-3 pr-4 pl-6'>
      <Image
        src='/elements/attribute-bg.png'
        width={300}
        height={100}
        alt=''
        className='absolute left-0 top-0 right-0 bottom-0 m-auto object-fill w-full h-full'
      />
      <div className='hover:opacity-75 duration-300	transition-opacity flex flex-col gap-0 relative z-10'>
        <p className='font-bold text-sm xl:text-base max-w-[210px] truncate'>
          {attribute}
        </p>
        <div className='flex gap-2 justify-between'>
          <p className='text-sm'>{type}</p>
          <p className='font-title xl:text-3xl'>{number}%</p>
        </div>
      </div>
    </div>
  );
};

export default AttributeCard;
