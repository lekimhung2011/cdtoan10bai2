import { useState, useMemo } from 'react';
import {
  Shuffle,
  RotateCcw,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  Infinity as InfinityIcon,
  Lightbulb,
  Eye,
  FlaskConical,
  Zap,
  Scale,
  Calculator,
} from 'lucide-react';
import {
  Lang,
  Q,
  makeQ,
  parseRational,
  formatQTex,
  formatQDecimal,
  isIntQ,
  isCloseToRational,
} from '../../lib/rational';
import { solveSystem, sysTexQ } from '../../lib/linearSystem';
import { balanceChemicalEquation, checkUserBalanceCoeffs } from '../../lib/chemBalancer';
import { Math, RichText } from '../RichText';
import { GaussSteps } from '../GaussSteps';

interface SolverLabTabProps {
  lang: Lang;
}

const DEFAULT_MAT = [
  ['1', '1', '1', '6'],
  ['2', '-1', '1', '3'],
  ['1', '2', '-1', '2'],
];

const CHEM_BANK = [
  'H2 + O2 -> H2O',
  'N2 + H2 -> NH3',
  'CH4 + O2 -> CO2 + H2O',
  'C3H8 + O2 -> CO2 + H2O',
  'Al + O2 -> Al2O3',
  'Fe + O2 -> Fe2O3',
  'C2H6 + O2 -> CO2 + H2O',
  'CO2 + H2O -> C6H12O6 + O2',
];

const R_POOL = [6, 8, 10, 12, 15, 20, 24, 30, 36, 45];
const U_POOL = [12, 24, 30, 48, 60];

