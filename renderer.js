/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v4.0
   High-Jewelry WebGL Engine:
     - Optional Free .glb Auto-Loader (./models/*.glb) + Safe Fallback
     - RoomEnvironment Studio Reflections + UnrealBloomPass
     - Heat Phase Cinematic Staging (Black -> White -> Gold -> Crimson)
     - Refined Editorial 2D Facet & Emblem Thumbnail Renderer
   ========================================================= */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const D = window.GAME_DATA;

// =========================================================
// 1. 無料 .glb モデル自動ローダー（./models/*.glb があれば優先採用）
// =========================================================
const GLB_SOURCES = {
  gem:     "./models/gem.glb",      // stone / prism / amber / salt
  crystal: "./models/crystal.glb",  // crystal 群晶
  bottle:  "./models/bottle.glb",   // bottle 香水瓶・霊薬瓶
  vial:    "./models/vial.glb",     // vial 試験管・アンプル
  cosmos:  "./models/cosmos.glb",   // cosmos / egg 天球儀
  metal:   "./models/metal.glb",    // ingot / gear / crown / mirror
};

const glbTemplates = {};
const gltfLoader = new GLTFLoader();

function shapeToGlbSlot(shape) {
  if (shape === "crystal") return "crystal";
  if (shape === "stone" || shape === "prism" || shape === "amber" || shape === "salt") return "gem";
  if (shape === "bottle") return "bottle";
  if (shape === "vial") return "vial";
  if (shape === "cosmos" || shape === "egg") return "cosmos";
  if (shape === "ingot" || shape === "gear" || shape === "crown" || shape === "mirror") return "metal";
  return null;
}

// 起動時にサイレントで .glb の有無を確認＆正規化キャッシュ
(function preloadExternalGLBs() {
  Object.entries(GLB_SOURCES).forEach(([slot, url]) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        if (!root) return;
        // バウンディングボックスから中心合わせ＆高さ 1.95 へ自動正規化
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 1.95 / maxDim;

        const wrapper = new THREE.Group();
        root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        root.scale.setScalar(scale);
        root.traverse((obj) => {
          if (obj.isMesh && obj.geometry) {
            obj.userData.isSharedGeo = true;
          }
        });
        wrapper.add(root);
        glbTemplates[slot] = wrapper;
      },
      undefined,
      () => {
        // ファイル未配置時は静かに内蔵プロシージャル3Dへフォールバック
      }
    );
  });
})();

// =========================================================
// 2. プロシージャルテクスチャ（発光スプライト＆繊細な黄金星図）
// =========================================================
let sharedGlowTex = null;
function getGlowTexture() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,250,235,0.85)");
  g.addColorStop(0.5, "rgba(255,230,175,0.22)");
  g.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  sharedGlowTex = new THREE.CanvasTexture(c);
  return sharedGlowTex;
}

