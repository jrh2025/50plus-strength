export type AppLanguage = "zh-TW" | "en" | "ja" | "zh-CN";

export const LANGUAGE_OPTIONS: {
  value: AppLanguage;
  label: string;
  shortLabel: string;
}[] = [
  { value: "zh-TW", label: "繁體中文", shortLabel: "繁中" },
  { value: "en", label: "English", shortLabel: "EN" },
  { value: "ja", label: "日本語", shortLabel: "日本語" },
  { value: "zh-CN", label: "简体中文", shortLabel: "简中" },
];

export const BCP47_LOCALE_MAP: Record<AppLanguage, string> = {
  "zh-TW": "zh-TW",
  en: "en-US",
  ja: "ja-JP",
  "zh-CN": "zh-CN",
};

export function normalizeLanguage(raw?: string | null): AppLanguage {
  if (raw === "en" || raw === "ja" || raw === "zh-CN" || raw === "zh-TW") {
    return raw;
  }
  return "zh-TW";
}
