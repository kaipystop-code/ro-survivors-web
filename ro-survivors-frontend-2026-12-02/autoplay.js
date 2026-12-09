(() => {
  const STORAGE_KEY = "ro-survivors.autoplay.v1";

  const defaultState = {
    enabled: false,
    mode: "all", // "all" | "win"
    delaySec: 3, // 1 | 3 | 5 | 10
    maxRuns: 0, // 0 = unlimited, or 10 | 30 | 50 | 100
    maxLosses: 3, // 0 = disabled, or 1 | 3 | 5
    autoPick: true,
    autoChest: true,
    autoDeity: true,
    wakeLock: true,
    fabPos: "bl", // "bl" | "br2" | "br" | "tr" | "tl" | "tc"
    fabIconOnly: false,
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const p = JSON.parse(raw);
      return {
        enabled: Boolean(p.enabled),
        mode: p.mode === "win" ? "win" : "all",
        delaySec: [1, 3, 5, 10].includes(Number(p.delaySec)) ? Number(p.delaySec) : 3,
        maxRuns: [0, 10, 30, 50, 100].includes(Number(p.maxRuns)) ? Number(p.maxRuns) : 0,
        maxLosses: [0, 1, 3, 5].includes(Number(p.maxLosses)) ? Number(p.maxLosses) : 3,
        autoPick: p.autoPick !== undefined ? Boolean(p.autoPick) : true,
        autoChest: p.autoChest !== undefined ? Boolean(p.autoChest) : true,
        autoDeity: p.autoDeity !== undefined ? Boolean(p.autoDeity) : true,
        wakeLock: p.wakeLock !== undefined ? Boolean(p.wakeLock) : true,
        fabPos: ["bl", "br2", "br", "tr", "tl", "tc"].includes(p.fabPos) ? p.fabPos : "bl",
        fabIconOnly: Boolean(p.fabIconOnly),
      };
    } catch {
      return { ...defaultState };
    }
  }

  let state = loadState();
  let bridge = null;
  let modalOpen = false;
  let lastStageInfo = null;
  let countdownTimer = null;
  let countdownLeftMs = 0;
  let countdownTotalMs = 0;
  let countdownStageLabel = "";
  let waitingRestartEnable = false;
  let wakeSentinel = null;

  const session = {
    runs: 0,
    wins: 0,
    losses: 0,
    lossStreak: 0,
    loot: 0,
    cards: 0,
    eggs: 0,
    lastStatus: "",
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function getLangKey() {
    let raw = "";
    try {
      raw = bridge?.getLang?.() || "";
    } catch {}
    if (!raw) {
      try {
        const s = localStorage.getItem("ro-survivors.settings.v1");
        if (s) raw = JSON.parse(s)?.lang || "";
      } catch {}
    }
    if (!raw) raw = navigator.language || "zh-TW";
    const low = String(raw).toLowerCase();
    if (low.startsWith("zh")) return "zh-TW";
    if (low.startsWith("ja")) return "ja";
    return "en";
  }

  function tl(zh, en, ja) {
    const k = getLangKey();
    return k === "zh-TW" ? zh : k === "ja" ? ja : en;
  }

  async function syncWakeLock() {
    if (!("wakeLock" in navigator) || !navigator.wakeLock?.request) return;
    const want = state.enabled && state.wakeLock && document.visibilityState === "visible";
    if (want) {
      if (wakeSentinel && !wakeSentinel.released) return;
      try {
        wakeSentinel = await navigator.wakeLock.request("screen");
        wakeSentinel.addEventListener("release", () => {
          wakeSentinel = null;
        });
      } catch {
        wakeSentinel = null;
      }
    } else if (wakeSentinel) {
      try {
        await wakeSentinel.release();
      } catch {}
      wakeSentinel = null;
    }
  }

  document.addEventListener("visibilitychange", () => {
    void syncWakeLock();
  });

  function cancelCountdown(reasonText = "") {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    countdownLeftMs = 0;
    countdownTotalMs = 0;
    waitingRestartEnable = false;
    if (reasonText) session.lastStatus = reasonText;
    updateBanner();
    refreshUI();
  }

  function isGameoverVisible() {
    const el = document.getElementById("gameover");
    return Boolean(el && !el.classList.contains("hidden"));
  }

  function isRestartButtonReady() {
    const btn = document.getElementById("btn-restart");
    return !btn || !btn.disabled;
  }

  function isAnyOverlayBlocking() {
    if (modalOpen) return true;
    const tbModal = document.getElementById("ro-tb-modal");
    if (tbModal && tbModal.classList.contains("open")) return true;
    return false;
  }

  function triggerReplayNow() {
    cancelCountdown();
    if (!bridge || typeof bridge.replayLastStage !== "function") {
      session.lastStatus = tl("尚未連接遊戲核心", "Game bridge not ready", "ゲーム本体未接続");
      refreshUI();
      return false;
    }
    const ok = bridge.replayLastStage();
    if (!ok) {
      session.lastStatus = tl("無法重開（僅支援單人一般／活動關卡）", "Cannot replay (solo stages only)", "再出撃不可（ソロステージのみ）");
      refreshUI();
      return false;
    }
    session.lastStatus = tl("已自動重開關卡", "Auto-restarted stage", "自動で再出撃しました");
    refreshUI();
    return true;
  }

  function startCountdown(stageLabel) {
    cancelCountdown();
    countdownStageLabel = stageLabel || "";
    countdownTotalMs = Math.max(1000, state.delaySec * 1000);
    countdownLeftMs = countdownTotalMs;
    waitingRestartEnable = false;

    const STEP_MS = 100;
    countdownTimer = setInterval(() => {
      if (!state.enabled) {
        cancelCountdown();
        return;
      }
      if (!isGameoverVisible()) {
        cancelCountdown();
        return;
      }
      if (isAnyOverlayBlocking()) {
        updateBanner();
        return;
      }
      if (!isRestartButtonReady()) {
        waitingRestartEnable = true;
        updateBanner();
        return;
      }
      waitingRestartEnable = false;
      countdownLeftMs = Math.max(0, countdownLeftMs - STEP_MS);
      updateBanner();
      updateFabBadge();
      if (countdownLeftMs <= 0) {
        triggerReplayNow();
      }
    }, STEP_MS);

    updateBanner();
    refreshUI();
  }

  function handleRunEnd(info) {
    if (!info) return;
    if (info.isCoop) {
      cancelCountdown(tl("多人連線不自動重開", "Skipped: Co-op run", "マルチプレイは自動再出撃対象外"));
      return;
    }
    if (info.isStory) {
      cancelCountdown(tl("劇情關卡不自動重開", "Skipped: Story stage", "ストーリーは自動再出撃対象外"));
      return;
    }

    if (state.enabled) {
      session.runs++;
      if (info.win) {
        session.wins++;
        session.lossStreak = 0;
      } else {
        session.losses++;
        session.lossStreak++;
      }
      session.loot += Number(info.lootCount) || 0;
      session.cards += Number(info.cardCount) || 0;
      session.eggs += Number(info.eggCount) || 0;
    }

    if (!state.enabled) {
      refreshUI();
      return;
    }

    if (info.abandoned) {
      cancelCountdown(tl("手動放棄，本次不自動重開", "Abandoned manually — skipped", "手動リタイアのため停止"));
      return;
    }

    if (state.mode === "win" && !info.win) {
      state.enabled = false;
      saveState();
      void syncWakeLock();
      cancelCountdown(tl("戰敗已停止循環（僅勝利重開模式）", "Stopped on defeat (Win-only mode)", "敗北したため停止（勝利時のみ再出撃）"));
      return;
    }

    if (state.maxLosses > 0 && session.lossStreak >= state.maxLosses) {
      state.enabled = false;
      saveState();
      void syncWakeLock();
      cancelCountdown(
        tl(
          `連續戰敗 ${session.lossStreak} 次，已自動停損`,
          `Stopped after ${session.lossStreak} consecutive defeats`,
          `${session.lossStreak}回連続敗北のため自動停止`
        )
      );
      return;
    }

    if (state.maxRuns > 0 && session.runs >= state.maxRuns) {
      state.enabled = false;
      saveState();
      void syncWakeLock();
      cancelCountdown(
        tl(
          `已達成目標場次（${session.runs}/${state.maxRuns}）`,
          `Target runs reached (${session.runs}/${state.maxRuns})`,
          `目標回数に到達しました（${session.runs}/${state.maxRuns}）`
        )
      );
      return;
    }

    const stageLabel = info.stageName || (bridge?.stageName ? bridge.stageName(info.stageId) : info.stageId) || "";
    startCountdown(stageLabel);
  }

  window.__roAutoplay = {
    bind(api) {
      bridge = api || null;
      refreshUI();
    },
    isPaused() {
      return modalOpen;
    },
    shouldAutoDeity() {
      return Boolean(state.enabled && state.autoDeity);
    },
    onStageStart(info) {
      lastStageInfo = info || null;
      cancelCountdown();
      void syncWakeLock();
      refreshUI();
    },
    onTick(game) {
      if (!game || !state.enabled) return;
      if (game.state === "playing") {
        if (state.autoPick && !game.autoPick) game.autoPick = true;
        if (state.autoChest && !game.autoChest) game.autoChest = true;
      }
    },
    onRunEnd(info) {
      handleRunEnd(info);
    },
    getState() {
      return { ...state };
    },
  };

  let uiReady = false;
  let fabRoot = null;
  let fabBtn = null;
  let fabLabel = null;
  let fabBadge = null;
  let fabDot = null;
  let modalEl = null;
  let bannerEl = null;
  let bannerTextEl = null;
  let bannerBarEl = null;
  let toggleMainBtn = null;
  let replayNowBtn = null;
  let resetStatsBtn = null;
  let statsBoxEl = null;
  let statusNoteEl = null;
  let modeGrid = null;
  let delayGrid = null;
  let runsGrid = null;
  let lossGrid = null;
  let posGrid = null;
  let chkAutoPick = null;
  let chkAutoChest = null;
  let chkAutoDeity = null;
  let chkWakeLock = null;
  let chkFabIconOnly = null;

  function updateFabBadge() {
    if (!fabBtn || !fabBadge || !fabDot) return;
    fabBtn.classList.toggle("ap-on", state.enabled);
    fabBtn.classList.toggle("icon-only", state.fabIconOnly);
    fabDot.style.display = state.fabIconOnly && state.enabled ? "block" : "none";

    if (countdownTimer && countdownLeftMs > 0) {
      const sec = Math.ceil(countdownLeftMs / 1000);
      fabBadge.textContent = `${sec}s`;
      fabBadge.classList.remove("off");
    } else if (state.enabled) {
      fabBadge.textContent = session.runs > 0 ? `ON #${session.runs}` : "ON";
      fabBadge.classList.remove("off");
    } else {
      fabBadge.textContent = tl("關閉", "OFF", "OFF");
      fabBadge.classList.add("off");
    }
  }

  function updateBanner() {
    if (!bannerEl || !bannerTextEl || !bannerBarEl) return;
    if (!countdownTimer || !state.enabled) {
      bannerEl.classList.remove("show");
      return;
    }
    bannerEl.classList.add("show");
    const sec = Math.max(0, Math.ceil(countdownLeftMs / 1000));
    const nextRun = session.runs + 1;
    const capText = state.maxRuns > 0 ? `${nextRun}/${state.maxRuns}` : `#${nextRun}`;
    const stgPart = countdownStageLabel ? `「${countdownStageLabel}」` : "";
    if (waitingRestartEnable) {
      bannerTextEl.textContent = tl(
        `⏳ 等待結算完成後自動重開${stgPart}…`,
        `⏳ Waiting for settlement before replaying ${countdownStageLabel}…`,
        `⏳ 集計完了後に自動再出撃します${stgPart}…`
      );
    } else if (isAnyOverlayBlocking()) {
      bannerTextEl.textContent = tl(
        `⏸ 設定開啟中，倒數已暫停（${sec}s）`,
        `⏸ Countdown paused while menu is open (${sec}s)`,
        `⏸ メニュー表示中のため一時停止（${sec}s）`
      );
    } else {
      bannerTextEl.textContent = tl(
        `🔁 ${sec} 秒後自動重開${stgPart}（第 ${capText} 場）`,
        `🔁 Replaying ${countdownStageLabel || "stage"} in ${sec}s (Run ${capText})`,
        `🔁 ${sec}秒後に自動再出撃${stgPart}（${capText}回目）`
      );
    }
    const pct = countdownTotalMs > 0 ? Math.max(0, Math.min(100, (countdownLeftMs / countdownTotalMs) * 100)) : 0;
    bannerBarEl.style.width = `${pct}%`;
  }

  function setActiveGrid(container, val) {
    if (!container) return;
    const target = String(val);
    for (const btn of container.querySelectorAll("button")) {
      btn.classList.toggle("active", btn.dataset.val === target);
    }
  }

  function getLastStageLabel() {
    if (!lastStageInfo || !lastStageInfo.stageId) {
      return tl("尚未記錄（請先進入一次單人關卡）", "None yet (enter a solo stage first)", "未記録（まずソロステージへ出撃）");
    }
    if (lastStageInfo.isCoop) return tl("多人連線（不支援循環）", "Co-op (not supported)", "マルチプレイ（非対応）");
    if (lastStageInfo.isEndless) return tl("無盡之塔（不支援循環）", "Endless Tower (not supported)", "エンドレスタワー（非対応）");
    if (lastStageInfo.isStory) return tl("劇情關卡（不支援循環）", "Story stage (not supported)", "ストーリー（非対応）");
    return bridge?.stageName ? bridge.stageName(lastStageInfo.stageId) : lastStageInfo.stageId;
  }

  function canReplayCurrent() {
    return Boolean(
      bridge &&
        lastStageInfo &&
        lastStageInfo.charId &&
        lastStageInfo.stageId &&
        !lastStageInfo.isCoop &&
        !lastStageInfo.isEndless &&
        !lastStageInfo.isStory
    );
  }

  function applyI18n() {
    if (!uiReady) return;
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    const setChkLabel = (id, html) => {
      const inp = document.getElementById(id);
      const sp = inp?.nextElementSibling;
      if (sp) sp.innerHTML = html;
    };

    if (fabLabel) {
      fabLabel.textContent = state.fabIconOnly ? "🔁" : tl("🔁 自動重開", "🔁 Auto-Loop", "🔁 自動周回");
    }
    setText("ro-ap-title", tl("🔁 結算自動重開（獨立模組）", "🔁 Auto-Restart Loop", "🔁 自動周回（独立モジュール）"));
    setText("ro-ap-sec-loop", tl("循環重開規則", "Auto-Restart Rules", "自動再出撃ルール"));
    setText("ro-ap-sec-assist", tl("防卡關與手機輔助", "Anti-Stall & Mobile Assist", "停止防止・スマホ補助"));
    setText("ro-ap-sec-stats", tl("本輪循環戰績", "Session Stats", "周回戦績"));
    setText("ro-ap-sec-ui", tl("按鈕外觀與位置", "Button Style & Position", "ボタン表示・位置"));
    setText("ro-ap-lbl-mode", tl("重開條件：", "Trigger:", "再出撃条件:"));
    setText("ro-ap-lbl-delay", tl("結算倒數：", "Delay:", "待機秒数:"));
    setText("ro-ap-lbl-runs", tl("目標場次上限：", "Max Runs:", "上限回数:"));
    setText("ro-ap-lbl-loss", tl("連續戰敗停損：", "Stop on Defeat Streak:", "連敗ストップ:"));
    setText("ro-ap-lbl-pos", tl("按鈕位置：", "Button Pos:", "ボタン位置:"));
    setText("ro-ap-close-bottom", tl("關閉（ESC）", "Close (ESC)", "閉じる（ESC）"));
    setText("ro-ap-banner-now", tl("立即重開", "Replay Now", "今すぐ再出撃"));
    setText("ro-ap-banner-stop", tl("停止循環", "Stop Loop", "周回停止"));

    setChkLabel(
      "ro-ap-autopick",
      tl(
        "<b>自動啟用內建自動選技</b>（進場自動開啟 autoPick，避免升級彈窗卡住）",
        "<b>Auto-enable Auto-Pick Skills</b> (avoids level-up popup stalls)",
        "<b>スキル自動選択を自動ON</b>（レベルアップ画面での停止を防止）"
      )
    );
    setChkLabel(
      "ro-ap-autochest",
      tl(
        "<b>自動啟用內建自動開寶箱</b>（進場自動開啟 autoChest，免手動點寶箱）",
        "<b>Auto-enable Auto-Chest</b> (avoids chest popup stalls)",
        "<b>宝箱自動選択を自動ON</b>（宝箱画面での停止を防止）"
      )
    );
    setChkLabel(
      "ro-ap-autodeity",
      tl(
        "<b>自動選神明（Deity）</b>（出現神明選擇時自動選第一張）",
        "<b>Auto-Pick Deity</b> (auto-selects first Deity option)",
        "<b>Deity自動選択</b>（Deity選択時に1番目を自動選択）"
      )
    );
    setChkLabel(
      "ro-ap-wakelock",
      tl(
        "<b>手機螢幕常亮（防鎖屏）</b>（循環開啟時防止自動休眠，關閉即釋放）",
        "<b>Keep Screen Awake</b> (Wake Lock while loop is active)",
        "<b>画面スリープ防止</b>（周回ON中は画面を点灯維持）"
      )
    );
    setChkLabel(
      "ro-ap-icon-only",
      tl(
        "<b>按鈕只顯示圖示（迷你圓鈕，不擋畫面）</b>",
        "<b>Icon-only Mini Button</b> (compact circle)",
        "<b>アイコンのみ表示</b>（コンパクト丸ボタン）"
      )
    );

    if (modeGrid) {
      for (const b of modeGrid.querySelectorAll("button")) {
        b.textContent =
          b.dataset.val === "all"
            ? tl("勝敗皆重開", "Win & Defeat", "勝敗問わず")
            : tl("僅勝利重開", "Win Only", "勝利時のみ");
      }
    }
    if (delayGrid) {
      for (const b of delayGrid.querySelectorAll("button")) {
        b.textContent = `${b.dataset.val}${tl("秒", "s", "秒")}`;
      }
    }
    if (runsGrid) {
      for (const b of runsGrid.querySelectorAll("button")) {
        b.textContent =
          b.dataset.val === "0"
            ? tl("無限", "Unlimited", "無制限")
            : `${b.dataset.val}${tl("場", "", "回")}`;
      }
    }
    if (lossGrid) {
      for (const b of lossGrid.querySelectorAll("button")) {
        b.textContent =
          b.dataset.val === "0"
            ? tl("關閉", "Off", "無効")
            : `${b.dataset.val}${tl("次", "x", "連敗")}`;
      }
    }
    if (posGrid) {
      const posNames = {
        bl: ["左下", "Bot-L", "左下"],
        br2: ["右下(上)", "Bot-R(Up)", "右下(上)"],
        br: ["右下", "Bot-R", "右下"],
        tr: ["右上", "Top-R", "右上"],
        tl: ["左上", "Top-L", "左上"],
        tc: ["中上", "Top-C", "上中央"],
      };
      for (const b of posGrid.querySelectorAll("button")) {
        const pn = posNames[b.dataset.val];
        if (pn) b.textContent = tl(...pn);
      }
    }

    if (replayNowBtn) {
      replayNowBtn.textContent = tl("🔁 立即重開上一關", "🔁 Replay Last Stage", "🔁 前回のステージを再出撃");
    }
    if (resetStatsBtn) {
      resetStatsBtn.textContent = tl("歸零戰績", "Reset Stats", "戦績リセット");
    }
  }

  function refreshUI() {
    if (!uiReady) return;
    applyI18n();

    if (fabRoot) {
      fabRoot.className = `pos-${state.fabPos}`;
    }
    updateFabBadge();
    updateBanner();

    if (toggleMainBtn) {
      toggleMainBtn.className = `ro-ap-btn ro-ap-main-toggle ${state.enabled ? "warn" : "primary"}`;
      toggleMainBtn.textContent = state.enabled
        ? tl("⏹ 停止結算自動重開循環", "⏹ Stop Auto-Restart Loop", "⏹ 自動周回を停止")
        : tl("▶ 開啟結算自動重開循環", "▶ Start Auto-Restart Loop", "▶ 自動周回を開始");
    }

    setActiveGrid(modeGrid, state.mode);
    setActiveGrid(delayGrid, state.delaySec);
    setActiveGrid(runsGrid, state.maxRuns);
    setActiveGrid(lossGrid, state.maxLosses);
    setActiveGrid(posGrid, state.fabPos);

    if (chkAutoPick) chkAutoPick.checked = state.autoPick;
    if (chkAutoChest) chkAutoChest.checked = state.autoChest;
    if (chkAutoDeity) chkAutoDeity.checked = state.autoDeity;
    if (chkWakeLock) chkWakeLock.checked = state.wakeLock;
    if (chkFabIconOnly) chkFabIconOnly.checked = state.fabIconOnly;

    if (replayNowBtn) {
      replayNowBtn.disabled = !canReplayCurrent();
    }

    if (statsBoxEl) {
      const capStr = state.maxRuns > 0 ? ` / ${state.maxRuns}` : "";
      statsBoxEl.innerHTML = [
        `${tl("鎖定關卡", "Stage", "対象ステージ")}：<b>${getLastStageLabel()}</b>`,
        `${tl("完成場次", "Runs", "周回数")}：<b>${session.runs}${capStr}</b>（${tl("勝", "W", "勝")} <b>${session.wins}</b> / ${tl("敗", "L", "敗")} <b>${session.losses}</b>${session.lossStreak > 0 ? ` · ${tl("連敗", "Streak", "連敗")} <b>${session.lossStreak}</b>` : ""}）`,
        `${tl("累計掉落", "Loot", "累計ドロップ")}：${tl("裝備", "Gear", "装備")} <b>${session.loot}</b> · ${tl("卡片", "Cards", "カード")} <b>${session.cards}</b> · ${tl("寵物蛋", "Eggs", "卵")} <b>${session.eggs}</b>`,
      ].join("<br>");
    }

    if (statusNoteEl) {
      const wakeOk = "wakeLock" in navigator && Boolean(navigator.wakeLock?.request);
      const wakeInfo = !wakeOk
        ? tl("（此瀏覽器不支援 Wake Lock，請手動調長螢幕休眠時間）", "(Wake Lock unsupported in this browser)", "（このブラウザはWake Lock非対応）")
        : "";
      statusNoteEl.textContent = session.lastStatus
        ? `${tl("狀態", "Status", "状態")}：${session.lastStatus}${wakeInfo ? " " + wakeInfo : ""}`
        : tl(
            "進入任一單人關卡後，結算畫面會自動倒數並重開同一關卡與難度（手機請保持前景開啟）。",
            "After entering any solo stage, the summary screen auto-replays the same stage & difficulty (keep browser in foreground on mobile).",
            "ソロステージ出撃後、リザルト画面から自動で同じステージ・難易度を再出撃します（スマホは画面を前面に維持）。"
          ) + (wakeInfo ? " " + wakeInfo : "");
    }
  }

  function mountUI() {
    if (document.getElementById("ro-ap-root")) return;

    const style = document.createElement("style");
    style.textContent = `
      #ro-ap-root {
        position: fixed;
        z-index: 99998;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
        user-select: none;
        -webkit-user-select: none;
      }
      #ro-ap-root.pos-bl { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); left: calc(12px + env(safe-area-inset-left, 0px)); }
      #ro-ap-root.pos-br { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-br2 { bottom: calc(60px + env(safe-area-inset-bottom, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-tr { top: calc(10px + env(safe-area-inset-top, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-tl { top: calc(10px + env(safe-area-inset-top, 0px)); left: calc(12px + env(safe-area-inset-left, 0px)); }
      #ro-ap-root.pos-tc { top: calc(8px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); }

      #ro-ap-fab {
        display: inline-flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        padding: 5px 9px;
        border-radius: 10px;
        border: 1px solid rgba(173, 200, 255, 0.45);
        background: rgba(18, 28, 52, 0.86);
        color: #f4f7ff;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.2;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        position: relative;
      }
      #ro-ap-fab.ap-on {
        border-color: rgba(84, 197, 135, 0.85);
        box-shadow: 0 0 12px rgba(47, 143, 91, 0.55), 0 4px 14px rgba(0, 0, 0, 0.35);
      }
      #ro-ap-fab:hover {
        background: rgba(28, 44, 80, 0.95);
      }
      #ro-ap-fab.icon-only {
        width: 34px;
        height: 34px;
        padding: 0;
        border-radius: 50%;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      }
      #ro-ap-fab.icon-only #ro-ap-badge {
        display: none;
      }
      #ro-ap-fab-dot {
        position: absolute;
        top: -3px;
        right: -3px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #3ee287;
        border: 1.5px solid #fff;
        box-shadow: 0 0 6px rgba(62, 226, 135, 0.9);
        pointer-events: none;
        display: none;
      }
      #ro-ap-badge {
        font-size: 10px;
        padding: 1px 5px;
        border-radius: 999px;
        background: #2f8f5b;
        color: #fff;
      }
      #ro-ap-badge.off {
        background: rgba(255, 255, 255, 0.16);
        color: #cbd5f0;
      }

      #ro-ap-banner {
        position: fixed;
        left: 50%;
        bottom: calc(16px + env(safe-area-inset-bottom, 0px));
        transform: translateX(-50%);
        width: calc(100vw - 24px);
        max-width: 420px;
        z-index: 100002;
        display: none;
        flex-direction: column;
        gap: 8px;
        padding: 11px 13px;
        border-radius: 12px;
        background: rgba(22, 32, 56, 0.96);
        border: 1px solid rgba(84, 197, 135, 0.7);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
        box-sizing: border-box;
      }
      #ro-ap-banner.show {
        display: flex;
      }
      #ro-ap-banner-text {
        font-size: 13px;
        font-weight: 700;
        color: #ffffff;
        line-height: 1.35;
      }
      .ro-ap-prog-wrap {
        width: 100%;
        height: 5px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.14);
        overflow: hidden;
      }
      #ro-ap-banner-bar {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #3ee287, #ffd573);
        transition: width 0.1s linear;
      }
      .ro-ap-banner-acts {
        display: flex;
        gap: 8px;
      }
      .ro-ap-banner-acts .ro-ap-btn {
        flex: 1;
        padding: 8px 10px;
        font-size: 13px;
      }

      #ro-ap-modal {
        position: fixed;
        inset: 0;
        z-index: 100001;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(8, 12, 24, 0.62);
        padding: 12px;
        box-sizing: border-box;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
      }
      #ro-ap-modal.open {
        display: flex;
      }
      #ro-ap-panel {
        width: 100%;
        max-width: 440px;
        max-height: 90vh;
        overflow-y: auto;
        background: #162038;
        border: 1px solid rgba(164, 194, 255, 0.35);
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);
        box-sizing: border-box;
      }
      .ro-ap-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .ro-ap-title {
        font-size: 16px;
        font-weight: 800;
        color: #ffffff;
      }
      .ro-ap-close {
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #dce6ff;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        font-size: 15px;
        cursor: pointer;
      }
      .ro-ap-main-toggle {
        width: 100%;
        padding: 10px 12px !important;
        font-size: 14px !important;
        margin-bottom: 10px;
      }
      .ro-ap-sec {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 11px 12px;
        margin-bottom: 10px;
      }
      .ro-ap-sec h4 {
        margin: 0 0 8px 0;
        font-size: 13px;
        color: #9ec0ff;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .ro-ap-sub-lbl {
        font-size: 11.5px;
        color: #b7c4e0;
        margin: 8px 0 4px 0;
      }
      .ro-ap-sub-lbl:first-of-type {
        margin-top: 0;
      }
      .ro-ap-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ro-ap-btn {
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(164, 194, 255, 0.25);
        background: rgba(255, 255, 255, 0.07);
        color: #eef3ff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .ro-ap-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .ro-ap-btn.active {
        background: #3a6df0;
        border-color: #79a3ff;
        color: #fff;
      }
      .ro-ap-btn.primary {
        background: #2f8f5b;
        border-color: #54c587;
        color: #fff;
      }
      .ro-ap-btn.warn {
        background: #a0473a;
        border-color: #df7b6c;
        color: #fff;
      }
      .ro-ap-chk {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        font-size: 12px;
        line-height: 1.4;
        margin-bottom: 7px;
        cursor: pointer;
        color: #eef3ff;
      }
      .ro-ap-chk:last-child {
        margin-bottom: 0;
      }
      .ro-ap-chk input {
        margin-top: 2px;
      }
      .ro-ap-stats {
        background: rgba(0, 0, 0, 0.25);
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 12px;
        margin-bottom: 8px;
        line-height: 1.6;
      }
      .ro-ap-stats b {
        color: #ffd573;
      }
      .ro-ap-note {
        font-size: 11px;
        color: #b7c4e0;
        margin-top: 6px;
        line-height: 1.45;
      }
    `;
    document.head.appendChild(style);

    fabRoot = document.createElement("div");
    fabRoot.id = "ro-ap-root";
    fabRoot.innerHTML = `
      <button id="ro-ap-fab" type="button">
        <span id="ro-ap-fab-label">🔁 自動重開</span>
        <span id="ro-ap-badge" class="off">關閉</span>
        <span id="ro-ap-fab-dot"></span>
      </button>
    `;
    document.body.appendChild(fabRoot);

    bannerEl = document.createElement("div");
    bannerEl.id = "ro-ap-banner";
    bannerEl.innerHTML = `
      <div id="ro-ap-banner-text"></div>
      <div class="ro-ap-prog-wrap"><div id="ro-ap-banner-bar"></div></div>
      <div class="ro-ap-banner-acts">
        <button type="button" class="ro-ap-btn primary" id="ro-ap-banner-now">立即重開</button>
        <button type="button" class="ro-ap-btn warn" id="ro-ap-banner-stop">停止循環</button>
      </div>
    `;
    document.body.appendChild(bannerEl);

    modalEl = document.createElement("div");
    modalEl.id = "ro-ap-modal";
    modalEl.innerHTML = `
      <div id="ro-ap-panel">
        <div class="ro-ap-head">
          <div class="ro-ap-title" id="ro-ap-title">🔁 結算自動重開（獨立模組）</div>
          <button type="button" class="ro-ap-close" id="ro-ap-close">✕</button>
        </div>

        <button type="button" class="ro-ap-btn primary ro-ap-main-toggle" id="ro-ap-toggle-main">▶ 開啟結算自動重開循環</button>

        <div class="ro-ap-sec">
          <h4 id="ro-ap-sec-loop">循環重開規則</h4>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-mode">重開條件：</div>
          <div class="ro-ap-grid" id="ro-ap-mode-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-delay">結算倒數：</div>
          <div class="ro-ap-grid" id="ro-ap-delay-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-runs">目標場次上限：</div>
          <div class="ro-ap-grid" id="ro-ap-runs-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-loss">連續戰敗停損：</div>
          <div class="ro-ap-grid" id="ro-ap-loss-grid"></div>
        </div>

        <div class="ro-ap-sec">
          <h4 id="ro-ap-sec-assist">防卡關與手機輔助</h4>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autopick" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autochest" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autodeity" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-wakelock" /><span></span></label>
        </div>

        <div class="ro-ap-sec">
          <h4 id="ro-ap-sec-stats">本輪循環戰績</h4>
          <div class="ro-ap-stats" id="ro-ap-stats-box"></div>
          <div class="ro-ap-grid">
            <button type="button" class="ro-ap-btn primary" id="ro-ap-replay-now">🔁 立即重開上一關</button>
            <button type="button" class="ro-ap-btn" id="ro-ap-reset-stats">歸零戰績</button>
          </div>
          <div class="ro-ap-note" id="ro-ap-status-note"></div>
        </div>

        <div class="ro-ap-sec">
          <h4 id="ro-ap-sec-ui">按鈕外觀與位置</h4>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-pos">按鈕位置：</div>
          <div class="ro-ap-grid" id="ro-ap-pos-grid" style="margin-bottom:8px;"></div>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-icon-only" /><span></span></label>
        </div>

        <button type="button" class="ro-ap-btn" id="ro-ap-close-bottom" style="width:100%;padding:8px;">關閉（ESC）</button>
      </div>
    `;
    document.body.appendChild(modalEl);

    fabBtn = document.getElementById("ro-ap-fab");
    fabLabel = document.getElementById("ro-ap-fab-label");
    fabBadge = document.getElementById("ro-ap-badge");
    fabDot = document.getElementById("ro-ap-fab-dot");
    bannerTextEl = document.getElementById("ro-ap-banner-text");
    bannerBarEl = document.getElementById("ro-ap-banner-bar");
    toggleMainBtn = document.getElementById("ro-ap-toggle-main");
    replayNowBtn = document.getElementById("ro-ap-replay-now");
    resetStatsBtn = document.getElementById("ro-ap-reset-stats");
    statsBoxEl = document.getElementById("ro-ap-stats-box");
    statusNoteEl = document.getElementById("ro-ap-status-note");
    modeGrid = document.getElementById("ro-ap-mode-grid");
    delayGrid = document.getElementById("ro-ap-delay-grid");
    runsGrid = document.getElementById("ro-ap-runs-grid");
    lossGrid = document.getElementById("ro-ap-loss-grid");
    posGrid = document.getElementById("ro-ap-pos-grid");
    chkAutoPick = document.getElementById("ro-ap-autopick");
    chkAutoChest = document.getElementById("ro-ap-autochest");
    chkAutoDeity = document.getElementById("ro-ap-autodeity");
    chkWakeLock = document.getElementById("ro-ap-wakelock");
    chkFabIconOnly = document.getElementById("ro-ap-icon-only");

    function buildButtons(container, values, onSelect) {
      for (const v of values) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ro-ap-btn";
        b.dataset.val = String(v);
        b.onclick = () => {
          onSelect(v);
          saveState();
          refreshUI();
        };
        container.appendChild(b);
      }
    }

    buildButtons(modeGrid, ["all", "win"], (v) => { state.mode = v; });
    buildButtons(delayGrid, [1, 3, 5, 10], (v) => { state.delaySec = v; });
    buildButtons(runsGrid, [0, 10, 30, 50, 100], (v) => { state.maxRuns = v; });
    buildButtons(lossGrid, [0, 1, 3, 5], (v) => { state.maxLosses = v; });
    buildButtons(posGrid, ["bl", "br2", "br", "tr", "tl", "tc"], (v) => { state.fabPos = v; });

    chkAutoPick.onchange = () => { state.autoPick = chkAutoPick.checked; saveState(); refreshUI(); };
    chkAutoChest.onchange = () => { state.autoChest = chkAutoChest.checked; saveState(); refreshUI(); };
    chkAutoDeity.onchange = () => { state.autoDeity = chkAutoDeity.checked; saveState(); refreshUI(); };
    chkWakeLock.onchange = () => { state.wakeLock = chkWakeLock.checked; saveState(); void syncWakeLock(); refreshUI(); };
    chkFabIconOnly.onchange = () => { state.fabIconOnly = chkFabIconOnly.checked; saveState(); refreshUI(); };

    const openModal = () => {
      modalOpen = true;
      refreshUI();
      modalEl.classList.add("open");
    };
    const closeModal = () => {
      modalOpen = false;
      modalEl.classList.remove("open");
      updateBanner();
    };

    toggleMainBtn.onclick = () => {
      state.enabled = !state.enabled;
      if (!state.enabled) {
        cancelCountdown(tl("已手動停止循環", "Loop stopped manually", "手動で周回を停止しました"));
      } else {
        session.lossStreak = 0;
        session.lastStatus = tl("循環已開啟，等待關卡結算", "Loop enabled — waiting for stage end", "周回ON・リザルト待機中");
        if (isGameoverVisible() && canReplayCurrent()) {
          startCountdown(getLastStageLabel());
        }
      }
      saveState();
      void syncWakeLock();
      refreshUI();
    };

    replayNowBtn.onclick = () => {
      closeModal();
      triggerReplayNow();
    };

    resetStatsBtn.onclick = () => {
      session.runs = 0;
      session.wins = 0;
      session.losses = 0;
      session.lossStreak = 0;
      session.loot = 0;
      session.cards = 0;
      session.eggs = 0;
      session.lastStatus = tl("戰績已歸零", "Session stats cleared", "戦績をリセットしました");
      refreshUI();
    };

    document.getElementById("ro-ap-banner-now").onclick = () => {
      triggerReplayNow();
    };
    document.getElementById("ro-ap-banner-stop").onclick = () => {
      state.enabled = false;
      saveState();
      void syncWakeLock();
      cancelCountdown(tl("已停止循環", "Loop stopped", "周回を停止しました"));
    };

    fabBtn.onclick = openModal;
    document.getElementById("ro-ap-close").onclick = closeModal;
    document.getElementById("ro-ap-close-bottom").onclick = closeModal;
    modalEl.onclick = (e) => {
      if (e.target === modalEl) closeModal();
    };
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalOpen) closeModal();
    });

    const btnRestart = document.getElementById("btn-restart");
    if (btnRestart) {
      btnRestart.addEventListener("click", () => {
        if (countdownTimer) {
          cancelCountdown(tl("已手動返回，取消本次倒數", "Returned manually — countdown canceled", "手動で戻ったためカウント解除"));
        }
      });
    }

    uiReady = true;
    refreshUI();
    void syncWakeLock();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUI, { once: true });
  } else {
    mountUI();
  }
})();
