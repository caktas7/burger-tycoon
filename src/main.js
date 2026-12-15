import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
import { createFoodMesh, buildKitchenEnvironment } from './models.js';
import { createBrandSignTexture } from './textures.js';

// --- Crisp SVG Shapes for the Side Burger Blueprint ---
const INGREDIENT_SVGS = {
  bottomBun: `<svg viewBox="0 0 64 40"><path d="M8 14 H56 V24 C56 32 48 35 32 35 C16 35 8 32 8 24 Z" fill="#d97706" stroke="#78350f" stroke-width="2"/><rect x="8" y="12" width="48" height="4" rx="2" fill="#fcd34d"/></svg>`,
  patty: `<svg viewBox="0 0 64 40"><rect x="6" y="12" width="52" height="16" rx="8" fill="#5c2814" stroke="#290f07" stroke-width="2"/><line x1="16" y1="15" x2="22" y2="25" stroke="#1f0a04" stroke-width="3" stroke-linecap="round"/><line x1="30" y1="15" x2="36" y2="25" stroke="#1f0a04" stroke-width="3" stroke-linecap="round"/><line x1="44" y1="15" x2="50" y2="25" stroke="#1f0a04" stroke-width="3" stroke-linecap="round"/></svg>`,
  cheese: `<svg viewBox="0 0 64 40"><polygon points="6,16 58,16 52,22 36,33 20,21" fill="#fbbf24" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/></svg>`,
  lettuce: `<svg viewBox="0 0 64 40"><path d="M6 22 Q12 12 20 20 Q28 11 36 20 Q44 11 52 20 Q58 15 60 23 Q52 29 44 24 Q34 30 24 24 Q14 29 6 22 Z" fill="#4ade80" stroke="#15803d" stroke-width="2"/></svg>`,
  tomato: `<svg viewBox="0 0 64 40"><rect x="9" y="14" width="46" height="12" rx="6" fill="#ef4444" stroke="#991b1b" stroke-width="2"/><circle cx="24" cy="20" r="2.2" fill="#fde047"/><circle cx="40" cy="20" r="2.2" fill="#fde047"/></svg>`,
  onion: `<svg viewBox="0 0 64 40"><ellipse cx="32" cy="20" rx="22" ry="8" fill="none" stroke="#a855f7" stroke-width="4.5"/><ellipse cx="32" cy="20" rx="13" ry="4.5" fill="none" stroke="#f3e8ff" stroke-width="2.5"/></svg>`,
  topBun: `<svg viewBox="0 0 64 40"><path d="M8 28 C8 12 18 7 32 7 C46 7 56 12 56 28 Z" fill="#d97706" stroke="#78350f" stroke-width="2"/><ellipse cx="24" cy="14" rx="2.5" ry="1.3" fill="#fef3c7"/><ellipse cx="34" cy="12" rx="2.5" ry="1.3" fill="#fef3c7"/><ellipse cx="42" cy="16" rx="2.5" ry="1.3" fill="#fef3c7"/><ellipse cx="29" cy="19" rx="2.5" ry="1.3" fill="#fef3c7"/></svg>`
};

// --- Persistent Game State ---
let gameState = loadState();

// --- Runtime Shift State ---
const SHIFT_DURATION = 75;
const LANES = [-0.68, 0, 0.68];
const HAND_Z = 2.32;
const BELT_Y = 0.14;
const CATCH_RADIUS = 0.5;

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
let magnetAnimations = [];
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
const blueprintStackEl = document.getElementById('blueprint-stack');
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

// --- Three.js Renderer + Studio PBR Environment ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1613);
scene.fog = new THREE.Fog(0x1b1613, 8.5, 17);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 30);
camera.position.set(0, 4.65, 6.55);
camera.lookAt(0, 0.42, -0.75);

// --- Commercial Kitchen Lighting ---
scene.add(new THREE.HemisphereLight(0xfff4e2, 0x3b2e28, 0.85));

const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.5);
keyLight.position.set(2.4, 6.4, 3.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
scene.add(keyLight);

const hoodLed = new THREE.PointLight(0xffd28a, 2.4, 9);
hoodLed.position.set(0, 2.35, -3.0);
scene.add(hoodLed);

// --- Build Realistic Kitchen Surroundings ---
const kitchen = buildKitchenEnvironment(scene, LANES, HAND_Z, gameState.brandName);

// --- Chef Serving Plate & Gloved Hand ---
const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.16, HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.44, 0.37, 0.08, 28),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15, metalness: 0.08 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

const gloveMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.46, 0.12, 0.56),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 })
);
gloveMesh.position.set(0, -0.07, 0.25);
chefHandGroup.add(gloveMesh);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.04;
chefHandGroup.add(activeStackGroup);

// --- Burger Stack Management ---
function resetHandWithBottomBun() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.04;
  chefHandGroup.add(activeStackGroup);

  const bun = createFoodMesh('bottomBun');
  bun.position.y = activeStackHeight;
  activeStackGroup.add(bun);
  activeStackHeight += bun.userData.layerHeight;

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
    duration: isTrash ? 0.44 : 0.36,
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

// --- Side Visual Shape Blueprint ---
function loadActiveBurgerRecipe() {
  const order = activeOrderList[currentOrderIndex];
  currentRecipe = order[currentBurgerIndex];
  recipeDoneFlags = currentRecipe.map(() => false);
  renderBlueprint();
}

function renderBlueprint() {
  const order = activeOrderList[currentOrderIndex];
  if (!order) return;

  ticketOrderTitle.textContent = `#${currentOrderIndex + 1}`;
  ticketBurgerProgress.textContent = `${currentBurgerIndex + 1}/${order.length}`;

  const nextIdx = recipeDoneFlags.findIndex((done) => !done);
  blueprintStackEl.innerHTML = '';

  // Base Bottom Bun visual indicator (always already held)
  const baseDiv = document.createElement('div');
  baseDiv.className = 'bp-slot done';
  baseDiv.innerHTML = INGREDIENT_SVGS.bottomBun;
  blueprintStackEl.appendChild(baseDiv);

  // Ordered layers stacked bottom-to-top via CSS column-reverse
  currentRecipe.forEach((key, idx) => {
    const slot = document.createElement('div');
    slot.className = 'bp-slot';
    if (recipeDoneFlags[idx]) slot.classList.add('done');
    else if (idx === nextIdx) slot.classList.add('next');
    slot.innerHTML = INGREDIENT_SVGS[key] || '';
    blueprintStackEl.appendChild(slot);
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

// --- Spawner with Generous Invisible Tap Hitbox ---
const hitSphereGeo = new THREE.SphereGeometry(0.56, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  const laneIdx = Math.floor(Math.random() * LANES.length);
  const nextIdx = recipeDoneFlags.findIndex((d) => !d);
  const neededKey = nextIdx >= 0 ? currentRecipe[nextIdx] : 'topBun';

  const roll = Math.random();
  let type;
  if (roll < 0.54) {
    type = neededKey;
  } else if (roll < 0.67) {
    type = 'spatula';
  } else {
    const pool = ['patty', 'cheese', 'lettuce', 'tomato', 'onion'];
    type = pool[Math.floor(Math.random() * pool.length)];
  }

  if (type === 'spatula') {
    kitchen.chuteWarningMats[laneIdx].emissiveIntensity = 2.6;
    soundEngine.playWarning();
  }

  const mesh = createFoodMesh(type);
  mesh.position.set(LANES[laneIdx], 1.15, -3.35);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = 0.08;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
    mesh,
    hitMesh,
    laneIdx,
    speed: 2.3 + Math.min(1.05, gameState.day * 0.12),
    vy: 0
  };
  hitMesh.userData.itemRef = itemObj;
  activeFallingItems.push(itemObj);
}

// --- Launch Tapped Ingredient Directly Into the Burger ---
function pullItemDirectlyToBurger(item) {
  const idx = activeFallingItems.indexOf(item);
  if (idx !== -1) activeFallingItems.splice(idx, 1);

  soundEngine.playCatch();
  magnetAnimations.push({
    item,
    start: item.mesh.position.clone(),
    t: 0,
    duration: 0.22
  });
}

// --- Catch Evaluation ---
function handleCatch(item) {
  if (item.type === 'spatula') {
    soundEngine.playTrash();
    shiftStats.ingredientCogs -= currentBurgerCost;
    shiftStats.trashedCogs += currentBurgerCost;
    shiftStats.trashedBurgers += 1;
    shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.12);

    spawnFloatText(`TRASHED! -$${currentBurgerCost.toFixed(2)}`, 'bad');
    flingStackTo(new THREE.Vector3(1.62, 0.55, HAND_Z), true);
    resetHandWithBottomBun();
    recipeDoneFlags = currentRecipe.map(() => false);
    renderBlueprint();
    updateHud();
    return;
  }

  const ing = INGREDIENTS[item.type];
  currentBurgerCost += ing.cost;
  shiftStats.ingredientCogs += ing.cost;

  const placed = createFoodMesh(item.type);
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;

  const priceMultiplier = gameState.priceLevel >= 4 ? 1.5 : 1.0;
  const nextIdx = recipeDoneFlags.findIndex((d) => !d);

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

  if (nextIdx >= 0 && currentRecipe[nextIdx] === item.type) {
    recipeDoneFlags[nextIdx] = true;
    soundEngine.playCatch();
    shiftStats.liveRating = Math.min(5.0, shiftStats.liveRating + 0.02);
    spawnFloatText(`+${ing.name}`, 'good');
  } else {
    const laterIdx = currentRecipe.findIndex((k, idx) => k === item.type && !recipeDoneFlags[idx]);
    if (laterIdx >= 0) {
      recipeDoneFlags[laterIdx] = true;
      shiftStats.messyCount += 1;
      soundEngine.playCatch();
      shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.05 * priceMultiplier);
      spawnFloatText('MESSY STACK', 'gold');
    } else if (ing.polarizing) {
      shiftStats.onionPenalties += 1;
      soundEngine.playError();
      shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.25 * priceMultiplier);
      spawnFloatText('I HATE ONIONS!', 'bad');
    } else if (ing.generous) {
      shiftStats.generousCount += 1;
      soundEngine.playGenerous();
      shiftStats.liveRating = Math.min(5.0, shiftStats.liveRating + 0.14);
      spawnFloatText(`GENEROUS CHEF! (-$${ing.cost.toFixed(2)})`, 'gold');
    } else {
      soundEngine.playCatch();
      spawnFloatText(`EXTRA (-$${ing.cost.toFixed(2)})`, 'gold');
    }
  }

  renderBlueprint();
  updateHud();
}

