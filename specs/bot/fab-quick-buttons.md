---
id: BOT-008
title: 浮動快捷按鈕組：獨立啟動／停止掛機鈕、暗幕鈕與垂直／橫向排列可選
version: 1.0
updated: 2026-12-17 20:22
status: ready
depends_on: []
related_features: [BOT-LOOP]
---

## 目標與需求背景

目前 `#ro-ap-root` 僅有單一設定按鈕 `#ro-ap-fab`，手機玩家若要直接啟動／停止掛機需長按 `0.45 秒`、若要開啟 OLED 省電暗幕則必須先點開設定面板再點「🌙 暗幕」，操作步驟偏多。  
同時，手機直立螢幕正下方中央為技能欄（約 `230px` 寬），左右角落水平空間有限；若快捷鈕預設橫向展開容易遮擋技能列，因此需要支援 **垂直疊放（預設不佔橫寬）與橫向展開可選**。

本規格目標：**純於 `autoplay.js` 實作（零修改主程式）**：
- 於浮動容器 `#ro-ap-root` 內新增兩顆獨立快捷按鈕：**「▶/⏹ 啟動／停止掛機」** 與 **「🌙 省電暗幕」**（皆可各自勾選顯示）。
- 提供 **「垂直／橫向排列」** 設定（`auto` 自動／`vertical` 垂直／`horizontal` 橫向，預設 `auto`：角落垂直疊放、中上橫向展開）。

## 既有功能對照與影響範圍

- **`BOT-LOOP`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - `defaultState` 與 `loadState()` 新增 `fabQuickToggle: true`、`fabQuickSaver: true`、`fabLayout: "auto"`。
  - 更新 `#ro-ap-root` CSS 與 DOM 結構，容納 3 顆按鈕並支援垂直／橫向、`icon-only` 迷你圓鈕與各角落對齊。
  - 於「⚙️ 設定」分頁「按鈕外觀與操作」區塊新增排列方向按鈕列與兩顆快捷鈕顯示開關（繁中 / EN / JA 三語系）。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：
  - 實作後執行 `node scripts/apply-patches.mjs --update-sw` 自動同步快取。
- 不修改 `main-B5fPZH1M.js`、`scripts/patches.json`、`toolbox.js`；與 `PLG-001`（`draft`）、`PLG-006`（`ready`）無衝突。

## 詳細規格設計

### 1. 狀態欄位（`autoplay.js`）

於 `defaultState` 與 `loadState()` 新增：
```js
fabQuickToggle: true, // 是否顯示獨立 ▶/⏹ 啟動/停止鈕
fabQuickSaver: true,  // 是否顯示獨立 🌙 暗幕鈕
fabLayout: "auto",    // "auto" | "vertical" | "horizontal"
```

### 2. DOM 與排版規則（`#ro-ap-root`）

1. **容器結構**：
   - `#ro-ap-root` 內依序放入：
     - `#ro-ap-fab`（原設定鈕：`🔁 自動重開` + 狀態徽章）
     - `#ro-ap-fab-toggle`（新快捷開關鈕：短按直接呼叫 `vibe(25); setEnabled(!state.enabled, true);`）
     - `#ro-ap-fab-saver`（新暗幕鈕：短按直接呼叫 `vibe(25); openSaver();`）
2. **排列方向解析**：
   - `const isVertical = state.fabLayout === "vertical" || (state.fabLayout === "auto" && state.fabPos !== "tc");`
   - **垂直疊放（`isVertical === true`）**：
     - 底部位置（`bl`、`br`、`br2`）：`flex-direction: column-reverse`（由上而下視覺為 `🌙 → ▶/⏹ → 🔁`，最常用按鈕順手在上方，且對齊左／右緣：`align-items: flex-start` for `bl`、`align-items: flex-end` for `br`/`br2`）。
     - 頂部位置（`tl`、`tr`、`tc`）：`flex-direction: column`（由上而下視覺為 `🔁 → ▶/⏹ → 🌙`，靠左 `flex-start`／靠右 `flex-end`／置中 `center`）。
   - **橫向並排（`isVertical === false`）**：
     - 靠左／置中（`bl`、`tl`、`tc`）：`flex-direction: row`（`🔁  ▶/⏹  🌙`）。
     - 靠右（`br`、`br2`、`tr`）：`flex-direction: row-reverse`（保持設定鈕貼緊螢幕右緣，向左依序展開 `🌙  ▶/⏹  🔁`）。
   - 按鈕間距 `gap: 6px;`；迷你圓鈕模式（`state.fabIconOnly`）下，三顆皆套用 `34×34px` 圓鈕樣式（`🌙`、`▶/⏹`、`🔁`），垂直疊放時總寬度僅 `34px`，完全不侵佔手機直立底部中央技能欄。

### 3. 快捷開關鈕與暗幕鈕狀態呈現

1. **`#ro-ap-fab-toggle`**：
   - `state.fabQuickToggle` 為 `false` 時隱藏（`display: none`）。
   - **文字模式**（`!state.fabIconOnly`）：
     - 關閉中：`▶ 啟動`（或 EN `▶ Start` / JA `▶ 開始`）
     - 啟動中：亮綠發光邊框（`.ap-on`），顯示 `⏹ 停止 #N`（倒數時顯示 `⏹ 3s`）
   - **迷你圓鈕模式**（`state.fabIconOnly`）：
     - 關閉中顯示 `▶`，啟動中亮綠框並顯示 `⏹`（可附小綠點或背景綠框標示）。
2. **`#ro-ap-fab-saver`**：
   - `state.fabQuickSaver` 為 `false` 時隱藏（`display: none`）。
   - 文字模式顯示 `🌙 暗幕`（EN `🌙 Saver` / JA `🌙 暗幕`）；迷你圓鈕模式顯示 `🌙`。

### 4. 「⚙️ 設定」分頁新增控制項（繁中 / EN / JA）

於「按鈕外觀與操作」（`ro-ap-sec-ui`）內新增：
- **排列方向（`#ro-ap-layout-grid`）**：`自動（角落垂直）` / `垂直` / `橫向`
- **勾選框**：
  - `ro-ap-quick-toggle-chk`：**「顯示獨立啟動／停止鈕（▶/⏹）」（點一下直接開／關掛機）**
  - `ro-ap-quick-saver-chk`：**「顯示獨立暗幕鈕（🌙）」（點一下直接開啟省電暗幕）**

## 驗收標準

- [ ] `#ro-ap-root` 支援顯示獨立 `#ro-ap-fab-toggle`（點擊立即開／關循環並同步徽章與 Toast）與 `#ro-ap-fab-saver`（點擊立即開啟 OLED 暗幕並連動 `BOT-007` 自動靜音）。
- [ ] `fabLayout` 預設 `"auto"` 時，在角落（`bl / br / br2 / tl / tr`）垂直疊放，總寬度不超過單顆按鈕（迷你模式下為 `34px`），不遮擋直立手機中央技能欄；切到 `"horizontal"` 時可橫向展開、`"vertical"` 時強制垂直疊放。
- [ ] 可在「⚙️ 設定」分頁分別隱藏或顯示 `▶/⏹` 與 `🌙` 鈕，且設定重整後正常保留；原本長按 `#ro-ap-fab` `0.45s` 快切功能維持正常。
- [ ] 不更動 `main-B5fPZH1M.js` 與 `scripts/patches.json`；已執行 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-17 | 初版建立（`ready`）：新增浮動獨立啟動／停止鈕、暗幕鈕與垂直／橫向排列可選功能 |
