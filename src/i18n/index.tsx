import React, { createContext, useContext, useMemo } from "react";
import type { AppLanguage } from "./types";
import { BCP47_LOCALE_MAP } from "./types";
import { translateUi } from "./ui";

export * from "./types";
export * from "./catalog";

interface I18nContextValue {
  lang: AppLanguage;
  locale: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "zh-TW",
  locale: "zh-TW",
  t: (key, params) => translateUi("zh-TW", key, params),
});

export const I18nProvider: React.FC<{
  lang: AppLanguage;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      locale: BCP47_LOCALE_MAP[lang],
      t: (key, params) => translateUi(lang, key, params),
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
