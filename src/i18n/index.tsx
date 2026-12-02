import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import uz from './uz.json';
import ru from './ru.json';
import { getTelegramLanguage } from '../telegram/webapp';

export type Language = 'uz' | 'ru';
export type LocaleKey = keyof typeof uz;
type Dictionary = Record<LocaleKey, string>;
type Translate = (key: LocaleKey, values?: Record<string, string | number>) => string;

interface I18nContextValue { language: Language; setLanguage: (language: Language) => void; t: Translate }
const catalogs: Record<Language, Dictionary> = { uz, ru };
const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getTelegramLanguage());
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const t = useCallback<Translate>((key, values) => {
    let message = catalogs[language][key];
    if (values) {
      for (const [name, value] of Object.entries(values)) message = message.replaceAll(`{${name}}`, String(value));
    }
    return message;
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('I18nProvider is missing');
  return context;
}
