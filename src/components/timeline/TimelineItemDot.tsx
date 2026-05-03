import { formatDate } from '../../utils/dateUtils';
import type { CapsuleRecord } from '../../types';

interface TimelineItemDotProps {
  record: CapsuleRecord;
  onSelect: (id: string) => void;
}

export function TimelineItemDot({ record, onSelect }: TimelineItemDotProps) {
  return (
    <div className="group relative inline-block">
      <button
        onClick={() => onSelect(record.id)}
        className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500 hover:bg-gray-600 dark:hover:bg-gray-300 transition-colors"
      />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 pointer-events-none">
        <div className="bg-gray-800 dark:bg-gray-700 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap max-w-[200px] truncate shadow-lg">
          {formatDate(record.timestamp)}
          {record.content && (
            <span className="block font-normal opacity-80 truncate">
              {record.content.slice(0, 40)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
