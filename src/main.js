import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DAILY_RENT,
  INGREDIENTS,
  SPOILED_KEYS,
  PRICE_TIERS,
  loadState,
  saveState,
  resetState,
  calculateShiftForecast,
  generateCustomerOrder,
  evaluateCompletedBurger,
  generateReviews
} from './economy.js';
import { soundEngine } from './audio.js';
import { createFoodMesh, buildKitchenEnvironment } from './models.js';
import { createBrandSignTexture } from './textures.js';

// --- Persistent Game State ---
let gameState = loadState();

// --- Shift Runtime Constants ---
const SHIFT_DURATION = 75;
const LANES = [-0.68, 0, 0.68];
const HAND_Z = 2.28;
const BELT_Y = 0.14;
const CATCH_RADIUS = 0.46;

let isPlaying = false;
let shiftTimer = SHIFT_DURATION;
let spawnTimer = 0.65;
let handX = 0;
let targetHandX = 0;

let activeOrderList = [];
let currentOrderIndex = 0;
let currentBurgerInOrder = 0;
let currentBurgerLayers = [];
let currentBurgerCost = 0;
let completedBurgersTotal = 0;

let shiftStats = {};
let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let completedTrayBurgers = [];
let trashLidBounce = 0;
let bubbleTimeout = null;

// --- DOM References ---
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const statBank = document.getElementById('stat-bank');
const statProfit = document.getElementById('stat-profit');
const statRating = document.getElementById('stat-rating');
const statTimer = document.getElementById('stat-timer');
const orderCountBadge = document.getElementById('order-count-badge');
const orderPriceTag = document.getElementById('order-price-tag');
const orderText = document.getElementById('order-text');
const orderCostTag = document.getElementById('order-cost-tag');
const customerBubble = document.getElementById('customer-bubble');
const doneCounterVal = document.getElementById('done-counter-val');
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

// --- Renderer + Warm Kitchen PBR Reflections ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1410);
scene.fog = new THREE.Fog(0x1a1410, 9.5, 18);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.72;

// Closer cinematic camera so ingredients & kitchen details look crisp and appetizing
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 30);
camera.position.set(0, 4.15, 5.75);
camera.lookAt(0, 0.35, -0.55);

// --- Warm Restaurant Kitchen Lighting ---
scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3b2c22, 0.9));

const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
keyLight.position.set(2.2, 6.2, 3.4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
scene.add(keyLight);

const warmGrillLight = new THREE.PointLight(0xffb454, 2.2, 8);
warmGrillLight.position.set(-1.6, 2.2, -1.6);
scene.add(warmGrillLight);

const hoodLed = new THREE.PointLight(0xffd28a, 2.4, 9);
hoodLed.position.set(0, 2.35, -2.9);
scene.add(hoodLed);

// --- Build Kitchen Environment ---
const kitchen = buildKitchenEnvironment(scene, LANES, HAND_Z, gameState.brandName);

// --- Chef Serving Plate, Grab Hitbox & Active Burger Stack ---
const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.16, HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.38, 0.08, 28),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.08 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

const gloveMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.46, 0.12, 0.56),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52 })
);
gloveMesh.position.set(0, -0.07, 0.25);
chefHandGroup.add(gloveMesh);

// Invisible touch hitbox on the hamburger itself (only dragging this slides the burger!)
const burgerGrabHitbox = new THREE.Mesh(
  new THREE.CylinderGeometry(0.68, 0.68, 1.35, 14),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
);
burgerGrabHitbox.position.y = 0.55;
chefHandGroup.add(burgerGrabHitbox);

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
  currentBurgerLayers = ['bottomBun'];
  currentBurgerCost = cost;
  shiftStats.ingredientCogs += cost;
  updateOrderCard();
  updateHud();
}

function getNextLeftTraySlot() {
  // Neatly arrange completed burgers in a 2-column × 6-row rack on the left serving pass
  const slotIdx = completedTrayBurgers.length % 12;
  const col = slotIdx % 2;
  const row = Math.floor(slotIdx / 2);
  const x = -1.52 - col * 0.44;
  const z = HAND_Z + 0.55 - row * 0.44;
  return new THREE.Vector3(x, 0.09, z);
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
    duration: isTrash ? 0.44 : 0.40,
    isTrash
  });

  if (isTrash) trashLidBounce = 1.0;
}

