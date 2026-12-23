// Chapter food art: file paths, names and trimmed textures.
import * as THREE from 'three';

const CHAPTER_ART = [
  { dir: 'Chaper 1 ROBOT', p: 'ch1',
    en: ['Coolant Gel','Nuts & Bolts','Chip Cheese','Gold Sauce','Light Rings','Copper Bacon','Melted Gold','Steel Gears','Plasma Rings','Motor Oil','Core Slices','Cable Sausage','Brass Cheese','Shredded Wires','Circuit Boards'],
    tr: ['Soğutucu Jel','Somun ve Cıvata','Çip Peyniri','Altın Sos','Işık Halkaları','Bakır Bacon','Erimiş Altın','Çelik Dişliler','Plazma Halkaları','Motor Yağı','Çekirdek Dilimi','Kablo Sosis','Pirinç Peyniri','Kıyılmış Kablo','Devre Kartı'],
    hEn: ['Toxic Cell','Tesla Coil','Bear Trap','Burnt Battery','Rusty Gear'],
    hTr: ['Zehirli Pil','Tesla Bobini','Kapan','Yanık Akü','Paslı Dişli'] },
  { dir: 'Chapter 2 ALIEN', p: 'ch2',
    en: ['Moon Discs','Slime Cheese','Space Onion Rings','Nebula Bacon','Crystals','Alien Greens','Star Pickles','Mars Tomato','Blue Mushrooms','Purple Chips','Alien Peppers','Dark Truffles','Berry Jam','Mint Sauce','Black Hole Sauce'],
    tr: ['Ay Diskleri','Balçık Peyniri','Uzay Soğan Halkası','Nebula Bacon','Kristaller','Uzaylı Otu','Yıldız Turşusu','Mars Domatesi','Mavi Mantar','Mor Cips','Uzaylı Biberi','Kara Trüf','Orman Reçeli','Nane Sosu','Kara Delik Sosu'],
    hEn: ['Slime Egg','Brain Jar','Toxic Pod','Spiky Fruit','Poison Pot'],
    hTr: ['Balçık Yumurtası','Beyin Kavanozu','Zehirli Koza','Dikenli Meyve','Zehir Kazanı'] },
  { dir: 'Chapter 3 OCEAN', p: 'ch3',
    en: ['Jellyfish Jelly','Seaweed','Brain Coral','Sea Pickles','Squid Ink','Sea Tomato','Sea Bacon','Calamari Rings','Aqua Cheese','Sea Eggs','Blue Mushrooms','Caviar','Golden Sauce','Sea Salt','Kelp Chips'],
    tr: ['Denizanası Jölesi','Yosun','Beyin Mercanı','Deniz Turşusu','Mürekkep Sosu','Deniz Domatesi','Deniz Bacon','Kalamar Halkası','Su Peyniri','Deniz Yumurtası','Mavi Mantar','Havyar','Altın Sos','Deniz Tuzu','Yosun Cipsi'],
    hEn: ['Lionfish','Eel Jar','Anglerfish Jar','Oil Barrel','Crab Jar'],
    hTr: ['Aslan Balığı','Yılan Balığı Kavanozu','Fener Balığı Kavanozu','Petrol Varili','Yengeç Kavanozu'] },
  { dir: 'Chapter 4 DRAGON', p: 'ch4',
    en: ['Lava Cheese','Fern Leaves','Dragon BBQ','Gold Pickles','Tomato','Bacon','Onion Rings','Mushrooms','Green Relish','Spice Salt','Crispy Chips','Berry Jam','Slaw','Boiled Eggs','Honey Mustard'],
    tr: ['Lav Peyniri','Eğrelti Otu','Ejderha Barbekü','Altın Turşu','Domates','Bacon','Soğan Halkası','Mantar','Yeşil Sos','Baharat Tuzu','Çıtır Cips','Orman Reçeli','Lahana Salatası','Haşlanmış Yumurta','Ballı Hardal'],
    hEn: ['Biting Plant','Tar Bucket','Hatching Dino','Mini Volcano','Poison Mushrooms'],
    hTr: ['Isıran Bitki','Katran Kovası','Çatlayan Dino','Mini Yanardağ','Zehirli Mantar'] }
];

