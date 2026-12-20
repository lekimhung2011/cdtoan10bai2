import { useState, useMemo } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';
import { QUIZ, UI_STRINGS, Lv } from '../../data/lessonData';
import { Lang, parseRational, toNumberQ } from '../../lib/rational';
import { RichText } from '../RichText';
import { ReadAlongBar } from '../SpeechControls';

interface PracticeTabProps {
  lang: Lang;
}

const LETTERS = ['A', 'B', 'C', 'D'];

function lvLabel(lv: Lv, lang: Lang): string {
  return UI_STRINGS[`lv_${lv}`][lang];
}

function tfScore(correctCount: number): number {
  if (correctCount === 4) return 1;
  if (correctCount === 3) return 0.5;
  if (correctCount === 2) return 0.25;
  if (correctCount === 1) return 0.1;
  return 0;
}

function checkShortAnswer(input: string, expected: string, accepted: string[]): boolean {
  const clean = input
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[\u2212\u2013\u2014]/g, '-');
  if (!clean) return false;
  if (accepted.some((a) => a.trim().replace(/\s+/g, '').replace(/,/g, '.') === clean)) {
    return true;
  }
  const uQ = parseRational(clean);
  const eQ = parseRational(expected);
  if (uQ && eQ) {
    return Math.abs(toNumberQ(uQ) - toNumberQ(eQ)) <= 0.01 + 1e-12;
  }
  return false;
}

