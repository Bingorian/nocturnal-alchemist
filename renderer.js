/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v6.0
   High-Jewelry WebGL Engine:
     - 3D Obsidian Geode Slag Cracking (Dynamic Cracks, Aura Glow, 3D Shards)
     - 6 Dramatic Visual Variants (Normal / Gilded / Twin / Nebula / Eclipse / Aurora)
     - Real-Time Carat Scaling + Optional Free .glb Auto-Loader
     - Variant-Aware 2D Facet Thumbnails (Cached)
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
  gem:     "./models/gem.glb",
  crystal: "./models/crystal.glb",
  bottle:  "./models/bottle.glb",
  cosmos:  "./models/cosmos.glb",
  metal:   "./models/metal.glb",
};

const glbTemplates = {};
const gltfLoader = new GLTFLoader();

function shapeToGlbSlot(shape) {
  if (shape === "crystal") return "crystal";
  if (shape === "stone" || shape === "prism" || shape === "amber") return "gem";
  if (shape === "bottle") return "bottle";
  if (shape === "cosmos" || shape === "egg") return "cosmos";
  if (shape === "ingot") return "metal";
  return null;
}

(function preloadExternalGLBs() {
  Object.entries(GLB_SOURCES).forEach(([slot, url]) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        if (!root) return;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const scale = 1.95 / (Math.max(size.x, size.y, size.z) || 1);
        const wrapper = new THREE.Group();
        root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        root.scale.setScalar(scale);
        root.traverse((obj) => { if (obj.isMesh && obj.geometry) obj.userData.isSharedGeo = true; });
        wrapper.add(root);
        glbTemplates[slot] = wrapper;
      },
      undefined,
      () => {}
    );
  });
})();

