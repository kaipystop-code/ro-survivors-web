---
id: PLG-009
title: 批量精煉「跳過動畫」延遲存檔與跳過逐行 DOM 排版（真正秒算完成）
version: 1.0
updated: 2026-12-18 13:42
status: ready
depends_on: [PLG-006, PLG-008]
related_features: [PLG-SMITH, BRIDGE-SMITH, INFRA-PATCH, INFRA-SW]
---

## 目標與需求背景

目前在強化版衝裝視窗（`openSmithModal`）執行 100 件裝備批量精煉時，即使按下「⏩ 跳過動畫」拿掉了 `220ms` 等待，實際上依然需要十幾秒才會跑完（看起來仍是一下一下跳 `+1`）。

* **根因**：
  1. `H21_SMITH_AND_ENCHANTER` 的 `bridge.refine(uid)` 每次敲 `+1` 都會立刻執行 `Yo(L)` + `io(ch)`（把整份含上千件裝備的背包 JSON 序列化寫入 `localStorage`）、`tc(a)`（重繪大廳角色與畫面）以及 `H.ui(...)` 播放音效。100 件 × 4～8 階等於重複序列化 **400～800 次**。
  2. `toolbox.js` 在 `skipAnim = true` 期間依然每敲一次就更新 `stEl.textContent`、`fillEl.style.width` 與呼叫 `appendLog(...)`（含 `logEl.scrollTop = logEl.scrollHeight`），觸發數百次強制 DOM Reflow。

## 既有功能對照與影響範圍

- `scripts/patches.json`（`H21_SMITH_AND_ENCHANTER` / `BRIDGE-SMITH`）：為 `window.__roSmithBridge.refine` 新增可選第二參數 `{ batch: true }`，並新增 `commitBatch()` 方法。**不修改原版鐵匠 `WU`**。
- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-SMITH` / `openSmithModal`）：於 `skipAnim` 生效時改用 `{ batch: true }` 並在結束（或中斷）後呼叫 `bridge.commitBatch()`，同時停止逐行更新進度／戰報 DOM。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。

## 詳細規格設計

### 一、橋接層支援批量延遲存檔（`H21_SMITH_AND_ENCHANTER`）
1. **`window.__roSmithBridge.refine(uid, opts)`**：
   - 支援可選參數 `opts`（預設 `{}`）。
   - 當 `opts?.batch === true` 時：
     - **照常在記憶體中執行**：檢查礦石 `L.materials[C] > 0`、扣除礦石數量、`D_(E)` 判定成敗、失敗時清空卡片 `E.cards = E.cards.map(() => null)` 並從 `ch.inventory` 移除（`J5(ch, E.uid)`）——**但跳過本次的 `Yo(L)`、`io(ch)`、`tc(a)` 與 `H.ui(...)`**。
   - 當 `opts?.batch` 為假（單次精煉或正常動畫模式）時：維持原本行為不變。
2. **新增 `window.__roSmithBridge.commitBatch(okAny)`**：
   - 統一執行 1 次帳號存檔 `Yo(Pt())`、1 次角色存檔 `io(st(a))`、1 次大廳刷新 `tc(a)`，並依 `okAny`（是否有任一成功或預設音效）播放 1 次精煉結果音效。

### 二、`toolbox.js`「跳過動畫」真正秒算優化（`openSmithModal`）
1. **即時切換批量模式**：
   - 正常動畫播放時呼叫 `bridge.refine(it.uid)`（每下即時存檔＋播音效＋閃光＋戰報）。
   - 一旦使用者按下「**⏩ 跳過動畫**」（`skipAnim = true`）：
     - 立即切換為呼叫 `bridge.refine(it.uid, { batch: true })`（純記憶體極速計算）。
     - **停止在迴圈內更新 DOM**：跳過每次 `stEl.textContent`、`fillEl.style.width`、`flashDet` 與 `appendLog`（不觸發逐下 Reflow），可僅於每 20 件微讓出一次事件迴圈或直接更新一次摘要文字（如 `⚡ 正在快速結算剩餘裝備…`）。
2. **結算統一提交**：
   - 迴圈結束（包含正常跑完或中途按下「中斷」）後，若有執行過任何 `{ batch: true }` 精煉，呼叫 `bridge.commitBatch?.(okCnt > 0)` 統一存檔與刷新 1 次，並在戰報區補上一筆最終總結紀錄與顯示結果訊息。

## 驗收標準

- [ ] 正常動畫模式下，每敲一下仍保有音效、閃光與即時戰報。
- [ ] 100 件裝備批量精煉期間按下「⏩ 跳過動畫」，剩餘件數能在 **0.5 秒內** 完成計算並顯示最終統計結果（不再一下一下跳 `+1`）。
- [ ] 跳過動畫完成（或中途按中斷）後，礦石消耗、裝備精煉等級、爆裝移除皆有正確寫入 `localStorage` 且大廳顯示同步。
- [ ] 已執行 `node scripts/apply-patches.mjs`、`--check` 與 `--update-sw`，所有修改檔案通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-18 | 初版建立並標記為 `ready`（待實作對話執行） |
