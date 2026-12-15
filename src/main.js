import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  TOTAL_LEVELS,
  BURGERS_PER_LEVEL,
  LEVELS,
  getLevelConfig,
  loadProgress,
  isLevelUnlocked,
  markLevelCompleted,
  resetProgress,
  loadSettings,
  saveSettings
} from './levels.js';
import {
  INGREDIENTS,
  EDIBLE_POOL,
  SPOILED_KEYS,
  generateLevelOrders,
  getOrderProgress,
  evaluateIngredientAction
} from './economy.js';
import { soundEngine } from './audio.js';
import { preloadCustomModels } from './modelLoader.js';
import { createFoodMesh, buildKitchenEnvironment } from './models.js';

// --- 4-Lane Wide, 2x Longer Conveyor Layout Constants ---
const LANES = [-1.32, -0.44, 0.44, 1.32];
const SPAWN_Z = -7.25;
const BELT_END_Z = 3.12;
const BELT_Y = 0.14;
const SELECT_HAND_Z = 3.92;
const SLIDE_HAND_Z = 3.36;
const SLIDE_CLAMP_X = 1.38;
const SLIDE_CATCH_RADIUS = 0.54;

// --- Persistent Progress & Settings ---
let progress = loadProgress();
let settings = loadSettings();
soundEngine.applySettings(settings);

// --- Runtime State ---
// 'menu' | 'playing' | 'paused' | 'failing' | 'winning' | 'result'
let phase = 'menu';
let settingsReturnTarget = 'menu'; // 'menu' | 'pause'
let currentLevelConfig = getLevelConfig(progress.unlockedLevel);
let levelOrders = [];
let currentBurgerIndex = 0;
let completedBurgersInLevel = 0;
let currentBurgerLayers = [];
let levelTimer = 180;
let spawnTimer = 0.4;
let lastSpawnLane = -1;

let handX = 0;
let targetHandX = 0;
let currentHandZ = SELECT_HAND_Z;

let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let platedBurgerMeshes = [];
let trashLidBounce = 0;
let bubbleTimeout = null;
let toastTimeout = null;
let endScreenTimeout = null;

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const hudLevelEl = document.getElementById('hud-level');
const hudHeartEl = document.getElementById('hud-heart');
const hudDoneEl = document.getElementById('hud-done');
const btnPause = document.getElementById('btn-pause');
const btnMute = document.getElementById('btn-mute');

const customerBubble = document.getElementById('customer-bubble');
const orderCardEl = document.getElementById('order-card');
const burgerDots = [
  document.getElementById('dot-0'),
  document.getElementById('dot-1'),
  document.getElementById('dot-2')
];
const orderTitleEl = document.getElementById('order-title');
const orderTimerEl = document.getElementById('order-timer');
const orderTagsEl = document.getElementById('order-tags');
const controlHintEl = document.getElementById('control-hint');
const floatingLayer = document.getElementById('floating-layer');
const toastBanner = document.getElementById('toast-banner');

// Modals
const modalMenu = document.getElementById('modal-menu');
const menuProgressText = document.getElementById('menu-progress-text');
const btnContinueLevel = document.getElementById('btn-continue-level');
const btnMenuSettings = document.getElementById('btn-menu-settings');
const levelGridEl = document.getElementById('level-grid');

const modalPause = document.getElementById('modal-pause');
const pauseLevelBadge = document.getElementById('pause-level-badge');
const btnResume = document.getElementById('btn-resume');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseSettings = document.getElementById('btn-pause-settings');
const btnPauseMenu = document.getElementById('btn-pause-menu');

const modalSettings = document.getElementById('modal-settings');
const sliderMusic = document.getElementById('slider-music');
const valMusic = document.getElementById('val-music');
const sliderSfx = document.getElementById('slider-sfx');
const valSfx = document.getElementById('val-sfx');
const btnCtrlSelect = document.getElementById('btn-ctrl-select');
const btnCtrlSlide = document.getElementById('btn-ctrl-slide');
const controlDescEl = document.getElementById('control-desc');
const btnRemoveAds = document.getElementById('btn-remove-ads');
const adsStatusNote = document.getElementById('ads-status-note');
const btnResetProgress = document.getElementById('btn-reset-progress');
const btnCloseSettings = document.getElementById('btn-close-settings');

