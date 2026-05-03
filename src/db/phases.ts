import { db } from './index';
import type { Phase } from '../types';
import { nanoid } from 'nanoid';

export async function addPhase(
  partial: Omit<Phase, 'id'>
): Promise<string> {
  const id = nanoid();
  await db.phases.add({ ...partial, id });
  return id;
}

export async function getPhases(): Promise<Phase[]> {
  return db.phases.orderBy('startTimestamp').reverse().toArray();
}

export async function getPhase(id: string): Promise<Phase | undefined> {
  return db.phases.get(id);
}

export async function updatePhase(id: string, changes: Partial<Phase>): Promise<void> {
  await db.phases.update(id, changes);
}
