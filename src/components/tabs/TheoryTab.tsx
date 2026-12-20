import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Lightbulb, AlertTriangle, BookOpen } from 'lucide-react';
import { LESSON_META, THEORY_SECTIONS, FORMULA_SHEET, UI_STRINGS } from '../../data/lessonData';
import { Lang } from '../../lib/rational';
import { RichText, Math } from '../RichText';
import { ReadAlongBar } from '../SpeechControls';
import { ModelCanvas } from '../canvases/ModelCanvas';
import { BalanceCanvas } from '../canvases/BalanceCanvas';
import { CircuitCanvas } from '../canvases/CircuitCanvas';
import { MarketCanvas } from '../canvases/MarketCanvas';
import { LeontiefCanvas } from '../canvases/LeontiefCanvas';

export interface CanvasJumpTarget {
  sectionId: string;
  modelId?: string;
  equation?: string;
  circuitMode?: 'fig1' | 'fig2';
  marketPreset?: 'vd5' | 'lt2' | 'bt17';
  nonce: number;
}

interface TheoryTabProps {
  lang: Lang;
  jumpTarget?: CanvasJumpTarget | null;
}

export function TheoryTab({ lang, jumpTarget }: TheoryTabProps) {
  const [introOpen, setIntroOpen] = useState(true);
  const [openFormulaGroups, setOpenFormulaGroups] = useState<Record<number, boolean>>({});
  const [activeLines, setActiveLines] = useState<Record<string, number>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!jumpTarget) return;
    const el = sectionRefs.current[jumpTarget.sectionId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [jumpTarget]);

  return (
    <div className="space-y-6">
      {/* Collapsible Chapter Intro */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setIntroOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
              {LESSON_META.chapter[lang]} · {LESSON_META.book[lang]}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 text-balance">
              {LESSON_META.title[lang]}
            </h2>
          </div>
          {introOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
          )}
        </button>

        {introOpen && (
          <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-4 space-y-4 text-sm text-slate-700 dark:text-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  {lang === 'vi' ? 'Thuật ngữ trọng tâm' : 'Key terms'}
                </h3>
                <div className="text-slate-800 dark:text-slate-100 font-medium">
                  {LESSON_META.terms.map((t) => t[lang]).join(' · ')}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  {lang === 'vi' ? 'Kiến thức – Kĩ năng' : 'Learning goals'}
                </h3>
                <ul className="space-y-1 list-disc list-inside text-slate-700 dark:text-slate-200">
                  {LESSON_META.skills.map((sk, i) => (
                    <li key={i}>{sk[lang]}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
              <div className="text-xs font-bold text-sky-700 dark:text-sky-400 mb-1">
                {lang === 'vi' ? 'Câu hỏi mở đầu (Trang 15)' : 'Opening question (Page 15)'}
              </div>
              <RichText text={LESSON_META.openingQuestion[lang]} />
            </div>
          </div>
        )}
      </section>

      {/* Compact Collapsible Key Formulas */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span>{UI_STRINGS.formulaSheet[lang]} ({lang === 'vi' ? 'rút gọn' : 'quick view'})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {FORMULA_SHEET.map((group, idx) => {
            const isOpen = Boolean(openFormulaGroups[idx]);
            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenFormulaGroups((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  <span className="truncate">
                    <RichText inline text={group.group[lang]} />
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-slate-200 dark:border-slate-800 px-3.5 py-2.5 space-y-2 text-xs bg-white dark:bg-slate-900">
                    {group.rows.map((row, rIdx) => (
                      <div key={rIdx} className="space-y-0.5">
                        <div className="font-semibold text-slate-700 dark:text-slate-200">
                          <RichText inline text={row.name[lang]} />
                        </div>
                        <div className="overflow-x-auto text-slate-900 dark:text-slate-100">
                          <Math tex={row.tex[lang]} display={row.tex[lang].includes('\\begin{array}')} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Theory Sections */}
      {THEORY_SECTIONS.map((sec) => {
        const theoryCombined = sec.theory.map((t) => t[lang]).join('\n');
        const activeIdx = activeLines[sec.id] ?? -1;

        return (
          <article
            key={sec.id}
            ref={(el) => {
              sectionRefs.current[sec.id] = el;
            }}
            id={sec.id}
            className="scroll-mt-24 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
          >
            {/* 1. Title + Page reference */}
            <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {UI_STRINGS.page[lang]} {sec.pages}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 text-balance">
                {sec.title[lang]}
              </h3>
              {lang === 'en' && (
                <ReadAlongBar
                  lang={lang}
                  problemText={theoryCombined}
                  onActiveProblemLine={(idx) =>
                    setActiveLines((prev) => ({ ...prev, [sec.id]: idx }))
                  }
                  compact
                />
              )}
            </header>

            {/* 2. Quick Idea (soft blue) */}
            <div className="rounded-xl border border-sky-200 dark:border-sky-800/80 bg-sky-50/80 dark:bg-sky-950/35 p-4 text-sm text-sky-950 dark:text-sky-100 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-300">
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>{UI_STRINGS.simple[lang]}</span>
              </div>
              <RichText text={sec.simple[lang]} />
            </div>

            {/* 3. Theory items */}
            <div className="space-y-3 text-[15px] text-slate-800 dark:text-slate-200">
              {sec.theory.map((item, idx) => (
                <div
                  key={idx}
                  className={activeIdx === idx ? 'rounded-md bg-sky-50 dark:bg-sky-950/40 px-2 py-1' : ''}
                >
                  <RichText text={item[lang]} />
                </div>
              ))}
            </div>

            {/* 4. Watch Out / Pitfall (soft amber) */}
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-950 dark:text-amber-100 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{UI_STRINGS.pitfall[lang]}</span>
              </div>
              <ul className="space-y-1.5 list-disc list-inside">
                {sec.pitfall[lang]
                  .split('\n')
                  .filter((l) => l.trim())
                  .map((line, i) => (
                    <li key={i} className="leading-[1.65]">
                      <RichText inline text={line} />
                    </li>
                  ))}
              </ul>
            </div>

            {/* 5. Interactive Canvas */}
            {sec.canvas === 'model' && (
              <ModelCanvas lang={lang} initialModelId={jumpTarget?.sectionId === sec.id ? jumpTarget.modelId : undefined} />
            )}
            {sec.canvas === 'balance' && (
              <BalanceCanvas lang={lang} initialEquation={jumpTarget?.sectionId === sec.id ? jumpTarget.equation : undefined} />
            )}
            {sec.canvas === 'circuit' && (
              <CircuitCanvas lang={lang} initialMode={jumpTarget?.sectionId === sec.id ? jumpTarget.circuitMode : undefined} />
            )}
            {sec.canvas === 'market' && (
              <MarketCanvas lang={lang} initialPreset={jumpTarget?.sectionId === sec.id ? jumpTarget.marketPreset : undefined} />
            )}
            {sec.canvas === 'leontief' && <LeontiefCanvas lang={lang} />}
          </article>
        );
      })}
    </div>
  );
}
