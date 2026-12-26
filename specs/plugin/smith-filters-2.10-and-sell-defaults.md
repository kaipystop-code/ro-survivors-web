---
id: PLG-015
module: plugin
version: 1.0
status: ready
created: 2026-12-26 15:40
updated: 2026-12-26 15:40
---

# PLG-015：物品整理新增 GS／精煉／2.10.0+ 最新職業篩選、技詞折疊與一鍵賣裝預設全勾（除神器 T4）

## 1. 背景與問題（Why）
1. 強化版衝裝／物品整理視窗（`openSmithModal`）目前缺少 **GS（戰力）區間** 與 **精煉等級（`+0`～`+10`）** 篩選。
2. 上游 2.10.0+ 已新增 **跆拳（`taekwon`，含二轉 `star_gladiator` 拳聖、`soul_linker` 悟靈士）**、**忍者（`ninja`）** 與 **槍手（`gunslinger`）** 職業分支，但目前 `SL01_ENCHANTER_CORE`、`H21_SMITH_AND_ENCHANTER` 與 `toolbox.js` 仍只有舊 6 大基礎職業，導致新職業技能詞條被誤歸為「通用」。
3. 「技詞（`SkTag`）」數量眾多時直接攤開會佔據大量版面，需要預設折疊、點擊再展開。
4. 「一鍵賣裝」目前只預設勾選普通～史詩（0～3），實際整理時玩家希望 **除「神器 T4」以外全部預設勾選**。

---

## 2. 規格與實作目標（What）

### 2.1 `scripts/patches.json`（`SL01_ENCHANTER_CORE` 與 `H21_SMITH_AND_ENCHANTER`）
1. **同步 2.10.0+ 職業分支清單**：
   - 在 `SL01_ENCHANTER_CORE` 的 `getSkillJob` 與 `H21_SMITH_AND_ENCHANTER` 的 `__getSkillJob` 中，補齊基礎職業 `["swordsman", "thief", "mage", "archer", "acolyte", "merchant", "taekwon", "ninja", "gunslinger"]`，以及二轉／擴充職業對照（含 `["star_gladiator", "taekwon"]`、`["soul_linker", "taekwon"]`），使所有新職業技能正確歸屬對應職業。

### 2.2 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **更新 `JOB_NAMES` 與「技能」職業篩選按鈕**：
   - 在 `openSmithModal` 的 `JOB_NAMES` 與 `mkRow("技能", ...)` 補上：
     - `taekwon`: `跆拳`（`Taekwon`）
     - `ninja`: `忍者`（`Ninja`）
     - `gunslinger`: `槍手`（`Gunslinger`）
2. **新增「GS 篩選」與「精煉篩選」**：
   - 在 `openSmithModal` 篩選區新增一列數值篩選控制項：
     - **GS 範圍**：`Min GS` ～ `Max GS` 兩個數字輸入框（留空代表不限），於 `matchesFilter` 比對 `meta.gs`。
     - **精煉等級**：`Min +` ～ `Max +` 兩個數字輸入框或下拉選單（`0`～`maxRefine`，留空代表不限），於 `matchesFilter` 比對 `it.refine ?? 0`。
   - 支援輸入即時過濾（重置 `pageLimit = 40` 並重新渲染清單），並於「清空篩選」或關閉時維持直覺互動。
3. **「技詞（`SkTag`）」預設折疊、點擊再展開**：
   - 新增布林狀態 `let fSkillTagsExpanded = false;`（預設折疊）。
   - 當 `skMap.size > 0` 時，先渲染一行精簡標題／切換按鈕：
     - 例：`技詞 (${skMap.size})${fSkillTags.size ? ` · 已選 ${fSkillTags.size}` : ""} ${fSkillTagsExpanded ? "▼ 收合" : "▶ 展開"}`（按鈕點擊切換 `fSkillTagsExpanded` 並重繪）。
   - 僅在 `fSkillTagsExpanded === true` 時渲染完整的 `mkMultiRow("技詞", skOpts, fSkillTags)` 按鈕列。
4. **「一鍵賣裝」預設除神器 T4 外全勾選**：
   - 在工具箱「🧹 整理」分頁 HTML 模板中，將以下 9 個勾選框全部加上 `checked`：
     - `#ro-tb-sell-q0`（普通 0）、`#ro-tb-sell-q1`（優良 1）、`#ro-tb-sell-q2`（稀有 2）、`#ro-tb-sell-q3`（史詩 3）
     - `#ro-tb-sell-l1`（傳說 T1）、`#ro-tb-sell-l2`（傳說 T2）、`#ro-tb-sell-l3`（傳說 T3）、`#ro-tb-sell-l4`（傳說 T4）
     - `#ro-tb-sell-r3`（神器 T3）
   - 僅 **`#ro-tb-sell-r4`（神器 T4）** 維持預設**不勾選**。

---

## 3. 驗證清單（Acceptance Criteria）
1. 重新執行 `node scripts/apply-patches.mjs` 並同步 `sw.js`／版本號。
2. 開啟強化版衝裝／物品整理視窗：
   - 可選擇「跆拳 / 忍者 / 槍手」職業並正確篩出對應職業技能裝備。
   - 輸入 GS 上下限與精煉上下限可即時過濾清單。
   - 「技詞」預設為收合狀態，點擊標題鈕可展開與收合。
3. 開啟工具箱「🧹 整理」分頁，確認「一鍵賣裝」預設除了「神器 T4」未勾選外，其餘 9 項皆為已勾選狀態。
