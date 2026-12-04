import React from 'react';
import {ArrowLeft} from 'lucide-react';

interface BackToSuiteButtonProps {
  compact?: boolean;
  className?: string;
}

export const SUITE_URL = 'https://xivitoo.github.io/';

export const BackToSuiteButton: React.FC<BackToSuiteButtonProps> = ({
  compact = false,
  className = '',
}) => (
  <a
    href={SUITE_URL}
    aria-label="Volver a la Suite"
    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
      compact ? 'min-h-[38px] px-2.5 py-1.5 text-xs' : 'min-h-[44px] px-3 py-2 text-xs'
    } ${className}`}
  >
    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    <span>Volver a la Suite</span>
  </a>
);
