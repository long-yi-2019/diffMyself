import { useState, useEffect, useCallback } from 'react';
import { getTextRecordsInRange, hasChangelogForMonth, addRecord } from '../db/records';
import { analyzeRecords, generateChangelogText } from '../utils/analysis';
import { useI18n } from '../i18n';

export function useChangelog() {
  const { t } = useI18n();
  const [generating, setGenerating] = useState(false);
  const [canGenerate, setCanGenerate] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  useEffect(() => {
    // Check if current month already has a changelog
    const now = new Date();
    hasChangelogForMonth(now.getFullYear(), now.getMonth()).then((exists) => {
      // Can generate if: at least 1 day into the month, no changelog yet
      setCanGenerate(!exists && now.getDate() > 1);
    });
  }, []);

  const generate = useCallback(async () => {
    setGenerating(true);
    try {
      const now = new Date();
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();

      const thisRecords = await getTextRecordsInRange(thisMonthStart, Date.now());
      const lastRecords = await getTextRecordsInRange(lastMonthStart, thisMonthStart);

      const data = analyzeRecords(
        thisRecords.map((r) => r.content!),
        thisRecords.map((r) => r.timestamp),
        lastRecords.map((r) => r.content!),
        lastRecords.map((r) => r.timestamp),
        t,
      );

      const text = generateChangelogText(data, t);
      await addRecord({ type: 'changelog', content: text });
      setLastResult(text);
      setCanGenerate(false);
    } finally {
      setGenerating(false);
    }
  }, [t]);

  return { generating, canGenerate, generate, lastResult };
}
