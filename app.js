/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v5.0
   Intuitive & Exciting Synthesis Engine:
     - 3-4 Column Tile Grids for Grimoire & Cabinet
     - 1-Row Horizontal Cards for Market
     - Framed 3-Slot Wunderkammer Showcase + Atelier Synergies
     - Intuitive Recipe Guide Board ("Craftable Now" + 2 Goals)
     - Tray "NEW!" Recipe Discovery Sparks
     - Stress-Free Pendulum Sweet-Spot Extraction (Zero Material Loss)
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
} from "./renderer.js";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v5";
const LEGACY_KEYS = [
  "nocturnal_alchemist_save_v4",
  "nocturnal_alchemist_save_v3",
  "nocturnal_alchemist_save_v2",
  "nocturnal_alchemist_save_v1",
];

// =========================================================
// 1. 安定剤・高揮発・導線ルート・依頼定義
// =========================================================
const STABILIZER_POWER = {
  sea_salt: 18, beeswax: 15, quartz: 12, purified_salt: 26,
  soda_glass: 20, venetian_glass: 28, amber_varnish: 18,
  glass_sphere: 22, sleep_balm: 16, pearl_powder: 16,
};

const VOLATILE_POWER = {
  sulfur: 22, mercury: 18, meteor_iron: 22, nitre: 26,
  phoenix_powder: 30, aqua_regia: 28, red_mercury: 28,
  scarlet_elixir: 34, cinnabar: 20, dragon_cinnabar: 28,
  rubedo_flame: 32, crimson_heart: 34,
};

const GUIDE_ROUTES = {
  stone: [
    { label: "STEP 1 — 精製と抽出", ids: ["rose_tincture", "herb_elixir", "refined_copper", "vitriol", "purified_salt", "cinnabar", "amalgam", "nitre", "pearl_powder", "opal_shard", "soda_glass", "amber_varnish"] },
    { label: "STEP 2 — 貴金属と秘薬", ids: ["healing_potion", "aqua_regia", "red_mercury", "alchemical_gold", "alchemical_silver", "lunar_pearl", "convex_lens"] },
    { label: "STEP 3 — 太陽・月・生命", ids: ["pure_gold", "solar_crystal", "lunar_crystal", "elixir_of_life"] },
    { label: "STEP 4 — 両性結晶（レビス）", ids: ["rebis_gem"] },
    { label: "GOAL — 大業『賢者の石』", ids: ["philosopher_stone", "crimson_philosopher"] },
  ],
  garden: [
    { label: "STEP 1 — 硝子と星鋼の礎", ids: ["glass_bead", "soda_glass", "refined_copper", "brass_wire", "verdigris", "pearl_powder", "amber_varnish", "star_steel", "star_dust"] },
    { label: "STEP 2 — 天球の部品", ids: ["glass_sphere", "lapis_pigment", "brass_gears", "convex_lens", "astrolabe_ring", "star_chart"] },
    { label: "STEP 3 — 小銀河と精密機構", ids: ["night_sky_globe", "nebula_essence", "mini_galaxy", "celestial_clockwork"] },
    { label: "GOAL — 大業『天球の箱庭』", ids: ["celestial_garden", "eden_cosmos"] },
  ],
  secret: [
    { label: "FINAL — 真の統合ゴール", ids: ["orphic_egg", "nocturne_genesis"] },
    { label: "SECRET 1 — レア亜種からの裏分岐", ids: ["midnight_essence", "vampire_wine", "aurora_chalice", "eternal_wick", "orichalcum", "time_capsule", "reborn_ember"] },
    { label: "SECRET 2 — 幻の裏アーティファクト", ids: ["nocturne_royal", "ambrosia", "bifrost_vessel", "mythril_crown", "hourglass_of_aeon", "eternal_starlight", "dawn_chalice", "crimson_heart", "ether_core"] },
  ],
};

const ORDERS = [
  { id: "o1",  text: "炉に火を入れて最初の調合を完了する", reward: 180, check: (s) => s.stats.totalCrafted >= 1 },
  { id: "o2",  text: "中央の「紅」ゾーンで臨界抽出を決める", reward: 260, check: (s) => (s.stats.crimsonStops || 0) >= 1 },
  { id: "o3",  text: "素材を3個以上同時に投入して調合する", reward: 280, check: (s) => (s.stats.multiCrafted || 0) >= 1 },
  { id: "o4",  text: "標本棚の「特別展示」に標本を1つ飾る", reward: 260, check: (s) => s.showcase.some(Boolean) },
  { id: "o5",  text: "図鑑を10種発見しアトリエRank IIへ昇格", reward: 500, check: (s) => Object.keys(s.dex).length >= 10 },
  { id: "o6",  text: "市場の「工房改装」で機材を1つ強化する", reward: 440, check: (s) => Object.values(s.upgrades).some((v) => v > 0) },
  { id: "o7",  text: "ランクA以上の標本を生み出す", reward: 680, check: (s) => Object.values(s.dex).some((d) => d.bestRank === "A" || d.bestRank === "S") },
  { id: "o8",  text: "レア亜種を初めて引き当てる", reward: 800, check: (s) => s.stats.totalVariants >= 1 },
  { id: "o9",  text: "図鑑を26種発見しアトリエRank IIIへ昇格", reward: 1200, check: (s) => Object.keys(s.dex).length >= 26 },
  { id: "o10", text: "錬成銀 または 錬成金 を精製する", reward: 1600, check: (s) => Boolean(s.dex.alchemical_silver || s.dex.alchemical_gold) },
  { id: "o11", text: "図鑑を46種発見しアトリエRank IVへ昇格", reward: 3200, check: (s) => Object.keys(s.dex).length >= 46 },
  { id: "o12", text: "太陽の結晶 または 月の結晶 を完成させる", reward: 4200, check: (s) => Boolean(s.dex.solar_crystal || s.dex.lunar_crystal) },
  { id: "o13", text: "大業『賢者の石』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.philosopher_stone || s.dex.crimson_philosopher) },
  { id: "o14", text: "大業『天球の箱庭』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.celestial_garden || s.dex.eden_cosmos) },
  { id: "o15", text: "最終統合『星辰の創世球』へ到達する", reward: 35000, check: (s) => Boolean(s.dex.orphic_egg || s.dex.nocturne_genesis) },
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
    makeSpecimen("lavender", "C"), makeSpecimen("lavender", "B"), makeSpecimen("lavender", "C"),
    makeSpecimen("rose", "C"),     makeSpecimen("rose", "B"),
    makeSpecimen("beeswax", "C"),  makeSpecimen("beeswax", "C"),
    makeSpecimen("quartz", "C"),   makeSpecimen("quartz", "B"),   makeSpecimen("quartz", "C"),
  ];
  const dex = {};
  starter.forEach((sp) => recordDexObject(dex, sp));

  return {
    gold: 240,
    inventory: starter,
    showcase: [null, null, null],
    dex,
    upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0 },
    stats: {
      totalCrafted: 0, multiCrafted: 0, crimsonStops: 0,
      totalSublimated: 0, totalMiracles: 0, totalVariants: 0,
      totalVectorCrafts: 0, totalEarned: 0,
    },
    orderIndex: 0,
    endlessTargetCraft: 5,
    feverGauge: 0,
    feverCharges: 0,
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
        totalCrafted: 0, multiCrafted: 0, crimsonStops: 0,
        totalSublimated: 0, totalMiracles: 0, totalVariants: 0,
        totalVectorCrafts: 0, totalEarned: 0, ...(parsed.stats || {}),
      },
      feverCharges: Number(parsed.feverCharges || 0),
      lastInputs: Array.isArray(parsed.lastInputs) ? parsed.lastInputs : null,
      showcase: Array.isArray(parsed.showcase) ? parsed.showcase.slice(0, 3) : [null, null, null],
    };
  } catch {
    return createInitialState();
  }
}

let STATE = loadState();
function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(STATE)); } catch { /* ignore */ }
}

// 並列フラスコ（往復スイートスポット抽出）
const FLASKS = [0, 1, 2].map((id) => ({
  id,
  status: "idle", // idle | brewing | revealing | ready
  slots: [null, null, null, null],
  brewingSpecimens: [],
  needlePhase: 0,
  needlePos: 0.5,
  needleSpeed: 1.5,
  crimsonHalf: 0.09,
  goldHalf: 0.26,
  riskBonus: 0,
  lastZone: "white",
  usedFeverCharge: false,
  pendingOutcome: null,
  result: null,
}));

let activeFlaskIdx = 0;
let activeTab = "atelier";
let activeTrayFilter = "all";
let activeRoute = "now";
let activeMarketTab = "materials";
let activeDexFilter = "all";
let forageCooldownUntil = 0;
let lastStageSpecimenKey = null;

const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));

