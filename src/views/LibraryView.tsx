import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { BookmarkItem, Course, StudyNote } from '../types';
import { callNovaSummarize } from '../utils/novaApi';

interface LibraryViewProps {
  notes: StudyNote[];
  courses: Course[];
  bookmarks: BookmarkItem[];
  initialNoteId?: string;
  onAddNote: (note: Omit<StudyNote, 'id' | 'updatedAt'>) => string;
  onDeleteNote: (noteId: string) => void;
  onToggleBookmark: (item: Omit<BookmarkItem, 'id' | 'savedAt'>) => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

export function LibraryView({
  notes,
  courses,
  bookmarks,
  initialNoteId,
  onAddNote,
  onDeleteNote,
  onToggleBookmark,
  onNotify,
}: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [activeNoteId, setActiveNoteId] = useState<string>(initialNoteId || notes[0]?.id || '');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSubject, setUploadSubject] = useState(courses[0]?.id || 'toc');
  const [uploadText, setUploadText] = useState('');
  const [uploadPdf, setUploadPdf] = useState<{ name: string; base64: string; mime: string } | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialNoteId) setActiveNoteId(initialNoteId);
  }, [initialNoteId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (subjectFilter !== 'all' && n.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.subjectName.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      );
    });
  }, [notes, search, subjectFilter]);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? filtered[0] ?? null;

  const isBookmarked = activeNote
    ? bookmarks.some((b) => b.kind === 'note' && b.itemId === activeNote.id)
    : false;

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^.]+$/, ''));

    if (file.type === 'application/pdf') {
      if (file.size > 6 * 1024 * 1024) {
        setUploadError('PDF must be under 6 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setUploadPdf({ name: file.name, base64, mime: file.type });
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadPdf(null);
        setUploadText(String(reader.result || ''));
      };
      reader.readAsText(file);
    }
  };

  const handleSummarizeAndSave = async () => {
    setUploadError('');
    if (!uploadPdf && !uploadText.trim()) {
      setUploadError('Upload a PDF/text file or paste your lecture notes first.');
      return;
    }
    const course = courses.find((c) => c.id === uploadSubject) ?? courses[0];
    setSummarizing(true);
    try {
      const summary = await callNovaSummarize({
        title: uploadTitle.trim() || 'Uploaded Lecture Notes',
        textContent: uploadText.trim() || undefined,
        pdfBase64: uploadPdf?.base64,
        mimeType: uploadPdf?.mime,
      });
      const newId = onAddNote({
        title: uploadTitle.trim() || uploadPdf?.name || 'AI Summary Notes',
        subjectId: course.id,
        subjectName: course.title,
        type: uploadPdf ? 'Uploaded PDF' : 'Notes',
        module: 'Summary',
        readTimeMin: Math.max(4, Math.ceil(summary.split(/\s+/).length / 180)),
        content: summary,
      });
      setActiveNoteId(newId);
      setShowUpload(false);
      setUploadTitle('');
      setUploadText('');
      setUploadPdf(null);
      onNotify('Saved AI summary to your Study Library (+25 XP)', 'success');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Summarization failed.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleSaveRaw = () => {
    if (!uploadTitle.trim() || !uploadText.trim()) {
      setUploadError('Add both a title and note content to save.');
      return;
    }
    const course = courses.find((c) => c.id === uploadSubject) ?? courses[0];
    const newId = onAddNote({
      title: uploadTitle.trim(),
      subjectId: course.id,
      subjectName: course.title,
      type: 'Notes',
      module: 'Personal Note',
      readTimeMin: Math.max(2, Math.ceil(uploadText.split(/\s+/).length / 180)),
      content: uploadText.trim(),
    });
    setActiveNoteId(newId);
    setShowUpload(false);
    setUploadTitle('');
    setUploadText('');
    onNotify('Note added to Study Library (+10 XP)', 'success');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Study Library
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Formula sheets, textbooks, revision notes, and PDF summarization — Akshaya Institute of Technology, Tumkur.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((v) => !v)}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            upload_file
          </span>
          <span>{showUpload ? 'Close Uploader' : 'Upload PDF / Add Note'}</span>
        </button>
      </div>

      {showUpload && (
        <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Upload Study Material or Paste Notes
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Note or PDF title"
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
            <select
              value={uploadSubject}
              onChange={(e) => setUploadSubject(e.target.value)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                attach_file
              </span>
              <span>{uploadPdf ? uploadPdf.name : 'Choose PDF, TXT, or MD file'}</span>
            </button>
            {uploadPdf && (
              <button
                type="button"
                onClick={() => setUploadPdf(null)}
                className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline"
              >
                Remove file
              </button>
            )}
          </div>

          {!uploadPdf && (
            <textarea
              value={uploadText}
              onChange={(e) => setUploadText(e.target.value)}
              rows={4}
              placeholder="Or paste lecture notes, syllabus excerpts, or textbook paragraphs here..."
              className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          )}

          {uploadError && (
            <p className="font-body text-body-sm text-light-error dark:text-dark-error">
              {uploadError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={summarizing}
              onClick={handleSummarizeAndSave}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md disabled:opacity-60 transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span>{summarizing ? 'Summarizing notes...' : 'Summarize & Save'}</span>
            </button>
            {!uploadPdf && (
              <button
                type="button"
                onClick={handleSaveRaw}
                className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors duration-state-change"
              >
                Save Note As-Is
              </button>
            )}
          </div>
        </section>
      )}

      {/* Search & Subject Filters */}
      <div className="flex flex-col sm:flex-row gap-gutter-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes, formulas, theorems..."
          className="flex-1 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-gutter-md py-gutter-xs min-h-[38px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
              subjectFilter === 'all'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            All
          </button>
          {courses.slice(0, 4).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSubjectFilter(c.id)}
              className={`px-gutter-md py-gutter-xs min-h-[38px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                subjectFilter === c.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {c.code}
            </button>
          ))}
        </div>
      </div>

      {/* Library Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
          {filtered.length === 0 ? (
            <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No notes match your search.
              </p>
            </div>
          ) : (
            filtered.map((note) => {
              const selected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setActiveNoteId(note.id)}
                  className={`p-gutter-md rounded-lg border text-left flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                    selected
                      ? 'bg-light-primary/5 dark:bg-dark-primary/10 border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/50 dark:hover:border-dark-primary/50'
                  }`}
                >
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {note.type} · {note.readTimeMin} min · {note.updatedAt}
                  </p>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {note.title}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {note.subjectName} · {note.module}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {activeNote && (
          <article className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  {activeNote.subjectName} · {activeNote.type} · {activeNote.readTimeMin} min read
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {activeNote.title}
                </h2>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      itemId: activeNote.id,
                      kind: 'note',
                      title: activeNote.title,
                      subtitle: `${activeNote.subjectName} · ${activeNote.type}`,
                    })
                  }
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark note'}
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
                  aria-label="Print note"
                  className="w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high no-print"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    print
                  </span>
                </button>
                {!['note-1', 'note-2', 'note-3', 'note-4'].includes(activeNote.id) && (
                  <button
                    type="button"
                    onClick={() => onDeleteNote(activeNote.id)}
                    aria-label="Delete note"
                    className="w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="nova-prose font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeNote.content}</ReactMarkdown>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
