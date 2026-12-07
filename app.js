/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v6.0
   9 Grand Masterpieces × 3-Drop Blend × Obsidian Geode Cracking
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
} from "./renderer.js?v=6";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v6";

// =========================================================
// 1. 状態管理・セーブ＆ロード
// =========================================================
let uidCounter = Date.now();
const nextUid = () => "sp_" + (uidCounter++).toString(36);

function createInitialState() {
  return {
    gold: 200,
    unlockedEssences: ["flora", "mineral", "amber"],
    inventory: [],
    showcase: [null, null, null],
    dex: {}, // { [itemId]: { count, bestRank, bestCarat, bestPrice, variants: [] } }
    upgrades: { luck: 0, variant: 0, carat: 0, batch: 0, cabinet: 0 },
    stats: {
      totalCracked: 0,
      totalVariants: 0,
      totalS: 0,
      totalLeaps: 0,
      totalEarned: 0,
    },
    feverGauge: 0,
    feverCharges: 0,
    lastDrops: null,
    soundOn: true,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.unlockedEssences)) return createInitialState();
    return {
      ...createInitialState(),
      ...parsed,
      upgrades: { luck: 0, variant: 0, carat: 0, batch: 0, cabinet: 0, ...(parsed.upgrades || {}) },
      stats: { totalCracked: 0, totalVariants: 0, totalS: 0, totalLeaps: 0, totalEarned: 0, ...(parsed.stats || {}) },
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

// ランタイム状態
let selectedDrops = [];
let batchMode = 1; // 1 or 3
let activeTab = "atelier";
let stagePhase = "idle"; // idle | slag | revealing | ready
let slagQueue = [];      // 複数同時精製キュー
let currentSlag = null;  // { drops, roll, hits, currentAura, batchIdx, batchTotal }
let currentResult = null; // { specimen, isNewItem, isNewVariant, hintWhisper, isLeap }

const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));

// =========================================================
// 2. 特別展示（WUNDERKAMMER）工房シナジー計算
// =========================================================
function getShowcaseSynergies() {
  const displayed = STATE.showcase
    .map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) : null))
    .filter(Boolean);

  const fx = {
    priceMult: 1.0,
    sRateBonus: 0,
    variantMultBonus: 0,
    activeList: [],
  };
  if (displayed.length === 0) return fx;

  const sCount = displayed.filter((s) => s.rank === "S").length;
  const varCount = displayed.filter((s) => s.variant && s.variant !== "normal").length;
  const bigCount = displayed.filter((s) => s.sizeTag === "特大" || s.sizeTag === "規格外").length;
  const t3Count = displayed.filter((s) => D.ITEMS[s.itemId]?.tier === 3).length;
  const uniqueIds = new Set(displayed.map((s) => s.itemId));

  if (t3Count >= 1) {
    fx.priceMult += 0.25;
    fx.variantMultBonus += 0.35;
    fx.activeList.push({ name: "大業の威光", eff: "査定+25%・変異率UP" });
  }
  if (sCount >= 1) {
    fx.sRateBonus += sCount * 0.025;
    fx.activeList.push({ name: `至高の共鳴 ×${sCount}`, eff: `Sランク排出率 +${(sCount * 2.5).toFixed(1)}%` });
  }
  if (varCount >= 2) {
    const b = varCount === 3 ? 0.8 : 0.35;
    fx.variantMultBonus += b;
    fx.activeList.push({ name: varCount === 3 ? "万華鏡の奇跡" : "異彩の共鳴", eff: `変異率 ×${(1 + b).toFixed(2)}` });
  }
  if (bigCount >= 1) {
    fx.priceMult += bigCount * 0.15;
    fx.activeList.push({ name: "巨晶の迫力", eff: `査定額 +${bigCount * 15}%` });
  }
  if (displayed.length === 3 && uniqueIds.size === 1) {
    fx.priceMult += 0.4;
    fx.activeList.push({ name: "極致コレクション", eff: "同種3体展示：査定額 +40%" });
  } else if (displayed.length === 3 && uniqueIds.size === 3) {
    fx.priceMult += 0.2;
    fx.sRateBonus += 0.02;
    fx.activeList.push({ name: "驚異の陳列室", eff: "異種3体展示：査定+20%・S率+2%" });
  }

  return fx;
}

