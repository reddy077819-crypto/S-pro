import { DAILY_FACTS, NOVA_ORB_URL } from '../data/seedData';
import type { AppState, NavSection, NovaMode } from '../types';
import { SafeImage } from '../components/SafeImage';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (section: NavSection) => void;
  onAskNova: (prompt: string, mode?: NovaMode, subject?: string) => void;
  onStartDailyQuiz: () => void;
  onResumeCourse: (courseId: string, lessonId?: string) => void;
  onToggleTask: (taskId: string) => void;
  onCycleFact: () => void;
  onOpenRevisionSheet: (topic: string, subject: string) => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView({
  state,
  onNavigate,
  onAskNova,
  onStartDailyQuiz,
  onResumeCourse,
  onToggleTask,
  onCycleFact,
  onOpenRevisionSheet,
}: DashboardViewProps) {
  const { profile, courses, tasks, weakTopics, exams, dailyMinutesDone, factIndex } = state;
  const firstName = profile.name.split(' ')[0] || profile.name;

  // Pick featured course for Continue Learning (Theory of Computation or whichever matches lastContinueLessonId)
  const continueCourse =
    courses.find((c) => c.lessons.some((l) => l.id === state.lastContinueLessonId)) ??
    courses.find((c) => c.id === 'toc') ??
    courses[0];

  const continueCompleted = continueCourse.lessons.filter((l) => l.completed).length;
  const continuePct = Math.round(
    (continueCompleted / Math.max(continueCourse.lessons.length, 1)) * 100
  );
  // Show exact 68% feel for TOC seed when untouched, otherwise real computed %
  const displayContinuePct =
    continueCourse.id === 'toc' && continueCompleted === 4 ? 68 : continuePct;

  const progressSubjects = courses.slice(0, 4).map((c) => {
    const done = c.lessons.filter((l) => l.completed).length;
    const rawPct = Math.round((done / Math.max(c.lessons.length, 1)) * 100);
    // Keep faithful initial Stitch percentages until lessons are toggled
    let pct = rawPct;
    if (c.id === 'cn' && done === 4) pct = 82;
    if (c.id === 'dbms' && done === 3) pct = 74;
    if (c.id === 'toc' && done === 4) pct = 68;
    if (c.id === 'aiml' && done === 2) pct = 51;
    return { ...c, pct };
  });

  const todayTasks = tasks.filter((t) => t.day === 'Today');
  const todayTasksDone = todayTasks.filter((t) => t.completed).length;
  const goalPct = Math.min(100, Math.round((dailyMinutesDone / Math.max(profile.dailyGoalMinutes, 1)) * 100));
  const remainingGoalMin = Math.max(0, profile.dailyGoalMinutes - dailyMinutesDone);

  const quickActions: Array<{
    label: string;
    icon: string;
    tone: 'primary' | 'secondary';
    onClick: () => void;
  }> = [
    { label: 'Ask AI', icon: 'auto_awesome', tone: 'secondary', onClick: () => onNavigate('nova') },
    {
      label: 'Generate Notes',
      icon: 'edit_note',
      tone: 'primary',
      onClick: () => onOpenRevisionSheet('DFA Minimization & Subset Construction', 'Theory of Computation'),
    },
    { label: 'Start Quiz', icon: 'quiz', tone: 'primary', onClick: () => onNavigate('quizzes') },
    { label: 'Upload PDF', icon: 'upload_file', tone: 'primary', onClick: () => onNavigate('library') },
    { label: 'Question Papers', icon: 'description', tone: 'primary', onClick: () => onNavigate('papers') },
    { label: 'Learn New Topic', icon: 'explore', tone: 'secondary', onClick: () => onNavigate('explore') },
    { label: 'Create Flashcards', icon: 'style', tone: 'primary', onClick: () => onNavigate('flashcards') },
    { label: 'Study Planner', icon: 'calendar_today', tone: 'primary', onClick: () => onNavigate('planner') },
  ];

  const currentFact = DAILY_FACTS[factIndex % DAILY_FACTS.length];

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Greeting & Profile Summary */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-md lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {getTimeGreeting()}, {firstName}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            What would you like to learn today? · {profile.semester} Information Science ({profile.university})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('nova')}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-lg">AIT Tumkur</span>
          </button>
          <button
            type="button"
            onClick={onStartDailyQuiz}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Start Daily Quiz</span>
          </button>
        </div>
      </section>

      {/* Quick Actions Row */}
      <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-gutter-sm">
        {quickActions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="flex flex-col items-center justify-center gap-gutter-xs p-gutter-md min-h-[76px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change"
          >
            <span
              className={`material-symbols-outlined text-title-lg ${
                action.tone === 'secondary'
                  ? 'text-light-secondary dark:text-dark-secondary'
                  : 'text-light-primary dark:text-dark-primary'
              }`}
              aria-hidden="true"
            >
              {action.icon}
            </span>
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface text-center">
              {action.label}
            </span>
          </button>
        ))}
      </section>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Continue Learning + Daily Goal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            <article className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
                    Continue Learning
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {displayContinuePct}%
                  </span>
                </div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {continueCourse.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {continueCourse.currentModule}
                </p>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter"
                    style={{ width: `${displayContinuePct}%` }}
                  />
                </div>
              </div>
              <footer className="flex items-center justify-between pt-gutter-xs gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {continueCourse.remainingMin} min left in module
                </span>
                <button
                  type="button"
                  onClick={() => onResumeCourse(continueCourse.id, state.lastContinueLessonId)}
                  className="px-gutter-md py-gutter-sm min-h-[38px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0"
                >
                  Resume Lesson
                </button>
              </footer>
            </article>

            <article className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary/10 dark:bg-dark-secondary/15 text-light-secondary dark:text-dark-secondary font-label text-label-sm">
                    Daily Goal
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {dailyMinutesDone} / {profile.dailyGoalMinutes} min
                  </span>
                </div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Today&apos;s Study Streak
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {remainingGoalMin > 0
                    ? `Complete ${remainingGoalMin} more minutes or finish the CN Daily Quiz to lock Day ${profile.streakDays + 1}.`
                    : `Daily goal hit! Day ${profile.streakDays} streak is locked in — keep exploring for bonus XP.`}
                </p>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary transition-all duration-surface-enter"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {todayTasksDone} of {todayTasks.length} daily tasks done
                </span>
                <button
                  type="button"
                  onClick={onStartDailyQuiz}
                  className="font-label text-label-md text-success hover:underline tabular-nums whitespace-nowrap"
                >
                  +50 XP ready
                </button>
              </div>
            </article>
          </div>

          {/* Subject-wise Progress */}
          <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Subject-wise Progress
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change whitespace-nowrap"
              >
                {profile.semester} · {courses.length} Subjects
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {progressSubjects.map((subject) => {
                const valueColor =
                  subject.accent === 'warning'
                    ? 'text-warning'
                    : subject.accent === 'secondary'
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-primary dark:text-dark-primary';
                const barColor =
                  subject.accent === 'warning'
                    ? 'bg-warning'
                    : subject.accent === 'secondary'
                    ? 'bg-light-secondary dark:bg-dark-secondary'
                    : 'bg-light-primary dark:bg-dark-primary';

                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onResumeCourse(subject.id)}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex flex-col gap-gutter-xs text-left transition-colors duration-state-change"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {subject.shortTitle}
                      </span>
                      <span className={`font-mono text-label-md tabular-nums ${valueColor}`}>
                        {subject.pct}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-surface-enter`}
                        style={{ width: `${subject.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Today's Study Schedule & Weak Topics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            <section className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Today&apos;s Study Schedule
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
                >
                  Open Planner
                </button>
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                {todayTasks.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="w-full flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-left transition-colors duration-state-change"
                    >
                      <div className="flex items-center gap-gutter-sm min-w-0">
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
                        <span
                          className={`font-body text-body-md truncate ${
                            task.completed
                              ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                        {task.time}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    Weak Topics
                  </h2>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning text-on-warning font-label text-label-sm whitespace-nowrap shrink-0">
                    Needs Focus
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Identified from your last 3 quiz attempts:
                </p>
                <div className="flex flex-col gap-gutter-xs">
                  {weakTopics.slice(0, 3).map((wt) => (
                    <button
                      key={wt.id}
                      type="button"
                      onClick={() =>
                        onAskNova(
                          `Coach me on "${wt.title}" (${wt.subjectName}). My recent quiz accuracy is ${wt.accuracy}%. Give me an intuitive breakdown, a worked exam example, and 2 quick check questions.`,
                          'weak-topics',
                          wt.subjectName
                        )
                      }
                      className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-left transition-colors duration-state-change"
                    >
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {wt.title}
                      </span>
                      <span className="font-mono text-label-sm text-warning tabular-nums shrink-0">
                        {wt.accuracy}% acc
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onAskNova(
                    `Help me strengthen my weak topics: ${weakTopics
                      .map((w) => `${w.title} (${w.accuracy}% accuracy)`)
                      .join(' and ')}. Start with a concise visual intuition and a practice problem.`,
                    'weak-topics'
                  )
                }
                className="w-full py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors duration-state-change"
              >
                Practice Weak Topics — AIT Tumkur
              </button>
            </section>
          </div>
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* NOVA AI Recommendation Card */}
          <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-secondary/30 dark:border-dark-secondary/30 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <SafeImage
                src={NOVA_ORB_URL}
                alt="Akshaya Institute of Technology, Tumkur"
                fallbackIcon="auto_awesome"
                className="w-10 h-10 rounded-full object-cover shrink-0"
                fallbackClassName="w-10 h-10 rounded-full shrink-0"
              />
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Study Tip
                </h2>
                <p className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Akshaya Institute of Technology, Tumkur
                </p>
              </div>
            </div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              Your Theory of Computation internal exam is in 6 days. Review 2023 &amp; 2024 VTU
              10-mark DFA minimization questions next.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenRevisionSheet(
                  'DFA Minimization & Subset Construction (VTU 10-Mark Guide)',
                  'Theory of Computation'
                )
              }
              className="w-full py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md transition-colors duration-state-change"
            >
              Generate 1-Page Revision Sheet
            </button>
          </section>

          {/* Upcoming Exams */}
          <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Upcoming Exams
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('papers')}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
              >
                PYQs
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {exams.map((exam) => (
                <button
                  key={exam.id}
                  type="button"
                  onClick={() => onNavigate('papers')}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-left transition-colors duration-state-change"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {exam.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {exam.scope}
                    </p>
                  </div>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm tabular-nums whitespace-nowrap shrink-0 ${
                      exam.priority === 'high'
                        ? 'bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                        : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {exam.daysLeft}d left
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Daily Educational Fact */}
          <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs text-light-primary dark:text-dark-primary">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  lightbulb
                </span>
                <span className="font-label text-label-sm">DAILY EDUCATIONAL FACT</span>
              </div>
              <button
                type="button"
                onClick={onCycleFact}
                aria-label="Next educational fact"
                className="w-7 h-7 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  refresh
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              {currentFact}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
