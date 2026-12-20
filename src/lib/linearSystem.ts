import {
  Q,
  Q_ZERO,
  Q_ONE,
  Lang,
  addQ,
  subQ,
  mulQ,
  divQ,
  negQ,
  absQ,
  isZeroQ,
  isOneQ,
  isNegOneQ,
  isNegQ,
  isIntQ,
  eqQ,
  makeQ,
  parseRational,
  formatQTex,
  formatQAbsTexForCoeff,
  formatQDecimal,
  lcm,
  gcd,
  bigAbs,
} from './rational';

export interface GaussStep {
  desc: { vi: string; en: string };
  matrix: Q[][];
  changedRows: number[];
  pivotRow?: number;
}

export interface ParametricExpr {
  constTerm: Q;
  coeff: Q; // coefficient of freeVar
}

export interface SolveResult {
  kind: 'unique' | 'none' | 'infinite';
  solution?: Q[]; // length 3 when unique
  freeVar?: string; // e.g. 'z' or 'y'
  freeVarIndex?: number;
  parametric?: ParametricExpr[]; // length 3 when infinite (1 free var)
  parametricTwo?: { freeVars: string[]; exprs: { constTerm: Q; coeffs: Record<string, Q> }[] }; // 2 free vars
  parametricTex?: { vi: string; en: string };
  solutionSetTex?: { vi: string; en: string };
  steps: GaussStep[];
  backSub: { vi: string; en: string }[];
  rankA: number;
  rankAb: number;
  vars: string[];
  original: Q[][];
}

export function cloneMatrix(m: Q[][]): Q[][] {
  return m.map((row) => [...row]);
}

export function fromRawMatrix(rows: (number | string)[][]): Q[][] {
  return rows.map((row) => row.map((cell) => parseRational(cell) ?? Q_ZERO));
}

/**
 * Port of lessonData.ts sysTex using exact rational values.
 * Zero coeff -> blank cell; +-1 -> omit 1; VI decimal uses {,}, EN uses .
 */
export function sysTexQ(rows: Q[][], lang: Lang, vars: string[] = ['x', 'y', 'z']): string {
  const body = rows.map((row) => {
    const cells: string[] = [];
    let first = true;
    for (let j = 0; j < 3; j++) {
      const v = row[j] ?? Q_ZERO;
      let cell = '';
      if (!isZeroQ(v)) {
        const isUnit = isOneQ(absQ(v));
        const aStr = formatQAbsTexForCoeff(v, lang);
        const term = (isUnit ? '' : aStr) + (vars[j] ?? `x_${j + 1}`);
        const neg = isNegQ(v);
        cell = first ? (neg ? '-' : '') + term : '{}' + (neg ? '-' : '+') + term;
        first = false;
      }
      cells.push((j > 0 ? '\\mkern-6mu ' : '') + cell);
    }
    if (first) cells[0] = '0';
    const d = row[3] ?? Q_ZERO;
    cells.push('\\mkern-6mu =');
    const absD = absQ(d);
    const dStr = formatQAbsTexForCoeff(absD, lang);
    cells.push((isNegQ(d) ? '-' : '') + dStr);
    return cells.join(' & ');
  });
  return '\\left\\{\\begin{array}{rrrcr} ' + body.join(' \\\\ ') + ' \\end{array}\\right.';
}

/** Formats a linear combination const + c*freeVar in LaTeX */
function formatLinearTermTex(c: Q, varName: string, lang: Lang): string {
  if (isZeroQ(c)) return '';
  const neg = isNegQ(c);
  const absC = absQ(c);
  const mag = isOneQ(absC) ? '' : formatQTex(absC, lang);
  return (neg ? '-' : '') + mag + varName;
}