// =========================================================
// 3. 展示シナジー＆抽出チューニング計算
// =========================================================
function getShowcaseSynergies() {
  const displayed = STATE.showcase
    .map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) : null))
    .filter(Boolean);

  const fx = {
    priceMult: 1.0,
    variantBonus: 0,
    mutationBonus: 0,
    crimsonWidthBonus: 0,
    sublimateBonus: 0,
    purityBonus: 0,
    activeList: [],
  };

  if (displayed.length === 0) return fx;

  let starCount = 0, elixirCount = 0, sCount = 0, mutCount = 0, goalCount = 0;
  const catSet = new Set();

  displayed.forEach((sp) => {
    const it = D.ITEMS[sp.itemId];
    if (!it) return;
    catSet.add(it.cat);
    const vec = D.VECTORS[sp.itemId];
    if (vec && vec[6] >= 0.34) starCount++;
    if (["香水", "霊薬", "霊酒", "霊水", "秘薬", "裏香", "裏薬", "裏酒"].includes(it.cat)) elixirCount++;
    if (sp.rank === "S") sCount++;
    if (sp.mutation) mutCount++;
    if (it.goal || it.tier >= 5) goalCount++;
  });

  if (goalCount >= 1) {
    fx.priceMult += 0.25; fx.variantBonus += 0.12; fx.crimsonWidthBonus += 0.03;
    fx.activeList.push({ name: "大業の威光", eff: "査定+25%・亜種+12%・紅帯拡大" });
  }
  if (starCount >= 2) {
    const b = starCount >= 3 ? 0.18 : 0.09;
    fx.variantBonus += b;
    fx.activeList.push({ name: starCount >= 3 ? "星図の完全共鳴" : "星図の共鳴", eff: `レア亜種率 +${Math.round(b * 100)}%` });
  }
  if (elixirCount >= 2) {
    const b = elixirCount >= 3 ? 0.38 : 0.18;
    fx.priceMult += b;
    fx.activeList.push({ name: elixirCount >= 3 ? "王宮の寵愛" : "貴族の評判", eff: `査定額 +${Math.round(b * 100)}%` });
  }
  if (sCount >= 1) {
    fx.crimsonWidthBonus += sCount * 0.025;
    fx.sublimateBonus += sCount * 0.04;
    fx.activeList.push({ name: `黄金の炉心 ×${sCount}`, eff: `紅帯拡大・昇華 +${sCount * 4}%` });
  }
  if (mutCount >= 2) {
    const mb = mutCount >= 3 ? 0.22 : 0.10;
    fx.mutationBonus += mb;
    fx.activeList.push({ name: "変異の万華鏡", eff: `変異率 +${Math.round(mb * 100)}%` });
  }
  if (displayed.length === 3 && catSet.size === 3) {
    fx.crimsonWidthBonus += 0.03; fx.purityBonus += 3.5;
    fx.activeList.push({ name: "三原質の調和", eff: "紅帯拡大・純度底上げ" });
  }
  return fx;
}

function computeExtractProfile(specimens) {
  const syn = getShowcaseSynergies();
  let stab = 0, vol = 0;
  specimens.forEach((sp) => {
    if (STABILIZER_POWER[sp.itemId]) stab += STABILIZER_POWER[sp.itemId];
    if (VOLATILE_POWER[sp.itemId]) vol += VOLATILE_POWER[sp.itemId];
  });

  const extraCount = Math.max(0, specimens.length - 2);
  // 安定剤・冷却強化・紅月・展示シナジーで中央の紅ゾーンが広くなり、針も落ち着く
  const crimsonHalf = Math.max(
    0.065,
    Math.min(0.18, 0.085 + stab * 0.0014 - vol * 0.0005 + (STATE.upgrades.speed || 0) * 0.01 + syn.crimsonWidthBonus + (STATE.feverCharges > 0 ? 0.035 : 0))
  );
  const goldHalf = Math.min(0.36, crimsonHalf + 0.17);
  const needleSpeed = Math.max(1.05, Math.min(2.65, 1.55 + vol * 0.012 - stab * 0.008 - (STATE.upgrades.speed || 0) * 0.06));
  const riskBonus = Number((extraCount * 0.06 + vol * 0.004).toFixed(3));

  const tags = [];
  if (extraCount > 0) tags.push({ cls: "pill-vec", text: `触媒×${extraCount}：品質＆変異UP` });
  if (stab > 0) tags.push({ cls: "pill-stab", text: `安定剤：紅ゾーン拡大 (${Math.round(crimsonHalf * 200)}%)` });
  if (vol > 0) tags.push({ cls: "pill-vol", text: `高揮発：臨界レア率 +${Math.round(vol * 0.4)}%` });
  if (STATE.feverCharges > 0) tags.push({ cls: "pill-new", text: "紅月の祝福中" });

  return { crimsonHalf, goldHalf, needleSpeed, riskBonus, tags };
}

// =========================================================
// 4. Web Audio 音響＆パーティクル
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
    coin: () => { tone(1318.5, 0.12, "triangle", 0.055, 0); tone(1760.0, 0.22, "sine", 0.06, 0.055); },
    brewStart: () => { tone(146.8, 0.34, "triangle", 0.07, 0, 220); tone(523.25, 0.26, "sine", 0.04, 0.06, 659.25); },
    extractStop: (zone) => {
      if (zone === "crimson") {
        tone(1046.5, 0.28, "triangle", 0.075, 0, 1567.98);
        tone(2093, 0.24, "sine", 0.045, 0.04);
      } else if (zone === "gold") {
        tone(783.99, 0.22, "triangle", 0.065, 0, 1046.5);
      } else {
        tone(523.25, 0.18, "sine", 0.05, 0, 659.25);
      }
    },
    blackoutSilence: () => tone(65, 0.28, "sine", 0.08, 0, 32),
    slash: () => { tone(2400, 0.18, "sawtooth", 0.055, 0, 420); tone(1760, 0.42, "sine", 0.07, 0.04, 880); },
    rankBreak: (step) => {
      const f = 523.25 * Math.pow(2, step * 0.25);
      tone(f, 0.22, "triangle", 0.075, 0);
      tone(f * 2, 0.18, "sine", 0.045, 0.03);
    },
    feverStart: () => { [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.5, "triangle", 0.065, i * 0.06)); },
    fail: () => { tone(260, 0.22, "sawtooth", 0.06, 0, 100); tone(160, 0.42, "triangle", 0.055, 0.08, 65); },
    reveal: (rank, isVariant, isGoal) => {
      if (isGoal) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
          tone(f, 0.85, "triangle", 0.07, i * 0.065);
          tone(f * 1.5, 0.5, "sine", 0.03, i * 0.065 + 0.02);
        });
      } else if (rank === "S" || isVariant) {
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => tone(f, 0.6, "triangle", 0.065, i * 0.055));
      } else if (rank === "A" || rank === "B") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.4, "sine", 0.055, i * 0.05));
      } else {
        tone(440, 0.22, "sine", 0.045, 0);
        tone(659.25, 0.28, "sine", 0.045, 0.06);
      }
    },
  };
})();

const haptic = (p) => { try { navigator.vibrate?.(p); } catch { /* ignore */ } };

const FX = (() => {
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;
  const bursts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y, color = "#fae4a6", count = 32) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 5.8;
      bursts.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.5,
        r: 1.1 + Math.random() * 2.2, life: 1, decay: 0.018 + Math.random() * 0.024,
        color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  }
  function stageBurst(color = "#fae4a6", count = 42) {
    const el = document.getElementById("alchemy-stage");
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.48, color, count);
  }
  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx; b.y += b.vy; b.vx *= 0.94; b.vy = b.vy * 0.94 + 0.03; b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.shadowBlur = 10; ctx.shadowColor = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2); ctx.fill();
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
// 5. 共通ヘルパー
// =========================================================
const isFeverActive = () => (STATE.feverCharges || 0) > 0;
const countOwned = (id) => STATE.inventory.filter((x) => x.itemId === id).length;
const getCabinetCap = () => (D.UPGRADES.find((x) => x.id === "cabinet").caps[STATE.upgrades.cabinet] || 35);
const getUnlockedFlaskCount = () => (STATE.upgrades.flasks || 0) + 1;

function getAtelierRankInfo() {
  const n = Object.keys(STATE.dex).length;
  let cur = D.ATELIER_RANKS[0];
  for (const ar of D.ATELIER_RANKS) if (n >= ar.needDex) cur = ar;
  return cur;
}

function getSpecimenPrice(sp) {
  const item = D.ITEMS[sp.itemId];
  if (!item) return 0;
  const syn = getShowcaseSynergies();
  const rMult = (D.RANK_MAP[sp.rank] || D.RANK_MAP.C).mult;
  const mMult = sp.mutation && D.MUTATIONS[sp.mutation] ? D.MUTATIONS[sp.mutation].mult : 1;
  const purityBonus = 1 + (sp.purity / 100) * 0.25;
  return Math.max(5, Math.round(item.price * rMult * mMult * purityBonus * syn.priceMult * (isFeverActive() ? 1.5 : 1)));
}

function rollShopRank(minIdx = 4) {
  const shift = getAtelierRankInfo().rank >= 5 ? -1 : 0;
  const roll = Math.random();
  let idx = roll < 0.05 ? 0 : roll < 0.17 ? 1 : roll < 0.40 ? 2 : roll < 0.72 ? 3 : 4;
  idx = Math.max(0, Math.min(5, Math.min(idx, minIdx) + shift));
  return D.RANKS[idx].key;
}

function toast(msg) {
  const wrap = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.2s"; setTimeout(() => el.remove(), 220); }, 2100);
}

let cutinTimer = null;
function showCutin(sub, title) {
  const overlay = document.getElementById("cutin-overlay");
  document.getElementById("cutin-sub").textContent = sub;
  document.getElementById("cutin-title").textContent = title;
  overlay.classList.remove("hidden");
  overlay.style.animation = "none"; void overlay.offsetWidth; overlay.style.animation = "";
  clearTimeout(cutinTimer);
  cutinTimer = setTimeout(() => overlay.classList.add("hidden"), 1700);
}

function playBlackoutSequence(label, onComplete) {
  const el = document.getElementById("blackout-overlay");
  document.getElementById("blackout-text").textContent = label || "至高の結晶";
  el.classList.remove("hidden");
  el.querySelectorAll(".blackout-slash, .blackout-flash, .blackout-text").forEach((n) => {
    n.style.animation = "none"; void n.offsetWidth; n.style.animation = "";
  });
  AudioFX.blackoutSilence();
  haptic([35, 340, 60]);
  setTimeout(() => AudioFX.slash(), 420);
  setTimeout(() => { el.classList.add("hidden"); onComplete(); }, 940);
}

