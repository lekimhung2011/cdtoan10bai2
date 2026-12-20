import { useState, useMemo, useEffect } from 'react';
import { X, Search, Volume2, ChevronDown, ChevronUp } from 'lucide-react';
import { GLOSSARY, FORMULA_READING, UI_STRINGS, GlossaryEntry } from '../data/lessonData';
import { stripDiacritics, isTtsSupported, speakText, SpeechRate } from '../lib/speech';
import { SpeakCheckButtons } from './SpeechControls';
import { Math } from './RichText';

interface GlossaryModalProps {
  open: boolean;
  onClose: () => void;
}

const CATS: { id: 'all' | GlossaryEntry['cat']; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'core', label: 'Setting up systems' },
  { id: 'bio', label: 'Biology' },
  { id: 'chem', label: 'Chemistry' },
  { id: 'phys', label: 'Physics' },
  { id: 'econ', label: 'Economics' },
];

const QUICK_PHRASES: { en: string; vi: string; ipa: string; viRead: string }[] = [
  { en: 'Let x, y, z be the unknowns.', vi: 'Gọi x, y, z là các ẩn.', ipa: '/lɛt ɛks, waɪ, zi bi ði ʌnˈnoʊnz/', viRead: 'lét éc, oai, zi bi đi ần-nôn-z' },
  { en: 'Write one equation for each element.', vi: 'Viết một phương trình cho mỗi nguyên tố.', ipa: '/raɪt wʌn ɪˈkweɪʒən fɔr itʃ ˈɛləmənt/', viRead: 'rai-t oăn i-quê-giần pho ích e-lờ-mần-t' },
  { en: 'Set the supply equal to the demand.', vi: 'Cho lượng cung bằng lượng cầu.', ipa: '/sɛt ðə səˈplaɪ ˈikwəl tu ðə dɪˈmænd/', viRead: 'xét đờ xờ-plai i-quồ tu đờ đi-mán-đ' },
  { en: 'Choose the smallest positive integer solution.', vi: 'Chọn nghiệm nguyên dương nhỏ nhất.', ipa: '/tʃuz ðə ˈsmɔləst ˈpɑzətɪv ˈɪntɪdʒər səˈluʃən/', viRead: 'chu-z đờ xmo-lịt-xt pa-zờ-tịv in-tì-giơ xờ-lu-sần' },
  { en: 'The system has a unique solution.', vi: 'Hệ có nghiệm duy nhất.', ipa: '/ðə ˈsɪstəm hæz ə juˈnik səˈluʃən/', viRead: 'đờ xít-xờ-tầm héc ờ iu-ních xờ-lu-sần' },
  { en: 'Check the solution in the original problem.', vi: 'Kiểm tra nghiệm trong đề bài gốc.', ipa: '/tʃɛk ðə səˈluʃən ɪn ði əˈrɪdʒənəl ˈprɑbləm/', viRead: 'chéc đờ xờ-lu-sần in đi ờ-rí-giơ-nồ pra-bờ-lầm' },
  { en: 'Hence, the prices are ...', vi: 'Vậy, các mức giá là ...', ipa: '/hɛns, ðə ˈpraɪsəz ɑr/', viRead: 'hen-x, đờ prai-xịt a' },
];

