export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const icon =
    toast.tone === 'success'
      ? 'check_circle'
      : toast.tone === 'error'
      ? 'error'
      : 'info';

  const toneClass =
    toast.tone === 'success'
      ? 'text-success'
      : toast.tone === 'error'
      ? 'text-light-error dark:text-dark-error'
      : 'text-light-primary dark:text-dark-primary';

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm">
      <div
        role="status"
        className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-lg"
      >
        <span className={`material-symbols-outlined text-title-md shrink-0 ${toneClass}`} aria-hidden="true">
          {icon}
        </span>
        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
          {toast.text}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            close
          </span>
        </button>
      </div>
    </div>
  );
}