function pick<T>(arr: T[]): T {
  return arr[globalThis.Math.floor(globalThis.Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return globalThis.Math.floor(globalThis.Math.random() * (max - min + 1)) + min;
}

interface MarketDrillProblem {
  prices: [number, number, number];
  sConst: [number, number, number];
  sSlope: [number, number, number];
  dConst: [number, number, number];
  dCoeff: [number, number, number][]; // 3 rows of [cx, cy, cz] in Q_D = dConst - cx*x - cy*y - cz*z
  matrix: Q[][];
}

function generateMarketProblem(): MarketDrillProblem {
  for (let attempt = 0; attempt < 50; attempt++) {
    const x0 = randInt(5, 50);
    const y0 = randInt(5, 50);
    const z0 = randInt(5, 50);
    const prices: [number, number, number] = [x0, y0, z0];
    const sSlope: [number, number, number] = [randInt(1, 3), randInt(1, 3), randInt(1, 3)];
    const dCoeff: [number, number, number][] = [
      [randInt(1, 4), randInt(-2, 2), randInt(-2, 2)],
      [randInt(-2, 2), randInt(1, 4), randInt(-2, 2)],
      [randInt(-2, 2), randInt(-2, 2), randInt(1, 4)],
    ];
    // Equilibrium quantity chosen positive
    const qEq = [randInt(20, 80), randInt(20, 80), randInt(20, 80)];
    const sConst: [number, number, number] = [
      qEq[0] - sSlope[0] * x0,
      qEq[1] - sSlope[1] * y0,
      qEq[2] - sSlope[2] * z0,
    ];
    const dConst: [number, number, number] = [0, 1, 2].map(
      (i) => qEq[i] + dCoeff[i][0] * x0 + dCoeff[i][1] * y0 + dCoeff[i][2] * z0
    ) as [number, number, number];

    const matrix: Q[][] = [0, 1, 2].map((i) => {
      const a = [
        (i === 0 ? sSlope[0] : 0) + dCoeff[i][0],
        (i === 1 ? sSlope[1] : 0) + dCoeff[i][1],
        (i === 2 ? sSlope[2] : 0) + dCoeff[i][2],
      ];
      return [makeQ(a[0]), makeQ(a[1]), makeQ(a[2]), makeQ(dConst[i] - sConst[i])];
    });

    const solved = solveSystem(matrix, ['x', 'y', 'z']);
    if (solved.kind === 'unique') {
      return { prices, sConst, sSlope, dConst, dCoeff, matrix };
    }
  }
  // Safe deterministic fallback
  const matrix: Q[][] = [
    [makeQ(5), makeQ(-1), makeQ(1), makeQ(310)],
    [makeQ(2), makeQ(-3), makeQ(-1), makeQ(-640)],
    [makeQ(1), makeQ(2), makeQ(-1), makeQ(470)],
  ];
  return {
    prices: [90, 240, 100],
    sConst: [-120, -200, -210],
    sSlope: [2, 2, 3],
    dConst: [190, 440, 260],
    dCoeff: [
      [3, -1, 1],
      [-2, 1, 1],
      [1, 2, -4],
    ],
    matrix,
  };
}

function fmtSignedVar(c: number, v: string, isFirst = false): string {
  if (c === 0) return '';
  const neg = c < 0;
  const abs = globalThis.Math.abs(c);
  const mag = abs === 1 ? '' : String(abs);
  if (isFirst) return `${neg ? '-' : ''}${mag}${v}`;
  return `${neg ? ' - ' : ' + '}${mag}${v}`;
}

export function SolverLabTab({ lang }: SolverLabTabProps) {
  const [tool, setTool] = useState<'solver' | 'chem' | 'circuit' | 'market'>('solver');

  // --- 1. Free 3x4 solver ---
  const [mat, setMat] = useState<string[][]>(DEFAULT_MAT.map((r) => [...r]));
  const [copiedLatex, setCopiedLatex] = useState(false);

  const solverParsed = useMemo(() => {
    const qMat: Q[][] = [];
    for (let i = 0; i < 3; i++) {
      const row: Q[] = [];
      for (let j = 0; j < 4; j++) {
        const q = parseRational(mat[i][j]);
        if (!q) return { valid: false as const };
        row.push(q);
      }
      qMat.push(row);
    }
    return { valid: true as const, qMat, result: solveSystem(qMat, ['x', 'y', 'z']) };
  }, [mat]);

  const randomizeSolver = () => {
    const kind = globalThis.Math.random();
    if (kind < 0.65) {
      const x = randInt(-4, 5);
      const y = randInt(-4, 5);
      const z = randInt(-4, 5);
      const rows = [0, 1, 2].map(() => {
        const a = randInt(-3, 4);
        const b = randInt(-3, 4);
        const c = randInt(-3, 4);
        const d = a * x + b * y + c * z;
        return [String(a), String(b), String(c), String(d)];
      });
      setMat(rows);
    } else if (kind < 0.82) {
      // Infinite
      const r1 = [randInt(1, 2), randInt(-2, 2), randInt(1, 2), randInt(-5, 6)];
      const r2 = [randInt(-2, 2), randInt(1, 3), randInt(-2, 2), randInt(-5, 6)];
      const r3 = [r1[0] + r2[0], r1[1] + r2[1], r1[2] + r2[2], r1[3] + r2[3]];
      setMat([r1, r2, r3].map((r) => r.map(String)));
    } else {
      // None
      const r1 = [1, 1, 1, randInt(2, 6)];
      const r2 = [2, -1, 1, randInt(1, 5)];
      const r3 = [3, 0, 2, r1[3] + r2[3] + randInt(1, 4)];
      setMat([r1, r2, r3].map((r) => r.map(String)));
    }
  };

  const copySystemLatex = () => {
    if (!solverParsed.valid) return;
    navigator.clipboard?.writeText(sysTexQ(solverParsed.qMat, lang, ['x', 'y', 'z'])).catch(() => {});
    setCopiedLatex(true);
    setTimeout(() => setCopiedLatex(false), 1500);
  };

  // --- 2. Chemistry Drill ---
  const [chemIdx, setChemIdx] = useState(0);
  const [chemInputs, setChemInputs] = useState<string[]>(['', '', '']);
  const [chemStatus, setChemStatus] = useState<{ ok: boolean; msg: { vi: string; en: string } } | null>(null);
  const [chemHint, setChemHint] = useState(false);
  const [chemSol, setChemSol] = useState(false);
  const [chemStreak, setChemStreak] = useState(0);

  const currentChem = useMemo(() => balanceChemicalEquation(CHEM_BANK[chemIdx]), [chemIdx]);
  const nChemComp = currentChem.lhs.length + currentChem.rhs.length;

  const newChemProblem = () => {
    let next = globalThis.Math.floor(globalThis.Math.random() * CHEM_BANK.length);
    if (next === chemIdx) next = (next + 1) % CHEM_BANK.length;
    const bal = balanceChemicalEquation(CHEM_BANK[next]);
    setChemIdx(next);
    setChemInputs(Array(bal.lhs.length + bal.rhs.length).fill(''));
    setChemStatus(null);
    setChemHint(false);
    setChemSol(false);
  };

  const checkChem = () => {
    const nums = chemInputs.slice(0, nChemComp).map((s) => Number(s.trim()));
    const res = checkUserBalanceCoeffs(currentChem, nums);
    if (res.ok) {
      setChemStreak((st) => st + 1);
      setChemStatus({
        ok: true,
        msg: { vi: 'Chính xác! Hệ số cân bằng và nhỏ nhất.', en: 'Correct! Balanced and smallest positive integers.' },
      });
    } else {
      setChemStreak(0);
      setChemStatus({
        ok: false,
        msg: res.reason ?? { vi: 'Chưa đúng, hãy thử lại.', en: 'Not quite right, try again.' },
      });
    }
  };

  // --- 3. Circuit Drill ---
  const [circuitProb, setCircuitProb] = useState<{ r1: number; r2: number; r3: number; u: number }>(() => ({
    r1: 10,
    r2: 20,
    r3: 30,
    u: 55,
  }));
  const [cirAns, setCirAns] = useState<[string, string, string]>(['', '', '']);
  const [cirStatus, setCirStatus] = useState<{ ok: boolean; msg: { vi: string; en: string } } | null>(null);
  const [cirHint, setCirHint] = useState(false);
  const [cirSol, setCirSol] = useState(false);
  const [cirStreak, setCirStreak] = useState(0);

  const circuitSolution = useMemo(() => {
    const m: Q[][] = [
      [makeQ(1), makeQ(-1), makeQ(-1), makeQ(0)],
      [makeQ(circuitProb.r1), makeQ(circuitProb.r2), makeQ(0), makeQ(circuitProb.u)],
      [makeQ(0), makeQ(circuitProb.r2), makeQ(-circuitProb.r3), makeQ(0)],
    ];
    return solveSystem(m, ['I_1', 'I_2', 'I_3']);
  }, [circuitProb]);

  const newCircuitProb = () => {
    setCircuitProb({ r1: pick(R_POOL), r2: pick(R_POOL), r3: pick(R_POOL), u: pick(U_POOL) });
    setCirAns(['', '', '']);
    setCirStatus(null);
    setCirHint(false);
    setCirSol(false);
  };

  const checkCircuit = () => {
    if (circuitSolution.kind !== 'unique' || !circuitSolution.solution) return;
    const allOk = [0, 1, 2].every((i) => isCloseToRational(cirAns[i], circuitSolution.solution![i], 0.01));
    if (allOk) {
      setCirStreak((s) => s + 1);
      setCirStatus({
        ok: true,
        msg: { vi: 'Chính xác! Bạn tính đúng cả ba cường độ dòng điện.', en: 'Correct! All three currents match.' },
      });
    } else {
      setCirStreak(0);
      setCirStatus({
        ok: false,
        msg: {
          vi: 'Chưa khớp (cho phép sai số ≤ 0,01 với số thập phân). Kiểm tra lại hoặc bấm Gợi ý.',
          en: 'Not matching yet (tolerance ≤ 0.01 for decimals). Check again or click Hint.',
        },
      });
    }
  };

  // --- 4. Market Drill ---
  const [marketProb, setMarketProb] = useState<MarketDrillProblem>(() => generateMarketProblem());
  const [mktAns, setMktAns] = useState<[string, string, string]>(['', '', '']);
  const [mktStatus, setMktStatus] = useState<{ ok: boolean; msg: { vi: string; en: string } } | null>(null);
  const [mktHint, setMktHint] = useState(false);
  const [mktSol, setMktSol] = useState(false);
  const [mktStreak, setMktStreak] = useState(0);

  const marketSolution = useMemo(() => solveSystem(marketProb.matrix, ['x', 'y', 'z']), [marketProb]);

  const newMarketProb = () => {
    setMarketProb(generateMarketProblem());
    setMktAns(['', '', '']);
    setMktStatus(null);
    setMktHint(false);
    setMktSol(false);
  };

  const checkMarket = () => {
    const ok = [0, 1, 2].every((i) => isCloseToRational(mktAns[i], makeQ(marketProb.prices[i]), 0.01));
    if (ok) {
      setMktStreak((s) => s + 1);
      setMktStatus({
        ok: true,
        msg: { vi: 'Chính xác! Giá cân bằng đúng hoàn toàn.', en: 'Correct! Equilibrium prices match exactly.' },
      });
    } else {
      setMktStreak(0);
      setMktStatus({
        ok: false,
        msg: { vi: 'Chưa đúng, hãy kiểm tra lại phép thu gọn Q_S = Q_D.', en: 'Not quite. Recheck the simplified Q_S = Q_D equations.' },
      });
    }
  };

  const tools = [
    { id: 'solver' as const, icon: Calculator, label: lang === 'vi' ? 'Bộ giải tự do' : 'Free solver' },
    { id: 'chem' as const, icon: FlaskConical, label: lang === 'vi' ? 'Luyện cân bằng' : 'Balance drill' },
    { id: 'circuit' as const, icon: Zap, label: lang === 'vi' ? 'Luyện mạch điện' : 'Circuit drill' },
    { id: 'market' as const, icon: Scale, label: lang === 'vi' ? 'Luyện cung – cầu' : 'Market drill' },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Free 3x4 Solver */}
      {tool === 'solver' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'vi' ? 'Bộ giải hệ 3×4 chính xác bằng phân số' : 'Exact rational 3×4 linear solver'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'vi'
                  ? 'Nhận số nguyên, số thập phân (dấu phẩy hoặc chấm) và phân số a/b.'
                  : 'Accepts integers, decimals (comma or dot), and fractions a/b.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={randomizeSolver}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Ngẫu nhiên' : 'Random'}
              </button>
              <button
                type="button"
                onClick={() => setMat(DEFAULT_MAT.map((r) => [...r]))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Đặt lại' : 'Reset'}
              </button>
              <button
                type="button"
                onClick={copySystemLatex}
                disabled={!solverParsed.valid}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                {copiedLatex ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLatex ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Chép LaTeX' : 'Copy LaTeX'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 overflow-x-auto">
            {mat.map((row, i) => (
              <div key={i} className="flex items-center gap-1.5 sm:gap-2 min-w-[300px]">
                <input
                  type="text"
                  value={row[0]}
                  onChange={(e) => {
                    const next = mat.map((r) => [...r]);
                    next[i][0] = e.target.value;
                    setMat(next);
                  }}
                  aria-label={`a${i + 1}`}
                  className="w-16 sm:w-20 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-sm"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">x +</span>
                <input
                  type="text"
                  value={row[1]}
                  onChange={(e) => {
                    const next = mat.map((r) => [...r]);
                    next[i][1] = e.target.value;
                    setMat(next);
                  }}
                  aria-label={`b${i + 1}`}
                  className="w-16 sm:w-20 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-sm"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">y +</span>
                <input
                  type="text"
                  value={row[2]}
                  onChange={(e) => {
                    const next = mat.map((r) => [...r]);
                    next[i][2] = e.target.value;
                    setMat(next);
                  }}
                  aria-label={`c${i + 1}`}
                  className="w-16 sm:w-20 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-sm"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">z =</span>
                <input
                  type="text"
                  value={row[3]}
                  onChange={(e) => {
                    const next = mat.map((r) => [...r]);
                    next[i][3] = e.target.value;
                    setMat(next);
                  }}
                  aria-label={`d${i + 1}`}
                  className="w-16 sm:w-24 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center font-mono-num text-sm"
                />
              </div>
            ))}
          </div>

          {solverParsed.valid ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
                <Math display tex={sysTexQ(solverParsed.qMat, lang, ['x', 'y', 'z'])} />
              </div>

              {solverParsed.result.kind === 'unique' && solverParsed.result.solution && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 p-4 text-emerald-950 dark:text-emerald-100">
                  <div className="flex items-center gap-2 font-bold text-sm mb-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {lang === 'vi' ? 'Nghiệm duy nhất' : 'Unique solution'}:{' '}
                      <Math
                        tex={`(x;\\ y;\\ z) = (${solverParsed.result.solution
                          .map((q) => formatQTex(q, lang))
                          .join(';\\ ')})`}
                      />
                    </span>
                  </div>
                  {solverParsed.result.solution.some((q) => !isIntQ(q)) && (
                    <div className="text-xs text-emerald-800 dark:text-emerald-300 tabular-nums">
                      ≈ ({solverParsed.result.solution.map((q) => formatQDecimal(q, 2, lang)).join('; ')})
                    </div>
                  )}
                </div>
              )}

              {solverParsed.result.kind === 'none' && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-4 text-rose-900 dark:text-rose-100 flex items-center gap-2 font-bold text-sm">
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{lang === 'vi' ? 'Vô nghiệm' : 'No solution'}</span>
                </div>
              )}

              {solverParsed.result.kind === 'infinite' && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-4 text-amber-950 dark:text-amber-100 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <InfinityIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{lang === 'vi' ? 'Vô số nghiệm' : 'Infinitely many solutions'}</span>
                  </div>
                  {solverParsed.result.solutionSetTex && (
                    <Math display tex={solverParsed.result.solutionSetTex[lang]} />
                  )}
                </div>
              )}

              <GaussSteps result={solverParsed.result} lang={lang} />
            </div>
          ) : (
            <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-sm text-rose-800 dark:text-rose-200">
              {lang === 'vi'
                ? 'Có ô đang trống hoặc nhập sai định dạng. Hãy nhập số nguyên, số thập phân hoặc phân số a/b.'
                : 'One or more cells are empty or invalid. Enter an integer, decimal, or fraction a/b.'}
            </div>
          )}
        </section>
      )}

      {/* 2. Chemical Equation Drill */}
      {tool === 'chem' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'vi' ? 'Luyện cân bằng phản ứng hoá học' : 'Chemical equation balancing practice'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {lang === 'vi' ? `Đúng liên tiếp: ${chemStreak}` : `Streak: ${chemStreak}`}
              </p>
            </div>
            <button
              type="button"
              onClick={newChemProblem}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Bài mới' : 'New problem'}
            </button>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300">
            {lang === 'vi'
              ? 'Nhập các hệ số nguyên dương nhỏ nhất vào các ô trống:'
              : 'Enter the smallest positive integer coefficients:'}
          </p>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-base">
            {currentChem.lhs.map((c, i) => (
              <span key={`l-${i}`} className="inline-flex items-center gap-1.5">
                {i > 0 && <span className="font-bold text-slate-500">+</span>}
                <input
                  type="text"
                  inputMode="numeric"
                  value={chemInputs[i] ?? ''}
                  onChange={(e) => {
                    const next = [...chemInputs];
                    next[i] = e.target.value;
                    setChemInputs(next);
                  }}
                  aria-label={`Coefficient for ${c.raw}`}
                  className="w-12 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono-num text-sm"
                />
                <Math tex={c.tex} />
              </span>
            ))}
            <span className="font-bold text-sky-600 dark:text-sky-400 px-1">→</span>
            {currentChem.rhs.map((c, i) => {
              const idx = currentChem.lhs.length + i;
              return (
                <span key={`r-${i}`} className="inline-flex items-center gap-1.5">
                  {i > 0 && <span className="font-bold text-slate-500">+</span>}
                  <input
                    type="text"
                    inputMode="numeric"
                    value={chemInputs[idx] ?? ''}
                    onChange={(e) => {
                      const next = [...chemInputs];
                      next[idx] = e.target.value;
                      setChemInputs(next);
                    }}
                    aria-label={`Coefficient for ${c.raw}`}
                    className="w-12 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono-num text-sm"
                  />
                  <Math tex={c.tex} />
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkChem}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'vi' ? 'Kiểm tra' : 'Check'}
            </button>
            <button
              type="button"
              onClick={() => setChemHint((h) => !h)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-500" />
              {lang === 'vi' ? 'Gợi ý' : 'Hint'}
            </button>
            <button
              type="button"
              onClick={() => setChemSol((s) => !s)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              {lang === 'vi' ? 'Xem lời giải' : 'Show solution'}
            </button>
          </div>

          {chemStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${
                chemStatus.ok
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
              }`}
            >
              {chemStatus.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{chemStatus.msg[lang]}</span>
            </div>
          )}

          {chemHint && currentChem.elementEquations && currentChem.elementEquations[0] && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3 text-sm text-amber-950 dark:text-amber-100">
              <span className="font-semibold mr-1.5">{lang === 'vi' ? 'Gợi ý (nguyên tố đầu tiên):' : 'Hint (first element):'}</span>
              <span className="font-mono-num">{currentChem.elementEquations[0].text}</span>
            </div>
          )}

          {chemSol && currentChem.systemTex && currentChem.balancedTex && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {lang === 'vi' ? 'Hệ phương trình theo từng nguyên tố:' : 'System by element:'}
              </div>
              <Math display tex={currentChem.systemTex} />
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                {lang === 'vi' ? 'Phương trình cân bằng:' : 'Balanced equation:'}
              </div>
              <Math display tex={currentChem.balancedTex} />
            </div>
          )}
        </section>
      )}

      {/* 3. Circuit Drill */}
      {tool === 'circuit' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'vi' ? 'Luyện mạch điện (Hình 1.1)' : 'Electric circuit practice (Figure 1.1)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {lang === 'vi' ? `Đúng liên tiếp: ${cirStreak}` : `Streak: ${cirStreak}`}
              </p>
            </div>
            <button
              type="button"
              onClick={newCircuitProb}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Bài mới' : 'New problem'}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-sm text-slate-800 dark:text-slate-100">
            <RichText
              text={
                lang === 'vi'
                  ? `Cho mạch điện gồm $R_1 = ${circuitProb.r1}\\ \\Omega$ nối tiếp với $(R_2 = ${circuitProb.r2}\\ \\Omega \\parallel R_3 = ${circuitProb.r3}\\ \\Omega)$, hiệu điện thế $U = ${circuitProb.u}\\ \\text{V}$. Tìm $I_1, I_2, I_3$ (A, nhập phân số hoặc thập phân sai số ≤ 0,01).`
                  : `Given circuit $R_1 = ${circuitProb.r1}\\ \\Omega$ in series with $(R_2 = ${circuitProb.r2}\\ \\Omega \\parallel R_3 = ${circuitProb.r3}\\ \\Omega)$, voltage $U = ${circuitProb.u}\\ \\text{V}$. Find $I_1, I_2, I_3$ (A, fraction or decimal within 0.01).`
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {['I_1', 'I_2', 'I_3'].map((name, i) => (
              <label key={name} className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <Math tex={`${name}\\ (\\text{A})`} />
                </span>
                <input
                  type="text"
                  value={cirAns[i]}
                  onChange={(e) => {
                    const next = [...cirAns] as [string, string, string];
                    next[i] = e.target.value;
                    setCirAns(next);
                  }}
                  placeholder={lang === 'vi' ? 'vd: 4/3 hoặc 1,33' : 'e.g. 4/3 or 1.33'}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono-num text-sm"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkCircuit}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'vi' ? 'Kiểm tra' : 'Check'}
            </button>
            <button
              type="button"
              onClick={() => setCirHint((h) => !h)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-500" />
              {lang === 'vi' ? 'Gợi ý' : 'Hint'}
            </button>
            <button
              type="button"
              onClick={() => setCirSol((s) => !s)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              {lang === 'vi' ? 'Xem lời giải' : 'Show solution'}
            </button>
          </div>

          {cirStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${
                cirStatus.ok
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
              }`}
            >
              {cirStatus.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{cirStatus.msg[lang]}</span>
            </div>
          )}

          {cirHint && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3">
              <Math display tex={sysTexQ(circuitSolution.original, lang, ['I_1', 'I_2', 'I_3'])} />
            </div>
          )}

          {cirSol && <GaussSteps result={circuitSolution} lang={lang} hideToggleButton />}
        </section>
      )}

      {/* 4. Market Equilibrium Drill */}
      {tool === 'market' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'vi' ? 'Luyện cân bằng cung – cầu' : 'Supply–demand equilibrium practice'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {lang === 'vi' ? `Đúng liên tiếp: ${mktStreak}` : `Streak: ${mktStreak}`}
              </p>
            </div>
            <button
              type="button"
              onClick={newMarketProb}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Bài mới' : 'New problem'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-sm">
            {[0, 1, 2].map((i) => {
              const vName = ['x', 'y', 'z'][i];
              const qs = `Q_{S_${i + 1}} = ${marketProb.sConst[i]} + ${
                marketProb.sSlope[i] === 1 ? '' : marketProb.sSlope[i]
              }${vName}`;
              const dTerms = [
                fmtSignedVar(-marketProb.dCoeff[i][0], 'x'),
                fmtSignedVar(-marketProb.dCoeff[i][1], 'y'),
                fmtSignedVar(-marketProb.dCoeff[i][2], 'z'),
              ].join('');
              const qd = `Q_{D_${i + 1}} = ${marketProb.dConst[i]}${dTerms}`;
              return (
                <div key={i} className="contents">
                  <div className="overflow-x-auto"><Math tex={qs} /></div>
                  <div className="overflow-x-auto"><Math tex={qd} /></div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {['x', 'y', 'z'].map((name, i) => (
              <label key={name} className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {lang === 'vi' ? `Giá ${name}` : `Price ${name}`}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={mktAns[i]}
                  onChange={(e) => {
                    const next = [...mktAns] as [string, string, string];
                    next[i] = e.target.value;
                    setMktAns(next);
                  }}
                  placeholder={lang === 'vi' ? 'số nguyên' : 'integer'}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono-num text-sm"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={checkMarket}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'vi' ? 'Kiểm tra' : 'Check'}
            </button>
            <button
              type="button"
              onClick={() => setMktHint((h) => !h)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-500" />
              {lang === 'vi' ? 'Gợi ý' : 'Hint'}
            </button>
            <button
              type="button"
              onClick={() => setMktSol((s) => !s)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              {lang === 'vi' ? 'Xem lời giải' : 'Show solution'}
            </button>
          </div>

          {mktStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${
                mktStatus.ok
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
              }`}
            >
              {mktStatus.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{mktStatus.msg[lang]}</span>
            </div>
          )}

          {mktHint && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3">
              <Math display tex={sysTexQ(marketProb.matrix, lang, ['x', 'y', 'z'])} />
            </div>
          )}

          {mktSol && <GaussSteps result={marketSolution} lang={lang} hideToggleButton />}
        </section>
      )}
    </div>
  );
}
