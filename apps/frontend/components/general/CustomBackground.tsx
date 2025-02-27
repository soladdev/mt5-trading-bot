'use client';
import { BackgroundTypes } from '@/utils/backgrounds';
import gsap from 'gsap';
import React, { useEffect, useMemo, useRef } from 'react';
import { useCollector } from '../providers/CollectorProvider';

interface Size {
  width: number;
  height: number;
}

interface ShapeProps {
  type: BackgroundTypes; // Assuming BackgroundTypes is already defined elsewhere as an enum or union type.
}

interface CustomBackgroundProps {
  type: BackgroundTypes;
}
const NUM_SHAPES = 20;
const MIN_SIZE = 50;
const MAX_SIZE = 300;

const randomSize = () =>
  Math.floor(Math.random() * (MAX_SIZE - MIN_SIZE + 1)) + MIN_SIZE;

const randomScale = () => 0.3 + Math.random() * (1.5 - 0.3);

const useAnimateShape = (
  ref: React.RefObject<SVGSVGElement>,
  initialSize: Size
) => {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const { width, height } = initialSize;
    let posX = Math.random() * (window.innerWidth - width);
    let posY = Math.random() * (window.innerHeight - height);
    let dx = (Math.random() - 0.5) * 2;
    let dy = (Math.random() - 0.5) * 2;

    gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: 0.5 });
    const updatePosition = () => {
      posX += dx;
      posY += dy;

      if (posX <= 0 || posX + width >= window.innerWidth) dx *= -1;
      if (posY <= 0 || posY + height >= window.innerHeight) dy *= -1;

      gsap.set(element, { x: posX, y: posY, rotation: '+=0.1' });
      requestAnimationFrame(updatePosition);
    };
    updatePosition();

    const scaleElement = () => {
      const scaleValue = randomScale();
      gsap.to(element, {
        scale: scaleValue,
        duration: 1,
        onComplete: scaleElement,
      });
    };
    scaleElement();

    return () => {
      gsap.killTweensOf(element);
      gsap.killTweensOf(scaleElement);
    };
  }, [initialSize]);
};

const Shape = React.memo(({ type }: ShapeProps) => {
  const shapeRef = useRef<SVGSVGElement>(null);
  const size = useMemo(
    () => ({ width: randomSize(), height: randomSize() }),
    []
  );

  useAnimateShape(shapeRef, size);

  const renderShape = () => {
    switch (type) {
      case 'circle':
        return (
          <svg
            ref={shapeRef}
            width={size.width}
            height={size.height}
            viewBox='0 0 100 100'
            className='absolute mix-blend-multiply'
          >
            <circle cx='50' cy='50' r='50' fill='rgba(255,255,255,0.3)' />
          </svg>
        );
      case 'triangle':
        return (
          <svg
            ref={shapeRef}
            width={size.width}
            height={size.height * 0.8}
            viewBox='0 0 239 212'
            fill='none'
            className='absolute mix-blend-multiply'
          >
            <path
              d='M102.051 10.3696C109.749 -2.96369 128.994 -2.96371 136.692 10.3696L235.418 181.37C243.116 194.703 233.494 211.37 218.098 211.37L20.6442 211.37C5.24823 211.37 -4.37431 194.703 3.3237 181.37L102.051 10.3696Z'
              fill='rgba(255,255,255,0.3)'
            />
          </svg>
        );
      default:
        // Add more shapes or a default placeholder
        return null;
    }
  };

  return renderShape();
});
Shape.displayName = 'Shape';

const CustomBackground = ({ type }: CustomBackgroundProps) => {
  const {
    profile: { background },
  } = useCollector();

  return (
    <div className='w-full h-screen overflow-hidden absolute top-0 left-0 z-0 pointer-events-none'>
      {type !== 'blank' &&
        Array.from({ length: NUM_SHAPES }, (_, index) => (
          <Shape key={`shape-${type}-${index}`} type={type} />
        ))}
    </div>
  );
};

export default CustomBackground;