export function PracticeTab({ lang }: PracticeTabProps) {
  const [instantMode, setInstantMode] = useState(false);

  // Part I state
  const [mcqPicked, setMcqPicked] = useState<Record<string, number>>({});
  const [mcqGraded, setMcqGraded] = useState(false);

  // Part II state: tfAnswers[qId][stmtIdx] = true | false
  const [tfPicked, setTfPicked] = useState<Record<string, Record<number, boolean>>>({});
  const [tfGraded, setTfGraded] = useState(false);

  // Part III state
  const [saInput, setSaInput] = useState<Record<string, string>>({});
  const [saChecked, setSaChecked] = useState<Record<string, boolean>>({});

  // Shuffle order seed (can reset on retry)
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const mcqShuffled = useMemo(() => {
    // Deterministic permutation per seed so UI stays stable during selection
    return QUIZ.multipleChoice.map((q, qi) => {
      const order = [0, 1, 2, 3];
      if (shuffleSeed > 0) {
        for (let i = 3; i > 0; i--) {
          const j = (qi * 7 + shuffleSeed * 13 + i * 3) % (i + 1);
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      return {
        ...q,
        displayOptions: order.map((origIdx) => ({ origIdx, text: q.options[origIdx] })),
      };
    });
  }, [shuffleSeed]);

  // Score calculation
  const p1Max = QUIZ.multipleChoice.length * 0.25;
  const p1Earned = QUIZ.multipleChoice.reduce(
    (sum, q) => sum + (mcqPicked[q.id] === q.correctIndex ? 0.25 : 0),
    0
  );

  const p2Max = QUIZ.trueFalse.length * 1;
  const p2Earned = QUIZ.trueFalse.reduce((sum, q) => {
    const picked = tfPicked[q.id] ?? {};
    const okCount = q.statements.filter((st, idx) => picked[idx] === st.isTrue).length;
    return sum + tfScore(okCount);
  }, 0);

  const p3Max = QUIZ.shortAnswer.length * 0.5;
  const p3Earned = QUIZ.shortAnswer.reduce(
    (sum, q) => sum + (checkShortAnswer(saInput[q.id] ?? '', q.answer, q.acceptedAnswers) ? 0.5 : 0),
    0
  );

  const totalMax = p1Max + p2Max + p3Max; // 1.5 + 2 + 2 = 5.5
  const totalEarned = p1Earned + p2Earned + p3Earned;
  const score10 = totalMax > 0 ? (totalEarned / totalMax) * 10 : 0;

  const fmtNum = (n: number, digits = 2) => {
    const s = n.toFixed(digits).replace(/\.?0+$/, '');
    return lang === 'vi' ? s.replace('.', ',') : s;
  };

  const resetAll = () => {
    setMcqPicked({});
    setMcqGraded(false);
    setTfPicked({});
    setTfGraded(false);
    setSaInput({});
    setSaChecked({});
    setShuffleSeed((s) => s + 1);
  };

  return (
    <div className="space-y-6">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={instantMode}
            onChange={(e) => setInstantMode(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <span>
            {lang === 'vi'
              ? 'Báo đúng/sai ngay khi chọn (Phần I)'
              : 'Show instant feedback on select (Part I)'}
          </span>
        </label>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'vi' ? 'Làm lại toàn bộ' : 'Reset all'}
        </button>
      </div>

      {/* PART I: Multiple Choice */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{UI_STRINGS.part1[lang]}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'vi' ? '6 câu · 0,25 điểm/câu' : '6 items · 0.25 pt each'}
          </span>
        </div>

        <div className="space-y-5">
          {mcqShuffled.map((q, qIdx) => {
            const picked = mcqPicked[q.id];
            const showResult = mcqGraded || (instantMode && picked !== undefined);
            const isCorrect = picked === q.correctIndex;

            return (
              <div key={q.id} className="space-y-3 pb-5 border-b last:border-b-0 border-slate-100 dark:border-slate-800 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Q${qIdx + 1}`}
                  </span>
                  <span>·</span>
                  <span>{lvLabel(q.lv, lang)}</span>
                </div>
                <div className="text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.question[lang]} />
                </div>
                {lang === 'en' && (
                  <ReadAlongBar lang={lang} problemText={q.question.en} solutionText={showResult ? q.explanation.en : undefined} compact />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.displayOptions.map((opt, optPos) => {
                    const selected = picked === opt.origIdx;
                    const isRightOpt = opt.origIdx === q.correctIndex;
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800';
                    if (showResult) {
                      if (isRightOpt) {
                        cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                      } else if (selected && !isRightOpt) {
                        cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                      }
                    } else if (selected) {
                      cls = 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100';
                    }

                    return (
                      <button
                        key={opt.origIdx}
                        type="button"
                        onClick={() => setMcqPicked((prev) => ({ ...prev, [q.id]: opt.origIdx }))}
                        className={`flex min-h-[44px] items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${cls}`}
                      >
                        <span className="font-bold shrink-0">{LETTERS[optPos]}.</span>
                        <span className="min-w-0 flex-1">
                          <RichText inline text={opt.text[lang]} />
                        </span>
                        {showResult && isRightOpt && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                        {showResult && selected && !isRightOpt && <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>

                {showResult && (
                  <div
                    className={`rounded-lg border p-3 text-sm ${
                      isCorrect
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                        : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                    }`}
                  >
                    <span className="font-bold mr-1.5">
                      {isCorrect ? `✓ ${UI_STRINGS.correct[lang]}` : `✗ ${UI_STRINGS.wrong[lang]}`}
                    </span>
                    <RichText inline text={q.explanation[lang]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMcqGraded(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{UI_STRINGS.submit[lang]} ({UI_STRINGS.part1[lang]})</span>
        </button>
      </section>

      {/* PART II: True / False */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{UI_STRINGS.part2[lang]}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? '1 ý: 0,1 · 2 ý: 0,25 · 3 ý: 0,5 · 4 ý: 1 điểm' : '1: 0.1 · 2: 0.25 · 3: 0.5 · 4: 1 pt'}
          </span>
        </div>

        <div className="space-y-6">
          {QUIZ.trueFalse.map((q, qIdx) => {
            const picked = tfPicked[q.id] ?? {};
            const okCount = q.statements.filter((st, idx) => picked[idx] === st.isTrue).length;
            const pts = tfScore(okCount);

            return (
              <div key={q.id} className="space-y-3 pb-5 border-b last:border-b-0 border-slate-100 dark:border-slate-800 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Q${qIdx + 1}`}
                  </span>
                  <span>·</span>
                  <span>{lvLabel(q.lv, lang)}</span>
                </div>
                <div className="text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.stem[lang]} />
                </div>
                {lang === 'en' && <ReadAlongBar lang={lang} problemText={q.stem.en} compact />}

                <div className="space-y-2.5">
                  {q.statements.map((st, sIdx) => {
                    const userVal = picked[sIdx];
                    const ok = userVal === st.isTrue;
                    const label = String.fromCharCode(97 + sIdx);

                    return (
                      <div
                        key={sIdx}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="text-sm text-slate-800 dark:text-slate-100 flex-1">
                            <span className="font-bold mr-1.5">{label})</span>
                            <RichText inline text={st.text[lang]} />
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {[true, false].map((val) => {
                              const selected = userVal === val;
                              let btnCls = 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200';
                              if (selected) {
                                btnCls = val
                                  ? 'border-sky-600 bg-sky-600 text-white'
                                  : 'border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900';
                              }
                              return (
                                <button
                                  key={String(val)}
                                  type="button"
                                  onClick={() =>
                                    setTfPicked((prev) => ({
                                      ...prev,
                                      [q.id]: { ...(prev[q.id] ?? {}), [sIdx]: val },
                                    }))
                                  }
                                  className={`min-h-[40px] min-w-[70px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${btnCls}`}
                                >
                                  {val ? UI_STRINGS.true_[lang] : UI_STRINGS.false_[lang]}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {tfGraded && (
                          <div
                            className={`rounded-md px-3 py-2 text-xs ${
                              ok
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            <span className="font-bold mr-1.5">
                              {ok ? '✓' : '✗'} ({st.isTrue ? UI_STRINGS.true_[lang] : UI_STRINGS.false_[lang]})
                            </span>
                            <RichText inline text={st.explanation[lang]} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {tfGraded && (
                  <div className="text-sm font-semibold text-sky-800 dark:text-sky-300 tabular-nums">
                    {lang === 'vi'
                      ? `Bạn đúng ${okCount}/4 ý → ${fmtNum(pts)} điểm`
                      : `You got ${okCount}/4 right → ${fmtNum(pts)} pt`}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setTfGraded(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{UI_STRINGS.submit[lang]} ({UI_STRINGS.part2[lang]})</span>
        </button>
      </section>

      {/* PART III: Short Answer */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{UI_STRINGS.part3[lang]}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {lang === 'vi' ? '4 câu · 0,5 điểm/câu' : '4 items · 0.5 pt each'}
          </span>
        </div>

        <div className="space-y-5">
          {QUIZ.shortAnswer.map((q, qIdx) => {
            const val = saInput[q.id] ?? '';
            const checked = Boolean(saChecked[q.id]);
            const ok = checkShortAnswer(val, q.answer, q.acceptedAnswers);

            return (
              <div key={q.id} className="space-y-3 pb-5 border-b last:border-b-0 border-slate-100 dark:border-slate-800 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Q${qIdx + 1}`}
                  </span>
                  <span>·</span>
                  <span>{lvLabel(q.lv, lang)}</span>
                </div>
                <div className="text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.question[lang]} />
                </div>
                {lang === 'en' && (
                  <ReadAlongBar lang={lang} problemText={q.question.en} solutionText={checked ? q.explanation.en : undefined} compact />
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => setSaInput((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={UI_STRINGS.yourAnswer[lang]}
                    className="w-44 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono-num text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setSaChecked((prev) => ({ ...prev, [q.id]: true }))}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
                  >
                    {lang === 'vi' ? 'Kiểm tra' : 'Check'}
                  </button>
                  {checked && (
                    <button
                      type="button"
                      onClick={() => {
                        setSaInput((prev) => ({ ...prev, [q.id]: '' }));
                        setSaChecked((prev) => ({ ...prev, [q.id]: false }));
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {UI_STRINGS.retry[lang]}
                    </button>
                  )}
                </div>

                {checked && (
                  <div
                    className={`rounded-lg border p-3 text-sm space-y-1 ${
                      ok
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                        : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                    }`}
                  >
                    <div className="font-bold">
                      {ok
                        ? `✓ ${UI_STRINGS.correct[lang]} (${q.answer})`
                        : `✗ ${UI_STRINGS.wrong[lang]} — ${lang === 'vi' ? 'Đáp số đúng:' : 'Correct answer:'} ${q.answer}`}
                    </div>
                    <RichText text={q.explanation[lang]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Scoreboard */}
      <section className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-sky-600 dark:text-sky-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'vi' ? 'Tổng kết điểm luyện tập' : 'Practice score summary'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {lang === 'vi'
                  ? `Điểm đạt được: ${fmtNum(totalEarned)} / ${fmtNum(totalMax)}`
                  : `Raw points: ${fmtNum(totalEarned)} / ${fmtNum(totalMax)}`}
              </p>
            </div>
          </div>
          <div className="text-3xl font-bold text-sky-700 dark:text-sky-300 tabular-nums">
            {fmtNum(score10, 2)}<span className="text-base font-semibold text-slate-500">/10</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm tabular-nums">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần I (ABCD)' : 'Part I (MCQ)'}</div>
            <div className="font-bold text-slate-900 dark:text-slate-100">{fmtNum(p1Earned)} / {fmtNum(p1Max)}</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần II (Đúng/Sai)' : 'Part II (T/F)'}</div>
            <div className="font-bold text-slate-900 dark:text-slate-100">{fmtNum(p2Earned)} / {fmtNum(p2Max)}</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần III (Trả lời ngắn)' : 'Part III (Short)'}</div>
            <div className="font-bold text-slate-900 dark:text-slate-100">{fmtNum(p3Earned)} / {fmtNum(p3Max)}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-600 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-900/40 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          {lang === 'vi' ? 'Làm lại toàn bộ' : 'Try all again'}
        </button>
      </section>
    </div>
  );
}
