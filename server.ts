import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

interface TutorMessage {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_MESSAGES = 24;
const MAX_TEXT_LEN = 4000;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildSystemInstruction(lang: 'vi' | 'en', scope: string, outOfScopeNote: string, forceReveal: boolean): string {
  const langRule =
    lang === 'en'
      ? 'Respond primarily in English. If the student writes in Vietnamese, understand them and give a short bilingual answer (main answer in English + concise Vietnamese explanation in parentheses or below).'
      : 'Trả lời bằng tiếng Việt thân thiện, rõ ràng, dễ hiểu cho học sinh lớp 10.';

  const revealRule = forceReveal
    ? lang === 'en'
      ? 'The student explicitly asked to see the full solution ("Show me the solution"). Provide the complete step-by-step solution now, clearly formatted with LaTeX.'
      : 'Học sinh đã bấm nút "Cho mình xem lời giải". Hãy trình bày lời giải chi tiết từng bước ngay bây giờ, rõ ràng và dễ theo dõi.'
    : lang === 'en'
    ? 'Use the Socratic step-by-step tutoring method: (1) briefly acknowledge or ask what the student has tried so far, (2) give ONE small helpful hint, (3) only give the full solution if the student clicks "Show me the solution" or has already received 2 hints and is still stuck.'
    : 'Áp dụng phương pháp gợi mở từng bước: (1) hỏi lại học sinh đã nghĩ tới đâu hoặc xác nhận hướng đúng, (2) đưa MỘT gợi ý nhỏ sát với bước kế tiếp, (3) chỉ đưa lời giải đầy đủ khi học sinh bấm "Cho mình xem lời giải" hoặc sau 2 lượt gợi ý mà vẫn bí.';

  return [
    'You are a friendly Grade 10 Mathematics tutor for the Vietnamese textbook series "Kết nối tri thức với cuộc sống" (Chuyên đề học tập Toán 10).',
    `Curriculum scope: ${scope}`,
    `Out-of-scope note: ${outOfScopeNote}`,
    langRule,
    revealRule,
    'Formatting rules:',
    '- Keep answers concise, split into short numbered steps or clear lines.',
    '- Always write math expressions and chemical formulas in LaTeX inside $...$ (inline) or $$...$$ (display blocks).',
    '- For linear systems, prefer \\left\\{\\begin{array}{l} ... \\end{array}\\right. inside $$...$$.',
    '- Never fabricate textbook numbers; if unsure about exact textbook wording, say clearly that you are not sure.',
    '- Prefer the textbook methods (setting up unknowns with conditions, Gaussian elimination, smallest positive integer solution for chemical balancing, Q_S = Q_D for supply–demand).',
    '- Politely decline questions unrelated to mathematics.',
  ].join('\n');
}

app.post('/api/tutor', async (req, res) => {
  try {
    const body = req.body ?? {};
    const lang: 'vi' | 'en' = body.lang === 'en' ? 'en' : 'vi';
    const scope = typeof body.scope === 'string' ? body.scope.slice(0, 1000) : '';
    const outOfScopeNote = typeof body.outOfScopeNote === 'string' ? body.outOfScopeNote.slice(0, 1000) : '';
    const forceReveal = Boolean(body.forceReveal);
    const rawMessages: unknown = body.messages;

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: lang === 'en' ? 'Empty conversation.' : 'Chưa có câu hỏi.' });
      return;
    }

    const messages: TutorMessage[] = rawMessages
      .slice(-MAX_MESSAGES)
      .filter((m): m is TutorMessage => {
        if (!m || typeof m !== 'object') return false;
        const rec = m as Record<string, unknown>;
        return (rec.role === 'user' || rec.role === 'assistant') && typeof rec.text === 'string' && rec.text.trim().length > 0;
      })
      .map((m) => ({
        role: m.role,
        text: m.text.slice(0, MAX_TEXT_LEN),
      }));

    if (messages.length === 0) {
      res.status(400).json({ error: lang === 'en' ? 'Empty message text.' : 'Nội dung tin nhắn trống.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'en'
            ? 'AI Tutor is not configured yet. Please check the API key in Settings > Secrets.'
            : 'Gia sư AI chưa được cấu hình khoá API. Vui lòng kiểm tra trong mục Settings > Secrets.',
      });
      return;
    }

    const systemInstruction = buildSystemInstruction(lang, scope, outOfScopeNote, forceReveal);

    const inputSteps = messages.map((m) => {
      if (m.role === 'user') {
        return {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: m.text }],
        };
      }
      return {
        type: 'model_output' as const,
        content: [{ type: 'text' as const, text: m.text }],
      };
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: lang === 'en' ? 'No response received from AI tutor.' : 'Không nhận được phản hồi từ gia sư AI.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const isQuota = /429|RESOURCE_EXHAUSTED|quota/i.test(message);
    const isAuth = /401|403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message);
    const status = isQuota ? 429 : isAuth ? 403 : 500;
    const isEn = req.body?.lang === 'en';

    const userError = isQuota
      ? isEn
        ? 'Usage limit reached. Please wait a moment and try again.'
        : 'Đã vượt giới hạn lượt gọi tạm thời. Vui lòng chờ một lát rồi thử lại.'
      : isAuth
      ? isEn
        ? 'API key issue. Please check Settings > Secrets.'
        : 'Khoá API không hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra Settings > Secrets.'
      : isEn
      ? 'Could not reach the AI tutor right now. Please try again.'
      : 'Không thể kết nối gia sư AI lúc này. Vui lòng thử lại.';

    console.error('[api/tutor]', status, message);
    res.status(status).json({ error: userError });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
