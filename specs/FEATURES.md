# 已開發功能總表（FEATURES）

> 本表盤點專案目前已完成的功能、對應程式碼路徑與主要介面／函式。  
> 任何新增或變更功能於實作完成後，必須同步回填更新此檔。

最後盤點日期：2027-01-01（已同步上游 `2.17.1` PR #543；工具箱 `v1.45`／掛機 `v2.13`）

## 一、自動掛機模組（`autoplay.js` / `specs/bot/`）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BOT-LOOP` | 自動循環重開、停損規則、死亡復活處理、暗幕靜音與浮動快捷按鈕組 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `handleRunEnd`, `startCountdown`, `triggerReplayNow`, `onStageStart`, `canReplayCurrent`, `getLastStageLabel`, `scheduleReviveCheck`, `syncSaverMute`, `updateFabBadge`, `onRunEnd` | `v2.13` | 浮動按鈕組含獨立 `▶/⏹` 啟動鈕與 `🌙` 暗幕鈕，支援垂直／橫向排列（`auto` 角落垂直）；場次上限含「1場」；死亡復活自動處理（`reviveMode`）、暗幕自動靜音（`saverMute`）、自動跳過世界王（`ant_hell`）與 2.0 劇情；`onRunEnd` 轉發至 `window.__roToolbox?.onRunEnd?.(info)`（`PLG-014`） |
| `BOT-PICK` | 智慧選技、寶箱 5 槽位與神明腳本 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `pickLevelCard`, `pickChestCard`, `pickDeity`, `isBasicSkillId`, `mapUpgradeAspect`, `getClassScript`, `countScriptBans`, `renderClassScriptEditor` | `v2.13` | 支援動態 `maxSkills`（4/5 格）、同系二轉／超二轉獨立腳本（`PROMO_TO_BASE` 向下相容）、`getActiveClassId` 精準對齊、二轉→超二轉職稱顯示、識別 `atk_*`、`objetivo`→`targets` 映射、`isMust` 邊界、防單核灌爆、彈窗再自動選；切換專精保留非目前專精已設定標籤並僅計入目前專精 Ban 額度（`BOT-009`） |
| `BOT-MOVE` | 動態交戰距離、頭目紅區閃避、怪群突圍、T3 圖騰/薩滿、副本傳送點與撿物 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `stepAutoMove`, `getWeaponRange`, `onTelegraph`, `onMoonlightBell` | `v2.13` | 支援超二轉 `AdvancedWeapon`（`w.skill.range/radius`）射程計算；優先序：月夜貓大鐘 > 遠征副本傳送點（`game.raid.gate`，`BOT-010`） > 紅區閃避 > 密集怪突圍 > T3 薩滿圖騰/薩滿 > 自動回頭交戰 boss > 撿物（手動搖桿/按鍵讓權 2 秒） |
| `BOT-AUTOSELL` | 結算自動賣低階裝備 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `handleRunEnd`（呼叫 `window.__roShopBridge`） | `v2.13` | 支援 10 品質/階級勾選（含傳說 T4／神器 T4 預設不勾）與精確階級比對；強制保護穿戴中/上鎖/初始/精煉/插卡/寶石 |
| `BOT-LOG` | 選牌決策日誌、8 類自訂置頂掉落紀錄與 OLED 暗屏揭露 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `pushDecisionLog`, `renderDecisionLog`, `getLootCategoryKey`, `isLootPinned`, `getSortedLootItems`, `renderLootLog`, `updateSaver` | `v2.13` | 8 類自訂置頂/暗屏連動、只顯示置頂項目過濾、全裝備 `[T1~T4]` 標記；決策日誌含候選/放逐/重抽/詞條與一鍵複製 |
| `BOT-CHANGELOG` | 三語系版本更新公告欄 | `ro-survivors-frontend-2026-12-02/autoplay.js` | `AUTOPLAY_CHANGELOG`, `renderNewsBox` | `v2.13` | 位於「⚙️ 設定」分頁，支援繁中/EN/JA |