// =========================================================
// 3. Web Audio 音響＆2Dパーティクル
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
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  return {
    drop: (idx) => tone(523.25 * Math.pow(2, idx * 0.16), 0.14, "sine", 0.055, 0, 880 * Math.pow(2, idx * 0.12)),
    tap: () => tone(980, 0.07, "sine", 0.04, 0, 1240),
    coin: () => { tone(1318.5, 0.11, "triangle", 0.055, 0); tone(1760, 0.22, "sine", 0.06, 0.05); },
    slagForm: () => { tone(140, 0.28, "triangle", 0.075, 0, 85); tone(440, 0.18, "sine", 0.04, 0.06, 620); },
    crackHit: (hitNum, auraTier, isReversal) => {
      // 硬質な石割り音＋期待度に応じた澄んだ共鳴音
      tone(220 + hitNum * 90, 0.11, "sawtooth", 0.06, 0, 95);
      const chime = [523.25, 659.25, 783.99, 1046.5, 1318.5][Math.min(4, auraTier)];
      tone(chime, 0.26, "triangle", 0.055, 0.02);
      if (isReversal) {
        tone(chime * 1.25, 0.34, "sine", 0.065, 0.07);
        tone(chime * 1.5, 0.42, "triangle", 0.06, 0.13);
      }
    },
    shatter: () => {
      tone(1900, 0.14, "sawtooth", 0.055, 0, 320);
      tone(280, 0.2, "triangle", 0.07, 0, 90);
    },
    blackoutSilence: () => tone(62, 0.26, "sine", 0.08, 0, 30),
    slash: () => { tone(2400, 0.18, "sawtooth", 0.055, 0, 420); tone(1760, 0.42, "sine", 0.07, 0.04, 880); },
    feverStart: () => { [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.5, "triangle", 0.065, i * 0.06)); },
    reveal: (rank, variant, tier) => {
      const rareVar = variant && variant !== "normal";
      if (variant === "aurora" || variant === "eclipse" || (tier === 3 && rank === "S")) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
          tone(f, 0.85, "triangle", 0.07, i * 0.06);
          tone(f * 1.5, 0.45, "sine", 0.03, i * 0.06 + 0.02);
        });
      } else if (rank === "S" || rareVar) {
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => tone(f, 0.58, "triangle", 0.065, i * 0.055));
      } else if (rank === "A" || rank === "B") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.38, "sine", 0.055, i * 0.05));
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
      const spd = 1.8 + Math.random() * 6.0;
      bursts.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.6,
        r: 1.2 + Math.random() * 2.4, life: 1, decay: 0.018 + Math.random() * 0.024,
        color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  }
  function stageBurst(color = "#fae4a6", count = 42) {
    const el = document.getElementById("alchemy-stage");
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.46, color, count);
  }
  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx; b.y += b.vy; b.vx *= 0.94; b.vy = b.vy * 0.94 + 0.04; b.life -= b.decay;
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
// 4. ヘルパー（価格・図鑑記録・カットイン・紅月）
// =========================================================
const isFeverActive = () => (STATE.feverCharges || 0) > 0;
const getCabinetCap = () => D.UPGRADES.find((u) => u.id === "cabinet").caps[STATE.upgrades.cabinet] || 30;

function getSpecimenPrice(sp) {
  const item = D.ITEMS[sp.itemId];
  if (!item) return 0;
  const rMult = (D.RANK_MAP[sp.rank] || D.RANK_MAP.C).mult;
  const vMult = (D.VARIANT_MAP[sp.variant] || D.VARIANT_MAP.normal).mult;
  const cMult = sp.caratMult || 1.0;
  const syn = getShowcaseSynergies();
  return Math.max(10, Math.round(item.price * rMult * vMult * cMult * syn.priceMult * (isFeverActive() ? 1.5 : 1)));
}

function recordDex(sp) {
  const prev = STATE.dex[sp.itemId];
  const price = getSpecimenPrice(sp);
  let isNewItem = false;
  let isNewVariant = false;

  if (!prev) {
    isNewItem = true;
    const vars = sp.variant && sp.variant !== "normal" ? [sp.variant] : [];
    if (vars.length) isNewVariant = true;
    STATE.dex[sp.itemId] = {
      count: 1,
      bestRank: sp.rank,
      bestCarat: sp.carat,
      bestPrice: price,
      variants: vars,
    };
  } else {
    prev.count += 1;
    if (D.RANK_MAP[sp.rank].score > D.RANK_MAP[prev.bestRank].score) prev.bestRank = sp.rank;
    if (sp.carat > prev.bestCarat) prev.bestCarat = sp.carat;
    if (price > prev.bestPrice) prev.bestPrice = price;
    if (sp.variant && sp.variant !== "normal" && !prev.variants.includes(sp.variant)) {
      prev.variants.push(sp.variant);
      isNewVariant = true;
    }
  }
  return { isNewItem, isNewVariant };
}

function getTotalFoundVariants() {
  return Object.values(STATE.dex).reduce((sum, d) => sum + (d.variants ? d.variants.length : 0), 0);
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
  cutinTimer = setTimeout(() => overlay.classList.add("hidden"), 1650);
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
  setTimeout(() => { el.classList.add("hidden"); onComplete(); }, 920);
}

function addFeverGauge(amount) {
  if (isFeverActive()) return;
  STATE.feverGauge = Math.min(100, (STATE.feverGauge || 0) + amount);
  if (STATE.feverGauge >= 100) {
    STATE.feverGauge = 0;
    STATE.feverCharges = 5;
    AudioFX.feverStart();
    haptic([40, 50, 70]);
    showCutin("残り5回の殻割りを祝福", "紅月の夜");
    toast("紅月の夜（残5回）：変異率・S率大幅UP＆査定額1.5倍！");
  }
}

const openModal = (id) => document.getElementById(id).classList.remove("hidden");
const closeModal = (id) => {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
};

// =========================================================
// 5. ヘッダー＆TAB 1（調合・黒曜スラグ割り）
// =========================================================
function renderHeader() {
  document.getElementById("stat-gold").textContent = STATE.gold.toLocaleString();
  document.getElementById("stat-dex").textContent = `${Object.keys(STATE.dex).length} / ${D.MASTERPIECES.length}`;
  document.getElementById("stat-var-count").textContent = `${getTotalFoundVariants()} / ${D.MASTERPIECES.length * 5}`;
  document.getElementById("btn-sound").classList.toggle("muted", !STATE.soundOn);

  const fLabel = document.getElementById("fever-label");
  const fFill = document.getElementById("fever-fill");
  if (isFeverActive()) {
    fLabel.textContent = `紅月の夜（残${STATE.feverCharges}回）`;
    fFill.style.width = `${(STATE.feverCharges / 5) * 100}%`;
  } else {
    fLabel.textContent = `紅月 ${Math.round(STATE.feverGauge || 0)}%`;
    fFill.style.width = `${Math.min(100, STATE.feverGauge || 0)}%`;
  }
  document.body.classList.toggle("fever-active", isFeverActive());
  stage3D.setFever(isFeverActive());
}

