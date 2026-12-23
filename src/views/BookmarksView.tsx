import type { BookmarkItem } from '../types';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  onOpenBookmark: (item: BookmarkItem) => void;
  onRemoveBookmark: (id: string) => void;
}

export function BookmarksView({
  bookmarks,
  onOpenBookmark,
  onRemoveBookmark,
}: BookmarksViewProps) {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Bookmarks
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {bookmarks.length} saved study items for quick exam-week revision.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No bookmarks saved yet. Tap the bookmark icon on any lesson, note, question paper, or study answer.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {bookmarks.map((bm) => (
            <article
              key={bm.id}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-label text-label-sm text-light-primary dark:text-dark-primary capitalize">
                  {bm.kind} · Saved {bm.savedAt}
                </p>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {bm.title}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {bm.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => onOpenBookmark(bm)}
                  className="px-gutter-md py-gutter-xs min-h-[36px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
