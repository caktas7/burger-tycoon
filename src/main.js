import * as THREE from 'three';
import {
  DAILY_RENT,
  INGREDIENTS,
  PRICE_TIERS,
  loadState,
  saveState,
  resetState,
  calculateShiftForecast,
  generateCustomerOrder,
  generateReviews
} from './economy.js';
import { soundEngine } from './audio.js';

// --- Persistent Game State ---
let gameState = loadState();

// --- Runtime Shift State ---
const SHIFT_DURATION = 75;
const LANES = [-0.68, 0, 0.68];
const HAND_Z = 2.32;
const BELT_Y = 0.14;
const CATCH_RADIUS = 0.48;

let isPlaying = false;
let shiftTimer = SHIFT_DURATION;
let spawnTimer = 0.8;
let handX = 0;
let targetHandX = 0;

let activeOrderList = [];
let currentOrderIndex = 0;
let currentBurgerIndex = 0;
let currentRecipe = [];
let recipeDoneFlags = [];
let currentBurgerCost = 0;

let shiftStats = {};
let activeFallingItems = [];
let flyingAnimations = [];
let trayStackMeshes = [];
let trashLidBounce = 0;

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const statBank = document.getElementById('stat-bank');
const statProfit = document.getElementById('stat-profit');
const statRating = document.getElementById('stat-rating');
const statOrders = document.getElementById('stat-orders');
const statTimer = document.getElementById('stat-timer');
const ticketOrderTitle = document.getElementById('ticket-order-title');
const ticketBurgerProgress = document.getElementById('ticket-burger-progress');
const ticketLayersEl = document.getElementById('ticket-layers');
const floatingLayer = document.getElementById('floating-layer');

const modalPreshift = document.getElementById('modal-preshift');
const brandInputWrap = document.getElementById('brand-input-wrap');
const brandNameInput = document.getElementById('brand-name-input');
const preshiftDay = document.getElementById('preshift-day');
const preshiftBank = document.getElementById('preshift-bank');
const preshiftRating = document.getElementById('preshift-rating');
const priceTierList = document.getElementById('price-tier-list');
const preshiftForecast = document.getElementById('preshift-forecast');

const modalPnl = document.getElementById('modal-pnl');
const pnlDayTitle = document.getElementById('pnl-day-title');
const pnlSales = document.getElementById('pnl-sales');
const pnlCogs = document.getElementById('pnl-cogs');
const pnlTrashed = document.getElementById('pnl-trashed');
const pnlRent = document.getElementById('pnl-rent');
const pnlNet = document.getElementById('pnl-net');
const pnlBankAfter = document.getElementById('pnl-bank-after');
const pnlRatingAfter = document.getElementById('pnl-rating-after');
const pnlReviews = document.getElementById('pnl-reviews');

// --- Three.js Scene Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1f1916);
scene.fog = new THREE.Fog(0x1f1916, 8, 17);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 30);
camera.position.set(0, 4.75, 6.65);
camera.lookAt(0, 0.45, -0.75);

// --- Warm Commercial Kitchen Lighting ---
scene.add(new THREE.HemisphereLight(0xfff3e0, 0x3b2f2a, 0.9));

const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
keyLight.position.set(2.5, 6.5, 4.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
scene.add(keyLight);

const hoodLed = new THREE.PointLight(0xffd28a, 2.2, 9);
hoodLed.position.set(0, 2.4, -3.1);
scene.add(hoodLed);

// --- Procedural Offline PBR Textures ---
function createBeltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3c4045';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#2c3034';
    ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = '#525860';
    ctx.fillRect(0, y + 8, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function createSubwayTileTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d6cfc4';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#f3efe8';
  const tileW = 64, tileH = 32;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (tileW / 2);
    for (let col = -1; col < 9; col++) {
      ctx.fillRect(col * tileW + offset + 2, row * tileH + 2, tileW - 4, tileH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createBrandSignTexture(name) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181412';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'SMASH CART').toUpperCase().slice(0, 18), 256, 66);
  return new THREE.CanvasTexture(c);
}

function createSesameTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d98a3c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < 65; i++) {
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 4, 2, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

const beltTexture = createBeltTexture();
const sesameTexture = createSesameTexture();

// --- Build 3D Commercial Kitchen ---
const steelMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, metalness: 0.82, roughness: 0.28 });
const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.75, roughness: 0.4 });
const oakMat = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.65, metalness: 0.05 });

