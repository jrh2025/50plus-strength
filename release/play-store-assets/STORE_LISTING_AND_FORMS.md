# Google Play 上架資料總覽與表單填寫對照表

> **重要提醒**：本文件所有資料已備妥待您確認；確認後即可開始上傳至 Google Play Console。

---

## 一、上傳檔案清單（均已驗證通過）

| 項目 | 本機檔案路徑 | 規格與驗證狀態 |
| :--- | :--- | :--- |
| **正式簽章 App Bundle（AAB）** | `release/50plus-strength-v1.0.0.aab` | `com.strength50plus.app`、`versionName=1.0.0`、`versionCode=1000000`；含 `arm64-v8a`（16 KB 分頁對齊）＋ `armeabi-v7a`；正式 Upload Keystore 簽章（`jarsigner` 驗證 `jar verified.`） |
| **應用程式圖示（App Icon）** | `release/play-store-assets/app-icon-512x512.png` | `512 × 512 px` PNG（48–53 KB，符合 ≤ 1 MB 限制） |
| **置頂主圖（Feature Graphic）** | `release/play-store-assets/feature-graphic-1024x500.png` | `1024 × 500 px` 24-bit RGB PNG（無透明色板） |
| **手機螢幕截圖（5 張）** | `release/play-store-assets/screenshots/01-today-plan.png`<br>`release/play-store-assets/screenshots/02-workout-player.png`<br>`release/play-store-assets/screenshots/03-exercise-library.png`<br>`release/play-store-assets/screenshots/04-workout-history.png`<br>`release/play-store-assets/screenshots/05-settings-music.png` | 全部為 `1080 × 1920 px`（9:16）24-bit RGB PNG |
| **隱私權政策網址** | `https://jrh2025.github.io/50plus-strength/privacy-policy.html` | 已於 GitHub Pages 上線，雙語完整說明離線本機儲存與非醫療免責聲明 |

---

## 二、4 國語言 Google Play 商店文案（已驗證字元數皆在上限內）

### 1. 繁體中文（台灣）`zh-TW`（預設主要語言）

- **應用程式名稱**（上限 30 字元）：
  `50+ 居家徒手肌力訓練`
- **簡短說明**（上限 80 字元）：
  `專為 50+ 設計的離線居家肌力教練：30 項漸進動作、四語語音與節拍引導、關節友善保護、零廣告免帳號。`
- **完整說明**（上限 4,000 字元）：
  ```text
  專為 50+ 中高齡與樂齡族群打造的「離線居家徒手肌力訓練教練」！無需複雜器材、不用註冊帳號、全程零廣告，在家只需一張穩固椅子與平坦地面，就能安心養成規律肌力習慣。

  【三大核心亮點】

  1. 科學三階漸進課表 × 30 項肌力動作 ＋ 6 項暖身緩和
  ・基礎穩健版（10 項）：椅子坐站、扶椅踮腳尖、靠牆伏地挺身等入門動作，內建「新手前兩週適應模式」，先求姿勢穩定不痠痛。
  ・進階加強版（10 項）：徒手深蹲、單腳踮腳尖、跪姿伏地挺身、標準棒式等強化動作。
  ・高階挑戰版（10 項）：保加利亞分腿蹲、標準伏地挺身、Y-T-W 背肌等完整挑戰。
  ・貼心週課表：含分組強化、全身循環（支援 10 分鐘快速版）、主動恢復日與修復打卡日。

  2. 60fps 動態關節示範 ＋ 高清手冊圖鑑自由放大
  ・全套 36 項動作皆提供「精細繪本動態示範」與「手冊高清原圖」一鍵切換。
  ・支援 100%～250% 自由縮放與 0.5x 慢動作檢視，看清每個發力部位與扶椅細節。
  ・語音教練提醒自然呼吸節奏（防憋氣），搭配暖身、主訓練與緩和全程柔和節拍音。

  3. 關節友善保護 × 本機隱私零追蹤
  ・訓練中可隨時一鍵切換溫和保護版或回報關節微不適（膝蓋、腰背、肩膀、腳踝、手腕），接下來 14 天自動為您提供安全替代動作建議。
  ・內建 6 首專屬輕快運動音樂，亦可連結手機本機音樂檔陪伴訓練。
  ・支援產出「運動打卡圖卡」保存至相簿或分享給家人朋友，並支援一鍵匯出／還原 JSON 換機備份檔。
  ・完全離線儲存：所有紀錄與設定皆僅保存於您手機本機，絕不蒐集或上傳任何個人資料。

  【安全與非醫療聲明】
  本應用程式內容僅供一般居家體能活動參考，非醫療診斷、治療或專業復健處方。若有慢性疾病、心血管狀況或近期關節不適，開始訓練前請先諮詢醫師；運動過程如感不適請立即停止。
  ```
