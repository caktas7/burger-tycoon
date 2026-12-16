import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const loadedModels = new Map();

// Hard caps so missing .glb probes can never freeze Android/Capacitor WebView startup
const PER_FILE_TIMEOUT_MS = 1000;
const GLOBAL_PRELOAD_TIMEOUT_MS = 1500;

// Drop any real .glb files into public/models/<key>.glb to auto-replace procedural meshes.
// Widths are tuned for the wider 4.44-unit 4-lane conveyor and chunky thumb tapping.
const MODEL_SPECS = {
  // Buns (2)
  bottomBun:        { targetWidth: 0.90, targetHeight: 0.16 },
  topBun:           { targetWidth: 0.92, targetHeight: 0.24 },

  // Proteins (5)
  patty:            { targetWidth: 0.94, targetHeight: 0.16 },
  chicken:          { targetWidth: 0.92, targetHeight: 0.16 },
  sausage:          { targetWidth: 0.90, targetHeight: 0.15 },
  fish:             { targetWidth: 0.94, targetHeight: 0.15 },
  salmon:           { targetWidth: 0.92, targetHeight: 0.16 },

  // Cheeses & Rich Extras (10)
  cheese:           { targetWidth: 0.92, targetHeight: 0.052 },
  swissCheese:      { targetWidth: 0.92, targetHeight: 0.052 },
  halloumi:         { targetWidth: 0.88, targetHeight: 0.11 },
  bacon:            { targetWidth: 0.90, targetHeight: 0.062 },
  friedEgg:         { targetWidth: 0.90, targetHeight: 0.095 },
  onionRings:       { targetWidth: 0.86, targetHeight: 0.09 },
  hashBrown:        { targetWidth: 0.90, targetHeight: 0.12 },
  mushroom:         { targetWidth: 0.84, targetHeight: 0.062 },
  avocado:          { targetWidth: 0.86, targetHeight: 0.062 },
  caramelizedOnion: { targetWidth: 0.84, targetHeight: 0.072 },

  // Greens & Fresh Veggies (9)
  lettuce:          { targetWidth: 0.96, targetHeight: 0.085 },
  arugula:          { targetWidth: 0.92, targetHeight: 0.065 },
  spinach:          { targetWidth: 0.92, targetHeight: 0.065 },
  pickles:          { targetWidth: 0.84, targetHeight: 0.052 },
  tomato:           { targetWidth: 0.82, targetHeight: 0.062 },
  onion:            { targetWidth: 0.80, targetHeight: 0.062 },
  jalapeno:         { targetWidth: 0.82, targetHeight: 0.054 },
  roastedPepper:    { targetWidth: 0.84, targetHeight: 0.062 },
  lemon:            { targetWidth: 0.78, targetHeight: 0.052 },

  // Sauces (10)
  mayo:             { targetWidth: 0.74, targetHeight: 0.048 },
  ketchup:          { targetWidth: 0.74, targetHeight: 0.048 },
  mustard:          { targetWidth: 0.74, targetHeight: 0.048 },
  ranch:            { targetWidth: 0.74, targetHeight: 0.048 },
  bbq:              { targetWidth: 0.74, targetHeight: 0.048 },
  sriracha:         { targetWidth: 0.74, targetHeight: 0.048 },
  garlicMayo:       { targetWidth: 0.74, targetHeight: 0.048 },
  honeyMustard:     { targetWidth: 0.74, targetHeight: 0.048 },
  tartar:           { targetWidth: 0.74, targetHeight: 0.048 },
  truffleMayo:      { targetWidth: 0.74, targetHeight: 0.048 },

  // Spoiled / Burnt Hazards (9)
  burntPatty:       { targetWidth: 0.88, targetHeight: 0.14 },
  burntBread:       { targetWidth: 0.90, targetHeight: 0.21 },
  burntSausage:     { targetWidth: 0.86, targetHeight: 0.14 },
  spoiledTomato:    { targetWidth: 0.80, targetHeight: 0.062 },
  rottenLettuce:    { targetWidth: 0.88, targetHeight: 0.072 },
  moldyCheese:      { targetWidth: 0.86, targetHeight: 0.052 },
  rottenOnion:      { targetWidth: 0.78, targetHeight: 0.062 },
  spoiledSauce:     { targetWidth: 0.74, targetHeight: 0.054 },
  spoiledFish:      { targetWidth: 0.90, targetHeight: 0.14 },

  // Kitchen Props & Optional Custom Shop Serving Plates
  trashCan:         { targetWidth: 0.72, targetHeight: 0.86 },
  plate_classic:    { targetWidth: 1.08, targetHeight: 0.10 },
  plate_skillet:    { targetWidth: 1.18, targetHeight: 0.12 },
  plate_marble:     { targetWidth: 1.12, targetHeight: 0.09 },
  plate_neon:       { targetWidth: 1.12, targetHeight: 0.10 },
  plate_michelin:   { targetWidth: 1.14, targetHeight: 0.10 }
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
          if ('envMapIntensity' in m) m.envMapIntensity = 0.85;
        });
      }
    }
  });

  wrapper.add(sceneRoot);
  wrapper.userData.layerHeight = Math.min(spec.targetHeight * 1.35, Math.max(0.042, size.y * scale));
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
      // Abort any straggling fetches so WebView doesn't keep them queued during gameplay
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
