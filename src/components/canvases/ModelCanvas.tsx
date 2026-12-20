import { useState, useMemo, useEffect } from 'react';
import { ArrowRight, RotateCcw, Calculator } from 'lucide-react';
import { MODEL_STEPS } from '../../data/lessonData';
import { Lang } from '../../lib/rational';
import { fromRawMatrix, solveSystem } from '../../lib/linearSystem';
import { RichText, Math } from '../RichText';
import { GaussSteps } from '../GaussSteps';

interface ModelCanvasProps {
  lang: Lang;
  initialModelId?: string;
}

export function ModelCanvas({ lang, initialModelId }: ModelCanvasProps) {
  const [selectedId, setSelectedId] = useState(initialModelId ?? MODEL_STEPS[0].id);
  const [stepCount, setStepCount] = useState(1);
  const [showGauss, setShowGauss] = useState(false);

  useEffect(() => {
    if (initialModelId && MODEL_STEPS.some((m) => m.id === initialModelId)) {
      setSelectedId(initialModelId);
      setStepCount(1);
      setShowGauss(false);
    }
  }, [initialModelId]);

  const model = MODEL_STEPS.find((m) => m.id === selectedId) ?? MODEL_STEPS[0];
  const allRevealed = stepCount >= model.steps.length;

  const solveResult = useMemo(() => {
    const m = fromRawMatrix(model.matrix);
    return solveSystem(m, model.vars);
  }, [model]);

  const assembledSystemTex = useMemo(() => {
    const eqs = model.steps.slice(0, stepCount).map((st) => {
      const raw = st.tex[lang];
      const parts = raw.split('\\iff');
      return (parts.length > 1 ? parts[parts.length - 1] : raw).trim();
    });
    return '\\left\\{\\begin{array}{l} ' + eqs.join(' \\\\ ') + ' \\end{array}\\right.';
  }, [model, stepCount, lang]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setStepCount(1);
    setShowGauss(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {lang === 'vi'
            ? 'Mô phỏng: Lập hệ từng bước từ đề bài'
            : 'Interactive: Build the system step by step'}
        </h4>
        <button
          type="button"
          onClick={() => {
            setStepCount(1);
            setShowGauss(false);
          }}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'vi' ? 'Đặt lại' : 'Reset'}
        </button>
      </div>

      {/* 4 sub-tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {MODEL_STEPS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handleSelect(m.id)}
            className={`min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              m.id === model.id
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {m.title[lang]}
          </button>
        ))}
      </div>

      {/* Unknowns */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-sm text-slate-800 dark:text-slate-200">
        <span className="font-semibold text-sky-700 dark:text-sky-400 mr-1.5">
          {lang === 'vi' ? 'Chọn ẩn:' : 'Unknowns:'}
        </span>
        <RichText inline text={model.unknowns[lang]} />
      </div>

      {/* Progressive sentence -> equation cards */}
      <div className="space-y-2.5">
        {model.steps.map((st, idx) => {
          const visible = idx < stepCount;
          const active = idx === stepCount - 1;
          return (
            <div
              key={idx}
              className={`grid grid-cols-1 md:grid-cols-2 gap-3 rounded-lg border p-3 transition-colors ${
                active
                  ? 'border-sky-400 dark:border-sky-600 bg-sky-50/70 dark:bg-sky-950/40'
                  : visible
                  ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                  : 'border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 opacity-60'
              }`}
            >
              <div className="text-sm text-slate-800 dark:text-slate-100">
                <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1.5 tabular-nums">
                  ({idx + 1})
                </span>
                <RichText inline text={st.say[lang]} />
              </div>
              <div className="flex items-center md:justify-end text-slate-900 dark:text-slate-100 overflow-x-auto">
                {visible ? (
                  <Math tex={st.tex[lang]} />
                ) : (
                  <span className="text-xs italic text-slate-400">
                    {lang === 'vi' ? 'Bấm “Bước kế tiếp” để hiện phương trình' : 'Click “Next step” to reveal equation'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={allRevealed}
          onClick={() => setStepCount((c) => globalThis.Math.min(model.steps.length, c + 1))}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>
            {allRevealed
              ? lang === 'vi'
                ? 'Đã hiện đủ các bước'
                : 'All steps shown'
              : lang === 'vi'
              ? 'Bước kế tiếp'
              : 'Next step'}
          </span>
          {!allRevealed && <ArrowRight className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setShowGauss((s) => !s)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span>{lang === 'vi' ? 'Giải bằng Gauss' : 'Solve by Gauss'}</span>
        </button>
      </div>

      {/* Complete assembled system & result */}
      {allRevealed && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2">
          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {lang === 'vi' ? 'Hệ phương trình hoàn chỉnh' : 'Complete system of equations'}
          </div>
          <Math display tex={assembledSystemTex} />
          <div className="text-sm text-emerald-950 dark:text-emerald-100">
            <RichText inline text={model.result[lang]} />
          </div>
          {model.id === 'hd1' && (
            <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md px-3 py-2">
              {lang === 'vi'
                ? 'Lưu ý làm tròn: số con gà phải là số nguyên nên làm tròn 12 375/7 ≈ 1 767,86 thành khoảng 1 768 con.'
                : 'Rounding note: the number of birds must be an integer, so round 12,375/7 ≈ 1,767.86 to about 1,768 birds.'}
            </p>
          )}
        </div>
      )}

      {showGauss && <GaussSteps result={solveResult} lang={lang} hideToggleButton />}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {lang === 'vi'
          ? 'Bấm lần lượt “Bước kế tiếp” để chuyển từng dữ kiện lời văn thành phương trình, sau đó đối chiếu với lời giải Gauss.'
          : 'Click “Next step” to translate each sentence into an equation, then compare with the Gaussian elimination steps.'}
      </p>
    </div>
  );
}