const modalResult = document.getElementById('modal-result');
const resultBadge = document.getElementById('result-badge');
const resultIcon = document.getElementById('result-icon');
const resultTitle = document.getElementById('result-title');
const resultReason = document.getElementById('result-reason');
const resBurgers = document.getElementById('res-burgers');
const resTime = document.getElementById('res-time');
const resSpeed = document.getElementById('res-speed');
const btnResultPrimary = document.getElementById('btn-result-primary');
const btnResultSecondary = document.getElementById('btn-result-secondary');

// --- Renderer + Warm Bistro PBR Environment ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe5c889);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.50;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 50);

/**
 * Analytical portrait framing for the 4-lane, 2x longer kitchen:
 * - Keeps Left 3-Plate Serving Pass (x = -2.38), 4-Lane Conveyor, and Right Red Trash Can (x = +2.36) on-screen
 * - Anchors the front prep board (z = 3.92) right above the bottom Order Dock with zero wasted space
 */
function updateCameraForAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = 56;

  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const frontNdcY = 0.64;
  const alphaBelow = Math.atan(frontNdcY * tanHalfV);
  const pitchFront = THREE.MathUtils.degToRad(46);
  const camPitch = pitchFront - alphaBelow;

  const desiredHalfWidth = 2.78;
  const effectiveAspect = Math.min(aspect, 0.72);
  const zCam = desiredHalfWidth / (tanHalfV * effectiveAspect);
  const distFront = zCam / Math.cos(alphaBelow);

  const camY = 0.20 + distFront * Math.sin(pitchFront);
  const camZ = SELECT_HAND_Z + distFront * Math.cos(pitchFront);

  camera.position.set(0, camY, camZ);
  camera.lookAt(
    0,
    camY - 14 * Math.sin(camPitch),
    camZ - 14 * Math.cos(camPitch)
  );
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
updateCameraForAspect();

// --- Cozy Warm-Yellow Commercial Kitchen Lighting ---
scene.add(new THREE.HemisphereLight(0xffe9b8, 0x6b4b32, 0.74));

const sunLight = new THREE.DirectionalLight(0xffe7b8, 1.18);
sunLight.position.set(-3.2, 9.5, 4.8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 28;
sunLight.shadow.camera.left = -5.5;
sunLight.shadow.camera.right = 5.5;
sunLight.shadow.camera.top = 9.5;
sunLight.shadow.camera.bottom = -9.5;
scene.add(sunLight);

const warmBackLamp = new THREE.PointLight(0xffbe5c, 1.4, 14);
warmBackLamp.position.set(0, 4.2, -4.6);
scene.add(warmBackLamp);

const warmFrontLamp = new THREE.PointLight(0xffc970, 1.1, 12);
warmFrontLamp.position.set(0, 4.0, 0.2);
scene.add(warmFrontLamp);

// --- Kitchen & Chef Burger Plate ---
let kitchen = null;

const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.14, SELECT_HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.39, 0.08, 30),
  new THREE.MeshPhysicalMaterial({ color: 0xfefce8, roughness: 0.14, clearcoat: 0.85 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.04;
chefHandGroup.add(activeStackGroup);

// --- Helper UI Functions ---
function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function showToast(msg) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastBanner.classList.add('hidden'), 2400);
}

function spawnFloatText(text, style = 'good') {
  const el = document.createElement('div');
  el.className = `float-msg ${style}`;
  el.textContent = text;
  floatingLayer.appendChild(el);
  setTimeout(() => el.remove(), 820);
}

function showCustomerBubble(quote, mood = 'good') {
  customerBubble.textContent = `"${quote}"`;
  customerBubble.className = mood;
  customerBubble.classList.remove('hidden');
  if (bubbleTimeout) clearTimeout(bubbleTimeout);
  bubbleTimeout = setTimeout(() => customerBubble.classList.add('hidden'), 2200);
}

function updateControlModeVisuals() {
  const isSlide = settings.controlMode === 'slide';
  controlHintEl.textContent = isSlide
    ? 'DRAG LEFT / RIGHT TO SLIDE BURGER UNDER 4 LANES'
    : 'TAP ANY ROLLING INGREDIENT TO ADD TO BURGER';

  if (!isSlide) {
    targetHandX = 0;
  }
  if (kitchen && kitchen.prepBoardMesh) {
    kitchen.prepBoardMesh.visible = !isSlide;
  }
}

// --- Burger Stack & Animation Helpers ---
function resetHandWithBottomBun() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.04;
  chefHandGroup.add(activeStackGroup);

  const bun = createFoodMesh('bottomBun');
  bun.position.y = activeStackHeight;
  activeStackGroup.add(bun);
  activeStackHeight += bun.userData.layerHeight;

  currentBurgerLayers = ['bottomBun'];
  renderOrderCard(true);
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
    duration: isTrash ? 0.50 : 0.42,
    isTrash
  });

  if (isTrash) trashLidBounce = 1.0;
}

