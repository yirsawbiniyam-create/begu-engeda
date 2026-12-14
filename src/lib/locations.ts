export type LocationType = 'city_admin' | 'zone';

export interface StructuredAddress {
  region: string;
  locationType?: LocationType;
  zone: string;
  city: string;
  wereda: string;
  kebele: string;
}

export const REGION_NAME = 'ቤኒሻንጉል ጉሙዝ ክልል';
export const REGION_DISPLAY = 'ቤኒሻንጉል ጉሙዝ ክልል (Benishangul-Gumuz Region)';

export const PRESET_KEBELES: string[] = [
  'ቀበሌ 01',
  'ቀበሌ 02',
  'ቀበሌ 03',
  'ቀበሌ 04',
  'ቀበሌ 05',
  'ቀበሌ 06',
  'ቀበሌ 07',
  'ቀበሌ 08',
  'ቀበሌ 09',
  'ቀበሌ 10',
];

export interface CityConfig {
  value: string;
  label: string;
  hasWeredas: boolean;
  weredas?: { value: string; label: string }[];
  kebeles?: string[];
}

export const CITY_ADMINISTRATIONS: CityConfig[] = [
  {
    value: 'አሶሳ ከተማ',
    label: 'አሶሳ ከተማ (Assosa City)',
    hasWeredas: true,
    weredas: [
      { value: 'ወረዳ አንድ', label: 'ወረዳ አንድ (Wereda 01)' },
      { value: 'ወረዳ ሁለት', label: 'ወረዳ ሁለት (Wereda 02)' },
    ],
    kebeles: PRESET_KEBELES,
  },
  {
    value: 'ባምባሲ ከተማ',
    label: 'ባምባሲ ከተማ (Bambasi City)',
    hasWeredas: false,
    kebeles: PRESET_KEBELES,
  },
  {
    value: 'ግልገል በለስ ከተማ',
    label: 'ግልገል በለስ ከተማ (Gilgel Beles City)',
    hasWeredas: false,
    kebeles: PRESET_KEBELES,
  },
  {
    value: 'ከማሽ ከተማ',
    label: 'ከማሽ ከተማ (Kamashi City)',
    hasWeredas: false,
    kebeles: PRESET_KEBELES,
  },
];

export interface ZoneConfig {
  value: string;
  label: string;
  isSpecialWereda?: boolean;
  kebeles?: string[];
}

export const ZONES: ZoneConfig[] = [
  { value: 'አሶሳ ዞን', label: 'አሶሳ ዞን (Assosa Zone)' },
  { value: 'መተከል ዞን', label: 'መተከል ዞን (Metekel Zone)' },
  { value: 'ከማሽ ዞን', label: 'ከማሽ ዞን (Kamashi Zone)' },
  {
    value: 'ማዖና ኮሞ ልዩ ወረዳ',
    label: 'ማዖና ኮሞ ልዩ ወረዳ (Mao-Komo Special Wereda)',
    isSpecialWereda: true,
    kebeles: PRESET_KEBELES,
  },
];

export function getCityConfig(cityValue?: string): CityConfig | undefined {
  if (!cityValue) return undefined;
  const normalized = normalizeLocationToken(cityValue);
  return CITY_ADMINISTRATIONS.find(
    (c) => normalizeLocationToken(c.value) === normalized
  );
}

export function getZoneConfig(zoneValue?: string): ZoneConfig | undefined {
  if (!zoneValue) return undefined;
  const normalized = normalizeLocationToken(zoneValue);
  return ZONES.find((z) => normalizeLocationToken(z.value) === normalized);
}

export function isSpecialWeredaZone(zoneValue?: string): boolean {
  return Boolean(getZoneConfig(zoneValue)?.isSpecialWereda);
}

