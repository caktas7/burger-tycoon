import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createKitchenTextures() {
  // 1. High-Res Glossy Ceramic Subway Tile (Albedo + Mortar Bump)
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const [tileBumpC, tileBumpCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#bfb6a8';
  tileCtx.fillRect(0, 0, 512, 512);
  tileBumpCtx.fillStyle = '#252525';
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

      const shade = 236 + Math.floor(Math.random() * 14);
      const grad = tileCtx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, `rgb(${shade + 8}, ${shade + 4}, ${shade - 4})`);
      grad.addColorStop(0.7, `rgb(${shade}, ${shade - 5}, ${shade - 14})`);
      grad.addColorStop(1, `rgb(${shade - 14}, ${shade - 18}, ${shade - 26})`);
      tileCtx.fillStyle = grad;
      tileCtx.fillRect(x, y, w, h);

      // Beveled tile edge highlight
      tileCtx.strokeStyle = 'rgba(255,255,255,0.4)';
      tileCtx.lineWidth = 2;
      tileCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);

      tileBumpCtx.fillStyle = '#f2f2f2';
      tileBumpCtx.fillRect(x, y, w, h);
    }
  }

  const tileMap = new THREE.CanvasTexture(tileC);
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(3.5, 2.2);
  tileMap.colorSpace = THREE.SRGBColorSpace;

  const tileBump = new THREE.CanvasTexture(tileBumpC);
  tileBump.wrapS = tileBump.wrapT = THREE.RepeatWrapping;
  tileBump.repeat.set(3.5, 2.2);

  // 2. Brushed Commercial Stainless Steel
  const [steelC, steelCtx] = makeCanvas(512, 512);
  steelCtx.fillStyle = '#90969e';
  steelCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 128 + Math.floor(Math.random() * 28);
    steelCtx.fillStyle = `rgb(${v},${v},${v + 3})`;
    steelCtx.fillRect(0, y, 512, 1);
  }
  const steelBump = new THREE.CanvasTexture(steelC);
  steelBump.wrapS = steelBump.wrapT = THREE.RepeatWrapping;

  // 3. Commercial Dark Conveyor Belt with Metallic Slats
  const [beltC, beltCtx] = makeCanvas(512, 512);
  const [beltBumpC, beltBumpCtx] = makeCanvas(512, 512);
  beltCtx.fillStyle = '#1e2125';
  beltCtx.fillRect(0, 0, 512, 512);
  beltBumpCtx.fillStyle = '#505050';
  beltBumpCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    beltCtx.fillStyle = '#111316';
    beltCtx.fillRect(0, y, 512, 5);
    beltCtx.fillStyle = '#333840';
    beltCtx.fillRect(0, y + 5, 512, 2);

    beltBumpCtx.fillStyle = '#141414';
    beltBumpCtx.fillRect(0, y, 512, 5);
    beltBumpCtx.fillStyle = '#b0b0b0';
    beltBumpCtx.fillRect(20, y + 12, 472, 9);
  }
  // Subtle brushed lane lines
  beltCtx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  beltCtx.fillRect(170, 0, 4, 512);
  beltCtx.fillRect(340, 0, 4, 512);

  const beltMap = new THREE.CanvasTexture(beltC);
  beltMap.wrapS = beltMap.wrapT = THREE.RepeatWrapping;
  beltMap.repeat.set(1, 3.5);
  beltMap.colorSpace = THREE.SRGBColorSpace;

  const beltBump = new THREE.CanvasTexture(beltBumpC);
  beltBump.wrapS = beltBump.wrapT = THREE.RepeatWrapping;
  beltBump.repeat.set(1, 3.5);

  // 4. Butcher-Block Oak Prep Counter
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#6f4222';
  woodCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    const tone = (x / 32) % 3;
    woodCtx.fillStyle = tone === 0 ? '#5f371c' : tone === 1 ? '#7c4c29' : '#6b3f20';
    woodCtx.fillRect(x, 0, 31, 512);
    for (let i = 0; i < 65; i++) {
      woodCtx.fillStyle = 'rgba(28, 12, 4, 0.14)';
      woodCtx.fillRect(x + Math.random() * 28, Math.random() * 512, 2, 24 + Math.random() * 50);
    }
  }
  const woodMap = new THREE.CanvasTexture(woodC);
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(3, 3);
  woodMap.colorSpace = THREE.SRGBColorSpace;

  return { tileMap, tileBump, steelBump, beltMap, beltBump, woodMap };
}

