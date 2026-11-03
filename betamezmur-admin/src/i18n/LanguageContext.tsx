import { createContext, useContext, useState, type ReactNode } from 'react';

import {
  translate,
  type InterfaceLanguage,
  type TranslationKey,
} from './translations';

type LanguageContextType = {
  interfaceLanguage: InterfaceLanguage;
  setInterfaceLanguage: (language: InterfaceLanguage) => void;
  t: (key: TranslationKey, values?: Record<string, string>) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [interfaceLanguage, setInterfaceLanguage] =
    useState<InterfaceLanguage>('en');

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
