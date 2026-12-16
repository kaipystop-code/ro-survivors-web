---
id: BOT-004
title: 超二轉（進階二轉）完整適配：技能射程讀取、同系分支獨立腳本與超二轉職稱顯示
version: 1.0
updated: 2026-12-16 11:38
status: ready
depends_on: []
related_features: [BOT-MOVE, BOT-PICK, BRIDGE-AUTOPLAY, INFRA-PATCH]
---

## 目標與需求背景

盤點上游 `2.0.0`（`d12dfc3`）對 **超二轉（進階二轉，`advancedJob` / `standalone-advanced-skills.js`）** 的相容現況，發現以下 3 項實戰落差：

1. **超二轉技能交戰距離讀不到（影響最大）**：73 招進階二轉技能（`AdvancedWeapon`）將射程定義於 `w.skill.range` / `w.skill.radius`，沒有 `w.def.range`。目前 `autoplay.js` 的 `getWeaponRange(w)` 僅讀取 `w.def?.range`，導致所有超二轉主力技一律退回寫死的 `220px`——短手超二轉技（如十字刺客 `advanced_meteor_assault` 射程 `150`、神工匠 `advanced_cart_termination` `180`）可能站太遠揮空，而長手技（如超魔導師 `advanced_gravity` `460`、神射手 `advanced_sharpshot` `540`）又走得太近。
2. **同系雙二轉／超二轉腳本互相覆蓋**：`autoplay.js` 的 `loadState()` 透過 `PROMO_TO_BASE` 將二轉 ID（如 `wizard` 與 `sage`、`knight` 與 `crusader`）全部強制合併覆蓋至同一一轉鍵（`mage` / `swordsman`）。若帳號同時練了同系兩條分支並配置不同超二轉技能，重整頁面時會導致其中一邊的腳本遺失或互相覆蓋。
3. **職業腳本分頁未顯示超二轉職稱**：`H01_CORE_BRIDGES` 的 `getClassContext` 大廳端使用 `pdef.name` 而非引擎內建 `Ju(ch)`，因此超魔導師／騎士領主／神射手等角色仍顯示二轉名稱，且舊存檔（`ch.job` 為一轉、`ch.promotion` 為二轉）與獨立單機二轉角色鍵值可能不一致。

## 既有功能對照與影響範圍