// --- Feedback UI Helpers ---
function spawnFloatText(text, style = 'good') {
  const el = document.createElement('div');
  el.className = `float-msg ${style}`;
  el.textContent = text;
  floatingLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function showCustomerBubble(quote, mood = 'good') {
  customerBubble.textContent = `"${quote}"`;
  customerBubble.className = mood;
  customerBubble.classList.remove('hidden');
  if (bubbleTimeout) clearTimeout(bubbleTimeout);
  bubbleTimeout = setTimeout(() => customerBubble.classList.add('hidden'), 2600);
}

function updateOrderCard() {
  const order = activeOrderList[currentOrderIndex];
  if (!order) return;

  const remaining = order.count - currentBurgerInOrder;
  orderCountBadge.textContent = `${remaining}× ${order.title}`;
  orderPriceTag.textContent = `Pays $${order.pricePerBurger}`;
  orderText.textContent = order.note;

  orderCostTag.textContent = `Cost $${currentBurgerCost.toFixed(2)}`;
  orderCostTag.classList.toggle('overbudget', currentBurgerCost > order.pricePerBurger);
}

function updateHud() {
  const liveProfit = shiftStats.grossSales - shiftStats.ingredientCogs - shiftStats.trashedCogs;
  statBank.textContent = `$${gameState.bank.toFixed(0)}`;
  statProfit.textContent = `${liveProfit >= 0 ? '+' : ''}$${liveProfit.toFixed(1)}`;
  statProfit.style.color = liveProfit >= 0 ? '#4ade80' : '#f87171';
  statRating.textContent = `${Math.max(1, Math.min(5, shiftStats.liveRating)).toFixed(1)}★`;
  statTimer.textContent = `${Math.ceil(shiftTimer)}s`;
  doneCounterVal.textContent = String(completedBurgersTotal);
}

// --- Smart Spawner (Proteins, Greens, Sauces, Top Buns & Spoiled Food) ---
const hitSphereGeo = new THREE.SphereGeometry(0.58, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  const order = activeOrderList[currentOrderIndex];
  if (!order) return;

  const laneIdx = Math.floor(Math.random() * LANES.length);
  const hasMainProtein = currentBurgerLayers.includes(order.proteinKey);
  const fillingCount = currentBurgerLayers.length - 1;

  const roll = Math.random();
  let type;

  if (!hasMainProtein && roll < 0.34) {
    type = order.proteinKey;
  } else if (hasMainProtein && fillingCount >= Math.max(1, order.minFillings - 1) && roll < 0.28) {
    type = 'topBun';
  } else if (order.wantKey && !currentBurgerLayers.includes(order.wantKey) && roll < 0.50) {
    type = order.wantKey;
  } else if (roll < 0.65) {
    // Spoiled / overcooked food hazard
    type = SPOILED_KEYS[Math.floor(Math.random() * SPOILED_KEYS.length)];
  } else {
    const fullPool = [
      'patty', 'chicken', 'sausage',
      'cheese', 'lettuce', 'arugula', 'pickles', 'tomato', 'onion',
      'mayo', 'ketchup', 'ranch', 'bbq',
      'topBun'
    ];
    type = fullPool[Math.floor(Math.random() * fullPool.length)];
  }

  const mesh = createFoodMesh(type);
  mesh.position.set(LANES[laneIdx], 1.12, -3.28);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = 0.08;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
    mesh,
    hitMesh,
    laneIdx,
    speed: 2.15 + Math.min(0.95, gameState.day * 0.1),
    vy: 0
  };
  hitMesh.userData.itemRef = itemObj;
  activeFallingItems.push(itemObj);
}

// --- Tap-to-Burger Flight ---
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

// --- Handle Ingredient Landing on Burger ---
function handleCatch(item) {
  const ing = INGREDIENTS[item.type];

  // Spoiled / Burnt Food -> Ruins entire burger & flings to Trash Bin
  if (ing.category === 'spoiled') {
    soundEngine.playTrash();
    shiftStats.ingredientCogs -= currentBurgerCost;
    shiftStats.trashedCogs += currentBurgerCost;
    shiftStats.trashedBurgers += 1;
    shiftStats.liveRating = Math.max(1.0, shiftStats.liveRating - 0.14);

    spawnFloatText(`${ing.name.toUpperCase()}! TRASHED -$${currentBurgerCost.toFixed(2)}`, 'bad');
    showCustomerBubble(`Yuck! ${ing.name} ruined the burger!`, 'bad');
    flingStackTo(new THREE.Vector3(1.66, 0.55, HAND_Z), true);
    resetHandWithBottomBun();
    return;
  }

  // Add real ingredient COGS
  currentBurgerCost += ing.cost;
  shiftStats.ingredientCogs += ing.cost;
  currentBurgerLayers.push(item.type);

  const placed = createFoodMesh(item.type);
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;

  // Catching Top Bun completes the burger
  if (item.type === 'topBun') {
    completeCurrentBurger();
    return;
  }

  // Immediate subtle warning if player adds the exact item the customer said NO to
  const order = activeOrderList[currentOrderIndex];
  if (order && order.avoidKey === item.type) {
    soundEngine.playError();
    spawnFloatText(`UNWANTED ${ing.name.toUpperCase()}!`, 'bad');
  } else {
    soundEngine.playCatch();
    spawnFloatText(`+${ing.name} (-$${ing.cost.toFixed(2)})`, 'good');
  }

  updateOrderCard();
  updateHud();
}

