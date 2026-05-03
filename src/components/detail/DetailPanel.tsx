import { useState } from 'react';
import { RecordDetail } from './RecordDetail';
import { FlashbackCard } from './FlashbackCard';
import { OverdueQuestions } from './OverdueQuestions';
import { PasswordGate, hasReviewPassword } from '../settings/PasswordGate';
import { useRecord } from '../../hooks/useDatabase';

interface DetailPanelProps {
  selectedId: string | null;
  onToggleStar: (id: string) => void;
  onSelectRecord: (id: string) => void;
}

export function DetailPanel({
  selectedId,
  onToggleStar,
  onSelectRecord,
}: DetailPanelProps) {
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const record = useRecord(selectedId ?? undefined);

  // Check if this record is older than 30 days and needs password
  const needsPassword =
    selectedId &&
    hasReviewPassword() &&
    record &&
    record.timestamp < Date.now() - 30 * 24 * 60 * 60 * 1000 &&
    !unlockedIds.has(selectedId);

  const handleUnlock = () => {
    if (selectedId) {
      setUnlockedIds((prev) => new Set(prev).add(selectedId));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 pb-24">
      {needsPassword ? (
        <PasswordGate onUnlock={handleUnlock} />
      ) : selectedId ? (
        <RecordDetail
          recordId={selectedId}
          onToggleStar={onToggleStar}
          onSelectRecord={onSelectRecord}
        />
      ) : (
        <div className="space-y-8">
          <OverdueQuestions onSelectRecord={onSelectRecord} />
          <FlashbackCard />
        </div>
      )}
    </div>
  );
}
