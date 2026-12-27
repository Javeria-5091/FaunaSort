import { useCallback, useEffect, useState } from 'react';
import { THEME_STORAGE_KEY } from './constants';
import type {
  ClassifyTabId,
  FaunaCategory,
  HistoryItem,
  PageId,
  ThemeMode,
  WebhookSettings,
} from './types';
import {
  clearAllHistoryItems,
  deleteHistoryItemById,
  getAllChatMessages,
  getAllHistoryItems,
  putHistoryItem,
} from './utils/idb';
import { loadWebhookSettings, saveWebhookSettings } from './utils/settings';
import { ItemDetailModal } from './components/ItemDetailModal';
import { NavShell } from './components/NavShell';
import { AboutPage } from './pages/AboutPage';
import { ChatPage } from './pages/ChatPage';
import { ClassifyPage } from './pages/ClassifyPage';
import { DashboardPage } from './pages/DashboardPage';
import { GalleryPage } from './pages/GalleryPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const VALID_PAGES = new Set<PageId>([
  'dashboard',
  'classify',
  'gallery',
  'history',
  'chat',
  'about',
  'settings',
]);

function readInitialPage(): PageId {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (VALID_PAGES.has(hash as PageId)) return hash as PageId;
  return 'dashboard';
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access issues
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(readInitialPage);
  const [classifyTab, setClassifyTab] = useState<ClassifyTabId>('single');
  const [galleryCategory, setGalleryCategory] = useState<FaunaCategory | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [webhookSettings, setWebhookSettings] = useState<WebhookSettings>(
    loadWebhookSettings
  );
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [chatCount, setChatCount] = useState(0);
  const [isHydrating, setIsHydrating] = useState(true);
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

  // Sync theme class with documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Sync hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const next = readInitialPage();
      setActivePage(next);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Hydrate shared IndexedDB store on startup
  useEffect(() => {
    let active = true;
    Promise.all([getAllHistoryItems(), getAllChatMessages()])
      .then(([items, messages]) => {
        if (!active) return;
        setHistory(items);
        setChatCount(messages.length);
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    if (page !== 'gallery') {
      setGalleryCategory(null);
    }
    if (typeof window !== 'undefined' && window.location.hash !== `#${page}`) {
      window.history.replaceState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenClassifyTab = useCallback(
    (tab: ClassifyTabId) => {
      setClassifyTab(tab);
      navigate('classify');
    },
    [navigate]
  );

  const handleOpenGalleryCategory = useCallback(
    (category: FaunaCategory) => {
      setGalleryCategory(category);
      setActivePage('gallery');
      if (typeof window !== 'undefined' && window.location.hash !== '#gallery') {
        window.history.replaceState(null, '', '#gallery');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleSaveWebhookSettings = useCallback((next: WebhookSettings) => {
    setWebhookSettings(next);
    saveWebhookSettings(next);
  }, []);

  const handleAddHistoryItem = useCallback((item: HistoryItem) => {
    setHistory((prev) => [item, ...prev]);
    void putHistoryItem(item).catch(() => {
      // Keep UI responsive even if IndexedDB rejects in restricted mode
    });
  }, []);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    setSelectedItem((prev) => (prev?.id === id ? null : prev));
    void deleteHistoryItemById(id).catch(() => {
      // ignore storage errors
    });
  }, []);

  const handleClearAllHistory = useCallback(() => {
    setHistory([]);
    setSelectedItem(null);
    void clearAllHistoryItems().catch(() => {
      // ignore storage errors
    });
  }, []);

  return (
    <NavShell
      activePage={activePage}
      onNavigate={navigate}
      historyCount={history.length}
      theme={theme}
      onToggleTheme={handleToggleTheme}
    >
      <div key={activePage} className="animate-page-enter">
        {activePage === 'dashboard' && (
          <DashboardPage
            history={history}
            isHydrating={isHydrating}
            onNavigate={navigate}
            onOpenClassifyTab={handleOpenClassifyTab}
            onOpenGalleryCategory={handleOpenGalleryCategory}
            onSelectItem={setSelectedItem}
          />
        )}

        {activePage === 'classify' && (
          <ClassifyPage
            activeTab={classifyTab}
            onTabChange={setClassifyTab}
            webhookSettings={webhookSettings}
            onAddHistoryItem={handleAddHistoryItem}
          />
        )}

        {activePage === 'gallery' && (
          <GalleryPage
            history={history}
            isHydrating={isHydrating}
            selectedCategory={galleryCategory}
            onSelectCategory={setGalleryCategory}
            onSelectItem={setSelectedItem}
            onGoToClassify={() => handleOpenClassifyTab('single')}
          />
        )}

        {activePage === 'history' && (
          <HistoryPage
            history={history}
            isHydrating={isHydrating}
            onSelectItem={setSelectedItem}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearAllHistory}
            onGoToClassify={() => handleOpenClassifyTab('single')}
          />
        )}

        {activePage === 'chat' && (
          <ChatPage
            webhookSettings={webhookSettings}
            onMessageCountChange={setChatCount}
          />
        )}

        {activePage === 'about' && <AboutPage />}

        {activePage === 'settings' && (
          <SettingsPage
            theme={theme}
            onSetTheme={setTheme}
            webhookSettings={webhookSettings}
            onSaveWebhookSettings={handleSaveWebhookSettings}
            historyCount={history.length}
            chatCount={chatCount}
          />
        )}
      </div>

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onDelete={handleDeleteHistoryItem}
      />
    </NavShell>
  );
}
