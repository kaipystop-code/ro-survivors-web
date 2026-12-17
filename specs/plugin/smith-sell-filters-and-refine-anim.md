---
id: PLG-006
title: 9 大部位複選（含頭上/中/下）、千件飾品整理去重工具與批量精煉動畫
version: 1.0
updated: 2026-12-17 12:20
status: ready
depends_on: [PLG-005]
related_features: [PLG-SMITH, PLG-SELL, BRIDGE-SHOP, BRIDGE-SMITH, INFRA-PATCH, INFRA-SW]
---

## 目標與需求背景

1. **部位分類過於粗略**：目前精煉視窗（`openSmithModal`）僅有 `全部 / 武器 / 防具 / 其他` 單選，一鍵賣裝（`PLG-SELL`）完全沒有部位篩選；且頭飾在遊戲內分為「頭上 / 頭中 / 頭下」，玩家需要依 9 大部位進行可複選過濾。
2. **千件裝備（特別是飾品）難以挑選保留與販賣**：飾品數量破千時無法快速挑出要保留的極品再賣掉其餘複製品。需要「副詞條／關鍵字篩選」、「各組合最強自動上鎖 🔒」、「上鎖保護鈕」與「`+0` 未精煉保護」。
3. **批量精煉缺乏過程感**：`PLG-005` 目前同步迴圈瞬間完成，需改成逐次動畫敲擊，提升刺激感與即時戰報回饋。

## 既有功能對照與影響範圍

- `scripts/patches.json`（`H01_CORE_BRIDGES` / `H21_SMITH_AND_ENCHANTER`）：
  - `window.__roShopBridge` 新增 `getSlot(item)`（回傳 `Ae[item.itemId]?.slot || ""`）。
  - `window.__roSmithBridge.getMeta(item, ch)` 新增 `affixStats`（`affixes` 類型陣列）與 `skillValue`（技能詞條數值）；`window.__roSmithBridge` 新增 `toggleSafe(uid)` 切換 `item.safe` 並存檔同步。
  - **不修改原版鐵匠 `WU`**、`soul_linker-JI7_ZzFw.js` 與 `autoplay.js`。
- `ro-survivors-frontend-2026-12-02/toolbox.js`（`PLG-SMITH`, `PLG-SELL`）：實作 9 大部位複選、飾品整理／自動上鎖工具、一鍵賣裝安全強化與批量精煉動畫。
- `ro-survivors-frontend-2026-12-02/sw.js`（`INFRA-SW`）：由 `node scripts/apply-patches.mjs --update-sw` 自動重算。

## 詳細規格設計

### 一、9 大物品部位分類（支援可複選）
統一採用 9 大裝備部位：`武器 (weapon)`、`盾牌 (shield)`、`頭上 (head_top)`、`頭中 (head_mid)`、`頭下 (head_low)`、`護甲 (armor)`、`披肩 (garment)`、`鞋子 (shoes)`、`飾品 (acc)`。

1. **強化版衝裝／整理視窗（`openSmithModal`）**：
   - 將原本單選的「部位」改為 **`[全部]` ＋ 9 大部位複選按鈕**（以 `Set` 記錄已選部位；點「全部」清空恢復全選，或全部取消時視同全選）。
2. **工具箱一鍵賣裝（`PLG-SELL`）**：
   - 在品質／階級勾選下方新增「**物品種類（9 大部位可複選，預設全勾）**」與一顆「**全選／全不選**」快捷按鈕。
   - 賣裝過濾時透過 `window.__roShopBridge.getSlot(item)` 檢查是否命中已勾選部位。

### 二、千件飾品整理挑裝與一鍵賣裝保護強化
1. **強化版衝裝／整理視窗（`openSmithModal`）**：
   - **關鍵字搜尋框**：輸入底材名稱、技能名稱或詞條關鍵字即時過濾清單。
   - **副詞條快篩（可複選）**：提供常見關鍵副詞條過濾（如 `冷卻 cd`、`暴擊 crit`、`範圍 area`、`穿透 pierce`、`掉寶 discovery`、`移速 spd`、`減傷/護甲 armor`、`HP hp`）。
   - **排序切換**：支援 `GS 由高到低` / `技能 % 由高到低`。
   - **單件「🔒 上鎖 / 解鎖」按鈕**：在列表／詳情呼叫 `bridge.toggleSafe(uid)` 切換 `item.safe` 並即時顯示鎖頭標記。
   - **一鍵「各組最強自動上鎖 🔒」按鈕**：針對目前左側篩選命中的裝備，依 **`itemId × Tier × 技能詞條（skillId 或 basic）`** 分組，每組挑出 **`GS` 最高**（同 GS 時比 `skillValue`）的那 1 件自動設為 `safe = true`（並跳確認框顯示預計上鎖件數）。
2. **工具箱一鍵賣裝（`PLG-SELL`）**：
   - 新增 **`☑ 僅賣未精煉 (+0)`** 勾選框（**預設勾選**，勾選時跳過 `refine > 0` 裝備）。
   - 新增選填「**關鍵字過濾**」（可切換 `排除符合` / `只賣符合`），方便保留特定底材或詞條。
   - 維持既有強制保護：穿戴中、上鎖（`safe`）、初始、有插卡、有插寶石一律跳過。

### 三、批量精煉逐次動畫（`openSmithModal`）
1. 將「單件連衝」與「多件批量精煉」改為 `async` 逐次執行，每次呼叫 `bridge.refine(uid)` 間隔約 **`200 ~ 250ms`**。
2. 執行期間鎖定精煉／篩選操作，並顯示：
   - **即時進度條與目前目標**（如 `🔨 正在精煉 [裝備名] +4 → +5（第 3 / 10 件）`）
   - **成功／爆裝視覺閃光**：每次成功閃金綠光、爆裝閃紅光震動（CSS animation，搭配原版打鐵音效）
   - **即時滾動戰報紀錄**：每敲一下即時寫入一筆戰報
   - **控制按鈕**：「**⏩ 跳過動畫**」（立刻以同步速度跑完剩餘步驟）與「**⏹ 中斷**」（停止後續裝備）。

## 驗收標準

- [ ] `openSmithModal` 與工具箱一鍵賣裝皆支援 **9 大部位（含頭上/頭中/頭下）可複選**。
- [ ] `openSmithModal` 支援關鍵字搜尋、副詞條快篩、排序切換、`🔒 上鎖/解鎖` 與「各組最強自動上鎖」。
- [ ] 一鍵賣裝支援 `☑ 僅賣未精煉 (+0)`（預設勾選）與關鍵字篩選／排除，且維持穿戴中／上鎖／插卡／插寶石不賣。
- [ ] 單件連衝與多件批量精煉皆具備逐次敲擊動畫、閃光回饋、即時戰報與跳過／中斷控制。
- [ ] 已執行 `node scripts/apply-patches.mjs`、`--check` 與 `--update-sw`，所有修改檔案通過 `node --check`。
- [ ] 已更新 `specs/STATUS.md`（改為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-17 | 初版建立並標記為 `ready`（待實作對話執行） |
