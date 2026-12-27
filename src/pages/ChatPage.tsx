import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  PawPrint,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { CHAT_SESSION_STORAGE_KEY } from '../constants';
import type { ChatMessage, WebhookSettings } from '../types';
import { ApiError, sendChatMessage } from '../utils/api';
import { formatTimestamp, generateSessionId } from '../utils/format';
import {
  clearAllChatMessages,
  getAllChatMessages,
  putChatMessage,
} from '../utils/idb';
import { ConfirmModal } from '../components/ConfirmModal';
import { SafeMessageContent } from '../components/SafeMessageContent';

const SUGGESTION_CHIPS = [
  'What categories do you sort images into?',
  'How does the 70% confidence rule work?',
  'What image formats and sizes are supported?',
  'How can I classify a photo using a link?',
];

function getOrCreateChatSessionId(): string {
  if (typeof window === 'undefined') return generateSessionId();
  try {
    const existing = window.localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (existing && existing.trim().length > 0) return existing;
    const fresh = generateSessionId();
    window.localStorage.setItem(CHAT_SESSION_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return generateSessionId();
  }
}

interface ChatPageProps {
  webhookSettings: WebhookSettings;
  onMessageCountChange?: (count: number) => void;
}

export function ChatPage({
  webhookSettings,
  onMessageCountChange,
}: ChatPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateChatSessionId());
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    getAllChatMessages()
      .then((saved) => {
        if (!active) return;
        setMessages(saved);
        onMessageCountChange?.(saved.length);
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [onMessageCountChange]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    const userMsg: ChatMessage = {
      id: generateSessionId(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setInput('');
    setIsSending(true);
    setMessages((prev) => {
      const next = [...prev, userMsg];
      onMessageCountChange?.(next.length);
      return next;
    });
    void putChatMessage(userMsg);

    try {
      const reply = await sendChatMessage(
        sessionId,
        text,
        webhookSettings.chatWebhookUrl
      );
      const assistantMsg: ChatMessage = {
        id: generateSessionId(),
        role: 'assistant',
        content: reply || 'Received an empty reply from the assistant.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => {
        const next = [...prev, assistantMsg];
        onMessageCountChange?.(next.length);
        return next;
      });
      void putChatMessage(assistantMsg);
    } catch (err) {
      const errorText =
        err instanceof ApiError
          ? err.message
          : 'Could not reach the chat service. Please try again.';
      const errMsg: ChatMessage = {
        id: generateSessionId(),
        role: 'assistant',
        content: errorText,
        timestamp: new Date().toISOString(),
        isError: true,
        retryInput: text,
      };
      setMessages((prev) => {
        const next = [...prev, errMsg];
        onMessageCountChange?.(next.length);
        return next;
      });
      void putChatMessage(errMsg);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleNewChat = async () => {
    await clearAllChatMessages();
    const freshId = generateSessionId();
    try {
      window.localStorage.setItem(CHAT_SESSION_STORAGE_KEY, freshId);
    } catch {
      // ignore storage errors
    }
    setSessionId(freshId);
    setMessages([]);
    onMessageCountChange?.(0);
    setConfirmClearOpen(false);
  };

  return (
    <div className="flex h-[calc(100vh-11rem)] min-h-[540px] flex-col gap-4 lg:h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            Ask FaunaSort
          </h1>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            To classify in chat, paste a direct image link. Conversations are saved across refreshes.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            disabled={isSending}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#2563EB]/18 bg-white/80 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/22 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            New chat
          </button>
        )}
      </div>

      {/* Chat Surface */}
      <section className="glass-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar">
          {isLoadingHistory ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#2563EB] dark:text-[#38BDF8]" aria-label="Loading conversation" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.65)]">
                <MessageSquare className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-xl font-bold text-[#0F172A] dark:text-white">
                Start a conversation
              </h2>
              <p className="mt-1 max-w-md text-sm text-[#64748B] dark:text-[#94A3B8]">
                Ask a question about FaunaSort or paste a direct image URL to classify it right inside chat.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-xl">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(chip)}
                    className="rounded-full border border-[#2563EB]/20 bg-white/85 px-3.5 py-2 text-xs font-medium text-[#1D4ED8] transition-all hover:border-[#2563EB]/45 hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/25 dark:bg-[#0F172A]/75 dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 animate-fade-up ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          msg.isError
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : 'bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white'
                        }`}
                      >
                        {msg.isError ? (
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <PawPrint className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    )}

                    <div className={`max-w-[82%] sm:max-w-[74%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div
                        className={`rounded-2xl px-4 py-3 shadow-xs ${
                          isUser
                            ? 'rounded-br-md bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white'
                            : msg.isError
                            ? 'rounded-bl-md border border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300'
                            : 'rounded-bl-md border border-[#2563EB]/12 bg-white/90 text-[#0F172A] dark:border-[#38BDF8]/16 dark:bg-[#0F172A]/85 dark:text-[#F1F5F9]'
                        }`}
                      >
                        <SafeMessageContent content={msg.content} isUser={isUser} />
                        {msg.isError && msg.retryInput && (
                          <button
                            type="button"
                            disabled={isSending}
                            onClick={() => void sendMessage(msg.retryInput!)}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Retry
                          </button>
                        )}
                      </div>
                      <span className="mt-1 px-1 text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {formatTimestamp(msg.timestamp)}
                      </span>
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-center gap-3 animate-fade-up" aria-live="polite" aria-label="FaunaSort is typing">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white">
                    <PawPrint className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#2563EB]/12 bg-white/90 px-4 py-3.5 dark:border-[#38BDF8]/16 dark:bg-[#0F172A]/85">
                    <span className="typing-dot h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#38BDF8]" />
                    <span className="typing-dot h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#38BDF8]" />
                    <span className="typing-dot h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#38BDF8]" />
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#2563EB]/12 bg-white/75 p-3 sm:p-4 dark:border-[#38BDF8]/12 dark:bg-[#0B1222]/75"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              disabled={isSending}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask FaunaSort or paste a direct image URL..."
              aria-label="Chat message"
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-[#2563EB]/18 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 disabled:opacity-60 dark:border-[#38BDF8]/22 dark:bg-[#0F172A] dark:text-white dark:focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-2 px-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            To classify in chat, paste a direct image link. Press Enter to send, Shift+Enter for a new line.
          </p>
        </form>
      </section>

      <ConfirmModal
        open={confirmClearOpen}
        title="Start a new chat?"
        description="This clears the saved conversation history from this browser and starts a fresh chat session."
        confirmLabel="Clear chat"
        isDestructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => void handleNewChat()}
      />
    </div>
  );
}
