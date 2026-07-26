import { useState, useEffect, useMemo } from 'react';
import { useAllRecords } from '../../hooks/useDatabase';
import { groupRecordsByYear } from '../../utils/dateUtils';
import { YearGroup } from './YearGroup';
import { useI18n } from '../../i18n';
import { Sparkles } from 'lucide-react';

interface TimelineProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleStar: (id: string) => void;
}

export function Timeline({ selectedId, onSelect, onToggleStar }: TimelineProps) {
  const records = useAllRecords();
  const { t } = useI18n();
  const [expandedYears, setExpandedYears] = useState<Set<number>>(() => {
    try {
      const stored = localStorage.getItem('expandedYears');
      if (stored) return new Set(JSON.parse(stored));
    } catch {
      // Ignore invalid persisted UI state.
    }
    return new Set([new Date().getFullYear()]);
  });

  useEffect(() => {
    localStorage.setItem('expandedYears', JSON.stringify([...expandedYears]));
  }, [expandedYears]);

  const replyMap = useMemo(() => {
    const map = new Map<string, typeof records>();
    if (!records) return map;
    for (const r of records) {
      if (r.parentId) {
        const existing = map.get(r.parentId) || [];
        existing.push(r);
        map.set(r.parentId, existing);
      }
    }
    return map;
  }, [records]);

  const topLevel = useMemo(
    () => records?.filter((r) => !r.parentId) ?? [],
    [records]
  );

  const grouped = topLevel.length > 0
    ? groupRecordsByYear(topLevel)
    : new Map<number, never[]>();

  const toggleYear = (year: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  };

  if (!records) {
    return (
      <div className="h-full border-r border-gray-200 dark:border-gray-700 p-4">
        <p className="text-sm text-gray-400">{t('loading')}</p>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="h-full border-r border-gray-200 dark:border-gray-700 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-100 to-indigo-100 dark:from-brand-900/40 dark:to-indigo-900/40 flex items-center justify-center mb-4">
          <Sparkles size={24} className="text-brand-500 dark:text-brand-400" />
        </div>
        <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {t('noRecords')}
        </p>
      </div>
    );
  }

  return (
    <div className="h-full border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
      {[...grouped.entries()].map(([year, yearRecords]) => (
        <YearGroup
          key={year}
          year={year}
          records={yearRecords}
          replyMap={replyMap}
          expanded={expandedYears.has(year)}
          onToggle={() => toggleYear(year)}
          selectedId={selectedId}
          onSelect={onSelect}
          onToggleStar={onToggleStar}
        />
      ))}
    </div>
  );
}
