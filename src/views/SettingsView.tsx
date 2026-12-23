import { useState } from 'react';
import type { AppState, StudentProfile } from '../types';
import { SafeImage } from '../components/SafeImage';

interface SettingsViewProps {
  profile: StudentProfile;
  userEmail?: string | null;
  theme: 'light' | 'dark';
  fullState: AppState;
  onUpdateProfile: (next: Partial<StudentProfile>) => void;
  onToggleTheme: () => void;
  onResetData: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  profile,
  userEmail,
  theme,
  fullState,
  onUpdateProfile,
  onToggleTheme,
  onResetData,
  onSignOut,
}: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [semester, setSemester] = useState(profile.semester);
  const [branch, setBranch] = useState(profile.branch);
  const [college, setCollege] = useState(profile.college);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [savedFlag, setSavedFlag] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: name.trim() || profile.name,
      semester: semester.trim() || profile.semester,
      branch: branch.trim() || profile.branch,
      college: college.trim() || profile.college,
      dailyGoalMinutes: Math.max(15, Math.min(360, Number(dailyGoalMinutes) || 60)),
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learnix-study-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Settings
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Customize your academic profile, daily study target, and appearance.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-md">
          <SafeImage
            src={profile.avatarUrl}
            alt={profile.name}
            fallbackIcon="person"
            fallbackLabel={initials}
            className="w-16 h-16 rounded-full object-cover shrink-0"
            fallbackClassName="w-16 h-16 rounded-full shrink-0"
          />
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {profile.name}
            </h2>
            <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {profile.semester} {profile.branch} · {profile.college} ({profile.university})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Full Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Semester
            <input
              type="text"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Branch
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            College
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Daily Study Goal (minutes)
            <input
              type="number"
              min={15}
              max={360}
              step={5}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(Number(e.target.value) || 60)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            />
          </label>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="submit"
            className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            Save Profile
          </button>
          {savedFlag && (
            <span className="font-label text-label-sm text-success">Profile saved!</span>
          )}
        </div>
      </form>

      {/* Appearance & Data */}
      <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
          Preferences &amp; Data
        </h2>
        <div className="flex items-center justify-between gap-gutter-md py-gutter-xs border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Color Theme
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-gutter-md py-gutter-sm min-h-[38px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm"
          >
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Local Study Data
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Export your notes, quizzes, and progress or restore the initial demo dataset.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleExport}
              className="px-gutter-md py-gutter-sm min-h-[38px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={onResetData}
              className="px-gutter-md py-gutter-sm min-h-[38px] rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm"
            >
              Reset Defaults
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Signed-in Account
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {userEmail || 'Google account connected'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[38px] rounded-md border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error font-label text-label-sm hover:bg-light-error-container/30 dark:hover:bg-dark-error-container/25 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
