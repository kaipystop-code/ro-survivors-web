---
id: PLG-003
title: 跟進上游 2.0.0 工具箱適配：PVP／世界王倍速保護開關、衝裝神器 T3/T4 細分與 T3+ 寶石文案
version: 1.0
updated: 2026-12-16 02:28
status: ready
depends_on: []
related_features: [PLG-BATTLE, PLG-SMITH, PLG-ENCHANT, BRIDGE-TOOLBOX, INFRA-PATCH, INFRA-SW, BOT-003]
---

## 目標與需求背景

上游 `2.0.0`（含 `1.8.0` / `1.8.1`）新增了**世界王蟻后（`ant_hell`）**、**PVP 角色裝備戰（1v1 / 2v2）**、**艾爾帕蘭鐘塔（T4）**、**研究所遠征（T4）**與**二轉／進階技能寶石配方**。工具箱（`toolbox.js`）需配合以下調整以避免異常並提升使用體驗：

1. **PVP / 世界王模式開倍速風險**：世界王以真實時間（`Date.now()`）受伺服器每秒點數預算（`WORLD_BOSS_MAX_POINTS_PER_SEC`）檢核，開倍速會觸發「伺服器拒絕回報」或使 PVP／組隊嚴重不同步。需提供可勾選的倍速保護開關（預設開啟）。
2. **T4 聖物（Relic）大量產出**：`1.8.0` 世界王與 `2.0.0` 研究所會產出 T4 神器，強化版衝裝視窗目前僅有單一 `神器` 篩選，無法區分 T3 與 T4。
3. **寶石掉落開關文案**：`t3Jewel` 在 T4 關卡也會掉落綠寶石供珠寶商粉碎合成二轉／進階紅黃寶石，文案應同步更新為 `T3+`。

## 既有功能對照與影響範圍

- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-BATTLE`, `PLG-SMITH`）：新增倍速保護開關與 `getSpeed` 判斷、擴充 `openSmithModal` 品質篩選、更新 `t3Jewel` 說明文案。
- `scripts/patches.json`（`H20_TICK_AND_SPEED` / `INFRA-PATCH`）：確認 `getSpeed(origSpeed, W)` 是否已將遊戲實例 `W`（或模式標記）傳入工具箱；若尚未傳入則補充傳參。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。
- 與 `BOT-003`（掛機跳過世界王與 2.0 劇情重開）互補不衝突。

## 詳細規格設計

### 一、PVP / 世界王模式倍速保護開關（`PLG-BATTLE`）
1. 在 `toolbox.js` 的 `defaultState` / `loadState` 新增布林設定：`guardOnlineSpeed: true`（**預設勾選**）。
2. 在「⚔️ 戰鬥」分頁倍速設定下方新增勾選框：
   - 繁中：`☑ PVP / 世界王模式自動鎖定原版速度（避免不同步或被拒絕回報）`（並提供 EN / JA 對應翻譯）。
3. 確認 `H20_TICK_AND_SPEED` 呼叫 `window.__roToolbox.getSpeed(origSpeed, W)` 時有傳入遊戲實例 `W`（或由 `toolbox.js` 讀取當前遊戲實例）。
4. 在 `getSpeed(origSpeed, game)` 中：
   - 若 `state.guardOnlineSpeed` 為 `true`，且偵測到處於世界王或 PVP 模式（`Boolean(game?.worldBoss || game?.stageId === "ant_hell" || game?.standaloneParty?.room?.mode === "pvp" || game?.pvp)`），強制回傳 `origSpeed`（不套用工具箱倍速；暫停彈窗時仍維持 `0`）。
   - 若使用者手動取消勾選，則照常套用工具箱設定的倍速。

### 二、強化版衝裝視窗：`神器` 細分 T3 / T4（`PLG-SMITH`）
1. 在 `openSmithModal` 的品質篩選列中，將原本單一的 `["relic", "神器"]` 拆分為：
   - `["relic3", tl("神器T3", "Relic T3", "神器T3")]`（`q >= 5 && t === 3`）
   - `["relic4", tl("神器T4", "Relic T4", "神器T4")]`（`q >= 5 && t >= 4`）
   *(或保留 `神器` 總類並可搭配 T3/T4；以直接拆成 `神器T3` / `神器T4` 對齊一鍵賣裝最直覺。)*

### 三、T3+ 寶石掉落文案微調（`PLG-BATTLE`）
1. 更新 `ro-tb-t3-jewel` 標籤文案（三語系同步）：
   - 繁中：`<b>T3+ 寶石掉落比照線上</b>（T3/T4 Boss 一般 100% / Easy 33% 掉落綠色寶石）`
   - EN：`<b>T3+ Boss Jewel Drops</b> (Normal 100% / Easy 33%)`
   - JA：`<b>T3+ ボス宝石ドロップ</b>（通常 100% / Easy 33%）`

## 驗收標準

- [ ] `state.guardOnlineSpeed` 預設為 `true`；勾選狀態下進入世界王（`ant_hell`）或 PVP 模式時，`getSpeed` 回傳原版速度 `origSpeed`。
- [ ] 取消勾選 `guardOnlineSpeed` 後，世界王／PVP 模式下可恢復套用工具箱手動倍速。
- [ ] 強化版衝裝視窗品質篩選可正確篩出 `神器T3` 與 `神器T4`。
- [ ] `ro-tb-t3-jewel` 文案已更新為 `T3+`（繁中 / EN / JA）。
- [ ] 若有修改 `scripts/patches.json`，已執行 `node scripts/apply-patches.mjs` 與 `--check` 通過。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 更新 `sw.js`，且所有修改檔案通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立並標記為 `ready`（待實作對話執行） |