// Subway tile back wall
const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 6),
  new THREE.MeshStandardMaterial({ map: createSubwayTileTexture(), roughness: 0.25, metalness: 0.05 })
);
backWall.position.set(0, 2.2, -4.5);
scene.add(backWall);

// Range hood & backlit brand sign
const hood = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.5), steelMat);
hood.position.set(0, 2.95, -3.75);
scene.add(hood);

const brandSignMat = new THREE.MeshStandardMaterial({
  map: createBrandSignTexture(gameState.brandName),
  emissive: 0xffb347,
  emissiveIntensity: 0.35,
  roughness: 0.3
});
const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), brandSignMat);
brandSign.position.set(0, 2.92, -2.99);
scene.add(brandSign);

// Main prep counter & conveyor belt
const counterBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 8.2), oakMat);
counterBase.position.set(0, -0.5, -0.6);
counterBase.receiveShadow = true;
scene.add(counterBase);

const beltMesh = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 0.14, 7.0),
  new THREE.MeshStandardMaterial({ map: beltTexture, roughness: 0.55, metalness: 0.25 })
);
beltMesh.position.set(0, 0.07, -0.8);
beltMesh.receiveShadow = true;
scene.add(beltMesh);

// Stainless conveyor rails
[-1.1, 1.1].forEach((x) => {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 7.1), steelMat);
  rail.position.set(x, 0.14, -0.8);
  rail.castShadow = true;
  scene.add(rail);
});

// 3 Overhead Food Chutes with Red Hazard Warning Rings
const chuteWarningMats = [];
LANES.forEach((laneX) => {
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.2, 18), steelMat);
  chute.position.set(laneX, 1.85, -3.55);
  chute.rotation.x = 0.28;
  chute.castShadow = true;
  scene.add(chute);

  const warnMat = new THREE.MeshStandardMaterial({
    color: 0x333333,
    emissive: 0xff1111,
    emissiveIntensity: 0
  });
  chuteWarningMats.push(warnMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 10, 24), warnMat);
  ring.position.set(laneX, 1.32, -3.38);
  ring.rotation.x = Math.PI / 2 + 0.28;
  scene.add(ring);
});

// Left Side: Completed Burger Tray
const completedTray = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 1.05), steelMat);
completedTray.position.set(-1.58, 0.06, HAND_Z);
completedTray.receiveShadow = true;
scene.add(completedTray);

// Right Side: Stainless Trash Bin with Hinged Lid
const trashBinGroup = new THREE.Group();
trashBinGroup.position.set(1.58, 0.0, HAND_Z);
const trashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.65, 20), darkSteelMat);
trashBody.position.y = 0.32;
trashBody.castShadow = true;
trashBinGroup.add(trashBody);

const trashLidPivot = new THREE.Group();
trashLidPivot.position.set(0, 0.66, -0.3);
const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20), steelMat);
trashLid.position.set(0, 0, 0.3);
trashLidPivot.add(trashLid);
trashBinGroup.add(trashLidPivot);
scene.add(trashBinGroup);

// --- Chef Hand + Active Burger Stack ---
const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.16, HAND_Z);
scene.add(chefHandGroup);

// Stylized commercial serving plate / gloved hand base
const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.36, 0.09, 24),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.1 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

const gloveMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.45, 0.12, 0.55),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
);
gloveMesh.position.set(0, -0.07, 0.24);
chefHandGroup.add(gloveMesh);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.05;
chefHandGroup.add(activeStackGroup);

