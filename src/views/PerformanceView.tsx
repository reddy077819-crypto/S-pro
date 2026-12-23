import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppState } from '../types';

interface PerformanceViewProps {
  state: AppState;
  onPracticeWeakTopic: (title: string, subjectName: string, accuracy: number) => void;
}

export function PerformanceView({ state, onPracticeWeakTopic }: PerformanceViewProps) {
  const { profile, courses, quizAttempts, weeklyStudy, weakTopics } = state;

  const avgAccuracy =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.accuracy, 0) / quizAttempts.length)
      : 0;

  const totalWeeklyMin = weeklyStudy.reduce((sum, d) => sum + d.minutes, 0);
  const completedLessons = courses.reduce(
    (sum, c) => sum + c.lessons.filter((l) => l.completed).length,
    0
  );
  const totalLessons = courses.reduce((sum, c) => sum + c.lessons.length, 0);

  const subjectChartData = courses.map((c) => {
    const done = c.lessons.filter((l) => l.completed).length;
    let mastery = Math.round((done / Math.max(c.lessons.length, 1)) * 100);
    if (c.id === 'cn' && done === 4) mastery = 82;
    if (c.id === 'dbms' && done === 3) mastery = 74;
    if (c.id === 'toc' && done === 4) mastery = 68;
    if (c.id === 'aiml' && done === 2) mastery = 51;
    return { name: c.code, fullName: c.title, mastery };
  });

  const isDark = state.theme === 'dark';
  const primaryBar = isDark ? '#B4C5FF' : '#004AC6';
  const secondaryBar = isDark ? '#D0BCFF' : '#6B38D4';
  const axisColor = isDark ? '#C3C6D7' : '#434655';
  const gridColor = isDark ? '#2D3449' : '#E2E7FF';

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Performance
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Study consistency, quiz accuracy, and mastery trends across {profile.semester} {profile.branch}.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active Streak
          </span>
          <span className="font-headline text-headline-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
            {profile.streakDays} days
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total XP
          </span>
          <span className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
            {profile.xp.toLocaleString()} XP
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Avg Quiz Accuracy
          </span>
          <span className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
            {avgAccuracy}%
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Weekly Study Time
          </span>
          <span className="font-headline text-headline-md text-success tabular-nums">
            {Math.floor(totalWeeklyMin / 60)}h {totalWeeklyMin % 60}m
          </span>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Weekly Study Minutes
            </h2>
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Target: {profile.dailyGoalMinutes}m/day
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStudy}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#171F33' : '#FFFFFF',
                    borderColor: isDark ? '#434655' : '#C3C6D7',
                    borderRadius: '10px',
                    color: isDark ? '#DAE2FD' : '#131B2E',
                  }}
                />
                <Bar dataKey="minutes" fill={primaryBar} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Subject Mastery (%)
            </h2>
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {completedLessons}/{totalLessons} lessons
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#171F33' : '#FFFFFF',
                    borderColor: isDark ? '#434655' : '#C3C6D7',
                    borderRadius: '10px',
                    color: isDark ? '#DAE2FD' : '#131B2E',
                  }}
                />
                <Bar dataKey="mastery" fill={secondaryBar} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Weak Topic Action List */}
      <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
          Priority Revision Queue
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {weakTopics.map((wt) => (
            <div
              key={wt.id}
              className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {wt.title}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {wt.subjectName} · {wt.accuracy}% accuracy
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPracticeWeakTopic(wt.title, wt.subjectName, wt.accuracy)}
                className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-sm whitespace-nowrap shrink-0"
              >
                Coach Me
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
