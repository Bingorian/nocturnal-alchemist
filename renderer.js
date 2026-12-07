/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v7.1
   High-Jewelry WebGL Engine:
     - Rich Saturated Gem Shading (No Washed-Out Transmission Artifacts)
     - True Volumetric-Look Mini Galaxy (Nebula Clouds + 450 Stars + Planets)
     - Background Atelier Display Shelf (Live 3D Specimens Behind the Forge)
     - Dedicated 2D Illustrations for All 6 Raw Essences
     - Triple Resonance Timing Visuals + Optional Free .glb Auto-Loader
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
// 2. プロシージャルテクスチャ（発光星粒・星雲ガス・黄金星図）
// =========================================================
let sharedGlowTex = null;
function getGlowTexture() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,252,240,0.92)");
  g.addColorStop(0.45, "rgba(255,230,180,0.28)");
  g.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  sharedGlowTex = new THREE.CanvasTexture(c);
  return sharedGlowTex;
}

let sharedNebulaTex = null;
function getNebulaTexture() {
  if (sharedNebulaTex) return sharedNebulaTex;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  const cx = 128, cy = 128;
  // 渦巻く星雲ガス雲を多層グラデーションで生成
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 16 + (i % 5) * 14;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist * 0.68;
    const r = 42 + (i % 3) * 22;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = i % 3 === 0 ? "135, 92, 255" : i % 3 === 1 ? "64, 178, 255" : "255, 118, 188";
    g.addColorStop(0, `rgba(${col}, 0.24)`);
    g.addColorStop(0.55, `rgba(${col}, 0.08)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  sharedNebulaTex = new THREE.CanvasTexture(c);
  return sharedNebulaTex;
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
// 4. 濃厚発色マテリアル＆3D標本ビルダー
// =========================================================
function resolveVariantPalette(item, variant, unknown) {
  if (unknown) return { c1: "#1c2338", c2: "#0a0d18", glow: "#182035", edge: 0x3b455e };
  if (variant === "eclipse") return { c1: "#120c1a", c2: "#6b0622", glow: "#ff2e58", edge: 0xff5c7c };
  if (variant === "aurora") return { c1: "#7ceeff", c2: "#7d4dff", glow: "#8cf5ff", edge: 0xffffff };
  if (variant === "gilded") return { c1: item.c1, c2: "#8a5a06", glow: "#fae4a6", edge: 0xffe48a };
  if (variant === "nebula") return { c1: item.c1, c2: "#3b1078", glow: "#dca8ff", edge: 0xe3b8ff };
  return { c1: item.c1, c2: item.c2, glow: item.glow || item.c1, edge: 0xfff5db };
}

function makeJewelryMaterial(item, opts = {}) {
  const { unknown = false, variant = "normal", mode = "gem", smooth = false } = opts;
  const pal = resolveVariantPalette(item, variant, unknown);
  const c1 = new THREE.Color(pal.c1);
  const c2 = new THREE.Color(pal.c2);

  if (unknown) {
    return new THREE.MeshStandardMaterial({ color: 0x1c2236, roughness: 0.48, metalness: 0.35, flatShading: !smooth });
  }

  // 漆黒エクリプス：漆黒鏡面＋深紅内部脈動
  if (variant === "eclipse") {
    return new THREE.MeshPhysicalMaterial({
      color: 0x0b0712,
      emissive: 0x8f0b2e,
      emissiveIntensity: 0.85,
      metalness: 0.72,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.9,
      iridescenceIOR: 2.1,
      flatShading: !smooth,
    });
  }

  // 極光プリズム：虹色シフト付き結晶
  if (variant === "aurora") {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x9cf4ff,
      emissive: 0x6a5aff,
      emissiveIntensity: 0.72,
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 1.0,
      iridescenceIOR: 2.3,
      transparent: true,
      opacity: 0.9,
      flatShading: !smooth,
    });
    mat.userData.auroraShift = true;
    return mat;
  }

  // 金属（太陽の純金結晶など）
  if (mode === "metal") {
    return new THREE.MeshPhysicalMaterial({
      color: variant === "gilded" ? new THREE.Color(0xffe680) : c1,
      emissive: c2,
      emissiveIntensity: 0.42,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.35,
      flatShading: !smooth,
    });
  }

  // 外殻クリアガラス（transmissionを使わず内部の星雲・液体を完全透過表示！）
  if (mode === "glassShell") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xd8eeff).lerp(c1, 0.35),
      emissive: c2,
      emissiveIntensity: 0.22,
      metalness: 0.08,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 0.65,
      iridescenceIOR: 1.6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.FrontSide,
      flatShading: !smooth,
    });
  }

  // 濃厚発色宝石（色抜けゼロ・宝石固有の深い色とシャープな反射）
  return new THREE.MeshPhysicalMaterial({
    color: c1,
    emissive: c1.clone().lerp(c2, 0.45),
    emissiveIntensity: 0.56,
    metalness: variant === "gilded" ? 0.34 : 0.18,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    iridescence: 0.62,
    iridescenceIOR: 1.9,
    transparent: true,
    opacity: 0.92,
    flatShading: !smooth,
  });
}

function addFacetEdges(parent, geometry, colorHex, opacity = 0.34) {
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 14),
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  parent.add(line);
}

function addSparkles(parent, colorHex, count = 26, radius = 0.62) {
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
    color: colorHex, map: getGlowTexture(), size: 0.14, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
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

function applyVariantDecor(group, goldMat, variant, unknown, lite = false) {
  if (unknown || !variant || variant === "normal") return;
  if (variant === "twin" && !lite) {
    const twin = group.clone();
    twin.scale.setScalar(0.58);
    twin.position.set(0.58, -0.2, 0.16);
    twin.rotation.z = -0.38;
    group.add(twin);
  }
  if (variant === "gilded") {
    const vein = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.022, 10, 64), goldMat);
    vein.rotation.set(Math.PI / 2.2, 0.25, 0);
    vein.userData.spin = 0.85;
    group.add(vein);
    if (!lite) addSparkles(group, 0xffe699, 32, 0.95);
  }
  if (variant === "nebula") {
    if (!lite) addSparkles(group, 0xdca8ff, 62, 1.18);
    addCoreSprite(group, 0x9b5cff, 1.8, 0.45);
  }
  if (variant === "eclipse") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.024, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0xff3b62, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
    );
    ring.rotation.set(0.55, 0.2, 0);
    ring.userData.spin = -1.0;
    group.add(ring);
    if (!lite) addSparkles(group, 0xff5c7c, 38, 1.05);
  }
  if (variant === "aurora") {
    [1.3, 1.46].forEach((rad, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x8ef5ff : 0xe5a8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
      mat.userData.auroraShift = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.018, 10, 64), mat);
      ring.rotation.set(0.75 * (i === 0 ? 1 : -1), 0.35, i * 0.6);
      ring.userData.spin = i === 0 ? 0.95 : -0.75;
      group.add(ring);
    });
    if (!lite) addSparkles(group, 0xffffff, 64, 1.2);
  }
}

// 宇宙球内部ビルダー（暗黒背景核＋星雲ガス＋450多色星粒＋公転惑星）
function addMiniUniverseInterior(group, pal, variant, starCount = 450) {
  // 1. 深い夜空の奥行きを作る暗黒コスモス核（背面描画）
  const voidCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 32, 32),
    new THREE.MeshBasicMaterial({
      color: variant === "eclipse" ? 0x16030b : 0x05081d,
      side: THREE.BackSide,
    })
  );
  group.add(voidCore);

  // 2. 渦巻く星雲ガス雲（3枚の角度違いガス層）
  for (let i = 0; i < 3; i++) {
    const nebMat = new THREE.MeshBasicMaterial({
      map: getNebulaTexture(),
      color: i === 0 ? new THREE.Color(pal.glow) : i === 1 ? new THREE.Color(0xc58aff) : new THREE.Color(0x52c8ff),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const nebPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), nebMat);
    nebPlane.rotation.set(Math.PI / 2 + (i - 1) * 0.28, i * 0.8, i * 0.45);
    nebPlane.userData.spin = 0.45 * (i % 2 === 0 ? 1 : -1);
    group.add(nebPlane);
  }

  // 3. 3本腕の対数螺旋銀河（450星粒・多色）
  const pos = new Float32Array(starCount * 3);
  const cols = new Float32Array(starCount * 3);
  const colCenter = new THREE.Color(0xfff6d6);
  const colMid = new THREE.Color(pal.glow);
  const colEdge = new THREE.Color(variant === "eclipse" ? 0xff3b62 : 0xb878ff);

  for (let i = 0; i < starCount; i++) {
    const arm = (i % 3) * ((Math.PI * 2) / 3);
    const r = Math.pow(Math.random(), 0.76) * 0.74;
    const a = arm + r * 5.6 + (Math.random() - 0.5) * 0.58;
    const scatterY = (Math.random() - 0.5) * (0.28 * (1 - r * 0.65));
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = scatterY;
    pos[i * 3 + 2] = Math.sin(a) * r;

    const tNorm = r / 0.74;
    const c = tNorm < 0.45
      ? colCenter.clone().lerp(colMid, tNorm / 0.45)
      : colMid.clone().lerp(colEdge, (tNorm - 0.45) / 0.55);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const galaxy = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: 0.11,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  galaxy.rotation.z = 0.3;
  galaxy.userData.spin = 0.72;
  group.add(galaxy);

  // 4. 球内を周回する極小惑星3つ（環付き土星風含む）
  const orbitRoot = new THREE.Group();
  orbitRoot.rotation.z = 0.3;
  orbitRoot.userData.spin = 1.05;
  [
    { r: 0.36, sz: 0.055, col: 0xffcc70, ang: 0.4, hasRing: false },
    { r: 0.54, sz: 0.072, col: 0x6ed8ff, ang: 2.5, hasRing: true },
    { r: 0.66, sz: 0.048, col: 0xff7eb3, ang: 4.8, hasRing: false },
  ].forEach((pl) => {
    const pm = new THREE.Mesh(
      new THREE.SphereGeometry(pl.sz, 14, 14),
      new THREE.MeshBasicMaterial({ color: pl.col })
    );
    pm.position.set(Math.cos(pl.ang) * pl.r, 0.03 * Math.sin(pl.ang), Math.sin(pl.ang) * pl.r);
    if (pl.hasRing) {
      const pr = new THREE.Mesh(
        new THREE.RingGeometry(pl.sz * 1.4, pl.sz * 2.1, 24),
        new THREE.MeshBasicMaterial({ color: 0xfae4a6, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      pr.rotation.x = Math.PI / 2.4;
      pm.add(pr);
    }
    orbitRoot.add(pm);
  });
  group.add(orbitRoot);

  // 中心恒星の輝き
  addCoreSprite(group, 0xfff4cc, 0.95, 0.88);
}

function buildSpecimenMesh3D(itemId, opts = {}) {
  const { variant = "normal", unknown = false, lite = false } = opts;
  const item = D.ITEMS[itemId];
  const group = new THREE.Group();
  if (!item) return group;

  const pal = resolveVariantPalette(item, variant, unknown);
  const glowCol = new THREE.Color(pal.glow);
  const c1 = new THREE.Color(pal.c1);
  const c2 = new THREE.Color(pal.c2);

  const goldMat = new THREE.MeshStandardMaterial({
    color: unknown ? 0x384056 : (variant === "eclipse" ? 0xff4d6d : 0xebc96e),
    metalness: 0.94, roughness: 0.18,
    emissive: unknown ? 0x000000 : (variant === "eclipse" ? 0x52081a : 0x453008),
    emissiveIntensity: 0.45,
  });

  // 外部GLBがあれば優先使用
  const glbSlot = shapeToGlbSlot(item.shape);
  if (glbSlot && glbTemplates[glbSlot]) {
    const cloned = glbTemplates[glbSlot].clone(true);
    const matMode = glbSlot === "metal" ? "metal" : (glbSlot === "bottle" ? "glassShell" : "gem");
    const customMat = makeJewelryMaterial(item, { unknown, variant, mode: matMode, smooth: glbSlot === "bottle" || glbSlot === "cosmos" });
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.isSharedGeo = true;
        const ln = (obj.name || "").toLowerCase();
        obj.material = (ln.includes("gold") || ln.includes("cap") || ln.includes("ring")) ? goldMat.clone() : customMat.clone();
      }
    });
    group.add(cloned);
    if (!unknown && !lite) { addCoreSprite(group, glowCol, 1.5, 0.5); addSparkles(group, glowCol, 28, 0.72); }
    applyVariantDecor(group, goldMat, variant, unknown, lite);
    return group;
  }

  const edgeOp = variant === "gilded" || variant === "eclipse" ? 0.62 : 0.34;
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
    group.add(new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x161926, roughness: 0.86, metalness: 0.14, flatShading: true })));

    [
      { r: 0.26, h: 1.08, t: 0.44, pos: [0, -0.45, 0],        rot: [0.06, 0.2, -0.05] },
      { r: 0.21, h: 0.88, t: 0.35, pos: [0.34, -0.48, 0.16],  rot: [0.22, 0.5, -0.44] },
      { r: 0.19, h: 0.80, t: 0.32, pos: [-0.32, -0.50, 0.14], rot: [0.18, -0.4, 0.48] },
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
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.5, 0.52);
      if (!lite) addSparkles(group, pal.edge, 24, 0.68);
    }
  } else if (s === "stone") {
    const gemGeo = createBrilliantCutGeometry(1.08, 0.38, 0.94);
    const gem = new THREE.Mesh(gemGeo, makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    gem.position.y = 0.16; gem.rotation.x = 0.28;
    if (!unknown) addFacetEdges(gem, gemGeo, pal.edge, edgeOp + 0.1);
    group.add(gem);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.018, 12, 84), goldMat);
    r1.rotation.set(Math.PI / 2.2, 0.15, 0); r1.userData.spin = 0.55;
    group.add(r1);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.9, 0.68);
      if (!lite) addSparkles(group, pal.edge, 36, 0.76);
    }
  } else if (s === "prism" || s === "amber") {
    const geo = createEmeraldCutGeometry(0.86, 1.24, 0.68);
    const mesh = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    mesh.rotation.set(0.22, 0.35, 0.08);
    if (!unknown) {
      addFacetEdges(mesh, geo, pal.edge, edgeOp);
      addCoreSprite(group, glowCol, 1.55, 0.52);
      if (!lite) addSparkles(group, glowCol, 26, 0.58);
    }
    group.add(mesh);
  } else if (s === "ingot") {
    const geo = createEmeraldCutGeometry(1.38, 0.58, 0.78);
    const bar = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, variant, mode: "metal" }));
    bar.rotation.set(0.28, 0.4, 0);
    if (!unknown) {
      addFacetEdges(bar, geo, pal.edge, edgeOp);
      addCoreSprite(group, glowCol, 1.5, 0.48);
    }
    group.add(bar);
  } else if (s === "bottle") {
    // 濃厚発色の深紅香水液体を内側にしっかり描画＋外側にカットクリスタルガラス
    const liqGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0.001, -0.84), new THREE.Vector2(0.64, -0.78), new THREE.Vector2(0.74, -0.35), new THREE.Vector2(0.66, 0.08), new THREE.Vector2(0.001, 0.08)], 24
    );
    group.add(new THREE.Mesh(
      liqGeo,
      new THREE.MeshPhysicalMaterial({
        color: c1,
        emissive: c1.clone().lerp(c2, 0.35),
        emissiveIntensity: unknown ? 0.06 : 0.78,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 0.8,
      })
    ));

    const profile = [
      new THREE.Vector2(0.001, -0.92), new THREE.Vector2(0.68, -0.88), new THREE.Vector2(0.84, -0.45),
      new THREE.Vector2(0.76, 0.16), new THREE.Vector2(0.44, 0.44), new THREE.Vector2(0.20, 0.62), new THREE.Vector2(0.20, 0.88), new THREE.Vector2(0.28, 0.93),
    ];
    const glassGeo = new THREE.LatheGeometry(profile, 12);
    const vessel = new THREE.Mesh(glassGeo, makeJewelryMaterial(item, { unknown, variant, mode: "glassShell" }));
    if (!unknown) addFacetEdges(vessel, glassGeo, pal.edge, edgeOp * 0.75);
    group.add(vessel);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 12, 32), goldMat);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.72;
    const stopper = new THREE.Mesh(createBrilliantCutGeometry(0.27, 0.12, 0.22), makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    stopper.position.y = 1.06;
    group.add(collar, stopper);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.35, 0.45);
      if (!lite) addSparkles(group, pal.edge, 20, 0.48);
    }
  } else if (s === "orb") {
    // 深海真珠のオーブ：濃厚パール核＋虹彩クリア殻
    const innerPearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 36, 36),
      new THREE.MeshPhysicalMaterial({
        color: c1,
        emissive: c2,
        emissiveIntensity: unknown ? 0.08 : 0.68,
        roughness: 0.12,
        metalness: 0.22,
        clearcoat: 1.0,
        iridescence: 0.95,
        iridescenceIOR: 1.7,
      })
    );
    const outerShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.89, 36, 36),
      makeJewelryMaterial(item, { unknown, variant, mode: "glassShell", smooth: true })
    );
    group.add(innerPearl, outerShell);
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.65, 0.62);
      if (!lite) addSparkles(group, pal.edge, 28, 0.68);
    }
  } else if (s === "cosmos") {
    if (!unknown) {
      addMiniUniverseInterior(group, pal, variant, lite ? 140 : 450);
    }
    const glassOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 42, 42),
      makeJewelryMaterial(item, { unknown, variant, mode: "glassShell", smooth: true })
    );
    group.add(glassOrb);

    [
      { r: 1.08, t: 0.022, rot: [0.45, 0.2, 0.3], sp: 0.5 },
      { r: 1.24, t: 0.016, rot: [-0.62, 0.35, 0], sp: -0.38 },
      { r: 1.38, t: 0.012, rot: [1.1, -0.4, 0.5], sp: 0.25 },
    ].forEach((rc) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rc.r, rc.t, 12, 84), goldMat);
      ring.rotation.set(...rc.rot); ring.userData.spin = rc.sp;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), goldMat);
      sat.position.set(rc.r, 0, 0); ring.add(sat);
      group.add(ring);
    });
  } else if (s === "egg") {
    if (!unknown) {
      addMiniUniverseInterior(group, pal, variant, lite ? 140 : 320);
    }
    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 42, 42),
      makeJewelryMaterial(item, { unknown, variant, mode: "glassShell", smooth: true })
    );
    eggShell.scale.set(0.86, 1.18, 0.86);
    group.add(eggShell);

    // 中心で恒星として燃える真紅の賢者の石
    const core = new THREE.Mesh(
      createBrilliantCutGeometry(0.42, 0.16, 0.38),
      new THREE.MeshPhysicalMaterial({
        color: 0xff244c,
        emissive: 0xff1a40,
        emissiveIntensity: 1.35,
        roughness: 0.06,
        clearcoat: 1.0,
        flatShading: true,
      })
    );
    core.userData.spin = 1.4;
    group.add(core);

    [1.14, 1.30, 1.46].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.02, 12, 84), goldMat);
      ring.rotation.set(0.55 * (i + 1), 0.38 * i, -0.42 * i);
      ring.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.45 + i * 0.2);
      group.add(ring);
    });
    if (!unknown) {
      addCoreSprite(group, glowCol, 1.9, 0.65);
      if (!lite) addSparkles(group, pal.edge, 44, 0.85);
    }
  }

  applyVariantDecor(group, goldMat, variant, unknown, lite);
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
// 5. メイン 3D 工房ステージ（奥棚展示＋錬成陣＋三重共鳴）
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
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const bgNormal = new THREE.Color(0x05070e);
  const bgFever = new THREE.Color(0x13040a);
  scene.background = bgNormal.clone();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 100);
  camera.position.set(0, 0.35, 6.2);
  camera.lookAt(0, 0.08, 0);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(340, 328), 0.52, 0.55, 0.68);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // 工房ライティング
  const keyLight = new THREE.PointLight(0xfff4d8, 28, 24);
  keyLight.position.set(3.4, 4.4, 4.4);
  const rimLight = new THREE.PointLight(0x88c8ff, 22, 22);
  rimLight.position.set(-4.2, 1.8, -2.2);
  const accentLight = new THREE.PointLight(0xd6b669, 16, 18);
  accentLight.position.set(0, -2.2, 2.5);
  const shelfLight = new THREE.PointLight(0xfae2a6, 14, 12);
  shelfLight.position.set(0, 2.8, -2.2);
  scene.add(keyLight, rimLight, accentLight, shelfLight);

  // --- 工房の奥のアンティーク標本棚（3枠） ---
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(0, 0.92, -3.2);
  scene.add(shelfGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x15131f, roughness: 0.72, metalness: 0.25 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a554, roughness: 0.28, metalness: 0.9 });
  const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.11, 1.15), woodMat);
  shelfBoard.position.y = -0.58;
  const shelfTrim = new THREE.Mesh(new THREE.BoxGeometry(5.84, 0.032, 0.05), brassMat);
  shelfTrim.position.set(0, -0.53, 0.58);
  shelfGroup.add(shelfBoard, shelfTrim);

  const shelfXs = [-1.72, 0, 1.72];
  const shelfMounts = shelfXs.map((sx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.07, 24), brassMat);
    ped.position.set(sx, -0.49, 0);
    shelfGroup.add(ped);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getGlowTexture(), color: 0xfae4a6, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    halo.position.set(sx, 0.15, -0.15);
    halo.scale.set(1.5, 1.5, 1);
    shelfGroup.add(halo);

    const mount = new THREE.Group();
    mount.position.set(sx, 0.05, 0);
    shelfGroup.add(mount);
    return { mount, halo, mesh: null };
  });

  // 手前・錬成陣の黄金星図
  const sigilMat = new THREE.MeshBasicMaterial({
    map: getAstrolabeSigilTexture(), color: 0xe8c772, transparent: true, opacity: 0.36,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const sigilPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), sigilMat);
  sigilPlane.position.set(0, -0.22, -0.4);
  scene.add(sigilPlane);

  // 選択中の3原液オーブ群
  const orbitGroup = new THREE.Group();
  orbitGroup.position.set(0, -0.22, 0.2);
  scene.add(orbitGroup);
  let orbitOrbs = [];

  // タイミング目押し中の中心発光コア
  const timingCore = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: 0xfae4a6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  timingCore.position.set(0, -0.12, 0.25);
  timingCore.scale.set(1.2, 1.2, 1);
  scene.add(timingCore);

  // 衝撃リングプール
  const shockRings = [];
  function spawnShockRing(colorHex = 0xfae4a6) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 64),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.set(0, -0.12, 0.35);
    scene.add(mesh);
    shockRings.push({ mesh, age: 0 });
  }

  // 完成3D標本ホルダー
  const specimenHolder = new THREE.Group();
  scene.add(specimenHolder);
  let currentSpecimen = null;
  let targetSpecScale = 1.05;
  let popScale = 0.1;

  // アニメーション状態
  let mode = "idle"; // idle | timing | ready
  let timingStep = 0;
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
    const w = parent.clientWidth || 340, h = parent.clientHeight || 328;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvasEl.parentElement);

  // 奥棚に飾る3D標本を更新
  function setShelfSpecimens(specimens) {
    const list = specimens || [];
    for (let i = 0; i < 3; i++) {
      const slot = shelfMounts[i];
      if (slot.mesh) {
        slot.mount.remove(slot.mesh);
        disposeObject3D(slot.mesh);
        slot.mesh = null;
      }
      const sp = list[i];
      if (sp && D.ITEMS[sp.itemId]) {
        const m = buildSpecimenMesh3D(sp.itemId, { variant: sp.variant || "normal", lite: true });
        m.scale.setScalar(0.42 * Math.min(1.18, sp.scale3D || 1.0));
        slot.mount.add(m);
        slot.mesh = m;
        const pal = resolveVariantPalette(D.ITEMS[sp.itemId], sp.variant || "normal", false);
        slot.halo.material.color.set(pal.glow);
        slot.halo.material.opacity = 0.36;
      } else {
        slot.halo.material.opacity = 0.08;
      }
    }
  }

  function setDrops(dropEssIds) {
    orbitOrbs.forEach((o) => { orbitGroup.remove(o); disposeObject3D(o); });
    orbitOrbs = [];
    const valid = (dropEssIds || []).filter((id) => D.ESSENCE_MAP[id]);
    valid.forEach((id, i) => {
      const ess = D.ESSENCE_MAP[id];
      const g = new THREE.Group();
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: getGlowTexture(), color: new THREE.Color(ess.c1), transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      spr.scale.set(0.84, 0.84, 1);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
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

  function setTimingMode(active, stepIdx = 0) {
    mode = active ? "timing" : (currentSpecimen ? "ready" : "idle");
    timingStep = stepIdx;
    if (active) {
      orbitGroup.visible = true;
      const stepCols = [0x6ed8ff, 0xdca8ff, 0xfae4a6];
      accentTarget.set(stepCols[Math.min(2, stepIdx)]);
    }
  }

  function pulseTimingHit(grade, stepIdx) {
    timingStep = stepIdx + 1;
    const colMap = { perfect: 0xfae4a6, great: 0x7dd8ff, good: 0x75e8b8, miss: 0xff5c7c };
    const hex = colMap[grade] || 0xfae4a6;
    accentTarget.set(hex);
    spawnShockRing(hex);
    bloomBoost = grade === "perfect" ? 1.35 : grade === "great" ? 0.8 : 0.4;
    camShake = grade === "perfect" ? 0.14 : 0.07;
  }

  function showSpecimen(itemId, opts = {}) {
    const { variant = "normal", scale3D = 1.0 } = opts;
    clearSpecimen();
    mode = "ready";
    orbitGroup.visible = false;

    currentSpecimen = buildSpecimenMesh3D(itemId, { variant });
    specimenHolder.add(currentSpecimen);
    targetSpecScale = 1.08 * scale3D;
    popScale = 0.06;
    rx = 0.16; ry = 0.2; vx = 0; vy = 0.06;

    const it = D.ITEMS[itemId];
    const pal = resolveVariantPalette(it, variant, false);
    accentTarget.set(pal.glow);
    spawnShockRing(parseInt(pal.glow.slice(1), 16) || 0xfae4a6);
    bloomBoost = 1.35;
  }

  function clearSpecimen() {
    if (currentSpecimen) {
      specimenHolder.remove(currentSpecimen);
      disposeObject3D(currentSpecimen);
      currentSpecimen = null;
    }
    mode = "idle";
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

    bloomBoost *= 0.88;
    camShake *= 0.84;
    bloomPass.strength = 0.50 + bloomBoost + (mode === "timing" ? timingStep * 0.14 : 0);

    // 工房奥棚の演出（待機中はしっかり見え、完成標本閲覧時は少し後ろへ引いて主役を立てる）
    const targetShelfY = mode === "idle" ? 0.92 : 1.18;
    const targetShelfZ = mode === "idle" ? -3.15 : -4.4;
    shelfGroup.position.y += (targetShelfY - shelfGroup.position.y) * 0.08;
    shelfGroup.position.z += (targetShelfZ - shelfGroup.position.z) * 0.08;
    shelfLight.intensity += ((mode === "idle" ? 16 : 7) - shelfLight.intensity) * 0.08;

    shelfMounts.forEach((slot, idx) => {
      if (slot.mesh) {
        slot.mesh.rotation.y += 0.008 + idx * 0.0015;
        slot.mesh.position.y = Math.sin(t * 1.6 + idx * 1.8) * 0.04;
      }
    });

    // 星図回転
    sigilPlane.rotation.z -= mode === "timing" ? 0.012 + timingStep * 0.009 : 0.0018;
    sigilMat.color.lerp(mode === "timing" ? accentTarget : (feverMode ? new THREE.Color(0xff7898) : new THREE.Color(0xe8c772)), 0.07);
    sigilMat.opacity = mode === "timing" ? 0.62 : (mode === "ready" ? 0.22 : 0.34);

    // カメラワーク
    const targetZ = mode === "timing" ? 5.2 - timingStep * 0.25 : (mode === "ready" ? 4.85 : 6.15);
    const targetY = mode === "idle" ? 0.34 : 0.16;
    camera.position.z += (targetZ - camera.position.z) * 0.08;
    camera.position.y += (targetY - camera.position.y) * 0.08;
    camera.position.x = (Math.random() - 0.5) * camShake;
    camera.lookAt(0, mode === "idle" ? 0.1 : 0, 0);

    // 原液オーブ公転（タイミング中は高速収束）
    if (orbitGroup.visible) {
      const rOrb = mode === "timing" ? Math.max(0.42, 1.38 - timingStep * 0.32) : 1.32;
      const spd = mode === "timing" ? 0.045 + timingStep * 0.025 : 0.014;
      orbitOrbs.forEach((orb) => {
        orb.userData.baseAngle += spd;
        const a = orb.userData.baseAngle;
        orb.position.set(Math.cos(a) * rOrb, Math.sin(a * 1.5 + orb.userData.phase) * 0.24, Math.sin(a) * rOrb * 0.58);
      });
    }

    // タイミング中心発光核
    const coreOp = mode === "timing" ? 0.55 + timingStep * 0.15 : 0;
    timingCore.material.opacity += (coreOp - timingCore.material.opacity) * 0.12;
    timingCore.material.color.lerp(accentTarget, 0.1);
    const cScale = 1.0 + timingStep * 0.45 + Math.sin(t * 8) * 0.08;
    timingCore.scale.set(cScale, cScale, 1);

    // 衝撃リング
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.age += 0.042;
      sr.mesh.scale.setScalar(1 + sr.age * 11.5);
      sr.mesh.material.opacity = Math.max(0, 0.9 * (1 - sr.age));
      if (sr.age >= 1) { scene.remove(sr.mesh); disposeObject3D(sr.mesh); shockRings.splice(i, 1); }
    }

    // 完成3D標本自転＆極光シフト
    if (currentSpecimen) {
      popScale += (targetSpecScale - popScale) * 0.13;
      specimenHolder.scale.setScalar(popScale);
      specimenHolder.position.y = Math.sin(t * 1.8) * 0.06;

      if (!dragging) {
        vx *= 0.92; vy *= 0.94;
        ry += vy + 0.0075;
        rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      }
      specimenHolder.rotation.set(rx, ry, 0);

      currentSpecimen.traverse((child) => {
        if (child.userData?.spin) { child.rotation.z += 0.009 * child.userData.spin; child.rotation.y += 0.007 * child.userData.spin; }
        if (child.material?.userData?.auroraShift) {
          const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.88, 0.62);
          if (child.material.emissive) child.material.emissive.copy(hCol); else child.material.color.copy(hCol);
        }
      });
    }

    composer.render();
  }
  animate();

  return { setDrops, setShelfSpecimens, setTimingMode, pulseTimingHit, showSpecimen, clearSpecimen, setFever, resize };
}

function createDummyStage3D() {
  return { setDrops() {}, setShelfSpecimens() {}, setTimingMode() {}, pulseTimingHit() {}, showSpecimen() {}, clearSpecimen() {}, setFever() {}, resize() {} };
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
      renderer.toneMappingExposure = 1.16;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x060811);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 50);
      camera.position.set(0, 0.18, 4.6);

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(320, 212), 0.5, 0.5, 0.72);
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
            const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.88, 0.62);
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
    const w = containerEl.clientWidth || 320, h = containerEl.clientHeight || 212;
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
// 7. 原材料6種の専用イラスト生成（キャッシュ付き）
// =========================================================
const essenceIconCache = new Map();

export function getEssenceIconURL(essId) {
  if (essenceIconCache.has(essId)) return essenceIconCache.get(essId);
  const ess = D.ESSENCE_MAP[essId];
  if (!ess) return "";

  const size = 128;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const cx = 64, cy = 64;

  // 背後オーラ
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
  aura.addColorStop(0, ess.c1 + "66");
  aura.addColorStop(0.6, ess.c1 + "18");
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  const g = ctx.createLinearGradient(22, 16, 106, 112);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, ess.c1);
  g.addColorStop(1, ess.c2);

  const spark = (x, y, r) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  };

  ctx.save();
  const shape = ess.iconShape;
  if (shape === "perfume") {
    // 花露：アンティーク薔薇香水瓶＋花弁シルエット
    ctx.beginPath();
    ctx.moveTo(cx - 10, 36);
    ctx.bezierCurveTo(cx - 42, 54, cx - 40, 106, cx, 108);
    ctx.bezierCurveTo(cx + 40, 106, cx + 42, 54, cx + 10, 36);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(255,244,230,0.72)"; ctx.lineWidth = 1.6; ctx.stroke();
    // 金の蓋＆首輪
    ctx.fillStyle = "#ebc96e";
    ctx.fillRect(cx - 12, 30, 24, 7);
    ctx.beginPath(); ctx.arc(cx, 20, 10, 0, Math.PI * 2); ctx.fill();
    // 中の花弁マーク
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.ellipse(cx, 74, 12, 18, -0.3, 0, Math.PI * 2); ctx.fill();
    spark(cx - 12, 62, 8);
  } else if (shape === "hex") {
    // 石英：透明な六角柱ポイント水晶＋脇結晶
    const drawPt = (ox, oy, w, h, rot) => {
      ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -h); ctx.lineTo(w, -h * 0.62); ctx.lineTo(w * 0.85, 0); ctx.lineTo(-w * 0.85, 0); ctx.lineTo(-w, -h * 0.62);
      ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.24)";
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(w, -h * 0.62); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.72)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
    };
    drawPt(cx - 18, 104, 14, 58, -0.28);
    drawPt(cx + 18, 104, 13, 52, 0.3);
    drawPt(cx, 108, 20, 88, 0);
    spark(cx + 2, 26, 9);
  } else if (shape === "resin") {
    // 琥珀：丸みを帯びた太古の黄金樹液塊＋内部の光の核
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.bezierCurveTo(106, 22, 110, 82, 82, 106);
    ctx.bezierCurveTo(54, 118, 20, 96, 22, 56);
    ctx.bezierCurveTo(24, 30, 42, 14, cx, 16);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#ffe596"; ctx.lineWidth = 1.8; ctx.stroke();
    // 内部の閉じ込められた光粒
    ctx.fillStyle = "rgba(255,250,210,0.45)";
    ctx.beginPath(); ctx.ellipse(cx + 4, cy + 4, 16, 22, 0.35, 0, Math.PI * 2); ctx.fill();
    spark(cx - 10, cy - 12, 10);
  } else if (shape === "shell") {
    // 深海：真珠を抱く二枚貝のシルエット
    ctx.beginPath();
    ctx.moveTo(cx, 104);
    ctx.bezierCurveTo(18, 96, 12, 42, 34, 24);
    ctx.quadraticCurveTo(cx, 12, 94, 24);
    ctx.bezierCurveTo(116, 42, 110, 96, cx, 104);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(220,248,255,0.75)"; ctx.lineWidth = 1.5; ctx.stroke();
    // 貝殻の放射筋
    ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.1;
    [-34, -18, 0, 18, 34].forEach((dx) => {
      ctx.beginPath(); ctx.moveTo(cx, 100); ctx.lineTo(cx + dx, 26); ctx.stroke();
    });
    // 中央の真珠
    const pg = ctx.createRadialGradient(cx - 6, cy + 2, 2, cx, cy + 8, 22);
    pg.addColorStop(0, "#ffffff"); pg.addColorStop(0.5, "#d8f8ff"); pg.addColorStop(1, "#5ca8d6");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(cx, cy + 8, 20, 0, Math.PI * 2); ctx.fill();
    spark(cx - 6, cy + 2, 8);
  } else if (shape === "flame") {
    // 業火：炎を纏う深紅の辰砂結晶アンプル
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.bezierCurveTo(96, 42, 106, 86, cx, 112);
    ctx.bezierCurveTo(22, 86, 32, 42, cx, 12);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#ffd08a"; ctx.lineWidth = 1.6; ctx.stroke();
    // 内部の高温コア
    ctx.fillStyle = "rgba(255,236,156,0.55)";
    ctx.beginPath();
    ctx.moveTo(cx, 44); ctx.bezierCurveTo(80, 62, 80, 90, cx, 102); ctx.bezierCurveTo(48, 90, 48, 62, cx, 44);
    ctx.fill();
    spark(cx, 54, 10);
  } else {
    // 星辰：四芒星と軌道輪を纏う隕鉄の星核
    ctx.strokeStyle = "rgba(250,228,166,0.8)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(cx, cy, 48, 16, -0.42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 44 : 16;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4; ctx.stroke();
    spark(cx, cy, 12);
  }
  ctx.restore();

  const url = c.toDataURL("image/png");
  essenceIconCache.set(essId, url);
  return url;
}

export function renderEssenceIconHTML(essId, size = 38) {
  const src = getEssenceIconURL(essId);
  return `<img src="${src}" width="${size}" height="${size}" alt="" />`;
}

// =========================================================
// 8. 変異カラー対応 2D 標本サムネイル（キャッシュ付き）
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
      g.addColorStop(0, "#38243a"); g.addColorStop(0.35, "#0d0914"); g.addColorStop(1, "#6b0622");
      return g;
    }
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.22, pal.c1); g.addColorStop(1, pal.c2);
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
    ctx.fillStyle = unknown ? "rgba(255,255,255,0.04)" : (variant === "eclipse" ? "rgba(255,51,92,0.32)" : "rgba(255,255,255,0.28)");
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
    } else if (s === "cosmos" || s === "egg") {
      // サムネイルでも宇宙っぽく星屑と渦を描く
      ctx.beginPath();
      if (s === "egg") ctx.ellipse(cx, cy + 2, 33, 44, 0, 0, Math.PI * 2);
      else ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      const cg = ctx.createRadialGradient(cx, cy, 3, cx, cy, 42);
      if (unknown) { cg.addColorStop(0, "#242c44"); cg.addColorStop(1, "#0a0d18"); }
      else { cg.addColorStop(0, s === "egg" ? "#ff3b62" : "#b89eff"); cg.addColorStop(0.5, pal.c2); cg.addColorStop(1, "#06091c"); }
      ctx.fillStyle = cg; ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "eclipse" ? "#ff5c7c" : "rgba(247,230,178,0.8)");
      ctx.lineWidth = 1.6; ctx.stroke();
      if (!unknown) {
        // 小さな星粒
        ctx.fillStyle = "#ffffff";
        [[-14, -10, 1.8], [16, -8, 1.5], [-8, 16, 1.4], [12, 14, 1.9], [0, -18, 1.4], [-18, 4, 1.3]].forEach(([dx, dy, r]) => {
          ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = variant === "eclipse" ? "#ff5c7c" : "rgba(247, 230, 178, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(cx, cy, 52, 15, -0.38, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy, 46, 12, 0.42, 0, Math.PI * 2); ctx.stroke();
        drawSparkle(cx, cy, s === "egg" ? 12 : 9);
      }
    } else {
      // orb
      ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : "rgba(247,230,178,0.72)";
      ctx.lineWidth = 1.5; ctx.stroke();
      drawSparkle(cx - 12, cy - 14, 10);
    }
  };

  ctx.save();
  if (!unknown && variant === "twin") {
    ctx.save(); ctx.translate(16, -8); ctx.scale(0.68, 0.68); ctx.globalAlpha = 0.72; drawMainShape(); ctx.restore();
    ctx.save(); ctx.translate(-8, 6); ctx.scale(0.88, 0.88); drawMainShape(); ctx.restore();
  } else {
    drawMainShape();
  }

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
