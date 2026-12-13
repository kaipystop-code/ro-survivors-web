---
id: PLG-001
title: 主程式橋接層收斂與效能優化（待合併至下次主程式修改）
version: 1.0
updated: 2026-12-13 01:07
status: draft
depends_on: []
related_features: ["BRIDGE-AUTOPLAY", "BRIDGE-TOOLBOX", "BRIDGE-SHOP", "BRIDGE-SMITH"]
---

## 目標與需求背景

目前 [main-B5fPZH1M.js](file:///home/antigravity/ro-survivors-github-page/ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js) 內的 4 個橋接介面（`__roToolbox`、`__roAutoplay`、`__roShopBridge`、`__roSmithBridge`）運作正常，但存在部分重複暴露與效能小瑕疵。  
本規格列為 `draft`，**不單獨動刀主程式**，待下次有新功能需要修改 `main-B5fPZH1M.js` 時一併評估與實施。

## 既有功能對照與影響範圍

- `BRIDGE-TOOLBOX` / `BRIDGE-AUTOPLAY`：`getLang`、`skillName` 重複暴露 2 次；`onMoonlightBell` 在同一處呼叫 2 次。
- `BRIDGE-TOOLBOX` / `BRIDGE-SHOP` / `BRIDGE-SMITH`：帳號讀寫（`Pt` / `Yo`）重複暴露 3 次。
- `BRIDGE-SMITH`：`getRefinableItems()` 迴圈內每次呼叫 `getMeta(it)` 都重跑一次 `st(a)`；且函式名稱與實際回傳「全部裝備（含不可精煉的飾品／頭飾）」有落差。
- 影響範圍：僅在有改動主程式橋接層時，同步調整對應的 `toolbox.js` / `autoplay.js` 呼叫端。

## 詳細規格設計

1. **`__roSmithBridge.getRefinableItems()` 效能優化（低風險優先）**
   - 在迴圈外先計算一次 `const ch = st(a)`，改為呼叫內部 `getMeta(it, ch)`，減少背包大量裝備開窗時的重複掃描。
2. **命名一致性整理（可選）**
   - 新增別名 `getGearList` 對應實際「全部非他角穿戴裝備」語意，保留 `getRefinableItems` 以維持相容。
3. **共用橋接層 `window.__roCore`（長期漸進收斂）**
   - 將共用的 `getLang`、`skillName`、`skillKind`、`getAccount`、`saveAccount`、`getSellPrice`、`getTier`、`isStarter`、`getEquippedUids` 統一收斂到 `window.__roCore`。
   - 新功能一律優先從 `window.__roCore` 取用，不再重複在個別橋接掛載。

## 驗收標準

- [ ] `getRefinableItems()` 開窗時 `st(a)` 僅執行 1 次，且功能與篩選結果不變。
- [ ] 若進行 `__roCore` 收斂，確認 `toolbox.js` 與 `autoplay.js` 所有呼叫端皆相容，無 `ReferenceError` / `TypeError`。
- [ ] 同步更新 `sw.js`（`PRECACHE` 與 `SHELL`）並通過 `node --check`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-13 | 初版建立，記錄橋接層重複與效能優化項目供下次改主程式時合併處理 |
