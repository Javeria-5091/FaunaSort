import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Images, ArrowUpDown } from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../constants';
import type { FaunaCategory, HistoryItem } from '../types';
import { formatConfidencePercent, formatShortDate } from '../utils/format';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { CategoryIcon } from '../components/CategoryBadge';
import { SafeImage } from '../components/SafeImage';
import { GallerySkeleton } from '../components/Skeletons';

interface GalleryPageProps {
  history: HistoryItem[];
  isHydrating: boolean;
  selectedCategory: FaunaCategory | null;
  onSelectCategory: (category: FaunaCategory | null) => void;
  onSelectItem: (item: HistoryItem) => void;
  onGoToClassify: () => void;
}

const CATEGORY_BLURB: Record<FaunaCategory, string> = {
  Pets: 'Domestic companions such as cats, dogs, rabbits, and hamsters.',
  Birds: 'Feathered wildlife and pet birds from songbirds to raptors.',
  Ocean_Animals: 'Marine creatures including fish, dolphins, turtles, and rays.',
  Other: 'Other animals or images falling below the 70% confidence threshold.',
};

export function GalleryPage({
  history,
  isHydrating,
  selectedCategory,
  onSelectCategory,
  onSelectItem,
  onGoToClassify,
}: GalleryPageProps) {
  const [sortBy, setSortBy] = useState<'newest' | 'confidence'>('newest');

  const categoryStats = useMemo(() => {
    const map: Record<
      FaunaCategory,
      { items: HistoryItem[]; cover: string; avgConfidence: number }
    > = {
      Pets: { items: [], cover: '', avgConfidence: 0 },
      Birds: { items: [], cover: '', avgConfidence: 0 },
      Ocean_Animals: { items: [], cover: '', avgConfidence: 0 },
      Other: { items: [], cover: '', avgConfidence: 0 },
    };

    for (const item of history) {
      map[item.category].items.push(item);
      if (!map[item.category].cover && item.thumbnailUrl) {
        map[item.category].cover = item.thumbnailUrl;
      }
    }

    for (const cat of CATEGORY_ORDER) {
      const list = map[cat].items;
      if (list.length > 0) {
        map[cat].avgConfidence =
          list.reduce((sum, i) => sum + i.confidence, 0) / list.length;
      }
    }

    return map;
  }, [history]);

  const activeItems = useMemo(() => {
    if (!selectedCategory) return [];
    const list = [...categoryStats[selectedCategory].items];
    if (sortBy === 'confidence') {
      list.sort((a, b) => b.confidence - a.confidence);
    } else {
      list.sort(
        (a, b) =>
          new Date(b.classifiedAt).getTime() - new Date(a.classifiedAt).getTime()
      );
    }
    return list;
  }, [categoryStats, selectedCategory, sortBy]);

  if (isHydrating) {
    return <GallerySkeleton />;
  }

  if (selectedCategory) {
    const meta = CATEGORY_META[selectedCategory];
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2563EB]/15 bg-white/80 text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:border-[#38BDF8]/20 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
              aria-label="Back to all categories"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${meta.orbClass}`}>
              <CategoryIcon category={selectedCategory} className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
                {meta.label}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {activeItems.length} {activeItems.length === 1 ? 'image' : 'images'} sorted
              </p>
            </div>
          </div>

          {activeItems.length > 1 && (
            <button
              type="button"
              onClick={() => setSortBy((prev) => (prev === 'newest' ? 'confidence' : 'newest'))}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-[#2563EB]/15 bg-white/80 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] dark:border-[#38BDF8]/20 dark:bg-[#162033] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              Sort: {sortBy === 'newest' ? 'Newest' : 'Confidence'}
            </button>
          )}
        </div>

        {activeItems.length === 0 ? (
          <section className="glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl ${meta.orbClass}`}>
              <CategoryIcon category={selectedCategory} className="h-8 w-8" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-[#0F172A] dark:text-white">
              No {meta.label.toLowerCase()} yet
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#64748B] dark:text-[#94A3B8]">
              When you classify an image into {meta.label}, it will appear in this gallery automatically.
            </p>
            <button
              type="button"
              onClick={onGoToClassify}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Classify an image
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {activeItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="glass-card group overflow-hidden rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
              >
                <div className="relative aspect-square overflow-hidden bg-[#EFF6FF] dark:bg-[#0F172A]">
                  <SafeImage
                    src={item.thumbnailUrl}
                    alt={item.filename}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    fallback={
                      <div className={`flex h-full w-full items-center justify-center ${meta.orbClass}`}>
                        <CategoryIcon category={item.category} className="h-10 w-10 opacity-90" />
                      </div>
                    }
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-[#0F172A]/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white backdrop-blur-xs">
                    {formatConfidencePercent(item.confidence)}
                  </span>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                    {item.filename}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {formatShortDate(item.classifiedAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          Gallery & Categories
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          Browse your sorted images organized by category. Cover photos come strictly from your real classifications.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {CATEGORY_ORDER.map((category) => {
          const meta = CATEGORY_META[category];
          const info = categoryStats[category];
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className="glass-card group flex flex-col overflow-hidden rounded-3xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
            >
              <div className="relative h-44 w-full overflow-hidden">
                {info.cover ? (
                  <>
                    <SafeImage
                      src={info.cover}
                      alt={`${meta.label} latest classification`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallback={
                        <div className={`flex h-full w-full items-center justify-center ${meta.orbClass}`}>
                          <CategoryIcon category={category} className="h-14 w-14 text-white/90 transition-transform duration-300 group-hover:scale-110" />
                        </div>
                      }
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/20 to-transparent" />
                  </>
                ) : (
                  <div className={`flex h-full w-full items-center justify-center ${meta.orbClass}`}>
                    <CategoryIcon category={category} className="h-14 w-14 text-white/90 transition-transform duration-300 group-hover:scale-110" />
                  </div>
                )}

                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
                      <CategoryIcon category={category} className="h-4.5 w-4.5 text-white" />
                    </span>
                    <h2 className="font-display text-xl font-bold drop-shadow-xs">
                      {meta.label}
                    </h2>
                  </div>
                  <span className="rounded-full bg-white/22 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                    <AnimatedCounter value={info.items.length} />
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  {CATEGORY_BLURB[category]}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#2563EB]/10 pt-3 text-xs font-semibold dark:border-[#38BDF8]/12">
                  <span className="text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
                    <Images className="h-3.5 w-3.5" aria-hidden="true" />
                    {info.items.length > 0
                      ? `Avg ${formatConfidencePercent(info.avgConfidence)}`
                      : 'Empty'}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${meta.textClass}`}>
                    Open gallery
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
