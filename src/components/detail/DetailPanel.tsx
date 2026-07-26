import { RecordDetail } from './RecordDetail';
import { FlashbackCard } from './FlashbackCard';
import { OverdueQuestions } from './OverdueQuestions';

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
  return (
    <div className="flex-1 overflow-y-auto p-6 pb-24">
      {selectedId ? (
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