export function GlossaryModal({ open, onClose }: GlossaryModalProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'all' | GlossaryEntry['cat']>('all');
  const [section, setSection] = useState<'vocab' | 'formulas' | 'phrases'>('vocab');
  const [rate, setRate] = useState<SpeechRate>(0.8);
  const [expandedEx, setExpandedEx] = useState<Record<string, boolean>>({});
  const [ipaFontOk, setIpaFontOk] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts
        .load('16px "Noto Sans"', 'ˈfʌŋkʃən')
        .then(() => {
          const ok = document.fonts.check('16px "Noto Sans"', 'ˈfʌŋkʃən');
          setIpaFontOk(ok);
        })
        .catch(() => setIpaFontOk(false));
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = stripDiacritics(query.trim());
    return GLOSSARY.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false;
      if (!q) return true;
      return (
        stripDiacritics(item.term).includes(q) ||
        stripDiacritics(item.vi).includes(q) ||
        stripDiacritics(item.viRead).includes(q)
      );
    });
  }, [query, cat]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {UI_STRINGS.glossary.en}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {GLOSSARY.length} terms · Vertical cards with audio & pronunciation check
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
            {([0.8, 1] as SpeechRate[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`px-2.5 py-1 text-xs rounded-md tabular-nums cursor-pointer ${
                  rate === r
                    ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {r === 0.8 ? 'Slow 0.8×' : 'Normal 1×'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close glossary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Section switch */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 sm:px-6 flex flex-col gap-2">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'vocab', label: `Vocabulary (${GLOSSARY.length})` },
            { id: 'formulas', label: `Reading formulas aloud (${FORMULA_READING.length})` },
            { id: 'phrases', label: `Quick phrases (${QUICK_PHRASES.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as typeof section)}
              className={`min-h-[40px] px-3 py-1.5 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                section === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {section === 'vocab' && (
          <div className="space-y-2 pb-1">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search English or Vietnamese (accent-insensitive)..."
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {CATS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    cat === c.id
                      ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Scrollable VERTICAL CARD LIST (NO table, NO horizontal scroll at 360px) */}
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-4">
          {!ipaFontOk && (
            <p className="text-xs text-amber-700 dark:text-amber-300 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2">
              Không tải được font phiên âm — hiển thị cách đọc bồi thay thế.
            </p>
          )}

          {section === 'vocab' && (
            <>
              {filtered.length === 0 && (
                <div className="text-center py-10 text-sm text-slate-500">
                  No matching terms found.
                </div>
              )}
              {filtered.map((item) => {
                const showEx = Boolean(expandedEx[item.term]);
                return (
                  <article
                    key={item.term}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                  >
                    {/* 1. English term */}
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_term.en}
                      </div>
                      <div className="text-xl font-bold text-slate-900 dark:text-slate-100 break-words">
                        {item.term}
                      </div>
                    </div>

                    {/* 2. IPA */}
                    {ipaFontOk && (
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {UI_STRINGS.g_ipa.en}
                        </div>
                        <div lang="en" className="ipa text-slate-800 dark:text-slate-200">
                          {item.ipa}
                        </div>
                      </div>
                    )}

                    {/* 3. Sounds like (Vietnamese) */}
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_read.en}
                      </div>
                      <div className="italic text-sm text-slate-600 dark:text-slate-300">
                        {item.viRead}
                      </div>
                    </div>

                    {/* 4. Vietnamese meaning */}
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_vi.en}
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.vi}
                      </div>
                    </div>

                    {/* 5 & 6. Listen + Read to check */}
                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                        {UI_STRINGS.g_listen.en} / {UI_STRINGS.g_check.en}
                      </div>
                      <SpeakCheckButtons
                        textToSay={item.term}
                        rate={rate}
                        fullWidthOnMobile
                        listenLabel={UI_STRINGS.g_listen.en}
                        checkLabel={UI_STRINGS.g_check.en}
                      />
                    </div>

                    {/* Example toggle */}
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEx((prev) => ({ ...prev, [item.term]: !prev[item.term] }))
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <span>{UI_STRINGS.g_example.en}</span>
                        {showEx ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      {showEx && (
                        <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1.5 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-slate-800 dark:text-slate-100">{item.example}</p>
                            {isTtsSupported() && (
                              <button
                                type="button"
                                onClick={() => speakText(item.example, rate)}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 cursor-pointer"
                                aria-label="Listen to example"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.exampleVi}</p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </>
          )}

          {section === 'formulas' &&
            FORMULA_READING.map((item, idx) => (
              <article
                key={idx}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="text-slate-900 dark:text-slate-100">
                  <Math tex={item.tex} display={item.tex.length > 35} />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">How to read in English</div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.say}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Vietnamese hint</div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">{item.vi}</div>
                </div>
                <SpeakCheckButtons
                  textToSay={item.say}
                  rate={rate}
                  fullWidthOnMobile
                  listenLabel={UI_STRINGS.g_listen.en}
                  checkLabel={UI_STRINGS.g_check.en}
                />
              </article>
            ))}

          {section === 'phrases' &&
            QUICK_PHRASES.map((p, idx) => (
              <article
                key={idx}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
              >
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{p.en}</div>
                {ipaFontOk && (
                  <div lang="en" className="ipa text-slate-700 dark:text-slate-300 text-sm">
                    {p.ipa}
                  </div>
                )}
                <div className="italic text-xs text-slate-500 dark:text-slate-400">{p.viRead}</div>
                <div className="text-sm text-slate-700 dark:text-slate-200">{p.vi}</div>
                <SpeakCheckButtons
                  textToSay={p.en}
                  rate={rate}
                  fullWidthOnMobile
                  listenLabel={UI_STRINGS.g_listen.en}
                  checkLabel={UI_STRINGS.g_check.en}
                />
              </article>
            ))}
        </div>
      </div>
    </div>
  );
}
