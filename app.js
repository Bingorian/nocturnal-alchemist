/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v7.1
   Core Engine:
     - 6-Card Draft Alchemy with Modifiers & Reroll
     - Precision Triple Resonance Timing Ring (Strict S-Rank & Tier 2/3)
     - Live 3D Atelier Back Shelf Sync
     - 9 Grand Masterpieces Grimoire + Wunderkammer Synergies
   ========================================================= */

import {
  createStage3D,
  mountDetail3D,
  stopDetail3D,
  renderItemThumbHTML,
  renderEssenceIconHTML,
} from "./renderer.js?v=71";

const D = window.GAME_DATA;
const SAVE_KEY = "nocturnal_alchemist_save_v71";
const REROLL_COST = 25;

// =========================================================
// 1. 状態管理・セーブ＆ロード
// =========================================================
let uidCounter = Date.now();
const nextUid = () => "sp_" + (uidCounter++).toString(36);

function createInitialState() {
  return {
    gold: 240,
    unlockedEssences: ["flora", "mineral", "amber"],
    inventory: [],
    showcase: [null, null, null],
    dex: {}, // { [itemId]: { count, bestRank, bestCarat, bestPrice, variants: [] } }
    upgrades: { luck: 0, variant: 0, carat: 0, cabinet: 0 },
    stats: {
      totalCrafted: 0,
      fullPerfects: 0,
      totalVariants: 0,
      totalS: 0,
      totalEarned: 0,
    },
    feverGauge: 0,
    feverCharges: 0,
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
      upgrades: { luck: 0, variant: 0, carat: 0, cabinet: 0, ...(parsed.upgrades || {}) },
      stats: { totalCrafted: 0, fullPerfects: 0, totalVariants: 0, totalS: 0, totalEarned: 0, ...(parsed.stats || {}) },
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
let currentDraft = D.generateDraftPool(STATE.unlockedEssences, STATE.upgrades.luck || 0);
let selectedDraftUids = [];
let activeTab = "atelier";
let stagePhase = "idle"; // idle | timing | revealing | ready
let currentResult = null;

// 三重共鳴タイミング状態
const TIMING = {
  active: false,
  step: 0,         // 0, 1, 2
  progress: 0,     // 0.0 -> 1.0 (r = 94 -> 16)
  targetP: (94 - 54) / 78, // r=54 の真芯位置 (約 0.5128)
  grades: [],      // ["perfect" | "great" | "good" | "miss"]
  pickedDrafts: [],
  usedFever: false,
  starModCount: 0,
  lockedUntil: 0,
  lastTime: 0,
};

const stage3D = createStage3D(document.getElementById("stage-3d-canvas"));

// =========================================================
// 2. 特別展示シナジー＆奥棚3Dシンクロ
// =========================================================
function getShowcaseSynergies() {
  const displayed = STATE.showcase
    .map((uid) => (uid ? STATE.inventory.find((x) => x.uid === uid) : null))
    .filter(Boolean);

  const fx = { priceMult: 1.0, sRateBonus: 0, variantMultBonus: 0, activeList: [] };
  if (displayed.length === 0) return fx;

  const sCount = displayed.filter((s) => s.rank === "S").length;
  const varCount = displayed.filter((s) => s.variant && s.variant !== "normal").length;
  const bigCount = displayed.filter((s) => s.sizeTag === "特大" || s.sizeTag === "規格外").length;
  const t3Count = displayed.filter((s) => D.ITEMS[s.itemId]?.tier === 3).length;
  const uniqueIds = new Set(displayed.map((s) => s.itemId));

  if (t3Count >= 1) {
    fx.priceMult += 0.25; fx.variantMultBonus += 0.35;
    fx.activeList.push({ name: "大業の威光", eff: "査定+25%・変異率UP" });
  }
  if (sCount >= 1) {
    fx.sRateBonus += sCount * 0.04;
    fx.activeList.push({ name: `至高の共鳴 ×${sCount}`, eff: `Sランク率 +${sCount * 4}%` });
  }
  if (varCount >= 2) {
    const b = varCount === 3 ? 0.85 : 0.35;
    fx.variantMultBonus += b;
    fx.activeList.push({ name: varCount === 3 ? "万華鏡の奇跡" : "異彩の共鳴", eff: `変異率 ×${(1 + b).toFixed(2)}` });
  }
  if (bigCount >= 1) {
    fx.priceMult += bigCount * 0.15;
    fx.activeList.push({ name: "巨晶の迫力", eff: `査定額 +${bigCount * 15}%` });
  }
  if (displayed.length === 3 && uniqueIds.size === 1) {
    fx.priceMult += 0.4;
    fx.activeList.push({ name: "極致コレクション", eff: "同種3体展示：査定 +40%" });
  } else if (displayed.length === 3 && uniqueIds.size === 3) {
    fx.priceMult += 0.2; fx.sRateBonus += 0.03;
    fx.activeList.push({ name: "驚異の陳列室", eff: "異種3体展示：査定+20%・S率+3%" });
  }
  return fx;
}

// 工房奥の棚に飾る標本を同期（特別展示優先、空枠は手持ち査定上位で補完）
function syncAtelierShelf() {
  const shelfList = [null, null, null];
  const used = new Set();

  STATE.showcase.forEach((uid, idx) => {
    const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
    if (sp) { shelfList[idx] = sp; used.add(sp.uid); }
  });

  const fallback = [...STATE.inventory]
    .filter((sp) => !used.has(sp.uid))
    .sort((a, b) => getSpecimenPrice(b) - getSpecimenPrice(a));

  for (let i = 0; i < 3; i++) {
    if (!shelfList[i] && fallback.length > 0) shelfList[i] = fallback.shift();
  }

  stage3D.setShelfSpecimens(shelfList);
  const count = shelfList.filter(Boolean).length;
  const badge = document.getElementById("shelf-badge");
  if (count > 0 && stagePhase === "idle") {
    badge.textContent = `奥棚に標本 ${count} 点展示中`;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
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
    ritualStart: () => { tone(164.8, 0.34, "triangle", 0.075, 0, 246.9); tone(493.88, 0.24, "sine", 0.045, 0.06, 739.99); },
    timingHit: (grade, stepIdx) => {
      const base = [523.25, 659.25, 783.99][Math.min(2, stepIdx)];
      if (grade === "perfect") {
        tone(base * 2, 0.34, "triangle", 0.075, 0);
        tone(base * 3, 0.28, "sine", 0.045, 0.03);
      } else if (grade === "great") {
        tone(base * 1.5, 0.24, "triangle", 0.065, 0);
      } else if (grade === "good") {
        tone(base, 0.18, "sine", 0.05, 0);
      } else {
        tone(190, 0.22, "sawtooth", 0.055, 0, 110);
      }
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
      } else if (rank === "S" || rareVar || tier === 3) {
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
    burst(r.left + r.width / 2, r.top + r.height * 0.48, color, count);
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
// 4. ヘルパー（価格・図鑑・演出）
// =========================================================
const isFeverActive = () => (STATE.feverCharges || 0) > 0;
const getCabinetCap = () => D.UPGRADES.find((u) => u.id === "cabinet").caps[STATE.upgrades.cabinet] || 30;

function getPickedDraftObjects() {
  return selectedDraftUids.map((uid) => currentDraft.find((d) => d.uid === uid)).filter(Boolean);
}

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
  let isNewItem = false, isNewVariant = false;

  if (!prev) {
    isNewItem = true;
    const vars = sp.variant && sp.variant !== "normal" ? [sp.variant] : [];
    if (vars.length) isNewVariant = true;
    STATE.dex[sp.itemId] = { count: 1, bestRank: sp.rank, bestCarat: sp.carat, bestPrice: price, variants: vars };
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
    showCutin("残り5回の錬成を祝福", "紅月の夜");
    toast("紅月の夜（残5回）：真芯幅拡大・変異＆S率UP・査定1.5倍！");
  }
}

const openModal = (id) => document.getElementById(id).classList.remove("hidden");
const closeModal = (id) => {
  document.getElementById(id).classList.add("hidden");
  if (id === "detail-modal") stopDetail3D();
};

// =========================================================
// 5. ヘッダー＆TAB 1（6本ドラフト・奥棚同期・三重共鳴）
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

function renderDraftGrid() {
  const pickedSet = new Set(selectedDraftUids);
  document.getElementById("draft-grid").innerHTML = currentDraft.map((d) => {
    const ess = D.ESSENCE_MAP[d.essId];
    const mod = D.MOD_MAP[d.modId] || D.MOD_MAP.none;
    const hasMod = mod.id !== "none";
    const isPicked = pickedSet.has(d.uid);
    return `
      <button class="draft-card ${hasMod ? "has-mod" : ""} ${isPicked ? "picked" : ""}" data-draft-uid="${d.uid}" ${isPicked ? "disabled" : ""}>
        ${renderEssenceIconHTML(ess.id, 40)}
        <div class="draft-info">
          <div class="draft-name">${ess.name}</div>
          <span class="draft-mod ${hasMod ? "" : "none"}">${hasMod ? `✦${mod.name}` : "標準"}</span>
          <div class="draft-cost">${ess.cost} G</div>
        </div>
      </button>
    `;
  }).join("");
}

function renderDropsAndBrewBar() {
  const picked = getPickedDraftObjects();
  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById(`drop-slot-${i}`);
    const inner = document.getElementById(`drop-inner-${i}`);
    const d = picked[i];
    if (!d) {
      slot.classList.remove("filled");
      slot.style.removeProperty("--drop-col");
      inner.innerHTML = `<span class="drop-placeholder">選択</span>`;
    } else {
      const ess = D.ESSENCE_MAP[d.essId];
      const mod = D.MOD_MAP[d.modId];
      slot.classList.add("filled");
      slot.style.setProperty("--drop-col", ess.c1);
      inner.innerHTML = `
        ${renderEssenceIconHTML(ess.id, 34)}
        <div class="drop-meta">
          <div class="drop-name">${ess.name}</div>
          ${mod && mod.id !== "none" ? `<div class="drop-mod-mini">✦${mod.name}</div>` : ""}
        </div>
      `;
    }
  }

  // 発動中の特性まとめバー
  const modsBar = document.getElementById("active-mods-bar");
  const activeMods = picked.map((d) => D.MOD_MAP[d.modId]).filter((m) => m && m.id !== "none");
  if (activeMods.length > 0) {
    modsBar.classList.remove("hidden");
    modsBar.innerHTML = activeMods.map((m) => `<span class="attr-pill pill-gold">✦${m.name}：${m.desc}</span>`).join("");
  } else {
    modsBar.classList.add("hidden");
  }

  const totalCost = picked.length === 3 ? D.getDropsCost(picked) : 0;
  const canBrew = picked.length === 3 && STATE.gold >= totalCost;
  document.getElementById("btn-brew").disabled = !canBrew;
  document.getElementById("btn-brew-cost").textContent = picked.length === 3 ? `(${totalCost.toLocaleString()}G)` : "";
  document.getElementById("btn-reroll-draft").disabled = STATE.gold < REROLL_COST;

  // 現在のドラフト最安3本の合計が買えない場合のみ救済表示
  const sortedCosts = currentDraft.map((d) => D.ESSENCE_MAP[d.essId]?.cost || 10).sort((a, b) => a - b);
  const minBrewCost = (sortedCosts[0] || 10) + (sortedCosts[1] || 10) + (sortedCosts[2] || 10);
  document.getElementById("rescue-bar").classList.toggle("hidden", STATE.gold >= minBrewCost);
}

function renderAtelier() {
  const stage = document.getElementById("alchemy-stage");
  const phaseBadge = document.getElementById("stage-phase-badge");
  const whisper = document.getElementById("stage-whisper");
  const dragHint = document.getElementById("stage-drag-hint");
  const timingHud = document.getElementById("timing-hud");
  const appraisal = document.getElementById("appraisal-card");
  const controls = document.getElementById("synthesis-controls");

  stage.classList.remove("state-idle", "state-timing", "state-miracle");

  if (stagePhase === "idle") {
    const picked = getPickedDraftObjects();
    stage.classList.add("state-idle");
    phaseBadge.textContent = isFeverActive() ? `紅月 残${STATE.feverCharges}` : "工房待機";
    const hint = D.analyzeBlendHint(picked, STATE.unlockedEssences, STATE.dex);
    whisper.textContent = hint.whisper;
    whisper.classList.toggle("spark", hint.spark);
    dragHint.classList.add("hidden");
    timingHud.classList.add("hidden");
    appraisal.classList.add("hidden");
    controls.classList.remove("hidden");

    stage3D.clearSpecimen();
    stage3D.setDrops(picked.map((d) => d.essId));
    syncAtelierShelf();
    renderDropsAndBrewBar();
    renderDraftGrid();
  } else if (stagePhase === "timing") {
    stage.classList.add("state-timing");
    phaseBadge.textContent = `三重共鳴 ${TIMING.step + 1}/3`;
    whisper.textContent = "S・高Tierには真芯(PERFECT)が必要";
    whisper.classList.add("spark");
    dragHint.classList.add("hidden");
    document.getElementById("shelf-badge").classList.add("hidden");
    timingHud.classList.remove("hidden");
    appraisal.classList.add("hidden");
    controls.classList.add("hidden");
    updateTimingStepUI();
  } else if (stagePhase === "revealing") {
    timingHud.classList.add("hidden");
    controls.classList.add("hidden");
    appraisal.classList.add("hidden");
    document.getElementById("shelf-badge").classList.add("hidden");
  } else if (stagePhase === "ready" && currentResult) {
    const sp = currentResult.specimen;
    const vInfo = D.VARIANT_MAP[sp.variant] || D.VARIANT_MAP.normal;
    if (sp.rank === "S" || sp.variant !== "normal" || sp.sizeTag === "規格外") stage.classList.add("state-miracle");

    phaseBadge.textContent = "鑑定完了";
    whisper.textContent = vInfo.id !== "normal" ? `${vInfo.name} 発現！` : `共鳴スコア ${currentResult.timingScore} / 9`;
    whisper.classList.toggle("spark", sp.rank === "S" || vInfo.id !== "normal");
    dragHint.classList.remove("hidden");
    document.getElementById("shelf-badge").classList.add("hidden");
    timingHud.classList.add("hidden");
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
  document.getElementById("res-tier-pill").textContent = `Tier ${item.tier}`;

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
  document.getElementById("res-meta-line").textContent = `${sp.carat.toFixed(1)} ct ・ 共鳴 ${res.timingScore}/9`;

  const downEl = document.getElementById("res-downgrade-note");
  if (res.downgradeNote) {
    downEl.textContent = res.downgradeNote;
    downEl.classList.remove("hidden");
  } else downEl.classList.add("hidden");

  const hintEl = document.getElementById("res-hint-whisper");
  if (res.hintWhisper) {
    hintEl.textContent = res.hintWhisper;
    hintEl.classList.remove("hidden");
  } else hintEl.classList.add("hidden");

  document.getElementById("res-desc").textContent = vInfo.id !== "normal" ? `${vInfo.desc} ${item.desc}` : item.desc;
  document.getElementById("btn-sell-now").textContent = `即売却 (+${price.toLocaleString()}G)`;
}

// =========================================================
// 6. 錬金術・三重共鳴タイミング目押しループ
// =========================================================
function updateTimingStepUI() {
  const cfg = D.getTimingConfig(TIMING.step, TIMING.starModCount, TIMING.usedFever);
  document.getElementById("timing-step-label").textContent = cfg.name;
  // 真芯バンドの太さを現在の許容幅に正確同期（1.0進行 = 半径78px）
  const bandWidth = Math.max(4, cfg.perfectWin * 78 * 2);
  document.getElementById("tr-perfect-band").setAttribute("stroke-width", bandWidth.toFixed(1));

  const marks = document.querySelectorAll("#timing-marks .tmark");
  marks.forEach((m, i) => {
    m.className = "tmark" + (TIMING.grades[i] ? ` ${TIMING.grades[i]}` : "");
  });
}

function showJudgePop(grade) {
  const el = document.getElementById("timing-judge-pop");
  const styles = {
    perfect: { text: "PERFECT", color: "#fae4a6" },
    great:   { text: "GREAT",   color: "#7dd8ff" },
    good:    { text: "GOOD",    color: "#75e8b8" },
    miss:    { text: "MISS",    color: "#ff6b8b" },
  };
  const st = styles[grade] || styles.good;
  el.textContent = st.text;
  el.style.color = st.color;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}

function startRitual() {
  if (stagePhase !== "idle") return;
  const picked = getPickedDraftObjects();
  if (picked.length !== 3) return;
  const cost = D.getDropsCost(picked);
  if (STATE.gold < cost) return toast("金貨が足りません");

  STATE.gold -= cost;
  const useFever = isFeverActive();
  if (useFever) STATE.feverCharges = Math.max(0, STATE.feverCharges - 1);

  TIMING.active = true;
  TIMING.step = 0;
  TIMING.progress = 0;
  TIMING.grades = [];
  TIMING.pickedDrafts = picked;
  TIMING.usedFever = useFever;
  TIMING.starModCount = picked.filter((d) => d.modId === "star").length;
  TIMING.lockedUntil = performance.now() + 140;
  TIMING.lastTime = performance.now();

  stagePhase = "timing";
  stage3D.setTimingMode(true, 0);
  AudioFX.ritualStart();
  haptic(16);
  saveState();
  renderHeader();
  renderAtelier();
}

function timingLoop(now) {
  const dt = Math.min(0.05, (now - (TIMING.lastTime || now)) / 1000);
  TIMING.lastTime = now;

  if (TIMING.active && stagePhase === "timing") {
    const cfg = D.getTimingConfig(TIMING.step, TIMING.starModCount, TIMING.usedFever);
    TIMING.progress += cfg.speed * dt;
    // 収束波は何度でもやり直して待てる（急かしなし）
    if (TIMING.progress >= 1.0) TIMING.progress -= 1.0;

    const r = 94 - TIMING.progress * 78;
    const mv = document.getElementById("tr-moving");
    mv.setAttribute("r", r.toFixed(1));
    const diff = Math.abs(TIMING.progress - TIMING.targetP);
    mv.classList.toggle("in-perfect", diff <= cfg.perfectWin);
  }
  requestAnimationFrame(timingLoop);
}
requestAnimationFrame(timingLoop);

function handleTimingTap(clientX, clientY) {
  if (!TIMING.active || stagePhase !== "timing") return;
  if (performance.now() < TIMING.lockedUntil) return;

  const cfg = D.getTimingConfig(TIMING.step, TIMING.starModCount, TIMING.usedFever);
  const diff = Math.abs(TIMING.progress - TIMING.targetP);

  let grade = "miss";
  if (diff <= cfg.perfectWin) grade = "perfect";
  else if (diff <= cfg.greatWin) grade = "great";
  else if (diff <= cfg.greatWin * 1.85) grade = "good";

  TIMING.grades.push(grade);
  showJudgePop(grade);
  AudioFX.timingHit(grade, TIMING.step);
  haptic(grade === "perfect" ? [18, 22, 24] : 14);
  stage3D.pulseTimingHit(grade, TIMING.step);

  const stageEl = document.getElementById("alchemy-stage");
  stageEl.classList.remove("shake"); void stageEl.offsetWidth; stageEl.classList.add("shake");

  const fxCols = { perfect: "#fae4a6", great: "#7dd8ff", good: "#75e8b8", miss: "#ff6b8b" };
  if (clientX && clientY) FX.burst(clientX, clientY, fxCols[grade], grade === "perfect" ? 26 : 12);

  if (TIMING.step < 2) {
    TIMING.step += 1;
    TIMING.progress = 0; // 次の収束波を外周からスタート
    TIMING.lockedUntil = performance.now() + 180;
    stage3D.setTimingMode(true, TIMING.step);
    document.getElementById("stage-phase-badge").textContent = `三重共鳴 ${TIMING.step + 1}/3`;
    updateTimingStepUI();
  } else {
    // 3回完了 → 最終錬成評価へ
    TIMING.active = false;
    updateTimingStepUI();
    setTimeout(() => concludeRitual(), 360);
  }
}

function concludeRitual() {
  const syn = getShowcaseSynergies();
  const outcome = D.resolveAlchemyOutcome(TIMING.pickedDrafts, TIMING.grades, {
    upgrades: STATE.upgrades,
    synergy: syn,
    isFever: TIMING.usedFever,
  });

  const sp = {
    uid: nextUid(),
    itemId: outcome.itemId,
    rank: outcome.rank,
    purity: outcome.purity,
    variant: outcome.variant,
    carat: outcome.carat,
    sizeTag: outcome.sizeTag,
    scale3D: outcome.scale3D,
    caratMult: outcome.caratMult,
    locked: false,
    createdAt: Date.now(),
  };

  const { isNewItem, isNewVariant } = recordDex(sp);
  const item = D.ITEMS[sp.itemId];
  const drops = TIMING.pickedDrafts.map((d) => d.essId);
  const hintWhisper = D.getPostCrackHint(drops, sp.itemId, STATE.unlockedEssences, STATE.dex);

  STATE.stats.totalCrafted += 1;
  if (outcome.timingScore === 9) STATE.stats.fullPerfects = (STATE.stats.fullPerfects || 0) + 1;
  if (sp.variant !== "normal") STATE.stats.totalVariants += 1;
  if (sp.rank === "S") STATE.stats.totalS += 1;
  if (!TIMING.usedFever) {
    addFeverGauge(16 + (outcome.timingScore === 9 ? 14 : 0) + (sp.variant !== "normal" ? 10 : 0));
  }
  saveState();

  currentResult = {
    specimen: sp,
    isNewItem,
    isNewVariant,
    hintWhisper,
    timingScore: outcome.timingScore,
    downgradeNote: outcome.downgradeNote,
  };

  const isSuperRare = sp.variant === "aurora" || sp.variant === "eclipse" || sp.sizeTag === "規格外" || sp.rank === "S" || item.tier === 3;

  if (isSuperRare) {
    stagePhase = "revealing";
    renderAtelier();
    const bLabel = item.tier === 3 ? "大業結晶化" : sp.variant === "aurora" ? "極光プリズム" : sp.variant === "eclipse" ? "漆黒エクリプス" : "至高の結晶";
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
  FX.stageBurst(sp.variant === "eclipse" ? "#ff4d6d" : (item.glow || "#fae4a6"), sp.rank === "S" || sp.variant !== "normal" ? 66 : 36);

  if (currentResult.isNewItem) {
    showCutin(`九大傑作・初発見 (${Object.keys(STATE.dex).length}/9)`, item.name);
  } else if (currentResult.isNewVariant) {
    showCutin("新変異フォーム記録", `${D.VARIANT_MAP[sp.variant].name}・${item.name}`);
  }

  renderHeader();
  renderAtelier();
}

function resetToNextDraft() {
  currentResult = null;
  selectedDraftUids = [];
  currentDraft = D.generateDraftPool(STATE.unlockedEssences, STATE.upgrades.luck || 0);
  stagePhase = "idle";
  renderHeader();
  renderAtelier();
}

function keepCurrentSpecimen() {
  if (stagePhase !== "ready" || !currentResult) return;
  if (STATE.inventory.length >= getCabinetCap()) {
    return toast("標本棚が満杯です！即売却するか工房強化で増築してください");
  }
  STATE.inventory.unshift(currentResult.specimen);
  AudioFX.tap();
  saveState();
  toast("標本棚へ収めました（工房の奥棚にも反映されます）");
  resetToNextDraft();
}

function sellCurrentSpecimen() {
  if (stagePhase !== "ready" || !currentResult) return;
  const price = getSpecimenPrice(currentResult.specimen);
  STATE.gold += price;
  STATE.stats.totalEarned += price;
  AudioFX.coin();
  saveState();
  toast(`+${price.toLocaleString()} G 獲得！`);
  resetToNextDraft();
}

// =========================================================
// 7. TAB 2: 図鑑（3×3 九大傑作）＆ 特別展示＆標本棚
// =========================================================
function renderGrimoireTab() {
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
    : `<div class="synergy-empty">下の標本棚から飾ると、工房の奥棚に3D表示されシナジーが発動します</div>`;

  const varOrder = ["gilded", "twin", "nebula", "eclipse", "aurora"];
  document.getElementById("grimoire-grid").innerHTML = D.MASTERPIECES.map((mp) => {
    const rec = STATE.dex[mp.id];
    const found = Boolean(rec);
    const gotVars = rec ? rec.variants : [];
    const dotsHtml = varOrder.map((vid) => `<span class="mp-dot ${gotVars.includes(vid) ? `got-${vid}` : ""}"></span>`).join("");

    return `
      <div class="masterpiece-tile ${found ? "" : "unknown"} ${gotVars.length === 5 ? "complete-var" : ""}" data-mp-id="${mp.id}">
        ${found ? `<span class="tile-rank rank-${rec.bestRank}">${rec.bestRank}</span>` : ""}
        <div class="tile-icon">${renderItemThumbHTML(mp.id, { size: 50, unknown: !found })}</div>
        <div class="tile-name">${found ? mp.name : `？？？`}</div>
        <div class="tile-ct">${found ? `最大 ${rec.bestCarat.toFixed(1)}ct` : `Tier ${mp.tier}・${mp.cat}`}</div>
        <div class="mp-dots">${dotsHtml}</div>
      </div>
    `;
  }).join("");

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
    grid.innerHTML = `<div class="empty-state">まだ収蔵標本がありません。錬成した結晶を収めると工房の奥棚に飾られます。</div>`;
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
      <p class="res-desc">${found ? mp.desc : `手がかり：「${mp.hint}」`}</p>
    </div>
    <div class="detail-info-grid">
      <div class="detail-box"><div class="detail-box-label">最高ランク / 最大サイズ</div><div class="detail-box-val">${found ? `${rec.bestRank} / ${rec.bestCarat.toFixed(1)} ct` : "—"}</div></div>
      <div class="detail-box"><div class="detail-box-label">過去最高査定</div><div class="detail-box-val" style="color:var(--gold-glow);">${found ? `${rec.bestPrice.toLocaleString()} G` : "—"}</div></div>
      <div class="detail-box" style="grid-column:1/-1;">
        <div class="detail-box-label">レア変異コレクション (${gotVars.length} / 5)</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${varBadges}</div>
      </div>
      <div class="detail-box" style="grid-column:1/-1;">
        <div class="detail-box-label">${found ? "判明した厳密配合" : "結晶化の手がかり"}</div>
        <div class="detail-box-val" style="font-size:12.5px;">${found ? idealNames : mp.hint}</div>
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
      <button class="btn btn-gold-solid" style="padding:9px;font-size:11.5px;" data-sp-show="${sp.uid}">${showIdx >= 0 ? `展示枠${showIdx + 1}から外す` : "特別展示（奥棚）に飾る"}</button>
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
  AudioFX.coin(); saveState(); renderHeader(); renderGrimoireTab(); syncAtelierShelf();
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
        <div class="market-icon">${renderEssenceIconHTML(ess.id, 42)}</div>
        <div class="market-info">
          <div class="market-title-row">
            <span class="market-name">${ess.name}</span>
            <span class="attr-pill">1本 ${ess.cost}G</span>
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

  // 新原液を即試せるよう、未選択状態ならドラフトに1本保証入荷
  if (stagePhase === "idle" && selectedDraftUids.length === 0) {
    currentDraft = D.generateDraftPool(STATE.unlockedEssences, STATE.upgrades.luck || 0);
    currentDraft[0].essId = essId;
  }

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
    総錬成回数：${STATE.stats.totalCrafted} 回（全PERFECT ${STATE.stats.fullPerfects || 0} 回）<br>
    Sランク排出：${STATE.stats.totalS} 回 ／ 変異発現：${STATE.stats.totalVariants} 回<br>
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

  // 三重共鳴タイミングタップ（ステージ全面で反応）
  document.getElementById("alchemy-stage").addEventListener("pointerdown", (e) => {
    if (stagePhase === "timing") handleTimingTap(e.clientX, e.clientY);
  });

  // 3スロット（タップで外す）
  for (let i = 0; i < 3; i++) {
    document.getElementById(`drop-slot-${i}`).addEventListener("click", () => {
      if (stagePhase !== "idle" || !selectedDraftUids[i]) return;
      selectedDraftUids.splice(i, 1);
      AudioFX.tap();
      renderAtelier();
    });
  }

  // 6本ドラフトカード（タップで選択）
  document.getElementById("draft-grid").addEventListener("click", (e) => {
    const card = e.target.closest("[data-draft-uid]");
    if (!card || card.disabled || stagePhase !== "idle") return;
    if (selectedDraftUids.length >= 3) return toast("3本選択済みです（上の枠をタップで外せます）");
    const uid = card.dataset.draftUid;
    if (selectedDraftUids.includes(uid)) return;
    selectedDraftUids.push(uid);
    AudioFX.drop(selectedDraftUids.length - 1);
    haptic(8);
    renderAtelier();
  });

  // 錬成陣起動・仕入れ直し・解除・金欠救済
  document.getElementById("btn-brew").addEventListener("click", startRitual);
  document.getElementById("btn-reroll-draft").addEventListener("click", () => {
    if (stagePhase !== "idle") return;
    if (STATE.gold < REROLL_COST) return toast("金貨が足りません");
    STATE.gold -= REROLL_COST;
    selectedDraftUids = [];
    currentDraft = D.generateDraftPool(STATE.unlockedEssences, STATE.upgrades.luck || 0);
    AudioFX.coin();
    saveState(); renderHeader(); renderAtelier();
    toast("今夜の入荷を仕入れ直しました");
  });
  document.getElementById("btn-clear").addEventListener("click", () => {
    if (stagePhase !== "idle") return;
    selectedDraftUids = [];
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
    const showBtn = e.target.closest("[data-sp-show]");
    if (showBtn) {
      const uid = showBtn.dataset.spShow;
      const idx = STATE.showcase.indexOf(uid);
      if (idx >= 0) STATE.showcase[idx] = null;
      else {
        const emptyIdx = STATE.showcase.indexOf(null);
        STATE.showcase[emptyIdx >= 0 ? emptyIdx : 0] = uid;
      }
      saveState(); renderHeader(); renderGrimoireTab(); syncAtelierShelf(); openSpecimenDetail(uid);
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
      AudioFX.coin(); saveState(); closeModal("detail-modal"); renderHeader(); renderGrimoireTab(); syncAtelierShelf();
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
      STATE = parsed;
      currentDraft = D.generateDraftPool(STATE.unlockedEssences, STATE.upgrades.luck || 0);
      selectedDraftUids = []; stagePhase = "idle"; currentResult = null;
      saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
      toast("セーブデータを復元しました");
    } catch { toast("セーブコードが正しくありません"); }
  });
  document.getElementById("btn-reset-save").addEventListener("click", () => {
    if (!confirm("本当に工房の記録をすべて初期化しますか？")) return;
    localStorage.removeItem(SAVE_KEY);
    STATE = createInitialState();
    currentDraft = D.generateDraftPool(STATE.unlockedEssences, 0);
    selectedDraftUids = []; TIMING.active = false; currentResult = null; stagePhase = "idle";
    saveState(); closeModal("settings-modal"); renderHeader(); switchTab("atelier");
    toast("データを初期化しました");
  });
}

// 起動
bindEvents();
renderHeader();
renderAtelier();
