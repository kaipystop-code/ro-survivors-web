---
id: BOT-006
title: 自訂戰利品置頂與 OLED 暗屏揭露，並整合「1 場」上限取代單次測試鈕
version: 1.0
updated: 2026-12-16 14:28
status: ready
depends_on: []
related_features: [BOT-LOG, BOT-LOOP]
---

## 目標與需求背景

1. **戰利品明細與暗屏過於雜亂**：進入 T4 版本後，T1～T3 神器與各階傳說裝備大量出現，但目前 `autoplay.js` 的 `getLootRank()` 與 `updateSaver()` 寫死為「MVP 卡 → Mini 卡 → 所有神器 → 其他」，無法自訂只想盯著的分類（例如只看 **MVP 卡 + 神器 T4** 或 **傳說 T4**），導致戰績區與 OLED 暗屏仍顯雜亂。
2. **「🧪 單次測試」與「目標場次 = 1 場」重複且會污染設定**：目前 `runsGrid` 僅提供 `[0, 10, 30, 50, 100]`，按下「🧪 單次測試」會寫入 `state.maxRuns = 1` 卻無對應按鈕亮燈，導致測完後切回自動循環時仍停留在 1 場即止；在 `BOT-005 v1.1` 移除強制 `popupPick` 後，兩者語意已完全相同。

本規格目標：**純於 `autoplay.js` 實作（零修改主程式）**：
- 將「戰利品置頂與暗屏稀有揭露」改為可自訂複選，並補上「只顯示置頂項目」過濾開關與裝備 `[T1~T4]` 標記。
- 於「目標場次上限」加入 `1` 場選項，並移除置頂快捷列重複的「🧪 單次測試」按鈕。

## 既有功能對照與影響範圍

- **`BOT-LOG`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - 新增 `lootPins` 複選物件與 `lootPinnedOnly` 布林開關，存於既有 `STORAGE_KEY`。
  - 更新 `getLootRank()`、`formatLootTag()`、`getSortedLootItems()`、`renderLootLog()`、`updateSaver()`。
- **`BOT-LOOP`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - `loadState()` 與 `runsGrid` 擴充支援 `maxRuns: 1`（`[0, 1, 10, 30, 50, 100]`）。
  - 移除 `#ro-ap-single-test` 按鈕 DOM、事件綁定與相關 i18n 文案。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：
  - 實作後執行 `node scripts/apply-patches.mjs --update-sw` 自動更新快取。
- 不修改 `main-B5fPZH1M.js`、`scripts/patches.json`、`toolbox.js`；與 `PLG-001`（`draft`）、`BOT-005`（`ready`）、`PLG-005`（`ready`）無衝突。

## 詳細規格設計

### 1. 自訂戰利品置頂與 OLED 暗屏揭露（`autoplay.js` → 「紀錄」分頁）

1. **狀態欄位**（`defaultState` 與 `loadState()`）：
   ```js
   lootPins: {
     mvp: true,     // 👑 MVP 卡片
     mini: true,    // 🔶 Mini 卡片
     card: false,   // 🃏 一般卡片
     egg: false,    // 🥚 寵物蛋
     r4: true,      // ✨ 神器 T4 (q >= 5 && tier >= 4)
     r13: true,     // ✨ 神器 T1–T3 (q >= 5 && tier <= 3)
     l4: false,     // 🟧 傳說 T4 (q === 4 && tier >= 4)
     l13: false,    // 🟧 傳說 T1–T3 (q === 4 && tier <= 3)
   },
   lootPinnedOnly: false, // 僅顯示已勾選的置頂項目（隱藏其餘雜裝）
   ```
