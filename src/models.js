import * as THREE from 'three';
import { getLang, tIngredient } from './i18n.js';
import { isArtKey, getArtSprite, getArtChapter, HAZARD_KEYS, chapterLook } from './art.js';
import {
  createKitchenTextures,
  createThemeTextures,
  createContactShadowTexture,
  createFoodTextures,
  createSauceLabelTexture,
  createJarLabelTexture,
  clearLabelTextureCache,
  getBeltSpriteConfig,
  getStackSpriteConfig,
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
      opacity: 0.64,
      depthWrite: false
    });
    sharedShadowMatStack = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.44,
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

// Tight, uniform width band so all stacked burger layers line up cleanly edge-to-edge
const STACK_SPRITE_SPECS = {
  bottomBun:        { width: 1.15, maxH: 0.66, layerHeight: 0.125 },
  topBun:           { width: 1.16, maxH: 0.72, layerHeight: 0.175 },
  patty:            { width: 1.14, maxH: 0.70, layerHeight: 0.135 },
  chicken:          { width: 1.14, maxH: 0.70, layerHeight: 0.135 },
  sausage:          { width: 1.12, maxH: 0.66, layerHeight: 0.100 },
  fish:             { width: 1.14, maxH: 0.68, layerHeight: 0.130 },
  salmon:           { width: 1.13, maxH: 0.68, layerHeight: 0.130 },
  cheese:           { width: 1.16, maxH: 0.64, layerHeight: 0.062 },
  swissCheese:      { width: 1.16, maxH: 0.64, layerHeight: 0.062 },
  halloumi:         { width: 1.11, maxH: 0.66, layerHeight: 0.100 },
  bacon:            { width: 1.15, maxH: 0.64, layerHeight: 0.070 },
  friedEgg:         { width: 1.14, maxH: 0.66, layerHeight: 0.088 },
  onionRings:       { width: 1.12, maxH: 0.66, layerHeight: 0.095 },
  hashBrown:        { width: 1.13, maxH: 0.66, layerHeight: 0.110 },
  caramelizedOnion: { width: 1.11, maxH: 0.56, layerHeight: 0.060 },
  lettuce:          { width: 1.20, maxH: 0.66, layerHeight: 0.078 },
  arugula:          { width: 1.18, maxH: 0.65, layerHeight: 0.068 },
  spinach:          { width: 1.17, maxH: 0.65, layerHeight: 0.066 },
  pickles:          { width: 1.10, maxH: 0.62, layerHeight: 0.060 },
  tomato:           { width: 1.11, maxH: 0.62, layerHeight: 0.066 },
  onion:            { width: 1.10, maxH: 0.62, layerHeight: 0.064 },
  jalapeno:         { width: 1.10, maxH: 0.62, layerHeight: 0.060 },
  roastedPepper:    { width: 1.11, maxH: 0.62, layerHeight: 0.066 },
  lemon:            { width: 1.09, maxH: 0.60, layerHeight: 0.060 },
  avocado:          { width: 1.11, maxH: 0.64, layerHeight: 0.070 },
  mushroom:         { width: 1.10, maxH: 0.62, layerHeight: 0.064 },
  ketchup:          { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  mayo:             { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  mustard:          { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  ranch:            { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  bbq:              { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  sriracha:         { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  garlicMayo:       { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  honeyMustard:     { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  tartar:           { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  truffleMayo:      { width: 1.08, maxH: 0.56, layerHeight: 0.050 },
  spoiledSauce:     { width: 1.08, maxH: 0.58, layerHeight: 0.054 },
  burntPatty:       { width: 1.13, maxH: 0.68, layerHeight: 0.130 },
  burntBread:       { width: 1.15, maxH: 0.70, layerHeight: 0.170 },
  burntSausage:     { width: 1.11, maxH: 0.66, layerHeight: 0.100 },
  spoiledTomato:    { width: 1.10, maxH: 0.62, layerHeight: 0.066 },
  rottenLettuce:    { width: 1.16, maxH: 0.65, layerHeight: 0.074 },
  moldyCheese:      { width: 1.14, maxH: 0.64, layerHeight: 0.062 },
  rottenOnion:      { width: 1.10, maxH: 0.62, layerHeight: 0.064 },
  spoiledFish:      { width: 1.13, maxH: 0.68, layerHeight: 0.128 }
};

const SLICE_KEYS = new Set([
  'tomato', 'onion', 'lettuce', 'arugula', 'spinach', 'lemon', 'avocado',
  'mushroom', 'jalapeno', 'roastedPepper', 'pickles', 'caramelizedOnion',
  'cheese', 'swissCheese', 'halloumi', 'sausage',
  'spoiledTomato', 'rottenOnion', 'rottenLettuce', 'moldyCheese'
]);

const SEAR_KEYS = new Set([
  'patty', 'chicken', 'bacon', 'fish', 'salmon',
  'friedEgg', 'hashBrown', 'onionRings',
  'burntPatty', 'burntSausage', 'spoiledFish'
]);

const SPOILED_HAZARD_KEYS = new Set([
  ...HAZARD_KEYS,
  'spoiledTomato', 'rottenLettuce', 'moldyCheese', 'rottenOnion', 'spoiledSauce', 'spoiledFish'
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
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const angle = t * Math.PI * 5.2;
    const r = 0.055 + t * 0.34;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.036 + Math.sin(t * Math.PI) * 0.020, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.044, 8, false), material);
  grp.add(mesh);

  const dropGeo = new THREE.SphereGeometry(0.038, 6, 6);
  dropGeo.scale(1, 0.55, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const drop = new THREE.Mesh(dropGeo, material);
    drop.position.set(Math.cos(a) * 0.38, 0.026, Math.sin(a) * 0.38);
    grp.add(drop);
  }

  if (withBubbles) {
    const bubMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.22 });
    [[-0.15, 0.072, 0.09], [0.17, 0.084, -0.10], [0.02, 0.094, 0.17]].forEach(([bx, by, bz], idx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 + idx * 0.009, 6, 6), bubMat);
      b.position.set(bx, by, bz);
      grp.add(b);
    });
  }

  grp.scale.set(0.95, 1.0, 0.72);
  grp.position.z = -0.10;
  return grp;
}

function addSpoiledAura(group, colorHex, withFlies = false, heightOffset = 0.0) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.070 + i * 0.012, 6, 6), mat);
    s.name = `spoiledPuff_${i}`;
    s.position.set((Math.random() - 0.5) * 0.36, 0.22 + heightOffset + i * 0.15, (Math.random() - 0.5) * 0.36);
    group.add(s);
  }
  if (withFlies) {
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (let f = 0; f < 2; f++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.034, 5, 5), flyMat);
      fly.name = `spoiledFly_${f}`;
      fly.userData.phase = f * 3.1;
      fly.userData.baseY = 0.30 + heightOffset;
      group.add(fly);
    }
  }
}

