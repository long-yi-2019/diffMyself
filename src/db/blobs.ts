import { db } from './index';
import type { BlobStore } from '../types';
import { nanoid } from 'nanoid';

export async function addBlob(mimeType: string, data: Blob): Promise<string> {
  const id = nanoid();
  await db.blobs.add({ id, mimeType, data });
  return id;
}

export async function getBlob(id: string): Promise<BlobStore | undefined> {
  return db.blobs.get(id);
}

export async function deleteBlob(id: string): Promise<void> {
  await db.blobs.delete(id);
}
