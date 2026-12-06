/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v3.0
   Full Engine:
     - Direct Stacked Material Tray (1-Tap Slot Fill)
     - Interactive Resonance Tap + Haptics + Ascending Chimes
     - Stylish Blackout Freeze & Rank-Break Ascension
     - Blood Moon Fever Mode (45s Boost)
     - Guided Roadmap Pathways & Continuous Order Quests
     - Editorial Catalog Grimoire & High-Jewelry 3D Sync
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
} from "./renderer.js";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v3";
const LEGACY_KEYS = ["nocturnal_alchemist_save_v2", "nocturnal_alchemist_save_v1"];

// =========================================================
// 1. 導線（ロードマップ）＆ 常駐オーダー定義
// =========================================================
const ROADMAP_ROUTES = {
  stone: [
    { label: "STEP I — 精製と抽出", ids: ["rose_tincture", "herb_elixir", "refined_copper", "vitriol", "purified_salt", "cinnabar", "amalgam", "nitre", "pearl_powder", "opal_shard", "soda_glass", "amber_varnish"] },
    { label: "STEP II — 貴金属と秘薬", ids: ["healing_potion", "aqua_regia", "red_mercury", "alchemical_gold", "alchemical_silver", "lunar_pearl", "convex_lens"] },
    { label: "STEP III — 太陽・月・生命", ids: ["pure_gold", "solar_crystal", "lunar_crystal", "elixir_of_life"] },
    { label: "STEP IV — 両性結晶", ids: ["rebis_gem"] },
    { label: "FINAL — マグヌス・オプス", ids: ["philosopher_stone", "crimson_philosopher"] },
  ],
  garden: [
    { label: "STEP I — 硝子と星鋼の礎", ids: ["glass_bead", "soda_glass", "refined_copper", "brass_wire", "verdigris", "pearl_powder", "amber_varnish", "star_steel", "star_dust"] },
    { label: "STEP II — 天球の部品", ids: ["glass_sphere", "lapis_pigment", "brass_gears", "convex_lens", "astrolabe_ring", "star_chart"] },
    { label: "STEP III — 小銀河と精密機構", ids: ["night_sky_globe", "nebula_essence", "mini_galaxy", "celestial_clockwork"] },
    { label: "FINAL — ミニチュア・コスモス", ids: ["celestial_garden", "eden_cosmos"] },
  ],
  genesis: [
    { label: "ULTIMATE — 真の最終統合ゴール", ids: ["orphic_egg", "nocturne_genesis"] },
    { label: "SECRET I — レア亜種からの裏分岐", ids: ["midnight_essence", "vampire_wine", "aurora_chalice", "eternal_wick", "orichalcum", "time_capsule", "reborn_ember"] },
    { label: "SECRET II — 幻の裏アーティファクト", ids: ["nocturne_royal", "ambrosia", "bifrost_vessel", "mythril_crown", "hourglass_of_aeon", "eternal_starlight", "dawn_chalice", "crimson_heart", "ether_core"] },
  ],
};

const ORDERS = [
  { id: "o1",  text: "最初の調合を1回完了する", reward: 180, check: (s) => s.stats.totalCrafted >= 1 },
  { id: "o2",  text: "ラベンダー精油 または 薔薇の蒸留水 を錬成", reward: 220, check: (s) => Boolean(s.dex.lavender_oil || s.dex.rose_water) },
  { id: "o3",  text: "素材を3個以上同時に投入して調合する", reward: 280, check: (s) => (s.stats.multiCrafted || 0) >= 1 },
  { id: "o4",  text: "再蒸留（昇華）に1回挑戦する", reward: 260, check: (s) => s.stats.totalSublimated >= 1 },
  { id: "o5",  text: "図鑑を10種発見しアトリエRank IIへ昇格", reward: 480, check: (s) => Object.keys(s.dex).length >= 10 },
  { id: "o6",  text: "市場の「工房改装」で機材を1つ強化する", reward: 420, check: (s) => Object.values(s.upgrades).some((v) => v > 0) },
  { id: "o7",  text: "ソーダ硝子 または 精錬銅の延べ棒 を錬成", reward: 520, check: (s) => Boolean(s.dex.soda_glass || s.dex.refined_copper) },
  { id: "o8",  text: "ランクA以上の標本を生み出す", reward: 680, check: (s) => Object.values(s.dex).some((d) => d.bestRank === "A" || d.bestRank === "S") },
  { id: "o9",  text: "レア亜種を初めて引き当てる", reward: 780, check: (s) => s.stats.totalVariants >= 1 },
  { id: "o10", text: "図鑑を26種発見しアトリエRank IIIへ昇格", reward: 1200, check: (s) => Object.keys(s.dex).length >= 26 },
  { id: "o11", text: "錬成銀 または 錬成金 を精製する", reward: 1600, check: (s) => Boolean(s.dex.alchemical_silver || s.dex.alchemical_gold) },
  { id: "o12", text: "紅の水銀 または 透明な硝子球 を錬成", reward: 2100, check: (s) => Boolean(s.dex.red_mercury || s.dex.glass_sphere) },
  { id: "o13", text: "図鑑を46種発見しアトリエRank IVへ昇格", reward: 3200, check: (s) => Object.keys(s.dex).length >= 46 },
  { id: "o14", text: "太陽の結晶 または 月の結晶 を完成させる", reward: 4200, check: (s) => Boolean(s.dex.solar_crystal || s.dex.lunar_crystal) },
  { id: "o15", text: "硝子の中の小銀河 または 天球の精密機構 を錬成", reward: 4800, check: (s) => Boolean(s.dex.mini_galaxy || s.dex.celestial_clockwork) },
  { id: "o16", text: "大業『賢者の石』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.philosopher_stone || s.dex.crimson_philosopher) },
  { id: "o17", text: "大業『天球の箱庭』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.celestial_garden || s.dex.eden_cosmos) },
  { id: "o18", text: "最終統合『星辰の創世球』へ到達する", reward: 35000, check: (s) => Boolean(s.dex.orphic_egg || s.dex.nocturne_genesis) },
];

// =========================================================
// 2. 状態管理・セーブ＆ロード
// =========================================================
let uidCounter = Date.now();
const nextUid = () => "sp_" + (uidCounter++).toString(36);

function randomPurityForRank(rankKey) {
  const r = D.RANK_MAP[rankKey] || D.RANK_MAP.C;
  return Number((r.minP + Math.random() * (r.maxP - r.minP)).toFixed(1));
}

function makeSpecimen(itemId, rankKey = "C", mutation = null) {
  return {
    uid: nextUid(),
    itemId,
    rank: rankKey,
    purity: randomPurityForRank(rankKey),
    mutation,
    locked: false,
    createdAt: Date.now(),
  };
}

function recordDexObject(dexObj, sp) {
  const prev = dexObj[sp.itemId];
  const rankScore = D.RANK_MAP[sp.rank].score;
  let isNew = false;
  if (!prev) {
    isNew = true;
    dexObj[sp.itemId] = {
      count: 1,
      bestRank: sp.rank,
      bestPurity: sp.purity,
      mutations: sp.mutation ? [sp.mutation] : [],
    };
  } else {
    prev.count += 1;
    if (rankScore > D.RANK_MAP[prev.bestRank].score) prev.bestRank = sp.rank;
    if (sp.purity > prev.bestPurity) prev.bestPurity = sp.purity;
    if (sp.mutation && !prev.mutations.includes(sp.mutation)) prev.mutations.push(sp.mutation);
  }
  return isNew;
}

function createInitialState() {
  const starter = [
    makeSpecimen("lavender", "C"),
    makeSpecimen("lavender", "B"),
    makeSpecimen("lavender", "C"),
    makeSpecimen("rose", "C"),
    makeSpecimen("rose", "B"),
    makeSpecimen("beeswax", "C"),
    makeSpecimen("beeswax", "C"),
    makeSpecimen("quartz", "C"),
    makeSpecimen("quartz", "B"),
    makeSpecimen("quartz", "C"),
  ];
  const dex = {};
  starter.forEach((sp) => recordDexObject(dex, sp));

  return {
    gold: 220,
    inventory: starter,
    showcase: [null, null, null],
    dex,
    upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0 },
    stats: {
      totalCrafted: 0,
      multiCrafted: 0,
      totalSublimated: 0,
      totalMiracles: 0,
      totalVariants: 0,
      totalVectorCrafts: 0,
      totalEarned: 0,
    },
    orderIndex: 0,
    endlessTargetCraft: 5,
    feverGauge: 0,
    lastInputs: null,
    soundOn: true,
    highestAtelierRank: 1,
  };
}

function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        raw = localStorage.getItem(k);
        if (raw) break;
      }
    }
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.inventory)) return createInitialState();
    return {
      ...createInitialState(),
      ...parsed,
      upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0, ...(parsed.upgrades || {}) },
      stats: {
        totalCrafted: 0,
        multiCrafted: 0,
        totalSublimated: 0,
        totalMiracles: 0,
        totalVariants: 0,
        totalVectorCrafts: 0,
        totalEarned: 0,
        ...(parsed.stats || {}),
      },
      lastInputs: Array.isArray(parsed.lastInputs) ? parsed.lastInputs : (Array.isArray(parsed.lastPair) ? parsed.lastPair : null),
      showcase: Array.isArray(parsed.showcase) ? parsed.showcase.slice(0, 3) : [null, null, null],
    };
  } catch {
    return createInitialState();
  }
}

let STATE = loadState();
function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(STATE));
  } catch {
    // ignore storage quota errors
  }
}

// ランタイム状態
const FLASKS = [0, 1, 2].map((id) => ({
  id,
  status: "idle", // idle | brewing | revealing | ready
  slots: [null, null, null, null],
  brewingSpecimens: [],
  startTime: 0,
  duration: 2800,
  resonanceTaps: 0,
  resonanceTier: 0,
  pendingOutcome: null,
  result: null,
  flameTier: "amber",
  timers: [],
}));

let activeFlaskIdx = 0;
let activeTab = "atelier";
let activeTrayFilter = "all";
let activeRoute = "stone";
let activeMarketTab = "materials";
let activeDexFilter = "all";
let forageCooldownUntil = 0;
let feverEndsAt = 0;
let lastStageSpecimenKey = null;

const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));

