import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/**
 * Converts a grayscale height canvas into a true tangent-space RGB NormalMap
 * using a fast Sobel kernel so Three.js PBR lighting catches grooves, breading,
 * grill marks, tile bevels, and marble veins cleanly at 60 FPS on mobile.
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
  return tex;
}

/**
 * Soft radial shadow disc placed directly under every rolling ingredient
 * and burger layer so nothing ever looks like it is floating.
 */
let contactShadowCache = null;
export function createContactShadowTexture() {
  if (contactShadowCache) return contactShadowCache;
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(8, 5, 2, 0.62)');
  grad.addColorStop(0.55, 'rgba(8, 5, 2, 0.30)');
  grad.addColorStop(1.0, 'rgba(8, 5, 2, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  contactShadowCache = tex;
  return tex;
}

/**
 * Carrara Marble Slab texture for the Chef Shop cosmetic serving plate.
 */
let marblePlateCache = null;
export function createMarblePlateTexture() {
  if (marblePlateCache) return marblePlateCache;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 20; i++) {
    const g = ctx.createRadialGradient(
      Math.random() * 256, Math.random() * 256, 4,
      Math.random() * 256, Math.random() * 256, 70
    );
    g.addColorStop(0, 'rgba(203, 213, 225, 0.36)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  for (let v = 0; v < 10; v++) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(217, 165, 32, 0.58)' : 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = v % 3 === 0 ? 2.0 : 1.2;
    for (let s = 0; s < 8; s++) {
      x += 20 + Math.random() * 28;
      y += (Math.random() - 0.45) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  marblePlateCache = tex;
  return tex;
}

/**
 * Cached crisp floating pill badge texture for conveyor item callouts.
 * Cached by label + style so zero canvases are allocated during gameplay.
 */
const calloutTexCache = new Map();
export function createBeltCalloutTexture(label, style = 'normal') {
  const key = `${style}:${label}`;
  if (calloutTexCache.has(key)) return calloutTexCache.get(key);

  const [c, ctx] = makeCanvas(256, 72);
  ctx.clearRect(0, 0, 256, 72);

  let bg = 'rgba(20, 16, 13, 0.86)';
  let border = '#f59e0b';
  let textCol = '#fffbeb';

  if (style === 'spoiled') {
    bg = 'rgba(153, 27, 27, 0.92)';
    border = '#fca5a5';
    textCol = '#ffffff';
  } else if (style === 'sauce') {
    bg = 'rgba(30, 27, 75, 0.88)';
    border = '#fde047';
    textCol = '#fef9c3';
  } else if (style === 'bun') {
    bg = 'rgba(180, 83, 9, 0.92)';
    border = '#fef08a';
    textCol = '#ffffff';
  }

  // Rounded pill
  const x = 10, y = 10, w = 236, h = 52, r = 24;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  const text = String(label || '').slice(0, 16);
  ctx.fillStyle = textCol;
  ctx.font = text.length > 12 ? '900 24px system-ui, sans-serif' : '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 37);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  calloutTexCache.set(key, tex);
  return tex;
}

// --- Chapter-Themed Wall Generator (Supports All 10 Kitchen Themes) ---
function createWallTexturesForTheme(theme) {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);

  const style = theme?.wallStyle || 'warmTile';
  const primary = theme?.wallPrimary || '#f6df9e';
  const secondary = theme?.wallSecondary || '#e5c473';
  const accent = theme?.wallAccent || '#c2410c';
  const grout = theme?.groutColor || '#b99b6b';

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, 256, 256);

  if (style === 'obsidianMarble' || style === 'whiteMarble') {
    const isDark = style === 'obsidianMarble';
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    hctx.fillStyle = '#d8d8d8';
    hctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 40; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 512;
      const gr = 40 + Math.random() * 90;
      const g = ctx.createRadialGradient(gx, gy, 5, gx, gy, gr);
      g.addColorStop(0, isDark ? 'rgba(52, 52, 66, 0.35)' : 'rgba(203, 213, 225, 0.32)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }

    for (let v = 0; v < 14; v++) {
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const isGoldVein = v % 3 === 0;
      ctx.strokeStyle = isDark
        ? (isGoldVein ? 'rgba(245, 158, 11, 0.55)' : 'rgba(148, 163, 184, 0.24)')
        : (isGoldVein ? 'rgba(217, 165, 32, 0.42)' : 'rgba(148, 163, 184, 0.35)');
      ctx.lineWidth = isGoldVein ? 2.4 : 1.4;
      for (let s = 0; s < 10; s++) {
        x += 36 + Math.random() * 44;
        y += (Math.random() - 0.42) * 58;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = isDark ? 'rgba(250, 204, 21, 0.28)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeRect(258, 2, 252, 252);
    ctx.strokeRect(2, 258, 252, 252);
    ctx.strokeRect(258, 258, 252, 252);

    hctx.strokeStyle = '#606060';
    hctx.lineWidth = 2;
    hctx.strokeRect(1, 1, 126, 126);
    hctx.strokeRect(129, 1, 126, 126);
    hctx.strokeRect(1, 129, 126, 126);
    hctx.strokeRect(129, 129, 126, 126);
  } else if (style === 'brick') {
    const rows = 10;
    const cols = 4;
    const bw = 512 / cols;
    const bh = 512 / rows;
    const shades = ['#9a3412', '#862b0e', '#7c2d12', '#a83c17', '#6c2410'];

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off + 4;
        const y = r * bh + 4;
        const w = bw - 8;
        const h = bh - 8;
        ctx.fillStyle = shades[Math.abs(r * 5 + col * 3) % shades.length];
        ctx.fillRect(x, y, w, h);
        for (let k = 0; k < 20; k++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,210,175,0.10)' : 'rgba(25,10,4,0.18)';
          ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 4, 3);
        }
        hctx.fillStyle = '#dcdcdc';
        hctx.fillRect(x * 0.5, y * 0.5, w * 0.5, h * 0.5);
      }
    }
  } else if (style === 'checker') {
    const n = 8;
    const s = 512 / n;
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const x = col * s + 2;
        const y = r * s + 2;
        ctx.fillStyle = r === 4 ? accent : ((r + col) % 2 === 0 ? primary : secondary);
        ctx.fillRect(x, y, s - 4, s - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x, y, s - 4, 8);
        hctx.fillStyle = '#e5e5e5';
        hctx.fillRect(x * 0.5, y * 0.5, (s - 4) * 0.5, (s - 4) * 0.5);
      }
    }
  } else if (style === 'neon') {
    const cols = 6;
    const rows = 8;
    const tw = 512 / cols;
    const th = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + off + 3;
        const y = r * th + 3;
        ctx.fillStyle = (r + col) % 2 === 0 ? primary : secondary;
        ctx.fillRect(x, y, tw - 6, th - 6);
        hctx.fillStyle = '#dcdcdc';
        hctx.fillRect(x * 0.5, y * 0.5, (tw - 6) * 0.5, (th - 6) * 0.5);
      }
    }
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(0, 232, 512, 10);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 250, 512, 8);
  } else {
    const cols = 6;
    const rows = 8;
    const tw = 512 / cols;
    const th = 512 / rows;
    const mosaicPalette = style === 'coastal'
      ? ['#0284c7', '#38bdf8', '#e0f2fe', '#0369a1', '#f8fafc']
      : style === 'emerald'
        ? ['#047857', '#065f46', '#d97706', '#fbbf24', '#064e3b']
        : ['#0f766e', '#d97706', '#c2410c', '#eab308', '#15803d', '#b91c1c'];

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (tw * 0.5);
      const isAccentRow = r === 4 || (style === 'warmTile' && r === 5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + off + 3;
        const y = r * th + 3;
        const w = tw - 6;
        const h = th - 6;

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
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

        hctx.fillStyle = '#ececec';
        hctx.fillRect(x * 0.5, y * 0.5, w * 0.5, h * 0.5);
      }
    }
  }

  const wallMap = new THREE.CanvasTexture(c);
  wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;
  wallMap.repeat.set(5.0, 2.5);
  wallMap.colorSpace = THREE.SRGBColorSpace;

  const wallNormal = heightCanvasToNormalMap(hc, 2.2, 5.0, 2.5);
  return { wallMap, wallNormal };
}