function playRankBreakSequence(fromRankKey, toRankKey, onComplete) {
  const overlay = document.getElementById("rank-break-overlay");
  const sealEl = document.getElementById("rank-break-seal");
  const charEl = document.getElementById("rank-break-char");
  const subEl = document.getElementById("rank-break-sub");
  const fromIdx = D.RANK_MAP[fromRankKey].idx;
  const toIdx = D.RANK_MAP[toRankKey].idx;

  const steps = [];
  for (let i = fromIdx; i >= toIdx; i--) steps.push(D.RANKS[i]);
  if (steps.length <= 1) return onComplete();

  overlay.classList.remove("hidden");
  let idx = 0;
  const stepRun = () => {
    const r = steps[idx];
    sealEl.className = `wax-seal seal-lg rank-${r.key}`;
    charEl.textContent = r.key;
    subEl.textContent = idx === steps.length - 1 ? `王宮刻印・${r.label}` : "純度昇格…";
    AudioFX.rankBreak(idx);
    haptic(18);
    stage3D.pulseResonance(idx + 1, parseInt(r.color.slice(1), 16));
    idx++;
    if (idx < steps.length) setTimeout(stepRun, 290);
    else setTimeout(() => { overlay.classList.add("hidden"); onComplete(); }, 380);
  };
  stepRun();
}

function addFeverGauge(amount) {
  if (isFeverActive()) return;
  STATE.feverGauge = Math.min(100, (STATE.feverGauge || 0) + amount);
  if (STATE.feverGauge >= 100) {
    STATE.feverGauge = 0;
    STATE.feverCharges = 5;
    AudioFX.feverStart();
    haptic([40, 50, 70]);
    showCutin("残り5回の調合を祝福", "紅月の夜");
    toast("紅月の夜（残5回）：紅ゾーン拡大・亜種＆変異率UP・査定1.5倍！");
  }
  renderHeader();
}

function getCurrentOrder() {
  if (STATE.orderIndex < ORDERS.length) {
    const o = ORDERS[STATE.orderIndex];
    return { text: o.text, reward: o.reward, done: o.check(STATE), endless: false };
  }
  const target = STATE.endlessTargetCraft || (STATE.stats.totalCrafted + 5);
  return {
    text: `通算調合 ${target} 回に到達する（現在 ${STATE.stats.totalCrafted}）`,
    reward: 900 + Math.floor(target * 25),
    done: STATE.stats.totalCrafted >= target,
    endless: true,
  };
}

function renderOrderBanner() {
  const ord = getCurrentOrder();
  const banner = document.getElementById("quest-banner");
  document.getElementById("quest-text").textContent = ord.text;
  document.getElementById("quest-reward").textContent = ord.done ? `受取 +${ord.reward.toLocaleString()}G` : `+${ord.reward.toLocaleString()}G`;
  banner.classList.toggle("ready", ord.done);
  document.getElementById("quest-claim-btn").disabled = !ord.done;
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
  haptic(24);
  const rect = document.getElementById("quest-banner").getBoundingClientRect();
  FX.burst(rect.right - 60, rect.top + rect.height / 2, "#fae4a6", 26);
  saveState();
  renderHeader();
  toast(`依頼報酬 +${ord.reward.toLocaleString()} G`);
}

function checkAtelierRankUp() {
  const info = getAtelierRankInfo();
  if (info.rank > STATE.highestAtelierRank) {
    STATE.highestAtelierRank = info.rank;
    showCutin(`アトリエ Rank ${info.roman}`, info.title);
    toast(`アトリエ昇格！ ${info.unlockMsg}`);
  }
}

const openModal = (id) => document.getElementById(id).classList.remove("hidden");
const closeModal = (id) => {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
};

// =========================================================
// 6. ヘッダー＆調合画面
// =========================================================
function getSlotSpecimens(fl) {
  return fl.slots.map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) || null : null));
}

function renderHeader() {
  document.getElementById("stat-gold").textContent = STATE.gold.toLocaleString();
  document.getElementById("stat-atelier").textContent = `Rank ${getAtelierRankInfo().roman}`;
  document.getElementById("stat-dex").textContent = `${Object.keys(STATE.dex).length} / ${D.RAW_ITEMS.length}`;
  document.getElementById("btn-sound").classList.toggle("muted", !STATE.soundOn);

  const feverFill = document.getElementById("fever-fill");
  const feverLabel = document.getElementById("fever-label");
  if (isFeverActive()) {
    feverLabel.textContent = `紅月の夜（残${STATE.feverCharges}回）`;
    feverFill.style.width = `${(STATE.feverCharges / 5) * 100}%`;
  } else {
    feverLabel.textContent = `紅月 ${Math.round(STATE.feverGauge || 0)}%`;
    feverFill.style.width = `${Math.min(100, STATE.feverGauge || 0)}%`;
  }
  document.body.classList.toggle("fever-active", isFeverActive());
  stage3D.setFever(isFeverActive());
  renderOrderBanner();
}

function renderFlaskTabs() {
  const wrap = document.getElementById("flask-tabs");
  const unlocked = getUnlockedFlaskCount();
  const romans = ["I", "II", "III"];
  wrap.innerHTML = FLASKS.map((fl, i) => {
    const isLocked = i >= unlocked;
    const cls = [
      "flask-tab", i === activeFlaskIdx ? "active" : "", isLocked ? "locked" : "",
      fl.status === "brewing" || fl.status === "revealing" ? "brewing" : "",
      fl.status === "ready" ? "ready" : "",
    ].filter(Boolean).join(" ");
    const lbl = isLocked ? `炉 ${romans[i]} (未解放)` : fl.status === "brewing" ? `炉 ${romans[i]} 抽出待機` : fl.status === "ready" ? `炉 ${romans[i]} 完了` : `炉 ${romans[i]}`;
    return `<button class="${cls}" data-flask-idx="${i}"><span class="flask-dot"></span><span>${lbl}</span></button>`;
  }).join("");
}

