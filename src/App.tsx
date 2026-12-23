import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Sidebar } from './components/Sidebar';
import { SpotlightModal } from './components/SpotlightModal';
import { Toast, type ToastMessage } from './components/Toast';
import { TopBar } from './components/TopBar';
import { INITIAL_STATE } from './data/seedData';
import { auth } from './firebase';
import {
  addRemoteBookmark,
  loadOrCreateUserData,
  removeRemoteBookmark,
  removeRemoteTask,
  syncProfileFields,
  syncProgressMetrics,
  toggleRemoteTask,
  upsertRemoteTask,
} from './services/userStore';
import type {
  AppState,
  BookmarkItem,
  Flashcard,
  NavSection,
  NovaMessage,
  NovaMode,
  QuizAttempt,
  QuizDeck,
  StudentProfile,
  StudyNote,
  StudyTask,
} from './types';
import { BookmarksView } from './views/BookmarksView';
import { CoursesView } from './views/CoursesView';
import { DashboardView } from './views/DashboardView';
import { ExploreView } from './views/ExploreView';
import { FlashcardsView } from './views/FlashcardsView';
import { LibraryView } from './views/LibraryView';
import { LoginView } from './views/LoginView';
import { NovaView } from './views/NovaView';
import { PapersView } from './views/PapersView';
import { PerformanceView } from './views/PerformanceView';
import { PlannerView } from './views/PlannerView';
import { QuizzesView } from './views/QuizzesView';
import { SettingsView } from './views/SettingsView';

const THEME_KEY = 'learnix_theme_v1';

function storageKeyFor(uid: string): string {
  return `learnix_ait_v2_${uid}`;
}

