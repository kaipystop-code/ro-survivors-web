---
id: BOT-007
title: OLED 省電暗幕開啟時自動靜音遊戲，解鎖後自動恢復
version: 1.0
updated: 2026-12-16 14:51
status: ready
depends_on: []
related_features: [BOT-LOOP, BRIDGE-AUTOPLAY, INFRA-PATCH]
---

## 目標與需求背景

手機長時間開啟 OLED 省電暗幕掛機時（如夜間或上班放置），遊戲 BGM 與戰鬥音效仍會持續播放，不僅干擾環境也增加電力消耗。

遊戲音效核心 `standalone-audio.js`（實例 `H`）內建一個不寫入存檔設定（`ro-survivors.settings.v1`）的暫時靜音旗標 `H.hush`；只要設為 `true` 並呼叫 `H.applyVolumes()`，即可同時將 WebAudio 音效與 `<audio>` 背景音樂靜音，恢復時設回 `false` 即還原玩家原本的音量設定。

本規格目標：在「🌙 省電暗幕」加入預設開啟的自動靜音聯動，開暗幕自動靜音、解鎖離開暗幕自動恢復原音量。

## 既有功能對照與影響範圍

- **`INFRA-PATCH` / `BRIDGE-AUTOPLAY`**（`scripts/patches.json` → `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）：
  - 於 `H01_CORE_BRIDGES` 內暴露 `setSaverMute(on)` 橋接方法。
- **`BOT-LOOP`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：
  - 新增 `saverMute: true` 設定欄位（存於既有 `STORAGE_KEY`）。
  - 於「⚙️ 設定」分頁新增勾選框：**「🌙 省電暗幕開啟時自動靜音遊戲（解鎖後恢復）」**（三語系）。
  - 於 `openSaver()`、`closeSaver()` 與 `saverMute` 勾選切換時同步呼叫 `bridge?.setSaverMute?.(...)`，並於暗幕狀態列加上 `🔇` 提示。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：
  - 透過 `node scripts/apply-patches.mjs --update-sw` 自動同步快取。
- 不修改 `toolbox.js`；與 `PLG-001`（`draft`）無衝突。

## 詳細規格設計

### 1. 主程式橋接新增（`scripts/patches.json` → `H01_CORE_BRIDGES`）

於 `window.__roAutoplay?.bind?.({ ... })` 物件內補上：
```js
setSaverMute: (on) => {
  try {
    if (typeof H !== "undefined" && H) {
      H.hush = Boolean(on);
      if (typeof H.applyVolumes === "function") H.applyVolumes();
    }
  } catch {}
},
```
- 說明：不更動 `settings.muted` 與 `localStorage`，僅透過 `H.hush` 暫時靜音，確保遊戲本身靜音設定不被覆寫；若玩家原本就已手動靜音，解鎖時設回 `H.hush = false` 仍會維持玩家自己的 `muted === true`。

### 2. 掛機模組設定與聯動（`ro-survivors-frontend-2026-12-02/autoplay.js`）

1. **`defaultState` 與 `loadState()`**：
   - 新增 `saverMute: true`（`loadState`：`p.saverMute !== undefined ? Boolean(p.saverMute) : true`）。
2. **靜音同步輔助函式**：
   ```js
   function syncSaverMute() {
     const wantMute = Boolean(saverOpen && state.saverMute);
     try {
       bridge?.setSaverMute?.(wantMute);
     } catch {}
   }
   ```
   - `openSaver()`：設定 `saverOpen = true;` 後呼叫 `syncSaverMute();`
   - `closeSaver()`：設定 `saverOpen = false;` 後呼叫 `syncSaverMute();`（涵蓋長按 1.5 秒解鎖與 ESC 關閉）
   - `chkSaverMute.onchange`：更新 `state.saverMute`、存檔並呼叫 `syncSaverMute();`（若在暗幕外切換則無副作用；若有外部開啟暗幕時切換立即生效）。
3. **UI 與暗幕提示**：
   - 於「⚙️ 設定」分頁「按鈕外觀與操作」區塊（`ro-ap-sec-ui`）新增 `<input type="checkbox" id="ro-ap-saver-mute" />`：
     - 繁中：**「🌙 省電暗幕開啟時自動靜音遊戲（解鎖後恢復）」**
     - EN：**"🌙 Auto-Mute Game in OLED Saver (restores on unlock)"**
     - JA：**"🌙 省電力暗幕中はゲームを自動ミュート（解除で復元）"**
   - `updateSaver()` 標題或狀態列於 `state.saverMute` 開啟時加上 `🔇` 提示（例如 `🌙 省電暗幕掛機中 🔇`）。

## 驗收標準

- [ ] `scripts/patches.json` 的 `H01_CORE_BRIDGES` 已補上 `setSaverMute`，且 `node scripts/apply-patches.mjs --check` 通過。
- [ ] `saverMute` 預設為 `true`；開啟暗幕（`openSaver()`）時自動呼叫 `bridge.setSaverMute(true)` 使 `H.hush === true` 並靜音 BGM 與音效，不改動玩家原本的遊戲音量設定。
- [ ] 長按解鎖或按 ESC 離開暗幕（`closeSaver()`）時自動呼叫 `bridge.setSaverMute(false)` 使 `H.hush === false` 恢復原本聲音。
- [ ] 取消勾選「🌙 省電暗幕開啟時自動靜音遊戲」後開啟暗幕不會靜音遊戲。
- [ ] 已執行 `node scripts/apply-patches.mjs --update-sw` 同步更新 `sw.js`。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/autoplay.js` 與 `build/main-B5fPZH1M.js` 語法驗證與單元測試。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-16 | 初版建立（`ready`）：新增 OLED 省電暗幕自動靜音遊戲（`H.hush`）與解鎖自動恢復功能 |