function clearLevelEntities() {
  if (endScreenTimeout) {
    clearTimeout(endScreenTimeout);
    endScreenTimeout = null;
  }
  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];
  flyingAnimations.forEach((a) => scene.remove(a.mesh));
  flyingAnimations = [];
  platedBurgerMeshes.forEach((m) => scene.remove(m));
  platedBurgerMeshes = [];
}

// --- Front Order Card Rendering (Live Check-Off) ---
function renderOrderCard(animateSwap = false) {
  const order = levelOrders[currentBurgerIndex];
  if (!order) return;

  hudLevelEl.textContent = `LVL ${currentLevelConfig.level}`;
  hudDoneEl.textContent = `${completedBurgersInLevel}/${BURGERS_PER_LEVEL}`;

  burgerDots.forEach((dot, idx) => {
    if (!dot) return;
    dot.className = 'b-dot';
    if (idx < completedBurgersInLevel) dot.classList.add('done');
    else if (idx === currentBurgerIndex) dot.classList.add('active');
  });

  orderTitleEl.textContent = order.title;

  const prog = getOrderProgress(order, currentBurgerLayers);
  orderTagsEl.innerHTML = '';

  // 1. Required tags (flip green with ✓ as soon as satisfied)
  prog.requirements.forEach((req) => {
    const tag = document.createElement('span');
    tag.className = `order-tag req${req.done ? ' done' : ''}`;
    if (req.done) {
      tag.textContent = req.target > 1 ? `✓ ${req.label} ${req.target}/${req.target}` : `✓ ${req.label}`;
    } else {
      tag.textContent = req.target > 1 ? `${req.label} ${req.current}/${req.target}` : req.label;
    }
    orderTagsEl.appendChild(tag);
  });

  // 2. Minimum fillings hint tag (when order wants general extra toppings)
  if (prog.showFillingsTag) {
    const tag = document.createElement('span');
    tag.className = `order-tag req${prog.minFillingsMet ? ' done' : ''}`;
    tag.textContent = prog.minFillingsMet
      ? `✓ Fillings ${prog.minFillings}/${prog.minFillings}`
      : `Fillings ${prog.fillingsCount}/${prog.minFillings}`;
    orderTagsEl.appendChild(tag);
  }

  // 3. Forbidden tags (always bold red instant-fail warnings)
  prog.forbidden.forEach((forb) => {
    const tag = document.createElement('span');
    tag.className = 'order-tag forb';
    tag.textContent = `✕ No ${forb.label}`;
    orderTagsEl.appendChild(tag);
  });

  // 4. Pulsing "+ TOP BUN" badge once every requirement is green!
  if (prog.allRequirementsMet) {
    const bunTag = document.createElement('span');
    bunTag.className = 'order-tag ready-bun';
    bunTag.textContent = '+ TOP BUN!';
    orderTagsEl.appendChild(bunTag);
  }

  if (animateSwap) {
    orderCardEl.classList.remove('swap-pop');
    void orderCardEl.offsetWidth;
    orderCardEl.classList.add('swap-pop');
  }
}

function updateTimerUI() {
  orderTimerEl.textContent = formatClock(levelTimer);
  orderTimerEl.classList.remove('warn', 'urgent');
  if (levelTimer <= 10) {
    orderTimerEl.classList.add('urgent');
    soundEngine.setUrgent(true);
  } else if (levelTimer <= 20) {
    orderTimerEl.classList.add('warn');
    soundEngine.setUrgent(false);
  } else {
    soundEngine.setUrgent(false);
  }
}

