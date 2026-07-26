import { useState, useEffect, useCallback } from 'react';
import { Modal } from '../common/Modal';
import { addRecord, getAllRecords } from '../../db/records';
import { formatDate } from '../../utils/dateUtils';
import { BookOpen, Copy, Save, Loader2 } from 'lucide-react';
import { useI18n } from '../../i18n';

const KEYWORDS = /我|第一次|终于|后悔|不再|学会|开始|结束|决定|第一次|first\s*time|finally|regret|learned|decided|started|stopped|realized/i;

interface BioGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BioGenerator({ isOpen, onClose }: BioGeneratorProps) {
  const { t } = useI18n();
  const [bio, setBio] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateBio = useCallback(async () => {
    setLoading(true);
    try {
      const allRecords = (await getAllRecords()).filter(
        (r) => (r.type === 'note' || r.type === 'reply') &&
          !!r.content &&
          r.content.length > 10 &&
          KEYWORDS.test(r.content)
      );

      // Group by year, take max 3 per year
      const byYear = new Map<number, typeof allRecords>();
      for (const r of allRecords) {
        const year = new Date(r.timestamp).getFullYear();
        if (!byYear.has(year)) byYear.set(year, []);
        byYear.get(year)!.push(r);
      }

      const selected: typeof allRecords = [];
      const years = [...byYear.keys()].sort((a, b) => a - b);
      for (const year of years) {
        const yearRecords = byYear.get(year)!
          .sort((a, b) => a.timestamp - b.timestamp)
          .slice(0, 3);
        selected.push(...yearRecords);
      }

      if (selected.length === 0) {
        setBio('');
        setLoading(false);
        return;
      }

      const lines = selected.map((r) => {
        const date = formatDate(r.timestamp).split(' ')[0];
        return `[${date}] ${r.content}`;
      });

      setBio(lines.join('\n\n'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && !bio) {
      queueMicrotask(() => {
        void generateBio();
      });
    }
  }, [isOpen, bio, generateBio]);

  const handleCopy = () => {
    if (bio) {
      navigator.clipboard.writeText(bio);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveAsNote = async () => {
    if (bio) {
      await addRecord({ type: 'note', content: bio });
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen size={20} className="text-purple-500" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {t('bioTitle')}
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-gray-400" />
          </div>
        ) : bio === '' ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
            {t('bioEmpty')}
          </p>
        ) : bio ? (
          <>
            <div className="max-h-[60vh] overflow-y-auto bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
              <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-sans leading-relaxed">
                {bio}
              </pre>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <Copy size={14} />
                {copied ? t('copied') : t('copy')}
              </button>
              <button
                onClick={handleSaveAsNote}
                className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-purple-500 text-white hover:bg-purple-600"
              >
                <Save size={14} />
                {t('saveAsNote')}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