function renderTray() {
  const fl = FLASKS[activeFlaskIdx];
  const usedUids = new Set(fl.slots.filter(Boolean));
  const selected = getSlotSpecimens(fl).filter(Boolean);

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
    grid.innerHTML = `<div class="empty-state">手持ちがありません。「採取」か「市場」で仕入れてください。</div>`;
    return;
  }

  const getPairStatus = (itemId) => {
    let best = 0; // 2:未発見レシピあり, 1:既知レシピあり
    for (const sel of selected) {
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
      pairStatus: selected.length > 0 ? getPairStatus(itemId) : 0,
    });
  });

  entries.sort((a, b) => {
    if ((a.availCount > 0) !== (b.availCount > 0)) return (b.availCount > 0) - (a.availCount > 0);
    if (a.pairStatus !== b.pairStatus) return b.pairStatus - a.pairStatus;
    if (a.item.tier !== b.item.tier) return a.item.tier - b.item.tier;
    return b.availCount - a.availCount;
  });

  grid.innerHTML = entries.map((e) => {
    const depleted = e.availCount <= 0;
    const cls = [
      "tray-tile",
      e.pairStatus === 2 && !depleted ? "is-new-pair" : "",
      e.pairStatus === 1 && !depleted ? "is-known-pair" : "",
      depleted ? "depleted" : "",
    ].filter(Boolean).join(" ");
    return `
      <button class="${cls}" data-tray-item="${e.itemId}" ${depleted ? "disabled" : ""}>
        <span class="tray-rank-dot rank-${e.bestSp.rank}">${e.bestSp.rank}</span>
        <span class="tray-count">×${e.availCount}</span>
        ${e.pairStatus === 2 && !depleted ? `<span class="tray-new-tag">NEW!</span>` : ""}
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
  btn.classList.add("filled");
  content.className = "slot-mini";
  content.innerHTML = `
    <span class="slot-mini-rank rank-${sp.rank}">${sp.rank}</span>
    ${renderItemThumbHTML(sp.itemId, { size: 32, mutation: sp.mutation })}
    <span class="slot-mini-name">${D.ITEMS[sp.itemId].name}</span>
  `;
}

function renderAtelier() {
  renderFlaskTabs();
  const fl = FLASKS[activeFlaskIdx];
  const stage = document.getElementById("alchemy-stage");
  const phaseBadge = document.getElementById("stage-phase-badge");
  const recipeHint = document.getElementById("stage-recipe-hint");
  const dragHint = document.getElementById("stage-drag-hint");
  const extractHud = document.getElementById("extract-hud");
  const vecHud = document.getElementById("vector-hud");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");
  const bonusBar = document.getElementById("bonus-preview-bar");

  if (fl.status === "idle") {
    fl.slots = fl.slots.map((uid) => (uid && STATE.inventory.some((x) => x.uid === uid) ? uid : null));
  }

  const slotSpecimens = getSlotSpecimens(fl);
  const filled = slotSpecimens.filter(Boolean);
  stage.classList.remove("state-idle", "state-brewing", "state-miracle");

  if (fl.status === "idle") {
    stage.classList.add("state-idle");
    phaseBadge.textContent = isFeverActive() ? `紅月 残${STATE.feverCharges}` : "待機";
    extractHud.classList.add("hidden");
    appraisal.classList.add("hidden");
    controls.classList.remove("hidden");
    dragHint.classList.add("hidden");

    if (lastStageSpecimenKey !== null) { stage3D.clearSpecimen(); lastStageSpecimenKey = null; }
    stage3D.setBrewing(false);
    stage3D.setSlots(filled);

    const analysis = filled.length >= 2 ? D.analyzeInputs(filled) : null;
    const prof = computeExtractProfile(filled);

    // 属性オーラ表示
    if (filled.length > 0) {
      vecHud.classList.remove("hidden");
      const axes = analysis
        ? analysis.topVisible
        : D.VISIBLE_AXES.map((ax) => ({ ...ax, val: D.VECTORS[filled[0].itemId][ax.idx] })).filter((a) => a.val > 0.16).sort((a, b) => b.val - a.val).slice(0, 3);
      document.getElementById("vector-pills").innerHTML = axes.map((ax) => `
        <span class="vec-pill" style="--vp-col:${ax.color};">
          <span>${ax.label}</span>
          <span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span>
        </span>
      `).join("");
    } else {
      vecHud.classList.add("hidden");
    }

    // わかりやすいボーナス内訳バー
    if (filled.length >= 2 && prof.tags.length > 0) {
      bonusBar.classList.remove("hidden");
      bonusBar.innerHTML = prof.tags.map((t) => `<span class="attr-pill ${t.cls}">${t.text}</span>`).join("");
    } else {
      bonusBar.classList.add("hidden");
    }

    recipeHint.className = "recipe-hint";
    const synthBtn = document.getElementById("btn-synthesize");
    const synthText = document.getElementById("btn-synthesize-text");

    if (filled.length < 2) {
      recipeHint.textContent = "下のトレイから素材を2〜4個選択";
      synthBtn.disabled = true;
      synthText.textContent = "炉に火を入れる";
    } else if (analysis.matchedRecipe) {
      const rec = analysis.matchedRecipe;
      const outItem = D.ITEMS[rec.result];
      const catStr = analysis.catalysts.length > 0 ? `＋触媒${analysis.catalysts.length}` : "";
      if (STATE.dex[rec.result]) {
        recipeHint.textContent = `固有：${outItem.name}${catStr}`;
        recipeHint.classList.add("known");
      } else {
        recipeHint.textContent = `未発見の結晶が誕生します！${catStr}`;
        recipeHint.classList.add("unknown-spark");
      }
      synthBtn.disabled = false;
      synthText.textContent = analysis.catalysts.length > 0 ? `触媒強化で錬成 (${filled.length})` : "炉に火を入れる";
    } else {
      const topCand = analysis.previewCandidates[0];
      const hasNew = analysis.previewCandidates.some((c) => !STATE.dex[c.itemId]);
      if (hasNew) {
        recipeHint.textContent = `自由錬成：未発見の物質が生まれる予感！`;
        recipeHint.classList.add("unknown-spark");
      } else if (topCand) {
        recipeHint.textContent = `自由錬成：${D.ITEMS[topCand.itemId].name}系 ほか`;
        recipeHint.classList.add("vector-mode");
      }
      synthBtn.disabled = false;
      synthText.textContent = `自由錬成を開始 (${filled.length})`;
    }

    for (let i = 0; i < 4; i++) renderSlotCell(i, slotSpecimens[i]);
    document.getElementById("btn-repeat").disabled = !STATE.lastInputs;
    renderTray();
  } else if (fl.status === "brewing" || fl.status === "revealing") {
    stage.classList.add("state-brewing");
    phaseBadge.textContent = fl.status === "revealing" ? "鑑定中" : "抽出中";
    recipeHint.className = "recipe-hint unknown-spark";
    recipeHint.textContent = fl.status === "revealing" ? "結晶が定着しています…" : "焦らず中央の紅ゾーンでタップ！";
    extractHud.classList.toggle("hidden", fl.status === "revealing");
    appraisal.classList.add("hidden");
    controls.classList.add("hidden");
    dragHint.classList.add("hidden");
    vecHud.classList.add("hidden");

    document.getElementById("pz-crimson").style.width = `${Math.round(fl.crimsonHalf * 200)}%`;
    document.getElementById("pz-gold").style.width = `${Math.round(fl.goldHalf * 200)}%`;

    if (lastStageSpecimenKey !== null) { stage3D.clearSpecimen(); lastStageSpecimenKey = null; }
    stage3D.setSlots(fl.brewingSpecimens);
    stage3D.setBrewing(true);
  } else if (fl.status === "ready" && fl.result) {
    const sp = fl.result.specimen;
    const item = D.ITEMS[sp.itemId];
    if (sp.rank === "S" || item.goal || fl.result.isVariant) stage.classList.add("state-miracle");
    phaseBadge.textContent = "完了";
    recipeHint.className = "recipe-hint known";
    recipeHint.textContent = fl.result.extractNote || "鑑定完了";
    extractHud.classList.add("hidden");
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
  document.getElementById("res-rank-seal").className = `wax-seal rank-${sp.rank}`;
  document.getElementById("res-rank-badge").textContent = sp.rank;
  document.getElementById("res-tier-badge").textContent = item.tier === 0 ? "残滓" : `T${item.tier}`;

  const modeBadge = document.getElementById("res-mode-badge");
  if (res.mode === "vector") { modeBadge.textContent = "自由錬成"; modeBadge.classList.remove("hidden"); }
  else if (res.mode === "catalyst") { modeBadge.textContent = `触媒 +${res.catalystCount}`; modeBadge.classList.remove("hidden"); }
  else modeBadge.classList.add("hidden");

  document.getElementById("res-variant-badge").classList.toggle("hidden", !res.isVariant);
  document.getElementById("res-new-badge").classList.toggle("hidden", !res.isNew);
  document.getElementById("res-purity").textContent = `純度 ${sp.purity.toFixed(1)}%`;
  document.getElementById("res-name").textContent = item.name;

  const mutEl = document.getElementById("res-mutation");
  if (sp.mutation && D.MUTATIONS[sp.mutation]) {
    const m = D.MUTATIONS[sp.mutation];
    mutEl.textContent = `変異特性：${m.name}（価値 ×${m.mult}）`;
    mutEl.classList.remove("hidden");
  } else mutEl.classList.add("hidden");

  document.getElementById("res-desc").textContent = item.desc;
  const price = getSpecimenPrice(sp);
  document.getElementById("res-price").textContent = `${price.toLocaleString()} G`;
  document.getElementById("btn-sell-now").textContent = `即売却 (+${price.toLocaleString()}G)`;

  const subBtn = document.getElementById("btn-sublimate");
  const canSub = sp.itemId !== "ash" && res.sublimatedCount < 2 && !(sp.rank === "S" && sp.mutation);
  subBtn.classList.toggle("hidden", !canSub);
  if (canSub) {
    const odds = getSublimateSuccessChance(res.sublimatedCount);
    document.getElementById("sublimate-odds").textContent = `成功 ${Math.round(odds * 100)}%：ランク＆変異率上昇 ／ 失敗：灰に転落`;
  }
}

function getSublimateSuccessChance(count) {
  const syn = getShowcaseSynergies();
  return Math.min(0.90, (count === 0 ? 0.62 : 0.42) + (STATE.upgrades.speed || 0) * 0.03 + (isFeverActive() ? 0.12 : 0) + syn.sublimateBonus);
}

// =========================================================
// 7. 往復スイートスポット抽出（素材ロストなし・純粋な快感）
// =========================================================
function getPendulumZone(fl) {
  const dist = Math.abs(fl.needlePos - 0.5);
  if (dist <= fl.crimsonHalf) return { key: "crimson", name: "赤化 — 臨界ジャスト！", bonus: "ランク急上昇＆亜種・変異チャンス！", color: "#ff6b8b", progress: 0.92 };
  if (dist <= fl.goldHalf)    return { key: "gold",    name: "黄化 — 高純度ゾーン",   bonus: "品質＋1期待・純度UP",             color: "#fae4a6", progress: 0.64 };
  return { key: "white", name: "白化 — 安定抽出", bonus: "外しても合成は必ず成功", color: "#dce6fa", progress: 0.34 };
}

function startDistillation() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") return;
  const filled = getSlotSpecimens(fl).filter(Boolean);
  if (filled.length < 2) return;

  STATE.lastInputs = filled.map((s) => s.itemId);
  if (filled.length >= 3) STATE.stats.multiCrafted = (STATE.stats.multiCrafted || 0) + 1;

  const usedUids = new Set(filled.map((s) => s.uid));
  STATE.inventory = STATE.inventory.filter((x) => !usedUids.has(x.uid));
  STATE.showcase = STATE.showcase.map((s) => (usedUids.has(s) ? null : s));

  const prof = computeExtractProfile(filled);
  const syn = getShowcaseSynergies();
  const useFever = isFeverActive();

  const boostedUpgrades = {
    ...STATE.upgrades,
    burner: (STATE.upgrades.burner || 0) + (useFever ? 2 : 0),
    coil: (STATE.upgrades.coil || 0) + (useFever ? 3 : 0) + Math.round(syn.variantBonus * 25),
  };

  fl.status = "brewing";
  fl.brewingSpecimens = filled;
  fl.needlePhase = 0;
  fl.needlePos = 0.05;
  fl.needleSpeed = prof.needleSpeed;
  fl.crimsonHalf = prof.crimsonHalf;
  fl.goldHalf = prof.goldHalf;
  fl.riskBonus = prof.riskBonus;
  fl.lastZone = "white";
  fl.usedFeverCharge = useFever;
  fl.pendingOutcome = D.resolveSynthesis(filled, boostedUpgrades, getAtelierRankInfo().rank);
  fl.slots = [null, null, null, null];

  if (useFever) STATE.feverCharges = Math.max(0, STATE.feverCharges - 1);

  AudioFX.brewStart();
  haptic(14);
  saveState();
  renderHeader();
  renderAtelier();
}

let lastAnimTime = performance.now();
function pendulumLoop(now) {
  const dt = Math.min(0.05, (now - lastAnimTime) / 1000);
  lastAnimTime = now;

  const fl = FLASKS[activeFlaskIdx];
  if (fl.status === "brewing" && activeTab === "atelier") {
    fl.needlePhase += fl.needleSpeed * dt;
    // 滑らかな往復コサイン波（0.04 〜 0.96）
    fl.needlePos = 0.5 - Math.cos(fl.needlePhase) * 0.46;
    const z = getPendulumZone(fl);

    document.getElementById("extract-needle").style.left = `${(fl.needlePos * 100).toFixed(2)}%`;
    const zName = document.getElementById("extract-zone-name");
    zName.textContent = z.name;
    zName.style.color = z.color;
    document.getElementById("extract-zone-bonus").textContent = z.bonus;

    if (z.key !== fl.lastZone) {
      fl.lastZone = z.key;
      stage3D.setHeatPhase(z.key, z.progress);
    } else {
      stage3D.setBrewProgress(z.progress);
    }
  }
  requestAnimationFrame(pendulumLoop);
}
requestAnimationFrame(pendulumLoop);

function handleStopExtract() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "brewing" || !fl.pendingOutcome) return;

  const z = getPendulumZone(fl);
  const outcome = fl.pendingOutcome;
  const syn = getShowcaseSynergies();

  AudioFX.extractStop(z.key);
  haptic(z.key === "crimson" ? [25, 30, 35] : 14);

  let itemId = outcome.itemId;
  let rankKey = outcome.rankKey;
  let mutation = outcome.mutation;
  let isVariant = outcome.isVariant;
  let ascended = false;
  let extractNote = "白化・安定抽出";

  const curIdx = D.RANK_MAP[rankKey].idx;

  if (z.key === "gold") {
    extractNote = "黄化・高純度抽出";
    if (curIdx > 0 && Math.random() < 0.58) { rankKey = D.RANKS[curIdx - 1].key; ascended = true; }
    if (!mutation && Math.random() < 0.16 + syn.mutationBonus) {
      const keys = Object.keys(D.MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }
  } else if (z.key === "crimson") {
    STATE.stats.crimsonStops = (STATE.stats.crimsonStops || 0) + 1;
    extractNote = "赤化・臨界ジャスト抽出！";
    const jump = Math.random() < 0.30 + fl.riskBonus ? 2 : 1;
    if (curIdx > 0) { rankKey = D.RANKS[Math.max(0, curIdx - jump)].key; ascended = true; }

    // レア亜種の大化け抽選
    if (!isVariant) {
      const recs = D.RESULT_TO_RECIPES[itemId] || [];
      const baseRec = recs.find((x) => !x.isVariantDrop && x.variants && x.variants.length > 0);
      if (baseRec && Math.random() < 0.24 + fl.riskBonus + syn.variantBonus + (fl.usedFeverCharge ? 0.18 : 0)) {
        itemId = baseRec.variants[0].id;
        isVariant = true;
      }
    }
    if (!mutation && Math.random() < 0.36 + fl.riskBonus + syn.mutationBonus + (fl.usedFeverCharge ? 0.18 : 0)) {
      const keys = Object.keys(D.MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }
  }

  const sp = makeSpecimen(itemId, rankKey, mutation);
  if (syn.purityBonus > 0) sp.purity = Number(Math.min(99.9, sp.purity + syn.purityBonus).toFixed(1));
  const item = D.ITEMS[sp.itemId];

  fl.result = {
    specimen: sp, isVariant, isMiracle: outcome.isMiracle || ascended,
    isReversal: outcome.isReversal, mode: outcome.mode, similarity: outcome.similarity,
    catalystCount: outcome.catalystCount, sublimatedCount: 0,
    isNew: !STATE.dex[sp.itemId], extractNote,
  };

  fl.status = "revealing";
  renderAtelier();

  const shouldBlackout = Boolean(item.goal || (sp.rank === "S" && (z.key === "crimson" || outcome.isReversal)) || (isVariant && z.key === "crimson"));
  const finalIdx = D.RANK_MAP[sp.rank].idx;
  const shouldRankBreak = !shouldBlackout && finalIdx <= 1 && (ascended || z.key === "crimson" || outcome.isMiracle);

  if (shouldBlackout) {
    playBlackoutSequence(item.goal ? "大業完成" : isVariant ? "希少亜種・発現" : "至高の結晶", () => finalizeBrewResult(fl));
  } else if (shouldRankBreak) {
    const startIdx = Math.min(4, finalIdx + (finalIdx === 0 ? 3 : 2));
    playRankBreakSequence(D.RANKS[startIdx].key, sp.rank, () => finalizeBrewResult(fl));
  } else {
    finalizeBrewResult(fl);
  }
}

function finalizeBrewResult(fl) {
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
  if (!fl.usedFeverCharge) addFeverGauge(18 + (res.isVariant ? 12 : 0) + (sp.rank === "S" ? 14 : 0));
  saveState();

  stage3D.triggerRevealFlash(parseInt((item.glow || "#fae4a6").slice(1), 16));
  AudioFX.reveal(sp.rank, res.isVariant, !!item.goal);
  FX.stageBurst(item.glow || "#fae4a6", item.goal ? 72 : sp.rank === "S" ? 54 : 30);
  if (sp.rank === "S" || item.goal) haptic([25, 40, 55]);

  if (item.goal) showCutin("大業完成", item.name);
  else if (res.isVariant && res.isNew) showCutin("希少亜種・初発見", item.name);

  renderHeader();
  renderAtelier();
  checkAtelierRankUp();
}

function handleSublimate() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  const res = fl.result;
  const sp = res.specimen;
  const odds = getSublimateSuccessChance(res.sublimatedCount);
  const syn = getShowcaseSynergies();
  const stage = document.getElementById("alchemy-stage");

  STATE.stats.totalSublimated += 1;
  stage.classList.add("shake");
  setTimeout(() => stage.classList.remove("shake"), 360);

  if (Math.random() < odds) {
    const curIdx = D.RANK_MAP[sp.rank].idx;
    const nextRank = D.RANKS[Math.max(0, curIdx - (Math.random() < 0.28 ? 2 : 1))].key;
    sp.rank = nextRank;
    sp.purity = Math.max(sp.purity, randomPurityForRank(nextRank));
    if (!sp.mutation && Math.random() < 0.5 + (STATE.upgrades.coil || 0) * 0.05 + syn.mutationBonus) {
      const keys = Object.keys(D.MUTATIONS);
      sp.mutation = keys[Math.floor(Math.random() * keys.length)];
    }
    res.sublimatedCount += 1;
    res.extractNote = `昇華成功 (+${res.sublimatedCount})`;
    recordDexObject(STATE.dex, sp);
    addFeverGauge(14);
    stage3D.triggerRevealFlash(0xdca8ff);
    AudioFX.reveal(sp.rank, true, sp.rank === "S");
    haptic([20, 35, 45]);
    FX.stageBurst("#dca8ff", 48);
    toast(`昇華成功 — ランク ${sp.rank}${sp.mutation ? `・${D.MUTATIONS[sp.mutation].name}` : ""}`);
  } else {
    res.specimen = makeSpecimen("ash", Math.random() < 0.35 ? "C" : "D", null);
    res.isVariant = false;
    res.isNew = recordDexObject(STATE.dex, res.specimen);
    res.sublimatedCount = 99;
    res.extractNote = "昇華失敗 — 灰に転落";
    AudioFX.fail();
    haptic(55);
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
  if (STATE.inventory.length >= getCabinetCap()) return toast("標本棚が満杯です。売却か増築をしてください");
  STATE.inventory.unshift(fl.result.specimen);
  fl.status = "idle"; fl.result = null;
  AudioFX.tap(); saveState(); renderHeader(); renderAtelier();
  toast("標本棚へ収めました");
}

function sellCurrentResult() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  const price = getSpecimenPrice(fl.result.specimen);
  STATE.gold += price; STATE.stats.totalEarned += price;
  fl.status = "idle"; fl.result = null;
  AudioFX.coin(); saveState(); renderHeader(); renderAtelier();
  toast(`売却しました (+${price.toLocaleString()} G)`);
}

function applyItemIdsToActiveFlask(itemIds) {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") { toast("表示中の炉は稼働中です"); return false; }
  const picked = [], used = new Set();
  for (const id of itemIds.slice(0, 4)) {
    const cands = STATE.inventory.filter((x) => x.itemId === id && !used.has(x.uid))
      .sort((a, b) => D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score);
    if (!cands.length) { toast(`「${D.ITEMS[id]?.name || id}」が不足しています`); return false; }
    used.add(cands[0].uid); picked.push(cands[0].uid);
  }
  fl.slots = [picked[0] || null, picked[1] || null, picked[2] || null, picked[3] || null];
  AudioFX.tap(); renderAtelier();
  return true;
}

function handleForage() {
  const now = Date.now();
  if (now < forageCooldownUntil) return toast(`夜霧が晴れるまであと ${Math.ceil((forageCooldownUntil - now) / 1000)} 秒`);
  if (STATE.inventory.length >= getCabinetCap()) return toast("標本棚が満杯です");
  const ar = getAtelierRankInfo().rank;
  const pool = D.RAW_ITEMS.filter((x) => x.tier === 1 && (x.unlock || 1) <= ar);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const rank = Math.random() < 0.20 ? "B" : Math.random() < 0.60 ? "C" : "D";
  const sp = makeSpecimen(chosen.id, rank);
  STATE.inventory.unshift(sp); recordDexObject(STATE.dex, sp);
  forageCooldownUntil = now + 2200;
  AudioFX.tap(); saveState(); renderHeader(); renderAtelier();
  toast(`夜の採取：${chosen.name} (${rank})`);
  checkAtelierRankUp();
}

// =========================================================
// 8. TAB 2: 直感レシピ導線ボード（「今作れる」＋2大ゴール）
// =========================================================
function renderRouteCardHTML(itemId, rec, opts = {}) {
  const it = D.ITEMS[itemId];
  const found = Boolean(STATE.dex[itemId]);
  const needSame = rec && rec.a === rec.b;
  const hasA = rec ? countOwned(rec.a) >= (needSame ? 2 : 1) : false;
  const hasB = rec ? countOwned(rec.b) >= (needSame ? 2 : 1) : false;
  const craftable = Boolean(rec && hasA && hasB);

  // 未発見なら名前を伏せてワクワクを残す（ゴール名のみ目標として表示）
  const title = found || it.goal ? it.name : `？？？ (${it.cat}・T${it.tier})`;
  const formulaHtml = rec
    ? `<span class="${hasA ? "ing-ok" : "ing-miss"}">${D.ITEMS[rec.a].name}</span> ＋ <span class="${hasB ? "ing-ok" : "ing-miss"}">${D.ITEMS[rec.b].name}</span>`
    : "特殊入手";

  const ctaHtml = craftable
    ? `<button class="route-cta" data-guide-set="${rec.a}__${rec.b}">調合へ</button>`
    : (rec && D.ITEMS[rec.a].tier === 1 && !hasA) || (rec && D.ITEMS[rec.b].tier === 1 && !hasB)
      ? `<button class="route-cta" data-guide-shop="1">市場へ</button>`
      : `<button class="route-cta" data-guide-detail="${it.id}">詳細</button>`;

  return `
    <div class="route-card ${craftable ? "craftable" : ""} ${found ? "discovered" : ""}">
      <div class="route-icon">${renderItemThumbHTML(it.id, { size: 42, unknown: !found })}</div>
      <div class="route-body">
        <div class="route-title-row">
          ${!found && craftable ? `<span class="attr-pill pill-new">NEW!</span>` : ""}
          ${it.goal ? `<span class="attr-pill pill-var">大業</span>` : ""}
          <span class="route-name">${title}</span>
          ${found ? `<span class="rank-${STATE.dex[itemId].bestRank}" style="font-family:var(--font-display);font-weight:700;">${STATE.dex[itemId].bestRank}</span>` : ""}
        </div>
        <div class="route-formula">${formulaHtml}${opts.extraNote || ""}</div>
      </div>
      ${ctaHtml}
    </div>
  `;
}

function renderGuideBoard() {
  const wrap = document.getElementById("route-board");

  if (activeRoute === "now") {
    // 1. 今手持ちで即作れる「未発見レシピ」を最優先表示
    const readyNew = [];
    const oneStepAway = [];
    const readyKnown = [];

    D.RECIPES.forEach((r) => {
      const needSame = r.a === r.b;
      const hasA = countOwned(r.a) >= (needSame ? 2 : 1);
      const hasB = countOwned(r.b) >= (needSame ? 2 : 1);
      const found = Boolean(STATE.dex[r.result]);

      if (hasA && hasB) {
        if (!found) readyNew.push(r);
        else readyKnown.push(r);
      } else if (!found && (hasA || hasB) && (STATE.dex[r.a] || STATE.dex[r.b])) {
        oneStepAway.push(r);
      }
    });

    let html = "";
    html += `<div>
      <div class="route-group-head"><span>今すぐ作れる未発見レシピ</span><span>${readyNew.length} 件</span></div>
      <div class="route-list">
        ${readyNew.length > 0
          ? readyNew.slice(0, 12).map((r) => renderRouteCardHTML(r.result, r)).join("")
          : `<div class="empty-state">手持ちで作れる未発見レシピはありません。市場で新素材を買うか下の「あと1歩」をチェック！</div>`}
      </div>
    </div>`;

    if (oneStepAway.length > 0) {
      html += `<div>
        <div class="route-group-head"><span>あと素材1つで発見できるレシピ</span><span>${oneStepAway.length} 件</span></div>
        <div class="route-list">${oneStepAway.slice(0, 8).map((r) => renderRouteCardHTML(r.result, r)).join("")}</div>
      </div>`;
    }

    if (readyKnown.length > 0) {
      html += `<div>
        <div class="route-group-head"><span>高品質・亜種掘りできる既知レシピ</span><span>${readyKnown.length} 件</span></div>
        <div class="route-list">${readyKnown.slice(0, 6).map((r) => renderRouteCardHTML(r.result, r)).join("")}</div>
      </div>`;
    }
    wrap.innerHTML = html;
    return;
  }

  const stages = GUIDE_ROUTES[activeRoute] || [];
  wrap.innerHTML = stages.map((st) => {
    const doneCnt = st.ids.filter((id) => STATE.dex[id]).length;
    const cards = st.ids.map((id) => {
      const recs = D.RESULT_TO_RECIPES[id] || [];
      const rec = recs[0];
      return renderRouteCardHTML(id, rec, { extraNote: rec && rec.isVariantDrop ? "（低確率亜種）" : "" });
    }).join("");
    return `<div><div class="route-group-head"><span>${st.label}</span><span>${doneCnt} / ${st.ids.length}</span></div><div class="route-list">${cards}</div></div>`;
  }).join("");
}

// =========================================================
// 9. TAB 3: 市場（左アイコン・中詳細＆ピルバッジ・右購入の横1行カード）
// =========================================================
function renderMarket() {
  renderMarketMaterials();
  renderMarketCrates();
  renderMarketUpgrades();
}

function renderMarketMaterials() {
  const ar = getAtelierRankInfo().rank;
  const baseItems = D.RAW_ITEMS.filter((x) => x.tier === 1);

  document.getElementById("market-materials-list").innerHTML = baseItems.map((it) => {
    const locked = (it.unlock || 1) > ar;
    const owned = countOwned(it.id);
    const price5 = Math.round(it.buy * 5 * 0.92);
    const rolePill = STABILIZER_POWER[it.id]
      ? `<span class="attr-pill pill-stab">安定剤</span>`
      : VOLATILE_POWER[it.id]
        ? `<span class="attr-pill pill-vol">高揮発</span>`
        : "";

    return `
      <div class="market-card ${locked ? "locked" : ""}">
        <div class="market-icon">${renderItemThumbHTML(it.id, { size: 44, unknown: locked })}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${locked ? "？？？" : it.name}</span>
            <span class="attr-pill">${it.cat}</span>
            ${locked ? "" : rolePill}
          </div>
          <div class="market-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[it.unlock - 1].roman} で解禁` : it.desc}</div>
          ${!locked ? `<div class="market-owned">所持：${owned}個</div>` : ""}
        </div>
        <div class="market-buy-col">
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
    STATE.inventory.unshift(sp); recordDexObject(STATE.dex, sp); ranks.push(sp.rank);
  }
  AudioFX.coin(); saveState(); renderHeader(); renderMarketMaterials();
  toast(`${it.name} ×${qty} 仕入れ完了 (${ranks.join("/")})`);
  checkAtelierRankUp();
}

