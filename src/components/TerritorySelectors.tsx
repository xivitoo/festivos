import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Check, ChevronDown, Search, X} from 'lucide-react';
import type {CityOption, NagerCountry} from '../types/holidays';
import {getCountryDisplayName, normalizeSearchText} from '../utils/territories';

interface TerritorySelectorsProps {
  countries: NagerCountry[];
  countryCode: string;
  onCountryChange: (code: string) => void;
  cities: CityOption[];
  selectedCity: CityOption | null;
  onCityChange: (city: CityOption) => void;
  citiesLoading?: boolean;
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
}

export const TerritorySelectors: React.FC<TerritorySelectorsProps> = ({
  countries,
  countryCode,
  onCountryChange,
  cities,
  selectedCity,
  onCityChange,
  citiesLoading = false,
  year,
  years,
  onYearChange,
}) => {
  const [cityOpen, setCityOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const sortedCountries = useMemo(() => {
    const list = [...countries];
    list.sort((a, b) => {
      if (a.countryCode === 'ES') return -1;
      if (b.countryCode === 'ES') return 1;
      return getCountryDisplayName(a.countryCode, countries).localeCompare(
        getCountryDisplayName(b.countryCode, countries),
        'es',
      );
    });
    return list;
  }, [countries]);

  const filteredCities = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) {
      return cities.slice(0, 60);
    }
    const startsWith: CityOption[] = [];
    const includes: CityOption[] = [];
    for (const c of cities) {
      const nName = normalizeSearchText(c.name);
      const nSub = normalizeSearchText(c.subtitle);
      if (nName.startsWith(q)) {
        startsWith.push(c);
      } else if (nName.includes(q) || nSub.includes(q)) {
        includes.push(c);
      }
      if (startsWith.length + includes.length >= 80) break;
    }
    return [...startsWith, ...includes].slice(0, 80);
  }, [cities, query]);

  const openCityPicker = () => {
    setCityOpen(true);
    setQuery('');
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label
            htmlFor="select-country"
            className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1"
          >
            País
          </label>
          <div className="relative">
            <select
              id="select-country"
              value={countryCode}
              onChange={(e) => {
                setCityOpen(false);
                setQuery('');
                onCountryChange(e.target.value);
              }}
              className="w-full min-h-[44px] appearance-none pl-3 pr-8 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white truncate"
            >
              {sortedCountries.map((c) => (
                <option key={c.countryCode} value={c.countryCode}>
                  {getCountryDisplayName(c.countryCode, countries)} ({c.countryCode})
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-neutral-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="select-year"
            className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1"
          >
            Año
          </label>
          <div className="relative">
            <select
              id="select-year"
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="w-full min-h-[44px] appearance-none pl-3 pr-7 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 font-mono tabular-nums text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-neutral-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Searchable City / Municipality Picker */}
      <div ref={containerRef} className="relative">
        <label
          htmlFor="city-picker-trigger"
          className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1"
        >
          Ciudad
        </label>

        {!cityOpen ? (
          <button
            id="city-picker-trigger"
            type="button"
            disabled={citiesLoading}
            onClick={openCityPicker}
            aria-expanded={cityOpen}
            aria-haspopup="listbox"
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-left flex items-center justify-between gap-2 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                {citiesLoading
                  ? 'Cargando ciudades...'
                  : selectedCity?.name || 'Seleccionar ciudad'}
              </p>
              {selectedCity?.subtitle && !citiesLoading && (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {selectedCity.subtitle}
                </p>
              )}
            </div>
            <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <div className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg overflow-hidden">
            <div className="flex items-center gap-2 px-3 border-b border-neutral-200 dark:border-neutral-800">
              <Search className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  countryCode === 'ES'
                    ? 'Escribe tu ciudad o municipio...'
                    : 'Buscar ciudad o territorio...'
                }
                aria-label="Buscar ciudad"
                className="w-full min-h-[44px] bg-transparent text-xs font-medium text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCityOpen(false)}
                aria-label="Cerrar selector de ciudad"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul
              role="listbox"
              aria-label="Ciudades disponibles"
              className="max-h-60 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/80"
            >
              {filteredCities.length === 0 ? (
                <li className="px-3 py-4 text-xs text-neutral-500 dark:text-neutral-400 text-center">
                  No hay coincidencias para "{query}"
                </li>
              ) : (
                filteredCities.map((city) => {
                  const isSelected = selectedCity?.id === city.id;
                  return (
                    <li key={city.id || 'country-all'}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onCityChange(city);
                          setCityOpen(false);
                          setQuery('');
                        }}
                        className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                          isSelected
                            ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50 text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{city.name}</p>
                          {city.subtitle && (
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                              {city.subtitle}
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-neutral-900 dark:text-white shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