let sharedSigilTex = null;
function getAstrolabeSigilTexture() {
  if (sharedSigilTex) return sharedSigilTex;
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = "rgba(232, 202, 126, 0.72)";
  ctx.fillStyle = "rgba(247, 230, 178, 0.85)";

  [460, 444, 378, 366, 260, 160].forEach((r, idx) => {
    ctx.beginPath();
    ctx.lineWidth = idx === 0 || idx === 2 ? 1.8 : 0.9;
    if (idx === 1 || idx === 4) ctx.setLineDash([4, 8]);
    else ctx.setLineDash([]);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 430 : 444;
    const r1 = 460;
    ctx.beginPath();
    ctx.lineWidth = isMajor ? 1.6 : 0.8;
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
    if (isMajor) {
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 412, cy + Math.sin(a) * 412, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let rot = 0; rot < 2; rot++) {
    ctx.beginPath();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = "rgba(214, 182, 105, 0.34)";
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (rot * Math.PI) / 6;
      const x = cx + Math.cos(a) * 366;
      const y = cy + Math.sin(a) * 366;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(214, 182, 105, 0.22)";
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160);
    ctx.lineTo(cx + Math.cos(a) * 444, cy + Math.sin(a) * 444);
    ctx.moveTo(cx - Math.cos(a) * 160, cy - Math.sin(a) * 160);
    ctx.lineTo(cx - Math.cos(a) * 444, cy - Math.sin(a) * 444);
    ctx.stroke();
  }

  sharedSigilTex = new THREE.CanvasTexture(c);
  sharedSigilTex.anisotropy = 4;
  return sharedSigilTex;
}

// =========================================================
// 3. 精密ジオメトリ生成（フォールバック＆内蔵宝石カット）
// =========================================================
function createBrilliantCutGeometry(radius = 1.0, crownH = 0.34, pavilionH = 0.88) {
  const N = 8;
  const tableR = radius * 0.56;
  const starR = radius * 0.78;
  const starY = crownH * 0.48;
  const girdleTopY = 0.03;
  const girdleBotY = -0.03;

  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const ringPt = (r, y, angle) => [Math.cos(angle) * r, y, Math.sin(angle) * r];
  const centerTop = [0, crownH, 0];
  const culet = [0, -pavilionH, 0];

  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;
    const aMid = (a0 + a1) * 0.5;
    const aQ1 = a0 + (a1 - a0) * 0.25;
    const aQ3 = a0 + (a1 - a0) * 0.75;

    const t0 = ringPt(tableR, crownH, a0);
    const t1 = ringPt(tableR, crownH, a1);
    const st = ringPt(starR, starY, aMid);

    const gt0 = ringPt(radius, girdleTopY, a0);
    const gtQ1 = ringPt(radius, girdleTopY, aQ1);
    const gtMid = ringPt(radius, girdleTopY, aMid);
    const gtQ3 = ringPt(radius, girdleTopY, aQ3);
    const gt1 = ringPt(radius, girdleTopY, a1);

    const gb0 = ringPt(radius, girdleBotY, a0);
    const gbMid = ringPt(radius, girdleBotY, aMid);
    const gb1 = ringPt(radius, girdleBotY, a1);

    pushTri(centerTop, t1, t0);
    pushTri(t0, t1, st);
    pushTri(t0, st, gt0);
    pushTri(st, t1, gt1);
    pushTri(st, gtQ1, gt0);
    pushTri(st, gtMid, gtQ1);
    pushTri(st, gtQ3, gtMid);
    pushTri(st, gt1, gtQ3);

    pushTri(gt0, gtMid, gb0);
    pushTri(gtMid, gbMid, gb0);
    pushTri(gtMid, gt1, gbMid);
    pushTri(gt1, gb1, gbMid);

    const pMid = ringPt(radius * 0.42, -pavilionH * 0.58, aMid);
    pushTri(gb0, gbMid, pMid);
    pushTri(gbMid, gb1, pMid);
    pushTri(gb0, pMid, culet);
    pushTri(pMid, gb1, culet);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createEmeraldCutGeometry(w = 0.78, h = 1.12, d = 0.62) {
  const layers = [
    { y: 0.34,  s: 0.62 },
    { y: 0.22,  s: 0.80 },
    { y: 0.08,  s: 0.96 },
    { y: 0.02,  s: 1.00 },
    { y: -0.04, s: 1.00 },
    { y: -0.34, s: 0.74 },
    { y: -0.64, s: 0.42 },
    { y: -0.84, s: 0.14 },
  ];

  const chamfer = 0.26;
  const octagonAt = (y, s) => {
    const hw = (w * s) / 2;
    const hd = (d * s) / 2;
    const cw = hw * chamfer;
    const cd = hd * chamfer;
    return [
      [ hw - cw, y,  hd], [ hw, y,  hd - cd], [ hw, y, -hd + cd], [ hw - cw, y, -hd],
      [-hw + cw, y, -hd], [-hw, y, -hd + cd], [-hw, y,  hd - cd], [-hw + cw, y,  hd],
    ];
  };

  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const rings = layers.map((l) => octagonAt(l.y * h, l.s));
  const topC = [0, layers[0].y * h, 0];
  const botC = [0, layers[layers.length - 1].y * h, 0];

  for (let i = 0; i < 8; i++) {
    const ni = (i + 1) % 8;
    pushTri(topC, rings[0][i], rings[0][ni]);
    for (let L = 0; L < rings.length - 1; L++) {
      const a = rings[L][i], b = rings[L][ni];
      const c = rings[L + 1][ni], dPt = rings[L + 1][i];
      pushTri(a, dPt, c);
      pushTri(a, c, b);
    }
    pushTri(botC, rings[rings.length - 1][ni], rings[rings.length - 1][i]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createHexCrystalSpireGeometry(radius = 0.24, shaftH = 1.0, tipH = 0.42) {
  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const bot = [], top = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const asym = i % 2 === 0 ? 1.0 : 0.92;
    bot.push([Math.cos(a) * radius * 1.06 * asym, 0, Math.sin(a) * radius * 1.06 * asym]);
    top.push([Math.cos(a) * radius * 0.94 * asym, shaftH, Math.sin(a) * radius * 0.94 * asym]);
  }
  const apex = [0, shaftH + tipH, 0];
  const baseC = [0, 0, 0];

  for (let i = 0; i < 6; i++) {
    const ni = (i + 1) % 6;
    pushTri(bot[i], top[ni], top[i]);
    pushTri(bot[i], bot[ni], top[ni]);
    pushTri(top[i], top[ni], apex);
    pushTri(baseC, bot[ni], bot[i]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

// =========================================================
// 4. マテリアル＆3D標本ビルダー（GLB優先 → 自動フォールバック）
// =========================================================
function makeJewelryMaterial(item, opts = {}) {
  const { unknown = false, mutation = null, mode = "gem", smooth = false } = opts;
  const c1 = new THREE.Color(unknown ? "#1b2134" : item.c1);
  const c2 = new THREE.Color(unknown ? "#0a0d18" : item.c2);
  const glow = new THREE.Color(unknown ? "#0d1120" : (item.glow || item.c1));

  if (unknown) {
    return new THREE.MeshStandardMaterial({
      color: 0x1c2236,
      roughness: 0.48,
      metalness: 0.35,
      flatShading: !smooth,
    });
  }

  if (mode === "metal") {
    return new THREE.MeshPhysicalMaterial({
      color: c1,
      emissive: c2,
      emissiveIntensity: 0.24,
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: mutation === "aurora" ? 1.0 : 0.25,
      iridescenceIOR: 1.6,
      flatShading: !smooth,
    });
  }

  if (mode === "glass") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xeef6ff).lerp(c1, 0.32),
      emissive: glow,
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.0,
      transmission: 0.9,
      thickness: 1.8,
      ior: 1.54,
      attenuationColor: c1,
      attenuationDistance: 2.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: mutation === "aurora" ? 1.0 : 0.42,
      transparent: true,
      opacity: 0.96,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color: c1,
    emissive: c2,
    emissiveIntensity: 0.38,
    roughness: 0.04,
    metalness: 0.04,
    transmission: 0.78,
    thickness: 2.4,
    ior: 2.38,
    attenuationColor: c1,
    attenuationDistance: 1.35,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: mutation === "aurora" ? 1.0 : 0.68,
    iridescenceIOR: 1.85,
    flatShading: !smooth,
    transparent: true,
    opacity: 0.98,
  });
}

function addFacetHighlightEdges(parent, geometry, colorHex, opacity = 0.26) {
  const edges = new THREE.EdgesGeometry(geometry, 14);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  parent.add(line);
}

function addInternalSparkles(parent, colorHex, count = 24, radius = 0.55) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.cbrt(Math.random()) * radius;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph);
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: colorHex,
      map: getGlowTexture(),
      size: 0.14,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pts.userData.spin = 0.55;
  parent.add(pts);
}

function addCoreSprite(parent, colorHex, scale = 1.25, opacity = 0.55) {
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spr.scale.set(scale, scale, 1);
  parent.add(spr);
  return spr;
}

function applyMutationDecor(group, goldMat, mutation, unknown) {
  if (unknown || !mutation) return;
  if (mutation === "twin") {
    const twin = group.clone();
    twin.scale.setScalar(0.62);
    twin.position.set(0.56, -0.18, 0.16);
    twin.rotation.z = -0.38;
    group.add(twin);
  }
  if (mutation === "nebula") {
    addInternalSparkles(group, 0xd8a6ff, 56, 1.15);
  }
  if (mutation === "purity" || mutation === "astral") {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.012, 12, 84), goldMat);
    halo.rotation.x = Math.PI / 2.3;
    halo.userData.spin = 0.9;
    group.add(halo);
  }
  if (mutation === "aurora") {
    const aurora = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.016, 12, 84),
      new THREE.MeshBasicMaterial({ color: 0x92f4ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
    );
    aurora.rotation.set(0.78, 0.36, 0);
    aurora.userData.spin = -0.75;
    group.add(aurora);
  }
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
    color: unknown ? 0x384056 : 0xe8c772,
    metalness: 0.95,
    roughness: 0.18,
    emissive: unknown ? 0x000000 : 0x3b2806,
    emissiveIntensity: 0.35,
  });

  // 1) 外部 .glb モデルが配置済みならそちらを最優先で組み立てる
  const glbSlot = shapeToGlbSlot(item.shape);
  if (glbSlot && glbTemplates[glbSlot]) {
    const cloned = glbTemplates[glbSlot].clone(true);
    const matMode = glbSlot === "metal" ? "metal" : (glbSlot === "bottle" || glbSlot === "vial" ? "glass" : "gem");
    const customMat = makeJewelryMaterial(item, { unknown, mutation, mode: matMode, smooth: glbSlot === "bottle" || glbSlot === "vial" || glbSlot === "cosmos" });

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.isSharedGeo = true;
        // GLB内の金属パーツ名（gold/ring/cap/frame等）があれば金マテリアルを維持
        const lname = (obj.name || "").toLowerCase();
        if (lname.includes("gold") || lname.includes("cap") || lname.includes("stopper") || lname.includes("ring") || lname.includes("frame")) {
          obj.material = goldMat.clone();
        } else {
          obj.material = customMat.clone();
        }
      }
    });
    group.add(cloned);

    if (!unknown) {
      addCoreSprite(group, glowCol, 1.5, 0.5);
      addInternalSparkles(group, glowCol, 28, 0.72);
    }
    applyMutationDecor(group, goldMat, mutation, unknown);
    return group;
  }

  // 2) 未配置時の内蔵ハイジュエリー・プロシージャル3D
  const s = item.shape;
  if (s === "crystal") {
    const gemMat = makeJewelryMaterial(item, { unknown, mutation, mode: "gem" });
    const rockGeo = new THREE.DodecahedronGeometry(0.68, 1);
    const rockPos = rockGeo.attributes.position;
    for (let i = 0; i < rockPos.count; i++) {
      const y = rockPos.getY(i);
      const n = 0.86 + Math.sin(rockPos.getX(i) * 5.2 + rockPos.getZ(i) * 4.1) * 0.14;
      rockPos.setXYZ(i, rockPos.getX(i) * n * 1.15, (y < 0 ? y * 0.42 : y * 0.55) - 0.58, rockPos.getZ(i) * n * 1.15);
    }
    rockGeo.computeVertexNormals();
    group.add(new THREE.Mesh(
      rockGeo,
      new THREE.MeshStandardMaterial({ color: 0x141722, roughness: 0.88, metalness: 0.12, flatShading: true })
    ));

    const spireConfigs = [
      { r: 0.25, h: 1.05, t: 0.42, pos: [0.0, -0.45, 0.0],    rot: [0.06, 0.2, -0.05] },
      { r: 0.20, h: 0.86, t: 0.35, pos: [0.34, -0.48, 0.16],  rot: [0.22, 0.5, -0.44] },
      { r: 0.19, h: 0.78, t: 0.32, pos: [-0.32, -0.50, 0.14], rot: [0.18, -0.4, 0.48] },
      { r: 0.18, h: 0.82, t: 0.34, pos: [0.10, -0.48, -0.34], rot: [-0.46, 0.2, -0.14] },
      { r: 0.15, h: 0.64, t: 0.28, pos: [-0.26, -0.52, -0.26],rot: [-0.38, 0.7, 0.42] },
      { r: 0.14, h: 0.56, t: 0.24, pos: [0.38, -0.54, -0.20], rot: [-0.24, -0.5, -0.62] },
      { r: 0.13, h: 0.50, t: 0.22, pos: [0.04, -0.54, 0.38],  rot: [0.58, 0.1, 0.08] },
    ];
    spireConfigs.forEach((cfg) => {
      const geo = createHexCrystalSpireGeometry(cfg.r, cfg.h, cfg.t);
      const mesh = new THREE.Mesh(geo, gemMat);
      mesh.position.set(...cfg.pos);
      mesh.rotation.set(...cfg.rot);
      if (!unknown) addFacetHighlightEdges(mesh, geo, 0xffffff, 0.22);
      group.add(mesh);
    });
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.45, 0.45);
      addInternalSparkles(group, 0xffffff, 22, 0.65);
    }
  } else if (s === "stone") {
    const gemMat = makeJewelryMaterial(item, { unknown, mutation, mode: "gem" });
    const gemGeo = createBrilliantCutGeometry(1.06, 0.38, 0.94);
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = 0.18;
    gem.rotation.x = 0.28;
    if (!unknown) addFacetHighlightEdges(gem, gemGeo, 0xfff5d6, 0.32);
    group.add(gem);

    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.016, 12, 84), goldMat);
    r1.rotation.set(Math.PI / 2.2, 0.15, 0);
    r1.userData.spin = 0.55;
    group.add(r1);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.85, 0.65);
      addInternalSparkles(group, 0xffe8a3, 34, 0.72);
    }
  } else if (s === "prism" || s === "amber" || s === "salt") {
    const gemMat = makeJewelryMaterial(item, { unknown, mutation, mode: "gem" });
    const geo = s === "salt" ? createEmeraldCutGeometry(0.92, 0.92, 0.92) : createEmeraldCutGeometry(0.86, 1.24, 0.68);
    const mesh = new THREE.Mesh(geo, gemMat);
    mesh.rotation.set(0.22, 0.35, 0.08);
    if (!unknown) {
      addFacetHighlightEdges(mesh, geo, 0xffffff, 0.28);
      addCoreSprite(group, glowCol, 1.5, 0.46);
      addInternalSparkles(group, glowCol, 24, 0.55);
    }
    group.add(mesh);
  } else if (s === "bottle" || s === "vial") {
    const isVial = s === "vial";
    const segs = isVial ? 10 : 12;
    const profile = isVial
      ? [
          new THREE.Vector2(0.001, -0.96), new THREE.Vector2(0.38, -0.92), new THREE.Vector2(0.46, -0.70),
          new THREE.Vector2(0.46, 0.24), new THREE.Vector2(0.20, 0.56), new THREE.Vector2(0.20, 0.86), new THREE.Vector2(0.27, 0.91),
        ]
      : [
          new THREE.Vector2(0.001, -0.92), new THREE.Vector2(0.68, -0.88), new THREE.Vector2(0.84, -0.45),
          new THREE.Vector2(0.76, 0.16), new THREE.Vector2(0.44, 0.44), new THREE.Vector2(0.20, 0.62), new THREE.Vector2(0.20, 0.88), new THREE.Vector2(0.28, 0.93),
        ];
    const glassGeo = new THREE.LatheGeometry(profile, segs);
    const glassMat = makeJewelryMaterial(item, { unknown, mutation, mode: "glass" });
    glassMat.flatShading = true;
    const vessel = new THREE.Mesh(glassGeo, glassMat);
    if (!unknown) addFacetHighlightEdges(vessel, glassGeo, 0xffffff, 0.14);
    group.add(vessel);

    const liqGeo = new THREE.LatheGeometry(
      isVial
        ? [new THREE.Vector2(0.001, -0.86), new THREE.Vector2(0.36, -0.82), new THREE.Vector2(0.39, -0.02), new THREE.Vector2(0.001, -0.02)]
        : [new THREE.Vector2(0.001, -0.82), new THREE.Vector2(0.62, -0.78), new THREE.Vector2(0.72, -0.35), new THREE.Vector2(0.66, 0.04), new THREE.Vector2(0.001, 0.04)],
      24
    );
    group.add(new THREE.Mesh(
      liqGeo,
      new THREE.MeshPhysicalMaterial({ color: c1, emissive: c2, emissiveIntensity: unknown ? 0.05 : 0.85, roughness: 0.12, transparent: true, opacity: 0.9 })
    ));

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 12, 32), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    const stopper = new THREE.Mesh(createBrilliantCutGeometry(0.26, 0.12, 0.22), makeJewelryMaterial(item, { unknown, mutation, mode: "gem" }));
    stopper.position.y = 1.06;
    group.add(collar, stopper);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.3, 0.38);
      addInternalSparkles(group, 0xfff0c2, 18, 0.45);
    }
  } else if (s === "cosmos") {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.86, 48, 48), makeJewelryMaterial(item, { unknown, mutation, mode: "glass" })));
    if (!unknown) {
      const count = 340;
      const pos = new Float32Array(count * 3);
      const cols = new Float32Array(count * 3);
      const colInner = new THREE.Color(0xfff5d6);
      const colOuter = c1.clone();
      for (let i = 0; i < count; i++) {
        const arm = (i % 3) * ((Math.PI * 2) / 3);
        const r = Math.pow(Math.random(), 0.72) * 0.70;
        const a = arm + r * 5.2 + (Math.random() - 0.5) * 0.52;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = (Math.random() - 0.5) * (0.18 * (1 - r * 0.7));
        pos[i * 3 + 2] = Math.sin(a) * r;
        const mixed = colInner.clone().lerp(colOuter, r / 0.7);
        cols[i * 3] = mixed.r; cols[i * 3 + 1] = mixed.g; cols[i * 3 + 2] = mixed.b;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      pGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      const galaxy = new THREE.Points(pGeo, new THREE.PointsMaterial({
        size: 0.085, map: getGlowTexture(), vertexColors: true, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      galaxy.rotation.z = 0.28;
      galaxy.userData.spin = 0.75;
      group.add(galaxy);
      addCoreSprite(group, 0xfff0cc, 1.05, 0.75);
    }
    [
      { r: 1.08, t: 0.022, rot: [0.45, 0.2, 0.3], sp: 0.5 },
      { r: 1.24, t: 0.016, rot: [-0.62, 0.35, 0], sp: -0.38 },
      { r: 1.38, t: 0.012, rot: [1.1, -0.4, 0.5], sp: 0.25 },
    ].forEach((rc) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rc.r, rc.t, 14, 96), goldMat);
      ring.rotation.set(...rc.rot);
      ring.userData.spin = rc.sp;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), goldMat);
      sat.position.set(rc.r, 0, 0);
      ring.add(sat);
      group.add(ring);
    });
  } else if (s === "egg") {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.92, 48, 48), makeJewelryMaterial(item, { unknown, mutation, mode: "glass" }));
    egg.scale.set(0.84, 1.18, 0.84);
    group.add(egg);
    const core = new THREE.Mesh(
      createBrilliantCutGeometry(0.42, 0.16, 0.38),
      new THREE.MeshPhysicalMaterial({ color: 0xff3b62, emissive: 0xff2a55, emissiveIntensity: 1.35, roughness: 0.05, flatShading: true })
    );
    core.userData.spin = 1.4;
    group.add(core);
    [1.14, 1.30, 1.46].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.02, 14, 96), goldMat);
      ring.rotation.set(0.55 * (i + 1), 0.38 * i, -0.42 * i);
      ring.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.45 + i * 0.2);
      group.add(ring);
    });
    if (!unknown) {
      addCoreSprite(group, 0xffe8a3, 2.0, 0.72);
      addInternalSparkles(group, 0xfff2cc, 48, 0.85);
    }
  } else if (s === "gear") {
    const metalMat = makeJewelryMaterial(item, { unknown, mutation, mode: "metal" });
    const shape = new THREE.Shape();
    const teeth = 12, outerR = 0.88, innerR = 0.72;
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2;
      const r = i % 4 === 1 || i % 4 === 2 ? outerR : innerR;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.44, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const gearGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    gearGeo.center();
    group.add(new THREE.Mesh(gearGeo, metalMat));
    group.add(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 12, 48), goldMat));
    const jewel = new THREE.Mesh(createBrilliantCutGeometry(0.24, 0.1, 0.18), makeJewelryMaterial(item, { unknown, mutation, mode: "gem" }));
    jewel.rotation.x = Math.PI / 2;
    group.add(jewel);
  } else if (s === "ingot") {
    const geo = createEmeraldCutGeometry(1.38, 0.52, 0.72);
    const bar = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, mutation, mode: "metal" }));
    bar.rotation.set(0.28, 0.4, 0);
    if (!unknown) addFacetHighlightEdges(bar, geo, 0xfff2cc, 0.25);
    group.add(bar);
  } else if (s === "crown") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 14, 48), makeJewelryMaterial(item, { unknown, mutation, mode: "metal" }));
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.22;
    group.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), goldMat);
      spire.position.set(Math.cos(a) * 0.74, 0.14, Math.sin(a) * 0.74);
      const gem = new THREE.Mesh(createBrilliantCutGeometry(0.14, 0.06, 0.12), makeJewelryMaterial(item, { unknown, mutation, mode: "gem" }));
      gem.position.set(Math.cos(a) * 0.74, 0.50, Math.sin(a) * 0.74);
      group.add(spire, gem);
    }
    if (!unknown) addCoreSprite(group, glowCol, 1.35, 0.45);
  } else if (s === "mirror") {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.065, 16, 64), goldMat);
    frame.scale.set(0.84, 1.12, 1);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.73, 48), makeJewelryMaterial(item, { unknown, mutation, mode: "glass" }));
    glass.scale.set(0.84, 1.12, 1);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.66, 16), goldMat);
    handle.position.y = -1.14;
    group.add(frame, glass, handle);
    if (!unknown) addCoreSprite(group, glowCol, 1.2, 0.32);
  } else if (s === "orb") {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.88, 48, 48), makeJewelryMaterial(item, { unknown, mutation, mode: "glass" })));
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.45, 0.65);
      addInternalSparkles(group, 0xffffff, 26, 0.64);
    }
  } else {
    // 基礎素材：ガラスキューブ封入標本
    const cubeGeo = new THREE.BoxGeometry(1.16, 1.16, 1.16);
    const cubeGlass = new THREE.Mesh(
      cubeGeo,
      new THREE.MeshPhysicalMaterial({ color: 0xeaf2ff, roughness: 0.05, transmission: 0.9, thickness: 1.4, ior: 1.5, clearcoat: 1.0, transparent: true, opacity: 0.85 })
    );
    cubeGlass.rotation.set(0.24, 0.52, 0.08);
    addFacetHighlightEdges(cubeGlass, cubeGeo, unknown ? 0x3b455e : 0xe8c772, 0.35);
    group.add(cubeGlass);

    const inner = new THREE.Mesh(createBrilliantCutGeometry(0.46, 0.18, 0.40), makeJewelryMaterial(item, { unknown, mutation, mode: "gem" }));
    inner.userData.spin = 0.8;
    group.add(inner);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.25, 0.45);
      addInternalSparkles(group, glowCol, 18, 0.44);
    }
  }

  applyMutationDecor(group, goldMat, mutation, unknown);
  return group;
}

