/**
 * The languages Mosaic Voice supports. Adding a language means adding an entry
 * here, a grammar module in src/grammar, words in src/data/vocabulary.ts and
 * UI strings in src/i18n/strings.ts. No screen code changes.
 */
export type LangCode = 'en' | 'ar' | 'hi';

export interface LanguageInfo {
  code: LangCode;
  /** Name of the language written in that language (shown on the switch). */
  nativeName: string;
  /** Short label for the one-tap language switch. */
  shortLabel: string;
  rtl: boolean;
  /** BCP 47 tags to try for text-to-speech, best first. */
  ttsLanguages: string[];
}

export const LANGUAGES: Record<LangCode, LanguageInfo> = {
  en: {
    code: 'en',
    nativeName: 'English',
    shortLabel: 'EN',
    rtl: false,
    ttsLanguages: ['en-GB', 'en-US', 'en-IN', 'en-AU', 'en'],
  },
  ar: {
    code: 'ar',
    nativeName: 'العربية',
    shortLabel: 'ع',
    rtl: true,
    // Gulf voices are rare on devices; fall back to Saudi/Egyptian/any Arabic.
    ttsLanguages: ['ar-AE', 'ar-SA', 'ar-EG', 'ar-XA', 'ar'],
  },
  hi: {
    code: 'hi',
    nativeName: 'हिन्दी',
    shortLabel: 'हि',
    rtl: false,
    ttsLanguages: ['hi-IN', 'hi'],
  },
};

export const LANG_ORDER: LangCode[] = ['en', 'ar', 'hi'];

export function isLangCode(value: unknown): value is LangCode {
  return value === 'en' || value === 'ar' || value === 'hi';
}
