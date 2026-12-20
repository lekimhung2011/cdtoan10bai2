import { useState, useMemo, useEffect } from 'react';
import {
  Lightbulb,
  BookOpenCheck,
  MessageSquareText,
  ExternalLink,
  CheckSquare,
  Square,
} from 'lucide-react';
import { SGK_ITEMS, UI_STRINGS, SgkItem, Level } from '../../data/lessonData';
import { Lang } from '../../lib/rational';
import { RichText } from '../RichText';
import { ReadAlongBar } from '../SpeechControls';
import { CanvasJumpTarget } from './TheoryTab';

interface TextbookTabProps {
  lang: Lang;
  onAskTutor: (promptText: string) => void;
  onJumpToCanvas: (target: Omit<CanvasJumpTarget, 'nonce'>) => void;
}

const UNDERSTOOD_KEY = 'toan10_cd1_b2_understood_v1';

const KIND_LABELS: Record<SgkItem['kind'], { vi: string; en: string }> = {
  'khoi-dong': { vi: 'Khởi động', en: 'Warm-up' },
  hd: { vi: 'Hoạt động', en: 'Activity' },
  vd: { vi: 'Ví dụ', en: 'Example' },
  lt: { vi: 'Luyện tập', en: 'Practice' },
  vdung: { vi: 'Vận dụng', en: 'Application' },
  bt: { vi: 'Bài tập', en: 'Exercise' },
  doc: { vi: 'Đọc thêm', en: 'Further reading' },
};

const LEVEL_COLORS: Record<Level, string> = {
  basic: 'text-emerald-700 dark:text-emerald-400',
  standard: 'text-sky-700 dark:text-sky-400',
  advanced: 'text-amber-700 dark:text-amber-400',
};

function getToolLink(id: string): { label: { vi: string; en: string }; target: Omit<CanvasJumpTarget, 'nonce'> } | null {
  switch (id) {
    case 'hd1':
      return { label: { vi: 'Mở mô phỏng lập hệ', en: 'Open system builder' }, target: { sectionId: 'muc-1', modelId: 'hd1' } };
    case 'vd1':
      return { label: { vi: 'Mở mô phỏng lập hệ', en: 'Open system builder' }, target: { sectionId: 'muc-1', modelId: 'vd1' } };
    case 'vd2':
      return { label: { vi: 'Mở bộ cân bằng', en: 'Open balancer' }, target: { sectionId: 'muc-2', equation: 'H2 + O2 -> H2O' } };
    case 'vd3':
      return { label: { vi: 'Mở bộ cân bằng', en: 'Open balancer' }, target: { sectionId: 'muc-2', equation: 'CO2 + H2O -> C6H12O6 + O2' } };
    case 'lt1':
      return { label: { vi: 'Mở bộ cân bằng', en: 'Open balancer' }, target: { sectionId: 'muc-2', equation: 'C8H18 + O2 -> CO2 + H2O' } };
    case 'bt-1-12':
      return { label: { vi: 'Mở bộ cân bằng', en: 'Open balancer' }, target: { sectionId: 'muc-2', equation: 'CH4 + O2 -> CO2 + H2O' } };
    case 'vd4':
      return { label: { vi: 'Mở mô phỏng mạch điện', en: 'Open circuit lab' }, target: { sectionId: 'muc-3', circuitMode: 'fig1' } };
    case 'bt-1-13':
      return { label: { vi: 'Mở mô phỏng mạch điện', en: 'Open circuit lab' }, target: { sectionId: 'muc-3', circuitMode: 'fig2' } };
    case 'hd2':
    case 'vd5':
      return { label: { vi: 'Mở mô phỏng cung – cầu', en: 'Open market lab' }, target: { sectionId: 'muc-4', marketPreset: 'vd5' } };
    case 'lt2':
      return { label: { vi: 'Mở mô phỏng cung – cầu', en: 'Open market lab' }, target: { sectionId: 'muc-4', marketPreset: 'lt2' } };
    case 'bt-1-7':
      return { label: { vi: 'Mở mô phỏng cung – cầu', en: 'Open market lab' }, target: { sectionId: 'muc-4', marketPreset: 'bt17' } };
    case 'doc-leontief':
      return { label: { vi: 'Mở mô hình Leontief', en: 'Open Leontief model' }, target: { sectionId: 'muc-5' } };
    default:
      return null;
  }
}

