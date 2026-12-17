import * as THREE from 'three';

let maxTextureAnisotropy = 4;

// Loaded real PBR image texture overrides from public/textures/
const realTextures = {
  belt: null,      // { beltMap, beltNormal, beltRoughness }
  steel: null,     // { steelNormal }
  walls: {},       // { [wallStyle]: { wallMap, wallNormal } }
  backdrops: {}    // { ocean?: Texture, sunset?: Texture }
};

export function setTextureAnisotropy(maxAniso) {
  maxTextureAnisotropy = Math.max(1, Math.min(8, Number(maxAniso) || 4));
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

/**
 * Preloads real photoscanned PBR textures declared in public/assets-manifest.json.
 * Any missing or unlisted slot falls back cleanly to the procedural 1024x1024 generator.
 */
export async function preloadRealTextures(manifest, onProgress) {
  const texCfg = manifest?.textures || {};
  const tasks = [];
  const loader = new THREE.TextureLoader();

  // 1. Real Conveyor Belt PBR Set (Albedo + Normal + Roughness)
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

  // 2. Real Brushed Steel Normal Map
  if (texCfg.steel && typeof texCfg.steel === 'object') {
    const rep = texCfg.steel.repeat || [2, 2];
    tasks.push(async () => {
      const steelNormal = await loadImageTexture(loader, texCfg.steel.normal, { isColor: false, repeat: rep });
      if (steelNormal) {
        realTextures.steel = { steelNormal };
      }
    });
  }

  // 3. Per-Architecture Wall PBR Sets (keyed by wallStyle: brick, corrugated, obsidianMarble, etc.)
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

  // 4. Real High-Res Backdrops (ocean, sunset)
  if (texCfg.backdrops && typeof texCfg.backdrops === 'object') {
    for (const [bKey, rawPath] of Object.entries(texCfg.backdrops)) {
      if (typeof rawPath !== 'string' || !rawPath.trim()) continue;
      tasks.push(async () => {
        const tex = await loadImageTexture(loader, rawPath, { isColor: true, clamp: true });
        if (tex) realTextures.backdrops[bKey] = tex;
      });
    }
  }

  if (tasks.length === 0) {
    if (typeof onProgress === 'function') onProgress(1);
    return 0;
  }

  let done = 0;
  await Promise.allSettled(
    tasks.map(async (fn) => {
      await fn();
      done += 1;
      if (typeof onProgress === 'function') onProgress(done / tasks.length);
    })
  );

  // Clear cached procedural bundles so newly loaded PBR maps take effect
  themeTextureCache.clear();
  if (typeof onProgress === 'function') onProgress(1);
  return done;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/**
 * Converts a grayscale height canvas into a true tangent-space RGB NormalMap
 * using a Sobel kernel so Three.js PBR lighting catches grooves, breading,
 * grill marks, rubber slats, bricks, and marble veins cleanly at 60 FPS.
 */
function heightCanvasToNormalMap(heightCanvas, strength = 2.4, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outC, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t  = sample(x,     y - 1);
      const tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y);
      const r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b  = sample(x,     y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outC);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxTextureAnisotropy;
  return tex;
}

let contactShadowCache = null;
export function createContactShadowTexture() {
  if (contactShadowCache) return contactShadowCache;
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(6, 4, 2, 0.66)');
  grad.addColorStop(0.55, 'rgba(6, 4, 2, 0.32)');
  grad.addColorStop(1.0, 'rgba(6, 4, 2, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  contactShadowCache = tex;
  return tex;
}

// --- 1024x1024 Procedural Wall Fallback Generator ---
function createWallTexturesForTheme(theme) {
  const style = theme?.wallStyle || 'corrugated';
  const realWall = realTextures.walls[style];
  if (realWall && realWall.wallMap && realWall.wallNormal) {
    return { wallMap: realWall.wallMap, wallNormal: realWall.wallNormal };
  }

  const [c, ctx] = makeCanvas(1024, 1024);
  const [hc, hctx] = makeCanvas(512, 512);

  const primary = theme?.wallPrimary || '#d97706';
  const secondary = theme?.wallSecondary || '#b45309';
  const accent = theme?.wallAccent || '#fef08a';
  const grout = theme?.groutColor || '#78350f';

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 1024, 1024);
  hctx.fillStyle = '#303030';
  hctx.fillRect(0, 0, 512, 512);

  if (style === 'corrugated') {
    const ribW = 32;
    for (let x = 0; x < 1024; x += ribW) {
      const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
      grad.addColorStop(0.0, secondary);
      grad.addColorStop(0.35, primary);
      grad.addColorStop(0.55, '#fbbf24');
      grad.addColorStop(1.0, secondary);
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, ribW, 1024);

      const hGrad = hctx.createLinearGradient(x * 0.5, 0, (x + ribW) * 0.5, 0);
      hGrad.addColorStop(0.0, '#282828');
      hGrad.addColorStop(0.5, '#f0f0f0');
      hGrad.addColorStop(1.0, '#282828');
      hctx.fillStyle = hGrad;
      hctx.fillRect(x * 0.5, 0, ribW * 0.5, 512);
    }
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 440, 1024, 68);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 430, 1024, 10);
    ctx.fillRect(0, 508, 1024, 10);
    for (let rx = 24; rx < 1024; rx += 64) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(rx, 420, 4, 0, Math.PI * 2);
      ctx.arc(rx, 528, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'obsidianMarble' || style === 'whiteMarble') {
    const isDark = style === 'obsidianMarble';
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 1024, 1024);
    hctx.fillStyle = '#dcdcdc';
    hctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 65; i++) {
      const gx = Math.random() * 1024;
      const gy = Math.random() * 1024;
      const gr = 70 + Math.random() * 160;
      const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, gr);
      g.addColorStop(0, isDark ? 'rgba(54, 54, 70, 0.36)' : 'rgba(203, 213, 225, 0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);
    }

    for (let v = 0; v < 22; v++) {
      let x = Math.random() * 1024;
      let y = Math.random() * 1024;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const isGoldVein = v % 3 === 0;
      ctx.strokeStyle = isDark
        ? (isGoldVein ? 'rgba(245, 158, 11, 0.62)' : 'rgba(148, 163, 184, 0.25)')
        : (isGoldVein ? 'rgba(217, 165, 32, 0.48)' : 'rgba(148, 163, 184, 0.36)');
      ctx.lineWidth = isGoldVein ? 4.0 : 2.2;
      for (let s = 0; s < 12; s++) {
        x += 64 + Math.random() * 76;
        y += (Math.random() - 0.42) * 96;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = isDark ? 'rgba(250, 204, 21, 0.34)' : 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 504);
    ctx.strokeRect(516, 4, 504, 504);
    ctx.strokeRect(4, 516, 504, 504);
    ctx.strokeRect(516, 516, 504, 504);

    hctx.strokeStyle = '#585858';
    hctx.lineWidth = 3;
    hctx.strokeRect(2, 2, 252, 252);
    hctx.strokeRect(258, 2, 252, 252);
    hctx.strokeRect(2, 258, 252, 252);
    hctx.strokeRect(258, 258, 252, 252);
  } else if (style === 'brick') {
    const rows = 12;
    const cols = 4;
    const bw = 1024 / cols;
    const bh = 1024 / rows;
    const shades = ['#9a3412', '#862b0e', '#7c2d12', '#a83c17', '#6c2410'];

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off + 7;
        const y = r * bh + 7;
        const w = bw - 14;
        const h = bh - 14;
        ctx.fillStyle = shades[Math.abs(r * 5 + col * 3) % shades.length];
        ctx.fillRect(x, y, w, h);
        for (let k = 0; k < 45; k++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,210,175,0.11)' : 'rgba(20,8,3,0.22)';
          ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 6, 4);
        }
        hctx.fillStyle = '#e0e0e0';
        hctx.fillRect(x * 0.5, y * 0.5, w * 0.5, h * 0.5);
      }
    }
  } else if (style === 'coastal') {
    const plankH = 64;
    for (let y = 0; y < 1024; y += plankH) {
      const idx = (y / plankH) % 3;
      ctx.fillStyle = idx === 0 ? '#f8fafc' : idx === 1 ? '#e2e8f0' : '#f1f5f9';
      ctx.fillRect(0, y + 3, 1024, plankH - 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, y, 1024, 3);

      for (let g = 0; g < 40; g++) {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.12)';
        ctx.fillRect(Math.random() * 900, y + 8 + Math.random() * 44, 60 + Math.random() * 120, 2);
      }
      hctx.fillStyle = '#dcdcdc';
      hctx.fillRect(0, (y + 3) * 0.5, 512, (plankH - 6) * 0.5);
    }
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 480, 1024, 36);
  } else if (style === 'checker') {
    const n = 8;
    const s = 1024 / n;
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const x = col * s + 3;
        const y = r * s + 3;
        ctx.fillStyle = r === 4 ? accent : ((r + col) % 2 === 0 ? primary : secondary);
        ctx.fillRect(x, y, s - 6, s - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, s - 6, 14);
        hctx.fillStyle = '#e8e8e8';
        hctx.fillRect(x * 0.5, y * 0.5, (s - 6) * 0.5, (s - 6) * 0.5);
      }
    }
  } else if (style === 'neon') {
    const slatW = 48;
    for (let x = 0; x < 1024; x += slatW) {
      ctx.fillStyle = (x / slatW) % 2 === 0 ? primary : secondary;
      ctx.fillRect(x + 3, 0, slatW - 6, 1024);
      hctx.fillStyle = '#dcdcdc';
      hctx.fillRect((x + 3) * 0.5, 0, (slatW - 6) * 0.5, 512);
    }
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(0, 460, 1024, 18);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 492, 1024, 14);
  } else {
    const cols = 6;
    const rows = 8;
    const tw = 1024 / cols;
    const th = 1024 / rows;
    const mosaicPalette = style === 'emerald'
      ? ['#047857', '#065f46', '#d97706', '#fbbf24', '#064e3b']
      : ['#0f766e', '#d97706', '#c2410c', '#eab308', '#15803d', '#b91c1c'];

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (tw * 0.5);
      const isAccentRow = r === 4;
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + off + 5;
        const y = r * th + 5;
        const w = tw - 10;
        const h = th - 10;

        if (isAccentRow) {
          ctx.fillStyle = style === 'slate' || style === 'terracotta'
            ? accent
            : mosaicPalette[Math.abs(col * 3 + r * 2) % mosaicPalette.length];
          ctx.fillRect(x, y, w, h);
        } else {
          const grad = ctx.createLinearGradient(x, y, x, y + h);
          grad.addColorStop(0, primary);
          grad.addColorStop(1, secondary);
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, w, h);
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(x, y, w, h * 0.28);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

        hctx.fillStyle = '#ececec';
        hctx.fillRect(x * 0.5, y * 0.5, w * 0.5, h * 0.5);
      }
    }
  }

  const wallMap = realWall?.wallMap || configureTexture(new THREE.CanvasTexture(c), {
    isColor: true,
    repeat: [4.5, 2.2]
  });
  const wallNormal = realWall?.wallNormal || heightCanvasToNormalMap(hc, 2.5, 4.5, 2.2);
  return { wallMap, wallNormal };
}

