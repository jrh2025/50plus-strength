import { getAndroidBridge } from "./nativeBridge";

/**
 * 溫潤節拍與提示音效服務
 * Android App 優先走原生 AudioTrack PCM 合成器，繞過 WebView 手勢封鎖；
 * Web / PWA 端使用 Web Audio API，並提供 unlock() 供按鈕點擊解鎖。
 */
class MetronomeAudioService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** 於使用者點擊按鈕時主動解鎖 Web AudioContext */
  unlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // 忽略錯誤
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    gainPeak = 0.22,
    delaySec = 0,
    type: OscillatorType = "sine"
  ) {
    const android = getAndroidBridge();
    if (android) {
      const durationMs = Math.max(45, Math.round(durationSec * 1000));
      const volume = Math.min(0.65, Math.max(0.15, gainPeak * 2.2));
      if (delaySec <= 0.01) {
        android.playTone(freq, durationMs, volume);
      } else {
        window.setTimeout(() => {
          android.playTone(freq, durationMs, volume);
        }, Math.round(delaySec * 1000));
      }
      return;
    }

    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // 靜默容錯
    }
  }

  /** 暖身與緩和階段溫和節拍提示音 */
  playGentlePulse(enabled: boolean, accent = false): void {
    if (!enabled) return;
    this.playTone(accent ? 440 : 330, 0.09, accent ? 0.16 : 0.11, 0, "sine");
  }

  /** 每一下動作起始輕拍 */
  playBeat(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(523.25, 0.14, 0.24, 0, "sine"); // C5
  }

  /** 頂點停留提示音 */
  playHoldCue(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(659.25, 0.16, 0.22, 0, "triangle"); // E5
  }

  /** 換邊雙音 */
  playSideSwitch(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(587.33, 0.15, 0.24, 0, "sine"); // D5
    this.playTone(783.99, 0.22, 0.26, 0.16, "sine"); // G5
  }

  /** 倒數 3-2-1 提示音 */
  playCountdownTick(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(440, 0.12, 0.22, 0, "sine"); // A4
  }

  /** 預備開始提示高音 */
  playStartGo(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(783.99, 0.24, 0.28, 0, "sine"); // G5
  }

  /** 完成一組／完成訓練的溫暖和弦 */
  playCompleteChord(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(523.25, 0.32, 0.22, 0, "sine"); // C5
    this.playTone(659.25, 0.32, 0.2, 0.1, "sine"); // E5
    this.playTone(783.99, 0.42, 0.24, 0.2, "sine"); // G5
  }

  /** 供設定頁測試節拍試聽 */
  playTestSequence(enabled = true): void {
    if (!enabled) return;
    this.unlock();
    this.playTone(523.25, 0.14, 0.24, 0, "sine");
    this.playTone(659.25, 0.14, 0.24, 0.35, "sine");
    this.playTone(783.99, 0.26, 0.26, 0.7, "sine");
  }
}

export const metronomeAudio = new MetronomeAudioService();
