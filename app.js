/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST
   Core Engine: FX Canvas, SVG Specimen Generator, Web Audio,
                Parallel Distillation, Sublimation, Market, Grimoire & Cabinet
   ========================================================= */

(() => {
  "use strict";

  const D = window.GAME_DATA;
  const SAVE_KEY = "nocturnal_alchemist_save_v1";

  // =========================================================
  // 1. 状態管理・セーブ＆ロード
  // =========================================================
  let uidCounter = Date.now();
  const nextUid = () => "sp_" + (uidCounter++).toString(36);

  function createInitialState() {
    const starter = [
      makeSpecimen("lavender", "C"),
      makeSpecimen("lavender", "B"),
      makeSpecimen("rose", "C"),
      makeSpecimen("rose", "B"),
      makeSpecimen("beeswax", "C"),
      makeSpecimen("beeswax", "C"),
      makeSpecimen("quartz", "C"),
      makeSpecimen("quartz", "B"),
    ];
    const dex = {};
    starter.forEach((sp) => recordDexObject(dex, sp));

    return {
      gold: 180,
      inventory: starter,
      showcase: [null, null, null],
      dex,
      upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0 },
      stats: {
        totalCrafted: 0,
        totalSublimated: 0,
        totalMiracles: 0,
        totalVariants: 0,
        totalEarned: 0,
      },
      lastPair: null,
      soundOn: true,
      highestAtelierRank: 1,
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.inventory)) return createInitialState();
      return {
        ...createInitialState(),
        ...parsed,
        upgrades: { burner: 0, coil: 0, speed: 0, flasks: 0, cabinet: 0, ...(parsed.upgrades || {}) },
        stats: { totalCrafted: 0, totalSublimated: 0, totalMiracles: 0, totalVariants: 0, totalEarned: 0, ...(parsed.stats || {}) },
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

  // 並列フラスコのランタイム状態（最大3枠）
  const FLASKS = [0, 1, 2].map((id) => ({
    id,
    status: "idle", // idle | brewing | ready
    slots: [null, null],
    startTime: 0,
    duration: 2800,
    result: null,
    flameTier: "amber",
    reversalPlayed: false,
    timers: [],
  }));

  let activeFlaskIdx = 0;
  let activeTab = "atelier";
  let activeMarketTab = "materials";
  let activeDexFilter = "all";
  let pickerSlotIdx = 0;
  let pickerFilter = "all";
  let forageCooldownUntil = 0;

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
        tone(140, 0.32, "triangle", 0.08, 0, 220);
        tone(440, 0.24, "sine", 0.04, 0.08, 660);
      },
      soot: () => {
        tone(110, 0.45, "sawtooth", 0.045, 0, 58);
      },
      crack: () => {
        tone(1850, 0.12, "sawtooth", 0.07, 0, 620);
        tone(2400, 0.14, "triangle", 0.06, 0.06, 980);
      },
      fail: () => {
        tone(280, 0.22, "sawtooth", 0.06, 0, 110);
        tone(180, 0.35, "triangle", 0.05, 0.1, 75);
      },
      reveal: (rank, isVariant, isGoal) => {
        if (isGoal) {
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            tone(f, 0.75, "triangle", 0.075, i * 0.07);
            tone(f * 2, 0.55, "sine", 0.035, i * 0.07 + 0.02);
          });
        } else if (rank === "S" || isVariant) {
          [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
            tone(f, 0.55, "triangle", 0.07, i * 0.06);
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
  // 3. 背景＆爆発パーティクル（Canvas）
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
      for (let i = 0; i < 28; i++) {
        ambient.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 1.5,
          vy: -0.12 - Math.random() * 0.24,
          vx: (Math.random() - 0.5) * 0.14,
          a: 0.15 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    function burst(x, y, color = "#f5df98", count = 34) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 1.6 + Math.random() * 4.8;
        bursts.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          r: 1.5 + Math.random() * 2.8,
          life: 1,
          decay: 0.016 + Math.random() * 0.02,
          color: i % 3 === 0 ? "#ffffff" : color,
        });
      }
    }

    function stageBurst(color = "#f5df98", count = 38) {
      const el = document.getElementById("flask-container");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height * 0.42, color, count);
    }

    function loop() {
      ctx.clearRect(0, 0, w, h);

      // 常時漂う微細な星屑
      for (const p of ambient) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.02;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        const alpha = p.a * (0.6 + 0.4 * Math.sin(p.phase));
        ctx.fillStyle = `rgba(245, 223, 152, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 爆発パーティクル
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
    initAmbient();
    window.addEventListener("resize", () => { resize(); initAmbient(); });
    requestAnimationFrame(loop);

    return { burst, stageBurst };
  })();

  // =========================================================
  // 4. SVG標本ジェネレーター（全19シェイプ＋5変異エフェクト）
  // =========================================================
  let svgGradId = 0;
  function renderItemSVG(itemId, opts = {}) {
    const { size = 64, mutation = null, unknown = false } = opts;
    const item = D.ITEMS[itemId];
    if (!item) return "";

    const gid = "g" + (++svgGradId);
    const c1 = unknown ? "#272e42" : item.c1;
    const c2 = unknown ? "#111521" : item.c2;
    const glow = unknown ? "transparent" : (item.glow || item.c1);
    const stroke = unknown ? "rgba(255,255,255,0.16)" : "rgba(255,248,230,0.65)";

    const shapeBody = getShapeMarkup(item.shape, gid, stroke, unknown);
    const mutLayer = (!unknown && mutation) ? getMutationMarkup(mutation, gid) : "";
    const fxClass = (!unknown && mutation && D.MUTATIONS[mutation]) ? D.MUTATIONS[mutation].fx : "";

    return `
      <svg class="${fxClass}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"
           style="${unknown ? "" : `filter: drop-shadow(0 0 6px ${glow}88);`}">
        <defs>
          <linearGradient id="${gid}" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="${c1}" />
            <stop offset="100%" stop-color="${c2}" />
          </linearGradient>
          <radialGradient id="${gid}r" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
            <stop offset="35%" stop-color="${c1}" />
            <stop offset="100%" stop-color="${c2}" />
          </radialGradient>
        </defs>
        ${!unknown && mutation === "twin" ? `<g transform="translate(10,-6) scale(0.84)" opacity="0.58">${shapeBody}</g>` : ""}
        <g>${shapeBody}</g>
        ${mutLayer}
      </svg>
    `;
  }

  function getShapeMarkup(shape, gid, stroke, unknown) {
    const fill = `url(#${gid})`;
    const rfill = `url(#${gid}r)`;
    const hi = unknown ? "none" : "rgba(255,255,255,0.45)";
    switch (shape) {
      case "herb":
        return `
          <path d="M50,86 C48,62 50,36 52,16" stroke="${stroke}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <ellipse cx="42" cy="30" rx="6" ry="10" transform="rotate(-28 42 30)" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
          <ellipse cx="59" cy="28" rx="6" ry="10" transform="rotate(28 59 28)" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
          <ellipse cx="38" cy="48" rx="7" ry="11" transform="rotate(-35 38 48)" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
          <ellipse cx="62" cy="47" rx="7" ry="11" transform="rotate(35 62 47)" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
          <ellipse cx="51" cy="18" rx="5" ry="9" fill="${rfill}" stroke="${stroke}" stroke-width="1"/>
        `;
      case "petal":
        return `
          <path d="M50,18 C72,28 80,56 50,84 C20,56 28,28 50,18 Z" fill="${rfill}" stroke="${stroke}" stroke-width="1.5"/>
          <path d="M50,24 C60,38 62,56 50,76" fill="none" stroke="${hi}" stroke-width="1.5"/>
        `;
      case "wax":
        return `
          <rect x="31" y="34" width="38" height="48" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <ellipse cx="50" cy="34" rx="19" ry="6" fill="${rfill}" stroke="${stroke}" stroke-width="1.2"/>
          <path d="M50,14 C56,22 55,29 50,31 C45,29 44,22 50,14 Z" fill="${unknown ? "#333a4f" : "#ffe699"}" />
        `;
      case "crystal":
        return `
          <polygon points="50,10 72,34 65,86 35,86 28,34" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <polygon points="50,10 50,86 35,86 28,34" fill="rgba(255,255,255,0.18)"/>
          <polyline points="28,34 50,44 72,34" fill="none" stroke="${hi}" stroke-width="1.2"/>
        `;
      case "ingot":
        return `
          <polygon points="24,42 76,42 86,70 14,70" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
          <polygon points="32,32 68,32 76,42 24,42" fill="${rfill}" stroke="${stroke}" stroke-width="1.2"/>
          <line x1="34" y1="37" x2="66" y2="37" stroke="${hi}" stroke-width="1.5"/>
        `;
      case "bottle":
        return `
          <rect x="42" y="14" width="16" height="14" rx="3" fill="rgba(255,255,255,0.18)" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M42,28 L24,48 C18,58 22,82 50,84 C78,82 82,58 76,48 L58,28 Z" fill="${rfill}" stroke="${stroke}" stroke-width="1.6"/>
          <path d="M32,52 C29,62 33,73 42,76" fill="none" stroke="${hi}" stroke-width="2" stroke-linecap="round"/>
        `;
      case "vial":
        return `
          <rect x="43" y="12" width="14" height="11" rx="2" fill="rgba(255,255,255,0.22)" stroke="${stroke}" stroke-width="1.3"/>
          <path d="M44,23 L35,38 L35,74 C35,82 65,82 65,74 L65,38 L56,23 Z" fill="${rfill}" stroke="${stroke}" stroke-width="1.5"/>
          <line x1="41" y1="42" x2="41" y2="70" stroke="${hi}" stroke-width="2" stroke-linecap="round"/>
        `;
      case "salt":
        return `
          <polygon points="50,18 76,34 76,66 50,82 24,66 24,34" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <polyline points="24,34 50,50 76,34" fill="none" stroke="${hi}" stroke-width="1.3"/>
          <line x1="50" y1="50" x2="50" y2="82" stroke="${hi}" stroke-width="1.3"/>
        `;
      case "amber":
        return `
          <path d="M44,16 C66,14 82,36 76,60 C72,78 52,86 34,78 C18,70 18,42 28,28 C33,20 38,17 44,16 Z" fill="${rfill}" stroke="${stroke}" stroke-width="1.5"/>
          <circle cx="52" cy="48" r="6" fill="rgba(255,255,255,0.28)"/>
        `;
      case "powder":
        return `
          <path d="M16,74 Q50,24 84,74 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
          <circle cx="38" cy="44" r="2.2" fill="${hi}"/><circle cx="54" cy="30" r="2.6" fill="${hi}"/><circle cx="66" cy="48" r="1.8" fill="${hi}"/>
        `;
      case "orb":
        return `
          <circle cx="50" cy="50" r="32" fill="${rfill}" stroke="${stroke}" stroke-width="1.6"/>
          <path d="M31,34 A22,22 0 0,1 54,24" fill="none" stroke="${hi}" stroke-width="2.6" stroke-linecap="round"/>
        `;
      case "gear":
        return `
          <circle cx="50" cy="50" r="28" fill="none" stroke="${fill}" stroke-width="9" stroke-dasharray="10 6"/>
          <circle cx="50" cy="50" r="21" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <circle cx="50" cy="50" r="9" fill="#0b0f1c" stroke="${stroke}" stroke-width="1.4"/>
        `;
      case "mirror":
        return `
          <ellipse cx="50" cy="44" rx="24" ry="28" fill="${rfill}" stroke="#d4af37" stroke-width="3"/>
          <rect x="46" y="72" width="8" height="16" rx="3" fill="#d4af37"/>
          <line x1="36" y1="34" x2="54" y2="52" stroke="${hi}" stroke-width="2.2" stroke-linecap="round"/>
        `;
      case "prism":
        return `
          <polygon points="50,12 84,76 16,76" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
          <polygon points="50,12 58,76 16,76" fill="rgba(255,255,255,0.16)"/>
          <line x1="50" y1="12" x2="58" y2="76" stroke="${hi}" stroke-width="1.2"/>
        `;
      case "crown":
        return `
          <polygon points="18,72 22,34 38,50 50,24 62,50 78,34 82,72" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
          <rect x="18" y="70" width="64" height="10" rx="3" fill="${rfill}" stroke="${stroke}" stroke-width="1.3"/>
          <circle cx="50" cy="24" r="3.5" fill="${hi}"/>
        `;
      case "cosmos":
        return `
          <circle cx="50" cy="50" r="33" fill="${rfill}" stroke="${stroke}" stroke-width="1.6"/>
          <ellipse cx="50" cy="50" rx="40" ry="13" fill="none" stroke="#f5df98" stroke-width="1.5" transform="rotate(-24 50 50)"/>
          <ellipse cx="50" cy="50" rx="34" ry="10" fill="none" stroke="rgba(163,217,255,0.75)" stroke-width="1.1" transform="rotate(28 50 50)"/>
          <circle cx="42" cy="44" r="2.2" fill="#fff"/><circle cx="58" cy="54" r="1.8" fill="#ffe89c"/><circle cx="52" cy="38" r="1.5" fill="#fff"/>
        `;
      case "stone":
        return `
          <polygon points="50,10 78,32 70,74 50,90 30,74 22,32" fill="${rfill}" stroke="#ffd978" stroke-width="1.8"/>
          <polygon points="50,24 66,40 50,74 34,40" fill="rgba(255,255,255,0.22)" stroke="${hi}" stroke-width="1"/>
        `;
      case "egg":
        return `
          <ellipse cx="50" cy="52" rx="28" ry="36" fill="${rfill}" stroke="#ffe89c" stroke-width="2"/>
          <ellipse cx="50" cy="52" rx="40" ry="13" fill="none" stroke="#ffd978" stroke-width="1.5" transform="rotate(-22 50 52)"/>
          <ellipse cx="50" cy="52" rx="40" ry="13" fill="none" stroke="#c4e6ff" stroke-width="1.2" transform="rotate(22 50 52)"/>
          <polygon points="50,36 58,52 50,68 42,52" fill="#ff4d6d" stroke="#fff3c4" stroke-width="1.2"/>
        `;
      case "ash":
      default:
        return `
          <path d="M22,74 Q38,52 50,58 Q64,48 78,74 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
          <circle cx="44" cy="46" r="1.5" fill="${hi}"/><circle cx="58" cy="42" r="1.3" fill="${hi}"/>
        `;
    }
  }

  function getMutationMarkup(mutId) {
    if (mutId === "nebula") {
      return `
        <g opacity="0.88">
          <circle cx="38" cy="42" r="2" fill="#e5b8ff"/><circle cx="62" cy="36" r="1.8" fill="#ffffff"/>
          <circle cx="56" cy="60" r="2.2" fill="#b388ff"/><circle cx="44" cy="64" r="1.5" fill="#9ee8ff"/>
        </g>`;
    }
    if (mutId === "aurora") {
      return `<circle cx="50" cy="50" r="42" fill="none" stroke="rgba(148,236,255,0.68)" stroke-width="1.2" stroke-dasharray="6 4"/>`;
    }
    if (mutId === "purity" || mutId === "astral") {
      return `
        <g stroke="#fff3b8" stroke-linecap="round">
          <line x1="50" y1="4" x2="50" y2="20" stroke-width="1.6"/>
          <line x1="42" y1="12" x2="58" y2="12" stroke-width="1.6"/>
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,232,148,0.52)" stroke-width="1" stroke-dasharray="10 5"/>
        </g>`;
    }
    return "";
  }

  // =========================================================
  // 5. 計算ヘルパー（標本生成・価格・ランク・アトリエ等級）
  // =========================================================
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

  function checkAtelierRankUp() {
    const info = getAtelierRankInfo();
    if (info.rank > STATE.highestAtelierRank) {
      STATE.highestAtelierRank = info.rank;
      showCutin(`ATELIER RANK ${info.roman}`, info.title);
      toast(`アトリエ昇格！ ${info.unlockMsg}`);
    }
  }

  // =========================================================
  // 6. 合成＆昇華（再蒸留）ガチャロジック
  // =========================================================
  function rollSynthesisResult(spA, spB, recipe) {
    const burnerLv = STATE.upgrades.burner || 0;
    const coilLv = STATE.upgrades.coil || 0;
    const atelierRank = getAtelierRankInfo().rank;

    // 1. レア亜種抽選
    let resultId = recipe.result;
    let isVariant = false;
    if (recipe.variants && recipe.variants.length > 0) {
      const bonus = coilLv * 0.032 + (atelierRank >= 6 ? 0.04 : 0);
      for (const v of recipe.variants) {
        if (Math.random() < Math.min(0.62, v.chance + bonus)) {
          resultId = v.id;
          isVariant = true;
          break;
        }
      }
    }

    // 2. 品質（S〜E）遺伝＋下剋上ロール
    const avgScore = (D.RANK_MAP[spA.rank].score + D.RANK_MAP[spB.rank].score) / 2;
    const miracleChance = 0.045 + burnerLv * 0.022 + (atelierRank >= 6 ? 0.03 : 0);
    let isMiracle = false;
    let score = avgScore + (Math.random() * 2.2 - 0.85) + burnerLv * 0.24;

    if (Math.random() < miracleChance) {
      isMiracle = true;
      score = Math.max(score + 2, 6);
    }

    const finalScore = Math.max(1, Math.min(6, Math.round(score)));
    const rankObj = D.RANKS.find((r) => r.score === finalScore) || D.RANK_MAP.C;
    const rankKey = rankObj.key;

    // 3. 変異タグ抽選
    let mutation = null;
    const mutChance = 0.06 + coilLv * 0.042 + (rankKey === "S" ? 0.14 : rankKey === "A" ? 0.06 : 0) + (isVariant ? 0.12 : 0);
    if (Math.random() < Math.min(0.75, mutChance)) {
      const keys = Object.keys(D.MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }

    // 4. 黒い煤からの逆転昇格演出フラグ（A/S または レア亜種・ゴール時に一定確率）
    const item = D.ITEMS[resultId];
    const isReversal = (isMiracle || rankKey === "S" || item.goal || (isVariant && Math.random() < 0.55)) && Math.random() < 0.72;

    const specimen = makeSpecimen(resultId, rankKey, mutation);
    return {
      specimen,
      isVariant,
      isMiracle,
      isReversal,
      sublimatedCount: 0,
      isNew: !STATE.dex[resultId],
    };
  }

  function rollShopRank(minIdx = 4) {
    const atelierRank = getAtelierRankInfo().rank;
    const shift = atelierRank >= 5 ? -1 : 0;
    const roll = Math.random();
    let idx = minIdx; // 0:S, 1:A, 2:B, 3:C, 4:D, 5:E
    if (roll < 0.05) idx = 0;
    else if (roll < 0.17) idx = 1;
    else if (roll < 0.40) idx = 2;
    else if (roll < 0.72) idx = 3;
    else idx = 4;
    idx = Math.max(0, Math.min(5, Math.min(idx, minIdx) + shift));
    return D.RANKS[idx].key;
  }

  // =========================================================
  // 7. UIユーティリティ（トースト・カットイン・モーダル）
  // =========================================================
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
    // アニメーション再トリガー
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
  }

  // =========================================================
  // 8. 調合ステージ＆並列フラスコ制御
  // =========================================================
  function clearFlaskTimers(fl) {
    fl.timers.forEach((t) => clearTimeout(t));
    fl.timers = [];
  }

  function getSlotSpecimens(fl) {
    return fl.slots.map((uid) => STATE.inventory.find((x) => x.uid === uid) || null);
  }

  function renderHeader() {
    document.getElementById("stat-gold").textContent = `${STATE.gold.toLocaleString()} G`;
    const ar = getAtelierRankInfo();
    document.getElementById("stat-atelier").textContent = `Rank ${ar.roman}`;
    const totalDex = D.RAW_ITEMS.length;
    const foundDex = Object.keys(STATE.dex).length;
    document.getElementById("stat-dex").textContent = `${foundDex} / ${totalDex}`;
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

  function renderAtelier() {
    renderFlaskTabs();
    const fl = FLASKS[activeFlaskIdx];
    const stage = document.getElementById("alchemy-stage");
    const phaseBadge = document.getElementById("stage-phase-badge");
    const recipeHint = document.getElementById("stage-recipe-hint");
    const liquid = document.getElementById("flask-liquid");
    const resMount = document.getElementById("result-svg-mount");
    const soot = document.getElementById("soot-overlay");
    const flame = document.getElementById("burner-flame");
    const progWrap = document.getElementById("brew-progress-wrap");
    const appraisal = document.getElementById("appraisal-card");
    const controls = document.getElementById("synthesis-controls");
    const aura = document.getElementById("flask-aura");

    // 待機中のスロット検証（売却済みUIDを除外）
    if (fl.status === "idle") {
      fl.slots = fl.slots.map((uid) => (STATE.inventory.some((x) => x.uid === uid) ? uid : null));
    }

    const [sp0, sp1] = getSlotSpecimens(fl);

    // ステージ状態クラス
    stage.classList.remove("state-idle", "state-brewing", "state-high", "state-miracle");
    if (fl.status === "idle") {
      stage.classList.add("state-idle");
      phaseBadge.textContent = "待機中";
      progWrap.classList.add("hidden");
      appraisal.classList.add("hidden");
      controls.classList.remove("hidden");
      resMount.classList.remove("visible");
      resMount.innerHTML = "";
      soot.className = "soot-overlay";
      flame.className = "burner-flame flame-idle";
      aura.style.background = "radial-gradient(circle, rgba(212,175,55,0.14), transparent 70%)";

      // 液体プレビュー
      if (sp0 && sp1) {
        const i0 = D.ITEMS[sp0.itemId];
        const i1 = D.ITEMS[sp1.itemId];
        liquid.style.setProperty("--liq-top", i0.c1 + "cc");
        liquid.style.setProperty("--liq-bot", i1.c2 + "ee");
        liquid.style.height = "52%";
        liquid.style.opacity = "1";
      } else if (sp0 || sp1) {
        const it = D.ITEMS[(sp0 || sp1).itemId];
        liquid.style.setProperty("--liq-top", it.c1 + "bb");
        liquid.style.setProperty("--liq-bot", it.c2 + "dd");
        liquid.style.height = "28%";
        liquid.style.opacity = "1";
      } else {
        liquid.style.height = "0%";
      }

      // レシピ判定とライブヒント
      recipeHint.className = "recipe-hint";
      const synthBtn = document.getElementById("btn-synthesize");
      const synthText = document.getElementById("btn-synthesize-text");
      if (sp0 && sp1) {
        const rec = D.RECIPE_MAP[D.makeKey(sp0.itemId, sp1.itemId)];
        if (rec) {
          const outItem = D.ITEMS[rec.result];
          const hasVar = rec.variants && rec.variants.length > 0;
          if (STATE.dex[rec.result]) {
            recipeHint.textContent = `既知：${outItem.name}${hasVar ? "（亜種あり）" : ""}`;
            recipeHint.classList.add("known");
          } else {
            recipeHint.textContent = "✧ 未知の反応が共鳴している…！";
            recipeHint.classList.add("unknown-spark");
          }
          synthBtn.disabled = false;
          synthText.textContent = "蒸留を開始する";
        } else {
          recipeHint.textContent = "反応なし（別の組み合わせを試してください）";
          recipeHint.classList.add("no-reaction");
          synthBtn.disabled = true;
          synthText.textContent = "反応がありません";
        }
      } else {
        recipeHint.textContent = "素材を2つ選んでください";
        synthBtn.disabled = true;
        synthText.textContent = "蒸留を開始する";
      }

      renderSlotButton(0, sp0);
      renderSlotButton(1, sp1);
      document.getElementById("btn-repeat").disabled = !STATE.lastPair;
    } else if (fl.status === "brewing") {
      stage.classList.add("state-brewing");
      if (fl.flameTier === "violet" || fl.flameTier === "platinum") stage.classList.add("state-high");
      phaseBadge.textContent = "蒸留中";
      recipeHint.className = "recipe-hint unknown-spark";
      recipeHint.textContent = "反応が進行しています…";
      progWrap.classList.remove("hidden");
      appraisal.classList.add("hidden");
      controls.classList.add("hidden");
      resMount.classList.remove("visible");
      liquid.style.height = "62%";
      liquid.style.opacity = "1";
    } else if (fl.status === "ready" && fl.result) {
      const sp = fl.result.specimen;
      const item = D.ITEMS[sp.itemId];
      stage.classList.add(sp.rank === "S" || item.goal || fl.result.isVariant ? "state-miracle" : "state-high");
      phaseBadge.textContent = "析出完了";
      recipeHint.className = "recipe-hint known";
      recipeHint.textContent = fl.result.sublimatedCount > 0 ? `昇華 +${fl.result.sublimatedCount}回` : "鑑定完了";
      progWrap.classList.add("hidden");
      controls.classList.add("hidden");
      appraisal.classList.remove("hidden");
      soot.className = "soot-overlay";
      liquid.style.height = "0%";
      liquid.style.opacity = "0";
      flame.className = "burner-flame flame-idle";
      aura.style.background = `radial-gradient(circle, ${item.glow || item.c1}55, transparent 70%)`;

      resMount.innerHTML = renderItemSVG(sp.itemId, { size: 110, mutation: sp.mutation });
      resMount.classList.add("visible");
      renderAppraisalCard(fl.result);
    }
  }

  function renderSlotButton(idx, sp) {
    const btn = document.getElementById(`slot-btn-${idx}`);
    const content = document.getElementById(`slot-content-${idx}`);
    if (!sp) {
      btn.classList.remove("filled");
      content.className = "slot-empty";
      content.innerHTML = `<span class="slot-plus">＋</span><span class="slot-placeholder">素材を選択</span>`;
      return;
    }
    const item = D.ITEMS[sp.itemId];
    btn.classList.add("filled");
    content.className = "slot-filled-inner";
    content.innerHTML = `
      <div class="slot-icon">${renderItemSVG(sp.itemId, { size: 38, mutation: sp.mutation })}</div>
      <div class="slot-meta">
        <div class="slot-name">${item.name}</div>
        <div class="slot-sub">
          <span class="rank-badge rank-${sp.rank}" style="height:17px;min-width:19px;font-size:10px;">${sp.rank}</span>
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

    // 再蒸留（昇華）ボタン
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

  // 蒸留スタート
  function startDistillation() {
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status !== "idle") return;
    const [sp0, sp1] = getSlotSpecimens(fl);
    if (!sp0 || !sp1) return;
    const recipe = D.RECIPE_MAP[D.makeKey(sp0.itemId, sp1.itemId)];
    if (!recipe) return;

    // 前回の配合を記録
    STATE.lastPair = [sp0.itemId, sp1.itemId];

    // インベントリから2素材を消費（特別展示に入っていれば外す）
    [sp0.uid, sp1.uid].forEach((uid) => {
      STATE.inventory = STATE.inventory.filter((x) => x.uid !== uid);
      STATE.showcase = STATE.showcase.map((s) => (s === uid ? null : s));
    });

    const result = rollSynthesisResult(sp0, sp1, recipe);
    const speedLv = STATE.upgrades.speed || 0;
    const duration = Math.max(1500, 3200 - speedLv * 380);

    // 予兆の炎レベル決定
    const rScore = D.RANK_MAP[result.specimen.rank].score;
    let flameTier = "amber";
    if (result.specimen.rank === "S" || D.ITEMS[result.specimen.itemId].goal) flameTier = "platinum";
    else if (result.isVariant || rScore >= 5) flameTier = "violet";
    else if (rScore === 4) flameTier = "azure";
    else if (rScore === 3) flameTier = "emerald";

    fl.status = "brewing";
    fl.startTime = Date.now();
    fl.duration = duration;
    fl.result = result;
    fl.flameTier = flameTier;
    fl.reversalPlayed = false;
    fl.slots = [null, null];

    AudioFX.brewStart();
    saveState();
    renderHeader();
    renderAtelier();
    runBrewTimeline(fl);
  }

  function runBrewTimeline(fl) {
    clearFlaskTimers(fl);
    const flameEl = document.getElementById("burner-flame");
    const progText = document.getElementById("brew-progress-text");
    const soot = document.getElementById("soot-overlay");
    const stage = document.getElementById("alchemy-stage");

    const isViewing = () => activeFlaskIdx === fl.id && activeTab === "atelier";
    if (isViewing()) {
      flameEl.className = "burner-flame flame-amber";
      progText.textContent = "加熱中…";
    }

    // 中盤の炎色変化（予兆）
    fl.timers.push(setTimeout(() => {
      if (fl.status !== "brewing") return;
      if (isViewing()) {
        flameEl.className = `burner-flame flame-${fl.flameTier}`;
        if (fl.flameTier === "platinum" || fl.flameTier === "violet") {
          stage.classList.add("state-high");
          progText.textContent = "天球儀が強く共鳴している…！";
        } else if (fl.flameTier === "azure") {
          progText.textContent = "澄んだ蒼炎が立ち昇る…";
        } else {
          progText.textContent = "結晶が析出し始めている…";
        }
      }
    }, fl.duration * 0.44));

    // 逆転昇格ルート（黒い煤 → 0.55秒静寂 → 金亀裂 → 弾け飛ぶ）
    if (fl.result.isReversal) {
      fl.timers.push(setTimeout(() => {
        if (fl.status !== "brewing") return;
        if (isViewing()) {
          soot.className = "soot-overlay active";
          progText.textContent = "……っ！？ 煤に覆われた……";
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
    const res = fl.result;
    const sp = res.specimen;
    const item = D.ITEMS[sp.itemId];

    // 図鑑登録＆統計更新
    res.isNew = recordDexObject(STATE.dex, sp);
    STATE.stats.totalCrafted += 1;
    if (res.isVariant) STATE.stats.totalVariants += 1;
    if (res.isMiracle || res.isReversal) STATE.stats.totalMiracles += 1;
    saveState();

    const isViewing = activeFlaskIdx === fl.id && activeTab === "atelier";
    if (isViewing) {
      AudioFX.reveal(sp.rank, res.isVariant, !!item.goal);
      FX.stageBurst(item.glow || "#f5df98", item.goal ? 70 : sp.rank === "S" ? 54 : 30);
      if (item.goal) {
        showCutin("MAGNUM OPUS", item.name);
      } else if (res.isReversal) {
        showCutin("MIRACLE REVERSAL", "逆転昇格");
      } else if (res.isVariant) {
        showCutin("RARE VARIANT", "レア亜種発現");
      }
    } else {
      toast(`炉 ${["Ⅰ", "Ⅱ", "Ⅲ"][fl.id]} の蒸留が完了しました！`);
    }

    renderHeader();
    renderAtelier();
    checkAtelierRankUp();
  }

  // プログレスバー更新ループ
  setInterval(() => {
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status === "brewing" && activeTab === "atelier") {
      const pct = Math.min(100, ((Date.now() - fl.startTime) / fl.duration) * 100);
      document.getElementById("brew-progress-fill").style.width = `${pct.toFixed(1)}%`;
    }
  }, 60);

  // 再蒸留（昇華）チャレンジ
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
      // 成功：ランク＋1〜2、純度アップ、変異高確率付与
      const curIdx = D.RANK_MAP[sp.rank].idx;
      const jump = Math.random() < 0.28 ? 2 : 1;
      const nextRank = D.RANKS[Math.max(0, curIdx - jump)].key;
      sp.rank = nextRank;
      sp.purity = Math.max(sp.purity, randomPurityForRank(nextRank));
      if (!sp.mutation && Math.random() < 0.45 + (STATE.upgrades.coil || 0) * 0.05) {
        const keys = Object.keys(D.MUTATIONS);
        sp.mutation = keys[Math.floor(Math.random() * keys.length)];
      }
      res.sublimatedCount += 1;
      recordDexObject(STATE.dex, sp);
      AudioFX.reveal(sp.rank, true, sp.rank === "S");
      FX.stageBurst("#d294ff", 48);
      toast(`昇華成功！ ランク ${sp.rank}${sp.mutation ? `・変異「${D.MUTATIONS[sp.mutation].name}」` : ""} へ到達！`);
    } else {
      // 失敗：美しい灰に転落
      res.specimen = makeSpecimen("ash", Math.random() < 0.35 ? "C" : "D", null);
      res.isVariant = false;
      res.isNew = recordDexObject(STATE.dex, res.specimen);
      res.sublimatedCount = 99;
      AudioFX.fail();
      FX.stageBurst("#8a90a2", 24);
      toast("昇華に失敗……結晶は『美しい灰』へ砕け散った");
    }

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

  function applyPairToActiveFlask(itemIdA, itemIdB) {
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status !== "idle") {
      toast("現在表示中の炉は稼働中です。空いている炉を選んでください");
      return false;
    }
    const candA = STATE.inventory.find((x) => x.itemId === itemIdA);
    if (!candA) {
      toast(`手持ちに「${D.ITEMS[itemIdA].name}」がありません`);
      return false;
    }
    const candB = STATE.inventory.find((x) => x.itemId === itemIdB && x.uid !== candA.uid);
    if (!candB) {
      toast(`手持ちに「${D.ITEMS[itemIdB].name}」が不足しています`);
      return false;
    }
    fl.slots = [candA.uid, candB.uid];
    AudioFX.tap();
    renderAtelier();
    return true;
  }

  function handleForage() {
    const now = Date.now();
    if (now < forageCooldownUntil) {
      const sec = Math.ceil((forageCooldownUntil - now) / 1000);
      toast(`夜霧が晴れるまであと ${sec} 秒…`);
      return;
    }
    if (STATE.inventory.length >= getCabinetCap()) {
      toast("標本棚が満杯です！");
      return;
    }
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
  // 9. 素材選択ピッカー
  // =========================================================
  function openPicker(slotIdx) {
    const fl = FLASKS[activeFlaskIdx];
    if (fl.status !== "idle") return;
    pickerSlotIdx = slotIdx;
    document.getElementById("picker-title").textContent = `スロット ${slotIdx === 0 ? "Ⅰ" : "Ⅱ"} の素材を選択`;
    renderPickerList();
    openModal("picker-modal");
  }

  function renderPickerList() {
    const fl = FLASKS[activeFlaskIdx];
    const otherUid = fl.slots[pickerSlotIdx === 0 ? 1 : 0];
    const otherSp = STATE.inventory.find((x) => x.uid === otherUid);
    const list = document.getElementById("picker-list");

    const filtered = STATE.inventory.filter((sp) => {
      const it = D.ITEMS[sp.itemId];
      if (!it) return false;
      if (pickerFilter === "base") return it.tier === 1;
      if (pickerFilter === "crafted") return it.tier >= 2 || it.tier === 0;
      if (pickerFilter === "variant") return Boolean(it.variant || it.secret);
      return true;
    });

    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state">該当する手持ち素材がありません。<br>市場で仕入れるか「夜の採取」を行ってください。</div>`;
      return;
    }

    // 相手スロットと反応する素材を上に優先ソート
    const sorted = [...filtered].sort((a, b) => {
      if (otherSp) {
        const ra = D.RECIPE_MAP[D.makeKey(otherSp.itemId, a.itemId)] ? 1 : 0;
        const rb = D.RECIPE_MAP[D.makeKey(otherSp.itemId, b.itemId)] ? 1 : 0;
        if (ra !== rb) return rb - ra;
      }
      const ta = D.ITEMS[a.itemId].tier;
      const tb = D.ITEMS[b.itemId].tier;
      if (ta !== tb) return ta - tb;
      return D.RANK_MAP[b.rank].score - D.RANK_MAP[a.rank].score;
    });

    list.innerHTML = sorted.map((sp) => {
      const it = D.ITEMS[sp.itemId];
      const isOther = sp.uid === otherUid;
      let reactBadge = "";
      if (otherSp && !isOther) {
        const rec = D.RECIPE_MAP[D.makeKey(otherSp.itemId, sp.itemId)];
        if (rec) {
          reactBadge = STATE.dex[rec.result]
            ? `<span class="tier-badge" style="color:#8ee6be;">既知反応</span>`
            : `<span class="new-badge">未知反応✧</span>`;
        }
      }
      return `
        <button class="picker-item ${isOther ? "selected-other" : ""}" data-pick-uid="${sp.uid}" ${isOther ? "disabled" : ""}>
          <div class="slot-icon">${renderItemSVG(sp.itemId, { size: 40, mutation: sp.mutation })}</div>
          <div class="market-info">
            <div class="market-title-row">
              <span class="rank-badge rank-${sp.rank}" style="height:18px;font-size:10.5px;">${sp.rank}</span>
              <span class="market-name" style="font-size:13px;">${it.name}</span>
              ${reactBadge}
            </div>
            <div class="market-desc">
              Tier ${it.tier}・純度 ${sp.purity.toFixed(1)}%
              ${sp.mutation ? `・✦${D.MUTATIONS[sp.mutation].name}` : ""}
              ${sp.locked ? "・🔒" : ""}
              ${isOther ? "（別スロットで使用中）" : ""}
            </div>
          </div>
        </button>
      `;
    }).join("");
  }

  // =========================================================
  // 10. 市場タブ（素材仕入れ・秘蔵木箱・工房改装）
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
          <div class="market-icon">${renderItemSVG(it.id, { size: 42, unknown: locked })}</div>
          <div class="market-info">
            <div class="market-title-row">
              <span class="market-name">${locked ? "？？？" : it.name}</span>
              <span class="market-cat">${it.cat}</span>
            </div>
            <div class="market-desc">${locked ? `アトリエ Rank ${D.ATELIER_RANKS[it.unlock - 1].roman} で解放` : `${it.desc}（所持 ${owned}）`}</div>
          </div>
          <div class="market-buy-col">
            <button class="buy-btn" data-buy-mat="${it.id}" data-qty="1" ${locked || STATE.gold < it.buy ? "disabled" : ""}>
              ${it.buy} G
            </button>
            ${!locked ? `
              <button class="buy-btn buy-btn-sub" data-buy-mat="${it.id}" data-qty="5" ${STATE.gold < price5 ? "disabled" : ""}>
                ×5 (${price5}G)
              </button>
            ` : ""}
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
            <button class="buy-btn" data-buy-crate="${cr.id}" ${locked || STATE.gold < cr.price ? "disabled" : ""}>
              ${cr.price.toLocaleString()} G
            </button>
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
    FX.burst(window.innerWidth / 2, window.innerHeight * 0.35, "#ffd978", 42);
    saveState();
    renderHeader();
    renderMarketCrates();

    // 開封結果を詳細モーダルで華やかに表示
    const body = document.getElementById("detail-body");
    body.innerHTML = `
      <div class="detail-hero">
        <div class="modal-title">${cr.name} 開封結果</div>
        <div class="modal-sub" style="margin-bottom:12px;">すべて標本棚へ収められました</div>
      </div>
      <div class="card-list">
        ${pulled.map((sp) => {
          const it = D.ITEMS[sp.itemId];
          return `
            <div class="market-card">
              <div class="market-icon">${renderItemSVG(sp.itemId, { size: 42, mutation: sp.mutation })}</div>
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
          <div class="market-icon" style="font-family:var(--font-serif-en);color:var(--gold-bright);font-weight:700;">
            Lv.${lv + 1}
          </div>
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
  // 11. 図鑑タブ（117種・ヒント付き・ワンタップセット）
  // =========================================================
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
          <div class="dex-icon">${renderItemSVG(it.id, { size: 48, unknown: !found })}</div>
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
      ? `<div class="detail-box"><div class="detail-box-label">入手方法</div><div class="detail-box-val">${it.tier === 1 ? "市場の素材仕入れ ／ 夜の採取" : "昇華失敗時の副産物"}</div></div>`
      : recipes.map((r) => {
          const nameA = STATE.dex[r.a] ? D.ITEMS[r.a].name : "？？？";
          const nameB = STATE.dex[r.b] ? D.ITEMS[r.b].name : "？？？";
          const canSet = found || (STATE.dex[r.a] && STATE.dex[r.b]);
          return `
            <div class="detail-box" style="grid-column:1/-1;">
              <div class="detail-box-label">${r.isVariantDrop ? "レア亜種として発現するレシピ" : "調合レシピ"}</div>
              <div class="detail-box-val" style="font-size:12.5px;">
                ${found ? `${D.ITEMS[r.a].name} ＋ ${D.ITEMS[r.b].name}` : (r.hint || `${nameA} ＋ ${nameB}`)}
              </div>
              ${canSet ? `<button class="btn btn-gold-outline btn-xs" style="margin-top:6px;width:100%;" data-set-recipe="${r.a}__${r.b}">この配合を調合台にセット</button>` : ""}
            </div>
          `;
        }).join("");

    document.getElementById("detail-body").innerHTML = `
      <div class="detail-hero">
        <div class="detail-svg-box">${renderItemSVG(it.id, { size: 86, unknown: !found })}</div>
        <div class="appraisal-badges" style="justify-content:center;margin-bottom:6px;">
          <span class="tier-badge">Tier ${it.tier}</span>
          <span class="tier-badge">${it.cat}</span>
          ${it.variant ? `<span class="variant-badge">★ レア亜種</span>` : ""}
          ${it.secret ? `<span class="variant-badge">✦ 裏レシピ</span>` : ""}
          ${it.goal ? `<span class="new-badge">大業ゴール</span>` : ""}
        </div>
        <div class="res-name" style="margin-top:2px;">${found ? it.name : "未発見の物質"}</div>
        <p class="res-desc" style="margin-bottom:4px;">${found ? it.desc : "まだアトリエの書物に記録されていません。下のヒントから調合を探ってみましょう。"}</p>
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
  }

  // =========================================================
  // 12. 標本棚タブ（特別展示ケース＋収蔵一覧）
  // =========================================================
  function renderCabinet() {
    document.getElementById("cabinet-used").textContent = STATE.inventory.length;
    document.getElementById("cabinet-max").textContent = getCabinetCap();

    // 特等展示3枠
    const showcaseRow = document.getElementById("showcase-row");
    showcaseRow.innerHTML = [0, 1, 2].map((idx) => {
      const uid = STATE.showcase[idx];
      const sp = uid ? STATE.inventory.find((x) => x.uid === uid) : null;
      if (!sp) {
        return `<div class="showcase-slot" data-showcase-idx="${idx}"><span class="showcase-empty">展示枠 ${["Ⅰ", "Ⅱ", "Ⅲ"][idx]}<br>空き</span></div>`;
      }
      const it = D.ITEMS[sp.itemId];
      return `
        <div class="showcase-slot" data-specimen-uid="${sp.uid}">
          <span class="dome-rank rank-badge rank-${sp.rank}" style="height:17px;min-width:18px;font-size:10px;">${sp.rank}</span>
          <div class="dome-icon">${renderItemSVG(sp.itemId, { size: 58, mutation: sp.mutation })}</div>
          <div class="dome-name" style="padding:0 6px;">${it.name}</div>
        </div>
      `;
    }).join("");

    // ソート＆グリッド描画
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
          <div class="dome-icon">${renderItemSVG(sp.itemId, { size: 54, mutation: sp.mutation })}</div>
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
        <div class="detail-svg-box">${renderItemSVG(sp.itemId, { size: 92, mutation: sp.mutation })}</div>
        <div class="appraisal-badges" style="justify-content:center;margin-bottom:6px;">
          <span class="rank-badge rank-${sp.rank}">${sp.rank}</span>
          <span class="tier-badge">Tier ${it.tier}</span>
          ${it.variant ? `<span class="variant-badge">★ レア亜種</span>` : ""}
        </div>
        <div class="res-name" style="margin-top:2px;">${it.name}</div>
        ${sp.mutation ? `<div class="res-mutation">✦ 変異：${D.MUTATIONS[sp.mutation].name}</div>` : ""}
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
  }

  function handleBulkSell() {
    const targets = STATE.inventory.filter((sp) => (sp.rank === "D" || sp.rank === "E") && !sp.locked && !STATE.showcase.includes(sp.uid));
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
  // 13. タブ切替＆設定モーダル
  // =========================================================
  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === `tab-${tabName}`));
    document.querySelectorAll(".nav-btn").forEach((el) => el.classList.toggle("active", el.dataset.tab === tabName));
    if (tabName === "atelier") renderAtelier();
    if (tabName === "market") renderMarket();
    if (tabName === "grimoire") renderGrimoire();
    if (tabName === "cabinet") renderCabinet();
  }

  function openSettings() {
    const ar = getAtelierRankInfo();
    document.getElementById("settings-stats").innerHTML = `
      称号：<strong>${ar.title}</strong>（Rank ${ar.roman}）<br>
      総調合回数：${STATE.stats.totalCrafted} 回<br>
      昇華チャレンジ：${STATE.stats.totalSublimated} 回<br>
      レア亜種発現：${STATE.stats.totalVariants} 回<br>
      奇跡・逆転昇格：${STATE.stats.totalMiracles} 回<br>
      累計売却収益：${STATE.stats.totalEarned.toLocaleString()} G
    `;
    openModal("settings-modal");
  }

  // =========================================================
  // 14. イベントリスナー登録
  // =========================================================
  function bindEvents() {
    // 下部ナビ
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tap();
        switchTab(btn.dataset.tab);
      });
    });

    // ヘッダー
    document.getElementById("btn-sound").addEventListener("click", () => {
      STATE.soundOn = !STATE.soundOn;
      saveState();
      renderHeader();
      if (STATE.soundOn) AudioFX.tap();
    });
    document.getElementById("btn-settings").addEventListener("click", openSettings);

    // 並列フラスコ切替
    document.getElementById("flask-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".flask-tab");
      if (!btn) return;
      const idx = Number(btn.dataset.flaskIdx);
      if (idx >= getUnlockedFlaskCount()) {
        toast("市場の「工房改装 → 並列蒸留台」で解放できます");
        return;
      }
      activeFlaskIdx = idx;
      AudioFX.tap();
      renderAtelier();
    });

    // 調合スロット＆操作
    document.getElementById("slot-btn-0").addEventListener("click", () => openPicker(0));
    document.getElementById("slot-btn-1").addEventListener("click", () => openPicker(1));
    document.getElementById("btn-synthesize").addEventListener("click", startDistillation);
    document.getElementById("btn-clear-slots").addEventListener("click", () => {
      FLASKS[activeFlaskIdx].slots = [null, null];
      AudioFX.tap();
      renderAtelier();
    });
    document.getElementById("btn-repeat").addEventListener("click", () => {
      if (STATE.lastPair) applyPairToActiveFlask(STATE.lastPair[0], STATE.lastPair[1]);
    });
    document.getElementById("btn-forage-quick").addEventListener("click", handleForage);

    // 鑑定結果ボタン
    document.getElementById("btn-keep").addEventListener("click", keepCurrentResult);
    document.getElementById("btn-sell-now").addEventListener("click", sellCurrentResult);
    document.getElementById("btn-sublimate").addEventListener("click", handleSublimate);

    // 市場サブタブ＆購入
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

    // 図鑑フィルタ＆詳細
    document.getElementById("dex-filter-bar").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      activeDexFilter = chip.dataset.dexFilter;
      document.querySelectorAll("#dex-filter-bar .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderGrimoire();
    });
    document.getElementById("dex-grid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-dex-id]");
      if (card) {
        AudioFX.tap();
        openDexDetail(card.dataset.dexId);
      }
    });

    // 標本棚
    document.getElementById("cabinet-sort").addEventListener("change", renderCabinet);
    document.getElementById("btn-bulk-sell").addEventListener("click", handleBulkSell);
    document.getElementById("tab-cabinet").addEventListener("click", (e) => {
      const spEl = e.target.closest("[data-specimen-uid]");
      if (spEl) {
        AudioFX.tap();
        openSpecimenDetail(spEl.dataset.specimenUid);
      }
    });

    // 素材ピッカー
    document.getElementById("picker-filter-bar").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      pickerFilter = chip.dataset.pickerFilter;
      document.querySelectorAll("#picker-filter-bar .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderPickerList();
    });
    document.getElementById("picker-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-pick-uid]");
      if (!item || item.disabled) return;
      FLASKS[activeFlaskIdx].slots[pickerSlotIdx] = item.dataset.pickUid;
      AudioFX.tap();
      closeModal("picker-modal");
      renderAtelier();
    });

    // 詳細モーダル内アクション
    document.getElementById("detail-body").addEventListener("click", (e) => {
      const setRec = e.target.closest("[data-set-recipe]");
      if (setRec) {
        const [a, b] = setRec.dataset.setRecipe.split("__");
        closeModal("detail-modal");
        switchTab("atelier");
        applyPairToActiveFlask(a, b);
        return;
      }
      const useBtn = e.target.closest("[data-sp-use]");
      if (useBtn) {
        const uid = useBtn.dataset.spUse;
        const fl = FLASKS[activeFlaskIdx];
        if (fl.status !== "idle") return toast("表示中の炉は稼働中です");
        const slotIdx = fl.slots[0] === null ? 0 : (fl.slots[1] === null && fl.slots[0] !== uid ? 1 : 0);
        if (fl.slots[1 - slotIdx] === uid) fl.slots[1 - slotIdx] = null;
        fl.slots[slotIdx] = uid;
        closeModal("detail-modal");
        switchTab("atelier");
        AudioFX.tap();
        return;
      }
      const lockBtn = e.target.closest("[data-sp-lock]");
      if (lockBtn) {
        const sp = STATE.inventory.find((x) => x.uid === lockBtn.dataset.spLock);
        if (sp) {
          sp.locked = !sp.locked;
          saveState();
          renderCabinet();
          openSpecimenDetail(sp.uid);
        }
        return;
      }
      const showBtn = e.target.closest("[data-sp-show]");
      if (showBtn) {
        const uid = showBtn.dataset.spShow;
        const idx = STATE.showcase.indexOf(uid);
        if (idx >= 0) {
          STATE.showcase[idx] = null;
        } else {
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
      bg.addEventListener("click", (e) => {
        if (e.target === bg) bg.classList.add("hidden");
      });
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
      STATE = createInitialState();
      FLASKS.forEach((fl) => { clearFlaskTimers(fl); fl.status = "idle"; fl.slots = [null, null]; fl.result = null; });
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
})();