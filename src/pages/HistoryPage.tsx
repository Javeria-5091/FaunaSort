import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Clock,
  Download,
  Eye,
  Images,
  Link2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../constants';
import type { ClassificationSource, FaunaCategory, HistoryItem } from '../types';
import {
  exportHistoryToCsv,
  formatConfidencePercent,
  formatDateTime,
} from '../utils/format';
import { CategoryBadge, CategoryIcon } from '../components/CategoryBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { SafeImage } from '../components/SafeImage';
import { HistorySkeleton } from '../components/Skeletons';

interface HistoryPageProps {
  history: HistoryItem[];
  isHydrating: boolean;
  onSelectItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onGoToClassify: () => void;
}

type SortOption =
  | 'date_desc'
  | 'date_asc'
  | 'confidence_desc'
  | 'confidence_asc'
  | 'name_asc';

const SOURCE_META: Record<
  ClassificationSource,
  { label: string; icon: typeof Upload; className: string }
> = {
  upload: {
    label: 'Upload',
    icon: Upload,
    className:
      'bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]',
  },
  batch: {
    label: 'Batch',
    icon: Images,
    className:
      'bg-[#0284C7]/12 text-[#0369A1] dark:bg-[#38BDF8]/18 dark:text-[#7DD3FC]',
  },
  link: {
    label: 'Link',
    icon: Link2,
    className:
      'bg-[#4F46E5]/12 text-[#3730A3] dark:bg-[#6366F1]/20 dark:text-[#A5B4FC]',
  },
  camera: {
    label: 'Camera',
    icon: Camera,
    className:
      'bg-[#3B5B82]/12 text-[#2C4768] dark:bg-[#6488B4]/22 dark:text-[#BFDBFE]',
  },
};

