# 50+ 居家徒手肌力訓練（50+ Bodyweight Strength Training）

專為 **50+ 中高齡與樂齡族群** 打造的離線互動式居家徒手肌力訓練系統，支援 **Mobile-First PWA** 與 **Tauri v2 Android 原生應用（含 36 張高清原圖與內建 6 首專屬運動音樂約 30.80 MiB）**。以科學化三階漸進課表為基礎，結合 **Rust / WebAssembly 核心引擎**、**60fps 精細繪本動態關節示範（支援 250% 放大與 0.5x 慢動作）**、**四國語言語音教練與全階段節拍** 以及 **本機隱私儲存（IndexedDB）**，讓長輩在安全、無壓力的環境中養成規律肌力習慣。

[![Platform](https://img.shields.io/badge/Platform-Android%20APK%20%7C%20PWA-3D6B59)](#快速體驗與下載)
[![Core](https://img.shields.io/badge/Core-Rust%20%2B%20WASM-B85A3A)](#系統架構)
[![Languages](https://img.shields.io/badge/i18n-繁中%20%7C%20EN%20%7C%20日本語%20%7C%20简中-5A5475)](#多國語言支援)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

---

## 📚 文件導覽（Documentation）

| 文件 | 說明與適用對象 | 連結 |
| :--- | :--- | :--- |
| **完整三階訓練手冊** | 完整收錄基礎＋進階＋高階 30 項動作圖文解析、暖身緩和、三週課表與升降階地圖（12 頁 A4） | [50+ 居家徒手肌力訓練手冊（基礎版+進階版+高階版）.pdf](50%2B%20%E5%B1%85%E5%AE%B6%E5%BE%92%E6%89%8B%E8%82%8C%E5%8A%9B%E8%A8%93%E7%B7%B4%E6%89%8B%E5%86%8A%EF%BC%88%E5%9F%BA%E7%A4%8E%E7%89%88%2B%E9%80%B2%E9%9A%8E%E7%89%88%2B%E9%AB%98%E9%9A%8E%E7%89%88%EF%BC%89.pdf) |
| **軟體規格書** | 系統分層架構、IndexedDB 資料模型、30 項動作對照表、8 項 WASM API 與 Android 橋接契約 | [docs/SOFTWARE_SPEC.md](docs/SOFTWARE_SPEC.md) |
| **設計理念** | 樂齡視覺心理、防憋氣呼吸設計、反焦慮連續達標機制與 Rust + WASM 技術選型思考 | [docs/DESIGN_PHILOSOPHY.md](docs/DESIGN_PHILOSOPHY.md) |
| **使用手冊** | Android APK / PWA 安裝步驟、內建音樂選單、圖鑑放大檢視、LINE 打卡圖卡與換機備份教學 | [docs/USER_MANUAL.md](docs/USER_MANUAL.md) |
| **隱私權政策** | 離線零資料蒐集說明與運動安全非醫療免責聲明（可供 GitHub Pages 部署） | [docs/privacy-policy.html](docs/privacy-policy.html) |
| **原版參考手冊** | 早期基礎版與進階加強版原始教材（8 頁） | [50+ 居家徒手肌力訓練手冊（基礎版與進階加強版）.pdf](50%2B%20%E5%B1%85%E5%AE%B6%E5%BE%92%E6%89%8B%E8%82%8C%E5%8A%9B%E8%A8%93%E7%B7%B4%E6%89%8B%E5%86%8A%EF%BC%88%E5%9F%BA%E7%A4%8E%E7%89%88%E8%88%87%E9%80%B2%E9%9A%8E%E5%8A%A0%E5%BC%B7%E7%89%88%EF%BC%89.pdf) |

---

## 📱 快速體驗與下載

- **Android 安裝檔（v1.0.1 正式簽章 `aarch64` / `arm64-v8a`）**：[release/50plus-strength-v1.0.1-arm64.apk](release/50plus-strength-v1.0.1-arm64.apk)（支援 16 KB 分頁對齊，含全套 36 張手冊原圖與 6 首內建運動音樂約 `30.8 MiB`，適用 Android 7.0+）
- **完全離線運作**：不需註冊帳號、無雲端追蹤，所有運動紀錄、偏好設定與關節回饋皆保存於手機本機 IndexedDB，並支援一鍵匯出 `.json` 備份檔。

---

## ✨ 核心功能亮點

### 1. 三階段 30 項標準動作 ＋ 6 項暖身／緩和伸展
- **基礎穩健版（10 項）**：椅子坐站、扶椅踮腳尖／側抬腿／後抬腿、微蹲靜止、靠牆伏地挺身、W 字背肌收縮、徒手肩推、扶椅鳥狗式、仰躺死蟲式。內建 **新手前兩週適應模式**（2 組 × 8 次，先求穩定不適）。
- **進階加強版（10 項）**：徒手深蹲、單腳踮腳尖、後跨／側弓箭步、單腳臀橋、跪姿伏地挺身、俯臥超人式、椅緣撐體、標準棒式、慢速登山者。
- **高階挑戰版（10 項）**：保加利亞分腿蹲、慢放單腳踮腳尖、後跨弓箭步提膝、滑步側弓箭步交替、高架單腳臀橋、標準伏地挺身、超人式 Y-T-W 複合背肌、直腿椅緣撐體、動態棒式輪流抬腳、交叉慢速登山者。
- **週課表智慧編排**：週一二四五分組強化、週六全身循環（另支援 **10 分鐘快速 2 輪循環**）、週三散步／暖身主動恢復、週日修復打卡日。

### 2. 60fps 精細繪本關節示範 ＋ 36 項動作圖鑑（含暖身與緩和）250% 放大檢視
- 全部 30 項肌力動作與 6 項暖身／緩和伸展皆同時具備 **精細繪本級 60fps SVG 關節動畫**（含發力肌群光暈、姿勢虛線基準線、動態箭頭、木紋實木椅與鞋手細節）與 **全套 36 張手冊高清 WebP 原圖**（`basic_01..10`、`adv_01..10`、`expert_01..10`、`warmup_*`、`cooldown_*`），三種難度與暖身／緩和皆支援「動態示範 ↔ 原圖」一鍵切換，功能完全一致。
- 單邊動作自動拆解為「左側 → 6 秒換邊提示 → 右側」並鏡像翻轉動畫；左右交替動作具備雙半週期動畫與明確換側徽章，扶椅類動作嚴格對齊人物扶椅手勢。
- **36 項動作圖鑑全螢幕放大燈箱**：收錄三大階段 30 項與暖身／緩和 6 項，支援 **暖身與緩和** 專屬篩選、語音朗讀，並可對動態示範與手冊原圖進行 **100%～250% 自由縮放與滑動捲覽**，動態模式另提供 **0.5x 慢動作** 與 **暫停／繼續**，讓初學者清楚看懂每個動作要領。

### 3. 四國語言系統與全階段高對比語音／節拍教練
<a id="多國語言支援"></a>
- 支援 **繁體中文（`zh-TW`）**、**English（`en`）**、**日本語（`ja`）** 與 **简体中文（`zh-CN`）**。
- 涵蓋完整介面、36 項動作圖鑑（含 30 項肌力訓練與 6 項暖身／緩和）、動態示範徽章、語音教練播報及打卡圖卡。
- 播放器頂部「語音」與「節拍」採用統一的高對比綠底提示（啟用深鼠尾草綠底白字＋圖示、關閉白底灰字）；除 **3-2-1 預備倒數**、**呼吸節奏圓環** 與 **倒數／累計報數** 外，**暖身暖機與緩和伸展階段亦支援柔和節拍提示**，搭配 Android 原生 `TextToSpeech`（`speakWithLang`）四語播報，不怕無聲或螢幕休眠。

### 4. 內建 6 首 50+ 專屬運動音樂 ＋ 手機選曲整合
- 內建 6 首高音質離線運動音樂（*Standing Tall*、*Velvet Morning Stride*、*Cedar Tides*、*Spine of the Oak*、*Breathe Out the Heavy Light*、*Between the Floorboards*），可於首頁下拉選單或設定頁直接一點即播，並與個人本機 MP3、自訂歌單同步寫入運動日記。

### 5. 智慧關節保護與溫馨 LINE 打卡圖卡
- 支援記錄膝蓋、腰背、肩膀、腳踝與手腕微不適：訓練中可一鍵降階或略過；系統將於接下來 **14 天** 排課時主動提供溫和替代動作建議（基礎版入門動作亦提供減量／縮小幅度保護提示）。
- 支援個人自訂暱稱與跟練「嚴格逐格回上一步」（含打卡前返回最後一步），課後可一鍵產出個人化高解析 **完成證明圖卡**（PNG 下載／系統分享至 LINE，含累計完成次數）；歷史頁自動統計「溫和連續達標週數（每週 ≥ 2 次）」、「運動金曲排行榜」與 **進階挑戰升級推薦**。

---

## 🏗️ 系統架構
<a id="系統架構"></a>

```mermaid
flowchart LR
    UI["React 19 + TS + Tailwind v4 UI"] --> I18N["4 語系層 (src/i18n)"]
    UI --> WASM["Rust 核心 (workout-core -> workout-wasm)"]
    UI --> IDB["本機儲存 (IndexedDB + JSON 備份)"]
    UI --> AUDIO["語音 / 節拍 / 音樂播放"]
    AUDIO -. Android 原生橋接 .-> KOTLIN["Tauri v2 MainActivity.kt (TTS / AudioTrack / MediaPlayer)"]
```

- 更詳細的介面契約、WASM API 清單與建置瘦身規範請參閱 [軟體規格書](docs/SOFTWARE_SPEC.md)。

---

## 📁 專案目錄結構

```text
.
├── docs/                    # 軟體規格書、設計理念與使用手冊
├── music/                   # 6 首專屬 50+ 運動音樂原始音檔
├── crates/
│   ├── workout-core/        # 純 Rust 核心：30 項動作庫、週課表、統計與備份驗證
│   └── workout-wasm/        # wasm-bindgen 橋接層（編譯輸出至 src/wasm-pkg）
├── src/
│   ├── components/          # UI 元件（TodayView, WorkoutPlayer, LibraryView, HistoryView, SettingsView, AnimatedExerciseVisual）
│   ├── core/                # 型別定義、builtinMusic 內建音樂清單與 WASM 橋接
│   ├── i18n/                # 四語系詞庫與動作／步驟轉換
│   ├── services/            # 語音教練、節拍器、音樂播放、Canvas 圖卡、Wake Lock 與原生橋接
│   └── storage/             # IndexedDB 持久化儲存轉接層
├── src-tauri/               # Tauri v2 與 Android 原生專案（MainActivity.kt 橋接與 R8 規則）
├── pics/                    # 手冊高階版與暖身＋緩和原始高解析圖檔（JPEG）
├── public/                  # 全套 36 張手冊動作原圖（WebP）、內建 MP3 資產與 PWA 圖示
├── scripts/                 # 插圖／圖示擷取與完整三階段手冊 PDF 生成腳本
└── release/                 # 已對齊並簽章之 Android Release APK（aarch64）
```

---

## 🛠️ 本機開發與建置

### 需求環境
- Node.js 20+ 與 npm
- Rust toolchain（含 `wasm32-unknown-unknown` target 與 `wasm-pack`）
- （選用，編譯 Android APK 所需）JDK 17、Android SDK 與 NDK 27+

### 常用指令

```bash
# 1. 安裝前端依賴
npm install

# 2. 執行 Rust 核心單元測試
cargo test --workspace

# 3. 建置 WASM 核心 + TypeScript 型別檢查 + Vite 生產版
npm run build

# 4. 本機啟動開發伺服器
npm run dev

# 5. 建置 Android aarch64 Release APK（需先設定 JAVA_HOME / ANDROID_HOME / NDK_HOME）
npx tauri android build --apk --target aarch64
```

---

## 📄 授權條款

本專案採用 [MIT License](LICENSE) 授權。
