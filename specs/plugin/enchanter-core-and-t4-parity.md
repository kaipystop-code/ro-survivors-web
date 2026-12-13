---
id: PLG-002
title: 修復附魔核心尚未載入與 1.7.0+（T4）精煉／附魔／賣裝適配
version: 1.0
updated: 2026-12-13 14:50
status: ready
depends_on: []
related_features: [PLG-ENCHANT, PLG-SMITH, PLG-SELL, BRIDGE-SMITH, INFRA-PATCH, INFRA-SW, BOT-002]
---

## 目標與需求背景

同步上游 `1.7.0+` 前端後（PR #1 `1fec6b7`），出現以下問題與待補齊項目：

1. **附魔重鑄師跳出「附魔核心尚未載入」**：`soul_linker-JI7_ZzFw.js` 被上游新版覆蓋，而 `scripts/patches.json` 目前只針對 `main-B5fPZH1M.js` 套用補丁，導致 `window.__roEnchanterCore` 遺失。
2. **首張 Tier 4 地圖（`geffen_dungeon` 吉芬地下城 2F）開放，觸發 `T8 = 4` 二轉技能詞條**：既有的精煉、附魔與賣裝邏輯仍停留在 T1～T3／一轉技能假設。
3. **精煉失敗爆裝細節對齊原版**：`H21_SMITH_AND_ENCHANTER` 的 `refine` 失敗分支少了清空卡片的步驟。

## 既有功能對照與影響範圍

- `scripts/apply-patches.mjs` / `scripts/patches.json`（`INFRA-PATCH`）：目前僅針對 `main-B5fPZH1M.js`，需擴充支援指定目標檔案（如 `soul_linker-JI7_ZzFw.js`）。
- `ro-survivors-frontend-2026-12-02/build/soul_linker-JI7_ZzFw.js`：重新注入 `window.__roEnchanterCore`（`1.7.0+` 內相關混淆名稱 `D8`, `E8`, `Gu`, `Nu`, `S8`, `m1`, `k1`, `w8`, `M8`, `k8`, `B8`, `ty`, `Iw`, `Wd`, `Lo`, `Xo`, `z0` 皆未變更）。
- `scripts/patches.json`（`H21_SMITH_AND_ENCHANTER` / `BRIDGE-SMITH`）：調整 `__getSkillJob` 技能掃描與 `refine` 失敗清空卡片行為；不修改原版鐵匠 `WU`。
- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-ENCHANT`, `PLG-SMITH`, `PLG-SELL`）：補齊 T4 費率、篩選與徽章；與 `BOT-002`（掛機端 T4 賣裝精確比對）互不衝突。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。

## 詳細規格設計

### 一、修復「附魔核心尚未載入」（必修）
1. 擴充 `scripts/apply-patches.mjs` 與 `scripts/patches.json`，支援在 patch 物件中加入可選欄位 `file`（預設為 `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）。
2. 新增針對 `ro-survivors-frontend-2026-12-02/build/soul_linker-JI7_ZzFw.js` 的補丁，在 `export{` 前注入 `window.__roEnchanterCore`：
   - `rerollSkill(itemId, tier, job, jobOnly)`:
     - 保留原版 `D8(itemId, tier, job)` 邏輯（T4 裝備可正確骰出二轉技能詞條）。
     - 若傳入 `jobOnly === true && job`，則以 `Wd(job)`（含二轉對應基底）與 `ty(itemId, job, tier)` 取交集抽選；交集為空時退回 `D8`。
   - `rerollSlot(itemId, tier, affixes, slotIdx)`:
     - 維持重骰第 1～4 條主／副詞條且排除重複。
   - `formatAffix(affix, refineMult)`:
     - 使用 `B8(affix)?.text(refineMult) ?? ""`。

### 二、精煉與橋接層 `1.7.0+`（T4）適配
1. **`H21_SMITH_AND_ENCHANTER` — `__getSkillJob` 補掃二轉技能**：
   - 擴充技能快取掃描範圍（納入二轉職業並映射回六大職系 `swordsman` / `thief` / `mage` / `archer` / `acolyte` / `merchant`），避免 T4 裝備骰出的二轉技能詞條被誤判為 `"basic"`（通用）。
2. **`H21_SMITH_AND_ENCHANTER` — `refine` 失敗清空卡片對齊原版**：
   - 在失敗分支呼叫 `J5(ch, E.uid)` 前補上 `E.cards = E.cards.map(() => null)`，與原版 `WU` 一致。

### 三、工具箱 `toolbox.js` T4 介面適配
1. **附魔重鑄師（`openEnchanterModal`）**：
   - 解除 `Math.min(3, tier)` 上限限制，於 `BASE_SLOT_COST` 與 `BASE_SKILL_COST` 補上 **Tier 4** 基礎費率（建議暫定數值詞條 `1200` / 技能詞條 `1800`，實作前可與使用者確認）。
   - （可選）加上 `☑ 僅限目前角色職業技能` 勾選框並傳入 `rerollSkill`。
2. **強化版衝裝視窗（`openSmithModal`）**：
   - 品質篩選列補上 **`傳說 T4`（`leg4`）** 按鈕，並新增 `T4` 徽章顏色樣式以區別於 T1～T3。
3. **一鍵賣裝（`PLG-SELL`）**（可選）：
   - 評估同步補上 **`傳說 T4`** 與 **`神器 T4`** 勾選框（預設皆不勾）。

## 驗收標準

- [ ] `node scripts/apply-patches.mjs` 與 `--check` 皆冪等通過，且 `soul_linker-JI7_ZzFw.js` 包含 `window.__roEnchanterCore`。
- [ ] 在普隆德拉廣場點擊「附魔重鑄師」可正常開啟視窗、顯示詞條與執行重鑄（不再跳出「附魔核心尚未載入」）。
- [ ] T4 裝備的二轉技能詞條在強化版衝裝視窗可正確歸類至對應職系（不會誤標為「通用」），且支援 `傳說 T4` 篩選。
- [ ] `H21` 的 `refine` 失敗分支已對齊原版清空卡片邏輯。
- [ ] 附魔重鑄師已補上 Tier 4 基礎費率且不再被壓縮成 Tier 3。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 重算 `sw.js`，且所有修改檔案通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-13 | 初版建立並標記為 `ready`（待實作對話執行） |