export function isWeredaRequiredForAddress(addr?: Partial<StructuredAddress> | null): boolean {
  if (!addr) return false;
  const locType = addr.locationType || (addr.zone && !addr.city ? 'zone' : 'city_admin');
  if (locType === 'city_admin') {
    return Boolean(getCityConfig(addr.city)?.hasWeredas);
  }
  return Boolean(addr.zone) && !isSpecialWeredaZone(addr.zone);
}

export function normalizeLocationToken(val?: string | null): string {
  if (!val) return '';
  const trimmed = val.trim().toLowerCase();

  // Map legacy bilingual / spelling variants to canonical Amharic values
  const legacyMap: Record<string, string> = {
    'assosa zone / አሶሳ ዞን': 'አሶሳ ዞን',
    'assosa zone': 'አሶሳ ዞን',
    'asosa zone': 'አሶሳ ዞን',
    'assosa city / አሶሳ ከተማ': 'አሶሳ ከተማ',
    'assosa city': 'አሶሳ ከተማ',
    'asosa city': 'አሶሳ ከተማ',
    'bambasi city': 'ባምባሲ ከተማ',
    'gilgel beles city': 'ግልገል በለስ ከተማ',
    'kamashi city': 'ከማሽ ከተማ',
    'metekel zone': 'መተከል ዞን',
    'kamashi zone': 'ከማሽ ዞን',
    'mao-komo special wereda': 'ማዖና ኮሞ ልዩ ወረዳ',
    'wereda 01': 'ወረዳ አንድ',
    'wereda 1': 'ወረዳ አንድ',
    'woreda 01': 'ወረዳ አንድ',
    'woreda 1': 'ወረዳ አንድ',
    'wereda one': 'ወረዳ አንድ',
    'ወረዳ 1': 'ወረዳ አንድ',
    'ወረዳ 01': 'ወረዳ አንድ',
    'ወረዳ ፩': 'ወረዳ አንድ',
    'wereda 02': 'ወረዳ ሁለት',
    'wereda 2': 'ወረዳ ሁለት',
    'woreda 02': 'ወረዳ ሁለት',
    'woreda 2': 'ወረዳ ሁለት',
    'wereda two': 'ወረዳ ሁለት',
    'ወረዳ 2': 'ወረዳ ሁለት',
    'ወረዳ 02': 'ወረዳ ሁለት',
    'ወረዳ ፪': 'ወረዳ ሁለት',
  };

  if (legacyMap[trimmed]) {
    return legacyMap[trimmed];
  }

  return trimmed.replace(/\s+/g, ' ');
}

export function normalizeWeredaComparisonToken(val?: string | null): string {
  const token = normalizeLocationToken(val);
  if (!token) return '';
  if (token === 'ወረዳ አንድ' || token === 'ወረዳ ሁለት') return token;
  return token.replace(/\s*(?:ወረዳ|wereda|woreda)$/i, '').trim();
}

function replaceEthiopicKebeleDigits(input: string): string {
  const ethiopicMap: Record<string, string> = {
    '፩': '1',
    '፪': '2',
    '፫': '3',
    '፬': '4',
    '፭': '5',
    '፮': '6',
    '፯': '7',
    '፰': '8',
    '፱': '9',
    '፲': '10',
  };
  return input.replace(/[፩-፲]/g, (ch) => ethiopicMap[ch] || ch);
}

export function normalizeKebele(val?: string | null): string {
  if (!val) return '';
  const cleaned = replaceEthiopicKebeleDigits(val.trim().toLowerCase())
    .replace(/[-_:]+/g, ' ')
    .replace(/\s+/g, ' ');
  // Normalize "01", "1", "kebele 01", "k 01", "ቀበሌ 1", "01 ቀበሌ", etc.
  const match =
    cleaned.match(/^(?:ቀበሌ|kebele|k|ቀ)?\s*0*([1-9]\d*)$/) ||
    cleaned.match(/^0*([1-9]\d*)\s*(?:ቀበሌ|kebele)$/);
  if (match) {
    const num = match[1].padStart(2, '0');
    return `ቀበሌ ${num}`;
  }
  return cleaned;
}

