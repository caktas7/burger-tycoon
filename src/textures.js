import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createKitchenTextures() {
  // 1. Cozy Warm-Yellow Bistro Tiles + Colorful Mosaic Accent Strip
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const [tileBumpC, tileBumpCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#c4a678';
  tileCtx.fillRect(0, 0, 512, 512);
  tileBumpCtx.fillStyle = '#252525';
  tileBumpCtx.fillRect(0, 0, 512, 512);

  const cols = 6;
  const rows = 8;
  const tw = 512 / cols;
  const th = 512 / rows;

  const mosaicPalette = ['#0f766e', '#d97706', '#c2410c', '#eab308', '#15803d', '#b91c1c'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    const isMosaicRow = r === 4 || r === 5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + offset + 3;
      const y = r * th + 3;
      const w = tw - 6;
      const h = th - 6;

      if (isMosaicRow) {
        tileCtx.fillStyle = mosaicPalette[Math.abs(c * 3 + r * 2) % mosaicPalette.length];
        tileCtx.fillRect(x, y, w, h);
        tileCtx.fillStyle = 'rgba(255, 244, 214, 0.22)';
        tileCtx.fillRect(x, y, w, h * 0.34);
      } else {
        const grad = tileCtx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, '#f8e3a8');
        grad.addColorStop(0.55, '#efd18a');
        grad.addColorStop(1, '#dfc074');
        tileCtx.fillStyle = grad;
        tileCtx.fillRect(x, y, w, h);
      }

      tileCtx.strokeStyle = 'rgba(255, 248, 220, 0.35)';
      tileCtx.lineWidth = 2;
      tileCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);

      tileBumpCtx.fillStyle = '#ececec';
      tileBumpCtx.fillRect(x, y, w, h);
    }
  }

  const tileMap = new THREE.CanvasTexture(tileC);
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(4.5, 2.4);
  tileMap.colorSpace = THREE.SRGBColorSpace;

  const tileBump = new THREE.CanvasTexture(tileBumpC);
  tileBump.wrapS = tileBump.wrapT = THREE.RepeatWrapping;
  tileBump.repeat.set(4.5, 2.4);

  // 2. Brushed Stainless Steel Bump
  const [steelC, steelCtx] = makeCanvas(256, 256);
  steelCtx.fillStyle = '#8d96a0';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 128 + Math.floor(Math.random() * 24);
    steelCtx.fillStyle = `rgb(${v},${v},${v + 3})`;
    steelCtx.fillRect(0, y, 256, 1);
  }
  const steelBump = new THREE.CanvasTexture(steelC);
  steelBump.wrapS = steelBump.wrapT = THREE.RepeatWrapping;

  // 3. Extra-Long 4-Lane Commercial Conveyor Belt (Tiled for 14.5-unit length)
  const [beltC, beltCtx] = makeCanvas(512, 512);
  const [beltBumpC, beltBumpCtx] = makeCanvas(512, 512);
  beltCtx.fillStyle = '#22262e';
  beltCtx.fillRect(0, 0, 512, 512);
  beltBumpCtx.fillStyle = '#505050';
  beltBumpCtx.fillRect(0, 0, 512, 512);

  for (let lane = 0; lane < 4; lane++) {
    if (lane % 2 === 1) {
      beltCtx.fillStyle = 'rgba(255, 255, 255, 0.028)';
      beltCtx.fillRect(lane * 128, 0, 128, 512);
    }
  }

  for (let y = 0; y < 512; y += 32) {
    beltCtx.fillStyle = '#14171c';
    beltCtx.fillRect(0, y, 512, 5);
    beltCtx.fillStyle = '#363d48';
    beltCtx.fillRect(0, y + 5, 512, 2);

    beltBumpCtx.fillStyle = '#141414';
    beltBumpCtx.fillRect(0, y, 512, 5);
    beltBumpCtx.fillStyle = '#b4b4b4';
    beltBumpCtx.fillRect(10, y + 12, 492, 8);
  }

  // 3 Warm Amber Lane Dividers separating all 4 lanes
  beltCtx.fillStyle = 'rgba(245, 158, 11, 0.45)';
  [126, 254, 382].forEach((xPos) => {
    beltCtx.fillRect(xPos, 0, 4, 512);
  });

  // Subtle forward chevrons down each lane
  beltCtx.strokeStyle = 'rgba(255, 243, 199, 0.10)';
  beltCtx.lineWidth = 4;
  for (let lane = 0; lane < 4; lane++) {
    const cx = lane * 128 + 64;
    for (let y = 32; y < 512; y += 128) {
      beltCtx.beginPath();
      beltCtx.moveTo(cx - 18, y);
      beltCtx.lineTo(cx, y + 16);
      beltCtx.lineTo(cx + 18, y);
      beltCtx.stroke();
    }
  }

  const beltMap = new THREE.CanvasTexture(beltC);
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping;
  beltMap.repeat.set(1, 10.2);
  beltMap.colorSpace = THREE.SRGBColorSpace;

  const beltBump = new THREE.CanvasTexture(beltBumpC);
  beltBump.wrapS = beltBump.wrapT = THREE.RepeatWrapping;
  beltBump.repeat.set(1, 10.2);

  // 4. Warm Walnut-Honey Butcher-Block Countertop
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#9c5f2c';
  woodCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    const tone = (x / 32) % 3;
    woodCtx.fillStyle = tone === 0 ? '#8c5222' : tone === 1 ? '#ab6c35' : '#965a28';
    woodCtx.fillRect(x, 0, 31, 512);
    for (let i = 0; i < 60; i++) {
      woodCtx.fillStyle = 'rgba(48, 22, 6, 0.14)';
      woodCtx.fillRect(x + Math.random() * 28, Math.random() * 512, 2, 26 + Math.random() * 50);
    }
  }
  const woodMap = new THREE.CanvasTexture(woodC);
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(4.0, 7.2);
  woodMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Bistro Checkered Curtain Texture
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

  return { tileMap, tileBump, steelBump, beltMap, beltBump, woodMap, checkerMap };
}

