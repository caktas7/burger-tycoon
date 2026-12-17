import * as THREE from 'three';
import { getLang, tIngredient } from './i18n.js';
import {
  createKitchenTextures,
  createThemeTextures,
  createContactShadowTexture,
  createFoodTextures,
  createSauceLabelTexture,
  createJarLabelTexture,
  clearLabelTextureCache,
  createBrandSignTexture,
  createDropGapTexture,
  createOceanHorizonTexture,
  createSunsetSkylineTexture,
  createTokyoAlleySignTexture,
  createOvenFireTexture,
  createDinerBoothTexture,
  createMenuBoardTexture
} from './textures.js';
import { getCustomModelClone } from './modelLoader.js';

let foodTexCache = null;

// Template cache keyed by "<type>:<slot>:<lang>" eliminates per-spawn GC stutters
const foodTemplateCache = new Map();
const contactShadowGeo = new THREE.PlaneGeometry(1, 1);
let sharedShadowMatBelt = null;
let sharedShadowMatStack = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

function getContactShadowMat(stacked) {
  if (!sharedShadowMatBelt) {
    sharedShadowMatBelt = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.66,
      depthWrite: false
    });
    sharedShadowMatStack = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.36,
      depthWrite: false
    });
  }
  return stacked ? sharedShadowMatStack : sharedShadowMatBelt;
}

// --- Branded Squeeze Bottle Styles for All 10 Sauces + Spoiled Sauce ---
const SAUCE_BOTTLE_STYLES = {
  ketchup:      { body: 0xdc2626, cap: 0xfef2f2, labelBg: '#fffdf5', bandColor: '#dc2626', badgeBg: '#b91c1c', textColor: '#991b1b', icon: '🍅', burstHex: 0xef4444 },
  mayo:         { body: 0xfefce8, cap: 0x1d4ed8, labelBg: '#fffef5', bandColor: '#2563eb', badgeBg: '#1d4ed8', textColor: '#1e3a8a', icon: '🥚', burstHex: 0xfffbeb },
  mustard:      { body: 0xeab308, cap: 0x713f12, labelBg: '#fefce8', bandColor: '#ca8a04', badgeBg: '#a16207', textColor: '#713f12', icon: '🌭', burstHex: 0xfacc15 },
  ranch:        { body: 0xf1f5f9, cap: 0x15803d, labelBg: '#f0fdf4', bandColor: '#16a34a', badgeBg: '#15803d', textColor: '#14532d', icon: '🌿', burstHex: 0xf8fafc },
  bbq:          { body: 0x451a03, cap: 0xea580c, labelBg: '#fff7ed', bandColor: '#c2410c', badgeBg: '#7c2d12', textColor: '#431407', icon: '🔥', burstHex: 0x7c2d12 },
  sriracha:     { body: 0xea580c, cap: 0x16a34a, labelBg: '#fff7ed', bandColor: '#dc2626', badgeBg: '#ea580c', textColor: '#9a3412', icon: '🌶️', burstHex: 0xf97316 },
  garlicMayo:   { body: 0xfef9c3, cap: 0x16a34a, labelBg: '#fefce8', bandColor: '#65a30d', badgeBg: '#4d7c0f', textColor: '#365314', icon: '🧄', burstHex: 0xfef9c3 },
  honeyMustard: { body: 0xd97706, cap: 0xfef08a, labelBg: '#fffbeb', bandColor: '#d97706', badgeBg: '#b45309', textColor: '#78350f', icon: '🍯', burstHex: 0xf59e0b },
  tartar:       { body: 0xecfccb, cap: 0x0284c7, labelBg: '#f0f9ff', bandColor: '#0284c7', badgeBg: '#0369a1', textColor: '#0c4a6e', icon: '🐟', burstHex: 0xecfccb },
  truffleMayo:  { body: 0x292524, cap: 0xf59e0b, labelBg: '#faf5eb', bandColor: '#d97706', badgeBg: '#1c1917', textColor: '#1c1917', icon: '🍄', burstHex: 0xd6cfc2 },
  spoiledSauce: { body: 0x4d7c0f, cap: 0x18181b, labelBg: '#ecfccb', bandColor: '#facc15', badgeBg: '#3f6212', textColor: '#14532d', icon: '☠️', burstHex: 0x84cc16, hazard: true }
};

