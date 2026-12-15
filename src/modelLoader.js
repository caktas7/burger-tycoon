import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const loadedModels = new Map();

// Drop any real .glb files into public/models/<key>.glb to auto-replace procedural meshes
const MODEL_SPECS = {
  // Buns
  bottomBun:     { targetWidth: 0.84, targetHeight: 0.15 },
  topBun:        { targetWidth: 0.86, targetHeight: 0.22 },

  // Proteins
  patty:         { targetWidth: 0.88, targetHeight: 0.15 },
  chicken:       { targetWidth: 0.86, targetHeight: 0.15 },
  sausage:       { targetWidth: 0.84, targetHeight: 0.14 },

  // Cheeses & Rich Extras
  cheese:        { targetWidth: 0.86, targetHeight: 0.05 },
  swissCheese:   { targetWidth: 0.86, targetHeight: 0.05 },
  bacon:         { targetWidth: 0.84, targetHeight: 0.06 },
  friedEgg:      { targetWidth: 0.84, targetHeight: 0.09 },
  onionRings:    { targetWidth: 0.80, targetHeight: 0.08 },
  hashBrown:     { targetWidth: 0.84, targetHeight: 0.11 },
  mushroom:      { targetWidth: 0.78, targetHeight: 0.06 },
  avocado:       { targetWidth: 0.80, targetHeight: 0.06 },

  // Greens & Veggies
  lettuce:       { targetWidth: 0.90, targetHeight: 0.08 },
  arugula:       { targetWidth: 0.86, targetHeight: 0.06 },
  spinach:       { targetWidth: 0.86, targetHeight: 0.06 },
  pickles:       { targetWidth: 0.78, targetHeight: 0.05 },
  tomato:        { targetWidth: 0.76, targetHeight: 0.06 },
  onion:         { targetWidth: 0.74, targetHeight: 0.06 },
  jalapeno:      { targetWidth: 0.76, targetHeight: 0.05 },
  roastedPepper: { targetWidth: 0.78, targetHeight: 0.06 },

  // 8 Sauces
  mayo:          { targetWidth: 0.68, targetHeight: 0.045 },
  ketchup:       { targetWidth: 0.68, targetHeight: 0.045 },
  mustard:       { targetWidth: 0.68, targetHeight: 0.045 },
  ranch:         { targetWidth: 0.68, targetHeight: 0.045 },
  bbq:           { targetWidth: 0.68, targetHeight: 0.045 },
  sriracha:      { targetWidth: 0.68, targetHeight: 0.045 },
  garlicMayo:    { targetWidth: 0.68, targetHeight: 0.045 },
  honeyMustard:  { targetWidth: 0.68, targetHeight: 0.045 },

  // 8 Spoiled / Burnt Hazards
  burntPatty:    { targetWidth: 0.82, targetHeight: 0.13 },
  burntBread:    { targetWidth: 0.84, targetHeight: 0.20 },
  burntSausage:  { targetWidth: 0.80, targetHeight: 0.13 },
  spoiledTomato: { targetWidth: 0.74, targetHeight: 0.06 },
  rottenLettuce: { targetWidth: 0.82, targetHeight: 0.07 },
  moldyCheese:   { targetWidth: 0.80, targetHeight: 0.05 },
  rottenOnion:   { targetWidth: 0.72, targetHeight: 0.06 },
  spoiledSauce:  { targetWidth: 0.68, targetHeight: 0.05 },

  // Kitchen Props
  trashCan:      { targetWidth: 0.68, targetHeight: 0.82 }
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
    }
  });

  wrapper.add(sceneRoot);
  wrapper.userData.layerHeight = Math.min(spec.targetHeight * 1.35, Math.max(0.04, size.y * scale));
  return wrapper;
}

async function tryLoadSingleGlb(key, spec) {
  try {
    const res = await fetch(`./models/${key}.glb`);
    if (!res.ok) return;
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 12) return;

    const header = new Uint8Array(buffer, 0, 4);
    if (header[0] !== 0x67 || header[1] !== 0x6C || header[2] !== 0x54 || header[3] !== 0x46) return;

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
    // Missing custom .glb falls back to procedural mesh
  }
}

export async function preloadCustomModels(onProgress) {
  const entries = Object.entries(MODEL_SPECS);
  let completed = 0;

  const jobs = entries.map(async ([key, spec]) => {
    await tryLoadSingleGlb(key, spec);
    completed += 1;
    if (typeof onProgress === 'function') {
      onProgress(completed / entries.length);
    }
  });

  await Promise.allSettled(jobs);
}

export function getCustomModelClone(key) {
  const template = loadedModels.get(key);
  if (!template) return null;
  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  return clone;
}
