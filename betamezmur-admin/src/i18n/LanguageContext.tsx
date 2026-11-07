import { createContext, useContext, useState, type ReactNode } from 'react';

import {
  translate,
  type InterfaceLanguage,
  type TranslationKey,
} from './translations';

const LANGUAGE_STORAGE_KEY = 'betamezmur_interface_language';

type LanguageContextType = {
  interfaceLanguage: InterfaceLanguage;
  setInterfaceLanguage: (language: InterfaceLanguage) => void;
  t: (key: TranslationKey, values?: Record<string, string>) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

function getSavedLanguage(): InterfaceLanguage {
  try {
    const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);

    if (
      savedLanguage === 'en' ||
      savedLanguage === 'am' ||
      savedLanguage === 'om'
    ) {
      return savedLanguage;
    }
  } catch {
    // Use English if browser storage is unavailable.
  }

  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [interfaceLanguage, setInterfaceLanguageState] =
    useState<InterfaceLanguage>(getSavedLanguage);

  function setInterfaceLanguage(language: InterfaceLanguage) {
    setInterfaceLanguageState(language);

    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // The selected language still works for the current session.
    }
  }

  function t(key: TranslationKey, values?: Record<string, string>) {
    return translate(interfaceLanguage, key, values);
  }

  return (
    <LanguageContext.Provider
      value={{
        interfaceLanguage,
        setInterfaceLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return context;
}
