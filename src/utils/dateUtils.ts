import type { CapsuleRecord } from '../types';

export function getYear(timestamp: number): number {
  return new Date(timestamp).getFullYear();
}

export function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const years = Math.floor(days / 365);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 365) return `${days}d ago`;
  return `${years}y ago`;
}

export function groupRecordsByYear(records: CapsuleRecord[]): Map<number, CapsuleRecord[]> {
  const map = new Map<number, CapsuleRecord[]>();
  for (const record of records) {
    const year = getYear(record.timestamp);
    if (!map.has(year)) map.set(year, []);
    map.get(year)!.push(record);
  }
  return new Map([...map.entries()].sort((a, b) => b[0] - a[0]));
}

export function getDaysAgo(days: number): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}
