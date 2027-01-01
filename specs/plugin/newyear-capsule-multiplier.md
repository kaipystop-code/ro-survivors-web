---
id: PLG-019
module: plugin
version: 1.0
status: ready
created: 2027-01-01 11:19
updated: 2027-01-01 11:19
---

# PLG-019：天津跨年祭（2.17.1）扭蛋膠囊掉落倍率支援（不改主檔）

## 1. 背景與問題（Why）
上游 2.17.1 新增了「天津跨年祭（`newyear`／[extensions/new-year/index.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/extensions/new-year/index.js)）」，其 3 種扭蛋膠囊代幣（`ball index 6, 7, 8`）與雪夜祭相同，透過 `H13_BALL_PICKUP`（`onBallPickup`）並於結算時寫入帳號倉庫 `materials`（每次撿取固定 `+1`）。目前 [toolbox.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/toolbox.js) 的「活動掉落倍率（`fragMult`）」僅勾選了洛陽（`0–2`）與雪夜祭（`3–5`），尚未支援天津跨年祭（`6–8`）。

本規格**不修改主程式檔案（不動 `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`）**，僅於 `toolbox.js` 實作。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **狀態欄位與預設值（`defaultState` + `loadState`）**：
   - 新增 `fragEventNewYear: true`（預設勾選，與 `fragEventLouyang`、`fragEventXmas` 一致）。
2. **工具箱 UI 設定（「⚡ 戰鬥 › 活動掉落倍率」區塊）**：
   - 在現有「洛陽燈籠節寶珠（`#ro-tb-frag-louyang`）」與「薑餅城雪夜祭禮物（`#ro-tb-frag-xmas`）」旁新增第 3 個勾選框：
     - `#ro-tb-frag-newyear`＋`#ro-tb-frag-newyear-lbl`：中文「`天津跨年祭膠囊`」、英文「`Amatsu New Year Capsules`」、日文「`アマツ年越しカプセル`」。
   - 綁定 `onchange` 寫入 `state.fragEventNewYear`、`saveState()`，並於 `refreshUI()` 同步勾選狀態與語系文字。
3. **`onBallPickup(ballIdx)` 補寫天津跨年祭膠囊（`6 / 7 / 8`）**：
   - 定義對照表：`const newYearCapsuleIds = { 6: 14712, 7: 14408, 8: 22891 };`
     - `6` → `14712`（許願膠囊 `Cápsula de los deseos`）
     - `7` → `14408`（新年膠囊 `Cápsula de Año Nuevo`）
     - `8` → `22891`（封印膠囊 `Cápsula sellada`）
   - 當 `newYearCapsuleIds[idx]` 存在時：
     - `const mult = state.fragEventNewYear ? (state.fragMult || 1) : 1;`
     - 若 `mult > 1`，透過既有的 `readAccount()`／`writeAccount(doc)` 將額外 `mult - 1` 顆寫入 `doc.materials[itemId]`（主程式結算時會再加原本的 `+1`，合計正好等於 `mult` 顆）。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`；僅更新 `toolbox.js`（並同步 `sw.js` 版本號）。
2. 在工具箱勾選「天津跨年祭膠囊」並將活動掉落倍率設為 `x10`（或 `x100`），進入天津跨年祭擊敗小王／火鳥／元靈武士並撿取膠囊，結算後至神社巫女處確認對應膠囊數量確實依倍率增加。
3. 取消勾選「天津跨年祭膠囊」或倍率設回「原版」時，每撿 1 顆僅增加 `+1`。
4. 洛陽（`0–2`）與雪夜祭（`3–5`）原有倍率功能不受影響。
