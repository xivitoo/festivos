import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  CalendarDays,
  List,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {BackToSuiteButton} from './components/BackToSuiteButton';
import {BridgesView} from './components/BridgesView';
import {CalendarView} from './components/CalendarView';
import {CountdownHero} from './components/CountdownHero';
import {HolidayListView} from './components/HolidayListView';
import {KofiFloatingToast, KofiFooterButton} from './components/KofiSupport';
import {PWAInstallButton} from './components/PWAInstallButton';
import {TerritorySelectors} from './components/TerritorySelectors';
import {useKofiPrompt} from './hooks/useKofiPrompt';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useTheme} from './hooks/useTheme';
import {
  fetchAvailableCountries,
  fetchCityYearHolidays,
  fetchNagerYearHolidays,
  loadCitiesForCountry,
  loadUserPreferences,
  saveUserPreferences,
} from './services/holidaysService';
import type {CityOption, NagerCountry, UnifiedHoliday} from './types/holidays';
import {detectBridges} from './utils/bridgeDetector';
import {getTodayIso} from './utils/dateUtils';
import {getCountryDisplayName} from './utils/territories';

type ActiveTab = 'calendar' | 'bridges' | 'list';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_ssq0z7ssq0z7ssq0_72493fff.jpg`;

export default function App() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const currentYear = Number(todayIso.slice(0, 4));
  const currentMonth = Number(todayIso.slice(5, 7)) - 1;
  const selectableYears = useMemo(
    () => [currentYear - 1, currentYear, currentYear + 1, currentYear + 2],
    [currentYear],
  );

  const initialPrefs = useMemo(() => loadUserPreferences(currentYear), [currentYear]);

  const [countryCode, setCountryCode] = useState(initialPrefs.countryCode);
  const [cityId, setCityId] = useState(initialPrefs.cityId);
  const [year, setYear] = useState(initialPrefs.year);
  const [calendarMode, setCalendarMode] = useState<'monthly' | 'annual'>(
    initialPrefs.calendarMode,
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('calendar');
  const [selectedMonth, setSelectedMonth] = useState<number>(
    initialPrefs.year === currentYear ? currentMonth : 0,
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    initialPrefs.year === currentYear ? todayIso : `${initialPrefs.year}-01-01`,
  );

  const [countries, setCountries] = useState<NagerCountry[]>([{countryCode: 'ES', name: 'Spain'}]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(true);

  const [unifiedHolidays, setUnifiedHolidays] = useState<UnifiedHoliday[]>([]);
  const [nextYearHolidays, setNextYearHolidays] = useState<UnifiedHoliday[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usingSavedCache, setUsingSavedCache] = useState(false);

  const [mobileTerritoryOpen, setMobileTerritoryOpen] = useState(false);

  const {theme, toggleTheme} = useTheme();
  const isOnline = useOnlineStatus();
  const {isVisible: kofiVisible, dismissAndReschedule: dismissKofi} = useKofiPrompt();

  // Persist user preferences
  useEffect(() => {
    saveUserPreferences({countryCode, cityId, year, calendarMode});
  }, [countryCode, cityId, year, calendarMode]);

  // Load countries once
  useEffect(() => {
    let active = true;
    fetchAvailableCountries().then(({countries: list}) => {
      if (active && list.length > 0) {
        setCountries(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Load cities whenever countryCode changes
  useEffect(() => {
    let active = true;
    setCitiesLoading(true);
    (async () => {
      try {
        const sampleRes =
          countryCode === 'ES'
            ? {holidays: []}
            : await fetchNagerYearHolidays(countryCode, year).catch(() => ({holidays: []}));
        const list = await loadCitiesForCountry(countryCode, sampleRes.holidays);
        if (!active) return;
        setCities(list);

        // Ensure cityId points to a valid entry in the loaded list
        const found = list.find((c) => c.id === cityId);
        if (!found && list.length > 0) {
          const defaultCity =
            countryCode === 'ES'
              ? list.find((c) => c.id === 'mad/madrid/madrid') || list[0]
              : list[0];
          setCityId(defaultCity.id);
        }
      } finally {
        if (active) setCitiesLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [countryCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === cityId) ?? cities[0] ?? null,
    [cities, cityId],
  );

  // Fetch holidays for selected Country + City + Year (+ Year+1 for seamless Dec->Jan countdown)
  const loadHolidays = useCallback(async () => {
    if (citiesLoading && cities.length === 0) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const [mainRes, nextRes] = await Promise.all([
        fetchCityYearHolidays(countryCode, selectedCity, year),
        fetchCityYearHolidays(countryCode, selectedCity, year + 1).catch(() => ({
          holidays: [] as UnifiedHoliday[],
          fromCache: true,
        })),
      ]);
      setUnifiedHolidays(mainRes.holidays);
      setNextYearHolidays(nextRes.holidays);
      setUsingSavedCache(mainRes.fromCache);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el calendario de esta ciudad sin conexión.',
      );
      setUnifiedHolidays([]);
      setNextYearHolidays([]);
    } finally {
      setLoading(false);
    }
  }, [countryCode, selectedCity, year, citiesLoading, cities.length]);

  useEffect(() => {
    void loadHolidays();
  }, [loadHolidays]);

  const combinedBoundaryHolidays = useMemo(
    () => [...unifiedHolidays, ...nextYearHolidays],
    [unifiedHolidays, nextYearHolidays],
  );

  const bridges = useMemo(
    () => detectBridges(year, combinedBoundaryHolidays),
    [year, combinedBoundaryHolidays],
  );

  const nextYearBridges = useMemo(
    () => detectBridges(year + 1, nextYearHolidays),
    [year, nextYearHolidays],
  );

  const nextHoliday = useMemo(() => {
    const referenceDate = year === currentYear ? todayIso : `${year}-01-01`;
    return combinedBoundaryHolidays.find((h) => h.date >= referenceDate) ?? null;
  }, [combinedBoundaryHolidays, year, currentYear, todayIso]);

  const nextBridge = useMemo(() => {
    const referenceDate = year === currentYear ? todayIso : `${year}-01-01`;
    const allBridges = [...bridges, ...nextYearBridges];
    return allBridges.find((b) => b.endDate >= referenceDate) ?? null;
  }, [bridges, nextYearBridges, year, currentYear, todayIso]);

  const countryLabel = useMemo(
    () => getCountryDisplayName(countryCode, countries),
    [countryCode, countries],
  );

  const cityDisplayName = selectedCity?.name || countryLabel;
  const citySubtitle = selectedCity?.subtitle || '';

  // Dynamic SEO title, social cards & canonical per country, city and year
  useEffect(() => {
    const locationLabel =
      selectedCity && selectedCity.id !== ''
        ? `${selectedCity.name} (${countryLabel})`
        : countryLabel;
    const title = `Festivos ${locationLabel} ${year} – Festivos by XivIoT`;
    const description = `Consulta todos los festivos nacionales, autonómicos y locales de ${locationLabel} en ${year}, cuenta atrás y puentes del año en Festivos by XivIoT.`;

    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', 'https://xiviot.com/festivos/');
    }
  }, [countryLabel, selectedCity, year]);

  const handleCountryChange = (newCode: string) => {
    setCountryCode(newCode);
    setCityId(newCode === 'ES' ? 'mad/madrid/madrid' : '');
  };

  const handleCityChange = (city: CityOption) => {
    setCityId(city.id);
  };

  const handleYearChange = (newYear: number) => {
    setYear(newYear);
    if (newYear === currentYear) {
      setSelectedMonth(currentMonth);
      setSelectedDate(todayIso);
    } else {
      setSelectedMonth(0);
      setSelectedDate(`${newYear}-01-01`);
    }
  };

  const handleJumpToDate = (iso: string) => {
    const [targetY, targetM] = iso.split('-').map(Number);
    if (targetY !== year) {
      setYear(targetY);
    }
    setSelectedMonth(targetM - 1);
    setSelectedDate(iso);
    setCalendarMode('monthly');
    setActiveTab('calendar');
  };

  const localHolidaysCount = useMemo(
    () => unifiedHolidays.filter((h) => h.scope === 'local').length,
    [unifiedHolidays],
  );

  const navItems: Array<{id: ActiveTab; label: string; icon: React.ReactNode}> = [
    {id: 'calendar', label: 'Calendario', icon: <CalendarDays className="w-4 h-4 shrink-0" />},
    {id: 'bridges', label: 'Puentes', icon: <Sparkles className="w-4 h-4 shrink-0" />},
    {id: 'list', label: 'Listado', icon: <List className="w-4 h-4 shrink-0" />},
  ];

  const connectivityLabel =
    !isOnline || usingSavedCache ? 'Offline · Calendario guardado' : 'Online';

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0f0f0f] text-neutral-900 dark:text-neutral-100 flex flex-col lg:flex-row">
      {/* MOBILE COMPACT STICKY HEADER */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-3 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={LOGO_SRC}
            alt="Logo de Festivos by XivIoT"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover bg-black shrink-0"
          />
          <span className="text-sm font-bold tracking-tight text-neutral-900 dark:text-white truncate">
            Festivos by XivIoT
          </span>
        </div>

        <BackToSuiteButton compact />
      </header>

      {/* MOBILE CONTROLS SUB-BAR */}
      <div className="lg:hidden px-3 py-2 bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileTerritoryOpen(true)}
          aria-label="Cambiar país, ciudad y año"
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white whitespace-nowrap min-w-0"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
          <span className="truncate">
            {selectedCity && selectedCity.id !== '' ? selectedCity.name : countryLabel}
          </span>
          <span className="font-mono tabular-nums text-neutral-500 shrink-0">· {year}</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={connectivityLabel}
            aria-label={connectivityLabel}
            className="inline-flex items-center gap-1.5 px-2 min-h-[44px] text-xs font-medium text-neutral-600 dark:text-neutral-300 whitespace-nowrap"
          >
            {!isOnline || usingSavedCache ? (
              <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Wifi className="w-4 h-4 text-neutral-700 dark:text-neutral-300 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden xs:inline">
              {!isOnline || usingSavedCache ? 'Offline' : 'Online'}
            </span>
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <PWAInstallButton compact />
        </div>
      </div>

      {/* DESKTOP LEFT SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:w-88 xl:w-96 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
        <div className="p-5 space-y-5">
          {/* Brand + Back to Suite */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={LOGO_SRC}
                alt="Logo de Festivos by XivIoT"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-xl object-cover bg-black shrink-0 border border-neutral-200 dark:border-neutral-800"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-neutral-900 dark:text-white truncate">
                  Festivos by XivIoT
                </p>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                  {!isOnline || usingSavedCache ? (
                    <WifiOff className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <Wifi className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{connectivityLabel}</span>
                </p>
              </div>
            </div>

            <BackToSuiteButton />
          </div>

          {/* Theme + Install Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
              <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>

            <PWAInstallButton />
          </div>

          {/* Country + City + Year Selectors */}
          <TerritorySelectors
            countries={countries}
            countryCode={countryCode}
            onCountryChange={handleCountryChange}
            cities={cities}
            selectedCity={selectedCity}
            onCityChange={handleCityChange}
            citiesLoading={citiesLoading}
            year={year}
            years={selectableYears}
            onYearChange={handleYearChange}
          />

          {/* Protagonist Countdown */}
          <CountdownHero
            todayIso={todayIso}
            nextHoliday={nextHoliday}
            nextBridge={nextBridge}
            loading={loading}
            onSelectDate={handleJumpToDate}
            onOpenBridges={() => setActiveTab('bridges')}
          />

          {/* City Local Holidays Quick Summary */}
          <div className="flex items-center justify-between gap-3 py-3 border-y border-neutral-200 dark:border-neutral-800 text-xs">
            <span className="font-medium text-neutral-600 dark:text-neutral-400">
              Festivos locales incluidos
            </span>
            <span className="font-mono tabular-nums font-semibold text-neutral-900 dark:text-white">
              {localHolidaysCount}
            </span>
          </div>

          {/* 3-Tab Desktop Navigation */}
          <nav aria-label="Navegación principal" className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-3 min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'bridges' && bridges.length > 0 && (
                    <span className="font-mono tabular-nums text-xs opacity-75">
                      {bridges.filter((b) => b.kind === 'bridge').length}
                    </span>
                  )}
                  {item.id === 'list' && (
                    <span className="font-mono tabular-nums text-xs opacity-75">
                      {unifiedHolidays.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Permanent Footer */}
        <footer className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
              Festivos by XivIoT
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Calendario laboral · {year}
              {countryCode === 'ES' && (
                <>
                  {' · '}
                  <a
                    href="https://festivos.io"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-neutral-300 dark:decoration-neutral-700 hover:text-neutral-800 dark:hover:text-neutral-200"
                  >
                    festivos.io
                  </a>
                  {' (CC BY 4.0)'}
                </>
              )}
            </p>
          </div>
          <KofiFooterButton />
        </footer>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 space-y-6">
          {/* Context Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-4">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {countryLabel}
                {citySubtitle && selectedCity?.id !== '' ? ` · ${citySubtitle}` : ''}
                {' · '}
                <span className="font-mono tabular-nums">{year}</span>
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
                {cityDisplayName}
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
              <span>{unifiedHolidays.length} festivos</span>
              <span aria-hidden="true">·</span>
              <span>{localHolidaysCount} locales</span>
              <span aria-hidden="true">·</span>
              <span>{bridges.filter((b) => b.kind === 'bridge').length} puentes</span>
            </div>
          </div>

          {/* Mobile Hero Countdown */}
          <div className="lg:hidden">
            <CountdownHero
              todayIso={todayIso}
              nextHoliday={nextHoliday}
              nextBridge={nextBridge}
              loading={loading}
              onSelectDate={handleJumpToDate}
              onOpenBridges={() => setActiveTab('bridges')}
              compact
            />
          </div>

          {/* Error state */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm text-red-800 dark:text-red-200">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void loadHolidays()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold shrink-0"
              >
                Reintentar
              </button>
            </div>
          )}

          {/* Active View */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4" aria-busy="true">
              <div className="h-96 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 animate-pulse" />
            </div>
          ) : activeTab === 'calendar' ? (
            <CalendarView
              year={year}
              todayIso={todayIso}
              calendarMode={calendarMode}
              onCalendarModeChange={setCalendarMode}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              holidays={unifiedHolidays}
              bridges={bridges}
            />
          ) : activeTab === 'bridges' ? (
            <BridgesView
              year={year}
              todayIso={todayIso}
              bridges={bridges}
              onInspectBridge={handleJumpToDate}
            />
          ) : (
            <HolidayListView
              year={year}
              todayIso={todayIso}
              holidays={unifiedHolidays}
              onSelectDate={handleJumpToDate}
            />
          )}

          {/* Mobile Footer */}
          <footer className="lg:hidden pt-6 mt-6 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                Festivos by XivIoT
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {connectivityLabel}
                {countryCode === 'ES' && (
                  <>
                    {' · '}
                    <a
                      href="https://festivos.io"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-neutral-300 dark:decoration-neutral-700"
                    >
                      festivos.io
                    </a>
                    {' (CC BY 4.0)'}
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <BackToSuiteButton />
              <KofiFooterButton />
            </div>
          </footer>
        </div>
      </main>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        aria-label="Navegación móvil"
        className="tab-bar-mobile lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 pb-safe"
      >
        <div className="grid grid-cols-3 h-14">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-neutral-900 dark:text-white font-bold'
                    : 'text-neutral-500 dark:text-neutral-400 font-medium'
                }`}
              >
                {item.icon}
                <span className="text-[11px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MOBILE TERRITORY DRAWER */}
      {mobileTerritoryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-territory-title"
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/60"
        >
          <div className="w-full rounded-t-2xl border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h2 id="mobile-territory-title" className="text-base font-bold text-neutral-900 dark:text-white min-w-0 truncate">
                País y ciudad
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <BackToSuiteButton />
                <button
                  type="button"
                  onClick={() => setMobileTerritoryOpen(false)}
                  aria-label="Cerrar selector de país y ciudad"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <TerritorySelectors
              countries={countries}
              countryCode={countryCode}
              onCountryChange={handleCountryChange}
              cities={cities}
              selectedCity={selectedCity}
              onCityChange={handleCityChange}
              citiesLoading={citiesLoading}
              year={year}
              years={selectableYears}
              onYearChange={handleYearChange}
            />

            <button
              type="button"
              onClick={() => setMobileTerritoryOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-sm font-semibold"
            >
              Ver calendario
            </button>
          </div>
        </div>
      )}

      {/* KO-FI FLOATING PROMPT */}
      <KofiFloatingToast visible={kofiVisible} onDismiss={dismissKofi} />
    </div>
  );
}
