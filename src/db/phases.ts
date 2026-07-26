import { db } from './index';
import type { Phase } from '../types';
import { nanoid } from 'nanoid';
import { openPhase, openPhases, sealPhase } from './secure';

export async function addPhase(
  partial: Omit<Phase, 'id'>
): Promise<string> {
  const id = nanoid();
  await db.phases.add(await sealPhase({ ...partial, id }));
  return id;
}

export async function getPhases(): Promise<Phase[]> {
  return openPhases(await db.phases.orderBy('startTimestamp').reverse().toArray());
}

export async function getPhase(id: string): Promise<Phase | undefined> {
  const phase = await db.phases.get(id);
  return phase ? openPhase(phase) : undefined;
}

export async function updatePhase(id: string, changes: Partial<Phase>): Promise<void> {
  const current = await db.phases.get(id);
  if (!current) return;
  const opened = await openPhase(current);
  const updated = await sealPhase({ ...opened, ...changes, encrypted: false, encryptedPayload: undefined });
  await db.phases.put(updated);
}
