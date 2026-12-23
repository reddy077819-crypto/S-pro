import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface LoginViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function LoginView({ theme, onToggleTheme }: LoginViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the sign-in popup. Allow popups for this site and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in with Google right now.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="px-gutter-md lg:px-gutter-xl py-gutter-md flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary shrink-0">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              school
            </span>
          </div>
          <span className="font-headline text-title-lg tracking-tight whitespace-nowrap">
            LEARNIX
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          {/* Left Institutional Overview */}
          <section className="lg:col-span-7 flex flex-col justify-center gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
                Akshaya Institute of Technology, Tumkur
              </p>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Your personalized VTU study workspace
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
                Access 5th Semester Information Science notes, previous-year question papers, interactive quizzes, flashcards, study planner, and the Akshaya Institute of Technology, Tumkur smart study assistant.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-xs">
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                  menu_book
                </span>
                <p className="font-title text-title-md">Notes &amp; PYQs</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Organized by VTU modules and exam year
                </p>
              </div>
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-lg text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  auto_awesome
                </span>
                <p className="font-title text-title-md">Revision Help</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  10-mark answers, revision sheets &amp; quizzes
                </p>
              </div>
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-lg text-success" aria-hidden="true">
                  cloud_done
                </span>
                <p className="font-title text-title-md">Synced Progress</p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tasks, bookmarks, streaks &amp; XP saved securely
                </p>
              </div>
            </div>
          </section>

          {/* Right Sign-In Card */}
          <section className="lg:col-span-5 flex items-center">
            <div className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Student Sign In
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sign in with your Google account to access your LEARNIX dashboard for Akshaya Institute of Technology, Tumkur.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-gutter-md rounded-md bg-light-error-container/70 dark:bg-dark-error-container/40 border border-light-error/30 dark:border-dark-error/30 font-body text-body-sm text-light-on-error-container dark:text-dark-on-error-container"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md min-h-[48px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container font-label text-label-lg disabled:opacity-60 transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {signingIn ? 'progress_activity' : 'login'}
                </span>
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
                Your profile, study tasks, and bookmarks are kept private to your account.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="px-gutter-md lg:px-gutter-xl py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        LEARNIX · Akshaya Institute of Technology, Tumkur · VTU Student Portal
      </footer>
    </div>
  );
}
