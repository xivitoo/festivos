export type HolidayScope = 'national' | 'regional' | 'local';

export interface NagerCountry {
  countryCode: string;
  name: string;
}

export interface NagerPublicHoliday {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
  fixed: boolean;
  global: boolean;
  counties: string[] | null;
  launchYear: number | null;
  types: string[];
}

export interface CityOption {
  id: string;
  name: string;
  subtitle: string;
  countryCode: string;
  regionCode: string;
  ancestorCodes?: string[];
  esMeta?: {
    ine?: string;
    regionSlug: string;
    provinceSlug: string;
    citySlug: string;
    regionName: string;
    provinceName: string;
  };
}

export interface UnifiedHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  localName: string;
  name: string;
  scope: HolidayScope;
  countryCode: string;
  counties: string[] | null;
}

export type BridgeKind = 'bridge' | 'long_weekend';

export interface BridgeOpportunity {
  id: string;
  kind: BridgeKind;
  startDate: string;
  endDate: string;
  totalDaysOff: number;
  daysToRequest: string[];
  anchorHolidays: UnifiedHoliday[];
  title: string;
  description: string;
}

export interface UserPreferences {
  countryCode: string;
  cityId: string;
  year: number;
  calendarMode: 'monthly' | 'annual';
}