// Arrival animation & burst metadata consumed by src/main.js
const SLICE_KEYS = new Set([
  'tomato', 'onion', 'lettuce', 'arugula', 'spinach', 'lemon', 'avocado',
  'mushroom', 'jalapeno', 'roastedPepper', 'pickles', 'caramelizedOnion',
  'cheese', 'swissCheese', 'halloumi',
  'spoiledTomato', 'rottenOnion', 'rottenLettuce', 'moldyCheese'
]);

const SEAR_KEYS = new Set([
  'patty', 'chicken', 'sausage', 'bacon', 'fish', 'salmon',
  'friedEgg', 'hashBrown', 'onionRings',
  'burntPatty', 'burntSausage', 'spoiledFish'
]);

const INGREDIENT_BURST_COLORS = {
  tomato: 0xef4444,
  onion: 0xc084fc,
  lettuce: 0x4ade80,
  arugula: 0x22c55e,
  spinach: 0x10b981,
  lemon: 0xfde047,
  avocado: 0xa3e635,
  mushroom: 0xd6c3ad,
  jalapeno: 0x22c55e,
  roastedPepper: 0xf43f5e,
  pickles: 0x84cc16,
  caramelizedOnion: 0xd97706,
  cheese: 0xf59e0b,
  swissCheese: 0xfef3c7,
  halloumi: 0xfffbeb,
  friedEgg: 0xfbbf24,
  hashBrown: 0xf59e0b,
  onionRings: 0xf59e0b,
  patty: 0xfb923c,
  chicken: 0xfbbf24,
  sausage: 0xf97316,
  bacon: 0xf87171,
  fish: 0xfde047,
  salmon: 0xfb7185,
  spoiledTomato: 0x84cc16,
  rottenOnion: 0x84cc16,
  rottenLettuce: 0x84cc16,
  moldyCheese: 0x22c55e,
  burntPatty: 0x52525b,
  burntBread: 0x52525b,
  burntSausage: 0x52525b,
  spoiledFish: 0x84cc16
};

export function getArrivalEffectMeta(type) {
  if (SAUCE_BOTTLE_STYLES[type]) {
    return {
      kind: 'squeeze',
      colorHex: SAUCE_BOTTLE_STYLES[type].burstHex
    };
  }
  if (SLICE_KEYS.has(type)) {
    return {
      kind: 'slice',
      colorHex: INGREDIENT_BURST_COLORS[type] || 0xfef3c7
    };
  }
  if (SEAR_KEYS.has(type)) {
    return {
      kind: 'sear',
      colorHex: INGREDIENT_BURST_COLORS[type] || 0xfbbf24
    };
  }
  return {
    kind: 'drop',
    colorHex: 0xfde047
  };
}

function createSauceSwirl(material, withBubbles = false) {
  const grp = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.055 + t * 0.35;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.034 + Math.sin(t * Math.PI) * 0.020, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.044, 10, false), material);
  mesh.castShadow = true;
  grp.add(mesh);

  const dropGeo = new THREE.SphereGeometry(0.038, 8, 8);
  dropGeo.scale(1, 0.55, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const drop = new THREE.Mesh(dropGeo, material);
    drop.position.set(Math.cos(a) * 0.40, 0.025, Math.sin(a) * 0.40);
    grp.add(drop);
  }

  if (withBubbles) {
    const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.14, clearcoat: 0.92 });
    [[-0.15, 0.072, 0.09], [0.17, 0.084, -0.10], [0.02, 0.094, 0.17]].forEach(([bx, by, bz], idx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 + idx * 0.009, 8, 8), bubMat);
      b.position.set(bx, by, bz);
      grp.add(b);
    });
  }

  return grp;
}

function addSpoiledAura(group, colorHex, withFlies = false, heightOffset = 0.0) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.74 });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.072 + i * 0.012, 8, 8), mat);
    s.name = `spoiledPuff_${i}`;
    s.position.set((Math.random() - 0.5) * 0.38, 0.22 + heightOffset + i * 0.14, (Math.random() - 0.5) * 0.38);
    group.add(s);
  }
  if (withFlies) {
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (let f = 0; f < 3; f++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), flyMat);
      fly.name = `spoiledFly_${f}`;
      fly.userData.phase = f * 2.1;
      fly.userData.baseY = 0.30 + heightOffset;
      group.add(fly);
    }
  }
}