// --- 4-Lane Fully Mixed Smart Spawner ---
const hitSphereGeo = new THREE.SphereGeometry(0.60, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  const order = levelOrders[currentBurgerIndex];
  if (!order) return;

  // Pick a random lane avoiding repeating the exact same lane twice in a row
  let laneIdx = Math.floor(Math.random() * LANES.length);
  if (laneIdx === lastSpawnLane) {
    laneIdx = (laneIdx + 1 + Math.floor(Math.random() * (LANES.length - 1))) % LANES.length;
  }
  lastSpawnLane = laneIdx;

  const prog = getOrderProgress(order, currentBurgerLayers);
  const roll = Math.random();
  let type;

  if (roll < currentLevelConfig.spoiledChance) {
    // 6 distinct spoiled/burnt hazards
    type = SPOILED_KEYS[Math.floor(Math.random() * SPOILED_KEYS.length)];
  } else if (prog.allRequirementsMet && roll < currentLevelConfig.spoiledChance + 0.32) {
    // Generous Top Bun spawn once burger is ready to finish
    type = 'topBun';
  } else if (prog.neededKeys.length > 0 && roll < currentLevelConfig.spoiledChance + 0.42) {
    // Fair guarantee that required proteins/toppings keep flowing across the 4 mixed lanes
    type = prog.neededKeys[Math.floor(Math.random() * prog.neededKeys.length)];
  } else {
    type = EDIBLE_POOL[Math.floor(Math.random() * EDIBLE_POOL.length)];
  }

  const mesh = createFoodMesh(type);
  mesh.position.set(LANES[laneIdx], 1.42, SPAWN_Z);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = 0.10;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
    mesh,
    hitMesh,
    laneIdx,
    speed: currentLevelConfig.beltSpeed,
    vy: 0
  };
  hitMesh.userData.itemRef = itemObj;
  activeFallingItems.push(itemObj);
}

// --- Tap-to-Select Flight Animation ---
function pullItemDirectlyToBurger(item) {
  const idx = activeFallingItems.indexOf(item);
  if (idx !== -1) activeFallingItems.splice(idx, 1);

  magnetAnimations.push({
    item,
    start: item.mesh.position.clone(),
    t: 0,
    duration: 0.22
  });
}

// --- 1-Heart Catch & Level Fail/Win Logic ---
function triggerLevelFail(reason, isTimeout = false) {
  if (phase !== 'playing') return;
  phase = 'failing';
  soundEngine.setUrgent(false);

  hudHeartEl.textContent = '💔';
  hudHeartEl.classList.add('broken');

  // Clear in-flight magnet items
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];

  if (isTimeout) {
    soundEngine.playTimeOutFail();
  } else {
    soundEngine.playTrashFail();
  }

  spawnFloatText(isTimeout ? 'TIME UP!' : 'TRASHED!', 'bad');
  showCustomerBubble(reason, 'bad');

  // Immediately fling the failed burger into the right red trash can with lid animation!
  if (kitchen) {
    flingStackTo(kitchen.trashTargetPos, true);
    // Replace activeStackGroup with an empty group so nothing stays on plate
    activeStackGroup = new THREE.Group();
    chefHandGroup.add(activeStackGroup);
  }

  endScreenTimeout = setTimeout(() => {
    openResultModal(false, reason);
  }, 780);
}

function handleIngredientLanded(item) {
  if (phase !== 'playing') return;

  const order = levelOrders[currentBurgerIndex];
  const evalRes = evaluateIngredientAction(order, currentBurgerLayers, item.type);

  // Attach visual mesh first so even a failed burger flies into trash with the offending item visible
  const placed = createFoodMesh(item.type);
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;

  if (
    evalRes.status === 'spoiled_fail' ||
    evalRes.status === 'forbidden_fail' ||
    evalRes.status === 'top_bun_fail'
  ) {
    triggerLevelFail(evalRes.reason, false);
    return;
  }

  currentBurgerLayers.push(item.type);

  // Burger Completed Successfully!
  if (evalRes.status === 'top_bun_win') {
    const plateTarget = kitchen && kitchen.plateSlots[completedBurgersInLevel]
      ? kitchen.plateSlots[completedBurgersInLevel]
      : new THREE.Vector3(-2.38, 0.12, 3.10);

    flingStackTo(plateTarget, false);
    completedBurgersInLevel += 1;
    hudDoneEl.textContent = `${completedBurgersInLevel}/${BURGERS_PER_LEVEL}`;

    // Update progress dot immediately
    if (burgerDots[currentBurgerIndex]) {
      burgerDots[currentBurgerIndex].className = 'b-dot done';
    }

    showCustomerBubble(evalRes.quote, 'good');

    if (completedBurgersInLevel >= BURGERS_PER_LEVEL) {
      // All 3 burgers done -> Level Cleared!
      phase = 'winning';
      soundEngine.setUrgent(false);
      soundEngine.playLevelWin();
      spawnFloatText('LEVEL CLEARED! 🎉', 'gold');

      // Keep plate empty until modal opens
      activeStackGroup = new THREE.Group();
      chefHandGroup.add(activeStackGroup);

      progress = markLevelCompleted(currentLevelConfig.level, levelTimer);
      endScreenTimeout = setTimeout(() => {
        openResultModal(true, `All ${BURGERS_PER_LEVEL} burgers served with ${formatClock(levelTimer)} left!`);
      }, 720);
      return;
    }

    // Move to next burger (2/3 or 3/3)
    soundEngine.playBurgerComplete();
    spawnFloatText(`BURGER ${completedBurgersInLevel}/${BURGERS_PER_LEVEL} DONE!`, 'gold');
    currentBurgerIndex += 1;
    resetHandWithBottomBun();
    return;
  }

  // Required ingredient hit (e.g., first Chicken on a Chicken Burger!)
  if (evalRes.status === 'requirement_hit') {
    soundEngine.playRequirementHit(Math.max(0, evalRes.completedReqCount - 1));
    spawnFloatText(evalRes.label, 'gold');
  } else {
    soundEngine.playCatch();
    spawnFloatText(evalRes.label, 'good');
  }

  // Extra sparkle cue the moment all requirements + fillings are met
  if (evalRes.becameReady) {
    setTimeout(() => {
      if (phase === 'playing') soundEngine.playTopBunReady();
    }, 170);
  }

  renderOrderCard(false);
}

