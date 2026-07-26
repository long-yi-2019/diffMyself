import { useState, useEffect } from 'react';
import { getRandomFlashback } from '../../db/records';
import { formatDate } from '../../utils/dateUtils';
import { ReplyInput } from './ReplyInput';
import { Clock } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { CapsuleRecord } from '../../types';

export function FlashbackCard() {
  const [record, setRecord] = useState<CapsuleRecord | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [now] = useState(() => Date.now());
  const { t } = useI18n();

  useEffect(() => {
    getRandomFlashback().then((r) => {
      setRecord(r);
      setLoading(false);
    });
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    getRandomFlashback().then((r) => {
      setRecord(r);
      setLoading(false);
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400">{t('loading')}</p>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-6">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-100 to-indigo-100 dark:from-brand-900/40 dark:to-indigo-900/40 flex items-center justify-center mb-5">
          <Clock size={28} className="text-brand-500 dark:text-brand-400" />
        </div>
        <p className="text-gray-600 dark:text-gray-300 text-xl font-semibold">
          {t('keepRecording')}
        </p>
        <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">
          {t('futureSelf')}
        </p>
      </div>
    );
  }

  const daysAgo = Math.floor((now - record.timestamp) / 86400000);

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-gradient-to-br from-brand-50 to-indigo-50 dark:from-brand-900/20 dark:to-indigo-900/20 rounded-2xl p-6 border border-brand-100 dark:border-brand-800 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={16} className="text-brand-500" />
          <span className="text-sm font-medium text-brand-600 dark:text-brand-400">
            {daysAgo} {t('daysAgo')}
          </span>
          <button
            onClick={handleRefresh}
            className="ml-auto text-xs text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
          >
            {t('refresh')}
          </button>
        </div>
        <p className="text-gray-800 dark:text-gray-200 text-base leading-relaxed whitespace-pre-wrap">
          {record.content}
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
          {formatDate(record.timestamp)}
        </p>
      </div>
      <div className="mt-4">
        <ReplyInput parentId={record.id} onReply={() => {}} />
      </div>
    </div>
  );
}
