import React from 'react';
import {ChevronDown} from 'lucide-react';
import type {NagerCountry} from '../types/holidays';
import {getCountryDisplayName, type RegionOption} from '../utils/territories';

interface TerritorySelectorsProps {
  countries: NagerCountry[];
  countryCode: string;
  onCountryChange: (code: string) => void;
  regions: RegionOption[];
  regionCode: string;
  onRegionChange: (code: string) => void;
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
}

export const TerritorySelectors: React.FC<TerritorySelectorsProps> = ({
  countries,
  countryCode,
  onCountryChange,
  regions,
  regionCode,
  onRegionChange,
  year,
  years,
  onYearChange,
}) => {
  const sortedCountries = React.useMemo(() => {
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

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label htmlFor="select-country" className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
            País
          </label>
          <div className="relative">
            <select
              id="select-country"
              value={countryCode}
              onChange={(e) => onCountryChange(e.target.value)}
              className="w-full min-h-[44px] appearance-none pl-3 pr-8 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white truncate"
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
          <label htmlFor="select-year" className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
            Año
          </label>
          <div className="relative">
            <select
              id="select-year"
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="w-full min-h-[44px] appearance-none pl-3 pr-7 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 font-mono tabular-nums text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-neutral-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="select-region" className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
          {countryCode === 'ES' ? 'Comunidad autónoma' : 'Región / Territorio'}
        </label>
        <div className="relative">
          <select
            id="select-region"
            value={regionCode}
            onChange={(e) => onRegionChange(e.target.value)}
            className="w-full min-h-[44px] appearance-none pl-3 pr-8 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white truncate"
          >
            <option value="">Todo el país (solo nacionales)</option>
            {regions.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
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
  );
};
