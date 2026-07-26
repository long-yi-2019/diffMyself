import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { createVault, isVaultConfigured, unlockVault } from '../../utils/crypto';
import { migratePlaintextToEncrypted } from '../../db/secure';

interface PasswordGateProps {
  onUnlock: () => void;
}

export function PasswordGate({ onUnlock }: PasswordGateProps) {
  const { t } = useI18n();
  const configured = isVaultConfigured();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!configured && password !== confirm) {
      setError(t('passwordMismatch'));
      return;
    }

    setBusy(true);
    try {
      if (configured) {
        await unlockVault(password);
      } else {
        await createVault(password);
      }
      await migratePlaintextToEncrypted();
      onUnlock();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('wrongPassword'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-white dark:bg-gray-900 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-center gap-2">
          {configured ? (
            <Lock size={22} className="text-brand-500" />
          ) : (
            <ShieldCheck size={22} className="text-brand-500" />
          )}
          <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {configured ? t('unlockVault') : t('setVaultPassword')}
          </h1>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center leading-relaxed">
          {configured ? t('vaultUnlockDesc') : t('vaultSetupDesc')}
        </p>
        <input
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError('');
          }}
          placeholder={t('passwordPlaceholder')}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 text-center focus:outline-none focus:ring-2 focus:ring-brand-400"
          autoFocus
          minLength={8}
        />
        {!configured && (
          <input
            type="password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError('');
            }}
            placeholder={t('confirmPasswordPlaceholder')}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 text-center focus:outline-none focus:ring-2 focus:ring-brand-400"
            minLength={8}
          />
        )}
        {error && (
          <p className="text-xs text-red-500 text-center">{error}</p>
        )}
        <button
          type="submit"
          disabled={busy || password.length < 8 || (!configured && confirm.length < 8)}
          className="w-full px-4 py-2 text-sm rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 transition-colors"
        >
          {busy ? t('unlocking') : configured ? t('unlock') : t('createVault')}
        </button>
      </form>
    </div>
  );
}
