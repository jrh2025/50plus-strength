# 準備更新項目與完成核選清單（Update Checklist）

> **使用規則**：
> - 未完成項目請維持 `- [ ]`；**已完成並驗證／更新** 之項目請改為 `- [x]`，並於項目後方補上精確完成時間 **`（完成時間：YYYY-MM-DD HH:mm）`** 及對應版本或 Git commit。
> - 每次蒐集到新的測試者意見或決定要排入下一版時，請直接新增至對應優先序區塊中追蹤。

---

## 一、正式版上架前：真機實測確認清單（不一定要改碼，發現問題再排入更新）

- [ ] **Android 9 實機驗證 `v1.0.1` 語音與舊 WebView CSP**：切換繁中／簡中／日語／英語至「設定 → 試聽語音」，確認有聲或正確顯示缺語音包提醒卡片與引擎名稱；確認「僅有網路語音」時是否靜音／是否顯示缺包提醒，並確認舊 WebView 下啟用 CSP（`wasm-unsafe-eval`）是否可正常載入 WASM。
- [ ] **測試語音引導按鈕與切換預設引擎行為**：在缺語音包的 Android 裝置點擊「下載語音資料」與「開啟手機語音設定」，確認能正常跳轉且返回後自動刷新狀態；觀察在系統設定更換預設 TTS 引擎後返回 App 是否生效（供 `v1.0.2` 修復對照）。
- [ ] **螢幕常亮與中斷行為**：跟練中確認螢幕不會自動休眠；測試來電或切換到其他 App 再返回後的表現。
- [ ] **原生分享與相簿儲存**：確認完成證明圖卡（含暱稱與正確累計第 1 次）可順利儲存至相簿與分享至 LINE。
- [ ] **SAF 備份匯出與匯入確認視窗**：實測匯出 JSON、挑選損壞檔（確認拒絕）與挑選正常檔（確認跳出預覽確認視窗）；並留意無 DocumentsUI 精簡系統的分享 fallback（已知 `v1.0.1` 寫入 `cacheDir/exports` 與 `file_paths.xml` 不一致，已排 `v1.0.2` 必修）。
- [ ] **確認測試名單信箱拼字**：確認親友名單中「簡梅卿」的信箱拼字是否正確，必要時於 Play Console 修正。
- [ ] **追蹤 Google Play `v1.0.1` 審查通過與 14 天期滿**：確認 `1000001 (1.0.1)` 由「審查中」轉為發布生效，並持續追蹤滿 14 天後申請正式版權限。

---

## 二、準備更新項目（預計 `v1.0.2` / `versionCode = 1000002` — 高優先，待 `v1.0.1` 審查通過與真機回報後一併修復）

> 來源：`v1.0.1` 第二輪複測報告（2026-12-25）。因 Google Play 已有 `1000001 (1.0.1)` 送審中，後續發版須遞增為 `versionCode = 1000002`（`v1.0.2`）。

- [ ] **【新 Regression 必修】修正備份匯出分享 fallback 路徑不一致**：`MainActivity.kt`（L913）無 DocumentsUI 分享路徑寫入 `cacheDir/exports`，但 `file_paths.xml` 僅開放 `shared_cards/`、`backups/`；改為 `backups/` 並真機實測。
- [ ] **TTS 網路語音排除端到端 ＋ 移除 `zh-HK` 粵語誤判 ＋ `onResume` 引擎重建**：`engine.voices` 非空且找不到離線語音時，不再由 `isLanguageAvailable` / `setLanguage` 誤判為已支援；自 `zh-TW` 候選與比對移除 `zh-HK`/`HK`/`MO`；`onResume` 偵測預設引擎變更時重建 TTS 並重置 `triedGoogleFallback`；補 `installTtsData`/`openTtsSettings` 失敗回報與初始化失敗刷新時機。
- [ ] **備份匯入改以裝置當日 `today_iso` 驗證未來日期**：修正偽造 `exported_at`（如 2100 年）繞過未來日期檢查，並將 `exported_at` 與 `joint_feedback[*].date_iso` 一併納入上限檢查（`<= today_iso + 2 天`）。
- [ ] **關節「略過此動作」改跳過同動作剩餘全部組數**：修正 `WorkoutPlayer.tsx`（L668-680）略過時停在 `rest` 導致休息後同一動作下一組重現；基礎版關節面板文案移除易誤導的「改做保護版」字樣。
- [ ] **關節保護卡過濾與 `MediaPlayer` 錯誤回呼**：`TodayView.tsx` 修正已降階動作之 `replaceableCount` 與混合套用避免寫入同 ID override；`MainActivity.kt` `MediaPlayer` 播放／授權失敗時回呼前端更新 UI 狀態。

