import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  TOTAL_LEVELS,
  CHAPTERS,
  getChapterForLevel,
  getLevelConfig,
  loadProgress,
  isLevelUnlocked,
  markLevelCompleted,
  resetProgress,
  loadSettings,
  saveSettings
} from './levels.js';
import {
  generateLevelOrder,
  getOrderProgress,
  evaluateIngredientAction,
  pickNextSpawnIngredient
} from './economy.js';
import { soundEngine } from './audio.js';
import { preloadCustomModels } from './modelLoader.js';
import { createFoodMesh, buildKitchenEnvironment } from './models.js';

// --- 4-Lane Wide, Extra-Long Conveyor & Recessed Drop-Pit Layout ---
const LANES = [-1.48, -0.49, 0.49, 1.48];
const SPAWN_Z = -10.25;
const BELT_END_Z = 2.60;
const BELT_Y = 0.14;
const SELECT_HAND_Z = 4.35; // Clearly separated across the recessed drop-pit
const SLIDE_HAND_Z = 3.04;  // Positioned right at the front roller catch line
const SLIDE_CLAMP_X = 1.56;
const SLIDE_CATCH_RADIUS = 0.58;

// --- Persistent Progress & Settings ---
let progress = loadProgress();
let settings = loadSettings();
soundEngine.applySettings(settings);

// --- Runtime State ---
// 'splash' | 'home' | 'playing' | 'paused' | 'failing' | 'winning' | 'result'
let phase = 'splash';
let settingsReturnTarget = 'home'; // 'home' | 'pause'
let selectedChapterId = getChapterForLevel(progress.unlockedLevel).id;

let currentLevelConfig = getLevelConfig(progress.unlockedLevel);
let currentOrder = null;
let currentBurgerLayers = [];
let levelTimer = 60;
let spawnTimer = 0.35;
let lastSpawnLane = -1;
let recentSpawnHistory = [];

let handX = 0;
let targetHandX = 0;
let currentHandZ = SELECT_HAND_Z;

let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let trashLidBounce = 0;
let bubbleTimeout = null;
let toastTimeout = null;
let endScreenTimeout = null;

// Opening camera swoop state
let introSwoopProgress = 0;
let introSwoopActive = false;
const gameplayCamPos = new THREE.Vector3();
const gameplayCamLook = new THREE.Vector3();

// --- DOM References ---
const canvas = document.getElementById('game-canvas');

const splashScreen = document.getElementById('splash-screen');
const splashBarFill = document.getElementById('splash-bar-fill');
const splashStatus = document.getElementById('splash-status');

const homeScreen = document.getElementById('home-screen');
const homeProgressPill = document.getElementById('home-progress-pill');
const btnHomeSettings = document.getElementById('btn-home-settings');
const homeChapterTag = document.getElementById('home-chapter-tag');
const btnHomePlay = document.getElementById('btn-home-play');
const btnHomeLevels = document.getElementById('btn-home-levels');

const hudEl = document.getElementById('hud');
const hudLevelEl = document.getElementById('hud-level');
const hudHeartEl = document.getElementById('hud-heart');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const orderCardEl = document.getElementById('order-card');
const orderTitleEl = document.getElementById('order-title');
const orderTimerEl = document.getElementById('order-timer');
const orderTagsEl = document.getElementById('order-tags');
const customerBubble = document.getElementById('customer-bubble');
const controlHintEl = document.getElementById('control-hint');
const floatingLayer = document.getElementById('floating-layer');
const toastBanner = document.getElementById('toast-banner');

const modalLevels = document.getElementById('modal-levels');
const levelsSummary = document.getElementById('levels-summary');
const btnCloseLevels = document.getElementById('btn-close-levels');
const chapterTabsEl = document.getElementById('chapter-tabs');
const chapterNameLabel = document.getElementById('chapter-name-label');
const levelGridEl = document.getElementById('level-grid');

