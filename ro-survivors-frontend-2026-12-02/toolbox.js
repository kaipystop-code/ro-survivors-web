(() => {
  const STORAGE_KEY = "ro-survivors.toolbox.v1";
  const DIFF_KEY = "ro-survivors.difficulty.v1";
  const ACCOUNT_KEY = "ro-survivors.account.v1";

  const defaultState = {
    speed: null, // null = original, or 1..10
    guardOnlineSpeed: true,
    noSpeedPenalty: false,
    drop: null, // null = original, or 1..10
    bossDrop: null, // null = follow drop, or 1..10
    fragMult: 1, // 1, 2, 4, 6, 8, 10, 100
    fragEventLouyang: true,
    fragEventXmas: true,
    fragEventNewYear: true,
    skipReveal: false,
    onlineCap: false,
    cardCapPerId: 2,
    t3Jewel: false,
    louyangOnline: false,
    louyangSnake100: false,
    ms008Reward: false,
    ms008Count: 0,
    mayaCardRate: 0,
    phreeoniCardRate: 0,
    festivalBalls: [0, 0, 0],
    festivalIncense: 0,
    fabPos: "br",
    fabIconOnly: false,
    fabIcon: "⚙️",
    showCombatStats: false,
    selectedStats: ["discovery", "damageMult", "critChance", "critMult"],
    bellGuide: true,
    showPickupRing: false,
    showAttackRing: false,
    seenChangelogVer: "",
    replaceSmith: false,
    batchRefineLimit: 100,
    smithAutoBuyOre: false,
  };

  const FAB_ICONS = ["⚙️", "🧰", "🛠️", "⚡", "🍀"];

  function getLangKey() {
    let raw = "";
    try {
      raw = gameAccountApi?.getLang?.() || "";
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

  const STAT_DEFS = [
    { key: "discovery", label: "尋寶", en: "Discovery", ja: "トレハン", fmt: (v) => `+${Math.round((Number(v) || 0) * 100)}%` },
    { key: "damageMult", label: "傷害", en: "Damage", ja: "ダメージ", fmt: (v) => `${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "critChance", label: "爆擊", en: "Crit", ja: "クリ率", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "critMult", label: "爆擊傷害", en: "Crit DMG", ja: "クリダメ", fmt: (v) => `${Math.round((Number(v) || 1) * 100)}%` },
    { key: "pierceChance", label: "貫穿", en: "Pierce", ja: "貫通", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "extraProjectiles", label: "+投射物", en: "+Projectiles", ja: "+弾数", fmt: (v) => `+${Math.round(Number(v) || 0)}` },
    { key: "skillTargets", label: "目標數", en: "Targets", ja: "ターゲット数", isSkillTargets: true },
    { key: "haste", label: "冷卻縮減", en: "CDR", ja: "クール短縮", fmt: (v) => `${(Number(v) || 0).toFixed(1).replace(/\.0$/, "")}` },
    { key: "doubleChance", label: "雙重詠唱", en: "Double Cast", ja: "ダブル", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "areaMult", label: "範圍", en: "Area", ja: "範囲", fmt: (v) => `${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "reachMult", label: "近戰距離", en: "Reach", ja: "リーチ", fmt: (v) => `+${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "speed", label: "移動速度", en: "Move Spd", ja: "移動速度", fmt: (v) => `${Math.round(Number(v) || 0)}` },
    { key: "speedMult", label: "速度", en: "Speed", ja: "速度", fmt: (v) => `${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "flee", label: "迴避", en: "Flee", ja: "回避", fmt: (v) => `${(Math.min(0.5, Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "damageReduction", label: "受到傷害", en: "DMG Taken", ja: "被ダメ", fmt: (v) => `-${(Math.min(0.6, Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "maxHp", label: "HP", en: "HP", ja: "HP", fmt: (v) => `${Math.round(Number(v) || 0)}` },
    { key: "regen", label: "回復", en: "Regen", ja: "再生", fmt: (v) => `${(Number(v) || 0).toFixed(1).replace(/\.0$/, "")}` },
    { key: "def", label: "DEF", en: "DEF", ja: "DEF", fmt: (v) => `${(Number(v) || 0).toFixed(1).replace(/\.0$/, "")}` },
    { key: "armor", label: "裝甲", en: "Armor", ja: "装甲", fmt: (v) => `${Math.round((Number(v) || 0) * 10) / 10}` },
    { key: "lifesteal", label: "吸血", en: "Lifesteal", ja: "吸血", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "pickupRadius", label: "拾取範圍", en: "Pickup", ja: "拾得範囲", fmt: (v) => `${Math.round((Number(v) || 0) / 32)}m` },
    { key: "expMult", label: "EXP", en: "EXP", ja: "EXP", fmt: (v) => `+${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "zenyMult", label: "Zeny", en: "Zeny", ja: "Zeny", fmt: (v) => `+${Math.round(((Number(v) || 1) - 1) * 100)}%` },
    { key: "powerMelee", label: "近戰威力", en: "Melee Power", ja: "近接威力", fmt: (v) => `+${Math.round((Number(v) || 0) * 100)}%` },
    { key: "dotDmg", label: "持續傷害", en: "DoT DMG", ja: "継続ダメ", fmt: (v) => `+${Math.round((Number(v) || 0) * 100)}%` },
    { key: "poisonDmg", label: "毒傷害", en: "Poison DMG", ja: "毒ダメ", fmt: (v) => `+${Math.round((Number(v) || 0) * 100)}%` },
    { key: "freeChest", label: "免費寶箱", en: "Free Chest", ja: "無料宝箱", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "chestDiscount", label: "寶箱折扣", en: "Chest Disc", ja: "宝箱割引", fmt: (v) => `${Math.round((Number(v) || 0) * 100)}%` },
    { key: "extraGemChance", label: "額外寶石", en: "Extra Gem", ja: "追加ジェム", fmt: (v) => `${((Number(v) || 0) * 100).toFixed(1).replace(/\.0$/, "")}%` },
    { key: "revives", label: "復活", en: "Revives", ja: "復活", fmt: (v) => `${Math.round(Number(v) || 0)}` },
    { key: "vit", label: "VIT", en: "VIT", ja: "VIT", fmt: (v) => `${Math.round(Number(v) || 0)}` },
    { key: "int", label: "INT", en: "INT", ja: "INT", fmt: (v) => `${Math.round(Number(v) || 0)}` },
  ];

  function statLabel(d) {
    return tl(d.label, d.en || d.label, d.ja || d.label);
  }
  const VALID_STAT_KEYS = new Set(STAT_DEFS.map((x) => x.key));

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const p = JSON.parse(raw);
      return {
        speed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(p.speed) ? p.speed : null,
        guardOnlineSpeed: p.guardOnlineSpeed !== undefined ? Boolean(p.guardOnlineSpeed) : true,
        noSpeedPenalty: Boolean(p.noSpeedPenalty),
        drop: Number.isFinite(p.drop) && p.drop >= 1 && p.drop <= 10 ? Math.round(p.drop) : null,
        bossDrop: Number.isFinite(p.bossDrop) && p.bossDrop >= 1 && p.bossDrop <= 10 ? Math.round(p.bossDrop) : null,
        fragMult: [1, 2, 4, 6, 8, 10, 100].includes(Number(p.fragMult)) ? Number(p.fragMult) : 1,
        fragEventLouyang: p.fragEventLouyang !== undefined ? Boolean(p.fragEventLouyang) : true,
        fragEventXmas: p.fragEventXmas !== undefined ? Boolean(p.fragEventXmas) : true,
        fragEventNewYear: p.fragEventNewYear !== undefined ? Boolean(p.fragEventNewYear) : true,
        skipReveal: Boolean(p.skipReveal),
        onlineCap: Boolean(p.onlineCap),
        cardCapPerId: Number.isFinite(p.cardCapPerId) && p.cardCapPerId >= 1 && p.cardCapPerId <= 9 ? Math.round(p.cardCapPerId) : 2,
        t3Jewel: Boolean(p.t3Jewel),
        louyangOnline: Boolean(p.louyangOnline),
        louyangSnake100: Boolean(p.louyangSnake100),
        ms008Reward: Boolean(p.ms008Reward),
        ms008Count: Number.isFinite(p.ms008Count) ? Math.max(0, Math.min(99, Math.floor(p.ms008Count))) : 0,
        mayaCardRate: [0, 0.25, 0.5, 1].includes(Number(p.mayaCardRate)) ? Number(p.mayaCardRate) : 0,
        phreeoniCardRate: [0, 0.25, 0.5, 1].includes(Number(p.phreeoniCardRate)) ? Number(p.phreeoniCardRate) : 0,
        festivalBalls:
          Array.isArray(p.festivalBalls) && p.festivalBalls.length === 3
            ? p.festivalBalls.map((n) => Math.max(0, Math.floor(Number(n) || 0)))
            : [0, 0, 0],
        festivalIncense: Math.max(0, Math.floor(Number(p.festivalIncense) || 0)),
        fabPos: ["br", "tr", "tl", "bl", "tc"].includes(p.fabPos) ? p.fabPos : "br",
        fabIconOnly: Boolean(p.fabIconOnly),
        fabIcon: FAB_ICONS.includes(p.fabIcon) ? p.fabIcon : "⚙️",
        showCombatStats: Boolean(p.showCombatStats),
        selectedStats: Array.isArray(p.selectedStats)
          ? p.selectedStats.filter((k) => VALID_STAT_KEYS.has(k)).slice(0, 5)
          : [...defaultState.selectedStats],
        bellGuide: p.bellGuide !== undefined ? Boolean(p.bellGuide) : true,
        showPickupRing: Boolean(p.showPickupRing),
        showAttackRing: Boolean(p.showAttackRing),
        seenChangelogVer: typeof p.seenChangelogVer === "string" ? p.seenChangelogVer : "",
        replaceSmith: Boolean(p.replaceSmith),
        batchRefineLimit: Number.isFinite(Number(p.batchRefineLimit)) && Number(p.batchRefineLimit) >= 1
          ? Math.floor(Number(p.batchRefineLimit))
          : 100,
        smithAutoBuyOre: Boolean(p.smithAutoBuyOre),
        infiniteReroll: Boolean(p.infiniteReroll),
        infiniteBanish: Boolean(p.infiniteBanish),
        chestPresetEnabled: Boolean(p.chestPresetEnabled),
        chestPresetQuality: Number.isFinite(Number(p.chestPresetQuality))
          ? Math.max(0, Math.min(4, Math.floor(Number(p.chestPresetQuality))))
          : 4,
        chestPresetStacks: Number.isFinite(Number(p.chestPresetStacks))
          ? Math.max(1, Math.min(10, Math.floor(Number(p.chestPresetStacks))))
          : 1,
        chestPresetSlots: (() => {
          const base = { potion: "", elixir: "", blessing: "", dish: "", deity: "" };
          if (p.chestPresetSlots && typeof p.chestPresetSlots === "object") {
            for (const k of Object.keys(base)) {
              if (typeof p.chestPresetSlots[k] === "string") base[k] = p.chestPresetSlots[k];
            }
          }
          return base;
        })(),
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
  let modalOpen = false;
  let activeBellEntry = null;

  function drawWorldCircle(c2d, game, cx, cy, r, strokeStyle, dash, lineWidth = 2) {
    if (!game?.world3d?.project || !Number.isFinite(r) || r <= 0) return;
    const steps = 48;
    c2d.save();
    c2d.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const pt = game.world3d.project(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      if (!pt) continue;
      if (i === 0) c2d.moveTo(pt.x, pt.y);
      else c2d.lineTo(pt.x, pt.y);
    }
    c2d.closePath();
    c2d.strokeStyle = strokeStyle;
    c2d.lineWidth = lineWidth;
    if (dash) c2d.setLineDash(dash);
    c2d.stroke();
    c2d.restore();
  }

  function drawArrow(c2d, x, y, ang, size, color) {
    c2d.save();
    c2d.translate(x, y);
    c2d.rotate(ang);
    c2d.beginPath();
    c2d.moveTo(size, 0);
    c2d.lineTo(-size * 0.75, size * 0.65);
    c2d.lineTo(-size * 0.35, 0);
    c2d.lineTo(-size * 0.75, -size * 0.65);
    c2d.closePath();
    c2d.fillStyle = color;
    c2d.shadowColor = color;
    c2d.shadowBlur = 10;
    c2d.fill();
    c2d.lineWidth = 1.5;
    c2d.strokeStyle = "rgba(10, 14, 24, 0.85)";
    c2d.stroke();
    c2d.restore();
  }

  function renderOverlay(game, inBattle) {
    const canvas = document.getElementById("ro-tb-canvas");
    if (!canvas) return;
    const needDraw = inBattle && game?.state === "playing" && (state.showPickupRing || state.showAttackRing || (state.bellGuide && activeBellEntry));
    if (!needDraw || !game?.world3d?.project || !game?.player) {
      if (canvas._dirty) {
        const c2d = canvas.getContext("2d");
        c2d && c2d.clearRect(0, 0, canvas.width, canvas.height);
        canvas._dirty = false;
      }
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || window.innerWidth;
    const h = rect.height || window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const c2d = canvas.getContext("2d");
    if (!c2d) return;
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, w, h);
    canvas._dirty = true;

    const px = game.player.x;
    const py = game.player.y;

    if (state.showPickupRing && game.stats?.pickupRadius) {
      const pickupBuff = typeof game.buffValue === "function" ? (Number(game.buffValue("pickup")) || 0) : 0;
      const pr = Number(game.stats.pickupRadius) + pickupBuff;
      drawWorldCircle(c2d, game, px, py - 20, pr, "rgba(92, 200, 255, 0.78)", [6, 5], 2);
    }

    if (state.showAttackRing) {
      const bw = game.weapons?.find((wItem) => wItem && wItem.id === game.basicAttack) || game.weapons?.[0];
      const cfgRange = bw?.cfg?.range ?? bw?.def?.range ?? bw?.range;
      let atkR = 0;
      if (typeof cfgRange === "function") {
        const rawR = Number(cfgRange(bw.level || 1)) || 0;
        const reach = (1 + (game.skillMod?.(bw.id)?.reach || 0)) * (game.stats?.reachMult || 1);
        atkR = rawR > 0 ? rawR * reach + 30 : 0;
      } else if (typeof cfgRange === "number" && cfgRange > 0) {
        const reach = (1 + (game.skillMod?.(bw.id)?.reach || 0)) * (game.stats?.reachMult || 1);
        atkR = cfgRange * reach + 30;
      } else if (typeof bw?.pierceChance === "function") {
        atkR = 600;
      }
      if (atkR > 0) {
        drawWorldCircle(c2d, game, px, py - 20, atkR, "rgba(255, 213, 74, 0.72)", [6, 5], 2);
      }
    }

    if (state.bellGuide && activeBellEntry) {
      const { ctx, t } = activeBellEntry;
      if (ctx.boss?.dead || ctx.isTolled?.() || game.state === "over") {
        activeBellEntry = null;
        return;
      }
      const pScr = game.world3d.project(px, py);
      const bScr = game.world3d.project(ctx.x, ctx.y);
      if (!pScr || !bScr) return;

      const dist = Math.hypot(px - ctx.x, py - ctx.y);
      const distM = Math.round((dist / 60) * 10) / 10;
      const sealed = Boolean(ctx.bell?.sealed);
      const inSafe = !sealed && dist < ctx.safeR - 4;
      const color = sealed ? "#ff5c38" : inSafe ? "#44e883" : "#ffd54a";

      drawWorldCircle(c2d, game, ctx.x, ctx.y, ctx.safeR, color, inSafe ? null : [8, 6], inSafe ? 3 : 2.2);

      if (!inSafe) {
        c2d.save();
        c2d.beginPath();
        c2d.moveTo(pScr.x, pScr.y);
        c2d.lineTo(bScr.x, bScr.y);
        c2d.strokeStyle = color;
        c2d.globalAlpha = 0.75;
        c2d.lineWidth = 2.5;
        c2d.setLineDash([10, 8]);
        c2d.lineDashOffset = -(t * 70);
        c2d.shadowColor = color;
        c2d.shadowBlur = 8;
        c2d.stroke();
        c2d.restore();

        const ang = Math.atan2(bScr.y - pScr.y, bScr.x - pScr.x);
        const ax = pScr.x + Math.cos(ang) * 52;
        const ay = pScr.y + Math.sin(ang) * 52;
        drawArrow(c2d, ax, ay, ang, 11, color);

        c2d.save();
        c2d.font = "700 11px system-ui, sans-serif";
        c2d.fillStyle = color;
        c2d.strokeStyle = "rgba(8, 12, 24, 0.9)";
        c2d.lineWidth = 3;
        const label = sealed ? `封印鐘 ${distM}m` : `鐘 ${distM}m`;
        c2d.strokeText(label, ax + 12, ay + 4);
        c2d.fillText(label, ax + 12, ay + 4);
        c2d.restore();
      } else {
        c2d.save();
        c2d.font = "800 12px system-ui, sans-serif";
        c2d.fillStyle = "#44e883";
        c2d.strokeStyle = "rgba(8, 12, 24, 0.9)";
        c2d.lineWidth = 3;
        c2d.textAlign = "center";
        c2d.strokeText("安全圈內", bScr.x, bScr.y - 18);
        c2d.fillText("安全圈內", bScr.x, bScr.y - 18);
        c2d.restore();
      }

      if (sealed) {
        const sub = ctx.getSubBoss?.();
        if (sub && !sub.dead) {
          const sScr = game.world3d.project(sub.x, sub.y);
          if (sScr) {
            const subColor = "#ff3b9a";
            drawWorldCircle(c2d, game, sub.x, sub.y, 44, subColor, [5, 4], 2.5);
            const sAng = Math.atan2(sScr.y - pScr.y, sScr.x - pScr.x);
            const sax = pScr.x + Math.cos(sAng) * 38;
            const say = pScr.y + Math.sin(sAng) * 38;
            drawArrow(c2d, sax, say, sAng, 9, subColor);
          }
        }
      }
    }
  }

  let gameAccountApi = null;

  function readAccount() {
    if (gameAccountApi?.Pt) {
      try {
        const doc = gameAccountApi.Pt();
        if (doc && typeof doc === "object") {
          doc.inventory = Array.isArray(doc.inventory) ? doc.inventory : [];
          doc.cards = doc.cards && typeof doc.cards === "object" ? doc.cards : {};
          doc.materials = doc.materials && typeof doc.materials === "object" ? doc.materials : {};
          doc.unlocks = Array.isArray(doc.unlocks) ? doc.unlocks : [];
          doc.jewels = doc.jewels && typeof doc.jewels === "object" ? doc.jewels : {};
          return doc;
        }
      } catch {}
    }
    try {
      const ps = gameAccountApi?.getProgressStorage?.();
      const raw = ps && typeof ps.getItem === "function" ? ps.getItem(ACCOUNT_KEY) : localStorage.getItem(ACCOUNT_KEY);
      const doc = raw ? JSON.parse(raw) : {};
      if (!doc || typeof doc !== "object") return { inventory: [], cards: {}, kafra: 0, materials: {}, unlocks: [], jewels: {} };
      doc.inventory = Array.isArray(doc.inventory) ? doc.inventory : [];
      doc.cards = doc.cards && typeof doc.cards === "object" ? doc.cards : {};
      doc.materials = doc.materials && typeof doc.materials === "object" ? doc.materials : {};
      doc.unlocks = Array.isArray(doc.unlocks) ? doc.unlocks : [];
      doc.jewels = doc.jewels && typeof doc.jewels === "object" ? doc.jewels : {};
      return doc;
    } catch {
      return { inventory: [], cards: {}, kafra: 0, materials: {}, unlocks: [], jewels: {} };
    }
  }

  function writeAccount(doc) {
    if (gameAccountApi?.Yo) {
      try {
        gameAccountApi.Yo(doc);
        return;
      } catch {}
    }
    try {
      const ps = gameAccountApi?.getProgressStorage?.();
      const raw = JSON.stringify(doc);
      if (ps && typeof ps.setItem === "function") ps.setItem(ACCOUNT_KEY, raw);
      else localStorage.setItem(ACCOUNT_KEY, raw);
    } catch {}
  }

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

  function safeMult(v, fallback = 1) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  function computeEffectiveDrop(dt, orig, isBoss = false) {
    const ndt = safeMult(dt, 1);
    const norig = safeMult(orig, ndt);
    const base = state.noSpeedPenalty ? ndt : norig;
    if (isBoss && state.bossDrop !== null) return base * state.bossDrop;
    return state.drop !== null ? base * state.drop : base;
  }

  const FRAG_IDS = [22682, 6481, 11723];
  const INCENSE_COST = [20, 10, 5];

  const CHEST_PRESET_CATALOG = {
    potion: [
      { id: "p_regen", zh: "再生藥水", en: "Regen Potion", ja: "再生ポーション", range: [1, 5], unit: true },
      { id: "p_cd", zh: "冷卻藥水", en: "CDR Potion", ja: "CT短縮ポーション", range: [0.06, 0.15], unit: false },
      { id: "p_hp", zh: "生命藥水", en: "HP Potion", ja: "HPポーション", range: [0.1, 0.2], unit: false },
      { id: "p_armor", zh: "裝甲藥水", en: "Armor Potion", ja: "装甲ポーション", range: [1, 5], unit: true },
      { id: "p_area", zh: "範圍藥水", en: "Area Potion", ja: "範囲ポーション", range: [0.18, 0.4], unit: false },
      { id: "p_pickup", zh: "拾取藥水", en: "Pickup Potion", ja: "拾得ポーション", range: [1, 5], unit: true },
      { id: "p_greed", zh: "貪婪藥水", en: "Greed Potion", ja: "強欲ポーション", range: [0.1, 0.2], unit: false },
      { id: "p_discovery", zh: "尋寶藥水", en: "Discovery Potion", ja: "発見ポーション", range: [0.1, 0.2], unit: false },
      { id: "p_speed", zh: "速度藥水", en: "Speed Potion", ja: "速度ポーション", range: [0.1, 0.2], unit: false },
      { id: "p_cast", zh: "詠唱藥水", en: "Cast Potion", ja: "詠唱ポーション", range: [0.06, 0.15], unit: false },
      { id: "p_reach", zh: "距離藥水", en: "Reach Potion", ja: "射程ポーション", range: [0.06, 0.15], unit: false },
      { id: "p_dmg", zh: "傷害藥水", en: "Damage Potion", ja: "ダメポーション", range: [0.1, 0.2], unit: false },
    ],
    elixir: [
      { id: "e_crit", zh: "暴擊靈藥", en: "Crit Elixir", ja: "クリ霊薬", range: [0.18, 0.4], unit: false },
      { id: "e_dmg", zh: "傷害靈藥", en: "Damage Elixir", ja: "ダメ霊薬", range: [0.1, 0.2], unit: false },
      { id: "e_hp", zh: "生命靈藥", en: "HP Elixir", ja: "HP霊薬", range: [0.1, 0.2], unit: false },
      { id: "e_critdmg", zh: "暴傷靈藥", en: "Crit DMG Elixir", ja: "クリダメ霊薬", range: [0.18, 0.4], unit: false },
      { id: "e_surprise", zh: "驚喜靈藥", en: "Surprise Elixir", ja: "驚き霊薬", range: [0.1, 0.2], unit: false },
      { id: "e_dot", zh: "持續傷害靈藥", en: "DoT Elixir", ja: "継続ダメ霊薬", range: [0.1, 0.2], unit: false },
      { id: "e_dodge", zh: "迴避靈藥", en: "Flee Elixir", ja: "回避霊薬", range: [0.01, 0.05], unit: false },
      { id: "e_cast", zh: "詠唱靈藥", en: "Cast Elixir", ja: "詠唱霊薬", range: [0.06, 0.15], unit: false },
      { id: "e_area", zh: "範圍靈藥", en: "Area Elixir", ja: "範囲霊薬", range: [0.1, 0.2], unit: false },
      { id: "e_armor", zh: "裝甲靈藥", en: "Armor Elixir", ja: "装甲霊薬", range: [15, 30], unit: true },
    ],
    blessing: [
      { id: "b_dmg", zh: "傷害祝福", en: "Damage Blessing", ja: "ダメ祝福", range: [0.18, 0.4], unit: false },
      { id: "b_regen", zh: "再生祝福", en: "Regen Blessing", ja: "再生祝福", range: [0.18, 0.4], unit: false },
      { id: "b_cd", zh: "冷卻祝福", en: "CDR Blessing", ja: "CT短縮祝福", range: [0.04, 0.1], unit: false },
      { id: "b_lifesteal", zh: "吸血祝福", en: "Lifesteal Blessing", ja: "吸血祝福", range: [0.01, 0.05], unit: false },
      { id: "b_double", zh: "雙重詠唱祝福", en: "Double Cast Blessing", ja: "ダブル祝福", range: [0.01, 0.05], unit: false },
      { id: "b_plenty", zh: "豐饒祝福", en: "Plenty Blessing", ja: "豊穣祝福", range: [0.1, 0.2], unit: false },
      { id: "b_cast", zh: "詠唱祝福", en: "Cast Blessing", ja: "詠唱祝福", range: [0.04, 0.1], unit: false },
      { id: "b_area", zh: "範圍祝福", en: "Area Blessing", ja: "範囲祝福", range: [0.1, 0.2], unit: false },
      { id: "b_reach", zh: "距離祝福", en: "Reach Blessing", ja: "射程祝福", range: [0.1, 0.2], unit: false },
      { id: "b_wisdom", zh: "智慧祝福", en: "Wisdom Blessing", ja: "知恵祝福", range: [0.1, 0.2], unit: false },
    ],
    dish: [
      { id: "d_str", zh: "力量料理", en: "STR Dish", ja: "STR料理", range: [1, 5], unit: true },
      { id: "d_agi", zh: "敏捷料理", en: "AGI Dish", ja: "AGI料理", range: [1, 5], unit: true },
      { id: "d_vit", zh: "體力料理", en: "VIT Dish", ja: "VIT料理", range: [1, 5], unit: true },
      { id: "d_int", zh: "智力料理", en: "INT Dish", ja: "INT料理", range: [1, 5], unit: true },
      { id: "d_dex", zh: "靈巧料理", en: "DEX Dish", ja: "DEX料理", range: [1, 5], unit: true },
      { id: "d_luk", zh: "幸運料理", en: "LUK Dish", ja: "LUK料理", range: [1, 5], unit: true },
    ],
    deity: [
      { id: "g_avarice", zh: "貪婪神器", en: "Avarice Deity", ja: "強欲の神器", range: [10, 20], unit: true },
      { id: "g_war", zh: "戰爭神器", en: "War Deity", ja: "戦争の神器", range: [10, 20], unit: true },
      { id: "g_executioner", zh: "劊子手神器", en: "Executioner Deity", ja: "処刑人の神器", range: [10, 20], unit: true },
      { id: "g_might", zh: "力量神器", en: "Might Deity", ja: "剛力の神器", range: [10, 20], unit: true },
      { id: "g_thought", zh: "思維神器", en: "Thought Deity", ja: "思索の神器", range: [10, 20], unit: true },
      { id: "g_memory", zh: "記憶神器", en: "Memory Deity", ja: "記憶の神器", range: [10, 20], unit: true },
      { id: "g_bulwark", zh: "壁壘神器", en: "Bulwark Deity", ja: "防壁の神器", range: [10, 20], unit: true },
      { id: "g_wind", zh: "疾風神器", en: "Wind Deity", ja: "疾風の神器", range: [10, 20], unit: true },
      { id: "g_life", zh: "生命神器", en: "Life Deity", ja: "生命の神器", range: [10, 20], unit: true },
      { id: "g_wisdom", zh: "智慧神器", en: "Wisdom Deity", ja: "知恵の神器", range: [10, 20], unit: true },
      { id: "g_binding", zh: "束縛神器", en: "Binding Deity", ja: "束縛の神器", range: [10, 20], unit: true },
      { id: "g_trickery", zh: "詭計神器", en: "Trickery Deity", ja: "詭計の神器", range: [10, 20], unit: true },
      { id: "g_torment", zh: "折磨神器", en: "Torment Deity", ja: "苦痛の神器", range: [10, 20], unit: true },
    ],
  };

  function calcChestPresetValue(slot, itemId, quality) {
    const q = Math.max(0, Math.min(4, Number(quality) || 0));
    const list = CHEST_PRESET_CATALOG[slot] || [];
    const def = list.find((x) => x.id === itemId);
    if (!def) return 1;
    const raw = def.range[0] + (def.range[1] - def.range[0]) * q / 4;
    return def.unit ? Math.round(raw) : raw;
  }

  window.__roToolbox = {
    bindAccount(api) {
      if (api && typeof api.Pt === "function" && typeof api.Yo === "function") {
        gameAccountApi = api;
        try {
          const doc = api.Pt();
          const owned = api.Jv ? api.Jv() : new Set();
          if (Array.isArray(doc.unlocks) && doc.unlocks.length > 0 && api.jE) {
            const toUnlock = doc.unlocks.filter((id) => !owned.has(id));
            if (toUnlock.length > 0) api.jE(toUnlock);
          }
        } catch {}
      }
    },
    getSpeed(origSpeed, game) {
      if (modalOpen) return 0;
      if (
        state.guardOnlineSpeed &&
        game &&
        (game.worldBoss || game.stageId === "ant_hell" || game.standaloneParty?.room?.mode === "pvp" || game.pvp)
      ) {
        return origSpeed;
      }
      return state.speed !== null ? state.speed : origSpeed;
    },
    calcDrop(dt, orig, pace, diff, enemy) {
      const ndt = safeMult(dt, 1);
      const norig = safeMult(orig, ndt);
      lastDifficultyInfo = { dt: ndt, orig: norig, pace };
      const isBoss = Boolean(enemy?.def?.boss);
      return computeEffectiveDrop(ndt, norig, isBoss);
    },
    isSkipReveal() {
      return state.skipReveal;
    },
    isOnlineCap() {
      return state.onlineCap;
    },
    canDropCard(game, cardId, enemy) {
      if (!state.onlineCap) return true;
      const key = cardId ?? enemy?.def?.id ?? "unknown";
      game._tbCardsById = game._tbCardsById || new Map();
      const cur = game._tbCardsById.get(key) || 0;
      const limit = Math.max(1, Math.min(9, Number(state.cardCapPerId) || 2));
      if (cur >= limit) return false;
      game._tbCardsById.set(key, cur + 1);
      return true;
    },
    canDropBossGear(game, enemy) {
      if (!state.onlineCap || !enemy?.def?.boss) return true;
      const key = enemy.def.group || enemy.def.id;
      game._tbBossGear = game._tbBossGear || new Map();
      const cur = game._tbBossGear.get(key) || 0;
      if (cur >= 2) return false;
      game._tbBossGear.set(key, cur + 1);
      return true;
    },
    isT3Jewel() {
      return state.t3Jewel;
    },
    saveJewel(jewelKey) {
      if (!jewelKey) return;
      const doc = readAccount();
      doc.jewels[jewelKey] = (doc.jewels[jewelKey] || 0) + 1;
      writeAccount(doc);
    },
    isLouyangOnline() {
      return state.louyangOnline;
    },
    onBallPickup(ballIdx) {
      const idx = Number(ballIdx);
      if (idx >= 0 && idx <= 2) {
        const mult = state.fragEventLouyang ? (state.fragMult || 1) : 1;
        state.festivalBalls[idx] = (state.festivalBalls[idx] || 0) + mult;
        saveState();
        return;
      }
      const xmasGiftIds = { 3: 12355, 4: 22685, 5: 7036 };
      const itemId = xmasGiftIds[idx];
      if (itemId) {
        const mult = state.fragEventXmas ? (state.fragMult || 1) : 1;
        if (mult > 1) {
          const doc = readAccount();
          if (!doc.materials) doc.materials = {};
          doc.materials[itemId] = Number(doc.materials[itemId] || 0) + (mult - 1);
          writeAccount(doc);
        }
        return;
      }
      const newYearCapsuleIds = { 6: 14712, 7: 14408, 8: 22891 };
      const nyItemId = newYearCapsuleIds[idx];
      if (nyItemId) {
        const mult = state.fragEventNewYear ? (state.fragMult || 1) : 1;
        if (mult > 1) {
          const doc = readAccount();
          if (!doc.materials) doc.materials = {};
          doc.materials[nyItemId] = Number(doc.materials[nyItemId] || 0) + (mult - 1);
          writeAccount(doc);
        }
      }
    },
    consumeIncenseIfLit(lit, setLit) {
      if (!state.louyangOnline) return false;
      if (lit && state.festivalIncense > 0) {
        state.festivalIncense--;
        saveState();
        if (state.festivalIncense <= 0 && typeof setLit === "function") setLit(false);
        return true;
      }
      return false;
    },
    rollDarkSnake(lit) {
      if (!state.louyangOnline) return null;
      if (state.louyangSnake100) return true;
      const hasIncense = lit && state.festivalIncense > 0;
      if (hasIncense) {
        state.festivalIncense--;
        saveState();
      }
      return Math.random() < (hasIncense ? 0.5 : 0.125);
    },
    gachaInfo() {
      const doc = readAccount();
      const frags = FRAG_IDS.map((id) => Number(doc.materials[id] || 0));
      return {
        balls: [...state.festivalBalls],
        frags,
        incense: state.festivalIncense,
      };
    },
    craftIncense(ballIdx, count = 1) {
      const idx = Number(ballIdx);
      const n = Math.max(1, Math.floor(Number(count) || 1));
      const costEach = INCENSE_COST[idx] ?? 20;
      const totalCost = costEach * n;
      const doc = readAccount();
      const matId = FRAG_IDS[idx];
      const have = Number(doc.materials[matId] || 0);
      if (have < totalCost) {
        throw new Error(`碎片不足（需要 ${totalCost} 個，目前僅有 ${have} 個）`);
      }
      doc.materials[matId] = have - totalCost;
      writeAccount(doc);
      state.festivalIncense += n;
      saveState();
      return {
        incense: state.festivalIncense,
        frags: FRAG_IDS.map((id) => Number(doc.materials[id] || 0)),
      };
    },
    gachaRoll(ballIdx, count = 1, helpers = {}) {
      const idx = Number(ballIdx);
      const n = Math.max(1, Math.floor(Number(count) || 1));
      if ((state.festivalBalls[idx] || 0) < n) {
        throw new Error("扭蛋球數量不足");
      }
      state.festivalBalls[idx] -= n;
      const doc = readAccount();
      const unlocks = new Set(doc.unlocks || []);
      const cosOwned = gameAccountApi?.Jv ? gameAccountApi.Jv() : unlocks;
      const newCos = [];
      const cosPool = typeof helpers.dx === "function" ? helpers.dx(idx) : [];
      const cardPool = helpers.oR?.[idx] || [];
      const got = [];
      for (let i = 0; i < n; i++) {
        // Boss card chance (rare ~8% on ball 0, 12% on ball 1, 20% on ball 2)
        const cardChance = idx === 2 ? 0.2 : idx === 1 ? 0.12 : 0.08;
        if (cardPool.length > 0 && Math.random() < cardChance) {
          const cid = cardPool[Math.floor(Math.random() * cardPool.length)];
          doc.cards[cid] = (doc.cards[cid] || 0) + 1;
          got.push({ kind: "card", id: cid });
          continue;
        }
        if (cosPool.length > 0) {
          const cosId = cosPool[Math.floor(Math.random() * cosPool.length)];
          const dup = cosOwned.has(cosId);
          cosOwned.add(cosId);
          unlocks.add(cosId);
          if (!dup) newCos.push(cosId);
          got.push({ kind: "cosmetic", id: cosId, dup });
          if (dup) {
            const fragId = FRAG_IDS[idx];
            doc.materials[fragId] = (doc.materials[fragId] || 0) + 1;
          }
        }
      }
      if (newCos.length > 0 && gameAccountApi?.jE) {
        try { gameAccountApi.jE(newCos); } catch {}
      }
      doc.unlocks = [...unlocks];
      writeAccount(doc);
      saveState();
      return {
        balls: [...state.festivalBalls],
        frags: FRAG_IDS.map((id) => Number(doc.materials[id] || 0)),
        got,
      };
    },
    claimMs008() {
      if (!state.ms008Reward) return null;
      if (state.ms008Count >= 99) return "had";
      state.ms008Count++;
      saveState();
      const doc = readAccount();
      doc.cards["4147"] = (doc.cards["4147"] || 0) + 1;
      writeAccount(doc);
      return "sent";
    },
    onRunEnd(info) {
      try {
        if (!info || info.win !== true || info.abandoned) return;
        if (info.isWorldBoss !== true && info.stageId !== "sograt_desert") return;
        const isPhreeoni = info.stageId === "sograt_desert";
        const rate = Number(isPhreeoni ? state.phreeoniCardRate : state.mayaCardRate) || 0;
        if (!(rate > 0)) return;
        const targetCardId = isPhreeoni ? 4121 : 4146;
        const alreadyGot = Array.isArray(info.cardItems) && info.cardItems.some((c) => Number(c?.id ?? c) === targetCardId);
        if (alreadyGot) return;
        if (rate >= 1 || Math.random() < rate) {
          const doc = readAccount();
          const key = String(targetCardId);
          doc.cards[key] = (Number(doc.cards[key]) || 0) + 1;
          writeAccount(doc);
          const toast = document.createElement("div");
          toast.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(16,24,42,0.94);color:#ffe39b;border:1px solid #ffcf6e;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,0.5);pointer-events:none;";
          if (isPhreeoni) {
            console.log("[toolbox] 🃏 世界王勝利已補發皮里恩卡片 (4121) ×1");
            toast.textContent = tl("🃏 已補發皮里恩卡片 (4121) ×1！", "🃏 Granted Phreeoni Card (4121) ×1!", "🃏 フリオニカード (4121) ×1 を付与しました！");
          } else {
            console.log("[toolbox] 🃏 世界王勝利已補發蟻后卡片 (4146) ×1");
            toast.textContent = tl("🃏 已補發蟻后卡片 (4146) ×1！", "🃏 Granted Maya Card (4146) ×1!", "🃏 マヤーカード (4146) ×1 を付与しました！");
          }
          document.body?.appendChild(toast);
          setTimeout(() => toast.remove(), 3500);
        }
      } catch {}
    },
    tickStats(game) {
      if (game) {
        try {
          if (state.infiniteReroll && game.perksLeft && game.perksMax) {
            game.perksMax.reroll = Math.max(Number(game.perksMax.reroll) || 0, 1);
            game.perksMax.reroll_card = Math.max(Number(game.perksMax.reroll_card) || 0, 1);
            game.perksLeft.reroll = 999;
            game.perksLeft.reroll_card = 999;
          }
          if (state.infiniteBanish && game.perksLeft && game.perksMax) {
            game.perksMax.banish_up = Math.max(Number(game.perksMax.banish_up) || 0, 1);
            game.perksMax.banish = Math.max(Number(game.perksMax.banish) || 0, 1);
            game.perksMax.focus = Math.max(Number(game.perksMax.focus) || 0, 1);
            game.perksLeft.banish_up = 999;
            game.perksLeft.banish = 999;
            game.perksLeft.focus = 999;
          }
          if (state.chestPresetEnabled && !game._tbChestPresetDone && typeof game.runItems?.choose === "function") {
            game._tbChestPresetDone = true;
            const slotsCfg = state.chestPresetSlots || {};
            const qual = Math.max(0, Math.min(4, Math.floor(Number(state.chestPresetQuality) ?? 4)));
            const stacks = Math.max(1, Math.min(10, Math.floor(Number(state.chestPresetStacks) || 1)));
            let injectedAny = false;
            for (const slot of ["potion", "elixir", "blessing", "dish", "deity"]) {
              const itemId = typeof slotsCfg[slot] === "string" ? slotsCfg[slot].trim() : "";
              if (!itemId) continue;
              if (game.runItems.slots?.has?.(slot)) continue;
              const val = calcChestPresetValue(slot, itemId, qual);
              for (let k = 0; k < stacks; k++) {
                game.runItems.choose({ slot, item: itemId, quality: qual, value: val });
              }
              injectedAny = true;
            }
            if (injectedAny) game.recomputeStats?.();
          }
        } catch {}
      }
      if (game && typeof game.advance === "function" && !game._roTbAdvWrapped) {
        const origAdvance = game.advance.bind(game);
        game.advance = (dt, pace) => {
          if (pace !== undefined) {
            origAdvance(dt, pace);
          } else if (dt > 0.075 && state.speed !== null && state.speed > 5) {
            const chunks = Math.min(4, Math.ceil(dt / 0.06));
            const part = dt / chunks;
            for (let i = 0; i < chunks; i++) origAdvance(part);
          } else {
            origAdvance(dt);
          }
        };
        game._roTbAdvWrapped = true;
      }
      const hud = document.getElementById("ro-tb-hud");
      const inBattle = game?.stats && !document.getElementById("hud")?.classList.contains("hidden");
      if (hud) {
        if (!state.showCombatStats || !inBattle || game?.state !== "playing") {
          hud.style.display = "none";
        } else {
          const now = performance.now();
          if (now - (hud._lastTick || 0) >= 150) {
            hud._lastTick = now;
            const st = game.stats;
            const chosen = state.selectedStats.length > 0 ? state.selectedStats : defaultState.selectedStats;
            const items = chosen
              .map((k) => STAT_DEFS.find((d) => d.key === k))
              .filter(Boolean)
              .map((d) => {
                if (d.isSkillTargets) {
                  const ws = Array.isArray(game.weapons) ? game.weapons : [];
                  if (ws.length === 0) return `<div style="grid-column:1/-1;">${statLabel(d)} <b>1</b></div>`;
                  return ws
                    .map((w, idx) => {
                      let tgts = 1;
                      let cnt = null;
                      try {
                        if (typeof w.targets === "function") {
                          tgts = Number(w.targets(game)) || 1;
                        } else if (typeof w.targetCount === "function") {
                          tgts = Number(w.targetCount(game)) || 1;
                        } else {
                          tgts = 1 + (w.up?.targets || 0) + (typeof w.mod === "function" ? (w.mod(game)?.targets || 0) : 0);
                        }
                        if (typeof w.count === "function") {
                          cnt = Number(w.count(game)) || 1;
                        }
                      } catch {}
                      const nm = (idx === 0 || w.id === game.weaponBasic)
                        ? tl("普攻", "Basic", "通常")
                        : (gameAccountApi?.skillName ? gameAccountApi.skillName(w.id) : w.id);
                      const cntPart = cnt !== null ? ` ${tl("量", "Q", "数")}<b>${cnt}</b>` : "";
                      return `<div style="grid-column:1/-1;">${nm} ${tl("目", "T", "目")}<b>${tgts}</b>${cntPart}</div>`;
                    })
                    .join("");
                }
                let rawVal = st[d.key];
                if (d.key === "pickupRadius") {
                  rawVal = (Number(st[d.key]) || 0) + (typeof game.buffValue === "function" ? (Number(game.buffValue("pickup")) || 0) : 0);
                } else if (d.key === "pierceChance") {
                  const bw = game.weapons?.find((wItem) => wItem && wItem.id === game.basicAttack) || game.weapons?.[0];
                  if (typeof bw?.pierceChance === "function") {
                    rawVal = Math.min(0.75, Math.max(0, Number(bw.pierceChance(game)) || 0));
                  }
                }
                return `<div>${statLabel(d)} <b>${d.fmt(rawVal)}</b></div>`;
              });
            hud.style.display = "block";
            hud.innerHTML = items.join("");
            let anchorBottom = 0;
            for (const id of ["weather", "timer-box", "minimap"]) {
              const el = document.getElementById(id);
              if (el && !el.classList.contains("hidden")) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && r.bottom > anchorBottom) anchorBottom = r.bottom;
              }
            }
            const topPx = anchorBottom > 0 ? Math.min(window.innerHeight - (hud.offsetHeight || 80) - 8, Math.round(anchorBottom + 6)) : 70;
            hud.style.top = `${Math.max(8, topPx)}px`;
          }
        }
      }
      renderOverlay(game, inBattle);
    },
    onMoonlightBell(game, ctx) {
      if (!game || !ctx || typeof game.addFx !== "function" || typeof ctx.Container !== "function") return;
      const entry = { game, ctx, t: 0 };
      activeBellEntry = entry;
      game.addFx(
        {
          view: new ctx.Container(),
          update(dt) {
            entry.t += (dt || 0) / 1000;
            if (ctx.boss?.dead || ctx.isTolled?.() || game.state === "over") {
              if (activeBellEntry === entry) activeBellEntry = null;
              return true;
            }
            return false;
          },
        },
        true
      );
    },
    jewelCraft(spec) {
      const doc = readAccount();
      const dust = Number(doc.dust || 0);
      const kafra = Number(doc.kafra || 0);
      if (dust < 100) throw new Error("Gem dust 不足（需要 100）");
      if (kafra < 1000) throw new Error("Kafra 點數不足（需要 1,000）");
      doc.dust = dust - 100;
      doc.kafra = kafra - 1000;
      const weights = [35, 30, 20, 11.5, 3.5];
      let r = Math.random() * 100;
      let q = 0;
      for (let i = 0; i < weights.length; i++) {
        if (r < weights[i]) { q = i; break; }
        r -= weights[i];
      }
      const key = `${spec}.${q}`;
      doc.jewels[key] = (Number(doc.jewels[key]) || 0) + 1;
      writeAccount(doc);
      return key;
    },
    jewelBreak(jewelsMap) {
      const doc = readAccount();
      const dustPerQ = [20, 40, 70, 100, 160];
      let gained = 0;
      const entries = Array.isArray(jewelsMap) ? jewelsMap : Object.entries(jewelsMap || {});
      for (const [k, cntRaw] of entries) {
        const cnt = Math.max(0, Math.floor(Number(cntRaw) || 0));
        if (!cnt) continue;
        const have = Number(doc.jewels[k] || 0);
        const take = Math.min(have, cnt);
        if (take <= 0) continue;
        doc.jewels[k] = have - take;
        if (doc.jewels[k] <= 0) delete doc.jewels[k];
        const parts = String(k).split(".");
        const q = Number(parts[parts.length - 1]);
        gained += (dustPerQ[q] ?? 20) * take;
      }
      doc.dust = Number(doc.dust || 0) + gained;
      writeAccount(doc);
      return doc.dust;
    },
    jewelSet(uid, hole, key) {
      const doc = readAccount();
      const item = doc.inventory.find((x) => x && x.uid === uid);
      if (!item) throw new Error("找不到該裝備");
      const have = Number(doc.jewels[key] || 0);
      if (have <= 0) throw new Error("寶石數量不足");
      doc.jewels[key] = have - 1;
      if (doc.jewels[key] <= 0) delete doc.jewels[key];
      item.jewels = Array.isArray(item.jewels) ? item.jewels : [];
      item.jewels[hole] = key;
      writeAccount(doc);
    },
    jewelUnset(uid, hole) {
      const doc = readAccount();
      const item = doc.inventory.find((x) => x && x.uid === uid);
      if (!item) throw new Error("找不到該裝備");
      if (Array.isArray(item.jewels)) {
        item.jewels[hole] = null;
      }
      writeAccount(doc);
    },
    presetsGet(charId) {
      try {
        const raw = localStorage.getItem("ro-survivors.presets.v1");
        const all = raw ? JSON.parse(raw) : {};
        const arr = Array.isArray(all?.[charId]) ? all[charId] : [];
        return arr.filter((x) => x && typeof x.slot === "number" && x.data);
      } catch {
        return [];
      }
    },
    presetsSave(charId, slot, data) {
      const raw = localStorage.getItem("ro-survivors.presets.v1");
      const all = raw ? JSON.parse(raw) : {};
      const arr = Array.isArray(all?.[charId]) ? [...all[charId]] : [];
      const idx = arr.findIndex((x) => x && x.slot === slot);
      if (!data) {
        if (idx >= 0) arr.splice(idx, 1);
      } else {
        const prev = idx >= 0 ? arr[idx] : null;
        const entry = { slot, at: Date.now(), ...(prev?.name ? { name: prev.name } : {}), data };
        if (idx >= 0) arr[idx] = entry;
        else arr.push(entry);
      }
      all[charId] = arr;
      localStorage.setItem("ro-survivors.presets.v1", JSON.stringify(all));
    },
    presetsRename(charId, slot, name) {
      const raw = localStorage.getItem("ro-survivors.presets.v1");
      const all = raw ? JSON.parse(raw) : {};
      const arr = Array.isArray(all?.[charId]) ? [...all[charId]] : [];
      const item = arr.find((x) => x && x.slot === slot);
      const trimmed = String(name || "").trim() || null;
      if (item) {
        if (trimmed) item.name = trimmed;
        else delete item.name;
        all[charId] = arr;
        localStorage.setItem("ro-survivors.presets.v1", JSON.stringify(all));
      }
      return trimmed;
    },
    presetsForget(charId) {
      try {
        const raw = localStorage.getItem("ro-survivors.presets.v1");
        if (!raw) return;
        const all = JSON.parse(raw);
        if (all && typeof all === "object" && charId in all) {
          delete all[charId];
          localStorage.setItem("ro-survivors.presets.v1", JSON.stringify(all));
        }
      } catch {}
    },
    getState() {
      return { ...state };
    },
    openEnchanter(ctx) {
      openEnchanterModal(ctx);
    },
    shouldReplaceSmith() {
      return Boolean(state.replaceSmith);
    },
    openSmith() {
      openSmithModal();
    },
  };

  function openSmithModal() {
    const old = document.getElementById("ro-smith-modal");
    if (old) old.remove();

    const bridge = window.__roSmithBridge;
    if (!bridge || typeof bridge.getContext !== "function") {
      alert(tl("請先進入普隆德拉大廳後再開啟強化版衝裝視窗。", "Enter Prontera lobby first to open Enhanced Refine.", "プロンテラに入ってから強化版精錬を開いてください。"));
      return;
    }

    if (!document.getElementById("ro-smith-style")) {
      const st = document.createElement("style");
      st.id = "ro-smith-style";
      st.textContent = `
        #ro-smith-modal {
          position: fixed; inset: 0; z-index: 100001;
          background: rgba(5, 8, 16, 0.78);
          display: flex; align-items: center; justify-content: center;
          padding: 12px; font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif; color: #eef3ff;
        }
        #ro-smith-box {
          width: min(820px, 100%); max-height: 90vh; overflow: hidden;
          background: #141a2b; border: 1px solid rgba(255, 198, 107, 0.45);
          border-radius: 14px; display: flex; flex-direction: column;
          box-shadow: 0 20px 56px rgba(0, 0, 0, 0.72);
        }
        .ro-sm-head {
          display: flex; justify-content: space-between; align-items: center;
          padding: 11px 14px; border-bottom: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,198,107,0.08); gap: 8px;
        }
        .ro-sm-body {
          display: grid; grid-template-columns: 1.15fr 1fr; gap: 12px;
          padding: 12px; overflow-y: auto; flex: 1; min-height: 0;
        }
        @media (max-width: 680px) { .ro-sm-body { grid-template-columns: 1fr; } }
        .ro-sm-filters {
          display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px;
          padding: 8px; border-radius: 9px; background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
        }
        .ro-sm-fgrid { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
        .ro-sm-flbl { font-size: 11px; color: #9eb5e8; min-width: 34px; font-weight: 700; }
        .ro-sm-fbtn {
          padding: 3px 7px; border-radius: 6px; font-size: 11px; cursor: pointer;
          border: 1px solid rgba(164,194,255,0.25); background: rgba(255,255,255,0.06); color: #dce8ff;
        }
        .ro-sm-fbtn.active {
          background: rgba(255,198,107,0.28); border-color: rgba(255,211,105,0.85); color: #ffe7a3; font-weight: 700;
        }
        .ro-sm-list {
          display: flex; flex-direction: column; gap: 6px; max-height: 52vh; overflow-y: auto;
        }
        .ro-sm-item {
          text-align: left; padding: 8px 9px; border-radius: 9px; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); color: #eef3ff;
        }
        .ro-sm-item.active {
          border-color: rgba(255, 211, 105, 0.9); background: rgba(255, 198, 107, 0.14);
        }
        .ro-sm-tbadge {
          display: inline-block; padding: 1px 5px; border-radius: 4px; font-size: 10px; font-weight: 800; margin-right: 4px;
        }
        .ro-sm-t1 { background: rgba(130, 175, 255, 0.25); color: #9fc5ff; }
        .ro-sm-t2 { background: rgba(185, 130, 255, 0.25); color: #d8adff; }
        .ro-sm-t3 { background: rgba(255, 195, 90, 0.28); color: #ffd97d; }
        .ro-sm-t4 { background: rgba(255, 110, 145, 0.28); color: #ff9ab5; }
        .ro-sm-panel {
          border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px;
          background: rgba(0,0,0,0.24); display: flex; flex-direction: column; gap: 8px;
        }
        .ro-sm-go {
          padding: 10px 12px; border-radius: 9px; border: 1px solid rgba(255,198,107,0.7);
          background: linear-gradient(135deg, rgba(255,180,64,0.38), rgba(235,120,55,0.38));
          color: #fff3d6; font-size: 14px; font-weight: 800; cursor: pointer;
        }
        .ro-sm-go:disabled { opacity: 0.4; cursor: not-allowed; }
        @keyframes roSmFlashOk { 0% { box-shadow: 0 0 0 2px #7ee2a8, inset 0 0 18px rgba(126,226,168,0.4); } 100% { box-shadow: none; } }
        @keyframes roSmFlashFail { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px); box-shadow: 0 0 0 2px #ff786e, inset 0 0 18px rgba(255,100,90,0.45); } 50% { transform: translateX(5px); } 80% { transform: translateX(-3px); } }
        .ro-sm-flash-ok { animation: roSmFlashOk 0.3s ease-out; }
        .ro-sm-flash-fail { animation: roSmFlashFail 0.35s ease-out; }
        .ro-sm-anim-box { border: 1px solid rgba(255,211,105,0.45); border-radius: 8px; padding: 8px; background: rgba(15,24,44,0.85); display: flex; flex-direction: column; gap: 6px; }
        .ro-sm-anim-bar { height: 7px; border-radius: 99px; background: rgba(255,255,255,0.12); overflow: hidden; }
        .ro-sm-anim-fill { height: 100%; background: linear-gradient(90deg, #ffcf6e, #7ee2a8); transition: width 0.15s; }
        .ro-sm-anim-log { max-height: 110px; overflow-y: auto; font-size: 11px; line-height: 1.45; color: #d5e2fa; background: rgba(0,0,0,0.28); padding: 5px 7px; border-radius: 6px; }
      `;
      document.head.appendChild(st);
    }

    const modal = document.createElement("div");
    modal.id = "ro-smith-modal";
    modal.innerHTML = `
      <div id="ro-smith-box">
        <div class="ro-sm-head">
          <div style="font-size:15px;font-weight:800;color:#ffe39b;">🔨 ${tl("強化版衝裝（精煉）視窗", "Enhanced Refine (Smith)", "強化版精錬ウィンドウ")}</div>
          <button type="button" id="ro-sm-close" style="background:rgba(255,255,255,0.1);border:0;color:#fff;padding:4px 10px;border-radius:7px;cursor:pointer;">✕</button>
        </div>
        <div class="ro-sm-body">
          <div>
            <div style="display:flex;gap:6px;margin-bottom:6px;align-items:center;">
              <input type="text" id="ro-sm-search" placeholder="🔍 搜尋底材 / 技能 / 詞條..." style="flex:1;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:7px;padding:5px 8px;font-size:12px;" />
              <button type="button" class="ro-sm-fbtn" id="ro-sm-sort-btn" style="white-space:nowrap;">排序: GS</button>
            </div>
            <div class="ro-sm-filters" id="ro-sm-filters"></div>
            <div class="ro-sm-list" id="ro-sm-list"></div>
          </div>
          <div class="ro-sm-panel" id="ro-sm-detail"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    let animRunning = false;
    let skipAnim = false;
    let abortAnim = false;
    const closeModal = () => { if (animRunning) return; modal.remove(); };
    modal.querySelector("#ro-sm-close").onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };

    let fQual = "all";
    let fSkill = "all";
    const fSlots = new Set();
    const fAffixes = new Set();
    const fSkillTags = new Set();
    let fSkillTagsExpanded = false;
    let fAffixLogic = "AND"; // AND | OR
    let fQuery = "";
    let fGsMin = "";
    let fGsMax = "";
    let fRefMin = "";
    let fRefMax = "";
    let fSort = "gs"; // gs | skill
    let fWearableOnly = false;
    let fRefinableOnly = false;
    let fLockGuard = true;
    let selectedUid = null;
    let lastMsg = "";
    let lastMsgOk = true;
    let pageLimit = 40;
    let cachedCtx = null;
    let cachedItems = null;
    let dirtyCache = true;
    let batchTarget = 4;
    let singleTarget = 4;

    const SMITH_SLOTS = [
      ["weapon", tl("武器", "Weapon", "武器")],
      ["shield", tl("盾牌", "Shield", "盾")],
      ["head_top", tl("頭上", "Top", "頭上")],
      ["head_mid", tl("頭中", "Mid", "頭中")],
      ["head_low", tl("頭下", "Low", "頭下")],
      ["armor", tl("護甲", "Armor", "鎧")],
      ["garment", tl("披肩", "Garment", "肩")],
      ["shoes", tl("鞋子", "Shoes", "靴")],
      ["acc", tl("飾品", "Acc", "アクセ")],
    ];
    const PRIM_STATS = [
      ["str", tl("力量", "STR", "STR")],
      ["agi", tl("敏捷", "AGI", "AGI")],
      ["vit", tl("體力", "VIT", "VIT")],
      ["int", tl("智力", "INT", "INT")],
      ["dex", tl("靈巧", "DEX", "DEX")],
      ["luk", tl("幸運", "LUK", "LUK")],
    ];
    const SUB_STATS = [
      ["crit", tl("暴擊", "Crit", "Crit")],
      ["cd", tl("冷卻", "CD", "CT")],
      ["area", tl("範圍", "Area", "範囲")],
      ["pierce", tl("穿透", "Pierce", "貫通")],
      ["discovery", tl("掉寶", "Drop", "発見")],
      ["spd", tl("移速", "Spd", "速度")],
      ["armor", tl("護甲", "Armor", "防御")],
      ["hp", "HP"],
      ["flee", tl("閃避", "Flee", "回避")],
    ];

    const searchInp = modal.querySelector("#ro-sm-search");
    if (searchInp) {
      searchInp.placeholder = tl("🔍 搜尋底材 / 技能 / 詞條...", "🔍 Search item / skill / affix...", "🔍 装備・スキル・特性を検索...");
      searchInp.oninput = () => { pageLimit = 40; fQuery = (searchInp.value || "").trim().toLowerCase(); renderAll(); };
    }
    const sortBtn = modal.querySelector("#ro-sm-sort-btn");
    const syncSortBtn = () => {
      if (!sortBtn) return;
      sortBtn.textContent = fSort === "skill" ? tl("排序: 技能%", "Sort: Skill%", "順: スキル%") : tl("排序: GS", "Sort: GS", "順: GS");
    };
    if (sortBtn) {
      syncSortBtn();
      sortBtn.onclick = () => { fSort = fSort === "gs" ? "skill" : "gs"; syncSortBtn(); renderAll(); };
    }

    const JOB_NAMES = {
      swordsman: tl("劍士", "Swordsman", "剣士"),
      thief: tl("盜賊", "Thief", "シーフ"),
      mage: tl("法師", "Mage", "マジシャン"),
      archer: tl("弓手", "Archer", "アーチャー"),
      acolyte: tl("服事", "Acolyte", "アコライト"),
      merchant: tl("商人", "Merchant", "マーチャント"),
      taekwon: tl("跆拳", "Taekwon", "テコン"),
      ninja: tl("忍者", "Ninja", "忍者"),
      gunslinger: tl("槍手", "Gunslinger", "ガンスリンガー"),
      basic: tl("通用", "Basic/All", "汎用"),
    };
    const QUAL_COLORS = ["#cfd7e6", "#8fd98f", "#7ab8ff", "#d49cff", "#ffcf6e", "#ff8a75"];

    const matchesFilter = ({ it, meta }) => {
      const q = it.quality ?? 0;
      const t = meta.tier || 1;
      if (fQual === "leg1" && !(q === 4 && t === 1)) return false;
      if (fQual === "leg2" && !(q === 4 && t === 2)) return false;
      if (fQual === "leg3" && !(q === 4 && t === 3)) return false;
      if (fQual === "leg4" && !(q === 4 && t === 4)) return false;
      if (fQual === "relic3" && !(q >= 5 && t === 3)) return false;
      if (fQual === "relic4" && !(q >= 5 && t >= 4)) return false;
      if (fSkill !== "all" && meta.skillJobGroup !== fSkill) return false;
      if (fSlots.size > 0) {
        const sl = meta.slotCategory || meta.slotKind || "";
        if (!fSlots.has(sl)) return false;
      }
      if (fAffixes.size > 0 || fSkillTags.size > 0) {
        const statsSet = new Set(Array.isArray(meta.affixStats) ? meta.affixStats : (it.affixes || []).map((a) => a?.stat).filter(Boolean));
        const skKey = meta.skillAffix ? (meta.skillAffix.stat === "basic" ? "basic" : (meta.skillAffix.skillId ? `sk:${meta.skillAffix.skillId}` : "")) : "";
        const checks = [
          ...[...fAffixes].map((k) => statsSet.has(k)),
          ...[...fSkillTags].map((k) => skKey === k),
        ];
        if (fAffixLogic === "AND" ? !checks.every(Boolean) : !checks.some(Boolean)) return false;
      }
      if (fQuery) {
        const hay = [
          meta.name || "",
          meta.skillAffix?.label || "",
          ...(Array.isArray(meta.affixStats) ? meta.affixStats : (it.affixes || []).map((a) => a?.stat || "")),
        ].join(" ").toLowerCase();
        if (!hay.includes(fQuery)) return false;
      }
      const gsVal = Number(meta.gs) || 0;
      if (fGsMin !== "" && Number.isFinite(Number(fGsMin)) && gsVal < Number(fGsMin)) return false;
      if (fGsMax !== "" && Number.isFinite(Number(fGsMax)) && gsVal > Number(fGsMax)) return false;
      const refVal = Number(it.refine ?? 0) || 0;
      if (fRefMin !== "" && Number.isFinite(Number(fRefMin)) && refVal < Number(fRefMin)) return false;
      if (fRefMax !== "" && Number.isFinite(Number(fRefMax)) && refVal > Number(fRefMax)) return false;
      if (fWearableOnly && !meta.wearable) return false;
      if (fRefinableOnly && !meta.refinable) return false;
      return true;
    };

    const renderFilters = () => {
      const fEl = modal.querySelector("#ro-sm-filters");
      fEl.innerHTML = "";
      const mkRow = (label, opts, cur, onPick) => {
        const row = document.createElement("div");
        row.className = "ro-sm-fgrid";
        const lb = document.createElement("span");
        lb.className = "ro-sm-flbl";
        lb.textContent = label;
        row.appendChild(lb);
        for (const [val, txt] of opts) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `ro-sm-fbtn${cur === val ? " active" : ""}`;
          b.textContent = txt;
          b.onclick = () => { pageLimit = 40; onPick(val); renderAll(); };
          row.appendChild(b);
        }
        fEl.appendChild(row);
      };
      mkRow(tl("品質", "Qual", "品質"), [
        ["all", tl("全部", "All", "全て")],
        ["leg1", tl("傳說T1", "Leg T1", "伝説T1")],
        ["leg2", tl("傳說T2", "Leg T2", "伝説T2")],
        ["leg3", tl("傳說T3", "Leg T3", "伝説T3")],
        ["leg4", tl("傳說T4", "Leg T4", "伝説T4")],
        ["relic3", tl("神器T3", "Relic T3", "神器T3")],
        ["relic4", tl("神器T4", "Relic T4", "神器T4")],
      ], fQual, (v) => { fQual = v; });
      mkRow(tl("技能", "Skill", "スキル"), [
        ["all", tl("全部", "All", "全て")],
        ["swordsman", JOB_NAMES.swordsman],
        ["thief", JOB_NAMES.thief],
        ["mage", JOB_NAMES.mage],
        ["archer", JOB_NAMES.archer],
        ["acolyte", JOB_NAMES.acolyte],
        ["merchant", JOB_NAMES.merchant],
        ["taekwon", JOB_NAMES.taekwon],
        ["ninja", JOB_NAMES.ninja],
        ["gunslinger", JOB_NAMES.gunslinger],
        ["basic", JOB_NAMES.basic],
      ], fSkill, (v) => { fSkill = v; });

      const numRow = document.createElement("div");
      numRow.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:2px 0;";
      const mkNumBox = (id, ph, val, min, max, setter) => {
        const inp = document.createElement("input");
        inp.id = id;
        inp.type = "number";
        if (min !== null) inp.min = String(min);
        if (max !== null) inp.max = String(max);
        inp.placeholder = ph;
        inp.value = val;
        inp.style.cssText = "width:66px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;";
        inp.oninput = () => {
          const pos = inp.selectionStart;
          pageLimit = 40;
          setter(inp.value.trim());
          renderAll();
          const cur = modal.querySelector(`#${id}`);
          if (cur) {
            cur.focus();
            try { if (pos !== null) cur.setSelectionRange(pos, pos); } catch {}
          }
        };
        return inp;
      };
      const gsLbl = document.createElement("span");
      gsLbl.style.cssText = "font-size:11px;color:#9eb5e8;";
      gsLbl.textContent = "GS:";
      numRow.appendChild(gsLbl);
      numRow.appendChild(mkNumBox("ro-sm-gs-min", "Min GS", fGsMin, 0, null, (v) => { fGsMin = v; }));
      const gsDash = document.createElement("span");
      gsDash.style.cssText = "font-size:11px;color:#7f93bd;";
      gsDash.textContent = "~";
      numRow.appendChild(gsDash);
      numRow.appendChild(mkNumBox("ro-sm-gs-max", "Max GS", fGsMax, 0, null, (v) => { fGsMax = v; }));

      const refLbl = document.createElement("span");
      refLbl.style.cssText = "font-size:11px;color:#9eb5e8;margin-left:6px;";
      refLbl.textContent = tl("精煉:", "Refine:", "精錬:");
      const maxRefCap = Math.max(10, Number(cachedCtx?.maxRefine) || 10);
      numRow.appendChild(refLbl);
      numRow.appendChild(mkNumBox("ro-sm-ref-min", "Min +", fRefMin, 0, maxRefCap, (v) => { fRefMin = v; }));
      const refDash = document.createElement("span");
      refDash.style.cssText = "font-size:11px;color:#7f93bd;";
      refDash.textContent = "~";
      numRow.appendChild(refDash);
      numRow.appendChild(mkNumBox("ro-sm-ref-max", "Max +", fRefMax, 0, maxRefCap, (v) => { fRefMax = v; }));
      fEl.appendChild(numRow);

      const mkMultiRow = (lbl, items, setRef, onAll) => {
        const row = document.createElement("div");
        row.className = "ro-sm-frow";
        const sp = document.createElement("span");
        sp.textContent = lbl;
        row.appendChild(sp);
        const allB = document.createElement("button");
        allB.type = "button";
        allB.className = `ro-sm-fbtn${setRef.size === 0 ? " active" : ""}`;
        allB.textContent = tl("全部", "All", "全て");
        allB.onclick = () => { pageLimit = 40; setRef.clear(); onAll && onAll(); renderAll(); };
        row.appendChild(allB);
        for (const [val, txt] of items) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `ro-sm-fbtn${setRef.has(val) ? " active" : ""}`;
          b.textContent = txt;
          b.onclick = () => {
            pageLimit = 40;
            if (setRef.has(val)) setRef.delete(val); else setRef.add(val);
            renderAll();
          };
          row.appendChild(b);
        }
        fEl.appendChild(row);
      };
      mkMultiRow(tl("部位", "Slot", "部位"), SMITH_SLOTS, fSlots);
      mkMultiRow(tl("主屬", "Main", "主ステ"), PRIM_STATS, fAffixes);
      mkMultiRow(tl("副詞", "Sub", "特性"), SUB_STATS, fAffixes);
      const skMap = new Map();
      for (const { it, meta } of (cachedItems || [])) {
        if ((it.quality ?? 0) < 4 || !meta.skillAffix) continue;
        if (fSkill !== "all" && meta.skillJobGroup !== fSkill) continue;
        const skKey = meta.skillAffix.stat === "basic" ? "basic" : (meta.skillAffix.skillId ? `sk:${meta.skillAffix.skillId}` : "");
        if (skKey && !skMap.has(skKey)) skMap.set(skKey, meta.skillAffix.label || skKey);
      }
      if (skMap.size > 0) {
        const skToggleRow = document.createElement("div");
        skToggleRow.style.cssText = "display:flex;align-items:center;gap:6px;margin:2px 0;";
        const skToggleBtn = document.createElement("button");
        skToggleBtn.type = "button";
        skToggleBtn.className = `ro-sm-fbtn${fSkillTags.size > 0 ? " active" : ""}`;
        const selPart = fSkillTags.size ? tl(` · 已選 ${fSkillTags.size}`, ` · ${fSkillTags.size} selected`, ` · ${fSkillTags.size}選択`) : "";
        skToggleBtn.textContent = `${tl("技詞", "SkTag", "技枠")} (${skMap.size})${selPart} ${fSkillTagsExpanded ? tl("▼ 收合", "▼ Hide", "▼ 閉じる") : tl("▶ 展開", "▶ Show", "▶ 開く")}`;
        skToggleBtn.onclick = () => { fSkillTagsExpanded = !fSkillTagsExpanded; renderFilters(); };
        skToggleRow.appendChild(skToggleBtn);
        fEl.appendChild(skToggleRow);
        if (fSkillTagsExpanded) {
          const skOpts = [...skMap.entries()].sort((a, b) => a[1].localeCompare(b[1]));
          mkMultiRow(tl("技詞", "SkTag", "技枠"), skOpts, fSkillTags);
        }
      }
      const logicRow = document.createElement("div");
      logicRow.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;";
      const logicLbl = document.createElement("span");
      logicLbl.style.cssText = "font-size:11px;color:#9eb5e8;";
      logicLbl.textContent = tl("詞條邏輯：", "Affix Logic:", "条件:");
      const andBtn = document.createElement("button");
      andBtn.type = "button";
      andBtn.className = `ro-sm-fbtn${fAffixLogic === "AND" ? " active" : ""}`;
      andBtn.textContent = tl("符合全部 AND", "Match All (AND)", "すべて一致 AND");
      andBtn.onclick = () => { pageLimit = 40; fAffixLogic = "AND"; renderAll(); };
      const orBtn = document.createElement("button");
      orBtn.type = "button";
      orBtn.className = `ro-sm-fbtn${fAffixLogic === "OR" ? " active" : ""}`;
      orBtn.textContent = tl("符合任一 OR", "Match Any (OR)", "いずれか OR");
      orBtn.onclick = () => { pageLimit = 40; fAffixLogic = "OR"; renderAll(); };
      const clrBtn = document.createElement("button");
      clrBtn.type = "button";
      clrBtn.className = "ro-sm-fbtn";
      clrBtn.textContent = tl("清空篩選", "Clear Filters", "条件クリア");
      clrBtn.onclick = () => { pageLimit = 40; fAffixes.clear(); fSkillTags.clear(); fGsMin = ""; fGsMax = ""; fRefMin = ""; fRefMax = ""; renderAll(); };
      logicRow.appendChild(logicLbl);
      logicRow.appendChild(andBtn);
      logicRow.appendChild(orBtn);
      logicRow.appendChild(clrBtn);
      fEl.appendChild(logicRow);

      const wChkRow = document.createElement("label");
      wChkRow.style.cssText = "display:flex;align-items:center;gap:5px;font-size:11.5px;color:#ffe39b;cursor:pointer;margin-top:2px;";
      const wChk = document.createElement("input");
      wChk.type = "checkbox";
      wChk.checked = fWearableOnly;
      wChk.onchange = () => { pageLimit = 40; fWearableOnly = wChk.checked; renderAll(); };
      const wSp = document.createElement("span");
      wSp.textContent = tl("只看目前角色可穿", "Wearable by current char only", "現キャラが装備可能なもののみ");
      wChkRow.appendChild(wChk);
      wChkRow.appendChild(wSp);
      const rChk = document.createElement("input");
      rChk.type = "checkbox";
      rChk.style.marginLeft = "10px";
      rChk.checked = fRefinableOnly;
      rChk.onchange = () => { pageLimit = 40; fRefinableOnly = rChk.checked; renderAll(); };
      const rSp = document.createElement("span");
      rSp.textContent = tl("只看可精煉", "Refinable only", "精錬可能のみ");
      wChkRow.appendChild(rChk);
      wChkRow.appendChild(rSp);
      const gChk = document.createElement("input");
      gChk.type = "checkbox";
      gChk.style.marginLeft = "10px";
      gChk.checked = fLockGuard;
      gChk.onchange = () => { fLockGuard = gChk.checked; renderAll(); };
      const gSp = document.createElement("span");
      gSp.textContent = tl("禁止已上鎖衝 > +4", "Block locked > +4", "ロック済+4超禁止");
      wChkRow.appendChild(gChk);
      wChkRow.appendChild(gSp);
      fEl.appendChild(wChkRow);
      const maxRef = Math.max(4, Number(cachedCtx?.maxRefine) || 10);
      const safeRef = Number(cachedCtx?.safeRefine) || 4;
      if (batchTarget > maxRef) batchTarget = maxRef;
      const batchRow = document.createElement("div");
      batchRow.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;";
      const bLbl = document.createElement("span");
      bLbl.style.cssText = "font-size:11.5px;color:#b7c6e4;";
      bLbl.textContent = tl("批量精煉：", "Batch:", "一括精錬:");
      const bSel = document.createElement("select");
      bSel.style.cssText = "background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;";
      for (let lv = 4; lv <= maxRef; lv++) {
        const opt = document.createElement("option");
        opt.value = String(lv);
        opt.textContent = `+${lv}${lv <= safeRef ? tl(" (安全)", " (Safe)", " (安全)") : ""}`;
        if (lv === batchTarget) opt.selected = true;
        bSel.appendChild(opt);
      }
      bSel.onchange = () => { batchTarget = Number(bSel.value) || 4; };
      const bLimLbl = document.createElement("span");
      bLimLbl.style.cssText = "font-size:11.5px;color:#b7c6e4;";
      bLimLbl.textContent = tl("上限", "Cap", "上限");
      const bLimInp = document.createElement("input");
      bLimInp.id = "ro-sm-batch-limit";
      bLimInp.type = "number";
      bLimInp.min = "1";
      bLimInp.step = "1";
      bLimInp.value = String(Math.max(1, Math.floor(Number(state.batchRefineLimit) || 100)));
      bLimInp.title = tl("單次批量精煉最大件數（超過將隨機抽樣）", "Max items per batch (random sample if exceeded)", "1回の一括精錬上限（超過時はランダム抽出）");
      bLimInp.style.cssText = "width:62px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;";
      const commitBatchLim = (normalize) => {
        const raw = Math.floor(Number(bLimInp.value));
        if (Number.isFinite(raw) && raw >= 1) {
          state.batchRefineLimit = raw;
          saveState();
          if (normalize) bLimInp.value = String(raw);
        } else if (normalize) {
          state.batchRefineLimit = 100;
          bLimInp.value = "100";
          saveState();
        }
      };
      bLimInp.oninput = () => commitBatchLim(false);
      bLimInp.onchange = () => commitBatchLim(true);
      const bGo = document.createElement("button");
      bGo.type = "button";
      bGo.className = "ro-sm-fbtn";
      bGo.style.cssText = "background:rgba(79,140,255,0.22);border-color:#69a1ff;color:#eef3ff;font-weight:700;";
      bGo.textContent = tl("⚡ 批量衝篩選結果", "⚡ Batch Refine Filtered", "⚡ 絞り込みを一括精錬");
      bGo.onclick = () => {
        if (animRunning) return;
        const tgt = Number(bSel.value) || 4;
        const unsafe = tgt > safeRef;
        const targets = cachedItems.filter((entry) => {
          const { it, meta } = entry;
          if (!matchesFilter(entry) || !meta.refinable || (it.refine ?? 0) >= tgt) return false;
          if (unsafe) {
            if (meta.equipped || it.safe) return false;
            if (Array.isArray(it.cards) && it.cards.some(Boolean)) return false;
            if (Array.isArray(it.jewels) && it.jewels.some(Boolean)) return false;
          }
          return true;
        });
        if (!targets.length) {
          lastMsgOk = false;
          lastMsg = tl("沒有符合條件的可批量精煉裝備。", "No eligible gear found for batch refine.", "一括精錬できる対象装備がありません。");
          renderAll();
          return;
        }
        const totalM = targets.length;
        const limitN = Math.max(1, Math.floor(Number(bLimInp.value) || state.batchRefineLimit || 100));
        state.batchRefineLimit = limitN;
        bLimInp.value = String(limitN);
        saveState();
        let execTargets = targets;
        if (totalM > limitN) {
          const pool = [...targets];
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          execTargets = pool.slice(0, limitN);
        }
        const warnTxt = unsafe
          ? tl("\n⚠️ 目標超過安全上限，失敗將爆裝損毀！（已自動排除穿戴中／上鎖／插卡／插寶石裝備）", "\n⚠️ Above safe limit: items may break! (Equipped, locked, carded, and jeweled gear excluded)", "\n⚠️ 安全上限超過のため破損リスクあり！（装備中・ロック・カード/宝石装着品は除外済）")
          : "";
        const autoBuyTxt = state.smithAutoBuyOre
          ? tl("\n💰 已開啟「缺礦自動用卡普拉點數補買」。", "\n💰 Auto-buy ore with Kafra points is ON.", "\n💰 不足時のカプラポイント自動購入が有効です。")
          : "";
        const confirmMsg = totalM > limitN
          ? tl(
              `目前篩選符合共 ${totalM} 件，本次將隨機抽取 ${limitN} 件批量精煉至 +${tgt}，確定要執行嗎？${warnTxt}${autoBuyTxt}`,
              `Found ${totalM} matching items. Randomly sample ${limitN} items to refine to +${tgt}?${warnTxt}${autoBuyTxt}`,
              `条件一致 ${totalM} 件中、ランダムで ${limitN} 件を抽出して +${tgt} まで一括精錬しますか？${warnTxt}${autoBuyTxt}`
            )
          : tl(
              `目前篩選符合共 ${totalM} 件，確定要批量精煉至 +${tgt} 嗎？${warnTxt}${autoBuyTxt}`,
              `Batch refine all ${totalM} matching items to +${tgt}?${warnTxt}${autoBuyTxt}`,
              `条件一致の ${totalM} 個の装備を +${tgt} まで一括精錬しますか？${warnTxt}${autoBuyTxt}`
            );
        if (!confirm(confirmMsg)) return;
        void runRefineBatchAnim(execTargets, tgt, false);
      };
      const lockBestBtn = document.createElement("button");
      lockBestBtn.type = "button";
      lockBestBtn.className = "ro-sm-fbtn";
      lockBestBtn.style.cssText = "background:rgba(255,198,107,0.16);border-color:#ffcf6e;color:#ffe39b;font-weight:700;";
      lockBestBtn.textContent = tl("🔒 各組最強自動上鎖", "🔒 Auto-Lock Best", "🔒 最強を自動ロック");
      lockBestBtn.onclick = () => {
        if (animRunning || typeof bridge.toggleSafe !== "function") return;
        const groups = new Map();
        for (const entry of cachedItems) {
          if (!matchesFilter(entry)) continue;
          const { it, meta } = entry;
          const skKey = meta.skillAffix?.skillId || (meta.skillAffix?.stat === "basic" ? "basic" : "");
          const gKey = `${it.itemId}|${meta.tier || 1}|${skKey}`;
          const prev = groups.get(gKey);
          if (!prev || meta.gs > prev.meta.gs || (meta.gs === prev.meta.gs && (meta.skillValue || 0) > (prev.meta.skillValue || 0))) {
            groups.set(gKey, entry);
          }
        }
        const toLock = [...groups.values()].filter(({ it }) => !it.safe);
        if (!toLock.length) {
          lastMsgOk = true;
          lastMsg = tl("各分組最強裝備均已上鎖或無符合項目。", "All group-best items are already locked (or none matched).", "各グループの最強装備は既にロック済みです。");
          renderAll();
          return;
        }
        if (!confirm(tl(`依「底材×階級×技能詞條」分組，共將自動上鎖 ${toLock.length} 件最強裝備，確定嗎？`, `Auto-lock ${toLock.length} best-in-group items (by Item×Tier×Skill)?`, `「素材×Tier×スキル」別に最強 ${toLock.length} 個を自動ロックしますか？`))) return;
        let locked = 0;
        for (const { it } of toLock) {
          const r = bridge.toggleSafe(it.uid);
          if (r?.ok && r.safe) locked++;
        }
        dirtyCache = true;
        lastMsgOk = true;
        lastMsg = tl(`🔒 已自動上鎖 ${locked} 件各組最強裝備！`, `🔒 Auto-locked ${locked} best items!`, `🔒 最強装備 ${locked} 個をロックしました！`);
        renderAll();
      };
      batchRow.appendChild(bLbl);
      batchRow.appendChild(bSel);
      batchRow.appendChild(bLimLbl);
      batchRow.appendChild(bLimInp);
      batchRow.appendChild(bGo);
      const mkBulkLockBtn = (toSafe, labelTxt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ro-sm-fbtn";
        btn.textContent = labelTxt;
        btn.onclick = () => {
          if (animRunning || typeof bridge.toggleSafe !== "function") return;
          const targets = cachedItems.filter((entry) => matchesFilter(entry) && Boolean(entry.it.safe) !== toSafe);
          if (!targets.length) {
            lastMsgOk = true;
            lastMsg = tl("目前篩選裝備已無需變更鎖定狀態。", "No filtered items need lock change.", "変更対象の装備がありません。");
            renderAll();
            return;
          }
          const msg = toSafe
            ? tl(`確定將目前篩選命中的 ${targets.length} 件裝備全部上鎖 🔒 嗎？`, `Lock all ${targets.length} filtered items?`, `絞り込んだ ${targets.length} 個の装備をすべてロックしますか？`)
            : tl(`確定將目前篩選命中的 ${targets.length} 件裝備全部解鎖 🔓 嗎？`, `Unlock all ${targets.length} filtered items?`, `絞り込んだ ${targets.length} 個の装備をすべて解除しますか？`);
          if (!confirm(msg)) return;
          let changed = 0;
          for (const { it } of targets) {
            const r = bridge.toggleSafe(it.uid);
            if (r?.ok) changed++;
          }
          dirtyCache = true;
          lastMsgOk = true;
          lastMsg = toSafe
            ? tl(`🔒 已全部上鎖 ${changed} 件篩選裝備！`, `🔒 Locked ${changed} items!`, `🔒 ${changed} 個をロックしました！`)
            : tl(`🔓 已全部解鎖 ${changed} 件篩選裝備！`, `🔓 Unlocked ${changed} items!`, `🔓 ${changed} 個を解除しました！`);
          renderAll();
        };
        return btn;
      };
      batchRow.appendChild(lockBestBtn);
      batchRow.appendChild(mkBulkLockBtn(true, tl("🔒 篩選全上鎖", "🔒 Lock Filtered", "🔒 全てロック")));
      batchRow.appendChild(mkBulkLockBtn(false, tl("🔓 篩選全解鎖", "🔓 Unlock Filtered", "🔓 全て解除")));
      const abLbl = document.createElement("label");
      abLbl.style.cssText = "display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:#ffe39b;cursor:pointer;margin-left:4px;";
      const abChk = document.createElement("input");
      abChk.id = "ro-sm-autobuy-ore";
      abChk.type = "checkbox";
      abChk.checked = Boolean(state.smithAutoBuyOre);
      abChk.onchange = () => {
        state.smithAutoBuyOre = abChk.checked;
        saveState();
        renderDetail();
      };
      const abSp = document.createElement("span");
      abSp.textContent = tl("缺礦自動用卡普拉點數補買", "Auto-buy ore (Kafra)", "不足時はカプラP購入");
      abLbl.appendChild(abChk);
      abLbl.appendChild(abSp);
      batchRow.appendChild(abLbl);
      fEl.appendChild(batchRow);

      if (typeof bridge.getOreShopInfo === "function" && typeof bridge.buyOre === "function") {
        const shopInfo = bridge.getOreShopInfo();
        const oreRow = document.createElement("div");
        oreRow.id = "ro-sm-ore-shop";
        oreRow.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;padding:5px 7px;background:rgba(255,255,255,0.03);border:1px solid #2a3756;border-radius:7px;font-size:11px;";
        const kBadge = document.createElement("span");
        kBadge.style.cssText = "color:#ffe39b;font-weight:700;margin-right:4px;";
        kBadge.textContent = `💰 ${tl("卡普拉點數", "Kafra", "カプラP")}: ${(shopInfo.kafra || 0).toLocaleString()}`;
        oreRow.appendChild(kBadge);
        for (const ore of (shopInfo.ores || [])) {
          const grp = document.createElement("div");
          grp.style.cssText = "display:inline-flex;align-items:center;gap:3px;background:#161f33;border:1px solid #2f3f64;border-radius:6px;padding:2px 5px;";
          const nm = document.createElement("span");
          nm.style.cssText = "color:#d5e2fa;";
          nm.textContent = `${ore.name}:${ore.count}(${ore.price})`;
          grp.appendChild(nm);
          for (const qty of [100, 1000]) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ro-sm-fbtn";
            btn.style.cssText = "padding:1px 5px;font-size:10.5px;";
            btn.textContent = `+${qty}`;
            btn.disabled = animRunning || (shopInfo.kafra || 0) < (ore.price || 0) * qty;
            btn.onclick = () => {
              if (animRunning) return;
              const r = bridge.buyOre(ore.id, qty);
              if (r?.ok) {
                dirtyCache = true;
                lastMsgOk = true;
                lastMsg = tl(`💰 已購買 ${ore.name} ×${qty}（剩餘卡普拉 ${(r.kafra || 0).toLocaleString()} 點）`, `💰 Bought ${ore.name} ×${qty} (Kafra left: ${(r.kafra || 0).toLocaleString()})`, `💰 ${ore.name} ×${qty} 購入（残り ${(r.kafra || 0).toLocaleString()} P）`);
              } else {
                lastMsgOk = false;
                lastMsg = tl("卡普拉點數不足，無法購買礦石。", "Not enough Kafra points.", "カプラポイントが不足しています。");
              }
              renderAll();
            };
            grp.appendChild(btn);
          }
          oreRow.appendChild(grp);
        }
        fEl.appendChild(oreRow);
      }
    };

    const runRefineBatchAnim = async (targets, tgt, isSingle) => {
      animRunning = true;
      skipAnim = false;
      abortAnim = false;
      const detEl = modal.querySelector("#ro-sm-detail");
      const fEl = modal.querySelector("#ro-sm-filters");
      const lEl = modal.querySelector("#ro-sm-list");
      if (fEl) fEl.style.pointerEvents = "none";
      if (lEl) lEl.style.pointerEvents = "none";
      if (detEl) {
        detEl.innerHTML = `
          <div class="ro-sm-anim-box">
            <div id="ro-sm-anim-st" style="font-size:13px;font-weight:800;color:#ffe39b;">🔨 ${tl("準備精煉...", "Refining...", "精錬開始...")}</div>
            <div class="ro-sm-anim-bar"><div class="ro-sm-anim-fill" id="ro-sm-anim-fill" style="width:0%"></div></div>
            <div class="ro-sm-anim-log" id="ro-sm-anim-log"></div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="ro-tb-btn primary" id="ro-sm-anim-skip" style="flex:1;">⏩ ${tl("跳過動畫", "Skip Anim", "スキップ")}</button>
              <button type="button" class="ro-tb-btn warn" id="ro-sm-anim-abort" style="flex:1;">⏹ ${tl("中斷", "Stop", "中断")}</button>
            </div>
          </div>
        `;
        const skB = detEl.querySelector("#ro-sm-anim-skip");
        const abB = detEl.querySelector("#ro-sm-anim-abort");
        if (skB) skB.onclick = () => {
          skipAnim = true;
          skB.disabled = true;
          if (stEl) stEl.textContent = `⚡ ${tl("正在快速結算剩餘裝備…", "Fast-finishing remaining gear...", "残りの装備を高速処理中…")}`;
        };
        if (abB) abB.onclick = () => { abortAnim = true; abB.disabled = true; };
      }
      const stEl = detEl?.querySelector("#ro-sm-anim-st");
      const fillEl = detEl?.querySelector("#ro-sm-anim-fill");
      const logEl = detEl?.querySelector("#ro-sm-anim-log");
      const appendLog = (txt, clr = "#d5e2fa") => {
        if (!logEl) return;
        const d = document.createElement("div");
        d.style.color = clr;
        d.textContent = txt;
        logEl.appendChild(d);
        while (logEl.children.length > 50) {
          logEl.removeChild(logEl.firstChild);
        }
        logEl.scrollTop = logEl.scrollHeight;
      };
      const flashDet = (ok) => {
        if (!detEl || skipAnim) return;
        detEl.classList.remove("ro-sm-flash-ok", "ro-sm-flash-fail");
        void detEl.offsetWidth;
        detEl.classList.add(ok ? "ro-sm-flash-ok" : "ro-sm-flash-fail");
      };
      let okCnt = 0, brokenCnt = 0, noOreCnt = 0, lastRf = 0, refineStepCount = 0, usedBatchCommit = false, batchSummaryShown = false;
      const noOreIds = new Set();
      try {
        for (let idx = 0; idx < targets.length; idx++) {
          if (abortAnim) break;
          const { it, meta } = targets[idx];
          let curRf = it.refine ?? 0;
          lastRf = curRf;
          if (meta.oreId && noOreIds.has(meta.oreId)) {
            noOreCnt++;
            if (!skipAnim) appendLog(`⏭️ [${idx + 1}/${targets.length}] ${meta.name} (${tl("缺礦略過", "No ore", "鉱石不足")})`, "#ffcf6e");
            continue;
          }
          let broken = false, outOfOre = false;
          while (curRf < tgt && !abortAnim) {
            if (skipAnim) {
              usedBatchCommit = true;
              if (!batchSummaryShown) {
                batchSummaryShown = true;
                if (stEl) stEl.textContent = `⚡ ${tl("正在快速結算剩餘裝備…", "Fast-finishing remaining gear...", "残りの装備を高速処理中…")}`;
              }
            } else {
              if (stEl) stEl.textContent = `🔨 ${tl("正在精煉", "Refining", "精錬中")} [${meta.name}] +${curRf} → +${curRf + 1} (${idx + 1}/${targets.length})`;
              if (fillEl) fillEl.style.width = `${Math.round(((idx + Math.min(1, curRf / tgt)) / targets.length) * 100)}%`;
            }
            const autoBuyOre = Boolean(state.smithAutoBuyOre);
            const res = bridge.refine(it.uid, { batch: skipAnim, autoBuyOre });
            refineStepCount++;
            if (res?.broken) {
              broken = true;
              if (!skipAnim) {
                flashDet(false);
                appendLog(`💥 ${res.oldName || meta.name} +${curRf + 1} ${tl("失敗爆裝", "BROKE!", "破損！")}`, "#ff8a75");
              } else if (!abortAnim && refineStepCount % 500 === 0) {
                await new Promise((r) => setTimeout(r, 0));
              }
              break;
            }
            if (!res?.ok) {
              if ((res?.reason === "no_ore" || res?.reason === "no_kafra") && meta.oreId) noOreIds.add(meta.oreId);
              outOfOre = true;
              if (!skipAnim) {
                const reasonTxt = res?.reason === "no_kafra"
                  ? tl("礦石與卡普拉點數均不足", "Out of ore & Kafra", "鉱石・カプラP不足")
                  : tl("礦石不足", "Out of ore", "鉱石不足");
                appendLog(`⚠️ ${meta.name} +${curRf} ${reasonTxt}`, "#ffcf6e");
              } else if (!abortAnim && refineStepCount % 500 === 0) {
                await new Promise((r) => setTimeout(r, 0));
              }
              break;
            }
            curRf = res.newRefine ?? (curRf + 1);
            lastRf = curRf;
            if (!skipAnim) {
              flashDet(true);
              appendLog(`✨ ${meta.name} → +${curRf}`, "#7ee2a8");
              if (!abortAnim && (curRf < tgt || idx < targets.length - 1)) {
                await new Promise((r) => setTimeout(r, 220));
              }
            } else if (!abortAnim && refineStepCount % 500 === 0) {
              await new Promise((r) => setTimeout(r, 0));
            }
          }
          if (broken) brokenCnt++;
          else if (curRf >= tgt) okCnt++;
          else if (outOfOre) noOreCnt++;
        }
      } finally {
        if (usedBatchCommit) {
          bridge.commitBatch?.(okCnt > 0);
          appendLog(`⚡ ${tl("快速結算完成：", "Fast batch summary:", "高速一括完了：")} +${tgt} (${okCnt} ✓ / ${brokenCnt} 💥 / ${noOreCnt} ⚠️)`, "#9fc4ff");
        }
        if (fillEl) fillEl.style.width = "100%";
        if (fEl) fEl.style.pointerEvents = "";
        if (lEl) lEl.style.pointerEvents = "";
        animRunning = false;
        dirtyCache = true;
      }
      if (isSingle) {
        if (abortAnim) { lastMsgOk = false; lastMsg = tl(`⏹ 已中斷，目前 +${lastRf}`, `⏹ Stopped at +${lastRf}`, `⏹ 中断 (+${lastRf})`); }
        else if (brokenCnt > 0) { lastMsgOk = false; lastMsg = tl(`💥 精煉失敗爆裝損毀！`, `💥 Item broke during refine!`, `💥 精錬失敗で破損しました！`); }
        else if (okCnt > 0) { lastMsgOk = true; lastMsg = tl(`✅ 已連衝至 +${lastRf}！`, `✅ Refined to +${lastRf}!`, `✅ +${lastRf} まで精錬完了！`); }
        else { lastMsgOk = false; lastMsg = tl(`已衝至 +${lastRf}，礦石不足或無法繼續。`, `Stopped at +${lastRf} (out of ore).`, `+${lastRf} で停止しました。`); }
      } else {
        lastMsgOk = okCnt > 0 && brokenCnt === 0 && !abortAnim;
        lastMsg = tl(
          `${abortAnim ? "⏹ 已中斷｜" : ""}批量精煉至 +${tgt}：達標 ${okCnt} 件 / 爆裝 ${brokenCnt} 件 / 缺礦略過 ${noOreCnt} 件`,
          `${abortAnim ? "⏹ Stopped | " : ""}Batch +${tgt}: ${okCnt} reached / ${brokenCnt} broke / ${noOreCnt} out of ore`,
          `${abortAnim ? "⏹ 中断 | " : ""}一括 +${tgt}：達成 ${okCnt} / 破損 ${brokenCnt} / 鉱石不足 ${noOreCnt}`
        );
      }
      renderAll();
    };

    const renderAll = () => {
      if (dirtyCache || !cachedCtx || !cachedItems) {
        cachedCtx = bridge.getContext();
        cachedItems = typeof bridge.getRefinableItems === "function"
          ? bridge.getRefinableItems()
          : (cachedCtx?.char?.inventory || []).filter((it) => bridge.isRefinable(it)).map((it) => ({ it, meta: bridge.getMeta(it) }));
        dirtyCache = false;
      }
      renderFilters();
      const ctx = cachedCtx;
      const ch = ctx?.char;
      const acc = ctx?.account;
      const listEl = modal.querySelector("#ro-sm-list");
      const detEl = modal.querySelector("#ro-sm-detail");
      if (!ch || !Array.isArray(ch.inventory)) {
        listEl.innerHTML = `<div style="color:#9aa8c7;font-size:12px;">${tl("無法讀取角色背包。", "Cannot read inventory.", "所持品を読み込めません。")}</div>`;
        detEl.innerHTML = "";
        return;
      }

      const sortFn = (a, b) => fSort === "skill"
        ? ((b.meta.skillValue || 0) - (a.meta.skillValue || 0) || (b.meta.gs - a.meta.gs))
        : (b.meta.gs - a.meta.gs);
      const equippedItems = cachedItems.filter((x) => x.meta.equipped).sort(sortFn);
      const filteredBag = cachedItems.filter((entry) => !entry.meta.equipped && matchesFilter(entry)).sort(sortFn);

      const allVisible = [...equippedItems, ...filteredBag];
      if (!selectedUid || !allVisible.some((x) => x.it.uid === selectedUid)) {
        selectedUid = allVisible[0]?.it.uid || null;
      }

      const makeItemBtn = ({ it, meta }) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ro-sm-item${it.uid === selectedUid ? " active" : ""}`;
        const tCls = meta.tier >= 4 ? "ro-sm-t4" : meta.tier === 3 ? "ro-sm-t3" : meta.tier === 2 ? "ro-sm-t2" : "ro-sm-t1";
        const jobsTxt = (!meta.allowedJobs || !meta.allowedJobs.length)
          ? tl("全職共用", "All Jobs", "全職共用")
          : meta.allowedJobs.map((j) => JOB_NAMES[j] || j).join("/");
        const cardLen = Array.isArray(it.cards) ? it.cards.length : 0;
        const cardUsed = Array.isArray(it.cards) ? it.cards.filter(Boolean).length : 0;
        const cardDots = cardLen ? ` <span style="color:#ffd97d;">${"◆".repeat(cardUsed)}${"◇".repeat(cardLen - cardUsed)}</span>` : "";
        const skLine = meta.skillAffix
          ? `<div style="font-size:11px;color:#9ed0ff;margin-top:2px;">[${JOB_NAMES[meta.skillJobGroup] || meta.skillJobGroup}] ${meta.skillAffix.label} +${Math.round((Number(meta.skillAffix.value) || 0) * 100)}%</div>`
          : "";
        btn.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <div>${it.safe ? "🔒 " : ""}<span class="ro-sm-tbadge ${tCls}">T${meta.tier}</span><b style="color:${QUAL_COLORS[Math.min(5, it.quality ?? 0)]};font-size:12.5px;">${meta.name}</b>${cardDots}</div>
            <span style="font-size:11px;color:#ffd573;">GS ${Math.round(meta.gs || 0)}</span>
          </div>
          <div style="font-size:11px;color:#a8b8da;margin-top:2px;display:flex;gap:6px;flex-wrap:wrap;">
            <span>${jobsTxt}</span>
            ${!meta.wearable ? `<span style="color:#8f96a8;">(${tl("不可穿", "Unwearable", "装備不可")})</span>` : ""}
            ${meta.equipped ? `<span style="color:#7ee2a8;font-weight:700;">[${tl("裝備中", "Equipped", "装備中")}]</span>` : ""}
          </div>
          ${skLine}
        `;
        btn.onclick = () => { selectedUid = it.uid; lastMsg = ""; renderAll(); };
        return btn;
      };

      listEl.innerHTML = "";
      if (equippedItems.length > 0) {
        const eqHd = document.createElement("div");
        eqHd.style.cssText = "font-size:11px;font-weight:800;color:#7ee2a8;padding:2px 4px;";
        eqHd.textContent = tl(`🛡️ 目前裝備中 (${equippedItems.length})`, `🛡️ Currently Equipped (${equippedItems.length})`, `🛡️ 装備中 (${equippedItems.length})`);
        listEl.appendChild(eqHd);
        for (const entry of equippedItems) listEl.appendChild(makeItemBtn(entry));
      }

      const bagHd = document.createElement("div");
      bagHd.style.cssText = "font-size:11px;font-weight:700;color:#9eb5e8;padding:4px 4px 2px;";
      bagHd.textContent = tl(`🎒 背包符合篩選 (${filteredBag.length})`, `🎒 Bag Matches (${filteredBag.length})`, `🎒 所持品一致 (${filteredBag.length})`);
      listEl.appendChild(bagHd);

      if (!filteredBag.length) {
        const emp = document.createElement("div");
        emp.style.cssText = "color:#9aa8c7;font-size:12px;padding:6px;";
        emp.textContent = tl("背包中沒有符合篩選條件的可精煉裝備。", "No matching bag gear.", "一致する所持品がありません。");
        listEl.appendChild(emp);
      } else {
        const shown = filteredBag.slice(0, pageLimit);
        for (const entry of shown) listEl.appendChild(makeItemBtn(entry));
        if (filteredBag.length > pageLimit) {
          const moreBtn = document.createElement("button");
          moreBtn.type = "button";
          moreBtn.className = "ro-sm-fbtn";
          moreBtn.style.cssText = "padding:7px;text-align:center;font-weight:700;margin-top:2px;";
          moreBtn.textContent = tl(`顯示更多（還有 ${filteredBag.length - pageLimit} 件）`, `Load More (${filteredBag.length - pageLimit} left)`, `もっと見る（残り ${filteredBag.length - pageLimit}）`);
          moreBtn.onclick = () => { pageLimit += 40; renderAll(); };
          listEl.appendChild(moreBtn);
        }
      }

      const sel = allVisible.find((x) => x.it.uid === selectedUid);
      if (!sel) {
        detEl.innerHTML = `<div style="color:#9aa8c7;font-size:12.5px;">${tl("請從左側選擇一件裝備進行精煉。", "Select an item on the left to refine.", "左側から装備を選択してください。")}</div>`;
        return;
      }
      const { it, meta } = sel;
      const rf = it.refine ?? 0;
      const isMax = rf >= ctx.maxRefine;
      const lockBlocked = fLockGuard && Boolean(it.safe) && rf >= ctx.safeRefine;
      const oreStock = Number(acc?.materials?.[meta.oreId] || 0);
      const jobsTxt = (!meta.allowedJobs || !meta.allowedJobs.length)
        ? tl("全職共用", "All Jobs", "全職共用")
        : meta.allowedJobs.map((j) => JOB_NAMES[j] || j).join(" / ");
      const statCmp = [
        (meta.statsNow.atk || meta.statsNext.atk) ? `ATK: ${meta.statsNow.atk} → <b style="color:#7ee2a8;">${meta.statsNext.atk}</b>` : "",
        (meta.statsNow.matk || meta.statsNext.matk) ? `MATK: ${meta.statsNow.matk} → <b style="color:#7ee2a8;">${meta.statsNext.matk}</b>` : "",
        (meta.statsNow.def || meta.statsNext.def) ? `DEF: ${meta.statsNow.def} → <b style="color:#7ee2a8;">${meta.statsNext.def}</b>` : "",
      ].filter(Boolean).join(" · ");
      const dangerWarn = !isMax && rf >= ctx.safeRefine
        ? `<div style="background:rgba(255,100,90,0.16);border:1px solid rgba(255,115,105,0.5);border-radius:7px;padding:6px 8px;font-size:11.5px;color:#ffb4ad;">⚠️ ${tl(`已超過安全精煉 (+${ctx.safeRefine})，失敗將損毀裝備！`, `Above safe limit (+${ctx.safeRefine}): failure destroys the item!`, `安全上限(+${ctx.safeRefine})超過：失敗すると装備が消滅します！`)}</div>`
        : "";

      const canEquipBtn = meta.equipped || meta.wearable;
      const equipBtnLabel = meta.equipped
        ? tl("👕 卸下裝備", "👕 Unequip", "👕 外す")
        : meta.wearable
          ? tl("🧥 穿戴裝備", "🧥 Equip", "🧥 装備する")
          : tl("🚫 不可穿戴", "🚫 Unwearable", "🚫 装備不可");
      const refineSection = meta.refinable
        ? `
          <div style="font-size:12px;background:rgba(255,255,255,0.05);padding:7px 9px;border-radius:8px;">
            ${isMax ? tl("已達最高精煉等級", "Max refine reached", "最大精錬値に到達") : `${tl("精煉進度", "Refine", "精錬")}: <b>+${rf} → +${rf + 1}</b> · ${tl("成功率", "Success", "成功率")}: <b style="color:#ffe39b;">${meta.rateNext}%</b> (${tl("安全上限", "Safe", "安全")} +${ctx.safeRefine})`}
            ${statCmp ? `<div style="margin-top:4px;">${statCmp}</div>` : ""}
          </div>
          ${!isMax ? `<div style="font-size:12px;color:#dce8ff;">${tl("所需礦石", "Required Ore", "必要鉱石")}: <b>${meta.oreName}</b> ×1 (${tl("庫存", "Stock", "所持")}: <b style="color:${oreStock > 0 ? "#7ee2a8" : "#ff9a92"};">${oreStock}</b>)</div>` : ""}
          ${dangerWarn}
        `
        : `<div style="font-size:12px;color:#aab7d4;background:rgba(255,255,255,0.04);padding:7px 9px;border-radius:8px;">${tl("此裝備（飾品／頭飾等）無法精煉，僅提供穿脫切換。", "This item (accessory/headgear) cannot be refined; equip/unequip only.", "この装備は精錬不可です（着脱のみ可能）。")}</div>`;

      detEl.innerHTML = `
        <div style="font-size:15px;font-weight:800;color:${QUAL_COLORS[Math.min(5, it.quality ?? 0)]};">${meta.name}</div>
        <div style="font-size:12px;color:#b8c6e6;">T${meta.tier} · ${jobsTxt}${!meta.wearable ? ` · <span style="color:#ff9a92;">${tl("目前角色不可穿", "Cannot wear", "装備不可")}</span>` : ""}</div>
        ${meta.skillAffix ? `<div style="font-size:12px;color:#9ed0ff;">[${JOB_NAMES[meta.skillJobGroup] || meta.skillJobGroup}] ${meta.skillAffix.label} +${Math.round((Number(meta.skillAffix.value) || 0) * 100)}%</div>` : ""}
        ${refineSection}
        ${(() => {
          if (!meta.refinable || isMax) return "";
          if (lockBlocked) return `<div style="font-size:12px;color:#ffd97d;background:rgba(255,198,107,0.14);border:1px solid rgba(255,198,107,0.4);border-radius:7px;padding:6px 8px;">🔒 ${tl("此裝備已上鎖保護（禁止衝 > +4）。", "Locked protection active (cannot refine > +4).", "ロック保護中（+4超の精錬はブロックされています）。")}</div>`;
          const minT = Math.max(4, rf + 1);
          if (minT > ctx.maxRefine) return "";
          if (singleTarget < minT) singleTarget = minT;
          if (singleTarget > ctx.maxRefine) singleTarget = ctx.maxRefine;
          let opts = "";
          for (let lv = minT; lv <= ctx.maxRefine; lv++) {
            opts += `<option value="${lv}"${lv === singleTarget ? " selected" : ""}>+${lv}${lv <= ctx.safeRefine ? tl(" (安全)", " (Safe)", " (安全)") : ""}</option>`;
          }
          const noOreBlocked = oreStock <= 0 && !state.smithAutoBuyOre;
          return `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <select id="ro-sm-single-lv" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:8px;padding:8px;font-size:12.5px;">${opts}</select>
            <button type="button" class="ro-tb-btn primary" id="ro-sm-single-batch" style="flex:1;padding:9px 10px;font-size:12.5px;" ${noOreBlocked ? "disabled" : ""}>${tl("⚡ 連衝至目標", "⚡ Refine to Target", "⚡ 目標まで連続精錬")}</button>
          </div>`;
        })()}
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${meta.refinable ? `<button type="button" class="ro-sm-go" id="ro-sm-go" style="flex:1;" ${(isMax || (oreStock <= 0 && !state.smithAutoBuyOre) || lockBlocked) ? "disabled" : ""}>${isMax ? tl("已滿級", "Maxed", "最大") : lockBlocked ? tl("🔒 已上鎖保護", "🔒 Locked", "🔒 保護中") : tl(`🔨 精煉到 +${rf + 1}`, `🔨 Refine to +${rf + 1}`, `🔨 +${rf + 1}へ精錬`)}</button>` : ""}
          <button type="button" class="ro-tb-btn ${meta.equipped ? "warn" : "primary"}" id="ro-sm-equip" style="flex:1;padding:10px 12px;font-size:13px;" ${canEquipBtn ? "" : "disabled"}>${equipBtnLabel}</button>
          ${typeof bridge.toggleSafe === "function" ? `<button type="button" class="ro-tb-btn ${it.safe ? "warn" : ""}" id="ro-sm-safe" style="padding:10px 12px;font-size:13px;">${it.safe ? tl("🔓 解鎖", "🔓 Unlock", "🔓 解除") : tl("🔒 上鎖", "🔒 Lock", "🔒 ロック")}</button>` : ""}
        </div>
        ${lastMsg ? `<div style="font-size:12.5px;font-weight:700;color:${lastMsgOk ? "#7ee2a8" : "#ff9a92"};">${lastMsg}</div>` : ""}
      `;

      const safeBtn = detEl.querySelector("#ro-sm-safe");
      if (safeBtn && typeof bridge.toggleSafe === "function") {
        safeBtn.onclick = () => {
          if (animRunning) return;
          const r = bridge.toggleSafe(it.uid);
          dirtyCache = true;
          if (r?.ok) {
            lastMsgOk = true;
            lastMsg = r.safe ? tl(`🔒 已上鎖：${meta.name}`, `🔒 Locked: ${meta.name}`, `🔒 ロック：${meta.name}`) : tl(`🔓 已解鎖：${meta.name}`, `🔓 Unlocked: ${meta.name}`, `🔓 解除：${meta.name}`);
          }
          renderAll();
        };
      }
      const eqBtn = detEl.querySelector("#ro-sm-equip");
      if (eqBtn && typeof bridge.toggleEquip === "function") {
        eqBtn.onclick = () => {
          const res = bridge.toggleEquip(it.uid);
          dirtyCache = true;
          if (res?.ok) {
            lastMsgOk = true;
            lastMsg = res.equipped
              ? tl(`🧥 已穿戴：${meta.name}`, `🧥 Equipped: ${meta.name}`, `🧥 装備しました：${meta.name}`)
              : tl(`👕 已卸下：${meta.name}`, `👕 Unequipped: ${meta.name}`, `👕 外しました：${meta.name}`);
          } else {
            lastMsgOk = false;
            lastMsg = tl("目前角色無法穿戴此裝備。", "Current character cannot wear this.", "現在のキャラクターは装備できません。");
          }
          renderAll();
        };
      }

      const sLvSel = detEl.querySelector("#ro-sm-single-lv");
      if (sLvSel) sLvSel.onchange = () => { singleTarget = Number(sLvSel.value) || 4; };
      const sBatchBtn = detEl.querySelector("#ro-sm-single-batch");
      if (sBatchBtn && sLvSel) {
        sBatchBtn.onclick = () => {
          const tgt = Number(sLvSel.value) || 4;
          if (tgt > ctx.safeRefine) {
            const okC = confirm(tl(
              `目標 +${tgt} 已超過安全精煉 (+${ctx.safeRefine})，失敗將連同卡片／寶石一起損毀！確定要連衝嗎？`,
              `Target +${tgt} exceeds safe limit (+${ctx.safeRefine}). Failure will destroy the item and its cards/jewels! Continue?`,
              `目標 +${tgt} は安全上限 (+${ctx.safeRefine}) を超えています。失敗するとカード・宝石ごと消滅します。続行しますか？`
            ));
            if (!okC) return;
          }
          if (animRunning) return;
          void runRefineBatchAnim([{ it, meta }], tgt, true);
        };
      }
      const goBtn = detEl.querySelector("#ro-sm-go");
      if (goBtn) {
        goBtn.onclick = () => {
          if (lockBlocked) return;
          if (it.safe && rf >= ctx.safeRefine && !confirm(tl(`⚠️ 此裝備已上鎖保護！確定要冒爆裝風險精煉至 +${rf + 1} 嗎？`, `⚠️ This item is LOCKED! Refine to +${rf + 1} at risk of breaking?`, `⚠️ ロック中の装備です！破損リスクを承知で +${rf + 1} に精錬しますか？`))) return;
          const res = bridge.refine(it.uid, { autoBuyOre: Boolean(state.smithAutoBuyOre) });
          dirtyCache = true;
          if (res?.ok) {
            lastMsgOk = true;
            lastMsg = tl(`✅ 精煉成功！${res.name}`, `✅ Success! ${res.name}`, `✅ 精錬成功！${res.name}`);
          } else if (res?.broken) {
            lastMsgOk = false;
            lastMsg = tl(`💥 精煉失敗，${res.oldName} 已損毀！`, `💥 Failed! ${res.oldName} broke.`, `💥 失敗し、${res.oldName} は破損しました。`);
          } else {
            lastMsgOk = false;
            lastMsg = res?.reason === "no_kafra"
              ? tl("礦石與卡普拉點數均不足，無法精煉。", "Not enough ore or Kafra points.", "鉱石とカプラPが不足しています。")
              : tl("礦石不足或無法精煉。", "Not enough ore or cannot refine.", "鉱石不足または精錬不可。");
          }
          renderAll();
        };
      }
    };

    renderAll();
  }

  function openEnchanterModal(ctx) {
    const core = window.__roEnchanterCore;
    if (!ctx || !core) {
      alert(tl("附魔核心尚未載入，請重新整理頁面後再試。", "Enchanter core not loaded yet. Please refresh and try again.", "エンチャント機能がまだ読み込まれていません。ページを再読み込みしてください。"));
      return;
    }

    const BASE_SLOT_COST = { 1: 150, 2: 400, 3: 800, 4: 1200 };
    const BASE_SKILL_COST = { 1: 250, 2: 600, 3: 1200, 4: 1800 };
    const MAX_ENCHANT_COUNT = 10;
    const QUALITY_NAMES = [
      tl("普通", "Common", "一般"),
      tl("優良", "Uncommon", "上質"),
      tl("稀有", "Rare", "希少"),
      tl("史詩", "Epic", "エピック"),
      tl("傳說", "Legendary", "レジェンド"),
      "Relic",
    ];
    const QUALITY_COLORS = ["#e6ecf7", "#5be37b", "#59b3ff", "#c77dff", "#ffb84d", "#ff6b6b"];

    let oldModal = document.getElementById("ro-ench-modal");
    if (oldModal) oldModal.remove();

    if (!document.getElementById("ro-ench-style")) {
      const st = document.createElement("style");
      st.id = "ro-ench-style";
      st.textContent = `
        #ro-ench-modal {
          position: fixed; inset: 0; z-index: 2147483001;
          background: rgba(8, 11, 20, 0.72); backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; font-family: "Nunito", "Segoe UI", system-ui, sans-serif;
          color: #eef3ff;
        }
        #ro-ench-box {
          width: min(820px, 100%); max-height: 90vh; display: flex; flex-direction: column;
          background: linear-gradient(180deg, #1b2234 0%, #141a29 100%);
          border: 1px solid rgba(155, 180, 240, 0.28); border-radius: 14px;
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65); overflow: hidden;
        }
        #ro-ench-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 13px 18px; background: rgba(255, 255, 255, 0.04);
          border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        }
        #ro-ench-head h3 { margin: 0; font-size: 16px; font-weight: 800; color: #ffe39b; }
        #ro-ench-kafra { font-size: 13px; color: #9fc5ff; margin-left: auto; margin-right: 14px; }
        #ro-ench-kafra b { color: #ffd970; font-size: 14px; }
        #ro-ench-close {
          background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
          color: #eef3ff; border-radius: 8px; padding: 5px 10px; cursor: pointer; font-weight: 700;
        }
        #ro-ench-body {
          display: grid; grid-template-columns: 270px 1fr; gap: 14px; padding: 16px;
          overflow: hidden; flex: 1; min-height: 360px;
        }
        @media (max-width: 680px) { #ro-ench-body { grid-template-columns: 1fr; overflow-y: auto; } }
        #ro-ench-list {
          overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
          padding-right: 4px; max-height: 62vh;
        }
        .ro-ench-item {
          text-align: left; padding: 9px 11px; border-radius: 9px; cursor: pointer;
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
          color: #eef3ff; transition: 0.12s;
        }
        .ro-ench-item:hover { background: rgba(255,255,255,0.09); }
        .ro-ench-item.active { background: rgba(255, 211, 107, 0.14); border-color: rgba(255, 211, 107, 0.55); }
        .ro-ench-item .nm { font-size: 13px; font-weight: 800; display: block; }
        .ro-ench-item .meta { font-size: 11px; color: #aab7d4; margin-top: 2px; display: flex; gap: 6px; align-items: center; }
        .ro-ench-tag {
          display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10px; font-weight: 800;
          background: rgba(91, 227, 123, 0.16); color: #7df298; border: 1px solid rgba(91, 227, 123, 0.35);
        }
        #ro-ench-detail {
          overflow-y: auto; background: rgba(0, 0, 0, 0.22); border: 1px solid rgba(255,255,255,0.08);
          border-radius: 11px; padding: 14px; display: flex; flex-direction: column; gap: 10px;
        }
        .ro-ench-row {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07); font-size: 13px;
        }
        .ro-ench-row.skill {
          background: rgba(255, 184, 77, 0.10); border-color: rgba(255, 184, 77, 0.35);
        }
        .ro-ench-row.locked { opacity: 0.6; }
        .ro-ench-btn {
          padding: 6px 11px; border-radius: 7px; border: 1px solid rgba(255, 211, 107, 0.5);
          background: rgba(255, 211, 107, 0.16); color: #ffe39b; font-size: 12px; font-weight: 800;
          cursor: pointer; white-space: nowrap;
        }
        .ro-ench-btn:hover:not(:disabled) { background: rgba(255, 211, 107, 0.28); }
        .ro-ench-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .ro-ench-btn.keep {
          border-color: rgba(159, 197, 255, 0.45); background: rgba(159, 197, 255, 0.12); color: #cde1ff;
        }
        .ro-ench-btn.apply {
          border-color: rgba(91, 227, 123, 0.6); background: rgba(91, 227, 123, 0.2); color: #9effb4;
        }
        .ro-ench-sec-hdr {
          display: flex; align-items: center; justify-content: space-between;
          font-size: 12px; font-weight: 800; color: #ffe39b; padding: 6px 8px;
          background: rgba(255, 255, 255, 0.05); border-radius: 7px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .ro-ench-sec-hdr.toggle { cursor: pointer; user-select: none; }
        .ro-ench-sec-hdr.toggle:hover { background: rgba(255, 255, 255, 0.1); }
        .ro-ench-sec-sep {
          height: 1px; background: rgba(255, 255, 255, 0.14); margin: 8px 0 4px;
        }
        #ro-ench-cmp-overlay {
          position: fixed; inset: 0; z-index: 2147483005;
          background: rgba(5, 8, 16, 0.72); backdrop-filter: blur(3px);
          display: flex; align-items: center; justify-content: center; padding: 16px;
        }
        #ro-ench-cmp {
          width: min(460px, 100%); padding: 16px; border-radius: 13px;
          background: linear-gradient(180deg, #212b45 0%, #171f33 100%);
          border: 1px solid rgba(255, 211, 107, 0.55);
          box-shadow: 0 22px 60px rgba(0, 0, 0, 0.8);
        }
        .ro-ench-cmp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0; }
        @media (max-width: 480px) { .ro-ench-cmp-grid { grid-template-columns: 1fr; } }
        .ro-ench-cmp-box {
          padding: 11px; border-radius: 9px; background: rgba(0, 0, 0, 0.32);
          border: 1px solid rgba(255, 255, 255, 0.12); font-size: 13px; min-height: 62px;
        }
        .ro-ench-cmp-box small { display: block; color: #9aa8c7; font-size: 11px; margin-bottom: 4px; }
        .ro-ench-cmp-box.rolling { cursor: pointer; border-color: rgba(255, 211, 107, 0.5); }
        @keyframes roEnchPulse {
          0% { box-shadow: 0 0 0 rgba(255, 211, 107, 0); border-color: rgba(255, 211, 107, 0.95); }
          45% { box-shadow: 0 0 18px rgba(255, 211, 107, 0.75); border-color: #ffe39b; }
          100% { box-shadow: 0 0 8px rgba(91, 227, 123, 0.35); border-color: rgba(91, 227, 123, 0.65); }
        }
        .ro-ench-cmp-box.settled {
          animation: roEnchPulse 0.65s ease-out forwards;
        }
      `;
      document.head.appendChild(st);
    }

    const modal = document.createElement("div");
    modal.id = "ro-ench-modal";
    modal.innerHTML = `
      <div id="ro-ench-box">
        <div id="ro-ench-head">
          <h3>${tl("附魔重鑄師 · 詞條重鑄", "Enchanter · Affix Reforge", "エンチャント職人 · 再鋳造")}</h3>
          <span id="ro-ench-kafra"></span>
          <button id="ro-ench-close" type="button">${tl("關閉 (ESC)", "Close (ESC)", "閉じる (ESC)")}</button>
        </div>
        <div id="ro-ench-body">
          <div id="ro-ench-list"></div>
          <div id="ro-ench-detail"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    let selectedUid = null;
    let pendingChoice = null; // { uid, idx, oldAffix, newAffix, isSkill }
    let bagCollapsed = false;
    let jobOnly = true;
    let animTimers = [];
    const clearAnimTimers = () => {
      for (const tid of animTimers) clearTimeout(tid);
      animTimers = [];
    };

    const closeModal = () => {
      clearAnimTimers();
      pendingChoice = null;
      const ov = document.getElementById("ro-ench-cmp-overlay");
      if (ov) ov.remove();
      window.removeEventListener("keydown", onKey);
      modal.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    modal.querySelector("#ro-ench-close").onclick = closeModal;
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };

    const getCnt = (item, isSkill) => Math.max(0, Number(isSkill ? item?.enchantSkillCount : item?.enchantSlotCount) || 0);
    const calcCost = (item, isSkill) => {
      const tier = Math.max(1, Math.min(4, ctx.tierOf(item) || 1));
      const base = (isSkill ? BASE_SKILL_COST[tier] : BASE_SLOT_COST[tier]) || 100;
      const cnt = getCnt(item, isSkill);
      const mult = 1 + cnt * 0.5;
      return Math.round(base * mult);
    };

    const getEligible = (acc) => {
      const equippedSet = new Set(Object.values(ctx.char?.equipped || {}).filter(Boolean));
      return (acc.inventory || [])
        .filter((it) => {
          if (!it || (it.quality ?? 0) < 4 || !Array.isArray(it.affixes)) return false;
          return it.affixes.some((a) => a && (a.stat === "skill" || a.stat === "basic"));
        })
        .sort((a, b) => {
          const ae = equippedSet.has(a.uid) ? 0 : 1;
          const be = equippedSet.has(b.uid) ? 0 : 1;
          if (ae !== be) return ae - be;
          return (ctx.tierOf(b) || 1) - (ctx.tierOf(a) || 1);
        });
    };

    const render = () => {
      const acc = ctx.getAccount();
      const kafra = Math.max(0, Math.round(acc.kafra || 0));
      modal.querySelector("#ro-ench-kafra").innerHTML = `${tl("卡普拉點數：", "Kafra Points: ", "カプラポイント: ")}<b>${kafra.toLocaleString()}</b>`;

      const list = getEligible(acc);
      const listEl = modal.querySelector("#ro-ench-list");
      const detailEl = modal.querySelector("#ro-ench-detail");
      const equippedSet = new Set(Object.values(ctx.char?.equipped || {}).filter(Boolean));

      if (!list.length) {
        listEl.innerHTML = `<div style="color:#9aa8c7;font-size:13px;padding:10px;">${tl("背包中沒有可重鑄的裝備（需為傳說以上且帶有技能／普攻詞條）。", "No eligible gear (requires Legendary+ with a skill/basic affix).", "再鋳造できる装備がありません（レジェンド以上かつスキル系OP必須）。")}</div>`;
        detailEl.innerHTML = `<div style="color:#9aa8c7;font-size:13px;">${tl("請先取得傳說（Legendary）或 Relic 裝備後再來重鑄。", "Obtain Legendary or Relic gear first to reforge.", "レジェンドまたはRelic装備を入手してからお試しください。")}</div>`;
        return;
      }

      if (!selectedUid || !list.some((it) => it.uid === selectedUid)) {
        selectedUid = list[0].uid;
      }

      const equippedItems = list.filter((it) => equippedSet.has(it.uid));
      const bagItems = list.filter((it) => !equippedSet.has(it.uid));

      const makeItemBtn = (it, isEq) => {
        const tier = ctx.tierOf(it) || 1;
        const q = Math.max(0, Math.min(5, it.quality ?? 4));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ro-ench-item" + (it.uid === selectedUid ? " active" : "");
        btn.innerHTML = `
          <span class="nm" style="color:${QUALITY_COLORS[q]}">${ctx.itemName(it)}</span>
          <span class="meta">
            <span>T${tier} · ${QUALITY_NAMES[q]}</span>
            ${isEq ? `<span class="ro-ench-tag">${tl("裝備中", "Equipped", "装備中")}</span>` : ""}
            ${(getCnt(it, false) > 0 || getCnt(it, true) > 0) ? `<span>${tl(`詞 ${getCnt(it, false)}/10 · 技 ${getCnt(it, true)}/10`, `Stat ${getCnt(it, false)}/10 · Skill ${getCnt(it, true)}/10`, `OP ${getCnt(it, false)}/10 · スキル ${getCnt(it, true)}/10`)}</span>` : ""}
          </span>
        `;
        btn.onclick = () => {
          if (pendingChoice && !confirm(tl("目前有尚未選擇的新詞條，切換裝備將保留原詞條，確定嗎？", "Discard pending new affix and keep original?", "未選択の新オプションを破棄して元の効果を維持しますか？"))) return;
          clearAnimTimers();
          pendingChoice = null;
          const ov = document.getElementById("ro-ench-cmp-overlay");
          if (ov) ov.remove();
          selectedUid = it.uid;
          render();
        };
        return btn;
      };

      listEl.innerHTML = "";
      const eqHdr = document.createElement("div");
      eqHdr.className = "ro-ench-sec-hdr";
      eqHdr.innerHTML = `<span>📌 ${tl(`目前裝備中 (${equippedItems.length})`, `Equipped (${equippedItems.length})`, `装備中 (${equippedItems.length})`)}</span>`;
      listEl.appendChild(eqHdr);
      if (equippedItems.length === 0) {
        const emp = document.createElement("div");
        emp.style.cssText = "color:#8a98b8;font-size:12px;padding:6px 8px;";
        emp.textContent = tl("目前無穿戴可重鑄裝備", "No eligible gear equipped", "装備中の対象アイテムなし");
        listEl.appendChild(emp);
      } else {
        for (const it of equippedItems) listEl.appendChild(makeItemBtn(it, true));
      }

      const sep = document.createElement("div");
      sep.className = "ro-ench-sec-sep";
      listEl.appendChild(sep);

      const bagHdr = document.createElement("div");
      bagHdr.className = "ro-ench-sec-hdr toggle";
      bagHdr.innerHTML = `<span>🎒 ${tl(`背包未裝備 (${bagItems.length})`, `In Bag (${bagItems.length})`, `バッグ内 (${bagItems.length})`)}</span><span>${bagCollapsed ? "▸" : "▾"}</span>`;
      bagHdr.onclick = () => {
        bagCollapsed = !bagCollapsed;
        render();
      };
      listEl.appendChild(bagHdr);
      if (!bagCollapsed) {
        if (bagItems.length === 0) {
          const emp = document.createElement("div");
          emp.style.cssText = "color:#8a98b8;font-size:12px;padding:6px 8px;";
          emp.textContent = tl("背包中無其他可重鑄裝備", "No other eligible gear in bag", "バッグ内に対象アイテムなし");
          listEl.appendChild(emp);
        } else {
          for (const it of bagItems) listEl.appendChild(makeItemBtn(it, false));
        }
      }

      const item = list.find((it) => it.uid === selectedUid);
      if (!item) return;

      const tier = ctx.tierOf(item) || 1;
      const rMult = ctx.refineMult(item.refine || 0);
      const skillIdx = item.affixes.findIndex((a) => a && (a.stat === "skill" || a.stat === "basic"));
      const lockedSlot = Number.isInteger(item.enchantSlot) ? item.enchantSlot : null;
      const slotCnt = getCnt(item, false);
      const skillCnt = getCnt(item, true);
      const slotCost = calcCost(item, false);
      const skillCost = calcCost(item, true);

      let html = `
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:8px;">
          <div>
            <div style="font-size:15px;font-weight:800;color:${QUALITY_COLORS[item.quality ?? 4]}">${ctx.itemName(item)}</div>
            <div style="font-size:12px;color:#9aa8c7;margin-top:2px;">
              Tier ${tier} · ${tl(`數值已洗 ${slotCnt} / ${MAX_ENCHANT_COUNT} 次 · 技能已洗 ${skillCnt} / ${MAX_ENCHANT_COUNT} 次（每次 +50%）`, `Stat ${slotCnt}/${MAX_ENCHANT_COUNT} · Skill ${skillCnt}/${MAX_ENCHANT_COUNT} (+50%/roll)`, `OP ${slotCnt}/${MAX_ENCHANT_COUNT} · スキル ${skillCnt}/${MAX_ENCHANT_COUNT}（毎回+50%）`)}
            </div>
          </div>
        </div>
        <div style="font-size:12px;color:#aab7d4;">
          ${tl(
            "規則：前 1～4 條僅可擇 <b>1 格</b> 重洗（選定後鎖定該格）；第 5 條技能／普攻詞條可獨立重洗。",
            "Rule: Pick only <b>1 slot</b> among affixes 1–4 (locked once chosen); slot 5 (skill/basic) rerolls independently.",
            "ルール：1〜4枠は<b>1枠のみ</b>選択して再鋳造可能（選択後は固定）；5枠目のスキル系は独立して再鋳造できます。"
          )}
        </div>
        <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:#ffe39b;cursor:pointer;user-select:none;">
          <input type="checkbox" id="ro-ench-jobonly" ${jobOnly ? "checked" : ""} />
          <span>${tl("僅限目前角色職業技能", "Current character job skills only", "現在の職業スキルのみ抽選")}</span>
        </label>
      `;

      item.affixes.forEach((aff, idx) => {
        const isSkill = idx === skillIdx;
        const text = core.formatAffix(aff, rMult) || `${aff.stat} +${aff.value}`;
        if (isSkill) {
          const skillMaxed = skillCnt >= MAX_ENCHANT_COUNT;
          const disabled = !!pendingChoice || skillMaxed || kafra < skillCost;
          const skillLabel = skillMaxed
            ? tl("已達上限 (10/10)", "Maxed (10/10)", "上限達成 (10/10)")
            : tl(`重洗技能 (${skillCost} 點)`, `Reroll Skill (${skillCost})`, `スキル再鋳造 (${skillCost})`);
          html += `
            <div class="ro-ench-row skill">
              <div><b>[${tl("技能", "Skill", "スキル")}]</b> ${text}</div>
              <button class="ro-ench-btn" data-act="reroll" data-idx="${idx}" ${disabled ? "disabled" : ""}>
                ${skillLabel}
              </button>
            </div>
          `;
        } else {
          const isOtherLocked = lockedSlot !== null && lockedSlot !== idx;
          const slotMaxed = slotCnt >= MAX_ENCHANT_COUNT;
          const disabled = !!pendingChoice || isOtherLocked || slotMaxed || kafra < slotCost;
          const label = isOtherLocked
            ? tl("已鎖定", "Locked", "固定中")
            : slotMaxed
              ? tl("已達上限 (10/10)", "Maxed (10/10)", "上限達成 (10/10)")
              : lockedSlot === idx
                ? tl(`重洗此格 (${slotCost} 點)`, `Reroll (${slotCost})`, `再鋳造 (${slotCost})`)
                : tl(`選定並重洗 (${slotCost} 點)`, `Select & Reroll (${slotCost})`, `選択して再鋳造 (${slotCost})`);
          html += `
            <div class="ro-ench-row ${isOtherLocked ? "locked" : ""}">
              <div><b>[${tl(`詞條 ${idx + 1}`, `Affix ${idx + 1}`, `効果 ${idx + 1}`)}]</b> ${lockedSlot === idx ? "🔧 " : ""}${text}</div>
              <button class="ro-ench-btn" data-act="reroll" data-idx="${idx}" ${disabled ? "disabled" : ""}>
                ${label}
              </button>
            </div>
          `;
        }
      });

      detailEl.innerHTML = html;
      const jobOnlyEl = detailEl.querySelector("#ro-ench-jobonly");
      if (jobOnlyEl) {
        jobOnlyEl.onchange = () => { jobOnly = jobOnlyEl.checked; };
      }

      const showComparePopup = () => {
        if (!pendingChoice || pendingChoice.uid !== item.uid) return;
        clearAnimTimers();
        const oldOv = document.getElementById("ro-ench-cmp-overlay");
        if (oldOv) oldOv.remove();

        const oldTxt = core.formatAffix(pendingChoice.oldAffix, rMult) || `${pendingChoice.oldAffix.stat} +${pendingChoice.oldAffix.value}`;
        const newTxt = core.formatAffix(pendingChoice.newAffix, rMult) || `${pendingChoice.newAffix.stat} +${pendingChoice.newAffix.value}`;

        // Generate decoy affix labels for 0.65s slot-roll animation
        const decoys = [];
        for (let k = 0; k < 6; k++) {
          try {
            const fake = pendingChoice.isSkill
              ? core.rerollSkill(item.itemId, tier, ctx.char?.job, jobOnly)
              : core.rerollSlot(item.itemId, tier, item.affixes, pendingChoice.idx);
            const ft = core.formatAffix(fake, rMult);
            if (ft) decoys.push(ft);
          } catch {}
        }
        if (decoys.length === 0) decoys.push(oldTxt, "ATK +12%", "MATK +12%", "CRIT +8%");

        const ov = document.createElement("div");
        ov.id = "ro-ench-cmp-overlay";
        ov.innerHTML = `
          <div id="ro-ench-cmp">
            <div style="font-size:14px;font-weight:800;color:#ffe39b;">${tl("請選擇要保留原本詞條或套用新詞條：", "Choose to keep original or apply new affix:", "元の効果を残すか新しい効果を適用するか選択：")}</div>
            <div class="ro-ench-cmp-grid">
              <div class="ro-ench-cmp-box">
                <small>${tl("原詞條", "Original", "元の効果")}</small>
                <div>${oldTxt}</div>
              </div>
              <div class="ro-ench-cmp-box rolling" id="ro-ench-new-box">
                <small style="color:#ffe39a;" id="ro-ench-new-lbl">${tl("抽選中…（點擊跳過）", "Rolling… (click to skip)", "抽選中…（クリックでスキップ）")}</small>
                <div id="ro-ench-new-txt" style="color:#ffe39b;font-weight:700;">${decoys[0]}</div>
              </div>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button class="ro-ench-btn keep" id="ro-ench-keep" type="button" disabled>${tl("保留原詞條", "Keep Original", "元の効果を残す")}</button>
              <button class="ro-ench-btn apply" id="ro-ench-apply" type="button" disabled>${tl("套用新詞條", "Apply New", "新しい効果を適用")}</button>
            </div>
          </div>
        `;
        modal.appendChild(ov);

        const newBox = ov.querySelector("#ro-ench-new-box");
        const newLbl = ov.querySelector("#ro-ench-new-lbl");
        const newTxtEl = ov.querySelector("#ro-ench-new-txt");
        const keepBtn = ov.querySelector("#ro-ench-keep");
        const applyBtn = ov.querySelector("#ro-ench-apply");

        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          clearAnimTimers();
          newBox.classList.remove("rolling");
          newBox.classList.add("settled");
          newLbl.style.color = "#7df298";
          newLbl.textContent = tl("新洗出詞條", "New Affix", "新しい効果");
          newTxtEl.style.color = "#b8ffcc";
          newTxtEl.textContent = newTxt;
          keepBtn.disabled = false;
          applyBtn.disabled = false;
        };

        newBox.onclick = settle;

        // Decelerating steps totaling ~650ms: 55 + 65 + 80 + 100 + 125 + 150 + 75 = 650ms
        const delays = [55, 120, 200, 300, 425, 575];
        delays.forEach((ms, i) => {
          animTimers.push(setTimeout(() => {
            if (!settled) newTxtEl.textContent = decoys[(i + 1) % decoys.length];
          }, ms));
        });
        animTimers.push(setTimeout(settle, 650));

        keepBtn.onclick = () => {
          clearAnimTimers();
          pendingChoice = null;
          ov.remove();
          render();
        };
        applyBtn.onclick = () => {
          if (!pendingChoice) return;
          clearAnimTimers();
          const curAcc = ctx.getAccount();
          const curItem = (curAcc.inventory || []).find((x) => x.uid === pendingChoice.uid);
          if (curItem && Array.isArray(curItem.affixes)) {
            curItem.affixes[pendingChoice.idx] = pendingChoice.newAffix;
            ctx.save(curAcc);
            ctx.refresh?.();
          }
          pendingChoice = null;
          ov.remove();
          render();
        };
      };

      detailEl.querySelectorAll("[data-act='reroll']").forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.idx);
          const isSkill = idx === skillIdx;
          const cost = calcCost(item, isSkill);
          const curAcc = ctx.getAccount();
          const curItem = (curAcc.inventory || []).find((x) => x.uid === item.uid);
          const curKafra = Math.max(0, Math.round(curAcc.kafra || 0));
          const curCnt = getCnt(curItem, isSkill);
          if (!curItem || curCnt >= MAX_ENCHANT_COUNT || curKafra < cost) return;
          if (cost > curKafra * 0.1) {
            const msg = tl(
              `本次重鑄需消耗 ${cost} 點卡普拉點數，已超過目前持有點數（${curKafra}）的 10%，確定要繼續嗎？`,
              `This reforge costs ${cost} Kafra Points, which exceeds 10% of your current balance (${curKafra}). Continue?`,
              `今回の再鋳造は ${cost} カプラポイントを消費し、所持数（${curKafra}）の10%を超えています。続行しますか？`
            );
            if (!confirm(msg)) return;
          }

          const newAffix = isSkill
            ? core.rerollSkill(curItem.itemId, tier, ctx.char?.job, jobOnly)
            : core.rerollSlot(curItem.itemId, tier, curItem.affixes, idx);

          curAcc.kafra -= cost;
          if (isSkill) curItem.enchantSkillCount = curCnt + 1;
          else curItem.enchantSlotCount = curCnt + 1;
          if (!isSkill && !Number.isInteger(curItem.enchantSlot)) {
            curItem.enchantSlot = idx;
          }
          ctx.save(curAcc);

          pendingChoice = {
            uid: curItem.uid,
            idx,
            isSkill,
            oldAffix: { ...curItem.affixes[idx] },
            newAffix,
          };
          render();
          showComparePopup();
        };
      });
    };

    render();
  }

  const IDB_DB_NAME = "ro-survivors.progress.v1";
  const IDB_STORE_NAME = "progress";

  function prefixOfProgressKey(key) {
    if (!key || typeof key !== "string") return null;
    const colon = key.lastIndexOf(":");
    const prefix = colon >= 0 ? key.slice(0, colon + 1) : "";
    if (prefix && (!prefix.startsWith("ro-survivors.slot.v1:") || !/^(?:guest|[^:]+:[^:]+):$/.test(prefix.slice(21)))) {
      return null;
    }
    const base = key.slice(prefix.length);
    const valid = base === "ro-survivors.mail.v1" ||
      /^ro-survivors\.(?:(?:characters|account|pets|achievements|cosmetics)\.v1|(?:run|stages-seen)\.v1\.[\w-]{1,40})$/.test(base);
    return valid ? prefix : null;
  }

  function isProgressSaveKey(key) {
    return prefixOfProgressKey(key) !== null;
  }

  function openProgressDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(IDB_DB_NAME, 1);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE_NAME)) {
          req.result.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
    });
  }

  async function readAllIdbProgress() {
    const out = {};
    try {
      const ps = gameAccountApi?.getProgressStorage?.();
      if (ps && typeof ps.keys === "function" && typeof ps.getItem === "function") {
        for (const k of ps.keys()) {
          const v = ps.getItem(k);
          if (typeof v === "string") out[k] = v;
        }
        return out;
      }
      const db = await openProgressDb();
      if (!db) return out;
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE_NAME, "readonly");
          const store = tx.objectStore(IDB_STORE_NAME);
          const keysReq = store.getAllKeys();
          const valsReq = store.getAll();
          tx.oncomplete = () => {
            const ks = keysReq.result || [];
            const vs = valsReq.result || [];
            for (let i = 0; i < ks.length; i++) {
              if (typeof ks[i] === "string" && typeof vs[i] === "string" && isProgressSaveKey(ks[i])) {
                out[ks[i]] = vs[i];
              }
            }
            resolve();
          };
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      } finally {
        db.close();
      }
    } catch {}
    return out;
  }

  async function writeIdbProgress(changes) {
    if (!changes || changes.size === 0) return;
    const ps = gameAccountApi?.getProgressStorage?.();
    if (ps && typeof ps.replace === "function") {
      await ps.replace(changes, () => true);
      return;
    }
    if (ps && ps === localStorage) {
      for (const [k, v] of changes) {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      }
      return;
    }
    const db = await openProgressDb();
    if (!db) {
      for (const [k, v] of changes) {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      }
      return;
    }
    try {
      const prefixes = new Set();
      for (const k of changes.keys()) {
        const p = prefixOfProgressKey(k);
        if (p !== null) prefixes.add(p);
      }
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, "readwrite");
        const store = tx.objectStore(IDB_STORE_NAME);
        for (const prefix of prefixes) {
          const verReq = store.get(prefix);
          verReq.onsuccess = () => {
            const nextVer = (Number(verReq.result) || 0) + 1;
            for (const [k, v] of changes) {
              if (prefixOfProgressKey(k) !== prefix) continue;
              if (v === null) store.delete(k);
              else store.put(v, k);
            }
            store.put(nextVer, prefix);
          };
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error("IndexedDB write failed"));
        tx.onabort = () => reject(tx.error || new Error("IndexedDB write aborted"));
      });
    } finally {
      db.close();
    }
  }

  async function collectGameSaves() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k === STORAGE_KEY) continue;
      if (k.startsWith("ro-survivors")) {
        data[k] = localStorage.getItem(k);
      }
    }
    const idbData = await readAllIdbProgress();
    for (const [k, v] of Object.entries(idbData)) {
      data[k] = v;
    }
    return {
      format: "ro-survivors-save-v1",
      exportedAt: new Date().toISOString(),
      origin: location.origin,
      keys: data,
    };
  }

  async function applyImportedSave(payload) {
    if (!payload || payload.format !== "ro-survivors-save-v1" || typeof payload.keys !== "object" || !payload.keys) {
      throw new Error("存檔格式不正確，請確認是否為本工具匯出的存檔。");
    }
    const entries = Object.entries(payload.keys);
    if (entries.length === 0) {
      throw new Error("存檔內容為空，無法匯入。");
    }
    const progressChanges = new Map();
    const existingIdb = await readAllIdbProgress();
    for (const k of Object.keys(existingIdb)) {
      progressChanges.set(k, null);
    }
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k !== STORAGE_KEY && k !== "ro-survivors.slot.v1:indexeddb" && k.startsWith("ro-survivors")) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) localStorage.removeItem(k);
    for (const [k, v] of entries) {
      if (!k.startsWith("ro-survivors") || k === STORAGE_KEY || typeof v !== "string") continue;
      if (isProgressSaveKey(k)) {
        progressChanges.set(k, v);
      } else {
        localStorage.setItem(k, v);
      }
    }
    if (progressChanges.size > 0) {
      await writeIdbProgress(progressChanges);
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
    const n = safeMult(val, 1);
    return `×${n.toFixed(2)} (${Math.round(n * 100)}%)`;
  }

  function mountUI() {
    if (document.getElementById("ro-tb-root")) return;

    const style = document.createElement("style");
    style.textContent = `
      body::before {
        content: "";
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: env(safe-area-inset-top, 0px);
        background: #000000;
        z-index: 99997;
        pointer-events: none;
      }
      #ro-tb-root {
        position: fixed;
        z-index: 99999;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        color: #eef3ff;
        user-select: none;
      }
      #ro-tb-root.pos-br { bottom: 12px; right: 12px; }
      #ro-tb-root.pos-tr { top: 10px; right: 12px; }
      #ro-tb-root.pos-tl { top: 10px; left: 12px; }
      #ro-tb-root.pos-bl { bottom: 12px; left: 12px; }
      #ro-tb-root.pos-tc { top: 8px; left: 50%; transform: translateX(-50%); }
      #ro-tb-hud {
        position: fixed;
        top: 120px;
        right: 8px;
        max-width: calc(100vw - 16px);
        z-index: 2;
        display: none;
        pointer-events: none;
        padding: 4px 8px;
        border-radius: 8px;
        border: 1px solid rgba(173, 200, 255, 0.35);
        background: rgba(14, 22, 42, 0.76);
        color: #eef3ff;
        font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif;
        font-size: 11px;
        line-height: 1.4;
        text-align: right;
        backdrop-filter: blur(4px);
      }
      #ro-tb-hud b {
        color: #ffd573;
      }
      #ro-tb-fab {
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
        position: relative;
      }
      #ro-tb-fab-dot {
        position: absolute;
        top: -3px;
        right: -3px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #ff3b30;
        border: 1.5px solid #fff;
        box-shadow: 0 0 6px rgba(255, 59, 48, 0.85);
        pointer-events: none;
        display: none;
      }
      #ro-tb-fab.icon-only {
        width: 34px;
        height: 34px;
        padding: 0;
        border-radius: 50%;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      }
      #ro-tb-fab.icon-only #ro-tb-badge {
        display: none;
      }
      #ro-tb-fab:hover {
        background: rgba(28, 44, 80, 0.95);
      }
      #ro-tb-badge {
        font-size: 10px;
        padding: 1px 5px;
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
      .ro-tb-tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
        margin-bottom: 10px;
      }
      .ro-tb-tab {
        padding: 7px 4px;
        border-radius: 8px;
        border: 1px solid rgba(164, 194, 255, 0.25);
        background: rgba(255, 255, 255, 0.06);
        color: #cfe0ff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
      }
      .ro-tb-tab.active {
        background: rgba(88, 146, 255, 0.32);
        border-color: rgba(132, 185, 255, 0.85);
        color: #fff;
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
      .ro-tb-chk,
      #ro-tb-panel label {
        color: #eef3ff;
      }
      .ro-tb-chk {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        font-size: 12px;
        line-height: 1.4;
        margin-bottom: 7px;
        cursor: pointer;
      }
      .ro-tb-chk:last-child {
        margin-bottom: 0;
      }
      .ro-tb-chk input {
        margin-top: 2px;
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
        <span id="ro-tb-fab-label">⚙️ 工具箱</span>
        <span id="ro-tb-badge" class="off">原版</span>
        <span id="ro-tb-fab-dot"></span>
      </button>
    `;
    document.body.appendChild(root);

    const modal = document.createElement("div");
    modal.id = "ro-tb-modal";
    modal.innerHTML = `
      <div id="ro-tb-panel">
        <div class="ro-tb-head">
          <div class="ro-tb-title">⚙️ 單機外掛工具箱 v1.45</div>
          <button class="ro-tb-close" id="ro-tb-close" type="button">✕</button>
        </div>

        <div class="ro-tb-tabs" id="ro-tb-tabs">
          <button type="button" class="ro-tb-tab active" data-tab="battle">⚡ 戰鬥</button>
          <button type="button" class="ro-tb-tab" data-tab="display">📱 顯示</button>
          <button type="button" class="ro-tb-tab" data-tab="clean">🧹 整理</button>
          <button type="button" class="ro-tb-tab" data-tab="save">💾 存檔</button>
        </div>

        <div class="ro-tb-sec" data-tab="battle">
          <h4><span>⚡ 戰鬥倍速（全地圖即時切換）</span><span id="ro-tb-speed-cur">原版</span></h4>
          <div class="ro-tb-grid" id="ro-tb-speed-grid"></div>
          <div class="ro-tb-row" style="margin-top:8px;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" id="ro-tb-guard-online-spd" />
              <span>PVP / 世界王模式自動鎖定原版速度（避免不同步或被拒絕回報）</span>
            </label>
          </div>
          <div class="ro-tb-note">選擇「原版」即恢復遊戲預設；選擇 x1～x10 後，所有地圖（含 Tier 3／無盡之塔）於戰鬥中皆即時生效。</div>
        </div>

        <div class="ro-tb-sec" data-tab="battle">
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
          <div class="ro-tb-note" style="margin-top:8px;">頭目獨立掉率（<b id="ro-tb-boss-drop-cur">跟隨上方</b>）：</div>
          <div class="ro-tb-grid" id="ro-tb-boss-drop-grid" style="margin-top:4px;"></div>
        </div>

        <div class="ro-tb-sec" data-tab="battle">
          <h4><span>🌐 線上版機制還原（單機差異補正）</span><span id="ro-tb-online-cnt">0/5</span></h4>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-skip-reveal" />
            <span><b>跳過掉落物確認視窗</b>（撿到裝備/卡片改為右上角文字提示，不暫停戰鬥）</span>
          </label>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-online-cap" />
            <span><b>全地圖掉落上限比照線上</b>（每種卡片依下方設定各自計算單場上限，Boss 裝備每隻上限 2 件）</span>
          </label>
          <div class="ro-tb-row" style="margin:2px 0 8px 20px;">
            <span>↳ 每種卡片單場上限：</span>
            <div class="ro-tb-grid" id="ro-tb-cardcap-grid"></div>
          </div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-t3-jewel" />
            <span><b>T3+ 寶石掉落比照線上</b>（T3/T4 Boss 一般 100% / Easy 33% 掉落綠色寶石）</span>
          </label>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-louyang" />
            <span><b>洛陽地圖比照線上</b>（小怪掉裝備/卡片、白素貞後 12.5%/點香 50% 出墨蛇、本機開扭蛋與製香）</span>
          </label>
          <label class="ro-tb-chk" style="padding-left:20px;font-size:11.5px;opacity:0.95;">
            <input type="checkbox" id="ro-tb-louyang-100" />
            <span>↳ <b>墨蛇出場機率 100%</b>（白素貞倒下必出墨蛇，不勾選則依原版 12.5% / 點香 50%）</span>
          </label>
          <div class="ro-tb-row" style="margin:2px 0 4px 20px;">
            <span>↳ 活動掉落倍率：</span>
            <div class="ro-tb-grid" id="ro-tb-frag-grid"></div>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;padding-left:28px;margin-bottom:8px;font-size:11.5px;opacity:0.95;">
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" id="ro-tb-frag-louyang" />
              <span id="ro-tb-frag-louyang-lbl">洛陽燈籠節寶珠</span>
            </label>
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" id="ro-tb-frag-xmas" />
              <span id="ro-tb-frag-xmas-lbl">薑餅城雪夜祭禮物</span>
            </label>
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" id="ro-tb-frag-newyear" />
              <span id="ro-tb-frag-newyear-lbl">天津跨年祭膠囊</span>
            </label>
          </div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-ms008" />
            <span><b>特殊挑戰（Ms008）過關發放獎勵</b>（直接獲得巴風特卡片 4147，上限 99 次；已領 <b id="ro-tb-ms008-cnt">0</b>/99）</span>
          </label>
          <div class="ro-tb-row" style="margin:6px 0 4px;">
            <span id="ro-tb-maya-lbl">世界王蟻后卡 (4146) 補掉機率：</span>
            <div class="ro-tb-grid" id="ro-tb-maya-grid"></div>
          </div>
          <div class="ro-tb-row" style="margin:6px 0 4px;">
            <span id="ro-tb-phreeoni-lbl">世界王皮里恩卡 (4121) 補掉機率：</span>
            <div class="ro-tb-grid" id="ro-tb-phreeoni-grid"></div>
          </div>
          <label class="ro-tb-chk" style="margin-top:6px;">
            <input type="checkbox" id="ro-tb-inf-reroll" />
            <span id="ro-tb-inf-reroll-lbl">♾️ <b>戰鬥中無限重抽</b>（整組／單張維持 999 次）</span>
          </label>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-inf-banish" />
            <span id="ro-tb-inf-banish-lbl">♾️ <b>戰鬥中無限強化放逐／放逐／專注</b>（維持 999 次）</span>
          </label>
          <div style="border-top:1px solid rgba(164,194,255,0.16);margin-top:8px;padding-top:8px;">
            <label class="ro-tb-chk">
              <input type="checkbox" id="ro-tb-cp-en" />
              <span id="ro-tb-cp-en-lbl">🎁 <b>開場強塞寶箱欄位組合</b>（進場自動注入）</span>
            </label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 6px 20px;font-size:11.5px;">
              <span id="ro-tb-cp-qual-lbl">品質：</span>
              <select id="ro-tb-cp-qual" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;">
                <option value="0">普通 (0)</option>
                <option value="1">優良 (1)</option>
                <option value="2">稀有 (2)</option>
                <option value="3">史詩 (3)</option>
                <option value="4" selected>傳說 (4)</option>
              </select>
              <span id="ro-tb-cp-stacks-lbl">層數：</span>
              <input type="number" id="ro-tb-cp-stacks" min="1" max="10" value="1" style="width:52px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;" />
            </div>
            <div style="display:grid;grid-template-columns:auto 1fr;gap:5px 8px;align-items:center;margin-left:20px;font-size:11.5px;">
              <span id="ro-tb-cp-potion-lbl">藥水：</span><select id="ro-tb-cp-potion" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
              <span id="ro-tb-cp-elixir-lbl">靈藥：</span><select id="ro-tb-cp-elixir" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
              <span id="ro-tb-cp-blessing-lbl">祝福：</span><select id="ro-tb-cp-blessing" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
              <span id="ro-tb-cp-dish-lbl">料理：</span><select id="ro-tb-cp-dish" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
              <span id="ro-tb-cp-deity-lbl">神器：</span><select id="ro-tb-cp-deity" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
            </div>
          </div>
        </div>

        <div class="ro-tb-sec" data-tab="display">
          <h4><span>📱 介面與即時屬性顯示</span></h4>
          <div class="ro-tb-row">
            <span>按鈕位置：</span>
            <div class="ro-tb-grid" id="ro-tb-pos-grid"></div>
          </div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-fab-icon-only" />
            <span><b>按鈕只顯示圖示（迷你圓鈕，不擋技能列）</b></span>
          </label>
          <div class="ro-tb-row" style="margin:0 0 8px 20px;">
            <span>圖示樣式：</span>
            <div class="ro-tb-grid" id="ro-tb-icon-grid"></div>
          </div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-show-stats" />
            <span><b>顯示戰鬥即時屬性小視窗</b>（自選最多 5 項：<b id="ro-tb-stat-cnt">4</b>/5）</span>
          </label>
          <div class="ro-tb-grid" id="ro-tb-stat-grid" style="margin:0 0 8px 20px;"></div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-bell-guide" />
            <span><b>月夜貓鐘聲引導</b>（方向箭頭、發光路線與封印小王指標）</span>
          </label>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-pickup-ring" />
            <span><b>顯示拾取範圍圈</b>（天藍圈：一般拾取範圍）</span>
          </label>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-attack-ring" />
            <span><b>顯示普攻距離圈</b>（金黃圈：普攻距離 × 近戰範圍）</span>
          </label>
        </div>

        <div class="ro-tb-sec" data-tab="clean">
          <h4><span id="ro-tb-sec-sell">🧹 一鍵賣裝（不渲染清單 DOM，避免 LAG）</span></h4>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 10px;margin-bottom:8px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-q0" checked /><span id="ro-tb-sell-q0-lbl">普通 (0)</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-q1" checked /><span id="ro-tb-sell-q1-lbl" style="color:#8fd98f;">優良 (1)</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-q2" checked /><span id="ro-tb-sell-q2-lbl" style="color:#7ab8ff;">稀有 (2)</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-q3" checked /><span id="ro-tb-sell-q3-lbl" style="color:#d49cff;">史詩 (3)</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-l1" checked /><span id="ro-tb-sell-l1-lbl" style="color:#ffcf6e;">傳說 T1</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-l2" checked /><span id="ro-tb-sell-l2-lbl" style="color:#ffcf6e;">傳說 T2</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-l3" checked /><span id="ro-tb-sell-l3-lbl" style="color:#ffcf6e;">傳說 T3</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-l4" checked /><span id="ro-tb-sell-l4-lbl" style="color:#ff9ab5;">傳說 T4</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-r3" checked /><span id="ro-tb-sell-r3-lbl" style="color:#ff8a75;">神器 T3</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="ro-tb-sell-r4" /><span id="ro-tb-sell-r4-lbl" style="color:#ff6ea0;">神器 T4</span></label>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0;">
            <span id="ro-tb-sell-slots-lbl" style="font-size:12px;font-weight:700;color:#b7c6e4;">物品種類（9 大部位）：</span>
            <button type="button" class="ro-tb-btn" id="ro-tb-sell-slots-toggle" style="padding:2px 8px;font-size:11px;">全選 / 全不選</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px 8px;margin-bottom:8px;font-size:11.5px;" id="ro-tb-sell-slots-grid">
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="weapon" checked /><span>武器</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="shield" checked /><span>盾牌</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="head_top" checked /><span>頭上</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="head_mid" checked /><span>頭中</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="head_low" checked /><span>頭下</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="armor" checked /><span>護甲</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="garment" checked /><span>披肩</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="shoes" checked /><span>鞋子</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-sell-slot" value="acc" checked /><span>飾品</span></label>
          </div>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;margin-bottom:6px;color:#ffe39b;"><input type="checkbox" id="ro-tb-sell-unrefined" checked /><span id="ro-tb-sell-unrefined-lbl">僅賣未精煉 (+0) 裝備</span></label>
          <div style="display:flex;gap:6px;margin-bottom:8px;align-items:center;">
            <select id="ro-tb-sell-kw-mode" style="background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:4px 6px;font-size:11.5px;"><option value="exclude">排除關鍵字</option><option value="only">只賣關鍵字</option></select>
            <input type="text" id="ro-tb-sell-kw" placeholder="選填：名稱 / 詞條關鍵字" style="flex:1;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:4px 8px;font-size:11.5px;" />
          </div>
          <div style="display:flex;gap:6px;margin-bottom:8px;align-items:center;font-size:11.5px;">
            <span id="ro-tb-sell-gs-lbl" style="color:#9eb5e8;white-space:nowrap;">GS 範圍：</span>
            <input type="number" id="ro-tb-sell-gs-min" min="0" placeholder="Min" style="width:74px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:4px 6px;font-size:11.5px;" />
            <span style="color:#7f93bd;">~</span>
            <input type="number" id="ro-tb-sell-gs-max" min="0" placeholder="Max" style="width:74px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:4px 6px;font-size:11.5px;" />
          </div>
          <div style="font-size:12px;font-weight:700;color:#7ee2a8;margin:4px 0;">🛡️ 保留詞條（包含任一就不賣，可複選）：</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px 8px;margin-bottom:6px;font-size:11.5px;" id="ro-tb-sell-keep-grid">
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="crit" /><span>暴擊</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="cd" /><span>冷卻</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="area" /><span>範圍</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="pierce" /><span>穿透</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="discovery" /><span>掉寶</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="spd" /><span>移速</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="str" /><span>力量</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="agi" /><span>敏捷</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="int" /><span>智力</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="dex" /><span>靈巧</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="vit" /><span>體力</span></label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="ro-tb-keep-stat" value="luk" /><span>幸運</span></label>
          </div>
          <input type="text" id="ro-tb-sell-keep-kw" placeholder="🛡️ 選填：保留技能／詞條關鍵字（如：火箭術）" style="width:100%;box-sizing:border-box;margin-bottom:8px;background:#182136;color:#eef3ff;border:1px solid #35476e;border-radius:6px;padding:4px 8px;font-size:11.5px;" />
          <div class="ro-tb-note" id="ro-tb-sell-note" style="margin:0 0 8px 0;">🛡️ 自動保護：穿戴中／上鎖／初始／有插卡片／有插寶石／保留詞條一律不賣</div>
          <button type="button" class="ro-tb-btn warn" id="ro-tb-sell-btn" style="width:100%;">💰 計算並一鍵賣裝</button>
          <div class="ro-tb-msg" id="ro-tb-sell-msg"></div>
        </div>

        <div class="ro-tb-sec" data-tab="clean">
          <h4><span id="ro-tb-sec-smith">🔨 強化版衝裝（精煉）</span></h4>
          <button type="button" class="ro-tb-btn primary" id="ro-tb-open-smith" style="width:100%;margin-bottom:8px;">🔨 開啟強化版衝裝（精煉）視窗</button>
          <label class="ro-tb-chk" style="margin:0;">
            <input type="checkbox" id="ro-tb-replace-smith" />
            <span id="ro-tb-replace-smith-lbl"><b>取代廣場鐵匠預設視窗</b>（與忽克連交談時直接開啟強化版）</span>
          </label>
        </div>

        <div class="ro-tb-sec" data-tab="clean">
          <h4><span id="ro-tb-sec-clearnew">✨ 裝備標籤清理</span></h4>
          <button type="button" class="ro-tb-btn primary" id="ro-tb-clear-new" style="width:100%;">✨ 一鍵清除所有裝備「新」標籤</button>
        </div>

        <div class="ro-tb-sec" data-tab="save">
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

        <div class="ro-tb-sec" data-tab="save">
          <h4><span>☁️ GitHub 雲端存檔（私密 Gist）</span><span id="ro-tb-cloud-badge" style="color:#9eb5e8;">未綁定</span></h4>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <input type="password" id="ro-tb-cloud-token" placeholder="貼上 GitHub Token（只需勾選 gist 權限）" style="flex:1;min-width:0;padding:6px 8px;border-radius:7px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,0,0,0.35);color:#f3efe6;font-size:11.5px;" />
            <button type="button" class="ro-tb-btn primary" id="ro-tb-cloud-save-tok" style="padding:6px 10px;">綁定</button>
            <button type="button" class="ro-tb-btn warn" id="ro-tb-cloud-clear" style="padding:6px 10px;">清除</button>
          </div>
          <div class="ro-tb-grid" style="margin-bottom:8px;">
            <button type="button" class="ro-tb-btn primary" id="ro-tb-cloud-push">☁️ 立即備份到雲端</button>
            <button type="button" class="ro-tb-btn" id="ro-tb-cloud-pull">⬇️ 從雲端還原</button>
          </div>
          <label class="ro-tb-chk">
            <input type="checkbox" id="ro-tb-cloud-auto" />
            <span><b>自動雲端同步</b>（存檔變動後 3 秒自動備份到您的私密 Gist）</span>
          </label>
          <div class="ro-tb-msg" id="ro-tb-cloud-msg" style="color:#cfe0ff;"></div>
        </div>

        <div class="ro-tb-sec" data-tab="save">
          <h4><span>📜 版本更新內容</span><span id="ro-tb-news-ver" style="color:#ffe39a;">v1.23</span></h4>
          <div class="ro-tb-grid" id="ro-tb-news-tabs" style="margin-bottom:8px;"></div>
          <div id="ro-tb-news-body" style="background:rgba(12,15,24,0.72);color:#f3efe6;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:8px 10px;font-size:11.5px;line-height:1.55;max-height:170px;overflow-y:auto;"></div>
        </div>

        <div class="ro-tb-row" data-tab="save" style="margin-bottom:0;">
          <button type="button" class="ro-tb-btn warn" id="ro-tb-reset">全部重設為原版設定</button>
          <button type="button" class="ro-tb-btn active" id="ro-tb-close-bottom">關閉工具箱</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const TOOLBOX_CHANGELOG = [
      {
        ver: "v1.45",
        date: "2027-01-01",
        items: [
          ["新增", "活動掉落倍率支援「天津跨年祭膠囊（許願／新年／封印膠囊）」，可獨立勾選套用倍率（原版 / x2 / x4 / x6 / x8 / x10 / x100）。", "Added 'Amatsu New Year Capsules' checkbox to Event Drop Multiplier for Wish/New Year/Sealed Capsules.", "イベントドロップ倍率に「アマツ年越しカプセル」チェックボックスを追加しました。"],
        ],
      },
      {
        ver: "v1.44",
        date: "2026-12-23",
        items: [
          ["新增", "線上版機制還原新增「世界王蟻后卡 (4146) 補掉機率」（原版 / 25% / 50% / 100%），打贏蟻后且原版未抽中時自動補發寫入帳號卡片庫。", "Added 'World Boss Maya Card (4146) Boost' (Default / 25% / 50% / 100%) to grant Maya Card on Ant Nest victory if not rolled natively.", "ワールドボス「マヤーカード (4146)」追加ドロップ率（通常 / 25% / 50% / 100%）を追加し、勝利時に未獲得なら自動付与するようにしました。"],
        ],
      },
      {
        ver: "v1.43",
        date: "2026-12-22",
        items: [
          ["修正", "適配 2.5.0 IndexedDB 本機存檔遷移：本機匯出／匯入、存檔碼、GitHub Gist 雲端同步與 `readAccount`/`writeAccount`（雪夜祭禮物倍率等）皆已完整讀寫 IndexedDB 進度，iOS 備份不再漏掉遊戲存檔。", "Adapted PLG-SAVE (local export/import, save codes, GitHub Gist sync) and readAccount/writeAccount to 2.5.0 IndexedDB storage so iOS/browser progress is fully backed up and restored.", "2.5.0のIndexedDB保存移行に対応し、エクスポート／インポート・クラウド同期およびアカウント読み書きがIndexedDBの進行データを完全に扱うように修正しました。"],
        ],
      },
      {
        ver: "v1.42",
        date: "2026-12-19",
        items: [
          ["新增", "節慶活動掉落倍率整合「洛陽燈籠節寶珠」與「薑餅城雪夜祭禮物（聖誕禮物／暴風騎士禮物／卡崙之牙）」為統一倍率（原版 / x2 / x4 / x6 / x8 / x10 / x100），並改由勾選指定套用活動。", "Unified festival drop multiplier (Default / x2 / x4 / x6 / x8 / x10 / x100) with checkboxes for both Luoyang Lantern Balls and Lutie Snow Festival Gifts.", "イベントドロップ倍率を共通化（通常 / x2 / x4 / x6 / x8 / x10 / x100）し、洛陽ランタン宝珠とルティエ雪夜祭ギフトを個別にチェック選択できるようにしました。"],
        ],
      },
      {
        ver: "v1.41",
        date: "2026-12-18",
        items: [
          ["新增", "強化版衝裝視窗新增「缺礦自動用卡普拉點數補買」開關（預設關閉，單衝／連衝／極速批量皆適用）與視窗內 4 種礦石 `+100`／`+1000` 快捷大量購礦列。", "Added an 'Auto-buy ore (Kafra)' toggle (default OFF, works in single/batch/fast-skip refine) and an in-modal +100/+1000 quick bulk ore shop bar in Enhanced Smith.", "強化精錬に「不足時カプラP自動購入」トグル（既定OFF・単発/連続/高速一括対応）と、4種鉱石の +100/+1000 クイック購入バーを追加しました。"],
        ],
      },
      {
        ver: "v1.40",
        date: "2026-12-18",
        items: [
          ["修正", "修正批量精煉「跳過動畫」期間仍反覆重讀 localStorage（`st`/`Pt`）導致卡頓與存檔遺失的問題，改為批次記憶體快取（`__batch`＋`invMap`）並以 `try/finally` 確保 `commitBatch` 必定寫回存檔。", "Fixed 'Skip Anim' batch refine re-parsing localStorage on every step (which caused lag and lost saves) by caching the session in memory (__batch + invMap) with try/finally commitBatch.", "一括精錬「スキップ」中に毎回localStorageを再読込していた問題（遅延・保存漏れ）を修正し、メモリキャッシュ（__batch + invMap）とtry/finallyによる確実な一括保存に対応しました。"],
        ],
      },
      {
        ver: "v1.39",
        date: "2026-12-18",
        items: [
          ["效能", "強化版衝裝「跳過動畫」改為純記憶體極速計算＋結束時統一存檔刷新（`commitBatch`），並跳過迴圈內逐行 DOM 排版，100 件批量精煉按下跳過後可於 0.5 秒內秒算完成。", "Optimized 'Skip Anim' in Enhanced Smith to run in-memory with a single deferred commitBatch save/refresh and zero per-step DOM reflows, finishing 100-item batches in under 0.5s.", "強化精錬の「スキップ」をメモリ内高速処理＋終了時の一括保存（commitBatch）とDOM再描画スキップに最適化し、100件の一括精錬を0.5秒以内で完了できるようにしました。"],
        ],
      },
      {
        ver: "v1.38",
        date: "2026-12-18",
        items: [
          ["強化", "衝裝視窗「批量精煉」新增自訂件數上限輸入框（預設 100 件），符合裝備超過上限時改用隨機抽樣執行，並限制即時戰報最多 50 筆與跳過動畫時每 20 次讓出畫面，避免大量精煉卡頓。", "Added a customizable batch refine cap (default 100) with Fisher-Yates random sampling when exceeded, capped live log DOM to 50 lines, and yielded every 20 refines when skipping animation.", "一括精錬に上限設定（既定100件・超過時はランダム抽出）を追加し、ログ上限50件およびアニメスキップ時の20回ごとのイベントループ解放でフリーズを防止しました。"],
        ],
      },
      {
        ver: "v1.37",
        date: "2026-12-17",
        items: [
          ["新增", "衝裝視窗升級「多詞條複合複選（主素質／副詞條／指定技能）」與 AND／OR 邏輯切換，並新增一鍵「篩選全上鎖／全解鎖」及「禁止已上鎖裝備衝 > +4」防衝爆保護。", "Upgraded Enhanced Smith with multi-affix AND/OR filtering (main stats, sub-stats, specific skills), bulk Lock/Unlock Filtered, and locked-item >+4 protection.", "強化精錬に複数特性のAND/OR複合絞り込み（主ステ・特性・スキル枠）、一括ロック／解除、ロック済み装備の+4超精錬ブロックを追加しました。"],
          ["新增", "一鍵賣裝新增「🛡️ 保留詞條（包含任一就不賣）」白名單複選與保留關鍵字保護，避免誤賣極品詞條裝備。", "Added an affix/keyword whitelist protection to Batch Sell so gear matching any protected stat or skill is never sold.", "一括売却に「保護特性・キーワード」ホワイトリストを追加し、指定特性を含む装備が誤売却されないようにしました。"],
        ],
      },
      {
        ver: "v1.36",
        date: "2026-12-17",
        items: [
          ["新增", "衝裝視窗與一鍵賣裝皆支援「9 大裝備部位（含頭上/頭中/頭下）可複選」，衝裝視窗新增關鍵字搜尋、副詞條快篩、排序切換、單件上鎖與「各組最強自動上鎖 🔒」。", "Added 9-slot multi-select (incl. Head Top/Mid/Low) to Enhanced Smith & Batch Sell, plus keyword search, sub-stat filters, sort toggle, item lock, and Auto-Lock Best.", "強化精錬と一括売却に9部位複数選択（頭上・中・下含む）を追加し、キーワード検索・特性絞り込み・並び替え・ロック・最強自動ロックに対応しました。"],
          ["強化", "一鍵賣裝新增「僅賣未精煉 (+0)」預設保護與關鍵字篩選／排除；單件連衝與批量精煉新增逐次敲擊動畫、閃光回饋、即時戰報與跳過／中斷控制。", "Added +0 unrefined-only protection and keyword filter to Batch Sell, plus step-by-step refine animations with flash feedback, live log, and Skip/Stop controls.", "一括売却に未精錬(+0)限定保護とキーワード条件を追加し、連続・一括精錬にアニメーション、発光演出、リアルタイムログ、スキップ／中断操作を追加しました。"],
        ],
      },
      {
        ver: "v1.35",
        date: "2026-12-16",
        items: [
          ["修正", "修復強化版衝裝視窗打開時因資料尚未載入導致裝備清單空白，以及批量精煉按鈕無法讀取篩選條件的問題。", "Fixed Enhanced Smith modal showing an empty item list on open and batch refine failing to read current filters.", "強化精錬ウィンドウを開いた際に装備一覧が空になる不具合と、一括精錬が絞り込み条件を参照できない不具合を修正しました。"],
        ],
      },
      {
        ver: "v1.34",
        date: "2026-12-16",
        items: [
          ["新增", "強化版衝裝視窗新增「單件連衝至 +4～+10」與「多件批量衝篩選結果」，超過 +4 會提示爆裝風險且批量模式自動排除穿戴中／上鎖／插卡裝。", "Added single-item continuous refine (+4 to +10) and batch refine for filtered items in Enhanced Smith (auto-protects equipped/locked/carded/jeweled gear above +4).", "強化精錬に単品の連続精錬（+4〜+10）と絞り込み結果の一括精錬を追加しました（+4超は破損確認あり、装備中・ロック・装着品は自動保護）。"],
        ],
      },
      {
        ver: "v1.33",
        date: "2026-12-16",
        items: [
          ["修正", "適配主程式 2.0.0 雙參數推進機制，修復工具箱戰鬥倍速（x2～x10）與開窗暫停無效的問題。", "Fixed toolbox battle speed (x2–x10) and pause not taking effect under the 2.0.0 engine.", "2.0.0の進行仕様に合わせて修正し、倍速（x2〜x10）とポーズが正しく効くようにしました。"],
          ["新增", "戰鬥倍速新增「PVP / 世界王模式自動鎖定原版速度」保護開關（預設開啟），避免不同步或被伺服器拒絕回報。", "Added a PVP / World Boss vanilla-speed lock toggle (enabled by default) to prevent desync or server rejection.", "PVP・ワールドボス時は自動で通常速度に固定する保護設定（初期オン）を追加しました。"],
          ["調整", "強化版衝裝視窗將「神器」細分為「神器T3」與「神器T4」，並更新 T3+ 寶石掉落說明文案。", "Split Relic filter into Relic T3 and Relic T4 in the Enhanced Smith window, and updated T3+ jewel drop wording.", "強化精錬の「神器」フィルターを「神器T3」「神器T4」に分割し、T3+宝石の表記を更新しました。"],
        ],
      },
      {
        ver: "v1.32",
        date: "2026-12-13",
        items: [
          ["修正", "修復更新後點擊廣場「附魔重鑄師」跳出「附魔核心尚未載入」的問題，並補上 T4 裝備重鑄費用（數值 1200 / 技能 1800）。", "Fixed the Enchanter NPC showing a core-not-loaded alert after the 1.7.0 update, and added Tier 4 reroll base costs (1200 stat / 1800 skill).", "1.7.0更新後にエンチャントNPCが開けなくなる不具合を修正し、Tier 4 の再付与費用（ステ 1200 / スキル 1800）を追加しました。"],
          ["新增", "強化版衝裝視窗新增「傳說 T4」篩選與徽章，二轉技能詞條可正確歸類至對應職系，精煉失敗也會同步清空卡片。", "Added Legendary T4 filter and badge to the Enhanced Smith window, mapped 2nd-job skill affixes to their base jobs, and cleared cards on failed refines to match vanilla.", "強化精錬ウィンドウに「伝説 T4」フィルターとバッジを追加し、二次職スキル特性の職系分類と精錬失敗時のカード消去に対応しました。"],
          ["修正", "一鍵賣裝新增「傳說 T4」與「神器 T4」（預設不勾選），並修正勾選「神器 T3」會誤賣其他階級神器的問題。", "Added Legendary T4 and Relic T4 options to Batch Sell (unchecked by default) and fixed Relic T3 mistakenly matching other relic tiers.", "一括売却に「伝説 T4」「神器 T4」（初期オフ）を追加し、「神器 T3」選択時に他Tierの神器が誤売却される不具合を修正しました。"],
        ],
      },
      {
        ver: "v1.31",
        date: "2026-12-13",
        items: [
          ["修正", "修正同步上游 1.7.0 後掉率顯示 NaN，並解決因此導致工具箱第二次打不開與戰鬥暫停卡死的問題。", "Fixed NaN drop rate display after upstream 1.7.0 sync, which also caused the Toolbox to fail reopening and freeze battle.", "1.7.0同期後のドロップ率NaN表示と、それに伴うツール箱が2回目以降開けない・戦闘停止の不具合を修正。"],
          ["修正", "還原 iOS 主畫面純黑狀態列設定並注入頂部純黑安全區遮罩，消除直立上方霧化（請刪除舊主畫面捷徑後重新加入一次）。", "Restored solid black iOS status bar settings and injected top safe-area mask to prevent portrait top blur (re-add Home Screen shortcut).", "iOSホーム画面起動時の純黒ステータスバー設定を復元し、上部ぼかしを防止しました。"],
        ],
      },
      {
        ver: "v1.30",
        date: "2026-12-12",
        items: [
          ["修正", "優化 GitHub 雲端自動同步機制：改為直接更新既有 Gist（請求減半）、排除掛機設定觸發、加入 60 秒最小間隔冷卻與 403/429 限流自動暫停 15 分鐘。", "Optimized GitHub Gist auto-sync: direct PATCH when gistId exists (halves API calls), ignores autoplay config writes, adds 60s cooldown and 15m backoff on 403/429 rate limits.", "GitHubクラウド自動同期を最適化：既存Gistへの直接更新でAPI消費を半減し、60秒クールダウンおよび403/429時の15分自動待機を追加しました。"],
        ],
      },
      {
        ver: "v1.29",
        date: "2026-12-11",
        items: [
          ["新增", "強化版衝裝視窗整合「🧥 穿戴／👕 卸下」功能，並加入飾品／頭飾部位與「只看可精煉」篩選，穿裝與精煉可於同一視窗完成。", "Integrated Equip/Unequip into Enhanced Refine window along with Accessory/Headgear slot and 'Refinable only' filters.", "強化版精錬ウィンドウに着脱機能と装飾品フィルター・「精錬可能のみ」を追加し、1画面で完結できるようにしました。"],
        ],
      },
      {
        ver: "v1.28",
        date: "2026-12-11",
        items: [
          ["優化", "強化版衝裝視窗改為快取裝備資訊與每批 40 件分批顯示，大幅改善背包裝備過多時的篩選與點擊卡頓。", "Cached Enhanced Refine gear metadata and paginated bag items (40/page) to eliminate lag with large inventories.", "強化版精錬の装備情報をキャッシュし40件ずつ分割表示することで大量所持時のラグを解消しました。"],
          ["新增", "衝裝視窗清單最上方固定顯示「🛡️ 目前裝備中」的可精煉裝備（不受篩選條件影響）。", "Pinned currently equipped refinable gear at the top of the Enhanced Refine list regardless of filters.", "「🛡️ 装備中」の精錬可能装備をフィルターに関係なくリスト最上部に固定表示するようにしました。"],
        ],
      },
      {
        ver: "v1.27",
        date: "2026-12-10",
        items: [
          ["新增", "新增「🔨 強化版衝裝（精煉）視窗」（支援品質／技能歸屬／數值前綴／部位／只看目前角色可穿 5 項篩選），並可選擇取代廣場鐵匠預設視窗。", "Added Enhanced Refine window with 5 filters (Quality, Skill Job, Primary Stat, Slot, Wearable Only) and optional plaza smith replacement.", "強化版精錬ウィンドウ（品質・スキル職業・主ステ・部位・装備可能フィルター対応）を追加し、広場の精錬NPC置換オプションも追加しました。"],
        ],
      },
      {
        ver: "v1.26",
        date: "2026-12-10",
        items: [
          ["改善", "工具箱改為「戰鬥／顯示／整理／存檔」4 分頁排版，大幅縮短視窗長度，手機單手更好操作。", "Reorganized Toolbox into 4 compact tabs (Battle / Display / Clean / Save) for easier mobile navigation.", "ツール箱を「戦闘・表示・整理・保存」の4タブ構成に整理し、画面をコンパクトにしました。"],
          ["強化", "一鍵賣裝擴充為 8 種品質／階級勾選（普通／優良／稀有／史詩／傳說T1～T3／神器T3），有插卡片、插寶石、穿戴中、上鎖與初始裝備一律強制跳過保護。", "Expanded Batch Sell to 8 quality/tier options (Common–Epic + Legendary T1–T3 + Relic T3) with strict protection for carded, jeweled, equipped, locked, and starter gear.", "一括売却を8種類の品質・Tier選択に拡張し、カード/宝石装着品・装備中・ロック・初期装備を完全保護するようにしました。"],
        ],
      },
      {
        ver: "v1.25",
        date: "2026-12-09",
        items: [
          ["新增", "新增「🧹 一鍵清理／販賣低階裝備」功能（支援普通／優良／稀有／史詩 4 種品質勾選），不載入裝備列表畫面直接計算賣價與販賣，解決裝備過多打開商人介面嚴重卡頓的問題，並自動排除穿戴中、上鎖、初始與鑲嵌寶石裝備且退回已插卡片。", "Added Batch Sell Low-Tier Gear (Common/Uncommon/Rare/Epic checkboxes) without rendering heavy shop DOM lists, safely skipping equipped, locked, starter, and jeweled gear while returning socketed cards.", "「低レア装備一括売却」（一般/高級/レア/エピック選択可）を追加。重い商店リストを描画せず即座に計算・売却し、装備中・保護・初期・宝石装着装備を除外してカードも返却します。"],
        ],
      },
      {
        ver: "v1.24",
        date: "2026-12-09",
        items: [
          ["調整", "調高附魔重鑄師基礎卡普拉點數消耗，改為每次遞增 50%（上不封頂），數值詞條與技能詞條各自獨立計算次數且上限各為 10 次。", "Increased Enchanter base Kafra Point costs with uncapped +50% scaling per roll; stat and skill affixes now track separate 10-roll caps.", "エンチャント職人の基本カプラ消費を引き上げ、毎回+50%増加（上限なし）かつOP枠・スキル枠を独立で各10回上限に変更。"],
          ["新增", "附魔重鑄花費超過目前持有點數的 10% 時，會先跳出確認警告視窗，避免誤按消耗過多點數。", "Added a confirmation warning before reforging when the cost exceeds 10% of your current Kafra Points.", "消費ポイントが所持数の10%を超える場合、実行前に確認アラートを表示するようにしました。"],
        ],
      },
      {
        ver: "v1.23",
        date: "2026-12-09",
        items: [
          ["修正", "iOS 主畫面模式改為實心純黑狀態列並移除衝突的全螢幕覆蓋設定，同時加入螢幕旋轉後自動校正尺寸與捲動位置，徹底消除頂部霧化與橫轉直點擊偏移（請刪除舊主畫面捷徑並重新加入一次）。", "Switched iOS Home Screen mode to solid black status bar, removed conflicting cover-fit, and added orientation resize/scroll correction to eliminate top blur and touch offset (re-add Home Screen shortcut after updating).", "iOSホーム画面起動時のステータスバーを純黒のソリッド表示に変更し、回転後のリサイズ補正を追加して上部ぼかしとタップ座標ズレを解消しました（更新後にショートカットを再追加してください）。"],
        ],
      },
      {
        ver: "v1.22",
        date: "2026-12-09",
        items: [
          ["修正", "將 iOS 主畫面狀態列樣式還原為原版全螢幕模式，修正手機橫向轉回直向後點擊座標偏移的問題（更新後若曾重加捷徑，請刪除並重新加入主畫面即可恢復正常）。", "Restored the original iOS Home Screen status bar mode to fix touch coordinate offset after rotating from landscape back to portrait.", "iOSホーム画面起動時のステータスバー設定を元の全画面モードに戻し、横画面から縦画面へ戻した際のタップ座標ズレを修正しました。"],
        ],
      },
      {
        ver: "v1.21",
        date: "2026-12-09",
        items: [
          ["修正", "修正附魔重鑄師「目前裝備中」清單總是顯示 0 件的問題，現在會正確列出身上穿戴的可重鑄裝備。", "Fixed the Enchanter's 'Equipped' list always showing 0 items so worn eligible gear displays properly.", "エンチャント職人の「装備中」一覧が常に0件になっていた不具合を修正し、装備中の対象アイテムが正しく表示されるようになりました。"],
          ["新增", "附魔重鑄師新增「僅限目前角色職業技能」勾選開關（預設開啟），重洗共用防具／飾品的技能詞條時不再洗到其他職業技能。", "Added 'Current character job skills only' toggle (enabled by default) in the Enchanter so shared gear won't roll skills from other jobs.", "エンチャント職人に「現在の職業スキルのみ抽選」オプション（初期値ON）を追加し、共用防具でも他職スキルが抽選されないように改善。"],
          ["修正", "修正「顯示普攻距離圈」未顯示的問題，並讓戰鬥小視窗的「貫穿」同步顯示實際普攻貫穿率（含持弓加成與技能卡加成）。", "Fixed the Basic Attack Range Ring not appearing, and synced the HUD Pierce stat with real basic-attack pierce chance.", "「通常攻撃範囲リング」が表示されない不具合を修正し、戦闘HUDの「貫通」に実際の通常攻撃貫通率（弓ボーナスやカード効果含む）を反映しました。"],
        ],
      },
      {
        ver: "v1.20",
        date: "2026-12-09",
        items: [
          ["改善", "附魔重鑄師介面升級：左側裝備清單區分為「目前裝備中」與可展開收合的「背包未裝備」，更快找到身上穿戴的裝備。", "Upgraded Enchanter UI: separated the gear list into 'Equipped' and a collapsible 'In Bag' section for quicker access.", "エンチャント職人のUIを改善：左側の装備一覧を「装備中」と折りたたみ可能な「バッグ内」に分割し、装備を見つけやすくしました。"],
          ["新增", "重洗結果改為置中浮動確認視窗並加入約 0.65 秒拉霸抽選動畫與金色發光特效（點擊詞條框可快速跳過動畫），免捲動即可直接選擇保留或套用。", "Reforge results now appear in a centered popup with a ~0.65s slot-roll animation and golden glow (tap the result box to skip), letting you choose Keep or Apply without scrolling.", "再鋳造の結果を中央のポップアップ表示に変更し、約0.65秒のスロット抽選演出と金色の発光エフェクトを追加（枠をタップでスキップ可能）。スクロール不要で保存・適用を選択できます。"],
          ["修正", "修正 iOS 加入主畫面直立模式下頂部狀態列出現半透明霧化的問題（更新後請刪除舊的主畫面捷徑並重新加入一次即可生效）。", "Fixed translucent blur at the top status bar in iOS Home Screen portrait mode (delete and re-add the Home Screen shortcut after updating).", "iOSのホーム画面追加（縦画面）で上部ステータスバーが半透明にぼやける問題を修正（更新後に一度ショートカットを削除して再追加してください）。"],
        ],
      },
      {
        ver: "v1.19",
        date: "2026-12-09",
        items: [
          ["新增", "普隆德拉廣場新增「附魔重鑄師」NPC：消耗卡普拉點數即可重鑄傳說以上含技能詞條裝備的屬性或技能詞條，支援二選一保留防洗爛，並支援繁中／English／日本語三語系介面。", "Added Enchanter NPC in Prontera Plaza: spend Kafra Points to reforge affixes or skill effects on Legendary+ gear with keep-or-apply protection and trilingual UI.", "プロンテラ広場に「エンチャント職人」NPCを追加：カプラポイントでレジェンド以上の装備効果・スキル効果を再鋳造でき、結果の選択保存と3言語表示に対応。"],
          ["新增", "工具箱按鈕新增「未讀更新紅點提示」：有新版本更新時右上角會亮起紅點，點開工具箱後自動消除。", "Added unread update red dot on the Toolbox button; clears automatically once opened.", "ツール箱ボタンに新着更新の赤い通知ドットを追加（開くと自動で消えます）。"],
        ],
      },
      {
        ver: "v1.18",
        date: "2026-12-08",
        items: [
          ["調整", "「全地圖掉落上限比照線上」改為依每種卡片各自計算單場掉落上限（不再讓前面小怪吃光後面怪物或頭目的掉卡名額）。", "Online Drop Caps now tracks the per-run limit separately for each card type, so early mobs won't block later bosses from dropping cards.", "「オンライン基準のドロップ上限」をカード種類別の個別カウントに変更し、序盤の雑魚でボスのカード枠が埋まらないように改善。"],
          ["新增", "新增「每種卡片單場上限」自訂選項（預設 2 張，可自由設定 1～9 張）。", "Added customizable per-card-type drop limit per run (default 2, configurable 1–9).", "1戦あたりのカード種類別ドロップ上限を1〜9枚で設定できる機能を追加（初期値2枚）。"],
        ],
      },
      {
        ver: "v1.17",
        date: "2026-12-07",
        items: [
          ["新增", "「無盡之塔（Endless Tower）」單機化：離線免登入即可挑戰無盡之塔（需二轉並擊敗至少 1 隻 MVP），自動儲存最高樓層、無盡天賦點數與塔內技能組。", "Offline Endless Tower: enter without server login (requires 2nd job & 1+ MVP), saving best floor, tower points/upgrades, and skill loadouts locally.", "エンドレス・タワーのオフライン対応：ログイン不要で挑戦可能（2次職＆MVP1体以上撃破が必要）。最高階層・タワーポイント強化・スキル構成をローカル保存。"],
        ],
      },
      {
        ver: "v1.16",
        date: "2026-12-07",
        items: [
          ["新增", "「預設組合（Presets）」全面單機化：儲存、命名、切換與刪除配裝直接保存於本機（並隨 .json 與 GitHub 雲端同步）。", "Offline Build Presets: save, rename, switch, and delete gear presets locally (synced with .json & GitHub cloud saves).", "ビルドプリセットのオフライン対応：装備構成の保存・名前変更・切替・削除をローカル保存に対応（.json・GitHub同期対応）。"],
          ["新增", "更新日誌標籤與所有版本內容支援「繁中 / English / 日本語」三語系同步切換。", "Full trilingual (zh-TW / English / Japanese) support for all changelog entries and badges.", "更新履歴のタグと全バージョン内容を繁中・英語・日本語の3言語切り替えに対応。"],
        ],
      },
      {
        ver: "v1.15",
        date: "2026-12-06",
        items: [
          ["調整", "戰鬥小視窗第一個技能統一顯示「普攻」，目標／數量縮短為「目2 量3」緊湊格式，避免手機直立畫面過長。", "HUD first skill always shows 'Basic' with compact 'T2 Q3' format to fit portrait mobile screens.", "戦闘HUDの先頭スキルを「通常」で統一し、目標・数を「目2 数3」に短縮して縦画面でも見やすく調整。"],
          ["新增", "新增「✨ 一鍵清除所有裝備「新」標籤」按鈕，可一次清除倉庫所有新掉落裝備的「新」標記。", "Added 'Clear All New Gear Tags' button to mark all newly dropped gear as seen at once.", "「装備の「新」マークを一括消去」ボタンを追加し、倉庫内の未確認マークをまとめて消去可能に。"],
        ],
      },
      {
        ver: "v1.14",
        date: "2026-12-06",
        items: [
          ["修正", "戰鬥小視窗「目標數」新增支援 w.targetCount(game)，讓火箭術、冰箭術、雷擊術、心靈爆破等法術類技能也能正確顯示即時目標／發數。", "HUD Targets now reads w.targetCount(game) for spell skills like Fire/Cold/Lightning Bolt and Napalm Beat.", "戦闘HUDのターゲット数が w.targetCount(game) に対応し、ボルト系魔法等の目標/発数を正確に表示。"],
        ],
      },
      {
        ver: "v1.13",
        date: "2026-12-06",
        items: [
          ["調整", "戰鬥小視窗「拾取範圍」改為除以 32 並四捨五入只顯示整數公尺 (m)。", "HUD Pickup radius now divides by 32 and rounds to integer meters (m).", "戦闘HUDの拾得範囲を 32 割り・四捨五入の整数メートル(m)表示に調整。"],
          ["改善", "戰鬥小視窗「目標數」每個技能獨立一列同時顯示「目標 (w.targets)」與「數量 (w.count)」，升級 +1 數量／投射物或 +1 目標皆即時更新。", "HUD Targets shows each skill on its own row with both Targets and Qty.", "戦闘HUDのターゲット数をスキル毎に独立行で表示し、目標数と数量(発数)の両方を即時表示。"],
        ],
      },
      {
        ver: "v1.12",
        date: "2026-12-06",
        items: [
          ["修正", "於工具箱內自動分段包裝 game.advance，在不修改遊戲原程式下突破每幀 5 步上限，讓 x6～x10 倍速真正生效。", "Chunked game.advance inside toolbox.js to bypass the 5-steps-per-frame cap for true x6–x10 speed.", "game.advance をツール箱内で自動分割し、本体無改造で毎フレーム5ステップ上限を突破してx6〜x10倍速を実現。"],
        ],
      },
      {
        ver: "v1.11",
        date: "2026-12-06",
        items: [
          ["新增", "戰鬥倍速選項擴展為 原版 / x1～x10。", "Expanded game speed options to Default / x1–x10.", "ゲーム速度の選択肢を デフォルト / x1〜x10 に拡張。"],
          ["修正", "戰鬥小視窗「目標數」改為呼叫遊戲原生 w.targets(game)（支援升級/天賦/詞綴覆寫），並改為普攻與各技能各自獨立一列顯示。", "HUD Targets now calls native w.targets(game) with one row per skill.", "戦闘HUDのターゲット数が純正 w.targets(game) を参照するよう修正し、スキル別行表示に変更。"],
          ["修正", "戰鬥小視窗與拾取範圍圈皆補上局內拾取增益 buffValue(\"pickup\")，與實際拾取距離完全一致。", "Added in-run buffValue(\"pickup\") to both HUD pickup display and pickup ring.", "戦闘HUDと拾得範囲リングにバフ分 buffValue(\"pickup\") を加算し、実際の拾得距離と一致させました。"],
        ],
      },
      {
        ver: "v1.10",
        date: "2026-12-06",
        items: [
          ["修正", "Service Worker 預快取請求加上 ?v=SHELL 繞過 GitHub Pages CDN 舊快取，確保所有裝置強制同步最新版 T3 掉寶機率。", "Added ?v=SHELL cache-busting to SW precache so devices always pull the latest T3 drop fix.", "SWプリキャッシュに ?v=SHELL を付与し、GitHub Pages CDNの古いキャッシュを回避して最新版を強制同期。"],
          ["新增", "戰鬥即時屬性小視窗新增「目標數」，勾選後可獨立顯示普攻與各現行技能的目標數。", "Added per-skill Targets option to Combat Stats HUD.", "戦闘HUDにスキル別「ターゲット数」項目を追加。"],
          ["新增", "工具箱支援「繁中 / English / 日本語」三語系，跟隨遊戲內語言設定即時同步切換。", "Added zh-TW / English / Japanese UI localization synced with game settings.", "ゲーム内言語設定に連動する繁中・英語・日本語の3言語対応を追加。"],
        ],
      },
      {
        ver: "v1.9",
        date: "2026-12-06",
        items: [
          ["修正", "將洛陽倍率選項改為「燈籠節寶珠掉落倍率」（原版 / x2 / x4 / x6 / x8 / x10）：撿取 Boss 掉落寶珠時依倍率增加顆數，抽到重複外觀轉碎片維持原版 +1。", "Changed Louyang multiplier to Lantern Ball drop multiplier (x1–x10 on boss ball pickup); duplicate cosmetic fragments stay +1.", "洛陽倍率を「ランタン宝珠ドロップ倍率」(x1〜x10)に修正し、重複外観の欠片は通常+1に戻しました。"],
          ["修正", "修復 T3 地圖裝備與神秘掉落品質被強制 100% 鎖定為聖物（Relic）的錯誤，恢復原版 T3 品質機率（4 條件全開時才依 1%～3%＋尋寶率掉落聖物）。", "Fixed T3 gear/mystery drops being forced 100% Relic; restored vanilla T3 rarity odds.", "T3マップの装備・ミステリードロップが100%レリック固定だった不具合を修正し、純正確率に復元。"],
        ],
      },
      {
        ver: "v1.8",
        date: "2026-12-06",
        items: [
          ["新增", "加入「☁️ GitHub 雲端存檔（私密 Gist）」功能：貼上自己的 gist Token 即可一鍵備份、從雲端還原，並支援存檔變動後 3 秒自動同步。", "Added Private GitHub Gist Cloud Save (manual backup/restore + 3s debounced auto-sync).", "「GitHub クラウドセーブ（非公開Gist）」を追加：ワンクリック保存/復元および変更3秒後の自動同期に対応。"],
          ["改善", "自動同步加入空存檔防呆保護，避免本地尚未載入或為空時覆蓋雲端既有進度。", "Added empty-save guard to auto-sync so blank local saves never overwrite cloud data.", "空セーブ時にクラウド上のデータを上書きしない保護機能を追加。"],
        ],
      },
      {
        ver: "v1.7",
        date: "2026-12-06",
        items: [
          ["修正", "緊急移除 bindAccount 內誤刪 localStorage[\"ro-survivors.account.v1\"] 的邏輯，並將 main-B5fPZH1M.js 綁定位置移至變數初始化之後，徹底避免存檔歸零。", "Removed erroneous localStorage.removeItem(account) and fixed bindAccount TDZ order.", "bindAccount 内の誤削除ロジックとTDZ初期化順序を緊急修正し、セーブ消失を防止。"],
          ["修正", "提高工具箱「📜 版本更新內容」公告欄文字與版本標籤對比度，解決暗底字體過暗看不清楚的問題。", "Improved changelog text contrast for readability.", "更新履歴テキストの視認性・コントラストを改善。"],
        ],
      },
      {
        ver: "v1.6",
        date: "2026-12-06",
        items: [
          ["修正", "修復 main-B5fPZH1M.js 中 bindAccount 綁定位置錯誤，讓洛陽扭蛋與外觀/收藏（0/31、0/9）真正即時解鎖。", "Fixed bindAccount placement so Louyang gacha unlocks cosmetics & collection immediately.", "bindAccount 呼び出し位置を修正し、洛陽ガチャの外観・コレクション解放が即時反映されるよう修正。"],
          ["改善", "於工具箱內新增「📜 版本更新內容」公告區塊（仿照原版標籤樣式）。", "Added Changelog section inside the toolbox.", "ツール箱内に「更新履歴」セクションを追加。"],
        ],
      },
      {
        ver: "v1.5",
        date: "2026-12-06",
        items: [
          ["修正", "修復洛陽抽到重複外觀時出現 z.gear.itemId 錯誤。", "Fixed z.gear.itemId error on duplicate Louyang cosmetic rolls.", "洛陽ガチャ重複外観時の z.gear.itemId エラーを修正。"],
          ["新增", "頭目與小怪掉率、每局卡片掉落上限（3 張 / 2 張）分開計算，支援頭目獨立掉率。", "Separated boss/mob drop rates and per-run card caps (3/2), plus independent Boss drop rate.", "ボスと雑魚のドロップ率・カード上限を分離し、ボス個別ドロップ率を追加。"],
          ["新增", "洛陽扭蛋碎片倍率選項（原版 / x2 / x4 / x6 / x8 / x10）。", "Added Louyang gacha multiplier options (Default / x2–x10).", "洛陽ガチャ倍率オプションを追加。"],
        ],
      },
      {
        ver: "v1.4",
        date: "2026-12-05",
        items: [
          ["新增", "工具箱按鈕支援「只顯示圖示」迷你圓鈕與 5 種圖示選擇、底部關閉按鈕及 ESC 鍵關閉。", "Added icon-only mini FAB mode, 5 icon styles, bottom Close button, and ESC key close.", "アイコンのみ表示のミニボタン・5種アイコン・下部閉じるボタン・ESCキー閉じに対応。"],
          ["調整", "戰鬥即時屬性小視窗校正 31 項原版名稱與單位（拾取範圍改為公尺 m），離開戰鬥或暫停時自動隱藏。", "Aligned 31 HUD stat names/units and auto-hide outside active combat.", "戦闘HUDの31項目名称・単位を修正し、戦闘外やポーズ時は自動非表示に調整。"],
          ["調整", "拾取範圍圈（天藍）與普攻距離圈（金黃）拆分為獨立開關，層級壓在選單下方。", "Split pickup ring (blue) and attack reach ring (gold) into separate toggles.", "拾得範囲リングと通常攻撃リーチリングを個別トグルに分離。"],
        ],
      },
      {
        ver: "v1.3",
        date: "2026-12-05",
        items: [
          ["新增", "MVP 月夜貓「月之鐘 / 封印之鐘」方向箭頭、發光路線與小王指標引導。", "Added Moonlight Flower bell direction arrows, glow path, and mini-boss markers.", "MVP月夜猫「月の鐘」方向矢印・光のルート・ミニボス案内を追加。"],
          ["新增", "單機版寶石匠（製作 / 分解 / 鑲嵌 / 拆下）與工具箱按鈕 5 種角落位置切換。", "Added offline Jeweler (craft/break/socket/unsocket) and 5 FAB corner positions.", "オフライン宝石職人機能とツール箱ボタン5箇所配置切替を追加。"],
        ],
      },
      {
        ver: "v1.2",
        date: "2026-12-05",
        items: [
          ["新增", "「線上版機制還原」5 項開關：跳過掉落確認視窗、掉落上限、T3 寶石、洛陽地圖、Ms008 獎勵（99 次上限）。", "Added 5 Online Parity toggles: Skip Reveal, Drop Caps, T3 Jewels, Louyang, Ms008 Reward.", "オンライン仕様再現5項目（確認省略・上限・T3宝石・洛陽・Ms008報酬）を追加。"],
        ],
      },
      {
        ver: "v1.0–1.1",
        date: "2026-12-05",
        items: [
          ["新增", "獨立外掛工具箱：存檔下載/上傳（.json 與存檔碼）、x1～x5 即時倍速、x1～x10 掉率與不扣掉率開關。", "Initial standalone toolbox: save export/import, real-time speed, drop rate multipliers.", "独立ツール箱初版：セーブ入出力、リアルタイム倍速、ドロップ倍率・低下無効化。"],
          ["改善", "Service Worker 加入 skipWaiting() 自動更新機制。", "Added skipWaiting() auto-update to Service Worker.", "Service Worker に skipWaiting() 自動更新を追加。"],
        ],
      },
    ];
    let activeNewsIdx = 0;
    let showAllNewsTabs = false;
    const NEWS_RECENT_COUNT = 5;
    const newsTabsEl = document.getElementById("ro-tb-news-tabs");
    const newsBodyEl = document.getElementById("ro-tb-news-body");
    const newsVerEl = document.getElementById("ro-tb-news-ver");
    const tagColors = {
      "新增": "background:rgba(47,143,91,0.28);border-color:#54c587;color:#8ef0b8;",
      "修正": "background:rgba(210,77,67,0.28);border-color:#eb7b73;color:#ffb4ae;",
      "調整": "background:rgba(58,109,240,0.28);border-color:#79a3ff;color:#b8d0ff;",
      "改善": "background:rgba(155,89,182,0.28);border-color:#c38be0;color:#e5c2f7;",
    };
    const tagI18n = {
      "新增": ["新增", "New", "追加"],
      "修正": ["修正", "Fix", "修正"],
      "調整": ["調整", "Adjust", "調整"],
      "改善": ["改善", "Improve", "改善"],
    };
    function renderNewsTabs() {
      newsTabsEl.innerHTML = "";
      const limit = showAllNewsTabs ? TOOLBOX_CHANGELOG.length : Math.min(NEWS_RECENT_COUNT, TOOLBOX_CHANGELOG.length);
      for (let idx = 0; idx < limit; idx++) {
        const entry = TOOLBOX_CHANGELOG[idx];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ro-tb-btn" + (idx === activeNewsIdx ? " active" : "");
        b.style.padding = "4px 8px";
        b.style.fontSize = "11px";
        b.dataset.idx = String(idx);
        b.textContent = entry.ver;
        b.onclick = () => { activeNewsIdx = idx; renderNews(); };
        newsTabsEl.appendChild(b);
      }
      const olderCnt = TOOLBOX_CHANGELOG.length - NEWS_RECENT_COUNT;
      if (olderCnt > 0) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "ro-tb-btn";
        toggleBtn.style.padding = "4px 8px";
        toggleBtn.style.fontSize = "11px";
        toggleBtn.style.opacity = "0.88";
        toggleBtn.textContent = showAllNewsTabs
          ? tl("▾ 收合", "▾ Less", "▾ 閉じる")
          : tl(`較舊 (${olderCnt}) ▸`, `Older (${olderCnt}) ▸`, `過去 (${olderCnt}) ▸`);
        toggleBtn.onclick = () => {
          showAllNewsTabs = !showAllNewsTabs;
          renderNewsTabs();
        };
        newsTabsEl.appendChild(toggleBtn);
      }
    }
    function renderNews() {
      const entry = TOOLBOX_CHANGELOG[activeNewsIdx] || TOOLBOX_CHANGELOG[0];
      newsVerEl.textContent = `${entry.ver} · ${entry.date}`;
      for (const btn of newsTabsEl.querySelectorAll("button[data-idx]")) {
        btn.classList.toggle("active", Number(btn.dataset.idx) === activeNewsIdx);
      }
      newsBodyEl.innerHTML = entry.items
        .map(([tag, zh, en, ja]) => {
          const st = tagColors[tag] || tagColors["調整"];
          const tagLbl = tagI18n[tag] ? tl(...tagI18n[tag]) : tag;
          const text = tl(zh, en || zh, ja || en || zh);
          return `<div style="margin-bottom:5px;color:#f3efe6;"><span style="display:inline-block;padding:0 5px;border-radius:4px;border:1px solid;font-size:10px;font-weight:800;margin-right:5px;${st}">${tagLbl}</span><span style="color:#f3efe6;">${text}</span></div>`;
        })
        .join("");
    }
    renderNewsTabs();
    renderNews();

    const canvasEl = document.createElement("canvas");
    canvasEl.id = "ro-tb-canvas";
    canvasEl.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;";
    document.body.appendChild(canvasEl);

    const hudEl = document.createElement("div");
    hudEl.id = "ro-tb-hud";
    document.body.appendChild(hudEl);

    const speedGrid = document.getElementById("ro-tb-speed-grid");
    const dropGrid = document.getElementById("ro-tb-drop-grid");
    const bossDropGrid = document.getElementById("ro-tb-boss-drop-grid");
    const fragGrid = document.getElementById("ro-tb-frag-grid");
    const mayaGrid = document.getElementById("ro-tb-maya-grid");
    const phreeoniGrid = document.getElementById("ro-tb-phreeoni-grid");
    const cardCapGrid = document.getElementById("ro-tb-cardcap-grid");
    const posGrid = document.getElementById("ro-tb-pos-grid");
    const iconGrid = document.getElementById("ro-tb-icon-grid");
    const statGrid = document.getElementById("ro-tb-stat-grid");
    const guardOnlineSpdEl = document.getElementById("ro-tb-guard-online-spd");
    const noPenaltyEl = document.getElementById("ro-tb-nopenalty");
    const skipRevealEl = document.getElementById("ro-tb-skip-reveal");
    const onlineCapEl = document.getElementById("ro-tb-online-cap");
    const t3JewelEl = document.getElementById("ro-tb-t3-jewel");
    const louyangEl = document.getElementById("ro-tb-louyang");
    const louyang100El = document.getElementById("ro-tb-louyang-100");
    const fragLouyangEl = document.getElementById("ro-tb-frag-louyang");
    const fragXmasEl = document.getElementById("ro-tb-frag-xmas");
    const fragNewYearEl = document.getElementById("ro-tb-frag-newyear");
    const ms008El = document.getElementById("ro-tb-ms008");
    const infRerollEl = document.getElementById("ro-tb-inf-reroll");
    const infBanishEl = document.getElementById("ro-tb-inf-banish");
    const cpEnEl = document.getElementById("ro-tb-cp-en");
    const cpQualEl = document.getElementById("ro-tb-cp-qual");
    const cpStacksEl = document.getElementById("ro-tb-cp-stacks");
    const cpSlotEls = {
      potion: document.getElementById("ro-tb-cp-potion"),
      elixir: document.getElementById("ro-tb-cp-elixir"),
      blessing: document.getElementById("ro-tb-cp-blessing"),
      dish: document.getElementById("ro-tb-cp-dish"),
      deity: document.getElementById("ro-tb-cp-deity"),
    };
    const populateChestPresetSelects = () => {
      for (const [slot, sel] of Object.entries(cpSlotEls)) {
        if (!sel) continue;
        const curVal = state.chestPresetSlots?.[slot] || "";
        sel.innerHTML = "";
        const emptyOpt = document.createElement("option");
        emptyOpt.value = "";
        emptyOpt.textContent = tl("— 不指定 —", "— None —", "— 指定なし —");
        sel.appendChild(emptyOpt);
        for (const item of (CHEST_PRESET_CATALOG[slot] || [])) {
          const opt = document.createElement("option");
          opt.value = item.id;
          opt.textContent = tl(item.zh, item.en, item.ja);
          sel.appendChild(opt);
        }
        sel.value = curVal;
      }
    };
    populateChestPresetSelects();
    const fabIconOnlyEl = document.getElementById("ro-tb-fab-icon-only");
    const showStatsEl = document.getElementById("ro-tb-show-stats");
    const bellGuideEl = document.getElementById("ro-tb-bell-guide");
    const pickupRingEl = document.getElementById("ro-tb-pickup-ring");
    const attackRingEl = document.getElementById("ro-tb-attack-ring");
    const msgEl = document.getElementById("ro-tb-msg");
    const codeEl = document.getElementById("ro-tb-code");
    const fileEl = document.getElementById("ro-tb-file");

    function showMsg(text, isErr = false) {
      msgEl.textContent = text;
      msgEl.className = isErr ? "ro-tb-msg err" : "ro-tb-msg";
    }

    function refreshUI() {
      const badge = document.getElementById("ro-tb-badge");
      const onlineEnabledCount = [
        state.skipReveal,
        state.onlineCap,
        state.t3Jewel,
        state.louyangOnline,
        state.ms008Reward,
      ].filter(Boolean).length;

      const parts = [];
      if (state.speed !== null) parts.push(`x${state.speed}`);
      if (state.drop !== null) parts.push(`掉${state.drop}x`);
      else if (state.noSpeedPenalty) parts.push("不扣掉");
      if (onlineEnabledCount > 0) parts.push(`補正${onlineEnabledCount}`);

      if (parts.length > 0) {
        badge.textContent = parts.join(" · ");
        badge.classList.remove("off");
      } else {
        badge.textContent = "原版";
        badge.classList.add("off");
      }

      document.getElementById("ro-tb-speed-cur").textContent = state.speed !== null ? `x${state.speed}` : "原版";
      document.getElementById("ro-tb-drop-cur").textContent = state.drop !== null ? `手動 x${state.drop}` : state.noSpeedPenalty ? "不扣掉率" : "原版";
      document.getElementById("ro-tb-boss-drop-cur").textContent = state.bossDrop !== null ? `獨立 x${state.bossDrop}` : "跟隨上方";
      document.getElementById("ro-tb-online-cnt").textContent = `${onlineEnabledCount}/5`;
      document.getElementById("ro-tb-ms008-cnt").textContent = String(state.ms008Count);

      if (guardOnlineSpdEl) guardOnlineSpdEl.checked = state.guardOnlineSpeed;
      noPenaltyEl.checked = state.noSpeedPenalty;
      skipRevealEl.checked = state.skipReveal;
      onlineCapEl.checked = state.onlineCap;
      t3JewelEl.checked = state.t3Jewel;
      louyangEl.checked = state.louyangOnline;
      louyang100El.checked = state.louyangSnake100;
      louyang100El.disabled = !state.louyangOnline;
      if (fragLouyangEl) fragLouyangEl.checked = state.fragEventLouyang;
      if (fragXmasEl) fragXmasEl.checked = state.fragEventXmas;
      if (fragNewYearEl) fragNewYearEl.checked = state.fragEventNewYear;
      ms008El.checked = state.ms008Reward;
      if (infRerollEl) infRerollEl.checked = state.infiniteReroll;
      if (infBanishEl) infBanishEl.checked = state.infiniteBanish;
      if (cpEnEl) cpEnEl.checked = state.chestPresetEnabled;
      if (cpQualEl) {
        cpQualEl.value = String(state.chestPresetQuality ?? 4);
        cpQualEl.disabled = !state.chestPresetEnabled;
      }
      if (cpStacksEl) {
        cpStacksEl.value = String(state.chestPresetStacks ?? 1);
        cpStacksEl.disabled = !state.chestPresetEnabled;
      }
      for (const [slot, sel] of Object.entries(cpSlotEls)) {
        if (!sel) continue;
        sel.value = state.chestPresetSlots?.[slot] || "";
        sel.disabled = !state.chestPresetEnabled;
      }
      fabIconOnlyEl.checked = state.fabIconOnly;
      showStatsEl.checked = state.showCombatStats;
      bellGuideEl.checked = state.bellGuide;
      pickupRingEl.checked = state.showPickupRing;
      attackRingEl.checked = state.showAttackRing;

      const fabBtn = document.getElementById("ro-tb-fab");
      const fabLabel = document.getElementById("ro-tb-fab-label");
      const fabDot = document.getElementById("ro-tb-fab-dot");
      fabBtn.classList.toggle("icon-only", state.fabIconOnly);
      fabLabel.textContent = state.fabIconOnly ? state.fabIcon : `${state.fabIcon} 工具箱`;
      if (fabDot) {
        const latestVer = TOOLBOX_CHANGELOG[0]?.ver || "";
        fabDot.style.display = latestVer && state.seenChangelogVer !== latestVer ? "block" : "none";
      }

      root.className = `pos-${state.fabPos}`;
      if (!state.showCombatStats) hudEl.style.display = "none";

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
      for (const btn of bossDropGrid.querySelectorAll("button")) {
        const val = btn.dataset.val === "null" ? null : Number(btn.dataset.val);
        btn.classList.toggle("active", state.bossDrop === val);
      }
      for (const btn of fragGrid.querySelectorAll("button")) {
        btn.classList.toggle("active", state.fragMult === Number(btn.dataset.val));
      }
      if (mayaGrid) {
        for (const btn of mayaGrid.querySelectorAll("button")) {
          btn.classList.toggle("active", Number(state.mayaCardRate) === Number(btn.dataset.val));
        }
      }
      if (phreeoniGrid) {
        for (const btn of phreeoniGrid.querySelectorAll("button")) {
          btn.classList.toggle("active", Number(state.phreeoniCardRate) === Number(btn.dataset.val));
        }
      }
      for (const btn of cardCapGrid.querySelectorAll("button")) {
        btn.classList.toggle("active", state.cardCapPerId === Number(btn.dataset.val));
        btn.disabled = !state.onlineCap;
        btn.style.opacity = state.onlineCap ? "1" : "0.45";
      }
      for (const btn of posGrid.querySelectorAll("button")) {
        btn.classList.toggle("active", state.fabPos === btn.dataset.val);
      }
      for (const btn of iconGrid.querySelectorAll("button")) {
        btn.classList.toggle("active", state.fabIcon === btn.dataset.val);
      }
      document.getElementById("ro-tb-stat-cnt").textContent = String(state.selectedStats.length);
      for (const btn of statGrid.querySelectorAll("button")) {
        btn.classList.toggle("active", state.selectedStats.includes(btn.dataset.val));
      }
      if (typeof applyLang === "function") applyLang();
    }

    for (const bd of [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.style.padding = "4px 7px";
      b.style.fontSize = "11px";
      b.dataset.val = String(bd);
      b.textContent = bd === null ? "跟隨" : `x${bd}`;
      b.onclick = () => {
        state.bossDrop = bd;
        saveState();
        refreshUI();
      };
      bossDropGrid.appendChild(b);
    }

    for (const fm of [1, 2, 4, 6, 8, 10, 100]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.style.padding = "4px 7px";
      b.style.fontSize = "11px";
      b.dataset.val = String(fm);
      b.textContent = fm === 1 ? "原版" : `x${fm}`;
      b.onclick = () => {
        state.fragMult = fm;
        saveState();
        refreshUI();
      };
      fragGrid.appendChild(b);
    }

    if (mayaGrid) {
      for (const mr of [0, 0.25, 0.5, 1]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ro-tb-btn";
        b.style.padding = "4px 7px";
        b.style.fontSize = "11px";
        b.dataset.val = String(mr);
        b.textContent = mr === 0 ? "原版" : `${Math.round(mr * 100)}%`;
        b.onclick = () => {
          state.mayaCardRate = mr;
          saveState();
          refreshUI();
        };
        mayaGrid.appendChild(b);
      }
    }

    if (phreeoniGrid) {
      for (const pr of [0, 0.25, 0.5, 1]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ro-tb-btn";
        b.style.padding = "4px 7px";
        b.style.fontSize = "11px";
        b.dataset.val = String(pr);
        b.textContent = pr === 0 ? "原版" : `${Math.round(pr * 100)}%`;
        b.onclick = () => {
          state.phreeoniCardRate = pr;
          saveState();
          refreshUI();
        };
        phreeoniGrid.appendChild(b);
      }
    }

    for (const cc of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.style.padding = "4px 7px";
      b.style.fontSize = "11px";
      b.dataset.val = String(cc);
      b.textContent = String(cc);
      b.onclick = () => {
        state.cardCapPerId = cc;
        saveState();
        refreshUI();
      };
      cardCapGrid.appendChild(b);
    }

    for (const ic of FAB_ICONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.dataset.val = ic;
      b.textContent = ic;
      b.onclick = () => {
        state.fabIcon = ic;
        saveState();
        refreshUI();
      };
      iconGrid.appendChild(b);
    }

    for (const def of STAT_DEFS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.style.padding = "4px 7px";
      b.style.fontSize = "11px";
      b.dataset.val = def.key;
      b.textContent = def.label;
      b.onclick = () => {
        const idx = state.selectedStats.indexOf(def.key);
        if (idx >= 0) {
          if (state.selectedStats.length <= 1) {
            showMsg("至少需保留 1 項屬性顯示。", true);
            return;
          }
          state.selectedStats.splice(idx, 1);
        } else {
          if (state.selectedStats.length >= 5) {
            showMsg("最多只能選擇 5 項屬性，請先取消其中一項。", true);
            return;
          }
          state.selectedStats.push(def.key);
        }
        saveState();
        refreshUI();
      };
      statGrid.appendChild(b);
    }

    for (const [pKey, pLabel] of [["br", "右下"], ["tr", "右上"], ["tl", "左上"], ["bl", "左下"], ["tc", "中上"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ro-tb-btn";
      b.dataset.val = pKey;
      b.textContent = pLabel;
      b.onclick = () => {
        state.fabPos = pKey;
        saveState();
        refreshUI();
      };
      posGrid.appendChild(b);
    }

    for (const s of [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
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

    for (const dVal of [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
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

    if (guardOnlineSpdEl) guardOnlineSpdEl.onchange = () => { state.guardOnlineSpeed = guardOnlineSpdEl.checked; saveState(); refreshUI(); };
    noPenaltyEl.onchange = () => { state.noSpeedPenalty = noPenaltyEl.checked; saveState(); refreshUI(); };
    skipRevealEl.onchange = () => { state.skipReveal = skipRevealEl.checked; saveState(); refreshUI(); };
    onlineCapEl.onchange = () => { state.onlineCap = onlineCapEl.checked; saveState(); refreshUI(); };
    t3JewelEl.onchange = () => { state.t3Jewel = t3JewelEl.checked; saveState(); refreshUI(); };
    louyangEl.onchange = () => { state.louyangOnline = louyangEl.checked; saveState(); refreshUI(); };
    louyang100El.onchange = () => { state.louyangSnake100 = louyang100El.checked; saveState(); refreshUI(); };
    if (fragLouyangEl) fragLouyangEl.onchange = () => { state.fragEventLouyang = fragLouyangEl.checked; saveState(); refreshUI(); };
    if (fragXmasEl) fragXmasEl.onchange = () => { state.fragEventXmas = fragXmasEl.checked; saveState(); refreshUI(); };
    if (fragNewYearEl) fragNewYearEl.onchange = () => { state.fragEventNewYear = fragNewYearEl.checked; saveState(); refreshUI(); };
    ms008El.onchange = () => { state.ms008Reward = ms008El.checked; saveState(); refreshUI(); };
    if (infRerollEl) infRerollEl.onchange = () => { state.infiniteReroll = infRerollEl.checked; saveState(); refreshUI(); };
    if (infBanishEl) infBanishEl.onchange = () => { state.infiniteBanish = infBanishEl.checked; saveState(); refreshUI(); };
    if (cpEnEl) cpEnEl.onchange = () => { state.chestPresetEnabled = cpEnEl.checked; saveState(); refreshUI(); };
    if (cpQualEl) cpQualEl.onchange = () => { state.chestPresetQuality = Math.max(0, Math.min(4, Math.floor(Number(cpQualEl.value) || 0))); saveState(); refreshUI(); };
    if (cpStacksEl) cpStacksEl.onchange = () => {
      const n = Math.max(1, Math.min(10, Math.floor(Number(cpStacksEl.value) || 1)));
      state.chestPresetStacks = n;
      cpStacksEl.value = String(n);
      saveState();
      refreshUI();
    };
    for (const [slot, sel] of Object.entries(cpSlotEls)) {
      if (!sel) continue;
      sel.onchange = () => {
        if (!state.chestPresetSlots) state.chestPresetSlots = { potion: "", elixir: "", blessing: "", dish: "", deity: "" };
        state.chestPresetSlots[slot] = sel.value || "";
        saveState();
        refreshUI();
      };
    }
    fabIconOnlyEl.onchange = () => { state.fabIconOnly = fabIconOnlyEl.checked; saveState(); refreshUI(); };
    showStatsEl.onchange = () => { state.showCombatStats = showStatsEl.checked; saveState(); refreshUI(); };
    bellGuideEl.onchange = () => { state.bellGuide = bellGuideEl.checked; saveState(); refreshUI(); };
    pickupRingEl.onchange = () => { state.showPickupRing = pickupRingEl.checked; saveState(); refreshUI(); };
    attackRingEl.onchange = () => { state.showAttackRing = attackRingEl.checked; saveState(); refreshUI(); };

    const openModal = () => {
      modalOpen = true;
      const latestVer = TOOLBOX_CHANGELOG[0]?.ver || "";
      if (latestVer && state.seenChangelogVer !== latestVer) {
        state.seenChangelogVer = latestVer;
        saveState();
      }
      modal.classList.add("open");
      try {
        refreshUI();
      } catch (err) {
        console.warn("[toolbox] refreshUI error:", err);
      }
    };
    const closeModal = () => {
      modalOpen = false;
      modal.classList.remove("open");
    };

    document.getElementById("ro-tb-fab").onclick = openModal;
    document.getElementById("ro-tb-close").onclick = closeModal;
    document.getElementById("ro-tb-close-bottom").onclick = closeModal;
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalOpen) closeModal();
    });

    const gameHudEl = document.getElementById("hud");
    if (gameHudEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (gameHudEl.classList.contains("hidden")) {
          hudEl.style.display = "none";
          if (canvasEl._dirty) {
            const c2d = canvasEl.getContext("2d");
            c2d && c2d.clearRect(0, 0, canvasEl.width, canvasEl.height);
            canvasEl._dirty = false;
          }
        }
      }).observe(gameHudEl, { attributes: true, attributeFilter: ["class"] });
    }

    document.getElementById("ro-tb-reset").onclick = () => {
      const keepBalls = state.festivalBalls;
      const keepIncense = state.festivalIncense;
      const keepMs008 = state.ms008Count;
      state = { ...defaultState, festivalBalls: keepBalls, festivalIncense: keepIncense, ms008Count: keepMs008 };
      saveState();
      refreshUI();
      showMsg("已恢復為 100% 原版倍速、掉率與單機預設規則。");
    };

    document.getElementById("ro-tb-dl").onclick = async () => {
      try {
        const saveObj = await collectGameSaves();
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
        await applyImportedSave(parsed);
        location.reload();
      } catch (err) {
        showMsg("匯入失敗：" + err.message, true);
      } finally {
        fileEl.value = "";
      }
    };

    document.getElementById("ro-tb-copy").onclick = async () => {
      try {
        const code = encodeSaveCode(await collectGameSaves());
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

    document.getElementById("ro-tb-paste").onclick = async () => {
      try {
        const parsed = decodeSaveCode(codeEl.value);
        const count = parsed?.keys ? Object.keys(parsed.keys).length : 0;
        if (!confirm(`確定要載入這組存檔碼嗎？（共 ${count} 筆資料，將覆蓋目前瀏覽器的進度並重新整理頁面）`)) {
          return;
        }
        await applyImportedSave(parsed);
        location.reload();
      } catch (err) {
        showMsg("存檔碼無效：" + err.message, true);
      }
    };

    // === GitHub Gist Cloud Save ===
    const CLOUD_KEY = "ro_toolbox_cloud_v1";
    const GIST_FILENAME = "ro-survivors-cloud-save.json";
    const GIST_DESC = "RO Survivors Cloud Save (Toolbox)";
    const cloudTokenEl = document.getElementById("ro-tb-cloud-token");
    const cloudBadgeEl = document.getElementById("ro-tb-cloud-badge");
    const cloudAutoEl = document.getElementById("ro-tb-cloud-auto");
    const cloudMsgEl = document.getElementById("ro-tb-cloud-msg");

    function loadCloudCfg() {
      try {
        const raw = localStorage.getItem(CLOUD_KEY);
        if (raw) {
          const obj = JSON.parse(raw);
          return {
            token: typeof obj.token === "string" ? obj.token : "",
            gistId: typeof obj.gistId === "string" ? obj.gistId : "",
            autoSync: obj.autoSync !== false,
            lastSyncAt: typeof obj.lastSyncAt === "string" ? obj.lastSyncAt : "",
          };
        }
      } catch {}
      return { token: "", gistId: "", autoSync: true, lastSyncAt: "" };
    }
    let cloudCfg = loadCloudCfg();
    function saveCloudCfg() {
      try { localStorage.setItem(CLOUD_KEY, JSON.stringify(cloudCfg)); } catch {}
    }
    function showCloudMsg(text, isErr) {
      cloudMsgEl.textContent = text || "";
      cloudMsgEl.style.color = isErr ? "#ffb4ae" : "#cfe0ff";
    }
    function refreshCloudUI() {
      const hasTok = Boolean(cloudCfg.token && cloudCfg.token.trim());
      cloudTokenEl.value = hasTok ? cloudCfg.token : "";
      cloudAutoEl.checked = Boolean(cloudCfg.autoSync);
      if (!hasTok) {
        cloudBadgeEl.textContent = "未綁定";
        cloudBadgeEl.style.color = "#9eb5e8";
      } else if (cloudCfg.lastSyncAt) {
        const t = new Date(cloudCfg.lastSyncAt);
        const hhmm = isNaN(t.getTime()) ? "" : t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        cloudBadgeEl.textContent = hhmm ? `已同步 ${hhmm}` : "已綁定";
        cloudBadgeEl.style.color = "#8ef0b8";
      } else {
        cloudBadgeEl.textContent = "已綁定";
        cloudBadgeEl.style.color = "#8ef0b8";
      }
    }

    async function ghFetch(url, opts = {}) {
      const tok = (cloudCfg.token || "").trim();
      if (!tok) throw new Error("請先貼上並綁定 GitHub Token");
      const res = await fetch(url, {
        ...opts,
        headers: {
          "Accept": "application/vnd.github+json",
          "Authorization": `Bearer ${tok}`,
          "Content-Type": "application/json",
          ...(opts.headers || {}),
        },
      });
      if (!res.ok) {
        let detail = "";
        try { const j = await res.json(); detail = j.message || ""; } catch {}
        throw new Error(`GitHub API ${res.status}${detail ? "：" + detail : ""}`);
      }
      return res.json();
    }

    async function findExistingGist() {
      if (cloudCfg.gistId) {
        try {
          const g = await ghFetch(`https://api.github.com/gists/${encodeURIComponent(cloudCfg.gistId)}`);
          if (g && g.files && g.files[GIST_FILENAME]) return g;
        } catch {}
      }
      const list = await ghFetch("https://api.github.com/gists?per_page=100");
      if (Array.isArray(list)) {
        const hit = list.find((g) => g && g.files && g.files[GIST_FILENAME]);
        if (hit) {
          cloudCfg.gistId = hit.id;
          saveCloudCfg();
          return ghFetch(`https://api.github.com/gists/${encodeURIComponent(hit.id)}`);
        }
      }
      return null;
    }

    function hasNonEmptySave(saveObj) {
      const keys = saveObj && saveObj.keys ? saveObj.keys : {};
      let acctRaw = keys[ACCOUNT_KEY];
      if (!acctRaw) {
        const slotAcctKey = Object.keys(keys).find((k) => k.endsWith(`:${ACCOUNT_KEY}`));
        if (slotAcctKey) acctRaw = keys[slotAcctKey];
      }
      if (!acctRaw) return Object.keys(keys).length > 0;
      try {
        const acct = JSON.parse(acctRaw);
        const hasInv = Array.isArray(acct.inventory) && acct.inventory.length > 0;
        const hasCards = acct.cards && Object.keys(acct.cards).length > 0;
        const hasKafra = Number(acct.kafra) > 0;
        const hasMats = acct.materials && Object.keys(acct.materials).length > 0;
        const hasJewels = acct.jewels && Object.keys(acct.jewels).length > 0;
        return hasInv || hasCards || hasKafra || hasMats || hasJewels;
      } catch {
        return true;
      }
    }

    let cloudSyncBusy = false;
    let lastAutoSyncMs = 0;
    let cloudRateLimitUntil = 0;
    const AUTO_SYNC_COOLDOWN_MS = 60 * 1000;
    async function pushToCloud(isAuto = false) {
      if (cloudSyncBusy) return;
      if (isAuto && Date.now() < cloudRateLimitUntil) return;
      if (isAuto && Date.now() - lastAutoSyncMs < AUTO_SYNC_COOLDOWN_MS) return;
      const saveObj = await collectGameSaves();
      const keyCount = Object.keys(saveObj.keys).length;
      if (keyCount === 0) {
        if (!isAuto) showCloudMsg("目前沒有可備份的本地存檔。", true);
        return;
      }
      if (isAuto && !hasNonEmptySave(saveObj)) {
        return;
      }
      cloudSyncBusy = true;
      try {
        if (!isAuto) showCloudMsg("正在備份至 GitHub 私密 Gist…");
        const content = JSON.stringify(saveObj, null, 2);
        let patched = false;
        if (cloudCfg.gistId) {
          try {
            await ghFetch(`https://api.github.com/gists/${encodeURIComponent(cloudCfg.gistId)}`, {
              method: "PATCH",
              body: JSON.stringify({
                description: GIST_DESC,
                files: { [GIST_FILENAME]: { content } },
              }),
            });
            patched = true;
          } catch (patchErr) {
            if (!String(patchErr.message || "").includes("404")) throw patchErr;
          }
        }
        if (!patched) {
          const existing = await findExistingGist();
          if (existing) {
            await ghFetch(`https://api.github.com/gists/${encodeURIComponent(existing.id)}`, {
              method: "PATCH",
              body: JSON.stringify({
                description: GIST_DESC,
                files: { [GIST_FILENAME]: { content } },
              }),
            });
          } else {
            const created = await ghFetch("https://api.github.com/gists", {
              method: "POST",
              body: JSON.stringify({
                description: GIST_DESC,
                public: false,
                files: { [GIST_FILENAME]: { content } },
              }),
            });
            cloudCfg.gistId = created.id;
          }
        }
        cloudCfg.lastSyncAt = new Date().toISOString();
        if (isAuto) lastAutoSyncMs = Date.now();
        saveCloudCfg();
        refreshCloudUI();
        showCloudMsg(`${isAuto ? "自動同步完成" : "雲端備份完成"}（共 ${keyCount} 筆資料）。`);
      } catch (err) {
        const msg = String(err.message || err);
        if (msg.includes("403") || msg.includes("429")) {
          cloudRateLimitUntil = Date.now() + 15 * 60 * 1000;
          showCloudMsg("GitHub API 達到上限（403/429），已自動暫停自動同步 15 分鐘。", true);
        } else if (!isAuto) {
          showCloudMsg("雲端備份失敗：" + msg, true);
        }
      } finally {
        cloudSyncBusy = false;
      }
    }

    async function pullFromCloud() {
      try {
        showCloudMsg("正在從 GitHub 讀取雲端存檔…");
        const g = await findExistingGist();
        if (!g || !g.files || !g.files[GIST_FILENAME]) {
          showCloudMsg("找不到雲端存檔（此帳號尚未建立過私密 Gist 備份）。", true);
          return;
        }
        const f = g.files[GIST_FILENAME];
        let rawText = f.content || "";
        if (f.truncated && f.raw_url) {
          const r = await fetch(f.raw_url);
          if (!r.ok) throw new Error("無法下載完整 Gist 內容");
          rawText = await r.text();
        }
        const parsed = JSON.parse(rawText);
        const count = parsed?.keys ? Object.keys(parsed.keys).length : 0;
        const when = parsed?.exportedAt ? new Date(parsed.exportedAt).toLocaleString() : "未知時間";
        if (!confirm(`確定要從雲端還原存檔嗎？\n備份時間：${when}\n資料筆數：${count} 筆\n（將覆蓋目前瀏覽器的進度並重新整理頁面）`)) {
          showCloudMsg("已取消還原。");
          return;
        }
        await applyImportedSave(parsed);
        location.reload();
      } catch (err) {
        showCloudMsg("雲端還原失敗：" + err.message, true);
      }
    }

    document.getElementById("ro-tb-cloud-save-tok").onclick = async () => {
      const tok = cloudTokenEl.value.trim();
      if (!tok) {
        showCloudMsg("請先貼上 GitHub Token。", true);
        return;
      }
      cloudCfg.token = tok;
      cloudCfg.gistId = "";
      saveCloudCfg();
      refreshCloudUI();
      try {
        showCloudMsg("正在驗證 Token 並搜尋雲端存檔…");
        const g = await findExistingGist();
        refreshCloudUI();
        if (g) {
          showCloudMsg("綁定成功！已找到您既有的雲端存檔（可按「從雲端還原」或「立即備份」）。");
        } else {
          showCloudMsg("綁定成功！目前尚無雲端存檔，可按「立即備份到雲端」建立。");
        }
      } catch (err) {
        showCloudMsg("Token 驗證失敗：" + err.message, true);
      }
    };

    document.getElementById("ro-tb-cloud-clear").onclick = () => {
      cloudCfg = { token: "", gistId: "", autoSync: true, lastSyncAt: "" };
      saveCloudCfg();
      refreshCloudUI();
      showCloudMsg("已清除本機儲存的 GitHub Token。");
    };

    document.getElementById("ro-tb-cloud-push").onclick = () => pushToCloud(false);
    document.getElementById("ro-tb-cloud-pull").onclick = () => pullFromCloud();
    cloudAutoEl.onchange = () => {
      cloudCfg.autoSync = cloudAutoEl.checked;
      saveCloudCfg();
      showCloudMsg(cloudCfg.autoSync ? "已開啟自動雲端同步。" : "已關閉自動雲端同步。");
    };

    // Debounced auto-sync when ro-survivors* (localStorage + IndexedDB) changes
    let lastSaveSnapshot = "";
    async function snapshotGameSaves() {
      try {
        const merged = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k !== STORAGE_KEY && k !== CLOUD_KEY && k !== "ro-survivors.autoplay.v1" && k.startsWith("ro-survivors")) {
            merged[k] = localStorage.getItem(k) || "";
          }
        }
        const idbData = await readAllIdbProgress();
        for (const [k, v] of Object.entries(idbData)) {
          merged[k] = v;
        }
        const parts = Object.entries(merged).map(([k, v]) => `${k}=${v}`);
        parts.sort();
        return parts.join("|");
      } catch {
        return "";
      }
    }
    void snapshotGameSaves().then((s) => { if (!lastSaveSnapshot) lastSaveSnapshot = s; });
    let autoSyncTimer = null;
    setInterval(async () => {
      if (!cloudCfg.autoSync || !cloudCfg.token) return;
      const cur = await snapshotGameSaves();
      if (cur && cur !== lastSaveSnapshot) {
        lastSaveSnapshot = cur;
        if (Date.now() < cloudRateLimitUntil) return;
        const waitMs = Math.max(3000, AUTO_SYNC_COOLDOWN_MS - (Date.now() - lastAutoSyncMs));
        if (autoSyncTimer) clearTimeout(autoSyncTimer);
        autoSyncTimer = setTimeout(() => {
          pushToCloud(true);
        }, waitMs);
      }
    }, 5000);

    function applyLang() {
      const k = getLangKey();
      const titleEl = modal.querySelector(".ro-tb-title");
      if (titleEl) titleEl.textContent = tl("⚙️ 單機外掛工具箱", "⚙️ Offline Toolbox", "⚙️ オフラインツール箱");

      const secs = modal.querySelectorAll(".ro-tb-sec");
      const h4Titles = [
        ["⚡ 戰鬥倍速（全地圖即時切換）", "⚡ Game Speed (Real-time)", "⚡ ゲーム速度（即時切替）"],
        ["🎁 掉落率設定", "🎁 Drop Rate Settings", "🎁 ドロップ率設定"],
        ["🌐 線上版機制還原（單機差異補正）", "🌐 Online Parity Options", "🌐 オンライン仕様再現"],
        ["📱 介面與即時屬性顯示", "📱 UI & Combat Stats HUD", "📱 UI・戦闘ステータス表示"],
        ["💾 存檔下載與上傳", "💾 Save Export & Import", "💾 セーブ書き出し・読込"],
        ["☁️ GitHub 雲端存檔（私密 Gist）", "☁️ GitHub Cloud Save (Private Gist)", "☁️ GitHub クラウドセーブ"],
        ["📜 版本更新內容", "📜 Changelog", "📜 更新履歴"],
      ];
      secs.forEach((sec, idx) => {
        const sp = sec.querySelector("h4 > span:first-child");
        if (sp && h4Titles[idx]) sp.textContent = tl(...h4Titles[idx]);
      });

      const speedNote = secs[0]?.querySelector(".ro-tb-note");
      if (speedNote) speedNote.textContent = tl(
        "選擇「原版」即恢復遊戲預設；選擇 x1～x10 後，所有地圖（含 Tier 3／無盡之塔）於戰鬥中皆即時生效。",
        "Select Default to restore vanilla speed; x1–x10 apply immediately across all stages (incl. T3 & Endless).",
        "「デフォルト」で通常速度に戻ります。x1〜x10はT3や無限の塔を含む全マップで即時反映されます。"
      );

      const statDivs = secs[1]?.querySelectorAll(".ro-tb-stats > div");
      if (statDivs?.[0]?.firstChild) statDivs[0].firstChild.textContent = tl("原版目前掉率：", "Vanilla Drop: ", "通常ドロップ: ");
      if (statDivs?.[1]?.firstChild) statDivs[1].firstChild.textContent = tl("實際套用掉率：", "Active Drop: ", "適用ドロップ: ");

      const setLbl = (id, html) => {
        const inp = document.getElementById(id);
        const sp = inp?.parentElement?.querySelector("span");
        if (sp) sp.innerHTML = html;
      };
      setLbl("ro-tb-guard-online-spd", tl("PVP / 世界王模式自動鎖定原版速度（避免不同步或被拒絕回報）", "Lock vanilla speed in PVP / World Boss (prevents desync & rejection)", "PVP・ワールドボス時は通常速度に固定（同期ズレ・拒否防止）"));
      setLbl("ro-tb-nopenalty", tl("開倍速不扣掉落率（取消 ÷2 / ÷3）", "No speed drop penalty (remove ÷2 / ÷3)", "倍速時のドロップ低下を無効化 (÷2 / ÷3解除)"));
      setLbl("ro-tb-skip-reveal", tl("<b>跳過掉落物確認視窗</b>（撿到裝備/卡片改為右上角文字提示，不暫停戰鬥）", "<b>Skip Drop Reveal Popup</b> (toast only, no pause)", "<b>ドロップ確認ポップアップを省略</b>（戦闘を止めず通知のみ）"));
      setLbl("ro-tb-online-cap", tl(
        "<b>全地圖掉落上限比照線上</b>（每種卡片依下方設定各自計算單場上限，Boss 裝備每隻上限 2 件）",
        "<b>Online Drop Caps</b> (per-card-type limit below; Boss gear capped at 2 per boss)",
        "<b>オンライン基準のドロップ上限</b>（下のカード種類別上限を適用、ボス装備は各2個まで）"
      ));
      setLbl("ro-tb-t3-jewel", tl("<b>T3+ 寶石掉落比照線上</b>（T3/T4 Boss 一般 100% / Easy 33% 掉落綠色寶石）", "<b>T3+ Boss Jewel Drops</b> (Normal 100% / Easy 33%)", "<b>T3+ ボス宝石ドロップ</b>（通常 100% / Easy 33%）"));
      setLbl("ro-tb-louyang", tl("<b>洛陽地圖比照線上</b>（小怪掉裝備/卡片、白素貞後 12.5%/點香 50% 出墨蛇、本機開扭蛋與製香）", "<b>Louyang Online Mode</b> (mobs drop loot/cards, Dark Snake, local gacha/incense)", "<b>洛陽マップ再現</b>（雑魚ドロップ・黒蛇出現・ローカルガチャ/お香）"));
      setLbl("ro-tb-louyang-100", tl("↳ <b>墨蛇出場機率 100%</b>（白素貞倒下必出墨蛇，不勾選則依原版 12.5% / 點香 50%）", "↳ <b>100% Dark Snake Spawn</b> (guaranteed after White Lady)", "↳ <b>黒蛇出現率 100%</b>（白素貞撃破後に確定出現）"));
      setLbl("ro-tb-ms008", tl(
        `<b>特殊挑戰（Ms008）過關發放獎勵</b>（直接獲得巴風特卡片 4147，上限 99 次；已領 <b id="ro-tb-ms008-cnt">${state.ms008Count}</b>/99）`,
        `<b>Ms008 Challenge Reward</b> (grants Baphomet Card 4147, max 99; claimed <b id="ro-tb-ms008-cnt">${state.ms008Count}</b>/99)`,
        `<b>特殊挑戦 (Ms008) 報酬</b>（バフォメットカード4147付与、上限99回；取得済 <b id="ro-tb-ms008-cnt">${state.ms008Count}</b>/99）`
      ));
      setLbl("ro-tb-fab-icon-only", tl("<b>按鈕只顯示圖示（迷你圓鈕，不擋技能列）</b>", "<b>Icon-only Mini Button</b> (won't block skill bar)", "<b>アイコンのみ表示</b>（スキル欄を隠さないミニボタン）"));
      setLbl("ro-tb-show-stats", tl(
        `<b>顯示戰鬥即時屬性小視窗</b>（自選最多 5 項：<b id="ro-tb-stat-cnt">${state.selectedStats.length}</b>/5）`,
        `<b>Combat Stats HUD</b> (pick up to 5: <b id="ro-tb-stat-cnt">${state.selectedStats.length}</b>/5)`,
        `<b>戦闘ステータスHUD表示</b>（最大5つ選択: <b id="ro-tb-stat-cnt">${state.selectedStats.length}</b>/5）`
      ));
      setLbl("ro-tb-bell-guide", tl("<b>月夜貓鐘聲引導</b>（方向箭頭、發光路線與封印小王指標）", "<b>Moonlight Bell Guide</b> (direction arrows & glow path)", "<b>月夜猫の鐘ガイド</b>（方向矢印・光のルート表示）"));
      setLbl("ro-tb-pickup-ring", tl("<b>顯示拾取範圍圈</b>（天藍圈：一般拾取範圍）", "<b>Show Pickup Range Ring</b> (sky blue)", "<b>拾得範囲リング表示</b>（水色）"));
      setLbl("ro-tb-attack-ring", tl("<b>顯示普攻距離圈</b>（金黃圈：普攻距離 × 近戰範圍）", "<b>Show Attack Reach Ring</b> (gold)", "<b>通常攻撃リーチ表示</b>（金色）"));
      setLbl("ro-tb-cloud-auto", tl("<b>自動雲端同步</b>（存檔變動後 3 秒自動備份到您的私密 Gist）", "<b>Auto Cloud Sync</b> (auto-backup 3s after save changes)", "<b>自動クラウド同期</b>（セーブ変更の3秒後に自動バックアップ）"));

      const bossLabelNote = bossDropGrid.previousElementSibling;
      if (bossLabelNote) {
        bossLabelNote.innerHTML = tl(
          `頭目獨立掉率（<b id="ro-tb-boss-drop-cur">${state.bossDrop !== null ? `獨立 x${state.bossDrop}` : "跟隨上方"}</b>）：`,
          `Boss Drop Rate (<b id="ro-tb-boss-drop-cur">${state.bossDrop !== null ? `x${state.bossDrop}` : "Follow"}</b>):`,
          `ボス個別ドロップ率（<b id="ro-tb-boss-drop-cur">${state.bossDrop !== null ? `x${state.bossDrop}` : "上に連動"}</b>）：`
        );
      }
      const fragLabel = fragGrid.previousElementSibling;
      if (fragLabel) fragLabel.textContent = tl("↳ 活動掉落倍率：", "↳ Event Drop Mult:", "↳ イベントドロップ倍率:");
      const fragLouyangLbl = document.getElementById("ro-tb-frag-louyang-lbl");
      if (fragLouyangLbl) fragLouyangLbl.textContent = tl("洛陽燈籠節寶珠", "Luoyang Lantern Balls", "洛陽ランタン宝珠");
      const fragXmasLbl = document.getElementById("ro-tb-frag-xmas-lbl");
      if (fragXmasLbl) fragXmasLbl.textContent = tl("薑餅城雪夜祭禮物", "Lutie Snow Festival Gifts", "ルティエ雪夜祭ギフト");
      const fragNewYearLbl = document.getElementById("ro-tb-frag-newyear-lbl");
      if (fragNewYearLbl) fragNewYearLbl.textContent = tl("天津跨年祭膠囊", "Amatsu New Year Capsules", "アマツ年越しカプセル");
      const cardCapLabel = cardCapGrid.previousElementSibling;
      if (cardCapLabel) cardCapLabel.textContent = tl("↳ 每種卡片單場上限：", "↳ Per-Card Limit / Run:", "↳ カード種類別上限/戦:");
      const posLabel = posGrid.previousElementSibling;
      if (posLabel) posLabel.textContent = tl("按鈕位置：", "Button Pos:", "ボタン位置:");
      const iconLabel = iconGrid.previousElementSibling;
      if (iconLabel) iconLabel.textContent = tl("圖示樣式：", "Icon Style:", "アイコン:");

      for (const b of speedGrid.querySelectorAll("button")) {
        if (b.dataset.val === "null") b.textContent = tl("原版", "Default", "デフォルト");
      }
      for (const b of dropGrid.querySelectorAll("button")) {
        if (b.dataset.val === "null") b.textContent = tl("原版", "Default", "デフォルト");
      }
      for (const b of bossDropGrid.querySelectorAll("button")) {
        if (b.dataset.val === "null") b.textContent = tl("跟隨", "Follow", "連動");
      }
      for (const b of fragGrid.querySelectorAll("button")) {
        if (b.dataset.val === "1") b.textContent = tl("原版", "Default", "通常");
      }
      const mayaLbl = document.getElementById("ro-tb-maya-lbl");
      if (mayaLbl) mayaLbl.textContent = tl("世界王蟻后卡 (4146) 補掉機率：", "World Boss Maya Card (4146) Boost:", "マヤーカード (4146) 追加ドロップ率:");
      if (mayaGrid) {
        for (const b of mayaGrid.querySelectorAll("button")) {
          if (b.dataset.val === "0") b.textContent = tl("原版", "Default", "通常");
        }
      }
      const phreeoniLbl = document.getElementById("ro-tb-phreeoni-lbl");
      if (phreeoniLbl) phreeoniLbl.textContent = tl("世界王皮里恩卡 (4121) 補掉機率：", "World Boss Phreeoni Card (4121) Boost:", "フリオニカード (4121) 追加ドロップ率:");
      if (phreeoniGrid) {
        for (const b of phreeoniGrid.querySelectorAll("button")) {
          if (b.dataset.val === "0") b.textContent = tl("原版", "Default", "通常");
        }
      }
      const infRerollLbl = document.getElementById("ro-tb-inf-reroll-lbl");
      if (infRerollLbl) infRerollLbl.innerHTML = tl("♾️ <b>戰鬥中無限重抽</b>（整組／單張維持 999 次）", "♾️ <b>Infinite Reroll</b> (deck/card stays 999)", "♾️ <b>戦闘中リロール無限</b>（全体/単体999維持）");
      const infBanishLbl = document.getElementById("ro-tb-inf-banish-lbl");
      if (infBanishLbl) infBanishLbl.innerHTML = tl("♾️ <b>戰鬥中無限強化放逐／放逐／專注</b>（維持 999 次）", "♾️ <b>Infinite Banish+ / Banish / Focus</b> (stays 999)", "♾️ <b>戦闘中強化追放/追放/集中無限</b>（999維持）");
      const cpEnLbl = document.getElementById("ro-tb-cp-en-lbl");
      if (cpEnLbl) cpEnLbl.innerHTML = tl("🎁 <b>開場強塞寶箱欄位組合</b>（進場自動注入）", "🎁 <b>Start-of-Run Chest Preset</b> (auto-inject)", "🎁 <b>開始時宝箱スロット固定注入</b>（自動適用）");
      const cpQualLbl = document.getElementById("ro-tb-cp-qual-lbl");
      if (cpQualLbl) cpQualLbl.textContent = tl("品質：", "Qual:", "品質:");
      const cpStacksLbl = document.getElementById("ro-tb-cp-stacks-lbl");
      if (cpStacksLbl) cpStacksLbl.textContent = tl("層數：", "Stacks:", "重数:");
      const cpSlotNames = {
        potion: tl("藥水：", "Potion:", "ポーション:"),
        elixir: tl("靈藥：", "Elixir:", "霊薬:"),
        blessing: tl("祝福：", "Blessing:", "祝福:"),
        dish: tl("料理：", "Dish:", "料理:"),
        deity: tl("神器：", "Deity:", "神器:"),
      };
      for (const [k, txt] of Object.entries(cpSlotNames)) {
        const el = document.getElementById(`ro-tb-cp-${k}-lbl`);
        if (el) el.textContent = txt;
      }
      populateChestPresetSelects();
      const posNames = {
        tr: ["右上", "Top-R", "右上"],
        br: ["右下", "Bot-R", "右下"],
        tl: ["左上", "Top-L", "左上"],
        bl: ["左下", "Bot-L", "左下"],
        tc: ["中上", "Top-C", "上中央"],
      };
      for (const b of posGrid.querySelectorAll("button")) {
        const pn = posNames[b.dataset.val];
        if (pn) b.textContent = tl(...pn);
      }
      for (const b of statGrid.querySelectorAll("button")) {
        const def = STAT_DEFS.find((x) => x.key === b.dataset.val);
        if (def) b.textContent = statLabel(def);
      }

      document.getElementById("ro-tb-clear-new").textContent = tl("✨ 一鍵清除所有裝備「新」標籤", "✨ Clear All 'New' Gear Tags", "✨ 装備の「新」マークを一括消去");
      const tabNames = {
        battle: tl("⚡ 戰鬥", "⚡ Battle", "⚡ 戦闘"),
        display: tl("📱 顯示", "📱 Display", "📱 表示"),
        clean: tl("🧹 整理", "🧹 Clean", "🧹 整理"),
        save: tl("💾 存檔", "💾 Save", "💾 保存"),
      };
      modal.querySelectorAll("#ro-tb-tabs .ro-tb-tab").forEach((tb) => {
        if (tabNames[tb.dataset.tab]) tb.textContent = tabNames[tb.dataset.tab];
      });
      document.getElementById("ro-tb-sec-sell").textContent = tl("🧹 一鍵賣裝（不渲染清單，避免 LAG）", "🧹 Batch Sell Gear (No DOM Lag)", "🧹 一括売却（軽量処理）");
      document.getElementById("ro-tb-sec-smith").textContent = tl("🔨 強化版衝裝（精煉）", "🔨 Enhanced Refine", "🔨 強化版精錬");
      document.getElementById("ro-tb-open-smith").textContent = tl("🔨 開啟強化版衝裝（精煉）視窗", "🔨 Open Enhanced Refine Window", "🔨 強化版精錬ウィンドウを開く");
      document.getElementById("ro-tb-replace-smith-lbl").innerHTML = tl("<b>取代廣場鐵匠預設視窗</b>（與忽克連交談時直接開啟強化版）", "<b>Replace Plaza Smith UI</b> (opens enhanced window at Hollgrehenn)", "<b>広場の精錬NPCを強化版に置換</b>");
      const repSmithChk = document.getElementById("ro-tb-replace-smith");
      if (repSmithChk) repSmithChk.checked = Boolean(state.replaceSmith);
      document.getElementById("ro-tb-sec-clearnew").textContent = tl("✨ 裝備標籤清理", "✨ Gear Tag Cleanup", "✨ タグ整理");
      document.getElementById("ro-tb-sell-q0-lbl").textContent = tl("普通 (0)", "Common (0)", "一般 (0)");
      document.getElementById("ro-tb-sell-q1-lbl").textContent = tl("優良 (1)", "Uncommon (1)", "高級 (1)");
      document.getElementById("ro-tb-sell-q2-lbl").textContent = tl("稀有 (2)", "Rare (2)", "レア (2)");
      document.getElementById("ro-tb-sell-q3-lbl").textContent = tl("史詩 (3)", "Epic (3)", "エピック (3)");
      document.getElementById("ro-tb-sell-l1-lbl").textContent = tl("傳說 T1", "Legendary T1", "伝説 T1");
      document.getElementById("ro-tb-sell-l2-lbl").textContent = tl("傳說 T2", "Legendary T2", "伝説 T2");
      document.getElementById("ro-tb-sell-l3-lbl").textContent = tl("傳說 T3", "Legendary T3", "伝説 T3");
      document.getElementById("ro-tb-sell-l4-lbl").textContent = tl("傳說 T4", "Legendary T4", "伝説 T4");
      document.getElementById("ro-tb-sell-r3-lbl").textContent = tl("神器 T3", "Relic T3", "神器 T3");
      document.getElementById("ro-tb-sell-r4-lbl").textContent = tl("神器 T4", "Relic T4", "神器 T4");
      document.getElementById("ro-tb-sell-note").textContent = tl("🛡️ 自動保護：穿戴中／上鎖／初始／有插卡片／有插寶石一律不賣", "🛡️ Protected: equipped, locked, starter, carded, or jeweled gear is skipped", "🛡️ 保護：装備中・ロック・初期・カード/宝石装着品は売却しません");
      const sellGsLbl = document.getElementById("ro-tb-sell-gs-lbl");
      if (sellGsLbl) sellGsLbl.textContent = tl("GS 範圍：", "GS Range:", "GS範囲:");
      document.getElementById("ro-tb-sell-btn").textContent = tl("💰 計算並一鍵賣裝", "💰 Calculate & Batch Sell", "💰 計算して一括売却");
      document.getElementById("ro-tb-dl").textContent = tl("下載存檔 (.json)", "Download (.json)", "保存 (.json)");
      document.getElementById("ro-tb-ul-btn").textContent = tl("上傳存檔 (.json)", "Upload (.json)", "読込 (.json)");
      document.getElementById("ro-tb-copy").textContent = tl("複製存檔碼", "Copy Code", "コードコピー");
      document.getElementById("ro-tb-paste").textContent = tl("貼上代碼載入", "Load Code", "コード読込");
      codeEl.placeholder = tl("也可將存檔碼貼在這裡，再按「貼上代碼載入」…", "Or paste save code here, then click Load Code…", "セーブコードを貼り付けて「コード読込」を押してください…");
      cloudTokenEl.placeholder = tl("貼上 GitHub Token（只需勾選 gist 權限）", "Paste GitHub Token (gist scope only)", "GitHub Token を貼付（gist 権限のみ）");
      document.getElementById("ro-tb-cloud-save-tok").textContent = tl("綁定", "Bind", "連携");
      document.getElementById("ro-tb-cloud-clear").textContent = tl("清除", "Clear", "解除");
      document.getElementById("ro-tb-cloud-push").textContent = tl("☁️ 立即備份到雲端", "☁️ Backup Now", "☁️ 今すぐ保存");
      document.getElementById("ro-tb-cloud-pull").textContent = tl("⬇️ 從雲端還原", "⬇️ Restore", "⬇️ 復元する");
      document.getElementById("ro-tb-reset").textContent = tl("全部重設為原版設定", "Reset All to Default", "すべてリセット");
      document.getElementById("ro-tb-close-bottom").textContent = tl("關閉工具箱", "Close Toolbox", "閉じる");

      const fabLabel = document.getElementById("ro-tb-fab-label");
      if (fabLabel) {
        fabLabel.textContent = state.fabIconOnly
          ? state.fabIcon
          : `${state.fabIcon} ${tl("工具箱", "Toolbox", "ツール箱")}`;
      }
      document.getElementById("ro-tb-speed-cur").textContent = state.speed !== null ? `x${state.speed}` : tl("原版", "Default", "通常");
      document.getElementById("ro-tb-drop-cur").textContent = state.drop !== null
        ? `${tl("手動", "Manual", "手動")} x${state.drop}`
        : state.noSpeedPenalty
          ? tl("不扣掉率", "No Penalty", "低下なし")
          : tl("原版", "Default", "通常");
      const badge = document.getElementById("ro-tb-badge");
      if (badge && badge.classList.contains("off")) {
        badge.textContent = tl("原版", "Default", "通常");
      }
      if (!cloudCfg.token?.trim()) {
        cloudBadgeEl.textContent = tl("未綁定", "Unbound", "未連携");
      } else if (!cloudCfg.lastSyncAt) {
        cloudBadgeEl.textContent = tl("已綁定", "Bound", "連携済");
      }
      if (k !== "zh-TW" && newsBodyEl) {
        // Keep news header localized
        const verEl = document.getElementById("ro-tb-news-ver");
        if (verEl && !verEl.textContent) verEl.textContent = TOOLBOX_CHANGELOG[0].ver;
      }
    }

    let activeTbTab = "battle";
    const applyTbTab = () => {
      modal.querySelectorAll("#ro-tb-tabs .ro-tb-tab").forEach((b) => {
        b.classList.toggle("active", b.dataset.tab === activeTbTab);
      });
      modal.querySelectorAll("[data-tab].ro-tb-sec, [data-tab].ro-tb-row").forEach((el) => {
        el.style.display = el.dataset.tab === activeTbTab ? "" : "none";
      });
    };
    modal.querySelectorAll("#ro-tb-tabs .ro-tb-tab").forEach((b) => {
      b.onclick = () => { activeTbTab = b.dataset.tab; applyTbTab(); };
    });
    applyTbTab();

    const sellSlotsToggle = document.getElementById("ro-tb-sell-slots-toggle");
    if (sellSlotsToggle) {
      sellSlotsToggle.onclick = () => {
        const boxes = [...document.querySelectorAll(".ro-tb-sell-slot")];
        const allChk = boxes.every((b) => b.checked);
        for (const b of boxes) b.checked = !allChk;
      };
    }
    document.getElementById("ro-tb-sell-btn").onclick = () => {
      const msgEl = document.getElementById("ro-tb-sell-msg");
      const showSellMsg = (txt, isErr = false) => {
        if (!msgEl) return;
        msgEl.textContent = txt;
        msgEl.className = "ro-tb-msg" + (isErr ? " err" : "");
      };
      const shop = window.__roShopBridge;
      if (!shop || typeof shop.getAccount !== "function") {
        showSellMsg(tl("請先進入遊戲大廳後再使用一鍵販賣。", "Enter the game lobby first to use Batch Sell.", "ゲームロビーに入ってから一括売却を使用してください。"), true);
        return;
      }
      const chkQ0 = document.getElementById("ro-tb-sell-q0")?.checked;
      const chkQ1 = document.getElementById("ro-tb-sell-q1")?.checked;
      const chkQ2 = document.getElementById("ro-tb-sell-q2")?.checked;
      const chkQ3 = document.getElementById("ro-tb-sell-q3")?.checked;
      const chkL1 = document.getElementById("ro-tb-sell-l1")?.checked;
      const chkL2 = document.getElementById("ro-tb-sell-l2")?.checked;
      const chkL3 = document.getElementById("ro-tb-sell-l3")?.checked;
      const chkL4 = document.getElementById("ro-tb-sell-l4")?.checked;
      const chkR3 = document.getElementById("ro-tb-sell-r3")?.checked;
      const chkR4 = document.getElementById("ro-tb-sell-r4")?.checked;
      if (!chkQ0 && !chkQ1 && !chkQ2 && !chkQ3 && !chkL1 && !chkL2 && !chkL3 && !chkL4 && !chkR3 && !chkR4) {
        showSellMsg(tl("請至少勾選一種裝備品質／階級。", "Select at least one gear quality/tier.", "少なくとも1つの品質・Tierを選択してください。"), true);
        return;
      }
      const acc = shop.getAccount();
      const equipped = shop.getEquippedUids();
      const inv = Array.isArray(acc?.inventory) ? acc.inventory : [];
      const matchesPick = (it) => {
        const q = it.quality ?? 0;
        const t = (typeof shop.getTier === "function" ? shop.getTier(it) : it.tier) || 1;
        if (q === 0) return chkQ0;
        if (q === 1) return chkQ1;
        if (q === 2) return chkQ2;
        if (q === 3) return chkQ3;
        if (q === 4) return (t === 1 && chkL1) || (t === 2 && chkL2) || (t === 3 && chkL3) || (t === 4 && chkL4);
        if (q >= 5) return (t === 3 && chkR3) || (t === 4 && chkR4);
        return false;
      };
      const toSell = [];
      let totalGain = 0;
      let hasHighTier = false;
      const allowedSlots = new Set([...document.querySelectorAll(".ro-tb-sell-slot")].filter((b) => b.checked).map((b) => b.value));
      const onlyUnrefined = Boolean(document.getElementById("ro-tb-sell-unrefined")?.checked);
      const sellKw = (document.getElementById("ro-tb-sell-kw")?.value || "").trim().toLowerCase();
      const sellKwMode = document.getElementById("ro-tb-sell-kw-mode")?.value || "exclude";
      const keepStats = new Set([...document.querySelectorAll(".ro-tb-keep-stat")].filter((b) => b.checked).map((b) => b.value));
      const keepKw = (document.getElementById("ro-tb-sell-keep-kw")?.value || "").trim().toLowerCase();
      const rawGsMin = (document.getElementById("ro-tb-sell-gs-min")?.value || "").trim();
      const rawGsMax = (document.getElementById("ro-tb-sell-gs-max")?.value || "").trim();
      const gsMin = rawGsMin !== "" && Number.isFinite(Number(rawGsMin)) ? Number(rawGsMin) : null;
      const gsMax = rawGsMax !== "" && Number.isFinite(Number(rawGsMax)) ? Number(rawGsMax) : null;
      const smithRef = window.__roSmithBridge;
      let smithChar = null;
      if (keepKw || sellKw || gsMin !== null || gsMax !== null) {
        try { smithChar = smithRef?.getContext?.()?.char || null; } catch {}
      }
      for (const it of inv) {
        if (!it || !matchesPick(it)) continue;
        if (keepStats.size > 0 && Array.isArray(it.affixes) && it.affixes.some((a) => a && keepStats.has(a.stat))) continue;
        if (onlyUnrefined && (it.refine ?? 0) > 0) continue;
        const sl = typeof shop.getSlot === "function" ? shop.getSlot(it) : "";
        if (sl && allowedSlots.size < 9 && !allowedSlots.has(sl)) continue;
        if (Array.isArray(it.cards) && it.cards.some(Boolean)) continue;
        if (Array.isArray(it.jewels) && it.jewels.some(Boolean)) continue;
        if (equipped.has(it.uid)) continue;
        if (it.safe) continue;
        if (shop.isStarter(it)) continue;
        const price = Number(shop.getSellPrice(it)) || 0;
        if (price <= 0) continue;
        let cachedMeta = undefined;
        const getMt = () => {
          if (cachedMeta === undefined) {
            try { cachedMeta = smithRef?.getMeta?.(it, smithChar) || null; } catch { cachedMeta = null; }
          }
          return cachedMeta;
        };
        if (keepKw) {
          let khay = String(it.itemId || "") + " " + (it.affixes || []).map((a) => `${a?.stat || ""} ${a?.skill || ""}`).join(" ");
          const mt = getMt();
          if (mt) khay += " " + (mt.name || "") + " " + (mt.skillAffix?.label || "");
          if (khay.toLowerCase().includes(keepKw)) continue;
        }
        if (sellKw) {
          let hay = String(it.itemId || "") + " " + (it.affixes || []).map((a) => `${a?.stat || ""} ${a?.skill || ""}`).join(" ");
          const mt = getMt();
          if (mt) hay += " " + (mt.name || "") + " " + (mt.skillAffix?.label || "");
          const hit = hay.toLowerCase().includes(sellKw);
          if (sellKwMode === "exclude" && hit) continue;
          if (sellKwMode === "only" && !hit) continue;
        }
        if (gsMin !== null || gsMax !== null) {
          const mt = getMt();
          const gs = Number(mt?.gs) || 0;
          if (gsMin !== null && gs < gsMin) continue;
          if (gsMax !== null && gs > gsMax) continue;
        }
        toSell.push(it);
        totalGain += price;
        if ((it.quality ?? 0) >= 4) hasHighTier = true;
      }
      if (!toSell.length) {
        showSellMsg(tl("沒有符合條件的可賣裝備。", "No eligible gear found to sell.", "売却可能な対象装備はありません。"));
        return;
      }
      const labels = [
        chkQ0 && tl("普通", "Common", "一般"),
        chkQ1 && tl("優良", "Uncommon", "高級"),
        chkQ2 && tl("稀有", "Rare", "レア"),
        chkQ3 && tl("史詩", "Epic", "エピック"),
        chkL1 && tl("傳說T1", "Leg T1", "伝説T1"),
        chkL2 && tl("傳說T2", "Leg T2", "伝説T2"),
        chkL3 && tl("傳說T3", "Leg T3", "伝説T3"),
        chkL4 && tl("傳說T4", "Leg T4", "伝説T4"),
        chkR3 && tl("神器T3", "Relic T3", "神器T3"),
        chkR4 && tl("神器T4", "Relic T4", "神器T4"),
      ].filter(Boolean).join("/");
      const gsTag = (gsMin !== null || gsMax !== null) ? ` | GS: ${gsMin ?? 0} ~ ${gsMax ?? "∞"}` : "";
      const highWarn = hasHighTier
        ? tl("\n⚠️ 注意：本次包含【傳說／神器】裝備，賣出後無法復原！", "\n⚠️ WARNING: Includes Legendary/Relic gear! This cannot be undone.", "\n⚠️ 注意：伝説／神器装備が含まれています。元に戻せません！")
        : "";
      const confirmTxt = tl(
        `確定要賣出 ${toSell.length} 件裝備（${labels}${gsTag}），共獲得 ${totalGain.toLocaleString()} 卡普拉點數嗎？${highWarn}`,
        `Sell ${toSell.length} gear items (${labels}${gsTag}) for ${totalGain.toLocaleString()} Kafra Points?${highWarn}`,
        `${toSell.length}個の装備（${labels}${gsTag}）を合計 ${totalGain.toLocaleString()} カプラポイントで売却しますか？${highWarn}`
      );
      if (!confirm(confirmTxt)) return;

      const sellUids = new Set(toSell.map((it) => it.uid));
      acc.inventory = inv.filter((it) => !sellUids.has(it.uid));
      acc.kafra = Math.max(0, Math.round((acc.kafra || 0) + totalGain));
      shop.saveAccount(acc);
      showSellMsg(
        tl(
          `✅ 已賣出 ${toSell.length} 件裝備，獲得 ${totalGain.toLocaleString()} 卡普拉點數！`,
          `✅ Sold ${toSell.length} items for ${totalGain.toLocaleString()} Kafra Points!`,
          `✅ ${toSell.length}個売却し、${totalGain.toLocaleString()} カプラポイント獲得！`
        )
      );
    };

    document.getElementById("ro-tb-open-smith").onclick = () => {
      closeModal();
      openSmithModal();
    };
    const repSmithEl = document.getElementById("ro-tb-replace-smith");
    if (repSmithEl) {
      repSmithEl.onchange = () => {
        state.replaceSmith = repSmithEl.checked;
        saveState();
      };
    }

    document.getElementById("ro-tb-clear-new").onclick = () => {
      try {
        const doc = readAccount();
        let cleared = 0;
        if (Array.isArray(doc.inventory)) {
          for (const it of doc.inventory) {
            if (it && it.isNew) {
              delete it.isNew;
              cleared++;
            }
          }
        }
        if (cleared > 0) writeAccount(doc);
        document.querySelectorAll('#charpanel .has-new, .item-cell.has-new').forEach((el) => el.classList.remove("has-new"));
        showMsg(
          cleared > 0
            ? tl(`已清除 ${cleared} 件裝備的「新」標籤（重開裝備欄即更新）。`, `Cleared 'New' tag on ${cleared} items.`, `${cleared} 件の新マークを消去しました。`)
            : tl("目前沒有任何未看過的「新」裝備標籤。", "No 'New' gear tags found.", "未確認の新マークはありません。")
        );
      } catch (err) {
        showMsg(tl("清除失敗：", "Failed: ", "失敗: ") + err.message, true);
      }
    };

    window.addEventListener("ro-lang", () => {
      applyLang();
      refreshUI();
      refreshCloudUI();
      renderNews();
    });

    applyLang();
    refreshCloudUI();
    refreshUI();
  }

  // Fix iOS PWA viewport/hit-test offset after landscape -> portrait rotation
  let rotTimer1 = null;
  let rotTimer2 = null;
  window.addEventListener("orientationchange", () => {
    clearTimeout(rotTimer1);
    clearTimeout(rotTimer2);
    const fix = () => {
      try {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        window.dispatchEvent(new Event("resize"));
      } catch {}
    };
    rotTimer1 = setTimeout(fix, 120);
    rotTimer2 = setTimeout(fix, 360);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUI);
  } else {
    mountUI();
  }
})();
