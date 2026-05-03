import { Plus, Moon, Sun, FileText, Loader2, Settings, Globe, BookOpen } from 'lucide-react';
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
}: TitleBarProps) {
  const { t, locale, setLocale } = useI18n();

  return (
    <header className="h-14 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 bg-white dark:bg-gray-900">
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
        {t('appTitle')}
      </h1>
      <div className="flex items-center gap-2">
        {canGenerateChangelog && (
          <button
            onClick={onGenerateChangelog}
            disabled={generatingChangelog}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50 transition-colors"
          >
            {generatingChangelog ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
            {generatingChangelog ? t('generating') : t('monthlyLog')}
          </button>
        )}
        <button
          onClick={onNewRecord}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors"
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
