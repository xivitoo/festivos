import type {CityOption, NagerCountry, NagerPublicHoliday} from '../types/holidays';

export const SPAIN_REGIONS: Record<string, string> = {
  'ES-AN': 'Andalucía',
  'ES-AR': 'Aragón',
  'ES-AS': 'Asturias',
  'ES-IB': 'Illes Balears',
  'ES-CN': 'Canarias',
  'ES-CB': 'Cantabria',
  'ES-CL': 'Castilla y León',
  'ES-CM': 'Castilla-La Mancha',
  'ES-CT': 'Cataluña',
  'ES-CE': 'Ceuta',
  'ES-VC': 'Comunitat Valenciana',
  'ES-EX': 'Extremadura',
  'ES-GA': 'Galicia',
  'ES-MD': 'Comunidad de Madrid',
  'ES-ML': 'Melilla',
  'ES-MC': 'Región de Murcia',
  'ES-NC': 'Comunidad Foral de Navarra',
  'ES-PV': 'País Vasco',
  'ES-RI': 'La Rioja',
};

export const COUNTRY_NAMES_ES: Record<string, string> = {
  ES: 'España',
  PT: 'Portugal',
  FR: 'Francia',
  DE: 'Alemania',
  IT: 'Italia',
  GB: 'Reino Unido',
  US: 'Estados Unidos',
  MX: 'México',
  AR: 'Argentina',
  CO: 'Colombia',
  CL: 'Chile',
  PE: 'Perú',
  BR: 'Brasil',
  AD: 'Andorra',
  BE: 'Bélgica',
  NL: 'Países Bajos',
  CH: 'Suiza',
  AT: 'Austria',
  IE: 'Irlanda',
  PL: 'Polonia',
  SE: 'Suecia',
  NO: 'Noruega',
  DK: 'Dinamarca',
  FI: 'Finlandia',
  CA: 'Canadá',
  AU: 'Australia',
  JP: 'Japón',
  AL: 'Albania',
  BG: 'Bulgaria',
  CZ: 'Chequia',
  EE: 'Estonia',
  HR: 'Croacia',
  HU: 'Hungría',
  LI: 'Liechtenstein',
  LT: 'Lituania',
  LU: 'Luxemburgo',
  LV: 'Letonia',
  MC: 'Mónaco',
  MD: 'Moldavia',
  MT: 'Malta',
  RO: 'Rumanía',
  RS: 'Serbia',
  SI: 'Eslovenia',
  SK: 'Eslovaquia',
  SM: 'San Marino',
  VA: 'Ciudad del Vaticano',
  ZA: 'Sudáfrica',
};

const SUBDIVISION_LABELS: Record<string, string> = {
  'GB-ENG': 'Inglaterra (Londres, Manchester...)',
  'GB-SCT': 'Escocia (Edimburgo, Glasgow...)',
  'GB-WLS': 'Gales (Cardiff, Swansea...)',
  'GB-NIR': 'Irlanda del Norte (Belfast...)',
  'US-CA': 'California (Los Ángeles, San Francisco...)',
  'US-NY': 'Nueva York (Nueva York...)',
  'US-TX': 'Texas (Houston, Austin...)',
  'US-FL': 'Florida (Miami, Orlando...)',
  'US-IL': 'Illinois (Chicago...)',
  'US-MA': 'Massachusetts (Boston...)',
  'US-WA': 'Washington (Seattle...)',
};

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getCountryDisplayName(countryCode: string, countries: NagerCountry[]): string {
  if (COUNTRY_NAMES_ES[countryCode]) {
    return COUNTRY_NAMES_ES[countryCode];
  }
  const found = countries.find((c) => c.countryCode === countryCode);
  return found ? found.name : countryCode;
}

export function getRegionDisplayName(countryCode: string, regionCode: string): string {
  if (!regionCode) return 'Todo el país';
  if (countryCode === 'ES' && SPAIN_REGIONS[regionCode]) {
    return SPAIN_REGIONS[regionCode];
  }
  if (SUBDIVISION_LABELS[regionCode]) {
    return SUBDIVISION_LABELS[regionCode];
  }
  const parts = regionCode.split('-');
  if (parts.length > 1) {
    return `${parts.slice(1).join('-')} (${regionCode})`;
  }
  return regionCode;
}

export function buildFallbackCitiesFromNager(
  countryCode: string,
  holidays: NagerPublicHoliday[],
): CityOption[] {
  const codes = new Set<string>();
  for (const h of holidays) {
    if (Array.isArray(h.counties)) {
      for (const c of h.counties) {
        if (c) codes.add(c);
      }
    }
  }

  const options: CityOption[] = Array.from(codes)
    .map((code) => ({
      id: code,
      name: getRegionDisplayName(countryCode, code),
      subtitle: code,
      countryCode,
      regionCode: code,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return [
    {
      id: '',
      name: 'Todo el país (festivos nacionales)',
      subtitle: getCountryDisplayName(countryCode, []),
      countryCode,
      regionCode: '',
    },
    ...options,
  ];
}