export function createFoodTextures() {
  // 1. Brioche Bun Crust
  const [bunC, bunCtx] = makeCanvas(512, 512);
  const [bunBumpC, bunBumpCtx] = makeCanvas(512, 512);
  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, 512);
  bunGrad.addColorStop(0, '#b95b14');
  bunGrad.addColorStop(0.5, '#de862b');
  bunGrad.addColorStop(0.85, '#f0be6e');
  bunGrad.addColorStop(1, '#f7e1b5');
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, 512, 512);
  bunBumpCtx.fillStyle = '#808080';
  bunBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    bunCtx.fillStyle = Math.random() > 0.5 ? 'rgba(110,48,8,0.12)' : 'rgba(255,240,200,0.12)';
    bunCtx.fillRect(x, y, 3, 3);
    bunBumpCtx.fillStyle = Math.random() > 0.5 ? '#646464' : '#a0a0a0';
    bunBumpCtx.fillRect(x, y, 3, 3);
  }
  const bunMap = new THREE.CanvasTexture(bunC);
  bunMap.colorSpace = THREE.SRGBColorSpace;
  const bunBump = new THREE.CanvasTexture(bunBumpC);

  // 2. Seared Beef Patty
  const [pattyC, pattyCtx] = makeCanvas(512, 512);
  const [pattyBumpC, pattyBumpCtx] = makeCanvas(512, 512);
  pattyCtx.fillStyle = '#471f11';
  pattyCtx.fillRect(0, 0, 512, 512);
  pattyBumpCtx.fillStyle = '#707070';
  pattyBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 5;
    pattyCtx.fillStyle = Math.random() > 0.45 ? '#2d1108' : '#6b321d';
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyBumpCtx.fillStyle = Math.random() > 0.5 ? '#282828' : '#e0e0e0';
    pattyBumpCtx.beginPath();
    pattyBumpCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyBumpCtx.fill();
  }
  pattyCtx.strokeStyle = 'rgba(18, 6, 2, 0.78)';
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
  chkCtx.fillStyle = '#c97a22';
  chkCtx.fillRect(0, 0, 512, 512);
  chkBumpCtx.fillStyle = '#757575';
  chkBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 6;
    const pick = Math.random();
    chkCtx.fillStyle = pick < 0.35 ? '#9c5210' : pick < 0.75 ? '#df9738' : '#f3c168';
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

  // 4. Grilled Sausage / Sucuk Skin + Char Stripes
  const [sauC, sauCtx] = makeCanvas(256, 256);
  sauCtx.fillStyle = '#8c2d19';
  sauCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    sauCtx.fillStyle = Math.random() > 0.5 ? '#a83c24' : '#631d10';
    sauCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  sauCtx.strokeStyle = 'rgba(25, 8, 4, 0.72)';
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
  tomCtx.fillStyle = '#b91c1c';
  tomCtx.fillRect(0, 0, 512, 512);
  tomCtx.fillStyle = '#ef4444';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 232, 0, Math.PI * 2);
  tomCtx.fill();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const cx = 256 + Math.cos(a) * 116;
    const cy = 256 + Math.sin(a) * 116;
    tomCtx.fillStyle = '#991b1b';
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
  tomCtx.fillStyle = '#fca5a5';
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 42, 0, Math.PI * 2);
  tomCtx.fill();
  const tomatoMap = new THREE.CanvasTexture(tomC);
  tomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Dill Pickle Slice
  const [picC, picCtx] = makeCanvas(256, 256);
  picCtx.fillStyle = '#166534';
  picCtx.fillRect(0, 0, 256, 256);
  picCtx.fillStyle = '#4d7c0f';
  picCtx.beginPath();
  picCtx.arc(128, 128, 114, 0, Math.PI * 2);
  picCtx.fill();
  picCtx.fillStyle = '#bef264';
  picCtx.beginPath();
  picCtx.arc(128, 128, 72, 0, Math.PI * 2);
  picCtx.fill();
  picCtx.fillStyle = '#ecfccb';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    picCtx.beginPath();
    picCtx.ellipse(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44, 8, 4, a, 0, Math.PI * 2);
    picCtx.fill();
  }
  const pickleMap = new THREE.CanvasTexture(picC);
  pickleMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Crisp Lettuce & Dark Arugula
  const [letC, letCtx] = makeCanvas(256, 256);
  const lg = letCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
  lg.addColorStop(0, '#d9f99d');
  lg.addColorStop(0.55, '#4ade80');
  lg.addColorStop(1, '#15803d');
  letCtx.fillStyle = lg;
  letCtx.fillRect(0, 0, 256, 256);
  const lettuceMap = new THREE.CanvasTexture(letC);
  lettuceMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Ranch Sauce (Creamy White with Green Herb Flecks)
  const [ranC, ranCtx] = makeCanvas(256, 256);
  ranCtx.fillStyle = '#f8fafc';
  ranCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    ranCtx.fillStyle = Math.random() > 0.35 ? '#15803d' : '#475569';
    ranCtx.beginPath();
    ranCtx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2.5, 0, Math.PI * 2);
    ranCtx.fill();
  }
  const ranchMap = new THREE.CanvasTexture(ranC);
  ranchMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Spoiled Tomato (Bruised Brown + Mold Spots)
  const [spTomC, spTomCtx] = makeCanvas(256, 256);
  spTomCtx.fillStyle = '#5c3a21';
  spTomCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    spTomCtx.fillStyle = Math.random() > 0.4 ? '#4d6b2a' : '#2e2418';
    spTomCtx.beginPath();
    spTomCtx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 22, 0, Math.PI * 2);
    spTomCtx.fill();
  }
  const spoiledTomatoMap = new THREE.CanvasTexture(spTomC);
  spoiledTomatoMap.colorSpace = THREE.SRGBColorSpace;

  // 10. Burnt Overcooked Meat (Charcoal Cracked Crust)
  const [burnC, burnCtx] = makeCanvas(256, 256);
  burnCtx.fillStyle = '#121212';
  burnCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    burnCtx.fillStyle = Math.random() > 0.7 ? '#2b2623' : '#080808';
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
  ctx.fillStyle = '#120f0d';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fef3c7';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'SMASH CART').toUpperCase().slice(0, 18), 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
