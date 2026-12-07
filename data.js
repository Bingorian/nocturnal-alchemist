/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v7.1
   6-Card Draft + Strict High-Tier & S-Rank Precision Alchemy
   ========================================================= */

window.GAME_DATA = (() => {
  const RANKS = [
    { key: "S", score: 6, mult: 5.5, minP: 97.0, maxP: 99.9, color: "#fae298", label: "至高" },
    { key: "A", score: 5, mult: 2.8, minP: 86.0, maxP: 96.9, color: "#dca8ff", label: "極上" },
    { key: "B", score: 4, mult: 1.75,minP: 68.0, maxP: 85.9, color: "#7dd8ff", label: "上質" },
    { key: "C", score: 3, mult: 1.15,minP: 48.0, maxP: 67.9, color: "#75e8b8", label: "良質" },
    { key: "D", score: 2, mult: 0.8, minP: 26.0, maxP: 47.9, color: "#b5bfd4", label: "粗製" },
    { key: "E", score: 1, mult: 0.5, minP: 10.0, maxP: 25.9, color: "#7c8496", label: "不純" },
  ];
  const RANK_MAP = {};
  RANKS.forEach((r, idx) => { RANK_MAP[r.key] = { ...r, idx }; });

  // 6種の原材料（それぞれ専用シルエット・色で2D描画）
  const ESSENCES = [
    { id: "flora",   idx: 0, name: "花露",   full: "夜薔薇の芳香瓶",   iconShape: "perfume", cost: 10, unlockCost: 0,    c1: "#ff5c93", c2: "#6e1036", desc: "夜露と花弁を蒸留した深紅の芳香液。" },
    { id: "mineral", idx: 1, name: "石英",   full: "白石英の六角結晶", iconShape: "hex",     cost: 12, unlockCost: 0,    c1: "#bfe0ff", c2: "#355387", desc: "結晶の骨格を形作る澄んだ鉱石原液。" },
    { id: "amber",   idx: 2, name: "琥珀",   full: "太古樹液の琥珀塊", iconShape: "resin",   cost: 12, unlockCost: 0,    c1: "#ffae34", c2: "#7d3506", desc: "太陽の記憶を閉じ込めた黄金の樹脂。" },
    { id: "aqua",    idx: 3, name: "深海",   full: "真珠母貝の潮雫",   iconShape: "shell",   cost: 32, unlockCost: 520,  c1: "#4de2ff", c2: "#0e436e", desc: "月光と虹彩を宿す深海の真珠原液。" },
    { id: "ignis",   idx: 4, name: "業火",   full: "辰砂と赤化水銀",   iconShape: "flame",   cost: 60, unlockCost: 2200, c1: "#ff4633", c2: "#750812", desc: "卑金属を太陽へ変成する灼熱の赤液。" },
    { id: "astra",   idx: 5, name: "星辰",   full: "隕鉄と星屑の霊液", iconShape: "star",    cost: 120,unlockCost: 7500, c1: "#9c82ff", c2: "#181d66", desc: "夜空の星屑を凝縮した天体の霊液。" },
  ];
  const ESSENCE_MAP = {};
  ESSENCES.forEach((e) => { ESSENCE_MAP[e.id] = e; });

  // ドラフト原液にランダムで付く特性（Mod）
  const MODS = [
    { id: "none",   name: "標準",   weight: 54, desc: "標準の原液" },
    { id: "dense",  name: "濃密",   weight: 15, desc: "S/Aランク評価を底上げ" },
    { id: "prism",  name: "異彩",   weight: 11, desc: "色違いレア変異率 ×2.3" },
    { id: "giant",  name: "巨晶",   weight: 9,  desc: "特大・規格外カラット率UP" },
    { id: "ascend", name: "昇華",   weight: 7,  desc: "上位Tier結晶化の成功条件を緩和" },
    { id: "star",   name: "星導",   weight: 4,  desc: "目押しPERFECT幅をわずかに拡大" },
  ];
  const MOD_MAP = {};
  MODS.forEach((m) => { MOD_MAP[m.id] = m; });

  // 見た目激変レア変異フォーム
  const VARIANTS = [
    { id: "normal",  name: "通常",           mult: 1.0,  weight: 760, pillCls: "",             desc: "本来の鮮やかな色彩を宿す結晶。" },
    { id: "gilded",  name: "黄金脈",         mult: 2.3,  weight: 108, pillCls: "pill-gold",    desc: "結晶の稜線と内部に黄金の脈が走る希少個体。" },
    { id: "twin",    name: "双晶構造",       mult: 2.8,  weight: 68,  pillCls: "pill-vec",     desc: "大小二つの結晶核が寄り添い育った双子標本。" },
    { id: "nebula",  name: "星雲内包",       mult: 3.7,  weight: 38,  pillCls: "pill-var",     desc: "紫紺の星屑と霧が内部に渦巻く幻想変異。" },
    { id: "eclipse", name: "漆黒エクリプス", mult: 5.8,  weight: 18,  pillCls: "pill-eclipse", desc: "本体が漆黒へ反転し深紅の閃光を放つ異端変異。" },
    { id: "aurora",  name: "極光プリズム",   mult: 9.5,  weight: 8,   pillCls: "pill-aurora",  desc: "七色のオーロラ干渉と光の輪を纏う幻の奇跡個体。" },
  ];
  const VARIANT_MAP = {};
  VARIANTS.forEach((v) => { VARIANT_MAP[v.id] = v; });

  // 9つの傑作ゴール（Tier 2・Tier 3は厳格な条件を設定）
  const MASTERPIECES = [
    {
      id: "amethyst_cluster", tier: 1, name: "紫水晶の群晶", cat: "鉱物", price: 82,
      shape: "crystal", c1: "#b552ff", c2: "#3b0a75", glow: "#c97aff",
      ideal: ["flora", "mineral", "mineral"],
      hint: "花露の精気を、二滴の石英で結晶化させる。",
      desc: "玄武岩の母岩から紫の六角柱が放射状に咲き誇る天然クラスター標本。",
    },
    {
      id: "rose_perfume", tier: 1, name: "薔薇の結晶香水", cat: "香水", price: 90,
      shape: "bottle", c1: "#ff336d", c2: "#6b0624", glow: "#ff5c8a",
      ideal: ["flora", "flora", "amber"],
      hint: "濃密な二滴の花露を、琥珀の蓋で封じ込める。",
      desc: "12面カットの硝子瓶に深紅の夜露を閉じ込めた宮廷秘蔵の香水。",
    },
    {
      id: "fossil_amber", tier: 1, name: "太古の封入琥珀", cat: "樹脂", price: 98,
      shape: "amber", c1: "#ff9d1c", c2: "#6e2602", glow: "#ffbc42",
      ideal: ["amber", "amber", "mineral"],
      hint: "二重の琥珀樹脂に、石英の芯を沈めて時を止める。",
      desc: "数千万年前の光核を完璧な透明度で封じた黄金のエメラルドカット琥珀。",
    },
    {
      id: "lunar_pearl", tier: 2, name: "深海真珠のオーブ", cat: "海", price: 320,
      shape: "orb", c1: "#38d9ff", c2: "#0a3875", glow: "#6ee8ff",
      ideal: ["aqua", "aqua", "flora"],
      hint: "深海×2＋花露×1の厳密配合（要・共鳴7点以上）。",
      desc: "内側から乳白色の月光と深い蒼の潮が揺らぐ完全真球の真珠。",
    },
    {
      id: "azure_prism", tier: 2, name: "蒼炎のプリズム", cat: "光", price: 540,
      shape: "prism", c1: "#298dff", c2: "#0d1570", glow: "#5cb2ff",
      ideal: ["ignis", "aqua", "mineral"],
      hint: "業火＋深海＋石英の厳密配合（要・共鳴7点以上）。",
      desc: "熱い炎と冷たい海が一点で凍りつき、蒼い光を放ち続ける異端の分光石。",
    },
    {
      id: "solar_gold", tier: 2, name: "太陽の純金結晶", cat: "金属", price: 740,
      shape: "ingot", c1: "#ffd230", c2: "#8f4200", glow: "#ffe066",
      ideal: ["ignis", "ignis", "amber"],
      hint: "業火×2＋琥珀×1の厳密配合（要・共鳴7点以上）。",
      desc: "直視できないほどの暁光を纏い、自らの重みで脈打つ完全純金の結晶塊。",
    },
    {
      id: "mini_galaxy", tier: 3, name: "硝子の中の小銀河", cat: "天体", price: 2400,
      shape: "cosmos", c1: "#5ea8ff", c2: "#101252", glow: "#80bfff",
      ideal: ["astra", "aqua", "mineral"],
      hint: "星辰＋深海＋石英＋特性付き原液（要・共鳴8点以上）。",
      desc: "ガラス球の中で紫紺の星雲と無数の星粒、極小惑星が自転し続ける小宇宙。",
    },
    {
      id: "philosopher_stone", tier: 3, name: "賢者の石", cat: "大業", price: 3400,
      shape: "stone", c1: "#ff1744", c2: "#570212", glow: "#ff3d63",
      ideal: ["astra", "ignis", "flora"],
      hint: "星辰＋業火＋花露＋特性付き原液（要・共鳴8点以上）。",
      desc: "すべての錬金術師が追い求めた『マグヌス・オプス』。鮮烈な真紅のブリリアント宝石。",
    },
    {
      id: "orphic_egg", tier: 3, name: "星辰の創世球", cat: "創世", price: 7800,
      shape: "egg", c1: "#ffe570", c2: "#2a0e66", glow: "#ffea8a",
      ideal: ["astra", "astra", "ignis"],
      hint: "星辰×2＋業火×1＋特性付き原液（要・全3回PERFECT 9/9）。",
      desc: "天球の殻の中心で賢者の石が恒星として燃え続ける、夜の錬金術師の究極秘宝。",
    },
  ];

  const ITEMS = {};
  MASTERPIECES.forEach((m) => { ITEMS[m.id] = m; });

  const UPGRADES = [
    {
      id: "luck", name: "炉の星火（特性入荷＆S率）", maxLv: 6,
      costs: [0, 280, 820, 2300, 6200, 16500],
      titles: ["種火", "蒼炎炉", "紫紺炉", "白金炉", "星火炉", "太陽の炉心"],
      desc: "ドラフト入荷時にレア特性が付く確率と、全PERFECT時のSランク率が上昇。",
    },
    {
      id: "variant", name: "プリズム螺旋管（変異率）", maxLv: 6,
      costs: [0, 360, 1050, 2900, 7800, 21000],
      titles: ["粗硝子管", "精製管", "白銀螺旋", "黄金螺旋", "極光共鳴管", "万華鏡天球管"],
      desc: "黄金脈・双晶・星雲・漆黒エクリプス・極光プリズムの発現率が大幅上昇。",
    },
    {
      id: "carat", name: "結晶加圧釜（特大カラット）", maxLv: 5,
      costs: [0, 320, 960, 2600, 7200],
      titles: ["常圧釜", "加圧釜", "深海圧釜", "臨界結晶釜", "超重力炉"],
      desc: "平均カラットと【特大】【規格外】の巨大結晶が出る確率が上昇。",
    },
    {
      id: "cabinet", name: "標本棚の増築", maxLv: 5,
      costs: [0, 240, 660, 1700, 4400],
      titles: ["木棚 (30)", "硝子棚 (50)", "黒檀棚 (80)", "王宮書庫 (120)", "驚異の部屋 (180)"],
      caps: [30, 50, 80, 120, 180],
      desc: "お気に入りの色違いや特大個体を飾る標本棚の収容枠を拡張します。",
    },
  ];

  // =========================================================
  // 6本ドラフト入荷生成（高Tier原液ほどやや希少に調整）
  // =========================================================
  let draftUidSeq = Date.now();
  function generateDraftPool(unlockedEssences, luckLv = 0) {
    const pool = unlockedEssences.filter((id) => ESSENCE_MAP[id]);
    const list = [];

    // 解放済み原液ごとの出現重み（高コスト原液ほど希少だが最低限は出る）
    const essWeights = pool.map((id) => {
      if (id === "astra") return 14;
      if (id === "ignis") return 20;
      if (id === "aqua")  return 26;
      return 34;
    });
    const essSum = essWeights.reduce((a, b) => a + b, 0);

    const modBonus = 1 + luckLv * 0.24;
    const modWeights = MODS.map((m) => (m.id === "none" ? m.weight : m.weight * modBonus));
    const modSum = modWeights.reduce((a, b) => a + b, 0);

    for (let i = 0; i < 6; i++) {
      let er = Math.random() * essSum;
      let essId = pool[0];
      for (let k = 0; k < pool.length; k++) {
        er -= essWeights[k];
        if (er <= 0) { essId = pool[k]; break; }
      }
      let mr = Math.random() * modSum;
      let modId = "none";
      for (let j = 0; j < MODS.length; j++) {
        mr -= modWeights[j];
        if (mr <= 0) { modId = MODS[j].id; break; }
      }
      list.push({ uid: "dr_" + (draftUidSeq++).toString(36), essId, modId });
    }
    return list;
  }

  function dropsToVec(drops) {
    const v = [0, 0, 0, 0, 0, 0];
    drops.forEach((id) => { const e = ESSENCE_MAP[id]; if (e) v[e.idx] += 1; });
    const norm = Math.hypot(...v) || 1;
    return v.map((x) => x / norm);
  }
  const dot6 = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const sameMultiset = (a, b) => [...a].sort().join("|") === [...b].sort().join("|");
  function countOverlap(a, b) {
    const map = {};
    a.forEach((x) => { map[x] = (map[x] || 0) + 1; });
    let hit = 0;
    b.forEach((x) => { if (map[x] > 0) { map[x]--; hit++; } });
    return hit;
  }

  const IDEAL_VECS = {};
  MASTERPIECES.forEach((m) => { IDEAL_VECS[m.id] = dropsToVec(m.ideal); });

  function getDropsCost(pickedDrafts) {
    return pickedDrafts.reduce((s, d) => s + (ESSENCE_MAP[d.essId]?.cost || 10), 0);
  }

  function analyzeBlendHint(pickedDrafts, unlockedEssences, dex) {
    if (pickedDrafts.length < 3) return { whisper: "今夜の入荷から3本を選択", spark: false };
    const drops = pickedDrafts.map((d) => d.essId);
    const hasMod = pickedDrafts.some((d) => d.modId !== "none");

    const exact = MASTERPIECES.find((m) => sameMultiset(drops, m.ideal));
    if (exact) {
      if (exact.tier === 3) {
        const req = exact.id === "orphic_egg" ? "全PERFECT(9/9)" : "共鳴8/9以上";
        if (!hasMod) return { whisper: `大業の配合（ただし特性付き原液が1本必要）`, spark: true };
        return { whisper: `✧ ${dex[exact.id] ? exact.name : "大業の気配"}！要・${req}`, spark: true };
      }
      if (exact.tier === 2) {
        return { whisper: `✧ ${dex[exact.id] ? exact.name : "中位傑作の気配"}（要・共鳴7/9以上）`, spark: !dex[exact.id] };
      }
      return { whisper: dex[exact.id] ? `共鳴対象：${exact.name}` : "✧ 未知の傑作が強く脈動している！", spark: !dex[exact.id] };
    }

    const nearUndiscovered = MASTERPIECES.find((m) =>
      !dex[m.id] && m.ideal.every((eid) => unlockedEssences.includes(eid)) && countOverlap(drops, m.ideal) === 2
    );
    if (nearUndiscovered) {
      return { whisper: "✧ 惜しい…未発見の傑作と2滴一致！", spark: true };
    }
    return { whisper: "自由配合：下位傑作へ収束（高Tierは厳密配合が必要）", spark: false };
  }

  function getPostCrackHint(drops, resultId, unlockedEssences, dex) {
    const near = MASTERPIECES.find((m) =>
      m.id !== resultId && !dex[m.id] && m.ideal.every((eid) => unlockedEssences.includes(eid)) && countOverlap(drops, m.ideal) === 2
    );
    if (!near) return null;
    const copy = [...drops];
    let missingId = null;
    for (const req of near.ideal) {
      const idx = copy.indexOf(req);
      if (idx >= 0) copy.splice(idx, 1);
      else missingId = req;
    }
    const missName = missingId ? ESSENCE_MAP[missingId].name : "未知の原液";
    return `炉の囁き：「あと1本『${missName}』が加われば、まだ見ぬ傑作へ届く気配…」`;
  }

  // 3段階タイミング設定（回数を追うごとに速く・シビアになる）
  function getTimingConfig(stepIdx, starModCount = 0, isFever = false) {
    const bonus = starModCount * 0.014 + (isFever ? 0.012 : 0);
    const configs = [
      { name: "第一共鳴 — 溶解",   speed: 0.72, perfectWin: 0.056 + bonus, greatWin: 0.135 },
      { name: "第二共鳴 — 凝縮",   speed: 0.96, perfectWin: 0.044 + bonus, greatWin: 0.115 },
      { name: "第三共鳴 — 結晶化", speed: 1.24, perfectWin: 0.034 + bonus, greatWin: 0.095 },
    ];
    return configs[Math.min(2, stepIdx)];
  }

  // =========================================================
  // 錬金術最終判定（厳格な高Tier条件＋シビアなSランク）
  // =========================================================
  function resolveAlchemyOutcome(pickedDrafts, hitGrades, ctx) {
    const { upgrades, synergy, isFever } = ctx;
    const luckLv = upgrades.luck || 0;
    const varLv = upgrades.variant || 0;
    const caratLv = upgrades.carat || 0;

    // perfect=3, great=2, good=1, miss=0（合計 0〜9点）
    const scoreMap = { perfect: 3, great: 2, good: 1, miss: 0 };
    const timingScore = hitGrades.reduce((s, g) => s + (scoreMap[g] ?? 0), 0);
    const perfectCount = hitGrades.filter((g) => g === "perfect").length;

    const mods = pickedDrafts.map((d) => d.modId);
    const hasAnyMod = mods.some((m) => m !== "none");
    const denseCnt = mods.filter((m) => m === "dense").length;
    const prismCnt = mods.filter((m) => m === "prism").length;
    const giantCnt = mods.filter((m) => m === "giant").length;
    const ascendCnt = mods.filter((m) => m === "ascend").length;

    const drops = pickedDrafts.map((d) => d.essId);
    const inputVec = dropsToVec(drops);

    // 1. 厳密一致のみ Tier 2 / Tier 3 に挑戦可能（自由配合は必ず Tier 1 に落ちる）
    const exact = MASTERPIECES.find((m) => sameMultiset(drops, m.ideal));
    let finalItem = exact;
    let downgradeNote = null;

    if (!finalItem) {
      const t1 = MASTERPIECES.filter((m) => m.tier === 1);
      t1.sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
      finalItem = Math.random() < 0.72 ? t1[0] : t1[1];
    } else if (finalItem.tier === 3) {
      const isEgg = finalItem.id === "orphic_egg";
      const reqScore = Math.max(7, (isEgg ? 9 : 8) - (ascendCnt >= 2 ? 1 : 0));
      const catalystOK = hasAnyMod || isFever;

      if (!catalystOK) {
        const t2 = MASTERPIECES.filter((m) => m.tier === 2).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
        finalItem = t2[0];
        downgradeNote = `触媒不足：大業の結晶化には「特性付き原液」が最低1本（または紅月の夜）必要です`;
      } else if (timingScore < reqScore) {
        const t2 = MASTERPIECES.filter((m) => m.tier === 2).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
        finalItem = t2[0];
        downgradeNote = `共鳴精度不足（${timingScore}/${reqScore}点）：大業の圧力に耐えきれず Tier 2 へ変質した`;
      }
    }

    if (finalItem.tier === 2) {
      const reqScore = Math.max(5, 7 - (ascendCnt >= 1 ? 1 : 0));
      if (timingScore < reqScore) {
        const t1 = MASTERPIECES.filter((m) => m.tier === 1).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
        finalItem = t1[0];
        downgradeNote = downgradeNote || `共鳴精度不足（${timingScore}/${reqScore}点）：熱量が足りず Tier 1 へ変質した`;
      }
    }

    // 2. シビアなSランク評価（9/9 FULL PERFECT が基本条件）
    let rankScore = 2;
    if (timingScore === 9) {
      const sProb = 0.52 + luckLv * 0.08 + denseCnt * 0.16 + (synergy.sRateBonus || 0) + (isFever ? 0.22 : 0);
      rankScore = Math.random() < Math.min(0.96, sProb) ? 6 : 5;
    } else if (timingScore === 8) {
      // 8/9では濃密特性2個以上or強化済みで極稀にS、基本A〜B
      const sProb = (denseCnt >= 2 ? 0.14 : 0.02) + luckLv * 0.015 + (isFever ? 0.06 : 0);
      if (Math.random() < sProb) rankScore = 6;
      else rankScore = Math.random() < 0.65 + denseCnt * 0.14 ? 5 : 4;
    } else if (timingScore >= 6) {
      rankScore = Math.random() < 0.58 + denseCnt * 0.14 ? 4 : 3;
    } else if (timingScore >= 4) {
      rankScore = Math.random() < 0.55 + denseCnt * 0.12 ? 3 : 2;
    } else {
      rankScore = Math.random() < 0.4 ? 2 : 1;
    }
    rankScore = Math.max(1, Math.min(6, rankScore));
    const rankKey = (RANKS.find((r) => r.score === rankScore) || RANK_MAP.C).key;
    const rInfo = RANK_MAP[rankKey];
    const purity = Number((rInfo.minP + Math.random() * (rInfo.maxP - rInfo.minP)).toFixed(1));

    // 3. 見た目激変レア変異抽選
    const rareMult =
      1 +
      varLv * 0.36 +
      prismCnt * 1.25 +
      perfectCount * 0.32 +
      (synergy.variantMultBonus || 0) +
      (isFever ? 0.95 : 0) +
      (rankKey === "S" ? 0.55 : 0);

    const vWeights = VARIANTS.map((v) => (v.id === "normal" ? v.weight : v.weight * rareMult));
    const vSum = vWeights.reduce((a, b) => a + b, 0);
    let vr = Math.random() * vSum;
    let variant = VARIANTS[0];
    for (let i = 0; i < VARIANTS.length; i++) {
      vr -= vWeights[i];
      if (vr <= 0) { variant = VARIANTS[i]; break; }
    }

    // 4. カラットサイズ抽選
    const u = Math.random();
    const bigShift = caratLv * 0.035 + giantCnt * 0.12 + (isFever ? 0.03 : 0);
    let carat, sizeTag = null, scale3D = 1.0;

    if (u < 0.015 + bigShift * 0.35) {
      carat = 80 + Math.random() * 19.9; sizeTag = "規格外"; scale3D = 1.32;
    } else if (u < 0.085 + bigShift) {
      carat = 42 + Math.random() * 37.9; sizeTag = "特大"; scale3D = 1.18;
    } else if (u < 0.28 + giantCnt * 0.16) {
      carat = 18 + Math.random() * 23.9; sizeTag = "大粒"; scale3D = 1.07;
    } else if (u > 0.94 && giantCnt === 0) {
      carat = 1.0 + Math.random() * 2.5; sizeTag = "極小精巧"; scale3D = 0.84;
    } else {
      carat = 4.0 + Math.random() * 14.0; scale3D = 0.96 + ((carat - 4) / 14) * 0.1;
    }
    carat = Number(carat.toFixed(1));
    const caratMult = sizeTag === "規格外" ? 3.2 : sizeTag === "特大" ? 2.0 : sizeTag === "大粒" ? 1.35 : sizeTag === "極小精巧" ? 1.5 : 1.0;

    return {
      itemId: finalItem.id,
      rank: rankKey,
      purity,
      variant: variant.id,
      carat,
      sizeTag,
      scale3D,
      caratMult,
      timingScore,
      downgradeNote,
    };
  }

  return {
    RANKS,
    RANK_MAP,
    ESSENCES,
    ESSENCE_MAP,
    MODS,
    MOD_MAP,
    VARIANTS,
    VARIANT_MAP,
    MASTERPIECES,
    ITEMS,
    UPGRADES,
    generateDraftPool,
    getDropsCost,
    analyzeBlendHint,
    getPostCrackHint,
    getTimingConfig,
    resolveAlchemyOutcome,
  };
})();
