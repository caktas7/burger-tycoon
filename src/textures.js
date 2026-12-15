import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createKitchenTextures() {
  // 1. Bright Colorful Diner Tile Wall (Warm Cream + Mint/Teal Accent Band)
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const [tileBumpC, tileBumpCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#e5ded2';
  tileCtx.fillRect(0, 0, 512, 512);
  tileBumpCtx.fillStyle = '#303030';
  tileBumpCtx.fillRect(0, 0, 512, 512);

  const cols = 4;
  const rows = 8;
  const tw = 512 / cols;
  const th = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    const isAccentRow = r === 4 || r === 5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + offset + 3;
      const y = r * th + 3;
      const w = tw - 6;
      const h = th - 6;

      const grad = tileCtx.createLinearGradient(x, y, x, y + h);
      if (isAccentRow) {
        // Cheerful retro diner teal/mint backsplash strip
        grad.addColorStop(0, '#5eead4');
        grad.addColorStop(0.55, '#2dd4bf');
        grad.addColorStop(1, '#14b8a6');
      } else {
        // Warm bright sunlit cream ceramic tiles
        grad.addColorStop(0, '#fffdf7');
        grad.addColorStop(0.6, '#fef6e4');
        grad.addColorStop(1, '#f3e5c8');
      }
      tileCtx.fillStyle = grad;
      tileCtx.fillRect(x, y, w, h);

      tileCtx.strokeStyle = 'rgba(255,255,255,0.55)';
      tileCtx.lineWidth = 2;
      tileCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);

      tileBumpCtx.fillStyle = '#f2f2f2';
      tileBumpCtx.fillRect(x, y, w, h);
    }
  }

  // Diner red ceramic trim pinstripe
  tileCtx.fillStyle = '#ef4444';
  tileCtx.fillRect(0, th * 4 - 4, 512, 8);
  tileCtx.fillRect(0, th * 6 - 4, 512, 8);

  const tileMap = new THREE.CanvasTexture(tileC);
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(3, 1.5);
  tileMap.colorSpace = THREE.SRGBColorSpace;

  const tileBump = new THREE.CanvasTexture(tileBumpC);
  tileBump.wrapS = tileBump.wrapT = THREE.RepeatWrapping;
  tileBump.repeat.set(3, 1.5);

  // 2. Brushed Stainless Steel Bump
  const [steelC, steelCtx] = makeCanvas(256, 256);
  steelCtx.fillStyle = '#9aa2ac';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 135 + Math.floor(Math.random() * 24);
    steelCtx.fillStyle = `rgb(${v},${v},${v + 4})`;
    steelCtx.fillRect(0, y, 256, 1);
  }
  const steelBump = new THREE.CanvasTexture(steelC);
  steelBump.wrapS = steelBump.wrapT = THREE.RepeatWrapping;

  // 3. Clean Slate Conveyor Belt with Warm Yellow Lane Guides
  const [beltC, beltCtx] = makeCanvas(512, 512);
  const [beltBumpC, beltBumpCtx] = makeCanvas(512, 512);
  beltCtx.fillStyle = '#2d333b';
  beltCtx.fillRect(0, 0, 512, 512);
  beltBumpCtx.fillStyle = '#505050';
  beltBumpCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    beltCtx.fillStyle = '#1c2128';
    beltCtx.fillRect(0, y, 512, 5);
    beltCtx.fillStyle = '#444c56';
    beltCtx.fillRect(0, y + 5, 512, 2);

    beltBumpCtx.fillStyle = '#181818';
    beltBumpCtx.fillRect(0, y, 512, 5);
    beltBumpCtx.fillStyle = '#b4b4b4';
    beltBumpCtx.fillRect(18, y + 12, 476, 8);
  }
  beltCtx.fillStyle = 'rgba(251, 191, 36, 0.35)';
  beltCtx.fillRect(170, 0, 5, 512);
  beltCtx.fillRect(340, 0, 5, 512);

  const beltMap = new THREE.CanvasTexture(beltC);
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping;
  beltMap.repeat.set(1, 3.5);
  beltMap.colorSpace = THREE.SRGBColorSpace;

  const beltBump = new THREE.CanvasTexture(beltBumpC);
  beltBump.wrapS = beltBump.wrapT = THREE.RepeatWrapping;
  beltBump.repeat.set(1, 3.5);

  // 4. Warm Honey Butcher-Block Oak Counter
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#b8763e';
  woodCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    const tone = (x / 32) % 3;
    woodCtx.fillStyle = tone === 0 ? '#a86732' : tone === 1 ? '#c58348' : '#b27038';
    woodCtx.fillRect(x, 0, 31, 512);
    for (let i = 0; i < 55; i++) {
      woodCtx.fillStyle = 'rgba(72, 34, 10, 0.12)';
      woodCtx.fillRect(x + Math.random() * 28, Math.random() * 512, 2, 24 + Math.random() * 48);
    }
  }
  const woodMap = new THREE.CanvasTexture(woodC);
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(3, 3);
  woodMap.colorSpace = THREE.SRGBColorSpace;

  return { tileMap, tileBump, steelBump, beltMap, beltBump, woodMap };
}

