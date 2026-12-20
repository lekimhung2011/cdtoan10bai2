/**
 * Converts common plain-text math expressions (e.g., x^2, sqrt(x), x>=2)
 * into LaTeX inside $...$ when the student hasn't wrapped them in $.
 */
export function convertPlainMathToLatex(text: string): string {
  // Preserve already-delimited $...$ and $$...$$ blocks
  const parts: string[] = [];
  const regex = /(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(transformPlainSegment(text.slice(lastIndex, match.index)));
    }
    parts.push(match[0]);
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(transformPlainSegment(text.slice(lastIndex)));
  }
  return parts.join('');
}

function transformPlainSegment(seg: string): string {
  let s = seg;
  s = s.replace(/sqrt\(([^)]+)\)/gi, (_m, inner: string) => `$\\sqrt{${inner}}$`);
  s = s.replace(/\b([xyzI])(\d)\b/g, (_m, v: string, d: string) =>
    v === 'I' ? `$I_${d}$` : `${v}${d}`
  );
  s = s.replace(/\b([a-zA-Z])\^(\d+)\b/g, (_m, v: string, p: string) => `$${v}^{${p}}$`);
  s = s.replace(/([a-zA-Z0-9])\s*>=\s*(-?\d+)/g, (_m, a: string, b: string) => `$${a} \\ge ${b}$`);
  s = s.replace(/([a-zA-Z0-9])\s*<=\s*(-?\d+)/g, (_m, a: string, b: string) => `$${a} \\le ${b}$`);
  s = s.replace(/([a-zA-Z0-9])\s*!=\s*(-?\d+)/g, (_m, a: string, b: string) => `$${a} \\ne ${b}$`);
  return s;
}

export const MATH_TOOLBAR_ITEMS: { label: string; insert: string; title: string }[] = [
  { label: 'a/b', insert: '\\dfrac{}{}', title: 'Fraction' },
  { label: '√', insert: '\\sqrt{}', title: 'Square root' },
  { label: 'xⁿ', insert: '^{}', title: 'Power' },
  { label: 'xₙ', insert: '_{}', title: 'Subscript' },
  { label: 'x²', insert: 'x^2', title: 'x squared' },
  { label: 'x₁', insert: 'x_1', title: 'x sub 1' },
  { label: '≥', insert: '\\ge ', title: 'Greater or equal' },
  { label: '≤', insert: '\\le ', title: 'Less or equal' },
  { label: '≠', insert: '\\ne ', title: 'Not equal' },
  { label: '∈', insert: '\\in ', title: 'In' },
  { label: '∉', insert: '\\notin ', title: 'Not in' },
  { label: 'ℝ', insert: '\\mathbb{R}', title: 'Real numbers' },
  { label: '\\', insert: '\\setminus ', title: 'Set minus' },
  { label: '∞', insert: '\\infty', title: 'Infinity' },
  { label: '[a;b]', insert: '[a; b]', title: 'Closed interval' },
  { label: '(a;b)', insert: '(a; b)', title: 'Open interval' },
  { label: '∀', insert: '\\forall ', title: 'For all' },
  { label: '⇒', insert: '\\Rightarrow ', title: 'Implies' },
  { label: '⇔', insert: '\\iff ', title: 'If and only if' },
  { label: '∪', insert: '\\cup ', title: 'Union' },
  { label: '∩', insert: '\\cap ', title: 'Intersection' },
  { label: 'f(x)', insert: 'f(x)', title: 'Function' },
  { label: '( )', insert: '()', title: 'Parentheses' },
  { label: '{ }', insert: '\\{\\}', title: 'Braces' },
];
