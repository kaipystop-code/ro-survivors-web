---
id: PLG-017
module: plugin
version: 1.0
status: ready
created: 2026-12-28 21:50
updated: 2026-12-28 21:50
---

# PLG-017：一鍵賣裝新增 GS 範圍篩選（不改主檔）

## 1. 背景與問題（Why）
`PLG-015` 已為強化版衝裝／物品整理視窗加入 GS 範圍篩選，但工具箱「🧹 整理 › 一鍵賣裝」目前僅支援品質／階級、部位、未精煉與詞條關鍵字過濾，無法直接依 GS 區間篩選要賣出的裝備（例如只賣 GS ≤ 500 的低戰力裝備、自動保留高 GS 裝備）。

本規格**不修改主程式檔案（不動 `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`）**，僅於 `toolbox.js` 實作。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **「一鍵賣裝」UI 新增 GS 範圍輸入列**：
   - 在工具箱「🧹 整理 › 一鍵賣裝」區塊（緊鄰關鍵字列或未精煉勾選框旁）新增：
     - 標籤 `GS 範圍：`（`#ro-tb-sell-gs-lbl`，支援多語系 `tl("GS 範圍：", "GS Range:", "GS範囲:")`）
     - 兩個數字輸入框：`#ro-tb-sell-gs-min`（`placeholder="Min"`，`min="0"`）與 `#ro-tb-sell-gs-max`（`placeholder="Max"`，`min="0"`），留空代表不限。
2. **一鍵賣裝篩選邏輯（`#ro-tb-sell-btn.onclick`）**：
   - 讀取 `gsMin` 與 `gsMax`（若輸入框為空或非有效數字則為 `null`）。
   - 僅當 `gsMin !== null || gsMax !== null` 時，於迴圈內透過既有的 `smithRef?.getMeta?.(it)`（`window.__roSmithBridge.getMeta(it)`）取得 `gs = Number(mt?.gs) || 0`（若未填 GS 條件則跳過此計算，保持零額外效能開銷）。
   - 若 `gsMin !== null && gs < gsMin` 或 `gsMax !== null && gs > gsMax`，則跳過該裝備不納入賣出清單 `toSell`。
3. **確認視窗提示**：
   - 當有設定 `gsMin` 或 `gsMax` 時，於賣裝前的 `confirm(...)` 確認文案中一併顯示設定的 GS 範圍（例如 `GS: ${gsMin ?? 0} ~ ${gsMax ?? "∞"}`），方便玩家再次核對避免誤賣。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`；僅更新 `toolbox.js`（並同步 `sw.js` 版本號）。
2. 在「🧹 整理 › 一鍵賣裝」輸入 `Max = 500` 並點擊計算賣裝，確認僅命中 `GS ≤ 500` 的裝備，高於 `500` 的裝備皆被保留，且確認視窗有顯示 GS 範圍。
3. 兩格皆留空時，維持與原本完全一致的一鍵賣裝行為。