function completeCurrentBurger() {
  const order = activeOrderList[currentOrderIndex];
  const trayOffsetZ = (currentBurgerIndex - 1) * 0.28;
  flingStackTo(new THREE.Vector3(-1.62, 0.11, HAND_Z + trayOffsetZ), false);

  currentBurgerIndex += 1;
  if (currentBurgerIndex >= order.length) {
    const tier = PRICE_TIERS.find((t) => t.level === gameState.priceLevel);
    const revenue = order.length * tier.price;
    shiftStats.grossSales += revenue;
    shiftStats.ordersServed += 1;
    spawnFloatText(`ORDER PAID +$${revenue}`, 'good');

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
    kitchen.brandSignMat.map = createBrandSignTexture(gameState.brandName);
    kitchen.brandSignMat.needsUpdate = true;
  }
  saveState(gameState);

  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];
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
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];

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

// --- Ultra-Smooth Sliding + Tap Any Ingredient to Fly to Burger ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

let pointerActive = false;
let downX = 0;
let downY = 0;
let downTime = 0;
let downHandStartX = 0;
let tappedCandidate = null;

function raycastFallingIngredient(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hitTargets = activeFallingItems.map((it) => it.hitMesh);
  const hits = raycaster.intersectObjects(hitTargets, false);
  if (hits.length > 0) {
    return hits[0].object.userData.itemRef || null;
  }
  return null;
}

window.addEventListener('pointerdown', (e) => {
  if (!isPlaying) return;
  if (e.target.closest('button')) return;
  soundEngine.init();

  pointerActive = true;
  downX = e.clientX;
  downY = e.clientY;
  downTime = performance.now();
  downHandStartX = targetHandX;

  // Check if finger touched a falling edible ingredient
  const hitItem = raycastFallingIngredient(e.clientX, e.clientY);
  tappedCandidate = hitItem && hitItem.type !== 'spatula' ? hitItem : null;
});

