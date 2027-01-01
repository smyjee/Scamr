import type { Region } from './contacts';

export type { Region } from './contacts';

// Guess the reader's region from the browser's language list (never from
// geolocation). It is only a default: the reader can change it.
const EU_COUNTRIES = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
const INDIAN_LANGUAGES = new Set(['hi', 'bn', 'te', 'mr', 'ta', 'ur', 'gu', 'kn', 'ml', 'or', 'pa', 'as']);
const EU_LANGUAGES = new Set(['de', 'fr', 'it', 'es', 'nl', 'pl', 'pt', 'sv', 'da', 'fi', 'cs', 'sk', 'sl', 'hr', 'hu', 'ro', 'bg', 'el', 'et', 'lv', 'lt', 'mt', 'ga']);

export function guessRegion(languages: readonly string[]): Region {
  for (const tag of languages) {
    const [lang = '', ...rest] = tag.split(/[-_]/);
    const country = rest.find((p) => /^[A-Za-z]{2}$/.test(p))?.toUpperCase();
    if (country === 'GB' || country === 'UK') return 'UK';
    if (country === 'US') return 'US';
    if (country === 'CA') return 'CA';
    if (country === 'AU' || country === 'NZ') return 'AU';
    if (country === 'IN') return 'IN';
    if (country && EU_COUNTRIES.has(country)) return 'EU';
    if (INDIAN_LANGUAGES.has(lang.toLowerCase())) return 'IN';
    if (EU_LANGUAGES.has(lang.toLowerCase())) return 'EU';
  }
  return 'EU';
}
