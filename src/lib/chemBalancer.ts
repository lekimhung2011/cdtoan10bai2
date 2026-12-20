import { Q, makeQ, formatQTex, isOneQ, isZeroQ, absQ, gcd, bigAbs } from './rational';
import { solveNullspace, scaleToSmallestPositiveInts } from './linearSystem';

export interface ParsedCompound {
  raw: string;
  atoms: Record<string, number>;
  tex: string;
}

export interface BalanceResult {
  ok: boolean;
  errorKind?: 'parse' | 'no_solution' | 'multiple' | 'non_positive';
  errorMsg?: { vi: string; en: string };
  lhs: ParsedCompound[];
  rhs: ParsedCompound[];
  elements: string[];
  vars: string[];
  matrix: Q[][];
  coeffs?: number[];
  elementEquations?: { element: string; text: string; tex: string }[];
  systemTex?: string;
  parametricTex?: { vi: string; en: string };
  balancedTex?: string;
  balancedPlain?: string;
  atomCheck?: { element: string; leftCount: number; rightCount: number; ok: boolean }[];
}

const DEFAULT_VARS = ['x', 'y', 'z', 't', 'u', 'v', 'w'];

/** Converts a chemical formula like C6H12O6 or Ca(OH)2 to LaTeX \mathrm{...} with subscripts. */
export function compoundToTex(formula: string): string {
  const clean = formula.trim();
  const withSub = clean.replace(/(\d+)/g, '_{$1}');
  return `\\mathrm{${withSub}}`;
}

/**
 * Parses a chemical formula supporting nested parentheses e.g. Ca(OH)2, Al2(SO4)3.
 */
export function parseFormula(rawFormula: string): Record<string, number> | null {
  const s = rawFormula.trim().replace(/\s+/g, '');
  if (!s) return null;
  // Optional leading stoichiometric number ignored for element composition
  const formula = s.replace(/^\d+/, '');
  if (!formula) return null;

  const stack: Record<string, number>[] = [{}];
  let i = 0;

  while (i < formula.length) {
    const ch = formula[i];
    if (ch === '(' || ch === '[') {
      stack.push({});
      i++;
    } else if (ch === ')' || ch === ']') {
      if (stack.length <= 1) return null;
      i++;
      let numStr = '';
      while (i < formula.length && /\d/.test(formula[i])) {
        numStr += formula[i];
        i++;
      }
      const mult = numStr ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(mult) || mult <= 0) return null;
      const group = stack.pop()!;
      const top = stack[stack.length - 1];
      for (const [el, count] of Object.entries(group)) {
        top[el] = (top[el] ?? 0) + count * mult;
      }
    } else if (/[A-Z]/.test(ch)) {
      let el = ch;
      i++;
      while (i < formula.length && /[a-z]/.test(formula[i])) {
        el += formula[i];
        i++;
      }
      let numStr = '';
      while (i < formula.length && /\d/.test(formula[i])) {
        numStr += formula[i];
        i++;
      }
      const count = numStr ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(count) || count <= 0) return null;
      const top = stack[stack.length - 1];
      top[el] = (top[el] ?? 0) + count;
    } else {
      return null;
    }
  }

  if (stack.length !== 1) return null;
  const result = stack[0];
  if (Object.keys(result).length === 0) return null;
  return result;
}

function buildSideTerm(terms: { count: number; varName: string }[]): string {
  if (terms.length === 0) return '0';
  return terms
    .map((t, idx) => {
      const coeff = t.count === 1 ? '' : String(t.count);
      return (idx === 0 ? '' : ' + ') + coeff + t.varName;
    })
    .join('');
}

