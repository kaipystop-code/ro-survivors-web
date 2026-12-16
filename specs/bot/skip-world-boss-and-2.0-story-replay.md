---
id: BOT-003
title: 跟進上游 2.0.0：防止世界王／2.0 劇情誤重開，並補齊 4/5 格技能 UI 文案
version: 1.1
updated: 2026-12-16 10:25
status: ready
depends_on: []
related_features: [BOT-LOOP, BOT-PICK, BRIDGE-AUTOPLAY, INFRA-PATCH]
---

## 目標與需求背景

專案已同步上游 `2.0.0` 前端（`1c129fb`），新增了單人可參加的 **世界王蟻后／蟻后巢穴（`ANT_NEST_STAGE` = `"ant_hell"`）** 以及 **古城首次救援劇情（`isGlastStoryRun(a, s)`）**、**研究所劇情（`BIOLAB_STORY_ID` = `"biolab_story"`）**。

目前 `H22_STAGE_START` 與 `H28_RUN_END` 僅檢查 `pt[s]?.story`、`isCoop`、`isEndless`，存在兩個誤觸發風險：
1. **世界王蟻后（`ant_hell`）**：單人進場時 `isCoop`、`isEndless`、`isStory` 皆為 `false`，結算後會誤觸發自動倒數並呼叫 `replayLastStage()`，但世界王依賴 `worldBossRunArmed()` 與活動時段，重開會失效或誤進無掉落的練習房。
2. **古城首次救援劇情／研究所劇情**：古城首次救援為動態判定（`isGlastStoryRun(a, s)` / 戰場內 `r.isStory`），`pt["glast_heim"]?.story` 為 `false`，因此原本 `pt[s]?.story` 無法正確識別為劇情關。
3. **UI 文案遺漏**：`BOT-002` 已將底層放逐判定改為動態讀取 `game.maxSkills`（支援 4/5 格），但 `autoplay.js` 介面仍有 2 處說明文字寫死「4 格」，容易讓 5 格進階／覺醒角色誤以為尚未支援。

本規格目標：將 **世界王蟻后** 與 **所有 2.0 劇情關卡** 納入「不支援自動循環重開」防護，並補齊該 2 處三語系 4/5 格提示文案。

## 既有功能對照與影響範圍

