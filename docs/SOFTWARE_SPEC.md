# 50+ 居家徒手肌力訓練 — 軟體規格書（Software Specification）

**文件版本**：v1.1  
**對應軟體版本**：`Strength50Plus` v0.1.0（Android Package：`com.strength50plus.app`）  
**最後更新日期**：2026-12-17

---

## 1. 產品概述

**50+ 居家徒手肌力訓練** 是一套專為 50 歲以上中高齡與樂齡族群設計的跨平台居家運動引導與紀錄應用程式，支援 **Mobile-First PWA（漸進式網頁應用）** 與 **Tauri v2 Android 原生封裝（`aarch64`）**。

本系統延續《50+ 居家徒手肌力訓練手冊》科學化漸進課表，將核心運動科學運算抽離為 **Rust → WebAssembly (`workout-core` / `workout-wasm`)**，並結合本機 **IndexedDB 離線持久化儲存**、**60fps 程式化關節動畫**、**四國語言介面與語音教練**，提供零伺服器依賴、完全保障個人隱私的運動體驗。

---

## 2. 系統架構與技術堆疊

### 2.1 分層架構圖

```mermaid
flowchart TD
    UI["前端展示層 (React 19 + TypeScript + Tailwind CSS v4)"]
    I18N["多語系轉換層 (src/i18n: zh-TW / en / ja / zh-CN)"]
    SVC["瀏覽器服務層 (coachVoice / metronomeAudio / musicPlayer / shareCard / wakeLock)"]
    BRIDGE["核心橋接層 (src/core/wasmBridge.ts)"]
    WASM["Rust 核心引擎 (workout-wasm -> workout-core)"]
    STORAGE["儲存抽象層 (StorageAdapter -> IndexedDbStorageAdapter)"]
    ANDROID["Android 原生橋接層 (MainActivity.kt AndroidNativeBridge)"]

    UI --> I18N
    UI --> SVC
    UI --> BRIDGE
    UI --> STORAGE
    BRIDGE --> WASM
    SVC --> ANDROID
```

### 2.2 技術堆疊清單

| 層級 | 選用技術 | 用途與說明 |
| :--- | :--- | :--- |
| **前端介面** | React 19 + TypeScript 5.7 + Tailwind CSS v4 | 行動端優先單欄式介面、語音／計時跟練播放器、60fps SVG 動作動畫 |
| **核心運算引擎** | Rust (`crates/workout-core`, `crates/workout-wasm`) | 30 項動作主檔、7 日課表排程、步驟編譯、關節保護分析、統計與 JSON 備份校驗 |
| **本機資料儲存** | IndexedDB（`idb` v8，`strength50plus_db` v2） | 離線保存個人設定、運動紀錄、關節回饋與本機匯入之音檔 Blob，支援持久化請求 |
| **原生容器與打包** | Tauri v2 + Android SDK (`minSdk 24`, `targetSdk 37`) | 打包為瘦身版 `arm64-v8a` (`aarch64`) APK（含 36 張手冊原圖與 6 首內建音訊約 `30.80 MiB`） |
| **PWA 與離線快取** | `vite-plugin-pwa` (Workbox `generateSW`) | 預快取靜態資源，並為 `/music/*.mp3` 設定 `CacheFirst` 離線音訊快取 |
| **音訊與語音** | Web Speech API / Web Audio API / Android `TextToSpeech` + `AudioTrack` + `MediaPlayer` | 四語教練語音播報、節拍與 3-2-1 倒數提示音、低音量背景配樂 |

---

## 3. 資料模型與儲存設計

### 3.1 IndexedDB 資料庫結構（`strength50plus_db`, Version 2）

透過 `StorageAdapter` 介面（[adapter.ts](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src/storage/adapter.ts)）解耦，現行實作為 [indexeddb.ts](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src/storage/indexeddb.ts)：