export function balanceChemicalEquation(input: string): BalanceResult {
  const normalized = input
    .trim()
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\xrightarrow\{[^}]*\}/g, '->')
    .replace(/\\to/g, '->')
    .replace(/⇒|=>|→/g, '->')
    .replace(/\u2013|\u2014/g, '-');

  const sides = normalized.split('->');
  if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim()) {
    return {
      ok: false,
      errorKind: 'parse',
      errorMsg: {
        vi: 'Vui lòng nhập phương trình dạng "A + B -> C + D" (dùng ->, => hoặc →).',
        en: 'Please enter an equation in the form "A + B -> C + D" (using ->, => or →).',
      },
      lhs: [],
      rhs: [],
      elements: [],
      vars: [],
      matrix: [],
    };
  }

  const parseSide = (sideStr: string): ParsedCompound[] | null => {
    const parts = sideStr
      .split('+')
      .map((p) => p.trim().replace(/^\d+/, '').trim())
      .filter(Boolean);
    if (parts.length === 0) return null;
    const out: ParsedCompound[] = [];
    for (const part of parts) {
      const atoms = parseFormula(part);
      if (!atoms) return null;
      out.push({ raw: part, atoms, tex: compoundToTex(part) });
    }
    return out;
  };

  const lhs = parseSide(sides[0]);
  const rhs = parseSide(sides[1]);
  if (!lhs || !rhs) {
    return {
      ok: false,
      errorKind: 'parse',
      errorMsg: {
        vi: 'Không nhận diện được công thức hoá học. Hãy viết ví dụ: H2 + O2 -> H2O hoặc Ca(OH)2.',
        en: 'Could not parse a chemical formula. Try e.g. H2 + O2 -> H2O or Ca(OH)2.',
      },
      lhs: [],
      rhs: [],
      elements: [],
      vars: [],
      matrix: [],
    };
  }

  const allCompounds = [...lhs, ...rhs];
  const nComp = allCompounds.length;
  const vars = allCompounds.map((_, i) => DEFAULT_VARS[i] ?? `x_${i + 1}`);

  // Collect elements in order of first appearance
  const elements: string[] = [];
  for (const c of allCompounds) {
    for (const el of Object.keys(c.atoms)) {
      if (!elements.includes(el)) elements.push(el);
    }
  }

  // Build element x compound matrix (LHS positive, RHS negative)
  const matrix: Q[][] = elements.map((el) =>
    allCompounds.map((comp, idx) => {
      const count = comp.atoms[el] ?? 0;
      const signed = idx < lhs.length ? count : -count;
      return makeQ(signed, 1);
    })
  );

  // Build readable element equations
  const elementEquations = elements.map((el) => {
    const leftTerms: { count: number; varName: string }[] = [];
    const rightTerms: { count: number; varName: string }[] = [];
    lhs.forEach((c, i) => {
      if (c.atoms[el]) leftTerms.push({ count: c.atoms[el], varName: vars[i] });
    });
    rhs.forEach((c, i) => {
      if (c.atoms[el]) rightTerms.push({ count: c.atoms[el], varName: vars[lhs.length + i] });
    });
    const eqStr = `${buildSideTerm(leftTerms)} = ${buildSideTerm(rightTerms)}`;
    return {
      element: el,
      text: `${el}: ${eqStr}`,
      tex: eqStr,
    };
  });

  const systemTex =
    '\\left\\{\\begin{array}{l} ' + elementEquations.map((e) => e.tex).join(' \\\\ ') + ' \\end{array}\\right.';

  const { basis, freeCols } = solveNullspace(matrix);

  if (basis.length === 0) {
    return {
      ok: false,
      errorKind: 'no_solution',
      errorMsg: {
        vi: 'Không cân bằng được phương trình này (hệ chỉ có nghiệm tầm thường bằng 0). Hãy kiểm tra lại công thức các chất.',
        en: 'This equation cannot be balanced (the system only has the zero solution). Please check the chemical formulas.',
      },
      lhs,
      rhs,
      elements,
      vars,
      matrix,
      elementEquations,
      systemTex,
    };
  }

  if (basis.length > 1) {
    return {
      ok: false,
      errorKind: 'multiple',
      errorMsg: {
        vi: 'Có nhiều cách cân bằng độc lập (không gian nghiệm có nhiều hơn 1 chiều).',
        en: 'There are multiple independent ways to balance this equation (nullspace dimension > 1).',
      },
      lhs,
      rhs,
      elements,
      vars,
      matrix,
      elementEquations,
      systemTex,
    };
  }

  const freeVar = vars[freeCols[0]];
  const vec = basis[0];
  const intBig = scaleToSmallestPositiveInts(vec);

  // Build parametric expression relative to free variable
  const paramPartsVi: string[] = [];
  const paramPartsEn: string[] = [];
  for (let i = 0; i < nComp; i++) {
    if (i === freeCols[0]) continue;
    const v = vec[i];
    if (isZeroQ(v)) {
      paramPartsVi.push(`${vars[i]} = 0`);
      paramPartsEn.push(`${vars[i]} = 0`);
    } else {
      const magVi = isOneQ(absQ(v)) ? '' : formatQTex(v, 'vi');
      const magEn = isOneQ(absQ(v)) ? '' : formatQTex(v, 'en');
      paramPartsVi.push(`${vars[i]} = ${magVi}${freeVar}`);
      paramPartsEn.push(`${vars[i]} = ${magEn}${freeVar}`);
    }
  }
  const parametricTex = {
    vi: paramPartsVi.join(',\\quad '),
    en: paramPartsEn.join(',\\quad '),
  };

  if (!intBig) {
    return {
      ok: false,
      errorKind: 'non_positive',
      errorMsg: {
        vi: 'Không tìm được bộ hệ số nguyên dương cân bằng được phương trình này.',
        en: 'Could not find positive integer coefficients to balance this equation.',
      },
      lhs,
      rhs,
      elements,
      vars,
      matrix,
      elementEquations,
      systemTex,
      parametricTex,
    };
  }

  const coeffs = intBig.map((b) => Number(b));
  const formatComp = (c: ParsedCompound, k: number) => (k === 1 ? '' : String(k)) + c.raw;
  const formatCompTex = (c: ParsedCompound, k: number) =>
    (k === 1 ? '' : String(k)) + c.tex.replace(/^\\mathrm\{(.*)\}$/, '$1');

  const lhsPlain = lhs.map((c, i) => formatComp(c, coeffs[i])).join(' + ');
  const rhsPlain = rhs.map((c, i) => formatComp(c, coeffs[lhs.length + i])).join(' + ');
  const lhsTex = lhs.map((c, i) => formatCompTex(c, coeffs[i])).join(' + ');
  const rhsTex = rhs.map((c, i) => formatCompTex(c, coeffs[lhs.length + i])).join(' + ');

  const balancedPlain = `${lhsPlain} → ${rhsPlain}`;
  const balancedTex = `\\mathrm{${lhsTex} \\to ${rhsTex}}`;

  const atomCheck = elements.map((el) => {
    let leftCount = 0;
    let rightCount = 0;
    lhs.forEach((c, i) => {
      leftCount += (c.atoms[el] ?? 0) * coeffs[i];
    });
    rhs.forEach((c, i) => {
      rightCount += (c.atoms[el] ?? 0) * coeffs[lhs.length + i];
    });
    return { element: el, leftCount, rightCount, ok: leftCount === rightCount };
  });

  return {
    ok: true,
    lhs,
    rhs,
    elements,
    vars,
    matrix,
    coeffs,
    elementEquations,
    systemTex,
    parametricTex,
    balancedTex,
    balancedPlain,
    atomCheck,
  };
}

