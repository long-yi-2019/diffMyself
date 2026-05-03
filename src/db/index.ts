import Dexie, { type Table } from 'dexie';
import type { CapsuleRecord, Phase, BlobStore } from '../types';

export class TimeCapsuleDB extends Dexie {
  records!: Table<CapsuleRecord, string>;
  phases!: Table<Phase, string>;
  blobs!: Table<BlobStore, string>;

  constructor() {
    super('TimeCapsuleDB');
    this.version(1).stores({
      records: 'id, timestamp, type, phaseId, parentId, starred, targetDate',
      phases: 'id, startTimestamp',
      blobs: 'id',
    });
  }
}

export const db = new TimeCapsuleDB();