export function TextbookTab({ lang, onAskTutor, onJumpToCanvas }: TextbookTabProps) {
  const [pageFilter, setPageFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [hintCounts, setHintCounts] = useState<Record<string, number>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [activeProbLine, setActiveProbLine] = useState<Record<string, number>>({});
  const [activeSolLine, setActiveSolLine] = useState<Record<string, number>>({});
  const [understood, setUnderstood] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(UNDERSTOOD_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const isTeacher = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('teacher') === '1';
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(UNDERSTOOD_KEY, JSON.stringify(understood));
    } catch {
      // ignore storage errors
    }
  }, [understood]);

  const pages = useMemo(() => {
    const s = new Set<number>();
    SGK_ITEMS.forEach((it) => {
      s.add(it.page);
      if (it.pageEnd) s.add(it.pageEnd);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, []);

  const kinds = useMemo(() => {
    const s = new Set<SgkItem['kind']>();
    SGK_ITEMS.forEach((it) => s.add(it.kind));
    return Array.from(s);
  }, []);

  const filtered = useMemo(() => {
    return SGK_ITEMS.filter((it) => {
      if (pageFilter !== 'all') {
        const p = Number(pageFilter);
        if (it.page !== p && it.pageEnd !== p) return false;
      }
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (levelFilter !== 'all' && it.level !== levelFilter) return false;
      return true;
    });
  }, [pageFilter, kindFilter, levelFilter]);

  const understoodCount = SGK_ITEMS.filter((it) => understood[it.id]).length;
  const pct = Math.round((understoodCount / SGK_ITEMS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Progress & Filters */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {lang === 'vi'
              ? `Tiến độ hiểu bài: ${understoodCount}/${SGK_ITEMS.length} mục (${pct}%)`
              : `Progress: ${understoodCount}/${SGK_ITEMS.length} items (${pct}%)`}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'SGK trang 15–22 · 18 mục' : 'Textbook pages 15–22 · 18 items'}
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Filter rows */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {UI_STRINGS.page[lang]}
            </span>
            <select
              value={pageFilter}
              onChange={(e) => setPageFilter(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả trang (15–22)' : 'All pages (15–22)'}</option>
              {pages.map((p) => (
                <option key={p} value={String(p)}>
                  {UI_STRINGS.page[lang]} {p}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Loại mục' : 'Item type'}
            </span>
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả loại' : 'All types'}</option>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k][lang]}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Mức độ' : 'Level'}
            </span>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả mức độ' : 'All levels'}</option>
              <option value="basic">{UI_STRINGS.level_basic[lang]}</option>
              <option value="standard">{UI_STRINGS.level_standard[lang]}</option>
              <option value="advanced">{UI_STRINGS.level_advanced[lang]}</option>
            </select>
          </label>
        </div>
      </section>

      {/* Items list */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          {lang === 'vi' ? 'Không có mục nào khớp bộ lọc.' : 'No textbook items match these filters.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const pageLabel = item.pageEnd
              ? `${UI_STRINGS.page[lang]} ${item.page}–${item.pageEnd}`
              : `${UI_STRINGS.page[lang]} ${item.page}`;
            const levelText = UI_STRINGS[`level_${item.level}`][lang];
            const hints = item.hint[lang].split('\n').filter((l) => l.trim());
            const revealedHints = hintCounts[item.id] ?? 0;
            const hintsExhausted = revealedHints >= hints.length;
            const solOpen = Boolean(openSolutions[item.id]);
            const solLines = item.solution[lang].split('\n').filter((l) => l.trim());
            const isDone = Boolean(understood[item.id]);
            const toolLink = getToolLink(item.id);

            return (
              <article
                key={item.id}
                className={`rounded-xl border bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 transition-colors ${
                  isDone
                    ? 'border-emerald-300 dark:border-emerald-800/80'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Quiet unboxed metadata header */}
                <header className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums font-medium">{pageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[item.kind][lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${LEVEL_COLORS[item.level]}`}>{levelText}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      {item.name[lang]}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setUnderstood((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                      <span className="hidden sm:inline">
                        {lang === 'vi' ? 'Tôi đã hiểu' : 'Understood'}
                      </span>
                    </button>
                  </div>
                </header>

                {/* Problem */}
                <div className="text-[15px] text-slate-800 dark:text-slate-200">
                  <RichText
                    text={item.problem[lang]}
                    activeLineIndex={activeProbLine[item.id]}
                  />
                </div>

                {/* EN Listen buttons */}
                {lang === 'en' && (
                  <ReadAlongBar
                    lang={lang}
                    problemText={item.problem.en}
                    solutionText={item.solution.en}
                    onActiveProblemLine={(idx) =>
                      setActiveProbLine((prev) => ({ ...prev, [item.id]: idx }))
                    }
                    onActiveSolutionLine={(idx) =>
                      setActiveSolLine((prev) => ({ ...prev, [item.id]: idx }))
                    }
                    compact
                  />
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={hintsExhausted}
                    onClick={() =>
                      setHintCounts((prev) => ({
                        ...prev,
                        [item.id]: Math.min(hints.length, (prev[item.id] ?? 0) + 1),
                      }))
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>
                      {revealedHints === 0
                        ? UI_STRINGS.hint[lang]
                        : hintsExhausted
                        ? lang === 'vi'
                          ? `Đã hết gợi ý (${hints.length}/${hints.length})`
                          : `All hints shown (${hints.length}/${hints.length})`
                        : `${UI_STRINGS.nextHint[lang]} (${revealedHints}/${hints.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenSolutions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      solOpen
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/40'
                    }`}
                  >
                    <BookOpenCheck className="w-4 h-4" />
                    <span>{UI_STRINGS.solution[lang]}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onAskTutor(
                        lang === 'vi'
                          ? `Giúp mình làm ${item.name.vi}:\n${item.problem.vi}`
                          : `Help me with ${item.name.en}:\n${item.problem.en}`
                      )
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <MessageSquareText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>{lang === 'vi' ? 'Hỏi gia sư về bài này' : 'Ask tutor'}</span>
                  </button>

                  {toolLink && (
                    <button
                      type="button"
                      onClick={() => onJumpToCanvas(toolLink.target)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      <span>{toolLink.label[lang]}</span>
                    </button>
                  )}
                </div>

                {/* Revealed Hints */}
                {revealedHints > 0 && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-2 text-sm text-amber-950 dark:text-amber-100">
                    <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                      {lang === 'vi' ? 'Gợi ý' : 'Hints'}
                    </div>
                    <ol className="space-y-1.5 list-decimal list-inside">
                      {hints.slice(0, revealedHints).map((h, i) => (
                        <li key={i} className="leading-[1.65]">
                          <RichText inline text={h} />
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Full Solution */}
                {solOpen && (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/25 p-4 space-y-2.5 text-sm text-slate-800 dark:text-slate-100">
                    <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      {UI_STRINGS.solution[lang]}
                    </div>
                    <div className="space-y-2">
                      {solLines.map((line, i) => {
                        const isActive = activeSolLine[item.id] === i;
                        return (
                          <div
                            key={i}
                            className={`rounded-md p-2 transition-colors ${
                              isActive
                                ? 'bg-sky-100 dark:bg-sky-900/50'
                                : 'bg-white/80 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800/80'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                                {i + 1}.
                              </span>
                              <div className="min-w-0 flex-1">
                                <RichText text={line} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Teacher note (only with ?teacher=1) */}
                {isTeacher && item.teacherNote && (
                  <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-3 text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-bold mr-1.5">Ghi chú GV:</span>
                    {item.teacherNote}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
