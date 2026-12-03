import type {NagerCountry, NagerPublicHoliday} from '../types/holidays';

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
};

export function getCountryDisplayName(countryCode: string, countries: NagerCountry[]): string {
  if (COUNTRY_NAMES_ES[countryCode]) {
    return COUNTRY_NAMES_ES[countryCode];
  }
  const found = countries.find((c) => c.countryCode === countryCode);
  return found ? found.name : countryCode;
}

export function getRegionDisplayName(countryCode: string, regionCode: string): string {
  if (!regionCode) return 'Todo el país (solo nacionales)';
  if (countryCode === 'ES' && SPAIN_REGIONS[regionCode]) {
    return SPAIN_REGIONS[regionCode];
  }
  const parts = regionCode.split('-');
  if (parts.length > 1) {
    return `${parts.slice(1).join('-')} (${regionCode})`;
  }
  return regionCode;
}

export interface RegionOption {
  code: string;
  label: string;
}

export function getAvailableRegions(
  countryCode: string,
  holidays: NagerPublicHoliday[],
): RegionOption[] {
  const codes = new Set<string>();

  if (countryCode === 'ES') {
    for (const code of Object.keys(SPAIN_REGIONS)) {
      codes.add(code);
    }
  }

  for (const h of holidays) {
    if (Array.isArray(h.counties)) {
      for (const c of h.counties) {
        if (c) codes.add(c);
      }
    }
  }

  return Array.from(codes)
    .map((code) => ({
      code,
      label: getRegionDisplayName(countryCode, code),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));
}