function renderEssenceGrid() {
  const grid = document.getElementById("essence-grid");
  grid.innerHTML = D.ESSENCES.map((ess) => {
    const unlocked = STATE.unlockedEssences.includes(ess.id);
    return `
      <button class="essence-btn ${unlocked ? "" : "locked"}" data-ess-id="${ess.id}" style="--ec1:${ess.c1};--ec2:${ess.c2};">
        <span class="essence-gem"></span>
        <span class="essence-name">${ess.name}</span>
        <span class="essence-cost">${unlocked ? `${ess.cost} G` : `工房で解放`}</span>
      </button>
    `;
  }).join("");
}

function renderDropsAndBrewBar() {
  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById(`drop-slot-${i}`);
    const inner = document.getElementById(`drop-inner-${i}`);
    const id = selectedDrops[i];
    if (!id) {
      slot.classList.remove("filled");
      slot.style.removeProperty("--drop-col");
      inner.innerHTML = `<span class="drop-placeholder">選択</span>`;
    } else {
      const ess = D.ESSENCE_MAP[id];
      slot.classList.add("filled");
      slot.style.setProperty("--drop-col", ess.c1);
      inner.innerHTML = `<span class="drop-orb" style="background:${ess.c1};color:${ess.c1};"></span><span class="drop-name">${ess.name}</span>`;
    }
  }

  const batchBtn = document.getElementById("btn-batch-toggle");
  const hasBatch = (STATE.upgrades.batch || 0) >= 1;
  batchBtn.classList.toggle("hidden", !hasBatch);
  if (!hasBatch) batchMode = 1;
  batchBtn.textContent = `×${batchMode}`;
  batchBtn.classList.toggle("active-toggle", batchMode === 3);

  const unitCost = selectedDrops.length === 3 ? D.getDropsCost(selectedDrops) : 0;
  const totalCost = unitCost * batchMode;
  const canBrew = selectedDrops.length === 3 && STATE.gold >= totalCost;

  const brewBtn = document.getElementById("btn-brew");
  brewBtn.disabled = !canBrew;
  document.getElementById("btn-brew-text").textContent = batchMode === 3 ? "三連精製する" : "調合して殻を精製";
  document.getElementById("btn-brew-cost").textContent = selectedDrops.length === 3 ? `(${totalCost.toLocaleString()}G)` : "";

  document.getElementById("btn-repeat").disabled = !STATE.lastDrops;

  // 金欠救済（30G未満で調合不能なときのみ表示）
  const minCost = 30;
  document.getElementById("rescue-bar").classList.toggle("hidden", STATE.gold >= minCost);
}

const AURA_WHISPERS = [
  "静かな白い光が覗く…",
  "澄んだ蒼い輝きが脈打つ！",
  "妖しい紫紺のオーラが漏れ出す！",
  "眩い黄金の閃光が殻を押し広げている！！",
  "極光の虹が溢れ出した…！！ 規格外の予感！",
];

function renderAtelier() {
  const stage = document.getElementById("alchemy-stage");
  const phaseBadge = document.getElementById("stage-phase-badge");
  const whisper = document.getElementById("stage-whisper");
  const dragHint = document.getElementById("stage-drag-hint");
  const slagHud = document.getElementById("slag-hud");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");

  stage.classList.remove("state-idle", "state-slag", "state-miracle");

  if (stagePhase === "idle") {
    stage.classList.add("state-idle");
    phaseBadge.textContent = isFeverActive() ? `紅月 残${STATE.feverCharges}` : "待機";
    const hint = D.analyzeBlendHint(selectedDrops, STATE.unlockedEssences, STATE.dex);
    whisper.textContent = hint.whisper;
    whisper.classList.toggle("spark", hint.spark);
    dragHint.classList.add("hidden");
    slagHud.classList.add("hidden");
    appraisal.classList.add("hidden");
    controls.classList.remove("hidden");

    stage3D.clearSpecimen();
    stage3D.setDrops(selectedDrops);
    renderDropsAndBrewBar();
    renderEssenceGrid();
  } else if (stagePhase === "slag" && currentSlag) {
    stage.classList.add("state-slag");
    phaseBadge.textContent = "殻割り";
    whisper.textContent = "タップでヒビを入れて中身を取り出せ！";
    whisper.classList.add("spark");
    dragHint.classList.add("hidden");
    slagHud.classList.remove("hidden");
    appraisal.classList.add("hidden");
    controls.classList.add("hidden");

    const batchBadge = document.getElementById("slag-batch-badge");
    if (currentSlag.batchTotal > 1) {
      batchBadge.textContent = `${currentSlag.batchIdx} / ${currentSlag.batchTotal} 個目`;
      batchBadge.classList.remove("hidden");
    } else {
      batchBadge.classList.add("hidden");
    }

    const auraTxt = currentSlag.hits === 0 ? "ずっしり重い黒曜の塊…" : AURA_WHISPERS[Math.min(4, currentSlag.currentAura)];
    document.getElementById("slag-aura-hint").textContent = auraTxt;

    const dots = document.querySelectorAll("#slag-dots .sdot");
    dots.forEach((d, idx) => d.classList.toggle("lit", idx < currentSlag.hits));

    const left = 3 - currentSlag.hits;
    document.getElementById("slag-tap-prompt").textContent = left === 1 ? "最後の一撃で割る！" : `タップして殻を割る（あと${left}回）`;
  } else if (stagePhase === "revealing") {
    slagHud.classList.add("hidden");
    controls.classList.add("hidden");
    appraisal.classList.add("hidden");
  } else if (stagePhase === "ready" && currentResult) {
    const sp = currentResult.specimen;
    const item = D.ITEMS[sp.itemId];
    const vInfo = D.VARIANT_MAP[sp.variant] || D.VARIANT_MAP.normal;
    if (sp.rank === "S" || sp.variant !== "normal" || sp.sizeTag === "規格外") stage.classList.add("state-miracle");

    phaseBadge.textContent = currentResult.isLeap ? "飛び級奇跡！" : "鑑定完了";
    whisper.textContent = vInfo.id !== "normal" ? `${vInfo.name} 発現！` : `${sp.carat.toFixed(1)} ct`;
    whisper.classList.toggle("spark", sp.rank === "S" || vInfo.id !== "normal");
    dragHint.classList.remove("hidden");
    slagHud.classList.add("hidden");
    controls.classList.add("hidden");
    appraisal.classList.remove("hidden");

    renderAppraisalCard(currentResult);
  }
}

