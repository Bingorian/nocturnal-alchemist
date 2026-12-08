/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v8.0
   Complete Master Data:
     - 9 Grand Masterpieces + 3 Hidden Tier 4 Artifacts (Inherited Synthesis)
     - 6 Size Tiers (Micro ~ Mythic 100ct+) & Double Variants
     - 5x5 Altar Bingo Boards (Surface 25 + Abyss 25)
     - 5-Stage 3D Atelier Renovation Milestones
   ========================================================= */

window.GAME_DATA = (() => {
  // 1. 品質ランク（E〜S）
  const RANKS = [
    { key: "S", score: 6, mult: 5.5, minP: 97.0, maxP: 99.9, color: "#fae298", label: "至高", desc: "全PERFECT(9/9)が基本条件となる最高峰の刻印。" },
    { key: "A", score: 5, mult: 2.8, minP: 86.0, maxP: 96.9, color: "#dca8ff", label: "極上", desc: "共鳴8/9以上で狙える王宮献上クラス。" },
    { key: "B", score: 4, mult: 1.75,minP: 68.0, maxP: 85.9, color: "#7dd8ff", label: "上質", desc: "共鳴6〜7/9で安定して生まれる高品質標本。" },
    { key: "C", score: 3, mult: 1.15,minP: 48.0, maxP: 67.9, color: "#75e8b8", label: "良質", desc: "標準的な仕上がりの結晶。" },
    { key: "D", score: 2, mult: 0.8, minP: 26.0, maxP: 47.9, color: "#b5bfd4", label: "粗製", desc: "共鳴がずれて不純物が残った個体。" },
    { key: "E", score: 1, mult: 0.5, minP: 10.0, maxP: 25.9, color: "#7c8496", label: "不純", desc: "共鳴失敗で歪んだ結晶。" },
  ];
  const RANK_MAP = {};
  RANKS.forEach((r, idx) => { RANK_MAP[r.key] = { ...r, idx }; });

  // 2. カラット＆サイズ等級（ガイド解説と抽選ロジック共通）
  const SIZE_TIERS = [
    { id: "mythic", name: "神話級",   range: "100.0〜249.9 ct", mult: 5.0,  scale3D: 1.38, pillCls: "pill-aurora",  desc: "禁断の継承錬成（生贄触媒）でのみ生まれる超巨大な神話サイズ。" },
    { id: "extra",  name: "規格外",   range: "80.0〜99.9 ct",   mult: 3.2,  scale3D: 1.30, pillCls: "pill-eclipse", desc: "通常の限界に迫る巨大結晶。滅多に出ない大当たりサイズ。" },
    { id: "huge",   name: "特大",     range: "42.0〜79.9 ct",   mult: 2.0,  scale3D: 1.18, pillCls: "pill-gold",    desc: "手のひらに余る堂々たるサイズ。査定額が2倍に跳ね上がる。" },
    { id: "large",  name: "大粒",     range: "18.0〜41.9 ct",   mult: 1.35, scale3D: 1.08, pillCls: "pill-vec",     desc: "見栄えの良い大きめの結晶。" },
    { id: "normal", name: "標準",     range: "3.6〜17.9 ct",    mult: 1.0,  scale3D: 1.00, pillCls: "",             desc: "最も一般的な標準サイズ。" },
    { id: "micro",  name: "極小精巧", range: "1.0〜3.5 ct",     mult: 1.5,  scale3D: 0.84, pillCls: "pill-var",     desc: "実は希少な極小サイズ。精巧な細工美として逆に1.5倍査定がつく。" },
  ];
  const SIZE_MAP = {};
  SIZE_TIERS.forEach((s) => { SIZE_MAP[s.id] = s; });

  // 3. 6種の原材料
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

  // 4. ドラフト原液の特性
  const MODS = [
    { id: "none",   name: "標準", weight: 54, desc: "追加効果なしの標準原液。" },
    { id: "dense",  name: "濃密", weight: 15, desc: "S・Aランクの当選確率を大きく底上げ。" },
    { id: "prism",  name: "異彩", weight: 11, desc: "色違いレア変異の発現率 ×2.3倍。" },
    { id: "giant",  name: "巨晶", weight: 9,  desc: "特大・規格外・神話級カラットの排出率UP。" },
    { id: "ascend", name: "昇華", weight: 7,  desc: "高Tier結晶化に必要な共鳴スコア条件を1点緩和。" },
    { id: "star",   name: "星導", weight: 4,  desc: "3連目押しのPERFECT判定幅をわずかに拡大。" },
  ];
  const MOD_MAP = {};
  MODS.forEach((m) => { MOD_MAP[m.id] = m; });

  // 5. 見た目激変レア変異（継承錬成で2つ同時＝二重変異あり！）
  const VARIANTS = [
    { id: "normal",  name: "通常",           rarity: "基本",   mult: 1.0, weight: 760, pillCls: "",             desc: "素材本来の澄んだ色彩を宿す標準個体。" },
    { id: "gilded",  name: "黄金脈",         rarity: "希少",   mult: 2.3, weight: 108, pillCls: "pill-gold",    desc: "結晶全体に金粉と黄金の光沢が宿る希少変異。" },
    { id: "twin",    name: "双晶構造",       rarity: "希少",   mult: 2.8, weight: 68,  pillCls: "pill-vec",     desc: "大小2つの結晶が寄り添って育つ双子構造。" },
    { id: "nebula",  name: "星雲内包",       rarity: "激レア", mult: 3.7, weight: 38,  pillCls: "pill-var",     desc: "紫紺の星屑と霧が周囲に漂う幻想変異。" },
    { id: "eclipse", name: "漆黒エクリプス", rarity: "超希少", mult: 5.8, weight: 18,  pillCls: "pill-eclipse", desc: "本体が漆黒へ反転し深紅の閃光を放つ異端変異。" },
    { id: "aurora",  name: "極光プリズム",   rarity: "幻",     mult: 9.5, weight: 8,   pillCls: "pill-aurora",  desc: "七色のオーロラ干渉を纏い色が移ろう奇跡個体。" },
  ];
  const VARIANT_MAP = {};
  VARIANTS.forEach((v) => { VARIANT_MAP[v.id] = v; });

  // 6. 九大傑作（Tier 1〜3）＋ 禁断の秘宝3種（Tier 4・継承錬成限定）
  const MASTERPIECES = [
    {
      id: "amethyst_cluster", tier: 1, name: "紫水晶の群晶", cat: "鉱物", price: 82,
      shape: "crystal", c1: "#b552ff", c2: "#3b0a75", glow: "#c97aff",
      ideal: ["flora", "mineral", "mineral"],
      hint: "花露×1 ＋ 石英×2",
      desc: "玄武岩の母岩から紫の六角柱が放射状に咲き誇る天然クラスター標本。",
    },
    {
      id: "rose_perfume", tier: 1, name: "薔薇の結晶香水", cat: "香水", price: 90,
      shape: "bottle", c1: "#ff336d", c2: "#6b0624", glow: "#ff5c8a",
      ideal: ["flora", "flora", "amber"],
      hint: "花露×2 ＋ 琥珀×1",
      desc: "多面カットの硝子瓶に深紅の夜露を閉じ込めた宮廷秘蔵の香水。",
    },
    {
      id: "fossil_amber", tier: 1, name: "太古の封入琥珀", cat: "樹脂", price: 98,
      shape: "amber", c1: "#ff9d1c", c2: "#6e2602", glow: "#ffbc42",
      ideal: ["amber", "amber", "mineral"],
      hint: "琥珀×2 ＋ 石英×1",
      desc: "太古の黄金シダを完璧な透明度で封じ込めた磨き琥珀スタンド。",
    },
    {
      id: "lunar_pearl", tier: 2, name: "深海真珠のオーブ", cat: "海", price: 320,
      shape: "orb", c1: "#38d9ff", c2: "#0a3875", glow: "#6ee8ff",
      ideal: ["aqua", "aqua", "flora"],
      hint: "深海×2 ＋ 花露×1（共鳴7点以上）",
      desc: "三日月の真鍮台座に抱かれ、月光と蒼い潮が揺らぐ虹彩真珠。",
    },
    {
      id: "azure_prism", tier: 2, name: "蒼炎のプリズム", cat: "光", price: 540,
      shape: "prism", c1: "#298dff", c2: "#0d1570", glow: "#5cb2ff",
      ideal: ["ignis", "aqua", "mineral"],
      hint: "業火＋深海＋石英（共鳴7点以上）",
      desc: "熱い炎と冷たい海が両剣結晶へ凍りつき、天文枠に収められた分光石。",
    },
    {
      id: "solar_gold", tier: 2, name: "太陽の純金結晶", cat: "金属", price: 740,
      shape: "ingot", c1: "#ffd230", c2: "#8f4200", glow: "#ffe066",
      ideal: ["ignis", "ignis", "amber"],
      hint: "業火×2 ＋ 琥珀×1（共鳴7点以上）",
      desc: "暗い母岩から幾何学的な24金キューブが群生した暁光の純金標本。",
    },
    {
      id: "mini_galaxy", tier: 3, name: "硝子の中の小銀河", cat: "天体", price: 2400,
      shape: "cosmos", c1: "#5ea8ff", c2: "#101252", glow: "#80bfff",
      ideal: ["astra", "aqua", "mineral"],
      hint: "星辰＋深海＋石英＋特性原液（共鳴8点以上）",
      desc: "硝子天球の中で紫紺の星雲と無数の星粒、環付き惑星が自転する小宇宙。",
    },
    {
      id: "philosopher_stone", tier: 3, name: "賢者の石", cat: "大業", price: 3400,
      shape: "stone", c1: "#ff1744", c2: "#570212", glow: "#ff3d63",
      ideal: ["astra", "ignis", "flora"],
      hint: "星辰＋業火＋花露＋特性原液（共鳴8点以上）",
      desc: "ゴシック4本爪の聖遺物台座に鎮座する、内燃核を持つ真紅の大業宝石。",
    },
    {
      id: "orphic_egg", tier: 3, name: "星辰の創世球", cat: "創世", price: 7800,
      shape: "egg", c1: "#ffe570", c2: "#2a0e66", glow: "#ffea8a",
      ideal: ["astra", "astra", "ignis"],
      hint: "星辰×2＋業火＋特性原液（全PERFECT 9/9）",
      desc: "透かし金細工の宇宙卵の中心で賢者の石が恒星として燃える究極秘宝。",
    },
    // --- 禁断の継承錬成限定：Tier 4 隠し秘宝（3種） ---
    {
      id: "chronos_astrolabe", tier: 4, secret: true, name: "永劫のクロノス天球", cat: "禁断", price: 16500,
      shape: "astrolabe", c1: "#5ceeff", c2: "#19106b", glow: "#88f2ff",
      sacrificeReq: "mini_galaxy", needEssence: "astra", reqScore: 8,
      ideal: ["astra", "aqua", "mineral"],
      hint: "『硝子の中の小銀河』を生贄触媒にし、星辰を含む3本で共鳴8点以上。",
      desc: "小銀河を時の歯車と多層真鍮天球儀へ封じ込めた、時間を司る禁断の時計宇宙。",
    },
    {
      id: "crimson_grail", tier: 4, secret: true, name: "紅蓮の聖杯", cat: "禁断", price: 22000,
      shape: "grail", c1: "#ff1c4a", c2: "#4d0210", glow: "#ff476c",
      sacrificeReq: "philosopher_stone", needEssence: "ignis", reqScore: 8,
      ideal: ["astra", "ignis", "flora"],
      hint: "『賢者の石』を生贄触媒にし、業火を含む3本で共鳴8点以上。",
      desc: "賢者の石を溶かし黄金の聖杯へ注いだ不老不死の霊器。溢れる深紅の雫が宙を舞う。",
    },
    {
      id: "abyssal_crown", tier: 4, secret: true, name: "深淵の星冠", cat: "禁断", price: 38000,
      shape: "crown", c1: "#ffe680", c2: "#280b5e", glow: "#fff0a8",
      sacrificeReq: "orphic_egg", needEssence: "astra", reqScore: 9,
      ideal: ["astra", "astra", "ignis"],
      hint: "『星辰の創世球』を生贄触媒にし、星辰を含む3本で全PERFECT(9/9)。",
      desc: "創世球の星光を六芒の黄金王冠へ鍛え上げた、夜の錬金術師の頂点たる王冠。",
    },
  ];

  const ITEMS = {};
  MASTERPIECES.forEach((m) => { ITEMS[m.id] = m; });

  // 7. 3D工房リノベーション段階（ビンゴ達成列数で自動アップグレード！）
  const RENOVATION_STAGES = [
    { lv: 0, needLines: 0,  showcaseSlots: 3, name: "古びた石の錬成室",     desc: "オークの作業台と蜜蝋燭だけの静かな工房（奥棚 3枠）。" },
    { lv: 1, needLines: 1,  showcaseSlots: 3, name: "月光窓の錬成室",       desc: "奥の石壁にゴシック・ステンドグラス窓が開き、蒼白い月光が差し込む。" },
    { lv: 2, needLines: 3,  showcaseSlots: 3, name: "蒼炎燭台の錬成室",     desc: "作業台の両脇に宙へ浮く魔法燭台が現れ、神秘的な蒼い炎が灯る。" },
    { lv: 3, needLines: 6,  showcaseSlots: 6, name: "王宮六枠ギャラリー工房", desc: "奥の標本棚が二段・6枠の王宮ガラスケースへ拡張！特別展示も6枠解禁！" },
    { lv: 4, needLines: 10, showcaseSlots: 6, name: "黒大理石の大錬金殿堂", desc: "作業台が黒大理石×金象嵌へ生まれ変わり、頭上から星屑シャンデリアが降り注ぐ。" },
  ];

  function getRenovationInfo(totalLines) {
    let cur = RENOVATION_STAGES[0];
    for (const st of RENOVATION_STAGES) if (totalLines >= st.needLines) cur = st;
    const next = RENOVATION_STAGES[cur.lv + 1] || null;
    return { cur, next };
  }

  // 8. 5×5 納品ビンゴ祭壇（表：試練の石板25マス ／ 裏：深淵の石板25マス）
  const BINGO_LINES = [
    [0,1,2,3,4], [5,6,7,8,9], [10,11,12,13,14], [15,16,17,18,19], [20,21,22,23,24],
    [0,5,10,15,20], [1,6,11,16,21], [2,7,12,17,22], [3,8,13,18,23], [4,9,14,19,24],
    [0,6,12,18,24], [4,8,12,16,20],
  ];

  const rankGte = (sp, minKey) => (RANK_MAP[sp.rank]?.score || 0) >= (RANK_MAP[minKey]?.score || 0);
  const hasVar = (sp, vid) => sp.variant === vid || sp.variant2 === vid;
  const hasAnyRareVar = (sp) => (sp.variant && sp.variant !== "normal") || Boolean(sp.variant2);

  const BINGO_BOARDS = {
    surface: {
      id: "surface",
      name: "表の祭壇（試練の石板）",
      lineReward: 450,
      cells: [
        { id: "s0",  short: "紫水晶\nC以上",    desc: "『紫水晶の群晶』のランクC以上を納品",          check: (sp) => sp.itemId === "amethyst_cluster" && rankGte(sp, "C") },
        { id: "s1",  short: "薔薇香水\nB以上",  desc: "『薔薇の結晶香水』のランクB以上を納品",        check: (sp) => sp.itemId === "rose_perfume" && rankGte(sp, "B") },
        { id: "s2",  short: "大粒\n18ct以上",   desc: "18.0ct以上の標本（大粒・特大など）を納品",     check: (sp) => sp.carat >= 18 },
        { id: "s3",  short: "封入琥珀\nB以上",  desc: "『太古の封入琥珀』のランクB以上を納品",        check: (sp) => sp.itemId === "fossil_amber" && rankGte(sp, "B") },
        { id: "s4",  short: "黄金脈\n変異",     desc: "変異『黄金脈』を持つ標本を納品",               check: (sp) => hasVar(sp, "gilded") },

        { id: "s5",  short: "共鳴\n7点以上",    desc: "3連目押しの共鳴スコア7/9以上の標本を納品",     check: (sp) => (sp.timingScore || 0) >= 7 },
        { id: "s6",  short: "深海真珠\nB以上",  desc: "『深海真珠のオーブ』のランクB以上を納品",      check: (sp) => sp.itemId === "lunar_pearl" && rankGte(sp, "B") },
        { id: "s7",  short: "双晶構造\n変異",   desc: "変異『双晶構造』を持つ標本を納品",             check: (sp) => hasVar(sp, "twin") },
        { id: "s8",  short: "Aランク\n以上",    desc: "ランクA以上の標本（種類不問）を納品",          check: (sp) => rankGte(sp, "A") },
        { id: "s9",  short: "極小精巧\n3.5ct↓", desc: "3.5ct以下の『極小精巧』サイズ標本を納品",      check: (sp) => sp.carat <= 3.5 },

        { id: "s10", short: "蒼炎石\nB以上",    desc: "『蒼炎のプリズム』のランクB以上を納品",        check: (sp) => sp.itemId === "azure_prism" && rankGte(sp, "B") },
        { id: "s11", short: "特大\n42ct以上",   desc: "42.0ct以上の『特大』サイズ以上を納品",         check: (sp) => sp.carat >= 42 },
        { id: "s12", short: "★Sランク\n至高",   desc: "ランクSの至高標本（種類不問）を納品",          check: (sp) => sp.rank === "S" },
        { id: "s13", short: "太陽純金\nB以上",  desc: "『太陽の純金結晶』のランクB以上を納品",        check: (sp) => sp.itemId === "solar_gold" && rankGte(sp, "B") },
        { id: "s14", short: "星雲内包\n変異",   desc: "変異『星雲内包』を持つ標本を納品",             check: (sp) => hasVar(sp, "nebula") },

        { id: "s15", short: "全PERFECT\n9/9",   desc: "3回すべてPERFECT(9/9)で錬成した標本を納品",    check: (sp) => (sp.timingScore || 0) >= 9 },
        { id: "s16", short: "小銀河\n発見",     desc: "Tier 3『硝子の中の小銀河』を納品",             check: (sp) => sp.itemId === "mini_galaxy" },
        { id: "s17", short: "査定\n1,500G+",    desc: "基本査定額（納品時）1,500G以上の標本を納品",   check: (sp, price) => price >= 1500 },
        { id: "s18", short: "賢者の石\n発見",   desc: "Tier 3『賢者の石』を納品",                     check: (sp) => sp.itemId === "philosopher_stone" },
        { id: "s19", short: "Tier2\nA以上",     desc: "Tier 2標本（真珠・蒼炎・純金）のA以上を納品",  check: (sp) => ITEMS[sp.itemId]?.tier === 2 && rankGte(sp, "A") },

        { id: "s20", short: "継承錬成\n標本",   desc: "生贄触媒を使って継承錬成した標本を納品",       check: (sp) => Boolean(sp.isInherited) },
        { id: "s21", short: "漆黒 or\n極光",    desc: "『漆黒エクリプス』または『極光プリズム』を納品",check: (sp) => hasVar(sp, "eclipse") || hasVar(sp, "aurora") },
        { id: "s22", short: "創世球\n発見",     desc: "Tier 3『星辰の創世球』を納品",                 check: (sp) => sp.itemId === "orphic_egg" },
        { id: "s23", short: "規格外\n80ct+",    desc: "80.0ct以上の『規格外』または『神話級』を納品", check: (sp) => sp.carat >= 80 },
        { id: "s24", short: "レア変異\nA以上",  desc: "任意のレア変異つきランクA以上を納品",          check: (sp) => hasAnyRareVar(sp) && rankGte(sp, "A") },
      ],
    },
    abyss: {
      id: "abyss",
      name: "裏の祭壇（深淵の石板）",
      lineReward: 4500,
      cells: [
        { id: "a0",  short: "紫水晶\nSランク",  desc: "『紫水晶の群晶』のランクSを納品",              check: (sp) => sp.itemId === "amethyst_cluster" && sp.rank === "S" },
        { id: "a1",  short: "二重変異\n初達成", desc: "2つの変異を併せ持つ『二重変異』標本を納品",    check: (sp) => Boolean(sp.variant2) },
        { id: "a2",  short: "薔薇香水\nSランク",desc: "『薔薇の結晶香水』のランクSを納品",            check: (sp) => sp.itemId === "rose_perfume" && sp.rank === "S" },
        { id: "a3",  short: "神話級\n100ct+",   desc: "100.0ct以上の『神話級』標本を納品",            check: (sp) => sp.carat >= 100 },
        { id: "a4",  short: "封入琥珀\nSランク",desc: "『太古の封入琥珀』のランクSを納品",            check: (sp) => sp.itemId === "fossil_amber" && sp.rank === "S" },

        { id: "a5",  short: "漆黒\nA以上",      desc: "『漆黒エクリプス』のランクA以上を納品",        check: (sp) => hasVar(sp, "eclipse") && rankGte(sp, "A") },
        { id: "a6",  short: "深海真珠\nSランク",desc: "『深海真珠のオーブ』のランクSを納品",          check: (sp) => sp.itemId === "lunar_pearl" && sp.rank === "S" },
        { id: "a7",  short: "蒼炎石\nSランク",  desc: "『蒼炎のプリズム』のランクSを納品",            check: (sp) => sp.itemId === "azure_prism" && sp.rank === "S" },
        { id: "a8",  short: "太陽純金\nSランク",desc: "『太陽の純金結晶』のランクSを納品",            check: (sp) => sp.itemId === "solar_gold" && sp.rank === "S" },
        { id: "a9",  short: "極光\nA以上",      desc: "『極光プリズム』のランクA以上を納品",          check: (sp) => hasVar(sp, "aurora") && rankGte(sp, "A") },

        { id: "a10", short: "クロノス\n天球",   desc: "禁断Tier 4『永劫のクロノス天球』を納品",       check: (sp) => sp.itemId === "chronos_astrolabe" },
        { id: "a11", short: "小銀河\n変異つき", desc: "レア変異つきの『硝子の中の小銀河』を納品",     check: (sp) => sp.itemId === "mini_galaxy" && hasAnyRareVar(sp) },
        { id: "a12", short: "★深淵の\n星冠",   desc: "禁断Tier 4『深淵の星冠』を納品",               check: (sp) => sp.itemId === "abyssal_crown" },
        { id: "a13", short: "賢者の石\n変異",   desc: "レア変異つきの『賢者の石』を納品",             check: (sp) => sp.itemId === "philosopher_stone" && hasAnyRareVar(sp) },
        { id: "a14", short: "紅蓮の\n聖杯",     desc: "禁断Tier 4『紅蓮の聖杯』を納品",               check: (sp) => sp.itemId === "crimson_grail" },

        { id: "a15", short: "査定\n25,000G+",   desc: "査定額 25,000G 以上の標本を納品",              check: (sp, price) => price >= 25000 },
        { id: "a16", short: "二重変異\nA以上",  desc: "二重変異つきのランクA以上を納品",              check: (sp) => Boolean(sp.variant2) && rankGte(sp, "A") },
        { id: "a17", short: "創世球\nSランク",  desc: "『星辰の創世球』のランクSを納品",              check: (sp) => sp.itemId === "orphic_egg" && sp.rank === "S" },
        { id: "a18", short: "神話級\n変異つき", desc: "100ct以上の神話級＋レア変異を納品",            check: (sp) => sp.carat >= 100 && hasAnyRareVar(sp) },
        { id: "a19", short: "査定\n100,000G+",  desc: "査定額 100,000G 以上の伝説標本を納品",         check: (sp, price) => price >= 100000 },

        { id: "a20", short: "極光\nSランク",    desc: "『極光プリズム』のランクSを納品",              check: (sp) => hasVar(sp, "aurora") && sp.rank === "S" },
        { id: "a21", short: "Tier4\n変異つき",  desc: "禁断Tier 4秘宝のレア変異つきを納品",           check: (sp) => ITEMS[sp.itemId]?.tier === 4 && hasAnyRareVar(sp) },
        { id: "a22", short: "二重変異\nSランク",desc: "二重変異つきのランクSを納品",                  check: (sp) => Boolean(sp.variant2) && sp.rank === "S" },
        { id: "a23", short: "Tier4\nSランク",   desc: "禁断Tier 4秘宝のランクSを納品",                check: (sp) => ITEMS[sp.itemId]?.tier === 4 && sp.rank === "S" },
        { id: "a24", short: "漆黒×極光\n奇跡",  desc: "漆黒エクリプスと極光プリズムの二重変異を納品", check: (sp) => hasVar(sp, "eclipse") && hasVar(sp, "aurora") },
      ],
    },
  };

  function getCompletedBingoLines(filledMap, boardId) {
    const board = BINGO_BOARDS[boardId];
    if (!board) return [];
    const doneLines = [];
    BINGO_LINES.forEach((idxs, lineIdx) => {
      if (idxs.every((i) => Boolean(filledMap[board.cells[i].id]))) doneLines.push(lineIdx);
    });
    return doneLines;
  }

  // 9. 工房アップグレード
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
      desc: "平均カラットと【特大】【規格外】【神話級】の巨大結晶が出る確率が上昇。",
    },
    {
      id: "cabinet", name: "標本棚の増築", maxLv: 5,
      costs: [0, 240, 660, 1700, 4400],
      titles: ["木棚 (30)", "硝子棚 (50)", "黒檀棚 (80)", "王宮書庫 (120)", "驚異の部屋 (180)"],
      caps: [30, 50, 80, 120, 180],
      desc: "標本棚の収容枠を拡張します。",
    },
  ];

  // =========================================================
  // ドラフト・配合解析・継承錬成評価
  // =========================================================
  let draftUidSeq = Date.now();
  function generateDraftPool(unlockedEssences, luckLv = 0) {
    const pool = unlockedEssences.filter((id) => ESSENCE_MAP[id]);
    const list = [];
    const essWeights = pool.map((id) => (id === "astra" ? 15 : id === "ignis" ? 21 : id === "aqua" ? 26 : 34));
    const essSum = essWeights.reduce((a, b) => a + b, 0);

    const modBonus = 1 + luckLv * 0.24;
    const modWeights = MODS.map((m) => (m.id === "none" ? m.weight : m.weight * modBonus));
    const modSum = modWeights.reduce((a, b) => a + b, 0);

    for (let i = 0; i < 6; i++) {
      let er = Math.random() * essSum, essId = pool[0];
      for (let k = 0; k < pool.length; k++) { er -= essWeights[k]; if (er <= 0) { essId = pool[k]; break; } }
      let mr = Math.random() * modSum, modId = "none";
      for (let j = 0; j < MODS.length; j++) { mr -= modWeights[j]; if (mr <= 0) { modId = MODS[j].id; break; } }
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

  const getDropsCost = (pickedDrafts) => pickedDrafts.reduce((s, d) => s + (ESSENCE_MAP[d.essId]?.cost || 10), 0);

  function analyzeBlendHint(pickedDrafts, unlockedEssences, dex, sacrificeSp = null) {
    if (pickedDrafts.length < 3) return { whisper: "今夜の入荷から3本を選択", spark: false };
    const drops = pickedDrafts.map((d) => d.essId);

    // 禁断のTier 4 予兆チェック
    if (sacrificeSp) {
      const secretHit = MASTERPIECES.find((m) =>
        m.tier === 4 && m.sacrificeReq === sacrificeSp.itemId && drops.includes(m.needEssence)
      );
      if (secretHit) {
        return {
          whisper: `✦ 禁断共鳴！${dex[secretHit.id] ? secretHit.name : "未知のTier 4秘宝"}（要・共鳴${secretHit.reqScore}/9）`,
          spark: true,
        };
      }
    }

    const hasMod = pickedDrafts.some((d) => d.modId !== "none") || Boolean(sacrificeSp);
    const exact = MASTERPIECES.find((m) => !m.secret && sameMultiset(drops, m.ideal));
    if (exact) {
      if (exact.tier === 3) {
        const req = exact.id === "orphic_egg" ? "全PERFECT(9/9)" : "共鳴8/9以上";
        if (!hasMod) return { whisper: `大業の配合（特性原液か生贄触媒が1つ必要）`, spark: true };
        return { whisper: `✧ ${dex[exact.id] ? exact.name : "大業の気配"}！要・${req}`, spark: true };
      }
      if (exact.tier === 2) {
        return { whisper: `✧ ${dex[exact.id] ? exact.name : "中位傑作の気配"}（要・共鳴7/9以上）`, spark: !dex[exact.id] };
      }
      return { whisper: dex[exact.id] ? `共鳴対象：${exact.name}` : "✧ 未知の傑作が強く脈動している！", spark: !dex[exact.id] };
    }

    const nearUndiscovered = MASTERPIECES.find((m) =>
      !m.secret && !dex[m.id] && m.ideal.every((eid) => unlockedEssences.includes(eid)) && countOverlap(drops, m.ideal) === 2
    );
    if (nearUndiscovered) return { whisper: "✧ 惜しい…未発見の傑作と2滴一致！", spark: true };
    return { whisper: sacrificeSp ? "継承錬成：二重変異＆神話サイズの好機" : "自由配合：下位傑作へ収束", spark: Boolean(sacrificeSp) };
  }

  function getPostCrackHint(drops, resultId, unlockedEssences, dex) {
    const near = MASTERPIECES.find((m) =>
      !m.secret && m.id !== resultId && !dex[m.id] && m.ideal.every((eid) => unlockedEssences.includes(eid)) && countOverlap(drops, m.ideal) === 2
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

  function getTimingConfig(stepIdx, starModCount = 0, isFever = false) {
    const bonus = starModCount * 0.014 + (isFever ? 0.012 : 0);
    const configs = [
      { name: "第一共鳴 — 溶解",   speed: 0.72, perfectWin: 0.056 + bonus, greatWin: 0.135 },
      { name: "第二共鳴 — 凝縮",   speed: 0.96, perfectWin: 0.044 + bonus, greatWin: 0.115 },
      { name: "第三共鳴 — 結晶化", speed: 1.24, perfectWin: 0.034 + bonus, greatWin: 0.095 },
    ];
    return configs[Math.min(2, stepIdx)];
  }

  function rollNonNormalVariant(rareWeightsMult = 1, excludeId = null) {
    const pool = VARIANTS.filter((v) => v.id !== "normal" && v.id !== excludeId);
    const sum = pool.reduce((s, v) => s + v.weight * rareWeightsMult, 0);
    let r = Math.random() * sum;
    for (const v of pool) {
      r -= v.weight * rareWeightsMult;
      if (r <= 0) return v.id;
    }
    return pool[0].id;
  }

  function resolveAlchemyOutcome(pickedDrafts, hitGrades, ctx) {
    const { upgrades, synergy, isFever, sacrificeSp = null } = ctx;
    const luckLv = upgrades.luck || 0;
    const varLv = upgrades.variant || 0;
    const caratLv = upgrades.carat || 0;

    const scoreMap = { perfect: 3, great: 2, good: 1, miss: 0 };
    const timingScore = hitGrades.reduce((s, g) => s + (scoreMap[g] ?? 0), 0);
    const perfectCount = hitGrades.filter((g) => g === "perfect").length;

    const mods = pickedDrafts.map((d) => d.modId);
    const hasAnyMod = mods.some((m) => m !== "none") || Boolean(sacrificeSp);
    const denseCnt = mods.filter((m) => m === "dense").length;
    const prismCnt = mods.filter((m) => m === "prism").length;
    const giantCnt = mods.filter((m) => m === "giant").length;
    const ascendCnt = mods.filter((m) => m === "ascend").length;

    const drops = pickedDrafts.map((d) => d.essId);
    const inputVec = dropsToVec(drops);
    const sacItem = sacrificeSp ? ITEMS[sacrificeSp.itemId] : null;
    const sacTier = sacItem ? sacItem.tier : 0;
    const sacRankScore = sacrificeSp ? (RANK_MAP[sacrificeSp.rank]?.score || 3) : 0;

    let finalItem = null;
    let downgradeNote = null;

    // 1. 禁断のTier 4 秘宝チェック（生贄触媒による継承進化）
    if (sacrificeSp) {
      const secretTarget = MASTERPIECES.find((m) =>
        m.tier === 4 && m.sacrificeReq === sacrificeSp.itemId && drops.includes(m.needEssence)
      );
      if (secretTarget) {
        const reqScore = Math.max(7, secretTarget.reqScore - (ascendCnt >= 2 ? 1 : 0));
        if (timingScore >= reqScore) {
          finalItem = secretTarget;
        } else {
          finalItem = ITEMS[sacrificeSp.itemId];
          downgradeNote = `禁断共鳴不足（${timingScore}/${reqScore}点）：Tier 4秘宝へ昇華しきれず元のTier 3に留まった`;
        }
      }
    }

    // 2. 通常配合（Tier 1〜3）
    if (!finalItem) {
      const exact = MASTERPIECES.find((m) => !m.secret && sameMultiset(drops, m.ideal));
      finalItem = exact;

      if (!finalItem) {
        const t1 = MASTERPIECES.filter((m) => m.tier === 1).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
        finalItem = Math.random() < 0.72 ? t1[0] : t1[1];
      } else if (finalItem.tier === 3) {
        const isEgg = finalItem.id === "orphic_egg";
        const reqScore = Math.max(7, (isEgg ? 9 : 8) - (ascendCnt >= 2 ? 1 : 0) - (sacTier >= 2 ? 1 : 0));
        if (!(hasAnyMod || isFever)) {
          const t2 = MASTERPIECES.filter((m) => m.tier === 2).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
          finalItem = t2[0];
          downgradeNote = `触媒不足：大業の結晶化には「特性付き原液」または「生贄触媒」が必要です`;
        } else if (timingScore < reqScore) {
          const t2 = MASTERPIECES.filter((m) => m.tier === 2).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
          finalItem = t2[0];
          downgradeNote = `共鳴精度不足（${timingScore}/${reqScore}点）：大業の圧力に耐えきれず Tier 2 へ変質した`;
        }
      }

      if (finalItem.tier === 2) {
        const reqScore = Math.max(5, 7 - (ascendCnt >= 1 ? 1 : 0) - (sacTier >= 1 ? 1 : 0));
        if (timingScore < reqScore) {
          const t1 = MASTERPIECES.filter((m) => m.tier === 1).sort((a, b) => dot6(inputVec, IDEAL_VECS[b.id]) - dot6(inputVec, IDEAL_VECS[a.id]));
          finalItem = t1[0];
          downgradeNote = downgradeNote || `共鳴精度不足（${timingScore}/${reqScore}点）：熱量が足りず Tier 1 へ変質した`;
        }
      }
    }

    // 3. 品質ランク決定（生贄のランクが高いとS確率に追い風）
    const sacSBonus = sacRankScore >= 6 ? 0.22 : sacRankScore >= 5 ? 0.10 : 0;
    let rankScore = 2;
    if (timingScore === 9) {
      const sProb = 0.52 + luckLv * 0.08 + denseCnt * 0.16 + sacSBonus + (synergy.sRateBonus || 0) + (isFever ? 0.22 : 0);
      rankScore = Math.random() < Math.min(0.97, sProb) ? 6 : 5;
    } else if (timingScore === 8) {
      const sProb = (denseCnt >= 2 ? 0.14 : 0.03) + luckLv * 0.018 + sacSBonus * 0.6 + (isFever ? 0.06 : 0);
      if (Math.random() < sProb) rankScore = 6;
      else rankScore = Math.random() < 0.65 + denseCnt * 0.14 + sacSBonus ? 5 : 4;
    } else if (timingScore >= 6) {
      rankScore = Math.random() < 0.58 + denseCnt * 0.14 + sacSBonus ? 4 : 3;
    } else if (timingScore >= 4) {
      rankScore = Math.random() < 0.55 + denseCnt * 0.12 ? 3 : 2;
    } else {
      rankScore = Math.random() < 0.4 ? 2 : 1;
    }
    rankScore = Math.max(1, Math.min(6, rankScore));
    const rankKey = (RANKS.find((r) => r.score === rankScore) || RANK_MAP.C).key;
    const rInfo = RANK_MAP[rankKey];
    const purity = Number((rInfo.minP + Math.random() * (rInfo.maxP - rInfo.minP)).toFixed(1));

    // 4. 変異＆二重変異（生贄触媒がある時だけ二重変異が解禁！）
    const rareMult =
      1 + varLv * 0.36 + prismCnt * 1.25 + perfectCount * 0.32 +
      (sacrificeSp ? 1.1 + sacTier * 0.35 : 0) +
      (synergy.variantMultBonus || 0) + (isFever ? 0.95 : 0) + (rankKey === "S" ? 0.55 : 0);

    const vWeights = VARIANTS.map((v) => (v.id === "normal" ? v.weight : v.weight * rareMult));
    const vSum = vWeights.reduce((a, b) => a + b, 0);
    let vr = Math.random() * vSum;
    let variant = "normal";
    for (let i = 0; i < VARIANTS.length; i++) {
      vr -= vWeights[i];
      if (vr <= 0) { variant = VARIANTS[i].id; break; }
    }

    let variant2 = null;
    if (sacrificeSp) {
      const inheritedVar = sacrificeSp.variant && sacrificeSp.variant !== "normal" ? sacrificeSp.variant : null;
      const doubleChance = Math.min(0.75, 0.16 + perfectCount * 0.10 + (inheritedVar ? 0.24 : 0) + (sacRankScore >= 5 ? 0.12 : 0) + (isFever ? 0.14 : 0));

      if (variant === "normal" && inheritedVar && Math.random() < 0.65) {
        // 生贄の変異を1つ目として継承
        variant = inheritedVar;
      } else if (variant !== "normal" && Math.random() < doubleChance) {
        // 二重変異発動！生贄に異なる変異があればそれを継承、なければランダム第2変異
        if (inheritedVar && inheritedVar !== variant && Math.random() < 0.72) {
          variant2 = inheritedVar;
        } else {
          variant2 = rollNonNormalVariant(1, variant);
        }
      }
    }

    // 5. カラット＆サイズ等級（生贄ありなら神話級100ct+が解禁！）
    const u = Math.random();
    const bigShift = caratLv * 0.035 + giantCnt * 0.12 + (sacrificeSp ? 0.07 + sacTier * 0.025 : 0) + (isFever ? 0.03 : 0);
    let carat, sizeId = "normal";

    if (sacrificeSp && u < 0.035 + bigShift * 0.32 + (sacrificeSp.carat >= 42 ? 0.06 : 0)) {
      carat = 100 + Math.random() * 149.9; sizeId = "mythic";
    } else if (u < 0.02 + bigShift * 0.38) {
      carat = 80 + Math.random() * 19.9; sizeId = "extra";
    } else if (u < 0.095 + bigShift) {
      carat = 42 + Math.random() * 37.9; sizeId = "huge";
    } else if (u < 0.29 + giantCnt * 0.16) {
      carat = 18 + Math.random() * 23.9; sizeId = "large";
    } else if (u > 0.935 && giantCnt === 0 && !sacrificeSp) {
      carat = 1.0 + Math.random() * 2.5; sizeId = "micro";
    } else {
      carat = 4.0 + Math.random() * 13.9; sizeId = "normal";
    }

    carat = Number(carat.toFixed(1));
    const sizeInfo = SIZE_MAP[sizeId];
    const scale3D = sizeId === "normal" ? Number((0.96 + ((carat - 4) / 14) * 0.09).toFixed(2)) : sizeInfo.scale3D;

    return {
      itemId: finalItem.id,
      rank: rankKey,
      purity,
      variant,
      variant2,
      carat,
      sizeId,
      sizeTag: sizeId === "normal" ? null : sizeInfo.name,
      scale3D,
      caratMult: sizeInfo.mult,
      timingScore,
      isInherited: Boolean(sacrificeSp),
      downgradeNote,
    };
  }

  return {
    RANKS,
    RANK_MAP,
    SIZE_TIERS,
    SIZE_MAP,
    ESSENCES,
    ESSENCE_MAP,
    MODS,
    MOD_MAP,
    VARIANTS,
    VARIANT_MAP,
    MASTERPIECES,
    ITEMS,
    RENOVATION_STAGES,
    getRenovationInfo,
    BINGO_LINES,
    BINGO_BOARDS,
    getCompletedBingoLines,
    UPGRADES,
    generateDraftPool,
    getDropsCost,
    analyzeBlendHint,
    getPostCrackHint,
    getTimingConfig,
    resolveAlchemyOutcome,
  };
})();
