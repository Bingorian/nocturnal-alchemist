/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v2.0
   Hybrid Graphics Engine:
     - Three.js WebGL PBR Gem & Astrolabe 3D Stage (Drag-to-Rotate)
     - Reusable 3D Detail Modal Viewer (Single WebGL Context)
     - High-DPI Faceted 2D Canvas Thumbnail Renderer (Cached)
   ========================================================= */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

const D = window.GAME_DATA;

// =========================================================
// 1. 共通：プロシージャル環境マップ＆3D標本ビルダー
// =========================================================
function buildEnvironmentTexture(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x090e1f);

  // 宝石のファセットに美しい反射を作る発光パネル群
  const panels = [
    { pos: [6, 7, 5],   scale: [5, 5, 0.2], color: 0xfff4d6 },
    { pos: [-7, 4, 4],  scale: [4, 6, 0.2], color: 0x8cc8ff },
    { pos: [0, -6, 4],  scale: [8, 4, 0.2], color: 0xb97dff },
    { pos: [0, 6, -7],  scale: [7, 5, 0.2], color: 0xffd275 },
    { pos: [-5, -3, -5],scale: [5, 5, 0.2], color: 0x45d6ff },
  ];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  panels.forEach((p) => {
    const m = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: p.color }));
    m.position.set(...p.pos);
    m.scale.set(...p.scale);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  });

  const tex = pmrem.fromScene(envScene, 0.035).texture;
  pmrem.dispose();
  boxGeo.dispose();
  return tex;
}

function makeGemMaterial(item, opts = {}) {
  const { unknown = false, mutation = null, metallic = false, glass = false } = opts;
  const c1 = new THREE.Color(unknown ? "#1f263a" : item.c1);
  const c2 = new THREE.Color(unknown ? "#0b0f1c" : item.c2);
  const glow = new THREE.Color(unknown ? "#121728" : (item.glow || item.c1));

  if (unknown) {
    return new THREE.MeshStandardMaterial({
      color: c1,
      roughness: 0.65,
      metalness: 0.2,
      flatShading: true,
    });
  }

  if (metallic) {
    return new THREE.MeshPhysicalMaterial({
      color: c1,
      emissive: c2,
      emissiveIntensity: 0.28,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      iridescence: mutation === "aurora" ? 1.0 : 0.35,
      iridescenceIOR: 1.6,
      flatShading: true,
    });
  }

  if (glass) {
    return new THREE.MeshPhysicalMaterial({
      color: c1,
      emissive: glow,
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.02,
      transmission: 0.88,
      thickness: 1.6,
      ior: 1.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: mutation === "aurora" ? 1.0 : 0.45,
      iridescenceIOR: 1.45,
      transparent: true,
      opacity: 0.95,
    });
  }

  // 宝石・結晶マテリアル（屈折＋ファセット反射＋クリアコート）
  return new THREE.MeshPhysicalMaterial({
    color: c1,
    emissive: c2,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.08,
    transmission: 0.72,
    thickness: 2.0,
    ior: 2.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: mutation === "aurora" ? 1.0 : 0.62,
    iridescenceIOR: 1.75,
    flatShading: true,
    transparent: true,
    opacity: 0.96,
  });
}

