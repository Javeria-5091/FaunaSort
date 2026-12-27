import {
  IDB_NAME,
  IDB_VERSION,
  LEGACY_HISTORY_STORAGE_KEY,
} from '../constants';
import type {
  ChatMessage,
  ClassificationSource,
  FaunaCategory,
  HistoryItem,
} from '../types';

const HISTORY_STORE = 'history';
const CHAT_STORE = 'chat';

const VALID_CATEGORIES = new Set<FaunaCategory>([
  'Pets',
  'Birds',
  'Ocean_Animals',
  'Other',
]);

function normalizeSource(raw: unknown): ClassificationSource {
  if (raw === 'batch') return 'batch';
  if (raw === 'link' || raw === 'url') return 'link';
  if (raw === 'camera') return 'camera';
  return 'upload';
}

function sanitizeHistoryItem(value: unknown): HistoryItem | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const rec = value as Record<string, unknown>;
  if (
    typeof rec.id !== 'string' ||
    typeof rec.filename !== 'string' ||
    typeof rec.category !== 'string' ||
    !VALID_CATEGORIES.has(rec.category as FaunaCategory) ||
    typeof rec.confidence !== 'number' ||
    !Number.isFinite(rec.confidence) ||
    typeof rec.saved_path !== 'string' ||
    typeof rec.classifiedAt !== 'string'
  ) {
    return null;
  }

  const source = normalizeSource(rec.source);
  const sourceUrl = typeof rec.sourceUrl === 'string' ? rec.sourceUrl : undefined;
  const rawThumb = typeof rec.thumbnailUrl === 'string' ? rec.thumbnailUrl : '';

  return {
    id: rec.id,
    filename: rec.filename,
    category: rec.category as FaunaCategory,
    rawCategory: typeof rec.rawCategory === 'string' ? rec.rawCategory : undefined,
    confidence: Math.max(0, Math.min(1, rec.confidence)),
    saved_path: rec.saved_path,
    thumbnailUrl: rawThumb || (source === 'link' && sourceUrl ? sourceUrl : ''),
    classifiedAt: rec.classifiedAt,
    fileSizeBytes:
      typeof rec.fileSizeBytes === 'number' && Number.isFinite(rec.fileSizeBytes)
        ? rec.fileSizeBytes
        : 0,
    source,
    sourceUrl,
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(IDB_NAME, IDB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HISTORY_STORE)) {
        const historyStore = db.createObjectStore(HISTORY_STORE, {
          keyPath: 'id',
        });
        historyStore.createIndex('classifiedAt', 'classifiedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(CHAT_STORE)) {
        const chatStore = db.createObjectStore(CHAT_STORE, {
          keyPath: 'id',
        });
        chatStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

function readLegacyLocalStorageHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEGACY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeHistoryItem)
      .filter((item): item is HistoryItem => item !== null);
  } catch {
    return [];
  }
}

export async function getAllHistoryItems(): Promise<HistoryItem[]> {
  try {
    const db = await openDatabase();
    const items = await new Promise<HistoryItem[]>((resolve, reject) => {
      const tx = db.transaction(HISTORY_STORE, 'readonly');
      const store = tx.objectStore(HISTORY_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const sanitized = (Array.isArray(req.result) ? req.result : [])
          .map(sanitizeHistoryItem)
          .filter((item): item is HistoryItem => item !== null)
          .sort(
            (a, b) =>
              new Date(b.classifiedAt).getTime() -
              new Date(a.classifiedAt).getTime()
          );
        resolve(sanitized);
      };
      req.onerror = () => reject(req.error);
    });

    // Non-destructive one-time migration from older localStorage history if IDB is empty
    if (items.length === 0) {
      const legacy = readLegacyLocalStorageHistory();
      if (legacy.length > 0) {
        const sortedLegacy = [...legacy].sort(
          (a, b) =>
            new Date(b.classifiedAt).getTime() -
            new Date(a.classifiedAt).getTime()
        );
        await new Promise<void>((resolve) => {
          const tx = db.transaction(HISTORY_STORE, 'readwrite');
          const store = tx.objectStore(HISTORY_STORE);
          for (const item of sortedLegacy) {
            store.put(item);
          }
          tx.oncomplete = () => {
            try {
              window.localStorage.removeItem(LEGACY_HISTORY_STORAGE_KEY);
            } catch {
              // ignore cleanup errors
            }
            resolve();
          };
          tx.onerror = () => resolve();
        });
        return sortedLegacy;
      }
    }

    return items;
  } catch {
    return readLegacyLocalStorageHistory();
  }
}

export async function putHistoryItem(item: HistoryItem): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, 'readwrite');
    tx.objectStore(HISTORY_STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save item to IndexedDB.'));
  });
}

export async function deleteHistoryItemById(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, 'readwrite');
    tx.objectStore(HISTORY_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete item from IndexedDB.'));
  });
}

export async function clearAllHistoryItems(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, 'readwrite');
    tx.objectStore(HISTORY_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear history store.'));
  });
}

export async function getAllChatMessages(): Promise<ChatMessage[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CHAT_STORE, 'readonly');
      const req = tx.objectStore(CHAT_STORE).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as ChatMessage[]) : [];
        list.sort(
          (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function putChatMessage(msg: ChatMessage): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CHAT_STORE, 'readwrite');
      tx.objectStore(CHAT_STORE).put(msg);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal persistence failure
  }
}

export async function clearAllChatMessages(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CHAT_STORE, 'readwrite');
      tx.objectStore(CHAT_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
}
