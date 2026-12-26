---
id: PLG-016
module: plugin
version: 1.0
status: ready
created: 2026-12-26 15:40
updated: 2026-12-26 15:40
---

# PLG-016：戰鬥中無限重抽／無限強化放逐與開場強塞自訂寶箱欄位組合（不改主檔）

## 1. 背景與問題（Why）
1. 戰鬥升級與開寶箱時，重抽（`reroll`、`reroll_card`）、強化放逐（`banish_up`）、放逐（`banish`）、專注（`focus`）次數受限於帳號天賦點數上限，測試流派或刷理想詞條時容易次數用盡。
2. 戰鬥中的 5 個寶箱道具欄位（`potion` 藥水、`elixir` 靈藥、`blessing` 祝福、`dish` 料理、`deity` 神器）需要開寶箱隨機抽取，玩家希望能直接在工具箱預先指定 5 格組合，一進場就自動塞滿生效。

本規格**不修改主程式檔案（不動 `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`）**，完全透過既有 `H20_TICK_AND_SPEED`（`tickStats(game)`）掛鉤於 `toolbox.js` 實作。

---

## 2. 規格與實作目標（What）

### 2.1 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **狀態欄位與預設值（`defaultState` + `loadState`）**：
   - `infiniteReroll: false`：無限重抽（含整組重抽 `reroll` 與單張重抽 `reroll_card`）。
   - `infiniteBanish: false`：無限強化放逐／放逐／專注（含 `banish_up`、`banish`、`focus`）。
   - `chestPresetEnabled: false`：開場自動強塞自訂寶箱組合開關。
   - `chestPresetQuality: 4`：強塞道具的品質（`0` 普通 ～ `4` 傳說，預設 `4` 傳說）。
   - `chestPresetSlots: { potion: "", elixir: "", blessing: "", dish: "", deity: "" }`：5 格各自選定的道具 ID（空字串代表該格不塞）。
   - `chestPresetStacks: 1`（選填，預設 `1` 層，或可自訂 `1`～`10` 層強化次數）。
2. **工具箱 UI（「⚡ 戰鬥」分頁）**：
   - 新增兩個獨立勾選框：
     - `♾️ 戰鬥中無限重抽（整組／單張）`
     - `♾️ 戰鬥中無限強化放逐／放逐／專注`
   - 新增「🎁 開場強塞寶箱欄位組合」設定區：
     - 總開關勾選框 + 品質選單（普通／優良／稀有／史詩／傳說）+ 層數（`1`～`10`）。
     - 5 個下拉選單對應 `potion`（藥水）、`elixir`（靈藥）、`blessing`（祝福）、`dish`（料理）、`deity`（神器）：選項可動態從 `game.runItems`／道具池讀取或內建完整 2.10.0+ `xs` 道具清單（含中文名稱與不指定空白選項）。
3. **戰鬥內即時套用（`tickStats(game)`）**：
   - **無限重抽／放逐**：
     - 若 `state.infiniteReroll` 為 `true` 且 `game.perksLeft`／`game.perksMax` 存在：
       - `game.perksMax.reroll = Math.max(game.perksMax.reroll || 0, 1);`
       - `game.perksMax.reroll_card = Math.max(game.perksMax.reroll_card || 0, 1);`
       - `game.perksLeft.reroll = 999;`
       - `game.perksLeft.reroll_card = 999;`
     - 若 `state.infiniteBanish` 為 `true` 且 `game.perksLeft`／`game.perksMax` 存在：
       - `game.perksMax.banish_up = Math.max(game.perksMax.banish_up || 0, 1);`
       - `game.perksMax.banish = Math.max(game.perksMax.banish || 0, 1);`
       - `game.perksMax.focus = Math.max(game.perksMax.focus || 0, 1);`
       - `game.perksLeft.banish_up = 999;`
       - `game.perksLeft.banish = 999;`
       - `game.perksLeft.focus = 999;`
   - **開場強塞寶箱欄位**：
     - 若 `state.chestPresetEnabled` 為 `true`、尚未注入（`!game._tbChestPresetDone`）、且 `game.runItems?.choose` 存在：
       - 標記 `game._tbChestPresetDone = true;`。
       - 逐一檢查 5 個槽位 `["potion", "elixir", "blessing", "dish", "deity"]`：若 `itemId` 非空且該槽位目前尚未裝備（`!game.runItems.slots?.has(slot)`），依設定品質與層數構造選擇物件（可參考 `game.runItems.constructor.rollLeveled` 或以指定 `item`／`quality` 計算對應 `value`）呼叫 `game.runItems.choose({ slot, item: itemId, quality, value })` 重複 `stacks` 次。
       - 最後呼叫 `game.recomputeStats?.()` 使屬性立即生效，若開局前已建立 HUD 則自然反映在左下角寶箱欄。

---

## 3. 驗證清單（Acceptance Criteria）
1. 確認 **未修改** `main-B5fPZH1M.js`、`soul_linker-JI7_ZzFw.js` 與 `scripts/patches.json`；僅更新 `toolbox.js`（並同步 `sw.js` 版本號）。
2. 勾選「無限重抽」與「無限強化放逐」進入戰鬥，升級與開寶箱時可無限次點擊 `Reroll deck`、`Reroll card`、`Banish +`、`Banish`、`Focus` 且次數維持 `999`。
3. 設定 5 格寶箱組合並勾選「開場強塞寶箱欄位組合」後進入戰鬥，一開場即自動出現在寶箱欄且角色屬性立即生效；未勾選時維持原版隨機機制。
