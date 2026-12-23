import { useEffect, useState } from 'react';
import type { Course, QuizAttempt, QuizDeck } from '../types';
import { callNovaQuiz } from '../utils/novaApi';

interface QuizzesViewProps {
  quizDecks: QuizDeck[];
  quizAttempts: QuizAttempt[];
  courses: Course[];
  initialDeckId?: string | null;
  onClearInitialDeck: () => void;
  onAddQuizDeck: (deck: QuizDeck) => void;
  onCompleteQuiz: (attempt: Omit<QuizAttempt, 'id' | 'completedAt'>) => void;
  onAskNova: (prompt: string, subject: string) => void;
}

export function QuizzesView({
  quizDecks,
  quizAttempts,
  courses,
  initialDeckId,
  onClearInitialDeck,
  onAddQuizDeck,
  onCompleteQuiz,
  onAskNova,
}: QuizzesViewProps) {
  const [activeDeck, setActiveDeck] = useState<QuizDeck | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);

  // AI Quiz generator state
  const [genSubject, setGenSubject] = useState(courses[0]?.id || 'cn');
  const [genTopic, setGenTopic] = useState('CIDR Subnetting & TCP Congestion Control');
  const [genDifficulty, setGenDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [genCount, setGenCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const startDeck = (deck: QuizDeck) => {
    setActiveDeck(deck);
    setCurrentIdx(0);
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(deck.durationMin * 60);
  };

  useEffect(() => {
    if (initialDeckId) {
      const found = quizDecks.find((d) => d.id === initialDeckId);
      if (found) startDeck(found);
      onClearInitialDeck();
    }
  }, [initialDeckId, quizDecks, onClearInitialDeck]);

  useEffect(() => {
    if (!activeDeck || submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeDeck, submitted]);

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');
    const course = courses.find((c) => c.id === genSubject) ?? courses[0];
    setGenerating(true);
    try {
      const res = await callNovaQuiz({
        subject: course.title,
        topic: genTopic.trim() || 'Core Concepts',
        difficulty: genDifficulty,
        count: genCount,
      });
      const deck: QuizDeck = {
        id: `quiz-ai-${Date.now()}`,
        title: res.title,
        subjectId: course.id,
        subjectName: course.title,
        difficulty: genDifficulty,
        durationMin: Math.max(4, res.questions.length + 1),
        questions: res.questions.map((q, idx) => ({
          id: `aiq-${Date.now()}-${idx}`,
          ...q,
        })),
      };
      onAddQuizDeck(deck);
      startDeck(deck);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activeDeck) return;
    setSubmitted(true);
    let score = 0;
    const missedTopics = new Set<string>();
    activeDeck.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        score += 1;
      } else {
        missedTopics.add(q.topic);
      }
    });
    const accuracy = Math.round((score / Math.max(activeDeck.questions.length, 1)) * 100);
    const xpEarned = Math.max(20, score * 15);
    onCompleteQuiz({
      deckId: activeDeck.id,
      title: activeDeck.title,
      subjectId: activeDeck.subjectId,
      subjectName: activeDeck.subjectName,
      score,
      total: activeDeck.questions.length,
      accuracy,
      xpEarned,
      weakTopics: Array.from(missedTopics),
    });
  };

  if (activeDeck) {
    const q = activeDeck.questions[currentIdx];
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');
    const selectedOption = answers[currentIdx];
    const totalScore = activeDeck.questions.reduce(
      (acc, item, i) => (answers[i] === item.correctIndex ? acc + 1 : acc),
      0
    );
    const accuracy = Math.round((totalScore / Math.max(activeDeck.questions.length, 1)) * 100);

    return (
      <div className="max-w-3xl mx-auto flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setActiveDeck(null)}
            className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>All Quizzes</span>
          </button>
          <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
            {mm}:{ss} remaining
          </span>
        </div>

        {submitted ? (
          <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <p className="font-label text-label-sm text-success">Quiz Complete</p>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {activeDeck.title}
                </h2>
              </div>
              <div className="text-right">
                <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {totalScore}/{activeDeck.questions.length}
                </p>
                <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {accuracy}% accuracy · +{Math.max(20, totalScore * 15)} XP
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {activeDeck.questions.map((item, idx) => {
                const picked = answers[idx];
                const correct = picked === item.correctIndex;
                return (
                  <div
                    key={item.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {idx + 1}. {item.prompt}
                      </p>
                      <span
                        className={`font-label text-label-sm shrink-0 ${
                          correct ? 'text-success' : 'text-light-error dark:text-dark-error'
                        }`}
                      >
                        {correct ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Answer: <strong className="text-light-on-surface dark:text-dark-on-surface">{item.options[item.correctIndex]}</strong>
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.explanation}
                    </p>
                    {!correct && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskNova(
                            `Explain why "${item.options[item.correctIndex]}" is the correct answer to: "${item.prompt}" (${activeDeck.subjectName}).`,
                            activeDeck.subjectName
                          )
                        }
                        className="self-start mt-1 font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
                      >
                        Ask AIT Tumkur to explain
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={() => startDeck(activeDeck)}
                className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Retry Quiz
              </button>
              <button
                type="button"
                onClick={() => setActiveDeck(null)}
                className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
              >
                Back to Quizzes
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                <span>
                  Question {currentIdx + 1} of {activeDeck.questions.length} · {q.topic}
                </span>
                <span>{activeDeck.difficulty}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter"
                  style={{ width: `${((currentIdx + 1) / activeDeck.questions.length) * 100}%` }}
                />
              </div>
            </div>

            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface text-pretty">
              {q.prompt}
            </h2>

            <div className="flex flex-col gap-gutter-sm">
              {q.options.map((opt, oi) => {
                const picked = selectedOption === oi;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: oi }))}
                    className={`p-gutter-md rounded-md border text-left flex items-center gap-gutter-sm transition-colors duration-state-change ${
                      picked
                        ? 'bg-light-primary/10 dark:bg-dark-primary/15 border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container border-transparent hover:border-light-outline-variant dark:hover:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="font-mono text-label-sm w-6 h-6 rounded-sm bg-light-surface-container-highest dark:bg-dark-surface-container-highest flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + oi)}
                    </span>
                    <span className="font-body text-body-md">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-gutter-xs">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md disabled:opacity-40"
              >
                Previous
              </button>
              {currentIdx < activeDeck.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-success text-on-success font-label text-label-md"
                >
                  Submit Quiz
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Quizzes
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Practice curated VTU checkpoints or generate custom MCQs — Akshaya Institute of Technology, Tumkur.
        </p>
      </div>

      {/* AI Quiz Generator */}
      <form
        onSubmit={handleGenerateQuiz}
        className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-secondary/30 dark:border-dark-secondary/30 p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-title-lg text-light-secondary dark:text-dark-secondary"
            aria-hidden="true"
          >
            auto_awesome
          </span>
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Generate Custom Quiz (AIT Tumkur)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm">
          <select
            value={genSubject}
            onChange={(e) => setGenSubject(e.target.value)}
            className="md:col-span-3 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder="Topic (e.g., Pumping Lemma, SQL Joins)"
            className="md:col-span-5 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
          <select
            value={genDifficulty}
            onChange={(e) => setGenDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
            className="md:col-span-2 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
          <select
            value={genCount}
            onChange={(e) => setGenCount(Number(e.target.value))}
            className="md:col-span-2 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            <option value={5}>5 MCQs</option>
            <option value={8}>8 MCQs</option>
            <option value={10}>10 MCQs</option>
          </select>
        </div>

        {genError && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error">{genError}</p>
        )}

        <div>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md disabled:opacity-60 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              bolt
            </span>
            <span>{generating ? 'Generating MCQs...' : 'Generate & Start Quiz'}</span>
          </button>
        </div>
      </form>

      {/* Quiz Deck Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {quizDecks.map((deck) => (
          <article
            key={deck.id}
            className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {deck.subjectName} · {deck.difficulty} · {deck.durationMin} min
              </p>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {deck.title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {deck.questions.length} multiple-choice questions
              </p>
            </div>
            <button
              type="button"
              onClick={() => startDeck(deck)}
              className="w-full py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container font-label text-label-md transition-colors duration-state-change"
            >
              Start Quiz
            </button>
          </article>
        ))}
      </div>

      {/* Recent Attempts */}
      <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
          Recent Attempts
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-gutter-sm pr-gutter-md">Quiz</th>
                <th className="py-gutter-sm pr-gutter-md">Subject</th>
                <th className="py-gutter-sm pr-gutter-md text-right">Score</th>
                <th className="py-gutter-sm pr-gutter-md text-right">Accuracy</th>
                <th className="py-gutter-sm text-right">Date</th>
              </tr>
            </thead>
            <tbody>
              {quizAttempts.map((att) => (
                <tr
                  key={att.id}
                  className="border-b last:border-b-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 font-body text-body-md"
                >
                  <td className="py-gutter-sm pr-gutter-md text-light-on-surface dark:text-dark-on-surface">
                    {att.title}
                  </td>
                  <td className="py-gutter-sm pr-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {att.subjectName}
                  </td>
                  <td className="py-gutter-sm pr-gutter-md text-right font-mono tabular-nums">
                    {att.score}/{att.total}
                  </td>
                  <td
                    className={`py-gutter-sm pr-gutter-md text-right font-mono tabular-nums ${
                      att.accuracy >= 75 ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {att.accuracy}%
                  </td>
                  <td className="py-gutter-sm text-right font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {att.completedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
