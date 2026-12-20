export type SpeechRate = 0.8 | 1 | 1.2;

let activeUtterance: SpeechSynthesisUtterance | null = null;
let stopRequested = false;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function getEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'en-US') ??
    voices.find((v) => v.lang.startsWith('en-US')) ??
    voices.find((v) => v.lang.startsWith('en')) ??
    null
  );
}

export function stopSpeaking(): void {
  stopRequested = true;
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
}

export function speakText(
  text: string,
  rate: SpeechRate = 1,
  onEnd?: () => void
): void {
  if (!isTtsSupported() || !text.trim()) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  stopRequested = false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  const voice = getEnglishVoice();
  if (voice) u.voice = voice;
  u.onend = () => {
    if (activeUtterance === u) activeUtterance = null;
    if (!stopRequested) onEnd?.();
  };
  u.onerror = () => {
    if (activeUtterance === u) activeUtterance = null;
    if (!stopRequested) onEnd?.();
  };
  activeUtterance = u;
  window.speechSynthesis.speak(u);
}

export function speakSegments(
  segments: string[],
  rate: SpeechRate,
  onSegment: (index: number) => void,
  onComplete: () => void
): void {
  if (!isTtsSupported() || segments.length === 0) {
    onComplete();
    return;
  }
  stopSpeaking();
  stopRequested = false;

  const playNext = (idx: number) => {
    if (stopRequested || idx >= segments.length) {
      onSegment(-1);
      onComplete();
      return;
    }
    onSegment(idx);
    const u = new SpeechSynthesisUtterance(segments[idx]);
    u.lang = 'en-US';
    u.rate = rate;
    const voice = getEnglishVoice();
    if (voice) u.voice = voice;
    u.onend = () => {
      if (!stopRequested) playNext(idx + 1);
    };
    u.onerror = () => {
      if (!stopRequested) playNext(idx + 1);
    };
    activeUtterance = u;
    window.speechSynthesis.speak(u);
  };

  playNext(0);
}

export interface PronunciationCheckResult {
  transcript: string;
  score: number; // 0..100
  words: { word: string; matched: boolean }[];
}

function normalizeWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

export function comparePronunciation(expected: string, spoken: string): PronunciationCheckResult {
  const targetWords = normalizeWords(expected);
  const spokenWords = normalizeWords(spoken);
  const pool = [...spokenWords];

  let matchedCount = 0;
  const words = targetWords.map((w) => {
    const idx = pool.indexOf(w);
    if (idx !== -1) {
      pool.splice(idx, 1);
      matchedCount++;
      return { word: w, matched: true };
    }
    return { word: w, matched: false };
  });

  const score = targetWords.length === 0 ? 0 : Math.round((matchedCount / targetWords.length) * 100);
  return { transcript: spoken, score, words };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function listenOnce(
  onResult: (transcript: string) => void,
  onError: (errCode: string) => void,
  onEnd: () => void
): (() => void) | null {
  if (!isRecognitionSupported()) {
    onError('unsupported');
    onEnd();
    return null;
  }
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) {
    onError('unsupported');
    onEnd();
    return null;
  }
  try {
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let settled = false;
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript ?? '';
      settled = true;
      onResult(txt);
    };
    rec.onerror = (ev) => {
      if (!settled) onError(ev.error || 'unknown');
    };
    rec.onend = () => {
      onEnd();
    };
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore stop error
      }
    };
  } catch {
    onError('failed');
    onEnd();
    return null;
  }
}

export function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}
