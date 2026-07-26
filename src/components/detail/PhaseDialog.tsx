import { useState } from 'react';
import { Modal } from '../common/Modal';
import { addPhase } from '../../db/phases';
import { updateRecord } from '../../db/records';
import { db } from '../../db';
import { Bookmark } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { CapsuleRecord } from '../../types';

interface PhaseDialogProps {
  isOpen: boolean;
  onClose: () => void;
  eventLabel: string;
  record: CapsuleRecord;
}

export function PhaseDialog({ isOpen, onClose, eventLabel, record }: PhaseDialogProps) {
  const { t } = useI18n();
  const translatedLabel = t(eventLabel);
  const [name, setName] = useState(translatedLabel + t('phaseSuffix'));

  const handleConfirm = async () => {
    const ts = record.timestamp;
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const start = ts - thirtyDays;
    const end = ts + thirtyDays;

    const phaseId = await addPhase({
      name: name || translatedLabel,
      startTimestamp: start,
      endTimestamp: end,
    });

    const nearby = await db.records
      .where('timestamp')
      .between(start, end)
      .toArray();
    await Promise.all(
      nearby.map((r) => updateRecord(r.id, { phaseId }))
    );

    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Bookmark size={20} className="text-amber-500" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {t('lifeEventDetected')}
          </h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {t('noticedEvent')}<span className="font-medium text-amber-600 dark:text-amber-400">{translatedLabel}</span>{t('archiveQuestion')}
        </p>
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            {t('phaseName')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500">
          {t('phaseHint')}
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {t('skip')}
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-sm rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition-colors"
          >
            {t('archivePhase')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
