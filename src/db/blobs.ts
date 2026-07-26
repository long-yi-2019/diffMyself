import { db } from './index';
import type { BlobStore } from '../types';
import { nanoid } from 'nanoid';
import { openBlob, sealBlob } from './secure';

export async function addBlob(mimeType: string, data: Blob): Promise<string> {
  const id = nanoid();
  await db.blobs.add(await sealBlob({ id, mimeType, data }));
  return id;
}

export async function getBlob(id: string): Promise<BlobStore | undefined> {
  const blob = await db.blobs.get(id);
  return blob ? openBlob(blob) : undefined;
}

export async function deleteBlob(id: string): Promise<void> {
  await db.blobs.delete(id);
}
