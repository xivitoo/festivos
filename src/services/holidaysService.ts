import type {
  CityOption,
  HolidayScope,
  NagerCountry,
  NagerPublicHoliday,
  UnifiedHoliday,
  UserPreferences,
} from '../types/holidays';
import {buildFallbackCitiesFromNager, SPAIN_REGIONS} from '../utils/territories';

const NAGER_CACHE_PREFIX = 'festivos_xiviot_cache_v1_';
const FIO_CITY_CACHE_PREFIX = 'festivos_xiviot_fio_v1_ES_';
const CN_CITY_CACHE_PREFIX = 'festivos_xiviot_city_v1_ES_';
const OH_HOLIDAYS_CACHE_PREFIX = 'festivos_xiviot_oh_v1_';
const OH_SUBDIVS_CACHE_PREFIX = 'festivos_xiviot_subdivs_v1_';
const COUNTRIES_CACHE_KEY = 'festivos_xiviot_countries_v1';
const PREFS_KEY = 'festivos_xiviot_prefs_v2';

const NAGER_DIRECT_BASE = 'https://date.nager.at/api/v3';
const FESTIVOS_IO_DIRECT_BASE = 'https://festivos.io/v1';
const CN_DIRECT_BASE = 'https://calendariosnacionales.com/es/v1';
const OH_DIRECT_BASE = 'https://openholidaysapi.org';

const OPEN_HOLIDAYS_COUNTRIES = new Set([
  'AD', 'AL', 'AT', 'BE', 'BG', 'BR', 'BY', 'CH', 'CZ', 'DE', 'EE', 'ES',
  'FR', 'HR', 'HU', 'IE', 'IT', 'LI', 'LT', 'LU', 'LV', 'MC', 'MD', 'MT',
  'MX', 'NL', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'SM', 'VA', 'ZA',
]);

const MAJOR_ES_CITY_ORDER = [
  'mad/madrid/madrid',
  'cat/barcelona/barcelona',
  'val/valencia/valencia',
  'and/sevilla/sevilla',
  'ara/zaragoza/zaragoza',
  'and/malaga/malaga',
  'mur/murcia/murcia',
  'bal/illes-balears/palma',
  'can/las-palmas/las-palmas-de-gran-canaria',
  'eus/vizcaya/bilbao',
  'val/alicante/alicante',
  'and/cordoba/cordoba',
  'cyl/valladolid/valladolid',
  'gal/pontevedra/vigo',
  'ast/asturias/gijon',
  'and/granada/granada',
  'eus/alava/vitoria-gasteiz',
  'gal/la-coruna/a-coruna',
  'ast/asturias/oviedo',
  'can/santa-cruz-de-tenerife/santa-cruz-de-tenerife',
  'nav/navarra/pamplona',
  'cnt/cantabria/santander',
  'clm/toledo/toledo',
  'rio/la-rioja/logrono',
  'ceu/ceuta/ceuta',
  'mel/melilla/melilla',
];

interface CachedYearPayload<T> {
  data: T;
  fetchedAt: string;
}

interface EsCitiesJson {
  regions: Array<{code: string; iso: string; slug: string; name: string}>;
  provinces: Array<{slug: string; name: string; r: number}>;
  cities: Array<[string, string, number, string?]>;
}

interface FestivosIoItem {
  date: string;
  name: string;
  level: 'national' | 'regional' | 'local';
  substitutable?: boolean;
}

interface FestivosIoMunicipioResponse {
  holidays?: Array<{
    date: string;
    name?: Record<string, string>;
    level: 'national' | 'regional' | 'local';
    substitutable?: boolean;
  }>;
}

interface CnHolidayItem {
  date: string;
  name: string;
  scope?: string;
}

interface CnHolidayBlock {
  national?: CnHolidayItem[];
  regional?: CnHolidayItem[];
  provincial?: CnHolidayItem[];
  local?: CnHolidayItem[];
  calendar?: CnHolidayItem[];
}

interface CnLocalidadResponse {
  holidays?: CnHolidayBlock;
  calendar?: CnHolidayBlock;
}

interface StaticFallbackPayload {
  countries?: NagerCountry[];
  holidaysByYear?: Record<string, NagerPublicHoliday[]>;
  topCitiesHolidays?: Record<
    string,
    Record<
      string,
      {
        ine?: string;
        festivosIo?: FestivosIoItem[] | null;
        regional?: CnHolidayItem[];
        provincial?: CnHolidayItem[];
        local?: CnHolidayItem[];
      }
    >
  >;
}