/**
 * Normalizes user-entered Kebele strings on save so numeric inputs like "1", "01",
 * or "ቀበሌ 1" become canonical "ቀበሌ 01", while preserving custom text names trimmed.
 */
export function canonicalizeKebeleInput(val?: string | null): string {
  if (!val) return '';
  const trimmed = replaceEthiopicKebeleDigits(val.trim()).replace(/\s+/g, ' ');
  const cleaned = trimmed.toLowerCase().replace(/[-_:]+/g, ' ').replace(/\s+/g, ' ');
  const match =
    cleaned.match(/^(?:ቀበሌ|kebele|k|ቀ)?\s*0*([1-9]\d*)$/) ||
    cleaned.match(/^0*([1-9]\d*)\s*(?:ቀበሌ|kebele)$/);
  if (match) {
    return `ቀበሌ ${match[1].padStart(2, '0')}`;
  }
  return trimmed;
}

export function formatAddressSummary(addr?: Partial<StructuredAddress> | null): string {
  if (!addr) return REGION_NAME;
  const parts = [
    addr.city || addr.zone,
    addr.wereda,
    addr.kebele,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' • ') : (addr.region || REGION_NAME);
}

/**
 * Determines whether a hotel/report address falls under a police officer's jurisdiction.
 */
export function doesAddressMatchJurisdiction(
  hotelAddress: Partial<StructuredAddress> | undefined | null,
  policeRole: string | undefined,
  jurisdiction: Partial<StructuredAddress> | undefined | null
): boolean {
  if (!policeRole || policeRole === 'regional_police') return true;
  if (!hotelAddress || !jurisdiction) return false;

  const hZone = normalizeLocationToken(hotelAddress.zone);
  const hCity = normalizeLocationToken(hotelAddress.city);
  const hWereda = normalizeWeredaComparisonToken(hotelAddress.wereda);
  const hKebele = normalizeKebele(hotelAddress.kebele);

  const pZone = normalizeLocationToken(jurisdiction.zone);
  const pCity = normalizeLocationToken(jurisdiction.city);
  const pWereda = normalizeWeredaComparisonToken(jurisdiction.wereda);
  const pKebele = normalizeKebele(jurisdiction.kebele);

  if (policeRole === 'zone_police') {
    return Boolean(pZone && hZone === pZone);
  }

  if (policeRole === 'city_police') {
    return Boolean(pCity && hCity === pCity);
  }

  if (policeRole === 'kebele_police') {
    if (!pKebele || hKebele !== pKebele) return false;
    const requiresWereda = isWeredaRequiredForAddress(jurisdiction);

    if (pCity) {
      if (hCity !== pCity) return false;
      if (pWereda) {
        if (requiresWereda) return hWereda === pWereda;
        if (hWereda && hWereda !== pWereda) return false;
      }
      return true;
    }

    if (pZone) {
      if (hZone !== pZone) return false;
      if (pWereda) {
        if (requiresWereda) return hWereda === pWereda;
        if (hWereda && hWereda !== pWereda) return false;
      }
      return true;
    }

    if (pWereda) {
      return hWereda === pWereda;
    }

    return true;
  }

  if (policeRole === 'wereda_police') {
    // If police has a city configured, hotel must be in that city
    if (pCity) {
      if (hCity !== pCity) return false;
      if (pWereda && hWereda !== pWereda) return false;
      if (pKebele && hKebele !== pKebele) return false;
      return true;
    }

    // If police has a zone configured, hotel must be in that zone
    if (pZone) {
      if (hZone !== pZone) return false;
      if (pWereda && hWereda !== pWereda) return false;
      if (pKebele && hKebele !== pKebele) return false;
      return true;
    }

    // Legacy fallback if only wereda was stored
    if (pWereda) {
      if (hWereda !== pWereda) return false;
      if (pKebele && hKebele !== pKebele) return false;
      return true;
    }
  }

  return false;
}