// =========================================================
// 3. Web Audio 音響（上品なガラス共鳴・半音上昇・プチュン一閃）
// =========================================================
const AudioFX = (() => {
  let ctx = null;
  function getCtx() {
    if (!STATE.soundOn) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.07, delay = 0, slideTo = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  return {
    tap: () => tone(1046.5, 0.07, "sine", 0.04, 0, 1318.5),
    slotOut: () => tone(659.25, 0.07, "sine", 0.035, 0, 493.88),
    coin: () => {
      tone(1318.5, 0.12, "triangle", 0.055, 0);
      tone(1760.0, 0.22, "sine", 0.06, 0.055);
    },
    brewStart: () => {
      tone(146.8, 0.36, "triangle", 0.075, 0, 220);
      tone(587.33, 0.28, "sine", 0.04, 0.06, 880);
    },
    resonateTap: (step) => {
      const semis = Math.min(16, step);
      const base = 440 * Math.pow(2, semis / 12);
      tone(base, 0.18, "sine", 0.055, 0);
      tone(base * 1.5, 0.14, "triangle", 0.03, 0.02);
    },
    blackoutSilence: () => {
      tone(65, 0.28, "sine", 0.08, 0, 32);
    },
    slash: () => {
      tone(2400, 0.18, "sawtooth", 0.055, 0, 420);
      tone(1760, 0.42, "sine", 0.07, 0.04, 880);
    },
    rankBreak: (step) => {
      const f = 523.25 * Math.pow(2, step * 0.25);
      tone(f, 0.22, "triangle", 0.075, 0);
      tone(f * 2, 0.18, "sine", 0.045, 0.03);
    },
    feverStart: () => {
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.5, "triangle", 0.065, i * 0.06));
    },
    fail: () => {
      tone(260, 0.2, "sawtooth", 0.055, 0, 110);
      tone(170, 0.36, "triangle", 0.05, 0.09, 72);
    },
    reveal: (rank, isVariant, isGoal) => {
      if (isGoal) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
          tone(f, 0.85, "triangle", 0.07, i * 0.065);
          tone(f * 1.5, 0.5, "sine", 0.03, i * 0.065 + 0.02);
        });
      } else if (rank === "S" || isVariant) {
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
          tone(f, 0.6, "triangle", 0.065, i * 0.055);
        });
      } else if (rank === "A" || rank === "B") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.4, "sine", 0.055, i * 0.05));
      } else {
        tone(440, 0.22, "sine", 0.045, 0);
        tone(659.25, 0.28, "sine", 0.045, 0.06);
      }
    },
  };
})();

const haptic = (pattern) => {
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
};

// =========================================================
// 4. 2D 繊細パーティクル＆衝撃波オーバーレイ
// =========================================================
const FX = (() => {
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;
  const bursts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y, color = "#f7e6b2", count = 32) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 5.8;
      bursts.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.5,
        r: 1.0 + Math.random() * 2.2,
        life: 1,
        decay: 0.018 + Math.random() * 0.024,
        color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  }

  function stageBurst(color = "#f7e6b2", count = 40) {
    const el = document.getElementById("alchemy-stage");
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.5, color, count);
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.94;
      b.vy = b.vy * 0.94 + 0.03;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(loop);
  return { burst, stageBurst };
})();

// =========================================================
// 5. 計算・フィーバー・オーダーヘルパー
// =========================================================
function isFeverActive() {
  return Date.now() < feverEndsAt;
}

function getSpecimenPrice(sp) {
  const item = D.ITEMS[sp.itemId];
  if (!item) return 0;
  const rMult = (D.RANK_MAP[sp.rank] || D.RANK_MAP.C).mult;
  const mMult = sp.mutation && D.MUTATIONS[sp.mutation] ? D.MUTATIONS[sp.mutation].mult : 1;
  const purityBonus = 1 + (sp.purity / 100) * 0.25;
  const feverMult = isFeverActive() ? 1.5 : 1.0;
  return Math.max(5, Math.round(item.price * rMult * mMult * purityBonus * feverMult));
}

function getAtelierRankInfo() {
  const foundCount = Object.keys(STATE.dex).length;
  let current = D.ATELIER_RANKS[0];
  for (const ar of D.ATELIER_RANKS) {
    if (foundCount >= ar.needDex) current = ar;
  }
  return current;
}

function getCabinetCap() {
  const u = D.UPGRADES.find((x) => x.id === "cabinet");
  return u.caps[STATE.upgrades.cabinet] || 35;
}

function getUnlockedFlaskCount() {
  return (STATE.upgrades.flasks || 0) + 1;
}

function rollShopRank(minIdx = 4) {
  const atelierRank = getAtelierRankInfo().rank;
  const shift = atelierRank >= 5 ? -1 : 0;
  const roll = Math.random();
  let idx = minIdx;
  if (roll < 0.05) idx = 0;
  else if (roll < 0.17) idx = 1;
  else if (roll < 0.40) idx = 2;
  else if (roll < 0.72) idx = 3;
  else idx = 4;
  idx = Math.max(0, Math.min(5, Math.min(idx, minIdx) + shift));
  return D.RANKS[idx].key;
}

function toast(msg) {
  const wrap = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.22s ease";
    setTimeout(() => el.remove(), 230);
  }, 2200);
}

let cutinTimer = null;
function showCutin(sub, title) {
  const overlay = document.getElementById("cutin-overlay");
  document.getElementById("cutin-sub").textContent = sub;
  document.getElementById("cutin-title").textContent = title;
  overlay.classList.remove("hidden");
  overlay.style.animation = "none";
  void overlay.offsetWidth;
  overlay.style.animation = "";
  clearTimeout(cutinTimer);
  cutinTimer = setTimeout(() => overlay.classList.add("hidden"), 1750);
}

function playBlackoutSequence(labelText, onComplete) {
  const el = document.getElementById("blackout-overlay");
  document.getElementById("blackout-text").textContent = labelText || "RESONANCE CRITICAL";
  el.classList.remove("hidden");
  // 子アニメーション再起動
  el.querySelectorAll(".blackout-slash, .blackout-flash, .blackout-text").forEach((n) => {
    n.style.animation = "none";
    void n.offsetWidth;
    n.style.animation = "";
  });

  AudioFX.blackoutSilence();
  haptic([35, 340, 60]);

  setTimeout(() => {
    AudioFX.slash();
  }, 420);

  setTimeout(() => {
    el.classList.add("hidden");
    onComplete();
  }, 940);
}

function playRankBreakSequence(fromRankKey, toRankKey, onComplete) {
  const overlay = document.getElementById("rank-break-overlay");
  const charEl = document.getElementById("rank-break-char");
  const subEl = document.getElementById("rank-break-sub");
  const fromIdx = D.RANK_MAP[fromRankKey].idx;
  const toIdx = D.RANK_MAP[toRankKey].idx;

  const steps = [];
  for (let i = fromIdx; i >= toIdx; i--) steps.push(D.RANKS[i]);
  if (steps.length <= 1) return onComplete();

  overlay.classList.remove("hidden");
  let stepIdx = 0;

  const runStep = () => {
    const r = steps[stepIdx];
    charEl.textContent = r.key;
    charEl.style.color = r.color;
    charEl.style.animation = "none";
    void charEl.offsetWidth;
    charEl.style.animation = "";
    subEl.textContent = stepIdx === steps.length - 1 ? "ASCENSION COMPLETE" : "BREAKING LIMIT…";

    AudioFX.rankBreak(stepIdx);
    haptic(20);
    stage3D.pulseResonance(stepIdx + 1, parseInt(r.color.slice(1), 16));

    stepIdx++;
    if (stepIdx < steps.length) {
      setTimeout(runStep, 300);
    } else {
      setTimeout(() => {
        overlay.classList.add("hidden");
        onComplete();
      }, 420);
    }
  };
  runStep();
}

function addFeverGauge(amount) {
  if (isFeverActive()) return;
  STATE.feverGauge = Math.min(100, (STATE.feverGauge || 0) + amount);
  if (STATE.feverGauge >= 100) {
    STATE.feverGauge = 0;
    feverEndsAt = Date.now() + 45000;
    document.body.classList.add("fever-active");
    stage3D.setFever(true);
    AudioFX.feverStart();
    haptic([40, 50, 70]);
    showCutin("BLOOD MOON FEVER — 45s", "紅月フィーバー突入");
    toast("蒸留速度2倍・亜種率2.5倍・査定額1.5倍！");
  }
  renderHeader();
}

function getCurrentOrder() {
  if (STATE.orderIndex < ORDERS.length) {
    const o = ORDERS[STATE.orderIndex];
    return { text: o.text, reward: o.reward, done: o.check(STATE), endless: false };
  }
  const target = STATE.endlessTargetCraft || (STATE.stats.totalCrafted + 5);
  const done = STATE.stats.totalCrafted >= target;
  return {
    text: `通算調合回数 ${target} 回に到達する（現在 ${STATE.stats.totalCrafted}）`,
    reward: 900 + Math.floor(target * 25),
    done,
    endless: true,
  };
}

function renderOrderBanner() {
  const ord = getCurrentOrder();
  const banner = document.getElementById("quest-banner");
  const textEl = document.getElementById("quest-text");
  const btn = document.getElementById("quest-claim-btn");
  const rewardEl = document.getElementById("quest-reward");

  textEl.textContent = ord.text;
  rewardEl.textContent = ord.done ? `受取 +${ord.reward.toLocaleString()}G` : `+${ord.reward.toLocaleString()}G`;
  banner.classList.toggle("ready", ord.done);
  btn.disabled = !ord.done;
}

function claimCurrentOrder() {
  const ord = getCurrentOrder();
  if (!ord.done) return;
  STATE.gold += ord.reward;
  STATE.stats.totalEarned += ord.reward;
  if (!ord.endless) {
    STATE.orderIndex += 1;
    if (STATE.orderIndex >= ORDERS.length) STATE.endlessTargetCraft = STATE.stats.totalCrafted + 5;
  } else {
    STATE.endlessTargetCraft = STATE.stats.totalCrafted + 5;
  }
  AudioFX.coin();
  haptic(25);
  const rect = document.getElementById("quest-banner").getBoundingClientRect();
  FX.burst(rect.right - 60, rect.top + rect.height / 2, "#f7e6b2", 26);
  saveState();
  renderHeader();
  renderOrderBanner();
  toast(`オーダー達成報酬 +${ord.reward.toLocaleString()} G`);
}

function checkAtelierRankUp() {
  const info = getAtelierRankInfo();
  if (info.rank > STATE.highestAtelierRank) {
    STATE.highestAtelierRank = info.rank;
    showCutin(`ATELIER RANK ${info.roman}`, info.title);
    toast(`アトリエ昇格！ ${info.unlockMsg}`);
  }
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
}

// =========================================================
// 6. ヘッダー・並列フラスコ・調合ステージ・直置き高速トレイ
// =========================================================
function clearFlaskTimers(fl) {
  fl.timers.forEach((t) => clearTimeout(t));
  fl.timers = [];
}

function getSlotSpecimens(fl) {
  return fl.slots.map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) || null : null));
}