// --- 1024x1024 High-Detail PBR Conveyor Belt (Real PBR Override + Procedural Fallback) ---
function createBeltTexturesForTheme(theme) {
  if (realTextures.belt && realTextures.belt.beltMap && realTextures.belt.beltNormal && realTextures.belt.beltRoughness) {
    return {
      beltMap: realTextures.belt.beltMap,
      beltNormal: realTextures.belt.beltNormal,
      beltRoughness: realTextures.belt.beltRoughness
    };
  }

  const [c, ctx] = makeCanvas(1024, 1024);
  const [hc, hctx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);

  ctx.fillStyle = theme?.beltBg || '#1e222a';
  ctx.fillRect(0, 0, 1024, 1024);
  hctx.fillStyle = '#555555';
  hctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, 512, 512);

  for (let lane = 0; lane < 4; lane++) {
    if (lane % 2 === 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.fillRect(lane * 256, 0, 256, 1024);
    }
  }

  for (let i = 0; i < 6500; i++) {
    const gx = Math.random() * 1024;
    const gy = Math.random() * 1024;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(gx, gy, 3, 3);
    hctx.fillStyle = Math.random() > 0.5 ? '#6e6e6e' : '#404040';
    hctx.fillRect(gx * 0.5, gy * 0.5, 2, 2);
  }

  for (let y = 0; y < 1024; y += 64) {
    ctx.fillStyle = 'rgba(4, 6, 10, 0.78)';
    ctx.fillRect(0, y, 1024, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, y + 8, 1024, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(16, y + 28, 992, 10);

    hctx.fillStyle = '#0c0c0c';
    hctx.fillRect(0, y * 0.5, 512, 4);
    hctx.fillStyle = '#d8d8d8';
    hctx.fillRect(8, (y + 28) * 0.5, 496, 6);

    rctx.fillStyle = '#383838';
    rctx.fillRect(8, (y + 28) * 0.5, 496, 6);
  }

  ctx.fillStyle = theme?.beltLaneLine || 'rgba(250, 204, 21, 0.52)';
  [253, 509, 765].forEach((xPos) => {
    ctx.fillRect(xPos, 0, 6, 1024);
  });

  ctx.strokeStyle = 'rgba(255, 250, 230, 0.14)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let lane = 0; lane < 4; lane++) {
    const cx = lane * 256 + 128;
    for (let y = 64; y < 1024; y += 256) {
      ctx.beginPath();
      ctx.moveTo(cx - 38, y);
      ctx.lineTo(cx, y + 32);
      ctx.lineTo(cx + 38, y);
      ctx.stroke();
    }
  }

  const repeatY = 11.5;
  const beltMap = realTextures.belt?.beltMap || configureTexture(new THREE.CanvasTexture(c), {
    isColor: true,
    repeat: [1, repeatY]
  });
  const beltNormal = realTextures.belt?.beltNormal || heightCanvasToNormalMap(hc, 2.8, 1, repeatY);
  const beltRoughness = realTextures.belt?.beltRoughness || configureTexture(new THREE.CanvasTexture(rc), {
    isColor: false,
    repeat: [1, repeatY]
  });

  return { beltMap, beltNormal, beltRoughness };
}

