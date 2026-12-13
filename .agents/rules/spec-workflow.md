# 多對話共用規格交接規則（Spec Workflow）

本專案（RO Survivors）採用 `specs/` 作為多個對話（規劃、實作、除錯）之間的單一事實來源。

## 1. 所有對話共用規範

- **單一規格檔原則**：每個功能固定維護單一規格檔，放置於 `specs/bot/`（`autoplay.js` 相關）或 `specs/plugin/`（`toolbox.js` 相關）；禁止另開 `-v2`、`-final` 等重複檔名。舊規格若不再使用，將 frontmatter 的 `status` 改為 `deprecated`。
- **狀態與版本同步**：每次更新規格書，必須同步：
  1. 遞增 frontmatter 的 `version`
  2. 更新 `updated` 時間
  3. 補上「變更紀錄」表格
  4. 同步更新 `specs/STATUS.md` 的對應列
- **安全與核准原則**：任何修改程式碼、建立／修改檔案或 `git push` 操作前，仍須先提出計畫並取得使用者明確回覆（`核准`／`核准推送`）。

## 2. 規劃／討論對話（掛機、外掛工具）

- 產出或修改規格前，必須先讀取 `specs/STATUS.md` 與 `specs/FEATURES.md`（必要時直接查閱相關原始碼，尤其是 `main-B5fPZH1M.js` 的既有橋接介面 `window.__roAutoplay` / `window.__roToolbox` / `window.__roShopBridge` / `window.__roSmithBridge`）。
- 確認新需求是否與已開發或規劃中（`draft` / `ready` / `in_progress`）功能重複、重疊或衝突，並將關聯 ID 填入 `related_features` 與「既有功能對照與影響範圍」。
- 尚未定案時，`status` 設為 `draft`；**使用者明確表示定案後**，才可將 `status` 改為 `ready`。

## 3. 實作對話

- 收到「實作最新規格」類指令時，先讀取 `specs/STATUS.md`，**只挑選 `status` 為 `ready` 的最新規格來執行**，忽略 `draft` 與 `done`。
- 動工修改程式碼前，必須對照 `specs/FEATURES.md` 與實際原始碼確認現況（欄位名稱、橋接方法是否已存在等）；若發現規格與既有程式碼有衝突或重複實作風險，**先停下來列出差異向使用者確認**。
- 實作過程中：
  1. 將 `specs/STATUS.md` 對應列改為 `in_progress`
  2. 依規格實作並保持主程式 `main-B5fPZH1M.js` 改動最小化；若需修改主程式橋接點，**必須同步更新 `scripts/patches.json`**，禁止只手動硬改 minified 檔
  3. **專案必跑收尾檢查**：凡修改 `ro-survivors-frontend-2026-12-02/` 或 `scripts/patches.json`，必須執行 `node scripts/apply-patches.mjs --update-sw`（由 `scripts/precache.py` 自動重算 `sw.js`，不再手動編輯 `sw.js`）與 `node scripts/apply-patches.mjs --check`，並執行 `node --check` 驗證語法（必要時補充／執行單元測試）
  4. 完成後將 `specs/STATUS.md` 狀態改為 `done`，並將新增或變更的功能、檔案路徑與主要介面回填更新至 `specs/FEATURES.md`
