import { ChevronRight } from 'lucide-react';
import { TimelineItem } from './TimelineItem';
import { TimelineItemDot } from './TimelineItemDot';
import { useI18n } from '../../i18n';
import type { CapsuleRecord } from '../../types';

interface YearGroupProps {
  year: number;
  records: CapsuleRecord[];
  replyMap: Map<string, CapsuleRecord[] | undefined>;
  expanded: boolean;
  onToggle: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleStar: (id: string) => void;
}

export function YearGroup({
  year,
  records,
  replyMap,
  expanded,
  onToggle,
  selectedId,
  onSelect,
  onToggleStar,
}: YearGroupProps) {
  const { t } = useI18n();
  const starred = records.filter((r) => r.starred);
  const nonStarred = records.filter((r) => !r.starred);

  return (
    <div className="border-b border-gray-100 dark:border-gray-800">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
      >
        <ChevronRight
          size={18}
          className={`text-gray-400 transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{year}</span>
        <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">
          {records.length} {records.length !== 1 ? t('records') : t('record')}
        </span>
      </button>

      {expanded && (
        <div className="px-2 pb-2">
          {records.map((record) => (
            <div key={record.id}>
              <TimelineItem
                record={record}
                selected={record.id === selectedId}
                onSelect={onSelect}
                onToggleStar={onToggleStar}
              />
              {/* Threaded replies */}
              {replyMap.get(record.id)?.map((reply) => (
                <TimelineItem
                  key={reply.id}
                  record={reply}
                  selected={reply.id === selectedId}
                  onSelect={onSelect}
                  onToggleStar={onToggleStar}
                  indented
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {!expanded && (
        <div className="px-4 pb-3 flex flex-wrap items-center gap-1.5">
          {starred.slice(0, 5).map((r) => (
            <TimelineItem key={r.id} record={r} selected={r.id === selectedId} onSelect={onSelect} onToggleStar={onToggleStar} />
          ))}
          {nonStarred.length > 0 && (
            <div className="flex items-center gap-0.5 ml-1">
              {nonStarred.slice(0, 20).map((r) => (
                <TimelineItemDot key={r.id} record={r} onSelect={onSelect} />
              ))}
              {nonStarred.length > 20 && (
                <span className="text-xs text-gray-400 ml-1">+{nonStarred.length - 20}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
