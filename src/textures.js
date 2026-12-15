import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createKitchenTextures() {
  // 1. Glossy Subway Tile (Albedo + Grout Bump)
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const [tileBumpC, tileBumpCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#cfc7bc';
  tileCtx.fillRect(0, 0, 512, 512);
  tileBumpCtx.fillStyle = '#404040';
  tileBumpCtx.fillRect(0, 0, 512, 512);

  const cols = 4;
  const rows = 8;
  const tw = 512 / cols;
  const th = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + offset + 3;
      const y = r * th + 3;
      const w = tw - 6;
      const h = th - 6;

      const grad = tileCtx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#fbf8f3');
      grad.addColorStop(0.5, '#f2ede4');
      grad.addColorStop(1, '#e6dfd3');
      tileCtx.fillStyle = grad;
      tileCtx.fillRect(x, y, w, h);

      tileBumpCtx.fillStyle = '#f0f0f0';
      tileBumpCtx.fillRect(x, y, w, h);
    }
  }

  const tileMap = new THREE.CanvasTexture(tileC);
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(3, 2);
  tileMap.colorSpace = THREE.SRGBColorSpace;

  const tileBump = new THREE.CanvasTexture(tileBumpC);
  tileBump.wrapS = tileBump.wrapT = THREE.RepeatWrapping;
  tileBump.repeat.set(3, 2);

  // 2. Brushed Stainless Steel Bump
  const [steelC, steelCtx] = makeCanvas(256, 256);
  steelCtx.fillStyle = '#808080';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 115 + Math.floor(Math.random() * 26);
    steelCtx.fillStyle = `rgb(${v},${v},${v})`;
    steelCtx.fillRect(0, y, 256, 1);
  }
  const steelBump = new THREE.CanvasTexture(steelC);
  steelBump.wrapS = steelBump.wrapT = THREE.RepeatWrapping;
  steelBump.repeat.set(2, 2);

  // 3. Commercial Rubber/Steel Conveyor Belt
  const [beltC, beltCtx] = makeCanvas(256, 512);
  const [beltBumpC, beltBumpCtx] = makeCanvas(256, 512);
  beltCtx.fillStyle = '#25282c';
  beltCtx.fillRect(0, 0, 256, 512);
  beltBumpCtx.fillStyle = '#555555';
  beltBumpCtx.fillRect(0, 0, 256, 512);

  // Subtle chevron grip + slat seams
  for (let y = 0; y < 512; y += 32) {
    beltCtx.fillStyle = '#181a1d';
    beltCtx.fillRect(0, y, 256, 4);
    beltCtx.fillStyle = '#3b4047';
    beltCtx.fillRect(0, y + 4, 256, 2);

    beltBumpCtx.fillStyle = '#151515';
    beltBumpCtx.fillRect(0, y, 256, 4);
    beltBumpCtx.fillStyle = '#b5b5b5';
    beltBumpCtx.fillRect(14, y + 12, 228, 8);
  }
  // Center lane guide lines
  beltCtx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  beltCtx.fillRect(84, 0, 3, 512);
  beltCtx.fillRect(169, 0, 3, 512);

  const beltMap = new THREE.CanvasTexture(beltC);
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping;
  beltMap.repeat.set(1, 4);
  beltMap.colorSpace = THREE.SRGBColorSpace;

  const beltBump = new THREE.CanvasTexture(beltBumpC);
  beltBump.wrapS = beltBump.wrapT = THREE.RepeatWrapping;
  beltBump.repeat.set(1, 4);

  // 4. Warm Butcher-Block Oak Counter
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#7c4d2b';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    woodCtx.fillStyle = x % 64 === 0 ? '#6e4223' : '#895632';
    woodCtx.fillRect(x, 0, 31, 256);
    for (let i = 0; i < 40; i++) {
      woodCtx.fillStyle = 'rgba(35, 18, 8, 0.14)';
      woodCtx.fillRect(x + Math.random() * 28, Math.random() * 256, 2, 18 + Math.random() * 40);
    }
  }
  const woodMap = new THREE.CanvasTexture(woodC);
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(3, 3);
  woodMap.colorSpace = THREE.SRGBColorSpace;

  return { tileMap, tileBump, steelBump, beltMap, beltBump, woodMap };
}