// --- Reusable Shared Sculpted Bottle & Jar Geometries ---
let sharedBottleLatheGeo = null;
function getBottleBodyGeometry() {
  if (sharedBottleLatheGeo) return sharedBottleLatheGeo;
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.20, 0.00),
    new THREE.Vector2(0.24, 0.05),
    new THREE.Vector2(0.24, 0.54),
    new THREE.Vector2(0.20, 0.65),
    new THREE.Vector2(0.11, 0.72),
    new THREE.Vector2(0.11, 0.77)
  ];
  sharedBottleLatheGeo = new THREE.LatheGeometry(pts, 28);
  return sharedBottleLatheGeo;
}

/**
 * Builds a chunky, supermarket-style 3D squeeze bottle for any sauce on the belt,
 * wrapped in a crisp dual-sided localized label (TR/EN) that reads cleanly at 3.1x speed.
 */
function buildMarketSauceBottle(sauceKey) {
  const style = SAUCE_BOTTLE_STYLES[sauceKey] || SAUCE_BOTTLE_STYLES.ketchup;
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: style.body,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14
  });

  const body = new THREE.Mesh(getBottleBodyGeometry(), bodyMat);
  body.castShadow = body.receiveShadow = true;
  group.add(body);

  // Wraparound label sleeve (U=0 faces +Z directly toward the camera; zero mirroring!)
  const labelTex = createSauceLabelTexture(sauceKey, tIngredient(sauceKey, true), style);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.34,
    metalness: 0.02
  });
  const labelSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.42, 28, 1, true), labelMat);
  labelSleeve.position.y = 0.31;
  group.add(labelSleeve);

  // Threaded collar + tapered squeeze nozzle cap
  const capMat = new THREE.MeshPhysicalMaterial({
    color: style.cap,
    roughness: 0.28,
    clearcoat: 0.65
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.138, 0.09, 20), capMat);
  collar.position.y = 0.78;
  collar.castShadow = true;

  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 18), capMat);
  nozzle.position.y = 0.92;
  nozzle.castShadow = true;
  group.add(collar, nozzle);

  if (style.hazard) {
    // Oozing toxic lime drip + green fumes & flies on spoiled sauce bottle
    const oozeMat = new THREE.MeshPhysicalMaterial({ color: 0x84cc16, emissive: 0x365314, emissiveIntensity: 0.4, roughness: 0.12, clearcoat: 1.0 });
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), oozeMat);
    drip.scale.set(1.1, 1.5, 1.1);
    drip.position.set(0.09, 0.74, 0.12);
    group.add(drip);
    addSpoiledAura(group, 0x84cc16, true, 0.35);
  }

  group.userData.layerHeight = 0.056;
  group.userData.shadowRadius = 0.36;
  return group;
}

/**
 * Builds a clear glass supermarket jar filled with visible ingredients + metal screw lid + localized label.
 */
function buildMarketGlassJar(jarKey, fillHex, lidHex, labelStyle) {
  const group = new THREE.Group();

  // Inner visible contents
  const contentMat = new THREE.MeshStandardMaterial({ color: fillHex, roughness: 0.36 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.50, 20), contentMat);
  core.position.y = 0.30;
  group.add(core);

  // Chunky bits pressed against glass inside
  const chunkMat = new THREE.MeshStandardMaterial({ color: fillHex, roughness: 0.25 });
  chunkMat.color.offsetHSL(0, 0.1, 0.12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bit = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), chunkMat);
    bit.position.set(Math.cos(a) * 0.21, 0.18 + (i % 3) * 0.14, Math.sin(a) * 0.21);
    group.add(bit);
  }

  // Glossy clear glass jar shell
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1.0
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.29, 0.58, 24), glassMat);
  glass.position.y = 0.31;
  glass.castShadow = true;
  group.add(glass);

  // Crisp wraparound jar label
  const labelTex = createJarLabelTexture(jarKey, tIngredient(jarKey, true), labelStyle);
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.306, 0.306, 0.28, 26, 1, true),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.38 })
  );
  label.position.y = 0.30;
  group.add(label);

  // Brushed metallic twist-off lid
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.26, 0.11, 24),
    new THREE.MeshStandardMaterial({ color: lidHex, metalness: 0.72, roughness: 0.24 })
  );
  lid.position.y = 0.65;
  lid.castShadow = true;
  group.add(lid);

  group.userData.layerHeight = 0.068;
  group.userData.shadowRadius = 0.40;
  return group;
}

/**
 * Builds whole-market groceries for the belt (`stacked === false`).
 * Returns null if the ingredient already reads best using its standard sculpted cut/bun mesh.
 */