const modalPause = document.getElementById('modal-pause');
const pauseLevelBadge = document.getElementById('pause-level-badge');
const btnResume = document.getElementById('btn-resume');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseSettings = document.getElementById('btn-pause-settings');
const btnPauseHome = document.getElementById('btn-pause-home');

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
const resTime = document.getElementById('res-time');
const resSpeed = document.getElementById('res-speed');
const resBest = document.getElementById('res-best');
const btnResultPrimary = document.getElementById('btn-result-primary');
const btnResultSecondary = document.getElementById('btn-result-secondary');

// --- Renderer + Warm Bistro PBR Environment ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe5c889);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.50;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 60);

/**
 * Tight portrait framing built for a tapping game:
 * - Zooms the 4-lane conveyor to fill ~84% of phone screen width so rolling items are big and easy to tap.
 * - Keeps the red Trash Can peeking in on the right edge (x = +2.15..+2.85).
 * - Places the front prep board cleanly near the open bottom while leaving top room for the ORDER card.
 */
function updateCameraForAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = 56;

  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const frontNdcY = 0.78; // Bottom is now free of the Order Card -> burger sits comfortably low
  const alphaBelow = Math.atan(frontNdcY * tanHalfV);
  const pitchFront = THREE.MathUtils.degToRad(47);
  const camPitch = pitchFront - alphaBelow;

  // Tighter half-width makes the 3.96-wide 4-lane belt large & tappable while trash peeks on right
  const desiredHalfWidth = 2.38;
  const effectiveAspect = Math.min(aspect, 0.70);
  const zCam = desiredHalfWidth / (tanHalfV * effectiveAspect);
  const distFront = zCam / Math.cos(alphaBelow);

  const camY = 0.18 + distFront * Math.sin(pitchFront);
  const camZ = SELECT_HAND_Z + distFront * Math.cos(pitchFront);

  gameplayCamPos.set(0, camY, camZ);
  gameplayCamLook.set(
    0,
    camY - 15 * Math.sin(camPitch),
    camZ - 15 * Math.cos(camPitch)
  );

  if (!introSwoopActive && phase !== 'home') {
    camera.position.copy(gameplayCamPos);
    camera.lookAt(gameplayCamLook);
  }
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
updateCameraForAspect();

// --- Cozy Warm-Yellow Commercial Kitchen Lighting ---
scene.add(new THREE.HemisphereLight(0xffe9b8, 0x6b4b32, 0.74));

