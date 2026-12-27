import { Bird, Compass, Fish, PawPrint } from 'lucide-react';
import { CATEGORY_META } from '../constants';
import type { FaunaCategory } from '../types';

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: FaunaCategory;
  className?: string;
}) {
  switch (category) {
    case 'Pets':
      return <PawPrint className={className} aria-hidden="true" />;
    case 'Birds':
      return <Bird className={className} aria-hidden="true" />;
    case 'Ocean_Animals':
      return <Fish className={className} aria-hidden="true" />;
    case 'Other':
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
}

interface CategoryBadgeProps {
  category: FaunaCategory;
  rawCategory?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CategoryBadge({
  category,
  rawCategory,
  size = 'md',
}: CategoryBadgeProps) {
  const meta = CATEGORY_META[category];
  const displayLabel =
    rawCategory && rawCategory.trim().length > 0 ? rawCategory : meta.label;

  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-sm font-semibold gap-2 rounded-full'
      : size === 'sm'
      ? 'px-2 py-0.5 text-xs font-medium gap-1.5 rounded-full'
      : 'px-2.5 py-1 text-xs font-semibold gap-1.5 rounded-full';

  const iconClass = size === 'lg' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 ${sizeClass} ${meta.badgeClass}`}
    >
      <CategoryIcon category={category} className={iconClass} />
      <span>{displayLabel}</span>
    </span>
  );
}
