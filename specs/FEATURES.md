# 已開發功能總表（FEATURES）

> 本表盤點專案目前已完成的功能、對應程式碼路徑與主要介面／函式。  
> 任何新增或變更功能於實作完成後，必須同步回填更新此檔。

最後盤點日期：2026-12-13（已同步上游 `1.7.0+`；工具箱 `v1.31`／掛機 `v2.7`）

## 一、自動掛機模組（`autoplay.js` / `specs/bot/`）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BOT-LOOP` | 自動循環重開、停損規則與置頂快捷列 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `handleRunEnd`, `startCountdown`, `triggerReplayNow`, `onStageStart` | `v2.7` | 置頂列含 啟動/停止、重開上一關、單次測試、省電暗幕；5 分頁排版（循環/走位/腳本/紀錄/設定） |
| `BOT-PICK` | 智慧選技、寶箱 5 槽位與神明腳本 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `pickLevelCard`, `pickChestCard`, `pickDeity`, `isBasicSkillId`, `mapUpgradeAspect`, `getClassScript` | `v2.7` | 4 格滿啟動放逐、識別 `atk_*`（含法師 `atk_infused`）、`objetivo`→`targets` 映射、`isMust` 邊界、防單核灌爆、二轉→基礎職業自動遷移、彈窗再自動選 |
| `BOT-MOVE` | 動態交戰距離、頭目紅區閃避、怪群突圍、T3 圖騰/薩滿與撿物 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `stepAutoMove`, `onTelegraph`, `onMoonlightBell` | `v2.7` | 優先序：月夜貓大鐘 > 紅區閃避 > 密集怪突圍 > T3 薩滿圖騰/薩滿 > 自動回頭交戰 boss > 撿物（手動搖桿/按鍵讓權 2 秒） |
| `BOT-AUTOSELL` | 結算自動賣低階裝備 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `handleRunEnd`（呼叫 `window.__roShopBridge`） | `v2.7` | 支援 8 品質/階級勾選、僅賣本場新掉落/全背包；強制保護穿戴中/上鎖/初始/精煉/插卡/寶石 |
| `BOT-LOG` | 選牌決策日誌、三層置頂掉落紀錄與 OLED 暗屏稀有揭露 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `pushDecisionLog`, `renderDecisionLog`, `addLootLogEntry`, `renderLootLog`, `updateSaver` | `v2.7` | 掉落排序：MVP/Mini 卡片 > 神器裝備 [T1~T3] > 一般卡/蛋/裝備；決策日誌含候選/放逐/重抽/詞條與一鍵複製 |
| `BOT-CHANGELOG` | 三語系版本更新公告欄 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `AUTOPLAY_CHANGELOG`, `renderNewsBox` | `v2.7` | 位於「⚙️ 設定」分頁，支援繁中/EN/JA |