| Object Store | Key / Index | 儲存資料型別 | 說明 |
| :--- | :--- | :--- | :--- |
| `preferences` | `"user_preferences"` | `UserPreferences` | 訓練階段、新手模式、字體倍率、語系、語速、節拍與歌單設定 |
| `workout_logs` | `keyPath: "id"` / `index: by-date` | `WorkoutLog` | 每日完成打卡紀錄、總時長、RPE 體感、搭配歌名、完成組數明細 |
| `joint_feedback` | `keyPath: "id"` / `index: by-date` | `JointFeedback` | 關節不適回饋（部位 `area`、日期、動作 ID、備註） |
| `music_blobs` | `key: uri_or_key` | `Blob` | 網頁／PWA 模式連結的本機音樂檔案二進位內容 |

### 3.2 核心設定與預設值（`UserPreferences`）

- `tier`：`"basic"`（可選 `"basic"` / `"advanced"` / `"expert"`）
- `onboarding_two_week_mode`：`true`
- `font_scale`：`"normal"`（可選 `"normal"` / `"large"` / `"xlarge"`）
- `voice_enabled`：`true`、`voice_rate`：`0.95`
- `metronome_enabled`：`true`
- `language`：`"zh-TW"`（可選 `"zh-TW"` / `"en"` / `"ja"` / `"zh-CN"`）
- `favorite_songs`：預設 `[]`（使用者可自行新增常用歌名，讀取舊設定時透過 `LEGACY_DEFAULT_SONGS` 自動清除舊版預設曲目）
- `linked_tracks`：`[]`（另外於 [builtinMusic.ts](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src/core/builtinMusic.ts) 固定提供 6 首 `source_type: "builtin"` 內建專屬曲目）
- `active_music_id`：預設 `"builtin_standing_tall"`（`Standing Tall`）

---

## 4. 功能規格（Functional Requirements）