- **`INFRA-PATCH` / `BRIDGE-AUTOPLAY`**（`scripts/patches.json` → `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）：
  - 更新 `H01_CORE_BRIDGES`、`H22_STAGE_START`、`H28_RUN_END` 三項補丁定義（所有 `main-B5fPZH1M.js` 改動必走 `scripts/patches.json` + `node scripts/apply-patches.mjs`）。
- **`BOT-LOOP` / `BOT-PICK`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - 更新 `handleRunEnd()`、`canReplayCurrent()`、`getLastStageLabel()` 補上 `isWorldBoss` 與 `stageId === "ant_hell"` 防護與三語系顯示文案。
  - 更新職業腳本編輯器中 2 處仍寫死「4 格」的 UI 文案（L2272 Ban 名額列、L2323 自動放逐普攻勾選說明）。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：
  - 透過 `node scripts/apply-patches.mjs --update-sw` 自動同步快取。
- 不修改 `toolbox.js`；與 `PLG-001`（`draft`）無衝突。

## 詳細規格設計

### 1. 主程式補丁更新（`scripts/patches.json`）

1. **`H22_STAGE_START`**（於 `YV(...)` 記錄 `window.__roApLast`）：
   - 新增 `isWorldBoss` 欄位：
     ```js
     isWorldBoss: Boolean(s === ANT_NEST_STAGE || (typeof worldBossRunArmed === "function" && worldBossRunArmed()) || (e?.difficulty?.world === 1) || (t?.world === 1))
     ```
   - 擴充 `isStory` 判定，涵蓋古城首次救援劇情與研究所劇情：
     ```js
     isStory: Boolean(pt[s]?.story || (typeof BIOLAB_STORY_ID !== "undefined" && s === BIOLAB_STORY_ID) || (typeof isGlastStoryRun === "function" && isGlastStoryRun(a, s)))
     ```

2. **`H28_RUN_END`**（於 `Pc(...)` 回報 `onRunEnd`）：
   - 補傳 `isWorldBoss`：
     ```js
     isWorldBoss: Boolean(r.stageId === ANT_NEST_STAGE || r.difficulty?.world === 1)
     ```
   - 擴充 `isStory`：
     ```js
     isStory: Boolean(r.isStory || pt[r.stageId]?.story || (typeof BIOLAB_STORY_ID !== "undefined" && r.stageId === BIOLAB_STORY_ID))
     ```

3. **`H01_CORE_BRIDGES`**（`replayLastStage()` 防呆）：
   - 在前置阻擋條件補上 `r.isWorldBoss || r.stageId === ANT_NEST_STAGE`：
     ```js
     if (!r || r.isCoop || r.isEndless || r.isStory || r.isWorldBoss || r.stageId === ANT_NEST_STAGE || !r.charId || !r.stageId) return !1;
     ```

### 2. 掛機模組防護與介面提示（`ro-survivors-frontend-2026-12-02/autoplay.js`）

1. **`handleRunEnd(info)`**：
   - 於 `info.isStory` 檢查旁新增世界王檢查（在累計 `session.runs / lossStreak` 之前 return，避免計入連敗停損或觸發自動賣裝以外的倒數）：
     ```js
     if (info.isWorldBoss || info.stageId === "ant_hell") {
       cancelCountdown(tl("世界王／蟻后巢穴不自動重開", "Skipped: World Boss / Ant Nest", "ワールドボスは自動再出撃対象外"));
       return;
     }
     ```
2. **`canReplayCurrent()`**：
   - 補上 `!lastStageInfo.isWorldBoss && lastStageInfo.stageId !== "ant_hell"`，停用面板與置頂列「立即重開上一關」按鈕。
3. **`getLastStageLabel()`**：
   - 補上 `if (lastStageInfo.isWorldBoss || lastStageInfo.stageId === "ant_hell") return tl("世界王／蟻后巢穴（不支援循環）", "World Boss / Ant Nest (not supported)", "ワールドボス（非対応）");`。

### 3. 補齊 4/5 格技能 UI 說明文字（`ro-survivors-frontend-2026-12-02/autoplay.js`）

1. **Ban 名額分配條**（原 L2272）：
   - 原文：`tl("放逐一律等 4 格滿才開始", "Banish starts at 4 slots full", "4枠満了後に追放開始")`
   - 改為：`tl("放逐等技能欄滿格才開始（自動依 4/5 格）", "Banish starts when skill slots are full (4/5)", "スキル枠満了後に追放開始（4/5枠自動）")`
2. **自動放逐普攻勾選說明**（原 L2323）：
   - 原文：`tl("自動放逐普攻（滿 4 格後出現普攻時自動 Banish）", "Auto-banish basic attack (after 4 slots full)", "通常攻撃を自動追放（4枠満了後）")`
   - 改為：`tl("自動放逐普攻（技能欄滿格後出現普攻時自動 Banish）", "Auto-banish basic attack (when skill slots are full)", "通常攻撃を自動追放（スキル枠満了後）")`

## 驗收標準

- [ ] `scripts/patches.json` 已更新 `H01_CORE_BRIDGES`、`H22_STAGE_START`、`H28_RUN_END`，且 `node scripts/apply-patches.mjs --check` 全部通過。
- [ ] 單人進入並結束 `ant_hell`（世界王蟻后或練習房）時，`handleRunEnd` 不啟動自動倒數、`replayLastStage()` 回傳 `false`、且「立即重開上一關」按鈕呈現 disabled。
- [ ] 單人進入古城首次救援劇情（`isGlastStoryRun`）或研究所劇情（`biolab_story`）時，`isStory` 為 `true`，結算不啟動自動倒數且不影響一般已通關的 `glast_heim` / `biolab_b1` 循環刷圖。
- [ ] `autoplay.js` 職業腳本介面中不再有寫死「4 格」的過時提示文字（中／英／日皆更新為技能欄滿格／4/5 格自動）。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與 `build/main-B5fPZH1M.js` 語法驗證與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立（`ready`）：防止上游 2.0.0 世界王蟻后（`ant_hell`）與古城／研究所劇情關卡誤觸自動重開 |
| 1.1 | 2026-12-16 | 補齊 `autoplay.js` 職業腳本介面 2 處仍寫死「4 格」的三語系提示文案（改為依職業 4/5 格滿格自動判定） |