/**
 * Dark recessed drop-chute texture right after the front roller
 * so untouched items clearly fall into a gap behind the player's prep board.
 */
export function createDropGapTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#07090c');
  grad.addColorStop(0.65, '#11151c');
  grad.addColorStop(1, '#1e2530');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle dark grate bars & yellow caution edge strip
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
    ctx.fillStyle = y % 40 === 0 ? 'rgba(130, 74, 24, 0.12)' : 'rgba(255, 232, 190, 0.10)';
    ctx.fillRect(0, y, 512, 18);
  }

  ctx.strokeStyle = '#8b5120';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, 468, 276);

  ctx.strokeStyle = 'rgba(139, 81, 32, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 160, 88, 0, Math.PI * 2);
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

  ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
  ctx.beginPath();
  ctx.arc(400, 95, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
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

export function createBrandSignTexture(name) {
  const [c, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.5, '#c2410c');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = '#451a03';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fef9c3';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'BURGER KITCHEN').toUpperCase().slice(0, 18), 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFoodTextures() {
  // 1. Rich Golden-Toasted Brioche Bun
  const [bunC, bunCtx] = makeCanvas(512, 512);
  const [bunBumpC, bunBumpCtx] = makeCanvas(512, 512);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 512);
  bunGrad.addColorStop(0, '#a84c0c');
  bunGrad.addColorStop(0.42, '#d9771c');
  bunGrad.addColorStop(0.80, '#eab354');
  bunGrad.addColorStop(1, '#f7d99c');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 512, 512);
  bunBumpCtx.fillStyle = '#808080';
  bunBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(95,38,6,0.13)' : 'rgba(255,238,195,0.12)';
    bunCtx.fillRect(x, y, 3, 3);
    bunBumpCtx.fillStyle = Math.random() > 0.5 ? '#666666' : '#a0a0a0';
    bunBumpCtx.fillRect(x, y, 3, 3);
  }
  const bunMap = new THREE.CanvasTexture(bunC);
  bunMap.colorSpace = THREE.SRGBColorSpace;
  const bunBump = new THREE.CanvasTexture(bunBumpC);

  // 2. Seared Beef Patty
  const [pattyC, pattyCtx] = makeCanvas(512, 512);
  const [pattyBumpC, pattyBumpCtx] = makeCanvas(512, 512);
  pattyCtx.fillStyle = '#4e1f0e';
  pattyCtx.fillRect(0, 0, 512, 512);
  pattyBumpCtx.fillStyle = '#707070';
  pattyBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 5;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#311106' : '#73311a';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyBumpCtx.fillStyle = Math.random() > 0.5 ? '#262626' : '#e4e4e4';
    pattyBumpCtx.beginPath();
    pattyBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyBumpCtx.fill();
  }
  pattyCtx.strokeStyle = 'rgba(16, 5, 2, 0.82)';
  pattyCtx.lineWidth = 22;
  for (let d = -512; d < 1024; d += 86) {
    pattyCtx.beginPath();
    pattyCtx.moveTo(d, 0);
    pattyCtx.lineTo(d + 512, 512);
    pattyCtx.stroke();
  }
  const pattyMap = new THREE.CanvasTexture(pattyC);
  pattyMap.colorSpace = THREE.SRGBColorSpace;
  const pattyBump = new THREE.CanvasTexture(pattyBumpC);

  // 3. Crispy Golden Breaded Chicken
  const [chkC, chkCtx] = makeCanvas(512, 512);
  const [chkBumpC, chkBumpCtx] = makeCanvas(512, 512);
  chkCtx.fillStyle = '#cf7b1a';
  chkCtx.fillRect(0, 0, 512, 512);
  chkBumpCtx.fillStyle = '#757575';
  chkBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 6;
    const pick = Math.random();
    chkCtx.fillStyle = pick < 0.32 ? '#9c4c0b' : pick < 0.72 ? '#e5982c' : '#fbd372';
    chkCtx.beginPath();
    chkCtx.arc(x, y, r, 0, Math.PI * 2);
    chkCtx.fill();
    chkBumpCtx.fillStyle = pick < 0.5 ? '#222222' : '#f4f4f4';
    chkBumpCtx.beginPath();
    chkBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    chkBumpCtx.fill();
  }
  const chickenMap = new THREE.CanvasTexture(chkC);
  chickenMap.colorSpace = THREE.SRGBColorSpace;
  const chickenBump = new THREE.CanvasTexture(chkBumpC);

  // 4. Grilled Sausage / Sucuk
  const [sauC, sauCtx] = makeCanvas(256, 256);
  sauCtx.fillStyle = '#992b16';
  sauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    sauCtx.fillStyle = Math.random() > 0.5 ? '#b83c22' : '#6e1b0c';
    sauCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  sauCtx.strokeStyle = 'rgba(24, 6, 3, 0.76)';
  sauCtx.lineWidth = 10;
  for (let y = 24; y < 256; y += 52) {
    sauCtx.beginPath();
    sauCtx.moveTo(0, y);
    sauCtx.lineTo(256, y + 18);
    sauCtx.stroke();
  }
  const sausageMap = new THREE.CanvasTexture(sauC);
  sausageMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Crispy Marbled Bacon Strip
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

  // 6. Pale Creamy Swiss Cheese with Distinct Holes
  const [swiC, swiCtx] = makeCanvas(256, 256);
  swiCtx.fillStyle = '#fef3c7';
  swiCtx.fillRect(0, 0, 256, 256);
  const holes = [
    [56, 62, 22], [180, 58, 18], [122, 126, 28],
    [58, 190, 16], [192, 182, 24], [140, 212, 12]
  ];
  holes.forEach(([hx, hy, hr]) => {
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

  // 7. Crispy Shredded Golden Hash Brown
  const [hbC, hbCtx] = makeCanvas(256, 256);
  const [hbBumpC, hbBumpCtx] = makeCanvas(256, 256);
  hbCtx.fillStyle = '#d98a2b';
  hbCtx.fillRect(0, 0, 256, 256);
  hbBumpCtx.fillStyle = '#707070';
  hbBumpCtx.fillRect(0, 0, 256, 256);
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

    hbBumpCtx.strokeStyle = Math.random() > 0.5 ? '#eaeaea' : '#2a2a2a';
    hbBumpCtx.lineWidth = 3.5;
    hbBumpCtx.beginPath();
    hbBumpCtx.moveTo(x, y);
    hbBumpCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hbBumpCtx.stroke();
  }
  const hashBrownMap = new THREE.CanvasTexture(hbC);
  hashBrownMap.colorSpace = THREE.SRGBColorSpace;
  const hashBrownBump = new THREE.CanvasTexture(hbBumpC);

  // 8. Ruby Juicy Tomato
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

  // 9. Dill Pickle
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

  // 10. Crisp Lettuce
  const [letC, letCtx] = makeCanvas(256, 256);
  const lg = letCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
  lg.addColorStop(0, '#d9f99d');
  lg.addColorStop(0.5, '#22c55e');
  lg.addColorStop(1, '#15803d');
  letCtx.fillStyle = lg;
  letCtx.fillRect(0, 0, 256, 256);
  const lettuceMap = new THREE.CanvasTexture(letC);
  lettuceMap.colorSpace = THREE.SRGBColorSpace;

  // 11. Ranch Sauce (White with Fine Herbs)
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

  // 12. Garlic Herb Mayo (Warm Ivory with Parsley & Roasted Garlic Flecks)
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

  // 13. Moldy Blue-Green Cheese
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

  // 14. Spoiled Tomato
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

  // 15. Spoiled Bubbling Toxic Sauce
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

  // 16. Charcoal Burnt Crust (with subtle glowing orange ember cracks)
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
    bunMap, bunBump,
    pattyMap, pattyBump,
    chickenMap, chickenBump,
    sausageMap, baconMap,
    swissCheeseMap, hashBrownMap, hashBrownBump,
    tomatoMap, pickleMap, lettuceMap,
    ranchMap, garlicMayoMap,
    moldyCheeseMap, spoiledTomatoMap, spoiledSauceMap, burntMap
  };
}
