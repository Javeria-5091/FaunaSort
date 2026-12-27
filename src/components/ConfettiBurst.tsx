import React, { useMemo } from 'react';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface ConfettiPiece {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  width: number;
  height: number;
  delay: string;
  duration: string;
  radius: string;
}

const BLUE_CONFETTI_COLORS = [
  '#2563EB',
  '#38BDF8',
  '#60A5FA',
  '#4F46E5',
  '#818CF8',
  '#0EA5E9',
  '#BAE6FD',
  '#FFFFFF',
];

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

export function ConfettiBurst({ burstKey }: { burstKey: string }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const pieces = useMemo<ConfettiPiece[]>(() => {
    let seedBase = 1;
    for (let i = 0; i < burstKey.length; i++) {
      seedBase += burstKey.charCodeAt(i) * (i + 1);
    }

    return Array.from({ length: 22 }, (_, i) => {
      const r1 = deterministicRand(seedBase + i * 3.1);
      const r2 = deterministicRand(seedBase + i * 7.7);
      const r3 = deterministicRand(seedBase + i * 11.3);
      const angle = (Math.PI * 2 * i) / 22 + (r1 - 0.5) * 0.45;
      const dist = 54 + r2 * 76;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 14;
      const isDot = i % 4 === 0;

      return {
        id: i,
        tx: `${tx.toFixed(1)}px`,
        ty: `${ty.toFixed(1)}px`,
        rot: `${Math.round((r3 - 0.5) * 520)}deg`,
        color: BLUE_CONFETTI_COLORS[i % BLUE_CONFETTI_COLORS.length],
        width: isDot ? 7 : 6 + Math.round(r1 * 5),
        height: isDot ? 7 : 4 + Math.round(r2 * 4),
        delay: `${Math.round(r3 * 110)}ms`,
        duration: `${Math.round(880 + r2 * 380)}ms`,
        radius: isDot ? '9999px' : '2px',
      };
    });
  }, [burstKey]);

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-20"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute left-1/2 top-1/2 block shadow-xs"
          style={
            {
              width: p.width,
              height: p.height,
              backgroundColor: p.color,
              borderRadius: p.radius,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
              '--delay': p.delay,
              '--dur': p.duration,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
