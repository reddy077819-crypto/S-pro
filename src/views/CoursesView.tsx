import { useEffect, useState } from 'react';
import type { BookmarkItem, Course, LessonItem } from '../types';

interface CoursesViewProps {
  courses: Course[];
  initialCourseId?: string;
  initialLessonId?: string;
  bookmarks: BookmarkItem[];
  onToggleLessonComplete: (courseId: string, lessonId: string) => void;
  onToggleBookmark: (item: Omit<BookmarkItem, 'id' | 'savedAt'>) => void;
  onAskNova: (prompt: string, subject: string) => void;
}

export function CoursesView({
  courses,
  initialCourseId,
  initialLessonId,
  bookmarks,
  onToggleLessonComplete,
  onToggleBookmark,
  onAskNova,
}: CoursesViewProps) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourseId || courses[0]?.id || 'toc'
  );
  const activeCourse = courses.find((c) => c.id === selectedCourseId) ?? courses[0];
  const [selectedLessonId, setSelectedLessonId] = useState(
    initialLessonId || activeCourse?.lessons.find((l) => !l.completed)?.id || activeCourse?.lessons[0]?.id || ''
  );

  useEffect(() => {
    if (initialCourseId) setSelectedCourseId(initialCourseId);
  }, [initialCourseId]);

  useEffect(() => {
    if (initialLessonId) {
      setSelectedLessonId(initialLessonId);
    } else if (activeCourse && !activeCourse.lessons.some((l) => l.id === selectedLessonId)) {
      const next = activeCourse.lessons.find((l) => !l.completed) ?? activeCourse.lessons[0];
      setSelectedLessonId(next?.id ?? '');
    }
  }, [activeCourse, initialLessonId, selectedLessonId]);

  const activeLesson: LessonItem | undefined =
    activeCourse?.lessons.find((l) => l.id === selectedLessonId) ?? activeCourse?.lessons[0];

  const isLessonBookmarked = activeLesson
    ? bookmarks.some((b) => b.kind === 'lesson' && b.itemId === activeLesson.id)
    : false;

  if (!activeCourse) return null;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          My Courses
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          5th Semester Information Science (VTU) · Mark lessons complete to update your dashboard progress and earn XP.
        </p>
      </section>

      {/* Course Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
        {courses.map((course) => {
          const done = course.lessons.filter((l) => l.completed).length;
          const pct = Math.round((done / Math.max(course.lessons.length, 1)) * 100);
          const selected = course.id === activeCourse.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => {
                setSelectedCourseId(course.id);
                const next = course.lessons.find((l) => !l.completed) ?? course.lessons[0];
                setSelectedLessonId(next?.id ?? '');
              }}
              className={`p-gutter-md rounded-lg border text-left flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                selected
                  ? 'bg-light-primary/5 dark:bg-dark-primary/10 border-light-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60'
              }`}
            >
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {course.code}
                </span>
                <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                  {pct}%
                </span>
              </div>
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-clamp-1">
                {course.shortTitle}
              </p>
              <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {done}/{course.lessons.length} lessons · {course.credits} credits
              </p>
            </button>
          );
        })}
      </div>

      {/* Lessons + Reader Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="px-gutter-xs pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {activeCourse.title}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeCourse.instructor} · {activeCourse.code}
              </p>
            </div>
          </div>
          <ul className="flex flex-col gap-gutter-xs">
            {activeCourse.lessons.map((lesson) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <li key={lesson.id} className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => onToggleLessonComplete(activeCourse.id, lesson.id)}
                    aria-label={
                      lesson.completed ? `Mark ${lesson.title} incomplete` : `Mark ${lesson.title} complete`
                    }
                    className="w-9 h-9 rounded-md flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high shrink-0"
                  >
                    <span
                      className={`material-symbols-outlined text-title-md ${
                        lesson.completed
                          ? 'text-success'
                          : 'text-light-outline dark:text-dark-outline'
                      }`}
                      aria-hidden="true"
                    >
                      {lesson.completed ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`flex-1 p-gutter-sm rounded-md text-left transition-colors duration-state-change min-w-0 ${
                      isSelected
                        ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                        : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {lesson.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {lesson.module} · {lesson.durationMin} min
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {activeLesson && (
          <article className="lg:col-span-7 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  {activeCourse.title} · {activeLesson.module} · {activeLesson.durationMin} min
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {activeLesson.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark({
                    itemId: activeLesson.id,
                    kind: 'lesson',
                    title: activeLesson.title,
                    subtitle: `${activeCourse.title} · ${activeLesson.module}`,
                  })
                }
                aria-label={isLessonBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
                className="w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
              >
                <span
                  className={`material-symbols-outlined text-title-md ${
                    isLessonBookmarked
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                  style={isLessonBookmarked ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  bookmark
                </span>
              </button>
            </div>

            <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty">
              {activeLesson.summary}
            </p>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Key Exam Takeaways
              </h3>
              <ul className="flex flex-col gap-gutter-xs list-disc pl-5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {activeLesson.keyPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => onToggleLessonComplete(activeCourse.id, activeLesson.id)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded-md font-label text-label-md transition-colors duration-state-change ${
                  activeLesson.completed
                    ? 'bg-success text-on-success'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {activeLesson.completed ? 'check_circle' : 'task_alt'}
                </span>
                <span>{activeLesson.completed ? 'Completed' : 'Mark Complete (+30 XP)'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskNova(
                    `Explain "${activeLesson.title}" from ${activeCourse.title} (${activeLesson.module}) with an exam-ready worked example and common pitfalls.`,
                    activeCourse.title
                  )
                }
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Explain with AIT Tumkur</span>
              </button>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
