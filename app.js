/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v4.0
   Full Engine:
     - Pull-Back Heat Extraction (Black -> White -> Gold -> Crimson / Burst)
     - 4-Slot Instability & Stabilizer Puzzle
     - Wunderkammer Display Synergies (Passive Atelier Builds)
     - Turn-Based Blood Moon Fever (5 Charges, No Time Pressure)
     - Interactive Constellation Star Map (1-Step Fog of War + Hints)
     - Wax Seal Rank Ascension & GLB-Ready High-Jewelry 3D Sync
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
} from "./renderer.js";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v4";
const LEGACY_KEYS = [
  "nocturnal_alchemist_save_v3",
  "nocturnal_alchemist_save_v2",
  "nocturnal_alchemist_save_v1",
];

// =========================================================
// 1. 安定剤・不安定度定義＆常駐依頼
// =========================================================
const STABILIZER_POWER = {
  sea_salt: 18,
  beeswax: 15,
  quartz: 12,
  purified_salt: 26,
  soda_glass: 20,
  venetian_glass: 28,
  amber_varnish: 18,
  glass_sphere: 22,
  sleep_balm: 16,
  pearl_powder: 16,
};

const VOLATILE_POWER = {
  sulfur: 22,
  mercury: 18,
  meteor_iron: 22,
  nitre: 26,
  phoenix_powder: 30,
  aqua_regia: 28,
  red_mercury: 28,
  scarlet_elixir: 34,
  cinnabar: 20,
  dragon_cinnabar: 28,
  rubedo_flame: 32,
  crimson_heart: 34,
};

const ORDERS = [
  { id: "o1",  text: "炉に火を入れ、最初の抽出を完了する", reward: 180, check: (s) => s.stats.totalCrafted >= 1 },
  { id: "o2",  text: "ラベンダー精油 または 薔薇の蒸留水 を錬成", reward: 220, check: (s) => Boolean(s.dex.lavender_oil || s.dex.rose_water) },
  { id: "o3",  text: "「赤化」ゾーンで火を止めて臨界抽出する", reward: 300, check: (s) => (s.stats.crimsonStops || 0) >= 1 },
  { id: "o4",  text: "素材を3個以上同時に投入して調合する", reward: 280, check: (s) => (s.stats.multiCrafted || 0) >= 1 },
  { id: "o5",  text: "標本棚の「特別展示」に標本を1つ飾る", reward: 260, check: (s) => s.showcase.some(Boolean) },
  { id: "o6",  text: "図鑑を10種発見しアトリエRank IIへ昇格", reward: 500, check: (s) => Object.keys(s.dex).length >= 10 },
  { id: "o7",  text: "市場の「工房改装」で機材を1つ強化する", reward: 440, check: (s) => Object.values(s.upgrades).some((v) => v > 0) },
  { id: "o8",  text: "ソーダ硝子 または 精錬銅の延べ棒 を錬成", reward: 540, check: (s) => Boolean(s.dex.soda_glass || s.dex.refined_copper) },
  { id: "o9",  text: "ランクA以上の標本を生み出す", reward: 680, check: (s) => Object.values(s.dex).some((d) => d.bestRank === "A" || d.bestRank === "S") },
  { id: "o10", text: "レア亜種を初めて引き当てる", reward: 800, check: (s) => s.stats.totalVariants >= 1 },
  { id: "o11", text: "図鑑を26種発見しアトリエRank IIIへ昇格", reward: 1200, check: (s) => Object.keys(s.dex).length >= 26 },
  { id: "o12", text: "錬成銀 または 錬成金 を精製する", reward: 1600, check: (s) => Boolean(s.dex.alchemical_silver || s.dex.alchemical_gold) },
  { id: "o13", text: "紅の水銀 または 透明な硝子球 を錬成", reward: 2100, check: (s) => Boolean(s.dex.red_mercury || s.dex.glass_sphere) },
  { id: "o14", text: "図鑑を46種発見しアトリエRank IVへ昇格", reward: 3200, check: (s) => Object.keys(s.dex).length >= 46 },
  { id: "o15", text: "太陽の結晶 または 月の結晶 を完成させる", reward: 4200, check: (s) => Boolean(s.dex.solar_crystal || s.dex.lunar_crystal) },
  { id: "o16", text: "硝子の中の小銀河 または 天球の精密機構 を錬成", reward: 4800, check: (s) => Boolean(s.dex.mini_galaxy || s.dex.celestial_clockwork) },
  { id: "o17", text: "大業『賢者の石』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.philosopher_stone || s.dex.crimson_philosopher) },
  { id: "o18", text: "大業『天球の箱庭』を完成させる", reward: 12000, check: (s) => Boolean(s.dex.celestial_garden || s.dex.eden_cosmos) },
  { id: "o19", text: "最終統合『星辰の創世球』へ到達する", reward: 35000, check: (s) => Boolean(s.dex.orphic_egg || s.dex.nocturne_genesis) },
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
      crimsonStops: 0,
      totalBursts: 0,
      totalSublimated: 0,
      totalMiracles: 0,
      totalVariants: 0,
      totalVectorCrafts: 0,
      totalEarned: 0,
    },
    orderIndex: 0,
    endlessTargetCraft: 5,
    feverGauge: 0,
    feverCharges: 0, // 時間制限なし：残り調合回数制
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
        crimsonStops: 0,
        totalBursts: 0,
        totalSublimated: 0,
        totalMiracles: 0,
        totalVariants: 0,
        totalVectorCrafts: 0,
        totalEarned: 0,
        ...(parsed.stats || {}),
      },
      feverCharges: Number(parsed.feverCharges || 0),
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
    // ignore
  }
}

// 並列フラスコ状態
const FLASKS = [0, 1, 2].map((id) => ({
  id,
  status: "idle", // idle | brewing | revealing | ready
  slots: [null, null, null, null],
  brewingSpecimens: [],
  heat: 0,
  heatSpeed: 0.2,
  instability: 20,
  burstThreshold: 0.9,
  lastPhaseKey: "black",
  usedFeverCharge: false,
  pendingOutcome: null,
  result: null,
}));

let activeFlaskIdx = 0;
let activeTab = "atelier";
let activeTrayFilter = "all";
let activeMarketTab = "materials";
let activeDexFilter = "all";
let forageCooldownUntil = 0;
let lastStageSpecimenKey = null;

const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));

