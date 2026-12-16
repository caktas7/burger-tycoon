import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const loadedModels = new Map();

// Hard caps so missing .glb probes can never freeze Android/Capacitor WebView startup
const PER_FILE_TIMEOUT_MS = 1000;
const GLOBAL_PRELOAD_TIMEOUT_MS = 1500;

/**
 * Drop stylized CC0 .glb models (e.g. KayKit: Restaurant Bits, Kenney Food Kit, Quaternius)
 * into public/models/<key>.glb to automatically replace the procedural PBR fallback meshes.
 * Widths are scaled up for the wider full-screen 4-lane conveyor (5.20 units wide).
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

function normalizeGltfScene(sceneRoot, spec) {
  sceneRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sceneRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxHoriz = Math.max(size.x, size.z, 0.001);
  const scale = spec.targetWidth / maxHoriz;

  const wrapper = new THREE.Group();
  sceneRoot.scale.setScalar(scale);
  sceneRoot.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  sceneRoot.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if ('envMapIntensity' in m) m.envMapIntensity = 0.88;
        });
      }
    }
  });

  wrapper.add(sceneRoot);
  wrapper.userData.layerHeight = Math.min(spec.targetHeight * 1.35, Math.max(0.048, size.y * scale));
  return wrapper;
}

async function tryLoadSingleGlb(key, spec, activeControllers) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  if (controller) activeControllers.add(controller);

  const fileTimer = controller
    ? setTimeout(() => controller.abort(), PER_FILE_TIMEOUT_MS)
    : null;

  try {
    const res = await fetch(
      `./models/${key}.glb`,
      controller ? { signal: controller.signal } : undefined
    );
    if (!res.ok) return;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 12) return;

    // Verify binary glTF magic header ("glTF") so HTML 404 fallbacks are safely ignored
    const header = new Uint8Array(buffer, 0, 4);
    if (header[0] !== 0x67 || header[1] !== 0x6C || header[2] !== 0x54 || header[3] !== 0x46) {
      return;
    }

    await new Promise((resolve) => {
      loader.parse(
        buffer,
        '',
        (gltf) => {
          loadedModels.set(key, normalizeGltfScene(gltf.scene, spec));
          resolve();
        },
        () => resolve()
      );
    });
  } catch {
    // Missing, aborted, or timed-out .glb falls back silently to procedural PBR mesh
  } finally {
    if (fileTimer) clearTimeout(fileTimer);
    if (controller) activeControllers.delete(controller);
  }
}

export async function preloadCustomModels(onProgress) {
  const entries = Object.entries(MODEL_SPECS);
  const activeControllers = new Set();
  let completed = 0;
  let timedOut = false;

  const jobs = entries.map(async ([key, spec]) => {
    await tryLoadSingleGlb(key, spec, activeControllers);
    completed += 1;
    if (!timedOut && typeof onProgress === 'function') {
      onProgress(completed / entries.length);
    }
  });

  let globalTimer = null;
  const hardTimeout = new Promise((resolve) => {
    globalTimer = setTimeout(() => {
      timedOut = true;
      activeControllers.forEach((ctrl) => {
        try { ctrl.abort(); } catch { /* ignore */ }
      });
      activeControllers.clear();
      resolve();
    }, GLOBAL_PRELOAD_TIMEOUT_MS);
  });

  await Promise.race([Promise.allSettled(jobs), hardTimeout]);
  if (globalTimer) clearTimeout(globalTimer);

  if (typeof onProgress === 'function') {
    onProgress(1);
  }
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