// =========================================================
// 2. プロシージャルテクスチャ（発光粒子＆黄金星図）
// =========================================================
let sharedGlowTex = null;
function getGlowTexture() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(255,250,235,0.85)");
  g.addColorStop(0.52, "rgba(255,230,175,0.22)");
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
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2, cy = size / 2;

  ctx.strokeStyle = "rgba(232, 202, 126, 0.72)";
  ctx.fillStyle = "rgba(247, 230, 178, 0.85)";

  [460, 444, 378, 366, 260, 160].forEach((r, idx) => {
    ctx.beginPath();
    ctx.lineWidth = idx === 0 || idx === 2 ? 1.8 : 0.9;
    ctx.setLineDash(idx === 1 || idx === 4 ? [4, 8] : []);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    ctx.beginPath();
    ctx.lineWidth = isMajor ? 1.6 : 0.8;
    ctx.moveTo(cx + Math.cos(a) * (isMajor ? 430 : 444), cy + Math.sin(a) * (isMajor ? 430 : 444));
    ctx.lineTo(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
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
      const x = cx + Math.cos(a) * 366, y = cy + Math.sin(a) * 366;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  sharedSigilTex = new THREE.CanvasTexture(c);
  sharedSigilTex.anisotropy = 4;
  return sharedSigilTex;
}

// =========================================================
// 3. 精密宝石ジオメトリ群
// =========================================================
function createBrilliantCutGeometry(radius = 1.0, crownH = 0.34, pavilionH = 0.88) {
  const N = 8, tableR = radius * 0.56, starR = radius * 0.78, starY = crownH * 0.48;
  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const pt = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const top = [0, crownH, 0], bot = [0, -pavilionH, 0];

  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const aM = (a0 + a1) * 0.5, aQ1 = a0 + (a1 - a0) * 0.25, aQ3 = a0 + (a1 - a0) * 0.75;
    const t0 = pt(tableR, crownH, a0), t1 = pt(tableR, crownH, a1), st = pt(starR, starY, aM);
    const gt0 = pt(radius, 0.03, a0), gtQ1 = pt(radius, 0.03, aQ1), gtM = pt(radius, 0.03, aM), gtQ3 = pt(radius, 0.03, aQ3), gt1 = pt(radius, 0.03, a1);
    const gb0 = pt(radius, -0.03, a0), gbM = pt(radius, -0.03, aM), gb1 = pt(radius, -0.03, a1);
    const pM = pt(radius * 0.42, -pavilionH * 0.58, aM);

    pushTri(top, t1, t0); pushTri(t0, t1, st); pushTri(t0, st, gt0); pushTri(st, t1, gt1);
    pushTri(st, gtQ1, gt0); pushTri(st, gtM, gtQ1); pushTri(st, gtQ3, gtM); pushTri(st, gt1, gtQ3);
    pushTri(gt0, gtM, gb0); pushTri(gtM, gbM, gb0); pushTri(gtM, gt1, gbM); pushTri(gt1, gb1, gbM);
    pushTri(gb0, gbM, pM); pushTri(gbM, gb1, pM); pushTri(gb0, pM, bot); pushTri(pM, gb1, bot);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createEmeraldCutGeometry(w = 0.78, h = 1.12, d = 0.62) {
  const layers = [
    { y: 0.34, s: 0.62 }, { y: 0.22, s: 0.80 }, { y: 0.08, s: 0.96 }, { y: 0.02, s: 1.00 },
    { y: -0.04, s: 1.00 }, { y: -0.34, s: 0.74 }, { y: -0.64, s: 0.42 }, { y: -0.84, s: 0.14 },
  ];
  const octagonAt = (y, s) => {
    const hw = (w * s) / 2, hd = (d * s) / 2, cw = hw * 0.26, cd = hd * 0.26;
    return [
      [hw - cw, y, hd], [hw, y, hd - cd], [hw, y, -hd + cd], [hw - cw, y, -hd],
      [-hw + cw, y, -hd], [-hw, y, -hd + cd], [-hw, y, hd - cd], [-hw + cw, y, hd],
    ];
  };
  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const rings = layers.map((l) => octagonAt(l.y * h, l.s));
  const topC = [0, layers[0].y * h, 0], botC = [0, layers[layers.length - 1].y * h, 0];

  for (let i = 0; i < 8; i++) {
    const ni = (i + 1) % 8;
    pushTri(topC, rings[0][i], rings[0][ni]);
    for (let L = 0; L < rings.length - 1; L++) {
      pushTri(rings[L][i], rings[L + 1][i], rings[L + 1][ni]);
      pushTri(rings[L][i], rings[L + 1][ni], rings[L][ni]);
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
    const a = (i / 6) * Math.PI * 2, asym = i % 2 === 0 ? 1.0 : 0.92;
    bot.push([Math.cos(a) * radius * 1.06 * asym, 0, Math.sin(a) * radius * 1.06 * asym]);
    top.push([Math.cos(a) * radius * 0.94 * asym, shaftH, Math.sin(a) * radius * 0.94 * asym]);
  }
  for (let i = 0; i < 6; i++) {
    const ni = (i + 1) % 6;
    pushTri(bot[i], top[ni], top[i]);
    pushTri(bot[i], bot[ni], top[ni]);
    pushTri(top[i], top[ni], [0, shaftH + tipH, 0]);
    pushTri([0, 0, 0], bot[ni], bot[i]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

// =========================================================
// 4. 変異フォーム対応マテリアル＆3D標本ビルダー
// =========================================================
function resolveVariantPalette(item, variant, unknown) {
  if (unknown) {
    return { c1: "#1c2338", c2: "#0a0d18", glow: "#182035", edge: 0x3b455e };
  }
  if (variant === "eclipse") {
    return { c1: "#14101d", c2: "#4d081c", glow: "#ff335c", edge: 0xff5c7c };
  }
  if (variant === "aurora") {
    return { c1: "#e8fcff", c2: "#6b4dff", glow: "#8cf5ff", edge: 0xffffff };
  }
  if (variant === "gilded") {
    return { c1: item.c1, c2: "#7d5409", glow: "#fae4a6", edge: 0xffe48a };
  }
  if (variant === "nebula") {
    return { c1: item.c1, c2: "#311263", glow: "#dca8ff", edge: 0xe3b8ff };
  }
  return { c1: item.c1, c2: item.c2, glow: item.glow || item.c1, edge: 0xfff5db };
}

function makeJewelryMaterial(item, opts = {}) {
  const { unknown = false, variant = "normal", mode = "gem", smooth = false } = opts;
  const pal = resolveVariantPalette(item, variant, unknown);
  const c1 = new THREE.Color(pal.c1);
  const c2 = new THREE.Color(pal.c2);
  const glow = new THREE.Color(pal.glow);

  if (unknown) {
    return new THREE.MeshStandardMaterial({ color: 0x1c2236, roughness: 0.48, metalness: 0.35, flatShading: !smooth });
  }

  // 漆黒エクリプス：艶やかな黒曜ボディに深紅の内部脈動
  if (variant === "eclipse") {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0912,
      emissive: 0x7a0c26,
      emissiveIntensity: 0.72,
      metalness: 0.65,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.85,
      iridescenceIOR: 2.1,
      flatShading: !smooth,
    });
    return mat;
  }

  // 極光プリズム：虹色シフト付きハイジュエリー
  if (variant === "aurora") {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xe8fdff,
      emissive: 0x6280ff,
      emissiveIntensity: 0.62,
      roughness: 0.03,
      metalness: 0.12,
      transmission: 0.74,
      thickness: 2.4,
      ior: 2.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 1.0,
      iridescenceIOR: 2.2,
      flatShading: !smooth,
      transparent: true,
      opacity: 0.98,
    });
    mat.userData.auroraShift = true;
    return mat;
  }

  if (mode === "metal") {
    return new THREE.MeshPhysicalMaterial({
      color: variant === "gilded" ? new THREE.Color(0xffe48a) : c1,
      emissive: c2,
      emissiveIntensity: 0.28,
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 1.0,
      iridescence: variant === "gilded" ? 0.55 : 0.28,
      flatShading: !smooth,
    });
  }

  if (mode === "glass") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xeef6ff).lerp(c1, 0.32),
      emissive: glow,
      emissiveIntensity: 0.18,
      roughness: 0.04,
      transmission: 0.9,
      thickness: 1.8,
      ior: 1.54,
      attenuationColor: c1,
      attenuationDistance: 2.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.48,
      transparent: true,
      opacity: 0.96,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color: c1,
    emissive: c2,
    emissiveIntensity: 0.4,
    roughness: 0.04,
    metalness: variant === "gilded" ? 0.22 : 0.04,
    transmission: 0.78,
    thickness: 2.4,
    ior: 2.38,
    attenuationColor: c1,
    attenuationDistance: 1.35,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.68,
    iridescenceIOR: 1.85,
    flatShading: !smooth,
    transparent: true,
    opacity: 0.98,
  });
}

function addFacetEdges(parent, geometry, colorHex, opacity = 0.28) {
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 14),
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  parent.add(line);
}

function addSparkles(parent, colorHex, count = 26, radius = 0.6) {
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
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: colorHex, map: getGlowTexture(), size: 0.14, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pts.userData.spin = 0.55;
  parent.add(pts);
}

function addCoreSprite(parent, colorHex, scale = 1.35, opacity = 0.55) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: colorHex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  spr.scale.set(scale, scale, 1);
  parent.add(spr);
  return spr;
}

