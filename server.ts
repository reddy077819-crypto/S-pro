import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getApiErrorInfo(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|invalid.*api key/i.test(raw)) {
    return {
      status: 400,
      message: 'The configured Gemini API key is invalid. Please check Settings > Secrets in AI Studio.',
    };
  }
  if (/PERMISSION_DENIED|403/i.test(raw)) {
    return {
      status: 403,
      message: 'Gemini API access was denied. Please check your API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please try again in a moment.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to reach Akshaya Institute of Technology, Tumkur assistant right now. Please try again.',
  };
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  const NOVA_SYSTEM_INSTRUCTION =
    'You are the Akshaya Institute of Technology, Tumkur academic study assistant inside LEARNIX for engineering students (5th Semester Information Science & Engineering, VTU syllabus — covering Theory of Computation, Computer Networks, Database Management Systems, AI & Machine Learning, and Research Methodology & IPR). Give crisp, accurate, exam-oriented explanations using structured Markdown (headings, bullet points, tables, ASCII state/flow diagrams where helpful, and time/space complexity when relevant). Keep answers clear, friendly, and immediately useful for exam prep.';

  // Multi-turn Study Assistant Chat
  app.post('/api/nova/chat', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable the study assistant.',
        });
        return;
      }

      const { messages, subject, mode, studentContext } = req.body as {
        messages?: ChatMessageInput[];
        subject?: string;
        mode?: string;
        studentContext?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please provide at least one message.' });
        return;
      }

      const validMessages = messages
        .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
        .slice(-12);

      if (validMessages.length === 0) {
        res.status(400).json({ error: 'Message content cannot be empty.' });
        return;
      }

      const modeHint =
        mode === 'revision'
          ? 'Format as a high-yield 1-page VTU exam revision sheet with key definitions, formulas, diagrams (ASCII), and likely 10-mark questions.'
          : mode === 'solve'
          ? 'Solve the question step-by-step like a model 10-mark VTU university exam answer key with clear marking breakdown.'
          : mode === 'weak-topics'
          ? 'Coach the student through the concept interactively: explain intuitively, show a worked example, and end with 2 quick self-check questions.'
          : 'Answer clearly and concisely with practical exam examples.';

      const systemInstruction = [
        NOVA_SYSTEM_INSTRUCTION,
        subject ? `Current subject focus: ${subject}.` : '',
        studentContext ? `Student context: ${studentContext}.` : '',
        `Mode: ${modeHint}`,
      ]
        .filter(Boolean)
        .join('\n');

      const interactionInput =
        validMessages.length === 1
          ? validMessages[0].content.trim()
          : validMessages.map((m) => ({
              type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
              content: [{ type: 'text' as const, text: m.content.trim() }],
            }));

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The study assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // Generate 1-Page Revision Sheet
  app.post('/api/nova/revision-sheet', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate revision sheets.',
        });
        return;
      }

      const { topic, subject } = req.body as { topic?: string; subject?: string };
      const cleanTopic = (topic ?? '').trim();
      if (!cleanTopic) {
        res.status(400).json({ error: 'Please specify a topic for the revision sheet.' });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Create a high-yield 1-page exam revision sheet on "${cleanTopic}"${
          subject ? ` (${subject})` : ''
        }. Include:\n1. Core Definition & Intuition\n2. Formal Notation / Formula / Algorithm Steps\n3. ASCII State or Architecture Diagram (if applicable)\n4. Common Exam Pitfalls\n5. 3 Likely VTU 10-Mark Exam Questions with brief answer outlines.`,
        system_instruction: NOVA_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const markdown = interaction.output_text?.trim();
      if (!markdown) {
        res.status(502).json({ error: 'Could not generate revision sheet. Please try again.' });
        return;
      }

      res.json({ markdown });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // Generate Structured MCQ Quiz
  app.post('/api/nova/quiz', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate quizzes.',
        });
        return;
      }

      const { subject, topic, difficulty, count } = req.body as {
        subject?: string;
        topic?: string;
        difficulty?: string;
        count?: number;
      };

      const cleanSubject = (subject ?? 'Computer Science').trim();
      const cleanTopic = (topic ?? 'Core concepts').trim();
      const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);
      const safeDiff = ['Easy', 'Medium', 'Hard'].includes(difficulty ?? '')
        ? difficulty
        : 'Medium';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate exactly ${safeCount} ${safeDiff}-difficulty multiple choice questions for the subject "${cleanSubject}" focusing on "${cleanTopic}". Each question must have exactly 4 distinct options, the 0-based index of the single correct option, a concise explanation, and a short topic tag.`,
        system_instruction:
          'You are an engineering university quiz setter. Ensure every question is technically accurate, unambiguous, and has exactly one correct answer.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    topic: { type: 'string' },
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation', 'topic'],
                },
              },
            },
            required: ['title', 'questions'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Quiz generator returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        title?: string;
        questions?: Array<{
          prompt: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          topic: string;
        }>;
      };

      const validQuestions = (parsed.questions ?? []).filter(
        (q) =>
          q.prompt &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.correctIndex === 'number' &&
          q.correctIndex >= 0 &&
          q.correctIndex < 4
      );

      if (validQuestions.length === 0) {
        res.status(502).json({ error: 'Generated quiz format was incomplete. Please try again.' });
        return;
      }

      res.json({
        title: parsed.title || `${cleanSubject}: ${cleanTopic}`,
        questions: validQuestions,
      });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // Generate Structured Flashcards
  app.post('/api/nova/flashcards', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate flashcards.',
        });
        return;
      }

      const { subject, topic, count } = req.body as {
        subject?: string;
        topic?: string;
        count?: number;
      };

      const cleanSubject = (subject ?? 'Computer Science').trim();
      const cleanTopic = (topic ?? 'Key Definitions & Formulas').trim();
      const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate exactly ${safeCount} high-retention study flashcards for "${cleanSubject}" on "${cleanTopic}". Keep the front as a clear question or concept prompt and the back as a crisp, exam-ready answer with an optional quick mnemonic or formula.`,
        system_instruction:
          'You are a university study coach designing concise spaced-repetition flashcards.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    hint: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Flashcard generator returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        cards?: Array<{ front: string; back: string; hint?: string }>;
      };

      const cards = (parsed.cards ?? []).filter((c) => c.front && c.back);
      if (cards.length === 0) {
        res.status(502).json({ error: 'Generated flashcards were empty. Please try again.' });
        return;
      }

      res.json({ cards });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // Summarize uploaded note or PDF content
  app.post('/api/nova/summarize', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to summarize notes.',
        });
        return;
      }

      const { title, textContent, pdfBase64, mimeType } = req.body as {
        title?: string;
        textContent?: string;
        pdfBase64?: string;
        mimeType?: string;
      };

      const hasPdf = typeof pdfBase64 === 'string' && pdfBase64.length > 0;
      const hasText = typeof textContent === 'string' && textContent.trim().length > 0;

      if (!hasPdf && !hasText) {
        res.status(400).json({ error: 'Provide document text or a PDF file to summarize.' });
        return;
      }

      const promptText = `Summarize this study material${
        title ? ` titled "${title}"` : ''
      } into concise, exam-ready notes with: (1) Executive Summary, (2) Key Concepts & Definitions, (3) Important Formulas/Algorithms, and (4) 3 Likely Exam Questions.`;

      const input = hasPdf
        ? [
            {
              type: 'document' as const,
              mime_type: mimeType || 'application/pdf',
              data: pdfBase64,
            },
            {
              type: 'text' as const,
              text: promptText,
            },
          ]
        : `${promptText}\n\n---\n${(textContent ?? '').slice(0, 28000)}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input,
        system_instruction: NOVA_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const summary = interaction.output_text?.trim();
      if (!summary) {
        res.status(502).json({ error: 'Could not summarize the document. Please try again.' });
        return;
      }

      res.json({ summary });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 injects hmrPort = 24678 in middlewareMode even with hmr: false, ws: false,
    // causing @vite/client to throw an unhandled WebSocket rejection inside proxied iframes.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in proxied dev environment */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '../dist');
    const fallbackDistDir = path.resolve(process.cwd(), 'dist');
    const staticDir = fs.existsSync(distDir) ? distDir : fallbackDistDir;
    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LEARNIX server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start LEARNIX server:', err);
  process.exit(1);
});
