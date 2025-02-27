import { Plus } from 'lucide-react';

const AddTeddiesSmallCard = ({
  onClick,
  className,
}: {
  onClick?: any;
  className?: string;
}) => {
  return (
    <div
      className={`${className} aspect-square relative cursor-pointer flex center hover:-translate-y-1 transition-all`}
      onClick={onClick}
    >
      <div
        className='absolute top-0 left-0 w-full h-full object-fill'
        style={{
          clipPath: 'url(/elements/action-box.svg)',
          maskImage: 'url(/elements/action-box.svg)',
          maskMode: 'alpha',
          maskRepeat: 'no-repeat',
          maskPosition: 'center',
          maskSize: '100%',
          background: '#333',
        }}
      />
      <Plus className='text-primary relative z-10' />
    </div>
  );
};

export default AddTeddiesSmallCard;