function renderHeader() {
  document.getElementById("stat-gold").textContent = STATE.gold.toLocaleString();
  const ar = getAtelierRankInfo();
  document.getElementById("stat-atelier").textContent = `Rank ${ar.roman}`;
  document.getElementById("stat-dex").textContent = `${Object.keys(STATE.dex).length} / ${D.RAW_ITEMS.length}`;

  const soundBtn = document.getElementById("btn-sound");
  soundBtn.classList.toggle("muted", !STATE.soundOn);

  const feverFill = document.getElementById("fever-fill");
  const feverLabel = document.getElementById("fever-label");
  if (isFeverActive()) {
    const leftSec = Math.ceil((feverEndsAt - Date.now()) / 1000);
    const pct = Math.max(0, Math.min(100, ((feverEndsAt - Date.now()) / 45000) * 100));
    feverLabel.textContent = `BLOOD MOON ${leftSec}s`;
    feverFill.style.width = `${pct.toFixed(1)}%`;
  } else {
    feverLabel.textContent = `BLOOD MOON ${Math.round(STATE.feverGauge || 0)}%`;
    feverFill.style.width = `${Math.min(100, STATE.feverGauge || 0)}%`;
  }
  renderOrderBanner();
}

function renderFlaskTabs() {
  const wrap = document.getElementById("flask-tabs");
  const unlocked = getUnlockedFlaskCount();
  const romans = ["I", "II", "III"];
  wrap.innerHTML = FLASKS.map((fl, i) => {
    const isLocked = i >= unlocked;
    const cls = [
      "flask-tab",
      i === activeFlaskIdx ? "active" : "",
      isLocked ? "locked" : "",
      fl.status === "brewing" || fl.status === "revealing" ? "brewing" : "",
      fl.status === "ready" ? "ready" : "",
    ].filter(Boolean).join(" ");
    const label = isLocked
      ? `炉 ${romans[i]} (未解放)`
      : fl.status === "brewing" || fl.status === "revealing"
        ? `炉 ${romans[i]} 蒸留中`
        : fl.status === "ready"
          ? `炉 ${romans[i]} 完了`
          : `炉 ${romans[i]}`;
    return `<button class="${cls}" data-flask-idx="${i}"><span class="flask-dot"></span><span>${label}</span></button>`;
  }).join("");
}

function renderVectorHUD(filledSpecimens, analysis) {
  const hud = document.getElementById("vector-hud");
  const pillsEl = document.getElementById("vector-pills");
  const latEl = document.getElementById("latent-readout");

  if (filledSpecimens.length === 0) {
    hud.classList.add("hidden");
    return;
  }

  hud.classList.remove("hidden");
  let topAxes = [];
  let latentText = "";

  if (analysis) {
    topAxes = analysis.topVisible;
    const concTag = analysis.concentrationRatio >= 0.5 ? "・濃縮相" : "";
    const catTag = analysis.matchedRecipe && analysis.catalysts.length > 0
      ? ` / 触媒相性 ${Math.round(analysis.catalystAffinity * 100)}%`
      : "";
    latentText = `深層位相：${analysis.latentLabel}${concTag}${catTag}`;
  } else {
    const v = D.VECTORS[filledSpecimens[0].itemId];
    topAxes = D.VISIBLE_AXES
      .map((ax) => ({ ...ax, val: v[ax.idx] }))
      .filter((ax) => ax.val > 0.16)
      .sort((a, b) => b.val - a.val)
      .slice(0, 3);
    latentText = "もう1つ選択すると共鳴を開始";
  }

  pillsEl.innerHTML = topAxes.map((ax) => `
    <span class="vec-pill" style="--vp-col:${ax.color};">
      <span>${ax.label}</span>
      <span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span>
    </span>
  `).join("");
  latEl.textContent = latentText;
}

// 直置き高速素材トレイ描画（アイテムID単位でスタック、1タップで即投入）
function renderTray() {
  const fl = FLASKS[activeFlaskIdx];
  const usedUids = new Set(fl.slots.filter(Boolean));
  const selectedSpecimens = getSlotSpecimens(fl).filter(Boolean);

  // インベントリを itemId ごとにグループ化（ランク降順）
  const groups = new Map();
  STATE.inventory.forEach((sp) => {
    const it = D.ITEMS[sp.itemId];
    if (!it) return;
    if (activeTrayFilter === "base" && it.tier !== 1) return;
    if (activeTrayFilter === "crafted" && !(it.tier >= 2 || it.tier === 0)) return;
    if (activeTrayFilter === "variant" && !(it.variant || it.secret)) return;

    if (!groups.has(sp.itemId)) groups.set(sp.itemId, []);
    groups.get(sp.itemId).push(sp);
  });

  const grid = document.getElementById("tray-grid");
  if (groups.size === 0) {
    grid.innerHTML = `<div class="empty-state">手持ちがありません。「採取」または「市場」で仕入れてください。</div>`;
    return;
  }

  const getRecipeHintLevel = (itemId) => {
    let best = 0;
    for (const sel of selectedSpecimens) {
      const rec = D.RECIPE_MAP[D.makeKey(sel.itemId, itemId)];
      if (rec) best = Math.max(best, STATE.dex[rec.result] ? 1 : 2);
    }
    return best;
  };

  const entries = [];
  groups.forEach((list, itemId) => {
    const avail = list.filter((sp) => !usedUids.has(sp.uid));
    avail.sort((a, b) => D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.purity - a.purity);
    entries.push({
      itemId,
      item: D.ITEMS[itemId],
      availCount: avail.length,
      bestSp: avail[0] || list[0],
      hintLevel: selectedSpecimens.length > 0 ? getRecipeHintLevel(itemId) : 0,
    });
  });

  // 反応する素材＞Tier順＞所持数順
  entries.sort((a, b) => {
    const da = a.availCount > 0 ? 1 : 0;
    const db = b.availCount > 0 ? 1 : 0;
    if (da !== db) return db - da;
    if (a.hintLevel !== b.hintLevel) return b.hintLevel - a.hintLevel;
    if (a.item.tier !== b.item.tier) return a.item.tier - b.item.tier;
    return b.availCount - a.availCount;
  });

  grid.innerHTML = entries.map((e) => {
    const depleted = e.availCount <= 0;
    const cls = [
      "tray-tile",
      e.hintLevel > 0 && !depleted ? "resonates" : "",
      depleted ? "depleted" : "",
    ].filter(Boolean).join(" ");

    return `
      <button class="${cls}" data-tray-item="${e.itemId}" ${depleted ? "disabled" : ""}>
        <span class="tray-rank-dot rank-${e.bestSp.rank}">${e.bestSp.rank}</span>
        <span class="tray-count">×${e.availCount}</span>
        ${e.hintLevel === 2 && !depleted ? `<span class="tray-spark" title="未知レシピ"></span>` : ""}
        ${renderItemThumbHTML(e.itemId, { size: 38, mutation: e.bestSp.mutation })}
        <span class="tray-name">${e.item.name}</span>
      </button>
    `;
  }).join("");
}

function renderSlotCell(idx, sp) {
  const btn = document.getElementById(`slot-btn-${idx}`);
  const content = document.getElementById(`slot-content-${idx}`);
  if (!sp) {
    btn.classList.remove("filled");
    content.className = "slot-empty";
    content.innerHTML = "";
    return;
  }
  const it = D.ITEMS[sp.itemId];
  btn.classList.add("filled");
  content.className = "slot-mini";
  content.innerHTML = `
    <span class="slot-mini-rank rank-${sp.rank}">${sp.rank}</span>
    ${renderItemThumbHTML(sp.itemId, { size: 34, mutation: sp.mutation })}
    <span class="slot-mini-name">${it.name}</span>
  `;
}

function renderAtelier() {
  renderFlaskTabs();
  const fl = FLASKS[activeFlaskIdx];
  const stage = document.getElementById("alchemy-stage");
  const phaseBadge = document.getElementById("stage-phase-badge");
  const recipeHint = document.getElementById("stage-recipe-hint");
  const dragHint = document.getElementById("stage-drag-hint");
  const resHud = document.getElementById("resonance-hud");
  const vecHud = document.getElementById("vector-hud");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");

  if (fl.status === "idle") {
    fl.slots = fl.slots.map((uid) => (uid && STATE.inventory.some((x) => x.uid === uid) ? uid : null));
  }

  const slotSpecimens = getSlotSpecimens(fl);
  const filled = slotSpecimens.filter(Boolean);
  stage.classList.remove("state-idle", "state-brewing", "state-miracle");

  if (fl.status === "idle") {
    stage.classList.add("state-idle");
    phaseBadge.textContent = isFeverActive() ? "BLOOD MOON" : "STANDBY";
    resHud.classList.add("hidden");
    appraisal.classList.add("hidden");
    controls.classList.remove("hidden");
    dragHint.classList.add("hidden");

    if (lastStageSpecimenKey !== null) {
      stage3D.clearSpecimen();
      lastStageSpecimenKey = null;
    }
    stage3D.setBrewing(false);
    stage3D.setSlots(filled);

    const analysis = filled.length >= 2 ? D.analyzeInputs(filled) : null;
    renderVectorHUD(filled, analysis);

    recipeHint.className = "recipe-hint";
    const synthBtn = document.getElementById("btn-synthesize");
    const synthText = document.getElementById("btn-synthesize-text");

    if (filled.length < 2) {
      recipeHint.textContent = "下のトレイから素材を2〜4個選択";
      synthBtn.disabled = true;
      synthText.textContent = "蒸留を開始";
    } else if (analysis.matchedRecipe) {
      const rec = analysis.matchedRecipe;
      const outItem = D.ITEMS[rec.result];
      const catCount = analysis.catalysts.length;
      const catStr = catCount > 0 ? `＋触媒${catCount}` : "";
      if (STATE.dex[rec.result]) {
        recipeHint.textContent = `固有：${outItem.name}${catStr}`;
        recipeHint.classList.add("known");
      } else {
        recipeHint.textContent = `未知の固有反応が共鳴中…${catStr}`;
        recipeHint.classList.add("unknown-spark");
      }
      synthBtn.disabled = false;
      synthText.textContent = catCount > 0 ? `触媒強化で蒸留 (${filled.length})` : "蒸留を開始";
    } else {
      const topCand = analysis.previewCandidates[0];
      const hasUnknown = analysis.previewCandidates.some((c) => !STATE.dex[c.itemId]);
      if (hasUnknown) {
        recipeHint.textContent = `深層ベクトル共鳴：未知の物質（予想T${Math.round(analysis.targetTier)}）`;
        recipeHint.classList.add("unknown-spark");
      } else if (topCand) {
        recipeHint.textContent = `深層ベクトル共鳴：${D.ITEMS[topCand.itemId].name}系 ほか`;
        recipeHint.classList.add("vector-mode");
      }
      synthBtn.disabled = false;
      synthText.textContent = `ベクトル錬成 (${filled.length})`;
    }

    for (let i = 0; i < 4; i++) renderSlotCell(i, slotSpecimens[i]);
    document.getElementById("btn-repeat").disabled = !STATE.lastInputs;
    renderTray();
  } else if (fl.status === "brewing" || fl.status === "revealing") {
    stage.classList.add("state-brewing");
    phaseBadge.textContent = fl.status === "revealing" ? "ASCENSION" : "TRANSMUTING";
    recipeHint.className = "recipe-hint unknown-spark";
    recipeHint.textContent = fl.status === "revealing" ? "結晶が境界を超えている…" : "画面タップで魔力を共鳴注入";
    resHud.classList.toggle("hidden", fl.status === "revealing");
    appraisal.classList.add("hidden");
    controls.classList.add("hidden");
    dragHint.classList.add("hidden");
    vecHud.classList.add("hidden");

    if (lastStageSpecimenKey !== null) {
      stage3D.clearSpecimen();
      lastStageSpecimenKey = null;
    }
    stage3D.setSlots(fl.brewingSpecimens);
    stage3D.setBrewing(true, fl.flameTier);
  } else if (fl.status === "ready" && fl.result) {
    const sp = fl.result.specimen;
    const item = D.ITEMS[sp.itemId];
    if (sp.rank === "S" || item.goal || fl.result.isVariant) stage.classList.add("state-miracle");
    phaseBadge.textContent = "CRYSTALLIZED";
    recipeHint.className = "recipe-hint known";
    recipeHint.textContent = fl.result.sublimatedCount > 0 ? `昇華 +${fl.result.sublimatedCount}` : "鑑定完了";
    resHud.classList.add("hidden");
    controls.classList.add("hidden");
    vecHud.classList.add("hidden");
    appraisal.classList.remove("hidden");
    dragHint.classList.remove("hidden");

    const spKey = `${fl.id}|${sp.uid}|${sp.itemId}|${sp.mutation || ""}`;
    if (lastStageSpecimenKey !== spKey) {
      stage3D.showSpecimen(sp.itemId, sp.mutation);
      lastStageSpecimenKey = spKey;
    }
    renderAppraisalCard(fl.result);
  }
}

