import { useMemo, useState } from 'react';
import type { BookmarkItem, Course, QuestionPaper } from '../types';

interface PapersViewProps {
  papers: QuestionPaper[];
  courses: Course[];
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'id' | 'savedAt'>) => void;
  onSolveWithNova: (questionText: string, subjectName: string) => void;
}

export function PapersView({
  papers,
  courses,
  bookmarks,
  onToggleBookmark,
  onSolveWithNova,
}: PapersViewProps) {
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(papers[0]?.id ?? '');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (subjectFilter === 'all') return papers;
    return papers.filter((p) => p.subjectId === subjectFilter);
  }, [papers, subjectFilter]);

  const activePaper = papers.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const isBookmarked = activePaper
    ? bookmarks.some((b) => b.kind === 'paper' && b.itemId === activePaper.id)
    : false;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Question Papers
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            VTU previous-year papers &amp; CIE banks with marking outlines and 10-mark solutions — Akshaya Institute of Technology, Tumkur.
          </p>
        </div>
        <div className="flex items-center gap-gutter-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 ${
              subjectFilter === 'all'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            All Subjects
          </button>
          {courses.slice(0, 3).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSubjectFilter(c.id)}
              className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 ${
                subjectFilter === c.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {c.code}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
          {filtered.map((paper) => {
            const selected = activePaper?.id === paper.id;
            return (
              <button
                key={paper.id}
                type="button"
                onClick={() => setSelectedId(paper.id)}
                className={`p-gutter-md rounded-lg border text-left flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                  selected
                    ? 'bg-light-primary/5 dark:bg-dark-primary/10 border-light-primary dark:border-dark-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/50 dark:hover:border-dark-primary/50'
                }`}
              >
                <p className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                  {paper.year} · {paper.examType} · {paper.code}
                </p>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {paper.subjectName}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {paper.duration} · {paper.maxMarks} marks · {paper.questions.length} key questions
                </p>
              </button>
            );
          })}
        </div>

        {activePaper && (
          <section className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {activePaper.code} · {activePaper.year} {activePaper.examType} · {activePaper.maxMarks} marks
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {activePaper.subjectName}
                </h2>
              </div>
              <div className="flex items-center gap-gutter-xs no-print">
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      itemId: activePaper.id,
                      kind: 'paper',
                      title: `${activePaper.year} ${activePaper.examType} — ${activePaper.subjectName} (${activePaper.code})`,
                      subtitle: `Question Papers · ${activePaper.maxMarks} marks`,
                    })
                  }
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark paper'}
                  className="w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                >
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      isBookmarked
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    style={isBookmarked ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    bookmark
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  aria-label="Print question paper"
                  className="w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    print
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {activePaper.questions.map((item) => {
                const open = Boolean(revealedIds[item.id]);
                return (
                  <article
                    key={item.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                        Q{item.number} · {item.module}
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {item.marks} marks
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {item.question}
                    </p>
                    <div className="flex flex-wrap items-center gap-gutter-sm no-print">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {open ? 'Hide Outline' : 'Show Answer Outline'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSolveWithNova(item.question, activePaper.subjectName)}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          auto_awesome
                        </span>
                        <span>Solve (10-Mark Answer)</span>
                      </button>
                    </div>
                    {open && (
                      <div className="pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <strong className="text-light-on-surface dark:text-dark-on-surface">
                          Marking Outline:{' '}
                        </strong>
                        {item.outline}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