export const INGREDIENT_KEYS = Array.from({ length: 15 }, (_, i) => `i${i + 1}`);
export const HAZARD_KEYS = ['h1', 'h2', 'h3', 'h4', 'h5'];
const BUN_KEYS = ['topBun', 'bottomBun'];

let current = 1;
export const setArtChapter = (n) => { current = CHAPTER_ART[n - 1] ? n : 1; };
export const getArtChapter = () => current;
export const isArtKey = (k) => BUN_KEYS.includes(k) || INGREDIENT_KEYS.includes(k) || HAZARD_KEYS.includes(k);

export function artUrl(key, slot = 'belt', chapter = current) {
  const c = CHAPTER_ART[chapter - 1];
  const base = `./textures/sprites/${c.dir}/ingridients/${c.p}`;
  if (key === 'topBun') return `${base}tbun.png`;
  if (key === 'bottomBun') return `${base}bbun.png`;
  const n = Number(key.slice(1));
  // The Alien chapter's first hazard file is spelled "haz1".
  if (key[0] === 'h') return `${base}${chapter === 2 && n === 1 ? 'haz' : 'hz'}${n}.png`;
  // "out" = tray on the belt, "in" = layer on the burger. Robot files for number 5 are reversed.
  let kind = slot === 'belt' ? 'out' : 'in';
  if (chapter === 1 && n === 5) kind = kind === 'out' ? 'in' : 'out';
  return `${base}${kind}${n}.png`;
}

export function artName(key, lang) {
  const c = CHAPTER_ART[current - 1];
  const tr = lang === 'tr';
  if (key === 'topBun') return tr ? 'Üst Ekmek' : 'Top Bun';
  if (key === 'bottomBun') return tr ? 'Alt Ekmek' : 'Bottom Bun';
  const n = Number(key.slice(1)) - 1;
  if (key[0] === 'h') return (tr ? c.hTr : c.hEn)[n];
  return (tr ? c.tr : c.en)[n];
}

const sprites = new Map();
export const getArtSprite = (key, slot) => sprites.get(artUrl(key, slot)) || null;

// Cuts off the transparent margin so every picture sits the same way on the belt and burger.
function redOutline(src) {
  const r = Math.max(4, Math.round(Math.max(src.width, src.height) * 0.045));
  const silhouette = document.createElement('canvas');
  silhouette.width = src.width;
  silhouette.height = src.height;
  const s = silhouette.getContext('2d');
  s.drawImage(src, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#ff1a1a';
  s.fillRect(0, 0, src.width, src.height);
  const out = document.createElement('canvas');
  out.width = src.width + r * 2;
  out.height = src.height + r * 2;
  const g = out.getContext('2d');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.drawImage(silhouette, r + Math.cos(a) * r, r + Math.sin(a) * r);
  }
  g.drawImage(src, r, r);
  return out;
}