function renderAppraisalCard(res) {
  const sp = res.specimen;
  const item = D.ITEMS[sp.itemId];
  const rankBadge = document.getElementById("res-rank-badge");
  rankBadge.className = `rank-mark rank-${sp.rank}`;
  rankBadge.textContent = sp.rank;

  document.getElementById("res-tier-badge").textContent = item.tier === 0 ? "残滓" : `T${item.tier}`;

  const modeBadge = document.getElementById("res-mode-badge");
  if (res.mode === "vector") {
    modeBadge.textContent = `VECTOR ${Math.round((res.similarity || 0.7) * 100)}%`;
    modeBadge.classList.remove("hidden");
  } else if (res.mode === "catalyst") {
    modeBadge.textContent = `CATALYST +${res.catalystCount}`;
    modeBadge.classList.remove("hidden");
  } else {
    modeBadge.classList.add("hidden");
  }

  document.getElementById("res-variant-badge").classList.toggle("hidden", !res.isVariant);
  document.getElementById("res-new-badge").classList.toggle("hidden", !res.isNew);
  document.getElementById("res-purity").textContent = `純度 ${sp.purity.toFixed(1)}%`;
  document.getElementById("res-name").textContent = item.name;

  const mutEl = document.getElementById("res-mutation");
  if (sp.mutation && D.MUTATIONS[sp.mutation]) {
    const m = D.MUTATIONS[sp.mutation];
    mutEl.textContent = `変異特性：${m.name}（価値 ×${m.mult}）`;
    mutEl.classList.remove("hidden");
  } else {
    mutEl.classList.add("hidden");
  }

  document.getElementById("res-desc").textContent = item.desc;
  const price = getSpecimenPrice(sp);
  document.getElementById("res-price").textContent = `${price.toLocaleString()} G`;
  document.getElementById("btn-sell-now").textContent = `即売却 (+${price.toLocaleString()}G)`;

  const subBtn = document.getElementById("btn-sublimate");
  const canSub = sp.itemId !== "ash" && res.sublimatedCount < 2 && !(sp.rank === "S" && sp.mutation);
  subBtn.classList.toggle("hidden", !canSub);
  if (canSub) {
    const odds = getSublimateSuccessChance(res.sublimatedCount);
    document.getElementById("sublimate-odds").textContent =
      `成功 ${Math.round(odds * 100)}%：ランク＆変異率上昇 ／ 失敗：美しい灰に転落`;
  }
}

function getSublimateSuccessChance(count) {
  const speedBonus = (STATE.upgrades.speed || 0) * 0.03;
  const feverBonus = isFeverActive() ? 0.12 : 0;
  const base = count === 0 ? 0.62 : 0.42;
  return Math.min(0.88, base + speedBonus + feverBonus);
}

// =========================================================
// 7. 蒸留スタート・臨界タップ注入・プチュン＆段階昇格
// =========================================================
function startDistillation() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") return;
  const filled = getSlotSpecimens(fl).filter(Boolean);
  if (filled.length < 2) return;

  STATE.lastInputs = filled.map((s) => s.itemId);
  if (filled.length >= 3) STATE.stats.multiCrafted = (STATE.stats.multiCrafted || 0) + 1;

  // 素材消費
  const usedUids = new Set(filled.map((s) => s.uid));
  STATE.inventory = STATE.inventory.filter((x) => !usedUids.has(x.uid));
  STATE.showcase = STATE.showcase.map((s) => (usedUids.has(s) ? null : s));

  const fever = isFeverActive();
  const boostedUpgrades = fever
    ? { ...STATE.upgrades, burner: (STATE.upgrades.burner || 0) + 2, coil: (STATE.upgrades.coil || 0) + 3 }
    : STATE.upgrades;

  const outcome = D.resolveSynthesis(filled, boostedUpgrades, getAtelierRankInfo().rank);
  const speedLv = STATE.upgrades.speed || 0;
  const baseDur = Math.max(1500, 3000 - speedLv * 320);
  const duration = fever ? Math.round(baseDur * 0.62) : baseDur;

  fl.status = "brewing";
  fl.brewingSpecimens = filled;
  fl.startTime = Date.now();
  fl.duration = duration;
  fl.resonanceTaps = 0;
  fl.resonanceTier = 0;
  fl.pendingOutcome = outcome;
  fl.flameTier = fever ? "violet" : "amber";
  fl.slots = [null, null, null, null];

  document.getElementById("resonance-tier-label").textContent = "TAP TO RESONATE";
  document.getElementById("brew-progress-text").textContent = "オーラを収束中…";

  AudioFX.brewStart();
  haptic(18);
  saveState();
  renderHeader();
  renderAtelier();

  clearFlaskTimers(fl);
  fl.timers.push(setTimeout(() => {
    if (fl.status !== "brewing") return;
    concludeBrewWithDrama(fl);
  }, duration));
}

function handleResonanceTap(clientX, clientY) {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "brewing") return;

  fl.resonanceTaps += 1;
  const taps = fl.resonanceTaps;

  const tierLevels = [
    { min: 0,  name: "RESONANCE I",   flame: "azure",    hex: 0x6ed6ff, css: "#6ed6ff" },
    { min: 3,  name: "RESONANCE II",  flame: "violet",   hex: 0xd8a6ff, css: "#d8a6ff" },
    { min: 6,  name: "RESONANCE III", flame: "platinum", hex: 0xf7e6b2, css: "#f7e6b2" },
    { min: 10, name: "OVERDRIVE",     flame: "platinum", hex: 0xffffff, css: "#ffffff" },
  ];

  let cur = tierLevels[0];
  for (let i = 0; i < tierLevels.length; i++) {
    if (taps >= tierLevels[i].min) { cur = tierLevels[i]; fl.resonanceTier = i + 1; }
  }

  fl.flameTier = cur.flame;
  stage3D.setBrewing(true, cur.flame);
  stage3D.pulseResonance(fl.resonanceTier, cur.hex);

  document.getElementById("resonance-tier-label").textContent = `${cur.name} (${taps})`;
  document.getElementById("brew-progress-text").textContent = taps >= 10 ? "極限共鳴・品質＆変異ボーナス最大！" : `共鳴注入中… +${Math.min(10, taps) * 2}%`;

  AudioFX.resonateTap(taps);
  haptic(10);
  if (clientX && clientY) FX.burst(clientX, clientY, cur.css, 10);
}

function concludeBrewWithDrama(fl) {
  const outcome = fl.pendingOutcome;
  if (!outcome) return;

  // タップ共鳴ボーナスをリアルに反映（最大10タップでランク・変異率上昇）
  const taps = Math.min(12, fl.resonanceTaps);
  let finalRankKey = outcome.rankKey;
  let finalMutation = outcome.mutation;
  let tapAscended = false;

  if (taps >= 4) {
    const curIdx = D.RANK_MAP[finalRankKey].idx;
    const upChance = Math.min(0.65, taps * 0.048 + (isFeverActive() ? 0.18 : 0));
    if (curIdx > 0 && Math.random() < upChance) {
      finalRankKey = D.RANKS[curIdx - 1].key;
      tapAscended = true;
    }
    if (!finalMutation && Math.random() < taps * 0.028) {
      const keys = Object.keys(D.MUTATIONS);
      finalMutation = keys[Math.floor(Math.random() * keys.length)];
    }
  }

  const specimen = makeSpecimen(outcome.itemId, finalRankKey, finalMutation);
  const item = D.ITEMS[specimen.itemId];

  fl.result = {
    specimen,
    isVariant: outcome.isVariant,
    isMiracle: outcome.isMiracle || tapAscended,
    isReversal: outcome.isReversal,
    mode: outcome.mode,
    similarity: outcome.similarity,
    catalystCount: outcome.catalystCount,
    sublimatedCount: 0,
    isNew: !STATE.dex[specimen.itemId],
  };

  const isViewing = activeFlaskIdx === fl.id && activeTab === "atelier";
  if (!isViewing) {
    finalizeBrewResult(fl, false);
    return;
  }

  fl.status = "revealing";
  renderAtelier();

  const shouldBlackout = Boolean(item.goal || (specimen.rank === "S" && (outcome.isReversal || Math.random() < 0.65)) || (outcome.isVariant && Math.random() < 0.45));
  const finalIdx = D.RANK_MAP[specimen.rank].idx;
  const shouldRankBreak = !shouldBlackout && finalIdx <= 1 && (tapAscended || outcome.isMiracle || Math.random() < 0.48);

  if (shouldBlackout) {
    const label = item.goal ? "MAGNUM OPUS" : outcome.isVariant ? "RARE VARIANT" : "RANK S CRITICAL";
    playBlackoutSequence(label, () => finalizeBrewResult(fl, true));
  } else if (shouldRankBreak) {
    const startIdx = Math.min(4, finalIdx + (finalIdx === 0 ? 3 : 2));
    playRankBreakSequence(D.RANKS[startIdx].key, specimen.rank, () => finalizeBrewResult(fl, true));
  } else {
    finalizeBrewResult(fl, true);
  }
}

