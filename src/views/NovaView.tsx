import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { NOVA_ORB_URL } from '../data/seedData';
import type { BookmarkItem, Course, NovaMessage, NovaMode, StudyNote } from '../types';
import { callNovaChat, callNovaRevisionSheet } from '../utils/novaApi';
import { SafeImage } from '../components/SafeImage';

interface NovaViewProps {
  messages: NovaMessage[];
  courses: Course[];
  studentContext: string;
  pendingRequest: { prompt: string; mode?: NovaMode; subject?: string; isRevisionSheet?: boolean } | null;
  onClearPending: () => void;
  onAppendMessage: (msg: NovaMessage) => void;
  onClearMessages: () => void;
  onSaveToLibrary: (note: Omit<StudyNote, 'id' | 'updatedAt'>) => void;
  onToggleBookmark: (item: Omit<BookmarkItem, 'id' | 'savedAt'>) => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

const MODE_OPTIONS: Array<{ id: NovaMode; label: string; icon: string }> = [
  { id: 'chat', label: 'Tutor Chat', icon: 'forum' },
  { id: 'revision', label: 'Revision Sheet', icon: 'summarize' },
  { id: 'solve', label: '10-Mark Solver', icon: 'assignment_turned_in' },
  { id: 'weak-topics', label: 'Weak Topic Coach', icon: 'track_changes' },
];

const QUICK_PROMPTS = [
  'Explain DFA vs NFA with an ASCII transition diagram',
  'Solve a BCNF decomposition example step by step',
  'Compare Dijkstra and Bellman-Ford routing in a table',
  'Give me a 1-page revision sheet on Pumping Lemma',
];

export function NovaView({
  messages,
  courses,
  studentContext,
  pendingRequest,
  onClearPending,
  onAppendMessage,
  onClearMessages,
  onSaveToLibrary,
  onToggleBookmark,
  onNotify,
}: NovaViewProps) {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<NovaMode>('chat');
  const [subject, setSubject] = useState('All 5th Sem Subjects');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastHandledRef = useRef<string>('');

  const sendPrompt = async (
    rawPrompt: string,
    targetMode: NovaMode = mode,
    targetSubject: string = subject,
    asRevisionSheet = false
  ) => {
    const prompt = rawPrompt.trim();
    if (!prompt || loading) return;

    setError('');
    setInput('');
    const userMsg: NovaMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: targetMode,
      subject: targetSubject,
    };
    onAppendMessage(userMsg);
    setLoading(true);

    try {
      const reply = asRevisionSheet
        ? await callNovaRevisionSheet(prompt, targetSubject !== 'All 5th Sem Subjects' ? targetSubject : undefined)
        : await callNovaChat({
            messages: [...messages.slice(-8), userMsg].map((m) => ({
              role: m.role,
              content: m.content,
            })),
            subject: targetSubject !== 'All 5th Sem Subjects' ? targetSubject : undefined,
            mode: targetMode,
            studentContext,
          });

      onAppendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: targetMode,
        subject: targetSubject,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach the study assistant.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingRequest && pendingRequest.prompt) {
      const key = `${pendingRequest.prompt}|${pendingRequest.mode ?? ''}|${pendingRequest.subject ?? ''}|${pendingRequest.isRevisionSheet ? '1' : '0'}`;
      if (lastHandledRef.current !== key) {
        lastHandledRef.current = key;
        if (pendingRequest.mode) setMode(pendingRequest.mode);
        if (pendingRequest.subject) setSubject(pendingRequest.subject);
        void sendPrompt(
          pendingRequest.prompt,
          pendingRequest.mode ?? 'chat',
          pendingRequest.subject ?? subject,
          pendingRequest.isRevisionSheet
        );
      }
      onClearPending();
    }
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleSaveNote = (msg: NovaMessage) => {
    const matchedCourse =
      courses.find((c) => c.title === msg.subject) ?? courses.find((c) => c.id === 'toc') ?? courses[0];
    onSaveToLibrary({
      title: msg.mode === 'revision' ? `AIT Tumkur Revision Sheet — ${matchedCourse.shortTitle}` : `AIT Tumkur Study Answer (${matchedCourse.code})`,
      subjectId: matchedCourse.id,
      subjectName: matchedCourse.title,
      type: msg.mode === 'revision' ? 'Revision Sheet' : 'Notes',
      module: 'Akshaya Institute of Technology, Tumkur',
      readTimeMin: Math.max(3, Math.ceil(msg.content.split(/\s+/).length / 180)),
      content: msg.content,
    });
    onNotify('Saved response to Study Library (+15 XP)', 'success');
  };

  return (
    <div className="flex flex-col gap-gutter-md h-[calc(100vh-140px)] min-h-[560px]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <SafeImage
            src={NOVA_ORB_URL}
            alt="Akshaya Institute of Technology, Tumkur"
            fallbackIcon="auto_awesome"
            className="w-11 h-11 rounded-full object-cover shrink-0"
            fallbackClassName="w-11 h-11 rounded-full shrink-0"
          />
          <div>
            <h1 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Akshaya Institute of Technology, Tumkur
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Personal tutor for 5th Semester ISE (VTU) · Diagrams, proofs, and exam solutions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="Subject context"
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="All 5th Sem Subjects">All 5th Sem Subjects</option>
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onClearMessages}
            className="px-gutter-md py-gutter-xs min-h-[38px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap"
          >
            New Chat
          </button>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
        {MODE_OPTIONS.map((opt) => {
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                active
                  ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {opt.icon}
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Conversation Feed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col gap-gutter-xs ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-3xl rounded-lg p-gutter-md ${
                msg.role === 'user'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60'
              }`}
            >
              {msg.role === 'assistant' ? (
                <div className="nova-prose font-body text-body-md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="font-body text-body-md whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>
            <div className="flex items-center gap-gutter-sm px-gutter-xs">
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {msg.role === 'user' ? 'You' : 'AIT Tumkur'} · {msg.timestamp}
              </span>
              {msg.role === 'assistant' && msg.id !== 'msg-welcome' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSaveNote(msg)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Save to Library
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        itemId: msg.id,
                        kind: 'assistant',
                        title: msg.content.slice(0, 68).replace(/[#*`]/g, ''),
                        subtitle: msg.subject || 'AIT Tumkur Answer',
                        content: msg.content,
                      })
                    }
                    className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
                  >
                    Bookmark
                  </button>
                </>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-gutter-sm p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container self-start">
            <span
              className="material-symbols-outlined text-title-md text-light-secondary dark:text-dark-secondary animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              AIT Tumkur assistant is thinking...
            </span>
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded-lg bg-light-error-container/60 dark:bg-dark-error-container/40 border border-light-error/30 dark:border-dark-error/30 flex items-start gap-gutter-sm">
            <span className="material-symbols-outlined text-title-md text-light-error dark:text-dark-error shrink-0" aria-hidden="true">
              error
            </span>
            <p className="font-body text-body-md text-light-on-error-container dark:text-dark-on-error-container">
              {error}
            </p>
          </div>
        )}

        {messages.length <= 1 && !loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-sm">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => void sendPrompt(qp, qp.includes('revision sheet') ? 'revision' : 'chat')}
                className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:border-light-secondary dark:hover:border-dark-secondary text-left font-body text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change"
              >
                {qp}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="flex items-center gap-gutter-sm"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask any concept, paste a question paper prompt, or request a revision sheet..."
          className="flex-1 px-gutter-md py-gutter-sm min-h-[46px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[46px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md disabled:opacity-50 transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            send
          </span>
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