function applyVariantDecor(group, goldMat, variant, unknown) {
  if (unknown || !variant || variant === "normal") return;
  if (variant === "twin") {
    const twin = group.clone();
    twin.scale.setScalar(0.62);
    twin.position.set(0.58, -0.2, 0.16);
    twin.rotation.z = -0.38;
    group.add(twin);
  }
  if (variant === "gilded") {
    const vein = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.02, 12, 84), goldMat);
    vein.rotation.set(Math.PI / 2.2, 0.25, 0);
    vein.userData.spin = 0.85;
    group.add(vein);
    addSparkles(group, 0xffe699, 34, 0.95);
  }
  if (variant === "nebula") {
    addSparkles(group, 0xdca8ff, 68, 1.2);
    addCoreSprite(group, 0x9b5cff, 1.85, 0.42);
  }
  if (variant === "eclipse") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.022, 12, 84),
      new THREE.MeshBasicMaterial({ color: 0xff3b62, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    ring.rotation.set(0.55, 0.2, 0);
    ring.userData.spin = -1.0;
    group.add(ring);
    addSparkles(group, 0xff5c7c, 42, 1.05);
  }
  if (variant === "aurora") {
    [1.32, 1.48].forEach((rad, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x8ef5ff : 0xe5a8ff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending });
      mat.userData.auroraShift = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.018, 12, 88), mat);
      ring.rotation.set(0.75 * (i === 0 ? 1 : -1), 0.35, i * 0.6);
      ring.userData.spin = i === 0 ? 0.95 : -0.75;
      group.add(ring);
    });
    addSparkles(group, 0xffffff, 72, 1.25);
  }
}