function finalizeBrewResult(fl, isViewing) {
  fl.status = "ready";
  fl.brewingSpecimens = [];
  fl.pendingOutcome = null;
  const res = fl.result;
  const sp = res.specimen;
  const item = D.ITEMS[sp.itemId];

  res.isNew = recordDexObject(STATE.dex, sp);
  STATE.stats.totalCrafted += 1;
  if (res.mode === "vector") STATE.stats.totalVectorCrafts += 1;
  if (res.isVariant) STATE.stats.totalVariants += 1;
  if (res.isMiracle || res.isReversal) STATE.stats.totalMiracles += 1;

  // フィーバーゲージ加算
  addFeverGauge(18 + (res.isVariant ? 12 : 0) + (sp.rank === "S" ? 14 : 0));
  saveState();

  if (isViewing) {
    stage3D.triggerRevealFlash(parseInt((item.glow || "#f7e6b2").slice(1), 16));
    AudioFX.reveal(sp.rank, res.isVariant, !!item.goal);
    FX.stageBurst(item.glow || "#f7e6b2", item.goal ? 72 : sp.rank === "S" ? 54 : 30);
    if (sp.rank === "S" || item.goal) haptic([25, 40, 55]);

    if (item.goal) showCutin("MAGNUM OPUS", item.name);
    else if (res.isVariant && res.isNew) showCutin("NEW RARE VARIANT", item.name);
  } else {
    toast(`炉 ${["I", "II", "III"][fl.id]} の蒸留が完了しました`);
  }

  renderHeader();
  renderAtelier();
  checkAtelierRankUp();
}

// 蒸留プログレス＆フィーバータイマー更新ループ
setInterval(() => {
  // フィーバー終了監視
  if (feverEndsAt > 0 && Date.now() >= feverEndsAt) {
    feverEndsAt = 0;
    document.body.classList.remove("fever-active");
    stage3D.setFever(false);
    renderHeader();
    toast("紅月フィーバーが終了しました");
  } else if (isFeverActive()) {
    renderHeader();
  }

  // アクティブ炉の進捗を3Dとバーへ反映
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status === "brewing" && activeTab === "atelier") {
    const p = Math.min(1, (Date.now() - fl.startTime) / fl.duration);
    stage3D.setBrewProgress(p);
    document.getElementById("brew-progress-fill").style.width = `${(p * 100).toFixed(1)}%`;
  }
}, 50);

// 再蒸留（昇華）
function handleSublimate() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  const res = fl.result;
  const sp = res.specimen;
  const odds = getSublimateSuccessChance(res.sublimatedCount);
  const stage = document.getElementById("alchemy-stage");

  STATE.stats.totalSublimated += 1;
  stage.classList.add("shake");
  setTimeout(() => stage.classList.remove("shake"), 380);

  if (Math.random() < odds) {
    const curIdx = D.RANK_MAP[sp.rank].idx;
    const jump = Math.random() < 0.28 ? 2 : 1;
    const nextRank = D.RANKS[Math.max(0, curIdx - jump)].key;
    sp.rank = nextRank;
    sp.purity = Math.max(sp.purity, randomPurityForRank(nextRank));
    if (!sp.mutation && Math.random() < 0.5 + (STATE.upgrades.coil || 0) * 0.05) {
      const keys = Object.keys(D.MUTATIONS);
      sp.mutation = keys[Math.floor(Math.random() * keys.length)];
    }
    res.sublimatedCount += 1;
    recordDexObject(STATE.dex, sp);
    addFeverGauge(14);
    stage3D.triggerRevealFlash(0xd8a6ff);
    AudioFX.reveal(sp.rank, true, sp.rank === "S");
    haptic([20, 35, 45]);
    FX.stageBurst("#d8a6ff", 48);
    toast(`昇華成功 — ランク ${sp.rank}${sp.mutation ? `・${D.MUTATIONS[sp.mutation].name}` : ""}`);
  } else {
    res.specimen = makeSpecimen("ash", Math.random() < 0.35 ? "C" : "D", null);
    res.isVariant = false;
    res.isNew = recordDexObject(STATE.dex, res.specimen);
    res.sublimatedCount = 99;
    AudioFX.fail();
    haptic(60);
    FX.stageBurst("#8a90a2", 22);
    toast("昇華に失敗…『美しい灰』へ砕け散った");
  }

  lastStageSpecimenKey = null;
  saveState();
  renderHeader();
  renderAtelier();
}

function keepCurrentResult() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  if (STATE.inventory.length >= getCabinetCap()) return toast("標本棚が満杯です。売却するか増築してください");
  STATE.inventory.unshift(fl.result.specimen);
  fl.status = "idle";
  fl.result = null;
  AudioFX.tap();
  saveState();
  renderHeader();
  renderAtelier();
  toast("標本棚へ収めました");
}

function sellCurrentResult() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  const price = getSpecimenPrice(fl.result.specimen);
  STATE.gold += price;
  STATE.stats.totalEarned += price;
  fl.status = "idle";
  fl.result = null;
  AudioFX.coin();
  saveState();
  renderHeader();
  renderAtelier();
  toast(`売却しました (+${price.toLocaleString()} G)`);
}

function applyItemIdsToActiveFlask(itemIds) {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") {
    toast("表示中の炉は稼働中です。空いている炉を選んでください");
    return false;
  }
  const pickedUids = [];
  const used = new Set();
  for (const id of itemIds.slice(0, 4)) {
    const cands = STATE.inventory
      .filter((x) => x.itemId === id && !used.has(x.uid))
      .sort((a, b) => D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score);
    if (!cands.length) {
      toast(`手持ちの「${D.ITEMS[id]?.name || id}」が不足しています`);
      return false;
    }
    used.add(cands[0].uid);
    pickedUids.push(cands[0].uid);
  }
  fl.slots = [pickedUids[0] || null, pickedUids[1] || null, pickedUids[2] || null, pickedUids[3] || null];
  AudioFX.tap();
  renderAtelier();
  return true;
}

function handleForage() {
  const now = Date.now();
  if (now < forageCooldownUntil) {
    toast(`夜霧が晴れるまであと ${Math.ceil((forageCooldownUntil - now) / 1000)} 秒`);
    return;
  }
  if (STATE.inventory.length >= getCabinetCap()) return toast("標本棚が満杯です");
  const ar = getAtelierRankInfo().rank;
  const pool = D.RAW_ITEMS.filter((x) => x.tier === 1 && (x.unlock || 1) <= ar);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const rank = Math.random() < 0.18 ? "B" : Math.random() < 0.58 ? "C" : "D";
  const sp = makeSpecimen(chosen.id, rank);
  STATE.inventory.unshift(sp);
  recordDexObject(STATE.dex, sp);
  forageCooldownUntil = now + 2600;
  AudioFX.tap();
  saveState();
  renderHeader();
  renderAtelier();
  toast(`夜の採取：${chosen.name} (${rank})`);
  checkAtelierRankUp();
}

// =========================================================
// 8. TAB 2: 導線（ロードマップツリー）
// =========================================================
function countOwned(itemId) {
  return STATE.inventory.filter((x) => x.itemId === itemId).length;
}

function renderRoadmap() {
  const stages = ROADMAP_ROUTES[activeRoute] || [];
  const wrap = document.getElementById("roadmap-tree");

  wrap.innerHTML = stages.map((st) => {
    const nodesHtml = st.ids.map((id) => {
      const it = D.ITEMS[id];
      if (!it) return "";
      const found = Boolean(STATE.dex[id]);
      const recs = D.RESULT_TO_RECIPES[id] || [];
      const rec = recs[0];

      let craftable = false;
      let formulaHtml = "特殊入手";
      let setAttr = "";

      if (rec) {
        const nameA = D.ITEMS[rec.a].name;
        const nameB = D.ITEMS[rec.b].name;
        const hasA = countOwned(rec.a) >= (rec.a === rec.b ? 2 : 1);
        const hasB = countOwned(rec.b) >= (rec.a === rec.b ? 2 : 1);
        craftable = hasA && hasB;
        setAttr = `data-rm-recipe="${rec.a}__${rec.b}"`;

        const clsA = hasA ? "rm-ing-ok" : "rm-ing-miss";
        const clsB = hasB ? "rm-ing-ok" : "rm-ing-miss";
        formulaHtml = `<span class="${clsA}">${nameA}</span> ＋ <span class="${clsB}">${nameB}</span>${rec.isVariantDrop ? "（低確率亜種）" : ""}`;
      }

      const cls = [
        "rm-node",
        craftable ? "craftable" : "",
        found ? "discovered" : "",
        it.goal ? "is-goal" : "",
      ].filter(Boolean).join(" ");

      const actionLabel = craftable ? "SET" : found ? "済" : "詳細";

      return `
        <div class="${cls}" data-rm-id="${id}" ${craftable ? setAttr : ""}>
          <div class="rm-icon">${renderItemThumbHTML(id, { size: 42, unknown: !found && !craftable })}</div>
          <div class="rm-info">
            <div class="rm-name-row">
              <span class="rm-name">${found || craftable || it.goal ? it.name : (it.secret ? "？？？ (裏)" : it.name)}</span>
              ${found ? `<span class="rank-${STATE.dex[id].bestRank}" style="font-family:var(--font-display);font-size:12px;font-weight:700;">${STATE.dex[id].bestRank}</span>` : ""}
            </div>
            <div class="rm-formula">${formulaHtml}</div>
          </div>
          <span class="rm-action">${actionLabel}</span>
        </div>
      `;
    }).join("");

    return `
      <div class="rm-stage-block">
        <div class="rm-stage-head">${st.label}</div>
        <div class="rm-nodes">${nodesHtml}</div>
      </div>
    `;
  }).join("");
}

// =========================================================
// 9. TAB 3: 市場（リスト形式）
// =========================================================
function renderMarket() {
  renderMarketMaterials();
  renderMarketCrates();
  renderMarketUpgrades();
}