function buildSpecimenMesh3D(itemId, opts = {}) {
  const { mutation = null, unknown = false } = opts;
  const item = D.ITEMS[itemId];
  const group = new THREE.Group();
  if (!item) return group;

  const glowCol = new THREE.Color(unknown ? "#182035" : (item.glow || item.c1));
  const c1 = new THREE.Color(unknown ? "#242c42" : item.c1);
  const c2 = new THREE.Color(unknown ? "#0d111e" : item.c2);

  const goldMat = new THREE.MeshStandardMaterial({
    color: unknown ? 0x3b4259 : 0xf0cf73,
    metalness: 0.92,
    roughness: 0.22,
    emissive: unknown ? 0x000000 : 0x453008,
    emissiveIntensity: 0.4,
  });

  const coreMat = new THREE.MeshBasicMaterial({
    color: unknown ? 0x20273b : glowCol,
    transparent: true,
    opacity: unknown ? 0.25 : 0.88,
  });

  const addInnerCore = (radius = 0.34) => {
    if (unknown) return;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(radius, 0), coreMat);
    core.userData.spin = 1.6;
    group.add(core);
  };

  const s = item.shape;
  if (s === "crystal") {
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    // メイン六角柱結晶（上下尖頭）
    const pts = [
      new THREE.Vector2(0.001, -1.05),
      new THREE.Vector2(0.46, -0.58),
      new THREE.Vector2(0.52, 0.42),
      new THREE.Vector2(0.001, 1.15),
    ];
    const main = new THREE.Mesh(new THREE.LatheGeometry(pts, 6), gemMat);
    group.add(main);
    // 脇結晶2本
    const sub1 = main.clone();
    sub1.scale.set(0.54, 0.58, 0.54);
    sub1.position.set(0.42, -0.22, 0.14);
    sub1.rotation.z = -0.44;
    group.add(sub1);

    const sub2 = main.clone();
    sub2.scale.set(0.44, 0.48, 0.44);
    sub2.position.set(-0.38, -0.28, -0.18);
    sub2.rotation.z = 0.52;
    sub2.rotation.x = 0.22;
    group.add(sub2);
    addInnerCore(0.26);
  } else if (s === "stone") {
    // 賢者の石系：多面体ファセット宝石＋黄金の赤道枠＋脈動コア
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), gemMat);
    stone.scale.set(0.86, 1.16, 0.86);
    group.add(stone);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.025, 12, 64), goldMat);
    halo.rotation.x = Math.PI / 2.4;
    halo.userData.spin = 0.7;
    group.add(halo);
    addInnerCore(0.44);
  } else if (s === "cosmos") {
    // 天球の箱庭・小銀河：透明ガラス球の中に渦巻く星粒＋2重天球儀リング
    const glassMat = makeGemMaterial(item, { unknown, mutation, glass: true });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.88, 36, 36), glassMat);
    group.add(sphere);

    if (!unknown) {
      const starCount = 140;
      const pos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const arm = (i % 3) * ((Math.PI * 2) / 3);
        const r = Math.pow(Math.random(), 0.7) * 0.68;
        const angle = arm + r * 4.5 + (Math.random() - 0.5) * 0.55;
        pos[i * 3] = Math.cos(angle) * r;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 0.22;
        pos[i * 3 + 2] = Math.sin(angle) * r;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const stars = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xfff2c2, size: 0.055, transparent: true, opacity: 0.95 }));
      stars.userData.spin = 0.9;
      group.add(stars);
    }

    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.028, 12, 64), goldMat);
    r1.rotation.set(0.55, 0.2, 0.4);
    r1.userData.spin = 0.6;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.02, 12, 64), goldMat);
    r2.rotation.set(-0.65, 0.4, -0.2);
    r2.userData.spin = -0.45;
    group.add(r1, r2);
    addInnerCore(0.22);
  } else if (s === "egg") {
    // 創世球：卵型ガラス宇宙＋中心で燃える賢者の石＋3重天球リング
    const glassMat = makeGemMaterial(item, { unknown, mutation, glass: true });
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.85, 36, 36), glassMat);
    egg.scale.set(0.84, 1.18, 0.84);
    group.add(egg);

    const innerStone = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshPhysicalMaterial({ color: 0xff3b62, emissive: 0xff2244, emissiveIntensity: 1.2, roughness: 0.1, flatShading: true })
    );
    innerStone.userData.spin = 1.8;
    group.add(innerStone);

    [1.12, 1.26, 1.4].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.022, 12, 64), goldMat);
      ring.rotation.set(0.6 * (i + 1), 0.4 * i, -0.5 * i);
      ring.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.45 + i * 0.22);
      group.add(ring);
    });
  } else if (s === "bottle" || s === "vial") {
    // アンティーク香水瓶・アンプル（外ガラス＋内部発光液体＋金栓）
    const isVial = s === "vial";
    const profile = isVial
      ? [new THREE.Vector2(0.01, -0.95), new THREE.Vector2(0.42, -0.85), new THREE.Vector2(0.42, 0.25), new THREE.Vector2(0.18, 0.55), new THREE.Vector2(0.18, 0.85), new THREE.Vector2(0.24, 0.90)]
      : [new THREE.Vector2(0.01, -0.92), new THREE.Vector2(0.72, -0.78), new THREE.Vector2(0.82, -0.22), new THREE.Vector2(0.55, 0.34), new THREE.Vector2(0.2, 0.62), new THREE.Vector2(0.2, 0.9), new THREE.Vector2(0.28, 0.95)];
    const glassMat = makeGemMaterial(item, { unknown, mutation, glass: true });
    const vessel = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), glassMat);
    group.add(vessel);

    const liqScale = isVial ? [0.34, 0.52, 0.34] : [0.64, 0.48, 0.64];
    const liq = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: c1, emissive: c2, emissiveIntensity: 0.75, roughness: 0.15, transparent: true, opacity: 0.92 })
    );
    liq.scale.set(...liqScale);
    liq.position.y = -0.36;
    group.add(liq);

    const stopper = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), goldMat);
    stopper.position.y = 1.04;
    group.add(stopper);
  } else if (s === "prism") {
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const prism = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.55, 4), gemMat);
    prism.position.y = 0.05;
    group.add(prism);
    addInnerCore(0.32);
  } else if (s === "ingot") {
    const metalMat = makeGemMaterial(item, { unknown, mutation, metallic: true });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.76, 0.58, 4), metalMat);
    bar.rotation.y = Math.PI / 4;
    bar.scale.set(1.45, 0.85, 0.85);
    group.add(bar);
  } else if (s === "gear") {
    const metalMat = makeGemMaterial(item, { unknown, mutation, metallic: true });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.16, 14, 32), metalMat);
    group.add(ring);
    const toothGeo = new THREE.BoxGeometry(0.18, 0.24, 0.18);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const t = new THREE.Mesh(toothGeo, goldMat);
      t.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0);
      t.rotation.z = a;
      group.add(t);
    }
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 10, 24), goldMat);
    group.add(inner);
  } else if (s === "crown") {
    const metalMat = makeGemMaterial(item, { unknown, mutation, metallic: true });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.66, 0.42, 18, 1, true), metalMat);
    base.position.y = -0.25;
    group.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 4), goldMat);
      spike.position.set(Math.cos(a) * 0.68, 0.2, Math.sin(a) * 0.68);
      group.add(spike);
    }
    addInnerCore(0.28);
  } else if (s === "mirror") {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 14, 40), goldMat);
    frame.scale.set(0.88, 1.12, 1);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.68, 36), makeGemMaterial(item, { unknown, mutation, glass: true }));
    lens.scale.set(0.88, 1.12, 1);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.65, 12), goldMat);
    handle.position.y = -1.05;
    group.add(frame, lens, handle);
  } else if (s === "orb") {
    const orbMat = makeGemMaterial(item, { unknown, mutation, glass: true });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 36, 36), orbMat);
    group.add(orb);
    addInnerCore(0.38);
  } else if (s === "amber") {
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 1), gemMat);
    lump.scale.set(0.92, 1.12, 0.78);
    group.add(lump);
    addInnerCore(0.26);
  } else if (s === "salt") {
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const cube1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), gemMat);
    cube1.rotation.set(0.45, 0.55, 0.25);
    const cube2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), gemMat);
    cube2.position.set(0.45, -0.32, 0.22);
    cube2.rotation.set(-0.3, 0.4, 0.5);
    group.add(cube1, cube2);
  } else if (s === "wax") {
    const waxMat = new THREE.MeshPhysicalMaterial({ color: c1, emissive: c2, emissiveIntensity: 0.28, roughness: 0.32, clearcoat: 0.6 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 1.15, 22), waxMat);
    cyl.position.y = -0.18;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.52, 12),
      new THREE.MeshBasicMaterial({ color: unknown ? 0x30384f : 0xffe896 })
    );
    flame.position.y = 0.68;
    group.add(cyl, flame);
  } else if (s === "herb" || s === "petal") {
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const count = s === "herb" ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), gemMat);
      leaf.scale.set(0.52, 1.35, 0.22);
      const a = (i / count) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.28, (i - 1.5) * 0.12, Math.sin(a) * 0.28);
      leaf.rotation.set(0.35, a, 0.45);
      group.add(leaf);
    }
    addInnerCore(0.2);
  } else {
    // powder / ash：光の結晶粒クラスタ
    const gemMat = makeGemMaterial(item, { unknown, mutation });
    const mound = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.72, 12), gemMat);
    mound.position.y = -0.25;
    group.add(mound);
    for (let i = 0; i < 14; i++) {
      const grain = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 + Math.random() * 0.08, 0), gemMat);
      const a = Math.random() * Math.PI * 2;
      const r = 0.2 + Math.random() * 0.62;
      grain.position.set(Math.cos(a) * r, -0.35 + Math.random() * 0.75, Math.sin(a) * r);
      group.add(grain);
    }
  }

  // 変異タグの3D追加演出
  if (!unknown && mutation) {
    if (mutation === "twin") {
      const twinClone = group.clone();
      twinClone.scale.setScalar(0.68);
      twinClone.position.set(0.46, -0.14, 0.16);
      twinClone.rotation.z = -0.42;
      group.add(twinClone);
    }
    if (mutation === "nebula") {
      const nCount = 72;
      const arr = new Float32Array(nCount * 3);
      for (let i = 0; i < nCount; i++) {
        const rad = 0.65 + Math.random() * 0.65;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        arr[i * 3] = rad * Math.sin(ph) * Math.cos(th);
        arr[i * 3 + 1] = rad * Math.cos(ph);
        arr[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdba6ff, size: 0.07, transparent: true, opacity: 0.9 }));
      pts.userData.spin = -0.7;
      group.add(pts);
    }
    if (mutation === "purity" || mutation === "astral") {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.018, 10, 64), goldMat);
      halo.rotation.x = Math.PI / 2.2;
      halo.userData.spin = 1.1;
      group.add(halo);
    }
    if (mutation === "aurora") {
      const auroraRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.26, 0.025, 12, 64),
        new THREE.MeshBasicMaterial({ color: 0x8ef2ff, transparent: true, opacity: 0.72 })
      );
      auroraRing.rotation.set(0.8, 0.4, 0);
      auroraRing.userData.spin = -0.9;
      group.add(auroraRing);
    }
  }

  return group;
}

