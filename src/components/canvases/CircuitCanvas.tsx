import { useState, useMemo, useEffect } from 'react';
import { RotateCcw, Zap, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Lang, parseRational, isPosQ, toNumberQ, formatQTex, formatQDecimal, addQ } from '../../lib/rational';
import { solveSystem, sysTexQ } from '../../lib/linearSystem';
import { Math } from '../RichText';
import { GaussSteps } from '../GaussSteps';

interface CircuitCanvasProps {
  lang: Lang;
  initialMode?: 'fig1' | 'fig2';
}

export function CircuitCanvas({ lang, initialMode }: CircuitCanvasProps) {
  const [mode, setMode] = useState<'fig1' | 'fig2'>(initialMode ?? 'fig1');

  // Fig 1.1: R1 series (R2 || R3), defaults 25, 36, 45, U = 60
  const [r1, setR1] = useState('25');
  const [r2, setR2] = useState('36');
  const [r3, setR3] = useState('45');
  const [uVal, setUVal] = useState('60');

  // Fig 1.2: upper branch R1 + R2, lower branch R3, defaults R1=6, R2=8, I=3, I3=2
  const [f2r1, setF2r1] = useState('6');
  const [f2r2, setF2r2] = useState('8');
  const [f2I, setF2I] = useState('3');
  const [f2I3, setF2I3] = useState('2');

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  const reset = () => {
    if (mode === 'fig1') {
      setR1('25');
      setR2('36');
      setR3('45');
      setUVal('60');
    } else {
      setF2r1('6');
      setF2r2('8');
      setF2I('3');
      setF2I3('2');
    }
  };

  const fig1Data = useMemo(() => {
    const qR1 = parseRational(r1);
    const qR2 = parseRational(r2);
    const qR3 = parseRational(r3);
    const qU = parseRational(uVal);
    if (!qR1 || !qR2 || !qR3 || !qU || !isPosQ(qR1) || !isPosQ(qR2) || !isPosQ(qR3) || !isPosQ(qU)) {
      return { valid: false as const };
    }
    const zero = parseRational('0')!;
    const one = parseRational('1')!;
    const negOne = parseRational('-1')!;
    const matrix = [
      [one, negOne, negOne, zero],
      [qR1, qR2, zero, qU],
      [zero, qR2, parseRational('-' + qR3.n + '/' + qR3.d)!, zero],
    ];
    const result = solveSystem(matrix, ['I_1', 'I_2', 'I_3']);
    return { valid: true as const, matrix, result };
  }, [r1, r2, r3, uVal]);

  const fig2Data = useMemo(() => {
    const qR1 = parseRational(f2r1);
    const qR2 = parseRational(f2r2);
    const qI = parseRational(f2I);
    const qI3 = parseRational(f2I3);
    if (!qR1 || !qR2 || !qI || !qI3 || !isPosQ(qR1) || !isPosQ(qR2) || !isPosQ(qI) || !isPosQ(qI3)) {
      return { valid: false as const };
    }
    const zero = parseRational('0')!;
    const one = parseRational('1')!;
    const sumR = addQ(qR1, qR2);
    const diffI = parseRational(`${qI.n * qI3.d - qI3.n * qI.d}/${qI.d * qI3.d}`)!;
    const matrix = [
      [one, zero, zero, diffI],
      [parseRational(`-${sumR.n}/${sumR.d}`)!, one, zero, zero],
      [zero, one, parseRational(`-${qI3.n}/${qI3.d}`)!, zero],
    ];
    const result = solveSystem(matrix, ['I_1', 'U', 'R_3']);
    return { valid: true as const, matrix, result, i1Positive: isPosQ(diffI) };
  }, [f2r1, f2r2, f2I, f2I3]);

  // Arrow thicknesses proportional to currents for Fig 1.1
  const strokeFor = (val: number, maxVal: number) => {
    if (!Number.isFinite(val) || maxVal <= 0) return 2.5;
    return 1.8 + globalThis.Math.min(3.5, (globalThis.Math.abs(val) / maxVal) * 3.2);
  };

  const f1Currents =
    fig1Data.valid && fig1Data.result.kind === 'unique' && fig1Data.result.solution
      ? fig1Data.result.solution.map((q) => toNumberQ(q))
      : [1, 0.5, 0.5];
  const f1Max = globalThis.Math.max(...f1Currents.map(globalThis.Math.abs), 0.1);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Zap className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          {lang === 'vi' ? 'Mô phỏng mạch điện' : 'Interactive electric circuit'}
        </h4>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setMode('fig1')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                mode === 'fig1'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {lang === 'vi' ? 'Hình 1.1' : 'Figure 1.1'}
            </button>
            <button
              type="button"
              onClick={() => setMode('fig2')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                mode === 'fig2'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {lang === 'vi' ? 'Hình 1.2' : 'Figure 1.2'}
            </button>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG schematic */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
        {mode === 'fig1' ? (
          <svg
            viewBox="0 0 540 200"
            className="w-full h-auto max-h-56 text-slate-800 dark:text-slate-100"
            role="img"
            aria-label={lang === 'vi' ? 'Sơ đồ mạch điện Hình 1.1' : 'Circuit diagram Figure 1.1'}
          >
            <defs>
              <marker id="arrSky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
              </marker>
            </defs>
            {/* Main wire left */}
            <line x1="30" y1="100" x2="105" y2="100" stroke="#0284c7" strokeWidth={strokeFor(f1Currents[0], f1Max)} markerEnd="url(#arrSky)" />
            <text x="58" y="86" fontSize="13" fontWeight="600" fill="#0284c7">I₁</text>
            <circle cx="30" cy="100" r="4" fill="currentColor" />
            <text x="16" y="122" fontSize="12" fill="currentColor">A</text>

            {/* Resistor R1 */}
            <rect x="115" y="84" width="84" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="157" y="105" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₁ = {r1}Ω</text>

            {/* Wire to node */}
            <line x1="199" y1="100" x2="255" y2="100" stroke="currentColor" strokeWidth="2" />
            <circle cx="255" cy="100" r="4.5" fill="#0284c7" />

            {/* Upper branch R2 */}
            <polyline points="255,100 255,48 310,48" fill="none" stroke="#0284c7" strokeWidth={strokeFor(f1Currents[1], f1Max)} />
            <line x1="275" y1="48" x2="302" y2="48" stroke="#0284c7" strokeWidth={strokeFor(f1Currents[1], f1Max)} markerEnd="url(#arrSky)" />
            <text x="278" y="36" fontSize="13" fontWeight="600" fill="#0284c7">I₂</text>
            <rect x="315" y="32" width="90" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="360" y="53" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₂ = {r2}Ω</text>
            <polyline points="405,48 465,48 465,100" fill="none" stroke="currentColor" strokeWidth="2" />

            {/* Lower branch R3 */}
            <polyline points="255,100 255,152 310,152" fill="none" stroke="#0284c7" strokeWidth={strokeFor(f1Currents[2], f1Max)} />
            <line x1="275" y1="152" x2="302" y2="152" stroke="#0284c7" strokeWidth={strokeFor(f1Currents[2], f1Max)} markerEnd="url(#arrSky)" />
            <text x="278" y="140" fontSize="13" fontWeight="600" fill="#0284c7">I₃</text>
            <rect x="315" y="136" width="90" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="360" y="157" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₃ = {r3}Ω</text>
            <polyline points="405,152 465,152 465,100" fill="none" stroke="currentColor" strokeWidth="2" />

            {/* End node & right */}
            <circle cx="465" cy="100" r="4.5" fill="#0284c7" />
            <line x1="465" y1="100" x2="510" y2="100" stroke="currentColor" strokeWidth="2" />
            <circle cx="510" cy="100" r="4" fill="currentColor" />
            <text x="506" y="122" fontSize="12" fill="currentColor">B</text>

            {/* Voltage brace label */}
            <line x1="30" y1="184" x2="510" y2="184" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="270" y="197" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569" className="dark:fill-slate-300">
              U = {uVal} V
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 540 200"
            className="w-full h-auto max-h-56 text-slate-800 dark:text-slate-100"
            role="img"
            aria-label={lang === 'vi' ? 'Sơ đồ mạch điện Hình 1.2' : 'Circuit diagram Figure 1.2'}
          >
            <defs>
              <marker id="arrSky2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
              </marker>
            </defs>
            {/* Left main */}
            <circle cx="30" cy="100" r="4" fill="currentColor" />
            <line x1="30" y1="100" x2="100" y2="100" stroke="#0284c7" strokeWidth="3.2" markerEnd="url(#arrSky2)" />
            <text x="45" y="86" fontSize="12.5" fontWeight="600" fill="#0284c7">I = {f2I} A</text>
            <circle cx="110" cy="100" r="4.5" fill="#0284c7" />

            {/* Upper branch R1 series R2 */}
            <polyline points="110,100 110,48 165,48" fill="none" stroke="#0284c7" strokeWidth="2.4" />
            <line x1="125" y1="48" x2="155" y2="48" stroke="#0284c7" strokeWidth="2.4" markerEnd="url(#arrSky2)" />
            <text x="132" y="36" fontSize="12.5" fontWeight="600" fill="#0284c7">I₁</text>
            <rect x="168" y="32" width="84" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="210" y="53" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₁ = {f2r1}Ω</text>
            <line x1="252" y1="48" x2="300" y2="48" stroke="#0284c7" strokeWidth="2.2" markerEnd="url(#arrSky2)" />
            <text x="275" y="36" textAnchor="middle" fontSize="12" fontWeight="600" fill="#0284c7">I₂</text>
            <rect x="305" y="32" width="84" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="347" y="53" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₂ = {f2r2}Ω</text>
            <polyline points="389,48 450,48 450,100" fill="none" stroke="currentColor" strokeWidth="2" />

            {/* Lower branch R3 */}
            <polyline points="110,100 110,152 225,152" fill="none" stroke="#0284c7" strokeWidth="2.8" />
            <line x1="150" y1="152" x2="205" y2="152" stroke="#0284c7" strokeWidth="2.8" markerEnd="url(#arrSky2)" />
            <text x="148" y="140" fontSize="12.5" fontWeight="600" fill="#0284c7">I₃ = {f2I3} A</text>
            <rect x="235" y="136" width="90" height="32" rx="4" fill="white" stroke="currentColor" strokeWidth="2" className="dark:fill-slate-900" />
            <text x="280" y="157" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">R₃ = ?</text>
            <polyline points="325,152 450,152 450,100" fill="none" stroke="currentColor" strokeWidth="2" />

            {/* End */}
            <circle cx="450" cy="100" r="4.5" fill="#0284c7" />
            <line x1="450" y1="100" x2="510" y2="100" stroke="currentColor" strokeWidth="2" />
            <circle cx="510" cy="100" r="4" fill="currentColor" />

            <line x1="30" y1="184" x2="510" y2="184" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="270" y="197" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569" className="dark:fill-slate-300">
              U = ? V
            </text>
          </svg>
        )}
      </div>

      {/* Inputs */}
      {mode === 'fig1' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'R₁ (Ω)', value: r1, set: setR1 },
            { label: 'R₂ (Ω)', value: r2, set: setR2 },
            { label: 'R₃ (Ω)', value: r3, set: setR3 },
            { label: 'U (V)', value: uVal, set: setUVal },
          ].map((f) => (
            <label key={f.label} className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{f.label}</span>
              <input
                type="text"
                inputMode="decimal"
                value={f.value}
                onChange={(e) => f.set(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </label>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'R₁ (Ω)', value: f2r1, set: setF2r1 },
            { label: 'R₂ (Ω)', value: f2r2, set: setF2r2 },
            { label: 'I (A)', value: f2I, set: setF2I },
            { label: 'I₃ (A)', value: f2I3, set: setF2I3 },
          ].map((f) => (
            <label key={f.label} className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{f.label}</span>
              <input
                type="text"
                inputMode="decimal"
                value={f.value}
                onChange={(e) => f.set(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </label>
          ))}
        </div>
      )}

      {/* Results */}
      {mode === 'fig1' ? (
        fig1Data.valid ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'vi' ? 'Hệ phương trình' : 'System of equations'}
              </div>
              <Math display tex={sysTexQ(fig1Data.matrix, lang, ['I_1', 'I_2', 'I_3'])} />
            </div>
            {fig1Data.result.kind === 'unique' && fig1Data.result.solution && (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-1.5 text-sm text-emerald-950 dark:text-emerald-100">
                <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
                  {['I_1', 'I_2', 'I_3'].map((name, i) => {
                    const q = fig1Data.result.solution![i];
                    return (
                      <span key={name}>
                        <Math
                          tex={`${name} = ${formatQTex(q, lang)}\\ \\text{A} \\approx ${formatQDecimal(q, 2, lang).replace(',', '{,}')}\\ \\text{A}`}
                        />
                      </span>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'vi' ? 'Kiểm tra' : 'Check'}:{' '}
                    <Math
                      tex={`I_2 + I_3 = ${formatQTex(
                        addQ(fig1Data.result.solution[1], fig1Data.result.solution[2]),
                        lang
                      )} = I_1`}
                    />{' '}
                    ✓
                  </span>
                </div>
              </div>
            )}
            <GaussSteps result={fig1Data.result} lang={lang} />
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'vi'
                ? 'Vui lòng nhập các giá trị số dương hợp lệ cho R₁, R₂, R₃ và U.'
                : 'Please enter valid positive numbers for R₁, R₂, R₃ and U.'}
            </span>
          </div>
        )
      ) : fig2Data.valid ? (
        <div className="space-y-3">
          {!fig2Data.i1Positive && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'vi'
                  ? 'Cảnh báo vật lí: cần I > I₃ để cường độ dòng nhánh trên I₁ > 0.'
                  : 'Physics warning: need I > I₃ so the upper branch current I₁ is positive.'}
              </span>
            </div>
          )}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {lang === 'vi' ? 'Hệ phương trình (x = I₁, y = U, z = R₃)' : 'System of equations (x = I₁, y = U, z = R₃)'}
            </div>
            <Math display tex={sysTexQ(fig2Data.matrix, lang, ['I_1', 'U', 'R_3'])} />
          </div>
          {fig2Data.result.kind === 'unique' && fig2Data.result.solution && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-emerald-950 dark:text-emerald-100 tabular-nums">
              <span>
                <Math tex={`I_1 = ${formatQTex(fig2Data.result.solution[0], lang)}\\ \\text{A}`} />
              </span>
              <span>
                <Math tex={`U = ${formatQTex(fig2Data.result.solution[1], lang)}\\ \\text{V}`} />
              </span>
              <span>
                <Math tex={`R_3 = ${formatQTex(fig2Data.result.solution[2], lang)}\\ \\Omega`} />
              </span>
            </div>
          )}
          <GaussSteps result={fig2Data.result} lang={lang} />
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'vi'
              ? 'Vui lòng nhập các giá trị số dương hợp lệ cho R₁, R₂, I và I₃.'
              : 'Please enter valid positive numbers for R₁, R₂, I and I₃.'}
          </span>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {lang === 'vi'
          ? 'Đơn vị: điện trở Ω (ôm), hiệu điện thế V (vôn), cường độ dòng điện A (ampe). Độ dày mũi tên tỉ lệ với cường độ dòng điện.'
          : 'Units: resistance in Ω (ohms), voltage in V (volts), current in A (amperes). Arrow thickness scales with current magnitude.'}
      </p>
    </div>
  );
}