// =========================================================
// 3. 展示シナジー（特別展示3枠の工房パッシブビルド）
// =========================================================
function getShowcaseSynergies() {
  const displayed = STATE.showcase
    .map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) : null))
    .filter(Boolean);

  const fx = {
    priceMult: 1.0,
    variantBonus: 0,
    mutationBonus: 0,
    instabilityDelta: 0,
    crimsonWidthBonus: 0,
    sublimateBonus: 0,
    purityBonus: 0,
    activeList: [],
  };

  if (displayed.length === 0) return fx;

  let starCount = 0;
  let elixirCount = 0;
  let sCount = 0;
  let mutCount = 0;
  let goalCount = 0;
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
    fx.priceMult += 0.25;
    fx.variantBonus += 0.12;
    fx.instabilityDelta -= 10;
    fx.activeList.push({ name: "大業の威光", eff: "査定+25%・亜種率+12%・不安定度-10" });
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
    const cw = sCount * 0.025;
    const sb = sCount * 0.04;
    fx.crimsonWidthBonus += cw;
    fx.sublimateBonus += sb;
    fx.activeList.push({ name: `黄金の炉心 ×${sCount}`, eff: `赤化帯拡大・昇華率 +${Math.round(sb * 100)}%` });
  }
  if (mutCount >= 2) {
    const mb = mutCount >= 3 ? 0.22 : 0.10;
    fx.mutationBonus += mb;
    fx.activeList.push({ name: "変異の万華鏡", eff: `変異発現率 +${Math.round(mb * 100)}%` });
  }
  if (displayed.length === 3 && catSet.size === 3) {
    fx.instabilityDelta -= 14;
    fx.purityBonus += 3.5;
    fx.activeList.push({ name: "三原質の調和", eff: "不安定度 -14・純度底上げ" });
  }

  return fx;
}

// =========================================================
// 4. 4スロット不安定度＆止め時ゾーン計算
// =========================================================
function computeInstabilityProfile(specimens) {
  if (!specimens || specimens.length === 0) {
    return { instability: 0, burstThreshold: 0.90, speed: 0.20, label: "待機", color: "#75e6b6", riskBonus: 0 };
  }

  const syn = getShowcaseSynergies();
  let val = 18;
  specimens.forEach((sp) => {
    const it = D.ITEMS[sp.itemId];
    if (!it) return;
    val += Math.max(0, (it.tier - 1) * 11);
    if (it.variant || it.secret) val += 14;
    if (sp.mutation) val += 6;
    if (VOLATILE_POWER[sp.itemId]) val += VOLATILE_POWER[sp.itemId];
    if (STABILIZER_POWER[sp.itemId]) val -= STABILIZER_POWER[sp.itemId];
  });

  // 3〜4個投入時のエネルギー負荷
  val += Math.max(0, specimens.length - 2) * 10;
  // 工房の冷却強化＆展示シナジー＆紅月フィーバーによる安定化
  val -= (STATE.upgrades.speed || 0) * 4;
  val += syn.instabilityDelta;
  if (STATE.feverCharges > 0) val -= 12;

  const instability = Math.max(5, Math.min(100, Math.round(val)));

  // 暴発境界（0.74が赤化開始。不安定度が高いほど赤化帯が狭く速くなる代わりにリターン大）
  const baseThreshold = 0.94 - (instability / 100) * 0.13 + syn.crimsonWidthBonus + (STATE.feverCharges > 0 ? 0.03 : 0);
  const burstThreshold = Math.max(0.81, Math.min(0.96, baseThreshold));
  // 1秒あたり進むゲージ量（約3.5〜5.5秒で暴発到達）
  const speed = 0.175 + (instability / 100) * 0.125;
  // 不安定度が高いほど赤化抽出時のレア亜種＆変異ボーナスが跳ね上がる
  const riskBonus = Number(((instability / 100) * 0.24).toFixed(3));

  let label = "極めて安定";
  let color = "#75e6b6";
  if (instability >= 78) { label = "暴走寸前（超高リターン）"; color = "#ff5c7c"; }
  else if (instability >= 55) { label = "高揮発（高リターン）"; color = "#f7b267"; }
  else if (instability >= 32) { label = "適度な反応"; color = "#7dd8ff"; }

  return { instability, burstThreshold, speed, label, color, riskBonus };
}

// =========================================================
// 5. Web Audio 音響（上品なガラス＆鐘の響き）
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
      tone(146.8, 0.34, "triangle", 0.07, 0, 220);
      tone(523.25, 0.26, "sine", 0.04, 0.06, 659.25);
    },
    phaseShift: (idx) => {
      const freqs = [440, 587.33, 783.99, 1046.5];
      const f = freqs[Math.min(3, idx)];
      tone(f, 0.22, "triangle", 0.06, 0);
      tone(f * 1.5, 0.18, "sine", 0.035, 0.03);
    },
    extractStop: (isCrimson) => {
      tone(isCrimson ? 1174.66 : 783.99, 0.24, "triangle", 0.07, 0, isCrimson ? 1760 : 1046.5);
    },
    blackoutSilence: () => tone(65, 0.28, "sine", 0.08, 0, 32),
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
      tone(260, 0.22, "sawtooth", 0.06, 0, 100);
      tone(160, 0.42, "triangle", 0.055, 0.08, 65);
    },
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

const haptic = (pattern) => {
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
};

// =========================================================
// 6. 2D 繊細パーティクルオーバーレイ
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
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.5,
        r: 1.0 + Math.random() * 2.2, life: 1, decay: 0.018 + Math.random() * 0.024,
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
      b.x += b.vx; b.y += b.vy; b.vx *= 0.94; b.vy = b.vy * 0.94 + 0.03; b.life -= b.decay;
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
// 7. 計算・紅月（回数制）・演出ヘルパー
// =========================================================
function isFeverActive() {
  return (STATE.feverCharges || 0) > 0;
}

