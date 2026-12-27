import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Clock,
  Images,
  Link2,
  MessageSquare,
  PieChart,
  Upload,
} from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../constants';
import type { ClassifyTabId, FaunaCategory, HistoryItem, PageId } from '../types';
import {
  formatConfidencePercent,
  formatShortDate,
  getLocalDateKey,
} from '../utils/format';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { CategoryBadge, CategoryIcon } from '../components/CategoryBadge';
import { HeroBanner } from '../components/HeroBanner';
import { SafeImage } from '../components/SafeImage';
import { DashboardSkeleton } from '../components/Skeletons';

interface DashboardPageProps {
  history: HistoryItem[];
  isHydrating: boolean;
  onNavigate: (page: PageId) => void;
  onOpenClassifyTab: (tab: ClassifyTabId) => void;
  onOpenGalleryCategory: (category: FaunaCategory) => void;
  onSelectItem: (item: HistoryItem) => void;
}

export function DashboardPage({
  history,
  isHydrating,
  onNavigate,
  onOpenClassifyTab,
  onOpenGalleryCategory,
  onSelectItem,
}: DashboardPageProps) {
  const [hoveredCategory, setHoveredCategory] = useState<FaunaCategory | null>(null);

  const stats = useMemo(() => {
    const counts: Record<FaunaCategory, number> = {
      Pets: 0,
      Birds: 0,
      Ocean_Animals: 0,
      Other: 0,
    };
    let confidenceSum = 0;

    for (const item of history) {
      counts[item.category] += 1;
      confidenceSum += item.confidence;
    }

    const total = history.length;
    const avgConfidence = total > 0 ? confidenceSum / total : 0;

    return { counts, total, avgConfidence };
  }, [history]);

  const donutSegments = useMemo(() => {
    const total = stats.total;
    if (total === 0) return [];
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return CATEGORY_ORDER.map((category) => {
      const count = stats.counts[category];
      const fraction = count / total;
      const dashLength = fraction * circumference;
      const dashOffset = -cumulative * circumference;
      cumulative += fraction;
      return {
        category,
        count,
        fraction,
        dashLength,
        dashOffset,
        stroke: CATEGORY_META[category].ringStroke,
      };
    }).filter((seg) => seg.count > 0);
  }, [stats]);

  const activity7Days = useMemo(() => {
    const now = new Date();
    const days: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
    const countMap = new Map<string, number>();

    for (const item of history) {
      const key = getLocalDateKey(item.classifiedAt);
      if (key) countMap.set(key, (countMap.get(key) ?? 0) + 1);
    }

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = getLocalDateKey(d);
      const label = d.toLocaleDateString([], { weekday: 'short' });
      days.push({
        key,
        label,
        count: countMap.get(key) ?? 0,
        isToday: i === 0,
      });
    }

    const maxCount = Math.max(1, ...days.map((d) => d.count));
    return { days, maxCount, totalInWeek: days.reduce((acc, d) => acc + d.count, 0) };
  }, [history]);

  const recentItems = useMemo(() => history.slice(0, 5), [history]);

  if (isHydrating) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <HeroBanner />

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenClassifyTab('single')}
          className="glass-card group flex items-center gap-3 rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] text-white shadow-sm">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#0F172A] dark:text-white truncate">
              Single Upload
            </span>
            <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              Sort 1 image
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenClassifyTab('batch')}
          className="glass-card group flex items-center gap-3 rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-white shadow-sm">
            <Images className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#0F172A] dark:text-white truncate">
              Batch Upload
            </span>
            <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              Up to 10 images
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenClassifyTab('link')}
          className="glass-card group flex items-center gap-3 rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#6366F1] text-white shadow-sm">
            <Link2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#0F172A] dark:text-white truncate">
              Image Link
            </span>
            <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              Classify by URL
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className="glass-card group flex items-center gap-3 rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2C4768] to-[#4F74A1] text-white shadow-sm">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#0F172A] dark:text-white truncate">
              Ask Chat
            </span>
            <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              Q&A & links
            </span>
          </span>
        </button>
      </section>

      {/* Summary KPI Row */}
      <section aria-label="Classification summary" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Total Sorted
          </p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-white">
            <AnimatedCounter value={stats.total} />
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Avg Confidence
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#38BDF8]">
            {stats.total > 0 ? formatConfidencePercent(stats.avgConfidence) : '—'}
          </p>
        </div>

        {CATEGORY_ORDER.map((category) => {
          const meta = CATEGORY_META[category];
          return (
            <button
              key={category}
              type="button"
              onClick={() => onOpenGalleryCategory(category)}
              className="glass-card rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                  {meta.shortLabel}
                </span>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${meta.countBgClass}`}>
                  <CategoryIcon category={category} className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className={`mt-2 text-2xl font-bold ${meta.textClass}`}>
                <AnimatedCounter value={stats.counts[category]} />
              </p>
            </button>
          );
        })}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Donut Chart */}
        <section className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <PieChart className="h-5 w-5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
                Category Distribution
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                All images sorted in this browser
              </p>
            </div>
          </div>

          {stats.total === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#2563EB]/20 bg-[#EFF6FF]/60 px-6 py-10 text-center dark:border-[#38BDF8]/20 dark:bg-[#0F172A]/45">
              <PieChart className="h-8 w-8 text-[#2563EB]/50 dark:text-[#38BDF8]/50" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#1E3A8A] dark:text-[#E2E8F0]">
                No classifications yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-[#94A3B8]">
                Sort your first animal photo to see the category breakdown chart.
              </p>
              <button
                type="button"
                onClick={() => onOpenClassifyTab('single')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                Classify an image
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                <svg viewBox="0 0 144 144" className="h-40 w-40 -rotate-90" aria-label="Category donut chart">
                  <circle
                    cx="72"
                    cy="72"
                    r="56"
                    fill="none"
                    strokeWidth="16"
                    className="stroke-[#DBEAFE] dark:stroke-[#1E293B]"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.category}
                      cx="72"
                      cy="72"
                      r="56"
                      fill="none"
                      stroke={seg.stroke}
                      strokeWidth={hoveredCategory === seg.category ? 20 : 16}
                      strokeDasharray={`${seg.dashLength} ${2 * Math.PI * 56}`}
                      strokeDashoffset={seg.dashOffset}
                      className="cursor-pointer transition-all duration-200"
                      onMouseEnter={() => setHoveredCategory(seg.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => onOpenGalleryCategory(seg.category)}
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-white leading-none">
                    {hoveredCategory ? stats.counts[hoveredCategory] : stats.total}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {hoveredCategory ? CATEGORY_META[hoveredCategory].shortLabel : 'Total'}
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5">
                {CATEGORY_ORDER.map((category) => {
                  const meta = CATEGORY_META[category];
                  const count = stats.counts[category];
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <button
                      key={category}
                      type="button"
                      onMouseEnter={() => setHoveredCategory(category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => onOpenGalleryCategory(category)}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]/60"
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.ringStroke }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]">
                        {meta.label}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]">
                        {count} ({pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 7-Day Activity */}
        <section className="glass-card rounded-3xl p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
                Last 7 Days
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {activity7Days.totalInWeek} {activity7Days.totalInWeek === 1 ? 'image' : 'images'} sorted this week
              </p>
            </div>
          </div>

          <div className="mt-6 flex h-44 items-end gap-2.5 pt-6" role="img" aria-label="Bar chart of images sorted over the last 7 days">
            {activity7Days.days.map((day) => {
              const heightPct = day.count > 0 ? Math.max(12, Math.round((day.count / activity7Days.maxCount) * 100)) : 4;
              return (
                <div key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8] min-h-[16px]">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-[38px] rounded-t-xl transition-all duration-300 ${
                        day.count > 0
                          ? day.isToday
                            ? 'bg-gradient-to-t from-[#2563EB] to-[#38BDF8] shadow-[0_6px_16px_-6px_rgba(37,99,235,0.65)]'
                            : 'bg-gradient-to-t from-[#2563EB]/75 to-[#60A5FA]/90 dark:from-[#1D4ED8] dark:to-[#38BDF8]/80'
                          : 'bg-[#DBEAFE]/70 dark:bg-[#1E293B]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${day.count}`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      day.isToday
                        ? 'text-[#2563EB] dark:text-[#38BDF8] font-semibold'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 5 Most Recent Results */}
      <section className="glass-card rounded-3xl p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
            Recent Results
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] dark:text-[#38BDF8] dark:hover:text-[#7DD3FC]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentItems.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#2563EB]/20 bg-[#EFF6FF]/60 px-6 py-10 text-center dark:border-[#38BDF8]/20 dark:bg-[#0F172A]/45">
            <Images className="h-8 w-8 text-[#2563EB]/50 dark:text-[#38BDF8]/50" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#1E3A8A] dark:text-[#E2E8F0]">
              Your recent results will appear here
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#64748B] dark:text-[#94A3B8]">
              Upload a photo, run a batch, or paste an image link—every real classification is saved locally in your browser.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#2563EB]/10 dark:divide-[#38BDF8]/12">
            {recentItems.map((item) => {
              const meta = CATEGORY_META[item.category];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="flex w-full items-center gap-3.5 py-3 px-2 -mx-2 rounded-2xl text-left transition-colors hover:bg-[#EFF6FF]/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:hover:bg-[#1E293B]/60"
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#2563EB]/12 bg-[#DBEAFE]/50 dark:border-[#38BDF8]/15 dark:bg-[#162033]">
                    <SafeImage
                      src={item.thumbnailUrl}
                      alt={item.filename}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className={`flex h-full w-full items-center justify-center ${meta.orbClass}`}>
                          <CategoryIcon category={item.category} className="h-5 w-5" />
                        </div>
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                      {item.filename}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {formatShortDate(item.classifiedAt)} ·{' '}
                      {item.source === 'batch'
                        ? 'Batch'
                        : item.source === 'link'
                        ? 'Link'
                        : item.source === 'camera'
                        ? 'Camera'
                        : 'Upload'}
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <CategoryBadge category={item.category} rawCategory={item.rawCategory} size="sm" />
                  </div>
                  <span className={`font-mono text-sm font-bold tabular-nums ${meta.textClass} w-14 text-right`}>
                    {formatConfidencePercent(item.confidence)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
