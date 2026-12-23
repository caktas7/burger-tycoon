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
function trimmedSprite(img) {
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
  const texture = new THREE.CanvasTexture(cut);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: cut.width / cut.height, scale: 1, height: null, yOffset: 0 };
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
    img.onload = () => { sprites.set(url, trimmedSprite(img)); finish(); };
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

export function chapterLook(n) {
  if (looks.has(n)) return looks.get(n);
  const [top, bottom, base, glow, icons] = LOOKS[n - 1] || LOOKS[0];
  const sky = canvasTexture(512, 1024, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 1024);
    g.font = '44px sans-serif';
    // Decorations stay near the sides, where the belt does not cover them.
    for (let i = 0; i < 18; i++) {
      g.fillText(icons[i % 3], (i % 2 ? 450 : 12) + Math.sin(i * 7) * 10, 330 + i * 38);
    }
  });
  const belt = canvasTexture(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = glow;
    g.globalAlpha = 0.35;
    g.lineWidth = 10;
    for (let y = 0; y < 256; y += 64) {
      g.beginPath();
      g.moveTo(40, y + 40);
      g.lineTo(128, y + 12);
      g.lineTo(216, y + 40);
      g.stroke();
    }
  });
  belt.wrapS = belt.wrapT = THREE.RepeatWrapping;
  belt.repeat.set(1, 6);
  const look = { sky, belt, glow };
  looks.set(n, look);
  return look;
}