function buildSpecimenMesh3D(itemId, opts = {}) {
  const { variant = "normal", unknown = false } = opts;
  const item = D.ITEMS[itemId];
  const group = new THREE.Group();
  if (!item) return group;

  const pal = resolveVariantPalette(item, variant, unknown);
  const glowCol = new THREE.Color(pal.glow);
  const c1 = new THREE.Color(pal.c1);
  const c2 = new THREE.Color(pal.c2);

  const goldMat = new THREE.MeshStandardMaterial({
    color: unknown ? 0x384056 : (variant === "eclipse" ? 0xff4d6d : 0xe8c772),
    metalness: 0.95, roughness: 0.18,
    emissive: unknown ? 0x000000 : (variant === "eclipse" ? 0x52081a : 0x3b2806),
    emissiveIntensity: 0.4,
  });

  // 外部GLBがあれば優先使用
  const glbSlot = shapeToGlbSlot(item.shape);
  if (glbSlot && glbTemplates[glbSlot]) {
    const cloned = glbTemplates[glbSlot].clone(true);
    const matMode = glbSlot === "metal" ? "metal" : (glbSlot === "bottle" ? "glass" : "gem");
    const customMat = makeJewelryMaterial(item, { unknown, variant, mode: matMode, smooth: glbSlot === "bottle" || glbSlot === "cosmos" });
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.isSharedGeo = true;
        const ln = (obj.name || "").toLowerCase();
        obj.material = (ln.includes("gold") || ln.includes("cap") || ln.includes("ring")) ? goldMat.clone() : customMat.clone();
      }
    });
    group.add(cloned);
    if (!unknown) { addCoreSprite(group, glowCol, 1.5, 0.5); addSparkles(group, glowCol, 28, 0.72); }
    applyVariantDecor(group, goldMat, variant, unknown);
    return group;
  }

  const edgeOp = variant === "gilded" || variant === "eclipse" ? 0.58 : 0.28;
  const s = item.shape;

  if (s === "crystal") {
    const gemMat = makeJewelryMaterial(item, { unknown, variant, mode: "gem" });
    const rockGeo = new THREE.DodecahedronGeometry(0.68, 1);
    const rp = rockGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const y = rp.getY(i), n = 0.86 + Math.sin(rp.getX(i) * 5.2 + rp.getZ(i) * 4.1) * 0.14;
      rp.setXYZ(i, rp.getX(i) * n * 1.15, (y < 0 ? y * 0.42 : y * 0.55) - 0.58, rp.getZ(i) * n * 1.15);
    }
    rockGeo.computeVertexNormals();
    group.add(new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x141722, roughness: 0.88, metalness: 0.12, flatShading: true })));

    [
      { r: 0.25, h: 1.06, t: 0.42, pos: [0, -0.45, 0],        rot: [0.06, 0.2, -0.05] },
      { r: 0.20, h: 0.86, t: 0.35, pos: [0.34, -0.48, 0.16],  rot: [0.22, 0.5, -0.44] },
      { r: 0.19, h: 0.78, t: 0.32, pos: [-0.32, -0.50, 0.14], rot: [0.18, -0.4, 0.48] },
      { r: 0.18, h: 0.82, t: 0.34, pos: [0.10, -0.48, -0.34], rot: [-0.46, 0.2, -0.14] },
      { r: 0.15, h: 0.64, t: 0.28, pos: [-0.26, -0.52, -0.26],rot: [-0.38, 0.7, 0.42] },
      { r: 0.14, h: 0.56, t: 0.24, pos: [0.38, -0.54, -0.20], rot: [-0.24, -0.5, -0.62] },
      { r: 0.13, h: 0.50, t: 0.22, pos: [0.04, -0.54, 0.38],  rot: [0.58, 0.1, 0.08] },
    ].forEach((cfg) => {
      const geo = createHexCrystalSpireGeometry(cfg.r, cfg.h, cfg.t);
      const mesh = new THREE.Mesh(geo, gemMat);
      mesh.position.set(...cfg.pos); mesh.rotation.set(...cfg.rot);
      if (!unknown) addFacetEdges(mesh, geo, pal.edge, edgeOp);
      group.add(mesh);
    });
    if (!unknown) { addCoreSprite(group, glowCol, 1.45, 0.45); addSparkles(group, pal.edge, 22, 0.65); }
  } else if (s === "stone") {
    const gemGeo = createBrilliantCutGeometry(1.08, 0.38, 0.94);
    const gem = new THREE.Mesh(gemGeo, makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    gem.position.y = 0.18; gem.rotation.x = 0.28;
    if (!unknown) addFacetEdges(gem, gemGeo, pal.edge, edgeOp + 0.08);
    group.add(gem);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.016, 12, 84), goldMat);
    r1.rotation.set(Math.PI / 2.2, 0.15, 0); r1.userData.spin = 0.55;
    group.add(r1);
    if (!unknown) { addCoreSprite(group, glowCol, 1.85, 0.65); addSparkles(group, pal.edge, 34, 0.72); }
  } else if (s === "prism" || s === "amber") {
    const geo = createEmeraldCutGeometry(0.86, 1.24, 0.68);
    const mesh = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    mesh.rotation.set(0.22, 0.35, 0.08);
    if (!unknown) { addFacetEdges(mesh, geo, pal.edge, edgeOp); addCoreSprite(group, glowCol, 1.5, 0.46); addSparkles(group, glowCol, 24, 0.55); }
    group.add(mesh);
  } else if (s === "ingot") {
    const geo = createEmeraldCutGeometry(1.38, 0.56, 0.76);
    const bar = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, variant, mode: "metal" }));
    bar.rotation.set(0.28, 0.4, 0);
    if (!unknown) { addFacetEdges(bar, geo, pal.edge, edgeOp); addCoreSprite(group, glowCol, 1.45, 0.42); }
    group.add(bar);
  } else if (s === "bottle") {
    const profile = [
      new THREE.Vector2(0.001, -0.92), new THREE.Vector2(0.68, -0.88), new THREE.Vector2(0.84, -0.45),
      new THREE.Vector2(0.76, 0.16), new THREE.Vector2(0.44, 0.44), new THREE.Vector2(0.20, 0.62), new THREE.Vector2(0.20, 0.88), new THREE.Vector2(0.28, 0.93),
    ];
    const glassGeo = new THREE.LatheGeometry(profile, 12);
    const glassMat = makeJewelryMaterial(item, { unknown, variant, mode: "glass" });
    glassMat.flatShading = true;
    const vessel = new THREE.Mesh(glassGeo, glassMat);
    if (!unknown) addFacetEdges(vessel, glassGeo, pal.edge, edgeOp * 0.7);
    group.add(vessel);

    const liqGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0.001, -0.82), new THREE.Vector2(0.62, -0.78), new THREE.Vector2(0.72, -0.35), new THREE.Vector2(0.66, 0.04), new THREE.Vector2(0.001, 0.04)], 24
    );
    group.add(new THREE.Mesh(liqGeo, new THREE.MeshPhysicalMaterial({ color: c1, emissive: c2, emissiveIntensity: unknown ? 0.05 : 0.85, roughness: 0.12, transparent: true, opacity: 0.92 })));

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 12, 32), goldMat);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.72;
    const stopper = new THREE.Mesh(createBrilliantCutGeometry(0.26, 0.12, 0.22), makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    stopper.position.y = 1.06;
    group.add(collar, stopper);
    if (!unknown) { addCoreSprite(group, glowCol, 1.3, 0.4); addSparkles(group, pal.edge, 18, 0.45); }
  } else if (s === "orb") {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.88, 48, 48), makeJewelryMaterial(item, { unknown, variant, mode: "glass", smooth: true })));
    if (!unknown) { addCoreSprite(group, glowCol, 1.55, 0.68); addSparkles(group, pal.edge, 28, 0.64); }
  } else if (s === "cosmos") {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.86, 48, 48), makeJewelryMaterial(item, { unknown, variant, mode: "glass", smooth: true })));
    if (!unknown) {
      const count = 340, pos = new Float32Array(count * 3), cols = new Float32Array(count * 3);
      const colInner = new THREE.Color(variant === "eclipse" ? 0xff4d6d : 0xfff5d6);
      const colOuter = new THREE.Color(pal.glow);
      for (let i = 0; i < count; i++) {
        const arm = (i % 3) * ((Math.PI * 2) / 3), r = Math.pow(Math.random(), 0.72) * 0.70, a = arm + r * 5.2 + (Math.random() - 0.5) * 0.52;
        pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (Math.random() - 0.5) * (0.18 * (1 - r * 0.7)); pos[i * 3 + 2] = Math.sin(a) * r;
        const m = colInner.clone().lerp(colOuter, r / 0.7);
        cols[i * 3] = m.r; cols[i * 3 + 1] = m.g; cols[i * 3 + 2] = m.b;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      pGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      const galaxy = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.085, map: getGlowTexture(), vertexColors: true, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false }));
      galaxy.rotation.z = 0.28; galaxy.userData.spin = 0.75;
      group.add(galaxy);
      addCoreSprite(group, colInner, 1.05, 0.75);
    }
    [{ r: 1.08, t: 0.022, rot: [0.45, 0.2, 0.3], sp: 0.5 }, { r: 1.24, t: 0.016, rot: [-0.62, 0.35, 0], sp: -0.38 }, { r: 1.38, t: 0.012, rot: [1.1, -0.4, 0.5], sp: 0.25 }].forEach((rc) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rc.r, rc.t, 14, 96), goldMat);
      ring.rotation.set(...rc.rot); ring.userData.spin = rc.sp;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), goldMat);
      sat.position.set(rc.r, 0, 0); ring.add(sat);
      group.add(ring);
    });
  } else if (s === "egg") {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.92, 48, 48), makeJewelryMaterial(item, { unknown, variant, mode: "glass", smooth: true }));
    egg.scale.set(0.84, 1.18, 0.84);
    group.add(egg);
    const core = new THREE.Mesh(createBrilliantCutGeometry(0.42, 0.16, 0.38), new THREE.MeshPhysicalMaterial({ color: 0xff3b62, emissive: 0xff2a55, emissiveIntensity: 1.4, roughness: 0.05, flatShading: true }));
    core.userData.spin = 1.4; group.add(core);
    [1.14, 1.30, 1.46].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.02, 14, 96), goldMat);
      ring.rotation.set(0.55 * (i + 1), 0.38 * i, -0.42 * i);
      ring.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.45 + i * 0.2);
      group.add(ring);
    });
    if (!unknown) { addCoreSprite(group, glowCol, 2.0, 0.72); addSparkles(group, pal.edge, 48, 0.85); }
  }

  applyVariantDecor(group, goldMat, variant, unknown);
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
// 5. メイン 3D ステージ（黒曜スラグ割り＋破片飛散＋3D宝石）
// =========================================================
const AURA_COLORS = [0xd8e2f5, 0x6ed8ff, 0xd89eff, 0xfae4a6, 0xffffff];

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
  const bgFever = new THREE.Color(0x13040a);
  scene.background = bgNormal.clone();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.22, 5.9);
  camera.lookAt(0, 0, 0);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(340, 318), 0.56, 0.55, 0.68);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const keyLight = new THREE.PointLight(0xfff4d8, 28, 22);
  keyLight.position.set(3.4, 4.4, 4.2);
  const rimLight = new THREE.PointLight(0x88c8ff, 22, 20);
  rimLight.position.set(-4.2, 1.8, -2.6);
  const accentLight = new THREE.PointLight(0xd6b669, 16, 18);
  accentLight.position.set(0, -2.4, 2.5);
  scene.add(keyLight, rimLight, accentLight);

  // 背景星図
  const sigilMat = new THREE.MeshBasicMaterial({
    map: getAstrolabeSigilTexture(), color: 0xe8c772, transparent: true, opacity: 0.38,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const sigilPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), sigilMat);
  sigilPlane.position.set(0, -0.05, -0.8);
  scene.add(sigilPlane);

  // 待機中の3滴オーブ群
  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  let orbitOrbs = [];

  // 3D 黒曜スラグ（ジオード殻）構築
  const slagGroup = new THREE.Group();
  slagGroup.visible = false;
  scene.add(slagGroup);

  const slagGeo = new THREE.IcosahedronGeometry(1.12, 2);
  const sp = slagGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const n = 0.84 + Math.sin(x * 4.2 + y * 3.1) * 0.12 + Math.cos(z * 5.0 - y * 2.7) * 0.1;
    sp.setXYZ(i, x * n * 1.06, y * n * 0.94, z * n);
  }
  slagGeo.computeVertexNormals();
  const slagMat = new THREE.MeshStandardMaterial({
    color: 0x161926, roughness: 0.72, metalness: 0.25, flatShading: true,
    emissive: 0x090b12, emissiveIntensity: 0.4,
  });
  const slagMesh = new THREE.Mesh(slagGeo, slagMat);
  slagGroup.add(slagMesh);

  // 割れ目の発光ライン（ヒットごとに段階点灯）
  const crackMat1 = new THREE.LineBasicMaterial({ color: 0xfae4a6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const crackMat2 = new THREE.LineBasicMaterial({ color: 0xfae4a6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const buildCrackLine = (pts, mat) => {
    const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p).normalize().multiplyScalar(1.15)));
    return new THREE.Line(g, mat);
  };
  const crack1a = buildCrackLine([[0.1, 1.0, 0.3], [-0.15, 0.4, 0.9], [0.2, -0.2, 0.95], [-0.1, -0.9, 0.4]], crackMat1);
  const crack1b = buildCrackLine([[-0.9, 0.3, 0.4], [-0.2, 0.2, 0.96], [0.5, 0.5, 0.7]], crackMat1);
  const crack2a = buildCrackLine([[0.8, 0.4, 0.5], [0.2, -0.2, 0.95], [0.7, -0.6, 0.5], [0.1, -1.0, -0.2]], crackMat2);
  const crack2b = buildCrackLine([[-0.6, -0.6, 0.6], [-0.15, 0.4, 0.9], [-0.5, 0.8, -0.3]], crackMat2);
  const crack2c = buildCrackLine([[0.0, 0.1, -1.0], [0.6, 0.5, -0.6], [0.9, -0.1, 0.3]], crackMat2);
  slagGroup.add(crack1a, crack1b, crack2a, crack2b, crack2c);

  const slagGlowSprite = addCoreSprite(slagGroup, 0xfae4a6, 2.2, 0.0);

  // 飛び散る黒曜3D破片プール
  const shards = [];
  const shardGeo = new THREE.TetrahedronGeometry(0.16, 0);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0x1b2030, roughness: 0.65, metalness: 0.3, flatShading: true });
  function spawnShards(count = 12, speed = 0.08) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      m.position.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
      const s = 0.55 + Math.random() * 1.1;
      m.scale.setScalar(s);
      scene.add(m);
      shards.push({
        mesh: m,
        vel: dir.multiplyScalar(speed * (0.7 + Math.random() * 0.9)),
        rot: new THREE.Vector3(Math.random() * 0.25, Math.random() * 0.25, Math.random() * 0.25),
        life: 1,
      });
    }
  }

  // 衝撃リングプール
  const shockRings = [];
  function spawnShockRing(colorHex = 0xfae4a6) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 64),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.set(0, 0, 0.3);
    scene.add(mesh);
    shockRings.push({ mesh, age: 0 });
  }

  // 完成3D宝石ホルダー
  const specimenHolder = new THREE.Group();
  scene.add(specimenHolder);
  let currentSpecimen = null;
  let targetSpecScale = 1.05;
  let popScale = 0.1;

  // ステージ状態
  let mode = "idle"; // idle | slag | ready
  let slagHits = 0;
  let slagAuraTier = 0;
  let slagBounce = 0;
  let feverMode = false;
  let accentTarget = new THREE.Color(0xd6b669);
  let bloomBoost = 0;
  let camShake = 0;

  // ドラッグ慣性回転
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
    const w = parent.clientWidth || 340, h = parent.clientHeight || 318;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvasEl.parentElement);

  function setDrops(dropIds) {
    orbitOrbs.forEach((o) => { orbitGroup.remove(o); disposeObject3D(o); });
    orbitOrbs = [];
    const valid = (dropIds || []).filter((id) => D.ESSENCE_MAP[id]);
    valid.forEach((id, i) => {
      const ess = D.ESSENCE_MAP[id];
      const g = new THREE.Group();
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), color: new THREE.Color(ess.c1), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      spr.scale.set(0.78, 0.78, 1);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      g.add(spr, core);
      g.userData = { baseAngle: (i / Math.max(1, valid.length)) * Math.PI * 2, phase: i * 1.9 };
      orbitGroup.add(g);
      orbitOrbs.push(g);
    });
    if (valid.length > 0) {
      const avg = new THREE.Color(0, 0, 0);
      valid.forEach((id) => avg.add(new THREE.Color(D.ESSENCE_MAP[id].c1)));
      avg.multiplyScalar(1 / valid.length);
      accentTarget.copy(avg);
    } else {
      accentTarget.set(0xd6b669);
    }
  }

  function showSlag(auraTier = 0) {
    clearSpecimen();
    mode = "slag";
    slagHits = 0;
    slagAuraTier = auraTier;
    slagGroup.visible = true;
    orbitGroup.visible = false;
    slagGroup.scale.setScalar(0.15);
    crackMat1.opacity = 0;
    crackMat2.opacity = 0;
    slagGlowSprite.material.opacity = 0.08;
    slagMat.emissive.set(0x090b12);
    accentTarget.set(0x6b7aa0);
    slagBounce = 0.25;
  }

  function hitSlag(hitCount, auraTier, isReversal = false) {
    slagHits = hitCount;
    slagAuraTier = auraTier;
    const hex = AURA_COLORS[Math.min(4, auraTier)] || 0xfae4a6;
    accentTarget.set(hex);

    crackMat1.color.set(hex);
    crackMat2.color.set(hex);
    slagGlowSprite.material.color.set(hex);
    slagMat.emissive.set(hex);
    slagMat.emissiveIntensity = hitCount === 1 ? 0.22 : 0.48;

    crackMat1.opacity = hitCount >= 1 ? 0.95 : 0;
    crackMat2.opacity = hitCount >= 2 ? 0.98 : 0;
    slagGlowSprite.material.opacity = hitCount === 1 ? 0.36 : 0.72;

    slagBounce = isReversal ? 0.42 : 0.26;
    camShake = isReversal ? 0.18 : 0.09;
    bloomBoost = isReversal ? 1.35 : 0.55;
    spawnShards(isReversal ? 16 : 9, isReversal ? 0.11 : 0.075);
    spawnShockRing(hex);
  }

  function shatterSlag(auraTier = 2) {
    const hex = AURA_COLORS[Math.min(4, auraTier)] || 0xfae4a6;
    slagGroup.visible = false;
    spawnShards(28, 0.14);
    spawnShockRing(hex);
    bloomBoost = 1.75;
    camShake = 0.18;
  }

  function showSpecimen(itemId, opts = {}) {
    const { variant = "normal", scale3D = 1.0 } = opts;
    clearSpecimen();
    mode = "ready";
    slagGroup.visible = false;
    orbitGroup.visible = false;

    currentSpecimen = buildSpecimenMesh3D(itemId, { variant });
    specimenHolder.add(currentSpecimen);
    targetSpecScale = 1.06 * scale3D;
    popScale = 0.06;
    rx = 0.16; ry = 0.2; vx = 0; vy = 0.06;

    const it = D.ITEMS[itemId];
    const pal = resolveVariantPalette(it, variant, false);
    accentTarget.set(pal.glow);
    spawnShockRing(parseInt(pal.glow.slice(1), 16) || 0xfae4a6);
    bloomBoost = Math.max(bloomBoost, 1.15);
  }

  function clearSpecimen() {
    if (currentSpecimen) {
      specimenHolder.remove(currentSpecimen);
      disposeObject3D(currentSpecimen);
      currentSpecimen = null;
    }
    mode = "idle";
    slagGroup.visible = false;
    orbitGroup.visible = true;
  }

  function setFever(active) { feverMode = Boolean(active); }

  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.016;

    scene.background.lerp(feverMode ? bgFever : bgNormal, 0.05);
    accentLight.color.lerp(accentTarget, 0.09);
    rimLight.color.lerp(feverMode ? new THREE.Color(0xff4a72) : new THREE.Color(0x88c8ff), 0.05);

    bloomBoost *= 0.89;
    camShake *= 0.84;
    slagBounce *= 0.82;
    bloomPass.strength = 0.54 + bloomBoost + (mode === "slag" ? slagHits * 0.22 : 0);

    sigilPlane.rotation.z -= mode === "slag" ? 0.006 + slagHits * 0.008 : 0.0018;
    sigilMat.color.lerp(mode === "slag" ? accentTarget : (feverMode ? new THREE.Color(0xff7898) : new THREE.Color(0xe8c772)), 0.07);
    sigilMat.opacity = mode === "slag" ? 0.45 + slagHits * 0.16 : (mode === "ready" ? 0.22 : 0.36);

    const targetZ = mode === "slag" ? 5.5 - slagHits * 0.35 : (mode === "ready" ? 4.85 : 5.85);
    camera.position.z += (targetZ - camera.position.z) * 0.08;
    camera.position.x = (Math.random() - 0.5) * camShake;
    camera.position.y = 0.2 + (Math.random() - 0.5) * camShake;
    camera.lookAt(0, 0, 0);

    // 待機中の原液オーブ公転
    if (orbitGroup.visible) {
      orbitOrbs.forEach((orb) => {
        orb.userData.baseAngle += 0.014;
        const a = orb.userData.baseAngle;
        orb.position.set(Math.cos(a) * 1.42, Math.sin(a * 1.5 + orb.userData.phase) * 0.26, Math.sin(a) * 0.78);
      });
    }

    // 黒曜スラグの浮遊＆虹予兆カラーシフト
    if (slagGroup.visible) {
      const targetS = 1.0 + slagBounce * 0.35;
      const curS = slagGroup.scale.x;
      slagGroup.scale.setScalar(curS + (targetS - curS) * 0.18);
      slagGroup.rotation.y += 0.009 + slagHits * 0.012;
      slagGroup.rotation.x = Math.sin(t * 2.2) * 0.16;
      slagGroup.position.y = Math.sin(t * 2.6) * 0.07;

      if (slagAuraTier === 4 && slagHits >= 1) {
        const rainbow = new THREE.Color().setHSL((t * 0.45) % 1, 0.9, 0.65);
        crackMat1.color.copy(rainbow);
        crackMat2.color.copy(rainbow);
        slagGlowSprite.material.color.copy(rainbow);
        slagMat.emissive.copy(rainbow);
        accentTarget.copy(rainbow);
      }
    }

    // 3D破片の物理飛散
    for (let i = shards.length - 1; i >= 0; i--) {
      const sh = shards[i];
      sh.mesh.position.add(sh.vel);
      sh.vel.y -= 0.0045;
      sh.mesh.rotation.x += sh.rot.x;
      sh.mesh.rotation.y += sh.rot.y;
      sh.life -= 0.024;
      sh.mesh.scale.setScalar(Math.max(0.001, sh.life));
      if (sh.life <= 0) { scene.remove(sh.mesh); shards.splice(i, 1); }
    }

    // 衝撃リング
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.age += 0.042;
      sr.mesh.scale.setScalar(1 + sr.age * 11.5);
      sr.mesh.material.opacity = Math.max(0, 0.9 * (1 - sr.age));
      if (sr.age >= 1) { scene.remove(sr.mesh); disposeObject3D(sr.mesh); shockRings.splice(i, 1); }
    }

    // 完成3D標本の自転＆極光オーロラシフト
    if (currentSpecimen) {
      popScale += (targetSpecScale - popScale) * 0.13;
      specimenHolder.scale.setScalar(popScale);
      specimenHolder.position.y = Math.sin(t * 1.8) * 0.06;

      if (!dragging) {
        vx *= 0.92; vy *= 0.94;
        ry += vy + 0.0072;
        rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      }
      specimenHolder.rotation.set(rx, ry, 0);

      currentSpecimen.traverse((child) => {
        if (child.userData?.spin) { child.rotation.z += 0.009 * child.userData.spin; child.rotation.y += 0.007 * child.userData.spin; }
        if (child.material?.userData?.auroraShift) {
          const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.85, 0.62);
          if (child.material.emissive) child.material.emissive.copy(hCol);
          else child.material.color.copy(hCol);
        }
      });
    }

    composer.render();
  }
  animate();

  return { setDrops, showSlag, hitSlag, shatterSlag, showSpecimen, clearSpecimen, setFever, resize };
}

