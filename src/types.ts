export type NavSection =
  | 'home'
  | 'nova'
  | 'courses'
  | 'library'
  | 'quizzes'
  | 'papers'
  | 'flashcards'
  | 'planner'
  | 'explore'
  | 'performance'
  | 'bookmarks'
  | 'settings';

export type NovaMode = 'chat' | 'revision' | 'solve' | 'weak-topics';

export interface StudentProfile {
  name: string;
  semester: string;
  branch: string;
  college: string;
  university: string;
  dailyGoalMinutes: number;
  streakDays: number;
  xp: number;
  avatarUrl: string;
}

export interface LessonItem {
  id: string;
  title: string;
  durationMin: number;
  module: string;
  completed: boolean;
  summary: string;
  keyPoints: string[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  accent: 'primary' | 'secondary' | 'warning';
  instructor: string;
  credits: number;
  currentModule: string;
  remainingMin: number;
  lessons: LessonItem[];
}

export interface StudyNote {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  type: 'Notes' | 'Formula Sheet' | 'Textbook' | 'Uploaded PDF' | 'Revision Sheet';
  module: string;
  readTimeMin: number;
  updatedAt: string;
  content: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface QuizDeck {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  durationMin: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  deckId: string;
  title: string;
  subjectId: string;
  subjectName: string;
  score: number;
  total: number;
  accuracy: number;
  xpEarned: number;
  completedAt: string;
  weakTopics: string[];
}

export interface QuestionPaperItem {
  id: string;
  number: string;
  marks: number;
  module: string;
  question: string;
  outline: string;
}

export interface QuestionPaper {
  id: string;
  subjectId: string;
  subjectName: string;
  code: string;
  year: string;
  examType: 'VTU Main Exam' | 'CIE-1' | 'CIE-2' | 'Model Paper';
  duration: string;
  maxMarks: number;
  questions: QuestionPaperItem[];
}

export interface Flashcard {
  id: string;
  deckId: string;
  subjectId: string;
  front: string;
  back: string;
  hint?: string;
  confidence: 'new' | 'again' | 'hard' | 'good' | 'easy';
  reviews: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  time: string;
  day: 'Today' | 'Tomorrow' | 'This Week';
  durationMin: number;
  completed: boolean;
}

export interface UpcomingExam {
  id: string;
  title: string;
  subjectId: string;
  scope: string;
  dateLabel: string;
  daysLeft: number;
  priority: 'high' | 'normal';
}

export interface WeakTopic {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  accuracy: number;
}

export interface BookmarkItem {
  id: string;
  itemId: string;
  kind: 'note' | 'paper' | 'lesson' | 'assistant';
  title: string;
  subtitle: string;
  content?: string;
  savedAt: string;
}

export interface NovaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: NovaMode;
  subject?: string;
}

export interface ExploreTopic {
  id: string;
  title: string;
  category: string;
  subjectName: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  readTime: string;
  description: string;
  prompt: string;
}

export interface WeeklyStudyPoint {
  day: string;
  minutes: number;
  quizzes: number;
}

export interface AppState {
  profile: StudentProfile;
  theme: 'light' | 'dark';
  dailyMinutesDone: number;
  courses: Course[];
  notes: StudyNote[];
  quizDecks: QuizDeck[];
  quizAttempts: QuizAttempt[];
  papers: QuestionPaper[];
  flashcards: Flashcard[];
  tasks: StudyTask[];
  exams: UpcomingExam[];
  weakTopics: WeakTopic[];
  bookmarks: BookmarkItem[];
  novaMessages: NovaMessage[];
  weeklyStudy: WeeklyStudyPoint[];
  factIndex: number;
  lastContinueLessonId: string;
}