// --- 3D Edible Food & Gadget Mesh Factory ---
function createItemMesh(type) {
  const group = new THREE.Group();
  let height = 0.11;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.31, 0.13, 22),
      new THREE.MeshStandardMaterial({ color: 0xd98a3c, roughness: 0.72 })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.13;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: sesameTexture, roughness: 0.62 })
    );
    dome.scale.y = 0.68;
    dome.castShadow = true;
    group.add(dome);
    height = 0.18;
  } else if (type === 'patty') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.35, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0x4b2416, roughness: 0.78, metalness: 0.08 })
    );
    mesh.position.y = 0.06;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.12;
  } else if (type === 'cheese') {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.22, metalness: 0.05 })
    );
    mesh.position.y = 0.025;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.05;
  } else if (type === 'lettuce') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.55 });
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mat);
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2);
      leaf.scale.set(1.2, 0.35, 1.2);
      group.add(leaf);
    }
    height = 0.07;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.055, 20),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.2 })
    );
    mesh.position.y = 0.03;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.06;
  } else if (type === 'onion') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.35 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf3e8ff, roughness: 0.4 });
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 22), mat);
    outer.rotation.x = Math.PI / 2;
    outer.position.y = 0.04;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 10, 18), innerMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.04;
    group.add(outer, inner);
    height = 0.06;
  } else if (type === 'spatula') {
    // Hard Hazard: Metallic Spatula + Red Danger Ring
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.44), darkSteelMat);
    handle.position.set(0, 0.08, -0.2);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.34), steelMat);
    blade.position.set(0, 0.06, 0.16);
    const dangerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.035, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 1.2 })
    );
    dangerRing.rotation.x = Math.PI / 2;
    dangerRing.position.y = 0.05;
    group.add(handle, blade, dangerRing);
    height = 0.14;
  }

  group.userData.layerHeight = height;
  return group;
}

// --- Burger Stack Management ---
function resetHandWithBottomBun() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.05;
  chefHandGroup.add(activeStackGroup);

  const bun = createItemMesh('bottomBun');
  bun.position.y = activeStackHeight;
  activeStackGroup.add(bun);
  activeStackHeight += bun.userData.layerHeight;

  // Bottom bun COGS counts toward burger cost
  const cost = INGREDIENTS.bottomBun.cost;
  currentBurgerCost = cost;
  shiftStats.ingredientCogs += cost;
  updateHud();
}

function flingStackTo(targetPos, isTrash) {
  const detached = activeStackGroup;
  const worldStart = new THREE.Vector3();
  detached.getWorldPosition(worldStart);
  chefHandGroup.remove(detached);
  detached.position.copy(worldStart);
  scene.add(detached);

  flyingAnimations.push({
    mesh: detached,
    start: worldStart.clone(),
    end: targetPos.clone(),
    t: 0,
    duration: isTrash ? 0.45 : 0.38,
    isTrash
  });

  if (isTrash) trashLidBounce = 1.0;
}

