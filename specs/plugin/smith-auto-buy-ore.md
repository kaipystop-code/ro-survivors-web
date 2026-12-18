---
id: PLG-011
module: plugin
version: 1.0
status: ready
created: 2026-12-18 14:38
updated: 2026-12-18 14:38
---

# PLG-011：強化版衝裝視窗支援缺礦自動補買與快捷大量購礦

## 1. 背景與問題（Why）
原版卡普拉商店（`#shop-buy`）在 [main-B5fPZH1M.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js) 中將 4 種精煉礦石（`UU`：`phracon` 15、`emveretarcon` 40、`elunium` 250、`oridecon` 350）的購買鈕寫死為 `×1` 與 `×10`，進行批量精煉（100 件以上）時得反覆切出視窗並狂點 `×10`，非常沒效率。

---

## 2. 規格與實作目標（What）

### 2.1 `scripts/patches.json`（`H21_SMITH_AND_ENCHANTER`）
在 `window.__roSmithBridge` 擴充以下介面，並保持與 `PLG-010` 記憶體批次工作區 `__batch` 完全相容：
1. **`getOreShopInfo()`**：
   - 讀取帳號 `L = Pt()`，回傳 `{ kafra: L.kafra ?? 0, ores: UU.map(id => ({ id, name: d(kt(id)), price: hb[id] ?? 0, count: L.materials?.[id] ?? 0 })) }`。
2. **`buyOre(oreId, count)`**：
   - 驗證 `oreId` 屬於 `UU`（或 `hb[oreId] > 0`）且 `count` 為正整數。
   - 讀取 `L = Pt()`，計算 `cost = hb[oreId] * count`。若 `(L.kafra ?? 0) < cost` 回傳 `{ ok: false, reason: "no_kafra", kafra: L.kafra ?? 0 }`。
   - 扣減 `L.kafra -= cost`，增加 `L.materials[oreId] = (L.materials[oreId] ?? 0) + count`，呼叫 `Yo(L)` 存檔與 `H.ui("ef_coin", .5)` 音效，回傳 `{ ok: true, kafra: L.kafra, count: L.materials[oreId] }`。
3. **擴充 `refine(uid, opts)` 支援 `opts.autoBuyOre`**：
   - 若 `!(L.materials?.[C] > 0)`：
     - 當 `opts?.autoBuyOre === true` 且 `hb[C] > 0` 時：
       - 若 `(L.kafra ?? 0) >= hb[C]`：直接扣減 `L.kafra -= hb[C]`（不增加再減 `materials`，等效直接以卡普拉點數買 1 顆現用）並繼續執行 `D_(E)` 精煉；**若同時為 `batch: true` 模式，該 `L.kafra` 扣減直接寫在 `__batch.L` 上，最後由 `commitBatch` 呼叫 `Yo(__batch.L)` 一次存檔**。
       - 若 `(L.kafra ?? 0) < hb[C]`：回傳 `{ ok: false, reason: "no_ore" }`（或 `"no_kafra"`，讓批量迴圈能中止該礦石後續嘗試）。
     - 若未開啟 `autoBuyOre`：維持原行為回傳 `{ ok: false, reason: "no_ore" }`。

### 2.2 `ro-survivors-frontend-2026-12-02/toolbox.js`（`openSmithModal`）
1. **狀態記憶**：
   - 在 `DEFAULT_STATE` 新增 `smithAutoBuyOre: false`（預設關閉，避免未經確認扣減卡普拉點數）。
2. **「缺礦自動用卡普拉點數補買」勾選開關**：
   - 在批量精煉列（`batchRow`）或右側單件精煉區附近提供勾選框（如 `☑ 缺礦自動用卡普拉點數補買`），同步讀寫 `state.smithAutoBuyOre`。
   - 單件連衝與批量精煉呼叫 `bridge.refine(uid, { batch: ..., autoBuyOre: Boolean(state.smithAutoBuyOre) })` 時帶入此旗標。
   - 若 `state.smithAutoBuyOre` 為 `true` 且點擊批量精煉確認視窗，確認文字中應附上提示（例如「已開啟缺礦自動扣卡普拉點數補買」）。
   - 注意：`noOreIds` 快取在 `autoBuyOre` 導致卡普拉點數不足時才加入略過，或於該次失敗後顯示「礦石與卡普拉點數均不足」。
3. **視窗內快捷補礦列**：
   - 在強化版衝裝視窗內（例如篩選區下方或可折疊列）顯示目前 **卡普拉點數** 與 4 種礦石庫存，並提供每種礦石的 **`+100`** 與 **`+1000`** 快捷購買按鈕（點數不足時按鈕自動 `disabled`）。
   - 點擊購買後立即更新礦石數量與卡普拉點數顯示並刷新 `dirtyCache`。

---

## 3. 驗證清單（Acceptance Criteria）
1. 重新執行 `node scripts/apply-patches.mjs` 並同步 `sw.js`／版本號（例如 `v1.41`）。
2. 在強化版衝裝視窗內點擊某礦石 **`+100`**／**`+1000`**，確認卡普拉點數正確扣除、礦石庫存正確增加且重整頁面後保留。
3. 將某種礦石用光至 `0`，勾選「缺礦自動用卡普拉點數補買」後執行單件連衝與批量精煉（包含開啟「跳過動畫」的 `batch` 模式），確認可無縫繼續精煉、卡普拉點數正確扣除、且重整頁面後裝備與點數皆正確存檔。
4. 未勾選「缺礦自動用卡普拉點數補買」時，缺礦應維持原本行為立即停止／略過，不會扣卡普拉點數。
