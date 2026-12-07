/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v6.0
   9 Grand Masterpieces + 6 Essences + Geode-Style Heavy RNG Engine
   ========================================================= */

window.GAME_DATA = (() => {
  // 品質ランク（S〜Eの6段階）
  const RANKS = [
    { key: "S", score: 6, mult: 4.5, minP: 95.0, maxP: 99.9, color: "#fae298", label: "至高" },
    { key: "A", score: 5, mult: 2.6, minP: 84.0, maxP: 94.9, color: "#dca8ff", label: "極上" },
    { key: "B", score: 4, mult: 1.7, minP: 68.0, maxP: 83.9, color: "#7dd8ff", label: "上質" },
    { key: "C", score: 3, mult: 1.15,minP: 48.0, maxP: 67.9, color: "#75e8b8", label: "良質" },
    { key: "D", score: 2, mult: 0.8, minP: 26.0, maxP: 47.9, color: "#b5bfd4", label: "粗製" },
    { key: "E", score: 1, mult: 0.55,minP: 10.0, maxP: 25.9, color: "#7c8496", label: "不純" },
  ];
  const RANK_MAP = {};
  RANKS.forEach((r, idx) => { RANK_MAP[r.key] = { ...r, idx }; });

  // 6本の原液ボトル（初期3本＋工房で3本解放）
  const ESSENCES = [
    { id: "flora",   idx: 0, name: "花露",   full: "夜薔薇と紫蘭の原液", cost: 10, unlockCost: 0,    c1: "#ff7aa8", c2: "#6b1b42", desc: "芳香と生命を宿す紅紫の原液。" },
    { id: "mineral", idx: 1, name: "石英",   full: "白石英の結晶液",     cost: 12, unlockCost: 0,    c1: "#d6ecff", c2: "#506a99", desc: "透明な結晶骨格を作る鉱石原液。" },
    { id: "amber",   idx: 2, name: "琥珀",   full: "太古樹液と蜜蝋",     cost: 12, unlockCost: 0,    c1: "#ffbd4a", c2: "#8a410a", desc: "時と光を閉じ込める黄金の樹脂液。" },
    { id: "aqua",    idx: 3, name: "深海",   full: "真珠母貝の潮雫",     cost: 28, unlockCost: 420,  c1: "#6ee8ff", c2: "#16507a", desc: "月光と虹彩を宿す深海の原液。" },
    { id: "ignis",   idx: 4, name: "業火",   full: "硫黄と赤化水銀",     cost: 52, unlockCost: 1500, c1: "#ff5c47", c2: "#7d1018", desc: "金属を太陽へ変成する灼熱原液。" },
    { id: "astra",   idx: 5, name: "星辰",   full: "隕鉄と星屑の霊液",   cost: 95, unlockCost: 4800, c1: "#a894ff", c2: "#1e276b", desc: "夜空そのものを凝縮した星の原液。" },
  ];
  const ESSENCE_MAP = {};
  ESSENCES.forEach((e) => { ESSENCE_MAP[e.id] = e; });

  // 3Dの見た目ごと激変する変異フォーム（5種のレア＋通常）
  const VARIANTS = [
    { id: "normal",  name: "通常",           mult: 1.0,  weight: 700, pillCls: "",             desc: "本来の澄んだ色彩を宿す個体。" },
    { id: "gilded",  name: "黄金脈",         mult: 2.3,  weight: 125, pillCls: "pill-gold",    desc: "結晶の隅々まで眩い黄金の脈が走った希少個体。" },
    { id: "twin",    name: "双晶構造",       mult: 2.8,  weight: 85,  pillCls: "pill-vec",     desc: "大小二つの結晶核が寄り添い育った双子標本。" },
    { id: "nebula",  name: "星雲内包",       mult: 3.5,  weight: 52,  pillCls: "pill-var",     desc: "紫紺の星屑と霧が内部に渦巻く幻想変異。" },
    { id: "eclipse", name: "漆黒エクリプス", mult: 5.2,  weight: 26,  pillCls: "pill-eclipse", desc: "本体が漆黒へ反転し紅金の閃光を放つ異端変異。" },
    { id: "aurora",  name: "極光プリズム",   mult: 8.5,  weight: 12,  pillCls: "pill-aurora",  desc: "七色のオーロラ干渉と光の輪を纏う幻の奇跡個体。" },
  ];
  const VARIANT_MAP = {};
  VARIANTS.forEach((v) => { VARIANT_MAP[v.id] = v; });

  // 9つの傑作ゴール（3×3 グランド・グリモワール）
  const MASTERPIECES = [
    {
      id: "amethyst_cluster", tier: 1, name: "紫水晶の群晶", cat: "鉱物", price: 78,
      shape: "crystal", c1: "#c682ff", c2: "#4b1c85", glow: "#c682ff",
      ideal: ["flora", "mineral", "mineral"],
      hint: "花露の精気を、二滴の石英で結晶化させる。",
      desc: "玄武岩の母岩から紫の六角柱が放射状に咲き誇る天然クラスター標本。",
    },
    {
      id: "rose_perfume", tier: 1, name: "薔薇の結晶香水", cat: "香水", price: 86,
      shape: "bottle", c1: "#ff6b93", c2: "#7d1234", glow: "#ff789c",
      ideal: ["flora", "flora", "amber"],
      hint: "濃密な二滴の花露を、琥珀の蓋で封じ込める。",
      desc: "12面カットの硝子瓶に深紅の夜露を閉じ込めた宮廷秘蔵の香水。",
    },
    {
      id: "fossil_amber", tier: 1, name: "太古の封入琥珀", cat: "樹脂", price: 94,
      shape: "amber", c1: "#ffb840", c2: "#7a3206", glow: "#ffbf4d",
      ideal: ["amber", "amber", "mineral"],
      hint: "二重の琥珀樹脂に、石英の芯を沈めて時を止める。",
      desc: "数千万年前の光核を完璧な透明度で封じた黄金のエメラルドカット琥珀。",
    },
    {
      id: "lunar_pearl", tier: 2, name: "深海真珠のオーブ", cat: "海", price: 245,
      shape: "orb", c1: "#9bf2ff", c2: "#1f4f7d", glow: "#8ceeff",
      ideal: ["aqua", "aqua", "flora"],
      hint: "深海の二滴に、花露の優しさを一滴落とす。",
      desc: "内側から乳白色の月光と蒼い潮の揺らぎが滲む完全真球の真珠。",
    },
    {
      id: "azure_prism", tier: 2, name: "蒼炎のプリズム", cat: "光", price: 410,
      shape: "prism", c1: "#6ed8ff", c2: "#1b2880", glow: "#75d8ff",
      ideal: ["ignis", "aqua", "mineral"],
      hint: "相反する業火と深海を、石英の結晶で結び屈折させる。",
      desc: "熱い炎と冷たい海が一点で凍りつき、蒼い光を放ち続ける異端の分光石。",
    },
    {
      id: "solar_gold", tier: 2, name: "太陽の純金結晶", cat: "金属", price: 540,
      shape: "ingot", c1: "#ffe575", c2: "#a85d08", glow: "#ffd954",
      ideal: ["ignis", "ignis", "amber"],
      hint: "二重の業火で、琥珀の黄金を極限まで焼き固める。",
      desc: "直視できないほどの暁光を纏い、自らの重みで脈打つ完全純金の結晶塊。",
    },
    {
      id: "mini_galaxy", tier: 3, name: "硝子の中の小銀河", cat: "天体", price: 1550,
      shape: "cosmos", c1: "#8cd4ff", c2: "#1c236e", glow: "#9ec8ff",
      ideal: ["astra", "aqua", "mineral"],
      hint: "星辰の渦を深海の揺らぎで包み、石英の天球儀へ収める。",
      desc: "三本の星雲腕がゆっくりと自転し続ける、掌の上の極小宇宙。",
    },
    {
      id: "philosopher_stone", tier: 3, name: "賢者の石", cat: "大業", price: 2150,
      shape: "stone", c1: "#ff335c", c2: "#6b061a", glow: "#ff476c",
      ideal: ["astra", "ignis", "flora"],
      hint: "星辰・業火・花露――天と火と生命が交わる大業の結晶。",
      desc: "すべての錬金術師が追い求めた『マグヌス・オプス』。鮮烈な真紅のブリリアント宝石。",
    },
    {
      id: "orphic_egg", tier: 3, name: "星辰の創世球", cat: "創世", price: 4600,
      shape: "egg", c1: "#fff0a8", c2: "#3b1d7a", glow: "#ffe68a",
      ideal: ["astra", "astra", "ignis"],
      hint: "二重の星辰に業火の鼓動を灯すとき、新たな宇宙の卵が孵る。",
      desc: "天球の殻の中心で賢者の石が恒星として燃え続ける、夜の錬金術師の究極秘宝。",
    },
  ];

  const ITEMS = {};
  MASTERPIECES.forEach((m) => { ITEMS[m.id] = m; });

  // 工房の改装アップグレード
  const UPGRADES = [
    {
      id: "luck", name: "炉の星火（高ランク率）", maxLv: 6,
      costs: [0, 260, 750, 2000, 5200, 14000],
      titles: ["種火", "蒼炎炉", "紫紺炉", "白金炉", "星火炉", "太陽の炉心"],
      desc: "A・Sランクの排出率と、上位傑作への「飛び級大当たり」率が上昇。",
    },
    {
      id: "variant", name: "プリズム螺旋管（変異率）", maxLv: 6,
      costs: [0, 340, 960, 2600, 6800, 18000],
      titles: ["粗硝子管", "精製管", "白銀螺旋", "黄金螺旋", "極光共鳴管", "万華鏡天球管"],
      desc: "黄金脈・双晶・星雲・漆黒エクリプス・極光プリズムの発現率が大幅上昇。",
    },
    {
      id: "carat", name: "結晶加圧釜（特大カラット）", maxLv: 5,
      costs: [0, 300, 880, 2400, 6500],
      titles: ["常圧釜", "加圧釜", "深海圧釜", "臨界結晶釜", "超重力炉"],
      desc: "平均カラットと【特大】【規格外】の巨大結晶が出る確率が上昇（査定額も倍増）。",
    },
    {
      id: "batch", name: "三連同時精製（連続割り）", maxLv: 2,
      costs: [0, 1200],
      titles: ["単発精製 (×1)", "三連精製解禁 (×3)"],
      desc: "1回のボタンで3つの黒曜スラグを同時精製し、連続でパキパキ割りまくれます。",
    },
    {
      id: "cabinet", name: "標本棚の増築", maxLv: 5,
      costs: [0, 220, 620, 1600, 4200],
      titles: ["木棚 (30)", "硝子棚 (50)", "黒檀棚 (80)", "王宮書庫 (120)", "驚異の部屋 (180)"],
      caps: [30, 50, 80, 120, 180],
      desc: "お気に入りの色違いや特大個体を飾る標本棚の収容枠を拡張します。",
    },
  ];

  // =========================================================
  // 6次元ベクトル化 ＆ ジオード級ランダム抽選エンジン
  // =========================================================
  function dropsToVec(drops) {
    const v = [0, 0, 0, 0, 0, 0];
    drops.forEach((id) => {
      const e = ESSENCE_MAP[id];
      if (e) v[e.idx] += 1;
    });
    const norm = Math.hypot(...v) || 1;
    return v.map((x) => x / norm);
  }

  function dot6(a, b) {
    let s = 0;
    for (let i = 0; i < 6; i++) s += a[i] * b[i];
    return s;
  }

  function sameMultiset(a, b) {
    const sa = [...a].sort().join("|");
    const sb = [...b].sort().join("|");
    return sa === sb;
  }

  function countOverlap(a, b) {
    const map = {};
    a.forEach((x) => { map[x] = (map[x] || 0) + 1; });
    let hit = 0;
    b.forEach((x) => { if (map[x] > 0) { map[x]--; hit++; } });
    return hit;
  }

  const IDEAL_VECS = {};
  MASTERPIECES.forEach((m) => { IDEAL_VECS[m.id] = dropsToVec(m.ideal); });

  function getDropsCost(drops) {
    return drops.reduce((sum, id) => sum + (ESSENCE_MAP[id]?.cost || 10), 0);
  }

  // 3滴を入れた時の「惜しいヒント／予感」解析（答えは明かさずワクワクを煽る）
  function analyzeBlendHint(drops, unlockedEssences, dex) {
    if (drops.length < 3) return { whisper: "原液を3滴垂らして調合", spark: false };

    const exact = MASTERPIECES.find((m) => sameMultiset(drops, m.ideal));
    if (exact) {
      return dex[exact.id]
        ? { whisper: `強い共鳴：${exact.name}の気配（揺らぎ・変異あり）`, spark: false }
        : { whisper: "✧ 未知の傑作が強く脈動している…！", spark: true };
    }

    // 未発見の傑作に対して2滴一致しているかチェック（惜しい！）
    const nearUndiscovered = MASTERPIECES.find((m) =>
      !dex[m.id] &&
      m.ideal.every((eid) => unlockedEssences.includes(eid)) &&
      countOverlap(drops, m.ideal) === 2
    );
    if (nearUndiscovered) {
      return { whisper: "✧ 惜しい！未知の傑作まであと1滴の気配…", spark: true };
    }

    return { whisper: "混沌の配合：何が飛び出すか分からない…", spark: false };
  }

  // 割った後に「惜しいヒント」を返す（未発見と2滴一致していた場合）
  function getPostCrackHint(drops, resultId, unlockedEssences, dex) {
    const near = MASTERPIECES.find((m) =>
      m.id !== resultId &&
      !dex[m.id] &&
      m.ideal.every((eid) => unlockedEssences.includes(eid)) &&
      countOverlap(drops, m.ideal) === 2
    );
    if (!near) return null;
    // 足りない1滴を特定して囁く
    const copy = [...drops];
    let missingId = null;
    for (const req of near.ideal) {
      const idx = copy.indexOf(req);
      if (idx >= 0) copy.splice(idx, 1);
      else missingId = req;
    }
    const missName = missingId ? ESSENCE_MAP[missingId].name : "未知の原液";
    return `炉の囁き：「惜しい…この配合にあと1滴『${missName}』が加われば、まだ見ぬ傑作へ届く気配がする」`;
  }

  // ジオード級ランダム抽選：傑作種＋品質ランク＋色違い変異＋カラットサイズ
  function rollGeodeSpecimen(drops, ctx) {
    const { unlockedEssences, upgrades, synergy, isFever } = ctx;
    const luckLv = upgrades.luck || 0;
    const varLv = upgrades.variant || 0;
    const caratLv = upgrades.carat || 0;

    const inputVec = dropsToVec(drops);
    const hasHighTierEssence = drops.some((id) => id === "astra" || id === "ignis" || id === "aqua");

    // 1. 傑作9種からの確率抽選（ソフトマックス＋低確率の飛び級大当たり）
    const eligible = MASTERPIECES.filter((m) => {
      // 解放済み原液で作れる種はすべて候補。さらに未解放でも1段階先なら超低確率飛び級の可能性あり
      const reqUnlocked = m.ideal.every((eid) => unlockedEssences.includes(eid));
      return reqUnlocked || (m.tier === 2 && unlockedEssences.length >= 3);
    });

    const scored = eligible.map((m) => {
      const sim = dot6(inputVec, IDEAL_VECS[m.id]);
      const exactBonus = sameMultiset(drops, m.ideal) ? 0.62 : 0;
      const unlockedAll = m.ideal.every((eid) => unlockedEssences.includes(eid));
      // 未解放上位種への「奇跡の飛び級」は超低ウェイトに抑える
      const leapPenalty = unlockedAll ? 0 : -1.15;
      const tierAdj = !hasHighTierEssence && m.tier >= 2 ? -0.45 : 0;
      return { m, score: sim + exactBonus + leapPenalty + tierAdj, isLeap: !unlockedAll };
    });

    // ジオードらしいランダム幅を保つ温度パラメータ（0.24）
    const temp = 0.24;
    const maxS = Math.max(...scored.map((x) => x.score));
    const weights = scored.map((x) => {
      let w = Math.exp((x.score - maxS) / temp);
      if (x.isLeap) w *= (0.04 + luckLv * 0.015 + (isFever ? 0.04 : 0));
      return w;
    });
    const wSum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * wSum;
    let picked = scored[0];
    for (let i = 0; i < scored.length; i++) {
      r -= weights[i];
      if (r <= 0) { picked = scored[i]; break; }
    }
    const item = picked.m;

    // 2. 品質ランク抽選（S〜E：大幅ランダム＋強化＆紅月補正）
    const sBonus = luckLv * 0.022 + (synergy.sRateBonus || 0) + (isFever ? 0.06 : 0);
    const aBonus = luckLv * 0.032 + (isFever ? 0.08 : 0);
    const rr = Math.random();
    let rankKey = "C";
    if (rr < 0.045 + sBonus) rankKey = "S";
    else if (rr < 0.17 + sBonus + aBonus) rankKey = "A";
    else if (rr < 0.42 + aBonus * 0.6) rankKey = "B";
    else if (rr < 0.74) rankKey = "C";
    else if (rr < 0.92) rankKey = "D";
    else rankKey = "E";

    const rInfo = RANK_MAP[rankKey];
    const purity = Number((rInfo.minP + Math.random() * (rInfo.maxP - rInfo.minP)).toFixed(1));

    // 3. 見た目激変レア変異抽選（通常〜極光プリズム）
    const rareMult = 1 + varLv * 0.34 + (synergy.variantMultBonus || 0) + (isFever ? 0.85 : 0) + (rankKey === "S" ? 0.45 : 0);
    const vWeights = VARIANTS.map((v) => (v.id === "normal" ? v.weight : v.weight * rareMult));
    const vSum = vWeights.reduce((a, b) => a + b, 0);
    let vr = Math.random() * vSum;
    let variant = VARIANTS[0];
    for (let i = 0; i < VARIANTS.length; i++) {
      vr -= vWeights[i];
      if (vr <= 0) { variant = VARIANTS[i]; break; }
    }

    // 4. カラット（サイズ）抽選：対数分布で稀に 50ct【特大】／85ct【規格外】が出る！
    const u = Math.random();
    const bigShift = caratLv * 0.035 + (isFever ? 0.03 : 0);
    let carat;
    let sizeTag = null;
    let scale3D = 1.0;

    if (u < 0.015 + bigShift * 0.35) {
      carat = 80 + Math.random() * 19.9;
      sizeTag = "規格外";
      scale3D = 1.34;
    } else if (u < 0.085 + bigShift) {
      carat = 42 + Math.random() * 37.9;
      sizeTag = "特大";
      scale3D = 1.20;
    } else if (u < 0.28) {
      carat = 18 + Math.random() * 23.9;
      sizeTag = "大粒";
      scale3D = 1.08;
    } else if (u > 0.94) {
      carat = 1.0 + Math.random() * 2.5;
      sizeTag = "極小精巧";
      scale3D = 0.82;
    } else {
      carat = 4.0 + Math.random() * 14.0;
      scale3D = 0.96 + ((carat - 4) / 14) * 0.1;
    }
    carat = Number(carat.toFixed(1));

    // カラット価値倍率（巨大個体は爆高値！）
    const caratMult = sizeTag === "規格外" ? 3.2 : sizeTag === "特大" ? 2.0 : sizeTag === "大粒" ? 1.35 : sizeTag === "極小精巧" ? 1.5 : 1.0;

    // 5. 黒曜スラグを叩いた時の予兆段階＆逆転昇格フラグ
    // auraTier: 0=白, 1=青, 2=紫, 3=金, 4=虹
    let finalAura = 0;
    if (variant.id === "aurora" || variant.id === "eclipse" || item.tier === 3 && rankKey === "S") finalAura = 4;
    else if (rankKey === "S" || variant.id === "nebula" || sizeTag === "規格外") finalAura = 3;
    else if (rankKey === "A" || variant.id !== "normal" || sizeTag === "特大") finalAura = 2;
    else if (rankKey === "B") finalAura = 1;

    // 2打目で光の色が跳ね上がる「逆転予兆」（高レア時に約60%で発生）
    let initialAura = finalAura;
    let hasReversal = false;
    if (finalAura >= 2 && Math.random() < 0.62) {
      initialAura = Math.max(0, finalAura - 2);
      hasReversal = true;
    }

    return {
      itemId: item.id,
      rank: rankKey,
      purity,
      variant: variant.id,
      carat,
      sizeTag,
      scale3D,
      caratMult,
      isLeap: picked.isLeap,
      initialAura,
      finalAura,
      hasReversal,
    };
  }

  return {
    RANKS,
    RANK_MAP,
    ESSENCES,
    ESSENCE_MAP,
    VARIANTS,
    VARIANT_MAP,
    MASTERPIECES,
    ITEMS,
    UPGRADES,
    getDropsCost,
    analyzeBlendHint,
    getPostCrackHint,
    rollGeodeSpecimen,
  };
})();
