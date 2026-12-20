import React, { useMemo } from 'react';
import katex from 'katex';

export function normalizeTex(tex: string): string {
  return tex.replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
}

interface MathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export function Math({ tex, display = false, className = '' }: MathProps) {
  const result = useMemo<{ ok: true; html: string } | { ok: false; raw: string }>(() => {
    const cleaned = normalizeTex(tex.trim());
    try {
      const html = katex.renderToString(cleaned, {
        displayMode: display,
        throwOnError: true,
        strict: false,
      });
      return { ok: true, html };
    } catch {
      return { ok: false, raw: cleaned };
    }
  }, [tex, display]);

  if (!result.ok) {
    return (
      <code className={`text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1 rounded text-[0.92em] ${className}`}>
        {result.raw}
      </code>
    );
  }

  if (display) {
    return (
      <div
        className={`katex-block-wrap ${className}`}
        dangerouslySetInnerHTML={{ __html: result.html }}
      />
    );
  }

  // Inline math MUST stay plain inline span (no overflow, no inline-block, no align-middle)
  return (
    <span
      className={`katex-inline-wrap ${className}`}
      dangerouslySetInnerHTML={{ __html: result.html }}
    />
  );
}

type Token =
  | { type: 'text'; value: string }
  | { type: 'inline'; tex: string }
  | { type: 'block'; tex: string };

/** Splits a single line/segment into text, inline $...$, and block $$...$$ tokens. Respects \$. */
function tokenizeSegment(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let buf = '';

  const flushText = () => {
    if (buf) {
      tokens.push({ type: 'text', value: buf });
      buf = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      buf += '$';
      i += 2;
      continue;
    }

    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        tokens.push({ type: 'block', tex: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    if (input[i] === '$') {
      let j = i + 1;
      let found = -1;
      while (j < input.length) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (input[j] === '$') {
          found = j;
          break;
        }
        j++;
      }
      if (found !== -1) {
        flushText();
        tokens.push({ type: 'inline', tex: input.slice(i + 1, found) });
        i = found + 1;
        continue;
      }
    }

    buf += input[i];
    i++;
  }

  flushText();
  return tokens;
}

function renderInlineTokens(tokens: Token[], keyPrefix: string) {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.type === 'text') return <React.Fragment key={key}>{tok.value}</React.Fragment>;
    if (tok.type === 'inline') return <Math key={key} tex={tok.tex} display={false} />;
    return <Math key={key} tex={tok.tex} display={true} />;
  });
}

interface ParsedBlock {
  kind: 'paragraph' | 'table';
  lines: string[];
}

export function splitRichBlocks(text: string): ParsedBlock[] {
  // Handle $$...$$ blocks that might span multiple lines cleanly
  const normalized = text.replace(/\r\n/g, '\n');
  const rawLines = normalized.split('\n');
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i];
    if (line.trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('|')) {
        tableLines.push(rawLines[i].trim());
        i++;
      }
      blocks.push({ kind: 'table', lines: tableLines });
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    // Keep multiline $$...$$ together if opened on this line
    let combined = line;
    const openCount = (combined.match(/\$\$/g) ?? []).length;
    if (openCount % 2 === 1) {
      while (i + 1 < rawLines.length) {
        i++;
        combined += '\n' + rawLines[i];
        if ((combined.match(/\$\$/g) ?? []).length % 2 === 0) break;
      }
    }

    blocks.push({ kind: 'paragraph', lines: [combined] });
    i++;
  }

  return blocks;
}

function TableBlock({ lines }: { lines: string[] }) {
  const rows = lines
    .map((ln) =>
      ln
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim())
    )
    .filter((cells) => !cells.every((c) => /^[-:\s]+$/.test(c)));

  if (rows.length === 0) return null;
  const header = rows[0];
  const body = rows.slice(1);

  return (
    <div className="my-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="min-w-full border-collapse text-sm tabular-nums">
        <thead className="bg-slate-100 dark:bg-slate-800/80">
          <tr>
            {header.map((cell, cIdx) => (
              <th
                key={cIdx}
                className="border-b border-slate-200 dark:border-slate-700 px-3 py-2 text-left font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
              >
                {renderInlineTokens(tokenizeSegment(cell), `th-${cIdx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="border-b last:border-b-0 border-slate-200 dark:border-slate-800 odd:bg-white even:bg-slate-50/70 dark:odd:bg-slate-900 dark:even:bg-slate-900/50"
            >
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3 py-2 text-slate-700 dark:text-slate-200 leading-[1.65]">
                  {renderInlineTokens(tokenizeSegment(cell), `td-${rIdx}-${cIdx}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface RichTextProps {
  text: string;
  className?: string;
  /** Render inline without paragraph margins */
  inline?: boolean;
  /** Highlight specific line index (for TTS read-along) */
  activeLineIndex?: number;
}

export function RichText({ text, className = '', inline = false, activeLineIndex }: RichTextProps) {
  const blocks = useMemo(() => (inline ? [] : splitRichBlocks(text)), [text, inline]);
  const inlineTokens = useMemo(() => (inline ? tokenizeSegment(text) : []), [text, inline]);

  if (inline) {
    return (
      <span className={`leading-[1.7] ${className}`}>
        {renderInlineTokens(inlineTokens, 'inl')}
      </span>
    );
  }

  return (
    <div className={`space-y-2 leading-[1.7] ${className}`}>
      {blocks.map((block, bIdx) => {
        const isHighlighted = activeLineIndex !== undefined && activeLineIndex === bIdx;
        if (block.kind === 'table') {
          return (
            <div key={bIdx} className={isHighlighted ? 'rounded-md bg-sky-50 dark:bg-sky-950/40 px-1' : ''}>
              <TableBlock lines={block.lines} />
            </div>
          );
        }
        const tokens = tokenizeSegment(block.lines[0]);
        const hasBlockMath = tokens.some((t) => t.type === 'block');
        if (hasBlockMath) {
          return (
            <div
              key={bIdx}
              className={`rounded-md transition-colors ${isHighlighted ? 'bg-sky-50 dark:bg-sky-950/40 px-2 py-1' : ''}`}
            >
              {renderInlineTokens(tokens, `b-${bIdx}`)}
            </div>
          );
        }
        return (
          <p
            key={bIdx}
            className={`leading-[1.7] rounded-md transition-colors ${isHighlighted ? 'bg-sky-50 dark:bg-sky-950/40 px-2 py-1' : ''}`}
          >
            {renderInlineTokens(tokens, `p-${bIdx}`)}
          </p>
        );
      })}
    </div>
  );
}