// --- Screen & Modal Navigation ---
function hideAllModals() {
  modalMenu.classList.add('hidden');
  modalPause.classList.add('hidden');
  modalSettings.classList.add('hidden');
  modalResult.classList.add('hidden');
}

function openMainMenu() {
  phase = 'menu';
  clearLevelEntities();
  hideAllModals();
  hudEl.classList.add('hidden');
  customerBubble.classList.add('hidden');

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setMusicMode('menu');

  progress = loadProgress();
  renderLevelSelectGrid();
  modalMenu.classList.remove('hidden');

  // Show a neat demo bottom bun in the background kitchen
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.04;
  const bun = createFoodMesh('bottomBun');
  bun.position.y = activeStackHeight;
  activeStackGroup.add(bun);
  chefHandGroup.add(activeStackGroup);
  handX = 0;
  targetHandX = 0;
}

function renderLevelSelectGrid() {
  const unlocked = progress.unlockedLevel;
  const clearedCount = Object.keys(progress.bestTimes).length;
  menuProgressText.textContent = `Unlocked: Level ${unlocked} / ${TOTAL_LEVELS} • Cleared: ${clearedCount}/${TOTAL_LEVELS}`;
  btnContinueLevel.textContent = `🍔 PLAY LEVEL ${unlocked}`;
  btnContinueLevel.onclick = () => {
    soundEngine.init();
    soundEngine.playUiClick();
    startLevel(unlocked);
  };

  levelGridEl.innerHTML = '';
  LEVELS.forEach((cfg) => {
    const isUnlocked = isLevelUnlocked(cfg.level, progress);
    const isDone = progress.bestTimes[cfg.level] !== undefined;
    const isCurrent = cfg.level === unlocked;

    const btn = document.createElement('button');
    btn.className = 'level-tile';
    if (!isUnlocked) btn.classList.add('locked');
    else if (isDone) btn.classList.add('completed');
    if (isCurrent) btn.classList.add('current');
    btn.disabled = !isUnlocked;

    const speedPct = Math.round((cfg.speedMultiplier - 1) * 100);
    btn.innerHTML = `
      <span class="lvl-num">${isUnlocked ? cfg.level : '🔒'}</span>
      <span class="lvl-sub">${!isUnlocked ? `LVL ${cfg.level}` : isDone ? '✓ DONE' : `+${speedPct}%`}</span>
    `;

    if (isUnlocked) {
      btn.onclick = () => {
        soundEngine.init();
        soundEngine.playUiClick();
        startLevel(cfg.level);
      };
    }

    levelGridEl.appendChild(btn);
  });
}

function startLevel(levelNumber) {
  clearLevelEntities();
  hideAllModals();

  currentLevelConfig = getLevelConfig(levelNumber);
  levelOrders = generateLevelOrders(currentLevelConfig);
  currentBurgerIndex = 0;
  completedBurgersInLevel = 0;
  levelTimer = currentLevelConfig.timeLimit;
  spawnTimer = 0.35;
  lastSpawnLane = -1;

  handX = 0;
  targetHandX = 0;
  currentHandZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
  chefHandGroup.position.set(0, 0.14, currentHandZ);

  hudHeartEl.textContent = '❤️';
  hudHeartEl.classList.remove('broken');
  customerBubble.classList.add('hidden');
  hudEl.classList.remove('hidden');

  updateControlModeVisuals();
  resetHandWithBottomBun();
  updateTimerUI();

  phase = 'playing';
  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setMusicMode('game');
}

