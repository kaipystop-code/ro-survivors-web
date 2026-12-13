---
id: BOT-002
title: 跟進上游 1.7.0+：支援 5 格技能上限、進階／覺醒技能清單與 T4 裝備自動賣裝
version: 1.0
updated: 2026-12-13 22:45
status: ready
depends_on: []
related_features: [BOT-PICK, BOT-AUTOSELL, BRIDGE-AUTOPLAY, INFRA-PATCH]
---

## 目標與需求背景

專案已同步上游 `1.7.0+` 前端（`efc8690`），本次盤點出三個需要跟進 `autoplay.js` 的實際落差：

1. **5 格技能上限**：上游 `1.5.2`（忍者／神槍手覺醒）與 `1.6.0`（進階二轉）將角色的 `game.maxSkills` 提升至 `5` 格，但 `autoplay.js` 的 `pickLevelCard()` 仍寫死 `Math.min(maxSkills, 4)`，會導致覺醒／進階角色在滿 4 格就提早進入放逐階段。
2. **進階二轉／覺醒技能收錄**：上游新增忍者 `mirror_image`（分身術）與 `standalone-advanced-skills.js` 的進階二轉專屬技（`advanced_*`），且大廳 `getClassContext` 目前在同基礎職業 `cid` 下遇到第二隻角色時會因 `if (!map.has(cid))` 略過該角色的 `learned` 技能。
3. **T4 裝備賣裝分類與 `r3` 誤判風險**：`1.7.0` 新增 T4 地圖 `geffen_dungeon`（吉芬地下密穴 2F）。目前 `autoplay.js` 的 `autoSellTiers` 僅到 `l1 / l2 / l3 / r3`，且 `q >= 5` 條件寫為 `Boolean(t.r3 && tr >= 3)`——**勾選「神器 T3」會連帶把「神器 T4」誤賣掉**。

## 既有功能對照與影響範圍

- **`BOT-PICK`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：調整 `pickLevelCard()` 中的 `slotsFull` 與決策日誌標籤，移除硬上限 `4`，改依實際 `game.maxSkills` 判定。
- **`BOT-AUTOSELL`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：擴充 `autoSellTiers` 新增 `l4`（傳說 T4）、`r4`（神器 T4），預設皆 `false`；修正 `q >= 5` 判斷為精確比對 `tr === 3` / `tr === 4`。
- **`BRIDGE-AUTOPLAY`**（`scripts/patches.json` → `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）：檢查並小幅調整 `getClassContext`，對同基礎職業的多角色合併 `learned` 技能，並確認 `mirror_image` 與 `advanced_*` 技能皆能正常出現於職業腳本編輯器。*(任何 `main-B5fPZH1M.js` 修改必走 `scripts/patches.json` + `node scripts/apply-patches.mjs`)*
- **`INFRA-PATCH` / `INFRA-SW`**：實作後執行 `node scripts/apply-patches.mjs --update-sw` 自動重算 `PRECACHE` 與 `SHELL`。
- **備註**：本規格僅修改 `autoplay.js`（及必要之 `patches.json` 對應 `getClassContext`），不強制更動 `toolbox.js`；若 `toolbox.js` 的 `ro-tb-sell-r3` 亦有同樣 `tr >= 3` 風險，可於實作時一併檢查並回報。
- 與 `PLG-001`（`specs/plugin/bridge-cleanup.md`，`draft`）無衝突。

## 詳細規格設計

### 1. 支援動態技能格數上限（含 5 格）

於 `ro-survivors-frontend-2026-12-02/autoplay.js` 的 `pickLevelCard()`：
- 將 `const slotsFull = curSlots.length >= Math.min(maxSkills, 4);` 改為：
  ```js
  const maxSkills = Math.max(1, Number(game?.maxSkills) || 4);
  const slotsFull = curSlots.length >= maxSkills;
  ```
- 決策日誌標籤同步改為：
  ```js
  tag: `Lv.${Number(game?.level) || "?"} (${curSlots.length}/${maxSkills})`
  ```
- 檢查 `all4Set` 相關命名與判斷（維持包含 `priority + selected + avoid` 扣除普攻的集合），在 5 格角色上可正常填滿 5 格後再啟動放逐。

### 2. 自動賣裝支援 T4 並修復 `r3` 誤賣 T4

於 `ro-survivors-frontend-2026-12-02/autoplay.js`：
- `defaultState.autoSellTiers` 與 `loadState()` 擴充為：
  ```js
  autoSellTiers: {
    q0: true, q1: true, q2: true, q3: true,
    l1: false, l2: false, l3: false, l4: false,
    r3: false, r4: false,
  }
  ```
- `handleRunEnd()` 的品質／階級判定改為精確比對：
  ```js
  if (q === 4) return (tr === 1 && t.l1) || (tr === 2 && t.l2) || (tr === 3 && t.l3) || (tr === 4 && t.l4);
  if (q >= 5) return (tr === 3 && t.r3) || (tr === 4 && t.r4);
  ```
- UI 勾選列新增 `傳說 T4`（`l4`）與 `神器 T4`（`r4`），三語系（繁中 / EN / JA）標籤同步補齊，預設皆不勾選。

### 3. 職業腳本清單收錄確認（`mirror_image` / `advanced_*`）

- 透過 `scripts/patches.json` 檢查 `getClassContext`：
  - 若同一基礎職業 `cid` 有多個角色，合併其 `learned` 技能至同一份清單（而非只取第一個角色的 `learned`）。
  - 確認 `mirror_image`（忍者分身術）與 `standalone-advanced-skills.js` 進階二轉技能若在 `VE(cid, learned)` / `we` 中存在，皆能正確顯示名稱並設定 4 態標籤（`★優先` / `📌保留` / `🚫避開` / `未標記`）。

## 驗收標準

- [ ] `game.maxSkills === 5` 時，`pickLevelCard()` 在 `curSlots.length === 4` 不會提前啟動放逐，直到滿 5 格才開始放逐，且決策日誌顯示 `(n/5)`。
- [ ] `game.maxSkills === 4` 的一般角色行為維持不變（滿 4 格啟動放逐）。
- [ ] `autoplay.js` 自動賣裝 UI 新增 `傳說 T4` 與 `神器 T4`（預設不勾選），且僅勾選 `神器 T3`（`r3: true, r4: false`）時 **不會** 賣出 `tier === 4` 的神器裝備。
- [ ] `getClassContext` 能正確收錄並顯示 `mirror_image` 與已學會的進階二轉技能（含同職業多角色合併）。
- [ ] 若修改 `main-B5fPZH1M.js`，已透過 `scripts/patches.json` 與 `node scripts/apply-patches.mjs --update-sw` 套用並更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js`（及相關腳本）與單元驗證。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-13 | 初版建立（`ready`）：跟進上游 1.7.0+，支援 5 格技能上限、進階／覺醒技能收錄與 T4 賣裝精確比對 |
