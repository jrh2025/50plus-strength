# 50+ 居家徒手肌力訓練（50+ Bodyweight Strength Training）

專為 50+ 中高齡與樂齡族群設計的 **Mobile-First PWA ＋ Tauri v2 Android 原生應用**，核心排課與運動科學邏輯由 **Rust → WebAssembly (`workout-core`)** 驅動，資料透過 **IndexedDB（含持久化保護與 JSON 匯入／匯出）** 完全保存於使用者裝置本機。

## 核心特色

- **完整三階段 30 項標準動作 ＋ 6 項暖身與緩和伸展**
  - **基礎穩健版（10 項）**：含新手前兩週適應模式（2 組 × 8 次，專注姿勢穩定）
  - **進階加強版（10 項）**：循環強化與平衡挑戰
  - **高階挑戰版（10 項）**：單腿控制、伏地挺身與深層肌耐力進階訓練
  - 全部動作支援 **60fps SVG 動態關節示範**（含左右交替、單邊鏡像換邊與扶椅站姿對齊）與原手冊插圖雙模式切換。
- **語音教練、節拍與手機音樂整合**
  - Web Speech API ＋ Android 原生 `TextToSpeech`（透過 `AndroidNativeBridge.speakWithLang`）與 Web Audio 節拍音效，並支援自動報數與 3-2-1 預備倒數。
  - 首頁「運動配樂」卡片內建 **常聽歌曲／手機音樂播放下拉選單**，可直接切換播放手機本機音檔或常用歌單曲目，並自動同步至課後金曲日記。
- **四國語言完整支援**
  - 支援 **繁體中文（`zh-TW`）**、**English（`en`）**、**日本語（`ja`）** 與 **简体中文（`zh-CN`）**，涵蓋介面、30 項動作圖鑑、暖身緩和、動態徽章、語音教練播報與運動打卡圖卡。
- **智慧關節保護與運動紀錄**
  - 訓練中遇關節微痠可一鍵切換為保護替代動作或略過；系統於排課與歷史統計自動提醒近 14 天不適部位。
  - 課後可產生溫馨 **運動打卡圖卡**（PNG 下載／系統分享至 LINE）。

## 專案目錄結構

```text
.
├── crates/
│   ├── workout-core/        # 純 Rust 核心：30 項動作庫、週課表、進度統計與 JSON 備份驗證
│   └── workout-wasm/        # wasm-bindgen 橋接層（輸出至 src/wasm-pkg）
├── src/
│   ├── components/          # React 元件（TodayView, WorkoutPlayer, LibraryView, HistoryView, SettingsView, AnimatedExerciseVisual）
│   ├── i18n/                # 四語系詞庫與動作／步驟在地化轉換
│   ├── services/            # 語音教練、節拍器、音樂播放、打卡圖卡與 Android 原生橋接
│   └── storage/             # IndexedDB 持久化儲存轉接層
├── src-tauri/               # Tauri v2 設定與 Android 原生專案（MainActivity.kt TTS 橋接）
├── public/                  # 手冊動作插圖與 PWA 圖示
├── scripts/                 # 動作插圖與圖示生成輔助腳本
└── release/                 # 簽章完成之瘦身版 Android APK（aarch64）
```

## 本機開發與建置

### 需求環境
- Node.js 20+ & npm
- Rust toolchain（含 `wasm32-unknown-unknown` 與 `wasm-pack`）
- （若需編譯 Android APK）JDK 17、Android SDK 與 NDK 27+

### 常用指令

```bash
# 安裝前端依賴
npm install

# 執行 Rust 核心單元測試
cargo test --workspace

# 建置 WASM 核心 + TypeScript 檢查 + Vite 生產版
npm run build

# 本機啟動開發伺服器
npm run dev

# 建置 Android aarch64 發行版 APK（需先設定 JAVA_HOME / ANDROID_HOME / NDK_HOME）
npx tauri android build --apk --target aarch64
```

## 授權條款

本專案採用 [MIT License](LICENSE) 授權。
