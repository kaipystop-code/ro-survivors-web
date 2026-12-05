(() => {
  const STORAGE_KEY = "ro-survivors.toolbox.v1";
  const DIFF_KEY = "ro-survivors.difficulty.v1";

  const defaultState = {
    speed: null, // null = original, or 1..5
    noSpeedPenalty: false,
    drop: null, // null = original, or 1..10
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        speed: [1, 2, 3, 4, 5].includes(parsed.speed) ? parsed.speed : null,
        noSpeedPenalty: Boolean(parsed.noSpeedPenalty),
        drop: Number.isFinite(parsed.drop) && parsed.drop >= 1 && parsed.drop <= 10 ? Math.round(parsed.drop) : null,
      };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  let state = loadState();
  let lastDifficultyInfo = null;

  function estimateFromStorage() {
    try {
      const raw = localStorage.getItem(DIFF_KEY);
      if (!raw) return { dt: 1, orig: 1, pace: 1 };
      const d = JSON.parse(raw);
      const specs = [
        { key: "count", min: 1, max: 3, soloMax: 3.5 },
        { key: "damage", min: 1, max: 1.5, soloMax: 1.75 },
        { key: "hp", min: 1, max: 2, soloMax: 2.5 },
        { key: "speed", min: 1, max: 1.5, soloMax: 1.75 },
        { key: "events", min: 1, max: 2, soloMax: 2.5 },
      ];
      let dt = 1;
      const w = 1 / specs.length;
      for (const s of specs) {
        const val = Number(d[s.key] ?? s.min);
        const clamped = Number.isFinite(val) ? Math.min(s.soloMax, Math.max(s.min, val)) : s.min;
        dt += (w * (Math.min(clamped, s.max) - s.min)) / (s.max - s.min);
        if (clamped > s.max) {
          dt += (w * 0.5 * (Math.min(clamped, s.soloMax) - s.max)) / (s.soloMax - s.max);
        }
      }
      const pace = [1, 2, 3].includes(Number(d.pace)) ? Number(d.pace) : 1;
      return { dt, orig: dt / pace, pace };
    } catch {
      return { dt: 1, orig: 1, pace: 1 };
    }
  }

  function computeEffectiveDrop(dt, orig) {
    const base = state.noSpeedPenalty ? dt : orig;
    return state.drop !== null ? base * state.drop : base;
  }

  window.__roToolbox = {
    getSpeed(origSpeed) {
      return state.speed !== null ? state.speed : origSpeed;
    },
    calcDrop(dt, orig, pace) {
      lastDifficultyInfo = { dt, orig, pace };
      return computeEffectiveDrop(dt, orig);
    },
    getState() {
      return { ...state };
    },
  };

  function collectGameSaves() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k === STORAGE_KEY) continue;
      if (k.startsWith("ro-survivors")) {
        data[k] = localStorage.getItem(k);
      }
    }
    return {
      format: "ro-survivors-save-v1",
      exportedAt: new Date().toISOString(),
      origin: location.origin,
      keys: data,
    };
  }

  function applyImportedSave(payload) {
    if (!payload || payload.format !== "ro-survivors-save-v1" || typeof payload.keys !== "object" || !payload.keys) {
      throw new Error("存檔格式不正確，請確認是否為本工具匯出的存檔。");
    }
    const entries = Object.entries(payload.keys);
    if (entries.length === 0) {
      throw new Error("存檔內容為空，無法匯入。");
    }
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k !== STORAGE_KEY && k.startsWith("ro-survivors")) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) localStorage.removeItem(k);
    for (const [k, v] of entries) {
      if (k.startsWith("ro-survivors") && k !== STORAGE_KEY && typeof v === "string") {
        localStorage.setItem(k, v);
      }
    }
  }

  function encodeSaveCode(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "ROSAVE1:" + btoa(bin);
  }

  function decodeSaveCode(text) {
    const trimmed = (text || "").trim();
    if (trimmed.startsWith("ROSAVE1:")) {
      const b64 = trimmed.slice(8);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    return JSON.parse(trimmed);
  }

  function formatMult(val) {
    return `×${val.toFixed(2)} (${Math.round(val * 100)}%)`;
  }

  function mountUI() {
    if (document.getElementById("ro-tb-root")) return;

    const style = document.createElement("style");
    style.textContent = `
      #ro-tb-root {
        position: fixed;
        bottom: 12px;
        right: 12px;
        z-index: 99999;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
        user-select: none;
      }
      #ro-tb-fab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 12px;
        border-radius: 999px;
        border: 1px solid rgba(173, 200, 255, 0.45);
        background: rgba(18, 28, 52, 0.86);
        color: #f4f7ff;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        backdrop-filter: blur(6px);
      }
      #ro-tb-fab:hover {
        background: rgba(28, 44, 80, 0.95);
      }
      #ro-tb-badge {
        font-size: 11px;
        padding: 1px 6px;
        border-radius: 999px;
        background: #3a6df0;
        color: #fff;
      }
      #ro-tb-badge.off {
        background: rgba(255, 255, 255, 0.16);
        color: #cbd5f0;
      }
      #ro-tb-modal {
        position: fixed;
        inset: 0;
        z-index: 100000;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(8, 12, 24, 0.62);
        padding: 12px;
        box-sizing: border-box;
      }
      #ro-tb-modal.open {
        display: flex;
      }
      #ro-tb-panel {
        width: 100%;
        max-width: 420px;
        max-height: 90vh;
        overflow-y: auto;
        background: #162038;
        border: 1px solid rgba(164, 194, 255, 0.35);
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);
        box-sizing: border-box;
      }
      .ro-tb-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .ro-tb-title {
        font-size: 16px;
        font-weight: 800;
        color: #ffffff;
      }
      .ro-tb-close {
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #dce6ff;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        font-size: 15px;
        cursor: pointer;
      }
      .ro-tb-sec {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 11px 12px;
        margin-bottom: 10px;
      }
      .ro-tb-sec h4 {
        margin: 0 0 8px 0;
        font-size: 13px;
        color: #9ec0ff;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .ro-tb-note {
        font-size: 11px;
        color: #b7c4e0;
        margin-top: 6px;
        line-height: 1.45;
      }
      .ro-tb-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ro-tb-btn {
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(164, 194, 255, 0.25);
        background: rgba(255, 255, 255, 0.07);
        color: #eef3ff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .ro-tb-btn.active {
        background: #3a6df0;
        border-color: #79a3ff;
        color: #fff;
      }
      .ro-tb-btn.primary {
        background: #2f8f5b;
        border-color: #54c587;
      }
      .ro-tb-btn.warn {
        background: #a0473a;
        border-color: #df7b6c;
      }
      .ro-tb-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 12px;
        margin-bottom: 8px;
      }
      .ro-tb-stats {
        background: rgba(0, 0, 0, 0.25);
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 12px;
        margin-bottom: 8px;
        line-height: 1.55;
      }
      .ro-tb-stats b {
        color: #ffd573;
      }
      .ro-tb-textarea {
        width: 100%;
        box-sizing: border-box;
        margin-top: 8px;
        padding: 8px;
        border-radius: 8px;
        border: 1px solid rgba(164, 194, 255, 0.25);
        background: rgba(0, 0, 0, 0.3);
        color: #eef3ff;
        font-size: 11px;
        font-family: ui-monospace, monospace;
        resize: vertical;
        min-height: 54px;
      }
      .ro-tb-msg {
        font-size: 12px;
        margin-top: 6px;
        color: #7ee2a8;
        min-height: 16px;
      }
      .ro-tb-msg.err {
        color: #ff8e8e;
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "ro-tb-root";
    root.innerHTML = `
      <button id="ro-tb-fab" type="button">
        <span>⚙️ 工具箱</span>
        <span id="ro-tb-badge" class="off">原版</span>
      </button>
    `;
    document.body.appendChild(root);

    const modal = document.createElement("div");
    modal.id = "ro-tb-modal";
    modal.innerHTML = `
      <div id="ro-tb-panel">
        <div class="ro-tb-head">
          <div class="ro-tb-title">⚙️ 單機外掛工具箱</div>
          <button class="ro-tb-close" id="ro-tb-close" type="button">✕</button>
        </div>

        <div class="ro-tb-sec">
          <h4><span>⚡ 戰鬥倍速（全地圖即時切換）</span><span id="ro-tb-speed-cur">原版</span></h4>
          <div class="ro-tb-grid" id="ro-tb-speed-grid"></div>
          <div class="ro-tb-note">選擇「原版」即恢復遊戲預設；選擇 x1～x5 後，所有地圖（含 Tier 3／無盡之塔）於戰鬥中皆即時生效。</div>
        </div>

        <div class="ro-tb-sec">
          <h4><span>🎁 掉落率設定</span><span id="ro-tb-drop-cur">原版</span></h4>
          <div class="ro-tb-stats">
            <div>原版目前掉率：<b id="ro-tb-orig-drop">×1.00 (100%)</b></div>
            <div>實際套用掉率：<b id="ro-tb-eff-drop">×1.00 (100%)</b></div>
          </div>
          <div class="ro-tb-row">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" id="ro-tb-nopenalty" />
              <span>開倍速不扣掉落率（取消 ÷2 / ÷3）</span>
            </label>
          </div>
          <div class="ro-tb-grid" id="ro-tb-drop-grid"></div>
        </div>

        <div class="ro-tb-sec">
          <h4><span>💾 存檔下載與上傳</span></h4>
          <div class="ro-tb-grid">
            <button type="button" class="ro-tb-btn primary" id="ro-tb-dl">下載存檔 (.json)</button>
            <button type="button" class="ro-tb-btn" id="ro-tb-ul-btn">上傳存檔 (.json)</button>
            <button type="button" class="ro-tb-btn" id="ro-tb-copy">複製存檔碼</button>
            <button type="button" class="ro-tb-btn" id="ro-tb-paste">貼上代碼載入</button>
          </div>
          <input type="file" id="ro-tb-file" accept=".json,application/json" style="display:none" />
          <textarea id="ro-tb-code" class="ro-tb-textarea" placeholder="也可將存檔碼貼在這裡，再按「貼上代碼載入」…"></textarea>
          <div class="ro-tb-msg" id="ro-tb-msg"></div>
        </div>

        <div class="ro-tb-row" style="margin-bottom:0;">
          <button type="button" class="ro-tb-btn warn" id="ro-tb-reset">全部重設為原版設定</button>
          <span style="font-size:11px;color:#93a3c7;">不影響角色存檔</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const speedGrid = document.getElementById("ro-tb-speed-grid");
    const dropGrid = document.getElementById("ro-tb-drop-grid");
    const noPenaltyEl = document.getElementById("ro-tb-nopenalty");
    const msgEl = document.getElementById("ro-tb-msg");
    const codeEl = document.getElementById("ro-tb-code");
    const fileEl = document.getElementById("ro-tb-file");

    function showMsg(text, isErr = false) {
      msgEl.textContent = text;
      msgEl.className = isErr ? "ro-tb-msg err" : "ro-tb-msg";
    }

    function refreshUI() {
      const badge = document.getElementById("ro-tb-badge");
      const parts = [];
      if (state.speed !== null) parts.push(`x${state.speed}`);
      if (state.drop !== null) parts.push(`掉${state.drop}x`);
      else if (state.noSpeedPenalty) parts.push("不扣掉");
      if (parts.length > 0) {
        badge.textContent = parts.join(" · ");
        badge.classList.remove("off");
      } else {
        badge.textContent = "原版";
        badge.classList.add("off");
      }

      document.getElementById("ro-tb-speed-cur").textContent = state.speed !== null ? `x${state.speed}` : "原版";
      document.getElementById("ro-tb-drop-cur").textContent = state.drop !== null ? `手動 x${state.drop}` : state.noSpeedPenalty ? "不扣掉率" : "原版";
      noPenaltyEl.checked = state.noSpeedPenalty;

      const info = lastDifficultyInfo || estimateFromStorage();
      const eff = computeEffectiveDrop(info.dt, info.orig);
      document.getElementById("ro-tb-orig-drop").textContent = formatMult(info.orig);
      document.getElementById("ro-tb-eff-drop").textContent = formatMult(eff);

      for (const btn of speedGrid.querySelectorAll("button")) {
        const val = btn.dataset.val === "null" ? null : Number(btn.dataset.val);
        btn.classList.toggle("active", state.speed === val);
      }
      for (const btn of dropGrid.querySelectorAll("button")) {
        const val = btn.dataset.val === "null" ? null : Number(btn.dataset.val);
        btn.classList.toggle("active", state.drop === val);
      }
    }

    const speedOptions = [null, 1, 2, 3, 4, 5];
    for (const s of speedOptions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.dataset.val = String(s);
      b.textContent = s === null ? "原版" : `x${s}`;
      b.onclick = () => {
        state.speed = s;
        saveState();
        refreshUI();
      };
      speedGrid.appendChild(b);
    }

    const dropOptions = [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    for (const dVal of dropOptions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.dataset.val = String(dVal);
      b.textContent = dVal === null ? "原版" : `x${dVal}`;
      b.onclick = () => {
        state.drop = dVal;
        saveState();
        refreshUI();
      };
      dropGrid.appendChild(b);
    }

    noPenaltyEl.onchange = () => {
      state.noSpeedPenalty = noPenaltyEl.checked;
      saveState();
      refreshUI();
    };

    document.getElementById("ro-tb-fab").onclick = () => {
      refreshUI();
      modal.classList.add("open");
    };
    document.getElementById("ro-tb-close").onclick = () => modal.classList.remove("open");
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.remove("open");
    };

    document.getElementById("ro-tb-reset").onclick = () => {
      state = { ...defaultState };
      saveState();
      refreshUI();
      showMsg("已恢復為 100% 原版倍速與掉率設定。");
    };

    document.getElementById("ro-tb-dl").onclick = () => {
      try {
        const saveObj = collectGameSaves();
        const blob = new Blob([JSON.stringify(saveObj, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        a.href = url;
        a.download = `ro-survivors-save-${stamp}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showMsg(`已下載存檔（共 ${Object.keys(saveObj.keys).length} 筆資料）。`);
      } catch (err) {
        showMsg("下載失敗：" + err.message, true);
      }
    };

    document.getElementById("ro-tb-ul-btn").onclick = () => fileEl.click();
    fileEl.onchange = async () => {
      const file = fileEl.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const count = parsed?.keys ? Object.keys(parsed.keys).length : 0;
        if (!confirm(`確定要匯入此存檔嗎？（共 ${count} 筆資料，將覆蓋目前瀏覽器的進度並重新整理頁面）`)) {
          fileEl.value = "";
          return;
        }
        applyImportedSave(parsed);
        location.reload();
      } catch (err) {
        showMsg("匯入失敗：" + err.message, true);
      } finally {
        fileEl.value = "";
      }
    };

    document.getElementById("ro-tb-copy").onclick = async () => {
      try {
        const code = encodeSaveCode(collectGameSaves());
        codeEl.value = code;
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          showMsg("存檔碼已複製到剪貼簿！");
        } else {
          codeEl.select();
          showMsg("已產生存檔碼於下方文字框，請手動複製。");
        }
      } catch (err) {
        showMsg("產生存檔碼失敗：" + err.message, true);
      }
    };

    document.getElementById("ro-tb-paste").onclick = () => {
      try {
        const parsed = decodeSaveCode(codeEl.value);
        const count = parsed?.keys ? Object.keys(parsed.keys).length : 0;
        if (!confirm(`確定要載入這組存檔碼嗎？（共 ${count} 筆資料，將覆蓋目前瀏覽器的進度並重新整理頁面）`)) {
          return;
        }
        applyImportedSave(parsed);
        location.reload();
      } catch (err) {
        showMsg("存檔碼無效：" + err.message, true);
      }
    };

    refreshUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUI);
  } else {
    mountUI();
  }
})();