const sunLight = new THREE.DirectionalLight(0xffe7b8, 1.18);
sunLight.position.set(-3.5, 10.5, 5.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 32;
sunLight.shadow.camera.left = -6.0;
sunLight.shadow.camera.right = 6.0;
sunLight.shadow.camera.top = 12.0;
sunLight.shadow.camera.bottom = -12.0;
scene.add(sunLight);

const warmBackLamp = new THREE.PointLight(0xffbe5c, 1.45, 16);
warmBackLamp.position.set(0, 4.4, -7.8);
scene.add(warmBackLamp);

const warmMidLamp = new THREE.PointLight(0xffc970, 1.25, 15);
warmMidLamp.position.set(0, 4.3, -2.5);
scene.add(warmMidLamp);

const warmFrontLamp = new THREE.PointLight(0xffd485, 1.0, 12);
warmFrontLamp.position.set(0, 4.0, 2.5);
scene.add(warmFrontLamp);

// --- Kitchen & Chef Burger Plate ---
let kitchen = null;

const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.14, SELECT_HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.49, 0.41, 0.08, 30),
  new THREE.MeshPhysicalMaterial({ color: 0xfefce8, roughness: 0.14, clearcoat: 0.85 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.04;
chefHandGroup.add(activeStackGroup);

// --- UI Helpers ---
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
    ? 'SLIDE FINGER ACROSS SCREEN TO CATCH FROM 4 LANES'
    : 'TAP ANY ROLLING INGREDIENT TO LAUNCH ONTO BURGER';

  if (!isSlide) {
    targetHandX = 0;
  }
  if (kitchen) {
    if (kitchen.prepBoardMesh) kitchen.prepBoardMesh.visible = !isSlide;
    if (kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = isSlide && phase === 'playing';
  }
}

// --- Burger Stack & Animations ---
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
    duration: isTrash ? 0.50 : 0.48,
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
}

// --- Top-of-Screen ORDER Card Rendering ---
function renderOrderCard(animateSwap = false) {
  if (!currentOrder) return;

  hudLevelEl.textContent = `LVL ${currentLevelConfig.level}`;
  orderTitleEl.textContent = currentOrder.title;

  const prog = getOrderProgress(currentOrder, currentBurgerLayers);
  orderTagsEl.innerHTML = '';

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

  if (prog.showFillingsTag) {
    const tag = document.createElement('span');
    tag.className = `order-tag req${prog.minFillingsMet ? ' done' : ''}`;
    tag.textContent = prog.minFillingsMet
      ? `✓ Toppings ${prog.minFillings}/${prog.minFillings}`
      : `Toppings ${prog.fillingsCount}/${prog.minFillings}`;
    orderTagsEl.appendChild(tag);
  }

  prog.forbidden.forEach((forb) => {
    const tag = document.createElement('span');
    tag.className = 'order-tag forb';
    tag.textContent = `✕ No ${forb.label}`;
    orderTagsEl.appendChild(tag);
  });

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

// --- 4-Lane Anti-Clumping, Sauce-Balanced Spawner ---
const hitSphereGeo = new THREE.SphereGeometry(0.66, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  if (!currentOrder) return;

  // Pick a lane that isn't crowded near the top chute and isn't the exact same lane as last spawn
  const candidateLanes = [0, 1, 2, 3].filter((idx) => {
    const hasRecentInLane = activeFallingItems.some(
      (it) => it.laneIdx === idx && it.mesh.position.z < SPAWN_Z + 1.45
    );
    return !hasRecentInLane;
  });

  const pool = candidateLanes.length > 0 ? candidateLanes : [0, 1, 2, 3];
  const filteredPool = pool.filter((idx) => idx !== lastSpawnLane);
  const finalLanePool = filteredPool.length > 0 ? filteredPool : pool;
  const laneIdx = finalLanePool[Math.floor(Math.random() * finalLanePool.length)];
  lastSpawnLane = laneIdx;

  // Gather keys currently rolling in the upper half of the belt so we never cluster proteins
  const activeNearTopKeys = activeFallingItems
    .filter((it) => it.mesh.position.z < -2.2)
    .map((it) => it.type);

  const type = pickNextSpawnIngredient({
    levelConfig: currentLevelConfig,
    order: currentOrder,
    addedKeys: currentBurgerLayers,
    recentHistory: recentSpawnHistory,
    activeNearTopKeys
  });

  recentSpawnHistory.push(type);
  if (recentSpawnHistory.length > 10) recentSpawnHistory.shift();

  const mesh = createFoodMesh(type);
  mesh.position.set(LANES[laneIdx], 1.50, SPAWN_Z);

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
    vy: 0,
    tipping: false,
    pitch: 0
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

// --- 1-Heart Fail & 1-Burger Win Flow ---
function triggerLevelFail(reason, isTimeout = false) {
  if (phase !== 'playing') return;
  phase = 'failing';
  soundEngine.setUrgent(false);
  if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

  hudHeartEl.textContent = '💔';
  hudHeartEl.classList.add('broken');

  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];

  if (isTimeout) {
    soundEngine.playTimeOutFail();
  } else {
    soundEngine.playTrashFail();
  }

  spawnFloatText(isTimeout ? 'TIME UP!' : 'TRASHED!', 'bad');
  showCustomerBubble(reason, 'bad');

  // Immediately fling the failed burger into the right peeking Trash Can!
  if (kitchen) {
    flingStackTo(kitchen.trashTargetPos, true);
    activeStackGroup = new THREE.Group();
    chefHandGroup.add(activeStackGroup);
  }

  endScreenTimeout = setTimeout(() => {
    openResultModal(false, reason);
  }, 780);
}

function handleIngredientLanded(item) {
  if (phase !== 'playing') return;

  const evalRes = evaluateIngredientAction(currentOrder, currentBurgerLayers, item.type);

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

  // 1-Burger Level Completed!
  if (evalRes.status === 'top_bun_win') {
    phase = 'winning';
    soundEngine.setUrgent(false);
    if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

    const serveTarget = kitchen ? kitchen.serveTargetPos : new THREE.Vector3(-2.42, 0.12, 4.25);
    flingStackTo(serveTarget, false);

    activeStackGroup = new THREE.Group();
    chefHandGroup.add(activeStackGroup);

    soundEngine.playLevelWin();
    spawnFloatText('ORDER UP! 🎉', 'gold');
    showCustomerBubble(evalRes.quote, 'good');

    progress = markLevelCompleted(currentLevelConfig.level, levelTimer);
    endScreenTimeout = setTimeout(() => {
      openResultModal(true, `Served ${currentOrder.title} with ${formatClock(levelTimer)} left!`);
    }, 740);
    return;
  }

  if (evalRes.status === 'requirement_hit') {
    soundEngine.playRequirementHit(Math.max(0, evalRes.completedReqCount - 1));
    spawnFloatText(evalRes.label, 'gold');
  } else {
    soundEngine.playCatch();
    spawnFloatText(evalRes.label, 'good');
  }

  if (evalRes.becameReady) {
    setTimeout(() => {
      if (phase === 'playing') soundEngine.playTopBunReady();
    }, 170);
  }

  renderOrderCard(false);
}

// --- Screen & Modal Navigation ---
function hideAllOverlays() {
  homeScreen.classList.add('hidden');
  modalLevels.classList.add('hidden');
  modalPause.classList.add('hidden');
  modalSettings.classList.add('hidden');
  modalResult.classList.add('hidden');
}

function openHomeScreen(playSwoop = false) {
  phase = 'home';
  clearLevelEntities();
  hideAllOverlays();
  hudEl.classList.add('hidden');
  customerBubble.classList.add('hidden');
  if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setMusicMode('menu');

  progress = loadProgress();
  const unlocked = progress.unlockedLevel;
  const chapter = getChapterForLevel(unlocked);

  homeProgressPill.textContent = `🏆 LVL ${unlocked} / ${TOTAL_LEVELS}`;
  homeChapterTag.textContent = `CHAPTER ${chapter.id} • ${chapter.name.toUpperCase()}`;
  btnHomePlay.textContent = `▶ PLAY LEVEL ${unlocked}`;
  btnHomePlay.onclick = () => {
    soundEngine.init();
    soundEngine.playUiClick();
    startLevel(unlocked);
  };

  // Show a neat demo burger stack waiting on the wooden prep board in the live background
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.04;
  ['bottomBun', 'lettuce', 'patty', 'cheese', 'tomato', 'topBun'].forEach((k) => {
    const piece = createFoodMesh(k);
    piece.position.y = activeStackHeight;
    activeStackGroup.add(piece);
    activeStackHeight += piece.userData.layerHeight;
  });
  chefHandGroup.add(activeStackGroup);
  handX = 0;
  targetHandX = 0;
  currentHandZ = SELECT_HAND_Z;
  chefHandGroup.position.set(0, 0.14, SELECT_HAND_Z);
  if (kitchen && kitchen.prepBoardMesh) kitchen.prepBoardMesh.visible = true;

  if (playSwoop) {
    introSwoopProgress = 0;
    introSwoopActive = true;
  }

  homeScreen.classList.remove('hidden');
}

function openLevelsModal() {
  soundEngine.init();
  soundEngine.playUiClick();
  progress = loadProgress();
  selectedChapterId = getChapterForLevel(progress.unlockedLevel).id;
  renderLevelsModal();
  modalLevels.classList.remove('hidden');
}

function renderLevelsModal() {
  const clearedCount = Object.keys(progress.bestTimes).length;
  levelsSummary.textContent = `Unlocked: ${progress.unlockedLevel} / ${TOTAL_LEVELS} • Cleared: ${clearedCount}`;

  chapterTabsEl.innerHTML = '';
  CHAPTERS.forEach((ch) => {
    const tab = document.createElement('button');
    tab.className = `chapter-tab${ch.id === selectedChapterId ? ' active' : ''}`;
    tab.textContent = `${ch.start}–${ch.end}`;
    tab.onclick = () => {
      soundEngine.playUiClick();
      selectedChapterId = ch.id;
      renderLevelsModal();
    };
    chapterTabsEl.appendChild(tab);
  });

  const activeChapter = CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0];
  chapterNameLabel.textContent = `Chapter ${activeChapter.id}: ${activeChapter.name}`;

  levelGridEl.innerHTML = '';
  for (let lvl = activeChapter.start; lvl <= activeChapter.end; lvl++) {
    const cfg = getLevelConfig(lvl);
    const unlocked = isLevelUnlocked(lvl, progress);
    const bestLeft = progress.bestTimes[lvl];
    const isDone = bestLeft !== undefined;
    const isCurrent = lvl === progress.unlockedLevel;

    const btn = document.createElement('button');
    btn.className = 'level-tile';
    if (!unlocked) btn.classList.add('locked');
    else if (isDone) btn.classList.add('completed');
    if (isCurrent) btn.classList.add('current');
    btn.disabled = !unlocked;

    btn.innerHTML = `
      <span class="lvl-num">${unlocked ? lvl : '🔒'}</span>
      <span class="lvl-sub">${!unlocked ? `${cfg.speedMultiplier.toFixed(1)}×` : isDone ? `✓ ${bestLeft}s` : `${cfg.speedMultiplier.toFixed(1)}×`}</span>
    `;

    if (unlocked) {
      btn.onclick = () => {
        soundEngine.init();
        soundEngine.playUiClick();
        startLevel(lvl);
      };
    }

    levelGridEl.appendChild(btn);
  }
}

function startLevel(levelNumber) {
  clearLevelEntities();
  hideAllOverlays();
  introSwoopActive = false;
  camera.position.copy(gameplayCamPos);
  camera.lookAt(gameplayCamLook);

  currentLevelConfig = getLevelConfig(levelNumber);
  currentOrder = generateLevelOrder(currentLevelConfig);
  levelTimer = currentLevelConfig.timeLimit;
  spawnTimer = 0.25;
  lastSpawnLane = -1;
  recentSpawnHistory = [];

  handX = 0;
  targetHandX = 0;
  currentHandZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
  chefHandGroup.position.set(0, 0.14, currentHandZ);

  hudHeartEl.textContent = '❤️';
  hudHeartEl.classList.remove('broken');
  customerBubble.classList.add('hidden');
  hudEl.classList.remove('hidden');

  phase = 'playing';
  updateControlModeVisuals();
  resetHandWithBottomBun();
  updateTimerUI();

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setMusicMode('game');
}

function openPauseMenu() {
  if (phase !== 'playing') return;
  soundEngine.playUiClick();
  phase = 'paused';
  soundEngine.setPaused(true);

  pauseLevelBadge.textContent = `LEVEL ${currentLevelConfig.level} • ${currentLevelConfig.chapter.toUpperCase()}`;
  modalPause.classList.remove('hidden');
}

function resumeFromPause() {
  if (phase !== 'paused') return;
  soundEngine.playUiClick();
  modalPause.classList.add('hidden');
  soundEngine.setPaused(false);
  clock.getDelta();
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
    ? 'Tap any rolling ingredient on the 4 lanes to launch it onto your burger.'
    : 'Slide your finger smoothly left/right across the screen to align with all 4 lanes.';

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

  const bestForLevel = progress.bestTimes[currentLevelConfig.level];
  resTime.textContent = formatClock(levelTimer);
  resSpeed.textContent = `${currentLevelConfig.speedMultiplier.toFixed(2)}×`;
  resBest.textContent = bestForLevel !== undefined ? formatClock(bestForLevel) : '--';

  if (won) {
    const isFinalLevel = currentLevelConfig.level >= TOTAL_LEVELS;
    resultBadge.textContent = `LEVEL ${currentLevelConfig.level} CLEARED`;
    resultBadge.className = 'modal-badge win';
    resultIcon.textContent = isFinalLevel ? '👑' : '🎉';
    resultTitle.textContent = isFinalLevel ? 'Master Chef!' : 'Order Up!';
    resultReason.textContent = reasonText;

    if (isFinalLevel) {
      btnResultPrimary.textContent = 'REPLAY LEVEL 100';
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

    btnResultSecondary.textContent = '🏠 MAIN MENU';
    btnResultSecondary.onclick = () => {
      soundEngine.playUiClick();
      openHomeScreen(false);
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

    btnResultSecondary.textContent = '🏠 MAIN MENU';
    btnResultSecondary.onclick = () => {
      soundEngine.playUiClick();
      openHomeScreen(false);
    };
  }

  modalResult.classList.remove('hidden');
}

// --- Dual Control Input ('select' default | buttery 1:1 'slide') ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let activeSlidePointerId = null;

function mapScreenXToLaneWorld(clientX) {
  // Direct 1:1 thumb-to-belt mapping: inner 80% of screen width smoothly covers all 4 lanes
  const norm = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  return Math.max(-SLIDE_CLAMP_X, Math.min(SLIDE_CLAMP_X, norm * 2.02));
}

function raycastFallingIngredient(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  // Only allow tapping items still rolling on the belt (not already fallen into the drop-pit)
  const hitTargets = activeFallingItems
    .filter((it) => it.mesh.position.y > 0.04)
    .map((it) => it.hitMesh);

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

  // Buttery 1:1 Slide Mode: finger immediately targets that lane position & glides smoothly
  activeSlidePointerId = e.pointerId;
  targetHandX = mapScreenXToLaneWorld(e.clientX);
});

window.addEventListener('pointermove', (e) => {
  if (phase !== 'playing' || settings.controlMode !== 'slide') return;
  if (activeSlidePointerId !== null && e.pointerId !== activeSlidePointerId) return;
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  targetHandX = mapScreenXToLaneWorld(e.clientX);
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerId === activeSlidePointerId) activeSlidePointerId = null;
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerId === activeSlidePointerId) activeSlidePointerId = null;
});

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
btnHomeSettings.onclick = () => openSettingsModal('home');
btnHomeLevels.onclick = openLevelsModal;
btnCloseLevels.onclick = () => {
  soundEngine.playUiClick();
  modalLevels.classList.add('hidden');
};

