import { useState } from 'react';
import { X, Copy, Check, Printer, Volume2 } from 'lucide-react';
import { FORMULA_SHEET, UI_STRINGS } from '../data/lessonData';
import { Lang } from '../lib/rational';
import { RichText, Math } from './RichText';
import { speakText, isTtsSupported } from '../lib/speech';
import { speakInlineMix } from '../lib/latexToSpeech';

interface FormulaDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export function FormulaDrawer({ open, onClose, lang }: FormulaDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyTex = (key: string, tex: string) => {
    navigator.clipboard?.writeText(tex).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] no-print"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="print-formula-sheet relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={UI_STRINGS.formulaSheet[lang]}
      >
        <div className="no-print flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {UI_STRINGS.formulaSheet[lang]}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'vi' ? 'In / Lưu PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {FORMULA_SHEET.map((group, gIdx) => (
            <section
              key={gIdx}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-sky-800 dark:text-sky-400">
                <RichText inline text={group.group[lang]} />
              </h3>
              <div className="space-y-3">
                {group.rows.map((row, rIdx) => {
                  const key = `${gIdx}-${rIdx}`;
                  const tex = row.tex[lang];
                  const isLong = tex.includes('\\begin{array}') || tex.length > 48;
                  return (
                    <div
                      key={key}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          <RichText inline text={row.name[lang]} />
                        </div>
                        <div className="no-print flex items-center gap-1 shrink-0">
                          {lang === 'en' && isTtsSupported() && (
                            <button
                              type="button"
                              onClick={() => speakText(speakInlineMix(row.name.en), 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-sky-600 cursor-pointer"
                              aria-label={`Read ${row.name.en}`}
                              title="Listen"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copyTex(key, tex)}
                            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title={lang === 'vi' ? 'Sao chép LaTeX' : 'Copy LaTeX'}
                          >
                            {copiedKey === key ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600">{lang === 'vi' ? 'Đã chép' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">LaTeX</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="text-slate-900 dark:text-slate-100">
                        <Math tex={tex} display={isLong} />
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        <RichText inline text={row.note[lang]} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