function openPauseMenu() {
  if (phase !== 'playing') return;
  soundEngine.playUiClick();
  phase = 'paused';
  soundEngine.setPaused(true);

  pauseLevelBadge.textContent = `LEVEL ${currentLevelConfig.level} • ${currentLevelConfig.chapter}`;
  modalPause.classList.remove('hidden');
}

function resumeFromPause() {
  if (phase !== 'paused') return;
  soundEngine.playUiClick();
  modalPause.classList.add('hidden');
  soundEngine.setPaused(false);
  clock.getDelta(); // Flush paused delta so conveyor doesn't jump
  phase = 'playing';
}

function openSettingsModal(returnTo) {
  soundEngine.init();
  soundEngine.playUiClick();
  settingsReturnTarget = returnTo;
  syncSettingsUI();
  modalSettings.classList.remove('hidden');
}

function closeSettingsModal() {
  soundEngine.playUiClick();
  modalSettings.classList.add('hidden');
  if (settingsReturnTarget === 'pause') {
    modalPause.classList.remove('hidden');
  } else {
    modalMenu.classList.remove('hidden');
  }
}

function syncSettingsUI() {
  const mPct = Math.round(settings.musicVolume * 100);
  const sPct = Math.round(settings.sfxVolume * 100);
  sliderMusic.value = String(mPct);
  valMusic.textContent = `${mPct}%`;
  sliderSfx.value = String(sPct);
  valSfx.textContent = `${sPct}%`;

  const isSelect = settings.controlMode === 'select';
  btnCtrlSelect.classList.toggle('active', isSelect);
  btnCtrlSlide.classList.toggle('active', !isSelect);
  controlDescEl.textContent = isSelect
    ? 'Tap any rolling ingredient on the 4 lanes to fly it straight onto your burger.'
    : 'Drag your finger left/right to slide the burger plate across all 4 conveyor lanes.';

  if (settings.adsRemoved) {
    btnRemoveAds.textContent = '✓ AD-FREE ACTIVE';
    btnRemoveAds.classList.add('owned');
    adsStatusNote.textContent = 'Thank you! Ads are disabled for this build.';
  } else {
    btnRemoveAds.textContent = '⭐ REMOVE ADS';
    btnRemoveAds.classList.remove('owned');
    adsStatusNote.textContent = 'Connects to Google Play Billing when published to Play Store.';
  }
}

function openResultModal(won, reasonText) {
  phase = 'result';
  hudEl.classList.add('hidden');
  modalPause.classList.add('hidden');

  const speedPct = Math.round((currentLevelConfig.speedMultiplier - 1) * 100);
  resBurgers.textContent = `${completedBurgersInLevel}/${BURGERS_PER_LEVEL}`;
  resTime.textContent = formatClock(levelTimer);
  resSpeed.textContent = `+${speedPct}%`;

  if (won) {
    const isFinalLevel = currentLevelConfig.level >= TOTAL_LEVELS;
    resultBadge.textContent = `LEVEL ${currentLevelConfig.level} CLEARED`;
    resultBadge.className = 'modal-badge win';
    resultIcon.textContent = isFinalLevel ? '👑' : '🎉';
    resultTitle.textContent = isFinalLevel ? 'Master Chef!' : 'Order Up!';
    resultReason.textContent = reasonText;

    if (isFinalLevel) {
      btnResultPrimary.textContent = 'REPLAY LEVEL 30';
      btnResultPrimary.onclick = () => {
        soundEngine.playUiClick();
        startLevel(TOTAL_LEVELS);
      };
    } else {
      const nextLvl = currentLevelConfig.level + 1;
      btnResultPrimary.textContent = `NEXT: LEVEL ${nextLvl} ▶`;
      btnResultPrimary.onclick = () => {
        soundEngine.playUiClick();
        startLevel(nextLvl);
      };
    }

    btnResultSecondary.textContent = 'LEVEL SELECT';
    btnResultSecondary.onclick = () => {
      soundEngine.playUiClick();
      openMainMenu();
    };
  } else {
    resultBadge.textContent = `LEVEL ${currentLevelConfig.level} FAILED`;
    resultBadge.className = 'modal-badge fail';
    resultIcon.textContent = '🗑️';
    resultTitle.textContent = 'Burger Trashed!';
    resultReason.textContent = reasonText;

    btnResultPrimary.textContent = `↻ RETRY LEVEL ${currentLevelConfig.level}`;
    btnResultPrimary.onclick = () => {
      soundEngine.playUiClick();
      startLevel(currentLevelConfig.level);
    };

    btnResultSecondary.textContent = 'LEVEL SELECT';
    btnResultSecondary.onclick = () => {
      soundEngine.playUiClick();
      openMainMenu();
    };
  }

  modalResult.classList.remove('hidden');
}