function formatAffTex(constTerm: Q, coeff: Q, freeVar: string, lang: Lang): string {
  const hasC = !isZeroQ(constTerm);
  const hasV = !isZeroQ(coeff);
  if (!hasC && !hasV) return '0';
  if (hasC && !hasV) return formatQTex(constTerm, lang);
  if (!hasC && hasV) return formatLinearTermTex(coeff, freeVar, lang);
  const cStr = formatQTex(constTerm, lang);
  const neg = isNegQ(coeff);
  const absC = absQ(coeff);
  const mag = isOneQ(absC) ? '' : formatQTex(absC, lang);
  return `${cStr} ${neg ? '-' : '+'} ${mag}${freeVar}`;
}

export function solveSystem(rawMatrix: Q[][], vars: string[] = ['x', 'y', 'z']): SolveResult {
  const m = cloneMatrix(rawMatrix.map((row) => [row[0], row[1], row[2], row[3]]));
  const steps: GaussStep[] = [];
  const rows = 3;
  const cols = 3;

  steps.push({
    desc: { vi: 'Hệ phương trình ban đầu', en: 'Initial system of equations' },
    matrix: cloneMatrix(m),
    changedRows: [],
  });

  let r = 0;
  const pivotCols: number[] = [];

  for (let c = 0; c < cols && r < rows; c++) {
    // Find best pivot row: prefer ±1, then integer, then any nonzero
    let pivotRow = -1;
    let bestScore = -1;
    for (let i = r; i < rows; i++) {
      if (isZeroQ(m[i][c])) continue;
      let score = 1;
      if (isIntQ(m[i][c])) score = 2;
      if (isOneQ(absQ(m[i][c]))) score = 3;
      if (score > bestScore) {
        bestScore = score;
        pivotRow = i;
      }
    }
    if (pivotRow === -1) continue;

    if (pivotRow !== r) {
      const tmp = m[r];
      m[r] = m[pivotRow];
      m[pivotRow] = tmp;
      steps.push({
        desc: {
          vi: `Đổi chỗ phương trình (${r + 1}) và phương trình (${pivotRow + 1})`,
          en: `Swap equation (${r + 1}) and equation (${pivotRow + 1})`,
        },
        matrix: cloneMatrix(m),
        changedRows: [r, pivotRow],
        pivotRow: r,
      });
    }

    const pivotVal = m[r][c];
    for (let i = r + 1; i < rows; i++) {
      if (isZeroQ(m[i][c])) continue;
      const factor = negQ(divQ(m[i][c], pivotVal));
      for (let j = c; j < cols + 1; j++) {
        m[i][j] = addQ(m[i][j], mulQ(factor, m[r][j]));
      }
      const fTexVi = formatQTex(factor, 'vi');
      const fTexEn = formatQTex(factor, 'en');
      steps.push({
        desc: {
          vi: `Nhân phương trình (${r + 1}) với $${fTexVi}$ rồi cộng vào phương trình (${i + 1})`,
          en: `Multiply equation (${r + 1}) by $${fTexEn}$ and add to equation (${i + 1})`,
        },
        matrix: cloneMatrix(m),
        changedRows: [i],
        pivotRow: r,
      });
    }

    pivotCols.push(c);
    r++;
  }

  // Compute ranks
  let rankA = 0;
  let rankAb = 0;
  let inconsistent = false;
  for (let i = 0; i < rows; i++) {
    const allZeroA = isZeroQ(m[i][0]) && isZeroQ(m[i][1]) && isZeroQ(m[i][2]);
    const zeroB = isZeroQ(m[i][3]);
    if (!allZeroA) rankA++;
    if (!allZeroA || !zeroB) rankAb++;
    if (allZeroA && !zeroB) inconsistent = true;
  }

  const backSub: { vi: string; en: string }[] = [];

  if (inconsistent) {
    const badRow = m.findIndex(
      (row) => isZeroQ(row[0]) && isZeroQ(row[1]) && isZeroQ(row[2]) && !isZeroQ(row[3])
    );
    const valVi = formatQTex(m[badRow][3], 'vi');
    const valEn = formatQTex(m[badRow][3], 'en');
    backSub.push({
      vi: `Phương trình (${badRow + 1}) có dạng $0 = ${valVi}$ (vô lí), nên hệ phương trình vô nghiệm.`,
      en: `Equation (${badRow + 1}) has the form $0 = ${valEn}$ (contradiction), so the system has no solution.`,
    });
    return {
      kind: 'none',
      steps,
      backSub,
      rankA,
      rankAb,
      vars,
      original: cloneMatrix(rawMatrix),
    };
  }

  // Unique solution
  if (rankA === 3) {
    const sol: Q[] = [Q_ZERO, Q_ZERO, Q_ZERO];
    for (let i = rows - 1; i >= 0; i--) {
      let rhs = m[i][3];
      const partsVi: string[] = [];
      const partsEn: string[] = [];
      for (let j = i + 1; j < cols; j++) {
        if (!isZeroQ(m[i][j])) {
          rhs = subQ(rhs, mulQ(m[i][j], sol[j]));
          partsVi.push(`${formatQTex(m[i][j], 'vi')} \\cdot ${formatQTex(sol[j], 'vi')}`);
          partsEn.push(`${formatQTex(m[i][j], 'en')} \\cdot ${formatQTex(sol[j], 'en')}`);
        }
      }
      sol[i] = divQ(rhs, m[i][i]);
      const v = vars[i];
      const valVi = formatQTex(sol[i], 'vi');
      const valEn = formatQTex(sol[i], 'en');
      const decVi = isIntQ(sol[i]) ? '' : ` \\approx ${formatQDecimal(sol[i], 2, 'vi').replace(',', '{,}')}`;
      const decEn = isIntQ(sol[i]) ? '' : ` \\approx ${formatQDecimal(sol[i], 2, 'en')}`;
      backSub.push({
        vi: `Từ phương trình (${i + 1}): $${v} = ${valVi}${decVi}$`,
        en: `From equation (${i + 1}): $${v} = ${valEn}${decEn}$`,
      });
    }
    return {
      kind: 'unique',
      solution: sol,
      steps,
      backSub,
      rankA,
      rankAb,
      vars,
      original: cloneMatrix(rawMatrix),
    };
  }

  // Infinite solutions (rankA < 3)
  // Build RREF on m
  const rref = cloneMatrix(m);
  for (let i = 0; i < rankA; i++) {
    const pCol = pivotCols[i];
    const pVal = rref[i][pCol];
    if (!isOneQ(pVal)) {
      for (let j = pCol; j <= cols; j++) {
        rref[i][j] = divQ(rref[i][j], pVal);
      }
    }
    for (let k = 0; k < rankA; k++) {
      if (k === i) continue;
      if (!isZeroQ(rref[k][pCol])) {
        const f = negQ(rref[k][pCol]);
        for (let j = pCol; j <= cols; j++) {
          rref[k][j] = addQ(rref[k][j], mulQ(f, rref[i][j]));
        }
      }
    }
  }

  const freeCols = [0, 1, 2].filter((c) => !pivotCols.includes(c));
  const lastFree = freeCols[freeCols.length - 1];

  if (freeCols.length === 1) {
    const fCol = lastFree;
    const fVar = vars[fCol];
    const parametric: ParametricExpr[] = [
      { constTerm: Q_ZERO, coeff: Q_ZERO },
      { constTerm: Q_ZERO, coeff: Q_ZERO },
      { constTerm: Q_ZERO, coeff: Q_ZERO },
    ];
    parametric[fCol] = { constTerm: Q_ZERO, coeff: Q_ONE };
    for (let i = 0; i < rankA; i++) {
      const pCol = pivotCols[i];
      parametric[pCol] = {
        constTerm: rref[i][3],
        coeff: negQ(rref[i][fCol]),
      };
    }

    const tupleVi = parametric.map((p) => formatAffTex(p.constTerm, p.coeff, fVar, 'vi')).join(';\\ ');
    const tupleEn = parametric.map((p) => formatAffTex(p.constTerm, p.coeff, fVar, 'en')).join(';\\ ');
    const setVi = `S = \\{(${tupleVi}) \\mid ${fVar} \\in \\mathbb{R}\\}`;
    const setEn = `S = \\{(${tupleEn}) \\mid ${fVar} \\in \\mathbb{R}\\}`;

    backSub.push({
      vi: `Hệ có hạng $r(A) = r(\\overline{A}) = ${rankA} < 3$ nên có vô số nghiệm. Chọn $${fVar} \\in \\mathbb{R}$ làm ẩn tự do.`,
      en: `The system has rank $r(A) = r(\\overline{A}) = ${rankA} < 3$, so it has infinitely many solutions. Choose $${fVar} \\in \\mathbb{R}$ as the free variable.`,
    });
    backSub.push({
      vi: `Tập nghiệm: $${setVi}$`,
      en: `Solution set: $${setEn}$`,
    });

    return {
      kind: 'infinite',
      freeVar: fVar,
      freeVarIndex: fCol,
      parametric,
      solutionSetTex: { vi: setVi, en: setEn },
      steps,
      backSub,
      rankA,
      rankAb,
      vars,
      original: cloneMatrix(rawMatrix),
    };
  }

  // Two or three free variables (rankA = 0 or 1)
  if (rankA === 0) {
    const setVi = `S = \\mathbb{R}^3`;
    const setEn = `S = \\mathbb{R}^3`;
    backSub.push({
      vi: 'Cả ba phương trình đều là $0 = 0$ nên mọi bộ số thực $(x; y; z) \\in \\mathbb{R}^3$ đều là nghiệm.',
      en: 'All three equations are $0 = 0$, so every triple $(x; y; z) \\in \\mathbb{R}^3$ is a solution.',
    });
    return {
      kind: 'infinite',
      solutionSetTex: { vi: setVi, en: setEn },
      steps,
      backSub,
      rankA,
      rankAb,
      vars,
      original: cloneMatrix(rawMatrix),
    };
  }

  // rankA === 1
  const pCol = pivotCols[0];
  const fVars = freeCols.map((c) => vars[c]);
  const exprs = [0, 1, 2].map((col) => {
    if (col !== pCol) {
      return { constTerm: Q_ZERO, coeffs: { [vars[col]]: Q_ONE } as Record<string, Q> };
    }
    const coeffs: Record<string, Q> = {};
    for (const fc of freeCols) {
      coeffs[vars[fc]] = negQ(rref[0][fc]);
    }
    return { constTerm: rref[0][3], coeffs };
  });

  const buildTuple = (lang: Lang) =>
    exprs
      .map((ex, idx) => {
        if (idx !== pCol) return vars[idx];
        const parts: string[] = [];
        if (!isZeroQ(ex.constTerm)) parts.push(formatQTex(ex.constTerm, lang));
        for (const fv of fVars) {
          const cf = ex.coeffs[fv];
          if (!cf || isZeroQ(cf)) continue;
          const neg = isNegQ(cf);
          const mag = isOneQ(absQ(cf)) ? '' : formatQTex(absQ(cf), lang);
          if (parts.length === 0) parts.push(`${neg ? '-' : ''}${mag}${fv}`);
          else parts.push(`${neg ? '-' : '+'} ${mag}${fv}`);
        }
        return parts.length ? parts.join(' ') : '0';
      })
      .join(';\\ ');

  const setVi = `S = \\{(${buildTuple('vi')}) \\mid ${fVars.join(', ')}\\in \\mathbb{R}\\}`;
  const setEn = `S = \\{(${buildTuple('en')}) \\mid ${fVars.join(', ')}\\in \\mathbb{R}\\}`;

  backSub.push({
    vi: `Hệ có hạng $r(A) = r(\\overline{A}) = 1 < 3$, có hai ẩn tự do $${fVars.join(', ')}$.`,
    en: `The system has rank $r(A) = r(\\overline{A}) = 1 < 3$, with two free variables $${fVars.join(', ')}$.`,
  });
  backSub.push({
    vi: `Tập nghiệm: $${setVi}$`,
    en: `Solution set: $${setEn}$`,
  });

  return {
    kind: 'infinite',
    parametricTwo: { freeVars: fVars, exprs },
    solutionSetTex: { vi: setVi, en: setEn },
    steps,
    backSub,
    rankA,
    rankAb,
    vars,
    original: cloneMatrix(rawMatrix),
  };
}