interface OhLocalizedText {
  language: string;
  text: string;
}

interface OhSubdivision {
  code: string;
  isoCode?: string;
  shortName?: string;
  category?: OhLocalizedText[];
  name?: OhLocalizedText[];
  children?: OhSubdivision[];
}

interface OhPublicHoliday {
  id: string;
  startDate: string;
  endDate: string;
  type: string;
  name?: OhLocalizedText[];
  regionalScope?: string;
  nationwide?: boolean;
  subdivisions?: Array<{code: string; shortName?: string}>;
}

let staticFallbackCache: StaticFallbackPayload | null = null;
let spanishCitiesCache: CityOption[] | null = null;

function isStaticHosting(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'xiviot.com' ||
    host.endsWith('.xiviot.com') ||
    host.endsWith('.github.io')
  );
}

async function fetchJsonCandidates<T>(urls: string[]): Promise<T> {
  let lastError: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetch(url, {headers: {Accept: 'application/json'}});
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

function nagerUrls(endpoint: string): string[] {
  const customProxy = import.meta.env.VITE_HOLIDAYS_PROXY_URL?.trim();
  const urls: string[] = [];
  if (customProxy) urls.push(`${customProxy.replace(/\/$/, '')}${endpoint}`);
  if (!isStaticHosting()) urls.push(`/api/holidays${endpoint}`);
  urls.push(`${NAGER_DIRECT_BASE}${endpoint}`);
  return urls;
}

function readLocalCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedYearPayload<T> | T;
    if (parsed && typeof parsed === 'object' && 'data' in parsed && 'fetchedAt' in parsed) {
      return (parsed as CachedYearPayload<T>).data;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

function writeLocalCache<T>(key: string, data: T): void {
  try {
    const payload: CachedYearPayload<T> = {data, fetchedAt: new Date().toISOString()};
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

async function loadStaticFallback(): Promise<StaticFallbackPayload | null> {
  if (staticFallbackCache) return staticFallbackCache;
  try {
    const base = import.meta.env.BASE_URL || '/';
    const res = await fetch(`${base}data/festivos_es.json`, {cache: 'no-cache'});
    if (!res.ok) return null;
    staticFallbackCache = (await res.json()) as StaticFallbackPayload;
    return staticFallbackCache;
  } catch {
    return null;
  }
}

export async function loadSpanishCities(): Promise<CityOption[]> {
  if (spanishCitiesCache) return spanishCitiesCache;
  try {
    const base = import.meta.env.BASE_URL || '/';
    const res = await fetch(`${base}data/es_cities.json`, {cache: 'force-cache'});
    if (!res.ok) throw new Error('Unable to load es_cities.json');
    const raw = (await res.json()) as EsCitiesJson;

    const majorRank = new Map<string, number>();
    MAJOR_ES_CITY_ORDER.forEach((id, idx) => majorRank.set(id, idx));

    const list: CityOption[] = raw.cities.map(([name, citySlug, provIdx, ine]) => {
      const prov = raw.provinces[provIdx];
      const reg = raw.regions[prov.r];
      const regionDisplay = SPAIN_REGIONS[reg.iso] || reg.name;
      const id = `${reg.slug}/${prov.slug}/${citySlug}`;
      return {
        id,
        name,
        subtitle: prov.name === regionDisplay ? regionDisplay : `${prov.name} · ${regionDisplay}`,
        countryCode: 'ES',
        regionCode: reg.iso,
        esMeta: {
          ine: ine || undefined,
          regionSlug: reg.slug,
          provinceSlug: prov.slug,
          citySlug,
          regionName: regionDisplay,
          provinceName: prov.name,
        },
      };
    });

    list.sort((a, b) => {
      const ra = majorRank.get(a.id);
      const rb = majorRank.get(b.id);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return a.name.localeCompare(b.name, 'es');
    });

    spanishCitiesCache = list;
    return list;
  } catch {
    return [
      {
        id: 'mad/madrid/madrid',
        name: 'Madrid',
        subtitle: 'Comunidad de Madrid',
        countryCode: 'ES',
        regionCode: 'ES-MD',
        esMeta: {
          ine: '28079',
          regionSlug: 'mad',
          provinceSlug: 'madrid',
          citySlug: 'madrid',
          regionName: 'Comunidad de Madrid',
          provinceName: 'Madrid',
        },
      },
    ];
  }
}

function pickLocalizedText(items?: OhLocalizedText[]): string {
  if (!Array.isArray(items) || items.length === 0) return '';
  const es = items.find((i) => i.language.toUpperCase() === 'ES');
  if (es) return es.text;
  const en = items.find((i) => i.language.toUpperCase() === 'EN');
  if (en) return en.text;
  return items[0].text;
}

export async function loadCitiesForCountry(
  countryCode: string,
  nagerSampleHolidays: NagerPublicHoliday[],
): Promise<CityOption[]> {
  const code = countryCode.toUpperCase();
  if (code === 'ES') {
    return loadSpanishCities();
  }

  if (OPEN_HOLIDAYS_COUNTRIES.has(code)) {
    const cacheKey = `${OH_SUBDIVS_CACHE_PREFIX}${code}`;
    let subdivisions = readLocalCache<OhSubdivision[]>(cacheKey);

    if (!subdivisions) {
      const urls: string[] = [];
      if (!isStaticHosting()) urls.push(`/api/openholidays/Subdivisions/${code}`);
      urls.push(`${OH_DIRECT_BASE}/Subdivisions?countryIsoCode=${code}&languageIsoCode=ES`);
      try {
        subdivisions = await fetchJsonCandidates<OhSubdivision[]>(urls);
        if (Array.isArray(subdivisions)) {
          writeLocalCache(cacheKey, subdivisions);
        }
      } catch {
        subdivisions = null;
      }
    }

    if (Array.isArray(subdivisions) && subdivisions.length > 0) {
      const flattened: CityOption[] = [];

      const walk = (list: OhSubdivision[], ancestors: string[], parentLabel: string) => {
        for (const s of list) {
          const label = pickLocalizedText(s.name) || s.shortName || s.code;
          const chain = [...ancestors, s.code];
          const hasChildren = Array.isArray(s.children) && s.children.length > 0;
          const isoRegion = s.isoCode && s.isoCode.includes('-') ? s.isoCode : ancestors[0] || s.code;

          if (!hasChildren) {
            flattened.push({
              id: s.code,
              name: label,
              subtitle: parentLabel ? `${parentLabel}` : s.code,
              countryCode: code,
              regionCode: isoRegion,
              ancestorCodes: chain,
            });
          } else {
            walk(s.children!, chain, label);
          }
        }
      };

      walk(subdivisions, [], '');

      if (flattened.length > 0) {
        flattened.sort((a, b) => a.name.localeCompare(b.name, 'es'));
        return [
          {
            id: '',
            name: 'Todo el país (festivos nacionales)',
            subtitle: code,
            countryCode: code,
            regionCode: '',
            ancestorCodes: [],
          },
          ...flattened,
        ];
      }
    }
  }

  return buildFallbackCitiesFromNager(code, nagerSampleHolidays);
}

export async function fetchAvailableCountries(): Promise<{
  countries: NagerCountry[];
  fromCache: boolean;
}> {
  try {
    const countries = await fetchJsonCandidates<NagerCountry[]>(nagerUrls('/AvailableCountries'));
    if (Array.isArray(countries) && countries.length > 0) {
      writeLocalCache(COUNTRIES_CACHE_KEY, countries);
      return {countries, fromCache: false};
    }
  } catch {
    // Fallback
  }

  const cached = readLocalCache<NagerCountry[]>(COUNTRIES_CACHE_KEY);
  if (cached && cached.length > 0) {
    return {countries: cached, fromCache: true};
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

export async function fetchNagerYearHolidays(
  countryCode: string,
  year: number,
): Promise<{holidays: NagerPublicHoliday[]; fromCache: boolean}> {
  const code = countryCode.toUpperCase();
  const cacheKey = `${NAGER_CACHE_PREFIX}${code}_${year}`;

  try {
    const holidays = await fetchJsonCandidates<NagerPublicHoliday[]>(
      nagerUrls(`/PublicHolidays/${year}/${code}`),
    );
    if (Array.isArray(holidays)) {
      writeLocalCache(cacheKey, holidays);
      return {holidays, fromCache: false};
    }
  } catch {
    // Fallback
  }

  const cached = readLocalCache<NagerPublicHoliday[]>(cacheKey);
  if (cached) {
    return {holidays: cached, fromCache: true};
  }

  if (code === 'ES') {
    const staticData = await loadStaticFallback();
    const yearData = staticData?.holidaysByYear?.[String(year)];
    if (Array.isArray(yearData)) {
      writeLocalCache(cacheKey, yearData);
      return {holidays: yearData, fromCache: true};
    }
  }

  throw new Error(`No hay datos guardados para ${code} (${year}) sin conexión.`);
}

async function fetchSpanishFestivosIo(
  city: CityOption,
  year: number,
): Promise<{items: FestivosIoItem[]; fromCache: boolean} | null> {
  if (!city.esMeta?.ine) return null;
  const {ine, regionSlug, provinceSlug, citySlug} = city.esMeta;
  const cityKey = `${regionSlug}/${provinceSlug}/${citySlug}`;
  const cacheKey = `${FIO_CITY_CACHE_PREFIX}${ine}_${year}`;

  const urls: string[] = [];
  if (!isStaticHosting()) {
    urls.push(`/api/festivosio/${year}/municipio/${ine}`);
  }
  urls.push(`${FESTIVOS_IO_DIRECT_BASE}/${year}/municipio/${ine}.json`);

  try {
    const res = await fetchJsonCandidates<FestivosIoMunicipioResponse>(urls);
    if (Array.isArray(res.holidays) && res.holidays.length > 0) {
      const items: FestivosIoItem[] = res.holidays.map((h) => ({
        date: h.date,
        name: h.name?.es || Object.values(h.name || {})[0] || 'Festivo',
        level: h.level,
        substitutable: h.substitutable,
      }));
      writeLocalCache(cacheKey, items);
      return {items, fromCache: false};
    }
  } catch {
    // Fallback to localStorage or static bundled backup
  }

  const cached = readLocalCache<FestivosIoItem[]>(cacheKey);
  if (cached && cached.length > 0) {
    return {items: cached, fromCache: true};
  }

  const staticData = await loadStaticFallback();
  const staticCity = staticData?.topCitiesHolidays?.[String(year)]?.[cityKey];
  if (staticCity?.festivosIo && staticCity.festivosIo.length > 0) {
    writeLocalCache(cacheKey, staticCity.festivosIo);
    return {items: staticCity.festivosIo, fromCache: true};
  }

  return null;
}

async function fetchSpanishCityCalendar(
  city: CityOption,
  year: number,
): Promise<{
  regional: CnHolidayItem[];
  provincial: CnHolidayItem[];
  local: CnHolidayItem[];
  fromCache: boolean;
} | null> {
  if (!city.esMeta) return null;
  const {regionSlug, provinceSlug, citySlug} = city.esMeta;
  const cityKey = `${regionSlug}/${provinceSlug}/${citySlug}`;
  const cacheKey = `${CN_CITY_CACHE_PREFIX}${cityKey}_${year}`;

  const urls: string[] = [];
  if (!isStaticHosting()) {
    urls.push(`/api/cn/${year}/localidades/${regionSlug}/${provinceSlug}/${citySlug}`);
  }
  urls.push(`${CN_DIRECT_BASE}/${year}/localidades/${regionSlug}/${provinceSlug}/${citySlug}.json`);

  try {
    const res = await fetchJsonCandidates<CnLocalidadResponse>(urls);
    const block = res.holidays ?? res.calendar;
    if (block) {
      const payload = {
        regional: block.regional ?? [],
        provincial: block.provincial ?? [],
        local: block.local ?? [],
      };
      writeLocalCache(cacheKey, payload);
      return {...payload, fromCache: false};
    }
  } catch {
    // Try localStorage cache
  }

  const cached = readLocalCache<{
    regional: CnHolidayItem[];
    provincial: CnHolidayItem[];
    local: CnHolidayItem[];
  }>(cacheKey);
  if (cached) {
    return {...cached, fromCache: true};
  }

  // Try bundled topCitiesHolidays backup
  const staticData = await loadStaticFallback();
  const staticCity = staticData?.topCitiesHolidays?.[String(year)]?.[cityKey];
  if (staticCity) {
    const payload = {
      regional: staticCity.regional ?? [],
      provincial: staticCity.provincial ?? [],
      local: staticCity.local ?? [],
    };
    writeLocalCache(cacheKey, payload);
    return {...payload, fromCache: true};
  }

  return null;
}

async function fetchOpenHolidaysYear(
  countryCode: string,
  year: number,
): Promise<{holidays: OhPublicHoliday[]; fromCache: boolean} | null> {
  const code = countryCode.toUpperCase();
  if (!OPEN_HOLIDAYS_COUNTRIES.has(code) || code === 'ES') return null;

  const cacheKey = `${OH_HOLIDAYS_CACHE_PREFIX}${code}_${year}`;
  const urls: string[] = [];
  if (!isStaticHosting()) {
    urls.push(`/api/openholidays/PublicHolidays/${year}/${code}`);
  }
  urls.push(
    `${OH_DIRECT_BASE}/PublicHolidays?countryIsoCode=${code}&validFrom=${year}-01-01&validTo=${year}-12-31&languageIsoCode=ES`,
  );

  try {
    const data = await fetchJsonCandidates<OhPublicHoliday[]>(urls);
    if (Array.isArray(data)) {
      writeLocalCache(cacheKey, data);
      return {holidays: data, fromCache: false};
    }
  } catch {
    // Fallback
  }

  const cached = readLocalCache<OhPublicHoliday[]>(cacheKey);
  if (cached) {
    return {holidays: cached, fromCache: true};
  }

  return null;
}

function formatLocalHolidayName(rawName: string, cityName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed || trimmed.toLowerCase() === 'fiesta local' || trimmed.toLowerCase() === 'festivo local') {
    return `Fiesta local · ${cityName}`;
  }
  return trimmed;
}

export async function fetchCityYearHolidays(
  countryCode: string,
  city: CityOption | null,
  year: number,
): Promise<{
  nagerRaw: NagerPublicHoliday[];
  holidays: UnifiedHoliday[];
  fromCache: boolean;
}> {
  const code = countryCode.toUpperCase();
  const regionCode = city?.regionCode || '';
  const merged = new Map<string, UnifiedHoliday>();

  let nagerRes: {holidays: NagerPublicHoliday[]; fromCache: boolean} | null = null;
  try {
    nagerRes = await fetchNagerYearHolidays(code, year);
  } catch (err) {
    if (code !== 'ES' || !city?.esMeta?.ine) {
      throw err;
    }
  }

  let fromCache = nagerRes?.fromCache ?? false;

  // For Spain, festivos.io is the primary authoritative source (BOE + CCAA + named municipal locals)
  if (code === 'ES' && city?.esMeta) {
    const fioRes = await fetchSpanishFestivosIo(city, year);
    if (fioRes && fioRes.items.length > 0) {
      fromCache = fioRes.fromCache;
      const nagerByDate = new Map((nagerRes?.holidays ?? []).map((h) => [h.date, h]));

      for (const item of fioRes.items) {
        if (!item.date) continue;
        let scope: HolidayScope;
        if (item.level === 'local') {
          scope = 'local';
        } else if (item.level === 'regional') {
          scope = 'regional';
        } else {
          const nagerMatch = nagerByDate.get(item.date);
          scope = nagerMatch && !nagerMatch.global ? 'regional' : 'national';
        }

        const label =
          scope === 'local' ? formatLocalHolidayName(item.name, city.name) : item.name;
        const key = `${item.date}|${scope}|${label}`;

        merged.set(key, {
          id: `fio-${item.date}-${scope}-${city.id}-${label}`,
          date: item.date,
          localName: label,
          name: label,
          scope,
          countryCode: 'ES',
          counties: scope === 'national' ? null : regionCode ? [regionCode] : null,
        });
      }

      const scopeOrder: Record<HolidayScope, number> = {national: 0, regional: 1, local: 2};
      const list = Array.from(merged.values()).sort((a, b) => {
        const dCmp = a.date.localeCompare(b.date);
        if (dCmp !== 0) return dCmp;
        return scopeOrder[a.scope] - scopeOrder[b.scope];
      });

      return {
        nagerRaw: nagerRes?.holidays ?? [],
        holidays: list,
        fromCache,
      };
    }
  }

  const nagerHolidays = nagerRes?.holidays ?? [];

  // 1. Seed with Nager.Date national + regional
  for (const h of nagerHolidays) {
    const isNational = h.global || !h.counties || h.counties.length === 0;
    const applies =
      isNational || (regionCode !== '' && Array.isArray(h.counties) && h.counties.includes(regionCode));
    if (!applies) continue;

    const scope: HolidayScope = isNational ? 'national' : 'regional';
    const key = `${h.date}|${scope}`;
    if (!merged.has(key)) {
      merged.set(key, {
        id: `${h.date}-${scope}-${h.localName}`,
        date: h.date,
        localName: h.localName || h.name,
        name: h.name,
        scope,
        countryCode: code,
        counties: h.counties,
      });
    }
  }

  // 2. For Spain fallback (e.g., 2028+ or festivos.io unavailable), enrich via Calendarios Nacionales
  if (code === 'ES' && city?.esMeta) {
    const cnRes = await fetchSpanishCityCalendar(city, year);
    if (cnRes) {
      fromCache = fromCache || cnRes.fromCache;

      const hasDate = (date: string) =>
        Array.from(merged.values()).some((existing) => existing.date === date);

      for (const item of [...cnRes.regional, ...cnRes.provincial]) {
        if (!item.date || hasDate(item.date)) continue;
        const scope: HolidayScope = item.scope === 'nacional' ? 'national' : 'regional';
        merged.set(`${item.date}|${scope}`, {
          id: `${item.date}-${scope}-${item.name}`,
          date: item.date,
          localName: item.name,
          name: item.name,
          scope,
          countryCode: 'ES',
          counties: regionCode ? [regionCode] : null,
        });
      }

      for (const item of cnRes.local) {
        if (!item.date) continue;
        const formatted = formatLocalHolidayName(item.name, city.name);
        const key = `${item.date}|local|${formatted}`;
        merged.set(key, {
          id: `local-${item.date}-${city.id}-${formatted}`,
          date: item.date,
          localName: formatted,
          name: formatted,
          scope: 'local',
          countryCode: 'ES',
          counties: regionCode ? [regionCode] : null,
        });
      }
    }
  }

  // 3. For other OpenHolidays countries, merge regional/local subdivision holidays
  if (code !== 'ES' && city && OPEN_HOLIDAYS_COUNTRIES.has(code)) {
    const ohRes = await fetchOpenHolidaysYear(code, year);
    if (ohRes) {
      fromCache = fromCache || ohRes.fromCache;
      const chain = new Set(city.ancestorCodes && city.ancestorCodes.length > 0 ? city.ancestorCodes : city.id ? [city.id] : []);

      for (const oh of ohRes.holidays) {
        const subCodes = (oh.subdivisions || []).map((s) => s.code);
        const applies =
          oh.nationwide === true ||
          (chain.size > 0 && subCodes.some((sc) => chain.has(sc)));
        if (!applies) continue;

        const title = pickLocalizedText(oh.name) || 'Festivo';
        const scope: HolidayScope = oh.nationwide
          ? 'national'
          : oh.regionalScope === 'Local' || oh.type === 'Optional'
            ? 'local'
            : 'regional';

        const existingOnDate = Array.from(merged.values()).find((e) => e.date === oh.startDate);
        if (existingOnDate && scope !== 'local') continue;

        const key = `${oh.startDate}|${scope}|${title}`;
        if (!merged.has(key)) {
          merged.set(key, {
            id: `oh-${oh.id}`,
            date: oh.startDate,
            localName: title,
            name: title,
            scope,
            countryCode: code,
            counties: subCodes.length > 0 ? subCodes : null,
          });
        }
      }
    }
  }

  const scopeOrder: Record<HolidayScope, number> = {national: 0, regional: 1, local: 2};
  const list = Array.from(merged.values()).sort((a, b) => {
    const dCmp = a.date.localeCompare(b.date);
    if (dCmp !== 0) return dCmp;
    return scopeOrder[a.scope] - scopeOrder[b.scope];
  });

  return {
    nagerRaw: nagerHolidays,
    holidays: list,
    fromCache,
  };
}

export function loadUserPreferences(defaultYear: number): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        countryCode: parsed.countryCode || 'ES',
        cityId: typeof parsed.cityId === 'string' ? parsed.cityId : 'mad/madrid/madrid',
        year: typeof parsed.year === 'number' ? parsed.year : defaultYear,
        calendarMode: parsed.calendarMode === 'annual' ? 'annual' : 'monthly',
      };
    }
  } catch {
    // Ignore parse error
  }
  return {
    countryCode: 'ES',
    cityId: 'mad/madrid/madrid',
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