- **v1.0.0 版本發行說明**（上限 500 字元）：
  ```text
  50+ 居家徒手肌力訓練 v1.0.0 正式發佈！
  • 收錄基礎／進階／高階三階段 30 項動作與 6 項暖身緩和伸展
  • 支援動態關節示範與手冊原圖切換及 250% 放大檢視
  • 內建 4 國語言介面與語音教練（繁中／EN／日本語／简中）
  • 內建 6 首專屬運動音樂與本機音檔連結
  • 支援本機備份檔匯出／還原與高解析打卡圖卡分享
  ```

---

### 2. English (United States) `en-US`

- **App Name** (≤ 30 chars):
  `50+ Home Strength Training`
- **Short Description** (≤ 80 chars):
  `Offline home strength coach for 50+: 30 moves, voice pacing, joint care, no ads.`
- **Full Description** (≤ 4,000 chars):
  ```text
  A calm, offline-first bodyweight strength coach designed specifically for adults 50+ and seniors. No gym equipment required, no account sign-up, and zero ads—just a sturdy chair and clear floor space at home.

  【KEY FEATURES】

  1. Three Progressive Tiers × 30 Exercises + 6 Warmup & Cooldown Routines
  • Basic Foundation (10 moves): Chair sit-to-stand, supported heel raises, wall push-ups, and an optional Two-Week Gentle Onboarding Mode.
  • Advanced Plus (10 moves): Bodyweight squats, lunges, single-leg bridges, kneeling push-ups, and planks.
  • Expert Challenge (10 moves): Bulgarian split squats, full push-ups, Y-T-W back raises, and dynamic core work.
  • Smart Weekly Schedule: Balanced strength days, full-body circuits (with a 10-minute Express option), and active recovery days.

  2. Clear Visual Demos & Breathing-Focused Voice Coach
  • Every move includes both smooth 60fps animated joint demonstrations and high-resolution reference illustrations, zoomable up to 250% with 0.5x slow motion.
  • Built-in voice coaching and gentle metronome pacing help you breathe steadily and avoid breath-holding.
  • Includes 6 built-in workout music tracks plus local audio file support.

  3. Joint-Friendly Protection & 100% Private Local Storage
  • Switch any move to a gentler alternative with one tap, or log minor discomfort (knee, lower back, shoulder, ankle, wrist) to receive tailored 14-day protection suggestions.
  • Create and share warm daily workout summary cards, and back up or restore your history as a local JSON file anytime.
  • Fully offline: All logs and preferences remain strictly on your device—no tracking, analytics, or cloud servers.

  【HEALTH DISCLAIMER】
  This app is for general home fitness guidance only and does not constitute medical advice, diagnosis, or rehabilitation therapy. Consult a physician before starting if you have chronic conditions or recent joint injuries, and stop immediately if you experience sharp pain or dizziness.
  ```
- **Release Notes v1.0.0** (≤ 500 chars):
  ```text
  Initial release of 50+ Home Strength Training v1.0.0!
  • 30 progressive bodyweight exercises across 3 tiers + 6 warmup/cooldown routines
  • 60fps animated demos, reference illustrations, 250% zoom & 0.5x slow motion
  • Voice guidance, breathing cues & gentle metronome pacing in 4 languages
  • 6 built-in workout tracks, JSON backup export/restore & shareable summary cards
  ```

---

### 3. 日本語 `ja-JP`

- **アプリ名**（上限 30 文字）：
  `50+ おうち自重筋トレ`
- **簡単な説明**（上限 80 文字）：
  `50代からの完全オフライン自重筋トレ。30種目・4言語音声ガイド・関節いたわり保護・広告なし。`
