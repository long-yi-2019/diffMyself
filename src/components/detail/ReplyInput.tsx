import { useState } from 'react';
import { addRecord } from '../../db/records';
import { useI18n } from '../../i18n';

interface ReplyInputProps {
  parentId: string;
  onReply: () => void;
}

export function ReplyInput({ parentId, onReply }: ReplyInputProps) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { t } = useI18n();

  const handleSubmit = async () => {
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    await addRecord({ type: 'reply', content: text.trim(), parentId });
    setText('');
    setSubmitting(false);
    onReply();
  };

  return (
    <div className="flex items-end gap-2 mt-3">
      <textarea
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
        placeholder={t('replyPlaceholder')}
        className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <button
        onClick={handleSubmit}
        disabled={!text.trim() || submitting}
        className="px-4 py-2 text-sm rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {t('replySubmit')}
      </button>
    </div>
  );
}
