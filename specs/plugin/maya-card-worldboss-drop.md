---
id: PLG-014
module: plugin
version: 1.0
status: ready
created: 2026-12-23 12:15
updated: 2026-12-23 12:15
---

# PLG-014：世界王蟻后卡片（4146）外掛補掉／機率提升（不改主檔）

## 1. 背景與問題（Why）
在單機版主程式中，蟻后卡片（`MAYA_CARD = 4146`）不會由一般小怪或鑽洞掉落，僅能透過打贏世界王「蟻后（Ant Nest）」的尾刀獎勵 `worldBossLastHitItem()`（[standalone-world-boss-protocol.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/standalone-world-boss-protocol.js#L38-L42)）以 **10% 機率** 獲得。

本規格要求**不修改主程式檔案（不動 `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`）**，完全透過既有 `H28_RUN_END` 掛鉤於 `autoplay.js`／`toolbox.js` 實作世界王勝利時的外掛補掉與機率調整。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/autoplay.js`
1. **轉發 `onRunEnd(info)` 至工具箱**：
   - 在 `window.__roAutoplay.onRunEnd(info)` 結尾呼叫 `window.__roToolbox?.onRunEnd?.(info);`（不影響既有掛機統計、自動重開與戰利品置頂流程）。

### 2.2 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **狀態欄位與預設值**：
   - 在 `defaultState` 新增 `mayaCardRate: 0`（代表「原版 10%，不額外補掉」；可選值：`0` 原版、`0.25` 25%、`0.5` 50%、`1` 100% 必掉）。
   - 於 `loadState()` 驗證合法值 `[0, 0.25, 0.5, 1]`。
2. **工具箱 UI 設定**：
   - 在「線上版機制還原」或「掉落／世界王」區塊新增 **「世界王蟻后卡（4146）補掉機率」** 按鈕列（`原版`、`25%`、`50%`、`100%`），點擊後更新 `state.mayaCardRate`、呼叫 `saveState()` 並刷新按鈕高亮。
3. **勝利結算補掉邏輯（`window.__roToolbox.onRunEnd(info)`）**：
   - 僅當 `state.mayaCardRate > 0` 且 `info?.isWorldBoss === true && info?.win === true && !info?.abandoned` 時觸發：
     - 檢查原版結算是否已抽中 `4146`（`Array.isArray(info.cardItems) && info.cardItems.some(c => Number(c?.id) === 4146)`）；若已中則不再重複補發，避免單場拿兩張。
     - 若原版未抽中，依設定機率擲骰：
       - 若 `state.mayaCardRate === 1`：直接補發；
       - 否則換算等效補發機率或直接以 `Math.random() < state.mayaCardRate` 判定（建議直接判定 `Math.random() < state.mayaCardRate` 簡單直覺）。
     - 判定成功時，透過既有的 `readAccount()`／`writeAccount(doc)`（已支援 2.5.0 IndexedDB 存檔架構）將 `doc.cards["4146"] = (Number(doc.cards["4146"]) || 0) + 1` 寫入帳號卡片庫。
     - 若玩家在工具箱或畫面上有提示區域，可顯示簡易提示（如 console log 或浮動小提示 `🃏 已補發蟻后卡片 ×1`）。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`；僅更新 `autoplay.js`、`toolbox.js`（及 `sw.js` 版本號）。
2. 將「世界王蟻后卡補掉機率」設為 `100%` 後挑戰並打贏世界王「蟻后（Ant Nest）」，確認卡片倉庫與圖鑑中 `4146` 蟻后卡片數量確實 `+1`，且重整頁面（F5）後依然保留。
3. 設為 `原版`（`0`）時，不會觸發任何額外補發。
4. 中途放棄（`abandoned: true`）或戰敗（`win: false`）時，不會補發蟻后卡片。
