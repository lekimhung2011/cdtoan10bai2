import { useState, useMemo, useEffect } from 'react';
import { RotateCcw, Scale, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Lang, Q, parseRational, subQ, addQ, mulQ, isPosQ, isNegQ, formatQTex, formatQDecimal, eqQ } from '../../lib/rational';
import { solveSystem, sysTexQ } from '../../lib/linearSystem';
import { Math } from '../RichText';
import { GaussSteps } from '../GaussSteps';

interface MarketCanvasProps {
  lang: Lang;
  initialPreset?: 'vd5' | 'lt2' | 'bt17';
}

type RowInput = [string, string, string, string]; // [const, cx, cy, cz]

const PRESETS: Record<'vd5' | 'lt2' | 'bt17', { label: { vi: string; en: string }; rows: RowInput[] }> = {
  vd5: {
    label: { vi: 'Ví dụ 5 (thịt)', en: 'Example 5 (meat)' },
    rows: [
      ['-120', '2', '0', '0'],
      ['190', '-3', '1', '-1'],
      ['-200', '0', '2', '0'],
      ['440', '2', '-1', '-1'],
      ['-210', '0', '0', '3'],
      ['260', '-1', '-2', '4'],
    ],
  },
  lt2: {
    label: { vi: 'Luyện tập 2 (hải sản)', en: 'Practice 2 (seafood)' },
    rows: [
      ['-300', '1', '0', '0'],
      ['1300', '-3', '4', '-1'],
      ['-450', '0', '3', '0'],
      ['1150', '2', '-5', '-1'],
      ['-400', '0', '0', '2'],
      ['900', '-2', '-3', '4'],
    ],
  },
  bt17: {
    label: { vi: 'Bài 1.7', en: 'Exercise 1.7' },
    rows: [
      ['-4', '1', '0', '0'],
      ['70', '-1', '-2', '-6'],
      ['-3', '0', '1', '0'],
      ['76', '-3', '-1', '-4'],
      ['-6', '0', '0', '3'],
      ['70', '-2', '-3', '-2'],
    ],
  },
};

const ROW_LABELS = ['Q_{S_1}', 'Q_{D_1}', 'Q_{S_2}', 'Q_{D_2}', 'Q_{S_3}', 'Q_{D_3}'];