/**
 * Unlit vibrant food sprite material: zero lighting/HDRI overhead on mobile GPUs
 * while boosting vibrance & warm contrast so every ingredient pops off the belt.
 */
function createVibrantSpriteMaterial(texture) {
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false
  });

  mat.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes('#include <map_fragment>')) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec3 sCol = pow(max(diffuseColor.rgb, vec3(0.0001)), vec3(0.454545));
      float sLuma = dot(sCol, vec3(0.2126, 0.7152, 0.0722));
      float sSat = max(sCol.r, max(sCol.g, sCol.b)) - min(sCol.r, min(sCol.g, sCol.b));
      float vibBoost = 1.0 + 0.40 * (1.0 - sSat * 0.40);
      sCol = mix(vec3(sLuma), sCol, vibBoost);
      sCol = (sCol - 0.5) * 1.08 + 0.5;
      sCol *= vec3(1.03, 1.01, 0.96);
      diffuseColor.rgb = pow(clamp(sCol, 0.0001, 1.0), vec3(2.2));`
    );
  };
  mat.customProgramCacheKey = () => 'vibrant-food-sprite-v2';
  return mat;
}

function buildBeltSpriteStandee(type, spriteCfg) {
  const group = new THREE.Group();
  const isBottleOrJar = Boolean(SAUCE_BOTTLE_STYLES[type]) || type === 'pickles' || type === 'caramelizedOnion';
  const isJoker = type === 'jokerTime' || type === 'jokerTurbo' || type === 'jokerClean';

  const baseH = typeof spriteCfg.height === 'number'
    ? spriteCfg.height
    : (isBottleOrJar ? 1.34 : 1.22);

  const scaleMult = spriteCfg.scale || 1.0;
  let cardH = baseH * scaleMult;
  let cardW = cardH * spriteCfg.aspect;

  const maxW = 1.45 * scaleMult; // lanes are 1.5 apart
  if (cardW > maxW) {
    const shrink = maxW / cardW;
    cardW *= shrink;
    cardH *= shrink;
  }

  const mat = createVibrantSpriteMaterial(spriteCfg.texture);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), mat);

  if (isJoker) {
    const spinRoot = new THREE.Group();
    spinRoot.name = 'jokerSpinRoot';
    spinRoot.position.y = cardH * 0.5 + 0.14 + (spriteCfg.yOffset || 0);
    card.rotation.x = -0.34;
    spinRoot.add(card);
    group.add(spinRoot);
    group.userData.isJoker = true;
  } else {
    card.position.y = cardH * 0.48 + 0.03 + (spriteCfg.yOffset || 0);
    card.rotation.x = -0.34;
    group.add(card);
  }

  if (type.startsWith('burnt')) {
    addSpoiledAura(group, 0x262626, false, 0.22);
  } else if (SPOILED_HAZARD_KEYS.has(type)) {
    addSpoiledAura(group, 0x84cc16, true, 0.24);
  }

  // Pulsing red ring so hazards can't be mistaken for ingredients
  if (HAZARD_KEYS.includes(type)) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.73, 28),
      new THREE.MeshBasicMaterial({ color: 0xff1f1f, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })
    );
    ring.name = 'hazardRing';
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);
  }

  group.userData.layerHeight = 0.09;
  group.userData.shadowRadius = Math.max(0.40, Math.min(0.62, cardW * 0.48));
  group.userData.isBeltSprite = true;
  return group;
}

function buildStackSpriteLayer(type, spriteCfg) {
  const group = new THREE.Group();
  const spec = STACK_SPRITE_SPECS[type] || { width: 1.12, maxH: 0.66, layerHeight: 0.075 };
  const scaleMult = spriteCfg.scale || 1.0;

  const cardW = (typeof spriteCfg.width === 'number' ? spriteCfg.width : spec.width) * scaleMult;
  const naturalH = cardW / Math.max(0.45, spriteCfg.aspect || 1.0);
  const maxH = (spec.maxH || 0.68) * scaleMult;
  const cardH = Math.min(naturalH, maxH);

  const tilt = 0.42;
  const mat = createVibrantSpriteMaterial(spriteCfg.texture);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), mat);
  card.rotation.x = -tilt;
  card.position.y = (cardH * 0.5) * Math.cos(tilt) + (spriteCfg.yOffset || 0);
  card.position.z = -(cardH * 0.5) * Math.sin(tilt);
  group.add(card);

  if (type.startsWith('burnt')) {
    addSpoiledAura(group, 0x262626, false, 0.08);
  } else if (SPOILED_HAZARD_KEYS.has(type)) {
    addSpoiledAura(group, 0x84cc16, true, 0.08);
  }

  group.userData.layerHeight = typeof spriteCfg.layerHeight === 'number'
    ? spriteCfg.layerHeight
    : spec.layerHeight;
  group.userData.shadowRadius = Math.max(0.48, Math.min(0.62, cardW * 0.50));
  group.userData.isStackSprite = true;
  return group;
}

// --- Reusable Shared Sculpted Bottle & Jar Geometries (Fallback Only) ---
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
  sharedBottleLatheGeo = new THREE.LatheGeometry(pts, 20);
  return sharedBottleLatheGeo;
}

function buildMarketSauceBottle(sauceKey) {
  const style = SAUCE_BOTTLE_STYLES[sauceKey] || SAUCE_BOTTLE_STYLES.ketchup;
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: style.body,
    roughness: 0.26,
    metalness: 0.04
  });
  const body = new THREE.Mesh(getBottleBodyGeometry(), bodyMat);
  group.add(body);

  const labelTex = createSauceLabelTexture(sauceKey, tIngredient(sauceKey, true), style);
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.36 });
  const labelSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.42, 20, 1, true), labelMat);
  labelSleeve.position.y = 0.31;
  group.add(labelSleeve);

  const capMat = new THREE.MeshStandardMaterial({ color: style.cap, roughness: 0.30 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.138, 0.09, 16), capMat);
  collar.position.y = 0.78;
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 14), capMat);
  nozzle.position.y = 0.92;
  group.add(collar, nozzle);

  if (style.hazard) {
    const oozeMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x365314, emissiveIntensity: 0.4, roughness: 0.18 });
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), oozeMat);
    drip.scale.set(1.1, 1.5, 1.1);
    drip.position.set(0.09, 0.74, 0.12);
    group.add(drip);
    addSpoiledAura(group, 0x84cc16, true, 0.35);
  }

  group.userData.layerHeight = 0.056;
  group.userData.shadowRadius = 0.36;
  return group;
}

function buildMarketGlassJar(jarKey, fillHex, lidHex, labelStyle) {
  const group = new THREE.Group();
  const contentMat = new THREE.MeshStandardMaterial({ color: fillHex, roughness: 0.36 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.50, 16), contentMat);
  core.position.y = 0.30;
  group.add(core);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    transparent: true,
    opacity: 0.36
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.29, 0.58, 18), glassMat);
  glass.position.y = 0.31;
  group.add(glass);

  const labelTex = createJarLabelTexture(jarKey, tIngredient(jarKey, true), labelStyle);
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.306, 0.306, 0.28, 20, 1, true),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.38 })
  );
  label.position.y = 0.30;
  group.add(label);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.26, 0.11, 18),
    new THREE.MeshStandardMaterial({ color: lidHex, metalness: 0.65, roughness: 0.28 })
  );
  lid.position.y = 0.65;
  group.add(lid);

  group.userData.layerHeight = 0.068;
  group.userData.shadowRadius = 0.40;
  return group;
}

function buildWholeMarketTemplate(type) {
  if (SAUCE_BOTTLE_STYLES[type]) return buildMarketSauceBottle(type);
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
  return null;
}

function buildJokerTokenTemplate(type) {
  const group = new THREE.Group();
  const spinRoot = new THREE.Group();
  spinRoot.name = 'jokerSpinRoot';
  spinRoot.position.y = 0.42;
  group.add(spinRoot);

  if (type === 'jokerTime') {
    const greenMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.25
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.22
    });
    const faceMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const handMat = new THREE.MeshBasicMaterial({ color: 0x14532d });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 18), greenMat);
    body.rotation.x = Math.PI / 2;
    spinRoot.add(body);

    [-0.075, 0.075].forEach((zOff) => {
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.012, 18), faceMat);
      face.rotation.x = Math.PI / 2;
      face.position.z = zOff;
      spinRoot.add(face);

      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.15, 0.018), handMat);
      h1.position.set(0, 0.06, zOff + (zOff > 0 ? 0.008 : -0.008));
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.034, 0.018), handMat);
      h2.position.set(0.05, 0, zOff + (zOff > 0 ? 0.008 : -0.008));
      spinRoot.add(h1, h2);
    });

    [-0.22, 0.22].forEach((bx) => {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), goldMat);
      bell.position.set(bx, 0.28, 0);
      bell.rotation.z = bx < 0 ? 0.45 : -0.45;
      spinRoot.add(bell);
    });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.032, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    ring.name = 'jokerHaloRing';
    group.add(ring);
  } else if (type === 'jokerTurbo') {
    const boltMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xea580c,
      emissiveIntensity: 0.85,
      roughness: 0.20,
      metalness: 0.50
    });

    const shape = new THREE.Shape();
    shape.moveTo(0.08, 0.36);
    shape.lineTo(-0.22, 0.02);
    shape.lineTo(-0.02, 0.02);
    shape.lineTo(-0.14, -0.36);
    shape.lineTo(0.24, -0.01);
    shape.lineTo(0.04, -0.01);
    shape.closePath();

    const boltGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 2
    });
    boltGeo.center();
    spinRoot.add(new THREE.Mesh(boltGeo, boltMat));

    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.024, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    orbit.rotation.set(0.65, 0.4, 0);
    spinRoot.add(orbit);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.032, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    ring.name = 'jokerHaloRing';
    group.add(ring);
  } else {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0284c7,
      emissiveIntensity: 0.90,
      roughness: 0.14,
      metalness: 0.25
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    core.scale.set(1.0, 1.32, 1.0);
    spinRoot.add(core);

    const starMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), starMat);
      star.position.set(Math.cos(a) * 0.36, Math.sin(a * 2) * 0.14, Math.sin(a) * 0.36);
      spinRoot.add(star);
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.032, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    ring.name = 'jokerHaloRing';
    group.add(ring);
  }

  group.userData.layerHeight = 0.55;
  group.userData.shadowRadius = 0.52;
  group.userData.isJoker = true;
  return group;
}

function buildFoodTemplate(type, slot = 'stack') {
  if (isArtKey(type)) {
    const art = getArtSprite(type, slot);
    if (art) {
      if (slot === 'belt') return buildBeltSpriteStandee(type, art);
      // Narrow tall pictures instead of squashing them.
      const spec = STACK_SPRITE_SPECS[type] || { width: 1.12, maxH: 0.66 };
      return buildStackSpriteLayer(type, { ...art, width: Math.min(spec.width, spec.maxH * art.aspect) });
    }
  }

  const customGlb = getCustomModelClone(type, slot);
  if (customGlb) {
    if (type.startsWith('burnt')) addSpoiledAura(customGlb, 0x262626, false);
    if (SPOILED_HAZARD_KEYS.has(type)) {
      addSpoiledAura(customGlb, 0x84cc16, true, slot === 'belt' ? 0.24 : 0.0);
    }
    if (!customGlb.userData.shadowRadius) customGlb.userData.shadowRadius = 0.55;
    if (type === 'jokerTime' || type === 'jokerTurbo' || type === 'jokerClean') {
      customGlb.userData.isJoker = true;
    }
    return customGlb;
  }

  if (slot === 'belt') {
    const spriteCfg = getBeltSpriteConfig(type);
    if (spriteCfg) {
      return buildBeltSpriteStandee(type, spriteCfg);
    }
  } else {
    const stackSpriteCfg = getStackSpriteConfig(type);
    if (stackSpriteCfg) {
      return buildStackSpriteLayer(type, stackSpriteCfg);
    }
  }

  if (type === 'jokerTime' || type === 'jokerTurbo' || type === 'jokerClean') {
    return buildJokerTokenTemplate(type);
  }

  if (slot === 'belt') {
    const marketMesh = buildWholeMarketTemplate(type);
    if (marketMesh) return marketMesh;
  }

  // Lightweight 3D fallback if a sprite is ever missing
  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.11;
  let shadowRadius = 0.54;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.50, 0.45, 0.18, 22),
      new THREE.MeshStandardMaterial({ map: tex.bunMap, roughness: 0.48 })
    );
    mesh.position.y = 0.09;
    group.add(mesh);
    height = 0.14;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.51, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.bunMap, roughness: 0.34 })
    );
    dome.scale.y = 0.62;
    group.add(dome);
    height = 0.18;
  } else if (SAUCE_BOTTLE_STYLES[type]) {
    const col = SAUCE_BOTTLE_STYLES[type].burstHex;
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: col, roughness: 0.18 }), type === 'spoiledSauce'));
    height = 0.052;
  } else {
    const col = INGREDIENT_BURST_COLORS[type] || 0xd97706;
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.10, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
    );
    disc.position.y = 0.05;
    group.add(disc);
    height = 0.10;
  }

  group.userData.layerHeight = height;
  group.userData.shadowRadius = shadowRadius;
  return group;
}

export function createFoodMesh(type, options = {}) {
  const withShadow = options.withShadow !== false;
  const stacked = Boolean(options.stacked);
  const slot = stacked ? 'stack' : 'belt';
  const lang = getLang();
  const cacheKey = `${type}:${slot}:${lang}:${getArtChapter()}`;

  let template = foodTemplateCache.get(cacheKey);
  if (!template) {
    template = buildFoodTemplate(type, slot);
    foodTemplateCache.set(cacheKey, template);
  }

  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  clone.userData.shadowRadius = template.userData.shadowRadius || 0.54;
  clone.userData.isJoker = Boolean(template.userData.isJoker);
  clone.userData.isBeltSprite = Boolean(template.userData.isBeltSprite);
  clone.userData.isStackSprite = Boolean(template.userData.isStackSprite);

  const puffs = [];
  const flies = [];
  clone.traverse((child) => {
    if (child.name && child.name.startsWith('spoiledPuff_')) {
      puffs.push(child);
    } else if (child.name && child.name.startsWith('spoiledFly_')) {
      flies.push(child);
    } else if (child.name === 'jokerSpinRoot') {
      clone.userData.jokerSpinRoot = child;
    } else if (child.name === 'jokerHaloRing') {
      clone.userData.jokerHaloRing = child;
    }
  });
  if (puffs.length > 0) clone.userData.spoiledPuffs = puffs;
  if (flies.length > 0) clone.userData.flies = flies;

  // Lightweight contact shadow disc replaces expensive real-time shadow maps
  const addDisc = withShadow && (!stacked || type === 'bottomBun' || !clone.userData.isStackSprite);
  if (addDisc) {
    const r = clone.userData.shadowRadius;
    const disc = new THREE.Mesh(contactShadowGeo, getContactShadowMat(stacked));
    disc.scale.set(r * 2, r * 2, 1);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.009;
    clone.add(disc);
    clone.userData.contactShadow = disc;
  }

  return clone;
}

export function clearFoodTemplateCache() {
  foodTemplateCache.clear();
  clearLabelTextureCache();
}

// =========================================================================
// 10 GPU-OPTIMIZED 3D KITCHEN ARCHITECTURES (1 per 20-level chapter)
// =========================================================================

function buildArchitectureGroup(arch, wallMat, steelMat, darkSteelMat, checkerMap) {
  const grp = new THREE.Group();
  const backZ = -14.35;
  const animParts = [];

  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.22 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.68 });
  const woodLightMat = new THREE.MeshStandardMaterial({ color: 0xc99c66, roughness: 0.60 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.34
  });

  if (arch === 'foodTruck') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const skyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.3),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    skyBackdrop.position.set(0, 3.05, backZ + 0.08);
    grp.add(skyBackdrop);

    const hatchFrameTop = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.24, 0.35), steelMat);
    hatchFrameTop.position.set(0, 4.25, backZ + 0.20);
    const hatchSill = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.20, 0.85), steelMat);
    hatchSill.position.set(0, 1.85, backZ + 0.45);
    grp.add(hatchFrameTop, hatchSill);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.14, 2.2),
      new THREE.MeshStandardMaterial({ map: checkerMap, roughness: 0.65 })
    );
    awning.position.set(0, 4.75, backZ + 1.25);
    awning.rotation.x = 0.30;
    grp.add(awning);

    const menuBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.35),
      new THREE.MeshBasicMaterial({ map: createMenuBoardTexture() })
    );
    menuBoard.position.set(-4.55, 3.65, backZ + 0.14);
    grp.add(menuBoard);

    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
    [0, 1].forEach((cIdx) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.9), crateMat);
      crate.position.set(4.7, 0.55 + cIdx * 0.74, backZ + 0.9);
      crate.rotation.y = cIdx * 0.15;
      grp.add(crate);
    });

    [-3.4, -1.7, 0, 1.7, 3.4].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), warmBulbMat);
      b.position.set(bx, 5.15, -7.2);
      grp.add(b);
    });
  } else if (arch === 'retroDiner') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const pinkNeon = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const cyanNeon = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
    const n1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 13.0, 10), pinkNeon);
    n1.rotation.z = Math.PI / 2;
    n1.position.set(0, 5.25, backZ + 0.25);
    const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 13.0, 10), cyanNeon);
    n2.rotation.z = Math.PI / 2;
    n2.position.set(0, 4.95, backZ + 0.25);
    grp.add(n1, n2);

    const boothMat = new THREE.MeshStandardMaterial({ map: createDinerBoothTexture(), roughness: 0.34 });
    [-4.3, 4.3].forEach((bx) => {
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 0.42), boothMat);
      seatBack.position.set(bx, 1.65, backZ + 0.55);
      const chromeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.45, 10), steelMat);
      chromeTop.rotation.z = Math.PI / 2;
      chromeTop.position.set(bx, 2.46, backZ + 0.55);
      grp.add(seatBack, chromeTop);
    });

    const jukeBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.2, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 })
    );
    jukeBody.position.set(-5.0, 1.3, -9.8);
    const jukeArch = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 10, 20, Math.PI), pinkNeon);
    jukeArch.position.set(-5.0, 2.38, -9.35);
    grp.add(jukeBody, jukeArch);

    const redVinyl = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.30 });
    [-10.2, -7.8, -5.4].forEach((sz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 1.05, 10), steelMat);
      leg.position.set(5.0, 0.55, sz);
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 16), redVinyl);
      cushion.position.set(5.0, 1.15, sz);
      grp.add(leg, cushion);
    });
  } else if (arch === 'coastalPier') {
    const oceanBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14),
      new THREE.MeshBasicMaterial({ map: createOceanHorizonTexture() })
    );
    oceanBackdrop.position.set(0, 4.2, backZ - 1.2);
    grp.add(oceanBackdrop);

    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe7d3a7, roughness: 0.9 });
    [-5.6, -3.3, -1.1, 1.1, 3.3, 5.6].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 10), woodDarkMat);
      post.position.set(px, 1.6, backZ + 0.3);
      grp.add(post);
    });
    const topRope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 11.8, 8), ropeMat);
    topRope.rotation.z = Math.PI / 2;
    topRope.position.set(0, 2.75, backZ + 0.35);
    grp.add(topRope);

    [-11.5, -7.5, -3.5].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.28, 0.32), woodLightMat);
      beam.position.set(0, 5.85, bz);
      grp.add(beam);
    });

    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    [-5.0, 5.0].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 6.2, 10), woodDarkMat);
      post.position.set(bx, 3.0, -7.8);
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 10, 18), buoyMat);
      buoy.position.set(bx, 2.85, -7.45);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.135, 8, 8, 0.55), whiteMat);
      stripe.position.set(bx, 2.85, -7.45);
      grp.add(post, buoy, stripe);
    });
  } else if (arch === 'smokehouse') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const ovenMound = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.9, 3.2, 18, 1, false, 0, Math.PI),
      wallMat
    );
    ovenMound.rotation.y = -Math.PI / 2;
    ovenMound.position.set(0, 2.4, backZ + 0.1);
    grp.add(ovenMound);

    const fireGlowMat = new THREE.MeshBasicMaterial({ map: createOvenFireTexture() });
    const fireMouth = new THREE.Mesh(new THREE.CircleGeometry(1.45, 18, 0, Math.PI), fireGlowMat);
    fireMouth.position.set(0, 1.85, backZ + 0.65);
    grp.add(fireMouth);
    animParts.push({ kind: 'firePulse', mesh: fireMouth });

    const ovenArchRing = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.24, 10, 18, Math.PI), darkSteelMat);
    ovenArchRing.position.set(0, 1.85, backZ + 0.68);
    grp.add(ovenArchRing);

    const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
    [-4.5, 4.5].forEach((lx) => {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3 - (row % 2); col++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 1.25, 8), logMat);
          log.rotation.x = Math.PI / 2;
          log.position.set(lx + (col - 1) * 0.42 + (row % 2) * 0.21, 0.45 + row * 0.36, backZ + 0.85);
          grp.add(log);
        }
      }
    });

    const emberMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
    [-10.5, -6.2, -1.8].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.34, 0.34), darkSteelMat);
      beam.position.set(0, 5.75, bz);
      grp.add(beam);

      [-2.8, 2.8].forEach((px) => {
        const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.46, 8), emberMat);
        cage.position.set(px, 5.15, bz);
        grp.add(cage);
      });
    });
  } else if (arch === 'tokyoIzakaya') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const kanjiMat = new THREE.MeshBasicMaterial({ map: createTokyoAlleySignTexture() });
    [-4.6, 4.6].forEach((kx) => {
      const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.1, 0.16), kanjiMat);
      signBox.position.set(kx, 3.3, backZ + 0.35);
      grp.add(signBox);
    });

    const norenMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.78 });
    for (let i = -2; i <= 2; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 0.06), norenMat);
      panel.position.set(i * 1.32, 4.95, backZ + 0.95);
      grp.add(panel);
    }

    const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
    const amberLanternMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    [-10.8, -7.0, -3.2].forEach((lz, rowIdx) => {
      [-3.2, 0, 3.2].forEach((lx, colIdx) => {
        const lanGrp = new THREE.Group();
        lanGrp.position.set(lx, 5.25, lz);
        const body = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 12, 10),
          (rowIdx + colIdx) % 2 === 0 ? redLanternMat : amberLanternMat
        );
        body.scale.set(0.88, 1.32, 0.88);
        const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.08, 10), darkSteelMat);
        capTop.position.y = 0.45;
        const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.08, 10), darkSteelMat);
        capBot.position.y = -0.45;
        lanGrp.add(body, capTop, capBot);
        grp.add(lanGrp);
        animParts.push({ kind: 'lanternSway', mesh: lanGrp, phase: rowIdx * 1.3 + colIdx * 0.9 });
      });
    });
  } else if (arch === 'industrialLoft') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    [-3.8, 3.8].forEach((dx) => {
      const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 18, 12), steelMat);
      duct.rotation.x = Math.PI / 2;
      duct.position.set(dx, 6.0, -5.5);
      grp.add(duct);
    });

    [-4.3, 4.3].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.14), darkSteelMat);
      frame.position.set(wx, 3.4, backZ + 0.12);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), glassMat);
      pane.position.set(wx, 3.4, backZ + 0.20);
      grp.add(frame, pane);
    });

    const rackBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.10, 0.85), darkSteelMat);
    rackBar.position.set(0, 5.25, -9.0);
    grp.add(rackBar);

    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97736, metalness: 0.85, roughness: 0.22 });
    [-2.0, -1.0, 0, 1.0, 2.0].forEach((px, idx) => {
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.28 + (idx % 2) * 0.06, 0.24, 0.14, 14), copperMat);
      pan.rotation.x = Math.PI / 2;
      pan.position.set(px, 4.72, -9.0);
      grp.add(pan);
    });
  } else if (arch === 'parisianBistro') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    [-4.3, 0, 4.3].forEach((ax) => {
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.10, 10, 18, Math.PI), brassMat);
      archRing.position.set(ax, 3.85, backZ + 0.18);
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), brassMat);
      pillarL.position.set(ax - 1.15, 2.5, backZ + 0.18);
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), brassMat);
      pillarR.position.set(ax + 1.15, 2.5, backZ + 0.18);
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.65), glassMat);
      mirror.position.set(ax, 2.55, backZ + 0.14);
      grp.add(archRing, pillarL, pillarR, mirror);
    });

    const bottleGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.22 });
    const bottleAmber = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22 });
    [-4.3, 4.3].forEach((sx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.55), brassMat);
      shelf.position.set(sx, 2.0, backZ + 0.45);
      grp.add(shelf);
      for (let b = -3; b <= 3; b++) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.075, 0.42, 8),
          b % 2 === 0 ? bottleGreen : bottleAmber
        );
        bottle.position.set(sx + b * 0.27, 2.25, backZ + 0.48);
        grp.add(bottle);
      }
    });

    const globeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    [-9.5, -5.0].forEach((gz) => {
      [-2.8, 0, 2.8].forEach((gx) => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), brassMat);
        rod.position.set(gx, 6.0, gz);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), globeMat);
        globe.position.set(gx, 5.05, gz);
        grp.add(rod, globe);
      });
    });
  } else if (arch === 'sunsetRooftop') {
    const skylineBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14),
      new THREE.MeshBasicMaterial({ map: createSunsetSkylineTexture() })
    );
    skylineBackdrop.position.set(0, 4.3, backZ - 1.2);
    grp.add(skylineBackdrop);

    const glassRail = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.85, 0.08), glassMat);
    glassRail.position.set(0, 1.55, backZ + 0.35);
    const railCap = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.10, 0.16), steelMat);
    railCap.position.set(0, 2.52, backZ + 0.35);
    grp.add(glassRail, railCap);

    [-5.8, -2.9, 0, 2.9, 5.8].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.14), darkSteelMat);
      post.position.set(px, 1.55, backZ + 0.36);
      grp.add(post);
    });

    const planterMat = new THREE.MeshStandardMaterial({ color: 0xc25938, roughness: 0.65 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.52 });
    [-5.2, 5.2].forEach((px) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.85, 10), planterMat);
      pot.position.set(px, 0.65, -8.5);
      const tree = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.1, 10), leafMat);
      tree.position.set(px, 2.05, -8.5);
      grp.add(pot, tree);
    });

    [-11.2, -7.4, -3.6].forEach((bz) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.20, 0.24), woodDarkMat);
      slat.position.set(0, 5.85, bz);
      grp.add(slat);
      for (let bx = -4.2; bx <= 4.2; bx += 1.4) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), warmBulbMat);
        bulb.position.set(bx, 5.55 - Math.cos((bx / 4.2) * 1.2) * 0.25, bz + 0.15);
        grp.add(bulb);
      }
    });
  } else if (arch === 'obsidianSteakhouse') {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.26, metalness: 0.35 });
    [-5.2, 5.2].forEach((cx) => {
      [-12.2, -7.2, -2.2].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 7.6, 12), pillarMat);
        col.position.set(cx, 3.6, cz);
        const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.44, 0.26, 12), brassMat);
        capTop.position.set(cx, 5.9, cz);
        const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 16), brassMat);
        midBand.rotation.x = Math.PI / 2;
        midBand.position.set(cx, 2.8, cz);
        grp.add(col, capTop, midBand);
      });
    });

    const vaultGlow = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28 });
    [-3.8, 3.8].forEach((vx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.24), brassMat);
      frame.position.set(vx, 3.1, backZ + 0.20);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 3.35), vaultGlow);
      glow.position.set(vx, 3.1, backZ + 0.34);
      grp.add(frame, glow);
    });
  } else {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), wallMat);
    backWall.position.set(0, 4.0, backZ);
    grp.add(backWall);

    [-7.2, 7.2].forEach((sx, idx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
      side.position.set(sx, 4.0, -3.0);
      side.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(side);
    });

    const whiteMarbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
    [-5.2, 5.2].forEach((cx) => {
      [-12.2, -7.2, -2.2].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 7.6, 14), whiteMarbleMat);
        col.position.set(cx, 3.6, cz);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.30, 1.15), brassMat);
        cap.position.set(cx, 6.0, cz);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 16), brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(cx, 5.75, cz);
        grp.add(col, cap, ring);
      });
    });

    const chandelier = new THREE.Group();
    chandelier.position.set(0, 5.35, -7.6);
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    [
      { r: 1.45, y: 0.25, count: 10 },
      { r: 0.92, y: -0.25, count: 6 }
    ].forEach(({ r, y, count }) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 24), brassMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y;
      chandelier.add(hoop);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crystalMat);
        drop.scale.set(0.75, 1.45, 0.75);
        drop.position.set(Math.cos(a) * r, y - 0.16, Math.sin(a) * r);
        chandelier.add(drop);
      }
    });
    grp.add(chandelier);
    animParts.push({ kind: 'chandelierSpin', mesh: chandelier });

    const passArch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.18, 10, 24, Math.PI), brassMat);
    passArch.position.set(0, 2.75, backZ + 0.65);
    grp.add(passArch);
  }

  grp.userData.animParts = animParts;
  return grp;
}

export function buildKitchenEnvironment(scene, lanes, initialTheme = null, initialArch = 'foodTruck') {
  const tex = createKitchenTextures(initialTheme);

  const steelMat = new THREE.MeshStandardMaterial({
    color: initialTheme?.metalColor ?? 0xe8dfd2,
    normalMap: tex.steelNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    metalness: initialTheme?.metalMetalness ?? 0.76,
    roughness: initialTheme?.metalRoughness ?? 0.26
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x26211e,
    metalness: 0.78,
    roughness: 0.32
  });
  // StandardMaterial instead of PhysicalMaterial removes expensive clearcoat passes on mobile GPUs
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.tileMap,
    normalMap: tex.tileNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.36,
    metalness: 0.06
  });

  const laneSpacing = lanes.length >= 2 ? Math.abs(lanes[1] - lanes[0]) : 1.50;
  const beltWidth = laneSpacing * lanes.length;
  const beltLength = 16.4;
  const beltStartZ = -13.70;
  const beltEndZ = 2.70;
  const beltCenterZ = (beltStartZ + beltEndZ) * 0.5;

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(beltWidth + 0.56, 1.35, beltLength + 0.25),
    darkSteelMat
  );
  chassis.position.set(0, -0.72, beltCenterZ);
  scene.add(chassis);

  const beltMat = new THREE.MeshStandardMaterial({
    map: tex.beltMap,
    normalMap: tex.beltNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex.beltRoughness,
    color: 0xfff0db,
    roughness: 0.84,
    metalness: 0.18
  });

  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(beltWidth, 0.14, beltLength), beltMat);
  beltMesh.position.set(0, 0.07, beltCenterZ);
  scene.add(beltMesh);

  const laneDividerMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const dividerGeo = new THREE.PlaneGeometry(0.055, beltLength - 0.15);
  for (let i = 0; i < lanes.length - 1; i++) {
    const midX = (lanes[i] + lanes[i + 1]) * 0.5;
    const strip = new THREE.Mesh(dividerGeo, laneDividerMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(midX, 0.148, beltCenterZ);
    scene.add(strip);
  }

  // Fewer, cleanly spaced slats reduce draw calls while preserving conveyor motion cues
  const slatCount = 18;
  const slatSpacing = beltLength / slatCount;
  const slatGeo = new THREE.BoxGeometry(beltWidth - 0.10, 0.022, 0.11);
  const slatMat = new THREE.MeshStandardMaterial({
    color: initialTheme?.beltSlatColor ?? 0x352c26,
    metalness: 0.50,
    roughness: 0.36
  });
  const beltSlats = [];
  for (let i = 0; i < slatCount; i++) {
    const slat = new THREE.Mesh(slatGeo, slatMat);
    slat.position.set(0, 0.144, beltStartZ + i * slatSpacing);
    scene.add(slat);
    beltSlats.push(slat);
  }

  const frontRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, beltWidth + 0.14, 16),
    steelMat
  );
  frontRoller.rotation.z = Math.PI / 2;
  frontRoller.position.set(0, 0.075, beltEndZ + 0.02);
  scene.add(frontRoller);

  const dropPitBottom = new THREE.Mesh(
    new THREE.PlaneGeometry(beltWidth + 0.45, 1.25),
    new THREE.MeshBasicMaterial({ map: createDropGapTexture() })
  );
  dropPitBottom.rotation.x = -Math.PI / 2;
  dropPitBottom.position.set(0, -0.64, beltEndZ + 0.62);
  scene.add(dropPitBottom);

  const railGlowMat = new THREE.MeshBasicMaterial({
    color: initialTheme?.railGlowColor ?? 0xf59e0b
  });
  const railGlowStrips = [];

  [-(beltWidth * 0.5 + 0.09), beltWidth * 0.5 + 0.09].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, beltLength + 0.24), steelMat);
    rail.position.set(x, 0.15, beltCenterZ);
    scene.add(rail);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, beltLength + 0.26), darkSteelMat);
    bumper.position.set(x, 0.03, beltCenterZ);
    scene.add(bumper);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, beltLength + 0.16), railGlowMat);
    glowStrip.position.set(x, 0.315, beltCenterZ);
    glowStrip.visible = (initialTheme?.railGlowIntensity ?? 0.28) > 0.01;
    scene.add(glowStrip);
    railGlowStrips.push(glowStrip);
  });

  const laneHighlightMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(laneSpacing * 0.88, 1.95),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    })
  );
  laneHighlightMesh.rotation.x = -Math.PI / 2;
  laneHighlightMesh.position.set(0, 0.162, 1.75);
  laneHighlightMesh.visible = false;
  scene.add(laneHighlightMesh);

  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.45, 16), steelMat);
    chute.position.set(laneX, 2.38, -13.50);
    chute.rotation.x = 0.28;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.042, 8, 16), darkSteelMat);
    lip.position.set(laneX, 1.70, -13.28);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  const brandSignMat = new THREE.MeshBasicMaterial({
    map: createBrandSignTexture('SOKAK YEMEK KAMYONU', initialTheme)
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 0.92), brandSignMat);
  brandSign.position.set(0, 4.15, -12.60);
  scene.add(brandSign);

  const archCache = new Map();
  let activeArchGroup = null;

  function ensureArchVisible(archKey) {
    const key = archKey || 'foodTruck';
    if (activeArchGroup && activeArchGroup.userData.archKey === key) return;

    if (activeArchGroup) activeArchGroup.visible = false;
    let grp = archCache.get(key);
    if (!grp) {
      grp = buildArchitectureGroup(key, wallMat, steelMat, darkSteelMat, tex.checkerMap);
      grp.userData.archKey = key;
      scene.add(grp);
      archCache.set(key, grp);
    }
    grp.visible = true;
    activeArchGroup = grp;
  }

  ensureArchVisible(initialArch);

  const warmWhiteRef = new THREE.Color(0xfff0d8);
  const tmpBeltTint = new THREE.Color();

  return {
    beltTexture: tex.beltMap,
    beltNormal: tex.beltNormal,
    beltRoughness: tex.beltRoughness,
    frontRoller,
    laneHighlightMesh,
    trashTargetPos: new THREE.Vector3(4.55, 0.45, 4.10),
    serveTargetPos: new THREE.Vector3(-4.55, 0.35, 4.25),
    activeThemeId: -1,
    activeSignTitle: '',

    updateBelt(dt, speed, elapsed) {
      const uvStep = dt * speed * 0.44;
      this.beltTexture.offset.y -= uvStep;
      if (this.beltNormal) this.beltNormal.offset.y -= uvStep;
      if (this.beltRoughness) this.beltRoughness.offset.y -= uvStep;
      frontRoller.rotation.x += dt * speed * 3.8;

      const zStep = dt * speed;
      for (let i = 0; i < beltSlats.length; i++) {
        const s = beltSlats[i];
        s.position.z += zStep;
        if (s.position.z > beltEndZ) {
          s.position.z -= beltLength;
        }
      }

      const animParts = activeArchGroup?.userData?.animParts;
      if (animParts && animParts.length > 0) {
        for (let i = 0; i < animParts.length; i++) {
          const a = animParts[i];
          if (a.kind === 'firePulse') {
            const flicker = 0.96 + Math.sin(elapsed * 10) * 0.04;
            a.mesh.scale.setScalar(flicker);
          } else if (a.kind === 'lanternSway') {
            a.mesh.rotation.z = Math.sin(elapsed * 1.6 + a.phase) * 0.08;
          } else if (a.kind === 'chandelierSpin') {
            a.mesh.rotation.y = elapsed * 0.22;
          }
        }
      }
    },

    applyTheme(chapterId, archKey, theme, signTitle, targetScene, lights) {
      if (!theme) return;

      if (this.activeThemeId !== chapterId) {
        this.activeThemeId = chapterId;
        const tPack = createThemeTextures(chapterId, theme);

        const prevOffY = this.beltTexture ? this.beltTexture.offset.y : 0;
        tPack.beltMap.offset.y = prevOffY;
        tPack.beltNormal.offset.y = prevOffY;
        tPack.beltRoughness.offset.y = prevOffY;

        wallMat.map = tPack.wallMap;
        wallMat.normalMap = tPack.wallNormal;
        wallMat.roughness = theme.wallStyle === 'brick'
          ? 0.78
          : theme.wallStyle.includes('Marble')
            ? 0.22
            : 0.36;
        wallMat.needsUpdate = true;

        beltMat.map = tPack.beltMap;
        beltMat.normalMap = tPack.beltNormal;
        beltMat.roughnessMap = tPack.beltRoughness;

        try {
          tmpBeltTint.set(theme.beltBg || '#3a2f26');
          tmpBeltTint.lerp(warmWhiteRef, 0.48);
          beltMat.color.copy(tmpBeltTint);
        } catch {
          beltMat.color.copy(warmWhiteRef);
        }
        beltMat.needsUpdate = true;
        this.beltTexture = tPack.beltMap;
        this.beltNormal = tPack.beltNormal;
        this.beltRoughness = tPack.beltRoughness;

        try {
          laneDividerMat.color.set(theme.signBorder || theme.wallAccent || '#fbbf24');
        } catch {
          laneDividerMat.color.setHex(0xfbbf24);
        }

        slatMat.color.setHex(theme.beltSlatColor ?? 0x352c26);

        steelMat.color.setHex(theme.metalColor ?? 0xe8dfd2);
        steelMat.metalness = theme.metalMetalness ?? 0.76;
        steelMat.roughness = theme.metalRoughness ?? 0.26;

        const glowInt = theme.railGlowIntensity ?? 0.28;
        railGlowMat.color.setHex(theme.railGlowColor ?? 0xf59e0b);
        railGlowStrips.forEach((s) => { s.visible = glowInt > 0.01; });

        // Chapter backdrop and belt replace the old diner scenery
        const look = chapterLook(chapterId);
        if (activeArchGroup) activeArchGroup.visible = false;
        if (targetScene) targetScene.background = look.sky;
        beltMat.map = look.belt;
        beltMat.normalMap = null;
        beltMat.roughnessMap = null;
        beltMat.color.set(0xffffff);
        beltMat.needsUpdate = true;
        this.beltTexture = look.belt;
        laneDividerMat.color.set(look.glow);
        railGlowMat.color.set(look.glow);
        railGlowStrips.forEach((s) => { s.visible = true; });

        if (lights) {
          const warmSky = new THREE.Color(theme.hemiSky ?? 0xffe4b5).lerp(new THREE.Color(0xffe0ad), 0.35);
          const warmGround = new THREE.Color(theme.hemiGround ?? 0x7c4f2b).lerp(new THREE.Color(0x875229), 0.35);
          const warmSun = new THREE.Color(theme.sunColor ?? 0xffd599).lerp(new THREE.Color(0xffcf8b), 0.35);

          if (lights.hemi) {
            lights.hemi.color.copy(warmSky);
            lights.hemi.groundColor.copy(warmGround);
          }
          if (lights.sun) {
            lights.sun.color.copy(warmSun);
            lights.sun.intensity = Math.max(1.38, (theme.sunIntensity ?? 1.32) + 0.14);
          }
          if (Array.isArray(lights.points)) {
            const warmPt = new THREE.Color(theme.pointColor ?? 0xffb85c).lerp(new THREE.Color(0xffb44d), 0.35);
            lights.points.forEach((pt) => pt.color.copy(warmPt));
          }
        }
      }

      const cleanTitle = signTitle || 'BURGER KITCHEN';
      if (this.activeSignTitle !== `${chapterId}:${cleanTitle}`) {
        this.activeSignTitle = `${chapterId}:${cleanTitle}`;
        if (brandSignMat.map) brandSignMat.map.dispose();
        brandSignMat.map = createBrandSignTexture(cleanTitle, theme);
        brandSignMat.needsUpdate = true;
      }
    }
  };
}
