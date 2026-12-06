/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v2.0
   Master Data + 16D Hybrid Embedding Vector Engine
   (8 Visible Elemental Axes + 8 Latent Semantic Dimensions)
   ========================================================= */

window.GAME_DATA = (() => {
  // 品質ランク定義（S〜Eの6段階）
  const RANKS = [
    { key: "S", score: 6, mult: 4.2, minP: 95.0, maxP: 99.9, color: "#ffdc7a", label: "至高" },
    { key: "A", score: 5, mult: 2.5, minP: 85.0, maxP: 94.9, color: "#d89eff", label: "極上" },
    { key: "B", score: 4, mult: 1.65, minP: 70.0, maxP: 84.9, color: "#6ed6ff", label: "上質" },
    { key: "C", score: 3, mult: 1.15, minP: 50.0, maxP: 69.9, color: "#6be6ae", label: "良質" },
    { key: "D", score: 2, mult: 0.78, minP: 30.0, maxP: 49.9, color: "#b6bfd4", label: "粗製" },
    { key: "E", score: 1, mult: 0.45, minP: 10.0, maxP: 29.9, color: "#7d8392", label: "不純" },
  ];

  // 可視8属性軸（プレイヤーにオーラとして表示）
  const VISIBLE_AXES = [
    { idx: 0, key: "flora",  label: "植物", color: "#9ee8a8" },
    { idx: 1, key: "ignis",  label: "炎火", color: "#ff9b5c" },
    { idx: 2, key: "aqua",   label: "水海", color: "#70d6ff" },
    { idx: 3, key: "vitrum", label: "鉱硝", color: "#d6e6ff" },
    { idx: 4, key: "metal",  label: "金属", color: "#f3c76b" },
    { idx: 5, key: "arcana", label: "神秘", color: "#cf92ff" },
    { idx: 6, key: "astra",  label: "星天", color: "#7da8ff" },
    { idx: 7, key: "vita",   label: "生命", color: "#ff789c" },
  ];

  // 潜在8次元（非表示の内部表現：揮発/光学/熱性/精密/流動/深淵/古層/調和）
  const LATENT_SIGNATURES = [
    ["静謐凝縮", "高揮発性"],
    ["不透明重厚", "高屈折透明"],
    ["極低温結晶", "高熱変成"],
    ["自然有機体", "精密幾何学"],
    ["剛体結晶", "芳香流体"],
    ["白昼純光", "夜陰深淵"],
    ["刹那反応", "太古封時"],
    ["未分化相", "完全調和相"],
  ];

  // 変異タグ
  const MUTATIONS = {
    nebula: { id: "nebula", name: "星雲内包", mult: 1.85, desc: "内部に淡い紫紺の星屑が漂う希少個体。" },
    aurora: { id: "aurora", name: "月光屈折", mult: 1.75, desc: "光を受けるたび縁が極光色に揺らめく。" },
    twin:   { id: "twin",   name: "双晶構造", mult: 1.65, desc: "二つの結晶核が美しく寄り添い絡み合う。" },
    purity: { id: "purity", name: "絶対純度", mult: 2.10, desc: "不純物ゼロ。黄金の十字閃光を宿す奇跡。" },
    astral: { id: "astral", name: "星辰共鳴", mult: 2.40, desc: "天球儀と共鳴し微かな和音を響かせる。" },
  };

  // アトリエランク
  const ATELIER_RANKS = [
    { rank: 1, roman: "I",   title: "路地裏の見習い", needDex: 0,  unlockMsg: "初期素材4種が市場に並びます" },
    { rank: 2, roman: "II",  title: "夜霧の調合師",   needDex: 10, unlockMsg: "市場解放：銅・赤ワインの澱・海塩・琥珀" },
    { rank: 3, roman: "III", title: "蒼炎の蒸留家",   needDex: 26, unlockMsg: "市場解放：硫黄・水銀・真珠母貝" },
    { rank: 4, roman: "IV",  title: "王宮の星詠み",   needDex: 46, unlockMsg: "市場解放：隕鉄の欠片（天体ルート解禁）" },
    { rank: 5, roman: "V",   title: "大錬金術師",     needDex: 72, unlockMsg: "全素材の仕入れ品質が底上げされます" },
    { rank: 6, roman: "VI",  title: "夜の賢者",       needDex: 96, unlockMsg: "奇跡反応・レア亜種の確率に恒久ボーナス" },
  ];

  // 工房改装
  const UPGRADES = [
    {
      id: "burner", name: "炉の火種", maxLv: 6,
      costs: [0, 260, 720, 1800, 4500, 11000],
      titles: ["蜜蝋の種火", "酒精ランプ", "翠の薬炎", "蒼き燐光炉", "紫紺の星火", "白金の太陽炉"],
      desc: "高ランク排出率と「黒曜殻からの逆転昇格」発生率が上昇",
    },
    {
      id: "coil", name: "蒸留の螺旋管", maxLv: 6,
      costs: [0, 320, 880, 2200, 5600, 14000],
      titles: ["粗硝子管", "精製硬質管", "ヴェネツィア管", "白銀螺旋管", "黄金螺旋管", "天球共鳴管"],
      desc: "レア亜種（大化け）発生率と変異タグ付与率が大幅上昇",
    },
    {
      id: "speed", name: "真空冷却機構", maxLv: 5,
      costs: [0, 220, 640, 1650, 4200],
      titles: ["自然空冷", "冷水ジャケット", "二重螺旋冷却", "減圧急速蒸留", "瞬刻凝縮炉"],
      desc: "1回の蒸留時間を短縮し、昇華の成功率もわずかに上昇",
    },
    {
      id: "flasks", name: "並列蒸留台", maxLv: 3,
      costs: [0, 900, 3600],
      titles: ["単座フラスコ (1枠)", "双座アランビック (2枠)", "三連星蒸留台 (3枠)"],
      desc: "同時に複数のフラスコを稼働させて量産＆レア掘りを加速",
    },
    {
      id: "cabinet", name: "標本棚の増築", maxLv: 6,
      costs: [0, 200, 550, 1400, 3200, 7500],
      titles: ["古びた木棚 (35)", "硝子戸棚 (55)", "黒檀陳列棚 (80)", "天鵞絨の書庫 (110)", "王宮標本室 (150)", "無限の驚異の部屋 (220)"],
      caps: [35, 55, 80, 110, 150, 220],
      desc: "標本棚の最大収蔵数を拡張します",
    },
  ];

  // 行商人の秘蔵木箱
  const CRATES = [
    { id: "crate_port",   name: "港町の古木箱", price: 180,  reqRank: 1, pulls: 3, desc: "解放済みの基礎素材3個。B〜Sの高品質が出やすい。", pool: "base_high", minRankIdx: 3 },
    { id: "crate_royal",  name: "王宮の封印箱", price: 650,  reqRank: 2, pulls: 3, desc: "高品質な基礎素材に加え、稀にTier2精製物やレア亜種が入る。", pool: "royal_mix", minRankIdx: 2 },
    { id: "crate_astral", name: "星詠みの秘匣", price: 1900, reqRank: 3, pulls: 3, desc: "A〜Sランク超高確率。希少なTier2〜3亜種や星素材を狙える。", pool: "astral_mix", minRankIdx: 1 },
  ];

  // =========================================================
  // 全117アイテム定義
  // =========================================================
  const RAW_ITEMS = [
    { id:"ash", name:"美しい灰", tier:0, cat:"残滓", price:12, shape:"ash", c1:"#8a90a2", c2:"#3b404d", glow:"#9ea6bc", desc:"昇華に耐えきれず砕け散った銀灰色の微粉。だが火の種と混ぜれば……？" },

    // Tier 1 (12)
    { id:"lavender",    name:"ラベンダーの束", tier:1, cat:"植物", buy:20,  unlock:1, price:14, shape:"herb",    c1:"#b68eff", c2:"#5a3d99", glow:"#b68eff", desc:"月明かりの下で摘まれた香り高い紫の花穂。" },
    { id:"rose",        name:"薔薇の花弁",     tier:1, cat:"植物", buy:25,  unlock:1, price:18, shape:"petal",   c1:"#ff6b8b", c2:"#991f3d", glow:"#ff6b8b", desc:"朝露を弾く深紅のビロードのような花弁。" },
    { id:"beeswax",     name:"蜜蝋",           tier:1, cat:"有機", buy:25,  unlock:1, price:18, shape:"wax",     c1:"#f3cb6c", c2:"#a3741c", glow:"#f3cb6c", desc:"甘い香りを残す黄金色の天然蝋塊。" },
    { id:"quartz",      name:"白石英の原石",   tier:1, cat:"鉱物", buy:30,  unlock:1, price:22, shape:"crystal", c1:"#eef4ff", c2:"#8fa6c9", glow:"#c8dcff", desc:"透き通る六角柱の原石。硝子と結晶の源。" },

    { id:"copper",      name:"銅のインゴット", tier:1, cat:"金属", buy:55,  unlock:2, price:40, shape:"ingot",   c1:"#e88c5c", c2:"#8c4220", glow:"#e88c5c", desc:"鈍い赤銅色に光る精錬前の金属塊。" },
    { id:"wine_lees",   name:"赤ワインの澱",   tier:1, cat:"発酵", buy:50,  unlock:2, price:36, shape:"bottle",  c1:"#b03052", c2:"#4d0f22", glow:"#c93c61", desc:"古いオーク樽の底に沈んだ濃厚な葡萄酒の結晶澱。" },
    { id:"sea_salt",    name:"海塩の結晶",     tier:1, cat:"海",   buy:45,  unlock:2, price:32, shape:"salt",    c1:"#d9f3ff", c2:"#689db5", glow:"#a3e2ff", desc:"地中海の天日干しで生まれた立方体の純白塩。" },
    { id:"amber",       name:"琥珀の原石",     tier:1, cat:"樹脂", buy:65,  unlock:2, price:48, shape:"amber",   c1:"#ffae3d", c2:"#9e4808", glow:"#ffae3d", desc:"太古の森の樹液が固まった温かい光の化石。" },

    { id:"sulfur",      name:"硫黄の塊",       tier:1, cat:"火",   buy:110, unlock:3, price:82, shape:"crystal", c1:"#ffe75c", c2:"#a88613", glow:"#ffe75c", desc:"火山の息吹を宿す鮮やかな黄色の結晶塊。" },
    { id:"mercury",     name:"水銀の小瓶",     tier:1, cat:"金属", buy:130, unlock:3, price:98, shape:"vial",    c1:"#e2ebff", c2:"#6a7994", glow:"#bfd4ff", desc:"常温で液体のまま脈打つ神秘の銀色金属。" },
    { id:"nacre",       name:"真珠母貝",       tier:1, cat:"海",   buy:120, unlock:3, price:90, shape:"prism",   c1:"#f0e6ff", c2:"#7ca3b8", glow:"#d8d0ff", desc:"虹色の真珠層を内側に秘めた深海の貝殻。" },
    { id:"meteor_iron", name:"隕鉄の欠片",     tier:1, cat:"星",   buy:260, unlock:4, price:195, shape:"ingot",  c1:"#8da8e8", c2:"#2a3559", glow:"#7ea7ff", desc:"夜空を裂いて落ちた星の鉄。微かな磁力を帯びる。" },

    // Tier 2 (38)
    { id:"lavender_oil",     name:"ラベンダー精油",     tier:2, cat:"香油", price:62,  shape:"vial",    c1:"#c39eff", c2:"#6340ab", glow:"#c39eff", desc:"水蒸気蒸留で一滴ずつ集めた濃密な紫の精油。" },
    { id:"moon_lavender_oil",name:"月夜の紫油",         tier:2, cat:"香油", price:190, shape:"vial",    c1:"#e2c7ff", c2:"#4d2b99", glow:"#d8a6ff", variant:true, desc:"満月の光だけを閉じ込めたように青白く発光する幻の精油。" },
    { id:"rose_water",       name:"薔薇の蒸留水",       tier:2, cat:"霊水", price:72,  shape:"bottle",  c1:"#ff94ad", c2:"#a83252", glow:"#ff94ad", desc:"宮廷の貴婦人が愛した澄み渡る薄紅の芳香水。" },
    { id:"crimson_dew",      name:"深紅の朝露",         tier:2, cat:"霊水", price:220, shape:"bottle",  c1:"#ff3d67", c2:"#6e0922", glow:"#ff4d79", variant:true, desc:"薔薇の生命力だけが極限まで凝縮された真紅の雫。" },
    { id:"sleep_balm",       name:"安眠の香膏",         tier:2, cat:"軟膏", price:68,  shape:"wax",     c1:"#d4b5ff", c2:"#78619e", glow:"#c7a8ff", desc:"こめかみに塗れば静謐な夢へ誘われる蜜蝋バーム。" },
    { id:"sealing_wax",      name:"緋色の封蝋",         tier:2, cat:"工芸", price:70,  shape:"wax",     c1:"#e6536b", c2:"#7a1929", glow:"#e6536b", desc:"王宮の密書を封じるための艶やかな深紅の蝋。" },
    { id:"candle",           name:"浄化の蜜蝋燭",       tier:2, cat:"火",   price:66,  shape:"wax",     c1:"#ffe49c", c2:"#b37f24", glow:"#ffda75", desc:"煤を出さず静かに燃え続ける純粋な蜜蝋の燭台。" },
    { id:"blue_flame_candle",name:"蒼炎の蝋燭",         tier:2, cat:"火",   price:210, shape:"wax",     c1:"#70d6ff", c2:"#1d5499", glow:"#70d6ff", variant:true, desc:"火を灯すと冷たい蒼い炎が揺らぐ異端の蝋燭。" },
    { id:"glass_bead",       name:"透明な硝子玉",       tier:2, cat:"硝子", price:82,  shape:"orb",     c1:"#e3f2ff", c2:"#6d8fb8", glow:"#bce0ff", desc:"石英を熔かして丸めた曇りなきガラスの珠。" },
    { id:"prism_bead",       name:"虹彩の硝子玉",       tier:2, cat:"硝子", price:250, shape:"prism",   c1:"#fff2ff", c2:"#7ab8ff", glow:"#d6c4ff", variant:true, desc:"七色の屈折を内部に閉じ込めた奇跡のプリズム珠。" },
    { id:"amethyst_shard",   name:"紫水晶の欠片",       tier:2, cat:"結晶", price:84,  shape:"crystal", c1:"#c47aff", c2:"#572094", glow:"#c47aff", desc:"ラベンダーの精気が石英に染み込んだ紫結晶。" },
    { id:"rose_quartz",      name:"紅水晶の欠片",       tier:2, cat:"結晶", price:88,  shape:"crystal", c1:"#ff9eb8", c2:"#9e3e5d", glow:"#ff9eb8", desc:"柔らかな桜色に透ける愛と調和の結晶。" },

    { id:"aqua_vitae",       name:"生命の蒸留酒",       tier:2, cat:"霊酒", price:135, shape:"bottle",  c1:"#ffd8a6", c2:"#9c5024", glow:"#ffc478", desc:"幾度も蒸留を重ねた高純度酒精。あらゆる抽出の要。" },
    { id:"angel_spirit",     name:"天使の分け前",       tier:2, cat:"霊酒", price:390, shape:"bottle",  c1:"#fff4d1", c2:"#d49b38", glow:"#ffe79c", variant:true, desc:"揮発するはずの芳香が奇跡的に凝縮した黄金の霊酒。" },
    { id:"rose_tincture",    name:"薔薇の紅チンキ",     tier:2, cat:"霊薬", price:115, shape:"vial",    c1:"#f04f75", c2:"#70142b", glow:"#f04f75", desc:"薔薇の成分を酒精で引き出した濃密な紅の原液。" },
    { id:"black_rose_water", name:"夜露の黒薔薇水",     tier:2, cat:"霊薬", price:360, shape:"vial",    c1:"#9e4dff", c2:"#230a38", glow:"#b978ff", variant:true, desc:"真夜中の反応で黒紫に転じた妖艶な秘水。裏調合の鍵。" },
    { id:"herb_elixir",      name:"薬草の霊酒",         tier:2, cat:"霊薬", price:108, shape:"bottle",  c1:"#7ae8b8", c2:"#206e50", glow:"#7ae8b8", desc:"修道院の秘伝書に記された澄んだ翠の薬酒。" },
    { id:"soda_glass",       name:"ソーダ硝子",         tier:2, cat:"硝子", price:118, shape:"prism",   c1:"#c9f2ff", c2:"#4d8ca6", glow:"#9ce4ff", desc:"海塩を融剤として石英から生み出した透明硝子。" },
    { id:"venetian_glass",   name:"ヴェネツィア硝子",   tier:2, cat:"硝子", price:370, shape:"prism",   c1:"#e8fdff", c2:"#5ca4d6", glow:"#b8f2ff", variant:true, desc:"息を呑むほど薄く澄み渡る最高峰の芸術硝子。" },
    { id:"verdigris",        name:"緑青の顔料",         tier:2, cat:"顔料", price:125, shape:"powder",  c1:"#4fe3c1", c2:"#16695a", glow:"#4fe3c1", desc:"銅と潮風が織りなす神秘的な青緑の古顔料。" },
    { id:"purified_salt",    name:"聖別の浄化塩",       tier:2, cat:"結晶", price:105, shape:"salt",    c1:"#ffffff", c2:"#9cb4cc", glow:"#e3f2ff", desc:"不純物を完全に焼き払った雪のように煌めく塩結晶。" },
    { id:"refined_copper",   name:"精錬銅の延べ棒",     tier:2, cat:"金属", price:145, shape:"ingot",   c1:"#ff9e6b", c2:"#9c451e", glow:"#ff9e6b", desc:"不純物を除き鏡のように磨き上げた純銅。" },
    { id:"rose_copper",      name:"紅蓮銅",             tier:2, cat:"金属", price:420, shape:"ingot",   c1:"#ff5e5e", c2:"#8a1624", glow:"#ff6e6e", variant:true, desc:"夕焼けの炎を宿したように赤く輝く変異銅。" },
    { id:"brass_wire",       name:"真鍮の細線",         tier:2, cat:"金属", price:120, shape:"gear",    c1:"#f0c76e", c2:"#8a6620", glow:"#f0c76e", desc:"精密な天体機器の組立てに使う黄金色の細線。" },
    { id:"amber_varnish",    name:"琥珀のワニス",       tier:2, cat:"樹脂", price:130, shape:"vial",    c1:"#ffc252", c2:"#965211", glow:"#ffc252", desc:"光学レンズや楽器に深い艶を与える極上の琥珀塗料。" },
    { id:"amber_resin",      name:"黄金樹液",           tier:2, cat:"樹脂", price:155, shape:"amber",   c1:"#ffcf54", c2:"#a65f0d", glow:"#ffcf54", desc:"琥珀を酒精で再び目覚めさせたとろける光の蜜。" },
    { id:"fossil_amber",     name:"太古の封入琥珀",     tier:2, cat:"樹脂", price:440, shape:"amber",   c1:"#ffaa2b", c2:"#5e2704", glow:"#ffb84d", variant:true, desc:"数千万年前の星屑と羽根を完璧な姿で封じた奇跡の琥珀。" },
    { id:"static_coil",      name:"静電の銅環",         tier:2, cat:"機構", price:165, shape:"gear",    c1:"#ffd070", c2:"#6b4b22", glow:"#78d4ff", desc:"琥珀の摩擦電気を銅線に蓄える初期の魔導装置。" },
    { id:"vitriol",          name:"緑礬の結晶",         tier:2, cat:"薬品", price:220, shape:"crystal", c1:"#5effa4", c2:"#167547", glow:"#5effa4", desc:"「地球の内部を訪ねよ」――錬金術の合言葉に刻まれた翠の酸結晶。" },
    { id:"nitre",            name:"焔硝",               tier:2, cat:"火",   price:205, shape:"powder",  c1:"#ffdf73", c2:"#a86319", glow:"#ffca57", desc:"白く鋭い閃光を放つ精製火薬。金属変成の起爆剤。" },
    { id:"phoenix_powder",   name:"不死鳥の火粉",       tier:2, cat:"火",   price:590, shape:"powder",  c1:"#ff8547", c2:"#9e1b1b", glow:"#ff7838", variant:true, desc:"消えても再び熾火が灯る永遠の再生を帯びた火粉。" },
    { id:"cinnabar",         name:"辰砂の結晶",         tier:2, cat:"鉱物", price:310, shape:"crystal", c1:"#ff4242", c2:"#7a0e19", glow:"#ff4d4d", desc:"硫黄と水銀が結ばれた鮮烈な朱紅の結晶。賢者の石の系譜。" },
    { id:"dragon_cinnabar",  name:"龍血の辰砂",         tier:2, cat:"鉱物", price:820, shape:"crystal", c1:"#ff1f4c", c2:"#4d0418", glow:"#ff2e58", variant:true, desc:"内側から脈打つように明滅する深紅の龍血結晶。" },
    { id:"amalgam",          name:"銀色のアマルガム",   tier:2, cat:"金属", price:245, shape:"orb",     c1:"#e0e9f7", c2:"#687691", glow:"#c7daf7", desc:"銅と水銀が溶け合った滑らかな銀合金。" },
    { id:"pearl_powder",     name:"真珠の微粉",         tier:2, cat:"海",   price:215, shape:"powder",  c1:"#fff5fa", c2:"#9e8fa8", glow:"#f5e3ff", desc:"月光を砕いたように上品な艶を放つ白粉。" },
    { id:"opal_shard",       name:"蛋白石の欠片",       tier:2, cat:"結晶", price:230, shape:"prism",   c1:"#d4f5ff", c2:"#8a73b8", glow:"#c9e6ff", desc:"見る角度によって青や桃に色を変える遊色鉱石。" },
    { id:"black_opal",       name:"遊色ブラックオパール", tier:2, cat:"結晶", price:640, shape:"prism", c1:"#4f9cff", c2:"#16142e", glow:"#826eff", variant:true, desc:"漆黒の夜空にオーロラを閉じ込めた最上級の蛋白石。" },
    { id:"star_steel",       name:"星鋼のインゴット",   tier:2, cat:"星",   price:420, shape:"ingot",   c1:"#9ec2ff", c2:"#2d437a", glow:"#85b4ff", desc:"隕鉄と銅を鍛え上げた、星紋が浮かぶ蒼銀の鋼。" },
    { id:"astral_alloy",     name:"蒼穹合金",           tier:2, cat:"星",   price:1150,shape:"ingot",   c1:"#75e8ff", c2:"#1b2a66", glow:"#75e8ff", variant:true, desc:"重力を忘れたように軽く澄んだ音を鳴らす蒼天の合金。" },
    { id:"star_dust",        name:"星屑の砂",           tier:2, cat:"星",   price:390, shape:"powder",  c1:"#fff0b3", c2:"#6b5da6", glow:"#ffe680", desc:"暗闇でサラサラと銀色に光り続ける星の粉末。" },

    // Tier 3 (33)
    { id:"nocturne_perfume", name:"夜想曲の香水",       tier:3, cat:"香水", price:290, shape:"bottle",  c1:"#b88cff", c2:"#2f205e", glow:"#b88cff", desc:"静かな夜を纏うための気品ある紫紺の香水瓶。" },
    { id:"eclipse_perfume",  name:"月蝕の香水",         tier:3, cat:"香水", price:820, shape:"bottle",  c1:"#e09eff", c2:"#1a0c36", glow:"#d885ff", variant:true, desc:"ひと吹きで周囲の音が遠のく、銀月が欠ける瞬間の香り。" },
    { id:"healing_potion",   name:"癒しの霊薬",         tier:3, cat:"霊薬", price:320, shape:"vial",    c1:"#63f2b6", c2:"#146648", glow:"#63f2b6", desc:"傷も疲れも淡く溶かすエメラルド色の澄んだ霊薬。" },
    { id:"panacea_drop",     name:"万能薬の雫",         tier:3, cat:"霊薬", price:920, shape:"vial",    c1:"#a6ffe0", c2:"#1b8a6b", glow:"#8cffd5", variant:true, desc:"たった一滴で万病を退けると謳われる光の霊液。" },
    { id:"glass_sphere",     name:"透明な硝子球",       tier:3, cat:"硝子", price:310, shape:"orb",     c1:"#dcf4ff", c2:"#4d7ea3", glow:"#b3e6ff", desc:"一切の気泡なく吹き上げられた完全な球体容器。" },
    { id:"celestial_dome",   name:"天球硝子ドーム",     tier:3, cat:"硝子", price:890, shape:"orb",     c1:"#e8f7ff", c2:"#4f5da8", glow:"#c4e4ff", variant:true, desc:"内側に微細な星座の屈折が浮かぶ奇跡の硝子球。" },
    { id:"convex_lens",      name:"精密な光学レンズ",   tier:3, cat:"機構", price:350, shape:"mirror",  c1:"#fff3cc", c2:"#6b8aa6", glow:"#ffe8a3", desc:"星明かりすら一点に集める琥珀コーティングのレンズ。" },
    { id:"brass_gears",      name:"真鍮の歯車機構",     tier:3, cat:"機構", price:370, shape:"gear",    c1:"#f5cc6c", c2:"#7a5416", glow:"#f5cc6c", desc:"秒の誤差もなく噛み合う緻密な時計仕掛け。" },
    { id:"chronos_gear",     name:"刻限の黄金歯車",     tier:3, cat:"機構", price:1040,shape:"gear",    c1:"#ffe891", c2:"#9e6b0e", glow:"#ffd966", variant:true, desc:"手を触れずとも静かに時を刻み続ける黄金の歯車。" },
    { id:"alchemical_silver",name:"錬成銀",             tier:3, cat:"金属", price:620, shape:"ingot",   c1:"#edf5ff", c2:"#6d7f9e", glow:"#d4e6ff", desc:"水銀の性質を固定し誕生させた純白の錬金銀。" },
    { id:"moon_silver",      name:"月影の銀",           tier:3, cat:"金属", price:1650,shape:"ingot",   c1:"#cfe8ff", c2:"#364d80", glow:"#a3d4ff", variant:true, desc:"月の満ち欠けに呼応して蒼白く輝く聖銀。" },
    { id:"aqua_regia",       name:"王水のアンプル",     tier:3, cat:"薬品", price:480, shape:"vial",    c1:"#ffe066", c2:"#b85c14", glow:"#ffd24d", desc:"黄金すら溶かし変成させる黄金色の禁断劇薬。" },
    { id:"red_mercury",      name:"紅の水銀",           tier:3, cat:"金属", price:1080,shape:"vial",    c1:"#ff3b5c", c2:"#6e0920", glow:"#ff4769", desc:"辰砂と王水が結晶寸前で留まった深紅の液体金属。" },
    { id:"scarlet_elixir",   name:"紅蓮の流体金属",     tier:3, cat:"金属", price:2600,shape:"vial",    c1:"#ff5e3a", c2:"#5e0814", glow:"#ff5e3a", variant:true, desc:"生きた炎のように瓶の中で渦巻く伝説の紅水銀。" },
    { id:"twin_crystal",     name:"調和の双晶",         tier:3, cat:"結晶", price:280, shape:"crystal", c1:"#f0a3ff", c2:"#8a3e7d", glow:"#e89eff", desc:"紫水晶と紅水晶が互いを支え合うように育った双晶。" },
    { id:"lapis_pigment",    name:"群青の星絵具",       tier:3, cat:"顔料", price:460, shape:"powder",  c1:"#4c7cff", c2:"#162466", glow:"#5c8aff", desc:"夜空そのものを塗り込めたような深いウルトラマリン。" },
    { id:"ritual_taper",     name:"儀式の封蝋燭",       tier:3, cat:"火",   price:240, shape:"wax",     c1:"#ff8291", c2:"#7a2232", glow:"#ff9c7a", desc:"大錬成の炉に聖なる火を移すための緋色の儀式燭。" },
    { id:"dream_mist",       name:"夢見の霧瓶",         tier:3, cat:"霊水", price:250, shape:"bottle",  c1:"#e0c4ff", c2:"#784e8f", glow:"#e0c4ff", desc:"栓を抜くと淡い桃紫の霧が香り立つ幻想瓶。" },
    { id:"ley_capacitor",    name:"琥珀の蓄電瓶",       tier:3, cat:"機構", price:440, shape:"bottle",  c1:"#ffd966", c2:"#3d5a8a", glow:"#7ae0ff", desc:"微かな雷光を硝子の中に封じ込めた古の蓄電器。" },
    { id:"lunar_pearl",      name:"月光の真珠",         tier:3, cat:"海",   price:610, shape:"orb",     c1:"#f5f0ff", c2:"#7d8ab8", glow:"#e3dcff", desc:"内側から乳白色の月光が滲み出る完全真球の真珠。" },
    { id:"mermaid_tear",     name:"人魚の涙珠",         tier:3, cat:"海",   price:1620,shape:"orb",     c1:"#94f2ff", c2:"#296b8f", glow:"#82ecff", variant:true, desc:"深海の月夜に零れた涙が結晶化したと伝わる蒼真珠。" },
    { id:"astrolabe_ring",   name:"星鋼の天球輪",       tier:3, cat:"星",   price:1120,shape:"gear",    c1:"#a8ccff", c2:"#334a85", glow:"#94bfff", desc:"黄道十二宮の目盛りが刻まれた星鋼の回転リング。" },
    { id:"star_chart",       name:"黄金の星図",         tier:3, cat:"星",   price:1090,shape:"prism",   c1:"#ffe48a", c2:"#21306b", glow:"#ffd966", desc:"群青の夜空に星屑で星座を定着させた秘蔵の天体図。" },
    { id:"alchemical_gold",  name:"錬成金",             tier:3, cat:"金属", price:540, shape:"ingot",   c1:"#ffd859", c2:"#9c6812", glow:"#ffd859", desc:"卑金属を黄金へ近づけた、温かな光沢の錬金インゴット。" },
    { id:"solar_gold",       name:"太陽の純金",         tier:3, cat:"金属", price:1520,shape:"ingot",   c1:"#fff099", c2:"#c77d0a", glow:"#ffe473", variant:true, desc:"直視できないほど眩い暁光を放つ純粋太陽金。" },
    { id:"silver_mirror",    name:"水銀の魔鏡",         tier:3, cat:"機構", price:580, shape:"mirror",  c1:"#e8f2ff", c2:"#475878", glow:"#c7dfff", desc:"星の位置を正確に映し出す曇りなき水銀鍍金の鏡。" },
    { id:"midnight_essence", name:"真夜中の魔香",       tier:3, cat:"裏香", price:1480,shape:"bottle",  c1:"#9d5cff", c2:"#1a0833", glow:"#b678ff", secret:true, desc:"黒薔薇水と月夜の紫油が出逢い生まれた禁断の夜香。" },
    { id:"vampire_wine",     name:"紅月の聖餐酒",       tier:3, cat:"裏酒", price:1550,shape:"bottle",  c1:"#ff2b55", c2:"#380512", glow:"#ff3b62", secret:true, desc:"不死の伝承が囁かれる、血のように濃密な紅月の酒。" },
    { id:"aurora_chalice",   name:"極光の聖杯",         tier:3, cat:"裏器", price:1620,shape:"prism",   c1:"#8cf5ff", c2:"#5e3ca8", glow:"#9ee8ff", secret:true, desc:"注いだ液体がすべてオーロラ色に輝くヴェネツィアの奇器。" },
    { id:"eternal_wick",     name:"消えざる蒼炎灯",     tier:3, cat:"裏火", price:1780,shape:"wax",     c1:"#5ce1ff", c2:"#163585", glow:"#5ce1ff", secret:true, desc:"不死鳥の火粉を宿し、水の中でも燃え続ける蒼い灯火。" },
    { id:"orichalcum",       name:"オリハルコン片",     tier:3, cat:"裏金", price:2150,shape:"ingot",   c1:"#ff8552", c2:"#801f2b", glow:"#ff9866", secret:true, desc:"失われた神話の赤金。金属でありながら生命の鼓動を持つ。" },
    { id:"time_capsule",     name:"太古の封時石",       tier:3, cat:"裏石", price:2080,shape:"amber",   c1:"#8fa3ff", c2:"#332152", glow:"#a694ff", secret:true, desc:"ブラックオパールと古琥珀が時の流れを止めた異界石。" },
    { id:"reborn_ember",     name:"蘇生の種火",         tier:3, cat:"裏火", price:1180,shape:"orb",     c1:"#ff9447", c2:"#5c1818", glow:"#ff8c38", secret:true, desc:"失敗の灰から不死鳥の火粉が呼び戻した奇跡の熾火。" },

    // Tier 4 (25)
    { id:"pure_gold",           name:"純金（ソル・メタル）", tier:4, cat:"金属", price:1480,shape:"ingot",   c1:"#ffe478", c2:"#ad700c", glow:"#ffd954", desc:"王水による精錬を経た一点の曇りなき完全黄金。" },
    { id:"philosopher_gold",    name:"賢者の黄金",           tier:4, cat:"金属", price:3800,shape:"ingot",   c1:"#fff5b8", c2:"#d48b11", glow:"#ffea85", variant:true, desc:"自らの重みだけで光を放つ、錬金術師垂涎の超越黄金。" },
    { id:"lunar_crystal",       name:"月の結晶（ルナ）",     tier:4, cat:"結晶", price:1720,shape:"crystal", c1:"#d4e8ff", c2:"#475e9e", glow:"#b8daff", desc:"錬成銀と月光真珠が結実した静謐なる銀月の結晶。" },
    { id:"selene_teardrop",     name:"セレネの涙晶",         tier:4, cat:"結晶", price:4200,shape:"crystal", c1:"#eef7ff", c2:"#6878cc", glow:"#d6eaff", variant:true, desc:"月の女神が落としたと伝えられる蒼白く澄む奇跡の結晶。" },
    { id:"solar_crystal",       name:"太陽の結晶（ソル）",   tier:4, cat:"結晶", price:2150,shape:"crystal", c1:"#ffdf6b", c2:"#c45b0e", glow:"#ffd24d", desc:"純金に太陽光を一点収束させて生まれた灼熱の金結晶。" },
    { id:"helios_core",         name:"ヘリオスの太陽核",     tier:4, cat:"結晶", price:4900,shape:"orb",     c1:"#fff2a6", c2:"#d9530f", glow:"#ffdd66", variant:true, desc:"小さな恒星のように絶えず陽炎を纏う黄金の核。" },
    { id:"elixir_of_life",      name:"不老の霊薬",           tier:4, cat:"秘薬", price:2280,shape:"bottle",  c1:"#ff6b8b", c2:"#23785b", glow:"#ff9eb8", desc:"癒しの霊薬と紅の水銀が融合した究極の生命霊薬。" },
    { id:"rebis_gem",           name:"両性結晶（レビス）",   tier:4, cat:"大成", price:4600,shape:"prism",   c1:"#ffe380", c2:"#5874c9", glow:"#f5df98", desc:"太陽と月、金と銀が完全な均衡で結ばれた賢者の石の母体。" },
    { id:"rubedo_flame",        name:"赤化（ルベド）の炉心", tier:4, cat:"火",   price:1950,shape:"orb",     c1:"#ff4d4d", c2:"#750c1f", glow:"#ff4d4d", desc:"大いなる業の最終段階『赤化』を象徴する真紅の熱源。" },
    { id:"night_sky_globe",     name:"夜空の硝子球",         tier:4, cat:"天体", price:1320,shape:"orb",     c1:"#5e8eff", c2:"#0c1642", glow:"#6e9cff", desc:"群青の星絵具を内壁に焼き付けた深い夜空の球体。" },
    { id:"celestial_clockwork", name:"天球の精密機構",       tier:4, cat:"機構", price:2450,shape:"gear",    c1:"#c4dbff", c2:"#6b5324", glow:"#ffd978", desc:"星鋼の輪と光学レンズが惑星軌道を再現する天球仕掛け。" },
    { id:"orrery_heart",        name:"惑星儀の心臓",         tier:4, cat:"機構", price:5400,shape:"gear",    c1:"#ffe99c", c2:"#2d4c96", glow:"#9ec8ff", variant:true, desc:"宇宙の法則そのものを模した永遠に狂わぬ天体機関。" },
    { id:"nebula_essence",      name:"星雲の濃縮瓶",         tier:4, cat:"天体", price:2250,shape:"bottle",  c1:"#d28aff", c2:"#1e286e", glow:"#c982ff", desc:"星図と星屑を蒸留して得た、淡く渦巻く紫紺の星雲液。" },
    { id:"milky_way_vial",      name:"銀河の滴",             tier:4, cat:"天体", price:5100,shape:"vial",    c1:"#9ceeff", c2:"#4d288c", glow:"#b8a3ff", variant:true, desc:"幾億の星の瞬きをひと匙に凝縮した天の川の雫。" },
    { id:"mini_galaxy",         name:"硝子の中の小銀河",     tier:4, cat:"天体", price:4400,shape:"cosmos",  c1:"#b894ff", c2:"#111a4f", glow:"#a38aff", desc:"夜空の硝子球の中で星雲がゆっくりと自転する極小銀河。" },
    { id:"astral_prism",        name:"星光のプリズム",       tier:4, cat:"機構", price:1580,shape:"prism",   c1:"#e0f5ff", c2:"#6e59b8", glow:"#b8e2ff", desc:"魔鏡と双晶が星々の微弱な光を七色へ解き放つ分光器。" },
    { id:"ether_core",          name:"エーテル共鳴核",       tier:4, cat:"裏核", price:3900,shape:"orb",     c1:"#75f0ff", c2:"#203785", glow:"#75f0ff", secret:true, desc:"蒼穹合金と蓄電瓶が虚空から魔力を汲み上げる永久核。" },
    { id:"nocturne_royal",      name:"至高香水『ノクターン』",tier:4, cat:"裏香", price:4800,shape:"bottle",  c1:"#e5b5ff", c2:"#270d4d", glow:"#e29cff", secret:true, desc:"夜の錬金術師の銘を冠する、王侯貴族が一生に一度求める幻の香水。" },
    { id:"ambrosia",            name:"神々の霊薬アンブロシア",tier:4, cat:"裏薬", price:5100,shape:"bottle",  c1:"#ff94b2", c2:"#751b45", glow:"#ffadbf", secret:true, desc:"黄金の香気と深紅の輝きを併せ持つ神話の不死霊薬。" },
    { id:"bifrost_vessel",      name:"虹橋の聖器",           tier:4, cat:"裏器", price:5300,shape:"prism",   c1:"#b3f5ff", c2:"#9e63ff", glow:"#d6f0ff", secret:true, desc:"天と地を繋ぐ虹の光を永遠に反射し続ける硝子聖器。" },
    { id:"mythril_crown",       name:"星銀の王冠",           tier:4, cat:"裏宝", price:5900,shape:"crown",   c1:"#d9eeff", c2:"#994747", glow:"#ffd980", secret:true, desc:"月影の銀とオリハルコンで鍛え上げた夜空の王冠。" },
    { id:"hourglass_of_aeon",   name:"永劫の砂時計",         tier:4, cat:"裏宝", price:6200,shape:"mirror",  c1:"#ffe494", c2:"#362b6b", glow:"#ffd978", secret:true, desc:"落ちる砂が逆さに昇る、時間を閉じ込めた究極の骨董品。" },
    { id:"eternal_starlight",   name:"不滅の星火",           tier:4, cat:"裏火", price:4700,shape:"orb",     c1:"#7ae8ff", c2:"#a63d1f", glow:"#85e8ff", secret:true, desc:"蘇生の種火と蒼炎灯が交わり生まれた、冷たくも熱い星の灯。" },
    { id:"dawn_chalice",        name:"暁光の聖杯",           tier:4, cat:"裏宝", price:5600,shape:"crown",   c1:"#ffe88c", c2:"#286e8a", glow:"#ffe478", secret:true, desc:"太陽の純金と人魚の涙が夜明けの海を象る黄金杯。" },
    { id:"crimson_heart",       name:"紅蓮の錬金心臓",       tier:4, cat:"裏核", price:6400,shape:"stone",   c1:"#ff3355", c2:"#520513", glow:"#ff4766", secret:true, desc:"紅蓮の流体金属と赤化の炉心が鼓動を始めた禁断の人工核。" },

    // Tier 5 & 6 ゴール (6)
    { id:"philosopher_stone",   name:"賢者の石",             tier:5, cat:"大業", price:14500,shape:"stone",  c1:"#ff385c", c2:"#75081e", glow:"#ff4d6d", goal:true, desc:"『マグヌス・オプス』の完成。太陽と月、生命の霊薬が結晶化した伝説の紅石。" },
    { id:"crimson_philosopher", name:"真紅の完全賢者石",     tier:5, cat:"大業", price:32000,shape:"stone",  c1:"#ff758f", c2:"#990024", glow:"#ffd978", goal:true, variant:true, desc:"一切の翳りなく黄金の脈動を放つ、歴史上誰一人到達しなかった完全なる賢者の石。" },
    { id:"celestial_garden",    name:"天球の箱庭",           tier:5, cat:"大業", price:15200,shape:"cosmos", c1:"#85d4ff", c2:"#192166", glow:"#a3d9ff", goal:true, desc:"『ミニチュア・コスモス』。精密な天球機構と極小銀河が調和する、掌の上の宇宙。" },
    { id:"eden_cosmos",         name:"星海の楽園球",         tier:5, cat:"大業", price:34000,shape:"cosmos", c1:"#c4f2ff", c2:"#3b2080", glow:"#ffe699", goal:true, variant:true, desc:"硝子の中で青い星々と極光が永遠の円舞を踊る、奇跡の箱庭宇宙。" },
    { id:"orphic_egg",          name:"星辰の創世球",         tier:6, cat:"創世", price:48000,shape:"egg",    c1:"#ffe89c", c2:"#36227a", glow:"#ffd978", goal:true, desc:"『オルフィック・エッグ』。天球の箱庭の中心で賢者の石が恒星として燃え続ける究極の秘宝。" },
    { id:"nocturne_genesis",    name:"夜の創世記",           tier:6, cat:"創世", price:99999,shape:"egg",    c1:"#fff5cc", c2:"#5e1975", glow:"#ffe88a", goal:true, variant:true, desc:"『ノクターン・ジェネシス』。夜の錬金術師が辿り着いた真理そのもの。新たな夜空がここに生まれる。" },
  ];

  const ITEMS = {};
  RAW_ITEMS.forEach((it) => { ITEMS[it.id] = it; });

  // =========================================================
  // 全78固有レシピ（2〜4個投入時、ペアが含まれていれば優先発動）
  // =========================================================
  const RECIPES = [
    { a:"lavender",    b:"lavender",    result:"lavender_oil",   variants:[{ id:"moon_lavender_oil", chance:0.13 }], hint:"同じ紫の植物を重ねて蒸留" },
    { a:"rose",        b:"rose",        result:"rose_water",     variants:[{ id:"crimson_dew",       chance:0.13 }], hint:"紅の花弁を重ねて蒸留" },
    { a:"beeswax",     b:"lavender",    result:"sleep_balm",     variants:[], hint:"有機蝋 × 紫の香り植物" },
    { a:"beeswax",     b:"rose",        result:"sealing_wax",    variants:[], hint:"有機蝋 × 紅の花弁" },
    { a:"beeswax",     b:"beeswax",     result:"candle",         variants:[{ id:"blue_flame_candle", chance:0.11 }], hint:"有機蝋同士を練り固める" },
    { a:"quartz",      b:"quartz",      result:"glass_bead",     variants:[{ id:"prism_bead",        chance:0.12 }], hint:"透明な鉱物同士を熔融" },
    { a:"quartz",      b:"lavender",    result:"amethyst_shard", variants:[], hint:"鉱物 × 紫の植物" },
    { a:"quartz",      b:"rose",        result:"rose_quartz",    variants:[], hint:"鉱物 × 紅の花弁" },
    { a:"wine_lees",   b:"wine_lees",   result:"aqua_vitae",     variants:[{ id:"angel_spirit",      chance:0.13 }], hint:"発酵の澱を重ねて高純度蒸留" },
    { a:"wine_lees",   b:"rose",        result:"rose_tincture",  variants:[{ id:"black_rose_water",  chance:0.14 }], hint:"発酵の澱 × 紅の花弁" },
    { a:"wine_lees",   b:"lavender",    result:"herb_elixir",    variants:[], hint:"発酵の澱 × 紫の植物" },
    { a:"sea_salt",    b:"quartz",      result:"soda_glass",     variants:[{ id:"venetian_glass",    chance:0.12 }], hint:"海の結晶 × 透明鉱物" },
    { a:"sea_salt",    b:"copper",      result:"verdigris",      variants:[], hint:"海の結晶 × 赤銅の金属" },
    { a:"sea_salt",    b:"beeswax",     result:"purified_salt",  variants:[], hint:"海の結晶 × 有機蝋の精製" },
    { a:"copper",      b:"copper",      result:"refined_copper", variants:[{ id:"rose_copper",       chance:0.11 }], hint:"赤銅の金属同士を再精錬" },
    { a:"copper",      b:"quartz",      result:"brass_wire",     variants:[], hint:"赤銅の金属 × 硬い鉱物" },
    { a:"amber",       b:"beeswax",     result:"amber_varnish",  variants:[], hint:"太古の樹脂 × 有機蝋" },
    { a:"amber",       b:"wine_lees",   result:"amber_resin",    variants:[{ id:"fossil_amber",      chance:0.13 }], hint:"太古の樹脂 × 発酵の澱" },
    { a:"amber",       b:"copper",      result:"static_coil",    variants:[], hint:"静電気の樹脂 × 赤銅" },
    { a:"sulfur",      b:"copper",      result:"vitriol",        variants:[], hint:"火山の火素材 × 赤銅" },
    { a:"sulfur",      b:"sea_salt",    result:"nitre",          variants:[{ id:"phoenix_powder",    chance:0.11 }], hint:"火の結晶 × 海の塩" },
    { a:"mercury",     b:"sulfur",      result:"cinnabar",       variants:[{ id:"dragon_cinnabar",   chance:0.12 }], hint:"液体金属 × 火の結晶" },
    { a:"mercury",     b:"copper",      result:"amalgam",        variants:[], hint:"液体金属 × 赤銅" },
    { a:"nacre",       b:"sea_salt",    result:"pearl_powder",   variants:[], hint:"深海の貝 × 海の塩" },
    { a:"nacre",       b:"quartz",      result:"opal_shard",     variants:[{ id:"black_opal",        chance:0.12 }], hint:"深海の貝 × 透明鉱物" },
    { a:"meteor_iron", b:"copper",      result:"star_steel",     variants:[{ id:"astral_alloy",      chance:0.11 }], hint:"星の鉄 × 赤銅の鍛造" },
    { a:"meteor_iron", b:"quartz",      result:"star_dust",      variants:[], hint:"星の鉄 × 石英の研磨" },

    { a:"aqua_vitae",    b:"lavender_oil",  result:"nocturne_perfume",  variants:[{ id:"eclipse_perfume", chance:0.12 }], hint:"蒸留酒 × 紫の精油" },
    { a:"rose_tincture", b:"herb_elixir",   result:"healing_potion",    variants:[{ id:"panacea_drop",    chance:0.11 }], hint:"紅の抽出液 × 薬草の酒" },
    { a:"soda_glass",    b:"glass_bead",    result:"glass_sphere",      variants:[{ id:"celestial_dome",  chance:0.12 }], hint:"透明硝子 × 硝子玉" },
    { a:"soda_glass",    b:"amber_varnish", result:"convex_lens",       variants:[], hint:"透明硝子 × 琥珀ワニス" },
    { a:"refined_copper",b:"brass_wire",    result:"brass_gears",       variants:[{ id:"chronos_gear",    chance:0.11 }], hint:"精錬銅 × 真鍮細線" },
    { a:"amalgam",       b:"nitre",         result:"alchemical_silver", variants:[{ id:"moon_silver",     chance:0.12 }], hint:"銀色合金 × 精製火薬" },
    { a:"vitriol",       b:"purified_salt", result:"aqua_regia",        variants:[], hint:"翠の酸結晶 × 浄化塩" },
    { a:"cinnabar",      b:"aqua_regia",    result:"red_mercury",       variants:[{ id:"scarlet_elixir",  chance:0.12 }], hint:"朱紅の結晶 × 禁断の酸" },
    { a:"amethyst_shard",b:"rose_quartz",   result:"twin_crystal",      variants:[], hint:"紫水晶 × 紅水晶" },
    { a:"verdigris",     b:"pearl_powder",  result:"lapis_pigment",     variants:[], hint:"緑青顔料 × 真珠粉" },
    { a:"candle",        b:"sealing_wax",   result:"ritual_taper",      variants:[], hint:"浄化の蝋燭 × 緋色の封蝋" },
    { a:"sleep_balm",    b:"rose_water",    result:"dream_mist",        variants:[], hint:"安眠の香膏 × 薔薇の蒸留水" },
    { a:"amber_resin",   b:"static_coil",   result:"ley_capacitor",     variants:[], hint:"黄金樹液 × 静電の銅環" },
    { a:"opal_shard",    b:"pearl_powder",  result:"lunar_pearl",       variants:[{ id:"mermaid_tear",    chance:0.12 }], hint:"遊色鉱石 × 真珠粉" },
    { a:"star_steel",    b:"brass_gears",   result:"astrolabe_ring",    variants:[], hint:"星鋼 × 真鍮の歯車" },
    { a:"star_dust",     b:"lapis_pigment", result:"star_chart",        variants:[], hint:"星屑の砂 × 群青の絵具" },
    { a:"refined_copper",b:"vitriol",       result:"alchemical_gold",   variants:[{ id:"solar_gold",      chance:0.11 }], hint:"精錬銅 × 緑礬の結晶" },
    { a:"glass_sphere",  b:"mercury",       result:"silver_mirror",     variants:[], hint:"透明硝子球 × 液体金属" },

    { a:"black_rose_water", b:"moon_lavender_oil", result:"midnight_essence", variants:[], hint:"【裏】黒薔薇の亜種 × 月夜の精油" },
    { a:"crimson_dew",      b:"angel_spirit",      result:"vampire_wine",     variants:[], hint:"【裏】深紅の朝露 × 天使の蒸留酒" },
    { a:"venetian_glass",   b:"prism_bead",        result:"aurora_chalice",   variants:[], hint:"【裏】最高峰の硝子 × 虹彩の珠" },
    { a:"blue_flame_candle",b:"phoenix_powder",    result:"eternal_wick",     variants:[], hint:"【裏】蒼炎の蝋燭 × 不死鳥の火粉" },
    { a:"dragon_cinnabar",  b:"rose_copper",       result:"orichalcum",       variants:[], hint:"【裏】龍血の辰砂 × 紅蓮銅" },
    { a:"black_opal",       b:"fossil_amber",      result:"time_capsule",     variants:[], hint:"【裏】黒蛋白石 × 太古の琥珀" },
    { a:"ash",              b:"phoenix_powder",    result:"reborn_ember",     variants:[], hint:"【裏】昇華の灰 × 再生の火粉" },

    { a:"alchemical_gold",  b:"aqua_regia",     result:"pure_gold",           variants:[{ id:"philosopher_gold", chance:0.10 }], hint:"錬成金 × 王水" },
    { a:"alchemical_silver",b:"lunar_pearl",    result:"lunar_crystal",       variants:[{ id:"selene_teardrop",  chance:0.10 }], hint:"錬成銀 × 月光真珠" },
    { a:"pure_gold",        b:"convex_lens",    result:"solar_crystal",       variants:[{ id:"helios_core",      chance:0.10 }], hint:"完全な純金 × 集光レンズ" },
    { a:"healing_potion",   b:"red_mercury",    result:"elixir_of_life",      variants:[], hint:"癒しの霊薬 × 紅の水銀" },
    { a:"solar_crystal",    b:"lunar_crystal",  result:"rebis_gem",           variants:[], hint:"太陽の結晶 × 月の結晶" },
    { a:"red_mercury",      b:"ritual_taper",   result:"rubedo_flame",        variants:[], hint:"紅の水銀 × 儀式の蝋燭" },
    { a:"glass_sphere",     b:"lapis_pigment",  result:"night_sky_globe",     variants:[], hint:"透明な硝子球 × 群青の絵具" },
    { a:"astrolabe_ring",   b:"convex_lens",    result:"celestial_clockwork", variants:[{ id:"orrery_heart",     chance:0.10 }], hint:"星鋼の天球輪 × 光学レンズ" },
    { a:"star_chart",       b:"star_dust",      result:"nebula_essence",      variants:[{ id:"milky_way_vial",   chance:0.10 }], hint:"黄金の星図 × 星屑の砂" },
    { a:"night_sky_globe",  b:"nebula_essence", result:"mini_galaxy",         variants:[], hint:"夜空の硝子球 × 星雲の濃縮瓶" },
    { a:"silver_mirror",    b:"twin_crystal",   result:"astral_prism",        variants:[], hint:"水銀の魔鏡 × 調和の双晶" },

    { a:"ley_capacitor",    b:"astral_alloy",     result:"ether_core",        variants:[], hint:"【裏】蓄電瓶 × 蒼穹合金" },
    { a:"eclipse_perfume",  b:"midnight_essence", result:"nocturne_royal",    variants:[], hint:"【裏】月蝕の香水 × 真夜中の魔香" },
    { a:"panacea_drop",     b:"vampire_wine",     result:"ambrosia",          variants:[], hint:"【裏】万能薬の雫 × 紅月の聖餐酒" },
    { a:"celestial_dome",   b:"aurora_chalice",   result:"bifrost_vessel",    variants:[], hint:"【裏】天球硝子ドーム × 極光の聖杯" },
    { a:"moon_silver",      b:"orichalcum",       result:"mythril_crown",     variants:[], hint:"【裏】月影の銀 × オリハルコン片" },
    { a:"chronos_gear",     b:"time_capsule",     result:"hourglass_of_aeon", variants:[], hint:"【裏】刻限の黄金歯車 × 太古の封時石" },
    { a:"reborn_ember",     b:"eternal_wick",     result:"eternal_starlight", variants:[], hint:"【裏】蘇生の種火 × 消えざる蒼炎灯" },
    { a:"solar_gold",       b:"mermaid_tear",     result:"dawn_chalice",      variants:[], hint:"【裏】太陽の純金 × 人魚の涙珠" },
    { a:"scarlet_elixir",   b:"rubedo_flame",     result:"crimson_heart",     variants:[], hint:"【裏】紅蓮の流体金属 × 赤化の炉心" },

    { a:"rebis_gem",           b:"elixir_of_life",      result:"philosopher_stone", variants:[{ id:"crimson_philosopher", chance:0.09 }], hint:"【大業】両性結晶（レビス） × 不老の霊薬" },
    { a:"mini_galaxy",         b:"celestial_clockwork", result:"celestial_garden",  variants:[{ id:"eden_cosmos",         chance:0.09 }], hint:"【大業】硝子の中の小銀河 × 天球の精密機構" },
    { a:"philosopher_stone",   b:"celestial_garden",    result:"orphic_egg",        variants:[{ id:"nocturne_genesis",    chance:0.10 }], hint:"【創世】二つの大業をひとつに結ぶ" },
    { a:"crimson_philosopher", b:"eden_cosmos",         result:"nocturne_genesis",  variants:[], hint:"【創世】二つの完全亜種をひとつに" },
    { a:"philosopher_stone",   b:"eden_cosmos",         result:"orphic_egg",        variants:[{ id:"nocturne_genesis",    chance:0.35 }], hint:"【創世】賢者の石 × 星海の楽園球" },
    { a:"crimson_philosopher", b:"celestial_garden",    result:"orphic_egg",        variants:[{ id:"nocturne_genesis",    chance:0.35 }], hint:"【創世】完全賢者石 × 天球の箱庭" },
    { a:"dream_mist",          b:"astral_prism",        result:"nebula_essence",    variants:[{ id:"milky_way_vial",      chance:0.18 }], hint:"夢見の霧 × 星光のプリズム" },
  ];

  const RECIPE_MAP = {};
  const RESULT_TO_RECIPES = {};
  const makeKey = (x, y) => (x < y ? `${x}__${y}` : `${y}__${x}`);

  RECIPES.forEach((r) => {
    RECIPE_MAP[makeKey(r.a, r.b)] = r;
    if (!RESULT_TO_RECIPES[r.result]) RESULT_TO_RECIPES[r.result] = [];
    RESULT_TO_RECIPES[r.result].push(r);
    (r.variants || []).forEach((v) => {
      if (!RESULT_TO_RECIPES[v.id]) RESULT_TO_RECIPES[v.id] = [];
      RESULT_TO_RECIPES[v.id].push({ ...r, isVariantDrop: true, variantChance: v.chance });
    });
  });

  const RANK_MAP = {};
  RANKS.forEach((r, idx) => { RANK_MAP[r.key] = { ...r, idx }; });

  // =========================================================
  // 16次元ベクトル演算エンジン（可視8D + 潜在8D）
  // =========================================================
  function normalizeBlock(arr, offset, len) {
    let sumSq = 0;
    for (let i = 0; i < len; i++) sumSq += arr[offset + i] * arr[offset + i];
    const norm = Math.sqrt(sumSq);
    if (norm < 1e-8) return;
    for (let i = 0; i < len; i++) arr[offset + i] /= norm;
  }

  function normalize16(v) {
    const out = v.slice(0, 16);
    // 可視8軸は非負にクランプ後L2正規化、潜在8軸は符号付きのままL2正規化
    for (let i = 0; i < 8; i++) out[i] = Math.max(0, out[i]);
    normalizeBlock(out, 0, 8);
    normalizeBlock(out, 8, 8);
    return out;
  }

  function cosineRange(a, b, offset, len) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < len; i++) {
      const av = a[offset + i], bv = b[offset + i];
      dot += av * bv;
      na += av * av;
      nb += bv * bv;
    }
    if (na < 1e-8 || nb < 1e-8) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  function hybridSimilarity(a, b) {
    const visSim = cosineRange(a, b, 0, 8);   // [0, 1]
    const latSim = cosineRange(a, b, 8, 8);   // [-1, 1]
    return 0.56 * visSim + 0.44 * ((latSim + 1) * 0.5);
  }

  // 2ベクトル間の非線形相互作用（単語ベクトルの組成演算）
  function computePairInteraction(va, vb, isSame) {
    const delta = new Array(16).fill(0);
    if (isSame) {
      // 同種濃縮：支配的な可視軸を尖鋭化し、潜在軸を「高純度・揮発・光学・調和」へシフト
      for (let i = 0; i < 8; i++) delta[i] = Math.pow(va[i], 1.5) * 0.45;
      delta[8]  =  0.42; // 揮発・精製度↑
      delta[9]  =  0.34; // 光学透過↑
      delta[15] =  0.38; // 調和度↑
    } else {
      // 異種混合の双線形相互作用（属性の組み合わせから新しい潜在特徴が生まれる）
      delta[8]  = (va[0] * vb[2] + va[2] * vb[0]) * 0.65 - (va[4] * vb[3]) * 0.35; // 植物×水＝揮発芳香
      delta[9]  = (va[3] * vb[2] + va[3] * vb[6] + vb[3] * va[6]) * 0.72;          // 硝子×海/星＝光学屈折
      delta[10] = (va[1] * vb[4] + va[4] * vb[1]) * 0.80;                          // 炎×金属＝熱変成
      delta[11] = (va[4] * vb[3] + va[4] * vb[6] + vb[4] * va[6]) * 0.72;          // 金属×鉱/星＝精密機構
      delta[12] = (va[0] * vb[7] + va[7] * vb[2]) * 0.65;                          // 植物×生命＝有機流動
      delta[13] = (va[5] * vb[6] + va[5] * vb[1] + va[5] * vb[7]) * 0.55;          // 神秘×星/炎＝深淵性
      delta[14] = (va[3] * vb[5] + va[6] * vb[3]) * 0.48;                          // 鉱×神秘/星＝古層・時間
      delta[15] = 0.24 + (va[7] * vb[6] + va[1] * vb[2]) * 0.50;                   // 対極結合＝調和
      // 潜在軸同士のハダマール積による微細な高次回転（人為では読めない深層座標）
      for (let k = 0; k < 8; k++) {
        const nextK = (k + 3) % 8;
        delta[8 + k] += (va[8 + k] * vb[8 + nextK] - vb[8 + k] * va[8 + nextK]) * 0.22;
      }
    }
    return delta;
  }

  // 決定論的ハッシュ（個体固有の微小な潜在座標シグネチャ用）
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // 基礎素材12種＋灰の初期16Dシード（[植物,炎,水海,鉱硝,金属,神秘,星天,生命 | 揮発,光学,熱性,精密,流動,深淵,古層,調和]）
  const BASE_SEEDS = {
    ash:         [0.05, 0.45, 0.00, 0.35, 0.15, 0.30, 0.05, 0.00,  -0.4, -0.6,  0.2, -0.5, -0.7,  0.5,  0.4, -0.6],
    lavender:    [0.92, 0.00, 0.18, 0.00, 0.00, 0.38, 0.12, 0.32,   0.7,  0.1, -0.3, -0.4,  0.8,  0.3, -0.2,  0.2],
    rose:        [0.85, 0.16, 0.15, 0.00, 0.00, 0.24, 0.05, 0.65,   0.5,  0.1,  0.2, -0.5,  0.7,  0.2, -0.3,  0.3],
    beeswax:     [0.35, 0.52, 0.00, 0.15, 0.00, 0.14, 0.00, 0.54,  -0.5, -0.2,  0.3,  0.1,  0.3, -0.4,  0.2,  0.4],
    quartz:      [0.00, 0.05, 0.10, 0.96, 0.12, 0.18, 0.22, 0.00,  -0.6,  0.9, -0.2,  0.7, -0.8, -0.2,  0.5,  0.3],
    copper:      [0.00, 0.32, 0.00, 0.24, 0.94, 0.08, 0.10, 0.12,  -0.8, -0.5,  0.6,  0.7, -0.7, -0.2,  0.3,  0.1],
    wine_lees:   [0.42, 0.18, 0.68, 0.00, 0.00, 0.36, 0.00, 0.58,   0.8,  0.2,  0.3, -0.6,  0.9,  0.4,  0.3,  0.2],
    sea_salt:    [0.00, 0.00, 0.88, 0.62, 0.00, 0.16, 0.10, 0.14,  -0.4,  0.6, -0.6,  0.5, -0.3, -0.5,  0.4,  0.5],
    amber:       [0.38, 0.42, 0.00, 0.54, 0.00, 0.46, 0.14, 0.42,  -0.3,  0.7,  0.4,  0.2,  0.1,  0.1,  0.9,  0.4],
    sulfur:      [0.00, 0.96, 0.00, 0.32, 0.18, 0.34, 0.05, 0.10,   0.3, -0.3,  0.95, 0.0, -0.4,  0.5,  0.2, -0.2],
    mercury:     [0.00, 0.14, 0.58, 0.08, 0.88, 0.62, 0.24, 0.22,   0.4,  0.5,  0.2,  0.4,  0.9,  0.6,  0.1,  0.3],
    nacre:       [0.00, 0.00, 0.84, 0.44, 0.12, 0.56, 0.36, 0.30,  -0.2,  0.85,-0.5,  0.4,  0.2,  0.2,  0.5,  0.6],
    meteor_iron: [0.00, 0.22, 0.00, 0.30, 0.78, 0.52, 0.96, 0.08,  -0.5,  0.2,  0.3,  0.8, -0.7,  0.6,  0.8,  0.5],
  };

  // 全117アイテムの16D埋め込みベクトルを構築（レシピグラフ伝播）
  const VECTORS = {};
  Object.keys(BASE_SEEDS).forEach((id) => {
    VECTORS[id] = normalize16(BASE_SEEDS[id]);
  });

  // Tier 2→6へ順番に伝播（5パス回して全ノード収束）
  for (let pass = 0; pass < 6; pass++) {
    RECIPES.forEach((r) => {
      const va = VECTORS[r.a];
      const vb = VECTORS[r.b];
      if (!va || !vb) return;
      const isSame = r.a === r.b;
      const inter = computePairInteraction(va, vb, isSame);

      const assignItemVec = (targetId, isVar) => {
        const it = ITEMS[targetId];
        if (!it) return;
        const vec = new Array(16);
        const h = hashSeed(targetId);
        for (let i = 0; i < 16; i++) {
          vec[i] = va[i] + vb[i] + inter[i];
        }
        // 個体特性バイアス（レア亜種・裏アイテム・ゴールは潜在空間でさらに特徴的に分離）
        if (isVar) {
          vec[5]  += 0.28; // 神秘↑
          vec[9]  += 0.35; // 光学↑
          vec[13] += 0.38; // 深淵↑
          vec[15] += 0.30; // 調和↑
        }
        if (it.secret) {
          vec[5]  += 0.35;
          vec[13] += 0.55;
        }
        if (it.goal) {
          vec[6]  += 0.30;
          vec[7]  += 0.30;
          vec[15] += 0.75;
        }
        // 微小な固有摂動（同じ親から生まれた亜種同士でも独立座標を保つ）
        for (let k = 0; k < 8; k++) {
          const bit = (((h >> (k * 3)) & 7) / 7) * 2 - 1;
          vec[8 + k] += bit * 0.14;
        }
        VECTORS[targetId] = normalize16(vec);
      };

      assignItemVec(r.result, false);
      (r.variants || []).forEach((v) => assignItemVec(v.id, true));
    });
  }

  // 万一未計算ノードがあれば補完
  RAW_ITEMS.forEach((it) => {
    if (!VECTORS[it.id]) {
      VECTORS[it.id] = normalize16([0.2, 0.2, 0.2, 0.2, 0.2, 0.4, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.3]);
    }
  });

  // =========================================================
  // 2〜4素材投入時の合成ベクトル解析＆ハイブリッド推論
  // =========================================================
  function combineSpecimenVectors(specimens) {
    const acc = new Array(16).fill(0);
    // 重み付き和（高Tier・高ランクほど支配力が強い）
    specimens.forEach((sp) => {
      const it = ITEMS[sp.itemId];
      const v = VECTORS[sp.itemId];
      const w = 1 + (it.tier || 1) * 0.22 + (RANK_MAP[sp.rank].score - 3) * 0.08;
      for (let i = 0; i < 16; i++) acc[i] += v[i] * w;
    });

    // 全ペア相互作用（2個で1ペア、3個で3ペア、4個で6ペア）
    const pairCount = (specimens.length * (specimens.length - 1)) / 2;
    const pairScale = 1 / Math.max(1, Math.sqrt(pairCount));
    let samePairs = 0;

    for (let i = 0; i < specimens.length; i++) {
      for (let j = i + 1; j < specimens.length; j++) {
        const isSame = specimens[i].itemId === specimens[j].itemId;
        if (isSame) samePairs++;
        const inter = computePairInteraction(VECTORS[specimens[i].itemId], VECTORS[specimens[j].itemId], isSame);
        for (let k = 0; k < 16; k++) acc[k] += inter[k] * pairScale;
      }
    }

    // 3〜4個重複時の濃縮ボーナス
    if (samePairs >= 2) {
      for (let i = 0; i < 8; i++) acc[i] = Math.pow(Math.max(0, acc[i]), 1.25);
      acc[8]  += 0.35;
      acc[9]  += 0.35;
      acc[15] += 0.45;
    }

    return {
      vec: normalize16(acc),
      concentrationRatio: pairCount > 0 ? samePairs / pairCount : 0,
    };
  }

  function analyzeInputs(specimens) {
    if (!specimens || specimens.length < 2) return null;

    const { vec: combinedVec, concentrationRatio } = combineSpecimenVectors(specimens);
    const tiers = specimens.map((sp) => ITEMS[sp.itemId].tier);
    const maxTier = Math.max(...tiers);
    const avgTier = tiers.reduce((a, b) => a + b, 0) / tiers.length;
    const countBonus = (specimens.length - 2) * 0.44; // 3個:+0.44, 4個:+0.88
    const targetTier = Math.min(maxTier >= 4 ? 5.2 : 4.2, avgTier + 0.72 + countBonus);

    // 1. 投入ペアの中に固有レシピが含まれているかチェック
    const matchedPairs = [];
    for (let i = 0; i < specimens.length; i++) {
      for (let j = i + 1; j < specimens.length; j++) {
        const rec = RECIPE_MAP[makeKey(specimens[i].itemId, specimens[j].itemId)];
        if (rec) {
          const outIt = ITEMS[rec.result];
          const sim = hybridSimilarity(combinedVec, VECTORS[rec.result]);
          matchedPairs.push({ rec, idxA: i, idxB: j, outTier: outIt.tier, isGoal: !!outIt.goal, isSecret: !!outIt.secret, sim });
        }
      }
    }

    let bestMatch = null;
    if (matchedPairs.length > 0) {
      // ゴール＞裏レシピ＞高Tier＞全体ベクトル類似度 の優先順で選定
      matchedPairs.sort((p, q) =>
        (q.isGoal - p.isGoal) ||
        (q.isSecret - p.isSecret) ||
        (q.outTier - p.outTier) ||
        (q.sim - p.sim)
      );
      bestMatch = matchedPairs[0];
    }

    // 余った3・4枠目の触媒解析
    let catalysts = [];
    let catalystAffinity = 0;
    if (bestMatch) {
      catalysts = specimens.filter((_, idx) => idx !== bestMatch.idxA && idx !== bestMatch.idxB);
      if (catalysts.length > 0) {
        const targetVec = VECTORS[bestMatch.rec.result];
        const sumAff = catalysts.reduce((s, c) => s + hybridSimilarity(VECTORS[c.itemId], targetVec), 0);
        catalystAffinity = sumAff / catalysts.length;
      }
    }

    // 2. 深層ベクトル近傍候補（固有レシピが無い場合、必ずここからソフトマックス選出）
    const inputIdSet = new Set(specimens.map((s) => s.itemId));
    const hasSpecialInput = specimens.some((s) => ITEMS[s.itemId].variant || ITEMS[s.itemId].secret);
    const maxAllowedTier = maxTier >= 4 ? (specimens.length >= 3 ? 5 : 4) : Math.min(4, maxTier + (specimens.length >= 3 ? 2 : 1));

    const scored = [];
    RAW_ITEMS.forEach((it) => {
      if (it.tier < 2 || it.id === "ash") return;
      if (it.tier > maxAllowedTier) return;
      if (it.goal && !(maxTier >= 4 && specimens.length >= 3)) return;
      if (inputIdSet.has(it.id) && !it.variant) return;

      const sim = hybridSimilarity(combinedVec, VECTORS[it.id]);
      const tierPenalty = -0.26 * Math.abs(it.tier - targetTier);
      const secretAdj = it.secret ? (hasSpecialInput || combinedVec[13] > 0.36 ? 0.04 : -0.22) : 0;
      const varAdj = it.variant ? (-0.12 + concentrationRatio * 0.14) : 0;
      const score = sim + tierPenalty + secretAdj + varAdj;
      scored.push({ item: it, sim, score });
    });

    scored.sort((a, b) => b.score - a.score);
    const topK = scored.slice(0, 4);
    const temp = 0.085;
    const maxS = topK.length ? topK[0].score : 0;
    const exps = topK.map((x) => Math.exp((x.score - maxS) / temp));
    const expSum = exps.reduce((a, b) => a + b, 0) || 1;
    const previewCandidates = topK.map((x, idx) => ({
      itemId: x.item.id,
      sim: x.sim,
      prob: exps[idx] / expSum,
    }));

    // 3. UI表示用の可視属性上位3つ＆潜在空間の詩的リーディング
    const topVisible = VISIBLE_AXES
      .map((ax) => ({ ...ax, val: combinedVec[ax.idx] }))
      .filter((ax) => ax.val > 0.16)
      .sort((a, b) => b.val - a.val)
      .slice(0, 3);

    let domLatIdx = 0, domLatAbs = 0;
    for (let k = 0; k < 8; k++) {
      if (Math.abs(combinedVec[8 + k]) > domLatAbs) {
        domLatAbs = Math.abs(combinedVec[8 + k]);
        domLatIdx = k;
      }
    }
    const latentSign = combinedVec[8 + domLatIdx] >= 0 ? 1 : 0;
    const latentLabel = LATENT_SIGNATURES[domLatIdx][latentSign];

    return {
      matchedRecipe: bestMatch ? bestMatch.rec : null,
      catalysts,
      catalystAffinity,
      combinedVec,
      concentrationRatio,
      targetTier,
      previewCandidates,
      topVisible,
      latentLabel,
    };
  }

  function resolveSynthesis(specimens, upgrades, atelierRank) {
    const analysis = analyzeInputs(specimens);
    const coilLv = upgrades.coil || 0;
    const burnerLv = upgrades.burner || 0;
    const catCount = analysis.catalysts.length;

    let itemId;
    let isVariant = false;
    let mode = "recipe"; // recipe | catalyst | vector
    let similarity = 1.0;

    if (analysis.matchedRecipe) {
      const rec = analysis.matchedRecipe;
      itemId = rec.result;
      mode = catCount > 0 ? "catalyst" : "recipe";
      similarity = catCount > 0 ? analysis.catalystAffinity : 1.0;

      // 触媒の相性と数でレア亜種発生率が跳ね上がる
      if (rec.variants && rec.variants.length > 0) {
        const catVarBonus = catCount * (0.045 + analysis.catalystAffinity * 0.07);
        const bonus = coilLv * 0.032 + (atelierRank >= 6 ? 0.04 : 0) + catVarBonus;
        for (const v of rec.variants) {
          if (Math.random() < Math.min(0.75, v.chance + bonus)) {
            itemId = v.id;
            isVariant = true;
            break;
          }
        }
      }
    } else {
      // 16D 深層ベクトルソフトマックス抽選（必ず何かが生まれる）
      mode = "vector";
      const cands = analysis.previewCandidates;
      let r = Math.random();
      let picked = cands[0];
      for (const c of cands) {
        r -= c.prob;
        if (r <= 0) { picked = c; break; }
      }
      itemId = picked ? picked.itemId : "glass_bead";
      similarity = picked ? picked.sim : 0.7;
      isVariant = Boolean(ITEMS[itemId].variant);

      // 選出された通常品に亜種が存在すれば、低確率でさらに昇格
      if (!isVariant) {
        const recs = RESULT_TO_RECIPES[itemId] || [];
        const baseRec = recs.find((x) => !x.isVariantDrop && x.variants && x.variants.length > 0);
        if (baseRec) {
          const boost = coilLv * 0.028 + analysis.concentrationRatio * 0.1 + (specimens.length - 2) * 0.04;
          if (Math.random() < Math.min(0.65, baseRec.variants[0].chance + boost)) {
            itemId = baseRec.variants[0].id;
            isVariant = true;
          }
        }
      }
    }

    // 品質（S〜E）遺伝＋触媒ブースト＋下剋上
    const avgScore = specimens.reduce((s, sp) => s + RANK_MAP[sp.rank].score, 0) / specimens.length;
    const extraCountBoost = (specimens.length - 2) * 0.34;
    const catQualityBoost = catCount > 0 ? (analysis.catalystAffinity * 0.65 * catCount) : 0;
    const miracleChance = 0.045 + burnerLv * 0.022 + (atelierRank >= 6 ? 0.03 : 0) + catCount * 0.025;

    let isMiracle = false;
    let score = avgScore + (Math.random() * 2.1 - 0.8) + burnerLv * 0.22 + extraCountBoost + catQualityBoost;
    if (Math.random() < miracleChance) {
      isMiracle = true;
      score = Math.max(score + 2, 6);
    }

    const finalScore = Math.max(1, Math.min(6, Math.round(score)));
    const rankKey = (RANKS.find((r) => r.score === finalScore) || RANK_MAP.C).key;

    // 変異タグ抽選（触媒の投入＆不協和カオスでも変異が起きやすい）
    let mutation = null;
    const chaosBonus = (mode === "catalyst" && analysis.catalystAffinity < 0.55) ? 0.10 : 0;
    const mutChance =
      0.06 +
      coilLv * 0.04 +
      (rankKey === "S" ? 0.15 : rankKey === "A" ? 0.07 : 0) +
      (isVariant ? 0.12 : 0) +
      (specimens.length - 2) * 0.06 +
      chaosBonus;

    if (Math.random() < Math.min(0.82, mutChance)) {
      const keys = Object.keys(MUTATIONS);
      mutation = keys[Math.floor(Math.random() * keys.length)];
    }

    const item = ITEMS[itemId];
    const isReversal = (isMiracle || rankKey === "S" || item.goal || (isVariant && Math.random() < 0.52)) && Math.random() < 0.72;

    return {
      itemId,
      rankKey,
      mutation,
      isVariant,
      isMiracle,
      isReversal,
      mode,
      similarity,
      catalystCount: catCount,
      analysis,
    };
  }

  return {
    RANKS,
    RANK_MAP,
    VISIBLE_AXES,
    MUTATIONS,
    ATELIER_RANKS,
    UPGRADES,
    CRATES,
    ITEMS,
    RAW_ITEMS,
    RECIPES,
    RECIPE_MAP,
    RESULT_TO_RECIPES,
    VECTORS,
    makeKey,
    analyzeInputs,
    resolveSynthesis,
  };
})();