// --- Floating Feedback Helper ---
function spawnFloatText(text, style = 'good') {
  const el = document.createElement('div');
  el.className = `float-msg ${style}`;
  el.textContent = text;
  floatingLayer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// --- HUD & Order Ticket ---
function loadActiveBurgerRecipe() {
  const order = activeOrderList[currentOrderIndex];
  currentRecipe = order[currentBurgerIndex];
  recipeDoneFlags = currentRecipe.map(() => false);
  renderTicket();
}

function renderTicket() {
  const order = activeOrderList[currentOrderIndex];
  if (!order) return;

  ticketOrderTitle.textContent = `ORDER #${currentOrderIndex + 1}`;
  ticketBurgerProgress.textContent = `Burger ${currentBurgerIndex + 1} / ${order.length}`;

  const nextIdx = recipeDoneFlags.findIndex((done) => !done);
  ticketLayersEl.innerHTML = '';

  // Display bottom-to-top left-to-right so mobile players scan immediately
  currentRecipe.forEach((key, idx) => {
    const chip = document.createElement('span');
    chip.className = 'layer-chip';
    if (recipeDoneFlags[idx]) chip.classList.add('done');
    else if (idx === nextIdx) chip.classList.add('next');
    chip.textContent = `${idx + 1}. ${INGREDIENTS[key].name}`;
    ticketLayersEl.appendChild(chip);
  });
}

function updateHud() {
  const liveProfit = shiftStats.grossSales - shiftStats.ingredientCogs - shiftStats.trashedCogs;
  statBank.textContent = `$${gameState.bank.toFixed(0)}`;
  statProfit.textContent = `${liveProfit >= 0 ? '+' : ''}$${liveProfit.toFixed(1)}`;
  statProfit.style.color = liveProfit >= 0 ? '#4ade80' : '#f87171';
  statRating.textContent = `${Math.max(1, Math.min(5, shiftStats.liveRating)).toFixed(1)}★`;
  statOrders.textContent = `${currentOrderIndex}/${activeOrderList.length}`;
  statTimer.textContent = `${Math.ceil(shiftTimer)}s`;
}

// --- Smart Spawner (Guaranteed Fair Ingredients + Telegraphed Spatulas) ---
function spawnNextConveyorItem() {
  const laneIdx = Math.floor(Math.random() * LANES.length);
  const nextIdx = recipeDoneFlags.findIndex((d) => !d);
  const neededKey = nextIdx >= 0 ? currentRecipe[nextIdx] : 'topBun';

  const roll = Math.random();
  let type;
  if (roll < 0.52) {
    type = neededKey; // Fair guarantee of required ingredient
  } else if (roll < 0.66) {
    type = 'spatula'; // Telegraphed hard hazard
  } else {
    const pool = ['patty', 'cheese', 'lettuce', 'tomato', 'onion'];
    type = pool[Math.floor(Math.random() * pool.length)];
  }

  if (type === 'spatula') {
    chuteWarningMats[laneIdx].emissiveIntensity = 2.4;
    soundEngine.playWarning();
  }

  const mesh = createItemMesh(type);
  mesh.position.set(LANES[laneIdx], 1.15, -3.35);
  scene.add(mesh);

  activeFallingItems.push({
    type,
    mesh,
    laneIdx,
    speed: 2.35 + Math.min(1.1, gameState.day * 0.12),
    vy: 0
  });
}

// --- Catch Evaluation (COGS + Satisfaction Trade-Offs) ---
function handleCatch(item) {
  if (item.type === 'spatula') {
    // Hard Hazard: Trash entire stack!
    soundEngine.playTrash();
    shiftStats.ingredientCogs -= currentBurgerCost;
    shiftStats.trashedCogs += currentBurgerCost;
    shiftStats.trashedBurgers += 1;
    shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.12);

    spawnFloatText(`TRASHED! -$${currentBurgerCost.toFixed(2)}`, 'bad');
    flingStackTo(new THREE.Vector3(1.58, 0.55, HAND_Z), true);
    resetHandWithBottomBun();
    recipeDoneFlags = currentRecipe.map(() => false);
    renderTicket();
    updateHud();
    return;
  }

  const ing = INGREDIENTS[item.type];
  currentBurgerCost += ing.cost;
  shiftStats.ingredientCogs += ing.cost;

  // Attach visual mesh onto burger stack
  const placed = createItemMesh(item.type);
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;

  const priceMultiplier = gameState.priceLevel >= 4 ? 1.5 : 1.0;
  const nextIdx = recipeDoneFlags.findIndex((d) => !d);

  // Catching Top Bun completes the current burger
  if (item.type === 'topBun') {
    const incompleteMiddle = recipeDoneFlags.slice(0, -1).some((done) => !done);
    if (incompleteMiddle) {
      soundEngine.playError();
      shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.18 * priceMultiplier);
      spawnFloatText('MISSING LAYERS!', 'bad');
    } else {
      soundEngine.playDing();
      shiftStats.liveRating = Math.min(5.0, shiftStats.liveRating + 0.06);
      spawnFloatText('BURGER READY!', 'good');
    }
    completeCurrentBurger();
    return;
  }

  // Exact next ordered item
  if (nextIdx >= 0 && currentRecipe[nextIdx] === item.type) {
    recipeDoneFlags[nextIdx] = true;
    soundEngine.playCatch();
    shiftStats.liveRating = Math.min(5.0, shiftStats.liveRating + 0.02);
    spawnFloatText(`+${ing.name}`, 'good');
  } else {
    // Check if needed later (out of order)
    const laterIdx = currentRecipe.findIndex((k, idx) => k === item.type && !recipeDoneFlags[idx]);
    if (laterIdx >= 0) {
      recipeDoneFlags[laterIdx] = true;
      shiftStats.messyCount += 1;
      soundEngine.playCatch();
      shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.05 * priceMultiplier);
      spawnFloatText('MESSY STACK', 'gold');
    } else if (ing.polarizing) {
      // Unwanted Onion penalty
      shiftStats.onionPenalties += 1;
      soundEngine.playError();
      shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.25 * priceMultiplier);
      spawnFloatText('I HATE ONIONS!', 'bad');
    } else if (ing.generous) {
      // Generous Extra (Extra Patty or Cheddar): pays COGS, gains satisfaction
      shiftStats.generousCount += 1;
      soundEngine.playGenerous();
      shiftStats.liveRating = Math.min(5.0, shiftStats.liveRating + 0.14);
      spawnFloatText(`GENEROUS CHEF! (-$${ing.cost.toFixed(2)})`, 'gold');
    } else {
      // Minor extra vegetable
      soundEngine.playCatch();
      spawnFloatText(`EXTRA (-$${ing.cost.toFixed(2)})`, 'gold');
    }
  }

  renderTicket();
  updateHud();
}