function disposeObject3D(root) {
  root.traverse((obj) => {
    if (obj.geometry && !obj.userData?.isSharedGeo) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

// =========================================================
// 5. メイン 3D 錬成ステージ（黒→白→金→紅の熱段階連動）
// =========================================================
export function createStage3D(canvasEl) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: "high-performance" });
  } catch {
    return createDummyStage3D();
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const bgNormal = new THREE.Color(0x05070e);
  const bgFever = new THREE.Color(0x110409);
  scene.background = bgNormal.clone();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.25, 6.0);
  camera.lookAt(0, 0, 0);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(340, 312), 0.56, 0.55, 0.68);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const keyLight = new THREE.PointLight(0xfff4d8, 28, 22);
  keyLight.position.set(3.4, 4.4, 4.2);
  const rimLight = new THREE.PointLight(0x88c8ff, 22, 20);
  rimLight.position.set(-4.2, 1.8, -2.6);
  const accentLight = new THREE.PointLight(0xd6b669, 14, 16);
  accentLight.position.set(0, -2.8, 2.2);
  scene.add(keyLight, rimLight, accentLight);

  const sigilMat = new THREE.MeshBasicMaterial({
    map: getAstrolabeSigilTexture(),
    color: 0xe8c772,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sigilPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), sigilMat);
  sigilPlane.position.set(0, -0.05, -0.8);
  scene.add(sigilPlane);

  const sPos = new Float32Array(90 * 3);
  for (let i = 0; i < 90; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 9;
    sPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
    sPos[i * 3 + 2] = -1.5 - Math.random() * 4;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const bgStars = new THREE.Points(
    sGeo,
    new THREE.PointsMaterial({ color: 0xf7e6b2, map: getGlowTexture(), size: 0.09, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(bgStars);

  const singSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf7e6b2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  singSprite.scale.set(0.4, 0.4, 1);
  scene.add(singSprite);

  const shockRings = [];
  function spawnShockRing(colorHex = 0xf7e6b2) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.23, 64),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.set(0, 0, 0.2);
    scene.add(mesh);
    shockRings.push({ mesh, age: 0 });
  }

  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  let orbitOrbs = [];

  const specimenHolder = new THREE.Group();
  scene.add(specimenHolder);
  let currentSpecimen = null;
  let popScale = 1;

  let mode = "idle";
  let brewProgress = 0;
  let heatPhase = "black";
  let feverMode = false;
  let accentTarget = new THREE.Color(0xd6b669);
  let bloomBoost = 0;
  let camShake = 0;

  let dragging = false, lx = 0, ly = 0, vx = 0, vy = 0, rx = 0.16, ry = 0;
  canvasEl.addEventListener("pointerdown", (e) => {
    if (mode !== "ready") return;
    dragging = true; lx = e.clientX; ly = e.clientY;
    canvasEl.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    vy = dx * 0.012; vx = dy * 0.012;
    ry += vy; rx = Math.max(-1.05, Math.min(1.05, rx + vx));
  });
  window.addEventListener("pointerup", () => { dragging = false; });

  function resize() {
    const parent = canvasEl.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 340;
    const h = parent.clientHeight || 312;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvasEl.parentElement);
  }

  function setSlots(specimens) {
    orbitOrbs.forEach((o) => { orbitGroup.remove(o); disposeObject3D(o); });
    orbitOrbs = [];
    const valid = (specimens || []).filter(Boolean);
    valid.forEach((sp, i) => {
      const it = D.ITEMS[sp.itemId];
      if (!it) return;
      const orbGroup = new THREE.Group();
      const col = new THREE.Color(it.glow || it.c1);
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: getGlowTexture(), color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      spr.scale.set(0.72, 0.72, 1);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      orbGroup.add(spr, core);
      orbGroup.userData = { baseAngle: (i / Math.max(1, valid.length)) * Math.PI * 2, phase: i * 1.6 };
      orbitGroup.add(orbGroup);
      orbitOrbs.push(orbGroup);
    });

    if (valid.length > 0) {
      const avg = new THREE.Color(0, 0, 0);
      valid.forEach((sp) => avg.add(new THREE.Color(D.ITEMS[sp.itemId].glow || D.ITEMS[sp.itemId].c1)));
      avg.multiplyScalar(1 / valid.length);
      accentTarget.copy(avg);
    } else {
      accentTarget.set(0xd6b669);
    }
  }

  function setBrewing(active) {
    mode = active ? "brewing" : (currentSpecimen ? "ready" : "idle");
    if (active) {
      orbitGroup.visible = true;
      heatPhase = "black";
    } else {
      brewProgress = 0;
    }
  }

  function setHeatPhase(phaseKey, progress) {
    const prev = heatPhase;
    heatPhase = phaseKey;
    brewProgress = Math.max(0, Math.min(1, progress));
    const phaseColors = {
      black:   0x5d72a8,
      white:   0xe4eeff,
      gold:    0xf7dc88,
      crimson: 0xff3b66,
      burst:   0xff1a33,
    };
    const hex = phaseColors[phaseKey] || 0xf7e6b2;
    accentTarget.set(hex);

    if (prev !== phaseKey && phaseKey !== "black") {
      spawnShockRing(hex);
      bloomBoost = Math.min(1.3, bloomBoost + 0.45);
    }
  }

  function setBrewProgress(p) {
    brewProgress = Math.max(0, Math.min(1, p));
  }

  function pulseResonance(level = 1, colorHex = 0xf7e6b2) {
    accentTarget.set(colorHex);
    spawnShockRing(colorHex);
    bloomBoost = Math.min(1.4, bloomBoost + 0.35 + level * 0.08);
    camShake = Math.min(0.14, 0.04 + level * 0.02);
  }

  function triggerRevealFlash(colorHex = 0xf7e6b2) {
    accentTarget.set(colorHex);
    spawnShockRing(colorHex);
    bloomBoost = 1.65;
    camShake = 0.12;
  }

  function showSpecimen(itemId, mutation = null) {
    clearSpecimen();
    mode = "ready";
    orbitGroup.visible = false;
    currentSpecimen = buildSpecimenMesh3D(itemId, { mutation });
    specimenHolder.add(currentSpecimen);
    popScale = 0.05;
    rx = 0.16; ry = 0.2; vx = 0; vy = 0.055;
    const it = D.ITEMS[itemId];
    if (it) accentTarget.set(it.glow || it.c1);
  }

  function clearSpecimen() {
    if (currentSpecimen) {
      specimenHolder.remove(currentSpecimen);
      disposeObject3D(currentSpecimen);
      currentSpecimen = null;
    }
    mode = "idle";
    brewProgress = 0;
    orbitGroup.visible = true;
  }

  function setFever(active) {
    feverMode = Boolean(active);
  }

  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.016;

    const targetBg = feverMode ? bgFever : (mode === "brewing" && heatPhase === "crimson" ? new THREE.Color(0x14050b) : bgNormal);
    scene.background.lerp(targetBg, 0.06);
    accentLight.color.lerp(accentTarget, 0.1);
    rimLight.color.lerp(feverMode || (mode === "brewing" && heatPhase === "crimson") ? new THREE.Color(0xff4a72) : new THREE.Color(0x88c8ff), 0.06);

    bloomBoost *= 0.9;
    camShake *= 0.86;
    const crimsonTremor = mode === "brewing" && heatPhase === "crimson" ? 0.045 : (mode === "brewing" && heatPhase === "gold" ? 0.015 : 0);
    const totalShake = camShake + crimsonTremor;
    bloomPass.strength = 0.56 + bloomBoost + (mode === "brewing" ? brewProgress * 0.65 : 0);

    const sigilSpeed = mode === "brewing" ? 0.005 + brewProgress * 0.036 : 0.0018;
    sigilPlane.rotation.z -= sigilSpeed;
    sigilMat.color.lerp(mode === "brewing" ? accentTarget : (feverMode ? new THREE.Color(0xff7898) : new THREE.Color(0xe8c772)), 0.08);
    sigilMat.opacity = mode === "brewing" ? 0.45 + brewProgress * 0.48 : (mode === "ready" ? 0.22 : 0.36);

    const targetZ = mode === "brewing" ? 5.9 - brewProgress * 1.4 : (mode === "ready" ? 4.9 : 5.9);
    camera.position.z += (targetZ - camera.position.z) * 0.08;
    camera.position.x = (Math.random() - 0.5) * totalShake;
    camera.position.y = 0.22 + (Math.random() - 0.5) * totalShake;
    camera.lookAt(0, 0, 0);

    if (orbitGroup.visible) {
      const rOrbit = mode === "brewing" ? Math.max(0.08, 1.52 * Math.pow(1 - brewProgress * 0.88, 1.2)) : 1.46;
      const spd = mode === "brewing" ? 1.5 + brewProgress * 8.0 : 0.72;
      orbitOrbs.forEach((orb) => {
        orb.userData.baseAngle += 0.016 * spd;
        const a = orb.userData.baseAngle;
        orb.position.set(
          Math.cos(a) * rOrbit,
          Math.sin(a * 1.4 + orb.userData.phase) * (0.28 * (rOrbit / 1.5)),
          Math.sin(a) * rOrbit * 0.55
        );
      });
    }

    if (mode === "brewing") {
      const pulse = 1 + Math.sin(t * (10 + brewProgress * 16)) * 0.08;
      const sz = (0.7 + brewProgress * 2.3) * pulse;
      singSprite.scale.set(sz, sz, 1);
      singSprite.material.color.lerp(accentTarget, 0.16);
      singSprite.material.opacity = 0.35 + brewProgress * 0.65;
    } else {
      singSprite.material.opacity += (0 - singSprite.material.opacity) * 0.14;
    }

    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.age += 0.04;
      const sc = 1 + sr.age * 11.5;
      sr.mesh.scale.set(sc, sc, 1);
      sr.mesh.material.opacity = Math.max(0, 0.9 * (1 - sr.age));
      if (sr.age >= 1) {
        scene.remove(sr.mesh);
        disposeObject3D(sr.mesh);
        shockRings.splice(i, 1);
      }
    }

    if (currentSpecimen) {
      popScale += (1.12 - popScale) * 0.13;
      specimenHolder.scale.setScalar(popScale);
      specimenHolder.position.y = Math.sin(t * 1.8) * 0.07;

      if (!dragging) {
        vx *= 0.92; vy *= 0.94;
        ry += vy + 0.0068;
        rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      }
      specimenHolder.rotation.set(rx, ry, 0);

      currentSpecimen.traverse((child) => {
        if (child.userData && child.userData.spin) {
          child.rotation.z += 0.009 * child.userData.spin;
          child.rotation.y += 0.007 * child.userData.spin;
        }
      });
    }

    composer.render();
  }
  animate();

  return {
    setSlots,
    setBrewing,
    setHeatPhase,
    setBrewProgress,
    pulseResonance,
    triggerRevealFlash,
    showSpecimen,
    clearSpecimen,
    setFever,
    resize,
  };
}

