import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

const loadedModels = new Map();
let maxTextureAnisotropy = 4;

const MANIFEST_TIMEOUT_MS = 1500;
const PER_MODEL_TIMEOUT_MS = 12000; // Generous timeout for real multi-MB .glb assets

const EMPTY_MANIFEST = {
  dracoPath: './draco/',
  models: {},
  textures: { belt: null, steel: null, walls: {}, backdrops: {} },
  hdris: {}
};

/**
 * Target normalized dimensions for the full-width 5.20-unit 4-lane conveyor.
 * Any key listed in public/assets-manifest.json under "models" is normalized to these bounds.
 */
const MODEL_SPECS = {
  // Buns (2)
  bottomBun:        { targetWidth: 1.04, targetHeight: 0.18 },
  topBun:           { targetWidth: 1.06, targetHeight: 0.27 },

  // Proteins (5)
  patty:            { targetWidth: 1.08, targetHeight: 0.18 },
  chicken:          { targetWidth: 1.06, targetHeight: 0.18 },
  sausage:          { targetWidth: 1.04, targetHeight: 0.17 },
  fish:             { targetWidth: 1.08, targetHeight: 0.17 },
  salmon:           { targetWidth: 1.06, targetHeight: 0.18 },

  // Cheeses & Rich Extras (10)
  cheese:           { targetWidth: 1.06, targetHeight: 0.058 },
  swissCheese:      { targetWidth: 1.06, targetHeight: 0.058 },
  halloumi:         { targetWidth: 1.02, targetHeight: 0.125 },
  bacon:            { targetWidth: 1.04, targetHeight: 0.070 },
  friedEgg:         { targetWidth: 1.04, targetHeight: 0.105 },
  onionRings:       { targetWidth: 1.00, targetHeight: 0.105 },
  hashBrown:        { targetWidth: 1.04, targetHeight: 0.135 },
  mushroom:         { targetWidth: 0.96, targetHeight: 0.070 },
  avocado:          { targetWidth: 0.98, targetHeight: 0.070 },
  caramelizedOnion: { targetWidth: 0.96, targetHeight: 0.082 },

  // Greens & Fresh Veggies (9)
  lettuce:          { targetWidth: 1.12, targetHeight: 0.095 },
  arugula:          { targetWidth: 1.06, targetHeight: 0.072 },
  spinach:          { targetWidth: 1.06, targetHeight: 0.072 },
  pickles:          { targetWidth: 0.96, targetHeight: 0.058 },
  tomato:           { targetWidth: 0.94, targetHeight: 0.070 },
  onion:            { targetWidth: 0.92, targetHeight: 0.070 },
  jalapeno:         { targetWidth: 0.94, targetHeight: 0.060 },
  roastedPepper:    { targetWidth: 0.96, targetHeight: 0.070 },
  lemon:            { targetWidth: 0.90, targetHeight: 0.058 },

  // Sauces (10)
  mayo:             { targetWidth: 0.86, targetHeight: 0.056 },
  ketchup:          { targetWidth: 0.86, targetHeight: 0.056 },
  mustard:          { targetWidth: 0.86, targetHeight: 0.056 },
  ranch:            { targetWidth: 0.86, targetHeight: 0.056 },
  bbq:              { targetWidth: 0.86, targetHeight: 0.056 },
  sriracha:         { targetWidth: 0.86, targetHeight: 0.056 },
  garlicMayo:       { targetWidth: 0.86, targetHeight: 0.056 },
  honeyMustard:     { targetWidth: 0.86, targetHeight: 0.056 },
  tartar:           { targetWidth: 0.86, targetHeight: 0.056 },
  truffleMayo:      { targetWidth: 0.86, targetHeight: 0.056 },

  // Spoiled / Burnt Hazards (9)
  burntPatty:       { targetWidth: 1.02, targetHeight: 0.16 },
  burntBread:       { targetWidth: 1.04, targetHeight: 0.24 },
  burntSausage:     { targetWidth: 1.00, targetHeight: 0.16 },
  spoiledTomato:    { targetWidth: 0.92, targetHeight: 0.070 },
  rottenLettuce:    { targetWidth: 1.02, targetHeight: 0.082 },
  moldyCheese:      { targetWidth: 1.00, targetHeight: 0.058 },
  rottenOnion:      { targetWidth: 0.90, targetHeight: 0.070 },
  spoiledSauce:     { targetWidth: 0.86, targetHeight: 0.062 },
  spoiledFish:      { targetWidth: 1.04, targetHeight: 0.16 },

  // Platform 3D Joker Pickups (3)
  jokerTime:        { targetWidth: 0.92, targetHeight: 0.65 },
  jokerTurbo:       { targetWidth: 0.92, targetHeight: 0.65 },
  jokerClean:       { targetWidth: 0.92, targetHeight: 0.65 }
};

