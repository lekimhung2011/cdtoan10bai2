import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  FlaskConical,
  Library,
  ClipboardCheck,
  MessageSquareText,
  Bookmark,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import { LESSON_META, UI_STRINGS } from './data/lessonData';
import { Lang } from './lib/rational';
import { runLatexToSpeechTests } from './lib/latexToSpeech';
import { stopSpeaking } from './lib/speech';
import { FormulaDrawer } from './components/FormulaDrawer';
import { GlossaryModal } from './components/GlossaryModal';
import { TheoryTab, CanvasJumpTarget } from './components/tabs/TheoryTab';
import { SolverLabTab } from './components/tabs/SolverLabTab';
import { TextbookTab } from './components/tabs/TextbookTab';
import { PracticeTab } from './components/tabs/PracticeTab';
import { TutorTab } from './components/tabs/TutorTab';

type TabId = 'tab1' | 'tab2' | 'tab3' | 'tab4' | 'tab5';

const LANG_KEY = 'toan10_cd1_b2_lang';
const THEME_KEY = 'toan10_cd1_b2_theme';
const SCALE_KEY = 'toan10_cd1_b2_scale';

const TABS: { id: TabId; icon: typeof BookOpen }[] = [
  { id: 'tab1', icon: BookOpen },
  { id: 'tab2', icon: FlaskConical },
  { id: 'tab3', icon: Library },
  { id: 'tab4', icon: ClipboardCheck },
  { id: 'tab5', icon: MessageSquareText },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });

  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SCALE_KEY));
      return Number.isFinite(saved) && saved >= 0.85 && saved <= 1.3 ? saved : 1;
    } catch {
      return 1;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('tab1');
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<{ text: string; nonce: number } | null>(null);
  const [canvasJump, setCanvasJump] = useState<CanvasJumpTarget | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    if (lang === 'vi') {
      stopSpeaking();
      setGlossaryOpen(false);
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    document.documentElement.style.setProperty('--app-scale', String(fontScale));
    try {
      localStorage.setItem(SCALE_KEY, String(fontScale));
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    runLatexToSpeechTests();
  }, []);

  const handleAskTutor = useCallback((promptText: string) => {
    setPendingTutorPrompt({ text: promptText, nonce: Date.now() });
    setActiveTab('tab5');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToCanvas = useCallback((target: Omit<CanvasJumpTarget, 'nonce'>) => {
    setActiveTab('tab1');
    setCanvasJump({ ...target, nonce: Date.now() });
  }, []);

  const toggleLang = () => setLang((prev) => (prev === 'vi' ? 'en' : 'vi'));
  const decFont = () => setFontScale((s) => Math.max(0.85, Math.round((s - 0.1) * 100) / 100));
  const incFont = () => setFontScale((s) => Math.min(1.25, Math.round((s + 0.1) * 100) / 100));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Fixed Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {LESSON_META.title[lang]}
            </h1>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Glossary (English mode only) */}
            {lang === 'en' && (
              <button
                type="button"
                onClick={() => setGlossaryOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 px-2.5 sm:px-3 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>Glossary</span>
              </button>
            )}

            {/* Key formulas drawer button */}
            <button
              type="button"
              onClick={() => setFormulaOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 sm:px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={UI_STRINGS.formulaSheet[lang]}
            >
              <Bookmark className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden md:inline">{UI_STRINGS.formulaSheet[lang]}</span>
            </button>

            {/* Font size A- / A+ */}
            <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={decFont}
                className="min-h-[36px] px-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Decrease font size"
              >
                A−
              </button>
              <button
                type="button"
                onClick={incFont}
                className="min-h-[36px] px-2 text-xs font-bold text-slate-700 dark:text-slate-200 border-l border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Increase font size"
              >
                A+
              </button>
            </div>

            {/* VI | EN Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Vietnamese and English"
            >
              <span className={lang === 'vi' ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}>VI</span>
              <span className="mx-1 text-slate-300 dark:text-slate-600">|</span>
              <span className={lang === 'en' ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}>EN</span>
            </button>

            {/* Light / Dark */}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
              aria-label="Toggle light and dark theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop / Tablet Tab Bar */}
        <nav
          className="hidden sm:block border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900"
          aria-label="Main tabs"
        >
          <div className="mx-auto max-w-6xl px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{UI_STRINGS[t.id][lang]}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-5 pb-24 sm:pb-10">
        {activeTab === 'tab1' && <TheoryTab lang={lang} jumpTarget={canvasJump} />}
        {activeTab === 'tab2' && <SolverLabTab lang={lang} />}
        {activeTab === 'tab3' && (
          <TextbookTab
            lang={lang}
            onAskTutor={handleAskTutor}
            onJumpToCanvas={handleJumpToCanvas}
          />
        )}
        {activeTab === 'tab4' && <PracticeTab lang={lang} />}
        {activeTab === 'tab5' && <TutorTab lang={lang} pendingPrompt={pendingTutorPrompt} />}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden sm:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4">
        <div className="mx-auto max-w-6xl px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{LESSON_META.book[lang]}</span>
          <span>{LESSON_META.chapter[lang]}</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate max-w-full">{UI_STRINGS[t.id][lang]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Drawers / Modals */}
      <FormulaDrawer open={formulaOpen} onClose={() => setFormulaOpen(false)} lang={lang} />
      <GlossaryModal open={glossaryOpen && lang === 'en'} onClose={() => setGlossaryOpen(false)} />
    </div>
  );
}