// --- Chapter-Themed Countertop Generator (Wood / Stone / Marble / Dark Marble) ---
function createCounterTexturesForTheme(theme) {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);

  const style = theme?.counterStyle || 'wood';
  const primary = theme?.counterPrimary || '#9c5f2c';
  const secondary = theme?.counterSecondary || '#864e20';

  if (style === 'wood') {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    hctx.fillStyle = '#909090';
    hctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 512; x += 32) {
      const tone = (x / 32) % 3;
      ctx.fillStyle = tone === 0 ? secondary : primary;
      ctx.fillRect(x, 0, 31, 512);
      ctx.fillStyle = 'rgba(28, 12, 4, 0.25)';
      ctx.fillRect(x + 31, 0, 1, 512);

      hctx.fillStyle = '#404040';
      hctx.fillRect((x + 31) * 0.5, 0, 1, 256);

      for (let i = 0; i < 55; i++) {
        const gx = x + Math.random() * 28;
        const gy = Math.random() * 512;
        const gl = 24 + Math.random() * 52;
        ctx.fillStyle = Math.random() > 0.45 ? 'rgba(38, 18, 5, 0.14)' : 'rgba(255, 224, 178, 0.08)';
        ctx.fillRect(gx, gy, 2, gl);
        hctx.fillStyle = '#7a7a7a';
        hctx.fillRect(gx * 0.5, gy * 0.5, 1, gl * 0.5);
      }
    }
  } else if (style === 'marble' || style === 'darkMarble') {
    const isDark = style === 'darkMarble';
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    hctx.fillStyle = '#b0b0b0';
    hctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 36; i++) {
      const g = ctx.createRadialGradient(
        Math.random() * 512, Math.random() * 512, 6,
        Math.random() * 512, Math.random() * 512, 95
      );
      g.addColorStop(0, isDark ? 'rgba(60, 60, 72, 0.30)' : 'rgba(180, 172, 160, 0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }

    for (let v = 0; v < 16; v++) {
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = isDark
        ? (v % 3 === 0 ? 'rgba(250, 204, 21, 0.50)' : 'rgba(148, 163, 184, 0.22)')
        : (v % 4 === 0 ? 'rgba(202, 138, 4, 0.30)' : 'rgba(148, 163, 184, 0.34)');
      ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.3;
      for (let s = 0; s < 10; s++) {
        x += 34 + Math.random() * 42;
        y += (Math.random() - 0.45) * 52;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    hctx.fillStyle = '#909090';
    hctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 2400; i++) {
      const sx = Math.random() * 512;
      const sy = Math.random() * 512;
      const r = 1 + Math.random() * 2.5;
      ctx.fillStyle = Math.random() > 0.5 ? secondary : 'rgba(255,255,255,0.16)';
      ctx.fillRect(sx, sy, r, r);
      hctx.fillStyle = Math.random() > 0.5 ? '#b4b4b4' : '#707070';
      hctx.fillRect(sx * 0.5, sy * 0.5, 1.5, 1.5);
    }
  }

  const counterMap = new THREE.CanvasTexture(c);
  counterMap.wrapS = counterMap.wrapT = THREE.RepeatWrapping;
  counterMap.repeat.set(4.5, 8.2);
  counterMap.colorSpace = THREE.SRGBColorSpace;

  const counterNormal = heightCanvasToNormalMap(hc, style === 'wood' ? 1.8 : 0.9, 4.5, 8.2);
  return { counterMap, counterNormal };
}

// --- Chapter-Themed Extra-Long 4-Lane Conveyor Belt ---
function createBeltTexturesForTheme(theme) {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);

  ctx.fillStyle = theme?.beltBg || '#22262e';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#505050';
  hctx.fillRect(0, 0, 256, 256);

  for (let lane = 0; lane < 4; lane++) {
    if (lane % 2 === 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
      ctx.fillRect(lane * 128, 0, 128, 512);
    }
  }

  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(6, 8, 12, 0.65)';
    ctx.fillRect(0, y, 512, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, y + 5, 512, 2);

    hctx.fillStyle = '#121212';
    hctx.fillRect(0, y * 0.5, 256, 3);
    hctx.fillStyle = '#c8c8c8';
    hctx.fillRect(5, (y + 12) * 0.5, 246, 4);
  }

  ctx.fillStyle = theme?.beltLaneLine || 'rgba(245, 158, 11, 0.48)';
  [126, 254, 382].forEach((xPos) => {
    ctx.fillRect(xPos, 0, 4, 512);
  });

  ctx.strokeStyle = 'rgba(255, 250, 225, 0.11)';
  ctx.lineWidth = 4;
  for (let lane = 0; lane < 4; lane++) {
    const cx = lane * 128 + 64;
    for (let y = 32; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(cx - 20, y);
      ctx.lineTo(cx, y + 18);
      ctx.lineTo(cx + 20, y);
      ctx.stroke();
    }
  }

  const repeatY = 12.4;
  const beltMap = new THREE.CanvasTexture(c);
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping;
  beltMap.repeat.set(1, repeatY);
  beltMap.colorSpace = THREE.SRGBColorSpace;

  const beltNormal = heightCanvasToNormalMap(hc, 2.4, 1, repeatY);
  return { beltMap, beltNormal };
}

