import React, { useEffect, useState } from 'react';
import {
  Clock,
  Grid2x2,
  Info,
  LayoutDashboard,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PawPrint,
  ScanLine,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { PageId, ThemeMode } from '../types';
import { AnimatedCounter } from './AnimatedCounter';

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'classify', label: 'Classify', shortLabel: 'Classify', icon: ScanLine },
  { id: 'gallery', label: 'Gallery', shortLabel: 'Gallery', icon: Grid2x2 },
  { id: 'history', label: 'History', shortLabel: 'History', icon: Clock },
  { id: 'chat', label: 'Chat', shortLabel: 'Chat', icon: MessageSquare },
];

const SECONDARY_NAV_ITEMS: NavItem[] = [
  { id: 'about', label: 'About', shortLabel: 'About', icon: Info },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

interface NavShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  historyCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function NavShell({
  activePage,
  onNavigate,
  historyCount,
  theme,
  onToggleTheme,
  children,
}: NavShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [activePage]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [moreOpen]);

  const isSecondaryActive = activePage === 'about' || activePage === 'settings';

  return (
    <div className="fauna-canvas min-h-screen text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#2563EB]/12 bg-white/80 backdrop-blur-xl lg:flex dark:border-[#38BDF8]/15 dark:bg-[#0B1222]/85"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 px-5 py-6 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-inset"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.6)]">
            <PawPrint className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-white leading-tight">
              FaunaSort
            </span>
            <span className="block text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] truncate">
              Upload. Classify. Sorted.
            </span>
          </span>
        </button>

        {/* Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2 custom-scrollbar">
          <div className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8] ${
                    active
                      ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.75)]'
                      : 'text-[#334155] hover:bg-[#DBEAFE]/70 hover:text-[#1D4ED8] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/80 dark:hover:text-[#7DD3FC]'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform ${
                      active ? 'text-white' : 'text-[#2563EB]/75 group-hover:text-[#1D4ED8] dark:text-[#38BDF8]/80 dark:group-hover:text-[#7DD3FC]'
                    }`}
                    aria-hidden={true}
                  />
                  <span className="flex-1 text-left truncate">{item.label}</span>
                  {item.id === 'history' && historyCount > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-[#DBEAFE] text-[#1D4ED8] dark:bg-[#1E293B] dark:text-[#7DD3FC]'
                      }`}
                    >
                      <AnimatedCounter value={historyCount} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="my-4 border-t border-[#2563EB]/10 dark:border-[#38BDF8]/12" />

          <div className="space-y-1">
            {SECONDARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#38BDF8] ${
                    active
                      ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.75)]'
                      : 'text-[#334155] hover:bg-[#DBEAFE]/70 hover:text-[#1D4ED8] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/80 dark:hover:text-[#7DD3FC]'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? 'text-white' : 'text-[#2563EB]/75 group-hover:text-[#1D4ED8] dark:text-[#38BDF8]/80 dark:group-hover:text-[#7DD3FC]'
                    }`}
                    aria-hidden={true}
                  />
                  <span className="flex-1 text-left truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Bottom Theme Toggle */}
        <div className="border-t border-[#2563EB]/10 p-3 dark:border-[#38BDF8]/12">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex w-full items-center justify-between rounded-xl border border-[#2563EB]/15 bg-white/70 px-3.5 py-2.5 text-sm font-medium text-[#1E3A8A] transition-colors hover:bg-[#DBEAFE]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:border-[#38BDF8]/20 dark:bg-[#162033]/80 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B] dark:focus-visible:ring-[#38BDF8]"
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
              Switch
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#2563EB]/12 bg-white/85 px-4 backdrop-blur-xl lg:hidden dark:border-[#38BDF8]/15 dark:bg-[#0B1222]/85">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-sm">
            <PawPrint className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
            FaunaSort
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline text-xs font-medium text-[#475569] dark:text-[#94A3B8] mr-1">
            {ALL_NAV_ITEMS.find((i) => i.id === activePage)?.label}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2563EB]/15 bg-white/75 text-[#2563EB] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:border-[#38BDF8]/20 dark:bg-[#162033] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile "More" Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More navigation options"
        >
          <div
            className="w-full rounded-t-3xl border-t border-[#2563EB]/15 bg-white p-5 pb-24 shadow-2xl dark:border-[#38BDF8]/20 dark:bg-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                More
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#475569] hover:bg-[#EFF6FF] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2">
              {SECONDARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white'
                        : 'bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE] dark:bg-[#162033] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden={true} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#2563EB]/12 bg-white/92 backdrop-blur-xl lg:hidden dark:border-[#38BDF8]/15 dark:bg-[#0B1222]/92"
      >
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1.5">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[10px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  active
                    ? 'bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]'
                    : 'text-[#64748B] hover:text-[#2563EB] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden={true} />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[10px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
              isSecondaryActive || moreOpen
                ? 'bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]'
                : 'text-[#64748B] hover:text-[#2563EB] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]'
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden={true} />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
