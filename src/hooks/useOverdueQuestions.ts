import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { openRecords } from '../db/secure';

export function useOverdueQuestions() {
  return useLiveQuery(async () => {
    const now = Date.now();
    const questions = await db.records
      .where('type')
      .equals('question')
      .toArray();
    return openRecords(questions.filter(
      (r) => r.targetDate != null && r.targetDate <= now && !r.answered
    ));
  }, []);
}