export function HistoryPage({
  history,
  isHydrating,
  onSelectItem,
  onDeleteItem,
  onClearAll,
  onGoToClassify,
}: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FaunaCategory | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<ClassificationSource | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = history.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (q) {
        const hay = `${item.filename} ${item.category} ${item.saved_path} ${item.sourceUrl ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return new Date(a.classifiedAt).getTime() - new Date(b.classifiedAt).getTime();
        case 'confidence_desc':
          return b.confidence - a.confidence;
        case 'confidence_asc':
          return a.confidence - b.confidence;
        case 'name_asc':
          return a.filename.localeCompare(b.filename);
        case 'date_desc':
        default:
          return new Date(b.classifiedAt).getTime() - new Date(a.classifiedAt).getTime();
      }
    });

    return list;
  }, [history, searchQuery, categoryFilter, sourceFilter, sortBy]);

  if (isHydrating) {
    return <HistorySkeleton />;
  }

  const hasFilters =
    searchQuery.trim() !== '' || categoryFilter !== 'all' || sourceFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            History
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {history.length} saved {history.length === 1 ? 'record' : 'records'} stored locally in your browser.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportHistoryToCsv(filteredItems)}
              disabled={filteredItems.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2563EB]/20 bg-white/85 px-4 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/25 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-400 dark:hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear all
            </button>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <section className="glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.65)]">
            <Clock className="h-8 w-8" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-[#0F172A] dark:text-white">
            No history saved yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#64748B] dark:text-[#94A3B8]">
            Classify an image by upload, batch, or link to build your searchable local history.
          </p>
          <button
            type="button"
            onClick={onGoToClassify}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Go to Classify
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <>
          {/* Filters Bar */}
          <section className="glass-card rounded-2xl p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search filename, path, or URL..."
                  aria-label="Search history"
                  className="w-full rounded-xl border border-[#2563EB]/18 bg-white/90 py-2.5 pl-10 pr-9 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white dark:focus:border-[#38BDF8]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#64748B] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="md:col-span-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as FaunaCategory | 'all')}
                  aria-label="Filter by category"
                  className="w-full rounded-xl border border-[#2563EB]/18 bg-white/90 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white"
                >
                  <option value="all">All categories</option>
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value as ClassificationSource | 'all')}
                  aria-label="Filter by source"
                  className="w-full rounded-xl border border-[#2563EB]/18 bg-white/90 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white"
                >
                  <option value="all">All sources</option>
                  <option value="upload">Upload</option>
                  <option value="batch">Batch</option>
                  <option value="link">Link</option>
                  <option value="camera">Camera</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort history"
                  className="w-full rounded-xl border border-[#2563EB]/18 bg-white/90 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white"
                >
                  <option value="date_desc">Newest first</option>
                  <option value="date_asc">Oldest first</option>
                  <option value="confidence_desc">Highest confidence</option>
                  <option value="confidence_asc">Lowest confidence</option>
                  <option value="name_asc">Filename (A–Z)</option>
                </select>
              </div>
            </div>
          </section>

          {filteredItems.length === 0 ? (
            <section className="glass-card rounded-3xl px-6 py-12 text-center">
              <Search className="mx-auto h-8 w-8 text-[#2563EB]/50 dark:text-[#38BDF8]/50" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-white">
                No records match your filters
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setSourceFilter('all');
                  }}
                  className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#38BDF8]"
                >
                  Reset filters
                </button>
              )}
            </section>
          ) : (
            <section className="glass-card overflow-hidden rounded-3xl">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#2563EB]/12 bg-[#EFF6FF]/65 text-xs font-semibold uppercase tracking-wider text-[#475569] dark:border-[#38BDF8]/12 dark:bg-[#0F172A]/60 dark:text-[#94A3B8]">
                      <th className="py-3.5 pl-5 pr-3">Image</th>
                      <th className="px-3 py-3.5">Filename</th>
                      <th className="px-3 py-3.5">Category</th>
                      <th className="px-3 py-3.5">Confidence</th>
                      <th className="px-3 py-3.5">Source</th>
                      <th className="px-3 py-3.5">Date</th>
                      <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2563EB]/10 dark:divide-[#38BDF8]/10">
                    {filteredItems.map((item) => {
                      const meta = CATEGORY_META[item.category];
                      const srcMeta = SOURCE_META[item.source];
                      const SrcIcon = srcMeta.icon;
                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[#EFF6FF]/65 dark:hover:bg-[#1E293B]/45"
                        >
                          <td className="py-3 pl-5 pr-3">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className="block h-11 w-11 overflow-hidden rounded-xl border border-[#2563EB]/12 bg-[#DBEAFE]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:border-[#38BDF8]/15 dark:bg-[#162033]"
                              aria-label={`Preview ${item.filename}`}
                            >
                              <SafeImage
                                src={item.thumbnailUrl}
                                alt={item.filename}
                                className="h-full w-full object-cover"
                                fallback={
                                  <span className={`flex h-full w-full items-center justify-center ${meta.orbClass}`}>
                                    <CategoryIcon category={item.category} className="h-5 w-5" />
                                  </span>
                                }
                              />
                            </button>
                          </td>
                          <td className="max-w-[220px] px-3 py-3">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className="block max-w-full truncate font-semibold text-[#0F172A] hover:text-[#2563EB] dark:text-white dark:hover:text-[#38BDF8]"
                            >
                              {item.filename}
                            </button>
                            {item.saved_path && (
                              <p className="truncate font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                {item.saved_path}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <CategoryBadge category={item.category} rawCategory={item.rawCategory} size="sm" />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="h-2 w-20 overflow-hidden rounded-full bg-[#DBEAFE] dark:bg-[#1E293B]">
                                <div
                                  className={`h-full rounded-full ${meta.barClass}`}
                                  style={{ width: `${Math.round(item.confidence * 100)}%` }}
                                />
                              </div>
                              <span className={`font-mono text-xs font-semibold tabular-nums ${meta.textClass}`}>
                                {formatConfidencePercent(item.confidence)}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${srcMeta.className}`}>
                              <SrcIcon className="h-3 w-3" aria-hidden="true" />
                              {srcMeta.label}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                            {formatDateTime(item.classifiedAt)}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onSelectItem(item)}
                                aria-label={`View ${item.filename}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-[#DBEAFE] hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#7DD3FC]"
                              >
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item.id)}
                                aria-label={`Delete ${item.filename}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-[#94A3B8] dark:hover:bg-red-500/15 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all history?"
        description={`This will permanently remove all ${history.length} saved classification ${history.length === 1 ? 'record' : 'records'} from this browser.`}
        confirmLabel="Clear all"
        isDestructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