function completeCurrentBurger() {
  const order = activeOrderList[currentOrderIndex];
  const trayOffsetZ = (currentBurgerIndex - 1) * 0.28;
  flingStackTo(new THREE.Vector3(-1.58, 0.12, HAND_Z + trayOffsetZ), false);

  currentBurgerIndex += 1;
  if (currentBurgerIndex >= order.length) {
    // Entire multi-burger order complete — ring up Gross Sales
    const tier = PRICE_TIERS.find((t) => t.level === gameState.priceLevel);
    const revenue = order.length * tier.price;
    shiftStats.grossSales += revenue;
    shiftStats.ordersServed += 1;
    spawnFloatText(`ORDER PAID +$${revenue}`, 'good');

    // Clear tray stack for next customer
    setTimeout(() => {
      trayStackMeshes.forEach((m) => scene.remove(m));
      trayStackMeshes = [];
    }, 500);

    currentOrderIndex += 1;
    currentBurgerIndex = 0;

    if (currentOrderIndex >= activeOrderList.length) {
      endShift();
      return;
    }
  }

  loadActiveBurgerRecipe();
  resetHandWithBottomBun();
  updateHud();
}

// --- Shift Lifecycle & Modals ---
function openPreShiftModal() {
  isPlaying = false;
  hudEl.classList.add('hidden');
  modalPnl.classList.add('hidden');
  modalPreshift.classList.remove('hidden');

  preshiftDay.textContent = `DAY ${gameState.day} • STREET CART`;
  preshiftBank.textContent = `$${gameState.bank.toFixed(2)}`;
  preshiftRating.textContent = `${gameState.rating.toFixed(1)}★`;

  // Show Brand Name input on Day 1
  brandInputWrap.classList.toggle('hidden', gameState.day > 1);
  brandNameInput.value = gameState.brandName;

  renderPriceTiers();
}

function renderPriceTiers() {
  priceTierList.innerHTML = '';
  PRICE_TIERS.forEach((tier) => {
    const btn = document.createElement('button');
    btn.className = `tier-btn ${gameState.priceLevel === tier.level ? 'selected' : ''}`;
    btn.innerHTML = `
      <div>
        <strong>${tier.name}</strong>
        <small>${tier.desc}</small>
      </div>
      <span class="tier-price">$${tier.price}</span>
    `;
    btn.onclick = () => {
      gameState.priceLevel = tier.level;
      renderPriceTiers();
    };
    priceTierList.appendChild(btn);
  });

  const fc = calculateShiftForecast(gameState.rating, gameState.priceLevel);
  preshiftForecast.innerHTML = `
    <strong>Perceived Value: ${fc.perceivedValue >= 0 ? '+' : ''}${fc.perceivedValue}</strong><br/>
    Forecast: <strong>${fc.customerCount} customer orders</strong> (up to ${fc.maxBurgersPerOrder} burgers/order).<br/>
    ${fc.label}
  `;
}

