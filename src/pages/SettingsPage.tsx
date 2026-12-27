import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Info,
  Loader2,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Wifi,
} from 'lucide-react';
import type { ThemeMode, WebhookSettings } from '../types';
import {
  testWebhookConnection,
  type ConnectionTestResult,
} from '../utils/api';
import { isSafeHttpUrl } from '../utils/format';
import { DEFAULT_WEBHOOK_SETTINGS } from '../utils/settings';

interface SettingsPageProps {
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  webhookSettings: WebhookSettings;
  onSaveWebhookSettings: (settings: WebhookSettings) => void;
  historyCount: number;
  chatCount: number;
}

type EndpointKey = keyof WebhookSettings;

const ENDPOINT_FIELDS: Array<{
  key: EndpointKey;
  label: string;
  description: string;
}> = [
  {
    key: 'sortImageUrl',
    label: 'Image Upload Webhook (Single & Batch)',
    description: 'Receives multipart FormData with the image in the "data" field.',
  },
  {
    key: 'sortUrlWebhook',
    label: 'Image Link Webhook',
    description: 'Receives JSON {"url": "<image url>"}.',
  },
  {
    key: 'chatWebhookUrl',
    label: 'Chat Webhook',
    description: 'Receives JSON {"action": "sendMessage", "sessionId": "...", "chatInput": "..."}.',
  },
];

export function SettingsPage({
  theme,
  onSetTheme,
  webhookSettings,
  onSaveWebhookSettings,
  historyCount,
  chatCount,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<WebhookSettings>(webhookSettings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState<EndpointKey | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<EndpointKey, ConnectionTestResult>>
  >({});

  useEffect(() => {
    setDraft(webhookSettings);
  }, [webhookSettings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleaned: WebhookSettings = {
      sortImageUrl: draft.sortImageUrl.trim(),
      sortUrlWebhook: draft.sortUrlWebhook.trim(),
      chatWebhookUrl: draft.chatWebhookUrl.trim(),
    };

    for (const field of ENDPOINT_FIELDS) {
      if (!isSafeHttpUrl(cleaned[field.key])) {
        setFormError(`${field.label} must be a valid http:// or https:// URL.`);
        return;
      }
    }

    onSaveWebhookSettings(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_WEBHOOK_SETTINGS });
    onSaveWebhookSettings({ ...DEFAULT_WEBHOOK_SETTINGS });
    setTestResults({});
    setFormError(null);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleTest = async (key: EndpointKey) => {
    if (testingKey) return;
    setTestingKey(key);
    try {
      const result = await testWebhookConnection(draft[key]);
      setTestResults((prev) => ({ ...prev, [key]: result }));
    } finally {
      setTestingKey(null);
    }
  };

  const isDirty =
    draft.sortImageUrl.trim() !== webhookSettings.sortImageUrl ||
    draft.sortUrlWebhook.trim() !== webhookSettings.sortUrlWebhook ||
    draft.chatWebhookUrl.trim() !== webhookSettings.chatWebhookUrl;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          Choose your appearance, configure webhook endpoints, and inspect local storage totals.
        </p>
      </div>

      {/* Appearance */}
      <section className="glass-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
          Appearance
        </h2>
        <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          Switch between light blue and dark navy themes.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
              theme === 'light'
                ? 'border-[#2563EB] bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.7)]'
                : 'border-[#2563EB]/18 bg-white/75 text-[#334155] hover:bg-[#DBEAFE] dark:border-[#38BDF8]/20 dark:bg-[#0F172A]/70 dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]'
            }`}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            Light
          </button>

          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              theme === 'dark'
                ? 'border-[#38BDF8] bg-gradient-to-r from-[#2563EB] to-[#0284C7] text-white shadow-[0_10px_22px_-10px_rgba(56,189,248,0.5)]'
                : 'border-[#2563EB]/18 bg-white/75 text-[#334155] hover:bg-[#DBEAFE] dark:border-[#38BDF8]/20 dark:bg-[#0F172A]/70 dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]'
            }`}
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            Dark
          </button>
        </div>
      </section>

      {/* Webhook Endpoints */}
      <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Webhook Endpoints
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Prefilled with your active n8n webhook URLs. Changes are saved in this browser only.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#2563EB]/18 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset defaults
          </button>
        </div>

        <div className="space-y-5">
          {ENDPOINT_FIELDS.map((field) => {
            const result = testResults[field.key];
            const isTesting = testingKey === field.key;
            return (
              <div key={field.key} className="space-y-2">
                <label
                  htmlFor={`webhook-${field.key}`}
                  className="block text-sm font-semibold text-[#0F172A] dark:text-white"
                >
                  {field.label}
                </label>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {field.description}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id={`webhook-${field.key}`}
                    type="url"
                    value={draft[field.key]}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, [field.key]: e.target.value }));
                      setFormError(null);
                      setSavedNotice(false);
                    }}
                    className="flex-1 rounded-xl border border-[#2563EB]/18 bg-white/90 px-3.5 py-2.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white dark:focus:border-[#38BDF8]"
                  />
                  <button
                    type="button"
                    disabled={testingKey !== null}
                    onClick={() => void handleTest(field.key)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#2563EB]/22 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/25 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                        Test connection
                      </>
                    )}
                  </button>
                </div>

                {result && (
                  <div
                    role="status"
                    className={`rounded-xl border p-3 text-xs ${
                      result.outcome === 'reachable'
                        ? 'border-[#2563EB]/25 bg-[#DBEAFE]/60 text-[#1E3A8A] dark:border-[#38BDF8]/30 dark:bg-[#1D4ED8]/18 dark:text-[#BFDBFE]'
                        : result.outcome === 'http_response'
                        ? 'border-[#0284C7]/25 bg-[#E0F2FE]/70 text-[#0C4A6E] dark:border-[#38BDF8]/25 dark:bg-[#0284C7]/15 dark:text-[#BAE6FD]'
                        : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300'
                    }`}
                  >
                    <p className="flex items-center gap-1.5 font-semibold">
                      {result.outcome === 'reachable' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : result.outcome === 'http_response' ? (
                        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      {result.summary}
                    </p>
                    <p className="mt-1 opacity-90 leading-relaxed">{result.detail}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF]/75 p-3.5 text-xs text-[#475569] dark:border-[#38BDF8]/15 dark:bg-[#0F172A]/60 dark:text-[#94A3B8]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
          <span>
            Connection tests send a read-only GET probe so no fake classification or chat data is submitted. They can confirm browser reachability and CORS headers, not whether the POST workflow or AI model will succeed.
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!isDirty}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.7)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save endpoints
          </button>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Saved
            </span>
          )}
        </div>
      </form>

      {/* Local Storage Summary */}
      <section className="glass-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
          <Database className="h-5 w-5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
          Local Browser Storage
        </h2>
        <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          Saved in IndexedDB (<span className="font-mono">faunasort-db</span>) on this device so data survives refreshes.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 max-w-md">
          <div className="rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF]/75 p-4 dark:border-[#38BDF8]/15 dark:bg-[#0F172A]/65">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Classifications</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {historyCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF]/75 p-4 dark:border-[#38BDF8]/15 dark:bg-[#0F172A]/65">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Chat messages</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {chatCount}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
