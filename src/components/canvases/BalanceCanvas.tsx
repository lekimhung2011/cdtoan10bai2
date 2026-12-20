import { useState, useMemo, useEffect } from 'react';
import { RotateCcw, CheckCircle2, AlertTriangle, FlaskConical } from 'lucide-react';
import { Lang } from '../../lib/rational';
import { balanceChemicalEquation } from '../../lib/chemBalancer';
import { Math } from '../RichText';

interface BalanceCanvasProps {
  lang: Lang;
  initialEquation?: string;
}

const PRESETS = [
  { label: { vi: 'Ví dụ 2: H₂ + O₂ → H₂O', en: 'Example 2: H₂ + O₂ → H₂O' }, eq: 'H2 + O2 -> H2O' },
  { label: { vi: 'Ví dụ 3: CO₂ + H₂O → C₆H₁₂O₆ + O₂', en: 'Example 3: CO₂ + H₂O → C₆H₁₂O₆ + O₂' }, eq: 'CO2 + H2O -> C6H12O6 + O2' },
  { label: { vi: 'Luyện tập 1: C₈H₁₈ + O₂ → CO₂ + H₂O', en: 'Practice 1: C₈H₁₈ + O₂ → CO₂ + H₂O' }, eq: 'C8H18 + O2 -> CO2 + H2O' },
  { label: { vi: 'Bài 1.12: CH₄ + O₂ → CO₂ + H₂O', en: 'Ex 1.12: CH₄ + O₂ → CO₂ + H₂O' }, eq: 'CH4 + O2 -> CO2 + H2O' },
];

export function BalanceCanvas({ lang, initialEquation }: BalanceCanvasProps) {
  const [eqInput, setEqInput] = useState(initialEquation ?? 'CO2 + H2O -> C6H12O6 + O2');

  useEffect(() => {
    if (initialEquation) setEqInput(initialEquation);
  }, [initialEquation]);

  const result = useMemo(() => balanceChemicalEquation(eqInput), [eqInput]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <FlaskConical className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          {lang === 'vi'
            ? 'Bộ cân bằng phương trình hoá học bằng hệ tuyến tính'
            : 'Chemical equation balancer via linear systems'}
        </h4>
        <button
          type="button"
          onClick={() => setEqInput('CO2 + H2O -> C6H12O6 + O2')}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'vi' ? 'Đặt lại' : 'Reset'}
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.eq}
            type="button"
            onClick={() => setEqInput(p.eq)}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              eqInput.trim() === p.eq
                ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {p.label[lang]}
          </button>
        ))}
      </div>

      {/* Text input */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
          {lang === 'vi'
            ? 'Nhập phương trình (chấp nhận ->, =>, → và ngoặc như Ca(OH)2):'
            : 'Enter reaction (accepts ->, =>, → and parentheses like Ca(OH)2):'}
        </label>
        <input
          type="text"
          value={eqInput}
          onChange={(e) => setEqInput(e.target.value)}
          placeholder="H2 + O2 -> H2O"
          className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono-num text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Element equations & System */}
      {result.elementEquations && result.elementEquations.length > 0 && result.systemTex && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 space-y-1.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? '(a) Phương trình theo từng nguyên tố' : '(a) Equation per element'}
            </div>
            <ul className="space-y-1 text-sm text-slate-800 dark:text-slate-100 font-mono-num">
              {result.elementEquations.map((eq) => (
                <li key={eq.element}>
                  <span className="font-bold text-sky-700 dark:text-sky-400 mr-1.5">{eq.element}:</span>
                  {eq.tex}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 space-y-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Hệ phương trình (ẩn x, y, z, t...)' : 'Linear system (unknowns x, y, z, t...)'}
            </div>
            <Math display tex={result.systemTex} />
          </div>
        </div>
      )}

      {/* Error */}
      {!result.ok && result.errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-sm text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{result.errorMsg[lang]}</span>
        </div>
      )}

      {/* Solution */}
      {result.ok && result.balancedTex && result.parametricTex && result.coeffs && result.atomCheck && (
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 space-y-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? '(b) Nghiệm tổng quát theo một ẩn tự do' : '(b) General solution in one free variable'}
            </div>
            <Math display tex={result.parametricTex[lang]} />
          </div>

          <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {lang === 'vi'
                  ? `(c) Phương trình cân bằng (hệ số nguyên dương nhỏ nhất: ${result.coeffs.join(', ')})`
                  : `(c) Balanced equation (smallest positive integers: ${result.coeffs.join(', ')})`}
              </span>
            </div>
            <Math display tex={result.balancedTex} />
          </div>

          {/* Atom count table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'vi' ? 'Nguyên tố' : 'Element'}
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'vi' ? 'Vế trái' : 'Left side'}
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'vi' ? 'Vế phải' : 'Right side'}
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'vi' ? 'Kiểm tra' : 'Check'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.atomCheck.map((row) => (
                  <tr
                    key={row.element}
                    className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">{row.element}</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300">{row.leftCount}</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300">{row.rightCount}</td>
                    <td className="px-3 py-2 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                      {row.ok ? '✓' : '✗'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {lang === 'vi'
          ? 'Mọi phép toán dùng phân số chính xác (khử Gauss–Jordan). Thử nhập thêm phản ứng mới như Ca(OH)2 + HCl -> CaCl2 + H2O.'
          : 'All arithmetic uses exact rationals (Gauss–Jordan elimination). Try typing your own reaction like Ca(OH)2 + HCl -> CaCl2 + H2O.'}
      </p>
    </div>
  );
}
