import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

export function useAllRecords() {
  return useLiveQuery(
    () => db.records.orderBy('timestamp').reverse().toArray(),
    []
  );
}

export function useRecordsByYear(year: number) {
  return useLiveQuery(() => {
    const start = new Date(year, 0, 1).getTime();
    const end = new Date(year + 1, 0, 1).getTime();
    return db.records.where('timestamp').between(start, end).reverse().toArray();
  }, [year]);
}

export function useRecord(id: string | undefined) {
  return useLiveQuery(
    () => (id ? db.records.get(id) : undefined),
    [id]
  );
}
