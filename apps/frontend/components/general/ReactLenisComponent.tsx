'use client';

import { ReactLenis } from '@studio-freight/react-lenis';
import { createContext, useContext, useEffect, useRef } from 'react';

export const LenisContext = createContext<{ current: any | false }>({
  current: null,
});

export const useLenis = () => useContext(LenisContext);

const ReactLenisComponent = ({ children }: any) => {
  const lenisRef = useRef<any>(null);

  useEffect(() => {
    const preventZoom = (event: any) => {
      if (
        event.ctrlKey &&
        (event.key === '+' || event.key === '-' || event.key === '=')
      ) {
        event.preventDefault();
      }
    };

    const preventZoomWheel = (event: any) => {
      if (event.ctrlKey) {
        event.preventDefault();
      }
    };

    // Add event listener when component is mounted
    document.addEventListener('keydown', preventZoom);
    document.addEventListener('wheel', preventZoomWheel, { passive: false });

    return () => {
      document.removeEventListener('keydown', preventZoom);
      document.removeEventListener('wheel', preventZoomWheel);
    };
  }, []);

  return (
    <LenisContext.Provider value={lenisRef}>
      <ReactLenis ref={lenisRef} root>
        {children}
      </ReactLenis>
    </LenisContext.Provider>
  );
};

export default ReactLenisComponent;
