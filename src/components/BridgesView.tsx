import React, {useMemo, useState} from 'react';
import {ArrowRight, Sparkles} from 'lucide-react';
import type {BridgeOpportunity} from '../types/holidays';
import {formatDateRangeEs, formatDateShortEs, formatWeekdayEs} from '../utils/dateUtils';

interface BridgesViewProps {
  year: number;
  todayIso: string;
  bridges: BridgeOpportunity[];
  onInspectBridge: (startDate: string) => void;
}

type BridgeFilter = 'all' | 'bridge' | 'long_weekend';

export const BridgesView: React.FC<BridgesViewProps> = ({
  year,
  todayIso,
  bridges,
  onInspectBridge,
}) => {
  const [filter, setFilter] = useState<BridgeFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return bridges;
    return bridges.filter((b) => b.kind === filter);
  }, [bridges, filter]);

  const bridgeCount = bridges.filter((b) => b.kind === 'bridge').length;
  const longWeekendCount = bridges.filter((b) => b.kind === 'long_weekend').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Puentes y fines de semana largos <span className="font-mono tabular-nums">{year}</span>
          </h2>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {bridgeCount} puentes recomendados y {longWeekendCount} fines de semana largos naturales.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar oportunidades de puente"
          className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 self-start"
        >
          {(
            [
              {id: 'all', label: 'Todos'},
              {id: 'bridge', label: 'Puentes'},
              {id: 'long_weekend', label: 'Finde largo'},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
          <Sparkles className="w-6 h-6 mx-auto text-neutral-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-neutral-900 dark:text-white">
            No hay oportunidades para este filtro en {year}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Prueba a seleccionar otra comunidad autónoma o añade tus festivos locales.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isPast = item.endDate < todayIso;
            const isBridge = item.kind === 'bridge';

            return (
              <div
                key={item.id}
                className={`rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isPast ? 'opacity-60' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-neutral-500 dark:text-neutral-400">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isBridge ? 'bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {isBridge ? 'Puente recomendado' : 'Fin de semana largo natural'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateRangeEs(item.startDate, item.endDate)}
                    </span>
                    {isPast && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Pasado</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    {item.title}
                  </h3>

                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {item.description}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-4 sm:gap-5 text-right">
                    <div>
                      <p className="font-mono tabular-nums text-lg font-bold text-neutral-900 dark:text-white">
                        {item.totalDaysOff}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        días libres
                      </p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-lg font-bold text-amber-700 dark:text-amber-400">
                        {item.daysToRequest.length}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {item.daysToRequest.length === 1 ? 'día a pedir' : 'días a pedir'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onInspectBridge(item.daysToRequest[0] || item.startDate)
                    }
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
                  >
                    <span>
                      {item.daysToRequest.length > 0
                        ? `Ver ${formatWeekdayEs(item.daysToRequest[0]).toLowerCase()} ${formatDateShortEs(item.daysToRequest[0])}`
                        : 'Ver en calendario'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