const themeTextureCache = new Map();

export function createThemeTextures(chapterId, theme) {
  const cacheKey = `${chapterId || 1}`;
  if (themeTextureCache.has(cacheKey)) {
    return themeTextureCache.get(cacheKey);
  }

  const { wallMap, wallNormal } = createWallTexturesForTheme(theme);
  const { beltMap, beltNormal, beltRoughness } = createBeltTexturesForTheme(theme);

  const bundle = { wallMap, wallNormal, beltMap, beltNormal, beltRoughness };
  themeTextureCache.set(cacheKey, bundle);
  return bundle;
}

export function createKitchenTextures(theme) {
  const { wallMap, wallNormal, beltMap, beltNormal, beltRoughness } =
    createThemeTextures(1, theme);

  let steelNormal = realTextures.steel?.steelNormal || null;
  if (!steelNormal) {
    const [steelC, steelCtx] = makeCanvas(256, 256);
    steelCtx.fillStyle = '#808080';
    steelCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 118 + Math.floor(Math.random() * 28);
      steelCtx.fillStyle = `rgb(${v},${v},${v})`;
      steelCtx.fillRect(0, y, 256, 1);
    }
    steelNormal = heightCanvasToNormalMap(steelC, 1.2, 2, 2);
  }

  const [chkC, chkCtx] = makeCanvas(256, 128);
  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      chkCtx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#b91c1c' : '#fef3c7';
      chkCtx.fillRect(x, y, sq, sq);
    }
  }
  const checkerMap = configureTexture(new THREE.CanvasTexture(chkC), { isColor: true });

  return {
    tileMap: wallMap,
    tileNormal: wallNormal,
    beltMap,
    beltNormal,
    beltRoughness,
    steelNormal,
    checkerMap
  };
}