function getSpecimenPrice(sp) {
  const item = D.ITEMS[sp.itemId];
  if (!item) return 0;
  const syn = getShowcaseSynergies();
  const rMult = (D.RANK_MAP[sp.rank] || D.RANK_MAP.C).mult;
  const mMult = sp.mutation && D.MUTATIONS[sp.mutation] ? D.MUTATIONS[sp.mutation].mult : 1;
  const purityBonus = 1 + (sp.purity / 100) * 0.25;
  const feverMult = isFeverActive() ? 1.5 : 1.0;
  return Math.max(5, Math.round(item.price * rMult * mMult * purityBonus * syn.priceMult * feverMult));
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

function countOwned(itemId) {
  return STATE.inventory.filter((x) => x.itemId === itemId).length;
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
  document.getElementById("blackout-text").textContent = labelText || "至高の結晶";
  el.classList.remove("hidden");
  el.querySelectorAll(".blackout-slash, .blackout-flash, .blackout-text").forEach((n) => {
    n.style.animation = "none";
    void n.offsetWidth;
    n.style.animation = "";
  });

  AudioFX.blackoutSilence();
  haptic([35, 340, 60]);
  setTimeout(() => AudioFX.slash(), 420);
  setTimeout(() => {
    el.classList.add("hidden");
    onComplete();
  }, 940);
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
  let stepIdx = 0;

  const runStep = () => {
    const r = steps[stepIdx];
    sealEl.className = `wax-seal seal-lg rank-${r.key}`;
    charEl.textContent = r.key;
    subEl.textContent = stepIdx === steps.length - 1 ? `王宮刻印・${r.label}` : "純度昇格…";

    AudioFX.rankBreak(stepIdx);
    haptic(20);
    stage3D.pulseResonance(stepIdx + 1, parseInt(r.color.slice(1), 16));

    stepIdx++;
    if (stepIdx < steps.length) setTimeout(runStep, 310);
    else {
      setTimeout(() => {
        overlay.classList.add("hidden");
        onComplete();
      }, 420);
    }
  };
  runStep();
}

function syncFeverVisuals() {
  const active = isFeverActive();
  document.body.classList.toggle("fever-active", active);
  stage3D.setFever(active);
}

function addFeverGauge(amount) {
  if (isFeverActive()) return;
  STATE.feverGauge = Math.min(100, (STATE.feverGauge || 0) + amount);
  if (STATE.feverGauge >= 100) {
    STATE.feverGauge = 0;
    STATE.feverCharges = 5;
    syncFeverVisuals();
    AudioFX.feverStart();
    haptic([40, 50, 70]);
    showCutin("残り5回の調合を祝福", "紅月の夜");
    toast("紅月の夜（残り5回）：赤化帯拡大・亜種＆変異率大幅UP・査定1.5倍！");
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
    text: `通算調合回数 ${target} 回に到達する（現在 ${STATE.stats.totalCrafted}）`,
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
  haptic(25);
  const rect = document.getElementById("quest-banner").getBoundingClientRect();
  FX.burst(rect.right - 60, rect.top + rect.height / 2, "#f7e6b2", 26);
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

function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
}

// =========================================================
// 8. ヘッダー・調合ステージ・直置き高速トレイ
// =========================================================
function getSlotSpecimens(fl) {
  return fl.slots.map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) || null : null));
}

function renderHeader() {
  document.getElementById("stat-gold").textContent = STATE.gold.toLocaleString();
  const ar = getAtelierRankInfo();
  document.getElementById("stat-atelier").textContent = `Rank ${ar.roman}`;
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
  syncFeverVisuals();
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
        ? `炉 ${romans[i]} 加熱中`
        : fl.status === "ready"
          ? `炉 ${romans[i]} 完了`
          : `炉 ${romans[i]}`;
    return `<button class="${cls}" data-flask-idx="${i}"><span class="flask-dot"></span><span>${label}</span></button>`;
  }).join("");
}

function renderVectorHUD(filledSpecimens, analysis, instabProf) {
  const hud = document.getElementById("vector-hud");
  const pillsEl = document.getElementById("vector-pills");
  const readEl = document.getElementById("stability-readout");

  if (filledSpecimens.length === 0) {
    hud.classList.add("hidden");
    return;
  }

  hud.classList.remove("hidden");
  let topAxes = [];
  let text = "";

  if (analysis) {
    topAxes = analysis.topVisible;
    const riskTxt = `赤化リターン +${Math.round(instabProf.riskBonus * 100)}%`;
    text = `位相：${analysis.latentLabel} ／ ${riskTxt}`;
  } else {
    const v = D.VECTORS[filledSpecimens[0].itemId];
    topAxes = D.VISIBLE_AXES
      .map((ax) => ({ ...ax, val: v[ax.idx] }))
      .filter((ax) => ax.val > 0.16)
      .sort((a, b) => b.val - a.val)
      .slice(0, 3);
    text = STABILIZER_POWER[filledSpecimens[0].itemId]
      ? "安定剤：炉の暴発リスクを抑えます"
      : VOLATILE_POWER[filledSpecimens[0].itemId]
        ? "高揮発素材：赤化時のレア率が上昇します"
        : "もう1つ選択すると調合を開始できます";
  }

  pillsEl.innerHTML = topAxes.map((ax) => `
    <span class="vec-pill" style="--vp-col:${ax.color};">
      <span>${ax.label}</span>
      <span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span>
    </span>
  `).join("");
  readEl.textContent = text;
}

