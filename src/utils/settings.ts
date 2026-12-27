import {
  CHAT_WEBHOOK_URL,
  CLASSIFY_WEBHOOK_URL,
  SETTINGS_STORAGE_KEY,
  SORT_URL_WEBHOOK_URL,
} from '../constants';
import type { WebhookSettings } from '../types';
import { isSafeHttpUrl } from './format';

export const DEFAULT_WEBHOOK_SETTINGS: WebhookSettings = {
  sortImageUrl: CLASSIFY_WEBHOOK_URL,
  sortUrlWebhook: SORT_URL_WEBHOOK_URL,
  chatWebhookUrl: CHAT_WEBHOOK_URL,
};

export function loadWebhookSettings(): WebhookSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_WEBHOOK_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WEBHOOK_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<WebhookSettings>;
    return {
      sortImageUrl:
        typeof parsed.sortImageUrl === 'string' && isSafeHttpUrl(parsed.sortImageUrl)
          ? parsed.sortImageUrl.trim()
          : DEFAULT_WEBHOOK_SETTINGS.sortImageUrl,
      sortUrlWebhook:
        typeof parsed.sortUrlWebhook === 'string' && isSafeHttpUrl(parsed.sortUrlWebhook)
          ? parsed.sortUrlWebhook.trim()
          : DEFAULT_WEBHOOK_SETTINGS.sortUrlWebhook,
      chatWebhookUrl:
        typeof parsed.chatWebhookUrl === 'string' && isSafeHttpUrl(parsed.chatWebhookUrl)
          ? parsed.chatWebhookUrl.trim()
          : DEFAULT_WEBHOOK_SETTINGS.chatWebhookUrl,
    };
  } catch {
    return { ...DEFAULT_WEBHOOK_SETTINGS };
  }
}

export function saveWebhookSettings(settings: WebhookSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
