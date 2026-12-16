---
id: PLG-004
title: 修正強化精煉視窗將 T4 二轉天賦技能詞條誤歸類為「通用」
version: 1.0
updated: 2026-12-16 03:38
status: ready
depends_on: [PLG-003]
related_features: [PLG-SMITH, BRIDGE-SMITH, INFRA-PATCH, INFRA-SW]
---

## 目標與需求背景

在 `2.0.0` 版本中，T4 裝備（如言靈魔杖）已可正常骰出二轉職業傷害技能詞條，但強化版衝裝視窗（`openSmithModal`）出現「同類 T4 裝備部分歸在法師／服事、部分卻被歸在通用（`basic`）」的現象。

* **根因**：`scripts/patches.json`（`H21_SMITH_AND_ENCHANTER`）中的 `__getSkillJob` 呼叫 `VE(pj, [])` 傳入空陣列 `[]` 建立技能對照快取，導致**只讀得到預設技能（`XT[pj]`），漏掉靠天賦解鎖的二轉傷害技能（`Dp[pj]`）**，且二轉職業列表也漏了 `dancer`。查不到的技能最終都落入預設值 `"basic"`（通用）。

## 既有功能對照與影響範圍

- `scripts/patches.json`（`ENCHANTER_CORE` 與 `H21_SMITH_AND_ENCHANTER` / `INFRA-PATCH`）：
  - 在 `ro-survivors-frontend-2026-12-02/build/soul_linker-JI7_ZzFw.js` 的 `window.__roEnchanterCore` 露出 `getSkillJob(skId)`。
  - 更新 `main-B5fPZH1M.js` 的 `__getSkillJob(skId)` 優先查詢 `window.__roEnchanterCore?.getSkillJob?.(skId)`。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。
- 不修改 `toolbox.js` 介面與原版鐵匠 `WU`。

## 詳細規格設計

1. **在 `ENCHANTER_CORE`（`soul_linker-JI7_ZzFw.js`）為 `window.__roEnchanterCore` 新增 `getSkillJob(skId)`**：
   - 使用模組內既有 `Xo.damaging([jobId])`（同時涵蓋基礎技 `XT` 與天賦解鎖二轉技 `Dp`）建立一次性的技能所屬基礎職系 `Map`：
     - 掃描 6 個一轉職業：`swordsman`, `thief`, `mage`, `archer`, `acolyte`, `merchant`
     - 掃描全部 13 個二轉職業（**務必包含 `dancer`**，透過 `$n(pj).base` 歸回六大基礎職系：`knight`/`crusader` → `swordsman`、`assassin`/`rogue` → `thief`、`wizard`/`sage` → `mage`、`hunter`/`bard`/`dancer` → `archer`、`priest`/`monk` → `acolyte`、`blacksmith`/`alchemist` → `merchant`）
   - 若 `skId` 存在於快取中則回傳對應基礎職系 ID，否則回傳 `null`（交由外層決定是否退回 `"basic"`）。
2. **更新 `H21_SMITH_AND_ENCHANTER` 的 `__getSkillJob(skId)`**：
   - 先檢查 `__skJobCache.get(skId)`；未命中時優先呼叫 `window.__roEnchanterCore?.getSkillJob?.(skId)`，有結果即快取並回傳。
   - 保留既有 `VE` 掃描作為備援，並補齊 `["dancer", "archer"]`。

## 驗收標準

- [ ] `node scripts/apply-patches.mjs` 與 `--check` 皆冪等通過。
- [ ] T4 裝備（如言靈魔杖）上靠天賦解鎖的二轉技能詞條（如巫師／賢者／祭司／武僧技能）在強化版衝裝視窗正確歸類至對應職系（`法師`／`服事`等），不再誤標為「通用」。
- [ ] `basic` 普攻詞條仍維持歸類於「通用」。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 重算 `sw.js`，且所有修改檔案通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立並標記為 `ready`（待實作對話執行） |
