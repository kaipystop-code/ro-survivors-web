---
id: BOT-010
title: 遠征副本（修道院／深淵湖）頭目擊敗後自動前往傳送點
version: 1.0
updated: 2026-12-30 07:11
status: ready
depends_on: []
related_features: []
---

## 目標與需求背景

上游 2.15.1 新增具備 `raidGate` 的遠征副本（如無名島修道院 `nameless-abbey`）：在每層擊敗頭目後，需在限時內（如 90 秒）有一名角色走到指定傳送點（小地圖紅點）才能進入下一層，否則全隊／整場遠征失敗。

目前 `ro-survivors-frontend-2026-12-02/autoplay.js` 的自動走位僅處理「月夜貓安全圈（`autoBell`）」，尚未偵測 `game.raid` 的傳送點狀態，導致掛機打贏頭目後若未手動走進傳送點會超時失敗。

## 既有功能對照與影響範圍

- **遊戲機制來源**：`ro-survivors-frontend-2026-12-02/standalone-abyss-raid.js`（`AbyssRaid`，掛載於 `game.raid`）。
  - `game.raid.state.gateAt > 0 && !game.raid.state.moveAt`：代表該層頭目已倒下、傳送點已開啟且尚未有人抵達（倒數計時中）。
  - `game.raid.gate`：回傳傳送點世界座標與半徑 `{ x, y, r, secs, warn, leave }`。
  - `game.raid.inGate(game.player)`：判定玩家是否已抵達傳送點且視線無阻擋。
- **影響檔案**：`ro-survivors-frontend-2026-12-02/autoplay.js`（自動走位 `steer` 邏輯與 UI 走位開關）。
- **相容性**：不修改遊戲主程式或遠征副本邏輯，完全透過 `game.moveTo`（內建尋路可繞過走廊牆壁）移動。

## 詳細規格設計

### 1. 設定項目與預設值
- 在掛機設定 `state` 新增布林開關 `autoRaidGate`（預設 `true`），並於走位設定區塊提供勾選項目：「自動前往副本傳送點（修道院等）」（與 `autoBell` 並列）。
- 需在「自動走位（`state.autoMove`）」啟用且 `state.autoRaidGate` 為 `true` 時運作。

### 2. 走位優先權與行為
在 `autoplay.js` 的自動走位決策中，**手動搖桿／鍵盤讓權（2 秒）**與 **致命警示閃避（`autoDodge && activeTelegraphs.length > 0`）** 之後，於 **Priority 1（與月夜貓安全圈同層級）** 判斷遠征傳送點：
1. **偵測傳送點開啟**：
   - 條件：`state.autoRaidGate && game.raid && game.raid.state?.gateAt > 0 && !game.raid.state?.moveAt && game.raid.gate`
2. **尚未抵達傳送點**：
   - 若 `typeof game.raid.inGate === "function" ? !game.raid.inGate(game.player) : Math.hypot(gate.x - px, gate.y - py) > (gate.r || 48) * 0.7`：
   - 呼叫 `moveToSafe(gate.x, gate.y)` 前往傳送點中心（透過遊戲內建 `game.moveTo` 自動尋路繞過牆壁障礙）。
   - 更新走位狀態文字：`🌀 前往下一層傳送點`（EN: `🌀 Moving to next floor portal` / JA: `🌀 次の階層のポータルへ移動`），並立即 `return` 避免被撿掉落或巡邏邏輯拉偏。
3. **已抵達或已觸發換層倒數**：
   - 若已進入 `inGate(game.player)`（或 `game.raid.state.moveAt > 0`），清除多餘路徑（`game.movePath = null; lastMoveTarget = null`）或維持待機，狀態顯示 `🌀 已抵達傳送點`（EN: `🌀 At portal, waiting` / JA: `🌀 ポータル到着・待機中`）。

## 驗收標準

- [ ] 在無名島修道院等具 `raidGate` 的遠征副本中，開啟「自動走位」與「自動前往副本傳送點」（預設開啟）時，擊敗頭目後角色會自動尋路前往小地圖紅點傳送點。
- [ ] 存在牆壁／走廊轉角時，透過 `moveToSafe(gate.x, gate.y)`（`game.moveTo`）能正常繞過障礙抵達傳送點，不會卡牆。
- [ ] 抵達傳送點觸發 `moveAt > 0` 後不會反覆拉扯走位，能順利進入下一層。
- [ ] 手動操作搖桿／方向鍵時仍正常讓權 2 秒，不搶控制權。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-30 | 初版建立：遠征副本頭目擊敗後自動前往傳送點（`game.raid.gate`） |