function createDummyStage3D() {
  return { setDrops() {}, showSlag() {}, hitSlag() {}, shatterSlag() {}, showSpecimen() {}, clearSpecimen() {}, setFever() {}, resize() {} };
}

// =========================================================
// 6. 詳細モーダル用 3D ビューア
// =========================================================
let detailEngine = null;

export function mountDetail3D(containerEl, itemId, opts = {}) {
  const { variant = "normal", unknown = false, scale3D = 1.0 } = opts;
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
      camera.position.set(0, 0.18, 4.6);

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(320, 208), 0.52, 0.5, 0.72);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      const p1 = new THREE.PointLight(0xfff4d8, 28, 18); p1.position.set(3, 4, 4);
      const p2 = new THREE.PointLight(0x88c8ff, 20, 18); p2.position.set(-3.5, -1, 2);
      scene.add(p1, p2);

      const holder = new THREE.Group();
      scene.add(holder);

      let dragging = false, lx = 0, ly = 0, rx = 0.18, ry = 0, vx = 0, vy = 0;
      canvas.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); });
      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
        vy = dx * 0.013; vx = dy * 0.013; ry += vy; rx = Math.max(-1.05, Math.min(1.05, rx + vx));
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
        detailEngine.mesh.traverse((c) => {
          if (c.userData?.spin) c.rotation.z += 0.009 * c.userData.spin;
          if (c.material?.userData?.auroraShift) {
            const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.85, 0.62);
            if (c.material.emissive) c.material.emissive.copy(hCol); else c.material.color.copy(hCol);
          }
        });
        composer.render();
      };
      tick();
    }

    if (detailEngine.mesh) { detailEngine.holder.remove(detailEngine.mesh); disposeObject3D(detailEngine.mesh); }
    detailEngine.mesh = buildSpecimenMesh3D(itemId, { variant, unknown });
    detailEngine.mesh.scale.setScalar(Math.min(1.24, Math.max(0.84, scale3D)));
    detailEngine.holder.add(detailEngine.mesh);
    detailEngine.resetRot();
    detailEngine.active = true;

    containerEl.innerHTML = "";
    containerEl.appendChild(detailEngine.canvas);
    const w = containerEl.clientWidth || 320, h = containerEl.clientHeight || 208;
    detailEngine.renderer.setSize(w, h, false);
    detailEngine.composer.setSize(w, h);
    detailEngine.bloom.setSize(w, h);
    detailEngine.camera.aspect = w / h;
    detailEngine.camera.updateProjectionMatrix();
  } catch {
    containerEl.innerHTML = `<img src="${getItemThumbURL(itemId, { variant, unknown })}" alt="" style="width:128px;height:128px;margin:40px auto;display:block;" />`;
  }
}

