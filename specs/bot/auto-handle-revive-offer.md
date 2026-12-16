---
id: BOT-005
title: 自動處理單人死亡「卡普拉復活詢問」畫面，並取消單次測試強制勾選「彈窗再自動選」
version: 1.1
updated: 2026-12-16 14:03
status: ready
depends_on: []
related_features: [BOT-LOOP, BOT-LOG]
---

## 目標與需求背景

上游 `1.5.1+` 新增事蹟記錄者「復活」強化（`perksLeft.revive > 0`）。當角色已解鎖此強化且在單人戰鬥中死亡時，主程式 `Pc(a, e)` 會在結算最前面執行：
```js
if (standaloneReviveOffer(a, e)) return;
```
並於 `#gameover` 畫面插入 `#btn-revive`（花費卡普拉點數原地復活）與 `#btn-restart`（文字改為「結束遊戲」，點擊後才將 `g.reviveDeclined = true` 並再次進入 `Pc(!1)` 執行真正結算與 `onRunEnd()`）。

因為 `Pc()` 提前 `return`、尚未呼叫 `window.__roAutoplay.onRunEnd()`，開啟自動掛機時只要角色陣亡就會**永久停在復活詢問畫面**，既不會繼續戰鬥也不會觸發結算重開。

本規格目標：**純於 `autoplay.js` 實作（零修改 `main-B5fPZH1M.js` 與 `scripts/patches.json`）**，提供 3 種可選策略自動處理復活詢問畫面，徹底消除卡死。

## 既有功能對照與影響範圍

- **`BOT-LOOP`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - 新增 `reviveMode` 設定（`"skip" | "revive" | "manual"`，預設 `"skip"`），存於既有 `STORAGE_KEY`（`ro-survivors.autoplay.v1`）。
  - 透過 `#gameover` DOM 偵測（`MutationObserver` 搭配輕量定時確認或 `onTick` 觸發）偵測 `#btn-revive` 出現並依設定自動處理。
  - 確保內部觸發 `#btn-restart.click()` 時不會誤觸手動返回取消倒數的 listener。
- **`BOT-LOG`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - 觸發自動復活或自動跳過復活時，更新 `session.lastStatus`（同步於 OLED 省電暗幕顯示）並可寫入一筆決策日誌。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：
  - 實作後執行 `node scripts/apply-patches.mjs --update-sw` 自動更新快取清單與版本號。
- 不修改 `main-B5fPZH1M.js`、`scripts/patches.json`、`toolbox.js`；與 `PLG-001`（`draft`）無衝突。

## 詳細規格設計

### 1. 設定項目與 UI（`autoplay.js` → 「循環」分頁）

- `defaultState` 與 `loadState()` 新增：
  ```js
  reviveMode: "skip", // "skip" | "revive" | "manual"
  ```
- 於「循環重開與停損規則」區塊新增單選按鈕列「死亡復活彈窗：」（含繁中 / EN / JA 三語系）：
  - `skip`：**跳過直接結算**（預設推薦，完全不消耗卡普拉點數）
  - `revive`：**自動卡普拉復活**（點數足夠就原地復活，不足則改點結束遊戲進入結算）
  - `manual`：**手動等待**（不自動點擊，停在畫面等玩家決定）

### 2. 自動偵測與執行邏輯

1. **偵測條件**：
   - `state.enabled === true` 且 `state.reviveMode !== "manual"`
   - `#gameover` 可見（`!el.classList.contains("hidden")`）
   - 存在 `#btn-revive` DOM 元素（即主程式 `standaloneReviveOffer` 正在詢問）
   - 若正在開啟掛機或工具箱設定面板（`isAnyOverlayBlocking()`），則暫緩執行，等面板關閉後再處理。
2. **觸發方式**：
   - 掛載 `MutationObserver` 監聽 `#gameover` 的 `class` 與子節點變動（`childList: true, subtree: true, attributes: true, attributeFilter: ["class"]`），並於 `reviveTimer` 延遲約 `800ms` 後再次驗證條件（避免畫面閃現或玩家剛手動點過），確保不重複點擊（以 `reviveHandlingBtn` WeakSet 或節點比對防重入）。
   - 若 `state.enabled` 在延遲期間被關閉、或面板被開啟，清除/暫緩計時器。
3. **依模式執行**：
   - **`reviveMode === "skip"`**：
     - 標記內部點擊旗標（避免誤觸 `#btn-restart` 的「手動返回」提示），呼叫 `btnRestart.click()`；主程式隨即清理 `#btn-revive`、設 `g.reviveDeclined = true` 並重進 `Pc(!1)` → 正常完成結算、自動賣裝與自動重開倒數。
     - 更新狀態文案：`⏭️ 跳過復活，進入結算`。
   - **`reviveMode === "revive"`**：
     - 若 `!btnRevive.disabled`：呼叫 `btnRevive.click()` 原地復活繼續戰鬥（受主程式 `perksLeft.revive` 單場 1 次上限天然保護，不會無限燒點數），並記錄決策日誌與狀態：`👼 已自動使用卡普拉復活`。
     - 若 `btnRevive.disabled`（卡普拉點數不足）：改呼叫 `btnRestart.click()` 進入正常結算重開，並更新狀態：`⚠️ 卡普拉點數不足，改直接結算`。
4. **OLED 省電暗幕顯示**：
   - `updateSaver()` 於偵測到 `#btn-revive` 且尚未完成處理時顯示目前復活動作狀態。

### 3. 取消「🧪 單次測試」強制勾選「彈窗再自動選」（`autoplay.js`）

- 於 `#ro-ap-single-test` 的 `onclick` 事件（約 L3578–L3584）：
  - **移除** `state.popupPick = true;`（保留使用者原本的 `popupPick` 勾選狀態不動）。
  - 維持 `state.maxRuns = 1;` 與 `setEnabled(true, false);`。
  - 更新提示 Toast 文案為：
    `tl("🧪 已啟動單次測試（1 場即停）", "🧪 Single test started (1 run)", "🧪 単発テスト開始（1回のみ）")`

## 驗收標準

- [ ] `autoplay.js` 新增 `reviveMode`（`skip` / `revive` / `manual`，預設 `skip`）且可正常儲存／讀取與三語系切換。
- [ ] 開啟循環且 `reviveMode === "skip"` 時，角色死亡彈出 `#btn-revive` 後約 `0.8s` 自動點擊 `#btn-restart`，順利進入結算、`onRunEnd()`、自動賣裝與重開倒數，不會卡死。
- [ ] `reviveMode === "revive"` 且 `#btn-revive` 可點時，自動點擊 `#btn-revive` 原地復活；若 `#btn-revive.disabled === true`（點數不足），自動點擊 `#btn-restart` 進入結算重開。
- [ ] `reviveMode === "manual"` 或開啟設定面板時，不自動點擊。
- [ ] 點擊「🧪 單次測試」僅設定 `maxRuns = 1` 與啟動循環，**不再**強制開啟 `state.popupPick`。
- [ ] 不更動 `main-B5fPZH1M.js` 與 `scripts/patches.json`；已執行 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立（`ready`）：新增 `reviveMode`（跳過結算 / 自動卡普拉復活 / 手動）解決單人死亡卡在復活詢問畫面的問題 |
| 1.1 | 2026-12-16 | 新增取消「🧪 單次測試」強制勾選「彈窗再自動選（`popupPick`）」之規格調整 |
