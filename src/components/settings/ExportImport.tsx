import { useState, type ChangeEvent } from 'react';
import { Modal } from '../common/Modal';
import { db } from '../../db';
import { Download, Upload, Loader2, Shield } from 'lucide-react';
import { useI18n } from '../../i18n';
import { decryptWithPassword, encryptWithPassword } from '../../utils/crypto';
import { openBlob, openPhases, openRecords, sealBlob, sealPhase, sealRecord } from '../../db/secure';
import type { BlobStore, CapsuleRecord, Phase, RecordType } from '../../types';

const MAX_IMPORT_BYTES = 100 * 1024 * 1024;
const MAX_RECORDS = 50000;
const MAX_PHASES = 5000;
const MAX_BLOBS = 5000;
const MAX_BLOB_BASE64_CHARS = 30 * 1024 * 1024;
const RECORD_TYPES: RecordType[] = ['note', 'photo', 'audio', 'beacon', 'question', 'reply', 'changelog'];
const SAFE_MIME = /^(image\/(jpeg|png|webp)|audio\/(webm|mpeg|mp4|wav|ogg))$/;

interface PlainExportData {
  schemaVersion: 2;
  records: CapsuleRecord[];
  phases: Phase[];
  blobs: Array<{ id: string; mimeType: string; dataBase64: string }>;
  exportedAt: number;
}

interface EncryptedExportData {
  schemaVersion: 2;
  encrypted: true;
  salt: string;
  payload: string;
  exportedAt: number;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertKeys(value: Record<string, unknown>, keys: string[], label: string): void {
  const allowed = new Set(keys);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`${label} has unknown field: ${key}`);
  }
}

function assertString(value: unknown, label: string, max = 5000): string {
  if (typeof value !== 'string' || value.length > max) throw new Error(`${label} is invalid.`);
  return value;
}

function assertNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} is invalid.`);
  return value;
}

function validateRecord(value: unknown): CapsuleRecord {
  if (!isObject(value)) throw new Error('Record is invalid.');
  assertKeys(value, [
    'id',
    'type',
    'content',
    'mediaBlobId',
    'location',
    'weather',
    'timestamp',
    'starred',
    'phaseId',
    'parentId',
    'targetDate',
    'answered',
    'answerRecordId',
    'metadata',
  ], 'Record');

  const type = assertString(value.type, 'Record type', 32) as RecordType;
  if (!RECORD_TYPES.includes(type)) throw new Error(`Unsupported record type: ${type}`);

  const record: CapsuleRecord = {
    id: assertString(value.id, 'Record id', 160),
    type,
    timestamp: assertNumber(value.timestamp, 'Record timestamp'),
    starred: typeof value.starred === 'boolean' ? value.starred : false,
  };

  if (value.content !== undefined) record.content = assertString(value.content, 'Record content', 200000);
  if (value.mediaBlobId !== undefined) record.mediaBlobId = assertString(value.mediaBlobId, 'Media blob id', 160);
  if (value.weather !== undefined) record.weather = assertString(value.weather, 'Weather', 500);
  if (value.phaseId !== undefined) record.phaseId = assertString(value.phaseId, 'Phase id', 160);
  if (value.parentId !== undefined) record.parentId = assertString(value.parentId, 'Parent id', 160);
  if (value.targetDate !== undefined) record.targetDate = assertNumber(value.targetDate, 'Target date');
  if (value.answered !== undefined) record.answered = typeof value.answered === 'boolean' ? value.answered : false;
  if (value.answerRecordId !== undefined) record.answerRecordId = assertString(value.answerRecordId, 'Answer record id', 160);
  if (value.location !== undefined) {
    if (!isObject(value.location)) throw new Error('Location is invalid.');
    assertKeys(value.location, ['lat', 'lon', 'name'], 'Location');
    record.location = {
      lat: assertNumber(value.location.lat, 'Latitude'),
      lon: assertNumber(value.location.lon, 'Longitude'),
    };
    if (value.location.name !== undefined) record.location.name = assertString(value.location.name, 'Location name', 500);
  }
  if (value.metadata !== undefined) {
    if (!isObject(value.metadata)) throw new Error('Metadata is invalid.');
    assertKeys(value.metadata, ['mood', 'tags'], 'Metadata');
    record.metadata = {};
    if (value.metadata.mood !== undefined) record.metadata.mood = assertNumber(value.metadata.mood, 'Mood');
    if (value.metadata.tags !== undefined) {
      if (!Array.isArray(value.metadata.tags)) throw new Error('Tags are invalid.');
      record.metadata.tags = value.metadata.tags.map((tag) => assertString(tag, 'Tag', 100));
    }
  }
  return record;
}

function validatePhase(value: unknown): Phase {
  if (!isObject(value)) throw new Error('Phase is invalid.');
  assertKeys(value, ['id', 'name', 'startTimestamp', 'endTimestamp', 'description'], 'Phase');
  const phase: Phase = {
    id: assertString(value.id, 'Phase id', 160),
    name: assertString(value.name, 'Phase name', 1000),
    startTimestamp: assertNumber(value.startTimestamp, 'Phase start'),
    endTimestamp: assertNumber(value.endTimestamp, 'Phase end'),
  };
  if (value.description !== undefined) phase.description = assertString(value.description, 'Phase description', 10000);
  return phase;
}

function validateBlob(value: unknown): { id: string; mimeType: string; dataBase64: string } {
  if (!isObject(value)) throw new Error('Blob entry is invalid.');
  assertKeys(value, ['id', 'mimeType', 'dataBase64'], 'Blob');
  const mimeType = assertString(value.mimeType, 'Blob MIME type', 80);
  const dataBase64 = assertString(value.dataBase64, 'Blob data', MAX_BLOB_BASE64_CHARS);
  if (!SAFE_MIME.test(mimeType)) throw new Error(`Unsupported blob MIME type: ${mimeType}`);
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(dataBase64)) throw new Error('Blob data is not valid base64.');
  return {
    id: assertString(value.id, 'Blob id', 160),
    mimeType,
    dataBase64,
  };
}

function validatePlainExport(value: unknown): PlainExportData {
  if (!isObject(value)) throw new Error('Backup JSON must be an object.');
  assertKeys(value, ['schemaVersion', 'records', 'phases', 'blobs', 'exportedAt'], 'Backup');
  if (!Array.isArray(value.records) || value.records.length > MAX_RECORDS) throw new Error('Records array is invalid.');
  if (!Array.isArray(value.phases) || value.phases.length > MAX_PHASES) throw new Error('Phases array is invalid.');
  if (!Array.isArray(value.blobs) || value.blobs.length > MAX_BLOBS) throw new Error('Blobs array is invalid.');
  return {
    schemaVersion: 2,
    records: value.records.map(validateRecord),
    phases: value.phases.map(validatePhase),
    blobs: value.blobs.map(validateBlob),
    exportedAt: assertNumber(value.exportedAt, 'Export timestamp'),
  };
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read blob.'));
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') reject(new Error('Failed to read blob.'));
      else resolve(result.split(',')[1] ?? '');
    };
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

function downloadJson(data: unknown, encrypted: boolean): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `timecapsule-${encrypted ? 'encrypted-' : 'plain-'}backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportImport({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [backupPw, setBackupPw] = useState('');
  const [importPw, setImportPw] = useState('');
  const [plainExport, setPlainExport] = useState(false);
  const [message, setMessage] = useState('');
  const { t } = useI18n();

  const readPlainData = async (): Promise<PlainExportData> => {
    const [records, phases, rawBlobs] = await Promise.all([
      openRecords(await db.records.toArray()),
      openPhases(await db.phases.toArray()),
      db.blobs.toArray(),
    ]);
    const blobs = await Promise.all(
      rawBlobs.map(async (raw) => {
        const opened = await openBlob(raw);
        return {
          id: opened.id,
          mimeType: opened.mimeType,
          dataBase64: await blobToBase64(opened.data),
        };
      })
    );
    return { schemaVersion: 2, records, phases, blobs, exportedAt: Date.now() };
  };

  const handleExport = async () => {
    setExporting(true);
    setMessage('');
    try {
      const data = await readPlainData();
      if (plainExport) {
        downloadJson(data, false);
      } else {
        const encrypted = await encryptWithPassword(JSON.stringify(data), backupPw);
        const envelope: EncryptedExportData = {
          schemaVersion: 2,
          encrypted: true,
          salt: encrypted.salt,
          payload: encrypted.payload,
          exportedAt: Date.now(),
        };
        downloadJson(envelope, true);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('exportFailed'));
    } finally {
      setExporting(false);
    }
  };

  const parseImport = async (file: File): Promise<PlainExportData> => {
    if (file.size > MAX_IMPORT_BYTES) throw new Error(t('importTooLarge'));
    const parsed = JSON.parse(await file.text()) as unknown;
    if (isObject(parsed) && parsed.encrypted === true) {
      assertKeys(parsed, ['schemaVersion', 'encrypted', 'salt', 'payload', 'exportedAt'], 'Encrypted backup');
      const plaintext = await decryptWithPassword(
        assertString(parsed.payload, 'Encrypted payload', MAX_IMPORT_BYTES * 2),
        assertString(parsed.salt, 'Encrypted salt', 200),
        importPw
      );
      return validatePlainExport(JSON.parse(plaintext));
    }
    return validatePlainExport(parsed);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setMessage('');
    try {
      const data = await parseImport(file);
      const sealedRecords = await Promise.all(
        data.records.map((record) => sealRecord({ ...record, encrypted: false, encryptedPayload: undefined }))
      );
      const sealedPhases = await Promise.all(
        data.phases.map((phase) => sealPhase({ ...phase, encrypted: false, encryptedPayload: undefined }))
      );
      const sealedBlobs: BlobStore[] = await Promise.all(
        data.blobs.map((entry) => sealBlob({
          id: entry.id,
          mimeType: entry.mimeType,
          data: base64ToBlob(entry.dataBase64, entry.mimeType),
        }))
      );

      await db.transaction('rw', [db.records, db.phases, db.blobs], async () => {
        await db.records.clear();
        await db.phases.clear();
        await db.blobs.clear();
        if (sealedRecords.length) await db.records.bulkAdd(sealedRecords);
        if (sealedPhases.length) await db.phases.bulkAdd(sealedPhases);
        if (sealedBlobs.length) await db.blobs.bulkAdd(sealedBlobs);
      });
      setMessage(t('importComplete'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t('importFailed'));
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {t('dataBackup')}
        </h2>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-gray-500" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('encryptedBackup')}</h3>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {t('encryptedBackupDesc')}
          </p>
          {!plainExport && (
            <input
              type="password"
              value={backupPw}
              onChange={(e) => setBackupPw(e.target.value)}
              placeholder={t('backupPasswordPlaceholder')}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
              minLength={8}
            />
          )}
          <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <input
              type="checkbox"
              checked={plainExport}
              onChange={(e) => setPlainExport(e.target.checked)}
              className="rounded border-gray-300"
            />
            {t('plainExportOption')}
          </label>
          <button
            onClick={handleExport}
            disabled={exporting || (!plainExport && backupPw.length < 8)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {exporting ? t('exporting') : t('exportAll')}
          </button>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
          <input
            type="password"
            value={importPw}
            onChange={(e) => setImportPw(e.target.value)}
            placeholder={t('importPasswordPlaceholder')}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
          />
          <div className="relative">
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImport}
              disabled={importing}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {importing ? t('importing') : t('importFrom')}
            </div>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            {t('importWarning')}
          </p>
          {message && (
            <p className="text-xs text-gray-500 dark:text-gray-400">{message}</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