export function stopDetail3D() {
  if (detailEngine) detailEngine.active = false;
}

// =========================================================
// 7. 変異カラー完全対応 2D ファセットサムネイル（キャッシュ付き）
// =========================================================
const thumbCache = new Map();

export function getItemThumbURL(itemId, opts = {}) {
  const { variant = "normal", unknown = false } = opts;
  const key = `${itemId}|${variant || "normal"}|${unknown ? 1 : 0}`;
  if (thumbCache.has(key)) return thumbCache.get(key);

  const it = D.ITEMS[itemId];
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!it) return "";

  const pal = resolveVariantPalette(it, variant, unknown);
  const cx = size / 2, cy = size / 2;

  if (!unknown) {
    const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 56);
    aura.addColorStop(0, pal.glow + "77");
    aura.addColorStop(0.55, pal.glow + "20");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);
  }

  const drawSparkle = (x, y, r, col = "#ffffff") => {
    if (unknown) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  };

  const makeFillGrad = () => {
    const g = ctx.createLinearGradient(20, 14, 108, 114);
    if (unknown) { g.addColorStop(0, "#303954"); g.addColorStop(1, "#0d111e"); return g; }
    if (variant === "aurora") {
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.28, "#8cf5ff"); g.addColorStop(0.58, "#e0a3ff"); g.addColorStop(1, "#ffe896");
      return g;
    }
    if (variant === "eclipse") {
      g.addColorStop(0, "#38243a"); g.addColorStop(0.35, "#0d0914"); g.addColorStop(1, "#5c081e");
      return g;
    }
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.24, pal.c1); g.addColorStop(1, pal.c2);
    return g;
  };

  const drawCutFacet = (outerPts, innerPts) => {
    ctx.beginPath();
    outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = makeFillGrad();
    ctx.fill();

    for (let i = 0; i < outerPts.length; i++) {
      const ni = (i + 1) % outerPts.length;
      ctx.beginPath();
      ctx.moveTo(outerPts[i][0], outerPts[i][1]); ctx.lineTo(outerPts[ni][0], outerPts[ni][1]);
      ctx.lineTo(innerPts[ni][0], innerPts[ni][1]); ctx.lineTo(innerPts[i][0], innerPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = unknown ? "rgba(255,255,255,0.03)" : (i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.26)");
      ctx.fill();
    }

    ctx.beginPath();
    innerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = unknown ? "rgba(255,255,255,0.04)" : (variant === "eclipse" ? "rgba(255,51,92,0.28)" : "rgba(255,255,255,0.28)");
    ctx.fill();

    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "gilded" ? "#ffe48a" : variant === "eclipse" ? "#ff5c7c" : "rgba(255,248,230,0.62)");
    ctx.lineWidth = variant === "gilded" || variant === "eclipse" ? 1.8 : 1.1;
    ctx.stroke();
  };

  const drawMainShape = () => {
    const s = it.shape;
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
      const spire = (ox, oy, w, h, rot) => {
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot);
        drawCutFacet([[0, -h], [w, -h * 0.58], [w * 0.85, 0], [-w * 0.85, 0], [-w, -h * 0.58]], [[0, -h * 0.78], [w * 0.42, -h * 0.52], [w * 0.35, -h * 0.12], [-w * 0.35, -h * 0.12], [-w * 0.42, -h * 0.52]]);
        ctx.restore();
      };
      spire(cx - 18, cy + 40, 14, 58, -0.35); spire(cx + 20, cy + 40, 13, 52, 0.38); spire(cx, cy + 44, 19, 86, 0.02);
      drawSparkle(cx + 2, cy - 26, 9);
    } else if (s === "prism" || s === "amber") {
      drawCutFacet([[34, 18], [94, 18], [108, 34], [108, 94], [94, 110], [34, 110], [20, 94], [20, 34]], [[46, 36], [82, 36], [88, 44], [88, 84], [82, 92], [46, 92], [40, 84], [40, 44]]);
      drawSparkle(cx - 14, cy - 18, 10);
    } else if (s === "ingot") {
      drawCutFacet([[24, 46], [104, 46], [112, 86], [16, 86]], [[36, 56], [92, 56], [96, 76], [32, 76]]);
      drawSparkle(cx, cy - 8, 10);
    } else if (s === "bottle") {
      ctx.beginPath();
      ctx.moveTo(cx - 10, 34); ctx.bezierCurveTo(cx - 46, 56, cx - 42, 108, cx, 110);
      ctx.bezierCurveTo(cx + 42, 108, cx + 46, 56, cx + 10, 34); ctx.closePath();
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "eclipse" ? "#ff5c7c" : "rgba(255,248,230,0.62)");
      ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = unknown ? "#2c344a" : "#e8c772";
      ctx.beginPath(); ctx.moveTo(cx, 12); ctx.lineTo(cx + 10, 24); ctx.lineTo(cx, 34); ctx.lineTo(cx - 10, 24); ctx.closePath(); ctx.fill();
      drawSparkle(cx - 10, cy + 2, 8);
    } else {
      // orb / cosmos / egg
      ctx.beginPath();
      if (s === "egg") ctx.ellipse(cx, cy + 2, 32, 44, 0, 0, Math.PI * 2);
      else ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "eclipse" ? "#ff5c7c" : "rgba(247,230,178,0.72)");
      ctx.lineWidth = 1.5; ctx.stroke();
      if ((s === "cosmos" || s === "egg") && !unknown) {
        ctx.strokeStyle = variant === "eclipse" ? "#ff5c7c" : "rgba(247, 230, 178, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(cx, cy, 52, 15, -0.38, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy, 46, 12, 0.42, 0, Math.PI * 2); ctx.stroke();
        drawSparkle(cx, cy, s === "egg" ? 13 : 9);
      } else {
        drawSparkle(cx - 12, cy - 14, 9);
      }
    }
  };

  ctx.save();
  if (!unknown && variant === "twin") {
    ctx.save(); ctx.translate(16, -8); ctx.scale(0.68, 0.68); ctx.globalAlpha = 0.72; drawMainShape(); ctx.restore();
    ctx.save(); ctx.translate(-8, 6); ctx.scale(0.88, 0.88); drawMainShape(); ctx.restore();
  } else {
    drawMainShape();
  }

  // 変異の周囲リング装飾
  if (!unknown && variant && variant !== "normal") {
    ctx.strokeStyle = variant === "aurora" ? "#9ceeff" : variant === "eclipse" ? "#ff5c7c" : variant === "nebula" ? "#dca8ff" : "#fae4a6";
    ctx.lineWidth = 1.6;
    ctx.setLineDash(variant === "aurora" ? [] : [6, 4]);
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
