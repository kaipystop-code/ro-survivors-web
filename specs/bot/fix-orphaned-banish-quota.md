---
id: BOT-009
title: 切換專精保留已設定技能標籤（含放逐）並修正無效技能佔用 Ban 額度
version: 1.0
updated: 2026-12-26 15:36
status: ready
depends_on: [BOT-004]
related_features: []
---

## 目標與需求背景

當玩家在同職業切換專精（或天賦變動導致目前可用技能池改變）後，原本在職業腳本設定的「選定（`selected`）／星號優先（`priority`）／放逐（`avoid`）」技能，可能不再出現於目前角色／專精的 `activeCls.skills` 中。

目前 `ro-survivors-frontend-2026-12-02/autoplay.js` 的行為會造成以下問題：
1. `countScriptBans(sc)` 直接計算 `sc.avoid.length`，未過濾是否仍存在於目前 `activeCls.skills`。
2. `renderClassScriptEditor()` 只渲染 `activeCls.skills` 內的技能按鈕。
3. 結果是舊專精被放逐的技能從畫面上消失、無法單獨點擊取消，卻持續佔用 Ban 額度，導致切換專精後 Ban 額度被卡死。

## 既有功能對照與影響範圍

- **影響檔案**：`ro-survivors-frontend-2026-12-02/autoplay.js`（職業腳本編輯器 `renderClassScriptEditor()` 與 `countScriptBans()`）。
- **相容性**：不修改遊戲主程式與橋接介面，不自動刪除玩家舊專精設定，保留切回原專精時的彈性。

## 詳細規格設計

### 1. 保留顯示所有已設定技能標籤（含非目前專精）
- 在 `renderClassScriptEditor()` 中，先依序渲染 `activeCls.skills` 的所有技能標籤。
- 接著蒐集 `script.selected`、`script.priority`、`script.avoid` 中所有不重複的技能 ID；若該技能 ID 不在 `activeCls.skills` 內，仍以技能標籤形式渲染於列表後方。
- 非目前專精的技能標籤需有清楚視覺區分（例如虛線框／半透明樣式，或於標籤文字加上 `（非目前專精）` 提示）。
- 名稱解析優先從全域／橋接技能表反查顯示名稱，若查無則退回顯示技能 ID。
- 點擊邏輯與一般技能標籤完全一致：玩家可直接點擊切換或取消 `selected` / `priority` / `avoid`；當該技能從上述三個陣列皆被移除後，即從列表消失。

### 2. Ban 額度計算僅計入目前專精有效技能
- `countScriptBans(sc, validSkillIds)` 支援選填參數 `validSkillIds`（`Set<string>`，由目前 `activeCls.skills` 的 `id` 組成；未傳入時維持原本相容行為）。
- 當提供 `validSkillIds` 時，`skill` 放逐計數僅計算 `sc.avoid` 中存在於 `validSkillIds` 的技能數量，再加上 `sc.autoBanishBasic ? 1 : 0`。
- `renderClassScriptEditor()` 內的 `banCounts` 與 `canAddBan()` 一律傳入當前 `validSkillIds`，確保未清理的舊專精放逐技能不會佔用或卡死目前專精的 Ban 額度。

## 驗收標準

- [ ] 切換專精後，原本已設定選定（`selected`）、優先（`priority`）或放逐（`avoid`）但不在目前專精技能池中的技能，仍會以標籤形式顯示在腳本編輯器中並標註非目前專精。
- [ ] 直接點擊該標籤即可切換或取消設定；完全取消後標籤隨即消失，無需使用「清空該職業」。
- [ ] 舊專精殘留的 `avoid` 技能不會佔用目前專精的 `canAddBan()` 額度，目前專精可正常放逐至實際上限。
- [ ] 當所有已設定技能皆屬於目前專精時，介面顯示與行為與原本完全相同。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-26 | 初版建立：保留已設定（含放逐）技能標籤顯示並修正非目前專精技能佔用 Ban 額度問題 |
