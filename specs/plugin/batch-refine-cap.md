---
id: PLG-008
title: 批量精煉支援自訂件數上限（預設 100 件）與隨機抽樣執行
version: 1.0
updated: 2026-12-18 13:17
status: ready
depends_on: [PLG-005, PLG-006]
related_features: [PLG-SMITH, INFRA-SW]
---

## 目標與需求背景

當強化版衝裝視窗（`openSmithModal`）篩選出數百甚至上千件裝備進行「多件批量精煉」時，由於每次精煉都會觸發存檔與畫面更新，容易造成瀏覽器嚴重 LAG 甚至當機。需新增可由玩家自行輸入的「批量精煉件數上限（預設 100 件）」，且當符合裝備超過上限時改為從篩選結果中隨機抽取執行。

## 既有功能對照與影響範圍

- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-SMITH` / `openSmithModal`）：僅修改工具箱 UI 控制項、抽樣邏輯與戰報渲染上限，**不修改主程式 `main-B5fPZH1M.js` 與原版鐵匠 `WU`**。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。

## 詳細規格設計

### 一、自訂批量精煉件數上限（預設 `100`）
1. 在 `toolbox.js` 的 `defaultState` / `loadState` 新增設定欄位：`batchRefineLimit: 100`（正整數，`>= 1`）。
2. 在 `openSmithModal` 的「多件批量精煉」控制列中，於目標等級選單與「批量衝篩選結果」按鈕旁新增數字輸入框（`<input type="number" min="1" step="1">`）：
   - 預設顯示 `100`。
   - 玩家可直接手動鍵入任意正整數上限（例如 `20`、`50`、`100`、`200`），變更後同步存入 `state.batchRefineLimit`。

### 二、隨機抽樣執行與確認提示
1. 收集目前左側篩選命中、可精煉、未達 `targetLv` 且通過安全保護（目標 `> +4` 時排除穿戴中／上鎖／插卡／插寶石）的裝備清單，設總件數為 `M`。
2. 讀取輸入框上限值 `N = Math.max(1, Math.floor(Number(inputVal) || 100))`：
   - 若 `M > N`：以 **Fisher-Yates 洗牌演算法** 對這 `M` 件做隨機洗牌，取出前 **`N` 件** 作為本次執行目標（避免每次都只衝清單最前面那幾件）。
   - 若 `M <= N`：直接執行全部 `M` 件。
3. 執行前 `confirm` 確認框清楚標示：「目前篩選符合共 **M** 件，本次將**隨機抽取 min(M, N) 件**批量精煉至 **+targetLv**…確定要執行嗎？」（若 `M <= N` 則顯示共 `M` 件）。

### 三、額外防卡頓細節
1. 批量精煉即時戰報區限制最多保留最近 `50` 筆 DOM 紀錄（超過自動移除最舊節點），避免大量精煉時 DOM 節點暴增拖慢頁面。
2. 若玩家在批量期間點擊「⏩ 跳過動畫」，改採每執行 `20` 次精煉微讓出一次事件迴圈（`await new Promise(r => setTimeout(r, 0))`），防止瀏覽器主執行緒完全鎖死。

## 驗收標準

- [ ] 批量精煉控制列提供可自行輸入的件數上限輸入框，預設值為 `100` 且能記憶儲存。
- [ ] 當篩選符合件數大於自訂上限時，會從篩選結果中**隨機抽取**該上限件數執行批量精煉，且確認框會明確提示實際抽取數量。
- [ ] 戰報區與跳過動畫過程流暢不卡死瀏覽器。
- [ ] 全程僅修改 `toolbox.js`（及 `sw.js` / `specs/`），已執行 `node scripts/apply-patches.mjs --update-sw` 並通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-18 | 初版建立並標記為 `ready`（待實作對話執行） |
