---
id: PLG-005
title: 強化版衝裝視窗支援單件連衝與多件批量精煉（+4 至 +10 自選）
version: 1.0
updated: 2026-12-16 06:02
status: ready
depends_on: [PLG-003, PLG-004]
related_features: [PLG-SMITH, BRIDGE-SMITH, INFRA-SW]
---

## 目標與需求背景

目前強化版衝裝視窗（`openSmithModal`）每次只能手動點一下「精煉」升 `+1`。當玩家拿到新裝備要衝到 `+4` 安全上限，或囤積大量同階傳說底材想統一衝到 `+4 ~ +10` 測試存活率時，逐件連點非常繁瑣。本規格為 `openSmithModal` 新增「單件連衝（模式 A）」與「多件批量精煉（模式 B）」。

## 既有功能對照與影響範圍

- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-SMITH` / `openSmithModal`）：純前端 UI 與迴圈呼叫既有的 `window.__roSmithBridge.refine(uid)`，**不修改主程式 `main-B5fPZH1M.js` 與原版鐵匠 `WU`**。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。

## 詳細規格設計

### 一、模式 A：單件連衝（右側詳情區）
1. 在右側詳情區的單次「精煉」按鈕旁，新增目標等級下拉選單（`+4` ～ `+10`，受限於 `maxRefine` 且僅顯示大於目前精煉等級的選項）與「**連衝至目標**」按鈕（或直接提供「衝到 +4」快捷鈕＋「連衝至 +N」）。
2. 點擊「連衝至目標」：
   - 若目標等級 **`> safeRefine`（即 `> +4`）**，必須先跳出 `confirm` 確認爆裝風險（提示失敗將連同卡片／寶石一起損毀）。
   - 依序同步呼叫 `bridge.refine(it.uid)`，直到：
     - 達到目標等級（`newRefine >= targetLv`）
     - 精煉失敗爆裝（`res.broken`）
     - 礦石不足或無法繼續（`!res.ok`）
   - 結束後統一標記 `dirtyCache = true` 並呼叫 `renderAll()`，在訊息列顯示最終結果（例如「✅ 已連衝至 +7」、「💥 於衝 +6 時爆裝損毀」或「已衝至 +3，礦石不足停止」）。

### 二、模式 B：多件批量精煉（針對左側目前篩選清單）
1. 在左側篩選區或工具列新增「**批量精煉**」控制列：目標等級選單（`+4` ～ `+10`）＋「**批量衝篩選結果**」按鈕。
2. **安全保護過濾（必備）**：
   - 只挑選「目前左側篩選條件命中」、「可精煉（`meta.refinable`）」且「目前精煉 `< targetLv`」的裝備。
   - 若 **`targetLv > safeRefine`（即 `> +4`，有爆裝風險）**：
     - **強制跳過「裝備中（`meta.equipped`）」**
     - **強制跳過「上鎖保護（`it.safe`）」**
     - **強制跳過「已插卡片或寶石（`it.cards?.some(Boolean) || it.jewels?.some(Boolean)`）」**
     *(避免一鍵批量把身上正穿的裝備或帶卡神裝衝爆。)*
3. **執行前確認與結算報告**：
   - 若符合條件件數為 `0`，提示無符合條件的裝備。
   - 跳出 `confirm` 顯示「本次將對 **X 件**裝備批量衝至 **+targetLv**（若 `> +4` 加註爆裝風險與已自動排除穿戴中／上鎖／插卡裝），確定要執行嗎？」。
   - 確認後逐件連衝至 `targetLv`／爆裝／缺礦（若某種礦石用完，僅跳過需要該礦石的剩餘裝備或立即中止並累計缺礦數），最後統一 `dirtyCache = true; renderAll()` 並顯示總結訊息（`達標 X 件 / 爆裝 Y 件 / 缺礦略過 Z 件`）。

## 驗收標準

- [ ] 單件連衝支援 `+4` ～ `+10` 自選；`<= +4` 可直接連衝，`> +4` 會跳出爆裝風險 `confirm` 確認。
- [ ] 多件批量精煉支援 `+4` ～ `+10` 自選；當目標 `> +4` 時會強制排除穿戴中、上鎖、插卡與插寶石裝備，執行前有確認框且執行後顯示達標／爆裝／缺礦統計。
- [ ] 全程僅修改 `toolbox.js`（及 `sw.js` / `specs/`），不更動 `main-B5fPZH1M.js` 與原版鐵匠 `WU`。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 更新 `sw.js`，且 `toolbox.js` 通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立並標記為 `ready`（待實作對話執行） |
