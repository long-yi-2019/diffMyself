import { useRecord } from '../../hooks/useDatabase';
import { formatDate } from '../../utils/dateUtils';
import { getRecord } from '../../db/records';
import { StarToggle } from '../common/StarToggle';
import { ReplyInput } from './ReplyInput';
import { AskFutureDialog } from './AskFutureDialog';
import { PhotoViewer } from './PhotoViewer';
import { AudioPlayer } from './AudioPlayer';
import { Calendar, ArrowLeft, MessageCircle, SendHorizonal, MapPin } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useI18n } from '../../i18n';
import type { CapsuleRecord } from '../../types';

interface RecordDetailProps {
  recordId: string;
  onToggleStar: (id: string) => void;
  onSelectRecord: (id: string) => void;
}

export function RecordDetail({ recordId, onToggleStar, onSelectRecord }: RecordDetailProps) {
  const record = useRecord(recordId);
  const [parentRecord, setParentRecord] = useState<CapsuleRecord | undefined>();
  const [showReply, setShowReply] = useState(false);
  const [showAskFuture, setShowAskFuture] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (record?.parentId) {
      getRecord(record.parentId).then(setParentRecord);
    } else {
      queueMicrotask(() => setParentRecord(undefined));
    }
  }, [record?.parentId]);

  if (!record) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400">{t('loading')}</p>
      </div>
    );
  }

  const typeLabel = t(record.type as keyof typeof import('../../i18n/zh').default);

  return (
    <div className="max-w-2xl mx-auto">
      {parentRecord && (
        <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border-l-4 border-brand-400">
          <button
            onClick={() => onSelectRecord(parentRecord.id)}
            className="flex items-center gap-1.5 text-xs text-brand-500 hover:text-brand-700 mb-1"
          >
            <ArrowLeft size={12} />
            {t('viewOriginal')}
          </button>
          <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
            {parentRecord.content}
          </p>
        </div>
      )}

      {record.type === 'question' && record.targetDate && (
        <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <p className="text-xs text-amber-600 dark:text-amber-400">
            {record.answered
              ? t('questionAnswered')
              : t('waitingAnswer') + formatDate(record.targetDate)}
          </p>
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
          {typeLabel}
        </span>
        <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
          <Calendar size={12} />
          {formatDate(record.timestamp)}
        </div>
        <div className="ml-auto">
          <StarToggle starred={record.starred} onToggle={() => onToggleStar(record.id)} />
        </div>
      </div>

      {record.type === 'photo' && record.mediaBlobId && (
        <div className="mb-4">
          <PhotoViewer blobId={record.mediaBlobId} />
        </div>
      )}
      {record.type === 'audio' && record.mediaBlobId && (
        <div className="mb-4">
          <AudioPlayer blobId={record.mediaBlobId} />
        </div>
      )}

      {record.type === 'beacon' && record.location && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <MapPin size={16} className="text-green-500" />
          <span className="text-sm text-green-700 dark:text-green-400">
            {record.location.name || `${record.location.lat.toFixed(4)}, ${record.location.lon.toFixed(4)}`}
          </span>
        </div>
      )}

      {record.content && (
        <div className="text-gray-900 dark:text-gray-100 text-base leading-relaxed whitespace-pre-wrap">
          {record.content}
        </div>
      )}

      {record.weather && (
        <div className="mt-3 text-xs text-gray-400 dark:text-gray-500">
          {record.weather}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4">
        {!showReply ? (
          <button
            onClick={() => setShowReply(true)}
            className="flex items-center gap-1.5 text-sm text-brand-500 hover:text-brand-700 transition-colors"
          >
            <MessageCircle size={16} />
            {t('replyBtn')}
          </button>
        ) : (
          <div className="flex-1">
            <ReplyInput parentId={record.id} onReply={() => setShowReply(false)} />
          </div>
        )}
        <button
          onClick={() => setShowAskFuture(true)}
          className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-700 transition-colors"
        >
          <SendHorizonal size={16} />
          {t('askFuture')}
        </button>
      </div>

      <AskFutureDialog
        isOpen={showAskFuture}
        onClose={() => setShowAskFuture(false)}
        parentId={record.id}
      />
    </div>
  );
}
