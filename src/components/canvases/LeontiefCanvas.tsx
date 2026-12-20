import { useState, useMemo } from 'react';
import { RotateCcw, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { Lang, Q, Q_ONE, Q_ZERO, parseRational, subQ, isNegQ, formatQTex, formatQDecimal } from '../../lib/rational';
import { solveSystem, sysTexQ } from '../../lib/linearSystem';
import { Math } from '../RichText';
import { GaussSteps } from '../GaussSteps';

interface LeontiefCanvasProps {
  lang: Lang;
}

const DEFAULT_A = [
  ['0,2', '0,3', '0,1'],
  ['0,1', '0,2', '0,3'],
  ['0,2', '0,1', '0,2'],
];
const DEFAULT_B = ['50', '30', '20'];

export function LeontiefCanvas({ lang }: LeontiefCanvasProps) {
  const [a, setA] = useState<string[][]>(DEFAULT_A.map((r) => [...r]));
  const [b, setB] = useState<string[]>([...DEFAULT_B]);

  const reset = () => {
    setA(DEFAULT_A.map((r) => [...r]));
    setB([...DEFAULT_B]);
  };

  const updateA = (i: number, j: number, val: string) => {
    setA((prev) => {
      const next = prev.map((r) => [...r]);
      next[i][j] = val;
      return next;
    });
  };

  const updateB = (i: number, val: string) => {
    setB((prev) => {
      const next = [...prev];
      next[i] = val;
      return next;
    });
  };

  const computed = useMemo(() => {
    const matrix: Q[][] = [];
    for (let i = 0; i < 3; i++) {
      const row: Q[] = [];
      for (let j = 0; j < 3; j++) {
        const aij = parseRational(a[i][j]);
        if (!aij) return { valid: false as const };
        const diag = i === j ? Q_ONE : Q_ZERO;
        row.push(subQ(diag, aij));
      }
      const bi = parseRational(b[i]);
      if (!bi) return { valid: false as const };
      row.push(bi);
      matrix.push(row);
    }
    const result = solveSystem(matrix, ['x_1', 'x_2', 'x_3']);
    const feasible =
      result.kind === 'unique' && result.solution ? result.solution.every((v) => !isNegQ(v)) : false;
    return { valid: true as const, matrix, result, feasible };
  }, [a, b]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {lang === 'vi'
            ? 'Mô phỏng mô hình Leontief (n = 3)'
            : 'Leontief input–output model (n = 3)'}
        </h4>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'vi' ? 'Đặt lại' : 'Reset'}
        </button>
      </div>

      {/* Clear disclaimer */}
      <div className="flex items-start gap-2 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 p-3 text-xs text-sky-900 dark:text-sky-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
        <span>
          {lang === 'vi'
            ? 'Số liệu mặc định là ví dụ minh hoạ do ứng dụng đặt để bạn thử nghiệm, không phải số liệu của SGK.'
            : 'The default numbers are an illustrative example for experimentation, not taken from the textbook.'}
        </span>
      </div>

      {/* Inputs: matrix A (3x3) and demand vector b (3) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-xs sm:text-sm tabular-nums">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="px-2 py-2 text-left font-semibold"><Math tex="a_{ij}" /></th>
                <th className="px-2 py-2 text-center font-semibold"><Math tex="N_1" /></th>
                <th className="px-2 py-2 text-center font-semibold"><Math tex="N_2" /></th>
                <th className="px-2 py-2 text-center font-semibold"><Math tex="N_3" /></th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2].map((i) => (
                <tr key={i} className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <td className="px-2 py-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    <Math tex={`N_${i + 1}`} />
                  </td>
                  {[0, 1, 2].map((j) => (
                    <td key={j} className="px-1.5 py-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={a[i][j]}
                        onChange={(e) => updateA(i, j, e.target.value)}
                        className="w-full min-w-[60px] min-h-[38px] rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-sm text-slate-900 dark:text-slate-100"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="md:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
            {lang === 'vi' ? 'Nhu cầu ngoài (bᵢ)' : 'Final demand (bᵢ)'}
          </div>
          <div className="p-2 space-y-2 bg-white dark:bg-slate-900">
            {[0, 1, 2].map((i) => (
              <label key={i} className="flex items-center gap-2">
                <span className="w-8 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <Math tex={`b_${i + 1}`} />
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={b[i]}
                  onChange={(e) => updateB(i, e.target.value)}
                  className="flex-1 min-h-[38px] rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {computed.valid ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {lang === 'vi' ? 'Hệ phương trình (I − A)x = b' : 'System (I − A)x = b'}
            </div>
            <Math display tex={sysTexQ(computed.matrix, lang, ['x_1', 'x_2', 'x_3'])} />
          </div>

          {computed.result.kind === 'unique' && computed.result.solution && (
            <div
              className={`rounded-lg border p-3 text-sm space-y-2 ${
                computed.feasible
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {computed.feasible ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                )}
                <span>
                  {computed.feasible
                    ? lang === 'vi'
                      ? 'Khả thi về kinh tế (mọi xᵢ ≥ 0)'
                      : 'Economically feasible (all xᵢ ≥ 0)'
                    : lang === 'vi'
                    ? 'Không khả thi về kinh tế (có thành phần âm)'
                    : 'Not economically feasible (contains negative output)'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
                {['x_1', 'x_2', 'x_3'].map((v, i) => {
                  const q = computed.result.solution![i];
                  return (
                    <Math
                      key={v}
                      tex={`${v} = ${formatQTex(q, lang)}${
                        q.d === 1n ? '' : ` \\approx ${formatQDecimal(q, 2, lang).replace(',', '{,}')}`
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <GaussSteps result={computed.result} lang={lang} />
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'vi'
              ? 'Vui lòng nhập đầy đủ các hệ số hợp lệ.'
              : 'Please enter valid numbers in all cells.'}
          </span>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {lang === 'vi'
          ? 'Mỗi hàng thể hiện lượng hàng hoá ngành Nᵢ còn lại sau khi trừ phần các ngành tiêu thụ cho sản xuất.'
          : 'Each row states how much of industry Nᵢ’s output remains after subtracting internal production consumption.'}
      </p>
    </div>
  );
}
