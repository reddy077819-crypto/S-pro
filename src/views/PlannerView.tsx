import { useEffect, useState } from 'react';
import type { Course, StudyTask } from '../types';

interface PlannerViewProps {
  tasks: StudyTask[];
  courses: Course[];
  dailyMinutesDone: number;
  dailyGoalMinutes: number;
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: Omit<StudyTask, 'id' | 'completed'>) => void;
  onDeleteTask: (taskId: string) => void;
  onLogFocusMinutes: (minutes: number) => void;
}

const DAYS: Array<StudyTask['day']> = ['Today', 'Tomorrow', 'This Week'];

export function PlannerView({
  tasks,
  courses,
  dailyMinutesDone,
  dailyGoalMinutes,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onLogFocusMinutes,
}: PlannerViewProps) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(courses[0]?.id || 'toc');
  const [time, setTime] = useState('18:00');
  const [day, setDay] = useState<StudyTask['day']>('Today');
  const [durationMin, setDurationMin] = useState(30);

  // Focus timer state (25 min Pomodoro)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onLogFocusMinutes(25);
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, onLogFocusMinutes]);

  const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const ss = String(timerSeconds % 60).padStart(2, '0');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      subjectId,
      time,
      day,
      durationMin,
    });
    setTitle('');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Study Planner
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Today&apos;s progress: {dailyMinutesDone} / {dailyGoalMinutes} min · Tasks marked &ldquo;Today&rdquo; sync straight to your dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Add task form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Schedule Study Block
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Study task (e.g., Solve 2024 TOC paper)"
                className="sm:col-span-5 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="sm:col-span-3 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortTitle}
                  </option>
                ))}
              </select>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as StudyTask['day'])}
                className="sm:col-span-2 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="sm:col-span-2 px-gutter-sm py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <label className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>Duration (min):</span>
                <input
                  type="number"
                  min={5}
                  max={180}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value) || 25)}
                  className="w-20 px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums"
                />
              </label>
              <button
                type="submit"
                className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Add Study Block
              </button>
            </div>
          </form>

          {/* Grouped schedule */}
          {DAYS.map((bucket) => {
            const list = tasks.filter((t) => t.day === bucket);
            return (
              <section
                key={bucket}
                className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    {bucket}
                  </h2>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {list.filter((t) => t.completed).length}/{list.length} done
                  </span>
                </div>
                {list.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No blocks scheduled for {bucket.toLowerCase()}.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-xs">
                    {list.map((task) => {
                      const course = courses.find((c) => c.id === task.subjectId);
                      return (
                        <li
                          key={task.id}
                          className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            className="flex items-center gap-gutter-sm text-left flex-1 min-w-0"
                          >
                            <span
                              className={`material-symbols-outlined text-title-md shrink-0 ${
                                task.completed
                                  ? 'text-success'
                                  : 'text-light-primary dark:text-dark-primary'
                              }`}
                              aria-hidden="true"
                            >
                              {task.completed ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`font-body text-body-md truncate ${
                                  task.completed
                                    ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                    : 'text-light-on-surface dark:text-dark-on-surface'
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                                {course?.shortTitle ?? 'General'} · {task.durationMin} min
                              </p>
                            </div>
                          </button>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {task.time}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              aria-label={`Delete ${task.title}`}
                              className="w-8 h-8 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                delete
                              </span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        {/* Pomodoro Focus Timer */}
        <aside className="lg:col-span-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-primary/30 dark:border-dark-primary/30 p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
            Focus Timer (Pomodoro)
          </span>
          <p className="font-mono text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {mm}:{ss}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Completing a 25-minute session automatically logs minutes to your daily streak goal.
          </p>
          <div className="flex items-center gap-gutter-sm w-full">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="flex-1 py-gutter-sm min-h-[42px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setTimerSeconds(25 * 60);
              }}
              className="px-gutter-md py-gutter-sm min-h-[42px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
            >
              Reset
            </button>
          </div>
          <button
            type="button"
            onClick={() => onLogFocusMinutes(15)}
            className="font-label text-label-sm text-success hover:underline"
          >
            + Log 15 min studied manually
          </button>
        </aside>
      </div>
    </div>
  );
}