function startShift() {
  soundEngine.init();
  if (gameState.day === 1) {
    gameState.brandName = (brandNameInput.value.trim() || 'SMASH CART').toUpperCase();
    brandSignMat.map = createBrandSignTexture(gameState.brandName);
    brandSignMat.needsUpdate = true;
  }
  saveState(gameState);

  // Clear leftovers
  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  trayStackMeshes.forEach((m) => scene.remove(m));
  trayStackMeshes = [];

  const forecast = calculateShiftForecast(gameState.rating, gameState.priceLevel);
  activeOrderList = [];
  for (let i = 0; i < forecast.customerCount; i++) {
    activeOrderList.push(generateCustomerOrder(gameState.rating, forecast.maxBurgersPerOrder));
  }

  currentOrderIndex = 0;
  currentBurgerIndex = 0;
  shiftTimer = SHIFT_DURATION;
  spawnTimer = 0.6;
  handX = 0;
  targetHandX = 0;

  shiftStats = {
    grossSales: 0,
    ingredientCogs: 0,
    trashedCogs: 0,
    trashedBurgers: 0,
    generousCount: 0,
    onionPenalties: 0,
    messyCount: 0,
    ordersServed: 0,
    liveRating: gameState.rating
  };

  modalPreshift.classList.add('hidden');
  hudEl.classList.remove('hidden');

  loadActiveBurgerRecipe();
  resetHandWithBottomBun();
  updateHud();
  isPlaying = true;
}

function endShift() {
  isPlaying = false;
  hudEl.classList.add('hidden');

  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];

  const oldRating = gameState.rating;
  const netProfit =
    shiftStats.grossSales - shiftStats.ingredientCogs - shiftStats.trashedCogs - DAILY_RENT;

  gameState.bank = Number((gameState.bank + netProfit).toFixed(2));
  gameState.rating = Number(Math.max(1.0, Math.min(5.0, shiftStats.liveRating)).toFixed(2));

  const completedDay = gameState.day;
  gameState.day += 1;
  saveState(gameState);

  pnlDayTitle.textContent = `DAY ${completedDay} • P&L STATEMENT`;
  pnlSales.textContent = `+$${shiftStats.grossSales.toFixed(2)}`;
  pnlCogs.textContent = `-$${shiftStats.ingredientCogs.toFixed(2)}`;
  pnlTrashed.textContent = `-$${shiftStats.trashedCogs.toFixed(2)}`;
  pnlRent.textContent = `-$${DAILY_RENT.toFixed(2)}`;
  pnlNet.textContent = `${netProfit >= 0 ? '+' : '-'}$${Math.abs(netProfit).toFixed(2)}`;
  pnlNet.className = netProfit >= 0 ? 'pos' : 'neg';

  const ratingDelta = gameState.rating - oldRating;
  pnlBankAfter.textContent = `$${gameState.bank.toFixed(2)}`;
  pnlRatingAfter.textContent = `${gameState.rating.toFixed(1)}★ (${ratingDelta >= 0 ? '+' : ''}${ratingDelta.toFixed(1)})`;

  const reviews = generateReviews(shiftStats, oldRating, gameState.rating, gameState.priceLevel);
  if (gameState.bank < 0) {
    reviews.unshift('BANKRUPTCY WARNING: Bank balance is negative! Lower price tier or cut waste.');
  }
  pnlReviews.innerHTML = reviews.map((r) => `<li>${r}</li>`).join('');

  modalPnl.classList.remove('hidden');
}

