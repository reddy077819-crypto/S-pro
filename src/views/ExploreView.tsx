import { useState } from 'react';
import { EXPLORE_TOPICS } from '../data/seedData';

interface ExploreViewProps {
  onLearnTopic: (prompt: string, subjectName: string) => void;
}

export function ExploreView({ onLearnTopic }: ExploreViewProps) {
  const [category, setCategory] = useState('All');
  const [customTopic, setCustomTopic] = useState('');

  const categories = ['All', ...Array.from(new Set(EXPLORE_TOPICS.map((t) => t.category)))];
  const visible =
    category === 'All' ? EXPLORE_TOPICS : EXPLORE_TOPICS.filter((t) => t.category === category);

  const handleLearnCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopic.trim()) return;
    onLearnTopic(
      `Teach me "${customTopic.trim()}" from first principles with a clear analogy, a structured breakdown, an ASCII diagram if helpful, and 2 quick self-check questions.`,
      'All 5th Sem Subjects'
    );
    setCustomTopic('');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Explore
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Discover deep dives across automata, networking, databases, and machine learning.
        </p>
      </div>

      {/* Learn any new topic bar */}
      <form
        onSubmit={handleLearnCustom}
        className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-secondary/30 dark:border-dark-secondary/30 p-gutter-lg flex flex-col sm:flex-row gap-gutter-sm"
      >
        <input
          type="text"
          value={customTopic}
          onChange={(e) => setCustomTopic(e.target.value)}
          placeholder="What new topic do you want to master? (e.g., B+ Trees, Raft Consensus)"
          className="flex-1 px-gutter-md py-gutter-sm min-h-[42px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[42px] rounded-md bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:bg-light-secondary-container dark:hover:bg-dark-secondary-container font-label text-label-md whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            auto_awesome
          </span>
          <span>Learn with AIT Tumkur</span>
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-gutter-md py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
              category === cat
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Topic Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        {visible.map((topic) => (
          <article
            key={topic.id}
            className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {topic.category} · {topic.difficulty} · {topic.readTime}
              </p>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {topic.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {topic.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLearnTopic(topic.prompt, topic.subjectName)}
              className="w-full py-gutter-sm min-h-[40px] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary font-label text-label-md transition-colors duration-state-change"
            >
              Start Guided Lesson
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
