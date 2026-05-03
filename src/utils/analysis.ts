// Lightweight word frequency analysis for monthly changelog generation
// Works with both English (via compromise) and Chinese (character-based)

import nlp from 'compromise';

const EN_STOP_WORDS = new Set([
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your',
  'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her',
  'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs',
  'themselves', 'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those',
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'having', 'do', 'does', 'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if',
  'or', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'through', 'during', 'before', 'after', 'above',
  'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under',
  'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why',
  'how', 'all', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
  'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's',
  't', 'can', 'will', 'just', 'don', 'should', 'now', 'd', 'll', 'm', 'o', 're',
  've', 'y', 'ain', 'aren', 'couldn', 'didn', 'doesn', 'hadn', 'hasn', 'haven',
  'isn', 'ma', 'mightn', 'mustn', 'needn', 'shan', 'shouldn', 'wasn', 'weren',
  'won', 'wouldn', 'really', 'feel', 'felt', 'like', 'think', 'know', 'go',
  'went', 'going', 'get', 'got', 'make', 'made', 'want', 'need', 'also', 'still',
  'even', 'much', 'well', 'back', 'way', 'thing', 'things', 'something', 'lot',
]);

const ZH_STOP_WORDS = new Set([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '他', '她', '它', '们', '那', '些', '什么', '怎么', '如何', '可以',
  '没', '把', '被', '让', '给', '从', '用', '以', '对', '为', '而', '但', '如果',
  '因为', '所以', '还', '又', '或', '吗', '呢', '吧', '啊', '哦', '嗯', '呀',
  '已经', '这个', '那个', '只是', '可能', '应该', '已经', '过', '得', '地',
]);

interface WordFreq {
  word: string;
  count: number;
}