function renderTray() {
  const fl = FLASKS[activeFlaskIdx];
  const usedUids = new Set(fl.slots.filter(Boolean));
  const selectedSpecimens = getSlotSpecimens(fl).filter(Boolean);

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
    const cls = ["tray-tile", e.hintLevel > 0 && !depleted ? "resonates" : "", depleted ? "depleted" : ""].filter(Boolean).join(" ");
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
    ${renderItemThumbHTML(sp.itemId, { size: 32, mutation: sp.mutation })}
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
  const chickenHud = document.getElementById("chicken-hud");
  const vecHud = document.getElementById("vector-hud");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");
  const instabWrap = document.getElementById("instability-bar-wrap");

  if (fl.status === "idle") {
    fl.slots = fl.slots.map((uid) => (uid && STATE.inventory.some((x) => x.uid === uid) ? uid : null));
  }

  const slotSpecimens = getSlotSpecimens(fl);
  const filled = slotSpecimens.filter(Boolean);
  stage.classList.remove("state-idle", "state-brewing", "state-miracle");

  if (fl.status === "idle") {
    stage.classList.add("state-idle");
    phaseBadge.textContent = isFeverActive() ? `紅月の夜（残${STATE.feverCharges}）` : "待機";
    chickenHud.classList.add("hidden");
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
    const instabProf = computeInstabilityProfile(filled);
    renderVectorHUD(filled, analysis, instabProf);

    // 不安定度バー更新
    if (filled.length >= 1) {
      instabWrap.classList.remove("hidden");
      const fill = document.getElementById("instab-fill");
      fill.style.width = `${instabProf.instability}%`;
      fill.style.background = instabProf.color;
      const txt = document.getElementById("instab-text");
      txt.textContent = `${instabProf.instability}%・${instabProf.label}`;
      txt.style.color = instabProf.color;
    } else {
      instabWrap.classList.add("hidden");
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
      synthText.textContent = catCount > 0 ? `触媒強化で加熱 (${filled.length})` : "炉に火を入れる";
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
      synthText.textContent = `深層加熱を開始 (${filled.length})`;
    }

    for (let i = 0; i < 4; i++) renderSlotCell(i, slotSpecimens[i]);
    document.getElementById("btn-repeat").disabled = !STATE.lastInputs;
    renderTray();
  } else if (fl.status === "brewing" || fl.status === "revealing") {
    stage.classList.add("state-brewing");
    phaseBadge.textContent = fl.status === "revealing" ? "鑑定中" : "加熱中";
    recipeHint.className = "recipe-hint unknown-spark";
    recipeHint.textContent = fl.status === "revealing" ? "結晶が定着しています…" : "暴発前に好きなタイミングで抽出";
    chickenHud.classList.toggle("hidden", fl.status === "revealing");
    appraisal.classList.add("hidden");
    controls.classList.add("hidden");
    dragHint.classList.add("hidden");
    vecHud.classList.add("hidden");

    // 止め時ゲージの赤化＆暴発ゾーン幅を反映（黒26 + 白24 + 黄24 = 74%）
    const crimsonPct = Math.max(5, Math.round((fl.burstThreshold - 0.74) * 100));
    document.getElementById("cg-crimson").style.width = `${crimsonPct}%`;

    if (lastStageSpecimenKey !== null) {
      stage3D.clearSpecimen();
      lastStageSpecimenKey = null;
    }
    stage3D.setSlots(fl.brewingSpecimens);
    stage3D.setBrewing(true);
    updateChickenHUD(fl);
  } else if (fl.status === "ready" && fl.result) {
    const sp = fl.result.specimen;
    const item = D.ITEMS[sp.itemId];
    if (sp.rank === "S" || item.goal || fl.result.isVariant) stage.classList.add("state-miracle");
    phaseBadge.textContent = "抽出完了";
    recipeHint.className = "recipe-hint known";
    recipeHint.textContent = fl.result.extractNote || "鑑定完了";
    chickenHud.classList.add("hidden");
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
  const seal = document.getElementById("res-rank-seal");
  seal.className = `wax-seal rank-${sp.rank}`;
  document.getElementById("res-rank-badge").textContent = sp.rank;

  document.getElementById("res-tier-badge").textContent = item.tier === 0 ? "残滓" : `T${item.tier}`;

  const modeBadge = document.getElementById("res-mode-badge");
  if (res.mode === "vector") {
    modeBadge.textContent = `深層錬成 ${Math.round((res.similarity || 0.7) * 100)}%`;
    modeBadge.classList.remove("hidden");
  } else if (res.mode === "catalyst") {
    modeBadge.textContent = `触媒 +${res.catalystCount}`;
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
      `成功 ${Math.round(odds * 100)}%：ランク＆変異率上昇 ／ 失敗：灰に転落`;
  }
}

function getSublimateSuccessChance(count) {
  const syn = getShowcaseSynergies();
  const speedBonus = (STATE.upgrades.speed || 0) * 0.03;
  const feverBonus = isFeverActive() ? 0.12 : 0;
  const base = count === 0 ? 0.62 : 0.42;
  return Math.min(0.90, base + speedBonus + feverBonus + syn.sublimateBonus);
}

// =========================================================
// 9. 止め時チキンレース・ループ＆抽出判定
// =========================================================
function getHeatPhaseInfo(heat, burstThreshold) {
  if (heat >= burstThreshold) return { key: "burst",   idx: 4, name: "暴発", bonus: "限界超過", color: "#ff3355" };
  if (heat >= 0.74)           return { key: "crimson", idx: 3, name: "赤化 — 臨界点", bonus: "ランク＆亜種・変異 大幅UP！", color: "#ff5c7c" };
  if (heat >= 0.50)           return { key: "gold",    idx: 2, name: "黄化 — 高純度", bonus: "品質＋1期待・亜種UP", color: "#f7dc88" };
  if (heat >= 0.26)           return { key: "white",   idx: 1, name: "白化 — 精製",   bonus: "安定抽出・純度UP", color: "#dce6fa" };
  return { key: "black", idx: 0, name: "黒化 — 加熱開始", bonus: "安全圏", color: "#9ba3b8" };
}

function updateChickenHUD(fl) {
  const info = getHeatPhaseInfo(fl.heat, fl.burstThreshold);
  document.getElementById("chicken-needle").style.left = `${Math.min(100, fl.heat * 100).toFixed(2)}%`;
  const phaseEl = document.getElementById("chicken-phase-name");
  phaseEl.textContent = info.name;
  phaseEl.style.color = info.color;
  document.getElementById("chicken-bonus-text").textContent = info.bonus;
  stage3D.setHeatPhase(info.key, fl.heat);
}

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

  const prof = computeInstabilityProfile(filled);
  const syn = getShowcaseSynergies();
  const useFever = isFeverActive();

  const boostedUpgrades = {
    ...STATE.upgrades,
    burner: (STATE.upgrades.burner || 0) + (useFever ? 2 : 0),
    coil: (STATE.upgrades.coil || 0) + (useFever ? 3 : 0) + Math.round(syn.variantBonus * 25),
  };

  const outcome = D.resolveSynthesis(filled, boostedUpgrades, getAtelierRankInfo().rank);

  fl.status = "brewing";
  fl.brewingSpecimens = filled;
  fl.heat = 0.02;
  fl.heatSpeed = prof.speed;
  fl.instability = prof.instability;
  fl.burstThreshold = prof.burstThreshold;
  fl.riskBonus = prof.riskBonus;
  fl.lastPhaseKey = "black";
  fl.usedFeverCharge = useFever;
  fl.pendingOutcome = outcome;
  fl.slots = [null, null, null, null];

  if (useFever) STATE.feverCharges = Math.max(0, STATE.feverCharges - 1);

  AudioFX.brewStart();
  haptic(16);
  saveState();
  renderHeader();
  renderAtelier();
}

// チキンレース針の進行（表示中のアクティブ炉のみ進む＝別タブで勝手に暴発しない親切設計）
let lastFrameTime = performance.now();
function heatLoop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  const fl = FLASKS[activeFlaskIdx];
  if (fl.status === "brewing" && activeTab === "atelier") {
    // 後半ほどわずかに加速し、赤化手前のスリルを作る
    const accel = 1 + fl.heat * 0.55;
    fl.heat += fl.heatSpeed * accel * dt;

    const info = getHeatPhaseInfo(fl.heat, fl.burstThreshold);
    if (info.key !== fl.lastPhaseKey) {
      fl.lastPhaseKey = info.key;
      if (info.key !== "burst") {
        AudioFX.phaseShift(info.idx);
        haptic(info.key === "crimson" ? [15, 25, 20] : 10);
      }
    }

    if (fl.heat >= fl.burstThreshold) {
      triggerBurstFailure(fl);
    } else {
      updateChickenHUD(fl);
    }
  }
  requestAnimationFrame(heatLoop);
}
requestAnimationFrame(heatLoop);

