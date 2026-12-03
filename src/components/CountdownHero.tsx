import React from 'react';
import {CalendarDays, Sparkles} from 'lucide-react';
import type {BridgeOpportunity, HolidayScope, UnifiedHoliday} from '../types/holidays';
import {diffDaysIso, formatDateFullEs, formatDateRangeEs, formatDateShortEs} from '../utils/dateUtils';

interface CountdownHeroProps {
  todayIso: string;
  nextHoliday: UnifiedHoliday | null;
  nextBridge: BridgeOpportunity | null;
  loading: boolean;
  onSelectDate?: (iso: string) => void;
  onOpenBridges?: () => void;
  compact?: boolean;
}

const SCOPE_LABELS: Record<HolidayScope, string> = {
  national: 'Nacional',
  regional: 'Autonómico',
  local: 'Local',
};

const SCOPE_DOT: Record<HolidayScope, string> = {
  national: 'bg-red-600 dark:bg-red-500',
  regional: 'bg-indigo-600 dark:bg-indigo-500',
  local: 'bg-teal-600 dark:bg-teal-500',
};

function formatDaysRemaining(days: number): string {
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Falta 1 día';
  return `Faltan ${days} días`;
}

export const CountdownHero: React.FC<CountdownHeroProps> = ({
  todayIso,
  nextHoliday,
  nextBridge,
  loading,
  onSelectDate,
  onOpenBridges,
  compact = false,
}) => {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Cargando cuenta atrás">
        <div className="h-28 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 animate-pulse" />
        <div className="h-24 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 animate-pulse" />
      </div>
    );
  }

  const holidayDiff = nextHoliday ? diffDaysIso(todayIso, nextHoliday.date) : null;
  const bridgeDiff = nextBridge ? diffDaysIso(todayIso, nextBridge.startDate) : null;
  const isBridgeOngoing =
    nextBridge !== null && todayIso >= nextBridge.startDate && todayIso <= nextBridge.endDate;

  return (
    <div className={compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-3'}>
      {/* Próximo festivo */}
      <button
        type="button"
        disabled={!nextHoliday}
        onClick={() => nextHoliday && onSelectDate?.(nextHoliday.date)}
        className="w-full text-left rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            Próximo festivo
          </span>
          {nextHoliday && (
            <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
              <span className={`w-2 h-2 rounded-full ${SCOPE_DOT[nextHoliday.scope]}`} aria-hidden="true" />
              {SCOPE_LABELS[nextHoliday.scope]}
            </span>
          )}
        </div>

        {nextHoliday && holidayDiff !== null ? (
          <div className="mt-2.5">
            <p className="font-mono tabular-nums text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {holidayDiff === 0 ? '¡Hoy es festivo!' : formatDaysRemaining(holidayDiff)}
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-800 dark:text-neutral-200 truncate">
              {nextHoliday.localName}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums capitalize">
              {formatDateFullEs(nextHoliday.date)}
            </p>
          </div>
        ) : (
          <p className="mt-2.5 text-sm text-neutral-500 dark:text-neutral-400">
            No hay más festivos próximos registrados.
          </p>
        )}
      </button>

      {/* Próximo puente */}
      <button
        type="button"
        disabled={!nextBridge}
        onClick={() => onOpenBridges?.()}
        className="w-full text-left rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Próximo puente
          </span>
          {nextBridge && (
            <span className="font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400">
              {nextBridge.totalDaysOff} días libres
            </span>
          )}
        </div>

        {nextBridge && bridgeDiff !== null ? (
          <div className="mt-2.5">
            <p className="font-mono tabular-nums text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {isBridgeOngoing ? '¡En curso ahora!' : formatDaysRemaining(bridgeDiff)}
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-800 dark:text-neutral-200 truncate">
              {nextBridge.title}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
              {formatDateRangeEs(nextBridge.startDate, nextBridge.endDate)}
              {' · '}
              {nextBridge.daysToRequest.length === 0
                ? 'Sin pedir días'
                : `Pedir ${nextBridge.daysToRequest.map(formatDateShortEs).join(' y ')}`}
            </p>
          </div>
        ) : (
          <p className="mt-2.5 text-sm text-neutral-500 dark:text-neutral-400">
            Sin puentes pendientes en este periodo.
          </p>
        )}
      </button>
    </div>
  );
};
