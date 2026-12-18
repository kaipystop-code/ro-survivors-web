---
id: PLG-010
module: plugin
version: 1.0
status: ready
created: 2026-12-18 14:10
updated: 2026-12-18 14:10
---

# PLG-010：修正批量精煉跳過動畫仍重讀 localStorage 導致卡頓與存檔遺失

## 1. 背景與問題（Why）
在 `PLG-009`（`v1.39`）實作後，實測批量精煉 100 件時按下「跳過動畫」，雖然不再播放逐步音效，畫面仍會停滯很久。經檢查主程式 [main-B5fPZH1M.js](file:///home/antigravity/kaipystop-code/ro-survivors-web/ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js)：
1. **`st(a)` 與 `Pt()` 皆無快取**：每次呼叫 `st(a)`（經由 `js()`）與 `Pt()` 都會對整個帳號倉庫（上千件裝備）與所有角色資料執行 `JSON.parse(localStorage.getItem(...))`。`H21_SMITH_AND_ENCHANTER` 的 `refine(uid, { batch: true })` 雖跳過了 `Yo`／`io` 寫入，但**每衝 `+1` 仍各呼叫一次 `st(a)` 與 `Pt()`**，100 件裝備仍造成 2,000～3,000 次整包 `JSON.parse`，是極度卡頓的主因。
2. **連帶存檔失效 Bug**：因 `batch: true` 未寫入 `localStorage`，下一步的 `st(a)`／`Pt()` 與結尾的 `commitBatch()` 都會重新從 `localStorage` 解析出**尚未修改的舊物件**，導致批量精煉的強化等級與扣礦結果可能未被寫入存檔。

---

## 2. 規格與實作目標（What）

### 2.1 `scripts/patches.json`（`H21_SMITH_AND_ENCHANTER`）
在 `H21_SMITH_AND_ENCHANTER` 的閉包內維護一個批次記憶體工作區 `let __batch = null;`：
1. **`refine(uid, opts)` 在 `opts?.batch === true` 時**：
   - 若 `__batch` 為 `null`，才呼叫 **1 次** `const ch = st(a); const L = Pt();`，並建立 `invMap = new Map((ch?.inventory || []).map(x => [x.uid, x]))` 快取在 `__batch = { ch, L, invMap }`。
   - 後續所有 `batch: true` 呼叫全部直接使用 `__batch.ch`、`__batch.L` 與 `__batch.invMap.get(uid)`（`O(1)` 查找，**零 `localStorage` 讀取與 `JSON.parse`**）。
   - 若精煉失敗爆裝呼叫 `J5(ch, E.uid)`，同步執行 `__batch.invMap.delete(E.uid)`。
   - 依舊不呼叫 `Yo(L)`、`io(ch)`、`tc(a)` 與 `H.ui(...)`。
2. **`commitBatch(okAny)`**：
   - 若 `__batch` 存在：取出 `{ ch, L } = __batch`，立即將 `__batch = null`，先呼叫 `if (L) Yo(L);`（寫入帳號材料扣除），再呼叫 `if (ch) io(ch);`（寫入角色裝備清單／爆裝移除等狀態），最後執行 `tc(a); H.ui(okAny ? "bs_refinesuccess" : "bs_refinefailed", .6);`。
   - 若 `__batch` 為 `null`（防呆），僅執行 `tc(a)` 與 `H.ui(...)`，避免用舊資料覆寫存檔。

### 2.2 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **放寬讓出主執行緒頻率**：
   - 在 `runRefineBatchAnim` 的 `skipAnim` 分支中，將 `if (!abortAnim && refineStepCount % 20 === 0)` 放寬為 `refineStepCount % 500 === 0`（僅在每 500 步讓出 1 次），避免每 20 步就等待一個遊戲畫面幀（16ms+），確保 100 件在 ~50ms 內完成。
2. **`try ... finally` 確保批次必定結算**：
   - 將批量迴圈包在 `try { ... } finally { if (usedBatchCommit) bridge.commitBatch?.(okCnt > 0); }`（或確保中斷／例外時仍會呼叫 `commitBatch` 並重置 UI 鎖定狀態），避免已消耗的記憶體狀態遺失。

---

## 3. 驗證清單（Acceptance Criteria）
1. 重新執行 `node scripts/apply-patches.mjs` 並同步 `sw.js`／版本號（例如 `v1.40`）。
2. 在背包有上千件裝備時，批量精煉 100 件並按下「跳過動畫」，應於 **0.2 秒內**完成結算並顯示摘要。
3. 重新整理頁面（F5）後，確認裝備的強化等級、爆裝移除與精煉礦石扣除**皆已正確寫入存檔**。
4. 測試中途按「中斷」或正常單件精煉（非 `batch` 模式），確認存檔與音效皆正常無誤。