## 二、外掛工具箱（`toolbox.js` / `specs/plugin/`）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PLG-UI` | 4 分頁精簡面板、按鈕外觀、iOS 遮罩與 HUD 小視窗 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `mountUI`, `openModal`, `applyLang`, `applyTbTab`, `tickStats` | `v1.31` | 分頁：戰鬥 / 顯示 / 整理 / 存檔；`openModal` 加 `try/catch` 防卡死；注入 `body::before` 純黑安全區遮罩抗 iOS 霧化 |
| `PLG-BATTLE` | 戰鬥倍速、掉落率設定與線上版機制還原 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `getSpeed`, `calcDrop`, `computeEffectiveDrop`, `safeMult`, `formatMult`, `isLouyangOnline` | `v1.31` | 修復上游 1.7.0 `Dr(a)` 傳參導致掉率 `NaN`；含一般/Boss 掉率、卡片上限、碎片掉落、單機差異補正（0/5） |
| `PLG-SELL` | 一鍵賣裝（8 品質/階級）與清除「新」標籤 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `#ro-tb-sell-btn`（呼叫 `window.__roShopBridge`）, `#ro-tb-clear-new` | `v1.31` | 不渲染清單 DOM 避免卡頓；強制跳過穿戴中/上鎖/初始/賣價<=0/插卡/寶石 |
| `PLG-SMITH` | 強化版衝裝（精煉）＋穿脫裝備整合視窗 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `openSmithModal`, `shouldReplaceSmith`, `openSmith`（呼叫 `window.__roSmithBridge`） | `v1.31` | 含 5 項篩選（品質/技能/數值/部位/可穿/只看可精煉）、裝備中置頂、快取與 40 件分頁、支援飾品頭飾穿脫與取代廣場鐵匠選項 |
| `PLG-ENCHANT` | 附魔重鑄師 NPC 視窗 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `openEnchanterModal`, `openEnchanter` | `v1.31` | 基礎費率 150/400/800（數值）、250/600/1200（技能），獨立 +50% 遞增各上限 10 次，超過現有點數 10% 跳確認警告 |
| `PLG-SAVE` | 本機存檔匯出匯入與 GitHub Gist 雲端同步 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `pushToCloud`, `pullFromCloud`, `snapshotGameSaves` | `v1.31` | 已有 `gistId` 時直接 `PATCH`、排除 `CLOUD_KEY` 與 `autoplay` 設定、60 秒冷卻與 403/429 自動暫停 15 分鐘 |
| `PLG-CHANGELOG` | 三語系版本更新公告欄 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `TOOLBOX_CHANGELOG` | `v1.31` | 位於「💾 存檔」分頁，白話繁中/EN/JA |

## 三、主程式橋接層（`main-B5fPZH1M.js` / 由 `scripts/patches.json` 管理）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BRIDGE-AUTOPLAY` | 掛機橋接掛鉤（選牌、大鐘、紅區、結算、職業清單） | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roAutoplay.bind`（`getClassContext`, `replayLastStage`, `getChestSchema`, `getPerksCap`）、`dE`、`uE`、`ke()`→`onTelegraph`、`onRunEnd` | `1.7.0+` | 保留上游 `wantsAutoDeity`；`onRunEnd` 透過 `dg[mid]` + `rq`/`iq` + `mobCards` 動態排除一般小怪共用卡（`BOT-001`） |
| `BRIDGE-TOOLBOX` | 工具箱帳號與屬性橋接 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roToolbox.bindAccount`（`Pt`, `Yo`, `Jv`, `jE`, `getLang`, `skillName`）、`H07_DROP_RATE_DR` | `1.7.0+` | `Dr(a)` 已修正為傳入 `(dt, dt, void 0)` 避免掉率 `NaN` |
| `BRIDGE-SHOP` | 賣裝橋接介面 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roShopBridge`（`getSellPrice`, `getTier`, `getEquippedUids`, `getAccount`, `saveAccount`, `isStarter`） | `1.7.0+` | 供工具箱一鍵賣裝與掛機結算自動賣裝共用 |
| `BRIDGE-SMITH` | 衝裝與穿脫橋接介面 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roSmithBridge`（`getContext`, `isRefinable`, `getRefinableItems`, `getMeta`, `refine`, `toggleEquip`） | `1.7.0+` | 保留原版鐵匠 `WU`；`getRefinableItems` 已在迴圈外快取一次 `st(a)` 傳給 `getMeta(it, ch)` |

## 四、補丁腳本、快取與部署

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `INFRA-PATCH` | 冪等補丁執行器與清單 | `scripts/apply-patches.mjs`, `scripts/patches.json` | `--check`, `--update-sw` | `1.7.0+` | 收斂 21+ 錨點補丁；跟進上游新版或修改主程式掛鉤必走此腳本 |
| `INFRA-SW` | Service Worker 離線快取 | `scripts/precache.py`, `ro-survivors-frontend-2026-12-02/sw.js` | `SHELL`, `PRECACHE` | `auto` | 由 `node scripts/apply-patches.mjs --update-sw` 自動重算（含 101 檔，不再手動編輯 `sw.js`） |
| `INFRA-PAGES` | GitHub Pages 自動部署 | `.github/workflows/pages.yml` | `workflow_dispatch` / push to `main` | — | 僅部署 `ro-survivors-frontend-2026-12-02/**`（不含 `specs/`、`scripts/` 與 `.agents/`） |
