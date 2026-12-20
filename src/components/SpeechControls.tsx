import { useState, useEffect, useRef } from 'react';
import { Volume2, Square, Mic, MicOff, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  SpeechRate,
  isTtsSupported,
  isRecognitionSupported,
  speakText,
  speakSegments,
  stopSpeaking,
  listenOnce,
  comparePronunciation,
  PronunciationCheckResult,
} from '../lib/speech';
import { richTextToSpeechSegments } from '../lib/latexToSpeech';
import { Lang } from '../lib/rational';
import { UI_STRINGS } from '../data/lessonData';

interface ReadAlongBarProps {
  lang: Lang;
  problemText?: string;
  solutionText?: string;
  onActiveProblemLine?: (idx: number) => void;
  onActiveSolutionLine?: (idx: number) => void;
  compact?: boolean;
}

export function ReadAlongBar({
  lang,
  problemText,
  solutionText,
  onActiveProblemLine,
  onActiveSolutionLine,
  compact = false,
}: ReadAlongBarProps) {
  const [rate, setRate] = useState<SpeechRate>(1);
  const [playing, setPlaying] = useState<'none' | 'problem' | 'solution'>('none');
  const [progress, setProgress] = useState<{ cur: number; total: number }>({ cur: 0, total: 0 });

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  if (lang !== 'en' || !isTtsSupported()) return null;

  const stop = () => {
    stopSpeaking();
    setPlaying('none');
    setProgress({ cur: 0, total: 0 });
    onActiveProblemLine?.(-1);
    onActiveSolutionLine?.(-1);
  };

  const playTarget = (target: 'problem' | 'solution') => {
    if (playing === target) {
      stop();
      return;
    }
    stop();
    const raw = target === 'problem' ? problemText ?? '' : solutionText ?? '';
    const segments = richTextToSpeechSegments(raw);
    if (segments.length === 0) return;
    setPlaying(target);
    setProgress({ cur: 1, total: segments.length });
    speakSegments(
      segments,
      rate,
      (idx) => {
        if (idx >= 0) {
          setProgress({ cur: idx + 1, total: segments.length });
        }
        if (target === 'problem') onActiveProblemLine?.(idx);
        else onActiveSolutionLine?.(idx);
      },
      () => {
        setPlaying('none');
        setProgress({ cur: 0, total: 0 });
        onActiveProblemLine?.(-1);
        onActiveSolutionLine?.(-1);
      }
    );
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? 'text-xs' : 'text-xs sm:text-sm'}`}>
      {problemText && (
        <button
          type="button"
          onClick={() => playTarget('problem')}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            playing === 'problem'
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{UI_STRINGS.listenProblem.en}</span>
        </button>
      )}
      {solutionText && (
        <button
          type="button"
          onClick={() => playTarget('solution')}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            playing === 'solution'
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{UI_STRINGS.listenSolution.en}</span>
        </button>
      )}
      {playing !== 'none' && (
        <button
          type="button"
          onClick={stop}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Square className="w-3 h-3 fill-current" />
          <span>{UI_STRINGS.stop.en}</span>
        </button>
      )}
      <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
        {([0.8, 1, 1.2] as SpeechRate[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRate(r)}
            className={`px-2 py-1 text-xs rounded-md tabular-nums transition-colors cursor-pointer ${
              rate === r
                ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {r}×
          </button>
        ))}
      </div>
      {playing !== 'none' && progress.total > 1 && (
        <span className="text-xs text-sky-700 dark:text-sky-400 tabular-nums">
          {progress.cur}/{progress.total}
        </span>
      )}
    </div>
  );
}

interface SpeakCheckButtonsProps {
  textToSay: string;
  rate?: SpeechRate;
  showLabels?: boolean;
  fullWidthOnMobile?: boolean;
  listenLabel?: string;
  checkLabel?: string;
}

export function SpeakCheckButtons({
  textToSay,
  rate = 0.85 as SpeechRate,
  showLabels = true,
  fullWidthOnMobile = false,
  listenLabel = 'Listen',
  checkLabel = 'Read to check',
}: SpeakCheckButtonsProps) {
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<PronunciationCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);
  const supported = isRecognitionSupported();

  const handleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(textToSay, rate === 1 || rate === 0.8 || rate === 1.2 ? rate : 0.8, () => {
      setSpeaking(false);
    });
  };

  const handleCheck = () => {
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    setError(null);
    setResult(null);
    setListening(true);
    stopListenRef.current = listenOnce(
      (transcript) => {
        const cmp = comparePronunciation(textToSay, transcript);
        setResult(cmp);
      },
      (code) => {
        if (code === 'not-allowed' || code === 'permission-denied') {
          setError('Microphone permission was denied. Please allow microphone access in your browser.');
        } else if (code === 'unsupported') {
          setError(UI_STRINGS.speechUnsupported.en);
        } else if (code === 'no-speech') {
          setError('No speech detected. Please try again and speak clearly.');
        } else {
          setError('Could not recognize speech. Please try again.');
        }
      },
      () => {
        setListening(false);
      }
    );
  };

  return (
    <div className="space-y-2">
      <div className={`flex gap-2 ${fullWidthOnMobile ? 'flex-col sm:flex-row' : 'flex-wrap items-center'}`}>
        <button
          type="button"
          onClick={handleListen}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            fullWidthOnMobile ? 'flex-1' : ''
          } ${
            speaking
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
          aria-label={`Listen to ${textToSay}`}
        >
          {speaking ? <Square className="w-4 h-4 fill-current shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
          {showLabels && <span>{speaking ? 'Stop' : listenLabel}</span>}
        </button>

        {supported ? (
          <button
            type="button"
            onClick={handleCheck}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              fullWidthOnMobile ? 'flex-1' : ''
            } ${
              listening
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/50'
            }`}
            aria-label={`Read aloud to check: ${textToSay}`}
          >
            <Mic className="w-4 h-4 shrink-0" />
            {showLabels && <span>{listening ? 'Listening...' : checkLabel}</span>}
          </button>
        ) : (
          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
            <MicOff className="w-4 h-4 shrink-0" />
            <span>{showLabels ? 'Speech check unavailable' : ''}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div
          className={`rounded-lg border p-3 text-xs space-y-1.5 ${
            result.score >= 80
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
              : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              {result.score >= 80 && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
              Match: {result.score}% {result.score >= 80 ? '— Great!' : '— Try again'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-sm font-medium">
            {result.words.map((w, i) => (
              <span
                key={i}
                className={
                  w.matched
                    ? 'text-emerald-700 dark:text-emerald-300 underline decoration-emerald-400'
                    : 'text-rose-600 dark:text-rose-400 line-through'
                }
              >
                {w.word}
              </span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            You said: <span className="italic">"{result.transcript}"</span>
          </p>
        </div>
      )}
    </div>
  );
}
