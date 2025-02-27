import dynamic from 'next/dynamic';

const DynamicBackground = dynamic(() => import('./CustomBackground'), {
  loading: () => <p></p>,
  ssr: false,
});

export default DynamicBackground;
