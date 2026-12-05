import React, {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import type {HolidayScope, UnifiedHoliday} from '../types/holidays';
import {formatDateShortEs, formatWeekdayEs} from '../utils/dateUtils';

interface HolidayListViewProps {
  year: number;
  todayIso: string;
  holidays: UnifiedHoliday[];
  onSelectDate: (iso: string) => void;
}

type ListFilter = 'all' | 'national' | 'regional' | 'local' | 'upcoming';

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

export const HolidayListView: React.FC<HolidayListViewProps> = ({
  year,
  todayIso,
  holidays,
  onSelectDate,
}) => {
  const [filter, setFilter] = useState<ListFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return holidays.filter((h) => {
      if (filter === 'national' && h.scope !== 'national') return false;
      if (filter === 'regional' && h.scope !== 'regional') return false;
      if (filter === 'local' && h.scope !== 'local') return false;
      if (filter === 'upcoming' && h.date < todayIso) return false;
      if (q && !h.localName.toLowerCase().includes(q) && !h.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [holidays, filter, query, todayIso]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          Listado de festivos <span className="font-mono tabular-nums">{year}</span>
        </h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'festivo mostrado' : 'festivos mostrados'}
        </p>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Filtrar listado de festivos"
          className="inline-flex flex-wrap items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 max-w-full"
        >
          {(
            [
              {id: 'all', label: 'Todos'},
              {id: 'national', label: 'Nacionales'},
              {id: 'regional', label: 'Regionales'},
              {id: 'local', label: 'Locales'},
              {id: 'upcoming', label: 'Próximos'},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar festivo..."
            aria-label="Buscar festivo por nombre"
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
          />
        </div>
      </div>

      {/* Holiday Rows */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            No se encontraron festivos con este filtro
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Prueba otro filtro o selecciona otra ciudad en el panel.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-800 overflow-hidden">
          {filtered.map((h) => {
            const isPast = h.date < todayIso;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectDate(h.date)}
                className={`w-full flex items-center gap-4 px-4 py-3 text-left min-h-[56px] hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors ${
                  isPast ? 'opacity-60' : ''
                }`}
              >
                <div className="w-20 sm:w-24 shrink-0">
                  <p className="font-mono tabular-nums text-sm font-bold text-neutral-900 dark:text-white">
                    {formatDateShortEs(h.date)}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {formatWeekdayEs(h.date)}
                  </p>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                    {h.localName}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className={`w-2 h-2 rounded-full ${SCOPE_DOT[h.scope]}`} aria-hidden="true" />
                    <span>{SCOPE_LABELS[h.scope]}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