---

## 三、準備更新項目（預計 `v1.1.0` — 中優先）

- [ ] **非繁中語系安全文字完整翻譯**：將動作 `safety_tip`、關節保護原因文字、升級推薦理由與硬編英文 `aria-label` 補齊英／日／簡中四語翻譯。
- [ ] **背景計時精準度與散步結束提示音**：跟練與散步計時由單純 `setInterval` 遞減改為「起始時間戳差值」校正（避免 WebView 退背景節流誤差），並補上散步結束提示音。
- [ ] **Android 原生 `AudioFocus` 與音樂播放體驗微調**：補上 `AudioFocus`（來電暫停、掛斷恢復）、暫停後續播而非從頭重播、快速連點切換防重疊，以及 `stop` 時清空 `currentTrack`。

---

## 四、準備更新項目（預計 `v1.1.0+` — 低優先／工程品質）

- [ ] **進階版升級至高階版推薦邏輯**：擴充 `analytics.rs` 的 `upgrade_recommendation`，讓進階版使用者也能收到升階建議。
- [ ] **課表估時與快速版時間精準化**：依實際步驟時長動態加總預估分鐘數（移除最後一組多算的休息時間與寫死的 10 分鐘）。
- [ ] **備份匯入之本機音樂提示**：換機匯入後若偵測到不含 Blob 的本機音樂連結，顯示明確提示引導使用者重新選取音檔。
- [ ] **偏好設定寫入佇列化**：改為函數式更新／序列化佇列，避免挑歌等非同步操作以舊狀態覆蓋期間剛變更的設定。
- [ ] **課後彈窗與簡易打卡細節**：課後彈窗補「取消（不儲存）」出口；取消勾選已回報關節時同步移除誤報 feedback；散步未滿 1 分鐘完成時改記實際秒數；修正預覽其他星期時打卡的星期一致性。
- [ ] **無障礙體驗補強**：次要控制項觸控目標加大至 ≥ 44px、彈窗補齊 `role="dialog"`／焦點鎖定／Esc 關閉、計時與提示補 `aria-live`、支援 `prefers-reduced-motion`、小螢幕／特大字體下將跟練「暫停／下一步」固定於底部免捲動。
- [ ] **前端瘦身與自動化測試**：將 Vite 主 JS chunk（目前約 `513 KB`）做 code-splitting，並補上前端 smoke test／E2E 自動化測試。
- [ ] **上傳原生 `.so` 偵錯符號檔**：隨下次 AAB 更新一併附上 symbols，消除 Play Console 的 1 則非阻擋警告。
- [ ] **清理文件性過期註解**：更新 `crates/workout-wasm/src/lib.rs` 與 `catalog.rs` 內少數仍寫著「20 項動作」的註解。
- [ ] **CSP 次要指令與原生橋接防護**：補 `base-uri 'self'`、`form-action 'self'`（及 PWA 版 CSP）、`playTone` `freqHz` clamp 與橋接字串長度上限。
- [ ] **統計與邊界細節清理**：`analytics.rs` 14 天窗口計算、`today_iso` 無效與未來紀錄計入總次數／總分鐘、`exercise_overrides` 跨階處理、刪除按鈕硬編英文 `aria-label="Delete"` 補四語化，以及檢視「完全離線」文案精準度。

---

## 五、已完成更新項目（`v1.0.1` / `versionCode = 1000001`）