function loadTheme(): 'light' | 'dark' {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadLocalUserState(uid: string, theme: 'light' | 'dark'): AppState {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(uid));
    if (!raw) return { ...INITIAL_STATE, theme };
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      theme,
      profile: {
        ...INITIAL_STATE.profile,
        ...(parsed.profile ?? {}),
      },
    };
  } catch {
    return { ...INITIAL_STATE, theme };
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  const [state, setState] = useState<AppState>(() => ({ ...INITIAL_STATE, theme: loadTheme() }));
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [courseFocus, setCourseFocus] = useState<{ courseId?: string; lessonId?: string }>({});
  const [noteFocusId, setNoteFocusId] = useState<string | undefined>(undefined);
  const [quizDeckFocusId, setQuizDeckFocusId] = useState<string | null>(null);
  const [pendingNova, setPendingNova] = useState<{
    prompt: string;
    mode?: NovaMode;
    subject?: string;
    isRevisionSheet?: boolean;
  } | null>(null);

  const progressSyncTimer = useRef<number | null>(null);
  const userLoadedRef = useRef<string | null>(null);

  // Sync light/dark class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
      html.classList.remove('light');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  // Auth readiness listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        userLoadedRef.current = null;
        setLoadingUserData(false);
        return;
      }

      if (userLoadedRef.current === nextUser.uid) return;
      userLoadedRef.current = nextUser.uid;
      setLoadingUserData(true);

      const localSeed = loadLocalUserState(nextUser.uid, loadTheme());
      setState(localSeed);

      try {
        const remote = await loadOrCreateUserData(nextUser, {
          profile: {
            ...localSeed.profile,
            name: nextUser.displayName || localSeed.profile.name,
            avatarUrl: nextUser.photoURL || localSeed.profile.avatarUrl,
            college: 'Akshaya Institute of Technology, Tumkur',
          },
          dailyMinutesDone: localSeed.dailyMinutesDone,
          tasks: localSeed.tasks,
          bookmarks: localSeed.bookmarks,
        });
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            ...remote.profile,
          },
          dailyMinutesDone: remote.dailyMinutesDone,
          tasks: remote.tasks,
          bookmarks: remote.bookmarks,
        }));
      } catch (err) {
        notify('Signed in — cloud sync is unavailable right now.', 'error');
        console.error(err);
      } finally {
        setLoadingUserData(false);
      }
    });

    return () => unsub();
  }, [notify]);

  // Persist user-scoped workspace state locally
  useEffect(() => {
    if (!user) return;
    try {
      window.localStorage.setItem(storageKeyFor(user.uid), JSON.stringify({ ...state, theme }));
    } catch {
      // Ignore quota errors
    }
  }, [state, theme, user]);

  // Debounced sync of XP & daily study minutes to Firestore
  const scheduleProgressSync = useCallback(
    (uid: string, xp: number, dailyMinutesDone: number) => {
      if (progressSyncTimer.current !== null) {
        window.clearTimeout(progressSyncTimer.current);
      }
      progressSyncTimer.current = window.setTimeout(() => {
        void syncProgressMetrics(uid, xp, dailyMinutesDone).catch((err) => {
          console.error(err);
        });
      }, 1500);
    },
    []
  );

  // Global Cmd+K / Ctrl+K / Escape handler
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen(true);
      } else if (e.key === 'Escape') {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setState((s) => ({ ...s, theme: next }));
      return next;
    });
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveSection('home');
      setSpotlightOpen(false);
      notify('Signed out');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sign out.', 'error');
    }
  };

  if (!authReady || (user && loadingUserData)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
        <div className="w-11 h-11 rounded-md bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            school
          </span>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Loading LEARNIX — Akshaya Institute of Technology, Tumkur...
        </p>
      </div>
    );
  }

  if (!user) {
    return <LoginView theme={theme} onToggleTheme={toggleTheme} />;
  }

  const handleAskNova = (
    prompt: string,
    mode: NovaMode = 'chat',
    subject?: string,
    isRevisionSheet = false
  ) => {
    setPendingNova({ prompt, mode, subject, isRevisionSheet });
    setActiveSection('nova');
  };

  const handleOpenRevisionSheet = (topic: string, subject: string) => {
    handleAskNova(topic, 'revision', subject, true);
  };

  const handleResumeCourse = (courseId: string, lessonId?: string) => {
    setCourseFocus({ courseId, lessonId });
    setActiveSection('courses');
  };

  const handleStartDailyQuiz = () => {
    setQuizDeckFocusId(state.quizDecks[0]?.id ?? null);
    setActiveSection('quizzes');
  };

  const handleToggleLessonComplete = (courseId: string, lessonId: string) => {
    let newlyCompleted = false;
    setState((prev) => {
      const courses = prev.courses.map((c) => {
        if (c.id !== courseId) return c;
        return {
          ...c,
          lessons: c.lessons.map((l) => {
            if (l.id !== lessonId) return l;
            newlyCompleted = !l.completed;
            return { ...l, completed: !l.completed };
          }),
        };
      });
      const nextXp = Math.max(0, prev.profile.xp + (newlyCompleted ? 30 : -10));
      const nextMin = prev.dailyMinutesDone + (newlyCompleted ? 15 : 0);
      scheduleProgressSync(user.uid, nextXp, nextMin);
      return {
        ...prev,
        courses,
        lastContinueLessonId: lessonId,
        dailyMinutesDone: nextMin,
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
    if (newlyCompleted) {
      notify('Lesson completed! +30 XP & +15 min logged', 'success');
    }
  };

  const handleToggleTask = (taskId: string) => {
    let completedNow = false;
    setState((prev) => {
      const tasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        completedNow = !t.completed;
        return { ...t, completed: !t.completed };
      });
      const toggled = prev.tasks.find((t) => t.id === taskId);
      const minsDelta = toggled ? (completedNow ? Math.min(toggled.durationMin, 20) : 0) : 0;
      const nextXp = prev.profile.xp + (completedNow ? 15 : 0);
      const nextMin = prev.dailyMinutesDone + minsDelta;

      if (toggled) {
        void toggleRemoteTask(user.uid, taskId, completedNow).catch(() => {
          void upsertRemoteTask(user.uid, { ...toggled, completed: completedNow }).catch(console.error);
        });
      }
      scheduleProgressSync(user.uid, nextXp, nextMin);

      return {
        ...prev,
        tasks,
        dailyMinutesDone: nextMin,
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
    if (completedNow) {
      notify('Study block completed! +15 XP', 'success');
    }
  };

  const handleAddTask = (task: Omit<StudyTask, 'id' | 'completed'>) => {
    const newTask: StudyTask = {
      ...task,
      id: `task-${Date.now()}`,
      completed: false,
    };
    setState((prev) => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
    }));
    void upsertRemoteTask(user.uid, newTask).catch(console.error);
    notify('Study block scheduled', 'success');
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    void removeRemoteTask(user.uid, taskId).catch(console.error);
  };

  const handleLogFocusMinutes = (minutes: number) => {
    setState((prev) => {
      const nextXp = prev.profile.xp + minutes;
      const nextMin = prev.dailyMinutesDone + minutes;
      const weeklyStudy = prev.weeklyStudy.map((w, idx) =>
        idx === prev.weeklyStudy.length - 1 ? { ...w, minutes: w.minutes + minutes } : w
      );
      scheduleProgressSync(user.uid, nextXp, nextMin);
      return {
        ...prev,
        dailyMinutesDone: nextMin,
        weeklyStudy,
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
    notify(`Logged ${minutes} focused minutes (+${minutes} XP)`, 'success');
  };

  const handleAddNote = (note: Omit<StudyNote, 'id' | 'updatedAt'>): string => {
    const newId = `note-${Date.now()}`;
    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    setState((prev) => {
      const nextXp = prev.profile.xp + 20;
      scheduleProgressSync(user.uid, nextXp, prev.dailyMinutesDone);
      return {
        ...prev,
        notes: [
          {
            ...note,
            id: newId,
            updatedAt: todayLabel,
          },
          ...prev.notes,
        ],
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
    return newId;
  };

  const handleDeleteNote = (noteId: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
    notify('Note removed');
  };

  const handleAddQuizDeck = (deck: QuizDeck) => {
    setState((prev) => ({
      ...prev,
      quizDecks: [deck, ...prev.quizDecks],
    }));
    notify('Custom quiz ready!', 'success');
  };

  const handleCompleteQuiz = (attempt: Omit<QuizAttempt, 'id' | 'completedAt'>) => {
    const dateLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    setState((prev) => {
      const nextWeak = [...prev.weakTopics];
      attempt.weakTopics.forEach((topic) => {
        const existing = nextWeak.find((w) => w.title.toLowerCase() === topic.toLowerCase());
        if (!existing && nextWeak.length < 6) {
          nextWeak.push({
            id: `wt-${Date.now()}-${topic}`,
            title: topic,
            subjectId: attempt.subjectId,
            subjectName: attempt.subjectName,
            accuracy: attempt.accuracy,
          });
        }
      });
      const nextXp = prev.profile.xp + attempt.xpEarned;
      const nextMin = prev.dailyMinutesDone + 10;
      scheduleProgressSync(user.uid, nextXp, nextMin);
      return {
        ...prev,
        quizAttempts: [
          { ...attempt, id: `att-${Date.now()}`, completedAt: dateLabel },
          ...prev.quizAttempts,
        ],
        weakTopics: nextWeak,
        dailyMinutesDone: nextMin,
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
    notify(`Quiz saved! +${attempt.xpEarned} XP earned`, 'success');
  };

  const handleRateCard = (cardId: string, confidence: Flashcard['confidence']) => {
    setState((prev) => {
      const nextXp = prev.profile.xp + (confidence === 'good' || confidence === 'easy' ? 5 : 2);
      scheduleProgressSync(user.uid, nextXp, prev.dailyMinutesDone);
      return {
        ...prev,
        flashcards: prev.flashcards.map((c) =>
          c.id === cardId ? { ...c, confidence, reviews: c.reviews + 1 } : c
        ),
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
  };

  const handleAddCards = (cards: Array<Omit<Flashcard, 'id' | 'confidence' | 'reviews'>>) => {
    setState((prev) => {
      const nextXp = prev.profile.xp + 20;
      scheduleProgressSync(user.uid, nextXp, prev.dailyMinutesDone);
      return {
        ...prev,
        flashcards: [
          ...cards.map((c, idx) => ({
            ...c,
            id: `fc-${Date.now()}-${idx}`,
            confidence: 'new' as const,
            reviews: 0,
          })),
          ...prev.flashcards,
        ],
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
  };

  const handleToggleBookmark = (item: Omit<BookmarkItem, 'id' | 'savedAt'>) => {
    let added = false;
    setState((prev) => {
      const exists = prev.bookmarks.find(
        (b) => b.kind === item.kind && b.itemId === item.itemId
      );
      if (exists) {
        void removeRemoteBookmark(user.uid, exists.id).catch(console.error);
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== exists.id),
        };
      }
      added = true;
      const savedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const created: BookmarkItem = { ...item, id: `bm-${Date.now()}`, savedAt };
      void addRemoteBookmark(user.uid, created).catch(console.error);
      return {
        ...prev,
        bookmarks: [created, ...prev.bookmarks],
      };
    });
    notify(added ? 'Saved to Bookmarks' : 'Removed from Bookmarks');
  };

  const handleOpenBookmark = (item: BookmarkItem) => {
    if (item.kind === 'note') {
      setNoteFocusId(item.itemId);
      setActiveSection('library');
    } else if (item.kind === 'paper') {
      setActiveSection('papers');
    } else if (item.kind === 'lesson') {
      const course = state.courses.find((c) => c.lessons.some((l) => l.id === item.itemId));
      handleResumeCourse(course?.id || 'toc', item.itemId);
    } else {
      setActiveSection('nova');
    }
  };

  const handleAppendNovaMessage = (msg: NovaMessage) => {
    setState((prev) => {
      const nextXp = msg.role === 'assistant' ? prev.profile.xp + 5 : prev.profile.xp;
      if (msg.role === 'assistant') {
        scheduleProgressSync(user.uid, nextXp, prev.dailyMinutesDone);
      }
      return {
        ...prev,
        novaMessages: [...prev.novaMessages, msg],
        profile: {
          ...prev.profile,
          xp: nextXp,
        },
      };
    });
  };

  const handleClearNovaMessages = () => {
    setState((prev) => ({
      ...prev,
      novaMessages: [INITIAL_STATE.novaMessages[0]],
    }));
  };

  const handleUpdateProfile = (next: Partial<StudentProfile>) => {
    setState((prev) => {
      const updated: StudentProfile = {
        ...prev.profile,
        ...next,
      };
      void syncProfileFields(user.uid, {
        displayName: updated.name,
        photoURL: updated.avatarUrl,
        semester: updated.semester,
        branch: updated.branch,
        college: updated.college,
        dailyGoalMinutes: updated.dailyGoalMinutes,
      }).catch(console.error);
      return {
        ...prev,
        profile: updated,
      };
    });
    notify('Profile saved', 'success');
  };

  const handleResetData = () => {
    window.localStorage.removeItem(storageKeyFor(user.uid));
    setState({
      ...INITIAL_STATE,
      theme,
      profile: {
        ...INITIAL_STATE.profile,
        name: user.displayName || INITIAL_STATE.profile.name,
        avatarUrl: user.photoURL || INITIAL_STATE.profile.avatarUrl,
        college: 'Akshaya Institute of Technology, Tumkur',
      },
    });
    notify('Reset local course data');
  };

  const studentContext = `${state.profile.name}, ${state.profile.semester} ${state.profile.branch}, ${state.profile.college} (${state.profile.university}). Weak topics: ${state.weakTopics
    .map((w) => `${w.title} (${w.accuracy}%)`)
    .join(', ')}.`;

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <Sidebar
        activeSection={activeSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelectSection={setActiveSection}
        onSignOut={() => void handleSignOut()}
        profile={state.profile}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        <TopBar
          profile={state.profile}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          onOpenPerformance={() => setActiveSection('performance')}
        />

        <main className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-xl py-gutter-lg flex-1">
          {activeSection === 'home' && (
            <DashboardView
              state={{ ...state, theme }}
              onNavigate={setActiveSection}
              onAskNova={(prompt, mode, subject) => handleAskNova(prompt, mode, subject)}
              onStartDailyQuiz={handleStartDailyQuiz}
              onResumeCourse={handleResumeCourse}
              onToggleTask={handleToggleTask}
              onCycleFact={() => setState((prev) => ({ ...prev, factIndex: prev.factIndex + 1 }))}
              onOpenRevisionSheet={handleOpenRevisionSheet}
            />
          )}

          {activeSection === 'nova' && (
            <NovaView
              messages={state.novaMessages}
              courses={state.courses}
              studentContext={studentContext}
              pendingRequest={pendingNova}
              onClearPending={() => setPendingNova(null)}
              onAppendMessage={handleAppendNovaMessage}
              onClearMessages={handleClearNovaMessages}
              onSaveToLibrary={handleAddNote}
              onToggleBookmark={handleToggleBookmark}
              onNotify={notify}
            />
          )}

          {activeSection === 'courses' && (
            <CoursesView
              courses={state.courses}
              initialCourseId={courseFocus.courseId}
              initialLessonId={courseFocus.lessonId}
              bookmarks={state.bookmarks}
              onToggleLessonComplete={handleToggleLessonComplete}
              onToggleBookmark={handleToggleBookmark}
              onAskNova={(prompt, subject) => handleAskNova(prompt, 'chat', subject)}
            />
          )}

          {activeSection === 'library' && (
            <LibraryView
              notes={state.notes}
              courses={state.courses}
              bookmarks={state.bookmarks}
              initialNoteId={noteFocusId}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
              onToggleBookmark={handleToggleBookmark}
              onNotify={notify}
            />
          )}

          {activeSection === 'quizzes' && (
            <QuizzesView
              quizDecks={state.quizDecks}
              quizAttempts={state.quizAttempts}
              courses={state.courses}
              initialDeckId={quizDeckFocusId}
              onClearInitialDeck={() => setQuizDeckFocusId(null)}
              onAddQuizDeck={handleAddQuizDeck}
              onCompleteQuiz={handleCompleteQuiz}
              onAskNova={(prompt, subject) => handleAskNova(prompt, 'chat', subject)}
            />
          )}

          {activeSection === 'papers' && (
            <PapersView
              papers={state.papers}
              courses={state.courses}
              bookmarks={state.bookmarks}
              onToggleBookmark={handleToggleBookmark}
              onSolveWithNova={(question, subjectName) =>
                handleAskNova(
                  `Provide a complete VTU 10-mark model exam solution for this question:\n\n${question}`,
                  'solve',
                  subjectName
                )
              }
            />
          )}

          {activeSection === 'flashcards' && (
            <FlashcardsView
              flashcards={state.flashcards}
              courses={state.courses}
              onRateCard={handleRateCard}
              onAddCards={handleAddCards}
              onNotify={notify}
            />
          )}

          {activeSection === 'planner' && (
            <PlannerView
              tasks={state.tasks}
              courses={state.courses}
              dailyMinutesDone={state.dailyMinutesDone}
              dailyGoalMinutes={state.profile.dailyGoalMinutes}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onLogFocusMinutes={handleLogFocusMinutes}
            />
          )}

          {activeSection === 'explore' && (
            <ExploreView
              onLearnTopic={(prompt, subjectName) =>
                handleAskNova(prompt, 'chat', subjectName)
              }
            />
          )}

          {activeSection === 'performance' && (
            <PerformanceView
              state={{ ...state, theme }}
              onPracticeWeakTopic={(title, subjectName, accuracy) =>
                handleAskNova(
                  `Coach me on "${title}" (${subjectName}). My current quiz accuracy is ${accuracy}%. Break it down visually and give me 2 practice questions.`,
                  'weak-topics',
                  subjectName
                )
              }
            />
          )}

          {activeSection === 'bookmarks' && (
            <BookmarksView
              bookmarks={state.bookmarks}
              onOpenBookmark={handleOpenBookmark}
              onRemoveBookmark={(id) => {
                setState((prev) => ({
                  ...prev,
                  bookmarks: prev.bookmarks.filter((b) => b.id !== id),
                }));
                void removeRemoteBookmark(user.uid, id).catch(console.error);
              }}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              profile={state.profile}
              userEmail={user.email}
              theme={theme}
              fullState={{ ...state, theme }}
              onUpdateProfile={handleUpdateProfile}
              onToggleTheme={toggleTheme}
              onResetData={handleResetData}
              onSignOut={() => void handleSignOut()}
            />
          )}
        </main>
      </div>

      <SpotlightModal
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        courses={state.courses}
        notes={state.notes}
        papers={state.papers}
        quizDecks={state.quizDecks}
        onNavigate={setActiveSection}
        onAskNova={(prompt, mode) => handleAskNova(prompt, mode ?? 'chat')}
        onOpenNote={(id) => {
          setNoteFocusId(id);
          setActiveSection('library');
        }}
        onStartQuiz={(id) => {
          setQuizDeckFocusId(id);
          setActiveSection('quizzes');
        }}
        onOpenCourse={(id) => handleResumeCourse(id)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
