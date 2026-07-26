import { db } from './index';
import { decryptBytes, decryptJson, encryptBytes, encryptJson, isVaultUnlocked } from '../utils/crypto';
import type { BlobStore, CapsuleRecord, Phase } from '../types';

type RecordPayload = Pick<CapsuleRecord, 'content' | 'mediaBlobId' | 'location' | 'weather' | 'metadata'>;
type PhasePayload = Pick<Phase, 'name' | 'description'>;

const recordPayloadKeys: Array<keyof RecordPayload> = [
  'content',
  'mediaBlobId',
  'location',
  'weather',
  'metadata',
];

function hasRecordPayload(record: CapsuleRecord): boolean {
  return recordPayloadKeys.some((key) => record[key] !== undefined);
}

export async function sealRecord(record: CapsuleRecord): Promise<CapsuleRecord> {
  if (!isVaultUnlocked() || record.encrypted) return record;
  if (!hasRecordPayload(record)) return { ...record, encrypted: true };

  const payload: RecordPayload = {};
  for (const key of recordPayloadKeys) {
    const value = record[key];
    if (value !== undefined) {
      (payload as Record<string, unknown>)[key] = value;
    }
  }

  const sealed: CapsuleRecord = {
    ...record,
    encrypted: true,
    encryptedPayload: await encryptJson(payload),
  };
  for (const key of recordPayloadKeys) {
    delete sealed[key];
  }
  return sealed;
}

export async function openRecord(record: CapsuleRecord): Promise<CapsuleRecord> {
  if (!record.encrypted) return record;
  if (!record.encryptedPayload) return { ...record, encryptedPayload: undefined };

  const payload = await decryptJson<RecordPayload>(record.encryptedPayload);
  return {
    ...record,
    ...payload,
    encryptedPayload: undefined,
  };
}

export async function openRecords(records: CapsuleRecord[]): Promise<CapsuleRecord[]> {
  return Promise.all(records.map(openRecord));
}

export async function sealPhase(phase: Phase): Promise<Phase> {
  if (!isVaultUnlocked() || phase.encrypted) return phase;
  const payload: PhasePayload = {
    name: phase.name,
    description: phase.description,
  };
  const sealed: Phase = {
    ...phase,
    name: '',
    description: undefined,
    encrypted: true,
    encryptedPayload: await encryptJson(payload),
  };
  return sealed;
}

export async function openPhase(phase: Phase): Promise<Phase> {
  if (!phase.encrypted || !phase.encryptedPayload) return phase;
  const payload = await decryptJson<PhasePayload>(phase.encryptedPayload);
  return {
    ...phase,
    ...payload,
    encryptedPayload: undefined,
  };
}

export async function openPhases(phases: Phase[]): Promise<Phase[]> {
  return Promise.all(phases.map(openPhase));
}

export async function sealBlob(blob: BlobStore): Promise<BlobStore> {
  if (!isVaultUnlocked() || blob.encrypted) return blob;
  const data = new Uint8Array(await blob.data.arrayBuffer());
  const sealedText = await encryptBytes(data);
  return {
    ...blob,
    encrypted: true,
    data: new Blob([sealedText], { type: 'text/plain' }),
  };
}

export async function openBlob(blob: BlobStore): Promise<BlobStore> {
  if (!blob.encrypted) return blob;
  const sealedText = await blob.data.text();
  const data = await decryptBytes(sealedText);
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  return {
    ...blob,
    data: new Blob([buffer], { type: blob.mimeType }),
  };
}

export async function migratePlaintextToEncrypted(): Promise<void> {
  if (!isVaultUnlocked()) throw new Error('Vault is locked.');

  const [records, phases, blobs] = await Promise.all([
    db.records.toArray(),
    db.phases.toArray(),
    db.blobs.toArray(),
  ]);

  await db.transaction('rw', [db.records, db.phases, db.blobs], async () => {
    const sealedRecords = await Promise.all(records.filter((r) => !r.encrypted).map(sealRecord));
    const sealedPhases = await Promise.all(phases.filter((p) => !p.encrypted).map(sealPhase));
    const sealedBlobs = await Promise.all(blobs.filter((b) => !b.encrypted).map(sealBlob));

    if (sealedRecords.length) await db.records.bulkPut(sealedRecords);
    if (sealedPhases.length) await db.phases.bulkPut(sealedPhases);
    if (sealedBlobs.length) await db.blobs.bulkPut(sealedBlobs);
  });
}