function trimmedSprite(img, hazard) {
  const full = document.createElement('canvas');
  full.width = img.width;
  full.height = img.height;
  const ctx = full.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, full.width, full.height);
  let x0 = full.width, y0 = full.height, x1 = 0, y1 = 0;
  for (let y = 0; y < full.height; y++) {
    for (let x = 0; x < full.width; x++) {
      if (data[(y * full.width + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  const cut = document.createElement('canvas');
  cut.width = Math.max(1, x1 - x0 + 1);
  cut.height = Math.max(1, y1 - y0 + 1);
  cut.getContext('2d').drawImage(full, x0, y0, cut.width, cut.height, 0, 0, cut.width, cut.height);
  const art = hazard ? redOutline(cut) : cut;
  const texture = new THREE.CanvasTexture(art);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: art.width / art.height, scale: 1, height: null, yOffset: 0 };
}

export async function preloadArt(onProgress) {
  const urls = new Set();
  CHAPTER_ART.forEach((_, i) => {
    [...BUN_KEYS, ...INGREDIENT_KEYS, ...HAZARD_KEYS].forEach((k) => {
      urls.add(artUrl(k, 'belt', i + 1));
      urls.add(artUrl(k, 'stack', i + 1));
    });
  });
  let done = 0;
  await Promise.all([...urls].map((url) => new Promise((resolve) => {
    const img = new Image();
    const finish = () => { done += 1; onProgress?.(done / urls.size); resolve(); };
    img.onload = () => { sprites.set(url, trimmedSprite(img, /ch\dh(a)?z\d\.png$/.test(url))); finish(); };
    img.onerror = () => { console.warn('Missing art:', url); finish(); };
    img.src = url;
  })));
}

// Bright belt and backdrop for each chapter: [sky top, sky bottom, belt, glow, floating icons]
const LOOKS = [
  ['#1b1464', '#00c2ff', '#2b3a67', '#22f5ff', ['⚙️', '🔩', '⚡']],
  ['#2a0a5e', '#b026ff', '#3b1d6e', '#b6ff3b', ['🪐', '⭐', '🛸']],
  ['#012a4a', '#00d4c8', '#065a82', '#7ffcff', ['🐠', '🫧', '🐚']],
  ['#5c0a0a', '#ff9a1f', '#7a2e12', '#ffd23f', ['🔥', '💎', '🐉']]
];
const looks = new Map();

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Tiled wall with a steel work counter down each side of the belt
function drawKitchen(g, tint, glow, icons) {
  const box = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  box(0, 0, 512, 1024, '#d9d4c7');
  for (let y = 0; y < 1024; y += 34) {
    for (let x = (y / 34) % 2 ? -32 : 0; x < 512; x += 64) box(x + 2, y + 2, 60, 30, '#f1ede2');
  }
  g.globalAlpha = 0.22;
  box(0, 0, 512, 1024, tint);
  g.globalAlpha = 1;

  [0, 372].forEach((x, side) => {
    const steel = g.createLinearGradient(x, 0, x + 140, 0);
    steel.addColorStop(0, '#7b8794');
    steel.addColorStop(0.5, '#e5e9ee');
    steel.addColorStop(1, '#8a95a1');
    box(x, 300, 140, 724, steel);
    const cx = side ? 468 : 44;
    // Gas burner with a pot
    g.fillStyle = '#20242a';
    g.beginPath(); g.arc(cx, 420, 46, 0, 7); g.fill();
    g.fillStyle = glow;
    g.beginPath(); g.arc(cx, 420, 37, 0, 7); g.fill();
    g.fillStyle = '#59636e';
    g.beginPath(); g.arc(cx, 420, 30, 0, 7); g.fill();
    // Cutting board, plates and chapter supplies
    box(cx - 40, 505, 80, 110, '#a9713d');
    box(cx - 32, 513, 64, 94, '#c68e53');
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k % 2 ? '#cbd5e1' : '#ffffff';
      g.beginPath(); g.arc(cx, 690 - k * 8, 40, 0, 7); g.fill();
    }
    g.font = '40px sans-serif';
    g.textAlign = 'center';
    g.fillText(icons[side], cx, 575);
    g.fillText(icons[2], cx, 790);
    box(cx - 34, 830, 68, 120, '#4b5563');
    box(cx - 26, 840, 52, 100, '#9ca3af');
  });
}

export function chapterLook(n) {
  if (looks.has(n)) return looks.get(n);
  const [top, , base, glow, icons] = LOOKS[n - 1] || LOOKS[0];
  const sky = canvasTexture(512, 1024, (g) => drawKitchen(g, top, glow, icons));
  // An optional painted kitchen.jpeg in the chapter folder replaces the drawing
  const img = new Image();
  img.onload = () => {
    // Cover the area under the restaurant (y 300-1024), keeping the picture's proportions
    const scale = Math.max(512 / img.width, 724 / img.height);
    const w = img.width * scale;
    const ctx = sky.image.getContext('2d');
    ctx.filter = 'blur(4px) brightness(0.62)';
    ctx.drawImage(img, (512 - w) / 2, 300, w, img.height * scale);
    sky.needsUpdate = true;
  };
  img.src = `./textures/sprites/${CHAPTER_ART[(n - 1) % 4].dir}/kitchen.jpeg`;
  const belt = canvasTexture(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(0, y, 256, 32);
      g.strokeStyle = glow;
      g.globalAlpha = 0.6;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(88, y + 36);
      g.lineTo(128, y + 56);
      g.lineTo(168, y + 36);
      g.stroke();
      g.globalAlpha = 1;
    }
  });
  belt.wrapS = belt.wrapT = THREE.RepeatWrapping;
  belt.repeat.set(1, 6);
  const look = { sky, belt, glow };
  looks.set(n, look);
  return look;
}
