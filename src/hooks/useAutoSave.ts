import { useRef, useCallback } from 'react';
import { addRecord, getLatestRecord } from '../db/records';

export function useAutoSave() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>('');

  const save = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (trimmed === lastSavedRef.current) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      const lastRecord = await getLatestRecord();
      if (lastRecord?.content === trimmed) return;

      await addRecord({ type: 'note', content: trimmed });
      lastSavedRef.current = trimmed;
    }, 500);
  }, []);

  const saveImmediate = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const lastRecord = await getLatestRecord();
    if (lastRecord?.content === trimmed) return;

    await addRecord({ type: 'note', content: trimmed });
    lastSavedRef.current = trimmed;
  }, []);

  return { save, saveImmediate };
}