## 二、外掛工具箱（`toolbox.js` / `specs/plugin/`）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PLG-UI` | 4 分頁精簡面板、按鈕外觀、iOS 遮罩與 HUD 小視窗 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `mountUI`, `openModal`, `applyLang`, `applyTbTab`, `tickStats` | `v1.45` | 分頁：戰鬥 / 顯示 / 整理 / 存檔；`openModal` 加 `try/catch` 防卡死；注入 `body::before` 純黑安全區遮罩抗 iOS 霧化 |
| `PLG-BATTLE` | 戰鬥倍速、PVP/世界王倍速保護、掉落率與線上／節慶機制還原 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `getSpeed`, `tickStats`, `calcDrop`, `computeEffectiveDrop`, `onBallPickup`, `onRunEnd`, `isLouyangOnline`, `calcChestPresetValue` | `v1.45` | 適配雙參數 `advance(dt, pace)` 與 `guardOnlineSpeed`；統一「活動掉落倍率」（原版/x2/x4/x6/x8/x10/x100）搭配勾選框支援洛陽寶珠（`0..2`）、薑餅城雪夜祭禮物（`3..5`：`12355`/`22685`/`7036`）（`PLG-012`）與天津跨年祭膠囊（`6..8`：`14712`/`14408`/`22891`）（`PLG-019`）；`readAccount`/`writeAccount` 適配 `progressStorage`（`PLG-013`）；世界王蟻后卡（`4146`，`PLG-014`）與皮里恩卡（`4121`，`sograt_desert`，`PLG-018`）補掉機率；戰鬥中無限重抽／無限放逐與開場強塞自訂 5 格寶箱組合（`PLG-016`） |
| `PLG-SELL` | 一鍵賣裝（10 品質/階級＋9 大部位＋GS 範圍＋關鍵字＋詞條白名單保護）與清除「新」標籤 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `#ro-tb-sell-btn`（呼叫 `window.__roShopBridge`）, `#ro-tb-clear-new`, `.ro-tb-keep-stat`, `#ro-tb-sell-keep-kw`, `#ro-tb-sell-gs-min`, `#ro-tb-sell-gs-max` | `v1.45` | 預設除神器 T4 外全勾選（`PLG-015`）；支援 9 大部位複選（含頭上/中/下）、GS 範圍篩選（`PLG-017`）、`☑ 僅賣未精煉 (+0)` 預設保護、關鍵字排除/只賣、`🛡️ 保留詞條` 12 項白名單複選與自訂關鍵字保護（`PLG-007`）；強制跳過穿戴中/上鎖/初始/賣價<=0/插卡/寶石 |
| `PLG-SMITH` | 強化版衝裝（逐次動畫連衝／自訂上限隨機抽樣批量／記憶體極速跳過動畫／缺礦補買與快捷購礦）＋9 部位整理＋多詞條複合複選＋防衝爆保護 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `openSmithModal`, `runRefineBatchAnim`, `shouldReplaceSmith`, `openSmith`, `#ro-sm-batch-limit`, `#ro-sm-autobuy-ore`, `#ro-sm-ore-shop`（呼叫 `window.__roSmithBridge`） | `v1.45` | 9 大部位複選、2.10.0+ 職業篩選（跆拳/忍者/槍手）、GS 與精煉等級區間篩選、技詞預設折疊（`PLG-015`）、主素質/副詞條/動態指定技能多詞條複選（`AND/OR` 切換，`PLG-007`）、關鍵字搜尋、GS/技能%排序、篩選全上鎖/全解鎖、`☑ 禁止已上鎖衝 > +4` 保護（`PLG-007`）與「各組最強自動上鎖 🔒」；批量精煉支援自訂上限（預設 100 件）隨機抽樣、戰報上限 50 筆、`try/finally` 與每 500 步讓出（`PLG-008` / `PLG-009` / `PLG-010`）；支援缺礦自動用卡普拉點數補買與 4 礦石 `+100`/`+1000` 快捷購買（`PLG-011`） |
| `PLG-ENCHANT` | 附魔重鑄師 NPC 視窗 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `openEnchanterModal`, `openEnchanter`（呼叫 `window.__roEnchanterCore`） | `v1.45` | 基礎費率 150/400/800/1200（數值）、250/600/1200/1800（技能），獨立 +50% 遞增各上限 10 次，超過現有點數 10% 跳確認警告 |
| `PLG-SAVE` | 本機存檔匯出匯入與 GitHub Gist 雲端同步（支援 IndexedDB） | `ro-survivors-frontend-2026-12-02/toolbox.js` | `pushToCloud`, `pullFromCloud`, `snapshotGameSaves`, `collectGameSaves`, `applyImportedSave`, `readAllIdbProgress`, `writeIdbProgress` | `v1.45` | 已有 `gistId` 時直接 `PATCH`、排除 `CLOUD_KEY` 與 `autoplay` 設定、60 秒冷卻與 403/429 自動暫停 15 分鐘；完整讀寫 `2.5.0+` IndexedDB（`ro-survivors.progress.v1`）與 `ro-survivors.slot.v1:*` 多帳號存檔（`PLG-013`） |
| `PLG-CHANGELOG` | 三語系版本更新公告欄 | `ro-survivors-frontend-2026-12-02/toolbox.js` | `TOOLBOX_CHANGELOG` | `v1.45` | 位於「💾 存檔」分頁，白話繁中/EN/JA |

