import { useState, useRef, useEffect } from 'react';
import { Plus, Moon, Sun, FileText, Loader2, Settings, Globe, BookOpen, Menu, MoreVertical, X } from 'lucide-react';
import { useI18n } from '../../i18n';

interface TitleBarProps {
  dark: boolean;
  onToggleDark: () => void;
  onNewRecord: () => void;
  canGenerateChangelog: boolean;
  generatingChangelog: boolean;
  onGenerateChangelog: () => void;
  onOpenSettings: () => void;
  onOpenBio: () => void;
  isMobile: boolean;
  onOpenSidebar: () => void;
}

export function TitleBar({
  dark,
  onToggleDark,
  onNewRecord,
  canGenerateChangelog,
  generatingChangelog,
  onGenerateChangelog,
  onOpenSettings,
  onOpenBio,
  isMobile,
  onOpenSidebar,
}: TitleBarProps) {
  const { t, locale, setLocale } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // In the Tauri desktop shell the native title bar is hidden (titleBarStyle:
  // Overlay), so reserve space for the macOS traffic-light buttons and make
  // the header a window drag region.
  const isTauriApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  if (isMobile) {
    return (
      <header className="h-12 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-3 bg-white dark:bg-gray-900 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenSidebar}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-base font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            {t('appTitle')}
          </h1>
        </div>
        <div className="flex items-center gap-1">
          {canGenerateChangelog && (
            <button
              onClick={onGenerateChangelog}
              disabled={generatingChangelog}
              className="p-1.5 rounded-lg text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 disabled:opacity-50 transition-colors"
            >
              {generatingChangelog ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
            </button>
          )}
          <button
            onClick={onNewRecord}
            className="p-1.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700 transition-colors"
          >
            <Plus size={18} />
          </button>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
            >
              {menuOpen ? <X size={18} /> : <MoreVertical size={18} />}
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                <button
                  onClick={() => { onOpenBio(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <BookOpen size={16} />
                  {t('generateBio')}
                </button>
                <button
                  onClick={() => { setLocale(locale === 'zh' ? 'en' : 'zh'); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Globe size={16} />
                  {t('switchLang')}
                </button>
                <button
                  onClick={() => { onOpenSettings(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Settings size={16} />
                  {t('settings')}
                </button>
                <button
                  onClick={() => { onToggleDark(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  {dark ? <Sun size={16} /> : <Moon size={16} />}
                  {t('darkMode')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header
      data-tauri-drag-region
      className={`h-14 border-b border-gray-200/70 dark:border-gray-800 flex items-center justify-between pr-4 ${isTauriApp ? 'pl-24' : 'pl-4'} bg-white/80 dark:bg-gray-900/80 backdrop-blur shrink-0`}
    >
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight pointer-events-none">
        {t('appTitle')}
      </h1>
      <div className="flex items-center gap-2">
        {canGenerateChangelog && (
          <button
            onClick={onGenerateChangelog}
            disabled={generatingChangelog}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-brand-200 dark:border-brand-800 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/30 disabled:opacity-50 transition-colors"
          >
            {generatingChangelog ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
            {generatingChangelog ? t('generating') : t('monthlyLog')}
          </button>
        )}
        <button
          onClick={onNewRecord}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-colors"
        >
          <Plus size={16} />
          {t('new')}
        </button>
        <button
          onClick={onOpenBio}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
          title={t('generateBio')}
        >
          <BookOpen size={18} />
        </button>
        <button
          onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
          title={t('switchLang')}
        >
          <Globe size={18} />
        </button>
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
          title={t('settings')}
        >
          <Settings size={18} />
        </button>
        <button
          onClick={onToggleDark}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
          title={t('darkMode')}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
