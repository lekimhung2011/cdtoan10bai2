const DIGIT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const SMALL_NUM_WORDS: Record<number, string> = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten',
  11: 'eleven',
  12: 'twelve',
  13: 'thirteen',
  14: 'fourteen',
  15: 'fifteen',
  16: 'sixteen',
  17: 'seventeen',
  18: 'eighteen',
  19: 'nineteen',
  20: 'twenty',
  30: 'thirty',
  40: 'forty',
  50: 'fifty',
  60: 'sixty',
  70: 'seventy',
  80: 'eighty',
  90: 'ninety',
};

const ORDINAL_DENOM: Record<number, [string, string]> = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['fourth', 'fourths'],
  5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'],
  7: ['seventh', 'sevenths'],
  8: ['eighth', 'eighths'],
  9: ['ninth', 'ninths'],
  10: ['tenth', 'tenths'],
};

function intToWords(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return 'negative ' + intToWords(-n);
  if (SMALL_NUM_WORDS[n] !== undefined) return SMALL_NUM_WORDS[n];
  if (n < 100) {
    const tens = Math.floor(n / 10) * 10;
    const rem = n % 10;
    return `${SMALL_NUM_WORDS[tens]}-${SMALL_NUM_WORDS[rem]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? `${intToWords(h)} hundred` : `${intToWords(h)} hundred ${intToWords(rem)}`;
  }
  if (n < 1_000_000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    return rem === 0 ? `${intToWords(th)} thousand` : `${intToWords(th)} thousand ${intToWords(rem)}`;
  }
  return String(n);
}

function readDecimal(numStr: string): string {
  const neg = numStr.startsWith('-');
  const clean = numStr.replace(/^-/, '');
  const parts = clean.split('.');
  if (parts.length !== 2) {
    const val = Number(clean);
    return (neg ? 'negative ' : '') + (Number.isInteger(val) && Math.abs(val) <= 9999 ? intToWords(val) : clean);
  }
  const intVal = parseInt(parts[0], 10);
  const intWords = Number.isFinite(intVal) ? intToWords(intVal) : parts[0];
  const fracWords = parts[1]
    .split('')
    .map((d) => DIGIT_WORDS[Number(d)] ?? d)
    .join(' ');
  return `${neg ? 'negative ' : ''}${intWords} point ${fracWords}`;
}

function readFraction(numRaw: string, denRaw: string): string {
  const n = numRaw.trim();
  const d = denRaw.trim();
  if (/^-?\d+$/.test(n) && /^\d+$/.test(d)) {
    const nVal = parseInt(n, 10);
    const dVal = parseInt(d, 10);
    if (dVal >= 2 && dVal <= 10 && Math.abs(nVal) <= 100) {
      const [sing, plur] = ORDINAL_DENOM[dVal];
      const word = Math.abs(nVal) === 1 ? sing : plur;
      return `${intToWords(nVal)} ${word}`;
    }
  }
  return `${latexToSpeech(n)} over ${latexToSpeech(d)}`;
}

/** Extracts the content of a LaTeX command with balanced braces, e.g. \mathrm{...}. */
function replaceBalancedCommand(
  input: string,
  command: string,
  replacer: (inner: string) => string
): string {
  const token = `\\${command}{`;
  let out = '';
  let i = 0;
  while (i < input.length) {
    const idx = input.indexOf(token, i);
    if (idx === -1) {
      out += input.slice(i);
      break;
    }
    out += input.slice(i, idx);
    let pos = idx + token.length;
    let depth = 1;
    while (pos < input.length && depth > 0) {
      if (input[pos] === '\\' && pos + 1 < input.length) {
        pos += 2;
        continue;
      }
      if (input[pos] === '{') depth++;
      else if (input[pos] === '}') depth--;
      pos++;
    }
    if (depth === 0) {
      const inner = input.slice(idx + token.length, pos - 1);
      out += replacer(inner);
      i = pos;
    } else {
      // Unbalanced braces: emit token literally and move on
      out += token;
      i = idx + token.length;
    }
  }
  return out;
}

/** Reads a single chemical substance formula (e.g. "6CO_2", "C_6H_{12}O_6", "Ca(OH)_2"). */
function readChemicalFormula(token: string): string {
  const cleaned = token.replace(/[{}]/g, '');
  const parts: string[] = [];
  let i = 0;

  // Leading stoichiometric coefficient
  let leadNum = '';
  while (i < cleaned.length && /\d/.test(cleaned[i])) {
    leadNum += cleaned[i];
    i++;
  }
  if (leadNum) {
    parts.push(intToWords(parseInt(leadNum, 10)));
  }

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (ch === '_' || ch === '^') {
      i++;
      continue;
    }
    if (/[A-Z]/.test(ch)) {
      let el = ch;
      i++;
      while (i < cleaned.length && /[a-z]/.test(cleaned[i])) {
        el += cleaned[i];
        i++;
      }
      parts.push(el.toUpperCase().split('').join(' '));
    } else if (/\d/.test(ch)) {
      let num = '';
      while (i < cleaned.length && /\d/.test(cleaned[i])) {
        num += cleaned[i];
        i++;
      }
      parts.push(intToWords(parseInt(num, 10)));
    } else if (ch === '(') {
      parts.push('open paren');
      i++;
    } else if (ch === ')') {
      parts.push('close paren');
      i++;
    } else {
      i++;
    }
  }
  return parts.join(' ');
}

/** Reads a chemical formula or full reaction equation inside \mathrm{...}. */
function readChemicalChunk(raw: string): string {
  let s = raw.trim();
  // Replace reaction arrows with padded sentinel markers so splitting preserves spacing
  s = s.replace(/\\xrightarrow\{t\^?\{\\circ\}\}|\\xrightarrow\{t\^\\circ\}/g, ' __YIELD_HEAT__ ');
  s = s.replace(/\\xrightarrow\{[^}]*\}/g, ' __YIELD__ ');
  s = s.replace(/\\to(?![a-zA-Z])/g, ' __YIELD__ ');
  s = s.replace(/\+/g, ' __PLUS__ ');

  const tokens = s.split(/\s+/).filter(Boolean);
  const spoken = tokens.map((tok) => {
    if (tok === '__YIELD_HEAT__') return 'yields, with heat,';
    if (tok === '__YIELD__') return 'yields';
    if (tok === '__PLUS__') return 'plus';
    if (/[A-Z]/.test(tok)) return readChemicalFormula(tok);
    return tok;
  });

  return ' ' + spoken.join(' ').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim() + ' ';
}

function readSubscript(sub: string): string {
  const s = sub.trim();
  // Nested subscript like S_1, D_1
  if (/^[A-Za-z]_\{?([0-9A-Za-z]+)\}?$/.test(s)) {
    const m = s.match(/^([A-Za-z])_\{?([0-9A-Za-z]+)\}?$/);
    if (m) return `${m[1]} sub ${readSubscript(m[2])}`;
  }
  if (/^\d+$/.test(s)) {
    const n = parseInt(s, 10);
    if (n <= 99) return intToWords(n);
    return s.split('').map((d) => DIGIT_WORDS[Number(d)]).join(' ');
  }
  // Mixed letter+digit like i1 -> i one
  if (/^[a-zA-Z]\d+$/.test(s)) {
    return `${s[0]} ${intToWords(parseInt(s.slice(1), 10))}`;
  }
  // Two letters like ij -> i j, in -> i n
  if (/^[a-zA-Z]{2}$/.test(s)) {
    return `${s[0]} ${s[1]}`;
  }
  return s;
}

function ordinalLabel(idx: number): string {
  return ['first', 'second', 'third', 'fourth', 'fifth'][idx] ?? `equation ${idx + 1}`;
}

/** Converts binary minus to " minus " and unary minus to " negative " based on preceding context. */
function replaceMinusSigns(input: string): string {
  return input.replace(/-/g, (match, offset: number, str: string) => {
    const before = str.slice(0, offset).trimEnd();
    if (!before) return 'negative ';
    const lastChar = before[before.length - 1];
    // Unary after =, (, [, {, ,, ;, :, +, -, <, >
    if ('=([,{:;+-<>'.includes(lastChar)) {
      return 'negative ';
    }
    // Check if preceded by a spoken operator word
    const lastWordMatch = before.match(/([a-zA-Z]+)$/);
    const lastWord = lastWordMatch ? lastWordMatch[1].toLowerCase() : '';
    if (['equals', 'plus', 'minus', 'times', 'is', 'than', 'and', 'or', 'implies', 'yields', 'to', 'of', 'from'].includes(lastWord)) {
      return 'negative ';
    }
    // Otherwise it's binary subtraction between two terms (e.g. y -2z, x_i - a_{i1}, dot dot dot - a_{in})
    return ' minus ';
  });
}

export function latexToSpeech(texInput: string): string {
  if (!texInput) return '';
  let s = texInput.trim();

  // Strip surrounding $$ or $
  s = s.replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '');

  // Handle \left\{ \begin{array}{...} ... \end{array} \right. and \begin{cases}...\end{cases}
  const arrayMatch = s.match(/\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}/);
  if (arrayMatch) {
    const rawRows = arrayMatch[1]
      .split(/\\\\/)
      .map((row) =>
        row
          .split('&')
          .map((cell) => cell.replace(/\\mkern-6mu/g, '').replace(/\{\}/g, '').trim())
          .filter(Boolean)
          .join(' ')
      )
      .filter((r) => r && !/^\\cdots/.test(r));
    const spoken = rawRows.map((row, i) => `${ordinalLabel(i)} equation, ${latexToSpeech(row)}`);
    const before = s.slice(0, arrayMatch.index ?? 0).replace(/\\left\\\{|\\left\{/g, '').trim();
    const afterIdx = (arrayMatch.index ?? 0) + arrayMatch[0].length;
    const after = s.slice(afterIdx).replace(/\\right\.|\\right\\\}/g, '').trim();
    const prefix = before ? latexToSpeech(before) + ' ' : '';
    const suffix = after ? ' ' + latexToSpeech(after) : '';
    return `${prefix}the system of equations: ${spoken.join('; ')}${suffix}`.replace(/\s+/g, ' ').trim();
  }

  const casesMatch = s.match(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/);
  if (casesMatch) {
    const isPiecewise = /\\text\{if\}|\\text\{khi\}/.test(casesMatch[1]);
    if (isPiecewise) {
      return 'defined piecewise: ' + latexToSpeech(casesMatch[1].replace(/\\\\/g, '; ').replace(/&/g, ' '));
    }
    const rawRows = casesMatch[1].split(/\\\\/).map((r) => r.replace(/&/g, ' ').trim()).filter(Boolean);
    const spoken = rawRows.map((row, i) => `${ordinalLabel(i)} equation, ${latexToSpeech(row)}`);
    return `the system of equations: ${spoken.join('; ')}`;
  }

  // Normalize chemical equations wrapped in \mathrm{...} using balanced brace parsing
  const hasReactionArrow = /\\to(?![a-zA-Z])|\\xrightarrow/.test(s) && /\\mathrm\{/.test(s);
  s = replaceBalancedCommand(s, 'mathrm', (inner) => readChemicalChunk(inner));

  // Calculator keys
  s = s.replace(/\\boxed\{([^}]*)\}/g, (_m, key: string) => {
    const k = key.replace(/\\text\{MODE\}/i, 'mode').replace(/\(-\)/g, 'negative');
    return ` ${k} `;
  });
  s = s.replace(/No-Solution/gi, 'no solution');
  s = s.replace(/Infinite\s*Sol/gi, 'infinite solutions');

  // Known text macros and units
  s = s.replace(/\\text\{m\}\^2/g, 'square meters');
  s = s.replace(/\\text\{m\}\^\{2\}/g, 'square meters');
  s = s.replace(/\\text\{A\}/g, 'amperes');
  s = s.replace(/\\text\{V\}/g, 'volts');
  s = s.replace(/\\text\{MODE\}/gi, 'mode');
  s = s.replace(/\\text\{([^}]*)\}/g, '$1');
  s = s.replace(/\\Omega/g, 'ohms');
  s = s.replace(/\\,/g, '');
  s = s.replace(/\\quad|\\qquad|\\\s+/g, ' ');
  s = s.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')');
  s = s.replace(/\\left\[/g, '[').replace(/\\right\]/g, ']');
  s = s.replace(/\\left\\\{/g, '{').replace(/\\right\\\}/g, '}');
  s = s.replace(/\\left\.|\\right\./g, '');

  // Reaction arrow with heat (in case outside \mathrm)
  s = s.replace(/\\xrightarrow\{t\^?\{\\circ\}\}|\\xrightarrow\{t\^\\circ\}/g, ' yields, with heat, ');
  s = s.replace(/\\xrightarrow\{[^}]*\}/g, ' yields ');

  // Normalize comma decimal in Vietnamese LaTeX like 0{,}03 -> 0.03
  s = s.replace(/(\d)\{,\}(\d)/g, '$1.$2');
  // Thousands separator {,} inside 3\,000 or 3{,}000
  s = s.replace(/(\d)\{,\}(\d{3})(?!\d)/g, '$1$2');

  // Fractions \dfrac{A}{B}, \frac{A}{B}
  let guard = 0;
  while (/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/.test(s) && guard < 10) {
    s = s.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => {
      return ` ${readFraction(a, b)} `;
    });
    guard++;
  }

  // Square roots
  s = s.replace(/\\sqrt\{([^{}]*)\}/g, (_m, inner: string) => ` the square root of ${latexToSpeech(inner)} `);

  // Percent
  s = s.replace(/(\d+(?:\.\d+)?)\s*\\%/g, (_m, n: string) => `${readDecimal(n)} percent`);
  s = s.replace(/\\%/g, ' percent');

  // Set builder notation \{(...)\mid y \in \mathbb{R}\}
  s = s.replace(/\{\(([^)]*;[^)]*;[^)]*)\)\s*\\mid\s*([a-zA-Z])\s*\\in\s*\\mathbb\{R\}\}/g, (_m, triple: string, v: string) => {
    const parts = triple.split(';').map((p) => latexToSpeech(p.trim()));
    return `the set of all triples ${parts.join(', ')}, such that ${v} belongs to the set of real numbers`;
  });

  // Ordered triples (a; b; c)
  s = s.replace(/\(([^()]*;[^()]*;[^()]*)\)/g, (_m, inside: string) => {
    const parts = inside.split(';').map((p) => latexToSpeech(p.trim()));
    return `the ordered triple ${parts.join(', ')}`;
  });

  // Intervals with semicolon
  s = s.replace(/\[([^;\[\]]+);\s*([^;\[\]()]+)\]/g, (_m, a: string, b: string) => `the closed interval from ${a} to ${b}`);
  s = s.replace(/\(([^;()]+);\s*([^;()\[\]]+)\)/g, (_m, a: string, b: string) => `the open interval from ${a} to ${b}`);
  s = s.replace(/\[([^;\[\]()]+);\s*([^;\[\]()]+)\)/g, (_m, a: string, b: string) =>
    b.includes('\\infty')
      ? `the interval from ${a}, included, to ${b}`
      : `the interval from ${a}, included, to ${b}, excluded`
  );
  s = s.replace(/\(([^;\[\]()]+);\s*([^;\[\]()]+)\]/g, (_m, a: string, b: string) =>
    a.includes('-\\infty')
      ? `the interval from ${a} to ${b}, included`
      : `the interval from ${a}, excluded, to ${b}, included`
  );

  // Common math symbols (replace \cdots and \dots BEFORE \cdot)
  s = s.replace(/\\lim\\limits_|\\lim_/g, 'the limit as ');
  s = s.replace(/\\mathbb\{R\}/g, 'the set of real numbers');
  s = s.replace(/\\setminus/g, ' excluding ');
  s = s.replace(/\+\\infty/g, 'plus infinity');
  s = s.replace(/-\\infty/g, 'minus infinity');
  s = s.replace(/\\infty/g, 'infinity');
  s = s.replace(/\\notin/g, ' does not belong to ');
  s = s.replace(/\\in(?![a-zA-Z])/g, ' belongs to ');
  s = s.replace(/\\forall/g, ' for all ');
  s = s.replace(/\\exists/g, ' there exists ');
  s = s.replace(/\\iff/g, ' if and only if ');
  s = s.replace(/\\Rightarrow/g, ' implies ');
  s = s.replace(/\\leftrightarrow/g, ' swap with ');
  s = s.replace(/\\to(?![a-zA-Z])/g, hasReactionArrow ? ' yields ' : ' goes to ');
  s = s.replace(/\\approx/g, ' is approximately ');
  s = s.replace(/\\ne(?![a-zA-Z])/g, ' is not equal to ');
  s = s.replace(/\\le(?![a-zA-Z])/g, ' is less than or equal to ');
  s = s.replace(/\\ge(?![a-zA-Z])/g, ' is greater than or equal to ');
  s = s.replace(/\\cdots|\\dots|\\ldots/g, ' dot dot dot ');
  s = s.replace(/\\cdot(?![a-zA-Z])|\\times(?![a-zA-Z])/g, ' times ');
  s = s.replace(/\\pm/g, ' plus or minus ');
  s = s.replace(/\\mid(?![a-zA-Z])/g, ' such that ');

  // Powers & subscripts
  s = s.replace(/\^2(?![0-9])/g, ' squared');
  s = s.replace(/\^3(?![0-9])/g, ' cubed');
  s = s.replace(/\^\{2\}/g, ' squared');
  s = s.replace(/\^\{3\}/g, ' cubed');
  s = s.replace(/\^\{([^}]+)\}/g, (_m, exp: string) => ` to the power ${exp}`);
  s = s.replace(/\^([a-zA-Z0-9])/g, (_m, exp: string) => ` to the power ${exp}`);

  // Nested subscripts Q_{S_1}
  s = s.replace(/_\{([^{}]*\{[^{}]*\}[^{}]*)\}/g, (_m, sub: string) => ` sub ${readSubscript(sub)} `);
  s = s.replace(/_\{([^{}]+)\}/g, (_m, sub: string) => ` sub ${readSubscript(sub)} `);
  s = s.replace(/_([a-zA-Z0-9])/g, (_m, sub: string) => ` sub ${readSubscript(sub)} `);

  // Function notation f(x), S(x), g(x)
  s = s.replace(/\b([fghSTQ])\(([xyz])\)/g, '$1 of $2');

  // Operators & punctuation (handle minus BEFORE replacing +/=/</> so context is accurate, or preserve words)
  s = s.replace(/✓/g, 'correct');
  s = s.replace(/✗/g, 'incorrect');
  s = s.replace(/•/g, ', ');
  s = replaceMinusSigns(s);
  s = s.replace(/=/g, ' equals ');
  s = s.replace(/</g, ' is less than ');
  s = s.replace(/>/g, ' is greater than ');
  s = s.replace(/\+/g, ' plus ');

  // Decimals (even when immediately followed by a variable letter, e.g. 0.03x -> zero point zero three x)
  s = s.replace(/(\d+\.\d+)([a-zA-Z])?/g, (_m, num: string, letter?: string) => {
    return letter ? `${readDecimal(num)} ${letter}` : readDecimal(num);
  });

  // Separate digits immediately attached to a variable letter (e.g. 2z -> two z, 3z -> three z)
  s = s.replace(/(\d+)([a-zA-Z])/g, (_m, num: string, letter: string) => {
    const val = parseInt(num, 10);
    return `${val <= 9999 ? intToWords(val) : num} ${letter}`;
  });

  // Standalone integers (e.g. 3, 80, 9, 25, 100) -> words for smoother TTS
  s = s.replace(/\b(\d+)\b/g, (num) => {
    const val = parseInt(num, 10);
    return Number.isInteger(val) && val <= 9999 ? intToWords(val) : num;
  });

  // Braces for sets
  s = s.replace(/\\\{([^}]*)\\\}/g, (_m, inner: string) => `the set containing ${inner.replace(/;/g, ' and ')}`);

  // Strip remaining unknown LaTeX commands silently (never say "backslash...")
  s = s.replace(/\\(widehat|hat|vec|overline|triangle|angle|circ|text|mathrm|displaystyle|mkern-6mu)/g, ' ');
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  s = s.replace(/[{}]/g, ' ');
  s = s.replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/\s+;/g, ';').trim();

  // Fix awkward double "negative" spacing if any
  s = s.replace(/negative\s+negative/g, 'negative');
  return s;
}

/** Converts a RichText string (containing prose, $...$, $$...$$, and pipe tables) to spoken English segments. */
export function richTextToSpeechSegments(raw: string): string[] {
  const lines = raw.split('\n');
  const segments: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Markdown pipe table block
    if (line.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const rows = tableLines
        .map((tl) => tl.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
        .filter((cells) => !cells.every((c) => /^[-:]+$/.test(c)));
      if (rows.length >= 2) {
        const headers = rows[0].map((h) => speakInlineMix(h));
        for (let r = 1; r < rows.length; r++) {
          const desc = rows[r]
            .map((cell, idx) => `${headers[idx] ?? `column ${idx + 1}`}: ${speakInlineMix(cell)}`)
            .join(', ');
          segments.push(desc);
        }
      }
      continue;
    }

    segments.push(speakInlineMix(line));
    i++;
  }

  return segments.filter(Boolean);
}

export function speakInlineMix(text: string): string {
  // Replace $$...$$ first, then $...$
  let out = text.replace(/\$\$([\s\S]*?)\$\$/g, (_m, tex: string) => ' ' + latexToSpeech(tex) + ' ');
  out = out.replace(/(?<!\\)\$([^$]+?)(?<!\\)\$/g, (_m, tex: string) => ' ' + latexToSpeech(tex) + ' ');
  out = out.replace(/\\\$/g, 'dollars');
  out = out.replace(/✓/g, 'correct').replace(/✗/g, 'incorrect');
  out = out.replace(/•/g, ', ');
  out = out.replace(/\s+/g, ' ').trim();
  return out;
}

/**
 * 12 verification test cases for latexToSpeech (logs to console only in dev when invoked).
 */
export function runLatexToSpeechTests(): { tex: string; out: string }[] {
  const cases = [
    String.raw`\left\{\begin{array}{rrrcr} x & \mkern-6mu {}+y & \mkern-6mu {}-2z & \mkern-6mu = & 3 \\  & \mkern-6mu -y & \mkern-6mu {}+z & \mkern-6mu = & 80 \\  & \mkern-6mu  & \mkern-6mu 3z & \mkern-6mu = & 9 \end{array}\right.`,
    String.raw`0 = -4`,
    String.raw`\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}`,
    String.raw`\mathrm{2H_2 + O_2 \xrightarrow{t^{\circ}} 2H_2O}`,
    String.raw`Q_{S_1} = Q_{D_1}`,
    String.raw`R_1I_1 + R_2I_2 = U`,
    String.raw`I_1 = \dfrac{4}{3}\ \text{A}`,
    String.raw`25\ \Omega`,
    String.raw`0.03x + 0.04y`,
    String.raw`3\%`,
    String.raw`100\ \text{m}^2`,
    String.raw`x_i - a_{i1}x_1 - \cdots - a_{in}x_n = b_i`,
  ];
  const results = cases.map((tex) => ({ tex, out: latexToSpeech(tex) }));
  if (typeof console !== 'undefined' && import.meta.env?.DEV) {
    console.debug('[latexToSpeech self-test: 12 cases]', results);
  }
  return results;
}