function disposeObject3D(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

// =========================================================
// 2. メイン錬成ステージ 3D エンジン（Three.js）
// =========================================================
export function createStage3D(canvasEl) {
  let renderer, scene, camera;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return createDummyStage3D();
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  scene = new THREE.Scene();
  scene.environment = buildEnvironmentTexture(renderer);

  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.35, 6.2);
  camera.lookAt(0, 0, 0);

  // ライティング
  const amb = new THREE.AmbientLight(0x8899cc, 0.65);
  const keyLight = new THREE.PointLight(0xfff1cc, 32, 22);
  keyLight.position.set(3.2, 4.2, 4.5);
  const rimLight = new THREE.PointLight(0x7cc8ff, 26, 20);
  rimLight.position.set(-4.0, 1.5, -2.5);
  const flameLight = new THREE.PointLight(0xffaa44, 18, 16);
  flameLight.position.set(0, -2.4, 1.8);
  scene.add(amb, keyLight, rimLight, flameLight);

  // 3D 天球儀リング群
  const astroGroup = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xe6c365,
    metalness: 0.9,
    roughness: 0.25,
    emissive: 0x5c420c,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.72,
  });
  const astroR1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.018, 10, 88), ringMat);
  const astroR2 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.015, 10, 72), ringMat);
  const astroR3 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.014, 10, 64), ringMat);
  astroR1.rotation.set(0.35, 0.1, 0);
  astroR2.rotation.set(-0.55, 0.4, 0.2);
  astroR3.rotation.set(0.85, -0.3, 0.5);
  astroGroup.add(astroR1, astroR2, astroR3);
  scene.add(astroGroup);

  // 背景星屑パーティクル（3D空間）
  const starPos = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) {
    const r = 2.1 + Math.random() * 2.8;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(p) * Math.cos(t);
    starPos[i * 3 + 1] = r * Math.cos(p);
    starPos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t) - 1.0;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const bgStars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf6e2a4, size: 0.045, transparent: true, opacity: 0.75 }));
  scene.add(bgStars);

  // 中央フラスコエネルギー核（待機・蒸留中）
  const coreGroup = new THREE.Group();
  const coreGlass = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 3),
    new THREE.MeshPhysicalMaterial({
      color: 0xaad4ff,
      emissive: 0x1e3570,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      transmission: 0.85,
      thickness: 1.5,
      ior: 1.48,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.65,
    })
  );
  const corePlasma = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 1),
    new THREE.MeshBasicMaterial({ color: 0xf5df98, transparent: true, opacity: 0.65, wireframe: true })
  );
  coreGroup.add(coreGlass, corePlasma);
  scene.add(coreGroup);

  // 投入素材の公転オーブ群（最大4個）
  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  let orbitOrbs = [];

  // 完成3D標本ホルダー
  const specimenHolder = new THREE.Group();
  scene.add(specimenHolder);
  let currentSpecimen = null;
  let popScale = 1;

  // 状態変数
  let mode = "idle"; // idle | brewing | ready
  let brewIntensity = 0;
  let flameColorTarget = new THREE.Color(0xffaa44);

  // ドラッグ回転（慣性付き）
  let dragging = false;
  let lastX = 0, lastY = 0;
  let velX = 0, velY = 0;
  let userRotX = 0, userRotY = 0;

  canvasEl.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvasEl.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.012;
    velX = dy * 0.012;
    userRotY += velY;
    userRotX = Math.max(-1.1, Math.min(1.1, userRotX + velX));
  });
  window.addEventListener("pointerup", () => { dragging = false; });

  function resize() {
    const parent = canvasEl.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 340;
    const h = parent.clientHeight || 332;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvasEl.parentElement);
  }

  function setSlots(specimens) {
    // 既存オーブ破棄
    orbitOrbs.forEach((o) => { orbitGroup.remove(o); disposeObject3D(o); });
    orbitOrbs = [];

    const valid = (specimens || []).filter(Boolean);
    valid.forEach((sp, i) => {
      const it = D.ITEMS[sp.itemId];
      if (!it) return;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(it.c1),
          emissive: new THREE.Color(it.glow || it.c1),
          emissiveIntensity: 0.9,
          roughness: 0.12,
          clearcoat: 1.0,
          flatShading: true,
        })
      );
      orb.userData.baseAngle = (i / Math.max(1, valid.length)) * Math.PI * 2;
      orb.userData.phase = i * 1.4;
      orbitGroup.add(orb);
      orbitOrbs.push(orb);
    });

    if (valid.length > 0) {
      const avg = new THREE.Color(0, 0, 0);
      valid.forEach((sp) => avg.add(new THREE.Color(D.ITEMS[sp.itemId].c1)));
      avg.multiplyScalar(1 / valid.length);
      coreGlass.material.color.copy(avg);
      corePlasma.material.color.copy(avg);
      flameColorTarget.copy(avg);
    } else {
      coreGlass.material.color.set(0xaad4ff);
      corePlasma.material.color.set(0xf5df98);
      flameColorTarget.set(0xffaa44);
    }
  }

  function setBrewing(active, flameTier = "amber") {
    mode = active ? "brewing" : (currentSpecimen ? "ready" : "idle");
    const colorMap = {
      amber: 0xff9d3b,
      emerald: 0x44f0a8,
      azure: 0x56c8ff,
      violet: 0xd580ff,
      platinum: 0xfff0aa,
    };
    if (active) {
      flameColorTarget.set(colorMap[flameTier] || 0xffaa44);
      coreGroup.visible = true;
    }
  }

  function showSpecimen(itemId, mutation = null) {
    clearSpecimen();
    mode = "ready";
    coreGroup.visible = false;
    orbitGroup.visible = false;
    currentSpecimen = buildSpecimenMesh3D(itemId, { mutation });
    specimenHolder.add(currentSpecimen);
    popScale = 0.08;
    userRotX = 0.15;
    userRotY = 0;

    const it = D.ITEMS[itemId];
    if (it) flameColorTarget.set(it.glow || it.c1);
  }

  function clearSpecimen() {
    if (currentSpecimen) {
      specimenHolder.remove(currentSpecimen);
      disposeObject3D(currentSpecimen);
      currentSpecimen = null;
    }
    mode = "idle";
    coreGroup.visible = true;
    orbitGroup.visible = true;
  }

  // メインアニメーションループ
  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.016;

    const targetIntensity = mode === "brewing" ? 1 : 0;
    brewIntensity += (targetIntensity - brewIntensity) * 0.06;

    // 天球儀回転（蒸留中は高速回転）
    const spinMul = 1 + brewIntensity * 5.2;
    astroR1.rotation.z += 0.003 * spinMul;
    astroR2.rotation.x += 0.0045 * spinMul;
    astroR2.rotation.y += 0.0035 * spinMul;
    astroR3.rotation.y -= 0.006 * spinMul;
    bgStars.rotation.y += 0.0008 * spinMul;

    // ライト色の滑らかな補間
    flameLight.color.lerp(flameColorTarget, 0.08);
    flameLight.intensity = 18 + brewIntensity * 28 + Math.sin(t * 14) * (2 + brewIntensity * 6);

    // 待機＆蒸留中のコアと公転オーブ
    if (coreGroup.visible) {
      const pulse = 1 + Math.sin(t * (2.6 + brewIntensity * 9)) * (0.04 + brewIntensity * 0.08);
      coreGroup.scale.setScalar(pulse);
      coreGlass.rotation.y += 0.008 * spinMul;
      corePlasma.rotation.x -= 0.02 * spinMul;
      corePlasma.rotation.y += 0.025 * spinMul;

      const orbitRadius = 1.65 - brewIntensity * 0.95;
      orbitOrbs.forEach((orb) => {
        const ang = orb.userData.baseAngle + t * (1.1 + brewIntensity * 4.2);
        orb.position.set(
          Math.cos(ang) * orbitRadius,
          Math.sin(ang * 1.5 + orb.userData.phase) * (0.35 - brewIntensity * 0.2),
          Math.sin(ang) * orbitRadius * 0.65
        );
        orb.rotation.x += 0.04;
        orb.rotation.y += 0.05;
      });
    }

    // 完成3D標本の浮遊＆ドラッグ慣性回転
    if (currentSpecimen) {
      popScale += (1.16 - popScale) * 0.12;
      specimenHolder.scale.setScalar(popScale);
      specimenHolder.position.y = Math.sin(t * 2.1) * 0.1;

      if (!dragging) {
        velX *= 0.93;
        velY *= 0.93;
        userRotY += velY + 0.0085;
        userRotX = Math.max(-1.1, Math.min(1.1, userRotX + velX));
      }
      specimenHolder.rotation.y = userRotY;
      specimenHolder.rotation.x = userRotX;

      currentSpecimen.traverse((child) => {
        if (child.userData && child.userData.spin) {
          child.rotation.z += 0.01 * child.userData.spin;
          child.rotation.y += 0.008 * child.userData.spin;
        }
      });
    }

    renderer.render(scene, camera);
  }
  animate();

  return { setSlots, setBrewing, showSpecimen, clearSpecimen, resize };
}