- **詳しい説明**（上限 4,000 文字）：
  ```text
  50代以上・シニア世代のために設計された、完全オフラインの自宅自重トレーニングコーチです。特別な器具もアカウント登録も広告も一切不要。安定した椅子と少しのスペースがあれば、無理なく安全に筋力習慣を身につけられます。

  【主な特長】

  1. 3段階・30種目の段階的メニュー ＋ 6つの準備・整理運動
  ・基礎版（10種目）：椅子からの立ち座り、壁腕立て伏せなど。「最初の2週間ゆるやかモード」でフォームを安定させます。
  ・中級版（10種目）：自重スクワット、ランジ、膝つき腕立て、プランクなど。
  ・上級版（10種目）：ブルガリアンスクワット、標準腕立て、Y-T-W背筋など。
  ・10分時短サーキットやリカバリー日も完備。

  2. なめらか動作デモ・手引きイラスト＆音声コーチ
  ・全36種目で「60fps動作アニメーション」と「高精細イラスト」をワンタップ切替。最大250%拡大や0.5倍スロー再生に対応。
  ・息を止めない呼吸ガイドとやさしいリズム音でペースをサポート。
  ・6曲の内蔵BGMに加え、端末内の音楽ファイルも再生可能。

  3. 関節保護サポート＆端末内完結の安心設計
  ・ひざ・腰・肩・足首・手首の違和感を記録すると、14日間自動でやさしい代替種目を提案。
  ・記録カードの作成・共有や、JSONファイルでのバックアップ書き出し／復元に対応。
  ・完全オフラインで個人情報の収集や外部送信は行いません。

  【安全上のご注意】
  本アプリは一般的な体力づくりの参考情報であり、医療行為やリハビリ処方ではありません。持病や関節の痛みがある場合は開始前に医師へご相談ください。
  ```
- **リリースノート v1.0.0**（上限 500 文字）：
  ```text
  50+ おうち自重筋トレ v1.0.0 リリース！
  • 3段階30種目の筋トレ＋6つの準備・整理運動を収録
  • アニメーションとイラストの切替、250%拡大・0.5倍スローに対応
  • 4言語対応の音声ガイド＆リズム音
  • 内蔵6曲BGM、バックアップ書き出し／復元、記録カード共有に対応
  ```

---

### 4. 简体中文 `zh-CN`

- **应用名称**（上限 30 字符）：
  `50+ 居家徒手肌力训练`
- **简短说明**（上限 80 字符）：
  `专为 50+ 设计的离线居家肌力教练：30 项渐进动作、语音与节拍引导、关节保护、零广告。`
- **完整说明**（上限 4,000 字符）：
  ```text
  专为 50+ 中老年族群打造的离线互动式居家徒手肌力训练教练！无需复杂器械、免注册账号、全程零广告，在家只需一张稳固椅子与平坦地面，即可安心养成规律肌力习惯。

  【核心功能】

  1. 科学三阶渐进课表 × 30 项动作 ＋ 6 项热身拉伸
  • 基础稳健版（10 项）：椅子坐站、扶椅踮脚尖、靠墙俯卧撑等，内置“新手前两周适应模式”。
  • 进阶加强版（10 项）：徒手深蹲、弓箭步、跪姿俯卧撑、标准平板支撑等。
  • 高阶挑战版（10 项）：保加利亚分腿蹲、标准俯卧撑、Y-T-W 背肌等。
  • 完整周课表含分组训练、10 分钟快速循环与主动恢复日。

  2. 60fps 动态关节示范 ＋ 高清图鉴自由放大
  • 全套 36 项动作均支持“动态示范”与“高清原图”一键切换，支持 100%～250% 缩放与 0.5x 慢动作。
  • 语音教练提示自然呼吸节奏（防憋气），配合柔和节拍音与内置 6 首专属运动音乐。

  3. 关节友善保护 × 完全离线隐私储存
  • 训练中可随时一键降阶或记录关节微不适，随后 14 天自动提供温和替代动作建议。
  • 支持生成运动打卡图卡保存分享，以及一键导出／导入 JSON 备份文件。
  • 所有记录均仅保存于本机设备，绝不收集或上传任何个人资料。

  【安全声明】
  本应用仅供参考，不构成医疗诊断或康复处方。如有慢性病或关节不适，请先咨询专业医师。
  ```
- **v1.0.0 版本说明**（上限 500 字符）：
  ```text
  50+ 居家徒手肌力训练 v1.0.0 正式发布！
  • 收录基础／进阶／高阶三阶段 30 项动作与 6 项热身拉伸
  • 支持动态示范与原图切换、250% 放大与 0.5x 慢动作
  • 内置 4 种语言语音引导、柔和节拍音与 6 首专属运动音乐
  • 支持本地备份导出／还原与运动打卡图卡分享
  ```

---

## 三、Google Play Console 全部設定與合規表單對照