btnPause.onclick = openPauseMenu;
btnMute.onclick = () => {
  soundEngine.init();
  const muted = soundEngine.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
};

btnResume.onclick = resumeFromPause;
btnPauseRestart.onclick = () => {
  soundEngine.playUiClick();
  startLevel(currentLevelConfig.level);
};
btnPauseSettings.onclick = () => {
  modalPause.classList.add('hidden');
  openSettingsModal('pause');
};
btnPauseHome.onclick = () => {
  soundEngine.playUiClick();
  openHomeScreen(false);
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
    closeSettingsModal();
    openHomeScreen(false);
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

  // 1. Opening Camera Swoop & Gentle Live Home Screen Breathing
  if (introSwoopActive) {
    introSwoopProgress = Math.min(1, introSwoopProgress + dt / 1.35);
    const ease = 1 - Math.pow(1 - introSwoopProgress, 3);
    const startPos = new THREE.Vector3(0, gameplayCamPos.y + 3.2, gameplayCamPos.z + 2.8);
    const startLook = new THREE.Vector3(0, gameplayCamLook.y + 1.4, gameplayCamLook.z - 2.0);
    camera.position.lerpVectors(startPos, gameplayCamPos, ease);
    const curLook = new THREE.Vector3().lerpVectors(startLook, gameplayCamLook, ease);
    camera.lookAt(curLook);
    if (introSwoopProgress >= 1) {
      introSwoopActive = false;
    }
  } else if (phase === 'home') {
    camera.position.set(
      gameplayCamPos.x + Math.sin(elapsed * 0.48) * 0.24,
      gameplayCamPos.y + Math.cos(elapsed * 0.36) * 0.09,
      gameplayCamPos.z
    );
    camera.lookAt(gameplayCamLook);
  }

  // 2. Kitchen Belt, Front Roller, Grill Steam & Trash Lid Animations
  if (kitchen && !isFrozen) {
    const beltFactor = phase === 'playing' ? currentLevelConfig.beltSpeed * 0.42 : 0.24;
    kitchen.beltTexture.offset.y -= dt * beltFactor;
    kitchen.beltBump.offset.y -= dt * beltFactor;
    if (kitchen.frontRoller) {
      kitchen.frontRoller.rotation.x += dt * (phase === 'playing' ? currentLevelConfig.beltSpeed * 3.8 : 2.2);
    }

    kitchen.steamParticles.forEach((puff) => {
      puff.position.y += puff.userData.speed * dt;
      if (puff.position.y > 1.85) puff.position.y = 0.36;
      puff.material.opacity = Math.max(0, 0.28 * (1 - (puff.position.y - 0.36) / 1.49));
    });

    if (trashLidBounce > 0) {
      trashLidBounce = Math.max(0, trashLidBounce - dt * 2.1);
      kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.25;
    }
  }

  // 3. Smooth Burger Z-Repositioning when switching Select <-> Slide
  if (!isFrozen) {
    const desiredZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
    currentHandZ += (desiredZ - currentHandZ) * (1 - Math.exp(-14 * dt));
    chefHandGroup.position.z = currentHandZ;
  }

  // 4. Tapped Ingredients Flying Onto Burger (Select Mode)
  if (!isFrozen) {
    for (let i = magnetAnimations.length - 1; i >= 0; i--) {
      const mag = magnetAnimations[i];
      mag.t += dt / mag.duration;
      const p = Math.min(1, mag.t);
      const ease = 1 - Math.pow(1 - p, 2);

      const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, currentHandZ);
      mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
      mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.72;
      mag.item.mesh.rotation.y += dt * 10;
      mag.item.mesh.rotation.x *= 0.85;

      if (p >= 1) {
        scene.remove(mag.item.mesh);
        magnetAnimations.splice(i, 1);
        handleIngredientLanded(mag.item);
      }
    }

    // 5. Finished Burger Serving Arc & Failed Burger Trash-Fling Arc
    for (let i = flyingAnimations.length - 1; i >= 0; i--) {
      const anim = flyingAnimations[i];
      anim.t += dt / anim.duration;
      const p = Math.min(1, anim.t);
      anim.mesh.position.lerpVectors(anim.start, anim.end, p);
      anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.55 : 0.85);

      if (anim.isTrash) {
        anim.mesh.rotation.z += dt * 8.5;
        anim.mesh.scale.setScalar(1 - 0.35 * p);
      } else {
        anim.mesh.rotation.y += dt * 4.0;
        anim.mesh.scale.setScalar(1 - 0.25 * p);
      }

      if (p >= 1) {
        scene.remove(anim.mesh);
        flyingAnimations.splice(i, 1);
      }
    }
  }

  // 6. Active Gameplay Loop
  if (phase === 'playing') {
    if (settings.controlMode === 'slide') {
      if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-SLIDE_CLAMP_X, targetHandX - dt * 3.8);
      if (keys['arrowright'] || keys['d']) targetHandX = Math.min(SLIDE_CLAMP_X, targetHandX + dt * 3.8);
    } else {
      targetHandX = 0;
    }

    // Framerate-independent buttery damping for Slide & Select alignment
    const smoothLerp = 1 - Math.exp(-32 * dt);
    handX += (targetHandX - handX) * smoothLerp;
    chefHandGroup.position.x = handX;

    // Update glowing lane alignment strip under active lane in Slide Mode
    if (kitchen && kitchen.laneHighlightMesh && settings.controlMode === 'slide') {
      kitchen.laneHighlightMesh.visible = true;
      let nearestLaneX = LANES[0];
      let minD = Infinity;
      for (const lx of LANES) {
        const d = Math.abs(lx - handX);
        if (d < minD) {
          minD = d;
          nearestLaneX = lx;
        }
      }
      kitchen.laneHighlightMesh.position.x += (nearestLaneX - kitchen.laneHighlightMesh.position.x) * (1 - Math.exp(-26 * dt));
    }

    // Fixed 60-Second Countdown
    levelTimer -= dt;
    if (levelTimer <= 0) {
      levelTimer = 0;
      updateTimerUI();
      triggerLevelFail('Time ran out before the order was ready!', true);
    } else {
      updateTimerUI();
    }

    // Anti-Clumping 4-Lane Spawner
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = currentLevelConfig.spawnInterval;
    }

    // Move Rolling Ingredients & Realistic Roller Bend-Down Drop Physics
    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      // Drop cleanly out of overhead chute onto belt surface
      if (!item.tipping && pos.y > BELT_Y) {
        item.vy -= 16 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      // Spoiled smoke & flies animations
      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 0.70) puff.position.y = 0.14;
        });
      }
      if (item.mesh.userData.flies) {
        item.mesh.userData.flies.forEach((fly) => {
          const ph = fly.userData.phase + elapsed * 7;
          fly.position.set(Math.cos(ph) * 0.25, 0.28 + Math.sin(ph * 1.6) * 0.09, Math.sin(ph) * 0.25);
        });
      }

      // Slide Mode ONLY: Catch items crossing the front roller directly onto the sliding burger
      if (
        settings.controlMode === 'slide' &&
        pos.z >= BELT_END_Z - 0.14 &&
        pos.z <= SLIDE_HAND_Z + 0.24 &&
        pos.y > -0.05
      ) {
        if (Math.abs(pos.x - handX) <= SLIDE_CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleIngredientLanded(item);
          continue;
        }
      }

      // Realistic Bend-Down Tip-Over Physics as items roll past the front stainless roller!
      if (pos.z >= BELT_END_Z - 0.12) {
        if (!item.tipping) {
          item.tipping = true;
          item.vy = -0.35;
        }
        // Slow horizontal carry slightly while curving nose-down over the roller into the recessed pit
        const edgeProgress = Math.max(0, Math.min(1, (pos.z - (BELT_END_Z - 0.12)) / 0.52));
        pos.z += item.speed * (0.52 - 0.28 * edgeProgress) * dt;
        item.vy -= 17.5 * dt;
        pos.y += item.vy * dt;

        // Smoothly pitch nose-down (0° -> ~84°) so the ingredient visibly bends over the belt edge
        item.pitch = Math.min(1.48, item.pitch + dt * (4.4 + item.speed * 0.65));
        item.mesh.rotation.x = item.pitch;

        // Vanish cleanly inside the recessed drop-pit well behind the player's prep board
        if (pos.y < -0.68 || pos.z > 3.42) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
        }
      } else {
        pos.z += item.speed * dt;
      }
    }
  }

  renderer.render(scene, camera);
}

// --- Animated Splash Boot Sequence ---
async function bootGame() {
  const startMs = performance.now();
  splashBarFill.style.width = '18%';
  splashStatus.textContent = 'Building bistro kitchen...';

  await preloadCustomModels((ratio) => {
    const pct = Math.round(20 + ratio * 65);
    splashBarFill.style.width = `${pct}%`;
  });

  splashBarFill.style.width = '92%';
  splashStatus.textContent = 'Preheating conveyor & grill...';

  kitchen = buildKitchenEnvironment(scene, LANES, SELECT_HAND_Z);
  updateControlModeVisuals();
  animate();

  // Keep splash visible briefly so the loading bar feels smooth and intentional
  const elapsedMs = performance.now() - startMs;
  const remainingMs = Math.max(0, 900 - elapsedMs);
  await new Promise((r) => setTimeout(r, remainingMs));

  splashBarFill.style.width = '100%';
  splashStatus.textContent = 'Kitchen Ready!';

  setTimeout(() => {
    openHomeScreen(true);
    splashScreen.classList.add('fade-out');
    setTimeout(() => splashScreen.classList.add('hidden'), 560);
  }, 220);
}

bootGame();