function renderAppraisalCard(res) {
  const sp = res.specimen;
  const item = D.ITEMS[sp.itemId];
  const vInfo = D.VARIANT_MAP[sp.variant] || D.VARIANT_MAP.normal;

  document.getElementById("res-rank-seal").className = `wax-seal rank-${sp.rank}`;
  document.getElementById("res-rank-badge").textContent = sp.rank;

  const varPill = document.getElementById("res-variant-pill");
  if (vInfo.id !== "normal") {
    varPill.className = `attr-pill ${vInfo.pillCls}`;
    varPill.textContent = vInfo.name;
    varPill.classList.remove("hidden");
  } else varPill.classList.add("hidden");

  const sizePill = document.getElementById("res-size-pill");
  if (sp.sizeTag) {
    sizePill.textContent = sp.sizeTag;
    sizePill.className = `attr-pill ${sp.sizeTag === "規格外" ? "pill-eclipse" : "pill-vec"}`;
    sizePill.classList.remove("hidden");
  } else sizePill.classList.add("hidden");

  const newPill = document.getElementById("res-new-pill");
  if (res.isNewItem) { newPill.textContent = "初発見！"; newPill.classList.remove("hidden"); }
  else if (res.isNewVariant) { newPill.textContent = "新変異！"; newPill.classList.remove("hidden"); }
  else newPill.classList.add("hidden");

  document.getElementById("res-name").textContent = item.name;
  const price = getSpecimenPrice(sp);
  document.getElementById("res-price").textContent = `${price.toLocaleString()} G`;
  document.getElementById("res-meta-line").textContent = `${sp.carat.toFixed(1)} ct ・ 純度 ${sp.purity.toFixed(1)}%`;

  const hintEl = document.getElementById("res-hint-whisper");
  if (res.hintWhisper) {
    hintEl.textContent = res.hintWhisper;
    hintEl.classList.remove("hidden");
  } else hintEl.classList.add("hidden");

  document.getElementById("res-desc").textContent = vInfo.id !== "normal" ? `${vInfo.desc} ${item.desc}` : item.desc;

  const hasMore = slagQueue.length > 0;
  document.getElementById("btn-keep").textContent = hasMore ? `標本棚へ → 次を割る(残${slagQueue.length})` : "標本棚へ収める";
  document.getElementById("btn-sell-now").textContent = hasMore ? `即売却 (+${price.toLocaleString()}G)` : `即売却 (+${price.toLocaleString()}G)`;
}

// =========================================================
// 6. 調合スタート → パキパキ殻割りループ
// =========================================================
function startBrew() {
  if (stagePhase !== "idle" || selectedDrops.length !== 3) return;
  const unitCost = D.getDropsCost(selectedDrops);
  const count = batchMode;
  const totalCost = unitCost * count;
  if (STATE.gold < totalCost) return toast("金貨が足りません");

  STATE.gold -= totalCost;
  STATE.lastDrops = [...selectedDrops];

  const syn = getShowcaseSynergies();
  slagQueue = [];
  for (let i = 0; i < count; i++) {
    const useFever = isFeverActive();
    if (useFever) STATE.feverCharges = Math.max(0, STATE.feverCharges - 1);
    const roll = D.rollGeodeSpecimen(selectedDrops, {
      unlockedEssences: STATE.unlockedEssences,
      upgrades: STATE.upgrades,
      synergy: syn,
      isFever: useFever,
    });
    slagQueue.push({
      drops: [...selectedDrops],
      roll,
      usedFever: useFever,
      hits: 0,
      currentAura: roll.initialAura,
      batchIdx: i + 1,
      batchTotal: count,
    });
  }

  saveState();
  renderHeader();
  popNextSlag();
}

function popNextSlag() {
  if (slagQueue.length === 0) {
    stagePhase = "idle";
    currentSlag = null;
    currentResult = null;
    renderHeader();
    renderAtelier();
    return;
  }
  currentSlag = slagQueue.shift();
  currentResult = null;
  stagePhase = "slag";
  AudioFX.slagForm();
  haptic(18);
  stage3D.showSlag(currentSlag.currentAura);
  renderAtelier();
}

