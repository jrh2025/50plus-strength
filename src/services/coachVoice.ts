import { BCP47_LOCALE_MAP, type AppLanguage } from "../i18n/types";
import { getAndroidBridge } from "./nativeBridge";

/**
 * 多國語言教練語音服務（繁中／英／日／簡中）
 * Android App 優先走原生系統 TextToSpeech 橋接並動態切換語系；
 * 網頁版 / PWA 則使用瀏覽器 Web Speech API，並在無語音環境靜默降級。
 */
class CoachVoiceService {
  private initialized = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];

  private ensureInit() {
    if (this.initialized) return;
    this.initialized = true;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const loadVoices = () => {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.cachedVoices = [];
      }
    };

    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    }
  }

  private pickVoiceForLang(lang: AppLanguage): SpeechSynthesisVoice | null {
    if (this.cachedVoices.length === 0 && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.cachedVoices = [];
      }
    }
    const voices = this.cachedVoices;
    if (voices.length === 0) return null;

    const target = BCP47_LOCALE_MAP[lang].toLowerCase();
    const prefix = lang === "en" ? "en" : lang === "ja" ? "ja" : "zh";

    return (
      voices.find(
        (v) =>
          v.lang.toLowerCase() === target ||
          v.lang.toLowerCase().replace("_", "-") === target
      ) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
      null
    );
  }

  isSupported(): boolean {
    if (getAndroidBridge()) return true;
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  speak(
    text: string,
    enabled: boolean,
    rate = 0.95,
    interrupt = true,
    lang: AppLanguage = "zh-TW"
  ): void {
    if (!enabled || !text.trim()) return;

    const safeRate = Math.min(1.4, Math.max(0.7, rate));
    const localeTag = BCP47_LOCALE_MAP[lang];

    const android = getAndroidBridge();
    if (android) {
      try {
        if (typeof android.speakWithLang === "function") {
          android.speakWithLang(text, safeRate, interrupt, localeTag);
        } else {
          android.speak(text, safeRate, interrupt);
        }
        return;
      } catch {
        // 退回 Web Speech
      }
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    this.ensureInit();

    try {
      const synth = window.speechSynthesis;
      if (interrupt) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = localeTag;
      const voice = this.pickVoiceForLang(lang);
      if (voice) {
        utter.voice = voice;
      }
      utter.rate = safeRate;
      utter.pitch = 1.02;
      utter.volume = 1.0;
      synth.speak(utter);
    } catch {
      // 靜默容錯，確保不中斷跟練計時
    }
  }

  stop(): void {
    const android = getAndroidBridge();
    if (android) {
      try {
        android.stopSpeak();
      } catch {
        // 忽略錯誤
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // 忽略錯誤
      }
    }
  }
}

export interface AndroidTtsStatus {
  ready: boolean;
  supported: boolean;
  missingData: boolean;
  initFailed?: boolean;
  enginePackage: string;
  engineLabel: string;
  hasGoogleTts: boolean;
}

export function getAndroidTtsStatus(lang: AppLanguage): AndroidTtsStatus | null {
  const android = getAndroidBridge();
  if (!android || typeof android.getTtsStatus !== "function") return null;
  try {
    const raw = android.getTtsStatus(BCP47_LOCALE_MAP[lang]);
    return JSON.parse(raw) as AndroidTtsStatus;
  } catch {
    return null;
  }
}

export function installAndroidTtsData(): boolean {
  const android = getAndroidBridge();
  if (!android || typeof android.installTtsData !== "function") return false;
  try {
    android.installTtsData();
    return true;
  } catch {
    return false;
  }
}

export function openAndroidTtsSettings(): boolean {
  const android = getAndroidBridge();
  if (!android || typeof android.openTtsSettings !== "function") return false;
  try {
    android.openTtsSettings();
    return true;
  } catch {
    return false;
  }
}

export const coachVoice = new CoachVoiceService();
