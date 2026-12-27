import { useEffect, useState } from 'react';
import { CATEGORY_META } from '../constants';
import type { FaunaCategory } from '../types';
import { formatConfidencePercent } from '../utils/format';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface ConfidenceRingProps {
  confidence: number; // 0..1
  category: FaunaCategory;
  size?: number;
  strokeWidth?: number;
}

export function ConfidenceRing({
  confidence,
  category,
  size = 112,
  strokeWidth = 9,
}: ConfidenceRingProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(confidence) ? confidence : 0));
  const [displayProgress, setDisplayProgress] = useState(
    prefersReducedMotion ? clamped : 0
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayProgress(clamped);
      return;
    }
    setDisplayProgress(0);
    const frame = window.requestAnimationFrame(() => {
      const inner = window.requestAnimationFrame(() => {
        setDisplayProgress(clamped);
      });
      return () => window.cancelAnimationFrame(inner);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [clamped, prefersReducedMotion]);

  const meta = CATEGORY_META[category];
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - displayProgress);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Classification confidence"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={meta.ringTrackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.ringStroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: prefersReducedMotion
              ? 'none'
              : 'stroke-dashoffset 820ms cubic-bezier(0.16, 1, 0.3, 1)',
            filter: `drop-shadow(0 0 6px ${meta.ringStroke}55)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-mono text-xl font-bold tabular-nums leading-none ${meta.textClass}`}>
          {formatConfidencePercent(clamped)}
        </span>
        <span className="mt-1 text-[10px] font-medium text-[#475569] dark:text-[#94A3B8]">
          Confidence
        </span>
      </div>
    </div>
  );
}
