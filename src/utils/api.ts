import {
  CHAT_WEBHOOK_URL,
  CLASSIFY_WEBHOOK_URL,
  REQUEST_TIMEOUT_MS,
  SORT_URL_WEBHOOK_URL,
} from '../constants';
import type { ClassificationResult, FaunaCategory } from '../types';

export type ApiErrorKind = 'timeout' | 'network' | 'http' | 'invalid_json' | 'invalid_payload';

export class ApiError extends Error {
  public readonly kind: ApiErrorKind;
  public readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

async function postAndParseJson(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'timeout',
        'Request timed out after 120 seconds. The workflow may still be processing or temporarily unavailable—please try again.'
      );
    }
    const detail =
      typeof navigator !== 'undefined' && !navigator.onLine
        ? 'You appear to be offline. Check your internet connection and try again.'
        : 'Network error: could not reach the FaunaSort service. Check your connection or verify the endpoint allows browser requests (CORS).';
    throw new ApiError('network', detail);
  } finally {
    window.clearTimeout(timeoutId);
  }

  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    throw new ApiError(
      'network',
      'Connection dropped while reading the server response. Please try again.'
    );
  }

  if (response.status !== 200) {
    const snippet = rawText.trim().slice(0, 180);
    const statusLabel = response.statusText
      ? `${response.status} ${response.statusText}`
      : `HTTP ${response.status}`;
    const detail = snippet
      ? `Server returned an unexpected status (${statusLabel}): ${snippet}`
      : `Server returned an unexpected status (${statusLabel}).`;
    throw new ApiError('http', detail, response.status);
  }

  if (!rawText.trim()) {
    throw new ApiError(
      'invalid_json',
      'Server returned an empty response instead of valid JSON.'
    );
  }

  try {
    return JSON.parse(rawText);
  } catch {
    const preview = rawText.trim().slice(0, 140);
    throw new ApiError(
      'invalid_json',
      `Received an invalid JSON response from the server${preview ? `: "${preview}"` : '.'}`
    );
  }
}

function normalizeCategory(raw: string): FaunaCategory {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '_');
  if (cleaned === 'pets' || cleaned === 'pet') return 'Pets';
  if (cleaned === 'birds' || cleaned === 'bird') return 'Birds';
  if (cleaned === 'ocean_animals' || cleaned === 'ocean_animal' || cleaned === 'ocean') {
    return 'Ocean_Animals';
  }
  return 'Other';
}

function normalizeConfidence(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(num)) return 0;
  if (num > 1 && num <= 100) return Math.min(1, Math.max(0, num / 100));
  return Math.min(1, Math.max(0, num));
}

export async function classifyImage(
  file: File,
  endpointUrl: string = CLASSIFY_WEBHOOK_URL
): Promise<ClassificationResult> {
  const formData = new FormData();
  // Field must be named exactly "data" and Content-Type header must NOT be set manually.
  formData.append('data', file, file.name);

  const parsed = await postAndParseJson(endpointUrl, {
    method: 'POST',
    body: formData,
  });

  return parseClassificationPayload(parsed, file.name);
}

function parseClassificationPayload(
  parsed: unknown,
  fallbackFilename: string
): ClassificationResult {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ApiError(
      'invalid_payload',
      'Unexpected response format from classifier: expected a JSON object.'
    );
  }

  const record = parsed as Record<string, unknown>;
  const rawCategory =
    typeof record.category === 'string' && record.category.trim().length > 0
      ? record.category.trim()
      : null;

  if (!rawCategory) {
    throw new ApiError(
      'invalid_payload',
      'Classifier response is missing the required "category" field.'
    );
  }

  const category = normalizeCategory(rawCategory);
  const filename =
    typeof record.filename === 'string' && record.filename.trim().length > 0
      ? record.filename.trim()
      : fallbackFilename;
  const confidence = normalizeConfidence(record.confidence);
  const saved_path =
    typeof record.saved_path === 'string' && record.saved_path.trim().length > 0
      ? record.saved_path.trim()
      : '';

  return {
    filename,
    category,
    rawCategory:
      category === 'Other' && rawCategory.toLowerCase() !== 'other'
        ? rawCategory
        : undefined,
    confidence,
    saved_path,
  };
}

export async function classifyImageUrl(
  imageUrl: string,
  endpointUrl: string = SORT_URL_WEBHOOK_URL
): Promise<ClassificationResult> {
  const parsed = await postAndParseJson(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url: imageUrl }),
  });

  let fallbackName = 'image';
  try {
    const pathname = new URL(imageUrl).pathname;
    const lastSegment = pathname.split('/').filter(Boolean).pop();
    if (lastSegment) fallbackName = decodeURIComponent(lastSegment);
  } catch {
    // keep default fallback filename
  }

  return parseClassificationPayload(parsed, fallbackName);
}

export async function sendChatMessage(
  sessionId: string,
  chatInput: string,
  endpointUrl: string = CHAT_WEBHOOK_URL
): Promise<string> {
  const parsed = await postAndParseJson(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'sendMessage',
      sessionId,
      chatInput,
    }),
  });

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ApiError(
      'invalid_payload',
      'Unexpected response format from chat service: expected a JSON object with an "output" field.'
    );
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.output !== 'string') {
    throw new ApiError(
      'invalid_payload',
      'Chat response is missing the required "output" text field.'
    );
  }

  return record.output;
}

export interface ConnectionTestResult {
  outcome: 'reachable' | 'http_response' | 'unreachable' | 'invalid_url';
  status?: number;
  latencyMs?: number;
  summary: string;
  detail: string;
}

/**
 * Probes an endpoint with a read-only GET request so no fake classification
 * or chat data is sent. Reports strictly what the browser can genuinely verify.
 */
export async function testWebhookConnection(
  rawUrl: string
): Promise<ConnectionTestResult> {
  const trimmed = rawUrl.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      throw new Error('Invalid protocol');
    }
  } catch {
    return {
      outcome: 'invalid_url',
      summary: 'Invalid URL',
      detail: 'Must be a valid http:// or https:// address.',
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
  const startedAt = performance.now();

  try {
    const response = await fetch(trimmed, {
      method: 'GET',
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    const statusLabel = response.statusText
      ? `${response.status} ${response.statusText}`
      : `HTTP ${response.status}`;

    if (response.status >= 200 && response.status < 300) {
      return {
        outcome: 'reachable',
        status: response.status,
        latencyMs,
        summary: `Server responded (${statusLabel}) in ${latencyMs} ms`,
        detail:
          'Verified browser reachability and CORS response for GET only. The POST workflow and AI model were not invoked.',
      };
    }

    return {
      outcome: 'http_response',
      status: response.status,
      latencyMs,
      summary: `Host reachable — GET returned ${statusLabel} (${latencyMs} ms)`,
      detail:
        'A 404/405 response on GET is common for POST-only n8n webhooks. It confirms the host answered and allowed CORS, but does not verify the POST workflow.',
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        outcome: 'unreachable',
        latencyMs,
        summary: 'Probe timed out after 15 seconds',
        detail: 'The browser did not receive a response within 15 seconds.',
      };
    }
    return {
      outcome: 'unreachable',
      latencyMs,
      summary:
        typeof navigator !== 'undefined' && !navigator.onLine
          ? 'Browser appears offline'
          : 'Could not verify from browser',
      detail:
        'The GET probe failed due to a network error or missing CORS header on GET responses. The endpoint may still accept POST requests if configured for POST only.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
