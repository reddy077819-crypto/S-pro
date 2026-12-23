import { useMemo, useState } from 'react';
import type { Course, Flashcard } from '../types';
import { callNovaFlashcards } from '../utils/novaApi';

interface FlashcardsViewProps {
  flashcards: Flashcard[];
  courses: Course[];
  onRateCard: (cardId: string, confidence: Flashcard['confidence']) => void;
  onAddCards: (cards: Array<Omit<Flashcard, 'id' | 'confidence' | 'reviews'>>) => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

export function FlashcardsView({
  flashcards,
  courses,
  onRateCard,
  onAddCards,
  onNotify,
}: FlashcardsViewProps) {
  const [deckFilter, setDeckFilter] = useState('all');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [genSubject, setGenSubject] = useState(courses[2]?.id || 'toc');
  const [genTopic, setGenTopic] = useState('Regular Expressions & Pumping Lemma');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const deckCards = useMemo(() => {
    return deckFilter === 'all'
      ? flashcards
      : flashcards.filter((c) => c.subjectId === deckFilter);
  }, [flashcards, deckFilter]);

  const safeIdx = deckCards.length > 0 ? cardIdx % deckCards.length : 0;
  const activeCard = deckCards[safeIdx];

  const masteredCount = deckCards.filter(
    (c) => c.confidence === 'good' || c.confidence === 'easy'
  ).length;

  const handleRate = (conf: Flashcard['confidence']) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, conf);
    setFlipped(false);
    setCardIdx((i) => (deckCards.length > 0 ? (i + 1) % deckCards.length : 0));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');
    const course = courses.find((c) => c.id === genSubject) ?? courses[0];
    setGenerating(true);
    try {
      const cards = await callNovaFlashcards({
        subject: course.title,
        topic: genTopic.trim() || 'Key concepts',
        count: 5,
      });
      onAddCards(
        cards.map((c) => ({
          deckId: course.id,
          subjectId: course.id,
          front: c.front,
          back: c.back,
          hint: c.hint,
        }))
      );
      setDeckFilter(course.id);
      setCardIdx(0);
      setFlipped(false);
      onNotify(`Added ${cards.length} AI flashcards for ${course.shortTitle} (+20 XP)`, 'success');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Flashcard generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const subj = deckFilter === 'all' ? 'toc' : deckFilter;
    onAddCards([
      { deckId: subj, subjectId: subj, front: newFront.trim(), back: newBack.trim() },
    ]);
    setNewFront('');
    setNewBack('');
    setShowAdd(false);
    onNotify('Flashcard added to deck', 'success');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Flashcards
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Active recall spaced repetition · {masteredCount} of {deckCards.length} mastered in current view
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
        >
          {showAdd ? 'Cancel' : 'New Flashcard'}
        </button>
      </div>

      {/* Subject filter */}
      <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setDeckFilter('all');
            setCardIdx(0);
            setFlipped(false);
          }}
          className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 ${
            deckFilter === 'all'
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          All Decks ({flashcards.length})
        </button>
        {courses.slice(0, 4).map((c) => {
          const count = flashcards.filter((f) => f.subjectId === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setDeckFilter(c.id);
                setCardIdx(0);
                setFlipped(false);
              }}
              className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 tabular-nums ${
                deckFilter === c.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {c.code} ({count})
            </button>
          );
        })}
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddManual}
          className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
        >
          <input
            type="text"
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            placeholder="Front (Question or term)"
            className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
          <input
            type="text"
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            placeholder="Back (Concise answer)"
            className="px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
          <div>
            <button
              type="submit"
              className="px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Save Card
            </button>
          </div>
        </form>
      )}

      {/* 3D Flip Card Stage */}
      {activeCard ? (
        <div className="max-w-2xl mx-auto w-full flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <span>
              Card {safeIdx + 1} of {deckCards.length}
            </span>
            <span className="capitalize">Status: {activeCard.confidence}</span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label="Flip flashcard"
            className="perspective-1000 w-full h-72 text-left cursor-pointer"
          >
            <div
              className={`relative w-full h-full preserve-3d transition-transform duration-300 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Question · Click to reveal
                </span>
                <p className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface text-pretty">
                  {activeCard.front}
                </p>
                {activeCard.hint && (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hint: {activeCard.hint}
                  </p>
                )}
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-secondary/40 dark:border-dark-secondary/40 shadow-sm p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Answer
                </span>
                <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface whitespace-pre-line text-pretty">
                  {activeCard.back}
                </p>
              </div>
            </div>
          </button>

          <div className="grid grid-cols-4 gap-gutter-sm">
            {(
              [
                { id: 'again', label: 'Again', cls: 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container' },
                { id: 'hard', label: 'Hard', cls: 'bg-warning/15 text-warning' },
                { id: 'good', label: 'Good', cls: 'bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary' },
                { id: 'easy', label: 'Easy', cls: 'bg-success/15 text-success' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleRate(btn.id)}
                className={`py-gutter-sm min-h-[42px] rounded-md font-label text-label-md transition-opacity duration-state-change hover:opacity-90 ${btn.cls}`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No flashcards in this deck yet. Generate some below!
          </p>
        </div>
      )}

      {/* AI Generator */}
      <form
        onSubmit={handleGenerate}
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
            Generate Flashcard Deck (AIT Tumkur)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm">
          <select
            value={genSubject}
            onChange={(e) => setGenSubject(e.target.value)}
            className="md:col-span-4 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder="Topic for flashcards"
            className="md:col-span-5 px-gutter-md py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
          <button
            type="submit"
            disabled={generating}
            className="md:col-span-3 px-gutter-lg py-gutter-sm min-h-[40px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? 'Generating...' : 'Generate 5 Cards'}
          </button>
        </div>
        {genError && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error">{genError}</p>
        )}
      </form>
    </div>
  );
}
