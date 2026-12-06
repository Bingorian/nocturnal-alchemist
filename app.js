/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v2.0
   Core Engine: 4-Slot Hybrid Vector Alchemy, 3D Stage Sync,
                Audio Synth, Particles, Market, Grimoire & Cabinet
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
} from "./renderer.js";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v2";
const LEGACY_SAVE_KEY = "nocturnal_alchemist_save_v1";

// =========================================================
// 1. 状態管理・セーブ＆ロード（v1データ自動引き継ぎ対応）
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
    gold: 200,
    inventory: starter,
    showcase: [null, null, null],
    dex,
    upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0 },
    stats: {
      totalCrafted: 0,
      totalSublimated: 0,
      totalMiracles: 0,
      totalVariants: 0,
      totalVectorCrafts: 0,
      totalEarned: 0,
    },
    lastInputs: null,
    soundOn: true,
    highestAtelierRank: 1,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.inventory)) return createInitialState();
    return {
      ...createInitialState(),
      ...parsed,
      upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0, ...(parsed.upgrades || {}) },
      stats: {
        totalCrafted: 0,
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

// 並列フラスコ（最大3枠 × 各4スロット）
const FLASKS = [0, 1, 2].map((id) => ({
  id,
  status: "idle", // idle | brewing | ready
  slots: [null, null, null, null],
  brewingSpecimens: [],
  startTime: 0,
  duration: 2800,
  result: null,
  flameTier: "amber",
  timers: [],
}));

let activeFlaskIdx = 0;
let activeTab = "atelier";
let activeMarketTab = "materials";
let activeDexFilter = "all";
let pickerSlotIdx = 0;
let pickerFilter = "all";
let forageCooldownUntil = 0;

// 3D 錬成ステージ初期化
const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));
let lastStageSpecimenKey = null;

// =========================================================
// 2. Web Audio API 効果音シンセサイザー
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

  function tone(freq, dur, type = "sine", vol = 0.08, delay = 0, slideTo = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    tap: () => tone(980, 0.08, "sine", 0.045, 0, 1280),
    coin: () => {
      tone(1174, 0.12, "triangle", 0.06, 0);
      tone(1568, 0.18, "sine", 0.065, 0.06);
    },
    brewStart: () => {
      tone(140, 0.34, "triangle", 0.08, 0, 230);
      tone(440, 0.28, "sine", 0.045, 0.08, 660);
    },
    soot: () => tone(110, 0.45, "sawtooth", 0.045, 0, 56),
    crack: () => {
      tone(1850, 0.12, "sawtooth", 0.07, 0, 620);
      tone(2450, 0.15, "triangle", 0.06, 0.06, 980);
    },
    fail: () => {
      tone(280, 0.22, "sawtooth", 0.06, 0, 110);
      tone(180, 0.36, "triangle", 0.05, 0.1, 72);
    },
    reveal: (rank, isVariant, isGoal) => {
      if (isGoal) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          tone(f, 0.8, "triangle", 0.075, i * 0.07);
          tone(f * 2, 0.58, "sine", 0.035, i * 0.07 + 0.02);
        });
      } else if (rank === "S" || isVariant) {
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
          tone(f, 0.56, "triangle", 0.07, i * 0.06);
        });
      } else if (rank === "A" || rank === "B") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, 0.42, "sine", 0.06, i * 0.055);
        });
      } else {
        tone(440, 0.24, "sine", 0.05, 0);
        tone(554.37, 0.3, "sine", 0.05, 0.07);
      }
    },
  };
})();