### FR-01：三階段 30 項完整動作庫與三向升降階關聯
核心目錄定義於 [catalog.rs](file:///c:/Users/USER/50+Bodyweight-Strength-Training/crates/workout-core/src/catalog.rs)，涵蓋三大部位（`lower_body` 下肢與臀部、`upper_body` 上肢與背部、`core_balance` 核心與平衡）與四種計數型態（`bilateral_reps`、`unilateral_reps`、`alternating_reps`、`isometric_hold`）：

| 編號 | 部位 | 基礎版（`basic_01..10`） | 進階版（`adv_01..10`） | 高階版（`expert_01..10`） | 主要關節負荷 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 01 | 下肢與臀部 | 椅子坐站 (`basic_01`) | 徒手深蹲 (`adv_01`) | 保加利亞分腿蹲 (`expert_01`) | `knee` |
| 02 | 下肢與臀部 | 扶椅踮腳尖 (`basic_02`) | 單腳踮腳尖 (`adv_02`) | 慢放單腳踮腳尖 (`expert_02`) | `ankle` |
| 03 | 下肢與臀部 | 扶椅側抬腿 (`basic_03`) | 後跨弓箭步 (`adv_03`) | 後跨弓箭步提膝 (`expert_03`) | `knee` |
| 04 | 下肢與臀部 | 扶椅後抬腿 (`basic_04`) | 側弓箭步 (`adv_04`) | 滑步側弓箭步交替 (`expert_04`) | `knee` / `lower_back` |
| 05 | 下肢與臀部 | 微蹲靜止 (`basic_05`) | 單腳臀橋 (`adv_05`) | 高架單腳臀橋 (`expert_05`) | `knee` / `lower_back` |
| 06 | 上肢與背部 | 靠牆伏地挺身 (`basic_06`) | 跪姿伏地挺身 (`adv_06`) | 標準伏地挺身 (`expert_06`) | `shoulder` / `wrist` |
| 07 | 上肢與背部 | W 字背肌收縮 (`basic_07`) | 俯臥超人式 (`adv_07`) | 超人式 Y-T-W 複合背肌 (`expert_07`) | `shoulder` / `lower_back` |
| 08 | 上肢與背部 | 徒手肩推 (`basic_08`) | 椅緣撐體 (`adv_08`) | 直腿椅緣撐體 (`expert_08`) | `shoulder` / `wrist` |
| 09 | 核心與平衡 | 鳥狗式（扶椅版） (`basic_09`) | 標準棒式 (`adv_09`) | 動態棒式輪流抬腳 (`expert_09`) | `lower_back` / `wrist` / `shoulder` |
| 10 | 核心與平衡 | 死蟲式（仰躺版） (`basic_10`) | 慢速登山者 (`adv_10`) | 交叉慢速登山者 (`expert_10`) | `lower_back` / `wrist` / `shoulder` |

#### 暖身與緩和伸展步驟（6 項）
- **暖身暖機（3 項）**：`warmup_march`（原地輕鬆踏步 60 秒）、`warmup_shoulder`（繞肩 10 圈放鬆 60 秒）、`warmup_ankle_leg`（扶椅腳踝轉圈與輕微踢腿 60 秒）。
- **緩和伸展（3 項）**：`cooldown_calf`（雙手扶牆伸展小腿 50 秒）、`cooldown_glute`（坐姿輕輕抱膝伸展臀部 50 秒）、`cooldown_chest`（雙手背後互扣擴胸 50 秒）。

### FR-02：七日課表排程與自適應調整（`planner.rs`）
- **週課表分佈**：
  - 週一、週二、週四、週五：分組式主訓練（`standard_sets`）
  - 週三：動態／主動恢復日（`active_recovery`，提供 20 分鐘散步／30 分鐘快走計時器與選填 6 分鐘暖身伸展）
  - 週六：全身循環訓練日（`circuit`）
  - 週日：完全休息日（`full_rest`，提供飲水／蛋白質／睡眠恢復檢核清單）
- **新手前兩週適應模式**：於基礎版啟用時，自動將組數上限設為 `2` 組、雙邊動作每次上限 `8` 次（左右交替動作上限 `12` 次）、靜態維持上限 `15` 秒。
- **10 分鐘快速版**：將當日主訓練自動轉為 `2` 輪連續循環模式（`quick_mode = true`，組間休息縮短為 15 秒、輪間休息 60 秒）。

### FR-03：互動跟練播放器與動態關節視覺（`WorkoutPlayer` / `AnimatedExerciseVisual`）
- 編譯線性步驟序列：`warmup` → 主訓練（含單邊動作自動拆解「左側 → 換邊準備 8 秒 → 右側」、組間／輪間休息 `rest`）→ `cooldown`。
- 進入每個主動作前提供可跳過之 **3-2-1 預備倒數** 與語音提示。
- 次數型動作支援 **倒數模式（還剩幾下）** 與 **累計模式（已做幾下）** 切換，並可切換「自動報數」或「自己數」。
- 計時型動作（靜態維持／暖身／緩和）提供最後 5 秒提示與 **+10 秒挑戰**（靜態維持限定）；休息階段提供 **+15 秒** 與 **準備好了**。
- **60fps 精細繪本動態示範與全套 36 張原圖放大檢視**：所有 30 項動作與 6 項暖身／伸展皆具高細節 SVG 關節動畫（含肌肉發力暈光、姿勢虛線基準線、動態箭頭與鞋／手掌／關節細節）及對應裁切原圖（`basic_01..10.webp`、`adv_01..10.webp`、`expert_01..10.webp`、`warmup_*.webp`、`cooldown_*.webp`），支援單邊鏡像翻轉與雙半週期左右交替徽章；三階段與暖身／緩和在播放器及圖鑑皆可於「動態示範 ↔ 原圖」間即時切換。在 `LibraryView` 動作圖鑑涵蓋全部 **36 項**（含「暖身與緩和 (6)」分類），並提供全螢幕放大燈箱，支援 **100%～250%（1x–2.5x）自由縮放**（動態示範＆手冊原圖雙模式）以及 **0.5x 慢動作／暫停** 檢視。
- 訓練進行期間透過 `wakeLock` 請求螢幕保持常亮（Web Wake Lock API / Android `FLAG_KEEP_SCREEN_ON`）。

### FR-04：智慧關節保護機制
- 支援記錄五大部位不適：`knee`（膝蓋）、`lower_back`（腰背）、`shoulder`（肩膀）、`ankle`（腳踝）、`wrist`（手腕）。
- **排課主動建議**：`build_day_plan_json` 自動過濾近 **14 天** 內的關節回饋，若當日課表動作之 `joint_load_areas` 吻合且存在 `downgrade_to_id`，即生成保護建議卡，允許使用者一鍵套用。
- **訓練中即時應變**：於播放器底部點擊「關節微不適」即可暫停並選擇改做降階保護版（同時記錄不適並即時重寫後續同動作步驟）或略過該動作。

### FR-05：語音教練與柔和節拍音效
- **Web 瀏覽器**：透過 `window.speechSynthesis` 依據當前語系挑選語音引擎；Android WebView 環境優先透過 `AndroidNativeBridge.speakWithLang(text, rate, interrupt, langTag)` 呼叫系統原生 `TextToSpeech`。
- **高對比節拍控制與全階段提示音**：播放器頂部「節拍」按鈕採用與「語音」一致的高對比樣式（啟用時深鼠尾草綠底 `#3D6B59` 白字搭配 `Bell` 圖示、關閉時白底深灰字搭配 `BellOff` 圖示）；除主訓練計數拍點、換邊雙音與完組和弦外，**暖身暖機**（踏步每秒輕拍／繞肩轉踝每 2 秒輕拍）與**緩和伸展**（每 3 秒舒緩呼吸輕拍）亦透過 `playGentlePulse()` 播放柔和節拍。優先使用 Web Audio API 合成，Android 端亦可透過 `AudioTrack` 備援發聲（`playTone`）。

### FR-06：內建 6 首運動音樂、下拉選單與手機音樂整合
- **內建專屬配樂（6 首）**：置於 `public/music/`（對應原始素材 `music/`），包含 `Standing Tall`、`Velvet Morning Stride`、`Cedar Tides`、`Spine of the Oak`、`Breathe Out the Heavy Light` 與 `Between the Floorboards`（`source_type: "builtin"`），開箱即點即播並於運動時低音量背景循環。
- **首頁即時選曲播放**：[TodayView.tsx](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src/components/TodayView.tsx) 的「運動配樂」卡片提供 `<select>` 下拉選單，將曲目依序分組呈現：
  1. `內建運動專屬音樂（可直接播放）`（6 首內建 MP3）
  2. `手機本機音樂（可直接播放）`（來自 `linked_tracks`，Android 端透過 `MediaPlayer` 支援 SAF `ACTION_OPEN_DOCUMENT` 永久權限）
  3. `我的常用運動歌單（點擊開啟音樂）`（來自使用者自訂 `favorite_songs`，可一鍵開啟手機音樂 App 或搜尋播放）
- 選曲狀態會於單次訓練流程中跨頁面同步至播放器與課後打卡彈窗；「個人設定」頁亦提供內建 6 首試播與預設配樂指定。

### FR-07：進度統計、智慧升級建議與 LINE 打卡圖卡
- 統計演算邏輯定義於 [analytics.rs](file:///c:/Users/USER/50+Bodyweight-Strength-Training/crates/workout-core/src/analytics.rs)：
  - **本週完成次數** & **累計運動分鐘數**
  - **溫和連續達標週數**：每週達成 `>= 2` 次即算達標；若本週尚不足 2 次則自上週起算，避免中斷焦慮。
  - **運動金曲排行榜**：統計歷史打卡搭配曲目出現次數前 8 名。
  - **智慧進階建議**：當使用者近 **28 天** 完成 `>= 6` 次基礎版訓練、其中至少 **75%**（3/4）體感回饋為「很輕鬆」或「剛剛好」，且近 **14 天** 無關節不適紀錄時，推薦切換至進階加強版。
- **打卡圖卡**：由 [shareCard.ts](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src/services/shareCard.ts) 以 HTML5 Canvas 繪製 1080×1350 高解析卡片，優先呼叫 `navigator.share` 分享至 LINE 等社群，或降級為 PNG 檔案下載。

### FR-08：四國語言在地化
- 支援 `zh-TW`（繁體中文，預設）、`en`（English）、`ja`（日本語）、`zh-CN`（简体中文）。
- 翻譯覆蓋所有 UI 元件、30 項動作名稱／部位／器材／益處／步驟／呼吸／安全提醒、6 項暖身與伸展（含動作圖鑑暖身與緩和分類卡片）、星期與難度標籤、動畫側別提示徽章、語音教練台詞以及 Canvas 打卡圖卡。

### FR-09：強型別 JSON 備份與還原
- `BackupEnvelope` 目前為 `schema_version = 1`，包含 `exported_at`、`preferences`、`workout_logs` 與 `joint_feedback`。
- Rust 端負責序列化美化（`create_backup_json`）與結構／版本號驗證（`validate_backup_json`），確保舊版無 `language` 欄位的備份仍可向後相容載入（自動預設 `"zh-TW"`）。

---

## 5. 核心介面契約（Interface Contracts）

### 5.1 Rust → WASM 公開函式（`crates/workout-wasm/src/lib.rs`）

| 函式名稱 | 輸入參數 | 回傳值 / 用途 |
| :--- | :--- | :--- |
| `get_all_exercises_json()` | 無 | 回傳全部 30 項 `Exercise` 陣列 JSON |
| `get_tiers_metadata_json()` | 無 | 回傳 3 階段 `TierMetadata` JSON |
| `get_weekly_overview_json(tier_str)` | `"basic" \| "advanced" \| "expert"` | 回傳指定難度之 7 日課表模板 JSON |
| `build_day_plan_json(request_json)` | `BuildDayPlanRequest`（含 `today_iso`） | 篩選近 14 天關節紀錄並建構 `DayPlan` JSON |
| `compile_workout_steps_json(plan_json)` | `DayPlan` JSON | 編譯為播放器線性 `WorkoutStep[]` JSON |
| `compute_progress_stats_json(logs_json, joint_json, today_iso)` | 紀錄與關節陣列 JSON + 今日日期 | 計算 `ProgressStats`（週達成、金曲榜、升級建議） |
| `create_backup_json(payload_json)` | `BackupEnvelope` JSON | 產生並驗證 v1 備份 JSON 字串 |
| `validate_backup_json(backup_str)` | 原始 JSON 字串 | 檢核欄位與 `schema_version`，回傳標準化結果 |

### 5.2 Android WebView 原生橋接（`window.AndroidNativeBridge`）

定義於 [MainActivity.kt](file:///c:/Users/USER/50+Bodyweight-Strength-Training/src-tauri/gen/android/app/src/main/java/com/strength50plus/app/MainActivity.kt)：
- `isAvailable(): Boolean`
- `speak(text: String, rate: Float, interrupt: Boolean)` / `speakWithLang(text: String, rate: Float, interrupt: Boolean, langTag: String)` / `stopSpeak()`
- `playTone(freqHz: Double, durationMs: Int, volume: Float)`
- `setKeepScreenOn(enable: Boolean)`
- `pickLocalMusic()` / `playLocalMusic(uriStr: String, volume: Float)` / `pauseLocalMusic()` / `stopLocalMusic()` / `setMusicVolume(volume: Float)` / `openSystemMusicApp()`

---

## 6. 非功能性需求與建置規格

1. **窄螢幕響應式標準**：於 `360×800` 手機視窗下不得出現水平溢出（`scrollWidth <= clientWidth`）或按鈕文字直排斷行；輸入框強制搭配 `min-w-0 flex-1` 與動作按鈕 `shrink-0 whitespace-nowrap`。
2. **觸控無障礙標準**：所有主要操作按鈕皆套用 `.btn-senior`（`min-height: 52px`），搭配可調三段基礎字體大小。
3. **Android APK 瘦身與安全策略**：
   - Rust Release Profile：`opt-level = "z"`, `lto = true`, `codegen-units = 1`, `strip = true`, `panic = "abort"`。
   - Android Gradle Release 啟用 R8 壓縮混淆，並透過 `proguard-rules.pro` 保留 `MainActivity$AndroidNativeBridge` 及 `@JavascriptInterface` 方法；僅編譯 `aarch64` (`arm64-v8a`) 目標。在納入全套 **36 張高清手冊原圖（WebP）** 與 **6 首高音質離線運動 MP3（約 `24.2 MiB`）** 後，完整實測已簽章發行檔 [50plus-strength-arm64.apk](file:///c:/Users/USER/50+Bodyweight-Strength-Training/release/50plus-strength-arm64.apk) 為 **32,291,421 bytes（約 30.80 MiB）**。
4. **品質驗證基準**：
   - Rust 核心具備 7 項單元測試涵蓋動作對照、週課表、快速版循環、單邊展開、關節保護、進度統計與備份相容性。
   - 支援完整離線 PWA 與 IndexedDB 持久化運作，零雲端帳號或強制網路連線需求。
