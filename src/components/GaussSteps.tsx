import { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, XCircle, Infinity as InfinityIcon, Calculator } from 'lucide-react';
import { Lang, formatQTex, formatQDecimal, isIntQ } from '../lib/rational';
import { SolveResult, sysTexQ, verifySolution } from '../lib/linearSystem';
import { Math, RichText } from './RichText';

interface GaussStepsProps {
  result: SolveResult;
  lang: Lang;
  defaultOpen?: boolean;
  buttonLabel?: string;
  hideToggleButton?: boolean;
}

export function GaussSteps({
  result,
  lang,
  defaultOpen = false,
  buttonLabel,
  hideToggleButton = false,
}: GaussStepsProps) {
  const [open, setOpen] = useState(defaultOpen || hideToggleButton);
  const [checked, setChecked] = useState(false);

  const label =
    buttonLabel ??
    (lang === 'vi'
      ? open
        ? 'Ẩn các bước Gauss'
        : 'Xem các bước Gauss'
      : open
      ? 'Hide Gauss steps'
      : 'Show Gauss steps');

  const verifications =
    result.kind === 'unique' && result.solution ? verifySolution(result.original, result.solution) : [];

  return (
    <div className="mt-3">
      {!hideToggleButton && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>{label}</span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      )}

      {(open || hideToggleButton) && (
        <div className="mt-3 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {lang === 'vi' ? 'Các bước khử Gauss' : 'Gaussian elimination steps'}
            </span>
            <span className="tabular-nums">
              {lang === 'vi'
                ? `Hạng r(A) = ${result.rankA} · r(A|b) = ${result.rankAb}`
                : `Rank r(A) = ${result.rankA} · r(A|b) = ${result.rankAb}`}
            </span>
          </div>

          <div className="space-y-3">
            {result.steps.map((step, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-3 ${
                  step.changedRows.length > 0
                    ? 'border-sky-200 dark:border-sky-800/70 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  <span className="text-sky-700 dark:text-sky-400 font-semibold mr-1.5 tabular-nums">
                    {idx === 0 ? (lang === 'vi' ? 'Gốc:' : 'Start:') : `${lang === 'vi' ? 'Bước' : 'Step'} ${idx}:`}
                  </span>
                  <RichText inline text={step.desc[lang]} />
                </div>
                <Math display tex={sysTexQ(step.matrix, lang, result.vars)} />
                {step.changedRows.length > 0 && (
                  <p className="text-xs text-sky-700 dark:text-sky-400 mt-1">
                    {lang === 'vi'
                      ? `Hàng vừa cập nhật: (${step.changedRows.map((r) => r + 1).join('), (')})`
                      : `Updated row(s): (${step.changedRows.map((r) => r + 1).join('), (')})`}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Back substitution */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Giải ngược & Kết luận' : 'Back-substitution & Conclusion'}
            </div>
            {result.backSub.map((line, i) => (
              <div key={i} className="text-sm text-slate-800 dark:text-slate-200">
                <RichText inline text={line[lang]} />
              </div>
            ))}
          </div>

          {/* Status summary card */}
          {result.kind === 'unique' && result.solution && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-emerald-900 dark:text-emerald-100">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{lang === 'vi' ? 'Nghiệm duy nhất' : 'Unique solution'}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
                {result.solution.map((val, idx) => (
                  <span key={idx}>
                    <Math
                      tex={`${result.vars[idx]} = ${formatQTex(val, lang)}${
                        isIntQ(val)
                          ? ''
                          : ` \\approx ${formatQDecimal(val, 2, lang).replace(',', '{,}')}`
                      }`}
                    />
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setChecked((c) => !c)}
                className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Kiểm tra nghiệm' : 'Check solution'}
              </button>
              {checked && (
                <div className="mt-2 space-y-1 text-xs text-emerald-900 dark:text-emerald-200">
                  {verifications.map((vr, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      {vr.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                      <span>
                        {lang === 'vi' ? `Phương trình (${idx + 1}):` : `Equation (${idx + 1}):`}{' '}
                        <Math tex={`${formatQTex(vr.lhs, lang)} = ${formatQTex(vr.rhs, lang)}`} />{' '}
                        {vr.ok ? '✓' : '✗'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {result.kind === 'none' && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-rose-900 dark:text-rose-100 flex items-center gap-2 text-sm font-semibold">
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{lang === 'vi' ? 'Hệ phương trình vô nghiệm' : 'No solution (inconsistent system)'}</span>
            </div>
          )}

          {result.kind === 'infinite' && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-amber-900 dark:text-amber-100 space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <InfinityIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{lang === 'vi' ? 'Hệ phương trình có vô số nghiệm' : 'Infinitely many solutions'}</span>
              </div>
              {result.solutionSetTex && (
                <Math display tex={result.solutionSetTex[lang]} />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