// --- Specialized Textures for the 10 Distinct 3D Kitchen Architectures ---

export function createDropGapTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#05070a');
  grad.addColorStop(0.65, '#0f131a');
  grad.addColorStop(1, '#1d2430');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 16; x < 512; x += 32) {
    ctx.fillRect(x, 0, 6, 114);
  }
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 118, 512, 10);

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createOceanHorizonTexture() {
  if (realTextures.backdrops.ocean) return realTextures.backdrops.ocean;

  const [c, ctx] = makeCanvas(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  sky.addColorStop(0, '#0284c7');
  sky.addColorStop(0.6, '#38bdf8');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 290);

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(820, 95, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  [[210, 95, 42], [255, 85, 50], [305, 98, 38], [560, 125, 36], [600, 118, 44]].forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#0d9488';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(180, 235, 380, 290);
  ctx.fill();

  const sea = ctx.createLinearGradient(0, 290, 0, 512);
  sea.addColorStop(0, '#0369a1');
  sea.addColorStop(0.4, '#0284c7');
  sea.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 290, 1024, 222);

  ctx.fillStyle = 'rgba(254, 249, 195, 0.45)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(Math.random() * 1024, 296 + Math.random() * 200, 18 + Math.random() * 44, 3);
  }

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createSunsetSkylineTexture() {
  if (realTextures.backdrops.sunset) return realTextures.backdrops.sunset;

  const [c, ctx] = makeCanvas(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#311042');
  sky.addColorStop(0.42, '#be185d');
  sky.addColorStop(0.75, '#f97316');
  sky.addColorStop(1, '#fde047');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(512, 315, 76, 0, Math.PI * 2);
  ctx.fill();

  let bx = 0;
  while (bx < 1024) {
    const bw = 48 + Math.floor(Math.random() * 54);
    const bh = 110 + Math.floor(Math.random() * 210);
    const by = 512 - bh;
    ctx.fillStyle = '#181024';
    ctx.fillRect(bx, by, bw - 4, bh);

    ctx.fillStyle = 'rgba(253, 224, 71, 0.65)';
    for (let wy = by + 14; wy < 495; wy += 18) {
      for (let wx = bx + 8; wx < bx + bw - 14; wx += 14) {
        if (Math.random() > 0.42) {
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
    }
    bx += bw;
  }

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createTokyoAlleySignTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#090d1f';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 492);

  ctx.shadowColor = '#ec4899';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#f472b6';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['バ', 'ー', 'ガ', 'ー', '屋'].forEach((ch, i) => {
    ctx.fillText(ch, 128, 86 + i * 84);
  });

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createOvenFireTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1c120c';
  ctx.fillRect(0, 0, 256, 256);

  const glow = ctx.createRadialGradient(128, 175, 16, 128, 160, 120);
  glow.addColorStop(0, '#fef08a');
  glow.addColorStop(0.35, '#f97316');
  glow.addColorStop(0.75, '#9a3412');
  glow.addColorStop(1, '#1c120c');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#29150b';
  ctx.fillRect(36, 198, 184, 24);
  ctx.fillRect(58, 182, 140, 20);

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createDinerBoothTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 42) {
    const g = ctx.createLinearGradient(x, 0, x + 42, 0);
    g.addColorStop(0, '#0f766e');
    g.addColorStop(0.5, '#2dd4bf');
    g.addColorStop(1, '#0f766e');
    ctx.fillStyle = g;
    ctx.fillRect(x + 2, 0, 38, 256);
  }
  ctx.fillStyle = '#fef9e7';
  ctx.fillRect(0, 0, 256, 28);
  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createMenuBoardTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ STREET GRILL MENU ★', 256, 54);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('CLASSIC BEEF  •  CRISPY CHICKEN', 256, 114);
  ctx.fillText('GRILLED SALMON  •  DOUBLE CHEESE', 256, 162);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('FRESH OFF THE BELT!', 256, 212);

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

export function createBrandSignTexture(name, theme) {
  const [c, ctx] = makeCanvas(512, 128);
  const topCol = theme?.signTop || '#991b1b';
  const botCol = theme?.signBot || '#c2410c';
  const borderCol = theme?.signBorder || '#facc15';

  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.5, botCol);
  grad.addColorStop(1, topCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fffbeb';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'BURGER KITCHEN').toUpperCase().slice(0, 22), 256, 66);

  return configureTexture(new THREE.CanvasTexture(c), { isColor: true, clamp: true });
}

// --- High-Resolution Procedural Food Fallback Textures (used for items without a .glb) ---
export function createFoodTextures() {
  const makeFoodTex = (canvas) => configureTexture(new THREE.CanvasTexture(canvas), { isColor: true });

  // 1. 1024x1024 Golden-Toasted Brioche Bun + Normal
  const [bunC, bunCtx] = makeCanvas(1024, 1024);
  const [bunH, bunHCtx] = makeCanvas(512, 512);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 1024);
  bunGrad.addColorStop(0, '#8c3606');
  bunGrad.addColorStop(0.36, '#d46e18');
  bunGrad.addColorStop(0.74, '#f0ae48');
  bunGrad.addColorStop(1, '#fae3aa');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 1024, 1024);
  bunHCtx.fillStyle = '#808080';
  bunHCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(92,34,6,0.14)' : 'rgba(255,244,208,0.15)';
    bunCtx.fillRect(x, y, 4, 4);
    bunHCtx.fillStyle = Math.random() > 0.5 ? '#646464' : '#a8a8a8';
    bunHCtx.fillRect(x * 0.5, y * 0.5, 2, 2);
  }
  const bunMap = makeFoodTex(bunC);
  const bunNormal = heightCanvasToNormalMap(bunH, 1.5);

  // 2. 1024x1024 Flame-Seared Juicy Beef Patty + Deep Grill-Mark Normal
  const [pattyC, pattyCtx] = makeCanvas(1024, 1024);
  const [pattyH, pattyHCtx] = makeCanvas(512, 512);
  pattyCtx.fillStyle = '#4c1d0d';
  pattyCtx.fillRect(0, 0, 1024, 1024);
  pattyHCtx.fillStyle = '#787878';
  pattyHCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024, r = 3 + Math.random() * 8;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#2b0d04' : '#85381c';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyHCtx.fillStyle = Math.random() > 0.5 ? '#242424' : '#eaeaea';
    pattyHCtx.beginPath();
    pattyHCtx.arc(x * 0.5, y * 0.5, r * 0.55, 0, Math.PI * 2);
    pattyHCtx.fill();
  }
  pattyCtx.strokeStyle = 'rgba(12, 3, 1, 0.88)';
  pattyCtx.lineWidth = 42;
  pattyHCtx.strokeStyle = '#0e0e0e';
  pattyHCtx.lineWidth = 21;
  for (let d = -1024; d < 2048; d += 172) {
    pattyCtx.beginPath();
    pattyCtx.moveTo(d, 0);
    pattyCtx.lineTo(d + 1024, 1024);
    pattyCtx.stroke();
    pattyHCtx.beginPath();
    pattyHCtx.moveTo(d * 0.5, 0);
    pattyHCtx.lineTo((d + 1024) * 0.5, 512);
    pattyHCtx.stroke();
  }
  const pattyMap = makeFoodTex(pattyC);
  const pattyNormal = heightCanvasToNormalMap(pattyH, 3.0);

  // 3. Crispy Chicken
  const [chkC, chkCtx] = makeCanvas(512, 512);
  const [chkH, chkHCtx] = makeCanvas(256, 256);
  chkCtx.fillStyle = '#cf7817';
  chkCtx.fillRect(0, 0, 512, 512);
  chkHCtx.fillStyle = '#707070';
  chkHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 6;
    const pick = Math.random();
    chkCtx.fillStyle = pick < 0.30 ? '#9a4809' : pick < 0.72 ? '#e69727' : '#fcd675';
    chkCtx.beginPath();
    chkCtx.arc(x, y, r, 0, Math.PI * 2);
    chkCtx.fill();
    chkHCtx.fillStyle = pick < 0.5 ? '#202020' : '#f4f4f4';
    chkHCtx.beginPath();
    chkHCtx.arc(x * 0.5, y * 0.5, r * 0.55, 0, Math.PI * 2);
    chkHCtx.fill();
  }
  const chickenMap = makeFoodTex(chkC);
  const chickenNormal = heightCanvasToNormalMap(chkH, 3.1);

  // 4. Crispy Fish
  const [fishC, fishCtx] = makeCanvas(512, 512);
  const [fishH, fishHCtx] = makeCanvas(256, 256);
  fishCtx.fillStyle = '#e5a43a';
  fishCtx.fillRect(0, 0, 512, 512);
  fishHCtx.fillStyle = '#787878';
  fishHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 1.8 + Math.random() * 5;
    const pick = Math.random();
    fishCtx.fillStyle = pick < 0.28 ? '#c07419' : pick < 0.78 ? '#f2bd52' : '#fef08a';
    fishCtx.beginPath();
    fishCtx.arc(x, y, r, 0, Math.PI * 2);
    fishCtx.fill();
    fishHCtx.fillStyle = pick < 0.5 ? '#303030' : '#f0f0f0';
    fishHCtx.beginPath();
    fishHCtx.arc(x * 0.5, y * 0.5, r * 0.5, 0, Math.PI * 2);
    fishHCtx.fill();
  }
  for (let p = 0; p < 140; p++) {
    fishCtx.fillStyle = '#15803d';
    fishCtx.fillRect(Math.random() * 512, Math.random() * 512, 4, 3);
  }
  const fishMap = makeFoodTex(fishC);
  const fishNormal = heightCanvasToNormalMap(fishH, 2.8);

  // 5. Grilled Salmon
  const [salC, salCtx] = makeCanvas(512, 512);
  const [salH, salHCtx] = makeCanvas(256, 256);
  const salGrad = salCtx.createLinearGradient(0, 0, 512, 512);
  salGrad.addColorStop(0, '#f97352');
  salGrad.addColorStop(0.5, '#fb8161');
  salGrad.addColorStop(1, '#ea583c');
  salCtx.fillStyle = salGrad;
  salCtx.fillRect(0, 0, 512, 512);
  salHCtx.fillStyle = '#909090';
  salHCtx.fillRect(0, 0, 256, 256);
  salCtx.strokeStyle = 'rgba(255, 236, 224, 0.76)';
  salCtx.lineWidth = 7;
  salHCtx.strokeStyle = '#606060';
  salHCtx.lineWidth = 4;
  for (let y = 16; y < 512; y += 38) {
    salCtx.beginPath();
    salCtx.moveTo(0, y);
    salCtx.bezierCurveTo(170, y - 24, 340, y + 24, 512, y - 8);
    salCtx.stroke();
    salHCtx.beginPath();
    salHCtx.moveTo(0, y * 0.5);
    salHCtx.bezierCurveTo(85, (y - 24) * 0.5, 170, (y + 24) * 0.5, 256, (y - 8) * 0.5);
    salHCtx.stroke();
  }
  salCtx.strokeStyle = 'rgba(68, 22, 8, 0.65)';
  salCtx.lineWidth = 18;
  for (let d = -256; d < 768; d += 120) {
    salCtx.beginPath();
    salCtx.moveTo(d, 0);
    salCtx.lineTo(d + 220, 512);
    salCtx.stroke();
  }
  const salmonMap = makeFoodTex(salC);
  const salmonNormal = heightCanvasToNormalMap(salH, 2.1);

  // 6. Sausage
  const [sauC, sauCtx] = makeCanvas(512, 512);
  sauCtx.fillStyle = '#992b16';
  sauCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    sauCtx.fillStyle = Math.random() > 0.5 ? '#c24125' : '#6e1b0c';
    sauCtx.fillRect(Math.random() * 512, Math.random() * 512, 5, 5);
  }
  sauCtx.strokeStyle = 'rgba(24, 6, 3, 0.80)';
  sauCtx.lineWidth = 18;
  for (let y = 48; y < 512; y += 104) {
    sauCtx.beginPath();
    sauCtx.moveTo(0, y);
    sauCtx.lineTo(512, y + 34);
    sauCtx.stroke();
  }
  const sausageMap = makeFoodTex(sauC);

  // 7. Bacon
  const [bacC, bacCtx] = makeCanvas(512, 256);
  bacCtx.fillStyle = '#7f1d1d';
  bacCtx.fillRect(0, 0, 512, 256);
  bacCtx.fillStyle = '#f5d0b5';
  bacCtx.fillRect(0, 48, 512, 36);
  bacCtx.fillRect(0, 148, 512, 40);
  bacCtx.fillStyle = '#991b1b';
  bacCtx.fillRect(0, 84, 512, 64);
  const baconMap = makeFoodTex(bacC);

  // 8. Swiss Cheese
  const [swiC, swiCtx] = makeCanvas(512, 512);
  swiCtx.fillStyle = '#fef3c7';
  swiCtx.fillRect(0, 0, 512, 512);
  [
    [112, 124, 44], [360, 116, 36], [244, 252, 56],
    [116, 380, 32], [384, 364, 48], [280, 424, 24]
  ].forEach(([hx, hy, hr]) => {
    swiCtx.fillStyle = '#d9b56a';
    swiCtx.beginPath();
    swiCtx.arc(hx, hy, hr, 0, Math.PI * 2);
    swiCtx.fill();
    swiCtx.fillStyle = '#b48a3e';
    swiCtx.beginPath();
    swiCtx.arc(hx + 4, hy + 4, hr * 0.72, 0, Math.PI * 2);
    swiCtx.fill();
  });
  const swissCheeseMap = makeFoodTex(swiC);

  // 9. Halloumi
  const [halC, halCtx] = makeCanvas(512, 512);
  const [halH, halHCtx] = makeCanvas(256, 256);
  halCtx.fillStyle = '#fffbeb';
  halCtx.fillRect(0, 0, 512, 512);
  halHCtx.fillStyle = '#b0b0b0';
  halHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 800; i++) {
    halCtx.fillStyle = 'rgba(234, 179, 8, 0.12)';
    halCtx.fillRect(Math.random() * 512, Math.random() * 512, 6, 6);
  }
  for (let y = 64; y < 512; y += 108) {
    halCtx.fillStyle = '#b45309';
    halCtx.fillRect(0, y, 512, 32);
    halCtx.fillStyle = '#78350f';
    halCtx.fillRect(0, y + 8, 512, 14);
    halHCtx.fillStyle = '#404040';
    halHCtx.fillRect(0, (y + 4) * 0.5, 256, 12);
  }
  const halloumiMap = makeFoodTex(halC);
  const halloumiNormal = heightCanvasToNormalMap(halH, 2.2);

  // 10. Hash Brown
  const [hbC, hbCtx] = makeCanvas(512, 512);
  const [hbH, hbHCtx] = makeCanvas(256, 256);
  hbCtx.fillStyle = '#d98a2b';
  hbCtx.fillRect(0, 0, 512, 512);
  hbHCtx.fillStyle = '#707070';
  hbHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 18 + Math.random() * 30;
    const ang = (Math.random() - 0.5) * 0.8;
    hbCtx.strokeStyle = Math.random() > 0.4 ? '#f3b74f' : '#a45714';
    hbCtx.lineWidth = 6;
    hbCtx.beginPath();
    hbCtx.moveTo(x, y);
    hbCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hbCtx.stroke();

    hbHCtx.strokeStyle = Math.random() > 0.5 ? '#eaeaea' : '#2a2a2a';
    hbHCtx.lineWidth = 3.5;
    hbHCtx.beginPath();
    hbHCtx.moveTo(x * 0.5, y * 0.5);
    hbHCtx.lineTo((x + Math.cos(ang) * len) * 0.5, (y + Math.sin(ang) * len) * 0.5);
    hbHCtx.stroke();
  }
  const hashBrownMap = makeFoodTex(hbC);
  const hashBrownNormal = heightCanvasToNormalMap(hbH, 2.5);

  // 11. Caramelized Onion
  const [coC, coCtx] = makeCanvas(512, 512);
  coCtx.fillStyle = '#5c260a';
  coCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    coCtx.strokeStyle = Math.random() > 0.4 ? '#b45309' : '#7c2d12';
    coCtx.lineWidth = 7 + Math.random() * 7;
    coCtx.beginPath();
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    coCtx.arc(sx, sy, 26 + Math.random() * 40, 0, Math.PI * 1.1);
    coCtx.stroke();
  }
  const caramelizedOnionMap = makeFoodTex(coC);

  // 12. Tomato
  const [tomC, tomCtx] = makeCanvas(512, 512);
  tomCtx.fillStyle = '#b91c1c';
  tomCtx.fillRect(0, 0, 512, 512);
  tomCtx.fillStyle = '#dc2626';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 232, 0, Math.PI * 2);
  tomCtx.fill();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const cx = 256 + Math.cos(a) * 116;
    const cy = 256 + Math.sin(a) * 116;
    tomCtx.fillStyle = '#991b1b';
    tomCtx.beginPath();
    tomCtx.arc(cx, cy, 54, 0, Math.PI * 2);
    tomCtx.fill();
    tomCtx.fillStyle = '#fef08a';
    for (let k = -2; k <= 2; k++) {
      const sa = a + k * 0.28;
      tomCtx.beginPath();
      tomCtx.ellipse(cx + Math.cos(sa) * 20, cy + Math.sin(sa) * 20, 8.5, 4.5, sa, 0, Math.PI * 2);
      tomCtx.fill();
    }
  }
  tomCtx.fillStyle = '#fca5a5';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 42, 0, Math.PI * 2);
  tomCtx.fill();
  const tomatoMap = makeFoodTex(tomC);

  // 13. Lemon
  const [lemC, lemCtx] = makeCanvas(512, 512);
  lemCtx.fillStyle = '#eab308';
  lemCtx.fillRect(0, 0, 512, 512);
  lemCtx.fillStyle = '#fefce8';
  lemCtx.beginPath();
  lemCtx.arc(256, 256, 228, 0, Math.PI * 2);
  lemCtx.fill();
  for (let s = 0; s < 8; s++) {
    const a0 = (s / 8) * Math.PI * 2 + 0.06;
    const a1 = ((s + 1) / 8) * Math.PI * 2 - 0.06;
    lemCtx.fillStyle = '#fde047';
    lemCtx.beginPath();
    lemCtx.moveTo(256, 256);
    lemCtx.arc(256, 256, 200, a0, a1);
    lemCtx.closePath();
    lemCtx.fill();
  }
  lemCtx.fillStyle = '#fef9c3';
  lemCtx.beginPath();
  lemCtx.arc(256, 256, 32, 0, Math.PI * 2);
  lemCtx.fill();
  const lemonMap = makeFoodTex(lemC);

  // 14. Pickle
  const [picC, picCtx] = makeCanvas(512, 512);
  picCtx.fillStyle = '#14532d';
  picCtx.fillRect(0, 0, 512, 512);
  picCtx.fillStyle = '#4d7c0f';
  picCtx.beginPath();
  picCtx.arc(256, 256, 228, 0, Math.PI * 2);
  picCtx.fill();
  picCtx.fillStyle = '#bef264';
  picCtx.beginPath();
  picCtx.arc(256, 256, 144, 0, Math.PI * 2);
  picCtx.fill();
  const pickleMap = makeFoodTex(picC);

  // 15. Lettuce
  const [letC, letCtx] = makeCanvas(512, 512);
  const lg = letCtx.createRadialGradient(256, 256, 24, 256, 256, 256);
  lg.addColorStop(0, '#d9f99d');
  lg.addColorStop(0.5, '#22c55e');
  lg.addColorStop(1, '#15803d');
  letCtx.fillStyle = lg;
  letCtx.fillRect(0, 0, 512, 512);
  const lettuceMap = makeFoodTex(letC);

  // 16-19. Specialty Sauces
  const [ranC, ranCtx] = makeCanvas(256, 256);
  ranCtx.fillStyle = '#f8fafc';
  ranCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ranCtx.fillStyle = Math.random() > 0.3 ? '#15803d' : '#475569';
    ranCtx.beginPath();
    ranCtx.arc(Math.random() * 256, Math.random() * 256, 2.2 + Math.random() * 2.5, 0, Math.PI * 2);
    ranCtx.fill();
  }
  const ranchMap = makeFoodTex(ranC);

  const [gmC, gmCtx] = makeCanvas(256, 256);
  gmCtx.fillStyle = '#fef9e7';
  gmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    gmCtx.fillStyle = Math.random() > 0.45 ? '#22c55e' : '#b45309';
    gmCtx.beginPath();
    gmCtx.arc(Math.random() * 256, Math.random() * 256, 2.0 + Math.random() * 2.5, 0, Math.PI * 2);
    gmCtx.fill();
  }
  const garlicMayoMap = makeFoodTex(gmC);

  const [tarC, tarCtx] = makeCanvas(256, 256);
  tarCtx.fillStyle = '#f7fee7';
  tarCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    tarCtx.fillStyle = Math.random() > 0.35 ? '#4d7c0f' : '#166534';
    tarCtx.beginPath();
    tarCtx.arc(Math.random() * 256, Math.random() * 256, 2.6 + Math.random() * 3.8, 0, Math.PI * 2);
    tarCtx.fill();
  }
  const tartarMap = makeFoodTex(tarC);

  const [truC, truCtx] = makeCanvas(256, 256);
  truCtx.fillStyle = '#ede3d1';
  truCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    truCtx.fillStyle = Math.random() > 0.3 ? '#1c1917' : '#57534e';
    truCtx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const truffleMayoMap = makeFoodTex(truC);

  // 20. Spoiled / Hazard Textures
  const [molC, molCtx] = makeCanvas(256, 256);
  molCtx.fillStyle = '#c5c77e';
  molCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 55; i++) {
    molCtx.fillStyle = Math.random() > 0.4 ? '#0f766e' : '#365314';
    molCtx.beginPath();
    molCtx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    molCtx.fill();
  }
  const moldyCheeseMap = makeFoodTex(molC);

  const [spTomC, spTomCtx] = makeCanvas(256, 256);
  spTomCtx.fillStyle = '#5c3a21';
  spTomCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 50; i++) {
    spTomCtx.fillStyle = Math.random() > 0.4 ? '#84cc16' : '#2e2418';
    spTomCtx.beginPath();
    spTomCtx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    spTomCtx.fill();
  }
  const spoiledTomatoMap = makeFoodTex(spTomC);

  const [spSauC, spSauCtx] = makeCanvas(256, 256);
  spSauCtx.fillStyle = '#4d7c0f';
  spSauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    spSauCtx.fillStyle = Math.random() > 0.45 ? '#a3e635' : '#365314';
    spSauCtx.beginPath();
    spSauCtx.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 14, 0, Math.PI * 2);
    spSauCtx.fill();
  }
  const spoiledSauceMap = makeFoodTex(spSauC);

  const [spFishC, spFishCtx] = makeCanvas(256, 256);
  spFishCtx.fillStyle = '#657267';
  spFishCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    spFishCtx.fillStyle = Math.random() > 0.45 ? '#4d7c0f' : '#3f4942';
    spFishCtx.beginPath();
    spFishCtx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 16, 0, Math.PI * 2);
    spFishCtx.fill();
  }
  const spoiledFishMap = makeFoodTex(spFishC);

  const [burnC, burnCtx] = makeCanvas(256, 256);
  burnCtx.fillStyle = '#111111';
  burnCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    burnCtx.fillStyle = Math.random() > 0.72 ? '#292524' : '#050505';
    burnCtx.fillRect(Math.random() * 256, Math.random() * 256, 5, 5);
  }
  burnCtx.strokeStyle = '#ea580c';
  burnCtx.lineWidth = 3;
  for (let k = 0; k < 5; k++) {
    burnCtx.beginPath();
    burnCtx.moveTo(Math.random() * 256, Math.random() * 256);
    burnCtx.lineTo(Math.random() * 256, Math.random() * 256);
    burnCtx.stroke();
  }
  const burntMap = makeFoodTex(burnC);

  return {
    bunMap, bunNormal,
    pattyMap, pattyNormal,
    chickenMap, chickenNormal,
    fishMap, fishNormal,
    salmonMap, salmonNormal,
    sausageMap, baconMap,
    swissCheeseMap,
    halloumiMap, halloumiNormal,
    hashBrownMap, hashBrownNormal,
    caramelizedOnionMap,
    tomatoMap, lemonMap, pickleMap, lettuceMap,
    ranchMap, garlicMayoMap, tartarMap, truffleMayoMap,
    moldyCheeseMap, spoiledTomatoMap, spoiledSauceMap, spoiledFishMap, burntMap
  };
}
