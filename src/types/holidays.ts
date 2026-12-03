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

export interface LocalHoliday {
  id: string;
  date: string; // YYYY-MM-DD (or if recurring, uses month-day for any year)
  name: string;
  countryCode: string;
  regionCode: string; // '' means whole country, or specific region code like 'ES-MD'
  recurring: boolean;
}

export interface UnifiedHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  localName: string;
  name: string;
  scope: HolidayScope;
  countryCode: string;
  counties: string[] | null;
  isCustomLocal?: boolean;
  recurring?: boolean;
  localId?: string;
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
  regionCode: string;
  year: number;
  calendarMode: 'monthly' | 'annual';
}
