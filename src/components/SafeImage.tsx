import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackIcon,
  fallbackLabel,
  fallbackClassName = '',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-light-primary/20 via-light-secondary/20 to-light-primary-container/25 dark:from-dark-primary/25 dark:via-dark-secondary/25 dark:to-dark-primary-container/20 text-light-primary dark:text-dark-primary font-headline font-semibold select-none ${fallbackClassName || className}`}
      >
        {fallbackLabel ? (
          <span className="text-label-md">{fallbackLabel}</span>
        ) : (
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            {fallbackIcon}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
