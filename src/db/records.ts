import { db } from './index';
import type { CapsuleRecord } from '../types';
import { nanoid } from 'nanoid';
import { openRecord, openRecords, sealRecord } from './secure';

export async function addRecord(
  partial: Omit<CapsuleRecord, 'id' | 'timestamp' | 'starred'>
): Promise<string> {
  const id = nanoid();
  const record: CapsuleRecord = {
    ...partial,
    id,
    timestamp: Date.now(),
    starred: false,
  };
  await db.records.add(await sealRecord(record));
  return id;
}

export async function getRecord(id: string): Promise<CapsuleRecord | undefined> {
  const record = await db.records.get(id);
  return record ? openRecord(record) : undefined;
}

export async function updateRecord(id: string, changes: Partial<CapsuleRecord>): Promise<void> {
  const current = await db.records.get(id);
  if (!current) return;
  const opened = await openRecord(current);
  const updated = await sealRecord({ ...opened, ...changes, encrypted: false, encryptedPayload: undefined });
  await db.records.put(updated);
}

export async function deleteRecord(id: string): Promise<void> {
  await db.records.delete(id);
}

export async function getRecordsByYear(year: number): Promise<CapsuleRecord[]> {
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  return openRecords(await db.records.where('timestamp').between(start, end).reverse().toArray());
}

export async function getAllRecords(): Promise<CapsuleRecord[]> {
  return openRecords(await db.records.orderBy('timestamp').reverse().toArray());
}

export async function getLatestRecord(): Promise<CapsuleRecord | undefined> {
  const record = await db.records.orderBy('timestamp').last();
  return record ? openRecord(record) : undefined;
}

export async function toggleStar(id: string): Promise<void> {
  const record = await db.records.get(id);
  if (record) {
    await db.records.update(id, { starred: !record.starred });
  }
}

export async function getRandomFlashback(): Promise<CapsuleRecord | undefined> {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const oldRecords = await openRecords(await db.records
    .where('timestamp')
    .below(cutoff)
    .toArray());

  if (oldRecords.length === 0) return undefined;

  const lastShownId = localStorage.getItem('lastFlashbackId');
  const candidates = oldRecords.filter((r) => r.id !== lastShownId);
  if (candidates.length === 0) return oldRecords[0];

  const idx = Math.floor(Math.random() * candidates.length);
  const chosen = candidates[idx];
  localStorage.setItem('lastFlashbackId', chosen.id);
  return chosen;
}

export async function getReplies(parentId: string): Promise<CapsuleRecord[]> {
  return openRecords(await db.records.where('parentId').equals(parentId).toArray());
}

export async function getOverdueQuestions(): Promise<CapsuleRecord[]> {
  const now = Date.now();
  const questions = await db.records
    .where('type').equals('question')
    .toArray();
  return openRecords(questions.filter(r => r.targetDate != null && r.targetDate <= now && !r.answered));
}

export async function markQuestionAnswered(questionId: string, answerRecordId: string): Promise<void> {
  await db.records.update(questionId, { answered: true, answerRecordId });
}

export async function getTextRecordsInRange(start: number, end: number): Promise<CapsuleRecord[]> {
  const records = await db.records
    .where('timestamp').between(start, end)
    .toArray();
  const opened = await openRecords(records);
  return opened.filter(r => (r.type === 'note' || r.type === 'reply') && !!r.content);
}

export async function hasChangelogForMonth(year: number, month: number): Promise<boolean> {
  const start = new Date(year, month, 1).getTime();
  const end = new Date(year, month + 1, 1).getTime();
  const result = await db.records
    .where('type').equals('changelog')
    .filter(r => r.timestamp >= start && r.timestamp < end)
    .first();
  return !!result;
}
