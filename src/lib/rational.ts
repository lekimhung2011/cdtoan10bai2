export type Lang = 'vi' | 'en';

export interface Q {
  readonly n: bigint;
  readonly d: bigint; // always > 0
}

export const Q_ZERO: Q = { n: 0n, d: 1n };
export const Q_ONE: Q = { n: 1n, d: 1n };
export const Q_NEG_ONE: Q = { n: -1n, d: 1n };

export function bigAbs(a: bigint): bigint {
  return a < 0n ? -a : a;
}

export function gcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function lcm(a: bigint, b: bigint): bigint {
  const x = bigAbs(a);
  const y = bigAbs(b);
  if (x === 0n || y === 0n) return 0n;
  return (x / gcd(x, y)) * y;
}

export function makeQ(n: bigint | number, d: bigint | number = 1n): Q {
  let num = typeof n === 'bigint' ? n : BigInt(Math.trunc(n));
  let den = typeof d === 'bigint' ? d : BigInt(Math.trunc(d));
  if (den === 0n) {
    throw new Error('Division by zero in rational number');
  }
  if (num === 0n) return Q_ZERO;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

export function addQ(a: Q, b: Q): Q {
  if (a.n === 0n) return b;
  if (b.n === 0n) return a;
  return makeQ(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function subQ(a: Q, b: Q): Q {
  if (b.n === 0n) return a;
  if (a.n === 0n) return negQ(b);
  return makeQ(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function mulQ(a: Q, b: Q): Q {
  if (a.n === 0n || b.n === 0n) return Q_ZERO;
  return makeQ(a.n * b.n, a.d * b.d);
}

export function divQ(a: Q, b: Q): Q {
  if (b.n === 0n) throw new Error('Division by zero');
  if (a.n === 0n) return Q_ZERO;
  return makeQ(a.n * b.d, a.d * b.n);
}

export function negQ(a: Q): Q {
  return a.n === 0n ? Q_ZERO : { n: -a.n, d: a.d };
}

export function absQ(a: Q): Q {
  return a.n < 0n ? { n: -a.n, d: a.d } : a;
}

export function eqQ(a: Q, b: Q): boolean {
  return a.n === b.n && a.d === b.d;
}

export function isZeroQ(a: Q): boolean {
  return a.n === 0n;
}

export function isOneQ(a: Q): boolean {
  return a.n === 1n && a.d === 1n;
}

export function isNegOneQ(a: Q): boolean {
  return a.n === -1n && a.d === 1n;
}

export function isIntQ(a: Q): boolean {
  return a.d === 1n;
}

export function isPosQ(a: Q): boolean {
  return a.n > 0n;
}

export function isNegQ(a: Q): boolean {
  return a.n < 0n;
}

export function toNumberQ(a: Q): number {
  return Number(a.n) / Number(a.d);
}

function parseDecimalStr(raw: string): Q | null {
  const s = raw.trim();
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
  const neg = s.startsWith('-');
  const clean = s.replace(/^[+-]/, '');
  const parts = clean.split('.');
  if (parts.length === 1) {
    const val = BigInt(parts[0]);
    return makeQ(neg ? -val : val, 1n);
  }
  const intPart = parts[0];
  const fracPart = parts[1];
  const scale = 10n ** BigInt(fracPart.length);
  const val = BigInt(intPart + fracPart);
  return makeQ(neg ? -val : val, scale);
}

/**
 * Parses integer, decimal (dot or comma), or fraction a/b (also supports Unicode minus −).
 * Returns null if empty or invalid.
 */
export function parseRational(raw: string | number): Q | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    if (Number.isInteger(raw)) return makeQ(BigInt(raw), 1n);
    return parseDecimalStr(raw.toString());
  }
  let s = raw.trim();
  if (!s) return null;
  s = s.replace(/[\u2212\u2013\u2014]/g, '-').replace(/\s+/g, '');
  // Allow Vietnamese comma decimal
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return null;
    const p = parseDecimalStr(parts[0].replace(',', '.'));
    const q = parseDecimalStr(parts[1].replace(',', '.'));
    if (!p || !q || isZeroQ(q)) return null;
    return divQ(p, q);
  }
  return parseDecimalStr(s.replace(',', '.'));
}

export function formatQPlain(a: Q, lang: Lang = 'vi'): string {
  if (a.d === 1n) return a.n.toString();
  return `${a.n.toString()}/${a.d.toString()}`;
}

export function formatQTex(a: Q, lang: Lang = 'vi'): string {
  if (a.d === 1n) {
    const s = a.n.toString();
    return s;
  }
  const neg = a.n < 0n;
  const absN = bigAbs(a.n).toString();
  const dStr = a.d.toString();
  return (neg ? '-' : '') + `\\dfrac{${absN}}{${dStr}}`;
}

export function formatQDecimal(a: Q, digits = 2, lang: Lang = 'vi'): string {
  if (a.d === 1n) return a.n.toString();
  const val = toNumberQ(a);
  const s = val.toFixed(digits).replace(/\.?0+$/, '');
  return lang === 'vi' ? s.replace('.', ',') : s;
}

export function formatQWithApprox(a: Q, lang: Lang = 'vi', digits = 2): string {
  if (a.d === 1n) return a.n.toString();
  const frac = `${a.n}/${a.d}`;
  const dec = formatQDecimal(a, digits, lang);
  return `${frac} ≈ ${dec}`;
}

export function formatQAbsTexForCoeff(a: Q, lang: Lang = 'vi'): string {
  const abs = absQ(a);
  if (abs.d === 1n) return abs.n.toString();
  // Try clean decimal if denominator only has factors 2 and 5 and small
  let tempD = abs.d;
  let twos = 0;
  let fives = 0;
  while (tempD % 2n === 0n) {
    tempD /= 2n;
    twos++;
  }
  while (tempD % 5n === 0n) {
    tempD /= 5n;
    fives++;
  }
  if (tempD === 1n && Math.max(twos, fives) <= 3) {
    const dec = formatQDecimal(abs, 3, lang);
    return lang === 'vi' ? dec.replace(',', '{,}') : dec;
  }
  return `\\dfrac{${abs.n}}{${abs.d}}`;
}

export function formatQSignedParenTex(a: Q, lang: Lang = 'vi'): string {
  const t = formatQTex(a, lang);
  if (isNegQ(a) || a.d !== 1n) return `(${t})`;
  return t;
}

export function formatQDecimalInput(a: Q, lang: Lang = 'vi'): string {
  if (a.d === 1n) return a.n.toString();
  // Check terminating decimal
  let tempD = a.d;
  let twos = 0;
  let fives = 0;
  while (tempD % 2n === 0n) {
    tempD /= 2n;
    twos++;
  }
  while (tempD % 5n === 0n) {
    tempD /= 5n;
    fives++;
  }
  if (tempD === 1n && Math.max(twos, fives) <= 4) {
    const dec = toNumberQ(a).toFixed(Math.max(twos, fives));
    return lang === 'vi' ? dec.replace('.', ',') : dec;
  }
  return `${a.n}/${a.d}`;
}

export function isCloseToRational(input: string, target: Q, tol = 0.01): boolean {
  const parsed = parseRational(input);
  if (!parsed) return false;
  if (eqQ(parsed, target)) return true;
  // Exact match check for fractions; allow tolerance for decimals
  if (input.includes('/')) return eqQ(parsed, target);
  return Math.abs(toNumberQ(parsed) - toNumberQ(target)) <= tol + 1e-12;
}