function getTopWords(text: string, limit: number): WordFreq[] {
  const freq = new Map<string, number>();

  // English tokenization via compromise
  const doc = nlp(text);
  const termsData = doc.terms().json() as Array<{ terms: Array<{ text: string }> }>;
  for (const sentence of termsData) {
    for (const t of sentence.terms) {
      const w = t.text.toLowerCase();
      if (w.length < 2 || EN_STOP_WORDS.has(w)) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
  }

  // Chinese tokenization: split on punctuation, then 2-4 char segments
  const zhSegments = text.match(/[\u4e00-\u9fff]+/g) || [];
  for (const seg of zhSegments) {
    for (let len = 2; len <= 4; len++) {
      for (let i = 0; i <= seg.length - len; i++) {
        const w = seg.slice(i, i + len);
        if (ZH_STOP_WORDS.has(w)) continue;
        // Skip if all chars are stop words individually
        const allStop = [...w].every((c) => ZH_STOP_WORDS.has(c));
        if (allStop) continue;
        freq.set(w, (freq.get(w) || 0) + 1);
      }
    }
  }

  return [...freq.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function getActiveHour(timestamps: number[]): number | null {
  if (timestamps.length === 0) return null;
  const hourCounts = new Map<number, number>();
  for (const ts of timestamps) {
    const h = new Date(ts).getHours();
    hourCounts.set(h, (hourCounts.get(h) || 0) + 1);
  }
  let maxH = 0, maxC = 0;
  for (const [h, c] of hourCounts) {
    if (c > maxC) { maxC = c; maxH = h; }
  }
  return maxH;
}

type TFn = (key: string, params?: Record<string, string | number>) => string;
//兼容 i18n 的 t 函数类型

function formatHour(h: number, t: TFn): string {
  if (h < 6) return t('deepNight');
  if (h < 12) return t('morning');
  if (h < 14) return t('noon');
  if (h < 18) return t('afternoon');
  if (h < 22) return t('evening');
  return t('deepNight');
}

const POSITIVE_WORDS = new Set([
  'happy', 'good', 'great', 'love', 'wonderful', 'amazing', 'excellent', 'joy',
  'glad', 'grateful', 'hope', 'excited', 'peaceful', 'calm', 'proud', 'fun',
  'beautiful', 'nice', 'awesome', 'perfect', 'better', 'best', 'success',
  '开心', '高兴', '快乐', '幸福', '喜欢', '爱', '好', '棒', '美好', '感谢',
  '满足', '期待', '温暖', '舒适', '自信', '成功', '收获', '进步',
]);

const NEGATIVE_WORDS = new Set([
  'sad', 'bad', 'angry', 'hate', 'awful', 'terrible', 'horrible', 'pain',
  'worry', 'anxious', 'stressed', 'tired', 'lonely', 'afraid', 'lost',
  'frustrated', 'disappointed', 'confused', 'hard', 'difficult', 'regret',
  '难过', '伤心', '焦虑', '压力', '累', '孤独', '害怕', '迷茫',
  '烦', '烦躁', '失望', '后悔', '困难', '痛苦', '崩溃', '无力',
]);

function getMoodRatio(text: string): { positive: number; negative: number; total: number } {
  let positive = 0;
  let negative = 0;
  const lower = text.toLowerCase();

  for (const w of POSITIVE_WORDS) {
    const matches = lower.split(w).length - 1;
    if (matches > 0) positive += matches;
  }
  for (const w of NEGATIVE_WORDS) {
    const matches = lower.split(w).length - 1;
    if (matches > 0) negative += matches;
  }

  return { positive, negative, total: positive + negative };
}

export interface ChangelogData {
  thisMonthTop: WordFreq[];
  lastMonthTop: WordFreq[];
  newWords: WordFreq[];
  goneWords: WordFreq[];
  activePeriod: string | null;
  lastActivePeriod: string | null;
  mood: { positive: number; negative: number; total: number };
  recordCount: number;
}

export function analyzeRecords(
  thisMonthTexts: string[],
  thisMonthTimestamps: number[],
  lastMonthTexts: string[],
  lastMonthTimestamps: number[],
  t: TFn,
): ChangelogData {
  const thisText = thisMonthTexts.join(' ');
  const lastText = lastMonthTexts.join(' ');

  const thisMonthTop = getTopWords(thisText, 20);
  const lastMonthTop = getTopWords(lastText, 20);

  const lastWordSet = new Set(lastMonthTop.map((w) => w.word));
  const thisWordSet = new Set(thisMonthTop.map((w) => w.word));

  const newWords = thisMonthTop.filter((w) => !lastWordSet.has(w.word));
  const goneWords = lastMonthTop.filter((w) => !thisWordSet.has(w.word));

  const hour = getActiveHour(thisMonthTimestamps);
  const lastHour = getActiveHour(lastMonthTimestamps);

  const mood = getMoodRatio(thisText);

  return {
    thisMonthTop,
    lastMonthTop,
    newWords,
    goneWords,
    activePeriod: hour !== null ? formatHour(hour, t) : null,
    lastActivePeriod: lastHour !== null ? formatHour(lastHour, t) : null,
    mood,
    recordCount: thisMonthTexts.length,
  };
}

export function generateChangelogText(data: ChangelogData, t: TFn): string {
  const lines: string[] = [];

  lines.push(`📝 ${t('recordsCount', { count: data.recordCount })}`);

  if (data.newWords.length > 0) {
    const words = data.newWords.slice(0, 5).map((w) => w.word).join('、');
    lines.push(`✨ ${t('newTopics', { words })}`);
  }

  if (data.goneWords.length > 0) {
    const words = data.goneWords.slice(0, 3).map((w) => w.word).join('、');
    lines.push(`🌊 ${t('fadedTopics', { words })}`);
  }

  if (data.mood.total > 0) {
    const ratio = Math.round((data.mood.positive / data.mood.total) * 100);
    if (ratio > 70) {
      lines.push(`😊 ${t('moodPositive', { ratio })}`);
    } else if (ratio > 40) {
      lines.push(`😐 ${t('moodMixed', { ratio })}`);
    } else if (data.mood.total > 0) {
      lines.push(`🌧️ ${t('moodLow')}`);
    }
  }

  if (data.activePeriod) {
    const shift = data.lastActivePeriod && data.activePeriod !== data.lastActivePeriod
      ? t('lastMonthPeriod', { period: data.lastActivePeriod })
      : '';
    lines.push(`🕐 ${t('activePeriod', { period: data.activePeriod, shift })}`);
  }

  if (data.thisMonthTop.length > 0) {
    const top5 = data.thisMonthTop.slice(0, 5).map((w) => `${w.word}(${w.count})`).join('、');
    lines.push(`📊 ${t('topWords', { words: top5 })}`);
  }

  return lines.join('\n');
}
