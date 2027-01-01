# 規格總看板（STATUS）

> 多對話共用規格進度看板。所有規劃與實作對話動工前必讀此檔，狀態異動時必須同步更新。

## 狀態定義

| 狀態 | 說明 |
| :--- | :--- |
| `draft` | 討論／規劃中，尚未定案，實作對話應忽略 |
| `ready` | 已與使用者明確確認定案，等待實作對話執行 |
| `in_progress` | 實作對話執行中 |
| `done` | 已實作完成、通過檢查並已回填 `FEATURES.md` |
| `deprecated` | 已廢棄（保留歷史紀錄，不再維護或執行） |

## 規格清單

| ID | 模組 | 功能名稱 | 版本 | 最後更新 | 狀態 | 規格檔案 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PLG-001` | `plugin` | 主程式橋接層收斂與效能優化（`st(a)` 快取已於 PR #1 落地，剩 `__roCore` 收斂） | `1.0` | `2026-12-13 22:16` | `draft` | `specs/plugin/bridge-cleanup.md` |
| `BOT-001` | `bot` | 排除與一般小怪共用的 MVP/Mini 卡片標記 | `1.0` | `2026-12-13 07:21` | `done` | `specs/bot/exclude-shared-mob-cards.md` |
| `BOT-002` | `bot` | 跟進上游 1.7.0+：5 格技能上限、進階／覺醒技能清單與 T4 賣裝精確比對 | `1.0` | `2026-12-13 23:02` | `done` | `specs/bot/sync-1.7-skills-and-t4.md` |
| `PLG-002` | `plugin` | 修復附魔核心尚未載入與 1.7.0+（T4）精煉／附魔／賣裝適配 | `1.0` | `2026-12-13 23:02` | `done` | `specs/plugin/enchanter-core-and-t4-parity.md` |
| `BOT-003` | `bot` | 跟進上游 2.0.0：防止世界王／2.0 劇情誤重開，並補齊 4/5 格技能 UI 文案 | `1.1` | `2026-12-16 10:33` | `done` | `specs/bot/skip-world-boss-and-2.0-story-replay.md` |
| `PLG-003` | `plugin` | 跟進上游 2.0.0 工具箱適配：PVP／世界王倍速保護開關、衝裝神器 T3/T4 細分與 T3+ 寶石文案 | `1.0` | `2026-12-16 10:33` | `done` | `specs/plugin/sync-2.0-toolbox-parity.md` |
| `PLG-004` | `plugin` | 修正強化精煉視窗將 T4 二轉天賦技能詞條誤歸類為「通用」 | `1.0` | `2026-12-16 11:46` | `done` | `specs/plugin/fix-t4-skill-job-classification.md` |
| `BOT-004` | `bot` | 超二轉（進階二轉）完整適配：技能射程讀取、同系分支獨立腳本與超二轉職稱顯示 | `1.0` | `2026-12-16 11:46` | `done` | `specs/bot/advanced-job-parity.md` |
| `BOT-005` | `bot` | 自動處理單人死亡「卡普拉復活詢問」畫面，並取消單次測試強制勾選「彈窗再自動選」 | `1.1` | `2026-12-16 14:35` | `done` | `specs/bot/auto-handle-revive-offer.md` |
| `PLG-005` | `plugin` | 強化版衝裝視窗支援單件連衝與多件批量精煉（+4 至 +10 自選） | `1.0` | `2026-12-16 14:35` | `done` | `specs/plugin/batch-refine.md` |
| `BOT-006` | `bot` | 自訂戰利品置頂與 OLED 暗屏揭露，並整合「1 場」上限取代單次測試鈕 | `1.0` | `2026-12-16 14:35` | `done` | `specs/bot/custom-loot-pin-filter.md` |
| `BOT-007` | `bot` | OLED 省電暗幕開啟時自動靜音遊戲，解鎖後自動恢復 | `1.0` | `2026-12-16 14:58` | `done` | `specs/bot/saver-auto-mute.md` |
| `PLG-006` | `plugin` | 9 大部位複選（含頭上/中/下）、千件飾品整理去重工具與批量精煉動畫 | `1.0` | `2026-12-17 20:33` | `done` | `specs/plugin/smith-sell-filters-and-refine-anim.md` |
| `BOT-008` | `bot` | 浮動快捷按鈕組：獨立啟動／停止掛機鈕、暗幕鈕與垂直／橫向排列可選 | `1.0` | `2026-12-17 20:33` | `done` | `specs/bot/fab-quick-buttons.md` |
| `PLG-007` | `plugin` | 多詞條複合複選過濾（主素質／副詞條／指定技能）與防衝爆／防誤賣雙重保護 | `1.0` | `2026-12-17 20:57` | `done` | `specs/plugin/multi-affix-filter-and-protection.md` |
| `PLG-008` | `plugin` | 批量精煉支援自訂件數上限（預設 100 件）與隨機抽樣執行 | `1.0` | `2026-12-18 13:22` | `done` | `specs/plugin/batch-refine-cap.md` |
| `PLG-009` | `plugin` | 批量精煉「跳過動畫」延遲存檔與跳過逐行 DOM 排版（真正秒算完成） | `1.0` | `2026-12-18 13:46` | `done` | `specs/plugin/batch-refine-fast-skip.md` |
| `PLG-010` | `plugin` | 修正批量精煉跳過動畫仍重讀 localStorage（`st`/`Pt`）導致卡頓與存檔遺失 | `1.0` | `2026-12-18 14:13` | `done` | `specs/plugin/batch-refine-memory-session.md` |
| `PLG-011` | `plugin` | 強化版衝裝視窗支援缺礦自動用卡普拉點數補買與快捷大量購礦（+100/+1000） | `1.0` | `2026-12-18 14:42` | `done` | `specs/plugin/smith-auto-buy-ore.md` |
| `PLG-012` | `plugin` | 節慶活動掉落倍率整合（洛陽寶珠／雪夜祭禮物勾選，原版/x2/x4/x6/x8/x10/x100） | `1.1` | `2026-12-19 22:50` | `done` | `specs/plugin/xmas-gift-multiplier.md` |
| `PLG-013` | `plugin` | 適配 2.5.0 IndexedDB 存檔遷移（`PLG-SAVE` 備份還原與 `readAccount`/`writeAccount`） | `1.0` | `2026-12-22 00:21` | `done` | `specs/plugin/indexeddb-save-and-account-bridge.md` |
| `PLG-014` | `plugin` | 世界王蟻后卡片（4146）外掛補掉／機率提升（原版/25%/50%/100%，不改主檔） | `1.0` | `2026-12-23 12:38` | `done` | `specs/plugin/maya-card-worldboss-drop.md` |
| `BOT-009` | `bot` | 切換專精保留已設定技能標籤（含放逐）並修正無效技能佔用 Ban 額度 | `1.0` | `2026-12-26 15:52` | `done` | `specs/bot/fix-orphaned-banish-quota.md` |
| `PLG-015` | `plugin` | 物品整理新增 GS／精煉／2.10.0+ 職業（跆拳/忍者/槍手）篩選、技詞折疊與一鍵賣裝預設全勾（除神器 T4） | `1.0` | `2026-12-26 15:52` | `done` | `specs/plugin/smith-filters-2.10-and-sell-defaults.md` |
| `PLG-016` | `plugin` | 戰鬥中無限重抽／無限強化放逐與開場強塞自訂 5 格寶箱欄位組合（不改主檔） | `1.0` | `2026-12-26 15:52` | `done` | `specs/plugin/battle-perks-and-chest-preset.md` |
| `PLG-017` | `plugin` | 一鍵賣裝新增 GS 範圍篩選（Min / Max，不改主檔） | `1.0` | `2026-12-28 22:18` | `done` | `specs/plugin/batch-sell-gs-filter.md` |
| `PLG-018` | `plugin` | 世界王皮里恩卡片（4121）外掛補掉／機率提升（比照蟻后卡，不改主檔） | `1.0` | `2026-12-30 06:29` | `done` | `specs/plugin/phreeoni-card-worldboss-drop.md` |
| `BOT-010` | `bot` | 遠征副本（修道院／深淵湖）頭目擊敗後自動前往傳送點 | `1.0` | `2026-12-30 07:13` | `done` | `specs/bot/auto-raid-portal.md` |
| `PLG-019` | `plugin` | 天津跨年祭（2.17.1）扭蛋膠囊掉落倍率支援（6/7/8，不改主檔） | `1.0` | `2027-01-01 11:19` | `ready` | `specs/plugin/newyear-capsule-multiplier.md` |
