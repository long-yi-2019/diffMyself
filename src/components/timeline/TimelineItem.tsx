import { formatRelativeTime } from '../../utils/dateUtils';
import { StarToggle } from '../common/StarToggle';
import { CornerDownRight } from 'lucide-react';
import type { CapsuleRecord } from '../../types';

const TYPE_COLORS: Record<CapsuleRecord['type'], string> = {
  note: 'bg-gray-400',
  photo: 'bg-pink-400',
  audio: 'bg-purple-400',
  beacon: 'bg-green-400',
  question: 'bg-yellow-400',
  reply: 'bg-brand-400',
  changelog: 'bg-emerald-400',
};

interface TimelineItemProps {
  record: CapsuleRecord;
  selected: boolean;
  onSelect: (id: string) => void;
  onToggleStar: (id: string) => void;
  indented?: boolean;
}

export function TimelineItem({ record, selected, onSelect, onToggleStar, indented }: TimelineItemProps) {
  return (
    <div
      onClick={() => onSelect(record.id)}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        indented ? 'ml-6 border-l-2 border-brand-200 dark:border-brand-800 pl-3' : ''
      } ${
        selected
          ? 'bg-brand-50 dark:bg-brand-900/30'
          : 'hover:bg-gray-50 dark:hover:bg-gray-800'
      }`}
    >
      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${TYPE_COLORS[record.type]}`} />
      {indented && <CornerDownRight size={12} className="text-brand-300 dark:text-brand-600 shrink-0" />}
      <div className="flex-1 min-w-0">
        <p className={`truncate ${indented ? 'text-xs' : 'text-sm'} text-gray-800 dark:text-gray-200`}>
          {record.content || `[${record.type}]`}
        </p>
      </div>
      <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
        {formatRelativeTime(record.timestamp)}
      </span>
      <StarToggle starred={record.starred} onToggle={() => onToggleStar(record.id)} />
    </div>
  );
}
