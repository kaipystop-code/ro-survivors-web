(() => {
  const STORAGE_KEY = "ro-survivors.autoplay.v1";

  const ASPECT_DEFS = [
    { key: "dmg", zh: "傷害", en: "DMG", ja: "ダメ" },
    { key: "cd", zh: "冷卻", en: "CDR", ja: "CT短縮" },
    { key: "count", zh: "數量", en: "Qty", ja: "数" },
    { key: "targets", zh: "目標", en: "Targets", ja: "対象" },
    { key: "area", zh: "範圍", en: "Area", ja: "範囲" },
    { key: "pierce", zh: "貫穿", en: "Pierce", ja: "貫通" },
    { key: "duration", zh: "持續", en: "Dur", ja: "持続" },
    { key: "effect", zh: "特效", en: "Effect", ja: "効果" },
  ];
  const VALID_ASPECTS = new Set(ASPECT_DEFS.map((a) => a.key));

  const QUALITY_COLORS = ["#eef3ff", "#7ee2a8", "#6eb5ff", "#c78cff", "#ffd573", "#ff7b6b"];

  const defaultState = {
    enabled: false,
    mode: "all", // "all" | "win"
    delaySec: 3, // 1 | 3 | 5 | 10
    maxRuns: 0, // 0 = unlimited, or 1 | 10 | 30 | 50 | 100
    reviveMode: "skip", // "skip" | "revive" | "manual"
    lootPins: {
      mvp: true,
      mini: true,
      card: false,
      egg: false,
      r4: true,
      r13: true,
      l4: false,
      l13: false,
    },
    lootPinnedOnly: false,
    saverMute: true,
    maxLosses: 3, // 0 = disabled, or 1 | 3 | 5
    maxMinutes: 0, // 0 = unlimited, or 15 | 30 | 60 | 120
    vibrateOnCard: true,
    stopOnCard: false,
    stopLowBattery: true,
    autoPick: true,
    autoChest: true,
    autoDeity: true,
    popupPick: false,
    pickStrategy: "balanced", // "vanilla" | "balanced" | "dps" | "survive"
    classScripts: {}, // { [classId]: { priority: string[], avoid: string[], aspects: string[] } }
    autoBell: true,
    autoRaidGate: true,
    autoDodge: true,
    crowdEscape: "urgent",
    autoT3Totem: "nearest",
    engageStyle: "auto",
    autoPickup: true,
    pickMeat: true,
    pickMagnet: true,
    pickChest: true,
    wakeLock: true,
    fabPos: "bl", // "bl" | "br2" | "br" | "tr" | "tl" | "tc"
    fabIconOnly: false,
    fabQuickToggle: true,
    fabQuickSaver: true,
    fabLayout: "auto",
    autoSellEnabled: false,
    autoSellScope: "new",
    autoSellTiers: { q0: true, q1: true, q2: true, q3: true, l1: false, l2: false, l3: false, l4: false, r3: false, r4: false },
  };

  function sanitizeScript(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const priority = Array.isArray(s.priority) ? [...new Set(s.priority.filter((x) => typeof x === "string" && x))] : [];
    const priSet = new Set(priority);
    const selected = Array.isArray(s.selected)
      ? [...new Set(s.selected.filter((x) => typeof x === "string" && x && !priSet.has(x)))]
      : [];
    const selSet = new Set(selected);
    const avoid = Array.isArray(s.avoid)
      ? [...new Set(s.avoid.filter((x) => typeof x === "string" && x && !priSet.has(x) && !selSet.has(x)))]
      : [];
    const aspects = Array.isArray(s.aspects)
      ? [...new Set(s.aspects.filter((x) => VALID_ASPECTS.has(x)))]
      : [];
    const mustAspects = Array.isArray(s.mustAspects)
      ? [...new Set(s.mustAspects.filter((x) => VALID_ASPECTS.has(x)))]
      : [];
    const clampInt = (v, def, min, max) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : def;
    };
    const chestTargets = {};
    if (s.chestTargets && typeof s.chestTargets === "object") {
      for (const [slotId, itemId] of Object.entries(s.chestTargets)) {
        if (typeof slotId === "string" && slotId && slotId !== "skill" && typeof itemId === "string" && itemId) {
          chestTargets[slotId] = itemId;
        }
      }
    }
    const chestPriority = {};
    if (s.chestPriority && typeof s.chestPriority === "object") {
      for (const [slotId, pri] of Object.entries(s.chestPriority)) {
        if (typeof slotId === "string" && slotId && slotId !== "skill") {
          chestPriority[slotId] = clampInt(pri, 1, 1, 5);
        }
      }
    }
    const validBanStats = new Set(["", "pickup", "discovery", "crit", "haste"]);
    const chestBanishSlots = {};
    if (s.chestBanishSlots && typeof s.chestBanishSlots === "object") {
      for (const [slotId, rule] of Object.entries(s.chestBanishSlots)) {
        if (typeof slotId === "string" && slotId && slotId !== "skill" && rule && typeof rule === "object" && rule.enabled) {
          const st = validBanStats.has(rule.stat) ? rule.stat : "";
          const defVal = st === "pickup" ? 20 : st === "discovery" ? 300 : st === "crit" ? 50 : st === "haste" ? 40 : 0;
          chestBanishSlots[slotId] = {
            enabled: true,
            stat: st,
            val: clampInt(rule.val, defVal, 0, 9999),
          };
        }
      }
    }
    const chestStopRules = {};
    const addStop = (slotId, st, val) => {
      if (typeof slotId !== "string" || !slotId || slotId === "skill" || !st || !validBanStats.has(st)) return;
      const defVal = st === "pickup" ? 20 : st === "discovery" ? 300 : st === "crit" ? 50 : st === "haste" ? 40 : 0;
      chestStopRules[slotId] = { stat: st, val: clampInt(val, defVal, 0, 9999) };
    };
    if (s.chestStopRules && typeof s.chestStopRules === "object") {
      for (const [slotId, r] of Object.entries(s.chestStopRules)) if (r && typeof r === "object") addStop(slotId, r.stat, r.val);
    }
    for (const [slotId, r] of Object.entries(chestBanishSlots)) if (r.stat && !chestStopRules[slotId]) addStop(slotId, r.stat, r.val);
    return {
      selected,
      priority,
      avoid,
      aspects,
      mustAspects,
      skillOverRarity: Boolean(s.skillOverRarity),
      autoBanishBasic: Boolean(s.autoBanishBasic),
      coreSingleReroll: Boolean(s.coreSingleReroll),
      rerollReserve: clampInt(s.rerollReserve, 0, 0, 5),
      unlockAllFirst: Boolean(s.unlockAllFirst),
      coreMaxLead: [0, 2, 3, 5].includes(Number(s.coreMaxLead)) ? Number(s.coreMaxLead) : 0,
      deitySkill: typeof s.deitySkill === "string" ? s.deitySkill : "",
      chestTargets,
      chestPriority,
      chestBanishSlots,
      chestStopRules,
      chestFocus: Boolean(s.chestFocus),
      chestFillEmptyFirst: Boolean(s.chestFillEmptyFirst),
      chestRefineSoftCap: [0, 3, 5, 8].includes(Number(s.chestRefineSoftCap)) ? Number(s.chestRefineSoftCap) : 0,
      chestMaxSingleReroll: clampInt(s.chestMaxSingleReroll, 2, 0, 5),
      chestMaxAllReroll: clampInt(s.chestMaxAllReroll, 1, 0, 3),
    };
  }

  function countScriptBans(sc, validSkillIds) {
    if (!sc) return { skill: 0, chest: 0, total: 0 };
    const avoidList = Array.isArray(sc.avoid) ? sc.avoid : [];
    const validAvoidCount = validSkillIds instanceof Set
      ? avoidList.filter((id) => validSkillIds.has(id)).length
      : avoidList.length;
    const skill = validAvoidCount + (sc.autoBanishBasic ? 1 : 0);
    const chest = Object.values(sc.chestBanishSlots || {}).filter((r) => r && r.enabled).length;
    return { skill, chest, total: skill + chest };
  }

  function hasScriptConfig(sc) {
    if (!sc) return false;
    return Boolean(
      sc.selected?.length ||
        sc.priority?.length ||
        sc.avoid?.length ||
        sc.aspects?.length ||
        sc.mustAspects?.length ||
        sc.skillOverRarity ||
        sc.autoBanishBasic ||
        sc.coreSingleReroll ||
        sc.unlockAllFirst ||
        (sc.coreMaxLead || 0) > 0 ||
        sc.chestFillEmptyFirst ||
        (sc.chestRefineSoftCap || 0) > 0 ||
        (sc.rerollReserve || 0) > 0 ||
        sc.deitySkill ||
        Object.keys(sc.chestTargets || {}).length > 0 ||
        Object.keys(sc.chestBanishSlots || {}).length > 0 ||
        Object.keys(sc.chestStopRules || {}).length > 0 ||
        Object.values(sc.chestPriority || {}).some((v) => v !== 1) ||
        sc.chestFocus
    );
  }

  const PROMO_TO_BASE = {
    knight: "swordsman",
    crusader: "swordsman",
    wizard: "mage",
    sage: "mage",
    hunter: "archer",
    bard: "archer",
    dancer: "archer",
    priest: "acolyte",
    monk: "acolyte",
    assassin: "thief",
    rogue: "thief",
    blacksmith: "merchant",
    alchemist: "merchant",
    star_gladiator: "taekwon",
    soul_linker: "taekwon",
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState, classScripts: {} };
      const p = JSON.parse(raw);
      const scripts = {};
      if (p.classScripts && typeof p.classScripts === "object") {
        for (const [cid, val] of Object.entries(p.classScripts)) {
          if (typeof cid !== "string" || !cid) continue;
          const clean = sanitizeScript(val);
          if (!scripts[cid] || (!hasScriptConfig(scripts[cid]) && hasScriptConfig(clean))) {
            scripts[cid] = clean;
          }
        }
      }
      return {
        enabled: Boolean(p.enabled),
        mode: p.mode === "win" ? "win" : "all",
        delaySec: [1, 3, 5, 10].includes(Number(p.delaySec)) ? Number(p.delaySec) : 3,
        maxRuns: [0, 1, 10, 30, 50, 100].includes(Number(p.maxRuns)) ? Number(p.maxRuns) : 0,
        reviveMode: ["skip", "revive", "manual"].includes(p.reviveMode) ? p.reviveMode : "skip",
        lootPins: (() => {
          const d = { ...defaultState.lootPins };
          if (p.lootPins && typeof p.lootPins === "object") {
            for (const k of Object.keys(d)) if (p.lootPins[k] !== undefined) d[k] = Boolean(p.lootPins[k]);
          }
          return d;
        })(),
        lootPinnedOnly: Boolean(p.lootPinnedOnly),
        saverMute: p.saverMute !== undefined ? Boolean(p.saverMute) : true,
        maxLosses: [0, 1, 3, 5].includes(Number(p.maxLosses)) ? Number(p.maxLosses) : 3,
        maxMinutes: [0, 15, 30, 60, 120].includes(Number(p.maxMinutes)) ? Number(p.maxMinutes) : 0,
        vibrateOnCard: p.vibrateOnCard !== undefined ? Boolean(p.vibrateOnCard) : true,
        stopOnCard: Boolean(p.stopOnCard),
        stopLowBattery: p.stopLowBattery !== undefined ? Boolean(p.stopLowBattery) : true,
        autoPick: p.autoPick !== undefined ? Boolean(p.autoPick) : true,
        autoChest: p.autoChest !== undefined ? Boolean(p.autoChest) : true,
        autoDeity: p.autoDeity !== undefined ? Boolean(p.autoDeity) : true,
        popupPick: Boolean(p.popupPick),
        pickStrategy: ["vanilla", "balanced", "dps", "survive"].includes(p.pickStrategy) ? p.pickStrategy : "balanced",
        classScripts: scripts,
        autoBell: p.autoBell !== undefined ? Boolean(p.autoBell) : true,
        autoRaidGate: p.autoRaidGate !== undefined ? Boolean(p.autoRaidGate) : true,
        autoDodge: p.autoDodge !== undefined ? Boolean(p.autoDodge) : true,
        crowdEscape: ["off", "urgent", "active"].includes(p.crowdEscape) ? p.crowdEscape : "urgent",
        autoT3Totem: ["off", "nearest", "totem", "caster"].includes(p.autoT3Totem) ? p.autoT3Totem : "nearest",
        engageStyle: ["auto", "melee", "ranged"].includes(p.engageStyle) ? p.engageStyle : "auto",
        autoPickup: p.autoPickup !== undefined ? Boolean(p.autoPickup) : true,
        pickMeat: p.pickMeat !== undefined ? Boolean(p.pickMeat) : true,
        pickMagnet: p.pickMagnet !== undefined ? Boolean(p.pickMagnet) : true,
        pickChest: p.pickChest !== undefined ? Boolean(p.pickChest) : true,
        wakeLock: p.wakeLock !== undefined ? Boolean(p.wakeLock) : true,
        fabPos: ["bl", "br2", "br", "tr", "tl", "tc"].includes(p.fabPos) ? p.fabPos : "bl",
        fabIconOnly: Boolean(p.fabIconOnly),
        fabQuickToggle: p.fabQuickToggle !== undefined ? Boolean(p.fabQuickToggle) : true,
        fabQuickSaver: p.fabQuickSaver !== undefined ? Boolean(p.fabQuickSaver) : true,
        fabLayout: ["auto", "vertical", "horizontal"].includes(p.fabLayout) ? p.fabLayout : "auto",
        autoSellEnabled: Boolean(p.autoSellEnabled),
        autoSellScope: p.autoSellScope === "all" ? "all" : "new",
        autoSellTiers: (() => {
          const d = { q0: true, q1: true, q2: true, q3: true, l1: false, l2: false, l3: false, l4: false, r3: false, r4: false };
          if (p.autoSellTiers && typeof p.autoSellTiers === "object") {
            for (const k of Object.keys(d)) if (p.autoSellTiers[k] !== undefined) d[k] = Boolean(p.autoSellTiers[k]);
          }
          return d;
        })(),
      };
    } catch {
      return { ...defaultState, classScripts: {} };
    }
  }

  let state = loadState();
  let bridge = null;
  let modalOpen = false;
  let saverOpen = false;
  let lastStageInfo = null;
  let lastGameRef = null;
  let activeBell = null;
  let selectedClassId = null;

  let countdownTimer = null;
  let countdownLeftMs = 0;
  let countdownTotalMs = 0;
  let countdownStageLabel = "";
  let waitingRestartEnable = false;

  let wakeSentinel = null;
  let batteryRef = null;
  let toastTimer = null;
  let saverTickTimer = null;
  let saverShiftPhase = 0;

  let lastMoveDecisionAt = 0;
  let manualOverrideUntil = 0;
  let lastMoveTarget = null;
  let moveStatusText = "";
  let activeTelegraphs = [];
  let lastEscapeDir = null;
  let runInvSnapshot = null;

  const session = {
    startedAt: state.enabled ? Date.now() : 0,
    runs: 0,
    wins: 0,
    losses: 0,
    lossStreak: 0,
    loot: 0,
    cards: 0,
    eggs: 0,
    banished: 0,
    rerolled: 0,
    soldCount: 0,
    soldKafra: 0,
    lootLog: new Map(), // key -> { type, name, q, count }
    lastStatus: "",
    lastDecision: "",
    decisionLog: [],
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

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function fmtSk(id) {
    if (!id) return "?";
    if (id === "potion") return tl("肉塊", "Meat", "肉");
    return bridge?.skillName ? bridge.skillName(id) : id;
  }

  function pushDecisionLog(entry) {
    if (!entry) return;
    session.decisionLog.unshift(entry);
    if (session.decisionLog.length > 40) session.decisionLog.length = 40;
  }

  const AUTOPLAY_CHANGELOG = [
    {
      ver: "v2.13",
      date: "2026-12-17",
      items: [
        ["新增", "浮動按鈕組新增獨立「▶/⏹ 啟動／停止掛機」與「🌙 省電暗幕」快捷鈕，並支援垂直／橫向排列可選（預設角落垂直疊放，不擋手機技能欄）。", "Added standalone ▶/⏹ Start/Stop and 🌙 Power-Saver quick buttons with vertical/horizontal layout options (vertical in corners by default).", "独立した「▶/⏹ 開始/停止」と「🌙 省電力暗幕」のクイックボタンを追加し、縦・横の配置切替に対応しました。"],
      ],
    },
    {
      ver: "v2.12",
      date: "2026-12-16",
      items: [
        ["新增", "開啟「OLED 省電暗幕」時會自動暫時靜音遊戲音樂與音效，長按解鎖或按 ESC 離開暗幕後自動恢復原音量（可於設定關閉）。", "Added auto-mute for game BGM and SFX while OLED Power-Saver is active, automatically restoring volume on unlock (configurable in Settings).", "省電力ダークモード中にゲームBGM・効果音を自動ミュートし、解除時に元の音量へ戻す機能を追加しました（設定で切替可能）。"],
      ],
    },
    {
      ver: "v2.11",
      date: "2026-12-16",
      items: [
        ["新增", "單人死亡出現「卡普拉復活詢問」時可設定自動跳過結算、自動復活或手動等待，解決掛機卡死問題。", "Added auto-handling for the solo Kafra revive prompt (skip to summary, auto-revive, or manual wait).", "ソロ死亡時の復活確認画面を自動処理する設定（決済へスキップ／自動復活／手動）を追加しました。"],
        ["強化", "紀錄分頁新增 8 類戰利品自訂置頂與暗屏顯示按鈕、只顯示置頂項目過濾開關，並補齊裝備 [T1~T4] 階級標記。", "Added 8 customizable loot pin toggles (synced with OLED saver), a pinned-only filter, and [T1–T4] tags on all gear.", "戦利品の8分類ピン留め＆省電力表示切替、ピン留め限定フィルター、全装備への[T1〜T4]表記を追加しました。"],
        ["調整", "目標場次上限加入「1場」選項並移除重複的「單次測試」按鈕。", "Added a 1-run option to max runs and removed the redundant Single Test button.", "目標周回数の上限に「1回」を追加し、重複していた単発テストボタンを削除しました。"],
      ],
    },
    {
      ver: "v2.10",
      date: "2026-12-16",
      items: [
        ["新增", "適配超二轉（進階二轉）技能有效射程計算，近戰超二轉技會貼近目標、遠程技會保持安全距離。", "Added range detection for Transcendent 2nd job skills so melee/ranged advanced skills engage at proper distances.", "上位二次職スキルの射程判定に対応し、近接・遠距離それぞれの適正距離で交戦するようになりました。"],
        ["強化", "同系二轉／超二轉分支（如巫師與賢者）改為各自獨立保存腳本，並於職業分頁直接顯示超二轉職稱。", "Saved per-branch skill scripts independently for 2nd/Transcendent jobs (e.g. Wizard vs Sage) and displayed Transcendent job titles in tabs.", "同系統の二次職・上位二次職（ウィザードとセージ等）ごとに独立して設定を保存し、上位職名を表示するようにしました。"],
      ],
    },
    {
      ver: "v2.9",
      date: "2026-12-16",
      items: [
        ["修正", "單人進入世界王（蟻后巢穴）、古城救援或研究所劇情關卡結算後，不再誤觸發自動倒數與重開。", "Prevented World Boss (Ant Nest), Glast Heim rescue, and Biolab story stages from triggering auto-replay.", "ワールドボス（蟻地獄）およびグラストヘイム／生体工学研究所のストーリーステージ終了後に自動再出撃しないよう修正しました。"],
        ["調整", "補齊技能腳本介面的提示文字，改為依職業 4/5 格技能欄滿格自動判定。", "Updated skill script UI hints to reflect automatic 4/5-slot capacity detection.", "スキル設定画面の表記を、職業に応じた4枠／5枠自動判定の説明に統一しました。"],
      ],
    },
    {
      ver: "v2.8",
      date: "2026-12-13",
      items: [
        ["新增", "支援 5 格技能上限的覺醒與進階二轉角色，滿 5 格後才開始放逐，並補齊同職業多角色的進階技能清單。", "Added support for 5-skill-slot awakened and advanced jobs (banish starts after 5 slots are full) and merged learned skills across characters of the same job.", "スキル上限5枠の覚醒・上位二次職に対応（5枠満杯後に追放開始）し、同職の複数キャラ間で習得スキルを統合するようにしました。"],
        ["修正", "結算自動賣裝新增「傳說 T4」與「神器 T4」（預設不勾選），並修正勾選「神器 T3」會誤賣 T4 神器的問題。", "Added Legendary T4 and Relic T4 options to auto-sell (unchecked by default) and fixed Relic T3 mistakenly selling T4 relics.", "自動売却に「伝説 T4」「神器 T4」（初期オフ）を追加し、「神器 T3」選択時にT4神器が誤売却される不具合を修正しました。"],
      ],
    },
    {
      ver: "v2.7",
      date: "2026-12-12",
      items: [
        ["新增", "新增「⚔️ 交戰距離風格」（自動／近戰貼王／遠程風箏），自動依本場主力傷害技能射程調整閃招與突圍距離，並加入自動回頭交戰機制。", "Added dynamic Engage Distance (Auto / Melee Close / Ranged Kite) based on top damage skill ranges with auto re-engage boss logic.", "主力ダメージスキルの射程に基づく動的交戦距離（自動・近接密着・遠距離維持）とボス再接近ロジックを追加。"],
        ["改善", "掉落明細升級為三層置頂顯示（MVP/Mini 卡片 → 神器裝備 [T1/T2/T3] → 一般卡／蛋／裝備），並於 OLED 省電暗幕下方揭露本輪稀有掉落。", "Upgraded Loot Log to 3-tier priority sorting (MVP/Mini cards -> Relic gear -> normal drops) and added rare drop reveal on the OLED Saver screen.", "ドロップ履歴を3層優先表示（MVP/Miniカード→神器→通常）にし、省電力暗幕にレアドロップ表示を追加しました。"],
      ],
    },
    {
      ver: "v2.6",
      date: "2026-12-11",
      items: [
        ["新增", "新增「🗿 自動拆薩滿圖騰／殺薩滿」（支援最近優先／圖騰優先／薩滿優先），導航至 200px 內即停步輸出，並於趕路時自動繞開紅區與厚怪。", "Added T3 Shaman Totem & Caster auto-targeting (Nearest / Totem First / Shaman First) with 12-direction telegraph & crowd detour.", "T3シャーマントーテム／シャーマン自動処理（近い順・トーテム優先・シャーマン優先）を追加し、移動中の赤範囲と敵群を回避します。"],
      ],
    },
    {
      ver: "v2.5",
      date: "2026-12-10",
      items: [
        ["改善", "新增置頂快捷列（啟動停止／重開上一關／單次測試／暗幕）與 5 分頁設計（循環／走位／腳本／紀錄／設定），大幅縮短視窗。", "Added pinned quick bar (Start/Stop, Replay, 1x Test, Saver) and 5-tab layout for compact mobile navigation.", "上部固定クイックバーと5タブ構成を追加し、スマホ操作を簡潔にしました。"],
        ["新增", "新增結算自動賣低階裝備（8 品質／階級勾選，支援僅賣本場新掉落，強制保護精煉／插卡／寶石／上鎖／穿戴中）。", "Added end-of-run auto-sell for low-tier gear (8 quality/tier options, new-drops-only mode, strict protection).", "ステージ終了時の低レア装備自動売却（今回ドロップのみ可・精錬/カード/宝石等完全保護）を追加。"],
        ["新增", "新增頭目警示區（紅圈／紅線／扇形）自動閃避與密集怪群缺口突圍走位，並維持手動搖桿讓權 2 秒。", "Added Boss Telegraph Auto-Dodge (circle/ring/cone/line) and Crowd Gap Escape movement.", "ボス警告エリア自動回避と敵群ギャップ回避移動を追加しました。"],
      ],
    },
    {
      ver: "v2.4",
      date: "2026-12-09",
      items: [
        ["修正", "修正法師火箭/冰箭/雷擊與治癒術等技能「+目標」詞條無法命中絕對優先設定的問題（不影響弓手數量詞條）。", "Fixed '+Target' aspect matching for Mage bolts, Heal, and similar skills without affecting projectile count skills.", "マジシャンのボルト系やヒール等の「+目標」OPが絶対優先に一致しない不具合を修正。"],
        ["改善", "選牌決策日誌現在會一併顯示技能名稱與升級詞條項目（如 火箭術 目標、雷擊術 傷害+冷卻），並限定只有 ★/📌 技能才吃絕對詞條加分。", "Pick Decision Log now shows skill + upgrade aspect (e.g. Fire Bolt Targets), and must-aspect bonus only applies to ★/📌 skills.", "選択ログにスキル名＋強化OPを表示し、絶対優先ボーナスを★/📌スキルのみに限定。"],
        ["新增", "新增防止單核灌爆選項：先開齊 ★/📌 技能、★ 領先 📌 最大等級差、寶箱優先補齊空指定槽與單槽精煉軟上限。", "Added anti-funnel options: unlock all ★/📌 skills first, max ★ level lead over 📌, fill empty chest slots first, and chest refine soft cap.", "単一集中防止オプション（全★/📌習得優先・★最大Lv差・空指定枠優先・精錬上限）を追加。"],
      ],
    },
    {
      ver: "v2.3",
      date: "2026-12-09",
      items: [
        ["新增", "加入「選牌決策日誌」，每次升級、寶箱與神明選牌都會記錄候選卡、放逐、單抽、全抽與最終結果，並支援一鍵複製。", "Added Pick Decision Log recording candidates, banish, single/all rerolls, and final picks with one-click copy.", "選択ログを追加。候補・追放・単発/全体リロール・最終結果を記録しコピー可能に。"],
        ["新增", "新增「彈窗再自動選」模式，先顯示遊戲原本選卡視窗約 0.8 秒後再依腳本選取，方便確認過程。", "Added Popup Then Auto-Pick mode (~0.8s preview before auto-picking).", "ポップアップ後に自動選択モードを追加（約0.8秒表示後に選択）。"],
        ["修正", "修正二轉職業（如巫師、刺客）在大廳設定與進關卡戰鬥職業代碼不一致、導致多出空白頁籤且腳本未套用的問題，並自動遷移舊設定。", "Fixed 2nd-job class ID mismatch between lobby script editor and active battle (auto-migrates existing 2nd-job scripts to base class IDs).", "2次職（ウィザード等）のロビー設定と戦闘中クラスIDの不一致を修正し、既存スクリプトを自動移行。"],
        ["新增", "自動掛機面板上方加入版本標示與更新公告欄，方便確認手機是否已更新到最新版本。", "Added version badge and changelog panel at the top of Auto-Loop.", "パネル上部にバージョン表示と更新履歴欄を追加。"],
      ],
    },
    {
      ver: "v2.2",
      date: "2026-12-09",
      items: [
        ["修正", "技能欄滿 4 格即啟動放逐，不再誤等未開放的第 5 格；同時辨識法師屬性附加等所有普攻變體。", "Start banishing once 4 skill slots are full and recognize all basic attack variants including Mage Elemental Infusion.", "4枠満了で追放を開始し、マジシャンの属性付与など全通常攻撃を認識。"],
        ["新增", "寶箱區支援「到達數值後不再選取」獨立條件（不佔 Ban 上限），並修正指定欄位空著時的單抽優先順序。", "Added independent stat-threshold stop rule for chest slots and prioritized single-reroll on empty targeted slots.", "宝箱枠に独立した数値到達で選択停止ルールを追加し、単発リロール順を修正。"],
      ],
    },
  ];
  let activeNewsIdx = 0;

  function tl(zh, en, ja) {
    const k = getLangKey();
    return k === "zh-TW" ? zh : k === "ja" ? ja : en;
  }

  function vibe(pattern) {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(pattern);
      }
    } catch {}
  }

  function initBattery() {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
        navigator.getBattery().then((bat) => {
          batteryRef = bat;
        }).catch(() => {});
      }
    } catch {}
  }
  initBattery();

  function getBatteryPct() {
    if (!batteryRef || !Number.isFinite(batteryRef.level)) return null;
    return Math.round(batteryRef.level * 100);
  }

  function isLowBattery() {
    if (!batteryRef || !Number.isFinite(batteryRef.level)) return false;
    return !batteryRef.charging && batteryRef.level <= 0.2;
  }

  function getTimeLeftMs() {
    if (!state.enabled || state.maxMinutes <= 0 || !session.startedAt) return null;
    const limitMs = state.maxMinutes * 60 * 1000;
    return Math.max(0, limitMs - (Date.now() - session.startedAt));
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  async function syncWakeLock() {
    if (!("wakeLock" in navigator) || !navigator.wakeLock?.request) return;
    const want = (state.enabled || saverOpen) && state.wakeLock && document.visibilityState === "visible";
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

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl && toastEl.classList.remove("show");
    }, 2000);
  }

  function addLootLogEntry(type, name, q = 0, meta = null) {
    if (!name) return;
    const cardRank = meta?.cardRank === "mvp" || meta?.cardRank === "mini" ? meta.cardRank : "";
    const tier = Math.max(1, Number(meta?.tier) || 1);
    const key = `${type}|${q}|${cardRank}|${tier}|${name}`;
    const prev = session.lootLog.get(key);
    if (prev) prev.count++;
    else session.lootLog.set(key, { type, name, q: Number(q) || 0, cardRank, tier, count: 1 });
  }

  // ==================== Smart Skill & Chest Picker (Item 4) ====================
  function getClassScript(classId) {
    if (!classId) return sanitizeScript(null);
    const direct = state.classScripts[classId];
    if (direct && hasScriptConfig(direct)) return direct;
    const baseId = PROMO_TO_BASE[classId];
    if (baseId && state.classScripts[baseId]) return state.classScripts[baseId];
    return direct || sanitizeScript(null);
  }

  function setClassScript(classId, script) {
    if (!classId) return;
    const clean = sanitizeScript(script);
    if (!hasScriptConfig(clean)) {
      delete state.classScripts[classId];
    } else {
      state.classScripts[classId] = clean;
    }
    saveState();
  }

  function mapUpgradeAspect(asp, game, skillId) {
    if (!asp) return "";
    if (asp === "count" && game && skillId) {
      try {
        const w = Array.isArray(game.weapons) ? game.weapons.find((x) => x && x.id === skillId) : null;
        if (w && typeof w.countUnit === "function" && w.countUnit() === "objetivo") {
          return "targets";
        }
      } catch {}
    }
    return asp;
  }

  function getUpgradeAspectList(upgrade, game, skillId) {
    if (!upgrade) return [];
    const parts = Array.isArray(upgrade.parts) ? upgrade.parts : [upgrade];
    return parts.map((p) => mapUpgradeAspect(p?.aspect, game, skillId)).filter(Boolean);
  }

  function fmtAspectShort(asp) {
    const def = ASPECT_DEFS.find((a) => a.key === asp);
    return def ? tl(def.zh, def.en, def.ja) : asp;
  }

  function fmtLevelCard(game, c) {
    if (!c) return "?";
    const nm = fmtSk(c.id);
    if (c.id === "potion") return nm;
    if (c.upgrade) {
      const asps = getUpgradeAspectList(c.upgrade, game, c.id).map(fmtAspectShort);
      return asps.length ? `${nm} ${asps.join("+")}` : nm;
    }
    return c.isNew ? `${nm}(${tl("新", "New", "新")})` : nm;
  }

  function scoreUpgradeAspects(upgrade, prefAspects, strategy, game, skillId) {
    if (!upgrade) return 0;
    const parts = Array.isArray(upgrade.parts) ? upgrade.parts : [upgrade];
    let score = 0;
    const stratWeights =
      strategy === "dps"
        ? { dmg: 110, targets: 120, count: 115, cd: 105, area: 85, pierce: 95, effect: 70, duration: 55, speed: 50, range: 45 }
        : strategy === "survive"
          ? { cd: 95, area: 95, duration: 85, effect: 85, targets: 80, count: 75, dmg: 70, range: 65, pierce: 60, speed: 45 }
          : { targets: 100, count: 100, cd: 95, dmg: 90, area: 85, pierce: 80, effect: 70, duration: 60, range: 50, speed: 45 };

    for (const part of parts) {
      const asp = mapUpgradeAspect(part?.aspect, game, skillId);
      if (!asp) continue;
      if (prefAspects.includes(asp)) score += 280;
      score += stratWeights[asp] || 30;
    }
    if (parts.length >= 2) score += 160; // Dual-stat legendary upgrade bonus
    return score;
  }

  function isBasicSkillId(game, id) {
    if (!id) return false;
    return Boolean(
      String(id).startsWith("atk_") ||
      id === game?.weaponBasic ||
      id === game?.basicAttack ||
      (game?.weapons?.[0] && id === game.weapons[0].id)
    );
  }

  function pickLevelCard(game, choices) {
    if (!state.enabled || !Array.isArray(choices) || choices.length === 0) return null;
    const classId = bridge?.getActiveClassId?.() || game?.classDef?.id || "";
    const script = getClassScript(classId);
    const hasScript = hasScriptConfig(script);
    if (state.pickStrategy === "vanilla" && !hasScript) return null;

    const strat = state.pickStrategy === "vanilla" ? "balanced" : state.pickStrategy;
    const hpRatio = game?.stats?.maxHp ? (Number(game.hp) || 0) / Number(game.stats.maxHp) : 1;

    const priSet = new Set(script.priority);
    const selSet = new Set(script.selected);
    const avoidSet = new Set(script.avoid);
    const hasAvoidBasic = script.avoid.some((id) => isBasicSkillId(game, id));
    const banishBasic = Boolean(script.autoBanishBasic || hasAvoidBasic);
    const designatedSet = new Set([...script.priority, ...script.selected]);
    const all4Set = new Set([...script.priority, ...script.selected, ...script.avoid].filter((id) => !isBasicSkillId(game, id)));
    const maxSkills = Math.max(1, Number(game?.maxSkills) || 4);
    const curSlots = Array.isArray(game?.slots) ? game.slots : [];
    const slotsFull = curSlots.length >= maxSkills;
    const dActions = [];
    const initNames = choices.map((c) => fmtLevelCard(game, c));

    // 1. Banish ONLY starts after skill slots are full (supports 4-slot and 5-slot jobs)
    if (slotsFull && typeof game?.banishCard === "function" && (game?.perksLeft?.banish || 0) > 0) {
      let banishGuard = 0;
      while ((game.perksLeft?.banish || 0) > 0 && banishGuard < 4 && choices.length > 0) {
        banishGuard++;
        let targetIdx = -1;

        for (let i = 0; i < choices.length; i++) {
          const c = choices[i];
          if (!c || c.id === "potion") continue;
          const isBasic = isBasicSkillId(game, c.id);

          if (banishBasic && isBasic) {
            targetIdx = i;
            break;
          }
          if (avoidSet.has(c.id)) {
            targetIdx = i;
            break;
          }
        }

        if (targetIdx < 0) break;
        const victim = choices[targetIdx];
        let rep = null;
        try {
          rep = game.banishCard(victim, choices);
        } catch {
          break;
        }
        session.banished++;
        dActions.push(`🚫${tl("放逐", "Ban", "追放")} ${fmtLevelCard(game, victim)}→${rep ? fmtLevelCard(game, rep) : tl("空", "none", "なし")}`);
        if (rep) {
          choices[targetIdx] = rep;
        } else {
          choices.splice(targetIdx, 1);
          if (choices.length === 0) {
            choices.push({ id: "potion", rank: 0, isNew: false, rarity: 0 });
            break;
          }
        }
      }
    }

    // 2. Deck reroll when all 3 cards have NO wanted skill (before 4 slots full: all4Set; after full: designatedSet)
    const rerollWantSet = slotsFull ? designatedSet : all4Set;
    if (
      rerollWantSet.size > 0 &&
      typeof game?.rerollDeck === "function" &&
      (game?.perksLeft?.reroll || 0) > 0
    ) {
      let deckGuard = 0;
      while (
        (game.perksLeft?.reroll || 0) > 0 &&
        deckGuard < 2 &&
        !choices.some((c) => c && rerollWantSet.has(c.id))
      ) {
        deckGuard++;
        let nextHand = null;
        try {
          nextHand = game.rerollDeck(choices);
        } catch {
          break;
        }
        if (Array.isArray(nextHand) && nextHand.length > 0) {
          session.rerolled++;
          dActions.push(`🎲${tl("全抽", "DeckReroll", "全リロ")}→[${nextHand.map((x) => fmtLevelCard(game, x)).join("/")}]`);
          choices.splice(0, choices.length, ...nextHand);
        } else {
          break;
        }
      }
    }

    // 3. Core/designated skill single reroll when missing mustAspects
    const mustSet = new Set(script.mustAspects);
    const hitsMust = (c) => mustSet.size > 0 && getUpgradeAspectList(c?.upgrade, game, c?.id).some((a) => mustSet.has(a));
    if (
      script.coreSingleReroll &&
      mustSet.size > 0 &&
      designatedSet.size > 0 &&
      typeof game?.rerollCard === "function" &&
      (game?.perksLeft?.reroll_card || 0) > (script.rerollReserve || 0)
    ) {
      let rerollGuard = 0;
      while (
        (game.perksLeft?.reroll_card || 0) > (script.rerollReserve || 0) &&
        rerollGuard < 2 &&
        !choices.some((c) => designatedSet.has(c?.id) && hitsMust(c))
      ) {
        rerollGuard++;
        let bestCoreIdx = -1;
        let bestRank = Infinity;
        for (let i = 0; i < choices.length; i++) {
          const c = choices[i];
          if (!c || !c.upgrade || !designatedSet.has(c.id)) continue;
          const pIdx = script.priority.indexOf(c.id);
          const sIdx = script.selected.indexOf(c.id);
          const order = pIdx >= 0 ? pIdx : 100 + Math.max(0, sIdx);
          if (order < bestRank) {
            bestRank = order;
            bestCoreIdx = i;
          }
        }
        if (bestCoreIdx < 0) break;
        let rep = null;
        try {
          rep = game.rerollCard(choices[bestCoreIdx]);
        } catch {
          break;
        }
        if (!rep) break;
        session.rerolled++;
        dActions.push(`🎯${tl("單抽", "1x", "単")} ${fmtLevelCard(game, choices[bestCoreIdx])}→${fmtLevelCard(game, rep)}`);
        choices[bestCoreIdx] = rep;
      }
    }

    let minPinLv = Infinity;
    if (script.coreMaxLead > 0 && typeof game?.skillLevel === "function") {
      for (const sid of script.selected) {
        if (curSlots.includes(sid)) {
          minPinLv = Math.min(minPinLv, Number(game.skillLevel(sid)) || 0);
        }
      }
    }

    // 4. Score & pick best card (priority ★ > selected 📌 > avoid-filler before 4 slots full > unmarked unused)
    let best = choices[0];
    let bestScore = -Infinity;

    for (const c of choices) {
      let sc = 0;

      if (game?.focused?.has?.(c.id)) sc += 100000;
      if (banishBasic && isBasicSkillId(game, c.id)) sc -= 45000;

      const priIdx = script.priority.indexOf(c.id);
      const selIdx = script.selected.indexOf(c.id);
      const isAvoid = avoidSet.has(c.id) || (hasAvoidBasic && isBasicSkillId(game, c.id));
      const isDes = priIdx >= 0 || selIdx >= 0;
      const isMust = isDes && hitsMust(c);
      const rarity = Number(c.rarity) || 0;

      if (isAvoid) {
        // Before 4 slots full, allow taking designated avoid skill (e.g. Napalm) as 4th slot filler rather than unmarked skills
        sc += !slotsFull && c.isNew ? 1000 : -35000;
      }

      // Unmarked skills are treated as unused when 4 skills are configured
      if (all4Set.size > 0 && c.id !== "potion" && !isDes && !isAvoid) {
        sc -= 40000;
      }

      if (isMust) {
        sc += 50000;
        if (priIdx >= 0) sc += 3000 - priIdx * 120;
        else if (selIdx >= 0) sc += 1500 - selIdx * 50;
        sc += rarity * 20;
      } else {
        if (priIdx >= 0) {
          sc += script.skillOverRarity ? (12000 - priIdx * 350) : (3500 - priIdx * 120);
          if (c.isNew) sc += 400;
        } else if (selIdx >= 0) {
          sc += script.skillOverRarity ? (6000 - selIdx * 150) : (2000 - selIdx * 60);
          if (c.isNew) sc += 250;
        }

        if (c.id === "potion") {
          const healThresh = strat === "survive" ? 0.75 : 0.55;
          sc += hpRatio < healThresh ? 950 : -450;
        } else {
          sc += rarity * 95;
          const kind = bridge?.skillKind?.(c.id) || (c.upgrade ? "weapon" : "passive");
          if (c.upgrade) {
            sc += scoreUpgradeAspects(c.upgrade, script.aspects, strat, game, c.id);
          } else if (c.isNew) {
            if (kind === "weapon") sc += strat === "dps" ? 130 : strat === "survive" ? 75 : 100;
            else sc += strat === "survive" ? 120 : 60;
          } else {
            const idLow = String(c.id || "").toLowerCase();
            const isDefPassive = /hp|vit|def|armor|flee|regen|heal|lifesteal|leech|guard|angelus|kyrie|energy_coat|endure|shield/.test(idLow);
            const isAtkPassive = /atk|matk|crit|haste|cd|double|pierce|area|reach|proj|power|mastery|owl|vulture|conc/.test(idLow);
            if (strat === "survive" && isDefPassive) sc += 210;
            else if (strat === "dps" && isAtkPassive) sc += 180;
            else if (strat === "balanced" && (isDefPassive || isAtkPassive)) sc += 110;
            else sc += 65;
          }
        }
      }

      if (script.unlockAllFirst && c.isNew && isDes) {
        sc += 18000;
      }
      if (script.coreMaxLead > 0 && priIdx >= 0 && !isMust && minPinLv < Infinity && typeof game?.skillLevel === "function") {
        const priLv = Number(game.skillLevel(c.id)) || 0;
        if (priLv - minPinLv >= script.coreMaxLead) {
          sc -= 14000;
        }
      }

      sc += Math.min(30, (Number(c.rank) || 0) * 2);

      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }

    if (best) {
      const nm = fmtLevelCard(game, best);
      session.lastDecision = `${tl("升級選", "Lvl", "Lv")}: ${nm}`;
      pushDecisionLog({
        kind: "lvl",
        tag: `Lv.${Number(game?.level) || "?"} (${curSlots.length}/${maxSkills})`,
        cands: initNames.join(" / "),
        actions: dActions.join(" · "),
        pick: `✅ ${nm}`,
      });
    }
    return best;
  }

  function pickDeity(game, candidates) {
    const picked = pickDeityInner(game, candidates);
    if (picked) {
      pushDecisionLog({
        kind: "deity",
        tag: tl("神明", "Deity", "Deity"),
        cands: (candidates || []).map(fmtSk).join(" / "),
        actions: "",
        pick: `✅ ${fmtSk(picked)}`,
      });
    }
    return picked;
  }

  function pickDeityInner(game, candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    const classId = bridge?.getActiveClassId?.() || game?.classDef?.id || "";
    const script = getClassScript(classId);

    // 0. Explicit per-class deity override
    if (script.deitySkill && candidates.includes(script.deitySkill)) {
      return script.deitySkill;
    }

    // 1. Prefer highest priority (★) then selected (📌) in class script
    for (const pid of script.priority) {
      if (candidates.includes(pid)) return pid;
    }
    for (const sid of script.selected || []) {
      if (candidates.includes(sid)) return sid;
    }
    // 2. Skip avoided skills if possible
    const allowed = candidates.filter((id) => !script.avoid.includes(id));
    const pool = allowed.length ? allowed : candidates;

    // 3. Pick highest-ranked equipped weapon among pool
    if (Array.isArray(game?.weapons)) {
      let bestId = pool[0];
      let bestRank = -1;
      for (const id of pool) {
        const w = game.weapons.find((x) => x && x.id === id);
        const rk = Number(w?.rank) || 0;
        if (rk > bestRank) {
          bestRank = rk;
          bestId = id;
        }
      }
      return bestId;
    }
    return pool[0];
  }

  function isChestStatMet(game, rule) {
    if (!rule || !rule.stat) return false;
    const st = game?.stats || {};
    let cur = 0;
    if (rule.stat === "pickup") {
      const buf = typeof game?.buffValue === "function" ? (Number(game.buffValue("pickup")) || 0) : 0;
      cur = Math.round(((Number(st.pickupRadius) || 0) + buf) / 32);
    } else if (rule.stat === "discovery") {
      cur = Math.round((Number(st.discovery) || 0) * 100);
    } else if (rule.stat === "crit") {
      cur = Math.round((Number(st.critChance) || 0) * 100);
    } else if (rule.stat === "haste") {
      cur = Math.round(Number(st.haste) || 0);
    }
    return cur >= (Number(rule.val) || 0);
  }

  function pickChestCard(game, choices) {
    if (!state.enabled || !Array.isArray(choices) || choices.length === 0) return null;
    const classId = bridge?.getActiveClassId?.() || game?.classDef?.id || "";
    const script = getClassScript(classId);
    const hasChestCfg =
      Object.keys(script.chestTargets || {}).length > 0 ||
      Object.keys(script.chestBanishSlots || {}).length > 0 ||
      Object.keys(script.chestStopRules || {}).length > 0 ||
      Object.values(script.chestPriority || {}).some((v) => v !== 1) ||
      script.chestFocus;
    if (state.pickStrategy === "vanilla" && !hasChestCfg) return null;

    const equippedSlots = game?.runItems?.slots;
    const isEquippedMatch = (c) => {
      if (!c) return false;
      const eq = equippedSlots?.get?.(c.slot);
      return Boolean((eq && eq.item === c.item) || (Number(c.refine) || 0) > 0);
    };
    const isTargetMatch = (c) => {
      if (!c) return false;
      const tgt = script.chestTargets?.[c.slot];
      return Boolean(tgt && c.item === tgt);
    };
    const stopMet = (c) => Boolean(c && isChestStatMet(game, script.chestStopRules?.[c.slot]));
    // Ban enabled on this slot, card is a refine/duplicate, and (no threshold or threshold reached)
    const shouldBanAfterPick = (c) => {
      if (!c || !isEquippedMatch(c)) return false;
      if (!script.chestBanishSlots?.[c.slot]?.enabled) return false;
      return !script.chestStopRules?.[c.slot] || stopMet(c);
    };
    const isBlocked = (c) => shouldBanAfterPick(c) || stopMet(c);
    const cActions = [];
    const fmtChest = (c) => (c ? `${c.slot}:${c.item}${c.refine ? "+" + c.refine : ""}` : "?");
    const initChestNames = choices.map(fmtChest);

    // 0. Banish-after-pick: if already equipped and stat threshold is met, banish refine card & replace
    if (typeof game?.banishChestCard === "function" && (game?.perksLeft?.banish || 0) > 0) {
      let banGuard = 0;
      while ((game.perksLeft?.banish || 0) > 0 && banGuard < 3 && choices.length > 0) {
        banGuard++;
        const banIdx = choices.findIndex((c) => shouldBanAfterPick(c) && isEquippedMatch(c));
        if (banIdx < 0) break;
        let rep = null;
        try {
          rep = game.banishChestCard(choices[banIdx], choices);
        } catch {
          break;
        }
        session.banished++;
        cActions.push(`🚫${tl("放逐", "Ban", "追放")} ${fmtChest(choices[banIdx])}→${rep ? fmtChest(rep) : tl("無", "none", "なし")}`);
        if (rep) {
          const eq = equippedSlots?.get?.(rep.slot);
          if (!eq || eq.item === rep.item) {
            choices[banIdx] = rep;
          } else if (choices.length > 1) {
            choices.splice(banIdx, 1);
          } else {
            break;
          }
        } else if (choices.length > 1) {
          choices.splice(banIdx, 1);
        } else {
          break;
        }
      }
    }

    const isDirectHit = (c) => !isBlocked(c) && (isTargetMatch(c) || isEquippedMatch(c));

    const findTargetEmptyIdx = () =>
      choices.findIndex((c) => {
        if (!c) return false;
        const tgt = script.chestTargets?.[c.slot];
        const eq = equippedSlots?.get?.(c.slot);
        if (!tgt || eq || c.item === tgt) return false;
        return typeof game?.canRerollChestCard !== "function" || game.canRerollChestCard(c);
      });

    let singleUsed = 0;
    let allUsed = 0;
    const maxSingle = Math.max(0, Number(script.chestMaxSingleReroll) || 0);
    const maxAll = Math.max(0, Number(script.chestMaxAllReroll) || 0);
    const reserve = Math.max(0, Number(script.rerollReserve) || 0);

    // Chest decision loop: (1) hit/refine -> take, (2) targeted empty slot -> single reroll, (3) all reroll if single unavailable/exhausted
    while (true) {
      const emptyTargetIdx = findTargetEmptyIdx();
      const canSingle =
        emptyTargetIdx >= 0 &&
        singleUsed < maxSingle &&
        typeof game?.rerollChestCard === "function" &&
        (game?.perksLeft?.reroll_card || 0) > reserve;

      if (!canSingle && choices.some(isDirectHit)) break;

      if (canSingle) {
        let rep = null;
        try {
          rep = game.rerollChestCard(choices[emptyTargetIdx]);
        } catch {
          break;
        }
        singleUsed++;
        if (rep) {
          session.rerolled++;
          cActions.push(`🎯${tl("單抽", "1x", "単")} ${fmtChest(choices[emptyTargetIdx])}→${fmtChest(rep)}`);
          choices[emptyTargetIdx] = rep;
          continue;
        }
      }

      if (choices.some(isDirectHit)) break;

      if (
        allUsed < maxAll &&
        typeof game?.rerollChest === "function" &&
        (game?.perksLeft?.reroll || 0) > 0
      ) {
        let nextHand = null;
        try {
          nextHand = game.rerollChest(choices);
        } catch {
          break;
        }
        allUsed++;
        if (Array.isArray(nextHand) && nextHand.length > 0) {
          session.rerolled++;
          cActions.push(`🎲${tl("全抽", "All", "全")}→[${nextHand.map(fmtChest).join("/")}]`);
          const valid = nextHand.filter((c) => {
            if (!c) return false;
            const eq = equippedSlots?.get?.(c.slot);
            return !eq || eq.item === c.item;
          });
          if (valid.length > 0) {
            choices.splice(0, choices.length, ...valid);
            continue;
          }
        }
      }
      break;
    }

    // Score final chest choices: 1-5 slot priority + target/refine + skip if threshold met & cannot banish
    const hasEmptyTarget = Object.entries(script.chestTargets || {}).some(([slId, tgt]) => tgt && !equippedSlots?.get?.(slId));
    let best = choices[0];
    let bestScore = -Infinity;
    for (const c of choices) {
      let sc = 0;
      const tgt = script.chestTargets?.[c.slot];
      const eq = equippedSlots?.get?.(c.slot);
      const pri = Number(script.chestPriority?.[c.slot]) || 1;
      const skipBan = isBlocked(c);

      if (skipBan) sc -= 40000; // Threshold reached / cannot banish: avoid picking
      if (game?.focusedItems?.has?.(c.item)) sc += 50000;
      sc += (6 - Math.max(1, Math.min(5, pri))) * 4000; // 1 = +20000 ... 5 = +4000; all-1 ties fall through to quality
      if (!skipBan && isTargetMatch(c)) sc += 25000;
      if (!skipBan && isEquippedMatch(c)) {
        const refineBonus = (script.chestFillEmptyFirst && hasEmptyTarget) ? 4000 : 12000;
        sc += refineBonus + Math.min(500, (Number(c.refine) || 0) * 60);
        if (script.chestRefineSoftCap > 0 && (Number(c.refine) || 0) >= script.chestRefineSoftCap) {
          sc -= 16000;
        }
      }
      if (tgt && !eq && c.item !== tgt) sc -= 50000; // Do not lock targeted empty slot with wrong item
      if (!tgt && !eq) sc += 600; // Safe untargeted empty slot fallback
      sc += (Number(c.quality) || 0) * 220;
      if (c.slot === "deity" || c.slot === "skill") sc += 110;
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }

    // Optional auto-focus on targeted chest hit
    if (
      best &&
      script.chestFocus &&
      isTargetMatch(best) &&
      typeof game?.focusChestCard === "function" &&
      (game?.perksLeft?.focus || 0) > 0 &&
      !game?.focusedItems?.has?.(best.item)
    ) {
      try {
        game.focusChestCard(best);
        cActions.push(`🔒Focus ${fmtChest(best)}`);
      } catch {}
    }

    if (best) {
      session.lastDecision = `${tl("寶箱選", "Chest", "箱")}: ${best.slot}/${best.item}`;
      pushDecisionLog({
        kind: "chest",
        tag: tl("寶箱", "Chest", "宝箱"),
        cands: initChestNames.join(" / "),
        actions: cActions.join(" · "),
        pick: `✅ ${fmtChest(best)}`,
      });
    }
    return best;
  }

  // ==================== Lightweight Auto-Move: Bell & Pickups (Item 7) ====================
  function stepAutoMove(game) {
    if (!state.enabled || !game || game.state !== "playing" || !game.player || game.player.dead) {
      moveStatusText = "";
      return;
    }
    if (!state.autoRaidGate && !state.autoBell && !state.autoDodge && state.crowdEscape === "off" && state.autoT3Totem === "off" && !state.autoPickup) {
      moveStatusText = "";
      return;
    }

    const now = performance.now();

    // Instant manual override when user drags joystick or presses movement keys
    const hasManualKey = Boolean(
      game.keys &&
        (game.keys.has("w") ||
          game.keys.has("a") ||
          game.keys.has("s") ||
          game.keys.has("d") ||
          game.keys.has("arrowup") ||
          game.keys.has("arrowdown") ||
          game.keys.has("arrowleft") ||
          game.keys.has("arrowright"))
    );
    const hasTouchStick = Boolean(game.touchMove && (Math.abs(game.touchMove.x) > 0.02 || Math.abs(game.touchMove.y) > 0.02));
    if (hasManualKey || hasTouchStick) {
      manualOverrideUntil = now + 2000;
      lastMoveTarget = null;
      moveStatusText = tl("✋ 手動接管中", "✋ Manual control", "✋ 手動操作中");
      return;
    }
    if (now < manualOverrideUntil) {
      moveStatusText = tl("✋ 手動接管中", "✋ Manual control", "✋ 手動操作中");
      return;
    }

    // Check & prune expired Moonlight Bell
    if (activeBell) {
      const { game: bGame, ctx } = activeBell;
      if (bGame !== game || !ctx || ctx.boss?.dead || ctx.isTolled?.() || game.state === "over") {
        activeBell = null;
      }
    }

    const intervalMs = activeBell && state.autoBell ? 140 : 220;
    if (now - lastMoveDecisionAt < intervalMs) return;
    lastMoveDecisionAt = now;

    const px = game.player.x;
    const py = game.player.y;
    const clampPt = (tx, ty) => {
      const b = game.bounds;
      if (b) {
        tx = Math.max((b.x0 ?? -Infinity) + 24, Math.min((b.x1 ?? Infinity) - 24, tx));
        ty = Math.max((b.y0 ?? -Infinity) + 24, Math.min((b.y1 ?? Infinity) - 24, ty));
      }
      return [tx, ty];
    };
    const isWalkablePt = (tx, ty) => {
      const [cx, cy] = clampPt(tx, ty);
      if (tx !== cx || ty !== cy) return false;
      if (game.walk && typeof game.walk.walkable === "function") {
        try { return game.walk.walkable(cx, cy); } catch {}
      }
      return true;
    };
    const moveToSafe = (tx, ty) => {
      if (typeof game.moveTo !== "function") return;
      [tx, ty] = clampPt(tx, ty);
      if (lastMoveTarget && Math.hypot(lastMoveTarget.x - tx, lastMoveTarget.y - ty) < 20 && game.movePath && game.movePath.length > 0) {
        return;
      }
      lastMoveTarget = { x: tx, y: ty };
      try {
        game.moveTo(tx, ty);
      } catch {}
    };

    // Prune expired telegraphs
    activeTelegraphs = activeTelegraphs.filter((t) => t && t.game === game && (!t.isActive || t.isActive()));
    const pad = 26;
    const isInShape = (sh, x, y, extra = pad) => {
      if (!sh) return false;
      const sx = x - (sh.x || 0), sy = y - (sh.y || 0);
      if (sh.kind === "circle") return sx * sx + sy * sy < (sh.r + extra) * (sh.r + extra);
      if (sh.kind === "ring") {
        const d = Math.hypot(sx, sy);
        return d < sh.r + extra && d > (sh.r0 || 0) - extra;
      }
      if (sh.kind === "cone") {
        const d = Math.hypot(sx, sy);
        if (d > sh.r + extra) return false;
        if (d < extra * 1.8) return true;
        let ang = Math.atan2(sy, sx) - (sh.ang || 0);
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        return Math.abs(ang) < (sh.half || 0.5) + extra / Math.max(1, d);
      }
      const c = Math.cos(sh.ang || 0), sn = Math.sin(sh.ang || 0);
      const along = sx * c + sy * sn, perp = -sx * sn + sy * c;
      return along > -extra && along < (sh.len || 0) + extra && Math.abs(perp) < (sh.w || 40) / 2 + extra;
    };
    const inDangerZone = (x, y) => activeTelegraphs.some((t) => isInShape(t.shape, x, y, pad));

    // Priority 1: Moonlight Bell safe circle (or unseal sub-boss)
    if (state.autoBell && activeBell) {
      const ctx = activeBell.ctx;
      const sealed = Boolean(ctx.bell?.sealed);
      if (sealed) {
        const sub = typeof ctx.getSubBoss === "function" ? ctx.getSubBoss() : null;
        if (sub && !sub.dead) {
          const dSub = Math.hypot(sub.x - px, sub.y - py);
          moveStatusText = tl("⚔️ 靠近封印小王", "⚔️ Approach seal boss", "⚔️ 封印ボスへ接近");
          if (dSub > 115) {
            moveToSafe(sub.x, sub.y);
          } else {
            game.movePath = null;
            lastMoveTarget = null;
          }
          return;
        }
      }
      const dist = Math.hypot(ctx.x - px, ctx.y - py);
      const safeHoldR = Math.max(24, (Number(ctx.safeR) || 120) * 0.45);
      if (dist > safeHoldR) {
        moveStatusText = tl("🌙 進入月夜貓安全圈", "🌙 Moving to bell safe zone", "🌙 月夜猫の安全圏へ移動");
        moveToSafe(ctx.x, ctx.y);
      } else {
        moveStatusText = tl("🌙 已在安全圈內", "🌙 Safe inside bell zone", "🌙 安全圏内で待機");
        game.movePath = null;
        lastMoveTarget = null;
      }
      return;
    }

    // Priority 1.5: Raid floor portal (Abyss Lake / Nameless Abbey)
    if (state.autoRaidGate && game.raid && game.raid.state?.gateAt > 0) {
      const gate = game.raid.gate;
      if (game.raid.state.moveAt > 0 || (gate && (typeof game.raid.inGate === "function" ? game.raid.inGate(game.player) : Math.hypot(gate.x - px, gate.y - py) <= (gate.r || 48) * 0.7))) {
        moveStatusText = tl("🌀 已抵達傳送點", "🌀 At portal, waiting", "🌀 ポータル到着・待機中");
        game.movePath = null;
        lastMoveTarget = null;
        return;
      }
      if (gate && !(state.autoDodge && activeTelegraphs.length > 0 && inDangerZone(px, py))) {
        moveStatusText = tl("🌀 前往下一層傳送點", "🌀 Moving to next floor portal", "🌀 次の階層のポータルへ移動");
        moveToSafe(gate.x, gate.y);
        return;
      }
    }

    // Resolve closest live boss & dynamic targetEngageR
    let activeBoss = null;
    let distToBoss = Infinity;
    const bossPool = [];
    if (Array.isArray(game.bosses)) bossPool.push(...game.bosses);
    else if (Array.isArray(game.enemies)) bossPool.push(...game.enemies.filter((e) => e && (e.isBoss || e.def?.boss === "mvp" || e.def?.boss === "mini")));
    for (const b of bossPool) {
      if (!b || b.dead || b.removed) continue;
      const d = Math.hypot(b.x - px, b.y - py);
      if (d < distToBoss) { distToBoss = d; activeBoss = b; }
    }

    const isMeleeClass = game.classDef?.scaling === "melee";
    const getWeaponRange = (w) => {
      if (!w) return isMeleeClass ? 110 : 280;
      const isBasicW = Boolean(w.id === game.basicAttack || w.id === game.weaponBasic || String(w.id || "").startsWith("atk_"));
      const defR = Number(typeof w.def?.range === "function" ? w.def.range(w.level) : w.def?.range) || 0;
      if (defR > 0) {
        const reach = Number(game.stats?.reachMult) || 1;
        const area = Number(game.stats?.areaMult) || 1;
        return Math.max(70, Math.min(420, defR * Math.max(reach, isBasicW ? 1 : area)));
      }
      if (w.skill) {
        const area = Number(game.stats?.areaMult) || 1;
        if (w.skill.self) {
          const selfR = Number(w.skill.radius) || Number(w.skill.range) || 0;
          if (selfR > 0) return Math.max(70, Math.min(420, selfR * area));
        } else {
          const castR = Number(w.skill.range) || Number(w.skill.radius) || 0;
          if (castR > 0) return Math.max(70, Math.min(420, castR));
        }
      }
      return isBasicW ? (isMeleeClass ? 110 : 280) : 220;
    };
    const basicWeapon = Array.isArray(game.weapons) ? game.weapons.find((w) => w && (w.id === game.basicAttack || w.id === game.weaponBasic)) : null;
    const basicRange = getWeaponRange(basicWeapon);
    let targetEngageR = isMeleeClass ? 110 : 280;
    if (state.engageStyle === "melee") {
      targetEngageR = Math.min(basicRange, 110);
    } else if (state.engageStyle === "ranged") {
      targetEngageR = Math.max(280, basicRange);
    } else if (game.dmgLog && typeof game.dmgLog.entries === "function" && game.dmgLog.size > 0) {
      const dmgList = [];
      for (const [k, v] of game.dmgLog.entries()) {
        let sum = 0;
        if (typeof v === "number") sum = v;
        else if (v && typeof v.values === "function") {
          for (const sv of v.values()) sum += Number(sv) || 0;
        }
        if (sum > 0) {
          const wId = String(k).split("|")[0];
          dmgList.push({ wId, sum });
        }
      }
      dmgList.sort((a, b) => b.sum - a.sum);
      const top2 = dmgList.slice(0, 2);
      const tot = top2.reduce((n, x) => n + x.sum, 0);
      if (tot > 0) {
        let wSum = 0;
        for (const entry of top2) {
          const w = Array.isArray(game.weapons) ? game.weapons.find((x) => x && x.id === entry.wId) : null;
          wSum += getWeaponRange(w) * (entry.sum / tot);
        }
        targetEngageR = wSum;
      }
    }
    const isShortRange = targetEngageR <= 150;

    // Priority 2: Boss Telegraph Dodge
    if (state.autoDodge && activeTelegraphs.length > 0 && inDangerZone(px, py)) {
      let bestPt = null;
      let bestScore = -Infinity;
      const dirs = 16;
      for (const dist of [70, 130, 200]) {
        for (let i = 0; i < dirs; i++) {
          const ang = (i * Math.PI * 2) / dirs;
          const tx = px + Math.cos(ang) * dist;
          const ty = py + Math.sin(ang) * dist;
          if (!isWalkablePt(tx, ty)) continue;
          const safe = !inDangerZone(tx, ty);
          let sc = (safe ? 10000 : -5000) - dist * 2;
          if (safe && activeBoss) {
            const db = Math.hypot(activeBoss.x - tx, activeBoss.y - ty);
            if (db <= targetEngageR * 0.95) sc += 600 - db * 0.6;
          }
          if (lastEscapeDir !== null) {
            const diff = Math.abs(Math.atan2(Math.sin(ang - lastEscapeDir), Math.cos(ang - lastEscapeDir)));
            sc += (Math.PI - diff) * 40;
          }
          if (sc > bestScore) {
            bestScore = sc;
            bestPt = { x: tx, y: ty, ang, safe };
          }
        }
        if (bestPt && bestPt.safe) break;
      }
      if (bestPt) {
        lastEscapeDir = bestPt.ang;
        moveStatusText = tl("🔴 閃避頭目警示區", "🔴 Dodging boss zone", "🔴 ボス警告回避");
        moveToSafe(bestPt.x, bestPt.y);
        return;
      }
    }

    // Priority 3: Crowd Gap Escape
    if (state.crowdEscape !== "off" && Array.isArray(game.enemies) && game.enemies.length > 0) {
      const hpRatio = game.stats?.maxHp ? (Number(game.hp) || 0) / Number(game.stats.maxHp) : 1;
      let nearCount = 0;
      const secScore = new Array(12).fill(0);
      for (const en of game.enemies) {
        if (!en || en.dead || en.removed) continue;
        const dx = en.x - px, dy = en.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 300) continue;
        if (d < 125) nearCount++;
        const isBossEn = Boolean(en.isBoss || en.def?.boss || en.def?.mini);
        const w = isBossEn ? (isShortRange && state.crowdEscape === "urgent" ? 0.5 : 3.5) : 1;
        const prox = (320 - d) / 320;
        const ang = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
        const sIdx = Math.floor((ang / (Math.PI * 2)) * 12) % 12;
        secScore[sIdx] += w * prox;
        secScore[(sIdx + 1) % 12] += w * prox * 0.45;
        secScore[(sIdx + 11) % 12] += w * prox * 0.45;
      }
      const needEscape = (isShortRange && activeBoss && state.crowdEscape === "urgent")
        ? (nearCount >= 4 && hpRatio < 0.6 && activeTelegraphs.length === 0)
        : (state.crowdEscape === "active" ? nearCount >= 4 : (nearCount >= 6 || (nearCount >= 3 && hpRatio < 0.65)));
      if (needEscape) {
        let bestIdx = -1;
        let bestSc = Infinity;
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12;
          const tx = px + Math.cos(ang) * 140;
          const ty = py + Math.sin(ang) * 140;
          if (!isWalkablePt(tx, ty) || (state.autoDodge && inDangerZone(tx, ty))) continue;
          let penalty = secScore[i];
          if (isShortRange && activeBoss && state.crowdEscape === "urgent") {
            const db = Math.hypot(activeBoss.x - tx, activeBoss.y - ty);
            if (db > targetEngageR * 1.1) penalty += 20;
          }
          if (lastEscapeDir !== null) {
            const diff = Math.abs(Math.atan2(Math.sin(ang - lastEscapeDir), Math.cos(ang - lastEscapeDir)));
            penalty += diff * 0.35;
          }
          if (penalty < bestSc) {
            bestSc = penalty;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) {
          const ang = (bestIdx * Math.PI * 2) / 12;
          lastEscapeDir = ang;
          moveStatusText = tl("👾 怪群缺口突圍", "👾 Escaping monster crowd", "👾 敵群から回避移動");
          moveToSafe(px + Math.cos(ang) * 140, py + Math.sin(ang) * 140);
          return;
        }
      }
    }

    // Priority 4: T3 Shaman Totems & Casters
    if (state.autoT3Totem !== "off" && game.t3) {
      const totems = Array.isArray(game.t3.totems)
        ? game.t3.totems.map((t) => t && t.e).filter((e) => e && !e.dead && !e.removed)
        : [];
      const casters = Array.isArray(game.t3.casters)
        ? game.t3.casters.filter((c) => c && !c.dead && !c.removed)
        : [];

      const pickClosest = (arr, kind) => {
        let best = null, bd = Infinity;
        for (const u of arr) {
          const d = Math.hypot(u.x - px, u.y - py);
          if (d < bd) { bd = d; best = { u, d, kind }; }
        }
        return best;
      };

      const bestTotem = pickClosest(totems, "totem");
      const bestCaster = pickClosest(casters, "caster");
      let target = null;
      if (state.autoT3Totem === "totem") target = bestTotem || bestCaster;
      else if (state.autoT3Totem === "caster") target = bestCaster || bestTotem;
      else {
        if (bestTotem && bestCaster) target = bestTotem.d <= bestCaster.d ? bestTotem : bestCaster;
        else target = bestTotem || bestCaster;
      }

      if (target) {
        if (target.d <= 200) {
          moveStatusText = target.kind === "totem"
            ? tl("🗿 輸出薩滿圖騰中", "🗿 Attacking totem", "🗿 トーテム攻撃中")
            : tl("🗿 輸出薩滿中", "🗿 Attacking shaman", "🗿 シャーマン攻撃中");
          game.movePath = null;
          lastMoveTarget = null;
          return;
        }
        // 12-direction detour scoring to avoid telegraphs & dense crowds on the way
        let bestPt = null, bestSc = -Infinity;
        const stepDist = Math.min(160, Math.max(80, target.d - 160));
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12;
          const tx = px + Math.cos(ang) * stepDist;
          const ty = py + Math.sin(ang) * stepDist;
          if (!isWalkablePt(tx, ty)) continue;
          if (state.autoDodge && activeTelegraphs.length > 0 && inDangerZone(tx, ty)) continue;
          const distAfter = Math.hypot(target.u.x - tx, target.u.y - ty);
          let crowdPen = 0;
          if (Array.isArray(game.enemies)) {
            for (const en of game.enemies) {
              if (!en || en.dead || en.removed) continue;
              const ed = Math.hypot(en.x - tx, en.y - ty);
              if (ed < 110) crowdPen += (110 - ed) * 2.5;
            }
          }
          let sc = (target.d - distAfter) * 3 - crowdPen;
          if (lastEscapeDir !== null) {
            const diff = Math.abs(Math.atan2(Math.sin(ang - lastEscapeDir), Math.cos(ang - lastEscapeDir)));
            sc += (Math.PI - diff) * 12;
          }
          if (sc > bestSc) {
            bestSc = sc;
            bestPt = { x: tx, y: ty, ang };
          }
        }
        if (bestPt) {
          lastEscapeDir = bestPt.ang;
          moveStatusText = target.kind === "totem"
            ? tl("🗿 前往拆薩滿圖騰", "🗿 Moving to totem", "🗿 トーテムへ移動")
            : tl("🗿 前往擊殺薩滿", "🗿 Moving to shaman", "🗿 シャーマンへ移動");
          moveToSafe(bestPt.x, bestPt.y);
          return;
        }
      }
    }

    // Priority 4.5: Auto-Engage Boss within targetEngageR
    if (activeBoss && !inDangerZone(px, py) && distToBoss > targetEngageR * 0.9) {
      const hpRatio = game.stats?.maxHp ? (Number(game.hp) || 0) / Number(game.stats.maxHp) : 1;
      const hasUrgentMeat = Boolean(
        state.autoPickup && state.pickMeat && hpRatio < 0.8 &&
        Array.isArray(game.pickups) && game.pickups.some((pk) => pk && !pk.dead && pk.kind === "meat")
      );
      if (!hasUrgentMeat) {
        let bestPt = null, bestSc = -Infinity;
        const idealD = targetEngageR * 0.85;
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12;
          const tx = activeBoss.x + Math.cos(ang) * idealD;
          const ty = activeBoss.y + Math.sin(ang) * idealD;
          if (!isWalkablePt(tx, ty)) continue;
          if (state.autoDodge && activeTelegraphs.length > 0 && inDangerZone(tx, ty)) continue;
          const moveD = Math.hypot(tx - px, ty - py);
          const sc = -moveD;
          if (sc > bestSc) { bestSc = sc; bestPt = { x: tx, y: ty }; }
        }
        if (bestPt) {
          moveStatusText = isShortRange
            ? tl("⚔️ 貼近頭目輸出", "⚔️ Engaging boss (melee)", "⚔️ ボスへ接近")
            : tl("🎯 調整距離打王", "🎯 Positioning for boss", "🎯 ボス交戦距離へ調整");
          moveToSafe(bestPt.x, bestPt.y);
          return;
        }
      }
    }

    // Priority 5..7: Meat (HP < 80%) > Magnet > Affordable Chest (pause if inside telegraph)
    if (state.autoPickup && Array.isArray(game.pickups) && game.pickups.length > 0) {
      const hpRatio = game.stats?.maxHp ? (Number(game.hp) || 0) / Number(game.stats.maxHp) : 1;
      const needMeat = state.pickMeat && hpRatio < 0.8;
      let canOpenChest = false;
      if (state.pickChest) {
        try {
          canOpenChest = typeof game.chestCost === "function" ? game.zeny >= game.chestCost() : false;
        } catch {}
      }

      let bestMeat = null;
      let bestMeatD2 = Infinity;
      let bestMagnet = null;
      let bestMagnetD2 = Infinity;
      let bestChest = null;
      let bestChestD2 = Infinity;

      for (const p of game.pickups) {
        if (!p || p.dead) continue;
        if (state.autoDodge && activeTelegraphs.length > 0 && inDangerZone(p.x, p.y)) continue;
        const dx = p.x - px;
        const dy = p.y - (py - 20);
        const d2 = dx * dx + dy * dy;
        if (p.kind === "meat" && needMeat) {
          if (d2 < bestMeatD2) { bestMeatD2 = d2; bestMeat = p; }
        } else if (p.kind === "magnet" && state.pickMagnet) {
          if (d2 < bestMagnetD2) { bestMagnetD2 = d2; bestMagnet = p; }
        } else if (p.kind === "chest" && canOpenChest) {
          if (d2 < bestChestD2) { bestChestD2 = d2; bestChest = p; }
        }
      }

      if (bestMeat) {
        moveStatusText = tl("🍖 撿肉補血", "🍖 Picking up meat", "🍖 回復肉を回収中");
        moveToSafe(bestMeat.x, bestMeat.y);
        return;
      }
      if (bestMagnet) {
        moveStatusText = tl("🧲 撿取磁鐵", "🧲 Picking up magnet", "🧲 磁石を回収中");
        moveToSafe(bestMagnet.x, bestMagnet.y);
        return;
      }
      if (bestChest) {
        moveStatusText = tl("🧰 開啟寶箱", "🧰 Opening chest", "🧰 宝箱を回収中");
        moveToSafe(bestChest.x, bestChest.y);
        return;
      }
    }

    lastMoveTarget = null;
    moveStatusText = tl("🛡️ 原地待機輸出", "🛡️ Holding position", "🛡️ 定点戦闘中");
  }

  // ==================== Auto-Restart Loop Engine ====================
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

  let internalRestartClick = false;
  let reviveTimer = null;
  let reviveHandledBtn = null;

  function scheduleReviveCheck() {
    if (reviveTimer) { clearTimeout(reviveTimer); reviveTimer = null; }
    if (!state.enabled || state.reviveMode === "manual") return;
    if (!isGameoverVisible()) return;
    const btnRevive = document.getElementById("btn-revive");
    if (!btnRevive || btnRevive === reviveHandledBtn) return;
    if (isAnyOverlayBlocking()) return;
    reviveTimer = setTimeout(() => {
      reviveTimer = null;
      if (!state.enabled || state.reviveMode === "manual") return;
      if (!isGameoverVisible() || isAnyOverlayBlocking()) return;
      const curRevive = document.getElementById("btn-revive");
      const curRestart = document.getElementById("btn-restart");
      if (!curRevive || curRevive === reviveHandledBtn) return;
      reviveHandledBtn = curRevive;
      if (state.reviveMode === "revive" && !curRevive.disabled) {
        curRevive.click();
        session.lastStatus = tl("👼 已自動使用卡普拉復活", "👼 Auto-revived with Kafra", "👼 自動復活しました");
        pushDecisionLog({ type: "revive", tag: "Revive", pick: "👼 Auto Revive" });
        updateSaver();
        refreshUI();
      } else if (curRestart) {
        const lowKafra = state.reviveMode === "revive" && curRevive.disabled;
        internalRestartClick = true;
        try { curRestart.click(); } finally { internalRestartClick = false; }
        session.lastStatus = lowKafra
          ? tl("⚠️ 卡普拉點數不足，改直接結算", "⚠️ Low Kafra — skipped revive", "⚠️ ポイント不足のため決済へ")
          : tl("⏭️ 跳過復活，進入結算", "⏭️ Skipped revive → Summary", "⏭️ 復活をスキップして決済へ");
        pushDecisionLog({ type: "revive", tag: "Revive", pick: lowKafra ? "⚠️ Low Kafra → Restart" : "⏭️ Skip → Restart" });
        updateSaver();
        refreshUI();
      }
    }, 800);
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

  function stopLoopWithReason(msg) {
    state.enabled = false;
    saveState();
    void syncWakeLock();
    cancelCountdown(msg);
  }

  function handleRunEnd(info) {
    activeBell = null;
    lastMoveTarget = null;
    moveStatusText = "";
    if (!info) return;
    if (info.isCoop) {
      cancelCountdown(tl("多人連線不自動重開", "Skipped: Co-op run", "マルチプレイは自動再出撃対象外"));
      return;
    }
    if (info.isStory) {
      cancelCountdown(tl("劇情關卡不自動重開", "Skipped: Story stage", "ストーリーは自動再出撃対象外"));
      return;
    }
    if (info.isWorldBoss || info.stageId === "ant_hell") {
      cancelCountdown(tl("世界王／蟻后巢穴不自動重開", "Skipped: World Boss / Ant Nest", "ワールドボスは自動再出撃対象外"));
      return;
    }

    const cardsDropped = Number(info.cardCount) || 0;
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
      session.cards += cardsDropped;
      session.eggs += Number(info.eggCount) || 0;

      if (Array.isArray(info.cardItems)) {
        for (const ci of info.cardItems) {
          if (ci && typeof ci === "object") addLootLogEntry("card", ci.name || ci.id, 4, { cardRank: ci.cardRank || "" });
          else addLootLogEntry("card", ci, 4);
        }
      }
      if (Array.isArray(info.eggItems)) {
        for (const nm of info.eggItems) addLootLogEntry("egg", nm, 3);
      }
      if (Array.isArray(info.lootItems)) {
        for (const it of info.lootItems) addLootLogEntry("gear", it?.name, it?.q ?? 0, { tier: Number(it?.t) || 1 });
      }
    }

    if (!state.enabled) {
      refreshUI();
      return;
    }

    // End-of-run auto-sell low-tier gear via __roShopBridge
    if (state.autoSellEnabled && window.__roShopBridge) {
      try {
        const shop = window.__roShopBridge;
        const acc = shop.getAccount();
        const equipped = shop.getEquippedUids();
        const inv = Array.isArray(acc?.inventory) ? acc.inventory : [];
        const t = state.autoSellTiers || {};
        const matchesTier = (it) => {
          const q = it.quality ?? 0;
          const tr = (typeof shop.getTier === "function" ? shop.getTier(it) : it.tier) || 1;
          if (q === 0) return Boolean(t.q0);
          if (q === 1) return Boolean(t.q1);
          if (q === 2) return Boolean(t.q2);
          if (q === 3) return Boolean(t.q3);
          if (q === 4) return (tr === 1 && t.l1) || (tr === 2 && t.l2) || (tr === 3 && t.l3) || (tr === 4 && t.l4);
          if (q >= 5) return (tr === 3 && Boolean(t.r3)) || (tr === 4 && Boolean(t.r4));
          return false;
        };
        const toSell = [];
        let gain = 0;
        for (const it of inv) {
          if (!it || !matchesTier(it)) continue;
          if (state.autoSellScope === "new" && runInvSnapshot && runInvSnapshot.has(it.uid)) continue;
          if (equipped.has(it.uid)) continue;
          if (it.safe) continue;
          if (shop.isStarter(it)) continue;
          if ((Number(it.refine) || 0) > 0) continue;
          if (Array.isArray(it.cards) && it.cards.some(Boolean)) continue;
          if (Array.isArray(it.jewels) && it.jewels.some(Boolean)) continue;
          const pr = Number(shop.getSellPrice(it)) || 0;
          if (pr <= 0) continue;
          toSell.push(it);
          gain += pr;
        }
        if (toSell.length > 0) {
          const sellSet = new Set(toSell.map((x) => x.uid));
          acc.inventory = inv.filter((x) => !sellSet.has(x.uid));
          acc.kafra = Math.max(0, Math.round((acc.kafra || 0) + gain));
          shop.saveAccount(acc);
          session.soldCount += toSell.length;
          session.soldKafra += gain;
          pushDecisionLog({
            kind: "sell",
            tag: tl("結算賣裝", "AutoSell", "自動売却"),
            cands: state.autoSellScope === "new" ? tl("本場新掉落", "New Drops", "今回ドロップ") : tl("全背包", "Full Bag", "全所持品"),
            actions: "",
            pick: `💰 ${toSell.length}${tl("件", "x", "個")} → +${gain.toLocaleString()} Kafra`,
          });
        }
      } catch {}
    }

    if (cardsDropped > 0 && state.vibrateOnCard) {
      vibe([80, 50, 120]);
    }

    if (info.abandoned) {
      cancelCountdown(tl("手動放棄，本次不自動重開", "Abandoned manually — skipped", "手動リタイアのため停止"));
      return;
    }

    if (cardsDropped > 0 && state.stopOnCard) {
      stopLoopWithReason(
        tl(
          `🎉 掉落卡片（+${cardsDropped}），已自動停止循環`,
          `🎉 Card dropped (+${cardsDropped}) — loop stopped`,
          `🎉 カードドロップ（+${cardsDropped}）のため自動停止`
        )
      );
      return;
    }

    if (state.stopLowBattery && isLowBattery()) {
      stopLoopWithReason(
        tl(
          `🔋 電量低於 20%（${getBatteryPct()}%），已自動停刷保護裝置`,
          `🔋 Battery low (${getBatteryPct()}%) — loop stopped`,
          `🔋 バッテリー低下（${getBatteryPct()}%）のため自動停止`
        )
      );
      return;
    }

    const leftTimeMs = getTimeLeftMs();
    if (leftTimeMs !== null && leftTimeMs <= 0) {
      stopLoopWithReason(
        tl(
          `⏰ 已達定時上限（${state.maxMinutes} 分鐘），自動停止循環`,
          `⏰ Time limit reached (${state.maxMinutes}m) — loop stopped`,
          `⏰ 時間上限（${state.maxMinutes}分）に達したため自動停止`
        )
      );
      return;
    }

    if (state.mode === "win" && !info.win) {
      stopLoopWithReason(tl("戰敗已停止循環（僅勝利重開模式）", "Stopped on defeat (Win-only mode)", "敗北したため停止（勝利時のみ再出撃）"));
      return;
    }

    if (state.maxLosses > 0 && session.lossStreak >= state.maxLosses) {
      stopLoopWithReason(
        tl(
          `連續戰敗 ${session.lossStreak} 次，已自動停損`,
          `Stopped after ${session.lossStreak} consecutive defeats`,
          `${session.lossStreak}回連続敗北のため自動停止`
        )
      );
      return;
    }

    if (state.maxRuns > 0 && session.runs >= state.maxRuns) {
      stopLoopWithReason(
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

  let popupPickTimer = null;
  function cancelPopupPick() {
    if (popupPickTimer) {
      clearTimeout(popupPickTimer);
      popupPickTimer = null;
    }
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
    shouldPopupPick() {
      return Boolean(state.enabled && state.popupPick);
    },
    onPopupPick(kind, game, confirmFn) {
      cancelPopupPick();
      if (!state.enabled || !state.popupPick || typeof confirmFn !== "function") return;
      popupPickTimer = setTimeout(() => {
        popupPickTimer = null;
        if (!state.enabled || !state.popupPick) return;
        const pk = document.getElementById("picker");
        if (pk && pk.classList.contains("hidden")) return;
        try {
          confirmFn();
        } catch {}
      }, 800);
    },
    pickLevelCard(game, choices) {
      return pickLevelCard(game, choices);
    },
    pickChestCard(game, choices) {
      return pickChestCard(game, choices);
    },
    pickDeity(game, candidates) {
      return pickDeity(game, candidates);
    },
    onMoonlightBell(game, ctx) {
      if (!game || !ctx) return;
      activeBell = { game, ctx };
    },
    onTelegraph(game, tg) {
      if (!game || !tg || !tg.shape) return;
      activeTelegraphs.push({ ...tg, game });
    },
    onStageStart(info) {
      lastStageInfo = info || null;
      activeBell = null;
      activeTelegraphs = [];
      lastEscapeDir = null;
      lastMoveTarget = null;
      moveStatusText = "";
      try {
        const acc = window.__roShopBridge?.getAccount?.();
        runInvSnapshot = new Set((acc?.inventory || []).map((x) => x && x.uid).filter(Boolean));
      } catch { runInvSnapshot = null; }
      cancelPopupPick();
      cancelCountdown();
      void syncWakeLock();
      refreshUI();
    },
    onTick(game) {
      if (!game) return;
      lastGameRef = game;
      if (!state.enabled) return;
      if (game.state === "playing") {
        if (state.autoPick && !game.autoPick) game.autoPick = true;
        if (state.autoChest && !game.autoChest) game.autoChest = true;
        stepAutoMove(game);
      }
    },
    onRunEnd(info) {
      handleRunEnd(info);
      window.__roToolbox?.onRunEnd?.(info);
    },
    getState() {
      return { ...state };
    },
  };

  // ==================== UI Mounting & Interactions ====================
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
  let toastEl = null;
  let saverEl = null;
  let saverInnerEl = null;
  let saverInfoEl = null;
  let saverHpBarEl = null;
  let saverHpTxtEl = null;
  let saverUnlockBtn = null;
  let saverUnlockFill = null;

  let toggleMainBtn = null;
  let openSaverBtn = null;
  let replayNowBtn = null;
  let resetStatsBtn = null;
  let statsBoxEl = null;
  let lootListEl = null;
  let decisionLogEl = null;
  let newsTabsEl = null;
  let newsBodyEl = null;
  let statusNoteEl = null;
  let modeGrid = null;
  let delayGrid = null;
  let runsGrid = null;
  let lossGrid = null;
  let timeGrid = null;
  let stratGrid = null;
  let classTabsEl = null;
  let skillChipsEl = null;
  let aspectChipsEl = null;
  let advScriptEl = null;
  let scriptMsgEl = null;
  let posGrid = null;
  let crowdGrid = null;
  let t3Grid = null;
  let engageGrid = null;
  let asScopeGrid = null;
  let chkAutoDodge = null;
  let chkAutoSellEn = null;

  let chkAutoPick = null;
  let chkPopupPick = null;
  let chkAutoChest = null;
  let chkAutoDeity = null;
  let chkAutoBell = null;
  let chkAutoRaidGate = null;
  let chkAutoPickup = null;
  let chkPickMeat = null;
  let chkPickMagnet = null;
  let chkPickChest = null;
  let chkVibeCard = null;
  let chkStopCard = null;
  let chkStopBattery = null;
  let chkWakeLock = null;
  let chkFabIconOnly = null;

  function setEnabled(nextVal, viaQuickToggle = false) {
    state.enabled = Boolean(nextVal);
    if (!state.enabled) {
      session.startedAt = 0;
      activeBell = null;
      lastMoveTarget = null;
      moveStatusText = "";
      cancelCountdown(tl("已手動停止循環", "Loop stopped manually", "手動で周回を停止しました"));
      if (viaQuickToggle) showToast(tl("⏹ 自動重開循環：已關閉", "⏹ Auto-Loop: OFF", "⏹ 自動周回：OFF"));
    } else {
      session.startedAt = Date.now();
      session.lossStreak = 0;
      session.lastStatus = tl("循環已開啟，等待關卡結算", "Loop enabled — waiting for stage end", "周回ON・リザルト待機中");
      if (isGameoverVisible() && canReplayCurrent()) {
        startCountdown(getLastStageLabel());
      }
      if (viaQuickToggle) showToast(tl("🔁 自動重開循環：已開啟", "🔁 Auto-Loop: ON", "🔁 自動周回：ON"));
    }
    saveState();
    void syncWakeLock();
    refreshUI();
  }

  function updateFabBadge() {
    if (!fabBtn || !fabBadge || !fabDot) return;
    fabBtn.classList.toggle("ap-on", state.enabled);
    fabBtn.classList.toggle("icon-only", state.fabIconOnly);
    fabDot.style.display = state.fabIconOnly && state.enabled ? "block" : "none";
    const qToggle = document.getElementById("ro-ap-fab-toggle");
    const qSaver = document.getElementById("ro-ap-fab-saver");
    if (qToggle) {
      qToggle.style.display = state.fabQuickToggle ? "inline-flex" : "none";
      qToggle.classList.toggle("ap-on", state.enabled);
      qToggle.classList.toggle("icon-only", state.fabIconOnly);
      if (state.fabIconOnly) {
        qToggle.textContent = state.enabled ? "⏹" : "▶";
      } else if (countdownTimer && countdownLeftMs > 0) {
        qToggle.textContent = `⏹ ${Math.ceil(countdownLeftMs / 1000)}s`;
      } else if (state.enabled) {
        qToggle.textContent = session.runs > 0 ? `⏹ ${tl("停止", "Stop", "停止")} #${session.runs}` : tl("⏹ 停止", "⏹ Stop", "⏹ 停止");
      } else {
        qToggle.textContent = tl("▶ 啟動", "▶ Start", "▶ 開始");
      }
    }
    if (qSaver) {
      qSaver.style.display = state.fabQuickSaver ? "inline-flex" : "none";
      qSaver.classList.toggle("icon-only", state.fabIconOnly);
      qSaver.textContent = state.fabIconOnly ? "🌙" : tl("🌙 暗幕", "🌙 Saver", "🌙 暗幕");
    }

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

  function updateSaver() {
    if (!saverOpen || !saverInfoEl || !saverHpBarEl || !saverHpTxtEl) return;
    const g = lastGameRef;
    const inRun = Boolean(g && g.state !== "over" && g.stats);
    const hp = inRun ? Math.max(0, Math.round(Number(g.hp) || 0)) : 0;
    const maxHp = inRun ? Math.max(1, Math.round(Number(g.stats?.maxHp) || 1)) : 1;
    const hpPct = inRun ? Math.min(100, Math.round((hp / maxHp) * 100)) : 0;
    saverHpBarEl.style.width = `${hpPct}%`;
    saverHpTxtEl.textContent = inRun
      ? `HP ${hp} / ${maxHp} (${hpPct}%) · ⏱ ${formatMMSS(g.time || 0)}`
      : countdownTimer
        ? bannerTextEl?.textContent || ""
        : tl("待機中（尚未進入戰鬥）", "Idle (not in battle)", "待機中（戦闘外）");

    const capStr = state.maxRuns > 0 ? `/${state.maxRuns}` : "";
    const leftMs = getTimeLeftMs();
    const timerPart = leftMs !== null ? ` · ⏳ ${formatMMSS(leftMs / 1000)}` : "";
    const batPct = getBatteryPct();
    const batPart = batPct !== null ? ` · 🔋 ${batPct}%` : "";
    const movePart = moveStatusText ? `<div class="ro-ap-sv-dim">${moveStatusText}</div>` : "";

    saverInfoEl.innerHTML = `
      <div class="ro-ap-sv-title">🌙 ${tl("省電暗幕掛機中", "OLED Power-Saver", "省電力ダークモード")}${state.saverMute ? " 🔇" : ""}</div>
      <div class="ro-ap-sv-stage">${getLastStageLabel()} · ${state.enabled ? tl("循環 ON", "Loop ON", "周回ON") : tl("循環 OFF", "Loop OFF", "周回OFF")}</div>
      ${movePart}
      <div class="ro-ap-sv-row">${tl("場次", "Runs", "回数")} <b>${session.runs}${capStr}</b> (${tl("勝", "W", "勝")} ${session.wins} / ${tl("敗", "L", "敗")} ${session.losses})</div>
      <div class="ro-ap-sv-row">${tl("裝備", "Gear", "装備")} <b>${session.loot}</b> · ${tl("卡片", "Cards", "カード")} <b>${session.cards}</b> · ${tl("蛋", "Eggs", "卵")} <b>${session.eggs}</b>${timerPart}${batPart}</div>
      ${(() => {
        const rares = getSortedLootItems().filter(isLootPinned);
        if (!rares.length) return `<div class="ro-ap-sv-dim" style="margin-top:6px;opacity:.45;">${tl("稀有掉落：暫無", "Rare Drops: None", "レアドロップ：なし")}</div>`;
        return `<div style="margin-top:7px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;">${rares.map((x) => { const f = formatLootTag(x, true); return `<span class="ro-ap-loot-tag" style="font-size:10px;padding:1px 5px;${f.style}">${f.html}</span>`; }).join("")}</div>`;
      })()}
    `;
  }

  function syncSaverMute() {
    const wantMute = Boolean(saverOpen && state.saverMute);
    try { bridge?.setSaverMute?.(wantMute); } catch {}
  }

  function openSaver() {
    saverOpen = true;
    syncSaverMute();
    if (modalOpen) {
      modalOpen = false;
      modalEl && modalEl.classList.remove("open");
    }
    saverEl && saverEl.classList.add("show");
    void syncWakeLock();
    updateSaver();
    if (saverTickTimer) clearInterval(saverTickTimer);
    let ticks = 0;
    saverTickTimer = setInterval(() => {
      if (!saverOpen) return;
      ticks++;
      if (ticks % 120 === 0 && saverInnerEl) {
        saverShiftPhase = (saverShiftPhase + 1) % 4;
        const offsets = [[0, 0], [8, -6], [-8, 6], [6, 8]];
        const [ox, oy] = offsets[saverShiftPhase];
        saverInnerEl.style.transform = `translate(${ox}px, ${oy}px)`;
      }
      updateSaver();
    }, 500);
  }

  function closeSaver() {
    saverOpen = false;
    syncSaverMute();
    saverEl && saverEl.classList.remove("show");
    if (saverTickTimer) {
      clearInterval(saverTickTimer);
      saverTickTimer = null;
    }
    if (saverInnerEl) saverInnerEl.style.transform = "";
    void syncWakeLock();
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
    if (lastStageInfo.isWorldBoss || lastStageInfo.stageId === "ant_hell") return tl("世界王／蟻后巢穴（不支援循環）", "World Boss / Ant Nest (not supported)", "ワールドボス（非対応）");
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
        !lastStageInfo.isStory &&
        !lastStageInfo.isWorldBoss &&
        lastStageInfo.stageId !== "ant_hell"
    );
  }

  function renderClassScriptEditor() {
    if (!classTabsEl || !skillChipsEl || !aspectChipsEl) return;
    const ctx = bridge?.getClassContext ? bridge.getClassContext() : { activeClassId: null, classes: [] };
    const classes = Array.isArray(ctx?.classes) ? ctx.classes : [];

    if (!selectedClassId || !classes.some((c) => c.classId === selectedClassId)) {
      selectedClassId = ctx?.activeClassId || classes[0]?.classId || null;
    }

    classTabsEl.innerHTML = "";
    if (!classes.length) {
      skillChipsEl.innerHTML = `<div class="ro-ap-note" style="margin:0;">${tl("進入角色後即可點選該職業的優先／避開技能。", "Enter a character to configure per-class skill priorities.", "キャラクター選択後に職業別のスキル優先度を設定できます。")}</div>`;
      aspectChipsEl.innerHTML = "";
      if (advScriptEl) advScriptEl.innerHTML = "";
      return;
    }

    for (const cls of classes) {
      const sc = getClassScript(cls.classId);
      const hasCfg = hasScriptConfig(sc);
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ro-ap-btn${cls.classId === selectedClassId ? " active" : ""}`;
      b.textContent = `${cls.className}${cls.classId === ctx.activeClassId ? " ★" : ""}${hasCfg ? " •" : ""}`;
      b.onclick = () => {
        selectedClassId = cls.classId;
        renderClassScriptEditor();
      };
      classTabsEl.appendChild(b);
    }

    const activeCls = classes.find((c) => c.classId === selectedClassId) || classes[0];
    const script = getClassScript(activeCls.classId);
    const validSkillIds = new Set((activeCls.skills || []).map((sk) => sk.id));
    const perksCap = (bridge?.getPerksCap ? bridge.getPerksCap() : null) || lastGameRef?.perksMax || null;
    const maxBan = perksCap ? Math.max(0, Number(perksCap.banish) || 0) : null;
    const banCounts = countScriptBans(script, validSkillIds);
    const canAddBan = () => maxBan === null || countScriptBans(getClassScript(activeCls.classId), validSkillIds).total < maxBan;
    const warnBanFull = () => {
      const msg = tl(`已達 Ban 上限（${maxBan}），請先取消其他技能或寶箱的放逐`, `Ban cap reached (${maxBan}); remove another ban first`, `追放上限（${maxBan}）に達しています`);
      showToast(msg);
      if (scriptMsgEl) { scriptMsgEl.textContent = msg; scriptMsgEl.className = "ro-ap-msg err"; }
    };

    const appendSkillChip = (sk, isOffSpec = false) => {
      const selIdx = script.selected.indexOf(sk.id);
      const priIdx = script.priority.indexOf(sk.id);
      const isAvoid = script.avoid.includes(sk.id);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `ro-ap-chip${priIdx >= 0 ? " pri" : selIdx >= 0 ? " sel" : isAvoid ? " avoid" : ""}`;
      if (isOffSpec) {
        chip.style.borderStyle = "dashed";
        chip.style.opacity = "0.78";
      }
      const prefix = priIdx >= 0 ? `★#${priIdx + 1} ` : selIdx >= 0 ? "📌 " : isAvoid ? "🚫 " : "";
      const basicTag = sk.isBasic ? ` [${tl("普", "B", "通")}]` : "";
      const offSpecTag = isOffSpec ? ` (${tl("非目前專精", "Off-Spec", "別特化")})` : "";
      chip.textContent = `${prefix}${sk.name}${basicTag}${offSpecTag}`;
      chip.onclick = () => {
        const next = sanitizeScript(getClassScript(activeCls.classId));
        const sIdx = next.selected.indexOf(sk.id);
        const pIdx = next.priority.indexOf(sk.id);
        const aIdx = next.avoid.indexOf(sk.id);
        if (sIdx >= 0) {
          next.selected.splice(sIdx, 1);
          next.priority.push(sk.id);
        } else if (pIdx >= 0) {
          next.priority.splice(pIdx, 1);
          if (canAddBan()) {
            next.avoid.push(sk.id);
          } else {
            warnBanFull();
          }
        } else if (aIdx >= 0) {
          next.avoid.splice(aIdx, 1);
        } else {
          next.selected.push(sk.id);
        }
        setClassScript(activeCls.classId, next);
        renderClassScriptEditor();
      };
      skillChipsEl.appendChild(chip);
    };

    skillChipsEl.innerHTML = "";
    for (const sk of activeCls.skills || []) {
      appendSkillChip(sk, false);
    }

    const offSpecSeen = new Set();
    for (const sid of [...(script.selected || []), ...(script.priority || []), ...(script.avoid || [])]) {
      if (!sid || validSkillIds.has(sid) || offSpecSeen.has(sid)) continue;
      offSpecSeen.add(sid);
      const resolvedName = (bridge?.skillName ? bridge.skillName(sid) : null) || sid;
      appendSkillChip({ id: sid, name: resolvedName, isBasic: isBasicSkillId(sid) }, true);
    }

    aspectChipsEl.innerHTML = "";
    for (const asp of ASPECT_DEFS) {
      const on = script.aspects.includes(asp.key);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `ro-ap-btn${on ? " active" : ""}`;
      chip.textContent = tl(asp.zh, asp.en, asp.ja);
      chip.onclick = () => {
        const next = sanitizeScript(getClassScript(activeCls.classId));
        const idx = next.aspects.indexOf(asp.key);
        if (idx >= 0) next.aspects.splice(idx, 1);
        else next.aspects.push(asp.key);
        setClassScript(activeCls.classId, next);
        renderClassScriptEditor();
      };
      aspectChipsEl.appendChild(chip);
    }

    if (advScriptEl) {
      advScriptEl.innerHTML = "";
      const updateScript = (mutator, rerender = true) => {
        const next = sanitizeScript(getClassScript(activeCls.classId));
        mutator(next);
        setClassScript(activeCls.classId, next);
        if (rerender) renderClassScriptEditor();
      };

      const box = document.createElement("div");
      box.className = "ro-ap-adv-box";

      if (!state.autoPick || !state.autoChest) {
        const warn = document.createElement("div");
        warn.style.cssText = "background:rgba(255,180,64,0.14);border:1px solid rgba(255,196,86,0.55);border-radius:7px;padding:6px 8px;margin-bottom:8px;font-size:11.5px;color:#ffe29b;display:flex;align-items:center;justify-content:space-between;gap:8px;";
        const msg = document.createElement("span");
        msg.textContent = tl(
          "⚠️ 上方「自動選技 / 自動開寶箱」未勾選，升級或開箱時會暫停改為手動（下方腳本不會自動執行）。",
          "⚠️ Auto-Pick / Auto-Chest above is OFF, so level-ups/chests will pause for manual picking.",
          "⚠️ 上部の「自動選択 / 自動宝箱」がOFFのため、手動選択で停止します。"
        );
        const fixBtn = document.createElement("button");
        fixBtn.type = "button";
        fixBtn.className = "ro-ap-btn primary";
        fixBtn.style.cssText = "flex-shrink:0;padding:4px 8px;font-size:11px;";
        fixBtn.textContent = tl("一鍵開啟", "Enable", "ONにする");
        fixBtn.onclick = () => {
          state.autoPick = true;
          state.autoChest = true;
          saveState();
          refreshUI();
        };
        warn.appendChild(msg);
        warn.appendChild(fixBtn);
        box.appendChild(warn);
      }

      // Shared Ban budget indicator
      const banBar = document.createElement("div");
      banBar.style.cssText = "background:rgba(223,123,108,0.12);border:1px solid rgba(223,123,108,0.35);border-radius:7px;padding:5px 8px;margin-bottom:8px;font-size:11.5px;color:#ffd2cb;";
      const capStr = maxBan !== null ? `${maxBan}` : tl("未知", "?", "?");
      banBar.innerHTML = `🚫 ${tl("Ban 名額分配", "Ban Budget", "追放枠")}：<b>${banCounts.total} / ${capStr}</b>（${tl("技能", "Skills", "スキル")} ${banCounts.skill} ＋ ${tl("寶箱", "Chest", "宝箱")} ${banCounts.chest}）· ${tl("放逐等技能欄滿格才開始（自動依 4/5 格）", "Banish starts when skill slots are full (4/5)", "スキル枠満了後に追放開始（4/5枠自動）")}`;
      box.appendChild(banBar);

      // 1. Must-have aspects (ignore rarity)
      const mustLbl = document.createElement("div");
      mustLbl.className = "ro-ap-sub-lbl";
      mustLbl.style.marginTop = "0";
      mustLbl.textContent = tl("絕對優先詞條（無視品質）：", "Must-Have Aspects (ignore rarity):", "最優先OP（レア度無視）：");
      box.appendChild(mustLbl);

      const mustGrid = document.createElement("div");
      mustGrid.className = "ro-ap-grid";
      mustGrid.style.marginBottom = "8px";
      for (const asp of ASPECT_DEFS) {
        const on = script.mustAspects.includes(asp.key);
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `ro-ap-btn${on ? " must" : ""}`;
        chip.textContent = `${on ? "★ " : ""}${tl(asp.zh, asp.en, asp.ja)}`;
        chip.onclick = () =>
          updateScript((next) => {
            const idx = next.mustAspects.indexOf(asp.key);
            if (idx >= 0) next.mustAspects.splice(idx, 1);
            else next.mustAspects.push(asp.key);
          });
        mustGrid.appendChild(chip);
      }
      box.appendChild(mustGrid);

      // 2. Skill rules checkboxes
      const addChk = (checked, labelText, onChange) => {
        const lb = document.createElement("label");
        lb.className = "ro-ap-chk";
        const inp = document.createElement("input");
        inp.type = "checkbox";
        inp.checked = Boolean(checked);
        inp.onchange = () => onChange(inp.checked, inp);
        const sp = document.createElement("span");
        sp.textContent = labelText;
        lb.appendChild(inp);
        lb.appendChild(sp);
        box.appendChild(lb);
      };

      addChk(
        script.skillOverRarity,
        tl("技能順位優先於品質（未命中絕對詞條時）", "Skill priority over rarity", "スキル優先度をレア度より優先"),
        (v) => updateScript((n) => { n.skillOverRarity = v; }, false)
      );
      addChk(
        script.autoBanishBasic,
        tl("自動放逐普攻（技能欄滿格後出現普攻時自動 Banish）", "Auto-banish basic attack (when skill slots are full)", "通常攻撃を自動追放（スキル枠満了後）"),
        (v, inp) => {
          if (v && !canAddBan()) {
            inp.checked = false;
            warnBanFull();
            return;
          }
          updateScript((n) => { n.autoBanishBasic = v; });
        }
      );
      addChk(
        script.coreSingleReroll,
        tl("指定／重點技未命中絕對詞條時自動單抽洗詞條", "Single-reroll designated skills missing must-aspects", "必須OP外なら指定技を単発リロール"),
        (v) => updateScript((n) => { n.coreSingleReroll = v; }, false)
      );
      addChk(
        script.unlockAllFirst,
        tl("先開齊所有 ★/📌 技能再集中升級（防單核灌爆）", "Unlock all ★/📌 skills before upgrading", "★/📌スキルを全て習得してから強化"),
        (v) => updateScript((n) => { n.unlockAllFirst = v; }, false)
      );

      const leadRow = document.createElement("div");
      leadRow.className = "ro-ap-adv-row";
      leadRow.innerHTML = `<span>${tl("★ 核心領先 📌 最大等級差：", "Max ★ lead over 📌:", "★と📌の最大レベル差：")}</span>`;
      const leadBtns = document.createElement("div");
      leadBtns.className = "ro-ap-grid";
      for (const n of [0, 2, 3, 5]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `ro-ap-btn${script.coreMaxLead === n ? " active" : ""}`;
        b.textContent = n === 0 ? tl("關閉", "Off", "無効") : `${n}${tl("級", "Lv", "Lv")}`;
        b.onclick = () => updateScript((nx) => { nx.coreMaxLead = n; });
        leadBtns.appendChild(b);
      }
      leadRow.appendChild(leadBtns);
      box.appendChild(leadRow);

      // Reserve reroll_card count
      const resRow = document.createElement("div");
      resRow.className = "ro-ap-adv-row";
      resRow.innerHTML = `<span>${tl("為技能保留單抽次數：", "Reserve single-rerolls for skills:", "スキル用に温存：")}</span>`;
      const resBtns = document.createElement("div");
      resBtns.className = "ro-ap-grid";
      for (const n of [0, 1, 2, 3]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `ro-ap-btn${script.rerollReserve === n ? " active" : ""}`;
        b.textContent = `${n}`;
        b.onclick = () => updateScript((nx) => { nx.rerollReserve = n; });
        resBtns.appendChild(b);
      }
      resRow.appendChild(resBtns);
      box.appendChild(resRow);

      // 3. Deity override (includes basic attack, defaults to Unspecified)
      const deityCandidates = (activeCls.skills || []).filter((sk) => sk.kind !== "passive");
      const deityRow = document.createElement("div");
      deityRow.className = "ro-ap-adv-row";
      deityRow.innerHTML = `<span>${tl("神祇 (Deity) 指定：", "Deity skill:", "Deity指定：")}</span>`;
      const deitySel = document.createElement("select");
      deitySel.className = "ro-ap-sel";
      const optDef = document.createElement("option");
      optDef.value = "";
      optDef.textContent = tl("（不指定）", "(Unspecified)", "（指定なし）");
      deitySel.appendChild(optDef);
      for (const sk of deityCandidates) {
        const opt = document.createElement("option");
        opt.value = sk.id;
        opt.textContent = sk.isBasic ? `${sk.name} [${tl("普", "B", "通")}]` : sk.name;
        deitySel.appendChild(opt);
      }
      deitySel.value = script.deitySkill || "";
      deitySel.onchange = () => updateScript((nx) => { nx.deitySkill = deitySel.value; }, false);
      deityRow.appendChild(deitySel);
      box.appendChild(deityRow);

      // 4. Chest 5-slot targets (exclude skill/Deity), 1-5 priority, and stat-threshold banish-after-pick
      const schema = bridge?.getChestSchema ? bridge.getChestSchema() : { slots: [], items: [] };
      const chestSlots = (Array.isArray(schema?.slots) ? schema.slots : []).filter((sl) => sl && sl.id !== "skill");
      const chestItems = Array.isArray(schema?.items) ? schema.items : [];
      if (chestSlots.length > 0) {
        const chLbl = document.createElement("div");
        chLbl.className = "ro-ap-sub-lbl";
        chLbl.style.marginTop = "8px";
        chLbl.textContent = tl("寶箱 5 槽位設定（優序 1 最優先，同為 1 依品質）：", "Chest 5-Slot Config (Priority 1 highest; ties by quality):", "宝箱5枠設定（優先度1が最優先・同値は品質順）：");
        box.appendChild(chLbl);

        const slotList = document.createElement("div");
        slotList.className = "ro-ap-slot-list";
        const statOpts = [
          ["", tl("拿 1 次即 Ban", "Ban after 1st pick", "1回取得で追放")],
          ["pickup", tl("拾取(m) ≥", "Pickup(m) ≥", "拾得(m) ≥")],
          ["discovery", tl("尋寶(%) ≥", "Discovery(%) ≥", "トレハン(%) ≥")],
          ["crit", tl("爆擊(%) ≥", "Crit(%) ≥", "クリ率(%) ≥")],
          ["haste", tl("冷卻 ≥", "Haste ≥", "CT短縮 ≥")],
        ];

        for (const sl of chestSlots) {
          const wrap = document.createElement("div");
          wrap.className = "ro-ap-slot-row";

          const topLine = document.createElement("div");
          topLine.className = "ro-ap-slot-top";

          const lb = document.createElement("span");
          lb.style.cssText = "font-weight:700;color:#ffe39b;min-width:44px;";
          lb.textContent = sl.name || sl.id;

          const sel = document.createElement("select");
          sel.className = "ro-ap-sel";
          sel.style.flex = "1";
          const optNone = document.createElement("option");
          optNone.value = "";
          optNone.textContent = tl("（不指定）", "(Unspecified)", "（指定なし）");
          sel.appendChild(optNone);
          for (const it of chestItems) {
            if (it.slot !== sl.id) continue;
            const opt = document.createElement("option");
            opt.value = it.id;
            opt.textContent = it.name || it.id;
            sel.appendChild(opt);
          }
          sel.value = script.chestTargets?.[sl.id] || "";
          sel.onchange = () =>
            updateScript((nx) => {
              if (!nx.chestTargets) nx.chestTargets = {};
              if (sel.value) nx.chestTargets[sl.id] = sel.value;
              else delete nx.chestTargets[sl.id];
            }, false);

          const priSel = document.createElement("select");
          priSel.className = "ro-ap-sel";
          priSel.title = tl("選擇優序 (1最優先)", "Priority (1 highest)", "優先度 (1最優先)");
          for (const p of [1, 2, 3, 4, 5]) {
            const po = document.createElement("option");
            po.value = String(p);
            po.textContent = `${tl("順", "P", "順")}${p}`;
            priSel.appendChild(po);
          }
          priSel.value = String(script.chestPriority?.[sl.id] || 1);
          priSel.onchange = () =>
            updateScript((nx) => {
              if (!nx.chestPriority) nx.chestPriority = {};
              nx.chestPriority[sl.id] = Number(priSel.value) || 1;
            }, false);

          const banRule = script.chestBanishSlots?.[sl.id] || { enabled: false, stat: "", val: 0 };
          const banLbl = document.createElement("label");
          banLbl.style.cssText = "display:flex;align-items:center;gap:3px;font-size:11px;color:#ffbdb5;cursor:pointer;white-space:nowrap;";
          const banChk = document.createElement("input");
          banChk.type = "checkbox";
          banChk.checked = Boolean(banRule.enabled);
          banChk.onchange = () => {
            if (banChk.checked && !canAddBan()) {
              banChk.checked = false;
              warnBanFull();
              return;
            }
            updateScript((nx) => {
              if (!nx.chestBanishSlots) nx.chestBanishSlots = {};
              if (banChk.checked) {
                nx.chestBanishSlots[sl.id] = { enabled: true, stat: "", val: 0 };
              } else {
                delete nx.chestBanishSlots[sl.id];
              }
            });
          };
          const banTxt = document.createElement("span");
          banTxt.textContent = "🚫Ban";
          banLbl.appendChild(banChk);
          banLbl.appendChild(banTxt);

          topLine.appendChild(lb);
          topLine.appendChild(sel);
          topLine.appendChild(priSel);
          topLine.appendChild(banLbl);
          wrap.appendChild(topLine);

          {
            const stopRule = script.chestStopRules?.[sl.id] || { stat: "", val: 0 };
            const condLine = document.createElement("div");
            condLine.className = "ro-ap-slot-cond";
            const stSel = document.createElement("select");
            stSel.className = "ro-ap-sel";
            for (const [k, label] of statOpts) {
              const o = document.createElement("option");
              o.value = k;
              o.textContent = label;
              stSel.appendChild(o);
            }
            stSel.value = stopRule.stat || "";
            const valInp = document.createElement("input");
            valInp.type = "number";
            valInp.min = "0";
            valInp.max = "9999";
            valInp.className = "ro-ap-num";
            valInp.value = String(stopRule.val || 0);
            valInp.style.display = stSel.value ? "inline-block" : "none";

            stSel.onchange = () => {
              const st = stSel.value;
              const defV = st === "pickup" ? 20 : st === "discovery" ? 300 : st === "crit" ? 50 : st === "haste" ? 40 : 0;
              updateScript((nx) => {
                if (!nx.chestStopRules) nx.chestStopRules = {};
                if (st) nx.chestStopRules[sl.id] = { stat: st, val: defV };
                else delete nx.chestStopRules[sl.id];
              });
            };
            valInp.onchange = () => {
              updateScript((nx) => {
                if (!nx.chestStopRules) nx.chestStopRules = {};
                if (stSel.value) nx.chestStopRules[sl.id] = { stat: stSel.value, val: Number(valInp.value) || 0 };
              }, false);
            };

            const condLbl = document.createElement("span");
            condLbl.style.cssText = "font-size:11px;color:#ffd9a0;white-space:nowrap;";
            condLbl.textContent = tl("到達數值後不再選取：", "Stop picking at:", "到達後は選ばない：");
            condLine.appendChild(condLbl);
            condLine.appendChild(stSel);
            condLine.appendChild(valInp);
            wrap.appendChild(condLine);
          }

          slotList.appendChild(wrap);
        }
        box.appendChild(slotList);

        addChk(
          script.chestFocus,
          tl("命中指定寶箱道具時自動鎖定 (Focus)", "Auto-Focus targeted chest item on hit", "指定宝箱アイテム獲得時に自動Focus"),
          (v) => updateScript((n) => { n.chestFocus = v; }, false)
        );
        addChk(
          script.chestFillEmptyFirst,
          tl("仍有空指定槽位時優先補齊（降低已裝備精煉權重）", "Prioritize empty targeted slots over refining", "未取得の指定枠を精錬より優先"),
          (v) => updateScript((n) => { n.chestFillEmptyFirst = v; }, false)
        );

        const capRow = document.createElement("div");
        capRow.className = "ro-ap-adv-row";
        capRow.innerHTML = `<span>${tl("寶箱單槽精煉軟上限：", "Chest refine soft cap:", "宝箱精錬ソフト上限：")}</span>`;
        const capBtns = document.createElement("div");
        capBtns.className = "ro-ap-grid";
        for (const n of [0, 3, 5, 8]) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `ro-ap-btn${script.chestRefineSoftCap === n ? " active" : ""}`;
          b.textContent = n === 0 ? tl("關閉", "Off", "無効") : `+${n}`;
          b.onclick = () => updateScript((nx) => { nx.chestRefineSoftCap = n; });
          capBtns.appendChild(b);
        }
        capRow.appendChild(capBtns);
        box.appendChild(capRow);

        const chSRow = document.createElement("div");
        chSRow.className = "ro-ap-adv-row";
        chSRow.innerHTML = `<span>${tl("每次開箱單抽上限：", "Chest single-reroll cap:", "宝箱単発上限：")}</span>`;
        const chSBtns = document.createElement("div");
        chSBtns.className = "ro-ap-grid";
        for (const n of [0, 1, 2, 3, 5]) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `ro-ap-btn${script.chestMaxSingleReroll === n ? " active" : ""}`;
          b.textContent = `${n}`;
          b.onclick = () => updateScript((nx) => { nx.chestMaxSingleReroll = n; });
          chSBtns.appendChild(b);
        }
        chSRow.appendChild(chSBtns);
        box.appendChild(chSRow);

        const chARow = document.createElement("div");
        chARow.className = "ro-ap-adv-row";
        chARow.innerHTML = `<span>${tl("每次開箱全抽上限：", "Chest all-reroll cap:", "宝箱全リロール上限：")}</span>`;
        const chABtns = document.createElement("div");
        chABtns.className = "ro-ap-grid";
        for (const n of [0, 1, 2, 3]) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `ro-ap-btn${script.chestMaxAllReroll === n ? " active" : ""}`;
          b.textContent = `${n}`;
          b.onclick = () => updateScript((nx) => { nx.chestMaxAllReroll = n; });
          chABtns.appendChild(b);
        }
        chARow.appendChild(chABtns);
        box.appendChild(chARow);
      }

      advScriptEl.appendChild(box);
    }
  }

  function renderNewsBox() {
    const secNews = document.getElementById("ro-ap-sec-news");
    if (secNews) secNews.textContent = tl("📜 版本更新內容", "📜 Changelog", "📜 更新履歴");
    if (!newsTabsEl || !newsBodyEl) return;
    newsTabsEl.innerHTML = "";
    AUTOPLAY_CHANGELOG.forEach((entry, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ro-ap-btn${idx === activeNewsIdx ? " active" : ""}`;
      b.textContent = `${entry.ver} (${entry.date.slice(5)})`;
      b.onclick = () => {
        activeNewsIdx = idx;
        renderNewsBox();
      };
      newsTabsEl.appendChild(b);
    });
    const cur = AUTOPLAY_CHANGELOG[activeNewsIdx] || AUTOPLAY_CHANGELOG[0];
    const k = getLangKey();
    const li = k === "zh-TW" ? 1 : k === "ja" ? 3 : 2;
    newsBodyEl.innerHTML = cur.items
      .map((it) => `<div style="margin-bottom:4px;"><span style="display:inline-block;padding:0 5px;border-radius:4px;background:rgba(120,170,255,.22);color:#9ec5ff;font-size:10px;margin-right:5px;">${esc(it[0])}</span>${esc(it[li] || it[1])}</div>`)
      .join("");
  }

  function renderDecisionLog() {
    if (!decisionLogEl) return;
    if (!session.decisionLog.length) {
      decisionLogEl.innerHTML = `<div class="ro-ap-loot-empty">${tl("尚無自動選牌紀錄（開啟自動循環後即會記錄）。", "No auto-pick decisions recorded yet.", "まだ自動選択ログがありません。")}</div>`;
      return;
    }
    decisionLogEl.innerHTML = session.decisionLog
      .map((d) => `<div class="ro-ap-loot-item" style="display:block;line-height:1.4;"><div><b>[${esc(d.tag)}]</b> ${esc(d.pick)}</div><div style="font-size:10px;color:#aebce6;">${tl("候選", "Hand", "候補")}: ${esc(d.cands)}${d.actions ? `<br>${tl("動作", "Act", "動作")}: ${esc(d.actions)}` : ""}</div></div>`)
      .join("");
  }

  function getLootCategoryKey(it) {
    if (it.type === "card") {
      if (it.cardRank === "mvp") return "mvp";
      if (it.cardRank === "mini") return "mini";
      return "card";
    }
    if (it.type === "egg") return "egg";
    const q = Number(it.q) || 0;
    const tr = Math.max(1, Number(it.tier) || 1);
    if (q >= 5) return tr >= 4 ? "r4" : "r13";
    if (q === 4) return tr >= 4 ? "l4" : "l13";
    return "other";
  }

  function isLootPinned(it) {
    const k = getLootCategoryKey(it);
    return Boolean(state.lootPins?.[k]);
  }

  const LOOT_RANK_ORDER = { mvp: 0, mini: 1, r4: 2, r13: 3, l4: 4, l13: 5, card: 6, egg: 7, other: 8 };
  function getLootRank(it) {
    return LOOT_RANK_ORDER[getLootCategoryKey(it)] ?? 8;
  }

  function formatLootTag(it, dim = false) {
    const cat = getLootCategoryKey(it);
    const pinned = isLootPinned(it);
    const safeName = esc(it.name);
    const cnt = it.count > 1 ? ` ×${it.count}` : "";
    if (cat === "mvp") return { html: `👑 ${safeName}${cnt}`, style: dim ? "color:#a8864c;border-color:#a8864c44;" : pinned ? "color:#ffe27a;border-color:#ff6b57;background:rgba(255,100,70,0.16);font-weight:700;" : "color:#ffe27a;border-color:#ffe27a44;" };
    if (cat === "mini") return { html: `🔶 ${safeName}${cnt}`, style: dim ? "color:#9d7b4b;border-color:#9d7b4b44;" : pinned ? "color:#ffcf80;border-color:#ff9f40;background:rgba(255,160,60,0.14);font-weight:700;" : "color:#ffcf80;border-color:#ffcf8044;" };
    if (cat === "r4" || cat === "r13") {
      const tLbl = ` [T${Math.max(1, Number(it.tier) || 1)}]`;
      return { html: `✨ ${safeName}${tLbl}${cnt}`, style: dim ? "color:#8a6b9e;border-color:#8a6b9e44;" : pinned ? "color:#f2a8ff;border-color:#e06cff;background:rgba(220,90,255,0.14);font-weight:700;" : "color:#f2a8ff;border-color:#f2a8ff44;" };
    }
    if (cat === "l4" || cat === "l13") {
      const tLbl = ` [T${Math.max(1, Number(it.tier) || 1)}]`;
      return { html: `⚔️ ${safeName}${tLbl}${cnt}`, style: dim ? "color:#9e8152;border-color:#9e815244;" : pinned ? "color:#ffcf6e;border-color:#ffb84d;background:rgba(255,184,77,0.14);font-weight:700;" : "color:#ffb84d;border-color:#ffb84d55;" };
    }
    const icon = it.type === "card" ? "🃏" : it.type === "egg" ? "🥚" : "⚔️";
    const tLbl = it.type === "gear" ? ` [T${Math.max(1, Number(it.tier) || 1)}]` : "";
    const color = it.type === "card" ? "#ffd573" : QUALITY_COLORS[Math.max(0, Math.min(QUALITY_COLORS.length - 1, it.q))];
    return { html: `${icon} ${safeName}${tLbl}${cnt}`, style: `color:${color};border-color:${color}55;` };
  }

  function getSortedLootItems() {
    return [...session.lootLog.values()].sort((a, b) => {
      const pa = isLootPinned(a) ? 1 : 0, pb = isLootPinned(b) ? 1 : 0;
      if (pa !== pb) return pb - pa;
      const ra = getLootRank(a), rb = getLootRank(b);
      if (ra !== rb) return ra - rb;
      if (b.q !== a.q) return b.q - a.q;
      if ((b.tier || 1) !== (a.tier || 1)) return (b.tier || 1) - (a.tier || 1);
      return b.count - a.count;
    });
  }

  function renderLootLog() {
    if (!lootListEl) return;
    if (session.lootLog.size === 0) {
      lootListEl.innerHTML = `<span class="ro-ap-empty">${tl("尚無掉落明細", "No loot recorded yet", "ドロップ履歴なし")}</span>`;
      return;
    }
    let items = getSortedLootItems();
    if (state.lootPinnedOnly) items = items.filter(isLootPinned);
    if (!items.length) {
      lootListEl.innerHTML = `<span class="ro-ap-empty">${tl("尚無符合置頂條件的掉落", "No pinned loot items yet", "ピン留め対象のドロップなし")}</span>`;
      return;
    }
    lootListEl.innerHTML = items
      .map((it) => {
        const f = formatLootTag(it, false);
        return `<span class="ro-ap-loot-tag" style="${f.style}">${f.html}</span>`;
      })
      .join("");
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
    setText("ro-ap-title", tl("🔁 自動掛機 v2.13（獨立模組）", "🔁 Auto-Loop v2.13", "🔁 自動周回 v2.13（独立）"));
    renderNewsBox();
    setText("ro-ap-sec-loop", tl("循環重開與停損規則", "Loop & Stop-Loss Rules", "自動再出撃・停止ルール"));
    setText("ro-ap-sec-move", tl("精簡撿物與月夜貓躲鐘", "Pickup & Moonlight Bell", "回収・月夜猫安全圏"));
    setText("ro-ap-sec-pick", tl("智慧選技與職業腳本", "Smart Auto-Pick & Class Script", "自動スキル選択・職業別"));
    setText("ro-ap-sec-stats", tl("本輪戰績與戰利品明細", "Session Stats & Loot Log", "戦績・ドロップ明細"));
    setText("ro-ap-lbl-dlog", tl("📜 選牌決策日誌（最新在最上，最多 40 筆）：", "📜 Pick Decision Log (newest first, max 40):", "📜 選択ログ（最新順・最大40件）："));
    setText("ro-ap-dlog-copy", tl("📋 複製日誌", "📋 Copy Log", "📋 ログコピー"));
    setText("ro-ap-dlog-clear", tl("清空日誌", "Clear Log", "ログ消去"));
    setText("ro-ap-sec-ui", tl("按鈕外觀與操作", "Button Style & Controls", "ボタン表示・操作"));

    setText("ro-ap-lbl-mode", tl("重開條件：", "Trigger:", "再出撃条件:"));
    setText("ro-ap-lbl-delay", tl("結算倒數：", "Delay:", "待機秒数:"));
    setText("ro-ap-lbl-runs", tl("目標場次上限：", "Max Runs:", "上限回数:"));
    setText("ro-ap-lbl-loss", tl("連續戰敗停損：", "Defeat Streak Stop:", "連敗ストップ:"));
    setText("ro-ap-lbl-time", tl("定時停刷上限：", "Time Limit:", "時間上限:"));
    setText("ro-ap-lbl-strat", tl("通用保底策略：", "Fallback Strategy:", "基本優先ルール:"));
    setText("ro-ap-lbl-class", tl("依職業腳本（點 1 下 📌指定、2 下 ★重點、3 下 🚫放逐、4 下取消；未選不用）：", "Class Script (1: 📌Pick, 2: ★Priority, 3: 🚫Banish, 4: Off; unmarked unused):", "職業別（1:📌指定 / 2:★重点 / 3:🚫追放 / 4:解除）："));
    setText("ro-ap-lbl-aspect", tl("此職業偏好升級詞條（可複選）：", "Preferred Upgrade Stats:", "優先強化ステータス："));
    setText("ro-ap-lbl-pos", tl("按鈕位置（長按浮動鈕 0.45 秒可快切開／關）：", "Button Pos (Long-press FAB 0.45s to quick-toggle):", "ボタン位置（長押し0.45秒でON/OFF切替）："));
    setText("ro-ap-close-bottom", tl("關閉（ESC）", "Close (ESC)", "閉じる（ESC）"));
    setText("ro-ap-banner-now", tl("立即重開", "Replay Now", "今すぐ再出撃"));
    setText("ro-ap-banner-stop", tl("停止循環", "Stop Loop", "周回停止"));
    setText("ro-ap-open-saver", tl("🌙 省電暗幕", "🌙 OLED Saver", "🌙 省電力暗幕"));
    setText("ro-ap-sv-unlock-lbl", tl("長按 1.5 秒解鎖", "Hold 1.5s to Unlock", "1.5秒長押しで解除"));
    setText("ro-ap-script-export", tl("📋 匯出腳本碼", "📋 Export", "📋 出力"));
    setText("ro-ap-script-import", tl("📥 匯入腳本碼", "📥 Import", "📥 読込"));
    setText("ro-ap-script-clear", tl("🗑️ 清空此職", "🗑️ Clear Class", "🗑️ 初期化"));

    setChkLabel("ro-ap-autopick", tl("<b>自動選技</b>（升級不暫停，依下方策略／職業腳本自動選）", "<b>Auto-Pick Skills</b> (no pause, uses script/strategy below)", "<b>自動スキル選択</b>（一時停止せず下のスクリプトで選択）"));
    setChkLabel("ro-ap-autochest", tl("<b>自動開寶箱</b>（開箱不暫停，依下方 5 槽位腳本自動選）", "<b>Auto-Open Chests</b> (no pause, uses 5-slot script below)", "<b>自動宝箱</b>（一時停止せず下の5枠設定で選択）"));
    setChkLabel("ro-ap-autodeity", tl("<b>自動選神明（依職業腳本 ★優先順位）</b>", "<b>Auto-Pick Deity (follows ★priority)</b>", "<b>Deity自動選択（★優先順）</b>"));
    setChkLabel("ro-ap-popuppick", tl("<b>彈窗再自動選</b>（先顯示選卡視窗約 0.8 秒再選，方便確認腳本）", "<b>Popup Then Auto-Pick</b> (shows cards ~0.8s before picking)", "<b>ポップアップ後に自動選択</b>（約0.8秒表示後に選択）"));
    setChkLabel("ro-ap-autododge", tl("<b>🔴 頭目警示區（紅圈／紅線／扇形）自動閃避</b>", "<b>🔴 Auto-Dodge Boss Telegraph Zones</b>", "<b>🔴 ボス警告エリア自動回避</b>"));
    setChkLabel("ro-ap-autosell-en", tl("<b>啟用結算自動賣裝</b>（每場結束時依下方品質自動清理）", "<b>Enable End-of-Run Auto-Sell</b>", "<b>終了時自動売却を有効化</b>"));
    setText("ro-ap-lbl-crowd", tl("👾 密集怪群突圍走位：", "👾 Crowd Escape:", "👾 敵群回避移動："));
    setText("ro-ap-lbl-t3", tl("🗿 自動拆薩滿圖騰／殺薩滿：", "🗿 T3 Totem / Shaman:", "🗿 T3トーテム／シャーマン："));
    setText("ro-ap-lbl-engage", tl("⚔️ 交戰距離風格：", "⚔️ Engage Distance:", "⚔️ 交戦距離："));
    setText("ro-ap-sec-autosell", tl("🧹 結算自動賣低階裝備", "🧹 End-of-Run Auto-Sell", "🧹 終了時自動売却"));
    setText("ro-ap-quick-replay", tl("🔁 重開上一關", "🔁 Replay", "🔁 再出撃"));
    setText("ro-ap-open-saver", tl("🌙 暗幕", "🌙 Saver", "🌙 暗幕"));
    const apTabNames = {
      loop: tl("🔁 循環", "🔁 Loop", "🔁 周回"),
      move: tl("🏃 走位", "🏃 Move", "🏃 移動"),
      script: tl("🎯 腳本", "🎯 Script", "🎯 設定"),
      log: tl("📜 紀錄", "📜 Log", "📜 履歴"),
      cfg: tl("⚙️ 設定", "⚙️ More", "⚙️ その他"),
    };
    if (modalEl) modalEl.querySelectorAll("#ro-ap-tabs .ro-ap-tab").forEach((tb) => {
      if (apTabNames[tb.dataset.tab]) tb.textContent = apTabNames[tb.dataset.tab];
    });
    if (crowdGrid) {
      const cn = { off: ["關閉", "Off", "OFF"], urgent: ["危急防圍毆", "Urgent", "ピンチ時"], active: ["積極走位", "Active", "積極的"] };
      for (const b of crowdGrid.querySelectorAll("button")) if (cn[b.dataset.val]) b.textContent = tl(...cn[b.dataset.val]);
    }
    if (t3Grid) {
      const tn = { off: ["關閉", "Off", "OFF"], nearest: ["最近優先", "Nearest", "近い順"], totem: ["圖騰優先", "Totem First", "トーテム優先"], caster: ["薩滿優先", "Shaman First", "シャーマン優先"] };
      for (const b of t3Grid.querySelectorAll("button")) if (tn[b.dataset.val]) b.textContent = tl(...tn[b.dataset.val]);
    }
    if (engageGrid) {
      const en = { auto: ["自動", "Auto", "自動"], melee: ["近戰貼王", "Melee Close", "近接密着"], ranged: ["遠程風箏", "Ranged Kite", "遠距離維持"] };
      for (const b of engageGrid.querySelectorAll("button")) if (en[b.dataset.val]) b.textContent = tl(...en[b.dataset.val]);
    }
    if (asScopeGrid) {
      const sn = { new: ["僅賣本場新掉落", "New Drops Only", "今回ドロップのみ"], all: ["全背包掃描", "Full Inventory", "全所持品"] };
      for (const b of asScopeGrid.querySelectorAll("button")) if (sn[b.dataset.val]) b.textContent = tl(...sn[b.dataset.val]);
    }
    setChkLabel("ro-ap-autobell", tl("<b>月夜貓大鐘自動進安全圈</b>（被封印時先靠近封印小王，解封即進圈）", "<b>Moonlight Bell Auto-Safe Zone</b> (approaches seal boss if sealed)", "<b>月夜猫の鐘 自動安全圏</b>（封印時はボスへ接近）"));
    setChkLabel("ro-ap-autoraidgate", tl("<b>自動前往副本傳送點</b>（修道院／深淵湖擊敗頭目後自動尋路進傳送點）", "<b>Auto Raid Floor Portal</b> (walks to portal after boss kill)", "<b>レイド階層ポータル自動移動</b>（ボス撃破後にポータルへ移動）"));
    setChkLabel("ro-ap-autopickup", tl("<b>精簡自動撿物</b>（拉觸控搖桿立即手動讓權 2 秒）", "<b>Smart Pickup Move</b> (yields 2s on manual joystick)", "<b>軽量アイテム回収</b>（手動操作時は2秒譲歩）"));
    setChkLabel("ro-ap-pick-meat", tl("🍖 肉塊（HP &lt; 80%）", "🍖 Meat (&lt;80% HP)", "🍖 肉（HP80%未満）"));
    setChkLabel("ro-ap-pick-magnet", tl("🧲 磁鐵", "🧲 Magnet", "🧲 磁石"));
    setChkLabel("ro-ap-pick-chest", tl("🧰 寶箱（錢夠才開）", "🧰 Chest (if affordable)", "🧰 宝箱（所持金十分）"));
    setChkLabel("ro-ap-vibe-card", tl("<b>出卡震動提醒</b>（掉卡片時手機震動提示）", "<b>Vibrate on Card Drop</b>", "<b>カードドロップ時に振動</b>"));
    setChkLabel("ro-ap-stop-card", tl("<b>出卡自動停刷</b>（掉卡片後停止循環方便檢查）", "<b>Stop Loop on Card Drop</b>", "<b>カード獲得で周回停止</b>"));
    setChkLabel("ro-ap-stop-bat", tl("<b>低電量自動停刷</b>（未充電且電量 ≤ 20% 自動停止）", "<b>Low Battery Stop</b> (≤ 20% unplugged)", "<b>低バッテリー自動停止</b>（20%以下）"));
    setChkLabel("ro-ap-wakelock", tl("<b>手機螢幕常亮（Wake Lock 防鎖屏）</b>", "<b>Keep Screen Awake (Wake Lock)</b>", "<b>画面スリープ防止（Wake Lock）</b>"));
    setChkLabel("ro-ap-icon-only", tl("<b>按鈕只顯示圖示（迷你圓鈕，不擋畫面）</b>", "<b>Icon-only Mini Button</b>", "<b>アイコンのみ表示</b>"));
    setText("ro-ap-lbl-layout", tl("快捷鈕排列方向：", "Quick Button Layout:", "クイックボタン配置："));
    const layoutGridEl = document.getElementById("ro-ap-layout-grid");
    if (layoutGridEl) {
      const lMap = { auto: tl("自動（角落垂直）", "Auto (Vertical)", "自動（縦並び）"), vertical: tl("垂直", "Vertical", "縦並び"), horizontal: tl("橫向", "Horizontal", "横並び") };
      for (const b of layoutGridEl.querySelectorAll("button")) b.textContent = lMap[b.dataset.val] || b.dataset.val;
    }
    setChkLabel("ro-ap-quick-toggle-chk", tl("顯示獨立啟動／停止鈕（▶/⏹）", "Show Quick Start/Stop Button (▶/⏹)", "独立の開始/停止ボタンを表示 (▶/⏹)"));
    setChkLabel("ro-ap-quick-saver-chk", tl("顯示獨立暗幕鈕（🌙）", "Show Quick Saver Button (🌙)", "独立の省電力暗幕ボタンを表示 (🌙)"));
    setChkLabel("ro-ap-saver-mute", tl("🌙 省電暗幕開啟時自動靜音遊戲（解鎖後恢復）", "🌙 Auto-Mute Game in OLED Saver (restores on unlock)", "🌙 省電力暗幕中はゲームを自動ミュート（解除で復元）"));

    if (modeGrid) {
      for (const b of modeGrid.querySelectorAll("button")) {
        b.textContent = b.dataset.val === "all" ? tl("勝敗皆重開", "Win & Defeat", "勝敗問わず") : tl("僅勝利重開", "Win Only", "勝利時のみ");
      }
    }
    if (delayGrid) {
      for (const b of delayGrid.querySelectorAll("button")) b.textContent = `${b.dataset.val}${tl("秒", "s", "秒")}`;
    }
    if (runsGrid) {
      for (const b of runsGrid.querySelectorAll("button")) {
        b.textContent = b.dataset.val === "0" ? tl("無限", "Unlimited", "無制限") : `${b.dataset.val}${tl("場", "", "回")}`;
      }
    }
    setText("ro-ap-lbl-revive", tl("死亡復活彈窗：", "On Death Revive:", "死亡復活ウィンドウ："));
    const reviveGridEl = document.getElementById("ro-ap-revive-grid");
    if (reviveGridEl) {
      const rMap = {
        skip: tl("跳過結算", "Skip → End", "スキップ決済"),
        revive: tl("自動復活", "Auto Revive", "自動復活"),
        manual: tl("手動等待", "Manual", "手動待機"),
      };
      for (const b of reviveGridEl.querySelectorAll("button")) b.textContent = rMap[b.dataset.val] || b.dataset.val;
    }
    setText("ro-ap-lbl-pins", tl("📌 置頂／暗屏顯示：", "📌 Pin & Saver Filter:", "📌 ピン留め／省電力表示："));
    const pinsGridEl = document.getElementById("ro-ap-loot-pins-grid");
    if (pinsGridEl) {
      const pMap = {
        mvp: tl("👑 MVP卡", "👑 MVP", "👑 MVP"),
        mini: tl("🔶 Mini卡", "🔶 Mini", "🔶 Mini"),
        r4: tl("✨ 神器T4", "✨ RelicT4", "✨ 神器T4"),
        r13: tl("✨ 神器T1-3", "✨ Relic1-3", "✨ 神器1-3"),
        l4: tl("⚔️ 傳說T4", "⚔️ LegT4", "⚔️ 伝説T4"),
        l13: tl("⚔️ 傳說T1-3", "⚔️ Leg1-3", "⚔️ 伝説1-3"),
        card: tl("🃏 一般卡", "🃏 Card", "🃏 通常カード"),
        egg: tl("🥚 寵物蛋", "🥚 Egg", "🥚 ペット卵"),
      };
      for (const b of pinsGridEl.querySelectorAll("button")) {
        b.textContent = pMap[b.dataset.pin] || b.dataset.pin;
      }
    }
    setChkLabel("ro-ap-loot-pinned-only", tl("只顯示置頂項目（隱藏其他雜裝）", "Show pinned items only", "ピン留め項目のみ表示"));
    if (lossGrid) {
      for (const b of lossGrid.querySelectorAll("button")) {
        b.textContent = b.dataset.val === "0" ? tl("關閉", "Off", "無効") : `${b.dataset.val}${tl("次", "x", "連敗")}`;
      }
    }
    if (timeGrid) {
      for (const b of timeGrid.querySelectorAll("button")) {
        b.textContent = b.dataset.val === "0" ? tl("無限", "Unlimited", "無制限") : `${b.dataset.val}${tl("分", "m", "分")}`;
      }
    }
    if (stratGrid) {
      const names = {
        vanilla: ["原版隨機", "Vanilla", "通常ランダム"],
        balanced: ["平衡輸出", "Balanced", "バランス"],
        dps: ["極致火力", "Max DPS", "火力特化"],
        survive: ["生存穩掛", "Survival", "生存重視"],
      };
      for (const b of stratGrid.querySelectorAll("button")) {
        const n = names[b.dataset.val];
        if (n) b.textContent = tl(...n);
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
    if (replayNowBtn) replayNowBtn.textContent = tl("🔁 立即重開上一關", "🔁 Replay Last Stage", "🔁 前回のステージを再出撃");
    if (resetStatsBtn) resetStatsBtn.textContent = tl("歸零戰績", "Reset Stats", "戦績リセット");
  }

  function refreshUI() {
    if (!uiReady) return;
    applyI18n();

    if (fabRoot) {
      const isVert = state.fabLayout === "vertical" || (state.fabLayout === "auto" && state.fabPos !== "tc");
      const isBottom = state.fabPos === "bl" || state.fabPos === "br" || state.fabPos === "br2";
      const isRight = state.fabPos === "br" || state.fabPos === "br2" || state.fabPos === "tr";
      const layoutCls = isVert ? (isBottom ? "layout-col-rev" : "layout-col") : (isRight ? "layout-row-rev" : "layout-row");
      const alignCls = state.fabPos === "tc" ? "align-center" : isRight ? "align-end" : "align-start";
      fabRoot.className = `pos-${state.fabPos} ${layoutCls} ${alignCls}`;
    }
    updateFabBadge();
    updateBanner();

    if (toggleMainBtn) {
      toggleMainBtn.className = `ro-ap-btn ro-ap-main-toggle ${state.enabled ? "warn" : "primary"}`;
      toggleMainBtn.textContent = state.enabled
        ? tl("⏹ 停止", "⏹ Stop", "⏹ 停止")
        : tl("▶ 啟動", "▶ Start", "▶ 開始");
    }

    setActiveGrid(modeGrid, state.mode);
    setActiveGrid(delayGrid, state.delaySec);
    setActiveGrid(runsGrid, state.maxRuns);
    setActiveGrid(document.getElementById("ro-ap-revive-grid"), state.reviveMode);
    const pinsGridRef = document.getElementById("ro-ap-loot-pins-grid");
    if (pinsGridRef) {
      for (const b of pinsGridRef.querySelectorAll("button")) b.classList.toggle("active", Boolean(state.lootPins?.[b.dataset.pin]));
    }
    const pinnedOnlyRef = document.getElementById("ro-ap-loot-pinned-only");
    if (pinnedOnlyRef) pinnedOnlyRef.checked = Boolean(state.lootPinnedOnly);
    setActiveGrid(lossGrid, state.maxLosses);
    setActiveGrid(timeGrid, state.maxMinutes);
    setActiveGrid(stratGrid, state.pickStrategy);
    setActiveGrid(posGrid, state.fabPos);
    setActiveGrid(document.getElementById("ro-ap-layout-grid"), state.fabLayout);
    const qtChk = document.getElementById("ro-ap-quick-toggle-chk");
    if (qtChk) qtChk.checked = Boolean(state.fabQuickToggle);
    const qsChk = document.getElementById("ro-ap-quick-saver-chk");
    if (qsChk) qsChk.checked = Boolean(state.fabQuickSaver);
    setActiveGrid(crowdGrid, state.crowdEscape);
    setActiveGrid(t3Grid, state.autoT3Totem);
    setActiveGrid(engageGrid, state.engageStyle);
    setActiveGrid(asScopeGrid, state.autoSellScope);

    if (chkAutoPick) chkAutoPick.checked = state.autoPick;
    if (chkAutoChest) chkAutoChest.checked = state.autoChest;
    if (chkAutoDeity) chkAutoDeity.checked = state.autoDeity;
    if (chkPopupPick) chkPopupPick.checked = state.popupPick;
    if (chkAutoBell) chkAutoBell.checked = state.autoBell;
    if (chkAutoRaidGate) chkAutoRaidGate.checked = state.autoRaidGate;
    if (chkAutoDodge) chkAutoDodge.checked = state.autoDodge;
    if (chkAutoSellEn) chkAutoSellEn.checked = state.autoSellEnabled;
    for (const k of ["q0", "q1", "q2", "q3", "l1", "l2", "l3", "l4", "r3", "r4"]) {
      const el = document.getElementById(`ro-ap-as-${k}`);
      if (el) el.checked = Boolean(state.autoSellTiers?.[k]);
    }
    if (chkAutoPickup) chkAutoPickup.checked = state.autoPickup;
    if (chkPickMeat) { chkPickMeat.checked = state.pickMeat; chkPickMeat.disabled = !state.autoPickup; }
    if (chkPickMagnet) { chkPickMagnet.checked = state.pickMagnet; chkPickMagnet.disabled = !state.autoPickup; }
    if (chkPickChest) { chkPickChest.checked = state.pickChest; chkPickChest.disabled = !state.autoPickup; }
    if (chkVibeCard) chkVibeCard.checked = state.vibrateOnCard;
    if (chkStopCard) chkStopCard.checked = state.stopOnCard;
    if (chkStopBattery) chkStopBattery.checked = state.stopLowBattery;
    if (chkWakeLock) chkWakeLock.checked = state.wakeLock;
    if (chkFabIconOnly) chkFabIconOnly.checked = state.fabIconOnly;
    const saverMuteRef = document.getElementById("ro-ap-saver-mute");
    if (saverMuteRef) saverMuteRef.checked = Boolean(state.saverMute);

    if (replayNowBtn) replayNowBtn.disabled = !canReplayCurrent();

    if (statsBoxEl) {
      const capStr = state.maxRuns > 0 ? ` / ${state.maxRuns}` : "";
      const leftMs = getTimeLeftMs();
      const timeStr = leftMs !== null ? ` · ⏳ <b>${formatMMSS(leftMs / 1000)}</b>` : "";
      const batPct = getBatteryPct();
      const batStr = batPct !== null ? ` · 🔋 <b>${batPct}%</b>` : "";
      const pLeft = lastGameRef?.perksLeft;
      const perkStr = pLeft
        ? `（${tl("本場剩餘 放逐", "Left: Banish", "残り 追放")} <b>${pLeft.banish ?? 0}</b> · ${tl("單抽", "1x", "単")} <b>${pLeft.reroll_card ?? 0}</b> · ${tl("全抽", "All", "全")} <b>${pLeft.reroll ?? 0}</b>）`
        : "";
      statsBoxEl.innerHTML = [
        `${tl("鎖定關卡", "Stage", "対象")}：<b>${getLastStageLabel()}</b>`,
        `${tl("完成場次", "Runs", "回数")}：<b>${session.runs}${capStr}</b>（${tl("勝", "W", "勝")} <b>${session.wins}</b> / ${tl("敗", "L", "敗")} <b>${session.losses}</b>${session.lossStreak > 0 ? ` · ${tl("連敗", "Streak", "連敗")} <b>${session.lossStreak}</b>` : ""}）${timeStr}${batStr}`,
        `${tl("累計掉落", "Loot", "累計")}：${tl("裝備", "Gear", "装備")} <b>${session.loot}</b> · ${tl("卡片", "Cards", "カード")} <b>${session.cards}</b> · ${tl("寵物蛋", "Eggs", "卵")} <b>${session.eggs}</b>`,
        `🚫 ${tl("自動放逐", "Banished", "自動追放")}：<b>${session.banished}</b> · 🎲 ${tl("重抽", "Rerolls", "リロール")}：<b>${session.rerolled}</b> ${perkStr}`,
        session.soldCount > 0 ? `🧹 ${tl("結算賣出", "Auto-Sold", "自動売却")}：<b>${session.soldCount}</b>${tl("件", "x", "個")}（+${session.soldKafra.toLocaleString()} Kafra）` : "",
        session.lastDecision ? `${tl("最近決策", "Last", "直近")}：<b>${esc(session.lastDecision)}</b>` : "",
      ].filter(Boolean).join("<br>");
    }

    renderLootLog();
    renderDecisionLog();
    if (modalOpen) renderClassScriptEditor();

    if (statusNoteEl) {
      statusNoteEl.textContent = session.lastStatus
        ? `${tl("狀態", "Status", "状態")}：${session.lastStatus}`
        : tl(
            "長按浮動鈕 0.45 秒可直接開／關循環；手機掛機可開「🌙 省電暗幕」防誤觸省電。",
            "Long-press the FAB (0.45s) to quick-toggle; use OLED Saver to save battery & block touches.",
            "ボタン長押し0.45秒でON/OFF切替。省電力暗幕で誤操作と発熱を防止できます。"
          );
    }
  }

  function mountUI() {
    if (document.getElementById("ro-ap-root")) return;

    const style = document.createElement("style");
    style.textContent = `
      #ro-ap-root {
        position: fixed;
        z-index: 99998;
        display: flex;
        gap: 6px;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
      }
      #ro-ap-root.pos-bl { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); left: calc(12px + env(safe-area-inset-left, 0px)); }
      #ro-ap-root.pos-br { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-br2 { bottom: calc(60px + env(safe-area-inset-bottom, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-tr { top: calc(10px + env(safe-area-inset-top, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
      #ro-ap-root.pos-tl { top: calc(10px + env(safe-area-inset-top, 0px)); left: calc(12px + env(safe-area-inset-left, 0px)); }
      #ro-ap-root.pos-tc { top: calc(8px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); }
      #ro-ap-root.layout-col { flex-direction: column; }
      #ro-ap-root.layout-col-rev { flex-direction: column-reverse; }
      #ro-ap-root.layout-row { flex-direction: row; }
      #ro-ap-root.layout-row-rev { flex-direction: row-reverse; }
      #ro-ap-root.align-start { align-items: flex-start; }
      #ro-ap-root.align-end { align-items: flex-end; }
      #ro-ap-root.align-center { align-items: center; }

      #ro-ap-fab, #ro-ap-fab-toggle, #ro-ap-fab-saver {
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
        touch-action: manipulation;
      }
      #ro-ap-fab.ap-on, #ro-ap-fab-toggle.ap-on {
        border-color: rgba(84, 197, 135, 0.85);
        box-shadow: 0 0 12px rgba(47, 143, 91, 0.55), 0 4px 14px rgba(0, 0, 0, 0.35);
      }
      #ro-ap-fab:hover, #ro-ap-fab-toggle:hover, #ro-ap-fab-saver:hover { background: rgba(28, 44, 80, 0.95); }
      #ro-ap-fab.icon-only, #ro-ap-fab-toggle.icon-only, #ro-ap-fab-saver.icon-only {
        width: 34px;
        height: 34px;
        padding: 0;
        border-radius: 50%;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      }
      #ro-ap-fab.icon-only #ro-ap-badge { display: none; }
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
      #ro-ap-badge.off { background: rgba(255, 255, 255, 0.16); color: #cbd5f0; }

      #ro-ap-toast {
        position: fixed;
        top: calc(16px + env(safe-area-inset-top, 0px));
        left: 50%;
        transform: translateX(-50%) translateY(-10px);
        z-index: 100006;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(22, 32, 56, 0.95);
        border: 1px solid rgba(164, 194, 255, 0.45);
        color: #ffffff;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        font-size: 12.5px;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
      }
      #ro-ap-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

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
      #ro-ap-banner.show { display: flex; }
      #ro-ap-banner-text { font-size: 13px; font-weight: 700; color: #ffffff; line-height: 1.35; }
      .ro-ap-prog-wrap { width: 100%; height: 5px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); overflow: hidden; }
      #ro-ap-banner-bar { height: 100%; width: 100%; background: linear-gradient(90deg, #3ee287, #ffd573); transition: width 0.1s linear; }
      .ro-ap-banner-acts { display: flex; gap: 6px; }
      .ro-ap-banner-acts .ro-ap-btn { flex: 1; padding: 8px 8px; font-size: 12.5px; }
      .ro-ap-banner-acts .ro-ap-btn.icon-sm { flex: 0 0 auto; padding: 8px 11px; }

      #ro-ap-saver {
        position: fixed;
        inset: 0;
        z-index: 100005;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.96);
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: rgba(210, 222, 245, 0.72);
        padding: 20px;
        box-sizing: border-box;
      }
      #ro-ap-saver.show { display: flex; }
      #ro-ap-saver-inner {
        width: 100%;
        max-width: 340px;
        text-align: center;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transition: transform 0.6s ease;
      }
      .ro-ap-sv-title { font-size: 14px; font-weight: 700; color: rgba(158, 192, 255, 0.72); }
      .ro-ap-sv-stage { font-size: 13px; color: rgba(255, 255, 255, 0.78); font-weight: 700; }
      .ro-ap-sv-dim { font-size: 12px; color: rgba(126, 226, 168, 0.75); }
      .ro-ap-sv-row { font-size: 12px; color: rgba(195, 208, 232, 0.65); }
      .ro-ap-sv-row b { color: rgba(255, 213, 115, 0.8); }
      .ro-ap-sv-hpwrap { width: 100%; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
      #ro-ap-sv-hpbar { height: 100%; width: 0%; background: rgba(62, 226, 135, 0.75); transition: width 0.25s ease; }
      #ro-ap-sv-hptxt { font-size: 11.5px; color: rgba(200, 215, 240, 0.65); }
      #ro-ap-sv-unlock {
        position: relative;
        overflow: hidden;
        margin-top: 16px;
        padding: 13px 16px;
        border-radius: 999px;
        border: 1px solid rgba(164, 194, 255, 0.3);
        background: rgba(255, 255, 255, 0.06);
        color: rgba(235, 242, 255, 0.82);
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        touch-action: none;
      }
      #ro-ap-sv-unlock-fill {
        position: absolute;
        inset: 0 auto 0 0;
        width: 0%;
        background: rgba(58, 109, 240, 0.55);
        pointer-events: none;
      }
      #ro-ap-sv-unlock-lbl { position: relative; z-index: 1; }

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
      #ro-ap-modal.open { display: flex; }
      #ro-ap-panel {
        width: 100%;
        max-width: 440px;
        max-height: 90vh;
        overflow-y: auto;
        background: #162038;
        border: 1px solid rgba(164, 194, 255, 0.35);
        border-radius: 14px;
        padding: 15px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);
        box-sizing: border-box;
      }
      .ro-ap-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 11px; }
      .ro-ap-title { font-size: 15.5px; font-weight: 800; color: #ffffff; }
      .ro-ap-close { background: rgba(255, 255, 255, 0.1); border: none; color: #dce6ff; width: 28px; height: 28px; border-radius: 8px; font-size: 15px; cursor: pointer; }
      .ro-ap-top-acts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 8px; position: sticky; top: 0; z-index: 4; background: #141a2b; padding: 4px 0 6px; border-bottom: 1px solid rgba(132,185,255,0.18); }
      .ro-ap-top-acts .ro-ap-btn { padding: 7px 4px; font-size: 11.5px; text-align: center; }
      .ro-ap-tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-bottom: 10px; }
      .ro-ap-tab { padding: 6px 2px; border-radius: 7px; border: 1px solid rgba(164, 194, 255, 0.25); background: rgba(255,255,255,0.06); color: #cfe0ff; font-size: 11.5px; font-weight: 700; cursor: pointer; text-align: center; }
      .ro-ap-tab.active { background: rgba(88, 146, 255, 0.34); border-color: rgba(132, 185, 255, 0.85); color: #fff; }
      .ro-ap-main-toggle { flex: 1; padding: 10px 10px !important; font-size: 13.5px !important; }
      .ro-ap-saver-btn { flex: 0 0 auto; padding: 10px 11px !important; font-size: 12.5px !important; background: rgba(45, 58, 92, 0.85); }
      .ro-ap-sec { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 11px 12px; margin-bottom: 10px; }
      .ro-ap-sec h4 { margin: 0 0 8px 0; font-size: 13px; color: #9ec0ff; display: flex; justify-content: space-between; align-items: center; }
      .ro-ap-sub-lbl { font-size: 11.5px; color: #b7c4e0; margin: 8px 0 4px 0; }
      .ro-ap-sub-lbl:first-of-type { margin-top: 0; }
      .ro-ap-grid { display: flex; flex-wrap: wrap; gap: 6px; }
      .ro-ap-sub-chks { display: flex; flex-wrap: wrap; gap: 8px 12px; margin: 4px 0 6px 18px; }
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
      .ro-ap-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .ro-ap-btn.active { background: #3a6df0; border-color: #79a3ff; color: #fff; }
      .ro-ap-btn.primary { background: #2f8f5b; border-color: #54c587; color: #fff; }
      .ro-ap-btn.warn { background: #a0473a; border-color: #df7b6c; color: #fff; }
      .ro-ap-chip {
        padding: 5px 9px;
        border-radius: 999px;
        border: 1px solid rgba(164, 194, 255, 0.25);
        background: rgba(255, 255, 255, 0.06);
        color: #dce6ff;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .ro-ap-chip.sel { background: rgba(58, 109, 240, 0.32); border-color: #79a3ff; color: #e2ecff; }
      .ro-ap-chip.pri { background: rgba(47, 143, 91, 0.42); border-color: #ffd573; color: #fff4c8; }
      .ro-ap-chip.avoid { background: rgba(160, 71, 58, 0.35); border-color: #df7b6c; color: #ffbdb5; text-decoration: line-through; }
      .ro-ap-btn.must { background: linear-gradient(135deg, #a6621c, #72369c); border-color: #ffe39a; color: #fff7db; }
      .ro-ap-adv-box { margin-top: 8px; padding: 9px; border-radius: 9px; background: rgba(0, 0, 0, 0.24); border: 1px solid rgba(164, 194, 255, 0.16); }
      .ro-ap-adv-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-top: 7px; font-size: 11.5px; color: #dce6ff; }
      .ro-ap-sel { padding: 4px 7px; border-radius: 6px; border: 1px solid rgba(164, 194, 255, 0.32); background: #141e33; color: #f3f7ff; font-size: 11.5px; max-width: 100%; }
      .ro-ap-slot-list { display: flex; flex-direction: column; gap: 6px; margin: 6px 0 8px; }
      .ro-ap-slot-row { display: flex; flex-direction: column; gap: 4px; padding: 5px 7px; border-radius: 7px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(164, 194, 255, 0.12); }
      .ro-ap-slot-top { display: flex; align-items: center; gap: 5px; font-size: 11.5px; }
      .ro-ap-slot-cond { display: flex; align-items: center; gap: 6px; padding-left: 49px; }
      .ro-ap-num { width: 64px; padding: 3px 6px; border-radius: 6px; border: 1px solid rgba(164, 194, 255, 0.32); background: #141e33; color: #ffd573; font-size: 11.5px; font-weight: 700; }
      .ro-ap-chk { display: flex; align-items: flex-start; gap: 7px; font-size: 12px; line-height: 1.4; margin-bottom: 7px; cursor: pointer; color: #eef3ff; }
      .ro-ap-chk:last-child { margin-bottom: 0; }
      .ro-ap-chk input { margin-top: 2px; }
      .ro-ap-stats { background: rgba(0, 0, 0, 0.25); border-radius: 8px; padding: 8px 10px; font-size: 12px; margin-bottom: 8px; line-height: 1.6; }
      .ro-ap-stats b { color: #ffd573; }
      .ro-ap-loot-list {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        max-height: 92px;
        overflow-y: auto;
        background: rgba(0, 0, 0, 0.2);
        border-radius: 8px;
        padding: 6px 8px;
        margin-bottom: 8px;
      }
      .ro-ap-loot-tag {
        font-size: 11px;
        padding: 2px 6px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.05);
      }
      .ro-ap-empty { font-size: 11px; color: #94a5c7; }
      .ro-ap-note { font-size: 11px; color: #b7c4e0; margin-top: 6px; line-height: 1.45; }
      .ro-ap-msg { font-size: 11.5px; color: #7ee2a8; margin-top: 5px; min-height: 14px; }
      .ro-ap-msg.err { color: #ff9a92; }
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
      <button id="ro-ap-fab-toggle" type="button">▶ 啟動</button>
      <button id="ro-ap-fab-saver" type="button">🌙 暗幕</button>
    `;
    document.body.appendChild(fabRoot);

    toastEl = document.createElement("div");
    toastEl.id = "ro-ap-toast";
    document.body.appendChild(toastEl);

    bannerEl = document.createElement("div");
    bannerEl.id = "ro-ap-banner";
    bannerEl.innerHTML = `
      <div id="ro-ap-banner-text"></div>
      <div class="ro-ap-prog-wrap"><div id="ro-ap-banner-bar"></div></div>
      <div class="ro-ap-banner-acts">
        <button type="button" class="ro-ap-btn primary" id="ro-ap-banner-now">立即重開</button>
        <button type="button" class="ro-ap-btn warn" id="ro-ap-banner-stop">停止循環</button>
        <button type="button" class="ro-ap-btn icon-sm" id="ro-ap-banner-saver" title="OLED">🌙</button>
      </div>
    `;
    document.body.appendChild(bannerEl);

    saverEl = document.createElement("div");
    saverEl.id = "ro-ap-saver";
    saverEl.innerHTML = `
      <div id="ro-ap-saver-inner">
        <div id="ro-ap-sv-info"></div>
        <div class="ro-ap-sv-hpwrap"><div id="ro-ap-sv-hpbar"></div></div>
        <div id="ro-ap-sv-hptxt"></div>
        <button type="button" id="ro-ap-sv-unlock">
          <span id="ro-ap-sv-unlock-fill"></span>
          <span id="ro-ap-sv-unlock-lbl">長按 1.5 秒解鎖</span>
        </button>
      </div>
    `;
    document.body.appendChild(saverEl);

    modalEl = document.createElement("div");
    modalEl.id = "ro-ap-modal";
    modalEl.innerHTML = `
      <div id="ro-ap-panel">
        <div class="ro-ap-head">
          <div class="ro-ap-title" id="ro-ap-title">🔁 自動掛機 v2.13（獨立模組）</div>
          <button type="button" class="ro-ap-close" id="ro-ap-close">✕</button>
        </div>

        <div class="ro-ap-top-acts">
          <button type="button" class="ro-ap-btn primary ro-ap-main-toggle" id="ro-ap-toggle-main">▶ 啟動</button>
          <button type="button" class="ro-ap-btn" id="ro-ap-quick-replay">🔁 重開上一關</button>
          <button type="button" class="ro-ap-btn ro-ap-saver-btn" id="ro-ap-open-saver">🌙 暗幕</button>
        </div>

        <div class="ro-ap-tabs" id="ro-ap-tabs">
          <button type="button" class="ro-ap-tab active" data-tab="loop">🔁 循環</button>
          <button type="button" class="ro-ap-tab" data-tab="move">🏃 走位</button>
          <button type="button" class="ro-ap-tab" data-tab="script">🎯 腳本</button>
          <button type="button" class="ro-ap-tab" data-tab="log">📜 紀錄</button>
          <button type="button" class="ro-ap-tab" data-tab="cfg">⚙️ 設定</button>
        </div>

        <div class="ro-ap-sec" data-tab="loop">
          <h4 id="ro-ap-sec-loop">循環重開與停損規則</h4>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-mode">重開條件：</div>
          <div class="ro-ap-grid" id="ro-ap-mode-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-delay">結算倒數：</div>
          <div class="ro-ap-grid" id="ro-ap-delay-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-runs">目標場次上限：</div>
          <div class="ro-ap-grid" id="ro-ap-runs-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-loss">連續戰敗停損：</div>
          <div class="ro-ap-grid" id="ro-ap-loss-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-time">定時停刷上限：</div>
          <div class="ro-ap-grid" id="ro-ap-time-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-revive">死亡復活彈窗：</div>
          <div class="ro-ap-grid" id="ro-ap-revive-grid" style="margin-bottom:8px;"></div>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-vibe-card" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-stop-card" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-stop-bat" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-wakelock" /><span></span></label>
        </div>

        <div class="ro-ap-sec" data-tab="move">
          <h4 id="ro-ap-sec-move">精簡撿物與月夜貓躲鐘</h4>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autododge" /><span></span></label>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-crowd">👾 密集怪群突圍走位：</div>
          <div class="ro-ap-grid" id="ro-ap-crowd-grid" style="margin-bottom:8px;"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-t3">🗿 自動拆薩滿圖騰／殺薩滿：</div>
          <div class="ro-ap-grid" id="ro-ap-t3-grid" style="margin-bottom:8px;"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-engage">⚔️ 交戰距離風格：</div>
          <div class="ro-ap-grid" id="ro-ap-engage-grid" style="margin-bottom:8px;"></div>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autobell" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autoraidgate" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autopickup" /><span></span></label>
          <div class="ro-ap-sub-chks">
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-pick-meat" /><span></span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-pick-magnet" /><span></span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-pick-chest" /><span></span></label>
          </div>
        </div>

        <div class="ro-ap-sec" data-tab="script">
          <h4 id="ro-ap-sec-pick">智慧選技與職業腳本</h4>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autopick" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autochest" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autodeity" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-popuppick" /><span></span></label>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-strat">通用保底策略：</div>
          <div class="ro-ap-grid" id="ro-ap-strat-grid"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-class">依職業腳本：</div>
          <div class="ro-ap-grid" id="ro-ap-class-tabs" style="margin-bottom:7px;"></div>
          <div class="ro-ap-grid" id="ro-ap-skill-chips"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-aspect">此職業偏好升級詞條：</div>
          <div class="ro-ap-grid" id="ro-ap-aspect-chips" style="margin-bottom:8px;"></div>
          <div id="ro-ap-adv-script" style="margin-bottom:8px;"></div>
          <div class="ro-ap-grid">
            <button type="button" class="ro-ap-btn" id="ro-ap-script-export">📋 匯出腳本碼</button>
            <button type="button" class="ro-ap-btn" id="ro-ap-script-import">📥 匯入腳本碼</button>
            <button type="button" class="ro-ap-btn warn" id="ro-ap-script-clear">🗑️ 清空此職</button>
          </div>
          <div class="ro-ap-msg" id="ro-ap-script-msg"></div>
        </div>

        <div class="ro-ap-sec" data-tab="script">
          <h4 id="ro-ap-sec-autosell">🧹 結算自動賣低階裝備</h4>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-autosell-en" /><span></span></label>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:5px 10px;margin:6px 0;font-size:11.5px;">
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-q0" /><span>普通 (Q0)</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-q1" /><span>優良 (Q1)</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-q2" /><span>稀有 (Q2)</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-q3" /><span>史詩 (Q3)</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-l1" /><span>傳說 T1</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-l2" /><span>傳說 T2</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-l3" /><span>傳說 T3</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-l4" /><span>傳說 T4</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-r3" /><span>神器 T3</span></label>
            <label class="ro-ap-chk" style="margin:0;"><input type="checkbox" id="ro-ap-as-r4" /><span>神器 T4</span></label>
          </div>
          <div class="ro-ap-grid" id="ro-ap-as-scope-grid"></div>
          <div class="ro-ap-note" id="ro-ap-as-note">🛡️ 排除穿戴中／上鎖／初始／有精煉／插卡／插寶石</div>
        </div>

        <div class="ro-ap-sec" data-tab="log">
          <h4 id="ro-ap-sec-stats">本輪戰績與戰利品明細</h4>
          <div class="ro-ap-stats" id="ro-ap-stats-box"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-pins">📌 置頂／暗屏顯示：</div>
          <div class="ro-ap-grid" id="ro-ap-loot-pins-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:4px;"></div>
          <label class="ro-ap-chk" style="margin-bottom:6px;"><input type="checkbox" id="ro-ap-loot-pinned-only" /><span></span></label>
          <div class="ro-ap-loot-list" id="ro-ap-loot-list"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-dlog">📜 選牌決策日誌：</div>
          <div class="ro-ap-loot-list" id="ro-ap-decision-log"></div>
          <div class="ro-ap-grid" style="margin-bottom:6px;">
            <button type="button" class="ro-ap-btn" id="ro-ap-dlog-copy">📋 複製日誌</button>
            <button type="button" class="ro-ap-btn" id="ro-ap-dlog-clear">清空日誌</button>
          </div>
          <div class="ro-ap-grid">
            <button type="button" class="ro-ap-btn primary" id="ro-ap-replay-now">🔁 立即重開上一關</button>
            <button type="button" class="ro-ap-btn" id="ro-ap-reset-stats">歸零戰績</button>
          </div>
          <div class="ro-ap-note" id="ro-ap-status-note"></div>
        </div>

        <div class="ro-ap-sec" data-tab="cfg">
          <h4 id="ro-ap-sec-ui">按鈕外觀與操作</h4>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-pos">按鈕位置：</div>
          <div class="ro-ap-grid" id="ro-ap-pos-grid" style="margin-bottom:8px;"></div>
          <div class="ro-ap-sub-lbl" id="ro-ap-lbl-layout">快捷鈕排列方向：</div>
          <div class="ro-ap-grid" id="ro-ap-layout-grid" style="margin-bottom:8px;"></div>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-quick-toggle-chk" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-quick-saver-chk" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-icon-only" /><span></span></label>
          <label class="ro-ap-chk"><input type="checkbox" id="ro-ap-saver-mute" /><span></span></label>
        </div>

        <div class="ro-ap-sec" data-tab="cfg" id="ro-ap-news-sec">
          <h4 id="ro-ap-sec-news">📜 版本更新內容</h4>
          <div class="ro-ap-grid" id="ro-ap-news-tabs" style="margin-bottom:6px;"></div>
          <div id="ro-ap-news-body" style="font-size:11.5px;line-height:1.5;color:#d6e2ff;"></div>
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
    saverInnerEl = document.getElementById("ro-ap-saver-inner");
    saverInfoEl = document.getElementById("ro-ap-sv-info");
    saverHpBarEl = document.getElementById("ro-ap-sv-hpbar");
    saverHpTxtEl = document.getElementById("ro-ap-sv-hptxt");
    saverUnlockBtn = document.getElementById("ro-ap-sv-unlock");
    saverUnlockFill = document.getElementById("ro-ap-sv-unlock-fill");

    toggleMainBtn = document.getElementById("ro-ap-toggle-main");
    openSaverBtn = document.getElementById("ro-ap-open-saver");
    replayNowBtn = document.getElementById("ro-ap-replay-now");
    resetStatsBtn = document.getElementById("ro-ap-reset-stats");
    statsBoxEl = document.getElementById("ro-ap-stats-box");
    lootListEl = document.getElementById("ro-ap-loot-list");
    decisionLogEl = document.getElementById("ro-ap-decision-log");
    newsTabsEl = document.getElementById("ro-ap-news-tabs");
    newsBodyEl = document.getElementById("ro-ap-news-body");
    statusNoteEl = document.getElementById("ro-ap-status-note");
    modeGrid = document.getElementById("ro-ap-mode-grid");
    delayGrid = document.getElementById("ro-ap-delay-grid");
    runsGrid = document.getElementById("ro-ap-runs-grid");
    const reviveGrid = document.getElementById("ro-ap-revive-grid");
    const lootPinsGrid = document.getElementById("ro-ap-loot-pins-grid");
    const lootPinnedOnlyEl = document.getElementById("ro-ap-loot-pinned-only");
    lossGrid = document.getElementById("ro-ap-loss-grid");
    timeGrid = document.getElementById("ro-ap-time-grid");
    stratGrid = document.getElementById("ro-ap-strat-grid");
    classTabsEl = document.getElementById("ro-ap-class-tabs");
    skillChipsEl = document.getElementById("ro-ap-skill-chips");
    aspectChipsEl = document.getElementById("ro-ap-aspect-chips");
    advScriptEl = document.getElementById("ro-ap-adv-script");
    scriptMsgEl = document.getElementById("ro-ap-script-msg");
    posGrid = document.getElementById("ro-ap-pos-grid");
    const layoutGrid = document.getElementById("ro-ap-layout-grid");
    const quickToggleChk = document.getElementById("ro-ap-quick-toggle-chk");
    const quickSaverChk = document.getElementById("ro-ap-quick-saver-chk");
    const fabQuickToggleBtn = document.getElementById("ro-ap-fab-toggle");
    const fabQuickSaverBtn = document.getElementById("ro-ap-fab-saver");
    if (fabQuickToggleBtn) fabQuickToggleBtn.onclick = () => { vibe(25); setEnabled(!state.enabled, true); };
    if (fabQuickSaverBtn) fabQuickSaverBtn.onclick = () => { vibe(25); openSaver(); };
    crowdGrid = document.getElementById("ro-ap-crowd-grid");
    t3Grid = document.getElementById("ro-ap-t3-grid");
    engageGrid = document.getElementById("ro-ap-engage-grid");
    asScopeGrid = document.getElementById("ro-ap-as-scope-grid");
    chkAutoDodge = document.getElementById("ro-ap-autododge");
    chkAutoSellEn = document.getElementById("ro-ap-autosell-en");

    chkAutoPick = document.getElementById("ro-ap-autopick");
    chkPopupPick = document.getElementById("ro-ap-popuppick");
    chkAutoChest = document.getElementById("ro-ap-autochest");
    chkAutoDeity = document.getElementById("ro-ap-autodeity");
    chkAutoBell = document.getElementById("ro-ap-autobell");
    chkAutoRaidGate = document.getElementById("ro-ap-autoraidgate");
    chkAutoPickup = document.getElementById("ro-ap-autopickup");
    chkPickMeat = document.getElementById("ro-ap-pick-meat");
    chkPickMagnet = document.getElementById("ro-ap-pick-magnet");
    chkPickChest = document.getElementById("ro-ap-pick-chest");
    chkVibeCard = document.getElementById("ro-ap-vibe-card");
    chkStopCard = document.getElementById("ro-ap-stop-card");
    chkStopBattery = document.getElementById("ro-ap-stop-bat");
    chkWakeLock = document.getElementById("ro-ap-wakelock");
    chkFabIconOnly = document.getElementById("ro-ap-icon-only");
    const saverMuteEl = document.getElementById("ro-ap-saver-mute");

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
    buildButtons(runsGrid, [0, 1, 10, 30, 50, 100], (v) => { state.maxRuns = v; });
    buildButtons(reviveGrid, ["skip", "revive", "manual"], (v) => { state.reviveMode = v; });
    const PIN_KEYS = ["mvp", "mini", "r4", "r13", "l4", "l13", "card", "egg"];
    if (lootPinsGrid) {
      lootPinsGrid.innerHTML = "";
      for (const k of PIN_KEYS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ro-ap-btn";
        b.dataset.pin = k;
        b.style.cssText = "padding:4px 4px;font-size:11px;";
        b.onclick = () => {
          state.lootPins[k] = !state.lootPins[k];
          saveState();
          renderLootLog();
          updateSaver();
          refreshUI();
        };
        lootPinsGrid.appendChild(b);
      }
    }
    if (lootPinnedOnlyEl) {
      lootPinnedOnlyEl.onchange = () => {
        state.lootPinnedOnly = lootPinnedOnlyEl.checked;
        saveState();
        renderLootLog();
      };
    }
    buildButtons(lossGrid, [0, 1, 3, 5], (v) => { state.maxLosses = v; });
    buildButtons(timeGrid, [0, 15, 30, 60, 120], (v) => {
      state.maxMinutes = v;
      if (state.enabled && v > 0 && !session.startedAt) session.startedAt = Date.now();
    });
    buildButtons(stratGrid, ["vanilla", "balanced", "dps", "survive"], (v) => { state.pickStrategy = v; });
    buildButtons(posGrid, ["bl", "br2", "br", "tr", "tl", "tc"], (v) => { state.fabPos = v; });
    buildButtons(layoutGrid, ["auto", "vertical", "horizontal"], (v) => { state.fabLayout = v; });
    if (quickToggleChk) quickToggleChk.onchange = () => { state.fabQuickToggle = quickToggleChk.checked; saveState(); refreshUI(); };
    if (quickSaverChk) quickSaverChk.onchange = () => { state.fabQuickSaver = quickSaverChk.checked; saveState(); refreshUI(); };
    buildButtons(crowdGrid, ["off", "urgent", "active"], (v) => { state.crowdEscape = v; });
    buildButtons(t3Grid, ["off", "nearest", "totem", "caster"], (v) => { state.autoT3Totem = v; });
    buildButtons(engageGrid, ["auto", "melee", "ranged"], (v) => { state.engageStyle = v; });
    buildButtons(asScopeGrid, ["new", "all"], (v) => { state.autoSellScope = v; });

    let activeApTab = "loop";
    const applyApTab = () => {
      modalEl.querySelectorAll("#ro-ap-tabs .ro-ap-tab").forEach((b) => {
        b.classList.toggle("active", b.dataset.tab === activeApTab);
      });
      modalEl.querySelectorAll("[data-tab].ro-ap-sec").forEach((el) => {
        el.style.display = el.dataset.tab === activeApTab ? "" : "none";
      });
    };
    modalEl.querySelectorAll("#ro-ap-tabs .ro-ap-tab").forEach((b) => {
      b.onclick = () => { activeApTab = b.dataset.tab; applyApTab(); };
    });
    applyApTab();

    chkAutoPick.onchange = () => { state.autoPick = chkAutoPick.checked; saveState(); refreshUI(); };
    chkAutoChest.onchange = () => { state.autoChest = chkAutoChest.checked; saveState(); refreshUI(); };
    chkAutoDeity.onchange = () => { state.autoDeity = chkAutoDeity.checked; saveState(); refreshUI(); };
    chkPopupPick.onchange = () => { state.popupPick = chkPopupPick.checked; if (!state.popupPick) cancelPopupPick(); saveState(); refreshUI(); };
    chkAutoBell.onchange = () => { state.autoBell = chkAutoBell.checked; saveState(); refreshUI(); };
    if (chkAutoRaidGate) chkAutoRaidGate.onchange = () => { state.autoRaidGate = chkAutoRaidGate.checked; saveState(); refreshUI(); };
    chkAutoDodge.onchange = () => { state.autoDodge = chkAutoDodge.checked; saveState(); refreshUI(); };
    chkAutoSellEn.onchange = () => { state.autoSellEnabled = chkAutoSellEn.checked; saveState(); refreshUI(); };
    for (const k of ["q0", "q1", "q2", "q3", "l1", "l2", "l3", "l4", "r3", "r4"]) {
      const el = document.getElementById(`ro-ap-as-${k}`);
      if (el) el.onchange = () => { state.autoSellTiers[k] = el.checked; saveState(); };
    }
    chkAutoPickup.onchange = () => { state.autoPickup = chkAutoPickup.checked; saveState(); refreshUI(); };
    chkPickMeat.onchange = () => { state.pickMeat = chkPickMeat.checked; saveState(); refreshUI(); };
    chkPickMagnet.onchange = () => { state.pickMagnet = chkPickMagnet.checked; saveState(); refreshUI(); };
    chkPickChest.onchange = () => { state.pickChest = chkPickChest.checked; saveState(); refreshUI(); };
    chkVibeCard.onchange = () => { state.vibrateOnCard = chkVibeCard.checked; saveState(); refreshUI(); };
    chkStopCard.onchange = () => { state.stopOnCard = chkStopCard.checked; saveState(); refreshUI(); };
    chkStopBattery.onchange = () => { state.stopLowBattery = chkStopBattery.checked; saveState(); refreshUI(); };
    chkWakeLock.onchange = () => { state.wakeLock = chkWakeLock.checked; saveState(); void syncWakeLock(); refreshUI(); };
    chkFabIconOnly.onchange = () => { state.fabIconOnly = chkFabIconOnly.checked; saveState(); refreshUI(); };
    if (saverMuteEl) saverMuteEl.onchange = () => { state.saverMute = saverMuteEl.checked; saveState(); syncSaverMute(); updateSaver(); };

    const openModal = () => {
      modalOpen = true;
      refreshUI();
      modalEl.classList.add("open");
    };
    const closeModal = () => {
      modalOpen = false;
      modalEl.classList.remove("open");
    scheduleReviveCheck();
      updateBanner();
    };

    toggleMainBtn.onclick = () => setEnabled(!state.enabled, false);
    openSaverBtn.onclick = openSaver;
    document.getElementById("ro-ap-banner-saver").onclick = openSaver;

    const doQuickReplay = () => {
      closeModal();
      triggerReplayNow();
    };
    replayNowBtn.onclick = doQuickReplay;
    document.getElementById("ro-ap-quick-replay").onclick = doQuickReplay;

    document.getElementById("ro-ap-dlog-copy").onclick = async () => {
      const txt = session.decisionLog
        .map((d) => `[${d.tag}] ${d.pick} | Hand: ${d.cands}${d.actions ? " | Act: " + d.actions : ""}`)
        .join("\n");
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        showToast(tl("已複製選牌日誌", "Decision log copied", "ログをコピーしました"));
      } catch {
        prompt(tl("複製下方日誌：", "Copy log:", "コピー："), txt);
      }
    };
    document.getElementById("ro-ap-dlog-clear").onclick = () => {
      session.decisionLog = [];
      session.lastDecision = "";
      refreshUI();
    };
    resetStatsBtn.onclick = () => {
      session.runs = 0;
      session.wins = 0;
      session.losses = 0;
      session.lossStreak = 0;
      session.loot = 0;
      session.cards = 0;
      session.eggs = 0;
      session.lootLog.clear();
      if (state.enabled) session.startedAt = Date.now();
      session.lastStatus = tl("戰績與戰利品明細已歸零", "Stats & loot log cleared", "戦績・ドロップ明細をリセットしました");
      refreshUI();
    };

    // Export / Import / Clear class scripts
    const setScriptMsg = (text, isErr = false) => {
      if (!scriptMsgEl) return;
      scriptMsgEl.textContent = text;
      scriptMsgEl.classList.toggle("err", isErr);
    };
    document.getElementById("ro-ap-script-export").onclick = async () => {
      try {
        const json = JSON.stringify(state.classScripts);
        const bytes = new TextEncoder().encode(json);
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const codeStr = "ROAP1:" + btoa(bin);
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(codeStr);
          setScriptMsg(tl("已複製職業腳本碼到剪貼簿！", "Copied class scripts code!", "職業スクリプトコードをコピーしました！"));
        } else {
          window.prompt(tl("請複製腳本碼：", "Copy script code:", "コードをコピー:"), codeStr);
        }
      } catch {
        setScriptMsg(tl("匯出失敗", "Export failed", "エクスポート失敗"), true);
      }
    };
    document.getElementById("ro-ap-script-import").onclick = () => {
      const raw = window.prompt(tl("貼上職業腳本碼（ROAP1:...）：", "Paste script code (ROAP1:...):", "スクリプトコードを貼り付け（ROAP1:...）："));
      if (!raw) return;
      try {
        const trimmed = raw.trim();
        let parsed;
        if (trimmed.startsWith("ROAP1:")) {
          const bin = atob(trimmed.slice(6));
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          parsed = JSON.parse(new TextDecoder().decode(bytes));
        } else {
          parsed = JSON.parse(trimmed);
        }
        if (!parsed || typeof parsed !== "object") throw new Error("bad");
        const next = {};
        for (const [cid, val] of Object.entries(parsed)) {
          if (typeof cid === "string" && cid) next[cid] = sanitizeScript(val);
        }
        state.classScripts = next;
        saveState();
        renderClassScriptEditor();
        setScriptMsg(tl("已成功匯入職業腳本！", "Imported class scripts!", "職業スクリプトを読み込みました！"));
      } catch {
        setScriptMsg(tl("腳本碼格式錯誤，請確認完整複製。", "Invalid script code.", "コード形式が正しくありません。"), true);
      }
    };
    document.getElementById("ro-ap-script-clear").onclick = () => {
      if (!selectedClassId) return;
      setClassScript(selectedClassId, { priority: [], avoid: [], aspects: [] });
      renderClassScriptEditor();
      setScriptMsg(tl("已清空目前職業腳本。", "Cleared script for this class.", "この職業のスクリプトを初期化しました。"));
    };

    document.getElementById("ro-ap-banner-now").onclick = () => triggerReplayNow();
    document.getElementById("ro-ap-banner-stop").onclick = () => setEnabled(false, false);

    // Item 3: Long-press (450ms) FAB to quick-toggle, short-tap to open modal
    let lpTimer = null;
    let lpFired = false;
    let lpStartX = 0;
    let lpStartY = 0;
    const clearLp = () => {
      if (lpTimer) {
        clearTimeout(lpTimer);
        lpTimer = null;
      }
    };
    fabBtn.addEventListener("contextmenu", (e) => e.preventDefault());
    fabBtn.addEventListener("pointerdown", (e) => {
      lpFired = false;
      lpStartX = e.clientX || 0;
      lpStartY = e.clientY || 0;
      clearLp();
      lpTimer = setTimeout(() => {
        lpFired = true;
        lpTimer = null;
        vibe(35);
        setEnabled(!state.enabled, true);
      }, 450);
    });
    fabBtn.addEventListener("pointermove", (e) => {
      if (!lpTimer) return;
      if (Math.hypot((e.clientX || 0) - lpStartX, (e.clientY || 0) - lpStartY) > 12) clearLp();
    });
    fabBtn.addEventListener("pointerup", clearLp);
    fabBtn.addEventListener("pointercancel", clearLp);
    fabBtn.onclick = () => {
      if (lpFired) {
        lpFired = false;
        return;
      }
      openModal();
    };

    // Item 1: Hold 1.5s to unlock OLED power-saver
    let unlockRaf = null;
    let unlockStart = 0;
    const HOLD_MS = 1500;
    const resetUnlock = () => {
      if (unlockRaf) {
        cancelAnimationFrame(unlockRaf);
        unlockRaf = null;
      }
      unlockStart = 0;
      if (saverUnlockFill) saverUnlockFill.style.width = "0%";
    };
    const tickUnlock = () => {
      if (!unlockStart) return;
      const pct = Math.min(100, ((performance.now() - unlockStart) / HOLD_MS) * 100);
      if (saverUnlockFill) saverUnlockFill.style.width = `${pct}%`;
      if (pct >= 100) {
        vibe(30);
        resetUnlock();
        closeSaver();
        return;
      }
      unlockRaf = requestAnimationFrame(tickUnlock);
    };
    saverUnlockBtn.addEventListener("contextmenu", (e) => e.preventDefault());
    saverUnlockBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      resetUnlock();
      unlockStart = performance.now();
      unlockRaf = requestAnimationFrame(tickUnlock);
    });
    saverUnlockBtn.addEventListener("pointerup", resetUnlock);
    saverUnlockBtn.addEventListener("pointercancel", resetUnlock);
    saverUnlockBtn.addEventListener("pointerleave", resetUnlock);

    document.getElementById("ro-ap-close").onclick = closeModal;
    document.getElementById("ro-ap-close-bottom").onclick = closeModal;
    modalEl.onclick = (e) => {
      if (e.target === modalEl) closeModal();
    };
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (saverOpen) closeSaver();
        else if (modalOpen) closeModal();
      }
    });

    const btnRestart = document.getElementById("btn-restart");
    if (btnRestart) {
      btnRestart.addEventListener("click", () => {
        if (internalRestartClick) return;
        if (countdownTimer) {
          cancelCountdown(tl("已手動返回，取消本次倒數", "Returned manually — countdown canceled", "手動で戻ったためカウント解除"));
        }
      });
    }
    const gameoverEl = document.getElementById("gameover");
    if (gameoverEl && typeof MutationObserver !== "undefined") {
      const goObs = new MutationObserver(() => scheduleReviveCheck());
      goObs.observe(gameoverEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      scheduleReviveCheck();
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
