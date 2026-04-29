'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { Store } from '@/lib/store';
import { type Lang, type Translations, type Vars, dictionaries, t } from '@/lib/i18n';

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  dict: Translations;
  t: (str: string, vars?: Vars) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: reads localStorage synchronously on first client render.
  // This prevents any EN→FR flash for users who have 'fr' stored.
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === 'undefined') return 'en';
    try {
      const raw = localStorage.getItem('edustream_data');
      if (raw) {
        const data = JSON.parse(raw) as { settings?: { language?: string } };
        if (data?.settings?.language === 'fr') return 'fr';
      }
    } catch {
      // fall through to default
    }
    return 'en';
  });

  // Keep <html lang="..."> attribute in sync after hydration
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    Store.updateSettings({ language: l });
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, dict: dictionaries[lang], t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
