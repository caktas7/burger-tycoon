import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const loadedModels = new Map();

// Drop any real .glb files into public/models/<key>.glb to auto-replace procedural meshes
const MODEL_SPECS = {
  bottomBun:     { targetWidth: 0.78, targetHeight: 0.14 },
  topBun:        { targetWidth: 0.80, targetHeight: 0.21 },
  patty:         { targetWidth: 0.82, targetHeight: 0.14 },
  chicken:       { targetWidth: 0.80, targetHeight: 0.14 },
  sausage:       { targetWidth: 0.78, targetHeight: 0.13 },
  bacon:         { targetWidth: 0.78, targetHeight: 0.05 },
  cheese:        { targetWidth: 0.80, targetHeight: 0.05 },
  friedEgg:      { targetWidth: 0.78, targetHeight: 0.08 },
  mushroom:      { targetWidth: 0.72, targetHeight: 0.06 },
  avocado:       { targetWidth: 0.74, targetHeight: 0.06 },
  lettuce:       { targetWidth: 0.86, targetHeight: 0.08 },
  arugula:       { targetWidth: 0.82, targetHeight: 0.06 },
  pickles:       { targetWidth: 0.72, targetHeight: 0.05 },
  tomato:        { targetWidth: 0.70, targetHeight: 0.06 },
  onion:         { targetWidth: 0.68, targetHeight: 0.06 },
  jalapeno:      { targetWidth: 0.70, targetHeight: 0.05 },
  mayo:          { targetWidth: 0.62, targetHeight: 0.04 },
  ketchup:       { targetWidth: 0.62, targetHeight: 0.04 },
  mustard:       { targetWidth: 0.62, targetHeight: 0.04 },
  ranch:         { targetWidth: 0.62, targetHeight: 0.04 },
  bbq:           { targetWidth: 0.62, targetHeight: 0.04 },
  burntPatty:    { targetWidth: 0.76, targetHeight: 0.12 },
  burntBread:    { targetWidth: 0.78, targetHeight: 0.19 },
  burntSausage:  { targetWidth: 0.74, targetHeight: 0.12 },
  spoiledTomato: { targetWidth: 0.68, targetHeight: 0.06 },
  rottenLettuce: { targetWidth: 0.76, targetHeight: 0.07 },
  moldyCheese:   { targetWidth: 0.74, targetHeight: 0.05 },
  trashCan:      { targetWidth: 0.66, targetHeight: 0.78 }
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

export async function preloadCustomModels() {
  const jobs = Object.entries(MODEL_SPECS).map(([key, spec]) => tryLoadSingleGlb(key, spec));
  await Promise.allSettled(jobs);
}

export function getCustomModelClone(key) {
  const template = loadedModels.get(key);
  if (!template) return null;
  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  return clone;
}
