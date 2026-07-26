export type RecordType = 'note' | 'photo' | 'audio' | 'beacon' | 'question' | 'reply' | 'changelog';

export interface CapsuleRecord {
  id: string;
  type: RecordType;
  content?: string;
  mediaBlobId?: string;
  location?: { lat: number; lon: number; name?: string };
  weather?: string;
  timestamp: number;
  starred: boolean;
  phaseId?: string;
  parentId?: string;
  targetDate?: number;
  answered?: boolean;
  answerRecordId?: string;
  metadata?: {
    mood?: number;
    tags?: string[];
  };
  encrypted?: boolean;
  encryptedPayload?: string;
}

export interface Phase {
  id: string;
  name: string;
  startTimestamp: number;
  endTimestamp: number;
  description?: string;
  encrypted?: boolean;
  encryptedPayload?: string;
}

export interface BlobStore {
  id: string;
  mimeType: string;
  data: Blob;
  encrypted?: boolean;
}

export interface TemplateQuestion {
  id: string;
  text: string;
  category: string;
}
