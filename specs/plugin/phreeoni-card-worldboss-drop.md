---
id: PLG-018
module: plugin
version: 1.0
status: ready
created: 2026-12-30 06:12
updated: 2026-12-30 06:12
---

# PLG-018：世界王皮里恩卡片（4121）外掛補掉／機率提升（比照蟻后卡，不改主檔）

## 1. 背景與問題（Why）
在 2.14.0+ 更新中，皮里恩（Phreeoni，`stageId = "sograt_desert"`）已接替成為「副本王（`dungeon` 模式）」的世界王，其專屬卡片（`4121`，武器卡 `+10% 傷害`、`+5 DEX`）與蟻后卡（`4146`）同樣無法從一般擊殺或鑽地獲得，僅能從世界王最後一擊獎勵以 10% 機率開出（[standalone-world-boss-protocol.js#L18-L21](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/standalone-world-boss-protocol.js#L18-L21)、[#L71](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/standalone-world-boss-protocol.js#L71)）。

此外，目前 `PLG-014` 在 `onRunEnd(info)` 中僅判斷 `info.isWorldBoss === true`，未依 `info.stageId` 區分蟻后（`ant_nest`）與皮里恩（`sograt_desert`）。

本規格**不修改主程式檔案（不動 `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`）**，僅於 `toolbox.js` 實作。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **狀態欄位與預設值（`defaultState` + `loadState`）**：
   - 新增 `phreeoniCardRate: 0`（合法值 `[0, 0.25, 0.5, 1]`，預設 `0` 原版）。
2. **工具箱 UI 設定（「⚡ 戰鬥」分頁）**：
   - 緊鄰 `ro-tb-maya-grid` 下方新增 **「世界王皮里恩卡 (4121) 補掉機率：」** 按鈕列（`#ro-tb-phreeoni-lbl` 與 `#ro-tb-phreeoni-grid`），選項與互動方式比照蟻后卡：`原版`（`0`）、`25%`、`50%`、`100%`，支援多語系 `tl(...)`、`saveState()` 與 `refreshUI()` 按鈕高亮。
3. **依地圖區分結算補掉目標（`window.__roToolbox.onRunEnd(info)`）**：
   - 僅當 `info && info.win === true && !info.abandoned && (info.isWorldBoss === true || info.stageId === "sograt_desert")` 時觸發：
     - **若 `info.stageId === "sograt_desert"`（皮里恩地圖）**：
       - 讀取 `rate = Number(state.phreeoniCardRate) || 0`，目標卡為 `4121`。
     - **否則（蟻后地圖 `ant_nest`／多人共戰）**：
       - 讀取 `rate = Number(state.mayaCardRate) || 0`，目標卡為 `4146`。
   - 若 `rate > 0` 且本場原版結算 `info.cardItems` 尚未包含該目標卡 ID：
     - 當 `rate >= 1 || Math.random() < rate` 時，透過既有的 `readAccount()`／`writeAccount(doc)` 將 `doc.cards[String(targetCardId)]` 加 `1` 寫入帳號卡片庫。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`；僅更新 `toolbox.js`（並同步 `sw.js` 版本號）。
2. 將「世界王皮里恩卡 (4121) 補掉機率」設為 `100%`（蟻后卡設為 `原版`）並打贏副本王皮里恩（`sograt_desert`），確認卡片倉庫 `4121` 數量 `+1`（且不會誤發 `4146` 蟻后卡）。
3. 打贏多人共戰蟻后（`ant_nest`）時，維持依 `mayaCardRate` 判定 `4146` 蟻后卡，不會誤發 `4121` 皮里恩卡。
4. 設為 `原版`（`0`）或中途放棄／戰敗時，皆不額外補發。
