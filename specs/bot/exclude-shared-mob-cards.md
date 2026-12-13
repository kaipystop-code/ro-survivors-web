---
id: BOT-001
title: 排除與一般小怪共用的 MVP/Mini 卡片標記
version: 1.0
updated: 2026-12-13 01:44
status: ready
depends_on: []
related_features: [BOT-LOG, BRIDGE-AUTOPLAY]
---

## 目標與需求背景

`579b79e` 已將 `main-B5fPZH1M.js` 的 `onRunEnd` 卡片階級（`cardRank`）對照修正為讀取 `dg[mid]`，因此 MVP／Mini 王卡已能正確置頂於掉落紀錄第一層及 OLED 暗屏稀有揭露區。  
但部分小頭目（例如 `kobold_axe`、`kobold_mace`、`kobold_hammer`、`gef_argiope`、`gef_dragon_fly`）在 `dg` 中覆寫共用了一般小怪的卡號（如犬妖 I/II/III `4091/95092/95093`、蜈蚣 `4114`、龍蠅 `4179`），導致一般小怪卡也被標記為 `mini` 並置頂到第一層。

本規格目標：**動態排除任何有被一般小怪（`!m.boss`）對應到的卡號**，確保只有「獨立純王卡」會被標記為 `mvp` / `mini` 並置頂顯示。

## 既有功能對照與影響範圍

- **`BRIDGE-AUTOPLAY`**（`ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js`）：僅調整 `window.__roAutoplay?.onRunEnd?.(...)` 內 `cardItems` 計算邏輯（約 3 行）。
- **`BOT-LOG`**（`ro-survivors-frontend-2026-12-02/autoplay.js`）：不需修改程式碼；仍照既有 `cardRank` 進行三層置頂與 OLED 暗屏稀有揭露。
- **`INFRA-SW`**（`ro-survivors-frontend-2026-12-02/sw.js`）：因修改 `main-B5fPZH1M.js`，實作完成後必須同步更新 `PRECACHE` 檔案大小與 `SHELL` 版本號（`tb<N>`）。
- 與 `PLG-001`（`specs/plugin/bridge-cleanup.md`，`draft`）無衝突。

## 詳細規格設計

於 `ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` 的 `onRunEnd` → `cardItems` 計算中，加入 `mobCards` 集合動態排除共用卡：

```js
const rm = new Map;
const mobCards = new Set;
try {
  for (const [mid, m] of Object.entries(Xe || {})) {
    const cid = dg?.[mid];
    if (!m || !cid) continue;
    const ncid = Number(cid);
    if (!m.boss) {
      mobCards.add(ncid);
      continue;
    }
    if (m.boss === "mvp") rm.set(ncid, "mvp");
    else if ((m.boss === "mini" || m.boss === "ghostring") && rm.get(ncid) !== "mvp") rm.set(ncid, "mini");
  }
  for (const cid of mobCards) rm.delete(cid);
} catch {}
return r.runCards.map(id => {
  let nm = id;
  try { nm = jt(id); } catch {}
  const bid = (typeof rq !== "undefined" && rq && rq[id]) || (typeof iq !== "undefined" && iq && iq[id]) || id;
  return { name: nm, id, cardRank: rm.get(Number(bid)) || rm.get(Number(id)) || "" };
});
```

### 預期分類結果範例

| 卡號 | 卡片 | 預期 `cardRank` |
| :--- | :--- | :--- |
| `300297` | 哥布林王（`goblin_king` / `goblin_king_t`） | `"mvp"` |
| `4291` | 犬妖首領（`kobold_leader`） | `"mvp"` |
| `4155` | 哥布林首領（`goblin_leader`） | `"mini"` |
| `4174` | 惡魔波利（`deviling`） | `"mini"` |
| `4054` | 天使波利（`angeling`） | `"mini"` |
| `4047` | 幽靈波利（`ghostring`） | `"mini"` |
| `4091` / `95092` / `95093` | 犬妖 I / II / III（與小怪共用） | `""` |
| `4114` / `4179` | 蜈蚣 / 龍蠅（與小怪共用） | `""` |

## 驗收標準

- [ ] `main-B5fPZH1M.js` 的 `onRunEnd` 已加入 `mobCards` 動態排除邏輯。
- [ ] 純王卡（`300297` / `4291` → `"mvp"`；`4155` / `4174` / `4054` / `4047` → `"mini"`）維持置頂於掉落紀錄第一層及 OLED 暗屏。
- [ ] 共用卡（`4091` / `95092` / `95093` / `4114` / `4179`）回傳 `""`，歸類於第三層一般卡片。
- [ ] 已同步更新 `ro-survivors-frontend-2026-12-02/sw.js` 的 `PRECACHE` 檔案大小與 `SHELL`（`tb<N>`）。
- [ ] 通過 `node --check ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js` 與 `sw.js`。
- [ ] 已更新 `specs/STATUS.md`（標為 `done`）與 `specs/FEATURES.md`。

## 變更紀錄

| Version | 日期 | 變更摘要 |
| :--- | :--- | :--- |
| 1.0 | 2026-12-13 | 初版建立（`ready`）：動態排除與一般小怪共用的 MVP/Mini 卡片標記 |
