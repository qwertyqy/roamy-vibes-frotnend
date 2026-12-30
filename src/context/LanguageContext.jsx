import React, { createContext, useContext, useState, useEffect } from "react";
import { groupToursTranslations } from "../locales/groupTours";

export const LanguageContext = createContext(null);

const STORAGE_KEY = "roamy_lang";

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    // Check localStorage, or fallback to English
    return localStorage.getItem(STORAGE_KEY) || "en";
  });

  const setLang = (newLang) => {
    if (newLang === lang) return;
    setLangState(newLang);
    localStorage.setItem(STORAGE_KEY, newLang);
  };

  const t = groupToursTranslations[lang] || groupToursTranslations.en;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => {},
      t: groupToursTranslations.en,
    };
  }
  return ctx;
}