window.addEventListener('pointermove', (e) => {
  if (!isPlaying || !pointerActive) return;
  const dx = e.clientX - downX;
  const dy = e.clientY - downY;

  // Cancel tap if user is sliding their finger
  if (Math.hypot(dx, dy) > 14) {
    tappedCandidate = null;
  }

  // Smooth 1:1 responsive counter mapping
  const trackWidth = Math.max(240, window.innerWidth * 0.72);
  const normalizedDelta = (dx / trackWidth) * 1.72;
  targetHandX = Math.max(-0.86, Math.min(0.86, downHandStartX + normalizedDelta));
});

window.addEventListener('pointerup', (e) => {
  if (!isPlaying) {
    pointerActive = false;
    return;
  }

  const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
  const elapsed = performance.now() - downTime;

  // Quick tap on an ingredient launches it straight onto the burger
  if (pointerActive && dist <= 16 && elapsed < 320) {
    const hitItem = tappedCandidate || raycastFallingIngredient(e.clientX, e.clientY);
    if (hitItem && hitItem.type !== 'spatula' && activeFallingItems.includes(hitItem)) {
      pullItemDirectlyToBurger(hitItem);
    }
  }

  pointerActive = false;
  tappedCandidate = null;
});

window.addEventListener('pointercancel', () => {
  pointerActive = false;
  tappedCandidate = null;
});

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// Buttons
document.getElementById('btn-start-shift').onclick = startShift;
document.getElementById('btn-next-day').onclick = () => {
  if (gameState.bank < 0) {
    gameState.bank = 60.0;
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

  // Scroll conveyor belt albedo + bump textures together
  const beltStep = dt * (isPlaying ? 0.65 : 0.15);
  kitchen.beltTexture.offset.y -= beltStep;
  kitchen.beltBump.offset.y -= beltStep;

  // Animate sizzling grill steam puffs
  kitchen.steamParticles.forEach((puff) => {
    puff.position.y += puff.userData.speed * dt;
    if (puff.position.y > 1.65) {
      puff.position.y = 0.32;
    }
    puff.material.opacity = Math.max(0, 0.24 * (1 - (puff.position.y - 0.32) / 1.33));
  });

  // Decay chute red hazard lights
  kitchen.chuteWarningMats.forEach((m) => {
    if (m.emissiveIntensity > 0) m.emissiveIntensity = Math.max(0, m.emissiveIntensity - dt * 3.5);
  });

  // Animate Trash Bin hinged lid
  if (trashLidBounce > 0) {
    trashLidBounce = Math.max(0, trashLidBounce - dt * 2.2);
    kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.15;
  }

  // Animate Tapped Ingredients Flying Directly to Chef's Burger
  for (let i = magnetAnimations.length - 1; i >= 0; i--) {
    const mag = magnetAnimations[i];
    mag.t += dt / mag.duration;
    const p = Math.min(1, mag.t);
    const ease = 1 - Math.pow(1 - p, 2);

    const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, HAND_Z);
    mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
    mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.55;
    mag.item.mesh.rotation.y += dt * 10;

    if (p >= 1) {
      scene.remove(mag.item.mesh);
      magnetAnimations.splice(i, 1);
      handleCatch(mag.item);
    }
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
    if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-0.86, targetHandX - dt * 2.6);
    if (keys['arrowright'] || keys['d']) targetHandX = Math.min(0.86, targetHandX + dt * 2.6);

    // Critically damped ultra-snappy hand follow
    handX += (targetHandX - handX) * Math.min(1, dt * 24);
    chefHandGroup.position.x = handX;

    shiftTimer -= dt;
    if (shiftTimer <= 0) {
      endShift();
    } else {
      statTimer.textContent = `${Math.ceil(shiftTimer)}s`;
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = Math.max(0.72, 1.35 - gameState.day * 0.04);
    }

    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      if (pos.y > BELT_Y && pos.z < 2.55) {
        item.vy -= 14 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      pos.z += item.speed * dt;
      if (item.type === 'spatula') item.mesh.rotation.y += dt * 4;

      if (pos.z >= HAND_Z - 0.34 && pos.z <= HAND_Z + 0.24) {
        if (Math.abs(pos.x - handX) <= CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleCatch(item);
          continue;
        }
      }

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