| Play Console 區塊 | 建議填寫／勾選值 | 說明 |
| :--- | :--- | :--- |
| **應用程式基本資料** | 預設語言：`繁體中文 (台灣) – zh-TW`<br>類型：**應用程式 (App)**<br>價格：**免費 (Free)** | 非遊戲；無內購、無訂閱 |
| **商店分類與標籤** | 類別：**健康與健身 (Health & Fitness)** | — |
| **聯絡詳情** | 公開電子郵件：`jrh2005@gmail.com` | 必須可正常收信，與開發者聯絡信箱一致 |
| **隱私權政策** | `https://jrh2025.github.io/50plus-strength/privacy-policy.html` | 已上線 |
| **應用程式存取權** | **所有功能皆可無限制使用**（不需要特殊存取權或登入資訊） | 無帳號登入機制 |
| **廣告** | **否**，我的應用程式不含廣告 | 無任何廣告 SDK |
| **內容分級（IARC）** | 類型選「健康與健身／教育參考」；暴力、色情、粗俗語言、受管制物品、賭博、使用者分享內容／定位皆選 **否** | 預期取得全年齡分級（3+ / Everyone） |
| **目標對象與內容** | 僅勾選 **18 歲以上**；「對兒童具吸引力」選 **否** | 避免誤觸發兒童家庭政策額外審查 |
| **新聞應用程式** | **否** | — |
| **COVID-19 追蹤與狀態** | **否**（我的應用程式不是公開提供的 COVID-19 追蹤／狀態應用） | — |
| **資料安全性（Data Safety）** | ・是否收集或分享任何必要使用者資料？→ **否**<br>・（若系統詢問）所有使用者資料皆僅保留於本機端，不透過網路傳離裝置 | 無後端、無分析、無第三方追蹤 SDK |
| **健康應用程式聲明（Health Apps）** | 勾選：**活動與健身（Activity and fitness）**<br>其餘醫療、診斷、藥物、心理健康等選項皆 **不勾選** | 與設定頁非醫療免責聲明完全一致 |
| **政府應用程式** | **否** | — |
| **金融功能** | 我的應用程式不含任何金融功能 | — |
| **國家與地區（發佈設定）** | 預設建議 **全選（170+ 國家/地區）** 或先以台灣／日本／主要英語系為主（待您確認） | 建議全選，因已內建繁中／英／日／簡中四語系 |

---

## 四、封閉測試（12 人 × 14 天）親友邀請 LINE 訊息與社群貼文範本

> **操作提醒**：請務必**先用「第一封」收齊 Gmail 名單並於 Google Play Console 送審通過後**，再發送**「第二封」正式下載連結**，避免親友提前點擊看到 `App not available` 而誤以為連結失效。

### 4-1. 親友 LINE 邀請【第一封：蒐集 Gmail 名單用（先不放連結）】

```text
大家好！我做了一款免費、無廣告、完全離線的 Android 手機 App：
《50+ 居家徒手肌力訓練》（免器材、一張穩固椅子就能在家練）。

依照 Google Play 規定，正式上架前需要先邀請至少 12 位親友協助完成「14 天封閉測試」，想請大家幫個小忙！

📌 【只要先做 1 件事：傳給我您的 Google Play Gmail】
因為 Google 必須先把您的帳號加進測試名單、通過審核後才能下載，請用以下方式查詢並私訊告訴我：
1️⃣ 打開手機裡的「Google Play 商店」App
2️⃣ 點一下畫面「右上角圓形大頭貼」
3️⃣ 把顯示的那組「@gmail.com」電子信箱複製或傳給我即可

🔒 安心說明：
• 這款 App 完全離線、不需註冊、不蒐集任何個人資料，也沒有廣告或付費內容。
• 目前先幫大家登記名單並送交 Google 審核，審核開通後我會再另外傳正式下載步驟給大家（現在不用自己找連結喔）！

非常感謝大家幫忙 🙏
```

### 4-2. 親友 LINE 通知【第二封：審核通過、名單開通後發送（詳細步驟＋防呆排錯）】

