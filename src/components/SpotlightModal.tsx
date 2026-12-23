import { useEffect, useMemo, useRef, useState } from 'react';
import type { Course, NavSection, QuestionPaper, QuizDeck, StudyNote } from '../types';

interface SpotlightModalProps {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  notes: StudyNote[];
  papers: QuestionPaper[];
  quizDecks: QuizDeck[];
  onNavigate: (section: NavSection) => void;
  onAskNova: (prompt: string, mode?: 'chat' | 'revision' | 'solve') => void;
  onOpenNote: (noteId: string) => void;
  onStartQuiz: (deckId: string) => void;
  onOpenCourse: (courseId: string) => void;
}

const SUGGESTED_QUERIES = [
  {
    label: 'Explain DFA with a diagram',
    tag: 'AIT Tumkur',
    tone: 'secondary' as const,
    action: 'nova' as const,
    prompt: 'Explain Deterministic Finite Automata (DFA) with a clean ASCII state transition diagram and transition table for binary strings ending in 01.',
  },
  {
    label: 'Find previous year DBMS question papers',
    tag: 'Question Papers',
    tone: 'primary' as const,
    action: 'papers' as const,
  },
  {
    label: 'Generate 10 MCQs on Computer Networks',
    tag: 'Quiz Engine',
    tone: 'primary' as const,
    action: 'quizzes' as const,
  },
];

export function SpotlightModal({
  open,
  onClose,
  courses,
  notes,
  papers,
  quizDecks,
  onNavigate,
  onAskNova,
  onOpenNote,
  onStartQuiz,
  onOpenCourse,
}: SpotlightModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      tag: string;
      tone: 'primary' | 'secondary';
      run: () => void;
    }> = [];

    courses.forEach((c) => {
      if (c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) {
        items.push({
          id: `course-${c.id}`,
          title: c.title,
          subtitle: `${c.code} · ${c.currentModule}`,
          tag: 'Course',
          tone: 'primary',
          run: () => onOpenCourse(c.id),
        });
      }
    });

    notes.forEach((n) => {
      if (
        n.title.toLowerCase().includes(q) ||
        n.subjectName.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      ) {
        items.push({
          id: `note-${n.id}`,
          title: n.title,
          subtitle: `${n.subjectName} · ${n.type}`,
          tag: 'Study Library',
          tone: 'primary',
          run: () => onOpenNote(n.id),
        });
      }
    });

    papers.forEach((p) => {
      if (
        p.subjectName.toLowerCase().includes(q) ||
        p.year.includes(q) ||
        p.examType.toLowerCase().includes(q)
      ) {
        items.push({
          id: `paper-${p.id}`,
          title: `${p.year} ${p.examType} — ${p.subjectName}`,
          subtitle: `${p.code} · ${p.maxMarks} marks`,
          tag: 'Question Papers',
          tone: 'primary',
          run: () => onNavigate('papers'),
        });
      }
    });

    quizDecks.forEach((d) => {
      if (d.title.toLowerCase().includes(q) || d.subjectName.toLowerCase().includes(q)) {
        items.push({
          id: `quiz-${d.id}`,
          title: d.title,
          subtitle: `${d.questions.length} questions · ${d.difficulty}`,
          tag: 'Quiz',
          tone: 'primary',
          run: () => onStartQuiz(d.id),
        });
      }
    });

    return items.slice(0, 6);
  }, [query, courses, notes, papers, quizDecks, onOpenCourse, onOpenNote, onNavigate, onStartQuiz]);

  if (!open) return null;

  const submitQuery = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    onAskNova(trimmed, 'chat');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/40 dark:bg-dark-surface-container-lowest/75 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-20 px-gutter-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="LEARNIX AI Spotlight Search"
        className="w-full max-w-2xl rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuery();
          }}
          className="flex items-center gap-gutter-sm px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <span
            className="material-symbols-outlined text-title-lg text-light-secondary dark:text-dark-secondary shrink-0"
            aria-hidden="true"
          >
            auto_awesome
          </span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Akshaya Institute of Technology, Tumkur or search notes, PYQs..."
            className="flex-1 bg-transparent border-none text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Spotlight"
            className="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            ESC
          </button>
        </form>

        <div className="p-gutter-lg flex flex-col gap-gutter-md max-h-[65vh] overflow-y-auto">
          {query.trim().length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={submitQuery}
                className="text-left px-gutter-md py-gutter-sm rounded-md bg-light-secondary/10 dark:bg-dark-secondary/15 hover:bg-light-secondary/15 dark:hover:bg-dark-secondary/20 font-body text-body-md text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-gutter-sm transition-colors duration-state-change"
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className="material-symbols-outlined text-title-md text-light-secondary dark:text-dark-secondary shrink-0"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <span className="truncate">Ask AIT Tumkur: &ldquo;{query.trim()}&rdquo;</span>
                </span>
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary whitespace-nowrap shrink-0">
                  Enter
                </span>
              </button>

              {results.length > 0 && (
                <div className="pt-gutter-sm flex flex-col gap-gutter-xs">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Matching study resources
                  </p>
                  {results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.run();
                        onClose();
                      }}
                      className="text-left px-gutter-md py-gutter-sm rounded-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-gutter-md transition-colors duration-state-change"
                    >
                      <div className="min-w-0">
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {item.subtitle}
                        </p>
                      </div>
                      <span
                        className={`font-label text-label-sm whitespace-nowrap shrink-0 ${
                          item.tone === 'secondary'
                            ? 'text-light-secondary dark:text-dark-secondary'
                            : 'text-light-primary dark:text-dark-primary'
                        }`}
                      >
                        {item.tag}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {query.trim().length === 0 && (
            <>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                SUGGESTED QUERIES
              </p>
              <div className="flex flex-col gap-gutter-xs">
                {SUGGESTED_QUERIES.map((sq) => (
                  <button
                    key={sq.label}
                    type="button"
                    onClick={() => {
                      if (sq.action === 'nova' && sq.prompt) {
                        onAskNova(sq.prompt, 'chat');
                      } else if (sq.action === 'papers') {
                        onNavigate('papers');
                      } else if (sq.action === 'quizzes') {
                        onNavigate('quizzes');
                      }
                      onClose();
                    }}
                    className="text-left px-gutter-md py-gutter-sm rounded-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-body text-body-md text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-gutter-md transition-colors duration-state-change"
                  >
                    <span>{sq.label}</span>
                    <span
                      className={`font-label text-label-sm whitespace-nowrap shrink-0 ${
                        sq.tone === 'secondary'
                          ? 'text-light-secondary dark:text-dark-secondary'
                          : 'text-light-primary dark:text-dark-primary'
                      }`}
                    >
                      {sq.tag}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