// --- Dual Control Input Handling ('select' default | 'slide') ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let isSlidingPointer = false;
let lastPointerX = 0;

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
  soundEngine.init();
  if (phase !== 'playing') return;
  if (e.target.closest('button')) return;

  if (settings.controlMode === 'select') {
    const hitItem = raycastFallingIngredient(e.clientX, e.clientY);
    if (hitItem && activeFallingItems.includes(hitItem)) {
      pullItemDirectlyToBurger(hitItem);
    }
    return;
  }

  // Slide mode: relative horizontal drag anywhere on screen so thumb never covers the burger
  isSlidingPointer = true;
  lastPointerX = e.clientX;
});

window.addEventListener('pointermove', (e) => {
  if (phase !== 'playing' || settings.controlMode !== 'slide' || !isSlidingPointer) return;
  const dx = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  const sensitivity = 3.8 / Math.max(300, window.innerWidth);
  targetHandX = Math.max(-SLIDE_CLAMP_X, Math.min(SLIDE_CLAMP_X, targetHandX + dx * sensitivity));
});

window.addEventListener('pointerup', () => { isSlidingPointer = false; });
window.addEventListener('pointercancel', () => { isSlidingPointer = false; });

const keys = {};
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'escape') {
    if (phase === 'playing') openPauseMenu();
    else if (phase === 'paused' && modalSettings.classList.contains('hidden')) resumeFromPause();
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// --- UI Button Listeners ---
btnPause.onclick = openPauseMenu;
btnMute.onclick = () => {
  soundEngine.init();
  const muted = soundEngine.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
};

btnMenuSettings.onclick = () => openSettingsModal('menu');
btnResume.onclick = resumeFromPause;
btnPauseRestart.onclick = () => {
  soundEngine.playUiClick();
  startLevel(currentLevelConfig.level);
};
btnPauseSettings.onclick = () => {
  modalPause.classList.add('hidden');
  openSettingsModal('pause');
};
btnPauseMenu.onclick = () => {
  soundEngine.playUiClick();
  openMainMenu();
};

// Settings Listeners
sliderMusic.addEventListener('input', () => {
  soundEngine.init();
  const v = Number(sliderMusic.value) / 100;
  valMusic.textContent = `${sliderMusic.value}%`;
  settings = saveSettings({ musicVolume: v });
  soundEngine.setMusicVolume(v);
});

sliderSfx.addEventListener('input', () => {
  soundEngine.init();
  const v = Number(sliderSfx.value) / 100;
  valSfx.textContent = `${sliderSfx.value}%`;
  settings = saveSettings({ sfxVolume: v });
  soundEngine.setSfxVolume(v);
});
sliderSfx.addEventListener('change', () => soundEngine.playUiClick());

btnCtrlSelect.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  settings = saveSettings({ controlMode: 'select' });
  syncSettingsUI();
  updateControlModeVisuals();
};

btnCtrlSlide.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  settings = saveSettings({ controlMode: 'slide' });
  syncSettingsUI();
  updateControlModeVisuals();
};

btnRemoveAds.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  if (settings.adsRemoved) {
    showToast('Ad-Free status is already active.');
    return;
  }
  showToast('Play Store Billing will unlock Remove Ads on release!');
};

btnResetProgress.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  if (window.confirm('Reset all unlocked levels back to Level 1?')) {
    progress = resetProgress();
    showToast('Progress reset to Level 1.');
    if (settingsReturnTarget === 'menu') {
      renderLevelSelectGrid();
    } else {
      closeSettingsModal();
      openMainMenu();
    }
  }
};

btnCloseSettings.onclick = closeSettingsModal;
window.addEventListener('resize', updateCameraForAspect);