export interface VerifyRowResult {
  lhs: Q;
  rhs: Q;
  ok: boolean;
}

export function verifySolution(matrix: Q[][], vals: Q[]): VerifyRowResult[] {
  return matrix.map((row) => {
    let lhs = Q_ZERO;
    for (let j = 0; j < 3; j++) {
      lhs = addQ(lhs, mulQ(row[j], vals[j]));
    }
    const rhs = row[3];
    return { lhs, rhs, ok: eqQ(lhs, rhs) };
  });
}

/**
 * General exact Gauss-Jordan RREF nullspace solver for homogeneous systems A*v = 0.
 * Used for chemical equation balancing with arbitrary numbers of elements & substances.
 */
export function solveNullspace(matrix: Q[][]): { basis: Q[][]; rref: Q[][]; pivotCols: number[]; freeCols: number[] } {
  const numRows = matrix.length;
  const numCols = numRows > 0 ? matrix[0].length : 0;
  const m = cloneMatrix(matrix);
  const pivotCols: number[] = [];
  let r = 0;

  for (let c = 0; c < numCols && r < numRows; c++) {
    let pivotRow = -1;
    for (let i = r; i < numRows; i++) {
      if (!isZeroQ(m[i][c])) {
        pivotRow = i;
        break;
      }
    }
    if (pivotRow === -1) continue;

    if (pivotRow !== r) {
      const tmp = m[r];
      m[r] = m[pivotRow];
      m[pivotRow] = tmp;
    }

    const pVal = m[r][c];
    for (let j = c; j < numCols; j++) {
      m[r][j] = divQ(m[r][j], pVal);
    }
    for (let i = 0; i < numRows; i++) {
      if (i === r || isZeroQ(m[i][c])) continue;
      const factor = negQ(m[i][c]);
      for (let j = c; j < numCols; j++) {
        m[i][j] = addQ(m[i][j], mulQ(factor, m[r][j]));
      }
    }
    pivotCols.push(c);
    r++;
  }

  const freeCols: number[] = [];
  for (let c = 0; c < numCols; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }

  const basis: Q[][] = freeCols.map((fCol) => {
    const vec = Array.from({ length: numCols }, () => Q_ZERO);
    vec[fCol] = Q_ONE;
    for (let i = 0; i < pivotCols.length; i++) {
      const pCol = pivotCols[i];
      vec[pCol] = negQ(m[i][fCol]);
    }
    return vec;
  });

  return { basis, rref: m, pivotCols, freeCols };
}

/** Scales a rational vector to smallest positive integers if possible (all same sign and nonzero). */
export function scaleToSmallestPositiveInts(vec: Q[]): bigint[] | null {
  if (vec.length === 0) return null;
  let commonD = 1n;
  for (const v of vec) {
    commonD = lcm(commonD, v.d);
  }
  let ints = vec.map((v) => v.n * (commonD / v.d));
  // Ensure same sign
  const allPos = ints.every((x) => x > 0n);
  const allNeg = ints.every((x) => x < 0n);
  if (allNeg) {
    ints = ints.map((x) => -x);
  } else if (!allPos) {
    return null;
  }
  let g = bigAbs(ints[0]);
  for (let i = 1; i < ints.length; i++) {
    g = gcd(g, ints[i]);
  }
  if (g === 0n) return null;
  return ints.map((x) => x / g);
}