function triggerBurstFailure(fl) {
  fl.status = "ready";
  fl.brewingSpecimens = [];
  fl.pendingOutcome = null;
  STATE.stats.totalBursts = (STATE.stats.totalBursts || 0) + 1;
  STATE.stats.totalCrafted += 1;

  const ashSp = makeSpecimen("ash", Math.random() < 0.3 ? "C" : "D", null);
  const isNew = recordDexObject(STATE.dex, ashSp);
  fl.result = {
    specimen: ashSp,
    isVariant: false,
    isMiracle: false,
    isReversal: false,
    mode: "recipe",
    similarity: 1,
    catalystCount: 0,
    sublimatedCount: 99,
    isNew,
    extractNote: "熱量暴発 — 灰に転落",
  };

  const stage = document.getElementById("alchemy-stage");
  stage.classList.add("shake");
  setTimeout(() => stage.classList.remove("shake"), 400);
  AudioFX.fail();
  haptic([60, 40, 80]);
  FX.stageBurst("#8a90a2", 34);
  toast("限界を超過して暴発！ 安定剤を混ぜるか早めに火を止めてください");

  saveState();
  renderHeader();
  renderAtelier();
}

function handleStopExtract() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "brewing" || !fl.pendingOutcome) return;

  const info = getHeatPhaseInfo(fl.heat, fl.burstThreshold);
  const outcome = fl.pendingOutcome;
  const syn = getShowcaseSynergies();

  AudioFX.extractStop(info.key === "crimson");
  haptic(info.key === "crimson" ? [25, 30, 35] : 14);

  let itemId = outcome.itemId;
  let rankKey = outcome.rankKey;
  let mutation = outcome.mutation;
  let isVariant = outcome.isVariant;
  let ascended = false;
  let extractNote = "黒化抽出（安全）";

  const curIdx = D.RANK_MAP[rankKey].idx;

  if (info.key === "white") {
    extractNote = "白化抽出（安定）";
    if (curIdx > 1 && Math.random() < 0.25) rankKey = D.RANKS[curIdx - 1].key;
  } else if (info.key === "gold") {
    extractNote = "黄化抽出（高純度）";
    if (curIdx > 0 && Math.random() < 0.55) {
      rankKey = D.RANKS[curIdx - 1].key;
      ascended = true;
    }
    if (!mutation && Math.random() < 0.14 + syn.mutationBonus) {
      const keys = Object.keys(D.MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }
  } else if (info.key === "crimson") {
    STATE.stats.crimsonStops = (STATE.stats.crimsonStops || 0) + 1;
    extractNote = "赤化・臨界抽出！";
    // 確実なランク＋1（さらに低確率で＋2）
    const jump = Math.random() < 0.28 + fl.riskBonus ? 2 : 1;
    if (curIdx > 0) {
      rankKey = D.RANKS[Math.max(0, curIdx - jump)].key;
      ascended = true;
    }
    // 亜種昇格リロール（不安定度が高いほど大化けしやすい）
    if (!isVariant) {
      const recs = D.RESULT_TO_RECIPES[itemId] || [];
      const baseRec = recs.find((x) => !x.isVariantDrop && x.variants && x.variants.length > 0);
      if (baseRec && Math.random() < 0.20 + fl.riskBonus + syn.variantBonus + (fl.usedFeverCharge ? 0.16 : 0)) {
        itemId = baseRec.variants[0].id;
        isVariant = true;
      }
    }
    // 変異タグ大幅UP
    if (!mutation && Math.random() < 0.32 + fl.riskBonus + syn.mutationBonus + (fl.usedFeverCharge ? 0.18 : 0)) {
      const keys = Object.keys(D.MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }
  }

  const sp = makeSpecimen(itemId, rankKey, mutation);
  if (syn.purityBonus > 0) {
    sp.purity = Number(Math.min(99.9, sp.purity + syn.purityBonus).toFixed(1));
  }
  const item = D.ITEMS[sp.itemId];

  fl.result = {
    specimen: sp,
    isVariant,
    isMiracle: outcome.isMiracle || ascended,
    isReversal: outcome.isReversal,
    mode: outcome.mode,
    similarity: outcome.similarity,
    catalystCount: outcome.catalystCount,
    sublimatedCount: 0,
    isNew: !STATE.dex[sp.itemId],
    extractNote,
  };

  fl.status = "revealing";
  renderAtelier();

  const shouldBlackout = Boolean(item.goal || (sp.rank === "S" && (info.key === "crimson" || outcome.isReversal)) || (isVariant && info.key === "crimson"));
  const finalIdx = D.RANK_MAP[sp.rank].idx;
  const shouldRankBreak = !shouldBlackout && finalIdx <= 1 && (ascended || info.key === "crimson" || outcome.isMiracle);

  if (shouldBlackout) {
    const lbl = item.goal ? "大業完成" : isVariant ? "希少亜種・発現" : "至高の結晶";
    playBlackoutSequence(lbl, () => finalizeBrewResult(fl));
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

  if (!fl.usedFeverCharge) {
    addFeverGauge(18 + (res.isVariant ? 12 : 0) + (sp.rank === "S" ? 14 : 0));
  }
  saveState();

  stage3D.triggerRevealFlash(parseInt((item.glow || "#f7e6b2").slice(1), 16));
  AudioFX.reveal(sp.rank, res.isVariant, !!item.goal);
  FX.stageBurst(item.glow || "#f7e6b2", item.goal ? 72 : sp.rank === "S" ? 54 : 30);
  if (sp.rank === "S" || item.goal) haptic([25, 40, 55]);

  if (item.goal) showCutin("大業完成", item.name);
  else if (res.isVariant && res.isNew) showCutin("希少亜種・初発見", item.name);

  renderHeader();
  renderAtelier();
  checkAtelierRankUp();
}

// 再蒸留（昇華）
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
  setTimeout(() => stage.classList.remove("shake"), 380);

  if (Math.random() < odds) {
    const curIdx = D.RANK_MAP[sp.rank].idx;
    const jump = Math.random() < 0.28 ? 2 : 1;
    const nextRank = D.RANKS[Math.max(0, curIdx - jump)].key;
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
    res.extractNote = "昇華失敗 — 灰に転落";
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
  forageCooldownUntil = now + 2400;
  AudioFX.tap();
  saveState();
  renderHeader();
  renderAtelier();
  toast(`夜の採取：${chosen.name} (${rank})`);
  checkAtelierRankUp();
}

// =========================================================
// 10. TAB 2: インタラクティブ星図マップ（1歩先だけ霧が晴れる）
// =========================================================
const StarMap = (() => {
  const canvas = document.getElementById("starmap-canvas");
  const ctx = canvas.getContext("2d");

  // 116種（ash除く）の星座座標を16Dベクトル＋Tierから決定論的に配置
  const nodes = [];
  const nodeById = {};
  const tierRadius = { 1: 115, 2: 245, 3: 390, 4: 535, 5: 665, 6: 770 };

  const itemsByTier = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  D.RAW_ITEMS.forEach((it) => {
    if (it.tier >= 1 && itemsByTier[it.tier]) itemsByTier[it.tier].push(it);
  });

  // 各Tier内でベクトルの優勢角度順にソートして綺麗に均等配置
  const axisAngles = [0, 0.8, 1.6, 2.35, 3.15, 3.95, 4.75, 5.55];
  Object.entries(itemsByTier).forEach(([tStr, list]) => {
    const tier = Number(tStr);
    const enriched = list.map((it) => {
      const v = D.VECTORS[it.id] || [];
      let sx = 0, sy = 0;
      for (let k = 0; k < 8; k++) {
        sx += Math.cos(axisAngles[k]) * (v[k] || 0);
        sy += Math.sin(axisAngles[k]) * (v[k] || 0);
      }
      const ang = Math.atan2(sy, sx);
      return { it, ang };
    });
    enriched.sort((a, b) => a.ang - b.ang);

    const baseR = tierRadius[tier];
    enriched.forEach((entry, idx) => {
      const theta = (idx / Math.max(1, enriched.length)) * Math.PI * 2 - Math.PI / 2;
      const jitter = (idx % 2 === 0 ? 1 : -1) * (tier >= 2 && tier <= 4 ? 18 : 0);
      const r = tier === 6 ? (idx === 0 ? 0 : 48) : baseR + jitter;
      // Tier 6（最終統合ゴール）は最外周の北極星位置に配置
      const x = tier === 6 ? (idx === 0 ? 0 : 75) : Math.cos(theta) * r;
      const y = tier === 6 ? -tierRadius[6] : Math.sin(theta) * r;
      const node = { id: entry.it.id, item: entry.it, x, y, r: entry.it.goal ? 13 : entry.it.tier === 1 ? 9 : 8 };
      nodes.push(node);
      nodeById[entry.it.id] = node;
    });
  });

  // 星座の接続線（固有レシピの親子）
  const edges = [];
  D.RECIPES.forEach((r) => {
    const target = nodeById[r.result];
    if (!target) return;
    if (nodeById[r.a]) edges.push({ from: nodeById[r.a], to: target, rec: r });
    if (r.b !== r.a && nodeById[r.b]) edges.push({ from: nodeById[r.b], to: target, rec: r });
    (r.variants || []).forEach((v) => {
      const vt = nodeById[v.id];
      if (vt) edges.push({ from: target, to: vt, rec: r, isVariantEdge: true });
    });
  });

  // ビューポート状態
  let camX = 0, camY = 0, zoom = 0.62;
  let selectedId = null;
  let dragging = false, moved = false, lx = 0, ly = 0;

  function getNodeVisibility(node) {
    const id = node.id;
    if (STATE.dex[id]) return "found";

    const recs = D.RESULT_TO_RECIPES[id] || [];
    let craftable = false;
    let oneStep = false;

    for (const r of recs) {
      const needSame = r.a === r.b;
      const hasA = countOwned(r.a) >= (needSame ? 2 : 1);
      const hasB = countOwned(r.b) >= (needSame ? 2 : 1);
      if (hasA && hasB && !r.isVariantDrop) craftable = true;
      if (STATE.dex[r.a] || STATE.dex[r.b]) oneStep = true;
    }

    if (craftable) return "craftable";
    if (oneStep) return "frontier";
    if (node.item.goal) return "beacon"; // ゴールは遠くの灯台として微かに光る
    return "hidden";
  }

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth || 340;
    const h = parent.clientHeight || 360;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function worldToScreen(wx, wy) {
    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 360;
    return [w / 2 + (wx - camX) * zoom, h / 2 + (wy - camY) * zoom];
  }

  function screenToWorld(sx, sy) {
    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 360;
    return [(sx - w / 2) / zoom + camX, (sy - h / 2) / zoom + camY];
  }

  function draw() {
    if (activeTab !== "roadmap") return;
    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 360;
    ctx.clearRect(0, 0, w, h);

    // 同心円の極細天球ガイド
    ctx.save();
    Object.values(tierRadius).forEach((tr) => {
      const [cx, cy] = worldToScreen(0, 0);
      ctx.beginPath();
      ctx.arc(cx, cy, tr * zoom, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(214, 182, 105, 0.09)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // 視認状態キャッシュ
    const visMap = {};
    nodes.forEach((n) => { visMap[n.id] = getNodeVisibility(n); });

    // 星座エッジ描画（霧が晴れている領域のみ線を引く）
    edges.forEach((e) => {
      const vf = visMap[e.from.id];
      const vt = visMap[e.to.id];
      if (vf === "hidden" || vt === "hidden") return;
      if (vt === "beacon" && vf !== "found") return;

      const [x1, y1] = worldToScreen(e.from.x, e.from.y);
      const [x2, y2] = worldToScreen(e.to.x, e.to.y);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      if (vt === "craftable") {
        ctx.strokeStyle = "rgba(247, 230, 178, 0.48)";
        ctx.lineWidth = 1.4;
      } else if (vf === "found" && vt === "found") {
        ctx.strokeStyle = e.isVariantEdge ? "rgba(216, 166, 255, 0.35)" : "rgba(117, 230, 182, 0.28)";
        ctx.lineWidth = 1.1;
      } else {
        ctx.strokeStyle = "rgba(125, 168, 255, 0.16)";
        ctx.lineWidth = 0.8;
      }
      ctx.stroke();
    });

    const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.005);

    // 星ノード描画
    nodes.forEach((n) => {
      const vis = visMap[n.id];
      const [sx, sy] = worldToScreen(n.x, n.y);
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) return;

      if (vis === "hidden") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      const rad = Math.max(4, n.r * Math.min(1.25, zoom * 1.15));
      let col = "#7da8ff";
      if (vis === "found") col = n.item.goal ? "#fae196" : (n.item.variant || n.item.secret ? "#d8a6ff" : "#75e6b6");
      else if (vis === "craftable") col = "#f7e6b2";
      else if (vis === "beacon") col = "rgba(247, 230, 178, 0.45)";

      // 脈動オーラ
      if (vis === "craftable" || n.id === selectedId || n.item.goal) {
        ctx.beginPath();
        ctx.arc(sx, sy, rad + (vis === "craftable" ? 5 + pulse * 5 : 5), 0, Math.PI * 2);
        ctx.strokeStyle = n.id === selectedId ? "#ffffff" : col;
        ctx.globalAlpha = n.id === selectedId ? 0.9 : 0.45 * pulse;
        ctx.lineWidth = n.id === selectedId ? 1.8 : 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();

      // ズームが近い、または発見済み／選択中ならラベル表示（未発見は名前を伏せる！）
      if (zoom >= 0.56 || n.item.goal || n.id === selectedId) {
        ctx.font = `10px "Shippori Mincho", serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = vis === "found" ? "rgba(243,239,230,0.88)" : (vis === "craftable" ? "#f7e6b2" : "rgba(155,163,184,0.65)");
        const label = vis === "found" ? n.item.name : (vis === "beacon" ? `★ ${n.item.name}` : "？？？");
        ctx.fillText(label, sx, sy + rad + 12);
      }
    });
    ctx.restore();
  }

  function renderInspector() {
    const el = document.getElementById("starmap-inspector");
    if (!selectedId || !nodeById[selectedId]) {
      el.innerHTML = `<div class="empty-state" style="padding:12px;">星をタップすると詳細やヒントを確認できます</div>`;
      return;
    }
    const node = nodeById[selectedId];
    const it = node.item;
    const vis = getNodeVisibility(node);
    const found = vis === "found";
    const recs = D.RESULT_TO_RECIPES[it.id] || [];
    const rec = recs[0];

    let hintText = it.tier === 1 ? "市場での仕入れ・夜の採取から入手" : "未知の錬成経路";
    if (rec) {
      if (found) {
        hintText = `固有配合：${D.ITEMS[rec.a].name} ＋ ${D.ITEMS[rec.b].name}`;
      } else {
        // 答えを丸見えにせず、ぼかしヒント＋片方発見済みなら系統のみ提示
        hintText = `星図の囁き：「${rec.hint || "近しい属性の交わり"}」`;
      }
    }

    const actionHtml = found
      ? (rec
          ? `<button class="btn btn-subtle" style="padding:7px 10px;font-size:11px;" data-map-set="${rec.a}__${rec.b}">調合台へセット</button>`
          : `<button class="btn btn-subtle" style="padding:7px 10px;font-size:11px;" data-map-detail="${it.id}">3D詳細</button>`)
      : `<button class="btn btn-subtle" style="padding:7px 10px;font-size:11px;" data-map-detail="${it.id}">シルエット詳細</button>`;

    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="rm-icon">${renderItemThumbHTML(it.id, { size: 46, unknown: !found })}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="micro-tag">T${it.tier}</span>
            <span style="font-family:var(--font-jp-serif);font-size:14px;font-weight:700;">
              ${found || vis === "beacon" ? it.name : (vis === "craftable" ? "錬成可能な未知の星" : "未知の星")}
            </span>
          </div>
          <div style="font-size:11px;color:var(--ink-2);margin-top:3px;">${hintText}</div>
        </div>
        ${actionHtml}
      </div>
    `;
  }

  // ポインタ操作（ドラッグパン＆タップ選択）
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging || activeTab !== "roadmap") return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    lx = e.clientX; ly = e.clientY;
    camX -= dx / zoom;
    camY -= dy / zoom;
    draw();
  });
  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && activeTab === "roadmap") {
      const rect = canvas.getBoundingClientRect();
      const [wx, wy] = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      let hit = null, bestD = 26 / zoom;
      nodes.forEach((n) => {
        if (getNodeVisibility(n) === "hidden") return;
        const d = Math.hypot(n.x - wx, n.y - wy);
        if (d < bestD) { bestD = d; hit = n; }
      });
      if (hit) {
        selectedId = hit.id;
        AudioFX.tap();
        renderInspector();
        draw();
      }
    }
  });

  canvas.addEventListener("wheel", (e) => {
    if (activeTab !== "roadmap") return;
    e.preventDefault();
    zoom = Math.max(0.28, Math.min(1.8, zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    draw();
  }, { passive: false });

  // 星図ループ（脈動アニメーション）
  setInterval(() => {
    if (activeTab === "roadmap") draw();
  }, 60);

  return {
    open() { resize(); draw(); renderInspector(); },
    zoomBy(f) { zoom = Math.max(0.28, Math.min(1.8, zoom * f)); draw(); },
    resetCenter() { camX = 0; camY = 0; zoom = 0.62; draw(); },
  };
})();

// =========================================================
// 11. TAB 3: 市場・TAB 4: 図鑑・TAB 5: 標本棚＆シナジー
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
    const roleTag = STABILIZER_POWER[it.id] ? "・安定剤" : VOLATILE_POWER[it.id] ? "・高揮発" : "";
    return `
      <div class="list-row ${locked ? "locked" : ""}">
        <div class="list-icon">${renderItemThumbHTML(it.id, { size: 44, unknown: locked })}</div>
        <div class="list-body">
          <div class="list-title-row">
            <span class="list-title">${locked ? "？？？" : it.name}</span>
            <span class="list-cat">${it.cat}${locked ? "" : roleTag}</span>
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
  document.getElementById("market-crates-list").innerHTML = D.CRATES.map((cr) => {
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
    if (cr.pool === "astral_mix" && roll < 0.28 && t3VarPool.length) chosen = t3VarPool[Math.floor(Math.random() * t3VarPool.length)];
    else if (cr.pool !== "base_high" && roll < 0.56) chosen = t2Pool[Math.floor(Math.random() * t2Pool.length)];
    else chosen = basePool[Math.floor(Math.random() * basePool.length)];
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
                ${it.variant ? `<span class="micro-tag tag-var">レア亜種</span>` : ""}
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
  document.getElementById("market-upgrades-list").innerHTML = D.UPGRADES.map((u) => {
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

  const orderedGroups = [
    { title: "RESIDUE — 残滓", match: (x) => x.tier === 0 },
    { title: "TIER I — 基礎素材", match: (x) => x.tier === 1 },
    { title: "TIER II — 一次精製・抽出", match: (x) => x.tier === 2 },
    { title: "TIER III — 二次加工・貴金属", match: (x) => x.tier === 3 },
    { title: "TIER IV — 大錬成・裏秘宝", match: (x) => x.tier === 4 },
    { title: "MAGNUM OPUS — 大業・創世", match: (x) => x.tier >= 5 },
  ];

  listEl.innerHTML = orderedGroups.map((g) => {
    const items = filtered.filter(g.match);
    if (items.length === 0) return "";
    const foundInGroup = items.filter((x) => STATE.dex[x.id]).length;
    const cardsHtml = items.map((it) => {
      const rec = STATE.dex[it.id];
      const found = Boolean(rec);
      const cls = ["dex-entry", found ? "" : "unknown", it.variant || it.secret ? "is-variant" : "", it.goal ? "is-goal" : ""].filter(Boolean).join(" ");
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
    return `<div><div class="dex-section-head"><span>${g.title}</span><span>${foundInGroup} / ${items.length}</span></div><div class="dex-grid-2">${cardsHtml}</div></div>`;
  }).join("");
}

function openDexDetail(itemId) {
  const it = D.ITEMS[itemId];
  if (!it) return;
  const rec = STATE.dex[itemId];
  const found = Boolean(rec);
  const recipes = D.RESULT_TO_RECIPES[itemId] || [];

  const recipeHtml = recipes.length === 0
    ? `<div class="detail-box" style="grid-column:1/-1;"><div class="detail-box-label">入手方法</div><div class="detail-box-val">${it.tier === 1 ? "市場の素材仕入れ ／ 夜の採取" : "暴発・昇華失敗時の副産物"}</div></div>`
    : recipes.map((r) => `
        <div class="detail-box" style="grid-column:1/-1;">
          <div class="detail-box-label">${r.isVariantDrop ? "レア亜種として発現する固有配合" : "固有調合配合"}</div>
          <div class="detail-box-val" style="font-size:12.5px;">
            ${found ? `${D.ITEMS[r.a].name} ＋ ${D.ITEMS[r.b].name}` : (r.hint || "近しい属性の組み合わせ")}
          </div>
          ${found ? `<button class="btn btn-subtle" style="margin-top:8px;width:100%;padding:7px;font-size:11.5px;" data-set-recipe="${r.a}__${r.b}">この配合を調合台にセット</button>` : ""}
        </div>
      `).join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport">
        <span class="detail-3d-hint">ドラッグで標本を回転</span>
      </div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:6px;">
        <span class="micro-tag">T${it.tier}</span>
        <span class="micro-tag">${it.cat}</span>
        ${it.variant ? `<span class="micro-tag tag-var">レア亜種</span>` : ""}
        ${it.secret ? `<span class="micro-tag tag-var">裏レシピ</span>` : ""}
        ${it.goal ? `<span class="micro-tag tag-new">大業ゴール</span>` : ""}
      </div>
      <div class="res-name">${found ? it.name : "未発見の物質"}</div>
      ${found ? `<div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>` : ""}
      <p class="res-desc">${found ? it.desc : "未記録の物質です。「星図」タブの囁きや自由ベクトル錬成から探ってみてください。"}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box">
        <div class="detail-box-label">最高刻印 / 純度</div>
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

function renderCabinet() {
  document.getElementById("cabinet-used").textContent = STATE.inventory.length;
  document.getElementById("cabinet-max").textContent = getCabinetCap();

  const showcaseRow = document.getElementById("showcase-row");
  showcaseRow.innerHTML = [0, 1, 2].map((idx) => {
    const uid = STATE.showcase[idx];
    const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
    if (!sp) return `<div class="showcase-slot"><span class="showcase-empty">展示枠 ${["I", "II", "III"][idx]}</span></div>`;
    const it = D.ITEMS[sp.itemId];
    return `
      <div class="showcase-slot" data-specimen-uid="${sp.uid}">
        <span class="dome-rank rank-${sp.rank}">${sp.rank}</span>
        ${renderItemThumbHTML(sp.itemId, { size: 56, mutation: sp.mutation })}
        <div class="dome-name" style="padding:0 6px;">${it.name}</div>
      </div>
    `;
  }).join("");

  // 発動中の展示シナジー表示
  const syn = getShowcaseSynergies();
  const synBar = document.getElementById("synergy-bar");
  synBar.innerHTML = syn.activeList.length > 0
    ? syn.activeList.map((s) => `<div class="synergy-item"><span class="synergy-name">${s.name}</span><span class="synergy-eff">${s.eff}</span></div>`).join("")
    : `<div class="synergy-empty">標本詳細から飾ると工房シナジーが発動（Sランク・星系・香水系・異種3つ等）</div>`;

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
        <span class="detail-3d-hint">ドラッグで標本を回転</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:4px;">
        <div class="wax-seal rank-${sp.rank}" style="width:36px;height:36px;font-size:18px;">${sp.rank}</div>
        <div class="res-name">${it.name}</div>
      </div>
      ${sp.mutation ? `<div class="res-mutation" style="display:inline-block;margin-top:4px;">変異：${D.MUTATIONS[sp.mutation].name}</div>` : ""}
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
  if (tabName === "roadmap") StarMap.open();
  if (tabName === "market") renderMarket();
  if (tabName === "grimoire") renderGrimoire();
  if (tabName === "cabinet") renderCabinet();
}

function openSettings() {
  const ar = getAtelierRankInfo();
  document.getElementById("settings-stats").innerHTML = `
    称号：<strong>${ar.title}</strong>（Rank ${ar.roman}）<br>
    総調合回数：${STATE.stats.totalCrafted} 回（深層錬成 ${STATE.stats.totalVectorCrafts || 0} 回）<br>
    赤化・臨界抽出：${STATE.stats.crimsonStops || 0} 回 ／ 暴発：${STATE.stats.totalBursts || 0} 回<br>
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
    STATE.soundOn = !STATE.soundOn;
    saveState();
    renderHeader();
    if (STATE.soundOn) AudioFX.tap();
  });
  document.getElementById("btn-settings").addEventListener("click", openSettings);
  document.getElementById("quest-claim-btn").addEventListener("click", claimCurrentOrder);

  // 止め時抽出ボタン
  document.getElementById("btn-stop-extract").addEventListener("click", handleStopExtract);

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

  // 4スロット：タップで外す
  for (let i = 0; i < 4; i++) {
    document.getElementById(`slot-btn-${i}`).addEventListener("click", () => {
      const fl = FLASKS[activeFlaskIdx];
      if (fl.status !== "idle" || !fl.slots[i]) return;
      fl.slots[i] = null;
      AudioFX.slotOut();
      renderAtelier();
    });
  }

  // 直置きトレイ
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

  // 星図マップ操作
  document.getElementById("btn-zoom-in").addEventListener("click", () => StarMap.zoomBy(1.24));
  document.getElementById("btn-zoom-out").addEventListener("click", () => StarMap.zoomBy(0.8));
  document.getElementById("btn-map-center").addEventListener("click", () => StarMap.resetCenter());
  document.getElementById("starmap-inspector").addEventListener("click", (e) => {
    const setBtn = e.target.closest("[data-map-set]");
    if (setBtn) {
      const ids = setBtn.dataset.mapSet.split("__");
      switchTab("atelier");
      applyItemIdsToActiveFlask(ids);
      return;
    }
    const detBtn = e.target.closest("[data-map-detail]");
    if (detBtn) openDexDetail(detBtn.dataset.mapDetail);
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
      renderHeader();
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
    FLASKS.forEach((fl) => { fl.status = "idle"; fl.slots = [null, null, null, null]; fl.result = null; fl.pendingOutcome = null; });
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