function completeCurrentBurger() {
  const order = activeOrderList[currentOrderIndex];
  const result = evaluateCompletedBurger(order, currentBurgerLayers, currentBurgerCost, gameState.priceLevel);

  // Move finished burger onto the left serving tray where it STAYS visible!
  const leftSlot = getNextLeftTraySlot();
  flingStackTo(leftSlot, false);
  completedBurgersTotal += 1;

  // Financial & Satisfaction updates
  shiftStats.grossSales += order.pricePerBurger;
  shiftStats.liveRating = Math.max(1.0, Math.min(5.0, shiftStats.liveRating + result.ratingDelta));

  if (result.issueTag === 'missingProtein') shiftStats.missingProteinCount += 1;
  if (result.issueTag === 'undesired') shiftStats.undesiredCount += 1;
  if (result.issueTag === 'tooEmpty') shiftStats.tooEmptyCount += 1;
  if (result.profit < 0) shiftStats.lossBurgers += 1;

  if (result.mood === 'bad') {
    soundEngine.playError();
  } else if (result.generous) {
    soundEngine.playGenerous();
  } else {
    soundEngine.playDing();
  }

  showCustomerBubble(result.customerQuote, result.mood);

  if (result.profit < 0) {
    spawnFloatText(`NO PROFIT! -$${Math.abs(result.profit).toFixed(2)}`, 'bad');
  } else {
    spawnFloatText(`+$${result.profit.toFixed(2)} PROFIT`, result.mood === 'bad' ? 'gold' : 'good');
  }

  currentBurgerInOrder += 1;
  if (currentBurgerInOrder >= order.count) {
    currentOrderIndex += 1;
    currentBurgerInOrder = 0;
    if (currentOrderIndex >= activeOrderList.length) {
      updateHud();
      setTimeout(() => endShift(), 650);
      return;
    }
  }

  resetHandWithBottomBun();
}

// --- Shift Modals & Lifecycle ---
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
    Forecast: <strong>${fc.customerCount} customers</strong> (up to ${fc.maxBurgersPerOrder} burgers/order).<br/>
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

  // Clear previous shift meshes
  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];
  completedTrayBurgers.forEach((m) => scene.remove(m));
  completedTrayBurgers = [];

  const forecast = calculateShiftForecast(gameState.rating, gameState.priceLevel);
  activeOrderList = [];
  for (let i = 0; i < forecast.customerCount; i++) {
    activeOrderList.push(generateCustomerOrder(gameState.priceLevel, forecast.maxBurgersPerOrder));
  }

  currentOrderIndex = 0;
  currentBurgerInOrder = 0;
  completedBurgersTotal = 0;
  shiftTimer = SHIFT_DURATION;
  spawnTimer = 0.55;
  handX = 0;
  targetHandX = 0;

  shiftStats = {
    grossSales: 0,
    ingredientCogs: 0,
    trashedCogs: 0,
    trashedBurgers: 0,
    missingProteinCount: 0,
    undesiredCount: 0,
    tooEmptyCount: 0,
    lossBurgers: 0,
    liveRating: gameState.rating
  };

  customerBubble.classList.add('hidden');
  modalPreshift.classList.add('hidden');
  hudEl.classList.remove('hidden');

  resetHandWithBottomBun();
  isPlaying = true;
}

function endShift() {
  if (!isPlaying && modalPnl && !modalPnl.classList.contains('hidden')) return;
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

  pnlDayTitle.textContent = `DAY ${completedDay} • ${completedBurgersTotal} BURGERS MADE`;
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
    reviews.unshift('BANKRUPTCY WARNING: Bank went negative! Watch ingredient costs vs menu price.');
  }
  pnlReviews.innerHTML = reviews.map((r) => `<li>${r}</li>`).join('');

  modalPnl.classList.remove('hidden');
}

// --- Controls: Grab Burger Directly to Slide OR Tap Ingredient to Add ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const counterDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16);
const dragIntersectPoint = new THREE.Vector3();

let isDraggingBurger = false;
let dragGrabOffsetX = 0;

function setRayFromClient(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
}

