import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// Stored under composite keys: "<ingredientKey>:belt" and "<ingredientKey>:stack"
const loadedModels = new Map();
let maxTextureAnisotropy = 4;

const MANIFEST_TIMEOUT_MS = 1500;
const PER_MODEL_TIMEOUT_MS = 12000;

const EMPTY_MANIFEST = {
  dracoPath: './draco/',
  models: {},
  textures: { belt: null, steel: null, walls: {}, backdrops: {} },
  hdris: {}
};

/**
 * Normalized target bounds for the full-width 5.20-unit 4-lane conveyor.
 * - `stack`: flat burger layer proportions.
 * - `belt`: optional larger proportions for whole-market items (whole veggies, jars, bottles).
 */
const MODEL_SPECS = {
  // Buns (2)
  bottomBun:        { targetWidth: 1.04, targetHeight: 0.18 },
  topBun:           { targetWidth: 1.06, targetHeight: 0.27 },

  // Proteins (5)
  patty:            { targetWidth: 1.08, targetHeight: 0.18, beltWidth: 1.04, beltHeight: 0.26 },
  chicken:          { targetWidth: 1.06, targetHeight: 0.18, beltWidth: 1.04, beltHeight: 0.30 },
  sausage:          { targetWidth: 1.04, targetHeight: 0.17, beltWidth: 1.04, beltHeight: 0.28 },
  fish:             { targetWidth: 1.08, targetHeight: 0.17, beltWidth: 1.08, beltHeight: 0.34 },
  salmon:           { targetWidth: 1.06, targetHeight: 0.18, beltWidth: 1.06, beltHeight: 0.30 },

  // Cheeses & Rich Extras (10)
  cheese:           { targetWidth: 1.06, targetHeight: 0.058, beltWidth: 0.96, beltHeight: 0.56 },
  swissCheese:      { targetWidth: 1.06, targetHeight: 0.058, beltWidth: 0.96, beltHeight: 0.56 },
  halloumi:         { targetWidth: 1.02, targetHeight: 0.125, beltWidth: 0.96, beltHeight: 0.42 },
  bacon:            { targetWidth: 1.04, targetHeight: 0.070, beltWidth: 1.00, beltHeight: 0.34 },
  friedEgg:         { targetWidth: 1.04, targetHeight: 0.105, beltWidth: 0.72, beltHeight: 0.60 },
  onionRings:       { targetWidth: 1.00, targetHeight: 0.105, beltWidth: 0.90, beltHeight: 0.58 },
  hashBrown:        { targetWidth: 1.04, targetHeight: 0.135, beltWidth: 0.90, beltHeight: 0.52 },
  mushroom:         { targetWidth: 0.96, targetHeight: 0.070, beltWidth: 0.80, beltHeight: 0.64 },
  avocado:          { targetWidth: 0.98, targetHeight: 0.070, beltWidth: 0.82, beltHeight: 0.68 },
  caramelizedOnion: { targetWidth: 0.96, targetHeight: 0.082, beltWidth: 0.82, beltHeight: 0.68 },

  // Greens & Fresh Veggies (9)
  lettuce:          { targetWidth: 1.12, targetHeight: 0.095, beltWidth: 0.96, beltHeight: 0.72 },
  arugula:          { targetWidth: 1.06, targetHeight: 0.072, beltWidth: 0.92, beltHeight: 0.64 },
  spinach:          { targetWidth: 1.06, targetHeight: 0.072, beltWidth: 0.92, beltHeight: 0.64 },
  pickles:          { targetWidth: 0.96, targetHeight: 0.058, beltWidth: 0.76, beltHeight: 0.78 },
  tomato:           { targetWidth: 0.94, targetHeight: 0.070, beltWidth: 0.82, beltHeight: 0.66 },
  onion:            { targetWidth: 0.92, targetHeight: 0.070, beltWidth: 0.82, beltHeight: 0.68 },
  jalapeno:         { targetWidth: 0.94, targetHeight: 0.060, beltWidth: 0.84, beltHeight: 0.62 },
  roastedPepper:    { targetWidth: 0.96, targetHeight: 0.070, beltWidth: 0.86, beltHeight: 0.66 },
  lemon:            { targetWidth: 0.90, targetHeight: 0.058, beltWidth: 0.80, beltHeight: 0.56 },

  // Sauces (10) — squeeze bottles on belt, glossy swirls on burger
  mayo:             { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  ketchup:          { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  mustard:          { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  ranch:            { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  bbq:              { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  sriracha:         { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  garlicMayo:       { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  honeyMustard:     { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  tartar:           { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },
  truffleMayo:      { targetWidth: 0.86, targetHeight: 0.056, beltWidth: 0.64, beltHeight: 0.92 },

  // Spoiled / Burnt Hazards (9)
  burntPatty:       { targetWidth: 1.02, targetHeight: 0.16, beltWidth: 0.98, beltHeight: 0.26 },
  burntBread:       { targetWidth: 1.04, targetHeight: 0.24 },
  burntSausage:     { targetWidth: 1.00, targetHeight: 0.16, beltWidth: 0.98, beltHeight: 0.26 },
  spoiledTomato:    { targetWidth: 0.92, targetHeight: 0.070, beltWidth: 0.80, beltHeight: 0.64 },
  rottenLettuce:    { targetWidth: 1.02, targetHeight: 0.082, beltWidth: 0.92, beltHeight: 0.68 },
  moldyCheese:      { targetWidth: 1.00, targetHeight: 0.058, beltWidth: 0.90, beltHeight: 0.54 },
  rottenOnion:      { targetWidth: 0.90, targetHeight: 0.070, beltWidth: 0.80, beltHeight: 0.66 },
  spoiledSauce:     { targetWidth: 0.86, targetHeight: 0.062, beltWidth: 0.64, beltHeight: 0.92 },
  spoiledFish:      { targetWidth: 1.04, targetHeight: 0.16, beltWidth: 1.04, beltHeight: 0.34 },

  // Platform 3D Joker Pickups (3)
  jokerTime:        { targetWidth: 0.92, targetHeight: 0.65 },
  jokerTurbo:       { targetWidth: 0.92, targetHeight: 0.65 },
  jokerClean:       { targetWidth: 0.92, targetHeight: 0.65 }
};

export function setModelTextureAnisotropy(maxAniso) {
  maxTextureAnisotropy = Math.max(1, Math.min(8, Number(maxAniso) || 4));
}

export async function loadAssetManifest() {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), MANIFEST_TIMEOUT_MS) : null;

  try {
    const res = await fetch(
      './assets-manifest.json',
      controller ? { signal: controller.signal, cache: 'no-cache' } : undefined
    );
    if (!res.ok) return { ...EMPTY_MANIFEST };

    const text = await res.text();
    if (!text || text.trim().startsWith('<')) return { ...EMPTY_MANIFEST };

    const parsed = JSON.parse(text);
    return {
      dracoPath: typeof parsed.dracoPath === 'string' ? parsed.dracoPath : './draco/',
      models: parsed.models && typeof parsed.models === 'object' ? parsed.models : {},
      textures: parsed.textures && typeof parsed.textures === 'object'
        ? {
            belt: parsed.textures.belt || null,
            steel: parsed.textures.steel || null,
            walls: parsed.textures.walls && typeof parsed.textures.walls === 'object' ? parsed.textures.walls : {},
            backdrops: parsed.textures.backdrops && typeof parsed.textures.backdrops === 'object' ? parsed.textures.backdrops : {}
          }
        : { belt: null, steel: null, walls: {}, backdrops: {} },
      hdris: parsed.hdris && typeof parsed.hdris === 'object' ? parsed.hdris : {}
    };
  } catch {
    return { ...EMPTY_MANIFEST };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function resolveModelUrl(rawFile) {
  if (typeof rawFile !== 'string' || !rawFile.trim()) return null;
  return rawFile.startsWith('./') || rawFile.startsWith('/')
    ? rawFile
    : `./models/${rawFile}`;
}

/**
 * Expands any manifest entry format into concrete { key, slot, url, overrides } bindings:
 * 1. "patty": "patty.glb"                                -> same .glb on both belt & stack
 * 2. "patty": { "file": "patty.glb", "rotationY": 1.57 } -> same .glb on both belt & stack
 * 3. "tomato": { "belt": "whole_tomato.glb" }            -> whole .glb on belt; procedural slice on burger
 * 4. "tomato": { "belt": "whole_tomato.glb", "stack": "tomato_slice.glb" } -> dual .glb models
 * 5. "tomato": { "belt": { "file": "whole_tomato.glb", "scale": 1.1 }, "stack": { "file": "slice.glb" } }
 */
function expandManifestEntries(modelMap) {
  const bindings = [];

  for (const [key, entry] of Object.entries(modelMap || {})) {
    if (!entry) continue;

    if (typeof entry === 'string') {
      const url = resolveModelUrl(entry);
      if (url) {
        bindings.push({ key, slot: 'belt', url, overrides: {} });
        bindings.push({ key, slot: 'stack', url, overrides: {} });
      }
      continue;
    }

    if (typeof entry !== 'object') continue;

    const hasDualSlots = entry.belt !== undefined || entry.stack !== undefined;
    if (hasDualSlots) {
      if (entry.belt) {
        const bObj = typeof entry.belt === 'object' ? entry.belt : { file: entry.belt };
        const url = resolveModelUrl(bObj.file);
        if (url) bindings.push({ key, slot: 'belt', url, overrides: bObj });
      }
      if (entry.stack) {
        const sObj = typeof entry.stack === 'object' ? entry.stack : { file: entry.stack };
        const url = resolveModelUrl(sObj.file);
        if (url) bindings.push({ key, slot: 'stack', url, overrides: sObj });
      }
    } else if (entry.file) {
      const url = resolveModelUrl(entry.file);
      if (url) {
        bindings.push({ key, slot: 'belt', url, overrides: entry });
        bindings.push({ key, slot: 'stack', url, overrides: entry });
      }
    }
  }

  return bindings;
}

function normalizeGltfScene(sceneRoot, spec, slot, entryOverrides = {}) {
  if (typeof entryOverrides.rotationX === 'number') sceneRoot.rotation.x += entryOverrides.rotationX;
  if (typeof entryOverrides.rotationY === 'number') sceneRoot.rotation.y += entryOverrides.rotationY;
  if (typeof entryOverrides.rotationZ === 'number') sceneRoot.rotation.z += entryOverrides.rotationZ;

  sceneRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sceneRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const defaultW = slot === 'belt' && spec.beltWidth ? spec.beltWidth : spec.targetWidth;
  const defaultH = slot === 'belt' && spec.beltHeight ? spec.beltHeight : spec.targetHeight;

  const targetWidth = typeof entryOverrides.targetWidth === 'number'
    ? entryOverrides.targetWidth
    : defaultW;
  const targetHeight = typeof entryOverrides.targetHeight === 'number'
    ? entryOverrides.targetHeight
    : defaultH;

  // For taller whole-market items on the belt (bottles, jars, lemons), clamp by max dimension
  // so tall thin bottles don't become gigantic; for flat slices, fit horizontally.
  const maxHoriz = Math.max(size.x, size.z, 0.001);
  const scaleMult = typeof entryOverrides.scale === 'number' ? entryOverrides.scale : 1.0;
  let scale = targetWidth / maxHoriz;
  if (slot === 'belt' && size.y * scale > targetHeight * 1.45) {
    scale = (targetHeight * 1.45) / Math.max(size.y, 0.001);
  }
  scale *= scaleMult;

  const wrapper = new THREE.Group();
  sceneRoot.scale.multiplyScalar(scale);
  sceneRoot.position.set(
    -center.x * scale,
    -box.min.y * scale + (Number(entryOverrides.offsetY) || 0),
    -center.z * scale
  );

  sceneRoot.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    if (!child.material) return;

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.95;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((texSlot) => {
        if (m[texSlot]) {
          m[texSlot].anisotropy = maxTextureAnisotropy;
        }
      });
    });
  });

  wrapper.add(sceneRoot);
  wrapper.userData.layerHeight = typeof entryOverrides.layerHeight === 'number'
    ? entryOverrides.layerHeight
    : Math.min(targetHeight * 1.40, Math.max(0.048, size.y * scale));
  wrapper.userData.shadowRadius = Math.max(0.36, Math.min(0.62, maxHoriz * scale * 0.52));
  return wrapper;
}

async function fetchAndParseGlb(gltfLoader, url) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), PER_MODEL_TIMEOUT_MS) : null;

  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return null;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 12) return null;

    const header = new Uint8Array(buffer, 0, 4);
    if (header[0] !== 0x67 || header[1] !== 0x6C || header[2] !== 0x54 || header[3] !== 0x46) {
      return null;
    }

    return await new Promise((resolve) => {
      gltfLoader.parse(
        buffer,
        './models/',
        (gltf) => resolve(gltf.scene),
        (err) => {
          console.warn(`Failed to parse GLB (${url}):`, err);
          resolve(null);
        }
      );
    });
  } catch (err) {
    console.warn(`Skipped GLB (${url}):`, err?.message || err);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Preloads unique .glb URLs referenced in assets-manifest.json once,
 * then normalizes each bound slot (`:belt` and/or `:stack`).
 */
export async function preloadCustomModels(manifest, onProgress) {
  const bindings = expandManifestEntries(manifest?.models);
  if (bindings.length === 0) {
    if (typeof onProgress === 'function') onProgress(1);
    return 0;
  }

  // Group bindings by unique URL so shared belt+stack GLBs download & decode only once
  const urlGroups = new Map();
  for (const b of bindings) {
    if (!urlGroups.has(b.url)) urlGroups.set(b.url, []);
    urlGroups.get(b.url).push(b);
  }

  const uniqueUrls = Array.from(urlGroups.entries());
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(manifest?.dracoPath || './draco/');
  dracoLoader.setDecoderConfig({ type: 'wasm' });

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  let completed = 0;
  const CONCURRENCY = 4;

  try {
    for (let i = 0; i < uniqueUrls.length; i += CONCURRENCY) {
      const batch = uniqueUrls.slice(i, i + CONCURRENCY);
      await Promise.allSettled(
        batch.map(async ([url, groupBindings]) => {
          const parsedScene = await fetchAndParseGlb(gltfLoader, url);
          if (parsedScene) {
            for (const b of groupBindings) {
              const spec = MODEL_SPECS[b.key] || { targetWidth: 1.0, targetHeight: 0.14 };
              const source = groupBindings.length > 1 ? parsedScene.clone(true) : parsedScene;
              loadedModels.set(
                `${b.key}:${b.slot}`,
                normalizeGltfScene(source, spec, b.slot, b.overrides)
              );
            }
          }
          completed += 1;
          if (typeof onProgress === 'function') {
            onProgress(completed / uniqueUrls.length);
          }
        })
      );
    }
  } finally {
    dracoLoader.dispose();
  }

  if (typeof onProgress === 'function') onProgress(1);
  return loadedModels.size;
}

export function hasCustomModel(key, slot = 'stack') {
  return loadedModels.has(`${key}:${slot}`);
}

export function getLoadedModelCount() {
  return loadedModels.size;
}

export function getCustomModelClone(key, slot = 'stack') {
  const template = loadedModels.get(`${key}:${slot}`);
  if (!template) return null;
  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  clone.userData.shadowRadius = template.userData.shadowRadius;
  return clone;
}