function renderMarketMaterials() {
  const ar = getAtelierRankInfo().rank;
  const baseItems = D.RAW_ITEMS.filter((x) => x.tier === 1);
  const wrap = document.getElementById("market-materials-list");

  wrap.innerHTML = baseItems.map((it) => {
    const locked = (it.unlock || 1) > ar;
    const owned = countOwned(it.id);
    const price5 = Math.round(it.buy * 5 * 0.92);
    return `
      <div class="list-row ${locked ? "locked" : ""}">
        <div class="list-icon">${renderItemThumbHTML(it.id, { size: 44, unknown: locked })}</div>
        <div class="list-body">
          <div class="list-title-row">
            <span class="list-title">${locked ? "？？？" : it.name}</span>
            <span class="list-cat">${it.cat}</span>
          </div>
          <div class="list-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[it.unlock - 1].roman} で解禁` : `${it.desc}（所持 ${owned}）`}</div>
        </div>
        <div class="list-actions">
          <button class="buy-btn" data-buy-mat="${it.id}" data-qty="1" ${locked || STATE.gold < it.buy ? "disabled" : ""}>${it.buy} G</button>
          ${!locked ? `<button class="buy-btn buy-btn-sub" data-buy-mat="${it.id}" data-qty="5" ${STATE.gold < price5 ? "disabled" : ""}>×5 (${price5}G)</button>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function buyMaterial(itemId, qty) {
  const it = D.ITEMS[itemId];
  if (!it) return;
  const cost = qty === 5 ? Math.round(it.buy * 5 * 0.92) : it.buy * qty;
  if (STATE.gold < cost) return toast("金貨が足りません");
  if (STATE.inventory.length + qty > getCabinetCap()) return toast("標本棚に空きがありません");

  STATE.gold -= cost;
  const ranks = [];
  for (let i = 0; i < qty; i++) {
    const sp = makeSpecimen(itemId, rollShopRank(4));
    STATE.inventory.unshift(sp);
    recordDexObject(STATE.dex, sp);
    ranks.push(sp.rank);
  }
  AudioFX.coin();
  saveState();
  renderHeader();
  renderMarketMaterials();
  toast(`${it.name} ×${qty} 仕入れ完了 (${ranks.join("/")})`);
  checkAtelierRankUp();
}

function renderMarketCrates() {
  const ar = getAtelierRankInfo().rank;
  const wrap = document.getElementById("market-crates-list");
  wrap.innerHTML = D.CRATES.map((cr) => {
    const locked = cr.reqRank > ar;
    return `
      <div class="list-row ${locked ? "locked" : ""}">
        <div class="list-icon" style="font-family:var(--font-display);font-size:22px;color:var(--gold);">◇</div>
        <div class="list-body">
          <div class="list-title-row">
            <span class="list-title">${cr.name}</span>
            <span class="list-cat">${cr.pulls}個入</span>
          </div>
          <div class="list-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[cr.reqRank - 1].roman} で解禁` : cr.desc}</div>
        </div>
        <div class="list-actions">
          <button class="buy-btn" data-buy-crate="${cr.id}" ${locked || STATE.gold < cr.price ? "disabled" : ""}>${cr.price.toLocaleString()} G</button>
        </div>
      </div>
    `;
  }).join("");
}

function buyCrate(crateId) {
  const cr = D.CRATES.find((x) => x.id === crateId);
  if (!cr) return;
  if (STATE.gold < cr.price) return toast("金貨が足りません");
  if (STATE.inventory.length + cr.pulls > getCabinetCap()) return toast("標本棚に空きがありません");

  const ar = getAtelierRankInfo().rank;
  const basePool = D.RAW_ITEMS.filter((x) => x.tier === 1 && (x.unlock || 1) <= ar);
  const t2Pool = D.RAW_ITEMS.filter((x) => x.tier === 2);
  const t3VarPool = D.RAW_ITEMS.filter((x) => x.tier === 3 && x.variant);

  STATE.gold -= cr.price;
  const pulled = [];
  for (let i = 0; i < cr.pulls; i++) {
    let chosen;
    const roll = Math.random();
    if (cr.pool === "astral_mix" && roll < 0.28 && t3VarPool.length) {
      chosen = t3VarPool[Math.floor(Math.random() * t3VarPool.length)];
    } else if (cr.pool !== "base_high" && roll < 0.56) {
      chosen = t2Pool[Math.floor(Math.random() * t2Pool.length)];
    } else {
      chosen = basePool[Math.floor(Math.random() * basePool.length)];
    }
    const rank = rollShopRank(cr.minRankIdx);
    const mut = Math.random() < (cr.pool === "astral_mix" ? 0.32 : 0.12)
      ? Object.keys(D.MUTATIONS)[Math.floor(Math.random() * 5)]
      : null;
    const sp = makeSpecimen(chosen.id, rank, mut);
    STATE.inventory.unshift(sp);
    recordDexObject(STATE.dex, sp);
    pulled.push(sp);
  }

  AudioFX.reveal("A", pulled.some((p) => D.ITEMS[p.itemId].variant), false);
  FX.burst(window.innerWidth / 2, window.innerHeight * 0.35, "#f7e6b2", 44);
  saveState();
  renderHeader();
  renderMarketCrates();

  stopDetail3D();
  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero" style="margin-bottom:10px;">
      <div class="panel-title-en">CRATE OPENED</div>
      <div class="modal-title">${cr.name}</div>
    </div>
    <div class="clean-list">
      ${pulled.map((sp) => {
        const it = D.ITEMS[sp.itemId];
        return `
          <div class="list-row">
            <div class="list-icon">${renderItemThumbHTML(sp.itemId, { size: 42, mutation: sp.mutation })}</div>
            <div class="list-body">
              <div class="list-title-row">
                <span class="rank-${sp.rank}" style="font-family:var(--font-display);font-size:15px;font-weight:700;">${sp.rank}</span>
                <span class="list-title">${it.name}</span>
                ${it.variant ? `<span class="micro-tag tag-var">VARIANT</span>` : ""}
              </div>
              <div class="list-desc">純度 ${sp.purity.toFixed(1)}%${sp.mutation ? ` / 変異：${D.MUTATIONS[sp.mutation].name}` : ""}</div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
  openModal("detail-modal");
  checkAtelierRankUp();
}

function renderMarketUpgrades() {
  const wrap = document.getElementById("market-upgrades-list");
  wrap.innerHTML = D.UPGRADES.map((u) => {
    const lv = STATE.upgrades[u.id] || 0;
    const isMax = lv + 1 >= u.maxLv;
    const nextCost = isMax ? 0 : u.costs[lv + 1];
    return `
      <div class="list-row">
        <div class="list-icon" style="font-family:var(--font-display);font-size:15px;color:var(--gold-glow);">Lv.${lv + 1}</div>
        <div class="list-body">
          <div class="list-title-row">
            <span class="list-title">${u.name}</span>
            <span class="list-cat">${u.titles[lv]}</span>
          </div>
          <div class="list-desc">
            ${u.desc}
            ${!isMax ? `<br><span style="color:var(--gold-glow);">次段階：${u.titles[lv + 1]}</span>` : ""}
          </div>
        </div>
        <div class="list-actions">
          <button class="buy-btn" data-buy-upg="${u.id}" ${isMax || STATE.gold < nextCost ? "disabled" : ""}>
            ${isMax ? "MAX" : `${nextCost.toLocaleString()} G`}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function buyUpgrade(upgId) {
  const u = D.UPGRADES.find((x) => x.id === upgId);
  if (!u) return;
  const lv = STATE.upgrades[upgId] || 0;
  if (lv + 1 >= u.maxLv) return;
  const cost = u.costs[lv + 1];
  if (STATE.gold < cost) return toast("金貨が足りません");

  STATE.gold -= cost;
  STATE.upgrades[upgId] = lv + 1;
  AudioFX.reveal("A", false, false);
  saveState();
  renderHeader();
  renderMarketUpgrades();
  renderFlaskTabs();
  toast(`工房改装：「${u.titles[lv + 1]}」へ強化しました`);
}

// =========================================================
// 10. TAB 4: 図鑑（見やすいTier別2列カタログ）
// =========================================================
function renderItemVectorPillsHTML(itemId) {
  const v = D.VECTORS[itemId];
  if (!v) return "";
  return D.VISIBLE_AXES
    .map((ax) => ({ ...ax, val: v[ax.idx] }))
    .filter((ax) => ax.val > 0.2)
    .sort((a, b) => b.val - a.val)
    .slice(0, 3)
    .map((ax) => `
      <span class="vec-pill" style="--vp-col:${ax.color};">
        <span>${ax.label}</span>
        <span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span>
      </span>
    `).join("");
}

function renderGrimoire() {
  const all = D.RAW_ITEMS;
  const foundKeys = Object.keys(STATE.dex);
  const sCount = foundKeys.filter((k) => STATE.dex[k].bestRank === "S").length;
  const totalVar = all.filter((x) => x.variant || x.secret).length;
  const foundVar = all.filter((x) => (x.variant || x.secret) && STATE.dex[x.id]).length;

  document.getElementById("dex-found-count").textContent = `${foundKeys.length} / ${all.length}`;
  document.getElementById("dex-s-count").textContent = `${sCount}`;
  document.getElementById("dex-variant-count").textContent = `${foundVar} / ${totalVar}`;

  const filtered = all.filter((it) => {
    const found = Boolean(STATE.dex[it.id]);
    if (activeDexFilter === "all") return true;
    if (activeDexFilter === "discovered") return found;
    if (activeDexFilter === "unknown") return !found;
    if (activeDexFilter === "variant") return Boolean(it.variant || it.secret);
    if (activeDexFilter === "5") return it.tier >= 5 || it.goal;
    return String(it.tier) === activeDexFilter;
  });

  const listEl = document.getElementById("dex-list");
  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-state">該当する項目がありません</div>`;
    return;
  }

  // Tierごとにグルーピングして美術館カタログ表示
  const tierGroups = [
    { key: "5", title: "MAGNUM OPUS — 大業・創世", match: (x) => x.tier >= 5 },
    { key: "4", title: "TIER IV — 大錬成・裏秘宝", match: (x) => x.tier === 4 },
    { key: "3", title: "TIER III — 二次加工・貴金属", match: (x) => x.tier === 3 },
    { key: "2", title: "TIER II — 一次精製・抽出", match: (x) => x.tier === 2 },
    { key: "1", title: "TIER I — 基礎素材", match: (x) => x.tier === 1 },
    { key: "0", title: "RESIDUE — 残滓", match: (x) => x.tier === 0 },
  ];

  // 通常は見やすい昇順（T1→T5）で並べる
  const orderedGroups = [...tierGroups].reverse();

  listEl.innerHTML = orderedGroups.map((g) => {
    const items = filtered.filter(g.match);
    if (items.length === 0) return "";
    const foundInGroup = items.filter((x) => STATE.dex[x.id]).length;
    const cardsHtml = items.map((it) => {
      const rec = STATE.dex[it.id];
      const found = Boolean(rec);
      const cls = [
        "dex-entry",
        found ? "" : "unknown",
        it.variant || it.secret ? "is-variant" : "",
        it.goal ? "is-goal" : "",
      ].filter(Boolean).join(" ");

      return `
        <div class="${cls}" data-dex-id="${it.id}">
          <div class="dex-thumb">${renderItemThumbHTML(it.id, { size: 42, unknown: !found })}</div>
          <div class="dex-meta">
            <div class="dex-title">${found ? it.name : "？？？"}</div>
            <div class="dex-sub">
              ${found ? `<span class="rank-${rec.bestRank}" style="font-family:var(--font-display);font-weight:700;">${rec.bestRank}</span>` : ""}
              <span>${found ? it.cat : (it.variant ? "レア亜種" : it.secret ? "裏レシピ" : it.cat)}</span>
            </div>
          </div>
        </div>
      `;
    }).join("");

    return `
      <div>
        <div class="dex-section-head">
          <span>${g.title}</span>
          <span>${foundInGroup} / ${items.length}</span>
        </div>
        <div class="dex-grid-2">${cardsHtml}</div>
      </div>
    `;
  }).join("");
}

function openDexDetail(itemId) {
  const it = D.ITEMS[itemId];
  if (!it) return;
  const rec = STATE.dex[itemId];
  const found = Boolean(rec);
  const recipes = D.RESULT_TO_RECIPES[itemId] || [];

  const recipeHtml = recipes.length === 0
    ? `<div class="detail-box" style="grid-column:1/-1;"><div class="detail-box-label">入手方法</div><div class="detail-box-val">${it.tier === 1 ? "市場の素材仕入れ ／ 夜の採取" : "昇華失敗時の副産物"}</div></div>`
    : recipes.map((r) => {
        const nameA = STATE.dex[r.a] ? D.ITEMS[r.a].name : "？？？";
        const nameB = STATE.dex[r.b] ? D.ITEMS[r.b].name : "？？？";
        const canSet = found || (STATE.dex[r.a] && STATE.dex[r.b]);
        return `
          <div class="detail-box" style="grid-column:1/-1;">
            <div class="detail-box-label">${r.isVariantDrop ? "レア亜種として発現する固有レシピ" : "固有調合レシピ"}</div>
            <div class="detail-box-val" style="font-size:12.5px;">
              ${found ? `${D.ITEMS[r.a].name} ＋ ${D.ITEMS[r.b].name}` : (r.hint || `${nameA} ＋ ${nameB}`)}
            </div>
            ${canSet ? `<button class="btn btn-subtle" style="margin-top:8px;width:100%;padding:7px;font-size:11.5px;" data-set-recipe="${r.a}__${r.b}">この配合を調合台にセット</button>` : ""}
          </div>
        `;
      }).join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport">
        <span class="detail-3d-hint">DRAG TO INSPECT</span>
      </div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:6px;">
        <span class="micro-tag">T${it.tier}</span>
        <span class="micro-tag">${it.cat}</span>
        ${it.variant ? `<span class="micro-tag tag-var">VARIANT</span>` : ""}
        ${it.secret ? `<span class="micro-tag tag-var">SECRET</span>` : ""}
        ${it.goal ? `<span class="micro-tag tag-new">MAGNUM OPUS</span>` : ""}
      </div>
      <div class="res-name">${found ? it.name : "未発見の物質"}</div>
      ${found ? `<div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>` : ""}
      <p class="res-desc">${found ? it.desc : "未記録の物質です。「導線」タブや下のヒント、自由ベクトル錬成から探ってみてください。"}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box">
        <div class="detail-box-label">最高ランク / 純度</div>
        <div class="detail-box-val">${found ? `${rec.bestRank} (${rec.bestPurity.toFixed(1)}%)` : "—"}</div>
      </div>
      <div class="detail-box">
        <div class="detail-box-label">基本査定額</div>
        <div class="detail-box-val" style="color:var(--gold-glow);">${found ? `${it.price.toLocaleString()} G` : "—"}</div>
      </div>
      ${recipeHtml}
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => {
    mountDetail3D(document.getElementById("detail-3d-viewport"), it.id, null, !found);
  });
}

// =========================================================
// 11. TAB 5: 標本棚（ヴンダーカンマー）
// =========================================================
function renderCabinet() {
  document.getElementById("cabinet-used").textContent = STATE.inventory.length;
  document.getElementById("cabinet-max").textContent = getCabinetCap();

  const showcaseRow = document.getElementById("showcase-row");
  showcaseRow.innerHTML = [0, 1, 2].map((idx) => {
    const uid = STATE.showcase[idx];
    const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
    if (!sp) return `<div class="showcase-slot"><span class="showcase-empty">CASE ${["I", "II", "III"][idx]}</span></div>`;
    const it = D.ITEMS[sp.itemId];
    return `
      <div class="showcase-slot" data-specimen-uid="${sp.uid}">
        <span class="dome-rank rank-${sp.rank}">${sp.rank}</span>
        ${renderItemThumbHTML(sp.itemId, { size: 58, mutation: sp.mutation })}
        <div class="dome-name" style="padding:0 6px;">${it.name}</div>
      </div>
    `;
  }).join("");

  const sortMode = document.getElementById("cabinet-sort").value;
  const sorted = [...STATE.inventory].sort((a, b) => {
    if (sortMode === "rank") return D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.purity - a.purity;
    if (sortMode === "tier") return D.ITEMS[b.itemId].tier - D.ITEMS[a.itemId].tier || D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score;
    if (sortMode === "price") return getSpecimenPrice(b) - getSpecimenPrice(a);
    return b.createdAt - a.createdAt;
  });

  const grid = document.getElementById("cabinet-grid");
  if (sorted.length === 0) {
    grid.innerHTML = `<div class="empty-state">標本棚は空です。</div>`;
    return;
  }

  grid.innerHTML = sorted.map((sp) => {
    const it = D.ITEMS[sp.itemId];
    const isShow = STATE.showcase.includes(sp.uid);
    return `
      <div class="specimen-cell ${sp.mutation ? "mut-glow" : ""}" data-specimen-uid="${sp.uid}">
        <span class="dome-rank rank-${sp.rank}">${sp.rank}</span>
        ${sp.locked || isShow ? `<span class="dome-flag" title="${isShow ? "特別展示中" : "保護中"}"></span>` : ""}
        ${renderItemThumbHTML(sp.itemId, { size: 52, mutation: sp.mutation })}
        <div class="dome-name">${it.name}</div>
        <div class="dome-sub">${getSpecimenPrice(sp).toLocaleString()} G</div>
      </div>
    `;
  }).join("");
}

function openSpecimenDetail(uid) {
  const sp = STATE.inventory.find((x) => x.uid === uid);
  if (!sp) return;
  const it = D.ITEMS[sp.itemId];
  const price = getSpecimenPrice(sp);
  const showIdx = STATE.showcase.indexOf(sp.uid);

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport">
        <span class="detail-3d-hint">DRAG TO INSPECT</span>
      </div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:4px;">
        <span class="micro-tag">T${it.tier}</span>
        ${it.variant ? `<span class="micro-tag tag-var">VARIANT</span>` : ""}
      </div>
      <div class="res-name">
        <span class="rank-${sp.rank}" style="font-family:var(--font-display);margin-right:6px;">${sp.rank}</span>${it.name}
      </div>
      ${sp.mutation ? `<div class="res-mutation" style="display:inline-block;margin-top:6px;">変異：${D.MUTATIONS[sp.mutation].name}</div>` : ""}
      <div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>
      <p class="res-desc">${it.desc}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box">
        <div class="detail-box-label">純度</div>
        <div class="detail-box-val">${sp.purity.toFixed(1)}%</div>
      </div>
      <div class="detail-box">
        <div class="detail-box-label">査定額</div>
        <div class="detail-box-val" style="color:var(--gold-glow);">${price.toLocaleString()} G</div>
      </div>
    </div>
    <div class="detail-btn-row">
      <button class="btn btn-primary" style="padding:9px;font-size:11.5px;" data-sp-use="${sp.uid}">調合台にセット</button>
      <button class="btn btn-subtle" style="padding:9px;font-size:11.5px;" data-sp-lock="${sp.uid}">${sp.locked ? "保護ロック解除" : "保護ロック"}</button>
      <button class="btn btn-subtle" style="padding:9px;font-size:11.5px;" data-sp-show="${sp.uid}">${showIdx >= 0 ? `展示枠${showIdx + 1}から外す` : "特別展示に飾る"}</button>
      <button class="btn btn-danger-ghost" style="padding:9px;font-size:11.5px;" data-sp-sell="${sp.uid}" ${sp.locked ? "disabled" : ""}>売却 (+${price.toLocaleString()}G)</button>
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => {
    mountDetail3D(document.getElementById("detail-3d-viewport"), sp.itemId, sp.mutation, false);
  });
}

function handleBulkSell() {
  const targets = STATE.inventory.filter(
    (sp) => (sp.rank === "D" || sp.rank === "E") && !sp.locked && !STATE.showcase.includes(sp.uid)
  );
  if (targets.length === 0) return toast("売却対象のロック外 D/E 標本がありません");
  const total = targets.reduce((sum, sp) => sum + getSpecimenPrice(sp), 0);
  const ids = new Set(targets.map((x) => x.uid));
  STATE.inventory = STATE.inventory.filter((x) => !ids.has(x.uid));
  STATE.gold += total;
  STATE.stats.totalEarned += total;
  AudioFX.coin();
  saveState();
  renderHeader();
  renderCabinet();
  toast(`${targets.length}点を一括売却 (+${total.toLocaleString()} G)`);
}

// =========================================================
// 12. タブ切替・設定・イベントリスナー
// =========================================================
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === `tab-${tabName}`));
  document.querySelectorAll(".nav-btn").forEach((el) => el.classList.toggle("active", el.dataset.tab === tabName));
  if (tabName === "atelier") { stage3D.resize(); renderAtelier(); }
  if (tabName === "roadmap") renderRoadmap();
  if (tabName === "market") renderMarket();
  if (tabName === "grimoire") renderGrimoire();
  if (tabName === "cabinet") renderCabinet();
}

