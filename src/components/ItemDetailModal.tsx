import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORY_META } from '../constants';
import type { HistoryItem } from '../types';
import { formatDateTime, formatFileSize, isSafeHttpUrl } from '../utils/format';
import { CategoryBadge, CategoryIcon } from './CategoryBadge';
import { ConfidenceRing } from './ConfidenceRing';
import { SafeImage } from './SafeImage';

interface ItemDetailModalProps {
  item: HistoryItem | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

const SOURCE_LABEL: Record<HistoryItem['source'], string> = {
  upload: 'Single Upload',
  batch: 'Batch Upload',
  link: 'Image Link',
  camera: 'Camera',
};

export function ItemDetailModal({
  item,
  onClose,
  onDelete,
}: ItemDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const meta = CATEGORY_META[item.category];
  const displaySrc = item.sourceUrl && isSafeHttpUrl(item.sourceUrl)
    ? item.sourceUrl
    : item.thumbnailUrl;

  const handleCopyPath = async () => {
    if (!item.saved_path) return;
    try {
      await navigator.clipboard.writeText(item.saved_path);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl animate-reveal-pop overflow-hidden rounded-3xl border border-[#2563EB]/15 bg-white shadow-2xl dark:border-[#38BDF8]/20 dark:bg-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2563EB]/10 px-6 py-4 dark:border-[#38BDF8]/12">
          <div className="min-w-0 pr-3">
            <h2
              id="detail-modal-title"
              className="truncate font-display text-lg font-bold text-[#0F172A] dark:text-white"
            >
              {item.filename}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {formatDateTime(item.classifiedAt)} · {SOURCE_LABEL[item.source]}
              {item.fileSizeBytes > 0 ? ` · ${formatFileSize(item.fileSizeBytes)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#EFF6FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 sm:items-center">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF] dark:border-[#38BDF8]/15 dark:bg-[#162033]">
            <SafeImage
              src={displaySrc}
              alt={item.filename}
              className="h-full w-full object-cover"
              fallback={
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-center p-4">
                  <span
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl ${meta.orbClass}`}
                  >
                    <CategoryIcon category={item.category} className="h-8 w-8" />
                  </span>
                  <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                    Preview unavailable
                  </span>
                </div>
              }
            />
          </div>

          <div className="flex flex-col items-start gap-4">
            <div className="flex items-center gap-4">
              <ConfidenceRing
                confidence={item.confidence}
                category={item.category}
                size={98}
                strokeWidth={8}
              />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Category
                </p>
                <CategoryBadge
                  category={item.category}
                  rawCategory={item.rawCategory}
                  size="lg"
                />
              </div>
            </div>

            {item.saved_path && (
              <div className="w-full rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF]/80 p-3 dark:border-[#38BDF8]/15 dark:bg-[#162033]">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Saved path
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPath}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:bg-[#DBEAFE] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="break-all font-mono text-xs text-[#1E3A8A] dark:text-[#BFDBFE]">
                  {item.saved_path}
                </p>
              </div>
            )}

            {item.sourceUrl && isSafeHttpUrl(item.sourceUrl) && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline dark:text-[#38BDF8] dark:hover:text-[#7DD3FC]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open original image link
              </a>
            )}

            <div className="mt-1 flex w-full items-center justify-end gap-2 pt-2 border-t border-[#2563EB]/10 dark:border-[#38BDF8]/12">
              <button
                type="button"
                onClick={() => {
                  onDelete(item.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-400 dark:hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete record
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
