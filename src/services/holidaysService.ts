import type {
  LocalHoliday,
  NagerCountry,
  NagerPublicHoliday,
  UserPreferences,
} from '../types/holidays';

const CACHE_PREFIX = 'festivos_xiviot_cache_v1_';
const COUNTRIES_CACHE_KEY = 'festivos_xiviot_countries_v1';
const LOCAL_HOLIDAYS_KEY = 'festivos_xiviot_local_v1';
const PREFS_KEY = 'festivos_xiviot_prefs_v1';

const NAGER_DIRECT_BASE = 'https://date.nager.at/api/v3';

interface CachedYearPayload {
  holidays: NagerPublicHoliday[];
  fetchedAt: string;
}

interface StaticFallbackPayload {
  countries?: NagerCountry[];
  holidaysByYear?: Record<string, NagerPublicHoliday[]>;
}

let staticFallbackCache: StaticFallbackPayload | null = null;

async function loadStaticFallback(): Promise<StaticFallbackPayload | null> {
  if (staticFallbackCache) return staticFallbackCache;
  try {
    const base = import.meta.env.BASE_URL || '/';
    const res = await fetch(`${base}data/festivos_es.json`, {cache: 'no-cache'});
    if (!res.ok) return null;
    const data = (await res.json()) as StaticFallbackPayload;
    staticFallbackCache = data;
    return data;
  } catch {
    return null;
  }
}

async function fetchJsonWithFallback<T>(endpoint: string): Promise<T> {
  const customProxy = import.meta.env.VITE_HOLIDAYS_PROXY_URL?.trim();
  const candidates: string[] = [];

  if (customProxy) {
    candidates.push(`${customProxy.replace(/\/$/, '')}${endpoint}`);
  }

  // Try local Express proxy when available (non-static servers), then direct Nager.Date
  const isGitHubPages =
    typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');
  if (!isGitHubPages) {
    candidates.push(`/api/holidays${endpoint}`);
  }
  candidates.push(`${NAGER_DIRECT_BASE}${endpoint}`);

  let lastError: unknown = null;
  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: {Accept: 'application/json'},
      });
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        lastError = new Error('Unexpected non-JSON response');
        continue;
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network error');
}

export async function fetchAvailableCountries(): Promise<{
  countries: NagerCountry[];
  fromCache: boolean;
}> {
  try {
    const countries = await fetchJsonWithFallback<NagerCountry[]>('/AvailableCountries');
    if (Array.isArray(countries) && countries.length > 0) {
      try {
        localStorage.setItem(COUNTRIES_CACHE_KEY, JSON.stringify(countries));
      } catch {
        // Ignore quota errors
      }
      return {countries, fromCache: false};
    }
  } catch {
    // Fallback to cache or static file
  }

  try {
    const cachedRaw = localStorage.getItem(COUNTRIES_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as NagerCountry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {countries: parsed, fromCache: true};
      }
    }
  } catch {
    // Ignore parse error
  }

  const staticData = await loadStaticFallback();
  if (staticData?.countries && staticData.countries.length > 0) {
    return {countries: staticData.countries, fromCache: true};
  }

  return {
    countries: [{countryCode: 'ES', name: 'Spain'}],
    fromCache: true,
  };
}

export function getCachedYearHolidays(
  countryCode: string,
  year: number,
): NagerPublicHoliday[] | null {
  try {
    const key = `${CACHE_PREFIX}${countryCode.toUpperCase()}_${year}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedYearPayload;
    if (Array.isArray(parsed.holidays)) {
      return parsed.holidays;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function fetchYearHolidays(
  countryCode: string,
  year: number,
): Promise<{
  holidays: NagerPublicHoliday[];
  fromCache: boolean;
}> {
  const code = countryCode.toUpperCase();
  const cacheKey = `${CACHE_PREFIX}${code}_${year}`;

  try {
    const holidays = await fetchJsonWithFallback<NagerPublicHoliday[]>(
      `/PublicHolidays/${year}/${code}`,
    );
    if (Array.isArray(holidays)) {
      const payload: CachedYearPayload = {
        holidays,
        fetchedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(cacheKey, JSON.stringify(payload));
      } catch {
        // Ignore quota errors
      }
      return {holidays, fromCache: false};
    }
  } catch {
    // Fallback to localStorage or static ES file
  }

  const cached = getCachedYearHolidays(code, year);
  if (cached) {
    return {holidays: cached, fromCache: true};
  }

  if (code === 'ES') {
    const staticData = await loadStaticFallback();
    const yearData = staticData?.holidaysByYear?.[String(year)];
    if (Array.isArray(yearData)) {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({holidays: yearData, fetchedAt: new Date().toISOString()}),
        );
      } catch {
        // Ignore quota error
      }
      return {holidays: yearData, fromCache: true};
    }
  }

  throw new Error(`No hay datos guardados para ${code} (${year}) sin conexión.`);
}

export function loadLocalHolidays(): LocalHoliday[] {
  try {
    const raw = localStorage.getItem(LOCAL_HOLIDAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalHoliday[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalHolidays(items: LocalHoliday[]): void {
  try {
    localStorage.setItem(LOCAL_HOLIDAYS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export function loadUserPreferences(defaultYear: number): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        countryCode: parsed.countryCode || 'ES',
        regionCode: typeof parsed.regionCode === 'string' ? parsed.regionCode : 'ES-MD',
        year: typeof parsed.year === 'number' ? parsed.year : defaultYear,
        calendarMode: parsed.calendarMode === 'annual' ? 'annual' : 'monthly',
      };
    }
  } catch {
    // Ignore parse error
  }
  return {
    countryCode: 'ES',
    regionCode: 'ES-MD',
    year: defaultYear,
    calendarMode: 'monthly',
  };
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}