function handleSlagTap(clientX, clientY) {
  if (stagePhase !== "slag" || !currentSlag) return;

  currentSlag.hits += 1;
  const stageEl = document.getElementById("alchemy-stage");
  stageEl.classList.remove("shake"); void stageEl.offsetWidth; stageEl.classList.add("shake");

  const roll = currentSlag.roll;
  const auraHexCss = ["#dce6fa", "#7dd8ff", "#dca8ff", "#fae4a6", "#ffffff"];

  if (currentSlag.hits < 3) {
    // 2打目で逆転昇格が発動！
    let reversalNow = false;
    if (currentSlag.hits === 2 && roll.hasReversal) {
      currentSlag.currentAura = roll.finalAura;
      reversalNow = true;
      toast("……っ！？ 殻の奥の光が急変した！！");
    }
    const col = auraHexCss[Math.min(4, currentSlag.currentAura)];
    stage3D.hitSlag(currentSlag.hits, currentSlag.currentAura, reversalNow);
    AudioFX.crackHit(currentSlag.hits, currentSlag.currentAura, reversalNow);
    haptic(reversalNow ? [25, 40, 45] : 16);
    if (clientX && clientY) FX.burst(clientX, clientY, col, reversalNow ? 26 : 12);
    renderAtelier();
    return;
  }

  // 3打目：パキィン！！と砕け散る
  stage3D.shatterSlag(roll.finalAura);
  AudioFX.shatter();
  haptic([30, 35, 60]);

  const sp = {
    uid: nextUid(),
    itemId: roll.itemId,
    rank: roll.rank,
    purity: roll.purity,
    variant: roll.variant,
    carat: roll.carat,
    sizeTag: roll.sizeTag,
    scale3D: roll.scale3D,
    caratMult: roll.caratMult,
    locked: false,
    createdAt: Date.now(),
  };

  const { isNewItem, isNewVariant } = recordDex(sp);
  const item = D.ITEMS[sp.itemId];
  const hintWhisper = D.getPostCrackHint(currentSlag.drops, sp.itemId, STATE.unlockedEssences, STATE.dex);

  STATE.stats.totalCracked += 1;
  if (sp.variant !== "normal") STATE.stats.totalVariants += 1;
  if (sp.rank === "S") STATE.stats.totalS += 1;
  if (roll.isLeap) STATE.stats.totalLeaps += 1;
  if (!currentSlag.usedFever) {
    addFeverGauge(16 + (sp.rank === "S" ? 14 : 0) + (sp.variant !== "normal" ? 10 : 0));
  }
  saveState();

  currentResult = {
    specimen: sp,
    isNewItem,
    isNewVariant,
    hintWhisper,
    isLeap: roll.isLeap,
  };

  const isSuperRare = sp.variant === "aurora" || sp.variant === "eclipse" || sp.sizeTag === "規格外" || (sp.rank === "S" && item.tier >= 2) || (isNewItem && item.tier === 3) || roll.isLeap;

  if (isSuperRare) {
    stagePhase = "revealing";
    renderAtelier();
    const bLabel = roll.isLeap ? "奇跡の飛び級発現" : sp.variant === "aurora" ? "極光プリズム" : sp.variant === "eclipse" ? "漆黒エクリプス" : isNewItem ? "大業・初発見" : "至高の結晶";
    playBlackoutSequence(bLabel, () => presentSpecimenResult());
  } else {
    presentSpecimenResult();
  }
}

function presentSpecimenResult() {
  const sp = currentResult.specimen;
  const item = D.ITEMS[sp.itemId];
  stagePhase = "ready";

  stage3D.showSpecimen(sp.itemId, { variant: sp.variant, scale3D: sp.scale3D });
  AudioFX.reveal(sp.rank, sp.variant, item.tier);
  FX.stageBurst(sp.variant === "eclipse" ? "#ff4d6d" : (item.glow || "#fae4a6"), sp.rank === "S" || sp.variant !== "normal" ? 64 : 34);

  if (currentResult.isNewItem) {
    showCutin(`九大傑作・初発見 (${Object.keys(STATE.dex).length}/9)`, item.name);
  } else if (currentResult.isNewVariant) {
    showCutin("新変異フォーム記録", `${D.VARIANT_MAP[sp.variant].name}・${item.name}`);
  }

  renderHeader();
  renderAtelier();
}

function keepCurrentSpecimen() {
  if (stagePhase !== "ready" || !currentResult) return;
  if (STATE.inventory.length >= getCabinetCap()) {
    toast("標本棚が満杯です！即売却するか工房強化で増築してください");
    return;
  }
  STATE.inventory.unshift(currentResult.specimen);
  AudioFX.tap();
  saveState();
  popNextSlag();
}

function sellCurrentSpecimen() {
  if (stagePhase !== "ready" || !currentResult) return;
  const price = getSpecimenPrice(currentResult.specimen);
  STATE.gold += price;
  STATE.stats.totalEarned += price;
  AudioFX.coin();
  saveState();
  toast(`+${price.toLocaleString()} G 獲得！`);
  popNextSlag();
}

