import type { NovaMode } from '../types';

export interface NovaChatPayload {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  subject?: string;
  mode?: NovaMode;
  studentContext?: string;
}

export async function callNovaChat(payload: NovaChatPayload): Promise<string> {
  const res = await fetch('/api/nova/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { reply?: string; error?: string };
  if (!res.ok || !data.reply) {
    throw new Error(data.error || 'Could not reach the Akshaya Institute of Technology, Tumkur assistant.');
  }
  return data.reply;
}

export async function callNovaRevisionSheet(topic: string, subject?: string): Promise<string> {
  const res = await fetch('/api/nova/revision-sheet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, subject }),
  });
  const data = (await res.json()) as { markdown?: string; error?: string };
  if (!res.ok || !data.markdown) {
    throw new Error(data.error || 'Could not generate revision sheet.');
  }
  return data.markdown;
}

export interface GeneratedQuizResponse {
  title: string;
  questions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    topic: string;
  }>;
}

export async function callNovaQuiz(params: {
  subject: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  count: number;
}): Promise<GeneratedQuizResponse> {
  const res = await fetch('/api/nova/quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as Partial<GeneratedQuizResponse> & { error?: string };
  if (!res.ok || !data.questions?.length) {
    throw new Error(data.error || 'Could not generate quiz.');
  }
  return {
    title: data.title || `${params.subject}: ${params.topic}`,
    questions: data.questions,
  };
}

export async function callNovaFlashcards(params: {
  subject: string;
  topic: string;
  count: number;
}): Promise<Array<{ front: string; back: string; hint?: string }>> {
  const res = await fetch('/api/nova/flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    cards?: Array<{ front: string; back: string; hint?: string }>;
    error?: string;
  };
  if (!res.ok || !data.cards?.length) {
    throw new Error(data.error || 'Could not generate flashcards.');
  }
  return data.cards;
}

export async function callNovaSummarize(params: {
  title: string;
  textContent?: string;
  pdfBase64?: string;
  mimeType?: string;
}): Promise<string> {
  const res = await fetch('/api/nova/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as { summary?: string; error?: string };
  if (!res.ok || !data.summary) {
    throw new Error(data.error || 'Could not summarize the document.');
  }
  return data.summary;
}