function renderMarketCrates() {
  const ar = getAtelierRankInfo().rank;
  document.getElementById("market-crates-list").innerHTML = D.CRATES.map((cr) => {
    const locked = cr.reqRank > ar;
    return `
      <div class="market-card ${locked ? "locked" : ""}">
        <div class="market-icon" style="font-family:var(--font-display);font-size:24px;color:var(--gold-glow);">❖</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${cr.name}</span>
            <span class="attr-pill pill-var">${cr.pulls}個入</span>
          </div>
          <div class="market-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[cr.reqRank - 1].roman} で解禁` : cr.desc}</div>
        </div>
        <div class="market-buy-col">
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
    if (cr.pool === "astral_mix" && roll < 0.28 && t3VarPool.length) chosen = t3VarPool[Math.floor(Math.random() * t3VarPool.length)];
    else if (cr.pool !== "base_high" && roll < 0.56) chosen = t2Pool[Math.floor(Math.random() * t2Pool.length)];
    else chosen = basePool[Math.floor(Math.random() * basePool.length)];
    const sp = makeSpecimen(chosen.id, rollShopRank(cr.minRankIdx), Math.random() < (cr.pool === "astral_mix" ? 0.32 : 0.12) ? Object.keys(D.MUTATIONS)[Math.floor(Math.random() * 5)] : null);
    STATE.inventory.unshift(sp); recordDexObject(STATE.dex, sp); pulled.push(sp);
  }

  AudioFX.reveal("A", pulled.some((p) => D.ITEMS[p.itemId].variant), false);
  FX.burst(window.innerWidth / 2, window.innerHeight * 0.35, "#fae4a6", 44);
  saveState(); renderHeader(); renderMarketCrates();

  stopDetail3D();
  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero" style="margin-bottom:10px;">
      <div class="panel-title-en">CRATE OPENED</div>
      <div class="modal-title">${cr.name}</div>
    </div>
    <div class="market-list">
      ${pulled.map((sp) => {
        const it = D.ITEMS[sp.itemId];
        return `
          <div class="market-card">
            <div class="market-icon">${renderItemThumbHTML(sp.itemId, { size: 42, mutation: sp.mutation })}</div>
            <div class="market-info">
              <div class="market-title-row">
                <span class="rank-${sp.rank}" style="font-family:var(--font-display);font-size:15px;font-weight:700;">${sp.rank}</span>
                <span class="market-name">${it.name}</span>
                ${it.variant ? `<span class="attr-pill pill-var">レア亜種</span>` : ""}
              </div>
              <div class="market-desc">純度 ${sp.purity.toFixed(1)}%${sp.mutation ? ` / 変異：${D.MUTATIONS[sp.mutation].name}` : ""}</div>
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
  document.getElementById("market-upgrades-list").innerHTML = D.UPGRADES.map((u) => {
    const lv = STATE.upgrades[u.id] || 0;
    const isMax = lv + 1 >= u.maxLv;
    const nextCost = isMax ? 0 : u.costs[lv + 1];
    return `
      <div class="market-card">
        <div class="market-icon" style="font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--gold-glow);">Lv.${lv + 1}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${u.name}</span>
            <span class="attr-pill">${u.titles[lv]}</span>
          </div>
          <div class="market-desc">${u.desc}</div>
          ${!isMax ? `<div class="market-owned" style="color:var(--gold-glow);">次段階：${u.titles[lv + 1]}</div>` : ""}
        </div>
        <div class="market-buy-col">
          <button class="buy-btn" data-buy-upg="${u.id}" ${isMax || STATE.gold < nextCost ? "disabled" : ""}>${isMax ? "MAX" : `${nextCost.toLocaleString()} G`}</button>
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

  STATE.gold -= cost; STATE.upgrades[upgId] = lv + 1;
  AudioFX.reveal("A", false, false);
  saveState(); renderHeader(); renderMarketUpgrades(); renderFlaskTabs();
  toast(`工房改装：「${u.titles[lv + 1]}」へ強化しました`);
}

// =========================================================
// 10. TAB 4: 図鑑（3〜4列タイルグリッド＋セクション区切り）
// =========================================================
function renderItemVectorPillsHTML(itemId) {
  const v = D.VECTORS[itemId];
  if (!v) return "";
  return D.VISIBLE_AXES
    .map((ax) => ({ ...ax, val: v[ax.idx] }))
    .filter((ax) => ax.val > 0.2)
    .sort((a, b) => b.val - a.val)
    .slice(0, 3)
    .map((ax) => `<span class="vec-pill" style="--vp-col:${ax.color};"><span>${ax.label}</span><span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span></span>`)
    .join("");
}

function renderGrimoire() {
  const all = D.RAW_ITEMS;
  const foundKeys = Object.keys(STATE.dex);
  document.getElementById("dex-found-count").textContent = `${foundKeys.length} / ${all.length}`;
  document.getElementById("dex-s-count").textContent = `${foundKeys.filter((k) => STATE.dex[k].bestRank === "S").length}`;
  const totalVar = all.filter((x) => x.variant || x.secret).length;
  const foundVar = all.filter((x) => (x.variant || x.secret) && STATE.dex[x.id]).length;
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
  if (filtered.length === 0) { listEl.innerHTML = `<div class="empty-state">該当する項目がありません</div>`; return; }

  const groups = [
    { title: "TIER I — 基礎素材", match: (x) => x.tier === 1 },
    { title: "TIER II — 一次精製・抽出", match: (x) => x.tier === 2 },
    { title: "TIER III — 二次加工・貴金属", match: (x) => x.tier === 3 },
    { title: "TIER IV — 大錬成・裏秘宝", match: (x) => x.tier === 4 },
    { title: "MAGNUM OPUS — 大業・創世", match: (x) => x.tier >= 5 },
    { title: "RESIDUE — 残滓", match: (x) => x.tier === 0 },
  ];

  listEl.innerHTML = groups.map((g) => {
    const items = filtered.filter(g.match);
    if (items.length === 0) return "";
    const foundIn = items.filter((x) => STATE.dex[x.id]).length;
    const tiles = items.map((it) => {
      const rec = STATE.dex[it.id];
      const found = Boolean(rec);
      const cls = ["item-tile", found ? "" : "unknown", it.variant || it.secret ? "is-variant" : "", it.goal ? "is-goal" : ""].filter(Boolean).join(" ");
      return `
        <div class="${cls}" data-dex-id="${it.id}">
          ${found ? `<span class="tile-rank rank-${rec.bestRank}">${rec.bestRank}</span>` : ""}
          <span class="tile-corner">${it.variant ? "亜" : it.secret ? "裏" : `T${it.tier}`}</span>
          <div class="tile-icon">${renderItemThumbHTML(it.id, { size: 46, unknown: !found })}</div>
          <div class="tile-name">${found ? it.name : "？？？"}</div>
          <div class="tile-sub ${found ? "" : "muted"}">${found ? `${it.price.toLocaleString()}G` : it.cat}</div>
        </div>
      `;
    }).join("");
    return `
      <div>
        <div class="dex-section-head"><span>${g.title}</span><span class="dex-section-count">${foundIn} / ${items.length}</span></div>
        <div class="tile-grid">${tiles}</div>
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
    ? `<div class="detail-box" style="grid-column:1/-1;"><div class="detail-box-label">入手方法</div><div class="detail-box-val">${it.tier === 1 ? "市場の素材仕入れ ／ 夜の採取" : "再蒸留（昇華）失敗時の副産物"}</div></div>`
    : recipes.map((r) => `
        <div class="detail-box" style="grid-column:1/-1;">
          <div class="detail-box-label">${r.isVariantDrop ? "レア亜種として発現する固有配合" : "固有調合配合"}</div>
          <div class="detail-box-val" style="font-size:12.5px;">${found ? `${D.ITEMS[r.a].name} ＋ ${D.ITEMS[r.b].name}` : (r.hint || "近しい属性の組み合わせ")}</div>
          ${found ? `<button class="btn btn-dark-gold" style="margin-top:8px;width:100%;padding:8px;font-size:11.5px;" data-set-recipe="${r.a}__${r.b}">この配合を調合台にセット</button>` : ""}
        </div>
      `).join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport"><span class="detail-3d-hint">ドラッグで3D標本を回転</span></div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:6px;">
        <span class="attr-pill">T${it.tier}</span>
        <span class="attr-pill">${it.cat}</span>
        ${it.variant ? `<span class="attr-pill pill-var">レア亜種</span>` : ""}
        ${it.secret ? `<span class="attr-pill pill-var">裏レシピ</span>` : ""}
        ${it.goal ? `<span class="attr-pill pill-new">大業ゴール</span>` : ""}
      </div>
      <div class="res-name">${found ? it.name : "未発見の物質"}</div>
      ${found ? `<div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>` : ""}
      <p class="res-desc">${found ? it.desc : "未記録の物質です。「導線」タブや下のヒントから調合を探ってみましょう。"}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box"><div class="detail-box-label">最高刻印 / 純度</div><div class="detail-box-val">${found ? `${rec.bestRank} (${rec.bestPurity.toFixed(1)}%)` : "—"}</div></div>
      <div class="detail-box"><div class="detail-box-label">基本査定額</div><div class="detail-box-val" style="color:var(--gold-glow);">${found ? `${it.price.toLocaleString()} G` : "—"}</div></div>
      ${recipeHtml}
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => mountDetail3D(document.getElementById("detail-3d-viewport"), it.id, null, !found));
}

// =========================================================
// 11. TAB 5: 標本棚（額縁3スロット＋3〜4列タイルグリッド）
// =========================================================
function renderCabinet() {
  document.getElementById("cabinet-used").textContent = STATE.inventory.length;
  document.getElementById("cabinet-max").textContent = getCabinetCap();

  const romans = ["I", "II", "III"];
  document.getElementById("showcase-row").innerHTML = [0, 1, 2].map((idx) => {
    const uid = STATE.showcase[idx];
    const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
    if (!sp) {
      return `<div class="showcase-slot empty"><span class="showcase-empty-num">${romans[idx]}</span><span class="showcase-empty-lbl">展示枠 ${romans[idx]}</span></div>`;
    }
    return `
      <div class="showcase-slot" data-specimen-uid="${sp.uid}">
        <span class="tile-rank rank-${sp.rank}">${sp.rank}</span>
        ${renderItemThumbHTML(sp.itemId, { size: 52, mutation: sp.mutation })}
        <div class="showcase-name">${D.ITEMS[sp.itemId].name}</div>
      </div>
    `;
  }).join("");

  const syn = getShowcaseSynergies();
  document.getElementById("synergy-bar").innerHTML = syn.activeList.length > 0
    ? syn.activeList.map((s) => `<div class="synergy-item"><span class="synergy-name">${s.name}</span><span class="synergy-eff">${s.eff}</span></div>`).join("")
    : `<div class="synergy-empty">下の標本をタップして飾ると工房シナジーが発動します</div>`;

  const sortMode = document.getElementById("cabinet-sort").value;
  const sorted = [...STATE.inventory].sort((a, b) => {
    if (sortMode === "rank") return D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.purity - a.purity;
    if (sortMode === "tier") return D.ITEMS[b.itemId].tier - D.ITEMS[a.itemId].tier || D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score;
    if (sortMode === "price") return getSpecimenPrice(b) - getSpecimenPrice(a);
    return b.createdAt - a.createdAt;
  });

  const grid = document.getElementById("cabinet-grid");
  if (sorted.length === 0) { grid.innerHTML = `<div class="empty-state">標本棚は空です。</div>`; return; }

  grid.innerHTML = sorted.map((sp) => {
    const it = D.ITEMS[sp.itemId];
    const isShow = STATE.showcase.includes(sp.uid);
    return `
      <div class="item-tile ${sp.mutation ? "mut-glow" : ""} ${it.variant ? "is-variant" : ""}" data-specimen-uid="${sp.uid}">
        <span class="tile-rank rank-${sp.rank}">${sp.rank}</span>
        ${sp.locked || isShow ? `<span class="tile-flag" title="${isShow ? "展示中" : "保護中"}"></span>` : ""}
        <div class="tile-icon">${renderItemThumbHTML(sp.itemId, { size: 46, mutation: sp.mutation })}</div>
        <div class="tile-name">${it.name}</div>
        <div class="tile-sub">${getSpecimenPrice(sp).toLocaleString()} G</div>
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
      <div class="detail-3d-stage" id="detail-3d-viewport"><span class="detail-3d-hint">ドラッグで3D標本を回転</span></div>
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:4px;">
        <div class="wax-seal rank-${sp.rank}" style="width:38px;height:38px;font-size:19px;">${sp.rank}</div>
        <div class="res-name">${it.name}</div>
      </div>
      ${sp.mutation ? `<div class="res-mutation" style="display:inline-block;margin-top:4px;">変異：${D.MUTATIONS[sp.mutation].name}</div>` : ""}
      <div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>
      <p class="res-desc">${it.desc}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box"><div class="detail-box-label">純度</div><div class="detail-box-val">${sp.purity.toFixed(1)}%</div></div>
      <div class="detail-box"><div class="detail-box-label">査定額</div><div class="detail-box-val" style="color:var(--gold-glow);">${price.toLocaleString()} G</div></div>
    </div>
    <div class="detail-btn-row">
      <button class="btn btn-gold-solid" style="padding:9px;font-size:11.5px;" data-sp-use="${sp.uid}">調合台にセット</button>
      <button class="btn btn-dark-gold" style="padding:9px;font-size:11.5px;" data-sp-lock="${sp.uid}">${sp.locked ? "保護ロック解除" : "保護ロック"}</button>
      <button class="btn btn-dark-gold" style="padding:9px;font-size:11.5px;" data-sp-show="${sp.uid}">${showIdx >= 0 ? `展示枠${showIdx + 1}から外す` : "特別展示に飾る"}</button>
      <button class="btn btn-danger-outline" style="padding:9px;font-size:11.5px;" data-sp-sell="${sp.uid}" ${sp.locked ? "disabled" : ""}>売却 (+${price.toLocaleString()}G)</button>
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => mountDetail3D(document.getElementById("detail-3d-viewport"), sp.itemId, sp.mutation, false));
}

function handleBulkSell() {
  const targets = STATE.inventory.filter((sp) => (sp.rank === "D" || sp.rank === "E") && !sp.locked && !STATE.showcase.includes(sp.uid));
  if (targets.length === 0) return toast("売却対象のロック外 D/E 標本がありません");
  const total = targets.reduce((sum, sp) => sum + getSpecimenPrice(sp), 0);
  const ids = new Set(targets.map((x) => x.uid));
  STATE.inventory = STATE.inventory.filter((x) => !ids.has(x.uid));
  STATE.gold += total; STATE.stats.totalEarned += total;
  AudioFX.coin(); saveState(); renderHeader(); renderCabinet();
  toast(`${targets.length}点を一括売却 (+${total.toLocaleString()} G)`);
}

// =========================================================
// 12. タブ切替・設定・イベント登録
// =========================================================
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === `tab-${tabName}`));
  document.querySelectorAll(".nav-btn").forEach((el) => el.classList.toggle("active", el.dataset.tab === tabName));
  if (tabName === "atelier") { stage3D.resize(); renderAtelier(); }
  if (tabName === "roadmap") renderGuideBoard();
  if (tabName === "market") renderMarket();
  if (tabName === "grimoire") renderGrimoire();
  if (tabName === "cabinet") renderCabinet();
}

function openSettings() {
  const ar = getAtelierRankInfo();
  document.getElementById("settings-stats").innerHTML = `
    称号：<strong>${ar.title}</strong>（Rank ${ar.roman}）<br>
    総調合回数：${STATE.stats.totalCrafted} 回（自由錬成 ${STATE.stats.totalVectorCrafts || 0} 回）<br>
    赤化・臨界抽出：${STATE.stats.crimsonStops || 0} 回<br>
    昇華チャレンジ：${STATE.stats.totalSublimated} 回<br>
    レア亜種発現：${STATE.stats.totalVariants} 回<br>
    累計収益：${STATE.stats.totalEarned.toLocaleString()} G
  `;
  openModal("settings-modal");
}

function bindEvents() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => { AudioFX.tap(); switchTab(btn.dataset.tab); });
  });

  document.getElementById("btn-sound").addEventListener("click", () => {
    STATE.soundOn = !STATE.soundOn; saveState(); renderHeader();
    if (STATE.soundOn) AudioFX.tap();
  });
  document.getElementById("btn-settings").addEventListener("click", openSettings);
  document.getElementById("quest-claim-btn").addEventListener("click", claimCurrentOrder);

  // 抽出ボタン（ステージ全体タップでも抽出可能にして操作感アップ）
  document.getElementById("btn-stop-extract").addEventListener("click", handleStopExtract);
  document.getElementById("alchemy-stage").addEventListener("pointerdown", (e) => {
    if (FLASKS[activeFlaskIdx].status === "brewing" && !e.target.closest("button")) {
      handleStopExtract();
    }
  });

  document.getElementById("flask-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".flask-tab");
    if (!btn) return;
    const idx = Number(btn.dataset.flaskIdx);
    if (idx >= getUnlockedFlaskCount()) return toast("市場「工房改装 → 並列蒸留台」で解放できます");
    activeFlaskIdx = idx; lastStageSpecimenKey = null; AudioFX.tap(); renderAtelier();
  });

  for (let i = 0; i < 4; i++) {
    document.getElementById(`slot-btn-${i}`).addEventListener("click", () => {
      const fl = FLASKS[activeFlaskIdx];
      if (fl.status !== "idle" || !fl.slots[i]) return;
      fl.slots[i] = null; AudioFX.slotOut(); renderAtelier();
    });
  }

  document.getElementById("tray-filter-bar").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tray-filter]");
    if (!tab) return;
    activeTrayFilter = tab.dataset.trayFilter;
    document.querySelectorAll("#tray-filter-bar .pill-tab").forEach((b) => b.classList.toggle("active", b === tab));
    renderTray();
  });

  document.getElementById("tray-grid").addEventListener("click", (e) => {
    const tile = e.target.closest("[data-tray-item]");
    if (!tile || tile.disabled) return;
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status !== "idle") return;
    const emptyIdx = fl.slots.indexOf(null);
    if (emptyIdx < 0) return toast("スロット満杯（上のスロットをタップで外せます）");

    const itemId = tile.dataset.trayItem;
    const used = new Set(fl.slots.filter(Boolean));
    const cand = STATE.inventory.filter((x) => x.itemId === itemId && !used.has(x.uid))
      .sort((a, b) => D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.purity - a.purity)[0];
    if (!cand) return;
    fl.slots[emptyIdx] = cand.uid;
    AudioFX.tap(); haptic(8); renderAtelier();
  });

  document.getElementById("btn-synthesize").addEventListener("click", startDistillation);
  document.getElementById("btn-clear-slots").addEventListener("click", () => { FLASKS[activeFlaskIdx].slots = [null, null, null, null]; AudioFX.slotOut(); renderAtelier(); });
  document.getElementById("btn-repeat").addEventListener("click", () => { if (STATE.lastInputs) applyItemIdsToActiveFlask(STATE.lastInputs); });
  document.getElementById("btn-forage-quick").addEventListener("click", handleForage);
  document.getElementById("btn-keep").addEventListener("click", keepCurrentResult);
  document.getElementById("btn-sell-now").addEventListener("click", sellCurrentResult);
  document.getElementById("btn-sublimate").addEventListener("click", handleSublimate);

  // 導線ボード
  document.getElementById("route-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-route]");
    if (!btn) return;
    activeRoute = btn.dataset.route;
    document.querySelectorAll("#route-tabs .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    AudioFX.tap(); renderGuideBoard();
  });
  document.getElementById("route-board").addEventListener("click", (e) => {
    const setBtn = e.target.closest("[data-guide-set]");
    if (setBtn) { switchTab("atelier"); applyItemIdsToActiveFlask(setBtn.dataset.guideSet.split("__")); return; }
    if (e.target.closest("[data-guide-shop]")) { AudioFX.tap(); switchTab("market"); return; }
    const detBtn = e.target.closest("[data-guide-detail]");
    if (detBtn) { AudioFX.tap(); openDexDetail(detBtn.dataset.guideDetail); }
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
    document.querySelectorAll("#dex-filter-bar .pill-tab").forEach((b) => b.classList.toggle("active", b === tab));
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

  // 詳細モーダル
  document.getElementById("detail-body").addEventListener("click", (e) => {
    const setRec = e.target.closest("[data-set-recipe]");
    if (setRec) { closeModal("detail-modal"); switchTab("atelier"); applyItemIdsToActiveFlask(setRec.dataset.setRecipe.split("__")); return; }
    const useBtn = e.target.closest("[data-sp-use]");
    if (useBtn) {
      const uid = useBtn.dataset.spUse;
      const fl = FLASKS[activeFlaskIdx];
      if (fl.status !== "idle") return toast("表示中の炉は稼働中です");
      if (!fl.slots.includes(uid)) { const emptyIdx = fl.slots.indexOf(null); fl.slots[emptyIdx >= 0 ? emptyIdx : 3] = uid; }
      closeModal("detail-modal"); switchTab("atelier"); AudioFX.tap(); return;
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
      else { const emptyIdx = STATE.showcase.indexOf(null); STATE.showcase[emptyIdx >= 0 ? emptyIdx : 0] = uid; }
      saveState(); renderHeader(); renderCabinet(); openSpecimenDetail(uid); return;
    }
    const sellBtn = e.target.closest("[data-sp-sell]");
    if (sellBtn) {
      const uid = sellBtn.dataset.spSell;
      const sp = STATE.inventory.find((x) => x.uid === uid);
      if (!sp || sp.locked) return;
      const price = getSpecimenPrice(sp);
      STATE.inventory = STATE.inventory.filter((x) => x.uid !== uid);
      STATE.showcase = STATE.showcase.map((s) => (s === uid ? null : s));
      STATE.gold += price; STATE.stats.totalEarned += price;
      AudioFX.coin(); saveState(); closeModal("detail-modal"); renderHeader(); renderCabinet();
      toast(`売却しました (+${price.toLocaleString()} G)`);
    }
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.closeModal)));
  document.querySelectorAll(".modal-backdrop").forEach((bg) => bg.addEventListener("click", (e) => { if (e.target === bg) closeModal(bg.id); }));

  document.getElementById("btn-export-save").addEventListener("click", async () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(STATE))));
    try { await navigator.clipboard.writeText(code); toast("セーブコードをコピーしました"); }
    catch { prompt("以下をコピーしてください", code); }
  });
  document.getElementById("btn-import-save").addEventListener("click", () => {
    const code = prompt("セーブコードを貼り付けてください");
    if (!code) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!parsed || !Array.isArray(parsed.inventory)) throw new Error();
      STATE = parsed; saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
      toast("セーブデータを復元しました");
    } catch { toast("セーブコードが正しくありません"); }
  });
  document.getElementById("btn-reset-save").addEventListener("click", () => {
    if (!confirm("本当に工房の記録をすべて初期化しますか？")) return;
    localStorage.removeItem(SAVE_KEY); LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    STATE = createInitialState();
    FLASKS.forEach((fl) => { fl.status = "idle"; fl.slots = [null, null, null, null]; fl.result = null; fl.pendingOutcome = null; });
    lastStageSpecimenKey = null; saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
    toast("データを初期化しました");
  });
}

bindEvents();
renderHeader();
renderAtelier();
