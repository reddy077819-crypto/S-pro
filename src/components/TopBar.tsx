import type { StudentProfile } from '../types';

interface TopBarProps {
  profile: StudentProfile;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSpotlight: () => void;
  onOpenPerformance: () => void;
}

export function TopBar({
  profile,
  theme,
  onToggleTheme,
  onOpenSpotlight,
  onOpenPerformance,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 bg-light-surface/85 dark:bg-dark-surface/85 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md lg:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
      <button
        type="button"
        onClick={onOpenSpotlight}
        className="flex-1 max-w-xl flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change"
      >
        <span className="flex items-center gap-gutter-sm min-w-0">
          <span
            className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary shrink-0"
            aria-hidden="true"
          >
            search
          </span>
          <span className="font-body text-body-md truncate">
            Search Akshaya Institute of Technology, Tumkur notes, PYQs...
          </span>
        </span>
        <kbd className="hidden sm:inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
          Cmd+K
        </kbd>
      </button>

      <div className="flex items-center gap-gutter-sm shrink-0">
        <button
          type="button"
          onClick={onOpenPerformance}
          title="View study streak and weekly progress"
          className="hidden sm:flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[36px] rounded-full bg-light-tertiary-container/15 dark:bg-dark-tertiary/15 text-light-tertiary dark:text-dark-tertiary tabular-nums hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap shrink-0"
        >
          <span
            className="material-symbols-outlined text-title-md"
            aria-hidden="true"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            local_fire_department
          </span>
          <span className="font-label text-label-md">{profile.streakDays}d</span>
        </button>
        <button
          type="button"
          onClick={onOpenPerformance}
          title="View XP and quiz performance"
          className="hidden sm:flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[36px] rounded-full bg-light-secondary/10 dark:bg-dark-secondary/15 text-light-secondary dark:text-dark-secondary tabular-nums hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            bolt
          </span>
          <span className="font-label text-label-md">{profile.xp.toLocaleString()} XP</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </div>
    </header>
  );
}