// =========================================================
// 7. TAB 2: 図鑑（3×3 九大傑作）＆ 特別展示＆標本棚
// =========================================================
function renderGrimoireTab() {
  // 特別展示3枠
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
        ${renderItemThumbHTML(sp.itemId, { size: 52, variant: sp.variant })}
        <div class="showcase-name">${D.ITEMS[sp.itemId].name}</div>
      </div>
    `;
  }).join("");

  const syn = getShowcaseSynergies();
  document.getElementById("synergy-bar").innerHTML = syn.activeList.length > 0
    ? syn.activeList.map((s) => `<div class="synergy-item"><span class="synergy-name">${s.name}</span><span class="synergy-eff">${s.eff}</span></div>`).join("")
    : `<div class="synergy-empty">下の標本棚から標本を飾ると、レア率や査定額が上がる工房シナジーが発動します</div>`;

  // 9つの傑作（3×3）
  const varOrder = ["gilded", "twin", "nebula", "eclipse", "aurora"];
  document.getElementById("grimoire-grid").innerHTML = D.MASTERPIECES.map((mp) => {
    const rec = STATE.dex[mp.id];
    const found = Boolean(rec);
    const gotVars = rec ? rec.variants : [];
    const allVars = gotVars.length === 5;
    const dotsHtml = varOrder.map((vid) => `<span class="mp-dot ${gotVars.includes(vid) ? `got-${vid}` : ""}"></span>`).join("");

    return `
      <div class="masterpiece-tile ${found ? "" : "unknown"} ${allVars ? "complete-var" : ""}" data-mp-id="${mp.id}">
        ${found ? `<span class="tile-rank rank-${rec.bestRank}">${rec.bestRank}</span>` : ""}
        <div class="tile-icon">${renderItemThumbHTML(mp.id, { size: 50, unknown: !found })}</div>
        <div class="tile-name">${found ? mp.name : `？？？`}</div>
        <div class="tile-ct">${found ? `最大 ${rec.bestCarat.toFixed(1)}ct` : `Tier ${mp.tier}・${mp.cat}`}</div>
        <div class="mp-dots" title="レア変異コレクション">${dotsHtml}</div>
      </div>
    `;
  }).join("");

  // 標本棚（3〜4列タイル）
  document.getElementById("cabinet-used").textContent = STATE.inventory.length;
  document.getElementById("cabinet-max").textContent = getCabinetCap();

  const sortMode = document.getElementById("cabinet-sort").value;
  const sorted = [...STATE.inventory].sort((a, b) => {
    if (sortMode === "price") return getSpecimenPrice(b) - getSpecimenPrice(a);
    if (sortMode === "rank") return D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score || b.carat - a.carat;
    if (sortMode === "carat") return b.carat - a.carat;
    return b.createdAt - a.createdAt;
  });

  const grid = document.getElementById("cabinet-grid");
  if (sorted.length === 0) {
    grid.innerHTML = `<div class="empty-state">まだ収蔵標本がありません。調合で割ったお気に入りの結晶をここに飾れます。</div>`;
    return;
  }

  grid.innerHTML = sorted.map((sp) => {
    const it = D.ITEMS[sp.itemId];
    const isShow = STATE.showcase.includes(sp.uid);
    const borderCls = sp.variant === "aurora" ? "aurora-border" : sp.variant === "eclipse" ? "eclipse-border" : sp.variant !== "normal" ? "var-border" : "";
    return `
      <div class="item-tile ${borderCls}" data-specimen-uid="${sp.uid}">
        <span class="tile-rank rank-${sp.rank}">${sp.rank}</span>
        ${sp.locked || isShow ? `<span class="tile-flag" title="${isShow ? "特別展示中" : "保護中"}"></span>` : ""}
        <div class="tile-icon">${renderItemThumbHTML(sp.itemId, { size: 46, variant: sp.variant })}</div>
        <div class="tile-name">${it.name}</div>
        <div class="tile-ct">${sp.carat.toFixed(1)}ct${sp.variant !== "normal" ? `・${D.VARIANT_MAP[sp.variant].name}` : ""}</div>
        <div class="tile-sub">${getSpecimenPrice(sp).toLocaleString()} G</div>
      </div>
    `;
  }).join("");
}

function openMasterpieceDetail(mpId) {
  const mp = D.ITEMS[mpId];
  if (!mp) return;
  const rec = STATE.dex[mpId];
  const found = Boolean(rec);
  const gotVars = rec ? rec.variants : [];
  const allEssUnlocked = mp.ideal.every((eid) => STATE.unlockedEssences.includes(eid));

  const idealNames = mp.ideal.map((eid) => D.ESSENCE_MAP[eid].name).join(" ＋ ");
  const varBadges = D.VARIANTS.filter((v) => v.id !== "normal").map((v) => {
    const has = gotVars.includes(v.id);
    return `<span class="attr-pill ${has ? v.pillCls : ""}" style="${has ? "" : "opacity:0.32;"}">${v.name}</span>`;
  }).join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport"><span class="detail-3d-hint">ドラッグで3D回転</span></div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:6px;">
        <span class="attr-pill">Tier ${mp.tier}</span>
        <span class="attr-pill">${mp.cat}</span>
      </div>
      <div class="res-name">${found ? mp.name : "未発見の傑作"}</div>
      <p class="res-desc">${found ? mp.desc : `謎解きヒント：「${mp.hint}」`}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box"><div class="detail-box-label">最高ランク / 最大サイズ</div><div class="detail-box-val">${found ? `${rec.bestRank} / ${rec.bestCarat.toFixed(1)} ct` : "—"}</div></div>
      <div class="detail-box"><div class="detail-box-label">過去最高査定</div><div class="detail-box-val" style="color:var(--gold-glow);">${found ? `${rec.bestPrice.toLocaleString()} G` : "—"}</div></div>
      <div class="detail-box" style="grid-column:1/-1;">
        <div class="detail-box-label">色違い・変異コレクション (${gotVars.length} / 5)</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${varBadges}</div>
      </div>
      <div class="detail-box" style="grid-column:1/-1;">
        <div class="detail-box-label">${found ? "判明した理想の3滴" : "手がかり"}</div>
        <div class="detail-box-val" style="font-size:12.5px;">${found ? idealNames : mp.hint}</div>
        ${found && allEssUnlocked ? `<button class="btn btn-gold-solid" style="margin-top:8px;width:100%;padding:8px;font-size:12px;" data-set-drops="${mp.ideal.join(",")}">この3滴を調合台にセット</button>` : ""}
      </div>
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => mountDetail3D(document.getElementById("detail-3d-viewport"), mp.id, { unknown: !found }));
}

function openSpecimenDetail(uid) {
  const sp = STATE.inventory.find((x) => x.uid === uid);
  if (!sp) return;
  const it = D.ITEMS[sp.itemId];
  const vInfo = D.VARIANT_MAP[sp.variant] || D.VARIANT_MAP.normal;
  const price = getSpecimenPrice(sp);
  const showIdx = STATE.showcase.indexOf(sp.uid);

  document.getElementById("detail-body").innerHTML = `
    <div class="detail-hero">
      <div class="detail-3d-stage" id="detail-3d-viewport"><span class="detail-3d-hint">ドラッグで3D回転</span></div>
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:6px;">
        <div class="wax-seal rank-${sp.rank}" style="width:38px;height:38px;font-size:19px;">${sp.rank}</div>
        <div class="res-name">${it.name}</div>
      </div>
      <div class="appraisal-tags" style="justify-content:center;margin-bottom:6px;">
        ${vInfo.id !== "normal" ? `<span class="attr-pill ${vInfo.pillCls}">${vInfo.name} (×${vInfo.mult})</span>` : `<span class="attr-pill">通常個体</span>`}
        ${sp.sizeTag ? `<span class="attr-pill ${sp.sizeTag === "規格外" ? "pill-eclipse" : "pill-vec"}">${sp.sizeTag}</span>` : ""}
      </div>
      <p class="res-desc">${vInfo.id !== "normal" ? `${vInfo.desc} ${it.desc}` : it.desc}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box"><div class="detail-box-label">重量 / 純度</div><div class="detail-box-val">${sp.carat.toFixed(1)} ct / ${sp.purity.toFixed(1)}%</div></div>
      <div class="detail-box"><div class="detail-box-label">現在の査定額</div><div class="detail-box-val" style="color:var(--gold-glow);">${price.toLocaleString()} G</div></div>
    </div>
    <div class="detail-btn-row">
      <button class="btn btn-gold-solid" style="padding:9px;font-size:11.5px;" data-sp-show="${sp.uid}">${showIdx >= 0 ? `展示枠${showIdx + 1}から外す` : "特別展示に飾る"}</button>
      <button class="btn btn-dark-gold" style="padding:9px;font-size:11.5px;" data-sp-lock="${sp.uid}">${sp.locked ? "保護ロック解除" : "保護ロック"}</button>
      <button class="btn btn-danger-outline" style="grid-column:1/-1;padding:9px;font-size:11.5px;" data-sp-sell="${sp.uid}" ${sp.locked ? "disabled" : ""}>王宮蒐集家へ売却 (+${price.toLocaleString()} G)</button>
    </div>
  `;
  openModal("detail-modal");
  requestAnimationFrame(() => mountDetail3D(document.getElementById("detail-3d-viewport"), sp.itemId, { variant: sp.variant, scale3D: sp.scale3D }));
}

function handleBulkSell() {
  const targets = STATE.inventory.filter((sp) => !sp.locked && !STATE.showcase.includes(sp.uid));
  if (targets.length === 0) return toast("売却可能な保護外・未展示の標本がありません");
  const total = targets.reduce((sum, sp) => sum + getSpecimenPrice(sp), 0);
  if (!confirm(`ロック・展示中を除く ${targets.length} 点を一括売却しますか？（合計 +${total.toLocaleString()} G）`)) return;
  const ids = new Set(targets.map((x) => x.uid));
  STATE.inventory = STATE.inventory.filter((x) => !ids.has(x.uid));
  STATE.gold += total; STATE.stats.totalEarned += total;
  AudioFX.coin(); saveState(); renderHeader(); renderGrimoireTab();
  toast(`${targets.length}点を一括売却 (+${total.toLocaleString()} G)`);
}

// =========================================================
// 8. TAB 3: 工房強化（原液解放＆機材アップグレード）
// =========================================================
function renderWorkshopTab() {
  document.getElementById("unlock-essence-list").innerHTML = D.ESSENCES.map((ess) => {
    const owned = STATE.unlockedEssences.includes(ess.id);
    return `
      <div class="market-card ${owned ? "owned" : ""}">
        <div class="market-icon">
          <span class="essence-gem" style="--ec1:${ess.c1};--ec2:${ess.c2};width:30px;height:30px;"></span>
        </div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${ess.name}</span>
            <span class="attr-pill">1滴 ${ess.cost}G</span>
          </div>
          <div class="market-desc">${ess.full} — ${ess.desc}</div>
        </div>
        <button class="buy-btn" data-unlock-ess="${ess.id}" ${owned || STATE.gold < ess.unlockCost ? "disabled" : ""}>
          ${owned ? "解放済" : `${ess.unlockCost.toLocaleString()} G`}
        </button>
      </div>
    `;
  }).join("");

  document.getElementById("upgrade-list").innerHTML = D.UPGRADES.map((u) => {
    const lv = STATE.upgrades[u.id] || 0;
    const isMax = lv + 1 >= u.maxLv;
    const cost = isMax ? 0 : u.costs[lv + 1];
    return `
      <div class="market-card">
        <div class="market-icon" style="font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--gold-glow);">Lv.${lv + 1}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${u.name}</span>
            <span class="attr-pill">${u.titles[lv]}</span>
          </div>
          <div class="market-desc">${u.desc}</div>
          ${!isMax ? `<div class="market-next">次段階：${u.titles[lv + 1]}</div>` : ""}
        </div>
        <button class="buy-btn" data-buy-upg="${u.id}" ${isMax || STATE.gold < cost ? "disabled" : ""}>
          ${isMax ? "MAX" : `${cost.toLocaleString()} G`}
        </button>
      </div>
    `;
  }).join("");
}

function unlockEssence(essId) {
  const ess = D.ESSENCE_MAP[essId];
  if (!ess || STATE.unlockedEssences.includes(essId)) return;
  if (STATE.gold < ess.unlockCost) return toast("金貨が足りません");
  STATE.gold -= ess.unlockCost;
  STATE.unlockedEssences.push(essId);
  AudioFX.reveal("S", "gilded", 2);
  FX.burst(window.innerWidth / 2, window.innerHeight * 0.35, ess.c1, 44);
  saveState(); renderHeader(); renderWorkshopTab();
  showCutin("新原液・解放", `${ess.name}（${ess.full}）`);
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
  AudioFX.reveal("A", "normal", 2);
  saveState(); renderHeader(); renderWorkshopTab();
  toast(`強化完了：「${u.titles[lv + 1]}」`);
}

// =========================================================
// 9. タブ切替・設定・イベント登録
// =========================================================
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === `tab-${tabName}`));
  document.querySelectorAll(".nav-btn").forEach((el) => el.classList.toggle("active", el.dataset.tab === tabName));
  if (tabName === "atelier") { stage3D.resize(); renderAtelier(); }
  if (tabName === "grimoire") renderGrimoireTab();
  if (tabName === "workshop") renderWorkshopTab();
}

function openSettings() {
  document.getElementById("settings-stats").innerHTML = `
    九大傑作コンプリート：<strong>${Object.keys(STATE.dex).length} / 9</strong><br>
    レア変異コレクション：<strong>${getTotalFoundVariants()} / 45</strong><br>
    割った黒曜スラグ総数：${STATE.stats.totalCracked} 個<br>
    Sランク排出：${STATE.stats.totalS} 回 ／ 変異発現：${STATE.stats.totalVariants} 回<br>
    上位飛び級奇跡：${STATE.stats.totalLeaps || 0} 回<br>
    累計獲得金貨：${STATE.stats.totalEarned.toLocaleString()} G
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

  // 黒曜スラグ割り（ステージタップ）
  document.getElementById("alchemy-stage").addEventListener("pointerdown", (e) => {
    if (stagePhase === "slag") handleSlagTap(e.clientX, e.clientY);
  });

  // 3滴スロット（タップで外す）
  for (let i = 0; i < 3; i++) {
    document.getElementById(`drop-slot-${i}`).addEventListener("click", () => {
      if (stagePhase !== "idle" || !selectedDrops[i]) return;
      selectedDrops.splice(i, 1);
      AudioFX.tap();
      renderAtelier();
    });
  }

  // 原液ボトル（タップで1滴追加・未解放なら工房へ誘導）
  document.getElementById("essence-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ess-id]");
    if (!btn || stagePhase !== "idle") return;
    const id = btn.dataset.essId;
    if (!STATE.unlockedEssences.includes(id)) {
      toast("「工房強化」タブで解放すると使えるようになります");
      return;
    }
    if (selectedDrops.length >= 3) {
      toast("3滴満杯です（上のスロットをタップすると外せます）");
      return;
    }
    selectedDrops.push(id);
    AudioFX.drop(selectedDrops.length - 1);
    haptic(8);
    renderAtelier();
  });

  // 調合実行・3連切替・前回・クリア・金欠救済
  document.getElementById("btn-brew").addEventListener("click", startBrew);
  document.getElementById("btn-batch-toggle").addEventListener("click", () => {
    batchMode = batchMode === 1 ? 3 : 1;
    AudioFX.tap();
    renderDropsAndBrewBar();
  });
  document.getElementById("btn-repeat").addEventListener("click", () => {
    if (!STATE.lastDrops || stagePhase !== "idle") return;
    selectedDrops = [...STATE.lastDrops];
    AudioFX.tap();
    renderAtelier();
  });
  document.getElementById("btn-clear").addEventListener("click", () => {
    if (stagePhase !== "idle") return;
    selectedDrops = [];
    AudioFX.tap();
    renderAtelier();
  });
  document.getElementById("btn-rescue").addEventListener("click", () => {
    STATE.gold += 80;
    AudioFX.coin();
    saveState(); renderHeader(); renderDropsAndBrewBar();
    toast("夜露を集めて売りました (+80 G)");
  });

  // 鑑定結果ボタン
  document.getElementById("btn-keep").addEventListener("click", keepCurrentSpecimen);
  document.getElementById("btn-sell-now").addEventListener("click", sellCurrentSpecimen);

  // 図鑑・展示・標本棚
  document.getElementById("grimoire-grid").addEventListener("click", (e) => {
    const tile = e.target.closest("[data-mp-id]");
    if (tile) { AudioFX.tap(); openMasterpieceDetail(tile.dataset.mpId); }
  });
  document.getElementById("tab-grimoire").addEventListener("click", (e) => {
    const spEl = e.target.closest("[data-specimen-uid]");
    if (spEl) { AudioFX.tap(); openSpecimenDetail(spEl.dataset.specimenUid); }
  });
  document.getElementById("cabinet-sort").addEventListener("change", renderGrimoireTab);
  document.getElementById("btn-bulk-sell").addEventListener("click", handleBulkSell);

  // 工房強化
  document.getElementById("tab-workshop").addEventListener("click", (e) => {
    const uEss = e.target.closest("[data-unlock-ess]");
    if (uEss) return unlockEssence(uEss.dataset.unlockEss);
    const uBtn = e.target.closest("[data-buy-upg]");
    if (uBtn) return buyUpgrade(uBtn.dataset.buyUpg);
  });

  // 詳細モーダル内操作
  document.getElementById("detail-body").addEventListener("click", (e) => {
    const setDropsBtn = e.target.closest("[data-set-drops]");
    if (setDropsBtn) {
      if (stagePhase !== "idle") return toast("今の殻割りを終えてからセットしてください");
      selectedDrops = setDropsBtn.dataset.setDrops.split(",");
      closeModal("detail-modal");
      switchTab("atelier");
      AudioFX.tap();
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
      saveState(); renderHeader(); renderGrimoireTab(); openSpecimenDetail(uid);
      return;
    }
    const lockBtn = e.target.closest("[data-sp-lock]");
    if (lockBtn) {
      const sp = STATE.inventory.find((x) => x.uid === lockBtn.dataset.spLock);
      if (sp) { sp.locked = !sp.locked; saveState(); renderGrimoireTab(); openSpecimenDetail(sp.uid); }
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
      STATE.gold += price; STATE.stats.totalEarned += price;
      AudioFX.coin(); saveState(); closeModal("detail-modal"); renderHeader(); renderGrimoireTab();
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
      if (!parsed || !Array.isArray(parsed.unlockedEssences)) throw new Error();
      STATE = parsed; saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
      toast("セーブデータを復元しました");
    } catch { toast("セーブコードが正しくありません"); }
  });
  document.getElementById("btn-reset-save").addEventListener("click", () => {
    if (!confirm("本当に工房の記録をすべて初期化しますか？")) return;
    localStorage.removeItem(SAVE_KEY);
    STATE = createInitialState();
    selectedDrops = []; slagQueue = []; currentSlag = null; currentResult = null; stagePhase = "idle";
    saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
    toast("データを初期化しました");
  });
}

// 起動
bindEvents();
renderHeader();
renderAtelier();
