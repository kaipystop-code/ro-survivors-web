---
id: PLG-013
module: plugin
version: 1.0
status: ready
created: 2026-12-22 00:01
updated: 2026-12-22 00:01
depends_on: [PLG-012]
related_features: [PLG-SAVE, PLG-BATTLE, BRIDGE-TOOLBOX, INFRA-SW]
---

# PLG-013：適配 2.5.0 IndexedDB 存檔遷移（PLG-SAVE 備份還原與 readAccount/writeAccount）

## 1. 背景與問題（Why）
上游 `2.5.0`（PR #348）新增 [save-storage.js](file:///home/antigravity/ro-survivors-github-page/ro-survivors-frontend-2026-12-02/save-storage.js)，於啟動時將所有遊戲進度鍵（`ro-survivors.characters.v1`、`ro-survivors.account.v1`、`ro-survivors.pets.v1`、`ro-survivors.achievements.v1`、`ro-survivors.cosmetics.v1`、`ro-survivors.mail.v1`、`ro-survivors.run.v1.*`、`ro-survivors.stages-seen.v1.*`，含多帳號前綴 `ro-survivors.slot.v1:<key>:<owner>:`）**搬移進 IndexedDB（`ro-survivors.progress.v1` / `progress`）並從 `localStorage` 刪除**。

這導致 [toolbox.js](file:///home/antigravity/ro-survivors-github-page/ro-survivors-frontend-2026-12-02/toolbox.js) 目前出現兩處缺漏：
1. **`PLG-SAVE`（`snapshotGameSaves`、`collectGameSaves`、`applyImportedSave`）**：僅掃描與寫入 `localStorage`，會**漏掉 IndexedDB 內的全部遊戲進度**，導致本機匯出與 GitHub Gist 雲端備份只剩外掛設定／認證資料，匯入還原也無法覆寫 IndexedDB 既有存檔。
2. **`readAccount()` / `writeAccount()`**：仍直接讀寫 `localStorage.getItem(ACCOUNT_KEY)`，導致 `PLG-012`（雪夜祭禮物倍率）、`ms008Reward`、`t3Jewel` 與 `#ro-tb-clear-new`（清除「新」標籤）在 `2.5.0` 會讀不到已遷移進 IndexedDB 的帳號資料。

---

## 2. 規格與實作目標（What）

### 2.1 `scripts/patches.json`（`H01_CORE_BRIDGES`，極簡掛鉤）
在 `bindAccount` 補上 `getProgressStorage: () => ds`（或於 `window.__roToolbox` 暴露 `ds` 參照），供 `toolbox.js` 同步存取遊戲記憶體內的 `ProgressStorage`（含多帳號 slot 解析與自動 `flush()`）。

### 2.2 `ro-survivors-frontend-2026-12-02/toolbox.js`
1. **`readAccount()` / `writeAccount(doc)`**：
   - 優先使用已綁定的遊戲帳號介面（`gameAccountApi.getAccount()` / `saveAccount(doc)`）或 `progressStorage`（依目前槽位或 `ACCOUNT_KEY` 讀寫），僅在尚未載入遊戲時才退回 `localStorage`。
2. **`collectGameSaves()` / `snapshotGameSaves()`（改為 `async`）**：
   - 同時收集 `localStorage` 中 `ro-survivors*`（排除 `STORAGE_KEY` / `CLOUD_KEY` / `autoplay`）**以及** IndexedDB `ro-survivors.progress.v1`（`progress` store）內所有字串鍵值（排除純版次數字鍵，如 `""` 或 `slotPrefix` 結尾的 revision key；或透過 `progressStorage.keys()` 同步讀取）。
   - 匯出格式 `ro-survivors-save-v1` 維持向下相容，同步納入兩邊鍵值（同名以 IndexedDB 最新進度為準）。
   - `hasNonEmptySave(saveObj)` 同時檢查 `ACCOUNT_KEY` 與任意 `*:ro-survivors.account.v1` 槽位鍵。
3. **`applyImportedSave(payload)`（改為 `async`）**：
   - 還原時依 `isProgressKey` 規則（含 `ro-survivors.slot.v1:...:`）將遊戲進度透過 `progressStorage.replace(...)`（或直接寫入 IndexedDB `ro-survivors.progress.v1`）寫回，其餘鍵寫回 `localStorage`。

---

## 3. 驗收標準（Acceptance Criteria）
1. 在 `2.5.0` 環境下，於工具箱匯出存檔或自動／手動備份至 GitHub Gist，JSON 內必須完整包含角色、帳號背包、寵物、成就與郵件進度（不再只有設定檔）。
2. 匯入備份或從 Gist 還原後重整頁面，IndexedDB 內的進度正確覆寫生效。
3. `PLG-012` 雪夜祭禮物倍率、`ms008Reward`、`t3Jewel` 與「清除新標籤」皆可正確讀寫 IndexedDB 帳號資料。
4. `node scripts/apply-patches.mjs --update-sw` 與 `--check` 通過，`node --check` 通過所有修改檔案。
