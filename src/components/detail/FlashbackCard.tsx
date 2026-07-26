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
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Clock size={48} className="text-gray-300 dark:text-gray-600 mb-4" />
        <p className="text-gray-500 dark:text-gray-400 text-lg">
          {t('keepRecording')}
        </p>
        <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
          {t('futureSelf')}
        </p>
      </div>
    );
  }

  const daysAgo = Math.floor((now - record.timestamp) / 86400000);

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-100 dark:border-blue-800">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={16} className="text-blue-500" />
          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
            {daysAgo} {t('daysAgo')}
          </span>
          <button
            onClick={handleRefresh}
            className="ml-auto text-xs text-blue-400 hover:text-blue-600 dark:hover:text-blue-300"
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