export function setModelTextureAnisotropy(maxAniso) {
  maxTextureAnisotropy = Math.max(1, Math.min(8, Number(maxAniso) || 4));
}

/**
 * Loads public/assets-manifest.json once at boot.
 * Returns a clean empty manifest if missing so zero dead 404 probes are ever fired.
 */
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

function normalizeGltfScene(sceneRoot, spec, entryOverrides = {}) {
  if (typeof entryOverrides.rotationX === 'number') sceneRoot.rotation.x += entryOverrides.rotationX;
  if (typeof entryOverrides.rotationY === 'number') sceneRoot.rotation.y += entryOverrides.rotationY;
  if (typeof entryOverrides.rotationZ === 'number') sceneRoot.rotation.z += entryOverrides.rotationZ;

  sceneRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sceneRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const targetWidth = typeof entryOverrides.targetWidth === 'number'
    ? entryOverrides.targetWidth
    : spec.targetWidth;
  const targetHeight = typeof entryOverrides.targetHeight === 'number'
    ? entryOverrides.targetHeight
    : spec.targetHeight;

  const maxHoriz = Math.max(size.x, size.z, 0.001);
  const scaleMult = typeof entryOverrides.scale === 'number' ? entryOverrides.scale : 1.0;
  const scale = (targetWidth / maxHoriz) * scaleMult;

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
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((slot) => {
        if (m[slot]) {
          m[slot].anisotropy = maxTextureAnisotropy;
        }
      });
    });
  });

  wrapper.add(sceneRoot);
  wrapper.userData.layerHeight = typeof entryOverrides.layerHeight === 'number'
    ? entryOverrides.layerHeight
    : Math.min(targetHeight * 1.40, Math.max(0.048, size.y * scale));
  return wrapper;
}

async function loadSingleManifestGlb(gltfLoader, key, entry) {
  const isObj = entry && typeof entry === 'object';
  const rawFile = isObj ? entry.file : entry;
  if (typeof rawFile !== 'string' || !rawFile.trim()) return;

  const url = rawFile.startsWith('./') || rawFile.startsWith('/')
    ? rawFile
    : `./models/${rawFile}`;

  const spec = MODEL_SPECS[key] || { targetWidth: 1.0, targetHeight: 0.14 };
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), PER_MODEL_TIMEOUT_MS) : null;

  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 12) return;

    // Verify binary glTF magic header ("glTF") so HTML 404 fallbacks are safely ignored
    const header = new Uint8Array(buffer, 0, 4);
    if (header[0] !== 0x67 || header[1] !== 0x6C || header[2] !== 0x54 || header[3] !== 0x46) {
      return;
    }

    await new Promise((resolve) => {
      gltfLoader.parse(
        buffer,
        './models/',
        (gltf) => {
          loadedModels.set(key, normalizeGltfScene(gltf.scene, spec, isObj ? entry : {}));
          resolve();
        },
        (err) => {
          console.warn(`Failed to parse GLB "${key}" (${url}):`, err);
          resolve();
        }
      );
    });
  } catch (err) {
    console.warn(`Skipped GLB "${key}" (${url}):`, err?.message || err);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Preloads ONLY the .glb files declared in assets-manifest.json using offline DRACOLoader.
 * Processes models in small parallel batches (4 at a time) to avoid Android WebView OOM spikes.
 */
export async function preloadCustomModels(manifest, onProgress) {
  const modelMap = manifest?.models || {};
  const entries = Object.entries(modelMap);

  if (entries.length === 0) {
    if (typeof onProgress === 'function') onProgress(1);
    return 0;
  }

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(manifest?.dracoPath || './draco/');
  dracoLoader.setDecoderConfig({ type: 'wasm' });

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  let completed = 0;
  const CONCURRENCY = 4;

  try {
    for (let i = 0; i < entries.length; i += CONCURRENCY) {
      const batch = entries.slice(i, i + CONCURRENCY);
      await Promise.allSettled(
        batch.map(async ([key, entry]) => {
          await loadSingleManifestGlb(gltfLoader, key, entry);
          completed += 1;
          if (typeof onProgress === 'function') {
            onProgress(completed / entries.length);
          }
        })
      );
    }
  } finally {
    // Free Draco WASM worker threads immediately after boot to save Android RAM
    dracoLoader.dispose();
  }

  if (typeof onProgress === 'function') onProgress(1);
  return loadedModels.size;
}

export function hasCustomModel(key) {
  return loadedModels.has(key);
}

export function getLoadedModelCount() {
  return loadedModels.size;
}

export function getCustomModelClone(key) {
  const template = loadedModels.get(key);
  if (!template) return null;
  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  return clone;
}