function openSettings() {
  const ar = getAtelierRankInfo();
  document.getElementById("settings-stats").innerHTML = `
    称号：<strong>${ar.title}</strong>（Rank ${ar.roman}）<br>
    総調合回数：${STATE.stats.totalCrafted} 回（深層ベクトル ${STATE.stats.totalVectorCrafts || 0} 回）<br>
    昇華チャレンジ：${STATE.stats.totalSublimated} 回<br>
    レア亜種発現：${STATE.stats.totalVariants} 回<br>
    奇跡・逆転昇格：${STATE.stats.totalMiracles} 回<br>
    累計収益：${STATE.stats.totalEarned.toLocaleString()} G
  `;
  openModal("settings-modal");
}

function bindEvents() {
  // 下部ナビ
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => { AudioFX.tap(); switchTab(btn.dataset.tab); });
  });

  // ヘッダー＆オーダー
  document.getElementById("btn-sound").addEventListener("click", () => {
    STATE.soundOn = !STATE.soundOn;
    saveState();
    renderHeader();
    if (STATE.soundOn) AudioFX.tap();
  });
  document.getElementById("btn-settings").addEventListener("click", openSettings);
  document.getElementById("quest-claim-btn").addEventListener("click", claimCurrentOrder);

  // ステージの臨界タップ注入（蒸留中のみ反応）
  document.getElementById("alchemy-stage").addEventListener("pointerdown", (e) => {
    if (FLASKS[activeFlaskIdx].status === "brewing") {
      handleResonanceTap(e.clientX, e.clientY);
    }
  });

  // 並列フラスコ切替
  document.getElementById("flask-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".flask-tab");
    if (!btn) return;
    const idx = Number(btn.dataset.flaskIdx);
    if (idx >= getUnlockedFlaskCount()) return toast("市場「工房改装 → 並列蒸留台」で解放できます");
    activeFlaskIdx = idx;
    lastStageSpecimenKey = null;
    AudioFX.tap();
    renderAtelier();
  });

  // 4スロット：タップで素材を外す
  for (let i = 0; i < 4; i++) {
    document.getElementById(`slot-btn-${i}`).addEventListener("click", () => {
      const fl = FLASKS[activeFlaskIdx];
      if (fl.status !== "idle" || !fl.slots[i]) return;
      fl.slots[i] = null;
      AudioFX.slotOut();
      renderAtelier();
    });
  }

  // 直置きトレイ：フィルタ＆1タップ投入
  document.getElementById("tray-filter-bar").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tray-filter]");
    if (!tab) return;
    activeTrayFilter = tab.dataset.trayFilter;
    document.querySelectorAll("#tray-filter-bar .text-tab").forEach((b) => b.classList.toggle("active", b === tab));
    renderTray();
  });

  document.getElementById("tray-grid").addEventListener("click", (e) => {
    const tile = e.target.closest("[data-tray-item]");
    if (!tile || tile.disabled) return;
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status !== "idle") return;
    const emptyIdx = fl.slots.indexOf(null);
    if (emptyIdx < 0) return toast("スロットが満杯です（上のスロットをタップで外せます）");

    const itemId = tile.dataset.trayItem;
    const used = new Set(fl.slots.filter(Boolean));
    const cand = STATE.inventory
      .filter((x) => x.itemId === itemId && !used.has(x.uid))
      .sort((a, b) => D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.purity - a.purity)[0];

    if (!cand) return;
    fl.slots[emptyIdx] = cand.uid;
    AudioFX.tap();
    haptic(8);
    renderAtelier();
  });

  // 調合実行＆クイック操作
  document.getElementById("btn-synthesize").addEventListener("click", startDistillation);
  document.getElementById("btn-clear-slots").addEventListener("click", () => {
    FLASKS[activeFlaskIdx].slots = [null, null, null, null];
    AudioFX.slotOut();
    renderAtelier();
  });
  document.getElementById("btn-repeat").addEventListener("click", () => {
    if (STATE.lastInputs) applyItemIdsToActiveFlask(STATE.lastInputs);
  });
  document.getElementById("btn-forage-quick").addEventListener("click", handleForage);

  // 鑑定アクション
  document.getElementById("btn-keep").addEventListener("click", keepCurrentResult);
  document.getElementById("btn-sell-now").addEventListener("click", sellCurrentResult);
  document.getElementById("btn-sublimate").addEventListener("click", handleSublimate);

  // 導線（ロードマップ）
  document.getElementById("roadmap-route-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-route]");
    if (!btn) return;
    activeRoute = btn.dataset.route;
    document.querySelectorAll("#roadmap-route-tabs .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    AudioFX.tap();
    renderRoadmap();
  });

  document.getElementById("roadmap-tree").addEventListener("click", (e) => {
    const node = e.target.closest(".rm-node");
    if (!node) return;
    if (node.dataset.rmRecipe) {
      const ids = node.dataset.rmRecipe.split("__");
      switchTab("atelier");
      applyItemIdsToActiveFlask(ids);
      toast("導線の配合を調合台にセットしました");
    } else if (node.dataset.rmId) {
      AudioFX.tap();
      openDexDetail(node.dataset.rmId);
    }
  });

  // 市場
  document.querySelectorAll("[data-market-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMarketTab = btn.dataset.marketTab;
      document.querySelectorAll("[data-market-tab]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".market-subview").forEach((v) => v.classList.toggle("active", v.id === `market-${activeMarketTab}-view`));
      AudioFX.tap();
    });
  });

  document.getElementById("tab-market").addEventListener("click", (e) => {
    const matBtn = e.target.closest("[data-buy-mat]");
    if (matBtn) return buyMaterial(matBtn.dataset.buyMat, Number(matBtn.dataset.qty || 1));
    const crateBtn = e.target.closest("[data-buy-crate]");
    if (crateBtn) return buyCrate(crateBtn.dataset.buyCrate);
    const upgBtn = e.target.closest("[data-buy-upg]");
    if (upgBtn) return buyUpgrade(upgBtn.dataset.buyUpg);
  });

  // 図鑑
  document.getElementById("dex-filter-bar").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-dex-filter]");
    if (!tab) return;
    activeDexFilter = tab.dataset.dexFilter;
    document.querySelectorAll("#dex-filter-bar .text-tab").forEach((b) => b.classList.toggle("active", b === tab));
    renderGrimoire();
  });

  document.getElementById("dex-list").addEventListener("click", (e) => {
    const card = e.target.closest("[data-dex-id]");
    if (card) { AudioFX.tap(); openDexDetail(card.dataset.dexId); }
  });

  // 標本棚
  document.getElementById("cabinet-sort").addEventListener("change", renderCabinet);
  document.getElementById("btn-bulk-sell").addEventListener("click", handleBulkSell);
  document.getElementById("tab-cabinet").addEventListener("click", (e) => {
    const spEl = e.target.closest("[data-specimen-uid]");
    if (spEl) { AudioFX.tap(); openSpecimenDetail(spEl.dataset.specimenUid); }
  });

  // 詳細モーダル内ボタン
  document.getElementById("detail-body").addEventListener("click", (e) => {
    const setRec = e.target.closest("[data-set-recipe]");
    if (setRec) {
      const ids = setRec.dataset.setRecipe.split("__");
      closeModal("detail-modal");
      switchTab("atelier");
      applyItemIdsToActiveFlask(ids);
      return;
    }
    const useBtn = e.target.closest("[data-sp-use]");
    if (useBtn) {
      const uid = useBtn.dataset.spUse;
      const fl = FLASKS[activeFlaskIdx];
      if (fl.status !== "idle") return toast("表示中の炉は稼働中です");
      if (!fl.slots.includes(uid)) {
        const emptyIdx = fl.slots.indexOf(null);
        fl.slots[emptyIdx >= 0 ? emptyIdx : 3] = uid;
      }
      closeModal("detail-modal");
      switchTab("atelier");
      AudioFX.tap();
      return;
    }
    const lockBtn = e.target.closest("[data-sp-lock]");
    if (lockBtn) {
      const sp = STATE.inventory.find((x) => x.uid === lockBtn.dataset.spLock);
      if (sp) { sp.locked = !sp.locked; saveState(); renderCabinet(); openSpecimenDetail(sp.uid); }
      return;
    }
    const showBtn = e.target.closest("[data-sp-show]");
    if (showBtn) {
      const uid = showBtn.dataset.spShow;
      const idx = STATE.showcase.indexOf(uid);
      if (idx >= 0) STATE.showcase[idx] = null;
      else {
        const emptyIdx = STATE.showcase.indexOf(null);
        STATE.showcase[emptyIdx >= 0 ? emptyIdx : 0] = uid;
      }
      saveState();
      renderCabinet();
      openSpecimenDetail(uid);
      return;
    }
    const sellBtn = e.target.closest("[data-sp-sell]");
    if (sellBtn) {
      const uid = sellBtn.dataset.spSell;
      const sp = STATE.inventory.find((x) => x.uid === uid);
      if (!sp || sp.locked) return;
      const price = getSpecimenPrice(sp);
      STATE.inventory = STATE.inventory.filter((x) => x.uid !== uid);
      STATE.showcase = STATE.showcase.map((s) => (s === uid ? null : s));
      STATE.gold += price;
      STATE.stats.totalEarned += price;
      AudioFX.coin();
      saveState();
      closeModal("detail-modal");
      renderHeader();
      renderCabinet();
      toast(`売却しました (+${price.toLocaleString()} G)`);
    }
  });

  // モーダル閉じる
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((bg) => {
    bg.addEventListener("click", (e) => { if (e.target === bg) closeModal(bg.id); });
  });

  // セーブ管理
  document.getElementById("btn-export-save").addEventListener("click", async () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(STATE))));
    try {
      await navigator.clipboard.writeText(code);
      toast("セーブコードをコピーしました");
    } catch {
      prompt("以下をコピーしてください", code);
    }
  });
  document.getElementById("btn-import-save").addEventListener("click", () => {
    const code = prompt("セーブコードを貼り付けてください");
    if (!code) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!parsed || !Array.isArray(parsed.inventory)) throw new Error();
      STATE = parsed;
      saveState();
      closeModal("settings-modal");
      renderHeader();
      switchTab("atelier");
      toast("セーブデータを復元しました");
    } catch {
      toast("セーブコードが正しくありません");
    }
  });
  document.getElementById("btn-reset-save").addEventListener("click", () => {
    if (!confirm("本当に工房の記録をすべて初期化しますか？")) return;
    localStorage.removeItem(SAVE_KEY);
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    STATE = createInitialState();
    feverEndsAt = 0;
    document.body.classList.remove("fever-active");
    stage3D.setFever(false);
    FLASKS.forEach((fl) => { clearFlaskTimers(fl); fl.status = "idle"; fl.slots = [null, null, null, null]; fl.result = null; });
    lastStageSpecimenKey = null;
    saveState();
    closeModal("settings-modal");
    renderHeader();
    switchTab("atelier");
    toast("データを初期化しました");
  });
}

// 起動
bindEvents();
renderHeader();
renderAtelier();