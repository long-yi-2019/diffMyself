import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useI18n } from '../../i18n';

interface PasswordGateProps {
  onUnlock: () => void;
}

export function PasswordGate({ onUnlock }: PasswordGateProps) {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stored = localStorage.getItem('reviewPasswordHash');
    if (!stored) { onUnlock(); return; }

    // Simple hash comparison (not cryptographic security, just a gentle barrier)
    const hash = simpleHash(input);
    if (hash === stored) {
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div className="flex items-center justify-center h-64">
      <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-4">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Lock size={20} className="text-gray-400" />
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('reviewPassword')}</h3>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          {t('enterPassword')}
        </p>
        <input
          type="password"
          value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          placeholder={t('passwordPlaceholder')}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 text-center focus:outline-none focus:ring-2 focus:ring-blue-400"
          autoFocus
        />
        {error && (
          <p className="text-xs text-red-500 text-center">{t('wrongPassword')}</p>
        )}
        <button
          type="submit"
          className="w-full px-4 py-2 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors"
        >
          {t('unlock')}
        </button>
      </form>
    </div>
  );
}

export function setReviewPassword(password: string) {
  localStorage.setItem('reviewPasswordHash', simpleHash(password));
}

export function hasReviewPassword(): boolean {
  return !!localStorage.getItem('reviewPasswordHash');
}

export function removeReviewPassword() {
  localStorage.removeItem('reviewPasswordHash');
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}
