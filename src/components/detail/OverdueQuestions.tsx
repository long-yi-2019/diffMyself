import { useState } from 'react';
import { useOverdueQuestions } from '../../hooks/useOverdueQuestions';
import { addRecord, markQuestionAnswered } from '../../db/records';
import { formatDate } from '../../utils/dateUtils';
import { Bell } from 'lucide-react';
import { useI18n } from '../../i18n';

export function OverdueQuestions({ onSelectRecord }: { onSelectRecord: (id: string) => void }) {
  const overdue = useOverdueQuestions();
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const { t } = useI18n();

  if (!overdue || overdue.length === 0) return null;

  const handleAnswer = async (questionId: string) => {
    if (!answerText.trim()) return;
    const answerId = await addRecord({
      type: 'reply',
      content: answerText.trim(),
      parentId: questionId,
    });
    await markQuestionAnswered(questionId, answerId);
    setAnswering(null);
    setAnswerText('');
  };

  return (
    <div className="space-y-3">
      {overdue.map((q) => (
        <div
          key={q.id}
          className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4"
        >
          <div className="flex items-start gap-2">
            <Bell size={16} className="text-amber-500 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-amber-600 dark:text-amber-400 mb-1">
                {t('questionFrom')}{formatDate(q.timestamp)}
              </p>
              <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                {q.content}
              </p>
              {answering === q.id ? (
                <div className="mt-3 flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder={t('answerPlaceholder')}
                    className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-400"
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setAnswering(null); setAnswerText(''); }}
                      className="px-3 py-2 text-xs rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      onClick={() => handleAnswer(q.id)}
                      disabled={!answerText.trim()}
                      className="px-3 py-2 text-xs rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40"
                    >
                      {t('answer')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setAnswering(q.id)}
                    className="text-xs text-brand-500 hover:text-brand-700"
                  >
                    {t('answerNow')}
                  </button>
                  <button
                    onClick={() => onSelectRecord(q.id)}
                    className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {t('view')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
