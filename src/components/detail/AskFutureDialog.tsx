import { useState } from 'react';
import { Modal } from '../common/Modal';
import { addRecord } from '../../db/records';
import { SendHorizonal } from 'lucide-react';
import { useI18n } from '../../i18n';

interface AskFutureDialogProps {
  isOpen: boolean;
  onClose: () => void;
  parentId?: string;
}

export function AskFutureDialog({ isOpen, onClose, parentId }: AskFutureDialogProps) {
  const [text, setText] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const { t } = useI18n();

  const handleSubmit = async () => {
    if (!text.trim() || !targetDate) return;
    const ts = new Date(targetDate).getTime();
    await addRecord({
      type: 'question',
      content: text.trim(),
      targetDate: ts,
      parentId,
    });
    setText('');
    setTargetDate('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        {t('askFutureTitle')}
      </h2>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('askFuturePlaceholder')}
        className="w-full resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-400 mb-3"
      />
      <div className="mb-4">
        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
          {t('targetDate')}
        </label>
        <input
          type="date"
          value={targetDate}
          min={new Date().toISOString().split('T')[0]}
          onChange={(e) => setTargetDate(e.target.value)}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {t('cancelBtn')}
        </button>
        <button
          onClick={handleSubmit}
          disabled={!text.trim() || !targetDate}
          className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <SendHorizonal size={14} />
          {t('sendToFuture')}
        </button>
      </div>
    </Modal>
  );
}