function createDummyStage3D() {
  return { setSlots() {}, setBrewing() {}, showSpecimen() {}, clearSpecimen() {}, resize() {} };
}

// =========================================================
// 3. 詳細モーダル用 3D ビューア（単一WebGLコンテキスト再利用）
// =========================================================
let detailEngine = null;

export function mountDetail3D(containerEl, itemId, mutation = null, unknown = false) {
  if (!containerEl) return;
  try {
    if (!detailEngine) {
      const canvas = document.createElement("canvas");
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.3;

      const scene = new THREE.Scene();
      scene.environment = buildEnvironmentTexture(renderer);
      const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 50);
      camera.position.set(0, 0.2, 4.7);

      const amb = new THREE.AmbientLight(0x8fa2d6, 0.7);
      const p1 = new THREE.PointLight(0xfff2cc, 32, 18);
      p1.position.set(3, 4, 4);
      const p2 = new THREE.PointLight(0x88ccff, 22, 18);
      p2.position.set(-3.5, -1, 2);
      scene.add(amb, p1, p2);

      const holder = new THREE.Group();
      scene.add(holder);

      let dragging = false, lx = 0, ly = 0, rx = 0.2, ry = 0, vx = 0, vy = 0;
      canvas.addEventListener("pointerdown", (e) => {
        dragging = true; lx = e.clientX; ly = e.clientY;
        canvas.setPointerCapture?.(e.pointerId);
      });
      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
        vy = dx * 0.013; vx = dy * 0.013;
        ry += vy; rx = Math.max(-1.1, Math.min(1.1, rx + vx));
      });
      window.addEventListener("pointerup", () => { dragging = false; });

      detailEngine = { canvas, renderer, scene, camera, holder, mesh: null, active: false, resetRot() { rx = 0.18; ry = 0; vx = 0; vy = 0; } };

      let t = 0;
      const tick = () => {
        requestAnimationFrame(tick);
        if (!detailEngine.active || !detailEngine.mesh) return;
        t += 0.016;
        if (!dragging) { vx *= 0.93; vy *= 0.93; ry += vy + 0.01; rx = Math.max(-1.1, Math.min(1.1, rx + vx)); }
        holder.rotation.set(rx, ry, 0);
        holder.position.y = Math.sin(t * 2.2) * 0.07;
        detailEngine.mesh.traverse((c) => { if (c.userData?.spin) c.rotation.z += 0.01 * c.userData.spin; });
        renderer.render(scene, camera);
      };
      tick();
    }

    if (detailEngine.mesh) {
      detailEngine.holder.remove(detailEngine.mesh);
      disposeObject3D(detailEngine.mesh);
    }
    detailEngine.mesh = buildSpecimenMesh3D(itemId, { mutation, unknown });
    detailEngine.holder.add(detailEngine.mesh);
    detailEngine.resetRot();
    detailEngine.active = true;

    containerEl.innerHTML = "";
    containerEl.appendChild(detailEngine.canvas);
    const w = containerEl.clientWidth || 320;
    const h = containerEl.clientHeight || 196;
    detailEngine.renderer.setSize(w, h, false);
    detailEngine.camera.aspect = w / h;
    detailEngine.camera.updateProjectionMatrix();
  } catch {
    containerEl.innerHTML = `<img src="${getItemThumbURL(itemId, { mutation, unknown })}" alt="" style="width:128px;height:128px;margin:auto;display:block;" />`;
  }
}