const themeTextureCache = new Map();

export function createThemeTextures(chapterId, theme) {
  const cacheKey = `${chapterId || 1}`;
  if (themeTextureCache.has(cacheKey)) {
    return themeTextureCache.get(cacheKey);
  }

  const { wallMap, wallNormal } = createWallTexturesForTheme(theme);
  const { counterMap, counterNormal } = createCounterTexturesForTheme(theme);
  const { beltMap, beltNormal } = createBeltTexturesForTheme(theme);

  const bundle = { wallMap, wallNormal, counterMap, counterNormal, beltMap, beltNormal };
  themeTextureCache.set(cacheKey, bundle);
  return bundle;
}

export function createKitchenTextures(theme) {
  const { wallMap, wallNormal, counterMap, counterNormal, beltMap, beltNormal } =
    createThemeTextures(1, theme);

  const [steelC, steelCtx] = makeCanvas(256, 256);
  steelCtx.fillStyle = '#808080';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 118 + Math.floor(Math.random() * 28);
    steelCtx.fillStyle = `rgb(${v},${v},${v})`;
    steelCtx.fillRect(0, y, 256, 1);
  }
  const steelNormal = heightCanvasToNormalMap(steelC, 1.1, 2, 2);

  const [chkC, chkCtx] = makeCanvas(256, 128);
  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      chkCtx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#b91c1c' : '#fef3c7';
      chkCtx.fillRect(x, y, sq, sq);
    }
  }
  const checkerMap = new THREE.CanvasTexture(chkC);
  checkerMap.wrapS = checkerMap.wrapT = THREE.RepeatWrapping;
  checkerMap.colorSpace = THREE.SRGBColorSpace;

  return {
    tileMap: wallMap,
    tileNormal: wallNormal,
    woodMap: counterMap,
    woodNormal: counterNormal,
    beltMap,
    beltNormal,
    steelNormal,
    checkerMap
  };
}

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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPrepBoardTexture() {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#d49a5a';
  ctx.fillRect(0, 0, 512, 320);

  for (let y = 0; y < 320; y += 20) {
    ctx.fillStyle = y % 40 === 0 ? 'rgba(130, 74, 24, 0.14)' : 'rgba(255, 232, 190, 0.10)';
    ctx.fillRect(0, y, 512, 18);
  }

  ctx.strokeStyle = '#7c4518';
  ctx.lineWidth = 9;
  ctx.strokeRect(22, 22, 468, 276);

  ctx.strokeStyle = 'rgba(124, 69, 24, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 160, 92, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFryerFrontTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 18, 224, 62);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(28, 30, 86, 36);
  ctx.fillRect(142, 30, 86, 36);
  ctx.fillStyle = '#f97316';
  ctx.font = '900 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('185°C', 71, 49);
  ctx.fillText('190°C', 185, 49);

  ctx.fillStyle = '#475569';
  for (let y = 112; y <= 216; y += 22) {
    ctx.fillRect(36, y, 184, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWindowTexture() {
  const [c, ctx] = makeCanvas(512, 384);
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#0284c7');
  sky.addColorStop(0.55, '#7dd3fc');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 384);

  ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
  ctx.beginPath();
  ctx.arc(400, 95, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 235, 0.92)';
  [[120, 125, 40], [160, 115, 48], [202, 128, 36]].forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#15803d';
  for (let x = 20; x <= 500; x += 65) {
    ctx.beginPath();
    ctx.arc(x, 368, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(248, 0, 16, 384);
  ctx.fillRect(0, 184, 512, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOvenFrontTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);

  const glow = ctx.createRadialGradient(128, 150, 18, 128, 150, 100);
  glow.addColorStop(0, '#fb923c');
  glow.addColorStop(0.65, '#9a3412');
  glow.addColorStop(1, '#29150b');
  ctx.fillStyle = glow;
  ctx.fillRect(28, 86, 200, 134);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 86, 200, 134);

  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 12, 236, 54);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(46 + i * 54, 39, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(44 + i * 54, 27, 4, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClockTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 16;
  ctx.stroke();

  ctx.fillStyle = '#292524';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 66);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(186, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrashLabelTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(24, 74, 208, 108);
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 7;
  ctx.strokeRect(24, 74, 208, 108);
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRASH', 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'BURGER KITCHEN').toUpperCase().slice(0, 22), 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Upgraded Appetizing PBR Food Textures (Albedo + True Tangent-Space Normals) ---
export function createFoodTextures() {
  // 1. Rich Golden-Toasted Brioche Bun + Normal
  const [bunC, bunCtx] = makeCanvas(512, 512);
  const [bunH, bunHCtx] = makeCanvas(256, 256);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 512);
  bunGrad.addColorStop(0, '#9a3f08');
  bunGrad.addColorStop(0.38, '#d46e18');
  bunGrad.addColorStop(0.76, '#eca944');
  bunGrad.addColorStop(1, '#f8dc9e');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 512, 512);
  bunHCtx.fillStyle = '#808080';
  bunHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(92,34,6,0.14)' : 'rgba(255,240,198,0.13)';
    bunCtx.fillRect(x, y, 3, 3);
    bunHCtx.fillStyle = Math.random() > 0.5 ? '#666666' : '#a4a4a4';
    bunHCtx.fillRect(x * 0.5, y * 0.5, 2, 2);
  }
  const bunMap = new THREE.CanvasTexture(bunC);
  bunMap.colorSpace = THREE.SRGBColorSpace;
  const bunNormal = heightCanvasToNormalMap(bunH, 1.4);

  // 2. Flame-Seared Juicy Beef Patty + Deep Grill-Mark Normal
  const [pattyC, pattyCtx] = makeCanvas(512, 512);
  const [pattyH, pattyHCtx] = makeCanvas(256, 256);
  pattyCtx.fillStyle = '#4c1d0d';
  pattyCtx.fillRect(0, 0, 512, 512);
  pattyHCtx.fillStyle = '#787878';
  pattyHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 5;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#2e0f05' : '#783219';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyHCtx.fillStyle = Math.random() > 0.5 ? '#282828' : '#e6e6e6';
    pattyHCtx.beginPath();
    pattyHCtx.arc(x * 0.5, y * 0.5, r * 0.55, 0, Math.PI * 2);
    pattyHCtx.fill();
  }
  pattyCtx.strokeStyle = 'rgba(14, 4, 1, 0.85)';
  pattyCtx.lineWidth = 22;
  pattyHCtx.strokeStyle = '#101010';
  pattyHCtx.lineWidth = 11;
  for (let d = -512; d < 1024; d += 86) {
    pattyCtx.beginPath();
    pattyCtx.moveTo(d, 0);
    pattyCtx.lineTo(d + 512, 512);
    pattyCtx.stroke();
    pattyHCtx.beginPath();
    pattyHCtx.moveTo(d * 0.5, 0);
    pattyHCtx.lineTo((d + 512) * 0.5, 256);
    pattyHCtx.stroke();
  }
  const pattyMap = new THREE.CanvasTexture(pattyC);
  pattyMap.colorSpace = THREE.SRGBColorSpace;
  const pattyNormal = heightCanvasToNormalMap(pattyH, 2.8);

  // 3. Crispy Golden Breaded Chicken + Crunchy Breading Normal
  const [chkC, chkCtx] = makeCanvas(512, 512);
  const [chkH, chkHCtx] = makeCanvas(256, 256);
  chkCtx.fillStyle = '#cf7817';
  chkCtx.fillRect(0, 0, 512, 512);
  chkHCtx.fillStyle = '#707070';
  chkHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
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
  const chickenMap = new THREE.CanvasTexture(chkC);
  chickenMap.colorSpace = THREE.SRGBColorSpace;
  const chickenNormal = heightCanvasToNormalMap(chkH, 3.0);

  // 4. Crispy Golden Fish Fillet
  const [fishC, fishCtx] = makeCanvas(512, 512);
  const [fishH, fishHCtx] = makeCanvas(256, 256);
  fishCtx.fillStyle = '#e5a43a';
  fishCtx.fillRect(0, 0, 512, 512);
  fishHCtx.fillStyle = '#787878';
  fishHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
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
  for (let p = 0; p < 120; p++) {
    fishCtx.fillStyle = '#15803d';
    fishCtx.fillRect(Math.random() * 512, Math.random() * 512, 4, 3);
  }
  const fishMap = new THREE.CanvasTexture(fishC);
  fishMap.colorSpace = THREE.SRGBColorSpace;
  const fishNormal = heightCanvasToNormalMap(fishH, 2.7);

  // 5. Grilled Atlantic Salmon Fillet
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

  salCtx.strokeStyle = 'rgba(255, 236, 224, 0.72)';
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
  const salmonMap = new THREE.CanvasTexture(salC);
  salmonMap.colorSpace = THREE.SRGBColorSpace;
  const salmonNormal = heightCanvasToNormalMap(salH, 2.0);

  // 6. Grilled Sausage / Sucuk
  const [sauC, sauCtx] = makeCanvas(256, 256);
  sauCtx.fillStyle = '#992b16';
  sauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    sauCtx.fillStyle = Math.random() > 0.5 ? '#b83c22' : '#6e1b0c';
    sauCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  sauCtx.strokeStyle = 'rgba(24, 6, 3, 0.78)';
  sauCtx.lineWidth = 10;
  for (let y = 24; y < 256; y += 52) {
    sauCtx.beginPath();
    sauCtx.moveTo(0, y);
    sauCtx.lineTo(256, y + 18);
    sauCtx.stroke();
  }
  const sausageMap = new THREE.CanvasTexture(sauC);
  sausageMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Crispy Marbled Bacon Strip
  const [bacC, bacCtx] = makeCanvas(256, 128);
  bacCtx.fillStyle = '#7f1d1d';
  bacCtx.fillRect(0, 0, 256, 128);
  bacCtx.fillStyle = '#f5d0b5';
  bacCtx.fillRect(0, 24, 256, 18);
  bacCtx.fillRect(0, 74, 256, 20);
  bacCtx.fillStyle = '#991b1b';
  bacCtx.fillRect(0, 42, 256, 32);
  const baconMap = new THREE.CanvasTexture(bacC);
  baconMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Pale Creamy Swiss Cheese with Holes
  const [swiC, swiCtx] = makeCanvas(256, 256);
  swiCtx.fillStyle = '#fef3c7';
  swiCtx.fillRect(0, 0, 256, 256);
  [
    [56, 62, 22], [180, 58, 18], [122, 126, 28],
    [58, 190, 16], [192, 182, 24], [140, 212, 12]
  ].forEach(([hx, hy, hr]) => {
    swiCtx.fillStyle = '#d9b56a';
    swiCtx.beginPath();
    swiCtx.arc(hx, hy, hr, 0, Math.PI * 2);
    swiCtx.fill();
    swiCtx.fillStyle = '#b48a3e';
    swiCtx.beginPath();
    swiCtx.arc(hx + 2, hy + 2, hr * 0.72, 0, Math.PI * 2);
    swiCtx.fill();
  });
  const swissCheeseMap = new THREE.CanvasTexture(swiC);
  swissCheeseMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Grilled Halloumi Cheese
  const [halC, halCtx] = makeCanvas(256, 256);
  const [halH, halHCtx] = makeCanvas(256, 256);
  halCtx.fillStyle = '#fffbeb';
  halCtx.fillRect(0, 0, 256, 256);
  halHCtx.fillStyle = '#b0b0b0';
  halHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    halCtx.fillStyle = 'rgba(234, 179, 8, 0.12)';
    halCtx.fillRect(Math.random() * 256, Math.random() * 256, 5, 5);
  }
  for (let y = 32; y < 256; y += 54) {
    halCtx.fillStyle = '#b45309';
    halCtx.fillRect(0, y, 256, 16);
    halCtx.fillStyle = '#78350f';
    halCtx.fillRect(0, y + 4, 256, 7);
    halHCtx.fillStyle = '#404040';
    halHCtx.fillRect(0, y + 2, 256, 12);
  }
  const halloumiMap = new THREE.CanvasTexture(halC);
  halloumiMap.colorSpace = THREE.SRGBColorSpace;
  const halloumiNormal = heightCanvasToNormalMap(halH, 2.1);

  // 10. Crispy Shredded Golden Hash Brown + Normal
  const [hbC, hbCtx] = makeCanvas(256, 256);
  const [hbH, hbHCtx] = makeCanvas(256, 256);
  hbCtx.fillStyle = '#d98a2b';
  hbCtx.fillRect(0, 0, 256, 256);
  hbHCtx.fillStyle = '#707070';
  hbHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 10 + Math.random() * 16;
    const ang = (Math.random() - 0.5) * 0.8;
    hbCtx.strokeStyle = Math.random() > 0.4 ? '#f3b74f' : '#a45714';
    hbCtx.lineWidth = 3.5;
    hbCtx.beginPath();
    hbCtx.moveTo(x, y);
    hbCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hbCtx.stroke();

    hbHCtx.strokeStyle = Math.random() > 0.5 ? '#eaeaea' : '#2a2a2a';
    hbHCtx.lineWidth = 3.5;
    hbHCtx.beginPath();
    hbHCtx.moveTo(x, y);
    hbHCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hbHCtx.stroke();
  }
  const hashBrownMap = new THREE.CanvasTexture(hbC);
  hashBrownMap.colorSpace = THREE.SRGBColorSpace;
  const hashBrownNormal = heightCanvasToNormalMap(hbH, 2.5);

  // 11. Glossy Amber Caramelized Onions
  const [coC, coCtx] = makeCanvas(256, 256);
  coCtx.fillStyle = '#5c260a';
  coCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    coCtx.strokeStyle = Math.random() > 0.4 ? '#b45309' : '#7c2d12';
    coCtx.lineWidth = 4 + Math.random() * 4;
    coCtx.beginPath();
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    coCtx.arc(sx, sy, 14 + Math.random() * 22, 0, Math.PI * 1.1);
    coCtx.stroke();
  }
  const caramelizedOnionMap = new THREE.CanvasTexture(coC);
  caramelizedOnionMap.colorSpace = THREE.SRGBColorSpace;

  // 12. Ruby Juicy Tomato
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
  const tomatoMap = new THREE.CanvasTexture(tomC);
  tomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 13. Fresh Bright Lemon Slice
  const [lemC, lemCtx] = makeCanvas(256, 256);
  lemCtx.fillStyle = '#eab308';
  lemCtx.fillRect(0, 0, 256, 256);
  lemCtx.fillStyle = '#fefce8';
  lemCtx.beginPath();
  lemCtx.arc(128, 128, 114, 0, Math.PI * 2);
  lemCtx.fill();
  for (let s = 0; s < 8; s++) {
    const a0 = (s / 8) * Math.PI * 2 + 0.06;
    const a1 = ((s + 1) / 8) * Math.PI * 2 - 0.06;
    lemCtx.fillStyle = '#fde047';
    lemCtx.beginPath();
    lemCtx.moveTo(128, 128);
    lemCtx.arc(128, 128, 100, a0, a1);
    lemCtx.closePath();
    lemCtx.fill();
  }
  lemCtx.fillStyle = '#fef9c3';
  lemCtx.beginPath();
  lemCtx.arc(128, 128, 16, 0, Math.PI * 2);
  lemCtx.fill();
  const lemonMap = new THREE.CanvasTexture(lemC);
  lemonMap.colorSpace = THREE.SRGBColorSpace;

  // 14. Dill Pickle
  const [picC, picCtx] = makeCanvas(256, 256);
  picCtx.fillStyle = '#14532d';
  picCtx.fillRect(0, 0, 256, 256);
  picCtx.fillStyle = '#4d7c0f';
  picCtx.beginPath();
  picCtx.arc(128, 128, 114, 0, Math.PI * 2);
  picCtx.fill();
  picCtx.fillStyle = '#bef264';
  picCtx.beginPath();
  picCtx.arc(128, 128, 72, 0, Math.PI * 2);
  picCtx.fill();
  const pickleMap = new THREE.CanvasTexture(picC);
  pickleMap.colorSpace = THREE.SRGBColorSpace;

  // 15. Crisp Lettuce
  const [letC, letCtx] = makeCanvas(256, 256);
  const lg = letCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
  lg.addColorStop(0, '#d9f99d');
  lg.addColorStop(0.5, '#22c55e');
  lg.addColorStop(1, '#15803d');
  letCtx.fillStyle = lg;
  letCtx.fillRect(0, 0, 256, 256);
  const lettuceMap = new THREE.CanvasTexture(letC);
  lettuceMap.colorSpace = THREE.SRGBColorSpace;

  // 16. Ranch Sauce
  const [ranC, ranCtx] = makeCanvas(256, 256);
  ranCtx.fillStyle = '#f8fafc';
  ranCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ranCtx.fillStyle = Math.random() > 0.3 ? '#15803d' : '#475569';
    ranCtx.beginPath();
    ranCtx.arc(Math.random() * 256, Math.random() * 256, 2.2 + Math.random() * 2.5, 0, Math.PI * 2);
    ranCtx.fill();
  }
  const ranchMap = new THREE.CanvasTexture(ranC);
  ranchMap.colorSpace = THREE.SRGBColorSpace;

  // 17. Garlic Herb Mayo
  const [gmC, gmCtx] = makeCanvas(256, 256);
  gmCtx.fillStyle = '#fef9e7';
  gmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    gmCtx.fillStyle = Math.random() > 0.45 ? '#22c55e' : '#b45309';
    gmCtx.beginPath();
    gmCtx.arc(Math.random() * 256, Math.random() * 256, 2.0 + Math.random() * 2.5, 0, Math.PI * 2);
    gmCtx.fill();
  }
  const garlicMayoMap = new THREE.CanvasTexture(gmC);
  garlicMayoMap.colorSpace = THREE.SRGBColorSpace;

  // 18. Creamy Tartar Sauce
  const [tarC, tarCtx] = makeCanvas(256, 256);
  tarCtx.fillStyle = '#f7fee7';
  tarCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    tarCtx.fillStyle = Math.random() > 0.35 ? '#4d7c0f' : '#166534';
    tarCtx.beginPath();
    tarCtx.arc(Math.random() * 256, Math.random() * 256, 2.6 + Math.random() * 3.8, 0, Math.PI * 2);
    tarCtx.fill();
  }
  const tartarMap = new THREE.CanvasTexture(tarC);
  tartarMap.colorSpace = THREE.SRGBColorSpace;

  // 19. Luxury Truffle Mayo
  const [truC, truCtx] = makeCanvas(256, 256);
  truCtx.fillStyle = '#ede3d1';
  truCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    truCtx.fillStyle = Math.random() > 0.3 ? '#1c1917' : '#57534e';
    truCtx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const truffleMayoMap = new THREE.CanvasTexture(truC);
  truffleMayoMap.colorSpace = THREE.SRGBColorSpace;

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
  const moldyCheeseMap = new THREE.CanvasTexture(molC);
  moldyCheeseMap.colorSpace = THREE.SRGBColorSpace;

  const [spTomC, spTomCtx] = makeCanvas(256, 256);
  spTomCtx.fillStyle = '#5c3a21';
  spTomCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 50; i++) {
    spTomCtx.fillStyle = Math.random() > 0.4 ? '#84cc16' : '#2e2418';
    spTomCtx.beginPath();
    spTomCtx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    spTomCtx.fill();
  }
  const spoiledTomatoMap = new THREE.CanvasTexture(spTomC);
  spoiledTomatoMap.colorSpace = THREE.SRGBColorSpace;

  const [spSauC, spSauCtx] = makeCanvas(256, 256);
  spSauCtx.fillStyle = '#4d7c0f';
  spSauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    spSauCtx.fillStyle = Math.random() > 0.45 ? '#a3e635' : '#365314';
    spSauCtx.beginPath();
    spSauCtx.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 14, 0, Math.PI * 2);
    spSauCtx.fill();
  }
  const spoiledSauceMap = new THREE.CanvasTexture(spSauC);
  spoiledSauceMap.colorSpace = THREE.SRGBColorSpace;

  const [spFishC, spFishCtx] = makeCanvas(256, 256);
  spFishCtx.fillStyle = '#657267';
  spFishCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    spFishCtx.fillStyle = Math.random() > 0.45 ? '#4d7c0f' : '#3f4942';
    spFishCtx.beginPath();
    spFishCtx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 16, 0, Math.PI * 2);
    spFishCtx.fill();
  }
  const spoiledFishMap = new THREE.CanvasTexture(spFishC);
  spoiledFishMap.colorSpace = THREE.SRGBColorSpace;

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
  const burntMap = new THREE.CanvasTexture(burnC);
  burntMap.colorSpace = THREE.SRGBColorSpace;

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