2. **分類與排序規則**：
   - 新增 `getLootCategoryKey(it)` 將每筆掉落對應到上述 8 類（其餘史詩以下裝備為 `"other"`）。
   - **是否置頂**：`isLootPinned(it)` 回傳 `Boolean(state.lootPins?.[getLootCategoryKey(it)])`。
   - **排序規則**（`getSortedLootItems()`）：
     1. **已勾選置頂者永遠排在未勾選者之前**（`isPinned: true` 在上、`false` 在下）。
     2. 同為置頂（或同為非置頂）時，依固定優先序：`mvp (0) > mini (1) > r4 (2) > r13 (3) > l4 (4) > l13 (5) > card (6) > egg (7) > other (8)`。
     3. 同分類內依 `q` 降冪 → `tier` 降冪 → `count` 降冪。
3. **視覺與標籤呈現**（`formatLootTag()`）：
   - 置頂且為 `mvp / mini / r4 / r13 / l4 / l13` 時給予亮色／強調外框。
   - **一般裝備（含傳說／史詩以下）補齊 `[T1]`～`[T4]` 階級顯示**，一眼辨識裝備階級。
4. **「只顯示置頂項目」過濾**：
   - 當 `state.lootPinnedOnly === true` 時，`renderLootLog()` 僅渲染 `isLootPinned(it)` 的項目（上方 `裝備 X · 卡片 Y · 蛋 Z` 統計數字仍計入全部掉落；若目前無符合項目顯示極簡提示）。
5. **OLED 省電暗幕連動**（`updateSaver()`）：
   - 暗幕下方的「稀有掉落揭露」改為 `getSortedLootItems().filter(isLootPinned)`，**完全跟隨玩家自訂的置頂勾選**（例：只勾 `MVP 卡` + `神器 T4` 時，暗幕就只顯示這兩類，不顯示 T1–T3 神器或 Mini 卡）。
6. **UI 排版**（於「📜 紀錄」分頁的掉落明細上方）：
   - 新增精簡複選按鈕列「置頂／暗屏顯示：」（8 顆小切換鈕，點按即時切換 `state.lootPins[k]` 並重繪明細與暗幕）＋ 1 個勾選框「只顯示置頂項目（隱藏其他雜裝）」（繁中 / EN / JA 三語）。

### 2. 場次上限補「1 場」並移除重複的「🧪 單次測試」（`autoplay.js`）

1. **`loadState()` 與 `runsGrid`**：
   - `maxRuns` 允許值改為 `[0, 1, 10, 30, 50, 100]`，面板「目標場次上限：」按鈕列補上 **`1場`**（`1` / `1回`）。
2. **移除 `#ro-ap-single-test`**：
   - 自置頂快捷列移除 `<button id="ro-ap-single-test">`（保留 `▶ 啟動`、`🔁 重開上一關`、`🌙 暗幕` 三顆主要按鈕，手機窄螢幕更不易誤觸）。
   - 移除 `#ro-ap-single-test` 的 `onclick` 綁定與 `setText("ro-ap-single-test", ...)`。

## 驗收標準

- [ ] 「📜 紀錄」分頁提供 8 類置頂複選鈕（`MVP卡 / Mini卡 / 一般卡 / 寵物蛋 / 神器T4 / 神器T1–T3 / 傳說T4 / 傳說T1–T3`）與「只顯示置頂項目」開關，重整後設定可正常保留。
- [ ] 取消勾選 `神器 T1–T3` 或勾選 `傳說 T4` 時，戰績明細置頂順序與 OLED 暗幕揭露區同步即時反映。
- [ ] 開啟「只顯示置頂項目」時，僅顯示符合置頂條件的掉落，上方總掉落統計維持正確。
- [ ] 一般裝備標籤正確顯示 `[T1]`～`[T4]`。
- [ ] 「目標場次上限」新增 `1 場` 按鈕且可正常選取與亮燈；置頂快捷列已移除 `🧪 單次測試` 按鈕（剩 3 顆主鈕）。
- [ ] 不更動 `main-B5fPZH1M.js` 與 `scripts/patches.json`；已執行 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立（`ready`）：新增 8 類自訂戰利品置頂／暗屏揭露與過濾開關，並於場次上限加入 `1 場` 取代重複的單次測試按鈕 |