// =========================================================
// 3. 2D 爆発＆星屑オーバーレイCanvas
// =========================================================
const FX = (() => {
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  const ambient = [];
  const bursts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbient() {
    ambient.length = 0;
    for (let i = 0; i < 24; i++) {
      ambient.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.4,
        vy: -0.1 - Math.random() * 0.22,
        vx: (Math.random() - 0.5) * 0.14,
        a: 0.14 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function burst(x, y, color = "#f7e2a0", count = 38) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 1.8 + Math.random() * 5.2;
      bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        r: 1.5 + Math.random() * 2.8,
        life: 1,
        decay: 0.015 + Math.random() * 0.02,
        color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  }

  function stageBurst(color = "#f7e2a0", count = 42) {
    const el = document.getElementById("alchemy-stage");
    if (!el) return;
    const rect = el.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height * 0.48, color, count);
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (const p of ambient) {
      p.x += p.vx;
      p.y += p.vy;
      p.phase += 0.02;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      const alpha = p.a * (0.6 + 0.4 * Math.sin(p.phase));
      ctx.fillStyle = `rgba(247, 226, 160, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.96;
      b.vy = b.vy * 0.96 + 0.04;
      b.life -= b.decay;
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(loop);
  }

  resize();
  initAmbient();
  window.addEventListener("resize", () => { resize(); initAmbient(); });
  requestAnimationFrame(loop);

  return { burst, stageBurst };
})();

// =========================================================
// 4. 計算・ステータスヘルパー
// =========================================================
function getSpecimenPrice(sp) {
  const item = D.ITEMS[sp.itemId];
  if (!item) return 0;
  const rMult = (D.RANK_MAP[sp.rank] || D.RANK_MAP.C).mult;
  const mMult = sp.mutation && D.MUTATIONS[sp.mutation] ? D.MUTATIONS[sp.mutation].mult : 1;
  const purityBonus = 1 + (sp.purity / 100) * 0.25;
  return Math.max(5, Math.round(item.price * rMult * mMult * purityBonus));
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
    el.style.transition = "opacity 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 2400);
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
  cutinTimer = setTimeout(() => overlay.classList.add("hidden"), 1850);
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
}

function checkAtelierRankUp() {
  const info = getAtelierRankInfo();
  if (info.rank > STATE.highestAtelierRank) {
    STATE.highestAtelierRank = info.rank;
    showCutin(`ATELIER RANK ${info.roman}`, info.title);
    toast(`アトリエ昇格！ ${info.unlockMsg}`);
  }
}

// =========================================================
// 5. 調合ステージ＆4スロット制御・3D同期
// =========================================================
function clearFlaskTimers(fl) {
  fl.timers.forEach((t) => clearTimeout(t));
  fl.timers = [];
}

function getSlotSpecimens(fl) {
  return fl.slots.map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) || null : null));
}

function renderHeader() {
  document.getElementById("stat-gold").textContent = `${STATE.gold.toLocaleString()} G`;
  const ar = getAtelierRankInfo();
  document.getElementById("stat-atelier").textContent = `Rank ${ar.roman}`;
  document.getElementById("stat-dex").textContent = `${Object.keys(STATE.dex).length} / ${D.RAW_ITEMS.length}`;
  const soundBtn = document.getElementById("btn-sound");
  soundBtn.classList.toggle("muted", !STATE.soundOn);
  soundBtn.textContent = STATE.soundOn ? "♪" : "×";
}

function renderFlaskTabs() {
  const wrap = document.getElementById("flask-tabs");
  const unlocked = getUnlockedFlaskCount();
  const romans = ["Ⅰ", "Ⅱ", "Ⅲ"];
  wrap.innerHTML = FLASKS.map((fl, i) => {
    const isLocked = i >= unlocked;
    const cls = [
      "flask-tab",
      i === activeFlaskIdx ? "active" : "",
      isLocked ? "locked" : "",
      fl.status === "brewing" ? "brewing" : "",
      fl.status === "ready" ? "ready" : "",
    ].filter(Boolean).join(" ");
    const label = isLocked
      ? `炉 ${romans[i]} (未解放)`
      : fl.status === "brewing"
        ? `炉 ${romans[i]} 蒸留中`
        : fl.status === "ready"
          ? `炉 ${romans[i]} 完了!`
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
      ? ` ／ 触媒相性 ${Math.round(analysis.catalystAffinity * 100)}%`
      : "";
    latentText = `深層位相：${analysis.latentLabel}${concTag}${catTag}`;
  } else {
    // 1個のみ投入時の単体オーラプレビュー
    const v = D.VECTORS[filledSpecimens[0].itemId];
    topAxes = D.VISIBLE_AXES
      .map((ax) => ({ ...ax, val: v[ax.idx] }))
      .filter((ax) => ax.val > 0.16)
      .sort((a, b) => b.val - a.val)
      .slice(0, 3);
    latentText = "もう1つ以上の素材で共鳴を開始";
  }

  pillsEl.innerHTML = topAxes.map((ax) => `
    <span class="vec-pill" style="--vp-col:${ax.color};">
      <span>${ax.label}</span>
      <span class="vec-bar-mini"><span class="vec-bar-fill" style="width:${Math.min(100, Math.round(ax.val * 105))}%;"></span></span>
    </span>
  `).join("");
  latEl.textContent = latentText;
}

function renderAtelier() {
  renderFlaskTabs();
  const fl = FLASKS[activeFlaskIdx];
  const stage = document.getElementById("alchemy-stage");
  const phaseBadge = document.getElementById("stage-phase-badge");
  const recipeHint = document.getElementById("stage-recipe-hint");
  const dragHint = document.getElementById("stage-drag-hint");
  const soot = document.getElementById("soot-overlay");
  const progWrap = document.getElementById("brew-progress-wrap");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");
  const vecHud = document.getElementById("vector-hud");

  if (fl.status === "idle") {
    fl.slots = fl.slots.map((uid) => (uid && STATE.inventory.some((x) => x.uid === uid) ? uid : null));
  }

  const slotSpecimens = getSlotSpecimens(fl);
  const filled = slotSpecimens.filter(Boolean);

  stage.classList.remove("state-idle", "state-brewing", "state-high", "state-miracle");

  if (fl.status === "idle") {
    stage.classList.add("state-idle");
    phaseBadge.textContent = "待機中";
    progWrap.classList.add("hidden");
    appraisal.classList.add("hidden");
    controls.classList.remove("hidden");
    dragHint.classList.add("hidden");
    soot.className = "soot-overlay";

    // 3Dステージ同期（待機＋投入オーブ）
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
      recipeHint.textContent = "素材を2〜4個選んでください";
      synthBtn.disabled = true;
      synthText.textContent = "蒸留を開始する";
    } else if (analysis.matchedRecipe) {
      const rec = analysis.matchedRecipe;
      const outItem = D.ITEMS[rec.result];
      const catCount = analysis.catalysts.length;
      const catStr = catCount > 0 ? `＋触媒${catCount}` : "";
      if (STATE.dex[rec.result]) {
        recipeHint.textContent = `固有：${outItem.name}${catStr}`;
        recipeHint.classList.add("known");
      } else {
        recipeHint.textContent = `✧ 固有の未知反応が共鳴中…！${catStr}`;
        recipeHint.classList.add("unknown-spark");
      }
      synthBtn.disabled = false;
      synthText.textContent = catCount > 0 ? `触媒強化で蒸留する（${filled.length}素材）` : "蒸留を開始する";
    } else {
      // 自由ベクトル錬成（必ず成立！）
      const topCand = analysis.previewCandidates[0];
      const hasUnknownCand = analysis.previewCandidates.some((c) => !STATE.dex[c.itemId]);
      if (hasUnknownCand) {
        recipeHint.textContent = `✧ 深層ベクトル共鳴：未知物質の気配（予想T${Math.round(analysis.targetTier)}）`;
        recipeHint.classList.add("unknown-spark");
      } else if (topCand) {
        recipeHint.textContent = `深層ベクトル共鳴：${D.ITEMS[topCand.itemId].name}系 ほか`;
        recipeHint.classList.add("vector-mode");
      } else {
        recipeHint.textContent = "深層ベクトル共鳴：自由錬成";
        recipeHint.classList.add("vector-mode");
      }
      synthBtn.disabled = false;
      synthText.textContent = `ベクトル錬成を開始（${filled.length}素材）`;
    }

    for (let i = 0; i < 4; i++) renderSlotButton(i, slotSpecimens[i]);
    document.getElementById("btn-repeat").disabled = !STATE.lastInputs;
  } else if (fl.status === "brewing") {
    stage.classList.add("state-brewing");
    if (fl.flameTier === "violet" || fl.flameTier === "platinum") stage.classList.add("state-high");
    phaseBadge.textContent = "蒸留中";
    recipeHint.className = "recipe-hint unknown-spark";
    recipeHint.textContent = "16次元位相が収束しています…";
    progWrap.classList.remove("hidden");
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
    stage.classList.add(sp.rank === "S" || item.goal || fl.result.isVariant ? "state-miracle" : "state-high");
    phaseBadge.textContent = "析出完了";
    recipeHint.className = "recipe-hint known";
    recipeHint.textContent = fl.result.sublimatedCount > 0 ? `昇華 +${fl.result.sublimatedCount}回` : "鑑定完了";
    progWrap.classList.add("hidden");
    controls.classList.add("hidden");
    vecHud.classList.add("hidden");
    appraisal.classList.remove("hidden");
    dragHint.classList.remove("hidden");
    soot.className = "soot-overlay";

    const spKey = `${fl.id}|${sp.uid}|${sp.itemId}|${sp.mutation || ""}`;
    if (lastStageSpecimenKey !== spKey) {
      stage3D.showSpecimen(sp.itemId, sp.mutation);
      lastStageSpecimenKey = spKey;
    }

    renderAppraisalCard(fl.result);
  }
}

function renderSlotButton(idx, sp) {
  const btn = document.getElementById(`slot-btn-${idx}`);
  const content = document.getElementById(`slot-content-${idx}`);
  if (!sp) {
    btn.classList.remove("filled");
    content.className = "slot-empty";
    const ph = idx < 2 ? "素材を選択" : "任意・重複可";
    content.innerHTML = `<span class="slot-plus">＋</span><span class="slot-placeholder">${ph}</span>`;
    return;
  }
  const item = D.ITEMS[sp.itemId];
  btn.classList.add("filled");
  content.className = "slot-filled-inner";
  content.innerHTML = `
    <div class="slot-icon">${renderItemThumbHTML(sp.itemId, { size: 36, mutation: sp.mutation })}</div>
    <div class="slot-meta">
      <div class="slot-name">${item.name}</div>
      <div class="slot-sub">
        <span class="rank-badge rank-${sp.rank}" style="height:16px;min-width:18px;font-size:9.5px;">${sp.rank}</span>
        <span>T${item.tier}</span>
      </div>
    </div>
  `;
}

function renderAppraisalCard(res) {
  const sp = res.specimen;
  const item = D.ITEMS[sp.itemId];
  const rankBadge = document.getElementById("res-rank-badge");
  rankBadge.className = `rank-badge rank-${sp.rank}`;
  rankBadge.textContent = sp.rank;

  document.getElementById("res-tier-badge").textContent = item.tier === 0 ? "残滓" : `Tier ${item.tier}`;

  const modeBadge = document.getElementById("res-mode-badge");
  if (res.mode === "vector") {
    modeBadge.textContent = `深層ベクトル錬成 (${Math.round((res.similarity || 0.7) * 100)}%)`;
    modeBadge.classList.remove("hidden");
  } else if (res.mode === "catalyst") {
    modeBadge.textContent = `触媒ブースト (+${res.catalystCount})`;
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
    mutEl.textContent = `✦ 変異：${m.name}（価値 ×${m.mult}）`;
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
  const base = count === 0 ? 0.62 : 0.42;
  return Math.min(0.82, base + speedBonus);
}

// 蒸留実行
function startDistillation() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") return;
  const filled = getSlotSpecimens(fl).filter(Boolean);
  if (filled.length < 2) return;

  STATE.lastInputs = filled.map((s) => s.itemId);

  // 投入した2〜4素材をインベントリから消費
  const usedUids = new Set(filled.map((s) => s.uid));
  STATE.inventory = STATE.inventory.filter((x) => !usedUids.has(x.uid));
  STATE.showcase = STATE.showcase.map((s) => (usedUids.has(s) ? null : s));

  const outcome = D.resolveSynthesis(filled, STATE.upgrades, getAtelierRankInfo().rank);
  const specimen = makeSpecimen(outcome.itemId, outcome.rankKey, outcome.mutation);
  const speedLv = STATE.upgrades.speed || 0;
  const duration = Math.max(1500, 3100 - speedLv * 360);

  const rScore = D.RANK_MAP[specimen.rank].score;
  let flameTier = "amber";
  if (specimen.rank === "S" || D.ITEMS[specimen.itemId].goal) flameTier = "platinum";
  else if (outcome.isVariant || rScore >= 5) flameTier = "violet";
  else if (rScore === 4) flameTier = "azure";
  else if (rScore === 3) flameTier = "emerald";

  fl.status = "brewing";
  fl.brewingSpecimens = filled;
  fl.startTime = Date.now();
  fl.duration = duration;
  fl.flameTier = flameTier;
  fl.slots = [null, null, null, null];
  fl.result = {
    specimen,
    isVariant: outcome.isVariant,
    isMiracle: outcome.isMiracle,
    isReversal: outcome.isReversal,
    mode: outcome.mode,
    similarity: outcome.similarity,
    catalystCount: outcome.catalystCount,
    sublimatedCount: 0,
    isNew: !STATE.dex[specimen.itemId],
  };

  AudioFX.brewStart();
  saveState();
  renderHeader();
  renderAtelier();
  runBrewTimeline(fl);
}

function runBrewTimeline(fl) {
  clearFlaskTimers(fl);
  const progText = document.getElementById("brew-progress-text");
  const soot = document.getElementById("soot-overlay");
  const stage = document.getElementById("alchemy-stage");
  const isViewing = () => activeFlaskIdx === fl.id && activeTab === "atelier";

  if (isViewing()) {
    stage3D.setBrewing(true, "amber");
    progText.textContent = `${fl.brewingSpecimens.length}素材のオーラを収束中…`;
  }

  // 中盤：予兆の炎色シフト＆天球儀加速
  fl.timers.push(setTimeout(() => {
    if (fl.status !== "brewing") return;
    if (isViewing()) {
      stage3D.setBrewing(true, fl.flameTier);
      if (fl.flameTier === "platinum" || fl.flameTier === "violet") {
        stage.classList.add("state-high");
        progText.textContent = "天球儀が極限まで共鳴している…！";
      } else if (fl.flameTier === "azure") {
        progText.textContent = "澄んだ蒼光が結晶核を包む…";
      } else {
        progText.textContent = "深層位相から結晶が析出中…";
      }
    }
  }, fl.duration * 0.44));

  // 逆転昇格ルート
  if (fl.result.isReversal) {
    fl.timers.push(setTimeout(() => {
      if (fl.status !== "brewing") return;
      if (isViewing()) {
        soot.className = "soot-overlay active";
        progText.textContent = "……っ！？ 黒曜の煤に覆われた……";
        AudioFX.soot();
      }
    }, fl.duration * 0.78));

    fl.timers.push(setTimeout(() => {
      if (fl.status !== "brewing") return;
      if (isViewing()) {
        soot.className = "soot-overlay active cracking";
        progText.textContent = "黄金の亀裂が走る！！";
        AudioFX.crack();
      }
    }, fl.duration * 0.78 + 560));

    fl.timers.push(setTimeout(() => {
      if (fl.status !== "brewing") return;
      if (isViewing()) {
        soot.className = "soot-overlay shatter";
        stage.classList.add("shake");
        setTimeout(() => stage.classList.remove("shake"), 450);
      }
      finishBrew(fl);
    }, fl.duration * 0.78 + 1120));
  } else {
    fl.timers.push(setTimeout(() => {
      if (fl.status !== "brewing") return;
      finishBrew(fl);
    }, fl.duration));
  }
}

function finishBrew(fl) {
  fl.status = "ready";
  fl.brewingSpecimens = [];
  const res = fl.result;
  const sp = res.specimen;
  const item = D.ITEMS[sp.itemId];

  res.isNew = recordDexObject(STATE.dex, sp);
  STATE.stats.totalCrafted += 1;
  if (res.mode === "vector") STATE.stats.totalVectorCrafts += 1;
  if (res.isVariant) STATE.stats.totalVariants += 1;
  if (res.isMiracle || res.isReversal) STATE.stats.totalMiracles += 1;
  saveState();

  const isViewing = activeFlaskIdx === fl.id && activeTab === "atelier";
  if (isViewing) {
    AudioFX.reveal(sp.rank, res.isVariant, !!item.goal);
    FX.stageBurst(item.glow || "#f7e2a0", item.goal ? 76 : sp.rank === "S" ? 56 : 34);
    if (item.goal) showCutin("MAGNUM OPUS", item.name);
    else if (res.isReversal) showCutin("MIRACLE REVERSAL", "逆転昇格");
    else if (res.isVariant) showCutin("RARE VARIANT", "レア亜種発現");
  } else {
    toast(`炉 ${["Ⅰ", "Ⅱ", "Ⅲ"][fl.id]} の蒸留が完了しました！`);
  }

  renderHeader();
  renderAtelier();
  checkAtelierRankUp();
}

setInterval(() => {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status === "brewing" && activeTab === "atelier") {
    const pct = Math.min(100, ((Date.now() - fl.startTime) / fl.duration) * 100);
    document.getElementById("brew-progress-fill").style.width = `${pct.toFixed(1)}%`;
  }
}, 60);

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
  setTimeout(() => stage.classList.remove("shake"), 440);

  if (Math.random() < odds) {
    const curIdx = D.RANK_MAP[sp.rank].idx;
    const jump = Math.random() < 0.28 ? 2 : 1;
    const nextRank = D.RANKS[Math.max(0, curIdx - jump)].key;
    sp.rank = nextRank;
    sp.purity = Math.max(sp.purity, randomPurityForRank(nextRank));
    if (!sp.mutation && Math.random() < 0.48 + (STATE.upgrades.coil || 0) * 0.05) {
      const keys = Object.keys(D.MUTATIONS);
      sp.mutation = keys[Math.floor(Math.random() * keys.length)];
    }
    res.sublimatedCount += 1;
    recordDexObject(STATE.dex, sp);
    AudioFX.reveal(sp.rank, true, sp.rank === "S");
    FX.stageBurst("#d89eff", 52);
    toast(`昇華成功！ ランク ${sp.rank}${sp.mutation ? `・変異「${D.MUTATIONS[sp.mutation].name}」` : ""} へ到達！`);
  } else {
    res.specimen = makeSpecimen("ash", Math.random() < 0.35 ? "C" : "D", null);
    res.isVariant = false;
    res.isNew = recordDexObject(STATE.dex, res.specimen);
    res.sublimatedCount = 99;
    AudioFX.fail();
    FX.stageBurst("#8a90a2", 26);
    toast("昇華に失敗……結晶は『美しい灰』へ砕け散った");
  }

  lastStageSpecimenKey = null; // 3Dモデルを強制更新
  saveState();
  renderHeader();
  renderAtelier();
}

function keepCurrentResult() {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "ready" || !fl.result) return;
  if (STATE.inventory.length >= getCabinetCap()) {
    toast("標本棚が満杯です！売却するか工房改装で増築してください");
    return;
  }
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
  toast(`王宮蒐集家へ売却しました (+${price.toLocaleString()} G)`);
}

function applyItemIdsToActiveFlask(itemIds) {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") {
    toast("現在表示中の炉は稼働中です。空いている炉を選んでください");
    return false;
  }
  const pickedUids = [];
  const used = new Set();
  for (const id of itemIds.slice(0, 4)) {
    const found = STATE.inventory.find((x) => x.itemId === id && !used.has(x.uid));
    if (!found) {
      toast(`手持ちの「${D.ITEMS[id]?.name || id}」が不足しています`);
      return false;
    }
    used.add(found.uid);
    pickedUids.push(found.uid);
  }
  fl.slots = [pickedUids[0] || null, pickedUids[1] || null, pickedUids[2] || null, pickedUids[3] || null];
  AudioFX.tap();
  renderAtelier();
  return true;
}

function handleForage() {
  const now = Date.now();
  if (now < forageCooldownUntil) {
    toast(`夜霧が晴れるまであと ${Math.ceil((forageCooldownUntil - now) / 1000)} 秒…`);
    return;
  }
  if (STATE.inventory.length >= getCabinetCap()) return toast("標本棚が満杯です！");
  const ar = getAtelierRankInfo().rank;
  const pool = D.RAW_ITEMS.filter((x) => x.tier === 1 && (x.unlock || 1) <= ar);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const rank = Math.random() < 0.16 ? "B" : Math.random() < 0.55 ? "C" : "D";
  const sp = makeSpecimen(chosen.id, rank);
  STATE.inventory.unshift(sp);
  recordDexObject(STATE.dex, sp);
  forageCooldownUntil = now + 3000;
  AudioFX.tap();
  saveState();
  renderHeader();
  toast(`夜の採取：${chosen.name}（ランク${rank}）を入手！`);
  checkAtelierRankUp();
}

// =========================================================
// 6. 素材ピッカー（4スロット・重複投入＆スロット解除対応）
// =========================================================
function openPicker(slotIdx) {
  const fl = FLASKS[activeFlaskIdx];
  if (fl.status !== "idle") return;
  pickerSlotIdx = slotIdx;
  const names = ["Ⅰ 主材", "Ⅱ 主材", "Ⅲ 触媒", "Ⅳ 触媒"];
  document.getElementById("picker-title").textContent = `スロット ${names[slotIdx]} を選択`;
  renderPickerList();
  openModal("picker-modal");
}

function renderPickerList() {
  const fl = FLASKS[activeFlaskIdx];
  const currentUid = fl.slots[pickerSlotIdx];
  const otherUids = new Set(fl.slots.filter((u, idx) => u && idx !== pickerSlotIdx));
  const otherSpecimens = fl.slots
    .map((u, idx) => (u && idx !== pickerSlotIdx ? STATE.inventory.find((x) => x.uid === u) : null))
    .filter(Boolean);

  const list = document.getElementById("picker-list");
  const filtered = STATE.inventory.filter((sp) => {
    const it = D.ITEMS[sp.itemId];
    if (!it) return false;
    if (pickerFilter === "base") return it.tier === 1;
    if (pickerFilter === "crafted") return it.tier >= 2 || it.tier === 0;
    if (pickerFilter === "variant") return Boolean(it.variant || it.secret);
    return true;
  });

  const removeHtml = currentUid
    ? `<button class="picker-item" data-pick-clear="1" style="justify-content:center;border-color:rgba(228,102,119,0.5);color:#f69ca8;">✕ このスロットから素材を外す</button>`
    : "";

  if (filtered.length === 0) {
    list.innerHTML = removeHtml + `<div class="empty-state">該当する手持ち素材がありません。<br>市場で仕入れるか「夜の採取」を行ってください。</div>`;
    return;
  }

  // 他スロットと固有レシピが成立する素材を優先ソート
  const getRecipeState = (itemId) => {
    for (const osp of otherSpecimens) {
      const rec = D.RECIPE_MAP[D.makeKey(osp.itemId, itemId)];
      if (rec) return STATE.dex[rec.result] ? 1 : 2; // 2:未知固有, 1:既知固有
    }
    return 0;
  };

  const sorted = [...filtered].sort((a, b) => {
    const ra = otherUids.has(a.uid) ? -1 : getRecipeState(a.itemId);
    const rb = otherUids.has(b.uid) ? -1 : getRecipeState(b.itemId);
    if (ra !== rb) return rb - ra;
    const ta = D.ITEMS[a.itemId].tier;
    const tb = D.ITEMS[b.itemId].tier;
    if (ta !== tb) return ta - tb;
    return D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score;
  });

  list.innerHTML = removeHtml + sorted.map((sp) => {
    const it = D.ITEMS[sp.itemId];
    const isOther = otherUids.has(sp.uid);
    const rState = !isOther && otherSpecimens.length > 0 ? getRecipeState(sp.itemId) : 0;
    let badge = "";
    if (rState === 2) badge = `<span class="new-badge">未知固有✧</span>`;
    else if (rState === 1) badge = `<span class="tier-badge" style="color:#8eecc4;">固有反応</span>`;
    else if (!isOther && otherSpecimens.length > 0) badge = `<span class="tier-badge" style="color:#a8ceff;">自由・触媒</span>`;

    return `
      <button class="picker-item ${isOther ? "selected-other" : ""}" data-pick-uid="${sp.uid}" ${isOther ? "disabled" : ""}>
        <div class="slot-icon">${renderItemThumbHTML(sp.itemId, { size: 38, mutation: sp.mutation })}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="rank-badge rank-${sp.rank}" style="height:18px;font-size:10.5px;">${sp.rank}</span>
            <span class="market-name" style="font-size:13px;">${it.name}</span>
            ${badge}
          </div>
          <div class="market-desc">
            Tier ${it.tier}・純度 ${sp.purity.toFixed(1)}%
            ${sp.mutation ? `・✦${D.MUTATIONS[sp.mutation].name}` : ""}
            ${sp.locked ? "・🔒" : ""}
            ${isOther ? "（別スロットに投入中）" : ""}
          </div>
        </div>
      </button>
    `;
  }).join("");
}

// =========================================================
// 7. 市場タブ（素材仕入れ・秘蔵木箱・工房改装）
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
    const owned = STATE.inventory.filter((x) => x.itemId === it.id).length;
    const price5 = Math.round(it.buy * 5 * 0.92);
    return `
      <div class="market-card ${locked ? "locked" : ""}">
        <div class="market-icon">${renderItemThumbHTML(it.id, { size: 42, unknown: locked })}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${locked ? "？？？" : it.name}</span>
            <span class="market-cat">${it.cat}</span>
          </div>
          <div class="market-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[it.unlock - 1].roman} で解放` : `${it.desc}（所持 ${owned}）`}</div>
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
    STATE.inventory.unshift(sp);
    recordDexObject(STATE.dex, sp);
    ranks.push(sp.rank);
  }
  AudioFX.coin();
  saveState();
  renderHeader();
  renderMarketMaterials();
  toast(`${it.name} ×${qty} を仕入れました（${ranks.join("/")}）`);
  checkAtelierRankUp();
}

function renderMarketCrates() {
  const ar = getAtelierRankInfo().rank;
  const wrap = document.getElementById("market-crates-list");
  wrap.innerHTML = D.CRATES.map((cr) => {
    const locked = cr.reqRank > ar;
    return `
      <div class="market-card ${locked ? "locked" : ""}">
        <div class="market-icon" style="font-size:24px;color:var(--gold-bright);">❖</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${cr.name}</span>
            <span class="market-cat">${cr.pulls}個入</span>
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
    if (cr.pool === "astral_mix" && roll < 0.25 && t3VarPool.length) {
      chosen = t3VarPool[Math.floor(Math.random() * t3VarPool.length)];
    } else if (cr.pool !== "base_high" && roll < 0.55) {
      chosen = t2Pool[Math.floor(Math.random() * t2Pool.length)];
    } else {
      chosen = basePool[Math.floor(Math.random() * basePool.length)];
    }
    const rank = rollShopRank(cr.minRankIdx);
    const mut = Math.random() < (cr.pool === "astral_mix" ? 0.3 : 0.1)
      ? Object.keys(D.MUTATIONS)[Math.floor(Math.random() * 5)]
      : null;
    const sp = makeSpecimen(chosen.id, rank, mut);
    STATE.inventory.unshift(sp);
    recordDexObject(STATE.dex, sp);
    pulled.push(sp);
  }

  AudioFX.reveal("A", pulled.some((p) => D.ITEMS[p.itemId].variant), false);
  FX.burst(window.innerWidth / 2, window.innerHeight * 0.35, "#ffdc7a", 46);
  saveState();
  renderHeader();
  renderMarketCrates();

  stopDetail3D();
  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="modal-title">${cr.name} 開封結果</div>
      <div class="modal-sub" style="margin-bottom:10px;">すべて標本棚へ収められました</div>
    </div>
    <div class="card-list">
      ${pulled.map((sp) => {
        const it = D.ITEMS[sp.itemId];
        return `
          <div class="market-card">
            <div class="market-icon">${renderItemThumbHTML(sp.itemId, { size: 42, mutation: sp.mutation })}</div>
            <div class="market-info">
              <div class="market-title-row">
                <span class="rank-badge rank-${sp.rank}">${sp.rank}</span>
                <span class="market-name">${it.name}</span>
                ${it.variant ? `<span class="variant-badge">亜種</span>` : ""}
              </div>
              <div class="market-desc">純度 ${sp.purity.toFixed(1)}%${sp.mutation ? ` ・ ✦${D.MUTATIONS[sp.mutation].name}` : ""}</div>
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
      <div class="market-card">
        <div class="market-icon" style="font-family:var(--font-serif-en);color:var(--gold-bright);font-weight:700;">Lv.${lv + 1}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${u.name}</span>
            <span class="market-cat">${u.titles[lv]}</span>
          </div>
          <div class="market-desc">
            ${u.desc}
            ${!isMax ? `<br><span style="color:var(--gold-bright);">次：${u.titles[lv + 1]}</span>` : ""}
          </div>
        </div>
        <div class="market-buy-col">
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
  toast(`工房改装：「${u.titles[lv + 1]}」へ強化しました！`);
}

// =========================================================
// 8. 図鑑タブ（高精細Canvas一覧＋3D詳細ビューア）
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
    if (activeDexFilter === "unknown") return !found;
    if (activeDexFilter === "variant") return Boolean(it.variant || it.secret);
    if (activeDexFilter === "5") return it.tier >= 5 || it.goal;
    return String(it.tier) === activeDexFilter;
  });

  const grid = document.getElementById("dex-grid");
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state">該当する項目がありません</div>`;
    return;
  }

  grid.innerHTML = filtered.map((it) => {
    const rec = STATE.dex[it.id];
    const found = Boolean(rec);
    const cls = [
      "dex-card",
      found ? "" : "unknown",
      it.variant || it.secret ? "is-variant" : "",
      it.goal ? "is-goal" : "",
    ].filter(Boolean).join(" ");

    return `
      <div class="${cls}" data-dex-id="${it.id}">
        <span class="dex-tier-tag">T${it.tier}</span>
        ${found ? `<span class="dex-top-badge rank-badge rank-${rec.bestRank}" style="height:17px;min-width:18px;font-size:10px;">${rec.bestRank}</span>` : ""}
        <div class="dex-icon">${renderItemThumbHTML(it.id, { size: 52, unknown: !found })}</div>
        <div class="dex-name">${found ? it.name : "？？？"}</div>
        <div class="dex-hint">${found ? `${it.cat}・発見${rec.count}` : (it.variant ? "レア亜種" : it.secret ? "裏レシピ" : it.cat)}</div>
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
            ${canSet ? `<button class="btn btn-gold-outline btn-xs" style="margin-top:6px;width:100%;" data-set-recipe="${r.a}__${r.b}">この配合を調合台にセット</button>` : ""}
          </div>
        `;
      }).join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport">
        <span class="detail-3d-hint">✦ ドラッグで3D回転</span>
      </div>
      <div class="appraisal-badges" style="justify-content:center;margin-bottom:6px;">
        <span class="tier-badge">Tier ${it.tier}</span>
        <span class="tier-badge">${it.cat}</span>
        ${it.variant ? `<span class="variant-badge">★ レア亜種</span>` : ""}
        ${it.secret ? `<span class="variant-badge">✦ 裏レシピ</span>` : ""}
        ${it.goal ? `<span class="new-badge">大業ゴール</span>` : ""}
      </div>
      <div class="res-name" style="margin-top:2px;">${found ? it.name : "未発見の物質"}</div>
      ${found ? `<div class="detail-vec-row">${renderItemVectorPillsHTML(it.id)}</div>` : ""}
      <p class="res-desc" style="margin-bottom:4px;">${found ? it.desc : "まだ記録されていません。固有レシピのヒントか、相性の近い属性の自由ベクトル錬成で探ってみましょう。"}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box">
        <div class="detail-box-label">最高ランク / 純度</div>
        <div class="detail-box-val">${found ? `${rec.bestRank}ランク (${rec.bestPurity.toFixed(1)}%)` : "—"}</div>
      </div>
      <div class="detail-box">
        <div class="detail-box-label">基本査定額</div>
        <div class="detail-box-val" style="color:var(--gold-bright);">${found ? `${it.price.toLocaleString()} G` : "—"}</div>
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
// 9. 標本棚タブ（特別展示＋3D詳細ビューア）
// =========================================================
function renderCabinet() {
  document.getElementById("cabinet-used").textContent = STATE.inventory.length;
  document.getElementById("cabinet-max").textContent = getCabinetCap();

  const showcaseRow = document.getElementById("showcase-row");
  showcaseRow.innerHTML = [0, 1, 2].map((idx) => {
    const uid = STATE.showcase[idx];
    const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
    if (!sp) {
      return `<div class="showcase-slot"><span class="showcase-empty">展示枠 ${["Ⅰ", "Ⅱ", "Ⅲ"][idx]}<br>空き</span></div>`;
    }
    const it = D.ITEMS[sp.itemId];
    return `
      <div class="showcase-slot" data-specimen-uid="${sp.uid}">
        <span class="dome-rank rank-badge rank-${sp.rank}" style="height:17px;min-width:18px;font-size:10px;">${sp.rank}</span>
        <div class="dome-icon">${renderItemThumbHTML(sp.itemId, { size: 58, mutation: sp.mutation })}</div>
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
    grid.innerHTML = `<div class="empty-state">標本棚は空です。<br>市場で素材を仕入れて調合を始めましょう。</div>`;
    return;
  }

  grid.innerHTML = sorted.map((sp) => {
    const it = D.ITEMS[sp.itemId];
    const isShow = STATE.showcase.includes(sp.uid);
    return `
      <div class="specimen-dome ${sp.mutation ? "mut-glow" : ""}" data-specimen-uid="${sp.uid}">
        <span class="dome-rank rank-badge rank-${sp.rank}" style="height:17px;min-width:18px;font-size:10px;">${sp.rank}</span>
        ${sp.locked || isShow ? `<span class="dome-lock">${isShow ? "★" : "🔒"}</span>` : ""}
        <div class="dome-icon">${renderItemThumbHTML(sp.itemId, { size: 56, mutation: sp.mutation })}</div>
        <div class="dome-name">${it.name}</div>
        <div class="dome-sub">${getSpecimenPrice(sp).toLocaleString()}G${sp.mutation ? " ✦" : ""}</div>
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
        <span class="detail-3d-hint">✦ ドラッグで3D回転</span>
      </div>
      <div class="appraisal-badges" style="justify-content:center;margin-bottom:6px;">
        <span class="rank-badge rank-${sp.rank}">${sp.rank}</span>
        <span class="tier-badge">Tier ${it.tier}</span>
        ${it.variant ? `<span class="variant-badge">★ レア亜種</span>` : ""}
      </div>
      <div class="res-name" style="margin-top:2px;">${it.name}</div>
      ${sp.mutation ? `<div class="res-mutation">✦ 変異：${D.MUTATIONS[sp.mutation].name}</div>` : ""}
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
        <div class="detail-box-val" style="color:var(--gold-bright);">${price.toLocaleString()} G</div>
      </div>
    </div>
    <div class="detail-btn-row">
      <button class="btn btn-primary btn-sm" data-sp-use="${sp.uid}">調合台にセット</button>
      <button class="btn btn-ghost btn-sm" data-sp-lock="${sp.uid}">${sp.locked ? "🔒 ロック解除" : "🔒 保護ロック"}</button>
      <button class="btn btn-gold-outline btn-sm" data-sp-show="${sp.uid}">${showIdx >= 0 ? `★ 展示枠${showIdx + 1}から外す` : "★ 特別展示に飾る"}</button>
      <button class="btn btn-danger-outline btn-sm" data-sp-sell="${sp.uid}" ${sp.locked ? "disabled" : ""}>売却 (+${price.toLocaleString()}G)</button>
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
  toast(`${targets.length}点を一括売却しました (+${total.toLocaleString()} G)`);
}

// =========================================================
// 10. タブ切替・設定・イベントリスナー
// =========================================================
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === `tab-${tabName}`));
  document.querySelectorAll(".nav-btn").forEach((el) => el.classList.toggle("active", el.dataset.tab === tabName));
  if (tabName === "atelier") {
    stage3D.resize();
    renderAtelier();
  }
  if (tabName === "market") renderMarket();
  if (tabName === "grimoire") renderGrimoire();
  if (tabName === "cabinet") renderCabinet();
}