export function stopDetail3D() {
  if (detailEngine) detailEngine.active = false;
}

// =========================================================
// 4. 高精細2D Canvas 多面体ファセットサムネイル（キャッシュ付き）
// =========================================================
const thumbCache = new Map();

export function getItemThumbURL(itemId, opts = {}) {
  const { mutation = null, unknown = false } = opts;
  const key = `${itemId}|${mutation || ""}|${unknown ? 1 : 0}`;
  if (thumbCache.has(key)) return thumbCache.get(key);

  const it = D.ITEMS[itemId];
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!it) return "";

  const c1 = unknown ? "#293148" : it.c1;
  const c2 = unknown ? "#0e1322" : it.c2;
  const glow = unknown ? "#1a2236" : (it.glow || it.c1);
  const cx = size / 2;
  const cy = size / 2;

  // 背後オーラ（加算発光）
  if (!unknown) {
    const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
    aura.addColorStop(0, glow + "77");
    aura.addColorStop(0.55, glow + "22");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);
  }

  // 多面体ファセット描画ヘルパー
  const drawFacetPoly = (pts, baseGrad) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = baseGrad;
    ctx.fill();

    // 中心点から各辺へ分割三角形ファセットを張って立体陰影をつける
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      const shade = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
      ctx.fillStyle = unknown ? "rgba(255,255,255,0.03)" : shade;
      ctx.fill();
    }

    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.16)" : "rgba(255,248,230,0.68)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };

  const grad = ctx.createLinearGradient(22, 18, 106, 110);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.22, c1);
  grad.addColorStop(1, c2);

  const rGrad = ctx.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, 48);
  rGrad.addColorStop(0, unknown ? "#343d58" : "#ffffff");
  rGrad.addColorStop(0.32, c1);
  rGrad.addColorStop(1, c2);

  const s = it.shape;
  ctx.save();
  if (s === "crystal" || s === "stone") {
    const pts = s === "stone"
      ? [[cx, 14], [102, 42], [94, 92], [cx, 114], [34, 92], [26, 42]]
      : [[cx, 12], [92, 44], [84, 110], [44, 110], [36, 44]];
    drawFacetPoly(pts, grad);
    if (!unknown) {
      // 内部カット輝線
      ctx.beginPath();
      ctx.moveTo(cx, 32); ctx.lineTo(78, 56); ctx.lineTo(cx, 94); ctx.lineTo(50, 56); ctx.closePath();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fill();
    }
  } else if (s === "prism") {
    drawFacetPoly([[cx, 16], [108, 102], [20, 102]], grad);
  } else if (s === "ingot") {
    drawFacetPoly([[34, 42], [94, 42], [110, 88], [18, 88]], grad);
  } else if (s === "salt") {
    drawFacetPoly([[cx, 18], [102, 44], [102, 86], [cx, 110], [26, 86], [26, 44]], grad);
  } else if (s === "orb" || s === "cosmos" || s === "egg") {
    ctx.beginPath();
    if (s === "egg") ctx.ellipse(cx, cy + 2, 34, 46, 0, 0, Math.PI * 2);
    else ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.16)" : "rgba(255,245,215,0.72)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if ((s === "cosmos" || s === "egg") && !unknown) {
      ctx.strokeStyle = "#f5df98";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, -0.4, 0, Math.PI * 2);
      ctx.stroke();
      if (s === "egg") {
        ctx.fillStyle = "#ff3b62";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 11, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 11, cy); ctx.closePath();
        ctx.fill();
      }
    }
  } else if (s === "bottle" || s === "vial") {
    // ガラス瓶シルエット＋内部発光液
    ctx.beginPath();
    ctx.roundRect(cx - 10, 16, 20, 18, 4);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fill();
    ctx.beginPath();
    if (s === "vial") {
      ctx.roundRect(cx - 22, 34, 44, 76, 18);
    } else {
      ctx.moveTo(cx - 11, 34);
      ctx.bezierCurveTo(cx - 48, 56, cx - 44, 108, cx, 110);
      ctx.bezierCurveTo(cx + 44, 108, cx + 48, 56, cx + 11, 34);
      ctx.closePath();
    }
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.16)" : "rgba(255,248,230,0.68)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (s === "gear") {
    ctx.strokeStyle = unknown ? "#2a334a" : c1;
    ctx.lineWidth = 13;
    ctx.setLineDash([12, 7]);
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#080c17";
    ctx.fill();
  } else if (s === "crown") {
    drawFacetPoly([[22, 92], [26, 40], [48, 64], [cx, 26], [80, 64], [102, 40], [106, 92]], grad);
  } else if (s === "mirror") {
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 30, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.strokeStyle = unknown ? "#343d58" : "#e6c365";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = unknown ? "#343d58" : "#d4af37";
    ctx.fillRect(cx - 5, cy + 28, 10, 22);
  } else if (s === "wax") {
    ctx.beginPath();
    ctx.roundRect(cx - 24, 44, 48, 64, 10);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, 14); ctx.quadraticCurveTo(cx + 12, 34, cx, 42); ctx.quadraticCurveTo(cx - 12, 34, cx, 14);
    ctx.fillStyle = unknown ? "#2c344a" : "#ffe896";
    ctx.fill();
  } else if (s === "herb" || s === "petal") {
    drawFacetPoly([[cx, 16], [96, 54], [cx, 110], [32, 54]], rGrad);
  } else {
    // amber / powder / ash
    drawFacetPoly([[cx, 24], [104, 78], [86, 104], [42, 104], [24, 78]], rGrad);
  }

  // 加算ハイライト閃光＆変異リング
  if (!unknown) {
    ctx.globalCompositeOperation = "lighter";
    const sp = ctx.createRadialGradient(cx - 14, cy - 18, 1, cx - 14, cy - 18, 22);
    sp.addColorStop(0, "rgba(255,255,255,0.75)");
    sp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, size, size);

    if (mutation) {
      ctx.strokeStyle = mutation === "aurora" ? "#8ef2ff" : "#ffe699";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();

  const url = canvas.toDataURL("image/png");
  thumbCache.set(key, url);
  return url;
}

export function renderItemThumbHTML(itemId, opts = {}) {
  const size = opts.size || 56;
  const src = getItemThumbURL(itemId, opts);
  return `<img src="${src}" width="${size}" height="${size}" alt="" loading="lazy" />`;
}