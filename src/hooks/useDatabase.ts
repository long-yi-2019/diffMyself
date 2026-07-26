import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { openRecord, openRecords } from '../db/secure';

export function useAllRecords() {
  return useLiveQuery(
    async () => openRecords(await db.records.orderBy('timestamp').reverse().toArray()),
    []
  );
}

export function useRecordsByYear(year: number) {
  return useLiveQuery(async () => {
    const start = new Date(year, 0, 1).getTime();
    const end = new Date(year + 1, 0, 1).getTime();
    return openRecords(await db.records.where('timestamp').between(start, end).reverse().toArray());
  }, [year]);
}

export function useRecord(id: string | undefined) {
  return useLiveQuery(
    async () => {
      if (!id) return undefined;
      const record = await db.records.get(id);
      return record ? openRecord(record) : undefined;
    },
    [id]
  );
}