// --- Smooth Relative Touch-Drag & Desktop Controls ---
let pointerActive = false;
let lastPointerX = 0;

window.addEventListener('pointerdown', (e) => {
  if (!isPlaying) return;
  if (e.target.closest('button')) return;
  soundEngine.init();
  pointerActive = true;
  lastPointerX = e.clientX;
});

window.addEventListener('pointermove', (e) => {
  if (!isPlaying || !pointerActive) return;
  const dx = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  const sensitivity = 2.6 / Math.max(320, window.innerWidth);
  targetHandX = Math.max(-0.84, Math.min(0.84, targetHandX + dx * sensitivity));
});

window.addEventListener('pointerup', () => { pointerActive = false; });
window.addEventListener('pointercancel', () => { pointerActive = false; });

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// Buttons
document.getElementById('btn-start-shift').onclick = startShift;
document.getElementById('btn-next-day').onclick = () => {
  if (gameState.bank < 0) {
    gameState.bank = 60.0; // Emergency bailout so testers never soft-lock
    saveState(gameState);
  }
  openPreShiftModal();
};
document.getElementById('btn-reset-save').onclick = () => {
  gameState = resetState();
  openPreShiftModal();
};
document.getElementById('btn-mute').onclick = (e) => {
  const muted = soundEngine.toggleMute();
  e.target.textContent = muted ? '🔇' : '🔊';
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main 60 FPS Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Scroll conveyor belt texture
  beltTexture.offset.y -= dt * (isPlaying ? 0.65 : 0.15);

  // Decay chute red hazard lights
  chuteWarningMats.forEach((m) => {
    if (m.emissiveIntensity > 0) m.emissiveIntensity = Math.max(0, m.emissiveIntensity - dt * 3.5);
  });

  // Animate Trash Bin hinged lid
  if (trashLidBounce > 0) {
    trashLidBounce = Math.max(0, trashLidBounce - dt * 2.2);
    trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.15;
  }

  // Animate flying stacks (Completed Tray & Trash Fling)
  for (let i = flyingAnimations.length - 1; i >= 0; i--) {
    const anim = flyingAnimations[i];
    anim.t += dt / anim.duration;
    const p = Math.min(1, anim.t);
    anim.mesh.position.lerpVectors(anim.start, anim.end, p);
    anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.2 : 0.45);
    if (anim.isTrash) anim.mesh.rotation.z += dt * 7;

    if (p >= 1) {
      if (anim.isTrash) {
        scene.remove(anim.mesh);
      } else {
        trayStackMeshes.push(anim.mesh);
      }
      flyingAnimations.splice(i, 1);
    }
  }

  if (isPlaying) {
    // Keyboard fallback
    if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-0.84, targetHandX - dt * 2.4);
    if (keys['arrowright'] || keys['d']) targetHandX = Math.min(0.84, targetHandX + dt * 2.4);

    handX += (targetHandX - handX) * Math.min(1, dt * 16);
    chefHandGroup.position.x = handX;

    // Shift timer
    shiftTimer -= dt;
    if (shiftTimer <= 0) {
      endShift();
    } else {
      statTimer.textContent = `${Math.ceil(shiftTimer)}s`;
    }

    // Spawner
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = Math.max(0.72, 1.35 - gameState.day * 0.04);
    }

    // Move falling / sliding items
    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      // Drop out of chute onto belt
      if (pos.y > BELT_Y && pos.z < 2.55) {
        item.vy -= 14 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      pos.z += item.speed * dt;
      if (item.type === 'spatula') item.mesh.rotation.y += dt * 4;

      // Catch zone near chef's hand
      if (pos.z >= HAND_Z - 0.34 && pos.z <= HAND_Z + 0.24) {
        if (Math.abs(pos.x - handX) <= CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleCatch(item);
          continue;
        }
      }

      // Drop off the end of the conveyor belt harmlessly
      if (pos.z > 2.65) {
        pos.y -= 6 * dt;
        if (pos.y < -1.2) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
        }
      }
    }
  }

  renderer.render(scene, camera);
}

openPreShiftModal();
animate();