export function checkUserBalanceCoeffs(
  balanced: BalanceResult,
  userCoeffs: number[]
): { ok: boolean; atomBalanced: boolean; isMinimal: boolean; reason?: { vi: string; en: string } } {
  if (!balanced.ok || !balanced.coeffs) {
    return { ok: false, atomBalanced: false, isMinimal: false };
  }
  const n = balanced.lhs.length + balanced.rhs.length;
  if (userCoeffs.length !== n) return { ok: false, atomBalanced: false, isMinimal: false };
  if (userCoeffs.some((c) => !Number.isInteger(c) || c <= 0)) {
    return {
      ok: false,
      atomBalanced: false,
      isMinimal: false,
      reason: {
        vi: 'Mọi hệ số phải là số nguyên dương.',
        en: 'Every coefficient must be a positive integer.',
      },
    };
  }
  let atomBalanced = true;
  for (const el of balanced.elements) {
    let lc = 0;
    let rc = 0;
    balanced.lhs.forEach((c, i) => {
      lc += (c.atoms[el] ?? 0) * userCoeffs[i];
    });
    balanced.rhs.forEach((c, i) => {
      rc += (c.atoms[el] ?? 0) * userCoeffs[balanced.lhs.length + i];
    });
    if (lc !== rc) {
      atomBalanced = false;
      break;
    }
  }
  if (!atomBalanced) {
    return {
      ok: false,
      atomBalanced: false,
      isMinimal: false,
      reason: {
        vi: 'Số nguyên tử ở hai vế chưa bằng nhau.',
        en: 'The atom counts on both sides are not equal yet.',
      },
    };
  }
  let g = bigAbs(BigInt(userCoeffs[0]));
  for (let i = 1; i < userCoeffs.length; i++) {
    g = gcd(g, BigInt(userCoeffs[i]));
  }
  const isMinimal = g === 1n;
  if (!isMinimal) {
    return {
      ok: false,
      atomBalanced: true,
      isMinimal: false,
      reason: {
        vi: `Cân bằng đúng nguyên tử nhưng chưa nhỏ nhất (có thể chia tất cả cho ${g.toString()}).`,
        en: `Atoms are balanced, but coefficients are not minimal (divide all by ${g.toString()}).`,
      },
    };
  }
  return { ok: true, atomBalanced: true, isMinimal: true };
}