function linearFuncTex(row: Q[], lang: Lang): string {
  const vars = ['x', 'y', 'z'];
  const parts: string[] = [];
  const c0 = row[0];
  if (c0.n !== 0n) parts.push(formatQTex(c0, lang));
  for (let j = 0; j < 3; j++) {
    const v = row[j + 1];
    if (v.n === 0n) continue;
    const neg = v.n < 0n;
    const absN = neg ? -v.n : v.n;
    const isUnit = absN === v.d;
    const mag = isUnit ? '' : formatQTex({ n: absN, d: v.d }, lang);
    if (parts.length === 0) parts.push(`${neg ? '-' : ''}${mag}${vars[j]}`);
    else parts.push(`${neg ? '-' : '+'} ${mag}${vars[j]}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

function evalLinear(row: Q[], prices: Q[]): Q {
  let s = row[0];
  for (let j = 0; j < 3; j++) {
    s = addQ(s, mulQ(row[j + 1], prices[j]));
  }
  return s;
}

export function MarketCanvas({ lang, initialPreset }: MarketCanvasProps) {
  const [preset, setPreset] = useState<'vd5' | 'lt2' | 'bt17'>(initialPreset ?? 'vd5');
  const [rows, setRows] = useState<RowInput[]>(PRESETS[initialPreset ?? 'vd5'].rows.map((r) => [...r] as RowInput));

  useEffect(() => {
    if (initialPreset && PRESETS[initialPreset]) {
      setPreset(initialPreset);
      setRows(PRESETS[initialPreset].rows.map((r) => [...r] as RowInput));
    }
  }, [initialPreset]);

  const applyPreset = (key: 'vd5' | 'lt2' | 'bt17') => {
    setPreset(key);
    setRows(PRESETS[key].rows.map((r) => [...r] as RowInput));
  };

  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    setRows((prev) => {
      const next = prev.map((r) => [...r] as RowInput);
      next[rIdx][cIdx] = val;
      return next;
    });
  };

  const computed = useMemo(() => {
    const parsed: Q[][] = [];
    for (let i = 0; i < 6; i++) {
      const pRow: Q[] = [];
      for (let j = 0; j < 4; j++) {
        const q = parseRational(rows[i][j]);
        if (!q) return { valid: false as const };
        pRow.push(q);
      }
      parsed.push(pRow);
    }

    // Q_S,i = Q_D,i <=> (S_coeffs - D_coeffs)·(x,y,z) = (D_const - S_const)
    const matrix: Q[][] = [0, 1, 2].map((idx) => {
      const s = parsed[idx * 2];
      const d = parsed[idx * 2 + 1];
      return [subQ(s[1], d[1]), subQ(s[2], d[2]), subQ(s[3], d[3]), subQ(d[0], s[0])];
    });

    const result = solveSystem(matrix, ['x', 'y', 'z']);
    let eqQtys: { good: number; qs: Q; qd: Q; match: boolean; nonNeg: boolean }[] = [];
    if (result.kind === 'unique' && result.solution) {
      eqQtys = [0, 1, 2].map((idx) => {
        const qs = evalLinear(parsed[idx * 2], result.solution!);
        const qd = evalLinear(parsed[idx * 2 + 1], result.solution!);
        return { good: idx + 1, qs, qd, match: eqQ(qs, qd), nonNeg: !isNegQ(qs) };
      });
    }
    const allPricesPos = result.kind === 'unique' && result.solution ? result.solution.every(isPosQ) : false;
    const allQtysNonNeg = eqQtys.every((q) => q.nonNeg);
    return { valid: true as const, parsed, matrix, result, eqQtys, allPricesPos, allQtysNonNeg };
  }, [rows]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Scale className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          {lang === 'vi' ? 'Mô phỏng cân bằng cung – cầu' : 'Supply–demand equilibrium simulator'}
        </h4>
        <button
          type="button"
          onClick={() => applyPreset('vd5')}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'vi' ? 'Đặt lại' : 'Reset'}
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {(['vd5', 'lt2', 'bt17'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => applyPreset(k)}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
              preset === k
                ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {PRESETS[k].label[lang]}
          </button>
        ))}
      </div>

      {/* 6x4 input grid */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="min-w-full text-xs sm:text-sm tabular-nums">
          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            <tr>
              <th className="px-2.5 py-2 text-left font-semibold">{lang === 'vi' ? 'Hàm' : 'Function'}</th>
              <th className="px-2 py-2 text-center font-semibold">{lang === 'vi' ? 'Hằng số' : 'Const'}</th>
              <th className="px-2 py-2 text-center font-semibold">x</th>
              <th className="px-2 py-2 text-center font-semibold">y</th>
              <th className="px-2 py-2 text-center font-semibold">z</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <td className="px-2.5 py-1.5 font-semibold whitespace-nowrap text-slate-800 dark:text-slate-100">
                  <Math tex={ROW_LABELS[rIdx]} />
                </td>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-1.5 py-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={cell}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className="w-16 sm:w-20 min-h-[38px] rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {computed.valid ? (
        <div className="space-y-3">
          {/* Live functions display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 text-xs sm:text-sm">
            {computed.parsed.map((r, i) => (
              <div key={i} className="text-slate-800 dark:text-slate-200 overflow-x-auto">
                <Math tex={`${ROW_LABELS[i]} = ${linearFuncTex(r, lang)}`} />
              </div>
            ))}
          </div>

          {/* Reduced system */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {lang === 'vi'
                ? 'Hệ cân bằng cung – cầu thu gọn (Q_S = Q_D)'
                : 'Reduced equilibrium system (Q_S = Q_D)'}
            </div>
            <Math display tex={sysTexQ(computed.matrix, lang, ['x', 'y', 'z'])} />
          </div>

          {computed.result.kind === 'unique' && computed.result.solution && (
            <div className="space-y-3">
              <div
                className={`rounded-lg border p-3 text-sm space-y-2 ${
                  computed.allPricesPos && computed.allQtysNonNeg
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {computed.allPricesPos && computed.allQtysNonNeg ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>
                    {computed.allPricesPos && computed.allQtysNonNeg
                      ? lang === 'vi'
                        ? 'Giá cân bằng hợp lệ (giá > 0 và lượng cung ≥ 0)'
                        : 'Valid equilibrium prices (prices > 0 and supply ≥ 0)'
                      : lang === 'vi'
                      ? 'Cảnh báo: có giá ≤ 0 hoặc lượng cung âm tại nghiệm'
                      : 'Warning: some price ≤ 0 or supply quantity is negative at the solution'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
                  {['x', 'y', 'z'].map((v, i) => {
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

              {/* Equilibrium quantity verification table */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="min-w-full text-sm tabular-nums">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">{lang === 'vi' ? 'Mặt hàng' : 'Good'}</th>
                      <th className="px-3 py-2 text-center font-semibold"><Math tex="Q_S" /></th>
                      <th className="px-3 py-2 text-center font-semibold"><Math tex="Q_D" /></th>
                      <th className="px-3 py-2 text-center font-semibold">{lang === 'vi' ? 'Kiểm tra' : 'Check'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {computed.eqQtys.map((item) => (
                      <tr
                        key={item.good}
                        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                      >
                        <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-100">
                          {lang === 'vi' ? `Mặt hàng ${item.good}` : `Good ${item.good}`}
                        </td>
                        <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">
                          <Math tex={formatQTex(item.qs, lang)} />
                        </td>
                        <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">
                          <Math tex={formatQTex(item.qd, lang)} />
                        </td>
                        <td className="px-3 py-2 text-center font-semibold">
                          {item.match && item.nonNeg ? (
                            <span className="text-emerald-600 dark:text-emerald-400">✓</span>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400">!</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
              ? 'Vui lòng nhập đầy đủ số nguyên, thập phân hoặc phân số hợp lệ.'
              : 'Please fill every cell with a valid integer, decimal, or fraction.'}
          </span>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {lang === 'vi'
          ? 'Dấu của hệ thu gọn có thể ngược với sách (nhân hai vế với −1) nhưng nghiệm hoàn toàn giống nhau.'
          : 'Equation signs may be opposite to the textbook (multiplying by −1), giving the exact same solution.'}
      </p>
    </div>
  );
}
