import React from 'react';
import {X} from 'lucide-react';

export const KOFI_URL = 'https://ko-fi.com/U1D02BMLEE';

export const KofiCupIcon: React.FC<{className?: string}> = ({className = 'w-4 h-4'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M17 8h1.5a3.5 3.5 0 0 1 0 7H17" />
    <path d="M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8Z" />
    <path d="M8.5 13.5c0-1 .9-1.8 1.8-1.1.4.3.7.3 1.1 0 .9-.7 1.8.1 1.8 1.1 0 1.4-2.3 2.7-2.3 2.7S8.5 14.9 8.5 13.5Z" />
  </svg>
);

export const KofiFooterButton: React.FC<{className?: string}> = ({className = ''}) => (
  <a
    href={KOFI_URL}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Apoyar Festivos by XivIoT con una donación en Ko-fi"
    className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${className}`}
  >
    <KofiCupIcon className="w-4 h-4 shrink-0" />
    <span>Donación</span>
  </a>
);

interface KofiFloatingToastProps {
  visible: boolean;
  onDismiss: () => void;
}

export const KofiFloatingToast: React.FC<KofiFloatingToastProps> = ({visible, onDismiss}) => {
  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Apoya a Festivos by XivIoT"
      className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-88 lg:bottom-6 lg:right-6 z-40 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            ¿Te resulta útil Festivos by XivIoT?
          </p>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Es gratuita, sin anuncios y funciona sin conexión. Puedes invitar a un café para mantenerla al día.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso de donación"
          className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onDismiss}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <KofiCupIcon className="w-4 h-4 shrink-0" />
          <span>Donación</span>
        </a>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
        >
          Ahora no
        </button>
      </div>
    </aside>
  );
};
