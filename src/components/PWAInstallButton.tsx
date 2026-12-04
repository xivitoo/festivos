import React, {useState} from 'react';
import {Download, Share, PlusSquare, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {BackToSuiteButton} from './BackToSuiteButton';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        title="Instalar Festivos by XivIoT"
        aria-label="Instalar aplicación PWA"
        className={
          compact
            ? 'min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0'
            : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        {!compact && <span>Instalar app</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Instalar en iPhone / iPad"
          aria-label="Cómo instalar en Safari iOS"
          className={
            compact
              ? 'min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0'
              : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          {!compact && <span>Instalar en iOS</span>}
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h3 id="ios-pwa-title" className="text-base font-bold text-neutral-900 dark:text-white min-w-0 truncate">
                  Instalar en iOS
                </h3>
                <div className="flex items-center gap-1 shrink-0">
                  <BackToSuiteButton compact />
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Cerrar guía de instalación"
                    className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-neutral-100 dark:bg-neutral-800 font-mono text-xs font-semibold">
                    1
                  </span>
                  <span>
                    Pulsa el botón <strong className="inline-flex items-center gap-1 font-semibold text-neutral-900 dark:text-white"><Share className="w-3.5 h-3.5" /> Compartir</strong> en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-neutral-100 dark:bg-neutral-800 font-mono text-xs font-semibold">
                    2
                  </span>
                  <span>
                    Desliza hacia abajo y selecciona <strong className="inline-flex items-center gap-1 font-semibold text-neutral-900 dark:text-white"><PlusSquare className="w-3.5 h-3.5" /> Añadir a pantalla de inicio</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