function openSettings() {
  const ar = getAtelierRankInfo();
  document.getElementById("settings-stats").innerHTML = `
    称号：<strong>${ar.title}</strong>（Rank ${ar.roman}）<br>
    総調合回数：${STATE.stats.totalCrafted} 回（うち深層ベクトル ${STATE.stats.totalVectorCrafts || 0} 回）<br>
    昇華チャレンジ：${STATE.stats.totalSublimated} 回<br>
    レア亜種発現：${STATE.stats.totalVariants} 回<br>
    奇跡・逆転昇格：${STATE.stats.totalMiracles} 回<br>
    累計売却収益：${STATE.stats.totalEarned.toLocaleString()} G
  `;
  openModal("settings-modal");
}

function bindEvents() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      AudioFX.tap();
      switchTab(btn.dataset.tab);
    });
  });

  document.getElementById("btn-sound").addEventListener("click", () => {
    STATE.soundOn = !STATE.soundOn;
    saveState();
    renderHeader();
    if (STATE.soundOn) AudioFX.tap();
  });
  document.getElementById("btn-settings").addEventListener("click", openSettings);

  document.getElementById("flask-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".flask-tab");
    if (!btn) return;
    const idx = Number(btn.dataset.flaskIdx);
    if (idx >= getUnlockedFlaskCount()) return toast("市場の「工房改装 → 並列蒸留台」で解放できます");
    activeFlaskIdx = idx;
    lastStageSpecimenKey = null;
    AudioFX.tap();
    renderAtelier();
  });

  for (let i = 0; i < 4; i++) {
    document.getElementById(`slot-btn-${i}`).addEventListener("click", () => openPicker(i));
  }

  document.getElementById("btn-synthesize").addEventListener("click", startDistillation);
  document.getElementById("btn-clear-slots").addEventListener("click", () => {
    FLASKS[activeFlaskIdx].slots = [null, null, null, null];
    AudioFX.tap();
    renderAtelier();
  });
  document.getElementById("btn-repeat").addEventListener("click", () => {
    if (STATE.lastInputs) applyItemIdsToActiveFlask(STATE.lastInputs);
  });
  document.getElementById("btn-forage-quick").addEventListener("click", handleForage);

  document.getElementById("btn-keep").addEventListener("click", keepCurrentResult);
  document.getElementById("btn-sell-now").addEventListener("click", sellCurrentResult);
  document.getElementById("btn-sublimate").addEventListener("click", handleSublimate);

  document.querySelectorAll(".subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMarketTab = btn.dataset.marketTab;
      document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.toggle("active", b === btn));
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

  document.getElementById("dex-filter-bar").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    activeDexFilter = chip.dataset.dexFilter;
    document.querySelectorAll("#dex-filter-bar .chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderGrimoire();
  });

  document.getElementById("dex-grid").addEventListener("click", (e) => {
    const card = e.target.closest("[data-dex-id]");
    if (card) { AudioFX.tap(); openDexDetail(card.dataset.dexId); }
  });

  document.getElementById("cabinet-sort").addEventListener("change", renderCabinet);
  document.getElementById("btn-bulk-sell").addEventListener("click", handleBulkSell);
  document.getElementById("tab-cabinet").addEventListener("click", (e) => {
    const spEl = e.target.closest("[data-specimen-uid]");
    if (spEl) { AudioFX.tap(); openSpecimenDetail(spEl.dataset.specimenUid); }
  });

  document.getElementById("picker-filter-bar").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    pickerFilter = chip.dataset.pickerFilter;
    document.querySelectorAll("#picker-filter-bar .chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderPickerList();
  });

  document.getElementById("picker-list").addEventListener("click", (e) => {
    if (e.target.closest("[data-pick-clear]")) {
      FLASKS[activeFlaskIdx].slots[pickerSlotIdx] = null;
      AudioFX.tap();
      closeModal("picker-modal");
      renderAtelier();
      return;
    }
    const item = e.target.closest("[data-pick-uid]");
    if (!item || item.disabled) return;
    FLASKS[activeFlaskIdx].slots[pickerSlotIdx] = item.dataset.pickUid;
    AudioFX.tap();
    closeModal("picker-modal");
    renderAtelier();
  });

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
      const already = fl.slots.indexOf(uid);
      if (already >= 0) {
        closeModal("detail-modal");
        switchTab("atelier");
        return;
      }
      const emptyIdx = fl.slots.indexOf(null);
      fl.slots[emptyIdx >= 0 ? emptyIdx : 3] = uid;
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

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((bg) => {
    bg.addEventListener("click", (e) => {
      if (e.target === bg) closeModal(bg.id);
    });
  });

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
    localStorage.removeItem(LEGACY_SAVE_KEY);
    STATE = createInitialState();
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