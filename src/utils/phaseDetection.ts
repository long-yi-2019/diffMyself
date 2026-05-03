import type { TranslationKey } from '../i18n/zh';

const LIFE_EVENTS: { pattern: RegExp; key: TranslationKey }[] = [
  { pattern: /毕业|graduation/i, key: 'phaseGraduation' },
  { pattern: /离职|辞职|quit|resign/i, key: 'phaseResignation' },
  { pattern: /搬家|moved/i, key: 'phaseMoving' },
  { pattern: /分手|broke\s*up/i, key: 'phaseBreakup' },
  { pattern: /入职|new\s*job|joined/i, key: 'phaseNewJob' },
  { pattern: /手术|surgery/i, key: 'phaseSurgery' },
  { pattern: /结婚|married|wedding/i, key: 'phaseMarriage' },
  { pattern: /离婚|divorce/i, key: 'phaseDivorce' },
  { pattern: /出院/i, key: 'phaseDischarge' },
];

export function detectLifeEvent(content: string): TranslationKey | null {
  if (!content) return null;
  for (const { pattern, key } of LIFE_EVENTS) {
    if (pattern.test(content)) return key;
  }
  return null;
}
