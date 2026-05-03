import { useState } from 'react';
import { Modal } from '../common/Modal';
import { db } from '../../db';
import { Download, Upload, Loader2, Lock, Unlock, Shield } from 'lucide-react';
import { useI18n } from '../../i18n';
import { setReviewPassword, hasReviewPassword, removeReviewPassword } from './PasswordGate';
import { initEncryption, isEncryptionEnabled, disableEncryption } from '../../utils/crypto';
import type { CapsuleRecord, Phase } from '../../types';

interface ExportData {
  records: CapsuleRecord[];
  phases: Phase[];
  blobs: Array<{ id: string; mimeType: string; dataBase64: string }>;
  exportedAt: number;
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(blob);
  });
}

async function base64ToBlob(base64: string, mimeType: string): Promise<Blob> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

export function ExportImport({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [reviewPw, setReviewPw] = useState('');
  const [encPw, setEncPw] = useState('');
  const { t } = useI18n();

  const hasRvPw = hasReviewPassword();
  const hasEnc = isEncryptionEnabled();

  const handleExport = async () => {
    setExporting(true);
    try {
      const records = await db.records.toArray();
      const phases = await db.phases.toArray();
      const rawBlobs = await db.blobs.toArray();

      const blobs = await Promise.all(
        rawBlobs.map(async (b) => ({
          id: b.id,
          mimeType: b.mimeType,
          dataBase64: await blobToBase64(b.data),
        }))
      );

      const data: ExportData = { records, phases, blobs, exportedAt: Date.now() };
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `timecapsule-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as ExportData;

      await db.transaction('rw', [db.records, db.phases, db.blobs], async () => {
        await db.records.clear();
        await db.phases.clear();
        await db.blobs.clear();

        if (data.records?.length) await db.records.bulkAdd(data.records);
        if (data.phases?.length) await db.phases.bulkAdd(data.phases);
        if (data.blobs?.length) {
          const blobEntries = await Promise.all(
            data.blobs.map(async (b) => ({
              id: b.id,
              mimeType: b.mimeType,
              data: await base64ToBlob(b.dataBase64, b.mimeType),
            }))
          );
          await db.blobs.bulkAdd(blobEntries);
        }
      });
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {t('dataBackup')}
        </h2>

        {/* Export / Import */}
        <div className="space-y-3">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {exporting ? t('exporting') : t('exportAll')}
          </button>

          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              disabled={importing}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {importing ? t('importing') : t('importFrom')}
            </div>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            {t('importWarning')}
          </p>
        </div>

        {/* Review Password */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-gray-500" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('reviewPassword')}</h3>
            {hasRvPw && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">{t('reviewPasswordSet')}</span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {t('reviewPasswordDesc')}
          </p>
          {hasRvPw ? (
            <button
              onClick={() => { removeReviewPassword(); onClose(); }}
              className="text-xs text-red-500 hover:text-red-600"
            >
              {t('removeReviewPassword')}
            </button>
          ) : (
            <div className="flex gap-2">
              <input
                type="password"
                value={reviewPw}
                onChange={(e) => setReviewPw(e.target.value)}
                placeholder={t('setReviewPasswordPlaceholder')}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100"
              />
              <button
                onClick={() => { if (reviewPw) { setReviewPassword(reviewPw); setReviewPw(''); onClose(); } }}
                disabled={!reviewPw}
                className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800 hover:opacity-80 disabled:opacity-40"
              >
                {t('set')}
              </button>
            </div>
          )}
        </div>

        {/* Encryption */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-gray-500" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('encryption')}</h3>
            {hasEnc && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">{t('encryptionEnabledBadge')}</span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {t('encryptionDescDetail')}
          </p>
          {hasEnc ? (
            <div className="flex gap-2">
              <input
                type="password"
                value={encPw}
                onChange={(e) => setEncPw(e.target.value)}
                placeholder={t('unlockPasswordPlaceholder')}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100"
              />
              <button
                onClick={async () => { if (encPw) { await initEncryption(encPw); setEncPw(''); } }}
                className="px-3 py-1.5 text-xs rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-40"
                disabled={!encPw}
              >
                <Unlock size={12} className="inline mr-1" />{t('unlock')}
              </button>
              <button
                onClick={() => { disableEncryption(); onClose(); }}
                className="px-3 py-1.5 text-xs rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                {t('close')}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="password"
                value={encPw}
                onChange={(e) => setEncPw(e.target.value)}
                placeholder={t('setEncryptionPasswordPlaceholder')}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100"
              />
              <button
                onClick={async () => { if (encPw) { await initEncryption(encPw); setEncPw(''); onClose(); } }}
                disabled={!encPw}
                className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800 hover:opacity-80 disabled:opacity-40"
              >
                {t('enable')}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