```text
哈囉！《50+ 居家徒手肌力訓練》的 Google Play 測試資格已經開通囉 🎉
已經把您加入測試名單了，再麻煩撥空幫我安裝起來放滿 14 天，非常感謝！

⚠️ 【重要提醒：請不要直接在 LINE 裡面點開網頁】
請點下方的連結後，選擇「使用 Chrome／外部瀏覽器開啟」（或在右上角 ⋮ 點選「使用預設瀏覽器開啟」），才不會抓錯登入帳號喔！

📱 【加入並下載 4 步驟】（僅限 Android 手機）
1️⃣ 確認瀏覽器右上角登入的是您當初提供給我的那組 Gmail。
2️⃣ 點擊官方測試連結：
   https://play.google.com/apps/testing/com.strength50plus.app
3️⃣ 畫面會出現「成為測試人員（Become a tester）」藍色按鈕，請點下去；跳出歡迎頁面後，再點「在 Google Play 上下載」，就會自動跳轉到 Play 商店安裝。
4️⃣ 安裝完成後，請至少「打開 App 點進去逛一逛（體驗一次）」，接下來連續 14 天內「請不要移除 App，也不要按退出測試」（偶爾有空開起來看看更保險）。

❓ 【萬一點開看到「App not available / 無法使用這個應用程式」怎麼辦？】
先別緊張，這「不是」連結壞掉！99% 是因為瀏覽器目前登入了您另一組 Google 帳號：
👉 請點該頁面右上角圓形頭像，切換回您給我的那組 Gmail，再重新整理網頁即可！
👉 如果切換後還是看不到，請直接私訊告訴我，我幫您核對一下名單拼字～

💡 安裝後歡迎隨時點擊「今日課表 → 開始跟練」試聽語音和音樂，或給家裡長輩試用，有任何操作建議都歡迎直接告訴我！
```

### 4-3. 社群好友邀請貼文（Facebook／Threads／LINE 社群適用）

```text
【誠徵 15～20 位 Android 好友幫忙測試《50+ 居家徒手肌力訓練》App 🙏】

最近為 50 歲以上與熟齡族做了一款「完全免費、零廣告、純離線」的居家徒手肌力訓練 App，不需要任何器材，在家只要一張穩固的椅子和一點地板空間就能開始。

✨ App 裡做了這些貼心設計：
✅ 基礎／進階／高階三階段共 30 項動作 ＋ 6 項暖身與緩和伸展
✅ 60fps 動作示範與手冊高清原圖自由切換，最高可放大 250%、0.5 倍慢動作看清楚發力細節
✅ 內建四國語言（繁中／英／日／簡中）語音教練與柔和節拍音，提醒自然呼吸不憋氣
✅ 內建 6 首專屬運動音樂，也能連接手機本機音樂檔
✅ 關節微不適 14 天溫和替代建議 ＋ 本機 JSON 備份還原 ＋ 運動打卡圖卡分享
✅ 免帳號、免網路、不蒐集任何個人資料，安全零負擔

📱 【為什麼需要大家幫忙？】
依照 Google Play 新上架規範，個人開發者必須先通過「至少 12 位 Android 測試者持續安裝 14 天」的封閉測試才能正式上架，因此想邀請 15～20 位朋友協助當測試員（多幾位比較保險，避免有人不小心刪除）！

🤝 【報名方式（30 秒搞定，保護隱私不公開留信箱）】
1. 在本篇貼文下方留言「+1」或直接私訊我（請不要把 Gmail 直接貼在公開留言區喔！）。
2. 我會私訊向您登記手機「Google Play 商店右上角頭像顯示的 Gmail」。
3. 等名單送 Google 審核通過開通後，我會再統一私訊傳送官方測試連結與圖文安裝步驟給您。
4. 測試期間只需安裝好並打開體驗一次，讓 App 留在手機裡滿 14 天不要刪除即可（當然更歡迎每天跟著練或分享給爸媽體驗、給我建議！）。

先謝謝每位願意留言支持的朋友，祝大家健康有活力 💪
```

---

## 五、已確認之 Google Play 帳號與發佈設定

1. **Google Play Console 開發者帳號**：`jrh2005@gmail.com`（個人帳戶 `JRH2005`，ID：`6334188393581226355`）。
2. **商店公開客服與意見回饋信箱**：`jrh2005@gmail.com`（全案一律統一使用此信箱）。
3. **發佈軌道**：已上傳並通過審查 **「封閉測試 - Alpha」**（App ID：`4972834742381433163`），進行 12 人以上 × 14 天封閉測試。
4. **上架國家／地區**：已開放全部 **178 個國家／地區**（支援繁中／英／日／簡中四國語言）。
5. **視覺素材與 4 語系文案**：已確認定案並完成上傳（存放於 `release/play-store-assets/`）。