## 三、主程式橋接層（`main-B5fPZH1M.js` / `soul_linker-JI7_ZzFw.js` / 由 `scripts/patches.json` 管理）

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BRIDGE-AUTOPLAY` | 掛機橋接掛鉤（選牌、大鐘、紅區、結算、職業清單） | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roAutoplay.bind`（`setSaverMute`, `getActiveClassId`, `getClassContext`, `replayLastStage`, `getChestSchema`, `getPerksCap`）、`dE`、`uE`、`ke()`→`onTelegraph`、`H22_STAGE_START`、`H28_RUN_END` | `2.10.0+` | `setSaverMute` 控制 `H.hush` 暗幕自動靜音；`getClassContext` 依 `ch.promotion \|\| ch.job` 分支建頁並透過 `Ju(ch)` 顯示超二轉職稱；`H20`/`H24`/`H25`/`H26` 保留 `W.guildWar?.update` 與原生 `wantsAutoDeity`；`onRunEnd` 排除一般小怪共用卡（`BOT-001`） |
| `BRIDGE-TOOLBOX` | 工具箱帳號與屬性橋接 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roToolbox.bindAccount`（`Pt`, `Yo`, `Jv`, `jE`, `getProgressStorage`, `getLang`, `skillName`）、`H07_DROP_RATE_DR`、`H13_BALL_PICKUP`、`H14_SKIP_REVEAL_GEAR`、`H20_TICK_AND_SPEED` | `2.10.0+` | `getProgressStorage: ()=>ds` 供 `PLG-013` 同步讀寫 IndexedDB `ProgressStorage`；`H20` 傳入遊戲實例 `W` 給 `getSpeed(orig, W)`；`H14` 適配 PR #305 `autoSold` 標記；`Dr(a)` 傳入 `(dt, dt, void 0)` 避免掉率 `NaN` |
| `BRIDGE-SHOP` | 賣裝橋接介面 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roShopBridge`（`getSellPrice`, `getTier`, `getSlot`, `getEquippedUids`, `getAccount`, `saveAccount`, `isStarter`） | `2.10.0+` | 新增 `getSlot(it)` 供 9 大部位賣裝篩選（`PLG-006`） |
| `BRIDGE-SMITH` | 衝裝與穿脫橋接介面 | `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` | `window.__roSmithBridge`（`getContext`, `isRefinable`, `getRefinableItems`, `getMeta`, `refine`, `commitBatch`, `getOreShopInfo`, `buyOre`, `toggleEquip`, `toggleSafe`） | `2.10.0+` | 新增 `toggleSafe(uid)` 與 `affixStats`/`skillValue`（`PLG-006`）；`__batch` 記憶體批次工作區＋`invMap` O(1) 查找與 `commitBatch(okAny)`（`PLG-009` / `PLG-010`）；支援 `autoBuyOre` 與 `getOreShopInfo`/`buyOre` 大量購礦（`PLG-011`）；`__getSkillJob` 補齊 `taekwon`/`ninja`/`gunslinger`/`star_gladiator`/`soul_linker`（`PLG-015`）；`getRefinableItems` 快取 `st(a)` |
| `BRIDGE-ENCHANT` | 附魔核心注入介面 | `ro-survivors-frontend-2026-12-02/build/soul_linker-JI7_ZzFw.js` | `window.__roEnchanterCore`（`rerollSkill`, `rerollSlot`, `formatAffix`, `getSkillJob`） | `2.10.0+` | 由 `SL01_ENCHANTER_CORE` 補丁注入（已適配 `2.10.0+` export 區塊）；`getSkillJob` 透過 `Xo.damaging` 完整分類一轉與二轉／擴充職業（含 `taekwon`/`ninja`/`gunslinger`/`star_gladiator`/`soul_linker`，`PLG-004`/`PLG-015`） |

## 四、補丁腳本、快取與部署

| 功能 ID | 功能名稱 | 對應程式碼路徑 | 主要介面/函式 | 目前版本 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `INFRA-PATCH` | 冪等補丁執行器與清單 | `scripts/apply-patches.mjs`, `scripts/patches.json` | `--check`, `--update-sw`, 可選 `file` 欄位 | `2.5.0` | 支援多目標檔（`main-B5fPZH1M.js` + `soul_linker-JI7_ZzFw.js`）與 `sw.js` `FILES` 正規化，共 22 錨點補丁 + `INDEX_HTML` |
| `INFRA-SW` | Service Worker 離線快取 | `scripts/precache.py`, `ro-survivors-frontend-2026-12-02/sw.js` | `SHELL`, `FILES` | `auto` | 由 `node scripts/apply-patches.mjs --update-sw` 自動重算（不再手動編輯 `sw.js`） |
| `INFRA-PAGES` | GitHub Pages 自動部署 | `.github/workflows/pages.yml` | `workflow_dispatch` / push to `main` | — | 僅部署 `ro-survivors-frontend-2026-12-02/**`（不含 `specs/`、`scripts/` 與 `.agents/`） |
