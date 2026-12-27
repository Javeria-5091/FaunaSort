import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface AnimatedCounterProps {
  value: number;
  className?: string;
}

export function AnimatedCounter({ value, className = '' }: AnimatedCounterProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [bump, setBump] = useState(false);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      if (!prefersReducedMotion) {
        setBump(false);
        const frame = window.requestAnimationFrame(() => setBump(true));
        const timer = window.setTimeout(() => setBump(false), 360);
        return () => {
          window.cancelAnimationFrame(frame);
          window.clearTimeout(timer);
        };
      }
    }
  }, [value, prefersReducedMotion]);

  return (
    <span
      className={`inline-block font-mono tabular-nums ${bump ? 'animate-count-bump' : ''} ${className}`}
    >
      {value}
    </span>
  );
}
