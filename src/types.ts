export type FaunaCategory = 'Pets' | 'Birds' | 'Ocean_Animals' | 'Other';

export type ClassificationSource = 'upload' | 'batch' | 'link' | 'camera';

export type PageId =
  | 'dashboard'
  | 'classify'
  | 'gallery'
  | 'history'
  | 'chat'
  | 'about'
  | 'settings';

export type ClassifyTabId = 'single' | 'batch' | 'link' | 'camera';

export interface ClassificationResult {
  filename: string;
  category: FaunaCategory;
  rawCategory?: string;
  confidence: number; // Normalized 0..1
  saved_path: string;
}

export interface HistoryItem extends ClassificationResult {
  id: string;
  thumbnailUrl: string;
  classifiedAt: string;
  fileSizeBytes: number;
  source: ClassificationSource;
  sourceUrl?: string;
}

export type BatchItemStatus = 'pending' | 'classifying' | 'done' | 'error';

export interface BatchQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  status: BatchItemStatus;
  result?: ClassificationResult;
  error?: string;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  isError?: boolean;
  retryInput?: string;
}

export interface WebhookSettings {
  sortImageUrl: string;
  sortUrlWebhook: string;
  chatWebhookUrl: string;
}

export type ThemeMode = 'light' | 'dark';
