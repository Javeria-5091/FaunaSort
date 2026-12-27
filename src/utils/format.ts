import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from '../constants';
import type { ClassificationSource } from '../types';

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
}

export function formatConfidencePercent(confidence: number): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(confidence) ? confidence : 0));
  const pct = clamped * 100;
  return Number.isInteger(pct) || Math.abs(pct - Math.round(pct)) < 0.05
    ? `${Math.round(pct)}%`
    : `${pct.toFixed(1)}%`;
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getLocalDateKey(dateOrIso: Date | string): string {
  const date = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomPart = () => Math.random().toString(16).slice(2, 10);
  return `fs-${Date.now().toString(16)}-${randomPart()}-${randomPart()}`;
}

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ACCEPTED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasValidMime = ACCEPTED_MIME_TYPES.includes(
    file.type as (typeof ACCEPTED_MIME_TYPES)[number]
  );

  if (!hasValidMime && !(file.type === '' && hasValidExtension)) {
    return 'Unsupported file format. Please choose a JPG, PNG, or WEBP image.';
  }

  if (file.size === 0) {
    return 'The selected file is empty. Please choose another image.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`;
  }

  return null;
}

const IMAGE_URL_REGEX =
  /https?:\/\/[^\s<>'")]+\.(?:jpg|jpeg|png|webp|gif|avif|bmp)(?:\?[^\s<>'")]*)?/gi;

export function extractDirectImageUrls(text: string): string[] {
  const urls: string[] = [];
  // Also catch Markdown image syntax ![alt](https://...)
  const markdownImgRegex = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/gi;
  let mdMatch: RegExpExecArray | null;
  while ((mdMatch = markdownImgRegex.exec(text)) !== null) {
    if (isSafeHttpUrl(mdMatch[1])) {
      urls.push(mdMatch[1]);
    }
  }

  const directMatches = text.match(IMAGE_URL_REGEX);
  if (directMatches) {
    for (const raw of directMatches) {
      const cleaned = raw.replace(/[.,;:!?)]+$/, '');
      if (isSafeHttpUrl(cleaned)) {
        urls.push(cleaned);
      }
    }
  }
  return Array.from(new Set(urls));
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImageUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return 'Please paste an image URL.';
  }
  if (!isSafeHttpUrl(trimmed)) {
    return 'Please enter a valid http:// or https:// image URL.';
  }
  return null;
}

/**
 * Generates a small compressed JPEG data URL (max 128px) safe for localStorage persistence.
 */
export async function createThumbnailDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    const cleanup = () => URL.revokeObjectURL(objectUrl);

    img.onload = () => {
      try {
        const maxDim = 128;
        let width = img.naturalWidth || maxDim;
        let height = img.naturalHeight || maxDim;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        cleanup();
        resolve(dataUrl);
      } catch {
        cleanup();
        resolve('');
      }
    };

    img.onerror = () => {
      cleanup();
      resolve('');
    };

    img.src = objectUrl;
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportHistoryToCsv(
  items: Array<{
    filename: string;
    category: string;
    confidence: number;
    saved_path: string;
    source?: ClassificationSource;
    sourceUrl?: string;
    classifiedAt: string;
  }>
): void {
  const headers = [
    'filename',
    'category',
    'confidence',
    'confidence_percent',
    'saved_path',
    'source',
    'source_url',
    'classified_at',
  ];

  const rows = items.map((item) =>
    [
      item.filename,
      item.category,
      item.confidence.toFixed(4),
      formatConfidencePercent(item.confidence),
      item.saved_path,
      item.source ?? (item.sourceUrl ? 'link' : 'upload'),
      item.sourceUrl ?? '',
      item.classifiedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `faunasort-history-${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