export function createMenuBoardTexture() {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 306);

  ctx.fillStyle = '#facc15';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FRESH MENU', 256, 62);

  ctx.textAlign = 'left';
  ctx.font = '700 28px system-ui, sans-serif';
  const rows = [
    ['BEEF BURGER', '#f87171'],
    ['CRISPY CHICKEN', '#fbbf24'],
    ['GRILLED SAUSAGE', '#fb923c'],
    ['FRESH SAUCES & GREENS', '#4ade80']
  ];
  rows.forEach(([txt, col], idx) => {
    ctx.fillStyle = col;
    ctx.fillText(`• ${txt}`, 42, 126 + idx * 46);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrashLabelTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 256);

  // Clean white trash badge on the front of the red can
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, 76, 200, 104);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 76, 200, 104);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRASH', 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFoodTextures() {
  // 1. Brioche Bun Crust
  const [bunC, bunCtx] = makeCanvas(512, 512);
  const [bunBumpC, bunBumpCtx] = makeCanvas(512, 512);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 512);
  bunGrad.addColorStop(0, '#c66418');
  bunGrad.addColorStop(0.5, '#e89336');
  bunGrad.addColorStop(0.85, '#f4c87a');
  bunGrad.addColorStop(1, '#fae4bc');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 512, 512);
  bunBumpCtx.fillStyle = '#808080';
  bunBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(110,48,8,0.1)' : 'rgba(255,245,210,0.12)';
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
  pattyCtx.fillStyle = '#572615';
  pattyCtx.fillRect(0, 0, 512, 512);
  pattyBumpCtx.fillStyle = '#707070';
  pattyBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 5;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#3b180c' : '#7a3a22';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyBumpCtx.fillStyle = Math.random() > 0.5 ? '#282828' : '#e0e0e0';
    pattyBumpCtx.beginPath();
    pattyBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyBumpCtx.fill();
  }
  pattyCtx.strokeStyle = 'rgba(22, 8, 3, 0.72)';
  pattyCtx.lineWidth = 18;
  for (let d = -512; d < 1024; d += 84) {
    pattyCtx.beginPath();
    pattyCtx.moveTo(d, 0);
    pattyCtx.lineTo(d + 512, 512);
    pattyCtx.stroke();
  }
  const pattyMap = new THREE.CanvasTexture(pattyC);
  pattyMap.colorSpace = THREE.SRGBColorSpace;
  const pattyBump = new THREE.CanvasTexture(pattyBumpC);

  // 3. Crispy Golden Breaded Chicken Fillet
  const [chkC, chkCtx] = makeCanvas(512, 512);
  const [chkBumpC, chkBumpCtx] = makeCanvas(512, 512);
  chkCtx.fillStyle = '#d68627';
  chkCtx.fillRect(0, 0, 512, 512);
  chkBumpCtx.fillStyle = '#757575';
  chkBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 6;
    const pick = Math.random();
    chkCtx.fillStyle = pick < 0.3 ? '#a85a12' : pick < 0.75 ? '#e8a23c' : '#f8cf76';
    chkCtx.beginPath();
    chkCtx.arc(x, y, r, 0, Math.PI * 2);
    chkCtx.fill();
    chkBumpCtx.fillStyle = pick < 0.5 ? '#2c2c2c' : '#f0f0f0';
    chkBumpCtx.beginPath();
    chkBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    chkBumpCtx.fill();
  }
  const chickenMap = new THREE.CanvasTexture(chkC);
  chickenMap.colorSpace = THREE.SRGBColorSpace;
  const chickenBump = new THREE.CanvasTexture(chkBumpC);

  // 4. Grilled Sausage / Sucuk
  const [sauC, sauCtx] = makeCanvas(256, 256);
  sauCtx.fillStyle = '#9e331c';
  sauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    sauCtx.fillStyle = Math.random() > 0.5 ? '#b9442a' : '#732212';
    sauCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  sauCtx.strokeStyle = 'rgba(28, 8, 4, 0.7)';
  sauCtx.lineWidth = 10;
  for (let y = 24; y < 256; y += 52) {
    sauCtx.beginPath();
    sauCtx.moveTo(0, y);
    sauCtx.lineTo(256, y + 18);
    sauCtx.stroke();
  }
  const sausageMap = new THREE.CanvasTexture(sauC);
  sausageMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Juicy Ripe Tomato
  const [tomC, tomCtx] = makeCanvas(512, 512);
  tomCtx.fillStyle = '#dc2626';
  tomCtx.fillRect(0, 0, 512, 512);
  tomCtx.fillStyle = '#f43f5e';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 232, 0, Math.PI * 2);
  tomCtx.fill();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const cx = 256 + Math.cos(a) * 116;
    const cy = 256 + Math.sin(a) * 116;
    tomCtx.fillStyle = '#b91c1c';
    tomCtx.beginPath();
    tomCtx.arc(cx, cy, 52, 0, Math.PI * 2);
    tomCtx.fill();
    tomCtx.fillStyle = '#fef08a';
    for (let k = -2; k <= 2; k++) {
      const sa = a + k * 0.28;
      tomCtx.beginPath();
      tomCtx.ellipse(cx + Math.cos(sa) * 20, cy + Math.sin(sa) * 20, 8, 4.5, sa, 0, Math.PI * 2);
      tomCtx.fill();
    }
  }
  tomCtx.fillStyle = '#fda4af';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 42, 0, Math.PI * 2);
  tomCtx.fill();
  const tomatoMap = new THREE.CanvasTexture(tomC);
  tomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Dill Pickle Slice
  const [picC, picCtx] = makeCanvas(256, 256);
  picCtx.fillStyle = '#15803d';
  picCtx.fillRect(0, 0, 256, 256);
  picCtx.fillStyle = '#65a30d';
  picCtx.beginPath();
  picCtx.arc(128, 128, 114, 0, Math.PI * 2);
  picCtx.fill();
  picCtx.fillStyle = '#d9f99d';
  picCtx.beginPath();
  picCtx.arc(128, 128, 72, 0, Math.PI * 2);
  picCtx.fill();
  const pickleMap = new THREE.CanvasTexture(picC);
  pickleMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Crisp Lettuce
  const [letC, letCtx] = makeCanvas(256, 256);
  const lg = letCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
  lg.addColorStop(0, '#ecfccb');
  lg.addColorStop(0.55, '#4ade80');
  lg.addColorStop(1, '#16a34a');
  letCtx.fillStyle = lg;
  letCtx.fillRect(0, 0, 256, 256);
  const lettuceMap = new THREE.CanvasTexture(letC);
  lettuceMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Ranch Sauce
  const [ranC, ranCtx] = makeCanvas(256, 256);
  ranCtx.fillStyle = '#ffffff';
  ranCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 150; i++) {
    ranCtx.fillStyle = Math.random() > 0.3 ? '#16a34a' : '#475569';
    ranCtx.beginPath();
    ranCtx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2.5, 0, Math.PI * 2);
    ranCtx.fill();
  }
  const ranchMap = new THREE.CanvasTexture(ranC);
  ranchMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Spoiled Tomato
  const [spTomC, spTomCtx] = makeCanvas(256, 256);
  spTomCtx.fillStyle = '#5c3a21';
  spTomCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    spTomCtx.fillStyle = Math.random() > 0.4 ? '#65a30d' : '#2e2418';
    spTomCtx.beginPath();
    spTomCtx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    spTomCtx.fill();
  }
  const spoiledTomatoMap = new THREE.CanvasTexture(spTomC);
  spoiledTomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 10. Burnt Overcooked Meat
  const [burnC, burnCtx] = makeCanvas(256, 256);
  burnCtx.fillStyle = '#121212';
  burnCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    burnCtx.fillStyle = Math.random() > 0.7 ? '#2b2623' : '#060606';
    burnCtx.fillRect(Math.random() * 256, Math.random() * 256, 5, 5);
  }
  const burntMap = new THREE.CanvasTexture(burnC);
  burntMap.colorSpace = THREE.SRGBColorSpace;

  return {
    bunMap, bunBump,
    pattyMap, pattyBump,
    chickenMap, chickenBump,
    sausageMap,
    tomatoMap,
    pickleMap,
    lettuceMap,
    ranchMap,
    spoiledTomatoMap,
    burntMap
  };
}

export function createBrandSignTexture(name) {
  const [c, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#b91c1c');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fffbeb';
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'SMASH CART').toUpperCase().slice(0, 18), 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