- **`BOT-MOVE`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：更新 `stepAutoMove()` 內的 `getWeaponRange(w)`，支援讀取 `AdvancedWeapon` 的 `w.skill.range` / `w.skill.radius`。
- **`BOT-PICK`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：調整 `loadState()`、`getClassScript()` 與戰鬥中 `classId` 取得邏輯，讓各二轉／超二轉分支可獨立保存腳本，並向下相容讀取舊一轉鍵（`PROMO_TO_BASE` fallback）。
- **`BRIDGE-AUTOPLAY` / `INFRA-PATCH`**（`scripts/patches.json` → `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）：更新 `H01_CORE_BRIDGES` 內 `getClassContext`（改以 `ch.promotion || ch.job` 區分分支並用 `Ju(ch)` 取得超二轉職稱），另補充 `getActiveClassId()` 供戰鬥中精準對齊。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：透過 `node scripts/apply-patches.mjs --update-sw` 自動同步快取。
- 不修改 `toolbox.js`；與 `PLG-001`（`draft`）無衝突。

## 詳細規格設計

### 1. 修正超二轉技能有效交戰距離（`autoplay.js` → `getWeaponRange(w)`）

於 `stepAutoMove()` 的 `getWeaponRange(w)` 中補上 `w.skill`（`AdvancedWeapon`）的讀取分支：
```js
const getWeaponRange = (w) => {
  if (!w) return isMeleeClass ? 110 : 280;
  const isBasicW = Boolean(w.id === game.basicAttack || w.id === game.weaponBasic || String(w.id || "").startsWith("atk_"));
  const defR = Number(typeof w.def?.range === "function" ? w.def.range(w.level) : w.def?.range) || 0;
  if (defR > 0) {
    const reach = Number(game.stats?.reachMult) || 1;
    const area = Number(game.stats?.areaMult) || 1;
    return Math.max(70, Math.min(420, defR * Math.max(reach, isBasicW ? 1 : area)));
  }
  if (w.skill) {
    const area = Number(game.stats?.areaMult) || 1;
    if (w.skill.self) {
      const selfR = Number(w.skill.radius) || Number(w.skill.range) || 0;
      if (selfR > 0) return Math.max(70, Math.min(420, selfR * area));
    } else {
      const castR = Number(w.skill.range) || Number(w.skill.radius) || 0;
      if (castR > 0) return Math.max(70, Math.min(420, castR));
    }
  }
  return isBasicW ? (isMeleeClass ? 110 : 280) : 220;
};
```
- 範例結果：
  - `advanced_meteor_assault`（`self: true, radius: 155`）→ 約 `155 × areaMult`（貼近至有效範圍，不再站 `220px` 揮空）
  - `advanced_cart_termination`（`range: 180`）→ `180`
  - `advanced_spiral`（`range: 210`）→ `210`
  - `advanced_gravity`（`range: 460`）／`advanced_sharpshot`（`range: 540`）→ 封頂 `420`（遠程安全距離，不需靠近到 `220px`）

### 2. 同系二轉／超二轉分支獨立保存腳本（`autoplay.js`）

1. **`loadState()` 移除破壞性合併**：
   - 保留 `p.classScripts` 內每個 `cid` 原鍵（不再用 `PROMO_TO_BASE[cid]` 把 `wizard` 與 `sage` 強制合併到 `mage`）。
2. **`getClassScript(classId)` 維持向下相容 Fallback**：
   - 先查 `state.classScripts[classId]`（若存在且 `hasScriptConfig` 為真則回傳）。
   - 否則查 `PROMO_TO_BASE[classId]`（讓既有一轉鍵如 `mage` 的舊設定仍自動生效，直到玩家在該二轉／超二轉頁籤獨立修改）。
3. **戰鬥中解析 `classId`**：
   - `pickLevelCard`、`pickDeity`、`pickChestCard` 改用：
     `const classId = bridge?.getActiveClassId?.() || game?.classDef?.id || "";`
   - 確保戰鬥中與大廳腳本頁籤的鍵值完全一致（包含舊存檔 `ch.job="mage", ch.promotion="wizard"` 的情境）。

### 3. 主程式橋接補齊超二轉職稱與分支鍵（`scripts/patches.json` → `H01_CORE_BRIDGES`）

1. 新增 `getActiveClassId`：
   - 戰鬥中回傳 `(Ht?.promotion || Ht?.job || W?.classDef?.id || "")`，大廳中回傳 `(ce?.classDef?.id || "")`。
2. 調整 `getClassContext`：
   - 角色迴圈內 `cid = ch.promotion || ch.job`（讓同系不同二轉如 `wizard` 與 `sage` 各自擁有獨立分頁，互不混淆）。
   - 分頁顯示名稱優先使用 `Ju(ch)`（`try { cname = Ju(ch); } catch {}`），若角色已完成進階二轉即直接顯示「超魔導師 / 騎士領主 / 神射手 / 十字刺客 / 神官 / 神工匠」等正確超二轉職稱；若同分支有多隻角色（一隻二轉、一隻超二轉），優先顯示超二轉名稱並合併 `learned` 技能。
   - 戰鬥中 `W && W.classDef` 進入 `addCls` 時同步使用 `activeId = Ht?.promotion || Ht?.job || W.classDef.id` 與 `W.jobLabel`（戰鬥中 `W.jobLabel` 已是 `Ju(ch)`）。

## 驗收標準

- [ ] `getWeaponRange(w)` 能正確讀取 `AdvancedWeapon` 的 `w.skill.range` / `w.skill.radius`（驗證 `advanced_meteor_assault`、`advanced_cart_termination`、`advanced_gravity`、`advanced_sharpshot` 不再全部退回 `220`）。
- [ ] 同時存在同系兩條分支腳本（如 `wizard` 與 `sage`）時，寫入並重新執行 `loadState()` 後兩份腳本皆完整保留、不會互相覆蓋；僅有舊 `mage` 腳本時，`getClassScript("wizard")` 仍可正確 fallback 繼承。
- [ ] `H01_CORE_BRIDGES` 已透過 `scripts/patches.json` 更新，`getClassContext` 對超二轉角色正確顯示 `Ju(ch)` 超二轉職稱，且戰鬥中 `getActiveClassId()` 與大廳分頁 `classId` 一致。
- [ ] 已執行 `node scripts/apply-patches.mjs --check` 與 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與 `build/main-B5fPZH1M.js` 語法驗證與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立（`ready`）：修正超二轉技能交戰距離讀取（`w.skill.range/radius`）、同系分支獨立腳本保存與超二轉職稱顯示 |
