import * as THREE from 'three';

let maxTextureAnisotropy = 4;

const realTextures = {
  belt: null,
  steel: null,
  walls: {},
  backdrops: {},
  beltSprites: {},  // { [ingredientKey]: { texture, aspect, scale, height, yOffset } }
  stackSprites: {}, // { [ingredientKey]: { texture, aspect, scale, height, yOffset } }
  food: {},         // { [foodSlotKey]: Texture }
  labels: {}        // { [sauceOrJarKey]: Texture }
};

const labelTexCache = new Map();

export function setTextureAnisotropy(maxAniso) {
  maxTextureAnisotropy = Math.max(1, Math.min(8, Number(maxAniso) || 4));
}

export function clearLabelTextureCache() {
  labelTexCache.forEach((tex) => {
    try { tex.dispose(); } catch { /* ignore */ }
  });
  labelTexCache.clear();
}

export function getBeltSpriteConfig(key) {
  return realTextures.beltSprites[key] || null;
}

export function getStackSpriteConfig(key) {
  return realTextures.stackSprites[key] || null;
}

export function getCustomLabelTexture(key) {
  return realTextures.labels[key] || null;
}

function configureTexture(tex, { isColor = true, repeat = null, clamp = false } = {}) {
  if (!tex) return null;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (Array.isArray(repeat) && repeat.length === 2) {
    tex.repeat.set(Number(repeat[0]) || 1, Number(repeat[1]) || 1);
  }
  tex.anisotropy = maxTextureAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function resolveTextureUrl(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return null;
  return rawPath.startsWith('./') || rawPath.startsWith('/')
    ? rawPath
    : `./textures/${rawPath}`;
}

function loadImageTexture(loader, rawPath, opts = {}) {
  const url = resolveTextureUrl(rawPath);
  if (!url) return Promise.resolve(null);

  return new Promise((resolve) => {
    loader.load(
      url,
      (tex) => resolve(configureTexture(tex, opts)),
      undefined,
      () => resolve(null)
    );
  });
}

function queueSpriteMapLoad(tasks, loader, sourceMap, targetMap) {
  if (!sourceMap || typeof sourceMap !== 'object') return;
  for (const [itemKey, entry] of Object.entries(sourceMap)) {
    if (!entry) continue;
    const isObj = typeof entry === 'object';
    const rawPath = isObj ? entry.file : entry;
    if (typeof rawPath !== 'string' || !rawPath.trim()) continue;

    tasks.push(async () => {
      const tex = await loadImageTexture(loader, rawPath, { isColor: true, clamp: true });
      if (!tex) return;
      const imgW = tex.image?.naturalWidth || tex.image?.width || 1;
      const imgH = tex.image?.naturalHeight || tex.image?.height || 1;
      targetMap[itemKey] = {
        texture: tex,
        aspect: Math.max(0.35, Math.min(2.8, imgW / Math.max(1, imgH))),
        scale: isObj && typeof entry.scale === 'number' ? entry.scale : 1.0,
        height: isObj && typeof entry.height === 'number' ? entry.height : null,
        yOffset: isObj && typeof entry.yOffset === 'number' ? entry.yOffset : 0
      };
    });
  }
}

export async function preloadRealTextures(manifest, onProgress) {
  const texCfg = manifest?.textures || {};
  const tasks = [];
  const loader = new THREE.TextureLoader();

  // 1. Conveyor Belt PBR Set
  if (texCfg.belt && typeof texCfg.belt === 'object') {
    const rep = texCfg.belt.repeat || [1, 11.5];
    tasks.push(async () => {
      const [beltMap, beltNormal, beltRoughness] = await Promise.all([
        loadImageTexture(loader, texCfg.belt.map, { isColor: true, repeat: rep }),
        loadImageTexture(loader, texCfg.belt.normal, { isColor: false, repeat: rep }),
        loadImageTexture(loader, texCfg.belt.roughness, { isColor: false, repeat: rep })
      ]);
      if (beltMap || beltNormal || beltRoughness) {
        realTextures.belt = { beltMap, beltNormal, beltRoughness };
      }
    });
  }

  // 2. Brushed Steel Normal Map
  if (texCfg.steel && typeof texCfg.steel === 'object') {
    const rep = texCfg.steel.repeat || [2, 2];
    tasks.push(async () => {
      const steelNormal = await loadImageTexture(loader, texCfg.steel.normal, { isColor: false, repeat: rep });
      if (steelNormal) realTextures.steel = { steelNormal };
    });
  }

  // 3. Per-Chapter Wall PBR Sets
  if (texCfg.walls && typeof texCfg.walls === 'object') {
    for (const [wallStyle, cfg] of Object.entries(texCfg.walls)) {
      if (!cfg || typeof cfg !== 'object') continue;
      const rep = cfg.repeat || [4.5, 2.2];
      tasks.push(async () => {
        const [wallMap, wallNormal] = await Promise.all([
          loadImageTexture(loader, cfg.map, { isColor: true, repeat: rep }),
          loadImageTexture(loader, cfg.normal, { isColor: false, repeat: rep })
        ]);
        if (wallMap || wallNormal) {
          realTextures.walls[wallStyle] = { wallMap, wallNormal };
        }
      });
    }
  }

  // 4. Backdrops (ocean, sunset)
  if (texCfg.backdrops && typeof texCfg.backdrops === 'object') {
    for (const [bKey, rawPath] of Object.entries(texCfg.backdrops)) {
      if (typeof rawPath !== 'string' || !rawPath.trim()) continue;
      tasks.push(async () => {
        const tex = await loadImageTexture(loader, rawPath, { isColor: true, clamp: true });
        if (tex) realTextures.backdrops[bKey] = tex;
      });
    }
  }

  // 5. Hybrid 2.5D Transparent PNG Belt & Burger Stack Sprites
  queueSpriteMapLoad(tasks, loader, texCfg.beltSprites, realTextures.beltSprites);
  queueSpriteMapLoad(tasks, loader, texCfg.stackSprites, realTextures.stackSprites);

  // 6. Hybrid High-Res PNG/JPG Surface Textures for 3D Burger Stack Layers
  if (texCfg.food && typeof texCfg.food === 'object') {
    for (const [foodKey, rawPath] of Object.entries(texCfg.food)) {
      if (typeof rawPath !== 'string' || !
