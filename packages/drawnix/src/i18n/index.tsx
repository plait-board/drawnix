import React, { createContext, useCallback, useContext, useState, useMemo } from 'react';
import {
  zhTranslations,
  enTranslations,
  ruTranslations,
  arTranslations,
  viTranslations,
  ptBRTranslations,
} from './translations';
import { Language, Translations, I18nContextType, I18nProviderProps } from './types';

const SUPPORTED_LANGUAGES: Language[] = ['zh', 'en', 'ru', 'ar', 'vi', 'pt-BR'];

/**
 * Pick the best supported language for a list of BCP 47 tags, as reported
 * by `navigator.languages`. An exact tag wins first ('pt-BR'), then the
 * primary subtag ('pt-PT' still gets Brazilian Portuguese, 'en-US' gets
 * English). Anything unsupported falls back to English, so a first-time
 * visitor never lands on a language they cannot read.
 */
export const detectLanguage = (candidates?: readonly string[]): Language => {
  const tags =
    candidates ??
    (typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : [navigator.language]
      : []);
  for (const tag of tags) {
    if (!tag) continue;
    const exact = SUPPORTED_LANGUAGES.find(
      (language) => language.toLowerCase() === tag.toLowerCase()
    );
    if (exact) return exact;
    const primary = tag.split('-')[0].toLowerCase();
    const byPrimary = SUPPORTED_LANGUAGES.find(
      (language) => language.split('-')[0].toLowerCase() === primary
    );
    if (byPrimary) return byPrimary;
  }
  return 'en';
};

const DEFAULT_LANGUAGE: Language = detectLanguage();
const boardLanguageMap = new WeakMap<object, Language>();

// Translation data
const translations: Record<Language, Translations> = {
  zh: zhTranslations,
  en: enTranslations,
  ru: ruTranslations,
  ar: arTranslations,
  vi: viTranslations,
  'pt-BR': ptBRTranslations,
};

// Create the context
const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const setBoardLanguage = (board: object, language: Language) => {
  boardLanguageMap.set(board, language);
};

export const I18nProvider: React.FC<I18nProviderProps> = ({
  children,
  defaultLanguage = DEFAULT_LANGUAGE,
  initialLanguage,
  onLanguageChange,
}) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const initial = initialLanguage ?? defaultLanguage;
    return initial;
  });

  const setLanguage = useCallback(
    (newLanguage: Language) => {
      setLanguageState(newLanguage);
      onLanguageChange?.(newLanguage);
    },
    [onLanguageChange]
  );

  const t = useCallback(
    (key: keyof Translations): string => {
      return translations[language][key] || key;
    },
    [language]
  );

  const value: I18nContextType = useMemo(
    () => ({
      language,
      setLanguage,
      t,
    }),
    [language, setLanguage, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }

  return context;
};

export const i18nInsidePlaitHook = (board?: object | null) => {
  const resolveLanguage = () => {
    return (board ? boardLanguageMap.get(board) : undefined) ?? DEFAULT_LANGUAGE;
  };
  const i18n = {
    t: (key: keyof Translations): string => {
      const resolvedLanguage = resolveLanguage();
      return translations[resolvedLanguage][key] || key;
    },
    get language(): Language {
      return resolveLanguage();
    },
  };

  return i18n;
};

export type { Language, Translations, I18nContextType };