function buildWholeMarketTemplate(type) {
  if (SAUCE_BOTTLE_STYLES[type]) {
    return buildMarketSauceBottle(type);
  }

  const tex = getFoodTex();
  const group = new THREE.Group();

  if (type === 'pickles') {
    return buildMarketGlassJar('pickles', 0x4d7c0f, 0xfacc15, {
      labelBg: '#fefce8',
      bandColor: '#15803d',
      textColor: '#14532d'
    });
  }

  if (type === 'caramelizedOnion') {
    return buildMarketGlassJar('caramelizedOnion', 0x7c2d12, 0xd97706, {
      labelBg: '#fffbeb',
      bandColor: '#9a3412',
      textColor: '#431407'
    });
  }

  if (type === 'tomato' || type === 'spoiledTomato') {
    const isSpoiled = type === 'spoiledTomato';
    const geo = new THREE.SphereGeometry(0.34, 24, 18);
    geo.scale(1.06, 0.84, 1.06);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const rib = 1 + 0.042 * Math.sin(a * 5);
      const dimple = y > 0.20 ? -0.055 * (1 - Math.min(1, Math.hypot(x, z) / 0.18)) : 0;
      pos.setXYZ(i, x * rib, y + dimple, z * rib);
    }
    geo.computeVertexNormals();
    const mat = isSpoiled
      ? new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.84 })
      : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.09, clearcoat: 0.96, clearcoatRoughness: 0.08 });
    const body = new THREE.Mesh(geo, mat);
    body.position.y = 0.28;
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    // 5-pointed green leafy calyx + stem
    const stemMat = new THREE.MeshStandardMaterial({ color: isSpoiled ? 0x4b5320 : 0x15803d, roughness: 0.55 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.19, 5), stemMat);
      sepal.position.set(Math.cos(a) * 0.08, 0.53, Math.sin(a) * 0.08);
      sepal.rotation.z = -Math.PI * 0.42;
      sepal.rotation.y = -a;
      group.add(sepal);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.14, 8), stemMat);
    stem.position.y = 0.59;
    stem.rotation.z = 0.22;
    group.add(stem);

    if (isSpoiled) addSpoiledAura(group, 0x84cc16, true, 0.22);
    group.userData.layerHeight = 0.070;
    group.userData.shadowRadius = 0.42;
    return group;
  }

  if (type === 'onion' || type === 'rottenOnion') {
    const isSpoiled = type === 'rottenOnion';
    const geo = new THREE.SphereGeometry(0.33, 24, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const tipStretch = y > 0.12 ? 1 + (y - 0.12) * 1.45 : 1.0;
      const tipPinch = y > 0.12 ? Math.max(0.28, 1 - (y - 0.12) * 2.1) : 1.0;
      pos.setXYZ(i, x * tipPinch, y * 0.92 * tipStretch, z * tipPinch);
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(
      geo,
      isSpoiled
        ? new THREE.MeshStandardMaterial({ color: 0x574c2c, roughness: 0.9 })
        : new THREE.MeshPhysicalMaterial({ map: tex.redOnionSkinMap, roughness: 0.24, clearcoat: 0.65 })
    );
    body.position.y = 0.30;
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    // Papery green/tan top sprout
    const sprout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.068, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: isSpoiled ? 0x3f4722 : 0x65a30d, roughness: 0.6 })
    );
    sprout.position.y = 0.66;
    sprout.rotation.z = 0.14;
    group.add(sprout);

    if (isSpoiled) addSpoiledAura(group, 0x84cc16, true, 0.24);
    group.userData.layerHeight = 0.068;
    group.userData.shadowRadius = 0.40;
    return group;
  }

  if (type === 'lettuce' || type === 'rottenLettuce') {
    const isSpoiled = type === 'rottenLettuce';
    const baseMat = new THREE.MeshPhysicalMaterial({
      map: isSpoiled ? null : tex.lettuceMap,
      color: isSpoiled ? 0x4b5320 : 0xffffff,
      roughness: isSpoiled ? 0.90 : 0.32,
      clearcoat: isSpoiled ? 0.0 : 0.36
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), baseMat);
    const pos = core.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = 1 + 0.14 * Math.sin(x * 16 + z * 14) * Math.cos(y * 14);
      pos.setXYZ(i, x * n * 1.08, y * n * 0.88, z * n * 1.08);
    }
    core.computeVertexNormals();
    core.position.y = 0.31;
    core.castShadow = core.receiveShadow = true;
    group.add(core);

    // Wrapping outer crisp leaves
    const leafMat = new THREE.MeshStandardMaterial({
      color: isSpoiled ? 0x3f4a1d : 0x22c55e,
      roughness: 0.38,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 1.15, 0.3, Math.PI * 0.65), leafMat);
      leaf.position.set(Math.cos(a) * 0.18, 0.30, Math.sin(a) * 0.18);
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.z = 0.35;
      group.add(leaf);
    }
    if (isSpoiled) addSpoiledAura(group, 0x84cc16, true, 0.25);
    group.userData.layerHeight = 0.092;
    group.userData.shadowRadius = 0.48;
    return group;
  }

  if (type === 'arugula' || type === 'spinach') {
    // Fresh tied farmer's market greens bunch
    const isSpinach = type === 'spinach';
    const leafColor = isSpinach ? 0x065f46 : 0x15803d;
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: leafColor,
      roughness: 0.24,
      clearcoat: isSpinach ? 0.58 : 0.30,
      side: THREE.DoubleSide
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.45 });
    const twineMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });

    // Tied stalk base
    const stalks = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.28, 12), stemMat);
    stalks.position.y = 0.15;
    stalks.rotation.z = 0.25;
    const twine = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 8, 18), twineMat);
    twine.rotation.x = Math.PI / 2;
    twine.position.set(-0.03, 0.16, 0);
    group.add(stalks, twine);

    // Blooming bouquet of fresh leaves above the twine
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const blade = new THREE.Mesh(
        new THREE.CircleGeometry(isSpinach ? 0.21 : 0.18, isSpinach ? 12 : 7),
        leafMat
      );
      blade.scale.set(isSpinach ? 1.15 : 1.55, isSpinach ? 0.92 : 0.60, 1);
      blade.position.set(Math.cos(a) * 0.20, 0.36 + (i % 3) * 0.07, Math.sin(a) * 0.20);
      blade.rotation.set(-0.75 + (i % 2) * 0.25, -a, 0.3);
      blade.castShadow = true;
      group.add(blade);
    }
    group.userData.layerHeight = 0.072;
    group.userData.shadowRadius = 0.44;
    return group;
  }

  if (type === 'lemon') {
    const geo = new THREE.SphereGeometry(0.28, 22, 16);
    geo.scale(1.42, 0.92, 0.92);
    const body = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        map: tex.lemonRindMap,
        normalMap: tex.lemonRindNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughness: 0.26,
        clearcoat: 0.48
      })
    );
    body.position.y = 0.26;
    body.rotation.y = 0.35;
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    const leaf = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35, side: THREE.DoubleSide })
    );
    leaf.scale.set(1.4, 0.65, 1);
    leaf.position.set(0.32, 0.38, 0.05);
    leaf.rotation.set(-0.6, 0.4, 0.45);
    group.add(leaf);

    group.userData.layerHeight = 0.058;
    group.userData.shadowRadius = 0.42;
    return group;
  }

  if (type === 'avocado') {
    const geo = new THREE.SphereGeometry(0.29, 22, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const pearTaper = y > 0 ? Math.max(0.55, 1 - y * 1.15) : 1.05;
      pos.setXYZ(i, x * pearTaper, y * 1.38, z * pearTaper * 0.92);
    }
    geo.computeVertexNormals();
    const avo = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.avocadoSkinMap,
        normalMap: tex.avocadoSkinNormal,
        normalScale: new THREE.Vector2(1.8, 1.8),
        roughness: 0.58
      })
    );
    avo.position.y = 0.34;
    avo.rotation.z = 0.28;
    avo.castShadow = avo.receiveShadow = true;
    group.add(avo);

    // Little halved accent glow or stem nub so it reads unmistakably as avocado
    const nub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 0.07, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.85 })
    );
    nub.position.set(-0.11, 0.71, 0);
    nub.rotation.z = 0.28;
    group.add(nub);

    group.userData.layerHeight = 0.068;
    group.userData.shadowRadius = 0.38;
    return group;
  }

  if (type === 'mushroom') {
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0xe7d9c7, roughness: 0.55 })
    );
    stalk.position.y = 0.16;
    stalk.castShadow = true;

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshPhysicalMaterial({ color: 0x8c6244, roughness: 0.32, clearcoat: 0.35 })
    );
    cap.scale.y = 0.85;
    cap.position.y = 0.28;
    cap.castShadow = cap.receiveShadow = true;

    const gill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.13, 0.04, 20),
      new THREE.MeshStandardMaterial({ color: 0x573c28, roughness: 0.78 })
    );
    gill.position.y = 0.27;
    group.add(stalk, cap, gill);

    group.userData.layerHeight = 0.066;
    group.userData.shadowRadius = 0.38;
    return group;
  }

  if (type === 'jalapeno') {
    const pts = [
      new THREE.Vector3(-0.34, 0.24, 0.06),
      new THREE.Vector3(-0.14, 0.18, 0.02),
      new THREE.Vector3(0.10, 0.16, -0.02),
      new THREE.Vector3(0.30, 0.26, -0.04)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const chiliMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.12, clearcoat: 0.95 });
    const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.125, 14, false), chiliMat);
    body.castShadow = true;

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.24, 14), chiliMat);
    tip.position.set(0.37, 0.31, -0.05);
    tip.rotation.z = -1.12;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.052, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65 })
    );
    stem.position.set(-0.39, 0.29, 0.07);
    stem.rotation.z = 0.95;
    group.add(body, tip, stem);

    group.userData.layerHeight = 0.058;
    group.userData.shadowRadius = 0.42;
    return group;
  }

  if (type === 'roastedPepper') {
    // Glossy whole ribbed red bell pepper
    const pepperMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.10, clearcoat: 0.96 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), pepperMat);
      lobe.scale.set(0.95, 1.38, 0.95);
      lobe.position.set(Math.cos(a) * 0.12, 0.30, Math.sin(a) * 0.12);
      lobe.castShadow = true;
      group.add(lobe);
    }
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.055, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 })
    );
    stem.position.y = 0.60;
    stem.rotation.z = 0.26;
    group.add(stem);

    group.userData.layerHeight = 0.068;
    group.userData.shadowRadius = 0.40;
    return group;
  }

  if (type === 'hashBrown') {
    // Whole earthy russet potato on the belt -> pops into crispy golden Hash Brown on arrival!
    const geo = new THREE.SphereGeometry(0.32, 22, 16);
    geo.scale(1.42, 0.84, 0.96);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const lump = 1 + 0.06 * Math.sin(x * 9 + z * 8) * Math.cos(y * 7);
      pos.setXYZ(i, x * lump, y * lump, z * lump);
    }
    geo.computeVertexNormals();
    const potato = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.potatoMap,
        normalMap: tex.potatoNormal,
        normalScale: new THREE.Vector2(1.5, 1.5),
        roughness: 0.82
      })
    );
    potato.position.y = 0.27;
    potato.rotation.y = 0.28;
    potato.castShadow = potato.receiveShadow = true;
    group.add(potato);

    group.userData.layerHeight = 0.132;
    group.userData.shadowRadius = 0.46;
    return group;
  }

  if (type === 'friedEgg') {
    // Whole brown farm egg nestled in a kraft market egg cup -> cracks into Fried Egg on landing!
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xc8a472, roughness: 0.88 })
    );
    cup.position.y = 0.09;
    cup.castShadow = true;

    const eggGeo = new THREE.SphereGeometry(0.23, 22, 18);
    const pos = eggGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const taper = y > 0 ? Math.max(0.65, 1 - y * 0.85) : 1.02;
      pos.setXYZ(i, x * taper, y * 1.32, z * taper);
    }
    eggGeo.computeVertexNormals();
    const egg = new THREE.Mesh(
      eggGeo,
      new THREE.MeshPhysicalMaterial({ color: 0xf4d6b0, roughness: 0.34, clearcoat: 0.35 })
    );
    egg.position.y = 0.34;
    egg.castShadow = egg.receiveShadow = true;
    group.add(cup, egg);

    group.userData.layerHeight = 0.105;
    group.userData.shadowRadius = 0.34;
    return group;
  }

  if (type === 'cheese' || type === 'swissCheese' || type === 'moldyCheese') {
    // Classic triangular supermarket cheese wedge -> slices cleanly onto the burger!
    const isSwiss = type === 'swissCheese';
    const isMoldy = type === 'moldyCheese';

    const shape = new THREE.Shape();
    shape.moveTo(-0.38, -0.26);
    shape.lineTo(0.40, -0.02);
    shape.lineTo(-0.34, 0.30);
    shape.closePath();

    const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments:
