import type { FaunaCategory } from './types';

export const CLASSIFY_WEBHOOK_URL =
  'https://rwu1234.app.n8n.cloud/webhook/sort-image';

export const SORT_URL_WEBHOOK_URL =
  'https://rwu1234.app.n8n.cloud/webhook/sort-url';

export const CHAT_WEBHOOK_URL =
  'https://rwu1234.app.n8n.cloud/webhook/180a7d8e-e03b-4ae6-b092-83136fd8849d/chat';

export const REQUEST_TIMEOUT_MS = 120_000;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_BATCH_FILES = 10;
export const CONFIDENCE_THRESHOLD = 0.7;

export const LEGACY_HISTORY_STORAGE_KEY = 'faunasort-history-v1';
export const SETTINGS_STORAGE_KEY = 'faunasort-settings-v1';
export const CHAT_SESSION_STORAGE_KEY = 'faunasort-chat-session-v1';
export const THEME_STORAGE_KEY = 'faunasort-theme';

export const IDB_NAME = 'faunasort-db';
export const IDB_VERSION = 1;

export const ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const CATEGORY_ORDER: FaunaCategory[] = [
  'Pets',
  'Birds',
  'Ocean_Animals',
  'Other',
];

export interface CategoryMeta {
  key: FaunaCategory;
  label: string;
  shortLabel: string;
  badgeClass: string;
  barClass: string;
  ringStroke: string;
  ringTrackClass: string;
  orbClass: string;
  textClass: string;
  countBgClass: string;
  activeTabClass: string;
}

export const CATEGORY_META: Record<FaunaCategory, CategoryMeta> = {
  Pets: {
    key: 'Pets',
    label: 'Pets',
    shortLabel: 'Pets',
    badgeClass:
      'bg-[#2563EB]/12 text-[#1D4ED8] border border-[#2563EB]/28 dark:bg-[#2563EB]/22 dark:text-[#93C5FD] dark:border-[#3B82F6]/40',
    barClass: 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6]',
    ringStroke: '#2563EB',
    ringTrackClass: 'stroke-[#DBEAFE] dark:stroke-[#1E293B]',
    orbClass:
      'bg-gradient-to-br from-[#2563EB] to-[#3B82F6] text-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.65)]',
    textClass: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    countBgClass:
      'bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#2563EB]/18 dark:text-[#93C5FD]',
    activeTabClass:
      'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white border-[#2563EB] shadow-[0_8px_18px_-8px_rgba(37,99,235,0.7)]',
  },
  Birds: {
    key: 'Birds',
    label: 'Birds',
    shortLabel: 'Birds',
    badgeClass:
      'bg-[#38BDF8]/18 text-[#0369A1] border border-[#0284C7]/28 dark:bg-[#38BDF8]/18 dark:text-[#7DD3FC] dark:border-[#38BDF8]/38',
    barClass: 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8]',
    ringStroke: '#0EA5E9',
    ringTrackClass: 'stroke-[#E0F2FE] dark:stroke-[#1E293B]',
    orbClass:
      'bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-white shadow-[0_10px_24px_-8px_rgba(14,165,233,0.65)]',
    textClass: 'text-[#0369A1] dark:text-[#7DD3FC]',
    countBgClass:
      'bg-[#38BDF8]/16 text-[#0369A1] dark:bg-[#38BDF8]/14 dark:text-[#7DD3FC]',
    activeTabClass:
      'bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-white border-[#0284C7] shadow-[0_8px_18px_-8px_rgba(14,165,233,0.7)]',
  },
  Ocean_Animals: {
    key: 'Ocean_Animals',
    label: 'Ocean Animals',
    shortLabel: 'Ocean',
    badgeClass:
      'bg-[#4F46E5]/12 text-[#3730A3] border border-[#4F46E5]/26 dark:bg-[#6366F1]/20 dark:text-[#A5B4FC] dark:border-[#818CF8]/38',
    barClass: 'bg-gradient-to-r from-[#4338CA] to-[#6366F1]',
    ringStroke: '#4F46E5',
    ringTrackClass: 'stroke-[#E0E7FF] dark:stroke-[#1E293B]',
    orbClass:
      'bg-gradient-to-br from-[#4338CA] to-[#6366F1] text-white shadow-[0_10px_24px_-8px_rgba(79,70,229,0.65)]',
    textClass: 'text-[#3730A3] dark:text-[#A5B4FC]',
    countBgClass:
      'bg-[#4F46E5]/10 text-[#3730A3] dark:bg-[#6366F1]/16 dark:text-[#A5B4FC]',
    activeTabClass:
      'bg-gradient-to-r from-[#4338CA] to-[#4F46E5] text-white border-[#4338CA] shadow-[0_8px_18px_-8px_rgba(79,70,229,0.7)]',
  },
  Other: {
    key: 'Other',
    label: 'Other',
    shortLabel: 'Other',
    badgeClass:
      'bg-[#3B5B82]/12 text-[#2C4768] border border-[#3B5B82]/26 dark:bg-[#6488B4]/18 dark:text-[#BFDBFE] dark:border-[#6488B4]/34',
    barClass: 'bg-gradient-to-r from-[#2C4768] to-[#4F74A1]',
    ringStroke: '#3B5B82',
    ringTrackClass: 'stroke-[#E2E8F0] dark:stroke-[#1E293B]',
    orbClass:
      'bg-gradient-to-br from-[#2C4768] to-[#4F74A1] text-white shadow-[0_10px_24px_-8px_rgba(59,91,130,0.58)]',
    textClass: 'text-[#2C4768] dark:text-[#BFDBFE]',
    countBgClass:
      'bg-[#3B5B82]/10 text-[#2C4768] dark:bg-[#6488B4]/14 dark:text-[#BFDBFE]',
    activeTabClass:
      'bg-gradient-to-r from-[#2C4768] to-[#3B5B82] text-white border-[#2C4768] shadow-[0_8px_18px_-8px_rgba(59,91,130,0.65)]',
  },
};
