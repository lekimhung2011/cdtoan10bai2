import { useState, useEffect, useRef } from 'react';
import {
  Send,
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  PanelLeft,
  X,
  Edit3,
  AlertCircle,
  RotateCcw,
  Eye,
} from 'lucide-react';
import { TUTOR_CONTEXT } from '../../data/lessonData';
import { Lang } from '../../lib/rational';
import { convertPlainMathToLatex, MATH_TOOLBAR_ITEMS } from '../../lib/mathInput';
import { RichText } from '../RichText';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
}

interface TutorTabProps {
  lang: Lang;
  pendingPrompt?: { text: string; nonce: number } | null;
}

const STORAGE_KEY = 'toan10_cd1_b2_tutor_history_v1';

const SUGGESTIONS = {
  vi: [
    'Cách lập hệ phương trình từ đề bài',
    'Cân bằng phương trình hoá học bằng hệ phương trình',
    'Giải thích hệ cân bằng cung – cầu',
    'Giúp mình làm Bài tập 1.10',
  ],
  en: [
    'How do I set up a system from a word problem?',
    'Balance a chemical equation with a system',
    'Explain the supply–demand equilibrium system',
    'Help me with Exercise 1.10',
  ],
};

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function TutorTab({ lang, pendingPrompt }: TutorTabProps) {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(() => loadConversations()[0]?.id ?? null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const lastHandledNonce = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // ignore storage quota errors
    }
  }, [conversations]);

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, loading]);

  const sendMessage = async (rawText: string, forceReveal = false, createNewConv = false) => {
    const converted = convertPlainMathToLatex(rawText.trim());
    if (!converted && !forceReveal) return;

    setError(null);
    const displayText =
      converted ||
      (lang === 'vi' ? 'Cho mình xem lời giải đầy đủ nhé.' : 'Please show me the full solution.');

    let targetId = createNewConv ? null : activeId;
    const userMsg: Message = { id: uid(), role: 'user', text: displayText, createdAt: Date.now() };
    let nextMessages: Message[] = [];

    if (!targetId) {
      targetId = uid();
      const autoTitle = displayText.replace(/\$/g, '').slice(0, 42) + (displayText.length > 42 ? '…' : '');
      const newConv: Conversation = {
        id: targetId,
        title: autoTitle,
        updatedAt: Date.now(),
        messages: [userMsg],
      };
      nextMessages = newConv.messages;
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetId);
    } else {
      const existing = conversations.find((c) => c.id === targetId);
      nextMessages = [...(existing?.messages ?? []), userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId ? { ...c, messages: nextMessages, updatedAt: Date.now() } : c
        )
      );
    }

    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          scope: TUTOR_CONTEXT.scope[lang],
          outOfScopeNote: TUTOR_CONTEXT.outOfScopeNote[lang],
          forceReveal,
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.reply) {
        throw new Error(data?.error || (lang === 'vi' ? 'Không nhận được phản hồi.' : 'No response received.'));
      }
      const aiMsg: Message = { id: uid(), role: 'assistant', text: data.reply, createdAt: Date.now() };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId ? { ...c, messages: [...c.messages, aiMsg], updatedAt: Date.now() } : c
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt && pendingPrompt.nonce !== lastHandledNonce.current) {
      lastHandledNonce.current = pendingPrompt.nonce;
      void sendMessage(pendingPrompt.text, false, true);
    }
  }, [pendingPrompt]);

  const insertLatex = (snippet: string) => {
    const el = inputRef.current;
    if (!el) {
      setInput((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const needsDollar = !input.slice(0, start).includes('$') && snippet.includes('\\');
    const toInsert = needsDollar ? `$${snippet}$` : snippet;
    const next = input.slice(0, start) + toInsert + input.slice(end);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + toInsert.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const copyMsg = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportTxt = () => {
    if (!activeConv) return;
    const lines = [
      `=== ${activeConv.title} ===`,
      new Date(activeConv.updatedAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US'),
      '',
      ...activeConv.messages.map((m) =>
        `[${m.role === 'user' ? (lang === 'vi' ? 'Học sinh' : 'Student') : lang === 'vi' ? 'Gia sư' : 'Tutor'}]\n${m.text}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `giasu-toan10-${activeConv.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteConv = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
      return next;
    });
  };

  const startNewChat = () => {
    setActiveId(null);
    setError(null);
    setSidebarOpen(false);
    inputRef.current?.focus();
  };

  const hasPreviewMath = input.includes('$');

  const historyContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 p-3">
        <button
          type="button"
          onClick={startNewChat}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New chat'}
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          aria-label="Close history"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {conversations.length === 0 && (
          <p className="p-3 text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'Chưa có lịch sử hội thoại.' : 'No saved conversations yet.'}
          </p>
        )}
        {conversations.map((conv) => {
          const active = conv.id === activeId;
          const dateStr = new Date(conv.updatedAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US');
          return (
            <div
              key={conv.id}
              className={`rounded-lg border p-2.5 text-xs transition-colors ${
                active
                  ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40'
                  : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              {editingId === conv.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setConversations((prev) =>
                      prev.map((c) => (c.id === conv.id ? { ...c, title: editTitle.trim() || c.title } : c))
                    );
                    setEditingId(null);
                  }}
                  className="flex gap-1"
                >
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    autoFocus
                    className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                  />
                  <button type="submit" className="px-2 rounded bg-sky-600 text-white font-semibold cursor-pointer">
                    OK
                  </button>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(conv.id);
                      setSidebarOpen(false);
                    }}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {conv.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {dateStr} · {conv.messages.length}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(conv.id);
                        setEditTitle(conv.title);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      aria-label="Rename"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteConv(conv.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {conversations.length > 0 && (
        <div className="border-t border-slate-200 dark:border-slate-800 p-2.5">
          {confirmClearAll ? (
            <div className="space-y-1.5 text-xs">
              <p className="text-rose-700 dark:text-rose-400 font-semibold">
                {lang === 'vi' ? 'Xoá tất cả hội thoại?' : 'Delete all chats?'}
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setConversations([]);
                    setActiveId(null);
                    setConfirmClearAll(false);
                  }}
                  className="flex-1 min-h-[34px] rounded-md bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  {lang === 'vi' ? 'Xoá' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="flex-1 min-h-[34px] rounded-md border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  {lang === 'vi' ? 'Huỷ' : 'Cancel'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Xoá tất cả' : 'Clear all'}
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex min-h-[560px] h-[calc(100vh-14rem)] max-h-[820px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
        {historyContent}
      </aside>

      {/* Mobile slide-over history */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 shadow-xl">
            {historyContent}
          </aside>
        </div>
      )}

      {/* Chat area */}
      <div className="flex flex-1 min-w-0 flex-col">
        {/* Chat header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
              aria-label="Open history"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {activeConv ? activeConv.title : lang === 'vi' ? 'Gia sư AI Toán 10' : 'Grade 10 Math AI Tutor'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {lang === 'vi' ? 'Gợi mở từng bước · Công thức LaTeX' : 'Step-by-step hints · LaTeX math'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeConv && activeConv.messages.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage('', true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 cursor-pointer disabled:opacity-50"
                  aria-label={lang === 'vi' ? 'Cho mình xem lời giải' : 'Show solution'}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'vi' ? 'Cho mình xem lời giải' : 'Show solution'}</span>
                  <span className="sm:hidden">{lang === 'vi' ? 'Lời giải' : 'Solution'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportTxt}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title={lang === 'vi' ? 'Xuất ra file .txt' : 'Export .txt'}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">.txt</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="max-w-lg mx-auto py-6 text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {lang === 'vi'
                  ? 'Hỏi gia sư về cách lập hệ, cân bằng phản ứng, mạch điện, cung – cầu hoặc bất kì bài tập nào trong Bài 2. Gia sư sẽ gợi ý từng bước!'
                  : 'Ask the tutor about setting up systems, chemical balancing, circuits, supply–demand, or any exercise in Lesson 2. You’ll get step-by-step hints!'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS[lang].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendMessage(chip)}
                    className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-xl px-4 py-3 text-sm space-y-1.5 ${
                    m.role === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <RichText text={m.text} className={m.role === 'user' ? 'text-white' : ''} />
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => copyMsg(m.id, m.text)}
                      className={`inline-flex items-center gap-1 text-[11px] opacity-75 hover:opacity-100 cursor-pointer ${
                        m.role === 'user' ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {copiedId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === m.id ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Chép' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                {lang === 'vi' ? 'Gia sư đang soạn gợi ý...' : 'Tutor is writing a hint...'}
              </div>
            </div>
          )}

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              {activeConv && activeConv.messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const lastUser = [...activeConv.messages].reverse().find((m) => m.role === 'user');
                    if (lastUser) void sendMessage(lastUser.text);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  {lang === 'vi' ? 'Thử lại' : 'Retry'}
                </button>
              )}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Math symbol toolbar + live preview + input */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2.5 sm:p-3 space-y-2">
          <div className="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {MATH_TOOLBAR_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => insertLatex(item.insert)}
                title={item.title}
                className="min-h-[34px] px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          {hasPreviewMath && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
              <div className="text-[10px] font-semibold text-slate-400 mb-0.5">
                {lang === 'vi' ? 'Xem trước công thức' : 'Math preview'}
              </div>
              <RichText text={input} />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder={
                lang === 'vi'
                  ? 'Nhập câu hỏi (ví dụ: x^2, sqrt(x), x>=2 hoặc LaTeX trong $...$)...'
                  : 'Type your question (e.g. x^2, sqrt(x), x>=2 or LaTeX in $...$)...'
              }
              className="flex-1 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-45 cursor-pointer"
              aria-label={lang === 'vi' ? 'Gửi' : 'Send'}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