export function createFoodTextures() {
  // 1. Brioche Bun Crust (Golden Baked Gradient + Pore Bump)
  const [bunC, bunCtx] = makeCanvas(256, 256);
  const [bunBumpC, bunBumpCtx] = makeCanvas(256, 256);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 256);
  bunGrad.addColorStop(0, '#c86d1f');
  bunGrad.addColorStop(0.55, '#df8b34');
  bunGrad.addColorStop(0.88, '#ecc07b');
  bunGrad.addColorStop(1, '#f5deb3');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 256, 256);

  bunBumpCtx.fillStyle = '#808080';
  bunBumpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(120,55,10,0.12)' : 'rgba(255,235,190,0.12)';
    bunCtx.fillRect(x, y, 2, 2);
    bunBumpCtx.fillStyle = Math.random() > 0.5 ? '#666666' : '#9c9c9c';
    bunBumpCtx.fillRect(x, y, 2, 2);
  }
  const bunMap = new THREE.CanvasTexture(bunC);
  bunMap.colorSpace = THREE.SRGBColorSpace;
  const bunBump = new THREE.CanvasTexture(bunBumpC);

  // 2. Seared Beef Patty (Maillard Crust + Char Grill Marks)
  const [pattyC, pattyCtx] = makeCanvas(256, 256);
  const [pattyBumpC, pattyBumpCtx] = makeCanvas(256, 256);
  pattyCtx.fillStyle = '#4a2214';
  pattyCtx.fillRect(0, 0, 256, 256);
  pattyBumpCtx.fillStyle = '#707070';
  pattyBumpCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1.5 + Math.random() * 3.5;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#35160c' : '#63311e';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();

    pattyBumpCtx.fillStyle = Math.random() > 0.5 ? '#303030' : '#d8d8d8';
    pattyBumpCtx.beginPath();
    pattyBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyBumpCtx.fill();
  }
  // Diagonal char grill stripes
  pattyCtx.strokeStyle = 'rgba(22, 8, 4, 0.72)';
  pattyCtx.lineWidth = 10;
  for (let d = -256; d < 512; d += 44) {
    pattyCtx.beginPath();
    pattyCtx.moveTo(d, 0);
    pattyCtx.lineTo(d + 256, 256);
    pattyCtx.stroke();
  }
  const pattyMap = new THREE.CanvasTexture(pattyC);
  pattyMap.colorSpace = THREE.SRGBColorSpace;
  const pattyBump = new THREE.CanvasTexture(pattyBumpC);

  // 3. Sliced Ripe Tomato (Radial Seed Chambers + Juicy Rim)
  const [tomC, tomCtx] = makeCanvas(256, 256);
  tomCtx.fillStyle = '#dc2626';
  tomCtx.fillRect(0, 0, 256, 256);
  tomCtx.fillStyle = '#ef4444';
  tomCtx.beginPath();
  tomCtx.arc(128, 128, 114, 0, Math.PI * 2);
  tomCtx.fill();

  // Inner pulp & seeds
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const cx = 128 + Math.cos(a) * 58;
    const cy = 128 + Math.sin(a) * 58;
    tomCtx.fillStyle = '#991b1b';
    tomCtx.beginPath();
    tomCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    tomCtx.fill();

    tomCtx.fillStyle = '#fde047';
    for (let k = -1; k <= 1; k++) {
      const sa = a + k * 0.35;
      tomCtx.beginPath();
      tomCtx.ellipse(
        cx + Math.cos(sa) * 10,
        cy + Math.sin(sa) * 10,
        4.5,
        2.5,
        sa,
        0,
        Math.PI * 2
      );
      tomCtx.fill();
    }
  }
  tomCtx.fillStyle = '#fca5a5';
  tomCtx.beginPath();
  tomCtx.arc(128, 128, 22, 0, Math.PI * 2);
  tomCtx.fill();

  const tomatoMap = new THREE.CanvasTexture(tomC);
  tomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 4. Crisp Lettuce Leaf Veins
  const [letC, letCtx] = makeCanvas(256, 256);
  const letGrad = letCtx.createRadialGradient(128, 128, 15, 128, 128, 128);
  letGrad.addColorStop(0, '#bef264');
  letGrad.addColorStop(0.6, '#4ade80');
  letGrad.addColorStop(1, '#15803d');
  letCtx.fillStyle = letGrad;
  letCtx.fillRect(0, 0, 256, 256);
  letCtx.strokeStyle = 'rgba(236, 252, 203, 0.45)';
  letCtx.lineWidth = 3;
  for (let v = 0; v < 12; v++) {
    const a = (v / 12) * Math.PI * 2;
    letCtx.beginPath();
    letCtx.moveTo(128, 128);
    letCtx.quadraticCurveTo(
      128 + Math.cos(a + 0.2) * 65,
      128 + Math.sin(a + 0.2) * 65,
      128 + Math.cos(a) * 124,
      128 + Math.sin(a) * 124
    );
    letCtx.stroke();
  }
  const lettuceMap = new THREE.CanvasTexture(letC);
  lettuceMap.colorSpace = THREE.SRGBColorSpace;

  return { bunMap, bunBump, pattyMap, pattyBump, tomatoMap, lettuceMap };
}

export function createBrandSignTexture(name) {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#14110f';
  ctx.fillRect(0, 0, 512, 128);

  // Warm neon/LED border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#fef3c7';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'SMASH CART').toUpperCase().slice(0, 18), 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