### 第一階段：測試者意見功能迭代（Git commit `a1bf164`）
- [x] **確認 Android 5 無法安裝原因**：確認 `minSdk = 24`（Android 7.0+）為 Tauri v2 + WASM 基準，維持設定並明確告知支援版本。（完成時間：2026-12-23 11:48）
- [x] **Android 9 語音相容性 4 項補強**：`USAGE_MEDIA` 音軌、自動切換 Google TTS、離線語音優先挑選、設定頁缺語音包提醒與一鍵下載／設定引導。（完成時間：2026-12-25 10:38，commit `a1bf164`）
- [x] **新增自訂暱稱全套整合**：設定頁、今日課表時段問候、完成證明圖卡（含累計次數）、課後彈窗補填與完工語音祝賀，向下相容舊備份。（完成時間：2026-12-25 10:38，commit `a1bf164`）
- [x] **每日跟練「嚴格逐格回上一步」**：全部 4 種畫面狀態支援回上一步、依 `step_id` 防重複計數、課後彈窗提供返回最後一個動作。（完成時間：2026-12-25 10:38，commit `a1bf164`）
- [x] **統一全專案與商店文件信箱為 `jrh2005@gmail.com`**：移除 `STORE_LISTING_AND_FORMS.md` 內舊信箱並同步至 GitHub。（完成時間：2026-12-25 10:57，commit `36f1e16`）

### 第二階段：實測報告 P0 + P1 深化修復（Git commit `eaf8fc7`）
- [x] **修復完成證明圖卡「累計第 N 次」多算 1 次**：鎖定 `savedSessionNumber`、固定 `pendingLogIdRef` 並補儲存失敗提示。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **修復 Android TTS 4 項邊界漏點**：移除泛用 `Locale.CHINESE`、排除網路語音、初始化失敗顯示提醒卡、UI 執行緒狀態快取與 `onResume` 刷新、防競態與清 `pendingSpeech`。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **修復跟練播放器暫停與競態**：回上一步保留暫停、開要領／離開確認自動暫停與還原、降階／略過解除暫停並重置、自動前進計時器防重入。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **強化備份匯入驗證與還原／刪除確認視窗**：補齊 10+ 項欄位與 URI／日期／重複 ID 驗證，匯入與刪除紀錄皆新增確認對話框。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **收斂 Android 原生安全邊界**：`file_paths.xml` 最小化（僅 `shared_cards/`、`backups/`）、`android:allowBackup="false"`、`playLocalMusic` 限 `content://`、`pickLocalMusic` 取消回呼、`shareImageCard` 大小上限、移除外部網頁 fallback。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **啟用離線 CSP 並完成本機實測驗證**：實測 0 違規、`console.error = 0`、`pageerror = 0`、動作圖鑑 WebP 36/36 載入成功。（完成時間：2026-12-25 11:56，commit `eaf8fc7`）
- [x] **基礎版關節溫和保護提示與單邊換邊改 6 秒**：同步更新 `planner.rs`、`TodayView.tsx`、`README.md` 與 Rust 測試（11/11 通過）。（完成時間：2026-12-25 11:50，commit `eaf8fc7`）
- [x] **重新打包正式簽章 `v1.0.1` AAB／APK 並驗證**：`jarsigner`／`apksigner` 簽章與 16 KB `PT_LOAD = 16384` 對齊全數通過，推送 GitHub `main`。（完成時間：2026-12-25 11:57，commit `eaf8fc7`）
- [x] **上傳 `50plus-strength-v1.0.1.aab` 至 Google Play「封閉測試 - Alpha」並送交審查**：預覽 0 錯誤（1 則非阻擋警告），已進入審查中（12 人持續測試第 3 天不重算）。（完成時間：2026-12-25 11:59）
- [x] **完成 `v1.0.1` 第二輪複測與靜態／實跑檢核**：9 項核心宣稱 5 項完全通過、4 項部分通過（0 項未通過）；將新發現之 1 項 regression 與其餘漏點正式排入 `v1.0.2` 與 `v1.1.0+` 追蹤。（完成時間：2026-12-25 13:08，對應 commit `58b5502`）