window.addEventListener('pointerdown', (e) => {
  if (!isPlaying) return;
  if (e.target.closest('button')) return;
  soundEngine.init();

  setRayFromClient(e.clientX, e.clientY);

  // 1. Check if player touched their hamburger/plate directly -> engage smooth sliding
  const burgerHits = raycaster.intersectObject(burgerGrabHitbox, false);
  if (burgerHits.length > 0) {
    isDraggingBurger = true;
    if (raycaster.ray.intersectPlane(counterDragPlane, dragIntersectPoint)) {
      dragGrabOffsetX = targetHandX - dragIntersectPoint.x;
    } else {
      dragGrabOffsetX = 0;
    }
    return;
  }

  // 2. Otherwise check if player touched a falling ingredient -> fly it directly onto burger
  const itemTargets = activeFallingItems.map((it) => it.hitMesh);
  const itemHits = raycaster.intersectObjects(itemTargets, false);
  if (itemHits.length > 0) {
    const hitItem = itemHits[0].object.userData.itemRef;
    if (hitItem && activeFallingItems.includes(hitItem)) {
      pullItemDirectlyToBurger(hitItem);
    }
  }
  // 3. Touching empty background does NOT slide the hamburger
});

window.addEventListener('pointermove', (e) => {
  if (!isPlaying || !isDraggingBurger) return;
  setRayFromClient(e.clientX, e.clientY);
  if (raycaster.ray.intersectPlane(counterDragPlane, dragIntersectPoint)) {
    targetHandX = Math.max(-0.84, Math.min(0.84, dragIntersectPoint.x + dragGrabOffsetX));
  }
});

window.addEventListener('pointerup', () => { isDraggingBurger = false; });
window.addEventListener('pointercancel', () => { isDraggingBurger = false; });

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// UI Buttons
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

// --- Main 60 FPS Render Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const beltStep = dt * (isPlaying ? 0.62 : 0.14);
  kitchen.beltTexture.offset.y -= beltStep;
  kitchen.beltBump.offset.y -= beltStep;

  // Grill steam animation
  kitchen.steamParticles.forEach((puff) => {
    puff.position.y += puff.userData.speed * dt;
    if (puff.position.y > 1.65) puff.position.y = 0.32;
    puff.material.opacity = Math.max(0, 0.22 * (1 - (puff.position.y - 0.32) / 1.33));
  });

  // Trash lid bounce
  if (trashLidBounce > 0) {
    trashLidBounce = Math.max(0, trashLidBounce - dt * 2.2);
    kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.15;
  }

  // Tapped ingredient flight animations
  for (let i = magnetAnimations.length - 1; i >= 0; i--) {
    const mag = magnetAnimations[i];
    mag.t += dt / mag.duration;
    const p = Math.min(1, mag.t);
    const ease = 1 - Math.pow(1 - p, 2);

    const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, HAND_Z);
    mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
    mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.55;
    mag.item.mesh.rotation.y += dt * 9;

    if (p >= 1) {
      scene.remove(mag.item.mesh);
      magnetAnimations.splice(i, 1);
      handleCatch(mag.item);
    }
  }

  // Completed Tray & Trash animations
  for (let i = flyingAnimations.length - 1; i >= 0; i--) {
    const anim = flyingAnimations[i];
    anim.t += dt / anim.duration;
    const p = Math.min(1, anim.t);
    anim.mesh.position.lerpVectors(anim.start, anim.end, p);
    anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.2 : 0.5);
    if (anim.isTrash) {
      anim.mesh.rotation.z += dt * 7;
    } else {
      // Scale neatly to fit on the left serving rack and STAY visible
      const s = 1 - 0.32 * p;
      anim.mesh.scale.set(s, s, s);
    }

    if (p >= 1) {
      if (anim.isTrash) {
        scene.remove(anim.mesh);
      } else {
        // Keep up to 12 visible burgers on the left rack; replace oldest slot if >12
        if (completedTrayBurgers.length >= 12) {
          const oldest = completedTrayBurgers.shift();
          scene.remove(oldest);
        }
        completedTrayBurgers.push(anim.mesh);
      }
      flyingAnimations.splice(i, 1);
    }
  }

  if (isPlaying) {
    if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-0.84, targetHandX - dt * 2.5);
    if (keys['arrowright'] || keys['d']) targetHandX = Math.min(0.84, targetHandX + dt * 2.5);

    handX += (targetHandX - handX) * Math.min(1, dt * 22);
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
      spawnTimer = Math.max(0.68, 1.22 - gameState.day * 0.04);
    }

    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      if (pos.y > BELT_Y && pos.z < 2.55) {
        item.vy -= 14 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      pos.z += item.speed * dt;

      // Animate smoke/stink puffs on spoiled items
      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 0.62) puff.position.y = 0.14;
        });
      }

      // Catch only if item reaches the burger's actual position
      if (pos.z >= HAND_Z - 0.34 && pos.z <= HAND_Z + 0.22) {
        if (Math.abs(pos.x - handX) <= CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleCatch(item);
          continue;
        }
      }

      // Otherwise it drops harmlessly off the end of the conveyor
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