// --- 60 FPS Main Render Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const isFrozen = phase === 'paused';

  if (kitchen && !isFrozen) {
    const beltFactor = phase === 'playing' ? currentLevelConfig.beltSpeed * 0.42 : 0.22;
    kitchen.beltTexture.offset.y -= dt * beltFactor;
    kitchen.beltBump.offset.y -= dt * beltFactor;

    kitchen.steamParticles.forEach((puff) => {
      puff.position.y += puff.userData.speed * dt;
      if (puff.position.y > 1.75) puff.position.y = 0.36;
      puff.material.opacity = Math.max(0, 0.28 * (1 - (puff.position.y - 0.36) / 1.39));
    });

    if (trashLidBounce > 0) {
      trashLidBounce = Math.max(0, trashLidBounce - dt * 2.1);
      kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.2;
    }
  }

  // Smoothly reposition burger Z when switching Select <-> Slide in Settings
  if (!isFrozen) {
    const desiredZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
    currentHandZ += (desiredZ - currentHandZ) * Math.min(1, dt * 12);
    chefHandGroup.position.z = currentHandZ;
  }

  // Animate Tapped Ingredients Flying Onto Burger (Select Mode)
  if (!isFrozen) {
    for (let i = magnetAnimations.length - 1; i >= 0; i--) {
      const mag = magnetAnimations[i];
      mag.t += dt / mag.duration;
      const p = Math.min(1, mag.t);
      const ease = 1 - Math.pow(1 - p, 2);

      const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, currentHandZ);
      mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
      mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.65;
      mag.item.mesh.rotation.y += dt * 10;

      if (p >= 1) {
        scene.remove(mag.item.mesh);
        magnetAnimations.splice(i, 1);
        handleIngredientLanded(mag.item);
      }
    }

    // Animate Completed Burgers to Left Plates & Failed Burgers to Right Red Trash Can
    for (let i = flyingAnimations.length - 1; i >= 0; i--) {
      const anim = flyingAnimations[i];
      anim.t += dt / anim.duration;
      const p = Math.min(1, anim.t);
      anim.mesh.position.lerpVectors(anim.start, anim.end, p);
      anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.45 : 0.62);

      if (anim.isTrash) {
        anim.mesh.rotation.z += dt * 8;
        const shrink = 1 - 0.35 * p;
        anim.mesh.scale.setScalar(shrink);
      } else {
        const plateScale = 1 - 0.34 * p;
        anim.mesh.scale.setScalar(plateScale);
      }

      if (p >= 1) {
        if (anim.isTrash) {
          scene.remove(anim.mesh);
        } else {
          platedBurgerMeshes.push(anim.mesh);
        }
        flyingAnimations.splice(i, 1);
      }
    }
  }

  // Active Gameplay Loop
  if (phase === 'playing') {
    if (settings.controlMode === 'slide') {
      if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-SLIDE_CLAMP_X, targetHandX - dt * 3.1);
      if (keys['arrowright'] || keys['d']) targetHandX = Math.min(SLIDE_CLAMP_X, targetHandX + dt * 3.1);
    } else {
      targetHandX = 0;
    }

    handX += (targetHandX - handX) * Math.min(1, dt * 22);
    chefHandGroup.position.x = handX;

    // Shared 3-Burger Level Countdown
    levelTimer -= dt;
    if (levelTimer <= 0) {
      levelTimer = 0;
      updateTimerUI();
      triggerLevelFail('Time is up before all 3 burgers were ready!', true);
    } else {
      updateTimerUI();
    }

    // 4-Lane Spawner
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = currentLevelConfig.spawnInterval;
    }

    // Move Rolling Ingredients Down the 2x Longer Belt
    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      // Drop out of overhead chute onto belt surface
      if (pos.y > BELT_Y && pos.z < BELT_END_Z) {
        item.vy -= 14 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      pos.z += item.speed * dt;

      // Spoiled smoke & flies animations
      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 0.68) puff.position.y = 0.14;
        });
      }
      if (item.mesh.userData.flies) {
        item.mesh.userData.flies.forEach((fly) => {
          const ph = fly.userData.phase + elapsed * 7;
          fly.position.set(Math.cos(ph) * 0.24, 0.26 + Math.sin(ph * 1.6) * 0.09, Math.sin(ph) * 0.24);
        });
      }

      // Slide Mode ONLY: Catch items rolling off the belt edge directly onto the sliding burger
      if (settings.controlMode === 'slide' && pos.z >= BELT_END_Z - 0.10 && pos.z <= SLIDE_HAND_Z + 0.22) {
        if (Math.abs(pos.x - handX) <= SLIDE_CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleIngredientLanded(item);
          continue;
        }
      }

      // Drop harmlessly off the front roller of the conveyor belt
      if (pos.z > BELT_END_Z + 0.08) {
        pos.y -= 7.5 * dt;
        if (pos.y < -1.4) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
        }
      }
    }
  }

  renderer.render(scene, camera);
}

// --- Boot ---
preloadCustomModels().then(() => {
  kitchen = buildKitchenEnvironment(scene, LANES, SELECT_HAND_Z);
  updateControlModeVisuals();
  openMainMenu();
  animate();
});