function createDummyStage3D() {
  return {
    setSlots() {}, setBrewing() {}, setHeatPhase() {}, setBrewProgress() {}, pulseResonance() {},
    triggerRevealFlash() {}, showSpecimen() {}, clearSpecimen() {}, setFever() {}, resize() {},
  };
}

// =========================================================
// 6. 詳細モーダル用 3D ハイジュエリービューア
// =========================================================
let detailEngine = null;

export function mountDetail3D(containerEl, itemId, mutation = null, unknown = false) {
  if (!containerEl) return;
  try {
    if (!detailEngine) {
      const canvas = document.createElement("canvas");
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x060811);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 50);
      camera.position.set(0, 0.18, 4.5);

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(320, 210), 0.52, 0.5, 0.72);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      const p1 = new THREE.PointLight(0xfff4d8, 28, 18);
      p1.position.set(3, 4, 4);
      const p2 = new THREE.PointLight(0x88c8ff, 20, 18);
      p2.position.set(-3.5, -1, 2);
      scene.add(p1, p2);

      const holder = new THREE.Group();
      scene.add(holder);

      let dragging = false, lx = 0, ly = 0, rx = 0.18, ry = 0, vx = 0, vy = 0;
      canvas.addEventListener("pointerdown", (e) => {
        dragging = true; lx = e.clientX; ly = e.clientY;
        canvas.setPointerCapture?.(e.pointerId);
      });
      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
        vy = dx * 0.013; vx = dy * 0.013;
        ry += vy; rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      });
      window.addEventListener("pointerup", () => { dragging = false; });

      detailEngine = {
        canvas, renderer, composer, bloom, scene, camera, holder, mesh: null, active: false,
        resetRot() { rx = 0.18; ry = 0.2; vx = 0; vy = 0.03; },
      };

      let t = 0;
      const tick = () => {
        requestAnimationFrame(tick);
        if (!detailEngine.active || !detailEngine.mesh) return;
        t += 0.016;
        if (!dragging) { vx *= 0.92; vy *= 0.94; ry += vy + 0.008; rx = Math.max(-1.05, Math.min(1.05, rx + vx)); }
        holder.rotation.set(rx, ry, 0);
        holder.position.y = Math.sin(t * 1.9) * 0.05;
        detailEngine.mesh.traverse((c) => { if (c.userData?.spin) c.rotation.z += 0.009 * c.userData.spin; });
        composer.render();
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
    const h = containerEl.clientHeight || 210;
    detailEngine.renderer.setSize(w, h, false);
    detailEngine.composer.setSize(w, h);
    detailEngine.bloom.setSize(w, h);
    detailEngine.camera.aspect = w / h;
    detailEngine.camera.updateProjectionMatrix();
  } catch {
    containerEl.innerHTML = `<img src="${getItemThumbURL(itemId, { mutation, unknown })}" alt="" style="width:128px;height:128px;margin:40px auto;display:block;" />`;
  }
}

