import React, {useMemo, useState} from 'react';
import {ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon} from 'lucide-react';
import type {BridgeOpportunity, HolidayScope, UnifiedHoliday} from '../types/holidays';
import {
  MONTH_NAMES_ES,
  WEEKDAY_SHORT_MON_ES,
  formatDateFullEs,
  formatDateRangeEs,
  formatDateShortEs,
  getMonthGrid,
  isWeekendIso,
} from '../utils/dateUtils';

interface CalendarViewProps {
  year: number;
  todayIso: string;
  calendarMode: 'monthly' | 'annual';
  onCalendarModeChange: (mode: 'monthly' | 'annual') => void;
  selectedMonth: number;
  onSelectMonth: (month: number) => void;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  holidays: UnifiedHoliday[];
  bridges: BridgeOpportunity[];
  onAddLocalForDate: (iso: string) => void;
}

type LegendFilter = 'all' | 'national' | 'regional' | 'local' | 'bridge';

const SCOPE_LABELS: Record<HolidayScope, string> = {
  national: 'Nacional',
  regional: 'Autonómico',
  local: 'Local',
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  year,
  todayIso,
  calendarMode,
  onCalendarModeChange,
  selectedMonth,
  onSelectMonth,
  selectedDate,
  onSelectDate,
  holidays,
  bridges,
  onAddLocalForDate,
}) => {
  const [legendFilter, setLegendFilter] = useState<LegendFilter>('all');

  const holidaysByDate = useMemo(() => {
    const map = new Map<string, UnifiedHoliday[]>();
    for (const h of holidays) {
      const list = map.get(h.date) ?? [];
      list.push(h);
      map.set(h.date, list);
    }
    return map;
  }, [holidays]);

  const bridgeRequestDates = useMemo(() => {
    const map = new Map<string, BridgeOpportunity>();
    for (const b of bridges) {
      for (const d of b.daysToRequest) {
        map.set(d, b);
      }
    }
    return map;
  }, [bridges]);

  const bridgeSpanByDate = useMemo(() => {
    const map = new Map<string, BridgeOpportunity[]>();
    for (const b of bridges) {
      // Index start..end for fast detail inspection
      const listStart = map.get(b.startDate) ?? [];
      listStart.push(b);
      map.set(b.startDate, listStart);
      for (const req of b.daysToRequest) {
        const listReq = map.get(req) ?? [];
        if (!listReq.includes(b)) listReq.push(b);
        map.set(req, listReq);
      }
      for (const ah of b.anchorHolidays) {
        const listAh = map.get(ah.date) ?? [];
        if (!listAh.includes(b)) listAh.push(b);
        map.set(ah.date, listAh);
      }
    }
    return map;
  }, [bridges]);

  const getCellStyle = (iso: string, inCurrentMonth: boolean) => {
    const dayHolidays = holidaysByDate.get(iso) ?? [];
    const isBridgeReq = bridgeRequestDates.has(iso);
    const isToday = iso === todayIso;
    const isSelected = iso === selectedDate;
    const weekend = isWeekendIso(iso);

    const hasNational = dayHolidays.some((h) => h.scope === 'national');
    const hasRegional = dayHolidays.some((h) => h.scope === 'regional');
    const hasLocal = dayHolidays.some((h) => h.scope === 'local');

    const matchesLegend =
      legendFilter === 'all' ||
      (legendFilter === 'national' && hasNational) ||
      (legendFilter === 'regional' && hasRegional) ||
      (legendFilter === 'local' && hasLocal) ||
      (legendFilter === 'bridge' && isBridgeReq);

    const dimmed = !inCurrentMonth || (legendFilter !== 'all' && !matchesLegend);

    let surfaceClass = weekend
      ? 'bg-neutral-100/80 dark:bg-neutral-800/40 text-neutral-600 dark:text-neutral-400'
      : 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100';

    let indicatorColor = '';
    let ariaStatus = '';

    if (hasNational) {
      surfaceClass =
        'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-200 dark:border-red-900/70';
      indicatorColor = 'bg-red-600 dark:bg-red-500';
      ariaStatus = 'Festivo nacional';
    } else if (hasRegional) {
      surfaceClass =
        'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-200 dark:border-indigo-900/70';
      indicatorColor = 'bg-indigo-600 dark:bg-indigo-500';
      ariaStatus = 'Festivo autonómico';
    } else if (hasLocal) {
      surfaceClass =
        'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border-teal-200 dark:border-teal-900/70';
      indicatorColor = 'bg-teal-600 dark:bg-teal-500';
      ariaStatus = 'Festivo local';
    } else if (isBridgeReq) {
      surfaceClass =
        'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-900/70';
      indicatorColor = 'bg-amber-500 dark:bg-amber-400';
      ariaStatus = 'Posible puente';
    }

    const ringClass = isToday
      ? 'ring-2 ring-neutral-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-neutral-900'
      : isSelected
        ? 'ring-2 ring-neutral-500 dark:ring-neutral-400'
        : '';

    return {
      surfaceClass,
      indicatorColor,
      ringClass,
      dimmed,
      dayHolidays,
      isBridgeReq,
      isToday,
      ariaStatus,
    };
  };

  const selectedHolidays = holidaysByDate.get(selectedDate) ?? [];
  const selectedBridgeReq = bridgeRequestDates.get(selectedDate) ?? null;
  const relatedBridges = bridgeSpanByDate.get(selectedDate) ?? [];

  const goToday = () => {
    const [ty, tm] = todayIso.split('-').map(Number);
    if (ty === year) {
      onSelectMonth(tm - 1);
    }
    onSelectDate(todayIso);
  };

  const toggleLegend = (key: LegendFilter) => {
    setLegendFilter((prev) => (prev === key ? 'all' : key));
  };

  const monthGrid = useMemo(() => getMonthGrid(year, selectedMonth), [year, selectedMonth]);

  return (
    <div className="space-y-5">
      {/* Toolbar: Mode Switch + Month Nav + Interactive Legend */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Modo de calendario"
            className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={calendarMode === 'monthly'}
              onClick={() => onCalendarModeChange('monthly')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                calendarMode === 'monthly'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Mensual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={calendarMode === 'annual'}
              onClick={() => onCalendarModeChange('annual')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                calendarMode === 'annual'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Anual
            </button>
          </div>

          {todayIso.startsWith(`${year}-`) && (
            <button
              type="button"
              onClick={goToday}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              Hoy
            </button>
          )}
        </div>

        {/* Interactive Legend */}
        <div className="flex items-center gap-1.5 flex-wrap" aria-label="Leyenda interactiva del calendario">
          {(
            [
              {key: 'national', label: 'Nacional', dot: 'bg-red-600 dark:bg-red-500'},
              {key: 'regional', label: 'Autonómico', dot: 'bg-indigo-600 dark:bg-indigo-500'},
              {key: 'local', label: 'Local', dot: 'bg-teal-600 dark:bg-teal-500'},
              {key: 'bridge', label: 'Puente', dot: 'bg-amber-500 dark:bg-amber-400'},
            ] as const
          ).map((item) => {
            const active = legendFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleLegend(item.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'border-neutral-900 dark:border-white bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${item.dot}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-sm ring-2 ring-neutral-900 dark:ring-white" aria-hidden="true" />
            Hoy
          </span>
        </div>
      </div>

      {/* Main Calendar Area */}
      {calendarMode === 'monthly' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Monthly Grid */}
          <div className="xl:col-span-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                {MONTH_NAMES_ES[selectedMonth]} <span className="font-mono tabular-nums">{year}</span>
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectMonth(selectedMonth === 0 ? 11 : selectedMonth - 1)}
                  aria-label="Mes anterior"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMonth(selectedMonth === 11 ? 0 : selectedMonth + 1)}
                  aria-label="Mes siguiente"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header (Monday first) */}
            <div className="grid grid-cols-7 gap-1.5 mb-2">
              {WEEKDAY_SHORT_MON_ES.map((wd) => (
                <div
                  key={wd}
                  className="text-center font-mono text-xs font-semibold text-neutral-500 dark:text-neutral-400 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Matrix */}
            <div className="grid grid-cols-7 gap-1.5">
              {monthGrid.map((cell) => {
                const {
                  surfaceClass,
                  indicatorColor,
                  ringClass,
                  dimmed,
                  dayHolidays,
                  isBridgeReq,
                  ariaStatus,
                } = getCellStyle(cell.iso, cell.inCurrentMonth);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      onSelectDate(cell.iso);
                      const m = Number(cell.iso.split('-')[1]) - 1;
                      if (cell.iso.startsWith(`${year}-`) && m !== selectedMonth) {
                        onSelectMonth(m);
                      }
                    }}
                    aria-label={`${formatDateFullEs(cell.iso)}${ariaStatus ? `, ${ariaStatus}` : ''}`}
                    className={`relative min-h-[52px] sm:min-h-[64px] p-1.5 sm:p-2 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 flex flex-col items-start justify-between text-left transition-colors ${surfaceClass} ${ringClass} ${
                      dimmed ? 'opacity-35' : ''
                    }`}
                  >
                    <div className="w-full flex items-center justify-between gap-1">
                      <span className="font-mono tabular-nums text-xs sm:text-sm font-semibold">
                        {cell.day}
                      </span>
                      {indicatorColor && (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${indicatorColor}`} aria-hidden="true" />
                      )}
                    </div>

                    {dayHolidays.length > 0 ? (
                      <span className="hidden sm:block w-full truncate text-[10px] font-medium leading-tight">
                        {dayHolidays[0].localName}
                      </span>
                    ) : isBridgeReq ? (
                      <span className="hidden sm:block w-full truncate text-[10px] font-medium leading-tight">
                        Puente
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Detail Panel */}
          <aside className="xl:col-span-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Detalle del día
                </p>
                <h3 className="mt-1 text-base font-bold text-neutral-900 dark:text-white capitalize">
                  {formatDateFullEs(selectedDate)}
                </h3>
              </div>
              <CalendarIcon className="w-4 h-4 text-neutral-400 shrink-0 mt-1" aria-hidden="true" />
            </div>

            {selectedHolidays.length > 0 ? (
              <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                {selectedHolidays.map((h) => (
                  <div key={h.id} className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          h.scope === 'national'
                            ? 'bg-red-600 dark:bg-red-500'
                            : h.scope === 'regional'
                              ? 'bg-indigo-600 dark:bg-indigo-500'
                              : 'bg-teal-600 dark:bg-teal-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {SCOPE_LABELS[h.scope]}
                      </span>
                      {h.isCustomLocal && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Personalizado</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {h.localName}
                    </p>
                    {h.name !== h.localName && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">{h.name}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {isWeekendIso(selectedDate)
                    ? 'Fin de semana (día no laborable habitual).'
                    : selectedBridgeReq
                      ? 'Día laborable ideal para hacer puente.'
                      : 'Día laborable sin festivos registrados.'}
                </p>
              </div>
            )}

            {relatedBridges.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Oportunidad de descanso
                </p>
                {relatedBridges.slice(0, 2).map((b) => (
                  <div key={b.id} className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 p-3">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                      {b.title}
                    </p>
                    <p className="mt-1 text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      {b.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onAddLocalForDate(selectedDate)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir festivo local el {formatDateShortEs(selectedDate)}</span>
            </button>
          </aside>
        </div>
      ) : (
        /* Annual 12-Month Overview */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {MONTH_NAMES_ES.map((monthName, monthIdx) => {
            const cells = getMonthGrid(year, monthIdx);
            const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
            const monthHolidayCount = holidays.filter((h) => h.date.startsWith(monthPrefix)).length;
            const monthBridgeCount = bridges.filter(
              (b) => b.kind === 'bridge' && b.daysToRequest.some((d) => d.startsWith(monthPrefix)),
            ).length;

            return (
              <div
                key={monthName}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMonth(monthIdx);
                      onCalendarModeChange('monthly');
                    }}
                    className="min-h-[36px] text-left font-bold text-sm text-neutral-900 dark:text-white hover:underline"
                  >
                    {monthName}
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {monthHolidayCount} fest.{monthBridgeCount > 0 ? ` · ${monthBridgeCount} pte.` : ''}
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-1">
                  {WEEKDAY_SHORT_MON_ES.map((wd) => (
                    <div
                      key={wd}
                      className="text-center font-mono text-[10px] font-semibold text-neutral-400 dark:text-neutral-500"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {cells.map((cell) => {
                    const {surfaceClass, ringClass, dimmed, ariaStatus} = getCellStyle(
                      cell.iso,
                      cell.inCurrentMonth,
                    );
                    if (!cell.inCurrentMonth) {
                      return <div key={cell.iso} className="h-8" aria-hidden="true" />;
                    }
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => {
                          onSelectDate(cell.iso);
                          onSelectMonth(monthIdx);
                          onCalendarModeChange('monthly');
                        }}
                        title={
                          (holidaysByDate.get(cell.iso) ?? [])
                            .map((h) => h.localName)
                            .join(', ') || (bridgeRequestDates.has(cell.iso) ? 'Posible puente' : undefined)
                        }
                        aria-label={`${formatDateFullEs(cell.iso)}${ariaStatus ? `, ${ariaStatus}` : ''}`}
                        className={`h-8 w-full rounded-md border border-transparent flex items-center justify-center font-mono tabular-nums text-xs font-medium transition-colors ${surfaceClass} ${ringClass} ${
                          dimmed ? 'opacity-30' : ''
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Year Summary Strip for Annual Mode */}
      {calendarMode === 'annual' && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600 dark:text-neutral-400">
          <span>
            Pulsa cualquier mes o día para abrir su vista mensual detallada y añadir festivos locales.
          </span>
          <span className="font-mono tabular-nums font-semibold text-neutral-900 dark:text-white">
            {formatDateRangeEs(`${year}-01-01`, `${year}-12-31`)}
          </span>
        </div>
      )}
    </div>
  );
};
