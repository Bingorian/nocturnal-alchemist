/* =========================================================
   夜の錬金術師 — NOCTURNAL ALCHEMIST v7.2
   Lived-In 3D Alchemy Atelier & Museum-Grade Artifact Engine:
     - Oak Workbench, Engraved Brass Circle, Flickering Candles, Grimoires,
       Apothecary Bottles, Stone Arch Wall & Velvet-Lined Back Display Shelf
     - Bespoke High-Jewelry 3D Models for All 9 Masterpieces (No Neon Outlines)
     - Vertex-Colored Crystal Gradients & Multi-Layer Volumetric Mini Galaxy
     - Optional Free .glb Auto-Loader (./models/*.glb)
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
        const scale = 1.9 / (Math.max(size.x, size.y, size.z) || 1);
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
// 2. プロシージャルテクスチャ（木目・石壁・発光粒・星雲・彫刻魔法陣）
// =========================================================
let sharedGlowTex = null;
function getGlowTexture() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,1)");
  g.addColorStop(0.16, "rgba(255,248,230,0.9)");
  g.addColorStop(0.45, "rgba(255,220,160,0.22)");
  g.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  sharedGlowTex = new THREE.CanvasTexture(c);
  return sharedGlowTex;
}

let sharedWoodTex = null;
function getWoodTexture() {
  if (sharedWoodTex) return sharedWoodTex;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1c1410";
  ctx.fillRect(0, 0, 512, 512);

  // ダークオークの年輪・木目ストローク
  for (let i = 0; i < 220; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(48, 34, 24, 0.38)" : "rgba(10, 7, 5, 0.42)";
    ctx.lineWidth = 1 + Math.random() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  // 板の継ぎ目ライン
  ctx.strokeStyle = "rgba(5, 3, 2, 0.72)";
  ctx.lineWidth = 2.5;
  [128, 256, 384].forEach((py) => {
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(512, py); ctx.stroke();
  });

  sharedWoodTex = new THREE.CanvasTexture(c);
  sharedWoodTex.wrapS = sharedWoodTex.wrapT = THREE.RepeatWrapping;
  sharedWoodTex.repeat.set(2, 1.5);
  return sharedWoodTex;
}

let sharedStoneTex = null;
function getStoneWallTexture() {
  if (sharedStoneTex) return sharedStoneTex;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#10121a";
  ctx.fillRect(0, 0, 512, 512);

  // 石積みの目地と質感ムラ
  const rows = 8, rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4, colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const shade = 15 + ((r * 7 + col * 13) & 7);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.strokeStyle = "rgba(4, 5, 10, 0.85)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
    }
  }
  // 全体の暖色・暗部ビネット
  const vig = ctx.createRadialGradient(256, 230, 40, 256, 256, 310);
  vig.addColorStop(0, "rgba(62, 46, 32, 0.14)");
  vig.addColorStop(1, "rgba(3, 4, 8, 0.72)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 512);

  sharedStoneTex = new THREE.CanvasTexture(c);
  sharedStoneTex.wrapS = sharedStoneTex.wrapT = THREE.RepeatWrapping;
  sharedStoneTex.repeat.set(2, 1.4);
  return sharedStoneTex;
}

let sharedNebulaTex = null;
function getNebulaTexture() {
  if (sharedNebulaTex) return sharedNebulaTex;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  const cx = 128, cy = 128;
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const dist = 14 + (i % 5) * 14;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist * 0.65;
    const r = 40 + (i % 3) * 20;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = i % 3 === 0 ? "135, 92, 255" : i % 3 === 1 ? "64, 178, 255" : "255, 118, 188";
    g.addColorStop(0, `rgba(${col}, 0.28)`);
    g.addColorStop(0.55, `rgba(${col}, 0.08)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  sharedNebulaTex = new THREE.CanvasTexture(c);
  return sharedNebulaTex;
}

let sharedSigilTex = null;
function getEngravedCircleTexture() {
  if (sharedSigilTex) return sharedSigilTex;
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const cx = size / 2, cy = size / 2;

  ctx.strokeStyle = "rgba(218, 186, 112, 0.78)";
  ctx.fillStyle = "rgba(245, 224, 165, 0.9)";

  [468, 450, 386, 372, 240, 140].forEach((r, idx) => {
    ctx.beginPath();
    ctx.lineWidth = idx === 0 || idx === 2 ? 2.6 : 1.2;
    ctx.setLineDash(idx === 1 || idx === 4 ? [5, 9] : []);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    ctx.beginPath();
    ctx.lineWidth = isMajor ? 2.0 : 0.9;
    ctx.moveTo(cx + Math.cos(a) * (isMajor ? 430 : 450), cy + Math.sin(a) * (isMajor ? 430 : 450));
    ctx.lineTo(cx + Math.cos(a) * 468, cy + Math.sin(a) * 468);
    ctx.stroke();
    if (isMajor) {
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 412, cy + Math.sin(a) * 412, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let rot = 0; rot < 2; rot++) {
    ctx.beginPath();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(214, 182, 105, 0.45)";
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (rot * Math.PI) / 6;
      const x = cx + Math.cos(a) * 372, y = cy + Math.sin(a) * 372;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  sharedSigilTex = new THREE.CanvasTexture(c);
  sharedSigilTex.anisotropy = 4;
  return sharedSigilTex;
}

// =========================================================
// 3. 精密ジオメトリ＆頂点グラデーションヘルパー
// =========================================================
function applyVerticalVertexGradient(geo, bottomHex, topHex, power = 0.9) {
  const pos = geo.attributes.position;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(0.001, maxY - minY);
  const cBot = new THREE.Color(bottomHex);
  const cTop = new THREE.Color(topHex);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.pow((pos.getY(i) - minY) / span, power);
    const c = cBot.clone().lerp(cTop, t);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function createBrilliantCutGeometry(radius = 1.0, crownH = 0.34, pavilionH = 0.86) {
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

function createDoubleObeliskGeometry(radius = 0.44, bodyH = 1.05, tipH = 0.58) {
  const verts = [];
  const pushTri = (a, b, c) => verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const topRing = [], botRing = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const w = i % 2 === 0 ? 1.04 : 0.88;
    topRing.push([Math.cos(a) * radius * w, bodyH * 0.5, Math.sin(a) * radius * w]);
    botRing.push([Math.cos(a) * radius * w, -bodyH * 0.5, Math.sin(a) * radius * w]);
  }
  const apexTop = [0, bodyH * 0.5 + tipH, 0];
  const apexBot = [0, -bodyH * 0.5 - tipH * 0.82, 0];
  for (let i = 0; i < 6; i++) {
    const ni = (i + 1) % 6;
    pushTri(botRing[i], topRing[ni], topRing[i]);
    pushTri(botRing[i], botRing[ni], topRing[ni]);
    pushTri(topRing[i], topRing[ni], apexTop);
    pushTri(botRing[ni], botRing[i], apexBot);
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
    const a = (i / 6) * Math.PI * 2, asym = i % 2 === 0 ? 1.0 : 0.91;
    bot.push([Math.cos(a) * radius * 1.08 * asym, 0, Math.sin(a) * radius * 1.08 * asym]);
    top.push([Math.cos(a) * radius * 0.92 * asym, shaftH, Math.sin(a) * radius * 0.92 * asym]);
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
// 4. ハイジュエリー質感＆博物館クオリティ3D造形（全9種完全個別設計）
// =========================================================
function resolveVariantPalette(item, variant, unknown) {
  if (unknown) return { c1: "#1a2033", c2: "#090c16", glow: "#182035", accent: 0x3b455e };
  if (variant === "eclipse") return { c1: "#0f0917", c2: "#6b0622", glow: "#ff2e58", accent: 0xff4d6d };
  if (variant === "aurora") return { c1: "#b2f6ff", c2: "#6c48ff", glow: "#92f4ff", accent: 0xffffff };
  if (variant === "gilded") return { c1: item.c1, c2: "#7d5005", glow: "#fae4a6", accent: 0xf5d67b };
  if (variant === "nebula") return { c1: item.c1, c2: "#350d6e", glow: "#dca8ff", accent: 0xdca8ff };
  return { c1: item.c1, c2: item.c2, glow: item.glow || item.c1, accent: 0xecd082 };
}

function makeJewelryMaterial(item, opts = {}) {
  const { unknown = false, variant = "normal", mode = "gem", smooth = false, vertexColors = false } = opts;
  const pal = resolveVariantPalette(item, variant, unknown);
  const c1 = new THREE.Color(pal.c1);
  const c2 = new THREE.Color(pal.c2);

  if (unknown) {
    return new THREE.MeshStandardMaterial({ color: 0x1a2033, roughness: 0.55, metalness: 0.25, flatShading: !smooth });
  }

  if (variant === "eclipse") {
    return new THREE.MeshPhysicalMaterial({
      color: 0x09060f,
      emissive: 0x700824,
      emissiveIntensity: 0.42,
      metalness: 0.68,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.85,
      iridescenceIOR: 2.0,
      flatShading: !smooth,
    });
  }

  if (variant === "aurora") {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xd8faff,
      emissive: 0x4556d6,
      emissiveIntensity: 0.35,
      metalness: 0.18,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 1.0,
      iridescenceIOR: 2.3,
      transparent: true,
      opacity: 0.92,
      flatShading: !smooth,
    });
    mat.userData.auroraShift = true;
    return mat;
  }

  if (mode === "metal") {
    return new THREE.MeshPhysicalMaterial({
      color: variant === "gilded" ? new THREE.Color(0xffe27a) : c1,
      emissive: c2,
      emissiveIntensity: 0.14,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      iridescence: 0.25,
      flatShading: !smooth,
    });
  }

  if (mode === "glassShell") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xe6f2ff).lerp(c1, 0.2),
      emissive: c2,
      emissiveIntensity: 0.08,
      metalness: 0.05,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 0.48,
      iridescenceIOR: 1.52,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.FrontSide,
      flatShading: !smooth,
    });
  }

  // 本物の宝石シェーディング（過剰な発光を落とし、深い色＋鋭い鏡面ハイライトで見せる）
  return new THREE.MeshPhysicalMaterial({
    color: vertexColors ? new THREE.Color(0xffffff) : c1,
    vertexColors,
    emissive: c2,
    emissiveIntensity: 0.22,
    metalness: variant === "gilded" ? 0.32 : 0.12,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffffff),
    iridescence: 0.45,
    iridescenceIOR: 1.8,
    transparent: true,
    opacity: 0.93,
    flatShading: !smooth,
  });
}

function addSparkles(parent, colorHex, count = 20, radius = 0.65) {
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
    color: colorHex, map: getGlowTexture(), size: 0.11, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pts.userData.spin = 0.45;
  parent.add(pts);
}

function addCoreSprite(parent, colorHex, scale = 1.0, opacity = 0.38) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: colorHex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  spr.scale.set(scale, scale, 1);
  parent.add(spr);
  return spr;
}

// 宇宙球内部ビルダー（暗黒背景核＋星雲ガス3層＋480多色星粒＋公転ミニ惑星）
function addMiniUniverseInterior(group, pal, variant, starCount = 480) {
  const voidCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.83, 32, 32),
    new THREE.MeshBasicMaterial({ color: variant === "eclipse" ? 0x16030b : 0x05081d, side: THREE.BackSide })
  );
  group.add(voidCore);

  for (let i = 0; i < 3; i++) {
    const nebPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.42),
      new THREE.MeshBasicMaterial({
        map: getNebulaTexture(),
        color: i === 0 ? new THREE.Color(pal.glow) : i === 1 ? new THREE.Color(0xc58aff) : new THREE.Color(0x52c8ff),
        transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      })
    );
    nebPlane.rotation.set(Math.PI / 2 + (i - 1) * 0.28, i * 0.8, i * 0.45);
    nebPlane.userData.spin = 0.42 * (i % 2 === 0 ? 1 : -1);
    group.add(nebPlane);
  }

  const pos = new Float32Array(starCount * 3);
  const cols = new Float32Array(starCount * 3);
  const colCenter = new THREE.Color(0xfff6d6);
  const colMid = new THREE.Color(pal.glow);
  const colEdge = new THREE.Color(variant === "eclipse" ? 0xff3b62 : 0xb878ff);

  for (let i = 0; i < starCount; i++) {
    const arm = (i % 3) * ((Math.PI * 2) / 3);
    const r = Math.pow(Math.random(), 0.76) * 0.73;
    const a = arm + r * 5.6 + (Math.random() - 0.5) * 0.56;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * (0.28 * (1 - r * 0.65));
    pos[i * 3 + 2] = Math.sin(a) * r;
    const tNorm = r / 0.73;
    const c = tNorm < 0.45 ? colCenter.clone().lerp(colMid, tNorm / 0.45) : colMid.clone().lerp(colEdge, (tNorm - 0.45) / 0.55);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const galaxy = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.105, map: getGlowTexture(), vertexColors: true, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  galaxy.rotation.z = 0.3; galaxy.userData.spin = 0.68;
  group.add(galaxy);

  const orbitRoot = new THREE.Group();
  orbitRoot.rotation.z = 0.3;
  orbitRoot.userData.spin = 0.95;
  [
    { r: 0.36, sz: 0.052, col: 0xffcc70, ang: 0.4, hasRing: false },
    { r: 0.54, sz: 0.070, col: 0x6ed8ff, ang: 2.5, hasRing: true },
    { r: 0.65, sz: 0.045, col: 0xff7eb3, ang: 4.8, hasRing: false },
  ].forEach((pl) => {
    const pm = new THREE.Mesh(new THREE.SphereGeometry(pl.sz, 14, 14), new THREE.MeshBasicMaterial({ color: pl.col }));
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
  addCoreSprite(group, 0xfff4cc, 0.85, 0.85);
}

// 変異のハイジュエリー装飾（チープな太いドーナツ輪は廃止）
function applyVariantDecor(group, goldMat, variant, unknown, lite = false) {
  if (unknown || !variant || variant === "normal") return;
  if (variant === "twin" && !lite) {
    const twin = group.clone();
    twin.scale.setScalar(0.55);
    twin.position.set(0.62, -0.22, 0.14);
    twin.rotation.z = -0.35;
    group.add(twin);
  }
  if (variant === "gilded" && !lite) {
    addSparkles(group, 0xffe699, 34, 0.85);
  }
  if (variant === "nebula") {
    if (!lite) addSparkles(group, 0xdca8ff, 58, 1.05);
    addCoreSprite(group, 0x9b5cff, 1.5, 0.34);
  }
  if (variant === "eclipse" && !lite) {
    addSparkles(group, 0xff4d6d, 38, 0.95);
    addCoreSprite(group, 0xff2e58, 1.45, 0.32);
  }
  if (variant === "aurora" && !lite) {
    addSparkles(group, 0xffffff, 56, 1.05);
    addCoreSprite(group, 0x8ef5ff, 1.55, 0.36);
  }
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

  const brassMat = new THREE.MeshStandardMaterial({
    color: unknown ? 0x363d52 : (variant === "eclipse" ? 0x2b1b24 : 0xdcb862),
    metalness: 0.94, roughness: 0.22,
    emissive: unknown ? 0x000000 : (variant === "eclipse" ? 0x380512 : 0x261904),
    emissiveIntensity: 0.3,
  });

  const woodBaseMat = new THREE.MeshStandardMaterial({
    color: 0x211612, roughness: 0.65, metalness: 0.15,
  });

  // 外部GLBモデルが配置済みなら優先
  const glbSlot = shapeToGlbSlot(item.shape);
  if (glbSlot && glbTemplates[glbSlot]) {
    const cloned = glbTemplates[glbSlot].clone(true);
    const matMode = glbSlot === "metal" ? "metal" : (glbSlot === "bottle" ? "glassShell" : "gem");
    const customMat = makeJewelryMaterial(item, { unknown, variant, mode: matMode, smooth: glbSlot === "bottle" || glbSlot === "cosmos" });
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.isSharedGeo = true;
        const ln = (obj.name || "").toLowerCase();
        obj.material = (ln.includes("gold") || ln.includes("cap") || ln.includes("ring")) ? brassMat.clone() : customMat.clone();
      }
    });
    group.add(cloned);
    applyVariantDecor(group, brassMat, variant, unknown, lite);
    return group;
  }

  const s = item.shape;

  // --- 1. 紫水晶の群晶（根元乳白→先端濃紫の11本天然ジオードクラスター） ---
  if (s === "crystal") {
    const useVertGrad = !unknown && variant !== "eclipse" && variant !== "aurora";
    const gemMat = makeJewelryMaterial(item, { unknown, variant, mode: "gem", vertexColors: useVertGrad });

    // 天然の暗い玄武岩母岩
    const rockGeo = new THREE.DodecahedronGeometry(0.74, 2);
    const rp = rockGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
      const n = 0.84 + Math.sin(x * 5.2 + z * 4.1) * 0.12 + Math.cos(y * 6.0) * 0.08;
      rp.setXYZ(i, x * n * 1.18, (y < 0 ? y * 0.34 : y * 0.45) - 0.56, z * n * 1.14);
    }
    rockGeo.computeVertexNormals();
    group.add(new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x191b24, roughness: 0.9, metalness: 0.08, flatShading: true })));

    const spires = [
      { r: 0.25, h: 1.05, t: 0.40, pos: [0.02, -0.46, 0.0],   rot: [0.05, 0.2, -0.06] },
      { r: 0.20, h: 0.86, t: 0.34, pos: [0.32, -0.48, 0.14],  rot: [0.20, 0.5, -0.40] },
      { r: 0.19, h: 0.80, t: 0.30, pos: [-0.30, -0.48, 0.12], rot: [0.16, -0.4, 0.44] },
      { r: 0.18, h: 0.78, t: 0.32, pos: [0.08, -0.48, -0.32], rot: [-0.42, 0.2, -0.14] },
      { r: 0.14, h: 0.58, t: 0.24, pos: [-0.26, -0.50, -0.24],rot: [-0.36, 0.7, 0.40] },
      { r: 0.14, h: 0.54, t: 0.22, pos: [0.36, -0.50, -0.18], rot: [-0.22, -0.5, -0.58] },
      { r: 0.13, h: 0.48, t: 0.20, pos: [0.05, -0.52, 0.34],  rot: [0.54, 0.1, 0.08] },
      // 根元の微細な副結晶群
      { r: 0.09, h: 0.36, t: 0.16, pos: [-0.46, -0.52, 0.22], rot: [0.3, 0.2, 0.72] },
      { r: 0.09, h: 0.34, t: 0.15, pos: [0.48, -0.52, 0.20],  rot: [0.3, -0.2, -0.74] },
      { r: 0.08, h: 0.32, t: 0.14, pos: [-0.14, -0.52, 0.44], rot: [0.7, 0.1, 0.2] },
      { r: 0.08, h: 0.30, t: 0.14, pos: [0.18, -0.52, -0.44], rot: [-0.72, 0.2, -0.15] },
    ];
    spires.forEach((cfg) => {
      const geo = createHexCrystalSpireGeometry(cfg.r, cfg.h, cfg.t);
      if (useVertGrad) applyVerticalVertexGradient(geo, "#e8d6ff", pal.c1, 0.75);
      const mesh = new THREE.Mesh(geo, gemMat);
      mesh.position.set(...cfg.pos); mesh.rotation.set(...cfg.rot);
      group.add(mesh);
    });
    if (!unknown && !lite) addSparkles(group, pal.glow, 18, 0.72);

  // --- 2. 薔薇の結晶香水（高級アンティーク多面カット香水瓶＋封蝋紋章） ---
  } else if (s === "bottle") {
    // 内部の濃密な深紅香水液
    const liqGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0.001, -0.82), new THREE.Vector2(0.56, -0.78), new THREE.Vector2(0.68, -0.40), new THREE.Vector2(0.60, 0.04), new THREE.Vector2(0.001, 0.04)], 24
    );
    group.add(new THREE.Mesh(
      liqGeo,
      new THREE.MeshPhysicalMaterial({ color: c1, emissive: c2, emissiveIntensity: unknown ? 0.05 : 0.45, roughness: 0.1, metalness: 0.05, clearcoat: 1.0 })
    ));

    // 多面カット外殻クリスタルガラス（16面で優雅な曲面）
    const profile = [
      new THREE.Vector2(0.001, -0.92), new THREE.Vector2(0.58, -0.90), new THREE.Vector2(0.78, -0.48),
      new THREE.Vector2(0.72, 0.10), new THREE.Vector2(0.42, 0.38), new THREE.Vector2(0.18, 0.56), new THREE.Vector2(0.18, 0.84), new THREE.Vector2(0.25, 0.88),
    ];
    group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 16), makeJewelryMaterial(item, { unknown, variant, mode: "glassShell" })));

    // 真鍮の装飾台座＋ネックカラー＋正面の小さな金紋章メダル
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.08, 24), brassMat);
    baseFoot.position.y = -0.91;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 24), brassMat);
    collar.position.y = 0.68;
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), brassMat);
    crest.rotation.x = Math.PI / 2; crest.position.set(0, -0.22, 0.75);
    const stopper = new THREE.Mesh(createBrilliantCutGeometry(0.28, 0.14, 0.22), makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    stopper.position.y = 1.06;
    group.add(baseFoot, collar, crest, stopper);
    if (!unknown && !lite) addSparkles(group, pal.glow, 16, 0.52);

  // --- 3. 太古の封入琥珀（有機的カボション雫＋内部の黄金シダ化石＋真鍮スタンド） ---
  } else if (s === "amber") {
    // 有機的な磨き琥珀（歪ませた雫型カボション）
    const amberGeo = new THREE.SphereGeometry(0.78, 32, 32);
    const ap = amberGeo.attributes.position;
    for (let i = 0; i < ap.count; i++) {
      let x = ap.getX(i), y = ap.getY(i), z = ap.getZ(i);
      const taper = y > 0 ? 1 - y * 0.34 : 1 + y * 0.08;
      x *= taper * 0.94;
      z *= taper * 0.62;
      y *= 1.24;
      ap.setXYZ(i, x, y + 0.08, z);
    }
    amberGeo.computeVertexNormals();
    const amberOuter = new THREE.Mesh(
      amberGeo,
      new THREE.MeshPhysicalMaterial({
        color: variant === "eclipse" ? 0x160a0d : (variant === "aurora" ? 0x9cf4ff : c1),
        emissive: c2,
        emissiveIntensity: unknown ? 0.05 : 0.36,
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: unknown ? 0.95 : 0.72,
      })
    );
    group.add(amberOuter);

    // 内部に封入された太古の黄金シダ葉（インクルージョン）
    if (!unknown) {
      const fernGroup = new THREE.Group();
      fernGroup.rotation.set(0.15, 0.2, -0.18);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.85, 8), brassMat);
      fernGroup.add(stem);
      for (let i = 0; i < 6; i++) {
        const ly = -0.28 + i * 0.11;
        const w = 0.24 - Math.abs(i - 2) * 0.035;
        [-1, 1].forEach((side) => {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.045, w, 5), brassMat);
          leaf.position.set(side * w * 0.45, ly, 0);
          leaf.rotation.z = side * -1.15;
          fernGroup.add(leaf);
        });
      }
      group.add(fernGroup);
      addCoreSprite(group, pal.glow, 1.1, 0.35);
    }

    // 博物館風の真鍮ディスプレイスタンド
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.50, 0.08, 24), brassMat);
    standBase.position.y = -0.98;
    const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.26, 12), brassMat);
    standStem.position.y = -0.84;
    const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 10, 28, Math.PI), brassMat);
    cradle.rotation.z = Math.PI; cradle.position.y = -0.44;
    group.add(standBase, standStem, cradle);

  // --- 4. 深海真珠のオーブ（三日月シルバー・真鍮台座に抱かれた虹彩真珠） ---
  } else if (s === "orb") {
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 40, 40),
      new THREE.MeshPhysicalMaterial({
        color: variant === "eclipse" ? 0x120b1a : (variant === "aurora" ? 0xdcfaff : new THREE.Color(0xd8f4ff).lerp(c1, 0.55)),
        emissive: c2,
        emissiveIntensity: unknown ? 0.06 : 0.26,
        roughness: 0.12,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        iridescence: 1.0,
        iridescenceIOR: 1.65,
      })
    );
    pearl.position.y = 0.08;
    group.add(pearl);

    // 三日月クレードル台座（アンティーク・オブジェ感）
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 16, 48, Math.PI * 1.28), brassMat);
    crescent.rotation.z = Math.PI * 0.86;
    crescent.position.y = 0.08;
    const pedStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.28, 18), brassMat);
    pedStem.position.y = -0.82;
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.10, 28), brassMat);
    pedBase.position.y = -0.96;
    group.add(crescent, pedStem, pedBase);
    if (!unknown && !lite) addSparkles(group, pal.glow, 20, 0.78);

  // --- 5. 蒼炎のプリズム（縦グラデ両剣オベリスク＋極細真鍮キャリパー枠） ---
  } else if (s === "prism") {
    const useVertGrad = !unknown && variant !== "eclipse" && variant !== "aurora";
    const geo = createDoubleObeliskGeometry(0.46, 1.02, 0.56);
    if (useVertGrad) applyVerticalVertexGradient(geo, "#111b7a", "#78ecff", 0.9);
    const crystal = new THREE.Mesh(geo, makeJewelryMaterial(item, { unknown, variant, mode: "gem", vertexColors: useVertGrad }));
    crystal.rotation.y = 0.3;
    group.add(crystal);

    // 極細の真鍮天文キャリパー枠（2本の薄い縦アーチ＋上下ピン）
    [0, Math.PI / 2].forEach((ry) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.015, 10, 64), brassMat);
      arc.scale.set(0.68, 1.05, 1);
      arc.rotation.y = ry;
      group.add(arc);
    });
    const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), brassMat);
    capTop.position.y = 1.24;
    const capBot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), brassMat);
    capBot.rotation.x = Math.PI; capBot.position.y = -1.16;
    group.add(capTop, capBot);
    if (!unknown && !lite) addSparkles(group, pal.glow, 22, 0.65);

  // --- 6. 太陽の純金結晶（母岩から育つ24金ネイティブゴールド幾何結晶群） ---
  } else if (s === "ingot") {
    const goldCrystalMat = makeJewelryMaterial(item, { unknown, variant, mode: "metal" });
    // 暗い石英母岩
    const matGeo = new THREE.DodecahedronGeometry(0.66, 1);
    const mp = matGeo.attributes.position;
    for (let i = 0; i < mp.count; i++) mp.setXYZ(i, mp.getX(i) * 1.25, mp.getY(i) * 0.42 - 0.56, mp.getZ(i) * 1.05);
    matGeo.computeVertexNormals();
    group.add(new THREE.Mesh(matGeo, new THREE.MeshStandardMaterial({ color: 0x1b1920, roughness: 0.88, flatShading: true })));

    // 24金の段差キューブ結晶群（ビスマス・黄鉄鉱のような幾何学の美）
    [
      { s: [0.64, 0.64, 0.64], p: [0, -0.05, 0],        r: [0.32, 0.45, 0.2] },
      { s: [0.46, 0.46, 0.46], p: [0.42, -0.18, 0.18],  r: [0.15, 0.9, -0.25] },
      { s: [0.42, 0.42, 0.42], p: [-0.38, -0.14, 0.22], r: [-0.25, 0.3, 0.4] },
      { s: [0.38, 0.38, 0.38], p: [0.16, 0.36, -0.14],  r: [0.5, 0.2, 0.35] },
      { s: [0.34, 0.34, 0.34], p: [-0.24, -0.26, -0.34],r: [0.2, -0.6, 0.15] },
      { s: [0.28, 0.28, 0.28], p: [0.36, -0.34, -0.28], r: [-0.4, 0.4, -0.2] },
      { s: [0.24, 0.24, 0.24], p: [-0.08, 0.48, 0.22],  r: [0.6, 0.5, 0.1] },
    ].forEach((c) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...c.s), goldCrystalMat);
      m.position.set(...c.p); m.rotation.set(...c.r);
      group.add(m);
    });
    if (!unknown && !lite) addSparkles(group, pal.glow, 22, 0.72);

  // --- 7. 硝子の中の小銀河（木製＆真鍮台座のヴィクトリアン天球儀ドーム） ---
  } else if (s === "cosmos") {
    const domeGroup = new THREE.Group();
    domeGroup.position.y = 0.14;
    if (!unknown) addMiniUniverseInterior(domeGroup, pal, variant, lite ? 140 : 480);
    domeGroup.add(new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 40, 40),
      makeJewelryMaterial(item, { unknown, variant, mode: "glassShell", smooth: true })
    ));

    // 極細の真鍮子午線リング2本
    [
      { r: 0.98, rot: [0.42, 0.2, 0.25], sp: 0.45 },
      { r: 1.08, rot: [-0.6, 0.35, 0],   sp: -0.32 },
    ].forEach((rc) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rc.r, 0.015, 10, 84), brassMat);
      ring.rotation.set(...rc.rot); ring.userData.spin = rc.sp;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brassMat);
      sat.position.set(rc.r, 0, 0); ring.add(sat);
      domeGroup.add(ring);
    });
    group.add(domeGroup);

    // ろくろ挽きマホガニー＆真鍮の重厚な台座
    const baseWood = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.70, 0.22, 32), woodBaseMat);
    baseWood.position.y = -0.88;
    const baseRim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.025, 10, 48), brassMat);
    baseRim.rotation.x = Math.PI / 2; baseRim.position.y = -0.77;
    group.add(baseWood, baseRim);

  // --- 8. 賢者の石（ゴシック4本爪台座に収めた二重構造・深紅ブリリアント宝石） ---
  } else if (s === "stone") {
    const gemGeo = createBrilliantCutGeometry(0.96, 0.35, 0.84);
    const outerGem = new THREE.Mesh(gemGeo, makeJewelryMaterial(item, { unknown, variant, mode: "gem" }));
    outerGem.position.y = 0.22;
    group.add(outerGem);

    // 内部で赤く脈動する高輝度コア（宝石の奥行きを演出）
    if (!unknown) {
      const innerHeart = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshBasicMaterial({ color: variant === "aurora" ? 0xffffff : 0xff385c, transparent: true, opacity: 0.82 })
      );
      innerHeart.position.y = 0.08;
      innerHeart.userData.spin = 1.1;
      group.add(innerHeart);
      addCoreSprite(group, pal.glow, 1.4, 0.42);
    }

    // ゴシック4本爪の真鍮聖遺物台座
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.62, 0.16, 24), brassMat);
    baseFoot.position.y = -0.94;
    const cup = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 10, 32), brassMat);
    cup.rotation.x = Math.PI / 2; cup.position.y = -0.56;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.34, 16), brassMat);
    stem.position.y = -0.74;
    group.add(baseFoot, cup, stem);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.92, 8), brassMat);
      prong.position.set(Math.cos(a) * 0.68, -0.14, Math.sin(a) * 0.68);
      prong.rotation.z = Math.cos(a) * 0.48;
      prong.rotation.x = -Math.sin(a) * 0.48;
      group.add(prong);
    }
    if (!unknown && !lite) addSparkles(group, pal.accent, 28, 0.78);

  // --- 9. 星辰の創世球（ファベルジェ風・透かし金細工の宇宙卵＆脚付き台座） ---
  } else if (s === "egg") {
    const eggGroup = new THREE.Group();
    eggGroup.position.y = 0.16;
    if (!unknown) addMiniUniverseInterior(eggGroup, pal, variant, lite ? 140 : 320);

    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 40, 40),
      makeJewelryMaterial(item, { unknown, variant, mode: "glassShell", smooth: true })
    );
    eggShell.scale.set(0.84, 1.16, 0.84);
    eggGroup.add(eggShell);

    // 中心の恒星・賢者の石コア
    const core = new THREE.Mesh(
      createBrilliantCutGeometry(0.36, 0.14, 0.32),
      new THREE.MeshPhysicalMaterial({ color: 0xff244c, emissive: 0xff1a40, emissiveIntensity: 1.2, roughness: 0.06, clearcoat: 1.0, flatShading: true })
    );
    core.userData.spin = 1.25;
    eggGroup.add(core);

    // 卵を包む繊細な黄金の透かし細工バンド
    const eqBand = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.02, 10, 64), brassMat);
    eqBand.rotation.x = Math.PI / 2;
    eggGroup.add(eqBand);
    for (let i = 0; i < 3; i++) {
      const mBand = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.015, 10, 64), brassMat);
      mBand.scale.set(0.85, 1.17, 1);
      mBand.rotation.y = (i / 3) * Math.PI;
      eggGroup.add(mBand);
    }
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brassMat);
    finial.position.y = 1.10;
    eggGroup.add(finial);
    group.add(eggGroup);

    // 脚付き王宮スタンド
    const chaliceStem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.24, 16), brassMat);
    chaliceStem.position.y = -0.84;
    const chaliceBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.10, 28), brassMat);
    chaliceBase.position.y = -0.98;
    group.add(chaliceStem, chaliceBase);
    if (!unknown && !lite) addSparkles(group, pal.glow, 36, 0.88);
  }

  applyVariantDecor(group, brassMat, variant, unknown, lite);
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
// 5. 生活感のある3D錬成室ステージ（作業台・蝋燭・古書・小瓶・奥の標本棚）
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
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();
  const bgNormal = new THREE.Color(0x090b12);
  const bgFever = new THREE.Color(0x18060d);
  scene.background = bgNormal.clone();
  scene.fog = new THREE.FogExp2(0x090b12, 0.055);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0.95, 5.55);
  camera.lookAt(0, 0.05, -0.6);

  // Bloomは鋭いハイライトと蝋燭・星粒だけを上品に滲ませる
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(340, 328), 0.36, 0.48, 0.82);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // --- 錬成室のライティング（蝋燭の暖色＋月光の寒色＋棚ダウンライト） ---
  const ambient = new THREE.AmbientLight(0x4b5470, 0.48);
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
  keyLight.position.set(3.2, 5.2, 4.0);
  const moonRim = new THREE.PointLight(0x78b8ff, 18, 22);
  moonRim.position.set(-4.2, 3.6, -1.8);
  const candleLight = new THREE.PointLight(0xffa448, 16, 11);
  candleLight.position.set(-1.65, -0.1, -0.65);
  const shelfLight = new THREE.PointLight(0xffe4a8, 14, 10);
  shelfLight.position.set(0, 1.9, -2.0);
  const accentLight = new THREE.PointLight(0xd6b669, 10, 12);
  accentLight.position.set(0, -0.2, 1.8);
  scene.add(ambient, keyLight, moonRim, candleLight, shelfLight, accentLight);

  // --- 1) 奥の石壁＆アーチ額縁 ---
  const wallMat = new THREE.MeshStandardMaterial({ map: getStoneWallTexture(), roughness: 0.92, metalness: 0.05 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 7.5), wallMat);
  backWall.position.set(0, 1.2, -3.55);
  scene.add(backWall);

  // --- 2) 重厚なダークオーク作業台（錬成室のメインテーブル） ---
  const oakMat = new THREE.MeshStandardMaterial({ map: getWoodTexture(), roughness: 0.62, metalness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a554, roughness: 0.28, metalness: 0.9 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 4.4), oakMat);
  deskTop.position.set(0, -0.94, -0.5);
  const deskFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.04, 0.06), brassMat);
  deskFrontTrim.position.set(0, -0.84, 1.71);
  scene.add(deskTop, deskFrontTrim);

  // 机の天板に彫り込まれた真鍮の錬成陣（空中に浮かべず、机に刻む！）
  const sigilMat = new THREE.MeshBasicMaterial({
    map: getEngravedCircleTexture(), color: 0xe6c36c, transparent: true, opacity: 0.56,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const deskSigil = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75), sigilMat);
  deskSigil.rotation.x = -Math.PI / 2;
  deskSigil.position.set(0, -0.805, 0.1);
  scene.add(deskSigil);

  // --- 3) 生活感の小道具（左：古書と揺れる蜜蝋燭 ／ 右：薬品小瓶と乳鉢） ---
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);

  // 左：積み上げた革装グリモワール2冊
  const bookMat1 = new THREE.MeshStandardMaterial({ color: 0x3b1822, roughness: 0.78 });
  const bookMat2 = new THREE.MeshStandardMaterial({ color: 0x182b27, roughness: 0.78 });
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.66), bookMat1);
  book1.position.set(-1.95, -0.74, -0.95); book1.rotation.y = 0.24;
  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.58), bookMat2);
  book2.position.set(-1.92, -0.59, -0.92); book2.rotation.y = -0.18;
  propsGroup.add(book1, book2);

  // 左：高さ違いの蜜蝋キャンドル2本＋揺れる炎スプライト
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xe8dec5, roughness: 0.55 });
  const c1Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.54, 14), waxMat);
  c1Mesh.position.set(-1.55, -0.55, -0.72);
  const c2Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.34, 14), waxMat);
  c2Mesh.position.set(-1.32, -0.65, -0.52);
  const flame1 = addCoreSprite(propsGroup, 0xffbe55, 0.42, 0.95);
  flame1.position.set(-1.55, -0.22, -0.72);
  const flame2 = addCoreSprite(propsGroup, 0xffa63d, 0.34, 0.9);
  flame2.position.set(-1.32, -0.43, -0.52);
  propsGroup.add(c1Mesh, c2Mesh);

  // 右：色つき薬品小瓶3本＋真鍮の乳鉢
  const addTinyBottle = (x, z, h, r, hex) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.75, r, h, 14),
      new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, roughness: 0.12, clearcoat: 1.0, transparent: true, opacity: 0.88 })
    );
    body.position.set(x, -0.82 + h * 0.5, z);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.4, 0.12, 10), brassMat);
    neck.position.set(x, -0.82 + h + 0.05, z);
    propsGroup.add(body, neck);
  };
  addTinyBottle(1.62, -0.88, 0.46, 0.14, 0x7b42cc);
  addTinyBottle(1.92, -0.70, 0.34, 0.12, 0x2ca880);
  addTinyBottle(1.44, -0.52, 0.28, 0.10, 0xd47e28);

  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.24, 18), brassMat);
  mortar.position.set(1.88, -0.70, -0.22);
  propsGroup.add(mortar);

  // --- 4) 奥の石壁に作り付けたアンティーク標本棚（あなたの錬成物を3つ飾る） ---
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(0, 0.38, -2.85);
  scene.add(shelfGroup);

  const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.12, 0.92), oakMat);
  const shelfTrim = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.032, 0.04), brassMat);
  shelfTrim.position.set(0, 0.04, 0.46);
  const shelfTopHood = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.12, 0.85), oakMat);
  shelfTopHood.position.set(0, 1.48, -0.05);
  shelfGroup.add(shelfBoard, shelfTrim, shelfTopHood);

  // 左右の棚柱
  [-2.25, 2.25].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.54, 0.78), oakMat);
    pillar.position.set(px, 0.72, -0.04);
    shelfGroup.add(pillar);
  });

  // ビロード敷きの展示台座3枠
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x38101c, roughness: 0.92 });
  const shelfMounts = [-1.42, 0, 1.42].map((sx) => {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.07, 24), velvetMat);
    cushion.position.set(sx, 0.09, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 32), brassMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(sx, 0.07, 0);
    shelfGroup.add(cushion, rim);

    const halo = addCoreSprite(shelfGroup, 0xfae4a6, 1.3, 0.18);
    halo.position.set(sx, 0.62, -0.15);

    const mount = new THREE.Group();
    mount.position.set(sx, 0.56, 0);
    shelfGroup.add(mount);
    return { mount, halo, mesh: null };
  });

  // 空気中に舞う暖かい塵パーティクル
  const dustCount = 56;
  const dPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 6.5;
    dPos[i * 3 + 1] = -0.6 + Math.random() * 3.0;
    dPos[i * 3 + 2] = -2.8 + Math.random() * 4.5;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  const dustMotes = new THREE.Points(dGeo, new THREE.PointsMaterial({
    color: 0xffe4b0, map: getGlowTexture(), size: 0.055, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(dustMotes);

  // 選択中の3原液小瓶（机の錬成陣の上に並ぶ）
  const orbitGroup = new THREE.Group();
  orbitGroup.position.set(0, -0.52, 0.1);
  scene.add(orbitGroup);
  let orbitVials = [];

  // タイミング目押し中の収束コア
  const timingCore = addCoreSprite(scene, 0xfae4a6, 1.2, 0);
  timingCore.position.set(0, -0.1, 0.15);

  // 衝撃リング
  const shockRings = [];
  function spawnShockRing(colorHex = 0xfae4a6) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 64),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.set(0, -0.1, 0.25);
    scene.add(mesh);
    shockRings.push({ mesh, age: 0 });
  }

  // 完成3D標本ホルダー
  const specimenHolder = new THREE.Group();
  specimenHolder.position.set(0, 0.08, 0.2);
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

  let dragging = false, lx = 0, ly = 0, vx = 0, vy = 0, rx = 0.14, ry = 0;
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

  function setShelfSpecimens(specimens) {
    const list = specimens || [];
    for (let i = 0; i < 3; i++) {
      const slot = shelfMounts[i];
      if (slot.mesh) { slot.mount.remove(slot.mesh); disposeObject3D(slot.mesh); slot.mesh = null; }
      const sp = list[i];
      if (sp && D.ITEMS[sp.itemId]) {
        const m = buildSpecimenMesh3D(sp.itemId, { variant: sp.variant || "normal", lite: true });
        m.scale.setScalar(0.44 * Math.min(1.16, sp.scale3D || 1.0));
        slot.mount.add(m);
        slot.mesh = m;
        const pal = resolveVariantPalette(D.ITEMS[sp.itemId], sp.variant || "normal", false);
        slot.halo.material.color.set(pal.glow);
        slot.halo.material.opacity = 0.28;
      } else {
        slot.halo.material.opacity = 0.06;
      }
    }
  }

  // 選んだ原液を机の錬成陣の上に「小さな発光アンプル」として配置
  function setDrops(dropEssIds) {
    orbitVials.forEach((o) => { orbitGroup.remove(o); disposeObject3D(o); });
    orbitVials = [];
    const valid = (dropEssIds || []).filter((id) => D.ESSENCE_MAP[id]);
    valid.forEach((id, i) => {
      const ess = D.ESSENCE_MAP[id];
      const g = new THREE.Group();
      const vialBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 18, 18),
        new THREE.MeshPhysicalMaterial({ color: ess.c1, emissive: ess.c1, emissiveIntensity: 0.45, roughness: 0.1, clearcoat: 1.0 })
      );
      const vialCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), brassMat);
      vialCap.position.y = 0.18;
      const glow = addCoreSprite(g, ess.c1, 0.65, 0.52);
      glow.position.y = 0.02;
      g.add(vialBody, vialCap);
      g.userData = { baseAngle: (i / Math.max(1, valid.length)) * Math.PI * 2 + 0.5, phase: i * 1.9 };
      orbitGroup.add(g);
      orbitVials.push(g);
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
      accentTarget.set([0x6ed8ff, 0xdca8ff, 0xfae4a6][Math.min(2, stepIdx)]);
    }
  }

  function pulseTimingHit(grade, stepIdx) {
    timingStep = stepIdx + 1;
    const hex = { perfect: 0xfae4a6, great: 0x7dd8ff, good: 0x75e8b8, miss: 0xff5c7c }[grade] || 0xfae4a6;
    accentTarget.set(hex);
    spawnShockRing(hex);
    bloomBoost = grade === "perfect" ? 0.95 : grade === "great" ? 0.55 : 0.25;
    camShake = grade === "perfect" ? 0.12 : 0.06;
  }

  function showSpecimen(itemId, opts = {}) {
    const { variant = "normal", scale3D = 1.0 } = opts;
    clearSpecimen();
    mode = "ready";
    orbitGroup.visible = false;

    currentSpecimen = buildSpecimenMesh3D(itemId, { variant });
    specimenHolder.add(currentSpecimen);
    targetSpecScale = 1.0 * scale3D;
    popScale = 0.06;
    rx = 0.12; ry = 0.2; vx = 0; vy = 0.055;

    const it = D.ITEMS[itemId];
    const pal = resolveVariantPalette(it, variant, false);
    accentTarget.set(pal.glow);
    spawnShockRing(parseInt(pal.glow.slice(1), 16) || 0xfae4a6);
    bloomBoost = 0.95;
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

    // 背景とフォグ
    const targetBg = feverMode ? bgFever : bgNormal;
    scene.background.lerp(targetBg, 0.05);
    scene.fog.color.lerp(targetBg, 0.05);
    accentLight.color.lerp(accentTarget, 0.09);

    // 蝋燭の暖かな揺らぎ
    const flicker = Math.sin(t * 9.5) * 1.4 + Math.sin(t * 21.3) * 0.7;
    candleLight.intensity = 15.5 + flicker;
    flame1.scale.setScalar(0.40 + flicker * 0.016);
    flame2.scale.setScalar(0.32 - flicker * 0.012);

    // 空気中の塵の漂い
    dustMotes.rotation.y += 0.0007;
    dustMotes.position.y = Math.sin(t * 0.5) * 0.08;

    bloomBoost *= 0.88;
    camShake *= 0.84;
    bloomPass.strength = 0.34 + bloomBoost + (mode === "timing" ? timingStep * 0.1 : 0);

    // 机の錬成陣回転＆発光
    deskSigil.rotation.z -= mode === "timing" ? 0.018 + timingStep * 0.01 : 0.002;
    sigilMat.color.lerp(mode === "timing" ? accentTarget : (feverMode ? new THREE.Color(0xff7898) : new THREE.Color(0xe6c36c)), 0.07);
    sigilMat.opacity = mode === "timing" ? 0.85 : (mode === "ready" ? 0.34 : 0.56);

    // 奥棚の標本がゆったり自転
    shelfMounts.forEach((slot, idx) => {
      if (slot.mesh) {
        slot.mesh.rotation.y += 0.008 + idx * 0.0014;
        slot.mesh.position.y = Math.sin(t * 1.5 + idx * 1.8) * 0.03;
      }
    });

    // カメラワーク（待機：錬成室全体 ／ タイミング：机上へ寄る ／ 完成：標本クローズアップ）
    const targetZ = mode === "timing" ? 4.6 - timingStep * 0.18 : (mode === "ready" ? 4.45 : 5.55);
    const targetY = mode === "idle" ? 0.95 : (mode === "timing" ? 0.72 : 0.38);
    const lookY   = mode === "idle" ? 0.08 : (mode === "timing" ? -0.15 : 0.08);
    camera.position.z += (targetZ - camera.position.z) * 0.08;
    camera.position.y += (targetY - camera.position.y) * 0.08;
    camera.position.x = (Math.random() - 0.5) * camShake;
    camera.lookAt(0, lookY, mode === "idle" ? -0.6 : 0);

    // 机の上の原液小瓶（タイミング中は中央へ渦巻き収束）
    if (orbitGroup.visible) {
      const rOrb = mode === "timing" ? Math.max(0.32, 0.96 - timingStep * 0.24) : 0.88;
      const spd = mode === "timing" ? 0.048 + timingStep * 0.024 : 0.01;
      orbitVials.forEach((v) => {
        v.userData.baseAngle += spd;
        const a = v.userData.baseAngle;
        const lift = mode === "timing" ? 0.28 + timingStep * 0.12 : 0.04 * Math.sin(t * 2.2 + v.userData.phase);
        v.position.set(Math.cos(a) * rOrb, lift, Math.sin(a) * rOrb * 0.72);
        v.rotation.y += 0.02;
      });
    }

    // タイミング中心発光核
    const coreOp = mode === "timing" ? 0.62 + timingStep * 0.12 : 0;
    timingCore.material.opacity += (coreOp - timingCore.material.opacity) * 0.12;
    timingCore.material.color.lerp(accentTarget, 0.1);
    timingCore.scale.setScalar(0.95 + timingStep * 0.38 + Math.sin(t * 8) * 0.06);

    // 衝撃リング
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.age += 0.042;
      sr.mesh.scale.setScalar(1 + sr.age * 10.5);
      sr.mesh.material.opacity = Math.max(0, 0.9 * (1 - sr.age));
      if (sr.age >= 1) { scene.remove(sr.mesh); disposeObject3D(sr.mesh); shockRings.splice(i, 1); }
    }

    // 完成3D標本
    if (currentSpecimen) {
      popScale += (targetSpecScale - popScale) * 0.13;
      specimenHolder.scale.setScalar(popScale);
      specimenHolder.position.y = 0.08 + Math.sin(t * 1.8) * 0.05;

      if (!dragging) {
        vx *= 0.92; vy *= 0.94;
        ry += vy + 0.0072;
        rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      }
      specimenHolder.rotation.set(rx, ry, 0);

      currentSpecimen.traverse((child) => {
        if (child.userData?.spin) { child.rotation.z += 0.009 * child.userData.spin; child.rotation.y += 0.007 * child.userData.spin; }
        if (child.material?.userData?.auroraShift) {
          const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.85, 0.6);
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
      renderer.toneMappingExposure = 1.15;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x090c16);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 50);
      camera.position.set(0, 0.24, 4.7);

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(320, 212), 0.34, 0.45, 0.82);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      const amb = new THREE.AmbientLight(0x525c78, 0.5);
      const p1 = new THREE.DirectionalLight(0xfff4dc, 1.5); p1.position.set(3, 5, 4);
      const p2 = new THREE.PointLight(0x88c8ff, 18, 18); p2.position.set(-3.5, -1, 2);
      scene.add(amb, p1, p2);

      const holder = new THREE.Group();
      scene.add(holder);

      let dragging = false, lx = 0, ly = 0, rx = 0.16, ry = 0, vx = 0, vy = 0;
      canvas.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); });
      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
        vy = dx * 0.013; vx = dy * 0.013; ry += vy; rx = Math.max(-1.05, Math.min(1.05, rx + vx));
      });
      window.addEventListener("pointerup", () => { dragging = false; });

      detailEngine = {
        canvas, renderer, composer, bloom, scene, camera, holder, mesh: null, active: false,
        resetRot() { rx = 0.16; ry = 0.2; vx = 0; vy = 0.03; },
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
            const hCol = new THREE.Color().setHSL((t * 0.22) % 1, 0.85, 0.6);
            if (c.material.emissive) c.material.emissive.copy(hCol); else c.material.color.copy(hCol);
          }
        });
        composer.render();
      };
      tick();
    }

    if (detailEngine.mesh) { detailEngine.holder.remove(detailEngine.mesh); disposeObject3D(detailEngine.mesh); }
    detailEngine.mesh = buildSpecimenMesh3D(itemId, { variant, unknown });
    detailEngine.mesh.scale.setScalar(Math.min(1.22, Math.max(0.84, scale3D)));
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
    ctx.beginPath();
    ctx.moveTo(cx - 10, 36);
    ctx.bezierCurveTo(cx - 42, 54, cx - 40, 106, cx, 108);
    ctx.bezierCurveTo(cx + 40, 106, cx + 42, 54, cx + 10, 36);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(255,244,230,0.72)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#ebc96e";
    ctx.fillRect(cx - 12, 30, 24, 7);
    ctx.beginPath(); ctx.arc(cx, 20, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.ellipse(cx, 74, 12, 18, -0.3, 0, Math.PI * 2); ctx.fill();
    spark(cx - 12, 62, 8);
  } else if (shape === "hex") {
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
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.bezierCurveTo(106, 22, 110, 82, 82, 106);
    ctx.bezierCurveTo(54, 118, 20, 96, 22, 56);
    ctx.bezierCurveTo(24, 30, 42, 14, cx, 16);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#ffe596"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "rgba(255,250,210,0.45)";
    ctx.beginPath(); ctx.ellipse(cx + 4, cy + 4, 16, 22, 0.35, 0, Math.PI * 2); ctx.fill();
    spark(cx - 10, cy - 12, 10);
  } else if (shape === "shell") {
    ctx.beginPath();
    ctx.moveTo(cx, 104);
    ctx.bezierCurveTo(18, 96, 12, 42, 34, 24);
    ctx.quadraticCurveTo(cx, 12, 94, 24);
    ctx.bezierCurveTo(116, 42, 110, 96, cx, 104);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(220,248,255,0.75)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.1;
    [-34, -18, 0, 18, 34].forEach((dx) => { ctx.beginPath(); ctx.moveTo(cx, 100); ctx.lineTo(cx + dx, 26); ctx.stroke(); });
    const pg = ctx.createRadialGradient(cx - 6, cy + 2, 2, cx, cy + 8, 22);
    pg.addColorStop(0, "#ffffff"); pg.addColorStop(0.5, "#d8f8ff"); pg.addColorStop(1, "#5ca8d6");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(cx, cy + 8, 20, 0, Math.PI * 2); ctx.fill();
    spark(cx - 6, cy + 2, 8);
  } else if (shape === "flame") {
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.bezierCurveTo(96, 42, 106, 86, cx, 112);
    ctx.bezierCurveTo(22, 86, 32, 42, cx, 12);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#ffd08a"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "rgba(255,236,156,0.55)";
    ctx.beginPath();
    ctx.moveTo(cx, 44); ctx.bezierCurveTo(80, 62, 80, 90, cx, 102); ctx.bezierCurveTo(48, 90, 48, 62, cx, 44);
    ctx.fill();
    spark(cx, 54, 10);
  } else {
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
// 8. 新造形に統一した2D標本サムネイル（キャッシュ付き）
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
    aura.addColorStop(0, pal.glow + "66");
    aura.addColorStop(0.55, pal.glow + "18");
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
    ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "gilded" ? "#ffe48a" : variant === "eclipse" ? "#ff5c7c" : "rgba(255,248,230,0.58)");
    ctx.lineWidth = variant === "gilded" || variant === "eclipse" ? 1.8 : 1.1;
    ctx.stroke();
  };

  const drawMainShape = () => {
    const s = it.shape;
    if (s === "stone") {
      const outer = [], inner = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
        outer.push([cx + Math.cos(a) * 42, cy - 4 + Math.sin(a) * 42]);
        inner.push([cx + Math.cos(a) * 21, cy - 4 + Math.sin(a) * 21]);
      }
      drawCutFacet(outer, inner);
      // 台座シルエット
      ctx.fillStyle = unknown ? "#283047" : "#d6b669";
      ctx.fillRect(cx - 22, 102, 44, 7);
      drawSparkle(cx - 12, cy - 16, 11);
    } else if (s === "crystal") {
      const spire = (ox, oy, w, h, rot) => {
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot);
        drawCutFacet([[0, -h], [w, -h * 0.58], [w * 0.85, 0], [-w * 0.85, 0], [-w, -h * 0.58]], [[0, -h * 0.78], [w * 0.42, -h * 0.52], [w * 0.35, -h * 0.12], [-w * 0.35, -h * 0.12], [-w * 0.42, -h * 0.52]]);
        ctx.restore();
      };
      spire(cx - 18, cy + 40, 14, 58, -0.35); spire(cx + 20, cy + 40, 13, 52, 0.38); spire(cx, cy + 44, 19, 86, 0.02);
      drawSparkle(cx + 2, cy - 26, 9);
    } else if (s === "amber") {
      // 有機的な雫琥珀＋内部シダ
      ctx.beginPath();
      ctx.moveTo(cx, 16); ctx.bezierCurveTo(96, 36, 98, 86, cx, 98); ctx.bezierCurveTo(30, 86, 32, 36, cx, 16); ctx.closePath();
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : "#ffe49e"; ctx.lineWidth = 1.5; ctx.stroke();
      if (!unknown) {
        ctx.strokeStyle = "rgba(255,236,160,0.65)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx, 38); ctx.lineTo(cx, 82); ctx.stroke();
      }
      ctx.fillStyle = unknown ? "#283047" : "#d6b669"; ctx.fillRect(cx - 18, 102, 36, 6);
      drawSparkle(cx - 10, 44, 9);
    } else if (s === "prism") {
      // 両剣オベリスク
      drawCutFacet([[cx, 12], [86, 42], [86, 86], [cx, 114], [42, 86], [42, 42]], [[cx, 30], [72, 48], [72, 80], [cx, 96], [56, 80], [56, 48]]);
      drawSparkle(cx - 8, 42, 10);
    } else if (s === "ingot") {
      // 24金幾何キューブ群晶
      const cube = (x, y, w) => drawCutFacet([[x, y], [x + w, y], [x + w, y + w], [x, y + w]], [[x + w * 0.2, y + w * 0.2], [x + w * 0.8, y + w * 0.2], [x + w * 0.8, y + w * 0.8], [x + w * 0.2, y + w * 0.8]]);
      cube(26, 52, 34); cube(66, 56, 32); cube(44, 28, 40);
      drawSparkle(cx, 36, 10);
    } else if (s === "bottle") {
      ctx.beginPath();
      ctx.moveTo(cx - 10, 34); ctx.bezierCurveTo(cx - 46, 56, cx - 42, 104, cx, 106);
      ctx.bezierCurveTo(cx + 42, 104, cx + 46, 56, cx + 10, 34); ctx.closePath();
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "eclipse" ? "#ff5c7c" : "rgba(255,248,230,0.62)");
      ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = unknown ? "#2c344a" : "#e8c772";
      ctx.beginPath(); ctx.moveTo(cx, 12); ctx.lineTo(cx + 10, 24); ctx.lineTo(cx, 34); ctx.lineTo(cx - 10, 24); ctx.closePath(); ctx.fill();
      drawSparkle(cx - 10, cy + 2, 8);
    } else if (s === "cosmos" || s === "egg") {
      ctx.beginPath();
      if (s === "egg") ctx.ellipse(cx, cy - 2, 32, 42, 0, 0, Math.PI * 2);
      else ctx.arc(cx, cy - 4, 36, 0, Math.PI * 2);
      const cg = ctx.createRadialGradient(cx, cy - 4, 3, cx, cy - 4, 40);
      if (unknown) { cg.addColorStop(0, "#242c44"); cg.addColorStop(1, "#0a0d18"); }
      else { cg.addColorStop(0, s === "egg" ? "#ff3b62" : "#b89eff"); cg.addColorStop(0.5, pal.c2); cg.addColorStop(1, "#06091c"); }
      ctx.fillStyle = cg; ctx.fill();
      ctx.strokeStyle = unknown ? "rgba(255,255,255,0.14)" : (variant === "eclipse" ? "#ff5c7c" : "rgba(247,230,178,0.8)");
      ctx.lineWidth = 1.6; ctx.stroke();
      if (!unknown) {
        ctx.fillStyle = "#ffffff";
        [[-14, -14, 1.8], [16, -12, 1.5], [-8, 12, 1.4], [12, 10, 1.9], [0, -22, 1.4], [-18, 0, 1.3]].forEach(([dx, dy, r]) => {
          ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = variant === "eclipse" ? "#ff5c7c" : "rgba(247, 230, 178, 0.85)";
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(cx, cy - 4, 50, 14, -0.38, 0, Math.PI * 2); ctx.stroke();
        drawSparkle(cx, cy - 4, s === "egg" ? 12 : 9);
      }
      ctx.fillStyle = unknown ? "#283047" : "#d6b669"; ctx.fillRect(cx - 22, 102, 44, 7);
    } else {
      // orb（三日月台座の真珠）
      ctx.beginPath(); ctx.arc(cx, cy - 4, 33, 0, Math.PI * 2);
      ctx.fillStyle = makeFillGrad(); ctx.fill();
      ctx.strokeStyle = unknown ? "#2c344a" : "#e8c772"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 39, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
      ctx.fillStyle = unknown ? "#283047" : "#d6b669"; ctx.fillRect(cx - 20, 102, 40, 7);
      drawSparkle(cx - 10, cy - 16, 10);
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
    ctx.lineWidth = 1.5;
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
