---
id: PLG-012
module: plugin
version: 1.1
status: done
created: 2026-12-19 22:43
updated: 2026-12-19 22:50
---

# PLG-012：節慶活動掉落倍率整合（洛陽寶珠／雪夜祭禮物勾選，x2–x100，不改主程式）

## 1. 背景與問題（Why）
上游 2.3.0 新增了薑餅城雪夜祭（`XMAS_STAGE`），其 3 種扭蛋禮物代幣（`ball index 3, 4, 5`）於單機結算時寫入帳號倉庫 `materials`（每撿 1 顆僅 `+1`）。目前 [toolbox.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/toolbox.js) 的「燈籠節寶珠掉落倍率（`fragMult`）」僅處理洛陽 `festivalBalls[0..2]`，尚未套用到雪夜祭的禮物 `3 / 4 / 5`。

依使用者需求，將原本獨立的洛陽倍率整合為統一「**活動掉落倍率**」（支援 `原版`、`x2`、`x4`、`x6`、`x8`、`x10`、`x100`），並改由勾選框分別決定是否套用至「洛陽燈籠節寶珠」與「薑餅城雪夜祭禮物」，**不修改主程式（不更動 `main-B5fPZH1M.js` 與 `scripts/patches.json`）**。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **狀態欄位與預設值**：
   - `fragMult: 1`（合法值：`[1, 2, 4, 6, 8, 10, 100]`，預設 `1` 原版）。
   - 新增 `fragEventLouyang: true` 與 `fragEventXmas: true`（預設皆勾選，向下相容舊版洛陽行為）。
2. **UI 設定區**：
   - 將原 `#ro-tb-frag-grid` 改為「**↳ 活動掉落倍率：**」，按鈕列為 `原版`、`x2`、`x4`、`x6`、`x8`、`x10`、`x100`。
   - 下方新增兩個勾選框：`☑ 洛陽燈籠節寶珠`（`#ro-tb-frag-louyang`）與 `☑ 薑餅城雪夜祭禮物`（`#ro-tb-frag-xmas`）。
3. **禮物撿取倍率入庫（`onBallPickup(ballIdx)`）**：
   - 定義雪夜祭禮物物品對照表（對應 [standalone-xmas.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/standalone-xmas.js) 的 `XMAS_BALLS`）：
     - `3` → `12355`（聖誕禮物 `Regalo de Navidad`）
     - `4` → `22685`（暴風騎士禮物 `Regalo de Stormy Knight`）
     - `5` → `7036`（卡崙之牙 `Colmillo de Garm`）
   - 當 `onBallPickup(ballIdx)` 收到 `idx` 為 `3`、`4` 或 `5` 時：
     - 取得 `const mult = state.xmasGiftMult || 1;`。
     - 若 `mult > 1` 且對應 `itemId` 存在：透過 `readAccount()` 與 `writeAccount(doc)` 將額外 `mult - 1` 顆寫入 `doc.materials[itemId] = Number(doc.materials[itemId] || 0) + (mult - 1)`。
     - （主程式結算時會再自行加上原本撿取的 `+1`，合計正好等於 `mult` 顆；因主程式 `io()` 結算採用 `{ ...Pt(), ... }` 重讀 `localStorage`，額外寫入的數量不會被覆蓋。）
   - `idx` 為 `0..2` 時維持既有洛陽 `state.festivalBalls[idx] += (state.fragMult || 1)` 行為不變。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` 與 `scripts/patches.json`；僅更新 `toolbox.js`（並同步 `sw.js` 快取雜湊／版本號，例如 `v1.42`）。
2. 在工具箱將「雪夜祭禮物掉落倍率」設為 `x10` 後進入薑餅城雪夜祭，打死 BOSS 並撿取禮物（聖誕禮物 / 暴風騎士禮物 / 卡崙之牙），結算後到聖誕老人（`Papá Noel`）處確認對應禮物數量確實增加 `10` 倍（每撿 1 顆總計 `+10`）。
3. 設回「原版（`x1`）」時，每撿 1 顆只增加 `+1`，不額外寫入。
4. 洛陽活動原有的 `festivalBalls[0..2]` 與 `fragMult` 功能正常不受影響。