export function stopDetail3D() {
  if (detailEngine) detailEngine.active = false;
}

// =========================================================
// 7. 洗練された2Dファセット＆紋章サムネイル（キャッシュ付き）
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

  const cx = size / 2;
  const cy = size / 2;
  const c1 = unknown ? "#283047" : it.c1;
  const c2 = unknown ? "#0b0e18" : it.c2;
  const glow = unknown ? "#182034" : (it.glow || it.c1);

  if (!unknown) {
    const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 56);
    aura.addColorStop(0, glow + "66");
    aura.addColorStop(0.5, glow + "1c");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);
  }

  const drawSparkle = (x, y, r) => {
    if (unknown) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  };

  const drawCutFacet = (outerPts, innerPts) => {
    const g = ctx.createLinearGradient(22, 16, 108, 112);
    g.addColorStop(0, unknown ? "#303954" : "#ffffff");
    g.addColorStop(0.24, c1);
    g.addColorStop(1, c2);

    ctx.beginPath();
    outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();

    for (let i = 0; i < outerPts.length; i++) {
      const ni = (i + 1) % outerPts.length;
      ctx.beginPath();
      ctx.moveTo(outerPts[i][0], outerPts[i][1]);
      ctx.lineTo(outerPts[ni][0], outerPts[ni][1]);
      ctx.lineTo(innerPts[ni][0], innerPts[ni][1]);
      ctx.lineTo(innerPts[i][0], innerPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = unknown ? "rgba(255,255,255,0.03)" : (i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.24)");
      ctx.fill();
    }

    ctx.beginPath();
    innerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = unknown ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.28)";
    ctx.fill();

    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : "rgba(255,248,230,0.55)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };

  const s = it.shape;
  ctx.save();
  if (s === "stone") {
    const outer = [], inner = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
      outer.push([cx + Math.cos(a) * 44, cy + Math.sin(a) * 44]);
      inner.push([cx + Math.cos(a) * 23, cy + Math.sin(a) * 23]);
    }
    drawCutFacet(outer, inner);
    drawSparkle(cx - 12, cy - 14, 11);
  } else if (s === "crystal") {
    const drawSpire = (ox, oy, w, h, rot) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      const out = [[0, -h], [w, -h * 0.58], [w * 0.85, 0], [-w * 0.85, 0], [-w, -h * 0.58]];
      const inn = [[0, -h * 0.78], [w * 0.42, -h * 0.52], [w * 0.35, -h * 0.12], [-w * 0.35, -h * 0.12], [-w * 0.42, -h * 0.52]];
      drawCutFacet(out, inn);
      ctx.restore();
    };
    drawSpire(cx - 18, cy + 40, 14, 58, -0.35);
    drawSpire(cx + 20, cy + 40, 13, 52, 0.38);
    drawSpire(cx, cy + 44, 19, 86, 0.02);
    drawSparkle(cx + 2, cy - 26, 9);
  } else if (s === "prism" || s === "amber" || s === "salt") {
    const out = [[34, 18], [94, 18], [108, 34], [108, 94], [94, 110], [34, 110], [20, 94], [20, 34]];
    const inn = [[46, 36], [82, 36], [88, 44], [88, 84], [82, 92], [46, 92], [40, 84], [40, 44]];
    drawCutFacet(out, inn);
    drawSparkle(cx - 14, cy - 18, 10);
  } else if (s === "cosmos" || s === "egg" || s === "orb") {
    const rg = ctx.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, 44);
    rg.addColorStop(0, unknown ? "#343e5a" : "#ffffff");
    rg.addColorStop(0.28, c1);
    rg.addColorStop(1, c2);
    ctx.beginPath();
    if (s === "egg") ctx.ellipse(cx, cy + 2, 32, 44, 0, 0, Math.PI * 2);
    else ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : "rgba(247,230,178,0.68)";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    if ((s === "cosmos" || s === "egg") && !unknown) {
      ctx.strokeStyle = "rgba(247, 230, 178, 0.82)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, 52, 15, -0.38, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, 46, 12, 0.42, 0, Math.PI * 2); ctx.stroke();
      drawSparkle(cx, cy, s === "egg" ? 13 : 9);
    }
  } else if (s === "bottle" || s === "vial") {
    const rg = ctx.createRadialGradient(cx - 10, cy + 4, 4, cx, cy + 12, 44);
    rg.addColorStop(0, unknown ? "#303954" : "#ffffff");
    rg.addColorStop(0.32, c1);
    rg.addColorStop(1, c2);
    ctx.beginPath();
    if (s === "vial") ctx.roundRect(cx - 20, 36, 40, 74, 16);
    else {
      ctx.moveTo(cx - 10, 34);
      ctx.bezierCurveTo(cx - 46, 56, cx - 42, 108, cx, 110);
      ctx.bezierCurveTo(cx + 42, 108, cx + 46, 56, cx + 10, 34);
      ctx.closePath();
    }
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : "rgba(255,248,230,0.58)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = unknown ? "#2c344a" : "#e8c772";
    ctx.beginPath();
    ctx.moveTo(cx, 12); ctx.lineTo(cx + 10, 24); ctx.lineTo(cx, 34); ctx.lineTo(cx - 10, 24); ctx.closePath();
    ctx.fill();
    drawSparkle(cx - 10, cy + 2, 8);
  } else if (s === "gear") {
    ctx.strokeStyle = unknown ? "#2a3248" : c1;
    ctx.lineWidth = 10;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = unknown ? "#343e5a" : "#e8c772";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
    drawSparkle(cx, cy, 9);
  } else if (s === "ingot" || s === "crown" || s === "mirror") {
    const out = s === "ingot"
      ? [[24, 48], [104, 48], [112, 86], [16, 86]]
      : [[26, 92], [30, 40], [50, 60], [cx, 24], [78, 60], [98, 40], [102, 92]];
    const inn = s === "ingot"
      ? [[36, 56], [92, 56], [96, 76], [32, 76]]
      : [[40, 82], [44, 58], [cx, 44], [84, 58], [88, 82], [64, 82], [48, 82]];
    drawCutFacet(out, inn);
    drawSparkle(cx, cy - 10, 9);
  } else {
    const out = [[cx, 18], [104, cy], [cx, 110], [24, cy]];
    const inn = [[cx, 38], [84, cy], [cx, 90], [44, cy]];
    drawCutFacet(out, inn);
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.12)" : "rgba(232,202,126,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();
    drawSparkle(cx, cy - 16, 7);
  }

  if (!unknown && mutation) {
    ctx.strokeStyle = mutation === "aurora" ? "rgba(146, 244, 255, 0.85)" : "rgba(247, 230, 178, 0.85)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  const url = canvas.toDataURL("image/png");
  thumbCache.set(key, url);
  return url;
}

export function renderItemThumbHTML(itemId, opts = {}) {
  const size = opts.size || 48;
  const src = getItemThumbURL(itemId, opts);
  return `<img src="${src}" width="${size}" height="${size}" alt="" loading="lazy" />`;
}
