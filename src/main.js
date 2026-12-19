import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import {
  getLang,
  setLang,
  t,
  tChapter
} from './i18n.js';
import {
  DEV_UNLOCK_ALL_LEVELS,
  TOTAL_LEVELS,
  MAX_STARS,
  CHAPTERS,
  getChapterForLevel,
  getLevelConfig,
  getEndlessWaveConfig,
  loadProgress,
  isLevelUnlocked,
  getTotalStars,
  markLevelCompleted,
  recordEndlessRun,
  resetProgress,
  loadSettings,
  saveSettings
} from './levels.js';
import {
  isJokerKey,
  generateLevelOrder,
  getOrderProgress,
  calculateServeBonus,
  evaluateIngredientAction,
  isBadForOrder,
  pickNextSpawnIngredient
} from './economy.js';
import { soundEngine } from './audio.js';
import {
  loadAssetManifest,
  preloadCustomModels,
  setModelTextureAnisotropy
} from './modelLoader.js';
import {
  preloadRealTextures,
  setTextureAnisotropy
} from './textures.js';
import {
  createFoodMesh,
  getArrivalEffectMeta,
  clearFoodTemplateCache,
  buildKitchenEnvironment
} from './models.js';
import {
  initIngredientsGuide,
  refreshIngredientsGuideLanguage,
  closeIngredientsGuide,
  isIngredientsGuideOpen
} from './ingredientsGuide.js';
import {
  CUSTOMER_THEMES,
  getLevelCustomerPlan,
  initCustomerCounter,
  showCustomerCounter,
  renderCustomerCounter,
  updateCustomerPatienceUI,
  flashSeatPenalty,
  renderDrinkStation,
  spawnDrinkFlyAnimation,
  hideDestructionOverlay,
  playDestructionSequence
} from './customerCounter.js';

// --- On-Screen Startup / Runtime Diagnostics ---
function showFatalError(label, err) {
  const msg = err?.stack || err?.message || String(err);
  let box = document.getElementById('debug-error-box');
  if (!box) {
    box = document.createElement('pre');
    box.id = 'debug-error-box';
    box.style.cssText =
      'position:fixed;inset:12px;z-index:9999;background:rgba(120,10,10,0.95);color:#fff;' +
      'padding:14px;border-radius:12px;font:12px/1.4 monospace;overflow:auto;white-space:pre-wrap;';
    document.body.appendChild(box);
  }
  box.textContent += `[${label}]\n${msg}\n\n`;
}
window.addEventListener('error', (e) => showFatalError('ERROR', e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showFatalError('PROMISE', e.reason));

// --- Extra-Wide (6.00) & Long (16.4) Playability-First 4-Lane Conveyor Constants ---
const LANES = [-2.25, -0.75, 0.75, 2.25];
const SPAWN_Z = -13.30;
const BELT_END_Z = 2.70;
const BELT_Y = 0.16;
const SELECT_HAND_Z = 4.42;
const SLIDE_HAND_Z = 3.16;
const SLIDE_CLAMP_X = 2.32;
const SLIDE_CATCH_RADIUS = 0.82;

const BURGER_PATIENCE_BONUS = 15;
const DRINK_PATIENCE_BONUS = 8;
const WRONG_PENALTY_SEC = 3;
const DRINK_POUR_SECONDS = 2.2;
const MAX_PIXEL_RATIO = 1.35;
const MENU_FRAME_MS = 1000 / 30;

const JOKER_TIME_BONUS = 10;
const JOKER_TURBO_DURATION = 10.0;
const JOKER_CLEAN_DURATION = 15.0;
const MAX_TURBO_BELT_SPEED = 9.2;

const CHAPTER_HDRI_MOOD = {
  1: 'warm',
  2: 'warm',
  3: 'daylight',
  4: 'warm',
  5: 'night',
  6: 'warm',
  7: 'warm',
  8: 'warm',
  9: 'luxury',
  10: 'luxury'
};

// Raw belt sprite lookup synced automatically from assets-manifest.json
let manifestBeltSprites = {};
const FALLBACK_BELT_FILES = {
  topBun: 'sprites/topBun.png',
  bottomBun: 'sprites/bottomBun.png',
  patty: 'sprites/patty_raw.png',
  chicken: 'sprites/chicken_raw.png',
  fish: 'sprites/fish_raw.png',
  friedEgg: 'sprites/friedEgg_raw.png'
};

function getBeltSpriteUrl(key) {
  const rel = manifestBeltSprites[key] || FALLBACK_BELT_FILES[key] || `sprites/${key}.png`;
  return rel.startsWith('./') || rel.startsWith('/') ? rel : `./textures/${rel}`;
}

// --- Persistent Progress & Settings (Turkish Default) ---
let progress = loadProgress();
let settings = loadSettings();
setLang(settings.language);
document.documentElement.lang = getLang();
soundEngine.applySettings(settings);

// --- Runtime State ---
let phase = 'splash';
let gameMode = 'campaign';
let settingsReturnTarget = 'home';
let selectedChapterId = getChapterForLevel(progress.unlockedLevel).id;
let lastPlayedLevel = progress.unlockedLevel;
let onboardingChoice = settings.controlMode;

let currentLevelConfig = getLevelConfig(progress.unlockedLevel);
let levelPlan = getLevelCustomerPlan(progress.unlockedLevel, 'campaign');

// Live Customer Counter State
let customerSeats = [];
let activeSeatId = null;
let seatIdCounter = 0;
let ordersSpawnedInRun = 0;
let ordersCompletedInRun = 0;
let seatSpawnDelay = 0;
let lastOrderTitleKey = '';

// Drink Dispenser State ('idle' | 'pouring' | 'ready')
let drinkState = 'idle';
let drinkFillProgress = 0;

let catchStreak = 0;
let runScore = 0;
let spawnTimer = 0.30;
let jokerCooldown = 5.5;
let lastSpawnLane = -1;
let recentSpawnHistory = [];

let activeBuffs = {
  turboRemaining: 0,
  cleanRemaining: 0
};

let handX = 0;
let prevHandX = 0;
let smoothedHandVelX = 0;
let targetHandX = 0;
let currentHandZ = SELECT_HAND_Z;
let cameraShake = 0;

let stackLayerEntries = [];
let stackInertiaX = 0;
let stackInertiaVelX = 0;

let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let bubbleTimeout = null;
let toastTimeout = null;
let endScreenTimeout = null;
let starRevealTimers = [];

// Render Loop Pacing (30 FPS menu, 60 FPS gameplay, 0 FPS paused/background)
let rafId = null;
let lastRenderTime = 0;
let simElapsed = 0;

let introSwoopProgress = 0;
let introSwoopActive = false;
const gameplayCamPos = new THREE.Vector3();
const gameplayCamLook = new THREE.Vector3();
const homeCamPos = new THREE.Vector3();
const homeCamLook = new THREE.Vector3();

// --- DOM References ---
const canvas = document.getElementById('game-canvas');
const effectOverlay = document.getElementById('effect-overlay');

const splashScreen = document.getElementById('splash-screen');
const splashKicker = document.getElementById('splash-kicker');
const splashTitle = document.getElementById('splash-title');
const splashBarFill = document.getElementById('splash-bar-fill');
const splashStatus = document.getElementById('splash-status');

const modalOnboarding = document.getElementById('modal-onboarding');
const onbBadge = document.getElementById('onb-badge');
const btnOnbLangTr = document.getElementById('btn-onb-lang-tr');
const btnOnbLangEn = document.getElementById('btn-onb-lang-en');
const onbTitle = document.getElementById('onb-title');
const onbSubtitle = document.getElementById('onb-subtitle');
const btnOnbSelect = document.getElementById('btn-onb-select');
const onbSelectTitle = document.getElementById('onb-select-title');
const onbSelectDesc = document.getElementById('onb-select-desc');
const btnOnbSlide = document.getElementById('btn-onb-slide');
const onbSlideTitle = document.getElementById('onb-slide-title');
const onbSlideDesc = document.getElementById('onb-slide-desc');
const btnOnbStart = document.getElementById('btn-onb-start');

const homeScreen = document.getElementById('home-screen');
const homeProgressPill = document.getElementById('home-progress-pill');
const homeStarsPill = document.getElementById('home-stars-pill');
const btnHomeSettings = document.getElementById('btn-home-settings');
const homeChapterTag = document.getElementById('home-chapter-tag');
const homeTitle = document.getElementById('home-title');
const btnHomePlay = document.getElementById('btn-home-play');
const btnHomeLevels = document.getElementById('btn-home-levels');
const btnHomeEndless = document.getElementById('btn-home-endless');

const hudEl = document.getElementById('hud');
const hudLevelEl = document.getElementById('hud-level');
const hudHeartEl = document.getElementById('hud-heart');
const hudScorePill = document.getElementById('hud-score-pill');
const hudScoreEl = document.getElementById('hud-score');
const hudX2Badge = document.getElementById('hud-x2-badge');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');

const pillJokerTurbo = document.getElementById('pill-joker-turbo');
const pillJokerClean = document.getElementById('pill-joker-clean');

const customerBubble = document.getElementById('customer-bubble');
const controlHintEl = document.getElementById('control-hint');
const floatingLayer = document.getElementById('floating-layer');
const toastBanner = document.getElementById('toast-banner');

const modalLevels = document.getElementById('modal-levels');
const levelsBadge = document.getElementById('levels-badge');
const levelsTitle = document.getElementById('levels-title');
const levelsSummary = document.getElementById('levels-summary');
const btnCloseLevels = document.getElementById('btn-close-levels');
const chapterTabsEl = document.getElementById('chapter-tabs');
const chapterNameLabel = document.getElementById('chapter-name-label');
const levelGridEl = document.getElementById('level-grid');

const modalPause = document.getElementById('modal-pause');
const pauseLevelBadge = document.getElementById('pause-level-badge');
const pauseTitle = document.getElementById('pause-title');
const btnResume = document.getElementById('btn-resume');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseSettings = document.getElementById('btn-pause-settings');
const btnPauseHome = document.getElementById('btn-pause-home');

const modalSettings = document.getElementById('modal-settings');
const settingsBadge = document.getElementById('settings-badge');
const settingsTitle = document.getElementById('settings-title');
const lblSettingLang = document.getElementById('lbl-setting-lang');
const btnLangTr = document.getElementById('btn-lang-tr');
const btnLangEn = document.getElementById('btn-lang-en');
const lblSettingMusic = document.getElementById('lbl-setting-music');
const sliderMusic = document.getElementById('slider-music');
const valMusic = document.getElementById('val-music');
const lblSettingSfx = document.getElementById('lbl-setting-sfx');
const sliderSfx = document.getElementById('slider-sfx');
const valSfx = document.getElementById('val-sfx');
const lblSettingControls = document.getElementById('lbl-setting-controls');
const btnCtrlSelect = document.getElementById('btn-ctrl-select');
const btnCtrlSlide = document.getElementById('btn-ctrl-slide');
const controlDescEl = document.getElementById('control-desc');
const lblSettingHaptics = document.getElementById('lbl-setting-haptics');
const btnToggleHaptics = document.getElementById('btn-toggle-haptics');
const btnRemoveAds = document.getElementById('btn-remove-ads');
const adsStatusNote = document.getElementById('ads-status-note');
const btnResetProgress = document.getElementById('btn-reset-progress');
const btnCloseSettings = document.getElementById('btn-close-settings');

const modalResult = document.getElementById('modal-result');
const resultBadge = document.getElementById('result-badge');
const resultIcon = document.getElementById('result-icon');
const resultStarsRow = document.getElementById('result-stars-row');
const resStarEls = [
  document.getElementById('res-star-1'),
  document.getElementById('res-star-2'),
  document.getElementById('res-star-3')
];
const resultTitle = document.getElementById('result-title');
const resultReason = document.getElementById('result-reason');
const resultExtraNote = document.getElementById('result-extra-note');
const lblStatScore = document.getElementById('lbl-stat-score');
const resScore = document.getElementById('res-score');
const lblStatBest = document.getElementById('lbl-stat-best');
const resBest = document.getElementById('res-best');
const lblStatTime = document.getElementById('lbl-stat-time');
const resTime = document.getElementById('res-time');
const lblStatSpeed = document.getElementById('lbl-stat-speed');
const resSpeed = document.getElementById('res-speed');
const btnResultRevive = document.getElementById('btn-result-revive');
const btnResultPrimary = document.getElementById('btn-result-primary');
const btnResultSecondary = document.getElementById('btn-result-secondary');

// --- Mobile-Cool WebGL Renderer ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'default'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
setTextureAnisotropy(maxAniso);
setModelTextureAnisotropy(maxAniso);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd99b52);

// --- On-Demand HDRI Loading ---
const hdriEnvMaps = new Map();
const hdriLoadingPromises = new Map();
let manifestHdriMap = {};
let fallbackRoomEnv = null;
let activeHdriChapterId = 1;

function initFallbackEnv() {
  if (fallbackRoomEnv) return;
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    fallbackRoomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = fallbackRoomEnv;
    scene.environmentIntensity = 0.56;
  } catch (envErr) {
    console.warn('RoomEnvironment skipped:', envErr);
  } finally {
    pmrem.dispose();
  }
}

async function ensureHdriMoodLoaded(moodKey) {
  if (hdriEnvMaps.has(moodKey)) return hdriEnvMaps.get(moodKey);
  if (hdriLoadingPromises.has(moodKey)) return hdriLoadingPromises.get(moodKey);

  const rawFile = manifestHdriMap[moodKey];
  if (typeof rawFile !== 'string' || !rawFile.trim()) return null;

  const url = rawFile.startsWith('./') || rawFile.startsWith('/')
    ? rawFile
    : `./hdri/${rawFile}`;

  const loadPromise = new Promise((resolve) => {
    const rgbeLoader = new RGBELoader();
    rgbeLoader.setDataType(THREE.HalfFloatType);
    rgbeLoader.load(
      url,
      (hdrTex) => {
        const pmrem = new THREE.PMREMGenerator(renderer);
        try {
          pmrem.compileEquirectangularShader();
          const envRT = pmrem.fromEquirectangular(hdrTex);
          hdrTex.dispose();
          hdriEnvMaps.set(moodKey, envRT.texture);
          resolve(envRT.texture);
        } catch (err) {
          console.warn(`HDRI PMREM failed (${moodKey}):`, err?.message || err);
          hdrTex.dispose();
          resolve(null);
        } finally {
          pmrem.dispose();
        }
      },
      undefined,
      (err) => {
        console.warn(`Skipped HDRI "${moodKey}" (${url}):`, err?.message || err);
        resolve(null);
      }
    );
  });

  hdriLoadingPromises.set(moodKey, loadPromise);
  return loadPromise;
}

async function preloadInitialHdri(manifest, startChapterId, onProgress) {
  initFallbackEnv();
  manifestHdriMap = manifest?.hdris || {};

  const initialMood = CHAPTER_HDRI_MOOD[startChapterId] || 'warm';
  await ensureHdriMoodLoaded(initialMood);
  if (typeof onProgress === 'function') onProgress(1);
}

function applyHdriForChapter(chapterId) {
  activeHdriChapterId = chapterId;
  const mood = CHAPTER_HDRI_MOOD[chapterId] || 'warm';
  const envIntensity = mood === 'night' ? 0.72 : (mood === 'luxury' ? 0.94 : 0.80);

  if (hdriEnvMaps.has(mood)) {
    scene.environment = hdriEnvMaps.get(mood);
    scene.environmentIntensity = envIntensity;
    return;
  }

  const tempEnv = hdriEnvMaps.get('warm') || fallbackRoomEnv;
  if (tempEnv) {
    scene.environment = tempEnv;
    scene.environmentIntensity = envIntensity;
  }

  ensureHdriMoodLoaded(mood).then((loadedTex) => {
    if (loadedTex && activeHdriChapterId === chapterId) {
      scene.environment = loadedTex;
      scene.environmentIntensity = envIntensity;
    }
  });
}

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 75);

function updateCameraForAspect() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = 56;

  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const frontNdcY = 0.78;
  const alphaBelow = Math.atan(frontNdcY * tanHalfV);
  const pitchFront = THREE.MathUtils.degToRad(47.5);
  const camPitch = pitchFront - alphaBelow;

  const desiredHalfWidth = 2.50;
  const effectiveAspect = Math.min(aspect, 0.68);
  const zCam = desiredHalfWidth / (tanHalfV * effectiveAspect);
  const distFront = zCam / Math.cos(alphaBelow);

  const camY = 0.18 + distFront * Math.sin(pitchFront);
  const camZ = SELECT_HAND_Z + distFront * Math.cos(pitchFront);

  gameplayCamPos.set(0, camY, camZ);
  gameplayCamLook.set(
    0,
    camY - 17 * Math.sin(camPitch),
    camZ - 17 * Math.cos(camPitch)
  );

  homeCamPos.set(0, 2.30, SELECT_HAND_Z + 2.75);
  homeCamLook.set(0, 0.85, SELECT_HAND_Z - 1.2);

  if (!introSwoopActive && phase !== 'home' && phase !== 'onboarding') {
    camera.position.copy(gameplayCamPos);
    camera.lookAt(gameplayCamLook);
  }
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setSize(w, h);
}
updateCameraForAspect();

// --- Lightweight 2-Light Warm Golden Setup ---
const hemiLight = new THREE.HemisphereLight(0xffe5b8, 0x91572b, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffd28f, 1.52);
sunLight.position.set(-4.0, 12.0, 6.2);
sunLight.castShadow = false;
scene.add(sunLight);

const sceneLights = {
  hemi: hemiLight,
  sun: sunLight,
  points: []
};

// --- Kitchen & Foreground Burger Stack Anchor ---
let kitchen = null;

const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.14, SELECT_HAND_Z);
chefHandGroup.visible = false;
scene.add(chefHandGroup);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.02;
chefHandGroup.add(activeStackGroup);

// --- Pooled 3D Particle Bursts + Slash & Sear-Pop VFX ---
const PARTICLE_POOL_SIZE = 54;
const burstGeo = new THREE.SphereGeometry(0.068, 5, 5);
const particlePool = [];
for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(burstGeo, mat);
  mesh.visible = false;
  scene.add(mesh);
  particlePool.push({
    mesh,
    active: false,
    vx: 0,
    vy: 0,
    vz: 0,
    gravity: 7.5,
    life: 0,
    maxLife: 0.45
  });
}

const slashGeo = new THREE.RingGeometry(0.38, 0.54, 16, 1, 0, Math.PI * 0.85);
const slashPool = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(slashGeo, mat);
  mesh.visible = false;
  scene.add(mesh);
  slashPool.push({ mesh, active: false, life: 0, maxLife: 0.18, startRotZ: 0 });
}

const popRingGeo = new THREE.RingGeometry(0.32, 0.48, 18);
popRingGeo.rotateX(-Math.PI / 2);
const popRingPool = [];
for (let i = 0; i < 4; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(popRingGeo, mat);
  mesh.visible = false;
  scene.add(mesh);
  popRingPool.push({ mesh, active: false, life: 0, maxLife: 0.24 });
}

function spawn3DBurst(originVec3, colorHex, count = 8, spread = 1.6) {
  let spawned = 0;
  for (let i = 0; i < particlePool.length && spawned < count; i++) {
    const p = particlePool[i];
    if (p.active) continue;

    const ang = (spawned / count) * Math.PI * 2 + Math.random() * 0.5;
    const spd = (0.7 + Math.random() * 0.85) * spread;

    p.active = true;
    p.life = 0;
    p.maxLife = 0.34 + Math.random() * 0.16;
    p.gravity = 7.5;
    p.vx = Math.cos(ang) * spd;
    p.vy = 1.8 + Math.random() * 1.7;
    p.vz = Math.sin(ang) * spd;

    p.mesh.material.color.setHex(colorHex);
    p.mesh.material.opacity = 0.96;
    p.mesh.scale.setScalar(1);
    p.mesh.position.copy(originVec3);
    p.mesh.position.y += 0.14;
    p.mesh.visible = true;
    spawned += 1;
  }
}

function spawnSauceStreamBurst(originVec3, colorHex, count = 10) {
  let spawned = 0;
  for (let i = 0; i < particlePool.length && spawned < count; i++) {
    const p = particlePool[i];
    if (p.active) continue;

    const ang = Math.random() * Math.PI * 2;
    const spd = 0.25 + Math.random() * 0.55;

    p.active = true;
    p.life = 0;
    p.maxLife = 0.24 + Math.random() * 0.12;
    p.gravity = 9.5;
    p.vx = Math.cos(ang) * spd;
    p.vy = -1.8 - Math.random() * 1.4;
    p.vz = Math.sin(ang) * spd;

    p.mesh.material.color.setHex(colorHex);
    p.mesh.material.opacity = 0.98;
    p.mesh.scale.setScalar(0.95);
    p.mesh.position.copy(originVec3);
    p.mesh.visible = true;
    spawned += 1;
  }
}

function spawnSlashVfx(originVec3, tintHex = 0xffffff) {
  const slot = slashPool.find((s) => !s.active) || slashPool[0];
  slot.active = true;
  slot.life = 0;
  slot.maxLife = 0.19;
  slot.startRotZ = -0.95 + (Math.random() - 0.5) * 0.4;

  slot.mesh.position.copy(originVec3);
  slot.mesh.position.y += 0.26;
  slot.mesh.rotation.set(0.55, (Math.random() - 0.5) * 0.4, slot.startRotZ);
  slot.mesh.scale.setScalar(0.55);
  slot.mesh.material.color.setHex(0xffffff).lerp(new THREE.Color(tintHex), 0.35);
  slot.mesh.material.opacity = 0.98;
  slot.mesh.visible = true;
}

function spawnPopRingVfx(originVec3, colorHex = 0xfde047) {
  const slot = popRingPool.find((r) => !r.active) || popRingPool[0];
  slot.active = true;
  slot.life = 0;
  slot.maxLife = 0.25;

  slot.mesh.position.copy(originVec3);
  slot.mesh.position.y += 0.08;
  slot.mesh.scale.setScalar(0.45);
  slot.mesh.material.color.setHex(colorHex);
  slot.mesh.material.opacity = 0.90;
  slot.mesh.visible = true;
}

function hideAllParticles() {
  for (const p of particlePool) {
    p.active = false;
    p.mesh.visible = false;
  }
  for (const s of slashPool) {
    s.active = false;
    s.mesh.visible = false;
  }
  for (const r of popRingPool) {
    r.active = false;
    r.mesh.visible = false;
  }
}

function triggerCameraShake(amount = 0.14) {
  cameraShake = Math.max(cameraShake, amount);
}

// --- Render Loop Lifecycle (30 FPS Menu / 60 FPS Gameplay / 0 FPS Paused or Background) ---
function shouldRenderLoopRun() {
  return !document.hidden && phase !== 'paused';
}

function startRenderLoop() {
  if (rafId !== null || !shouldRenderLoopRun()) return;
  lastRenderTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

function stopRenderLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopRenderLoop();
    if (phase === 'playing') {
      openPauseMenu();
    } else {
      soundEngine.setPaused(true);
    }
  } else {
    if (phase !== 'paused') {
      soundEngine.setPaused(false);
      startRenderLoop();
    }
  }
});

// --- Chapter 3D Architecture, Theme & HDRI Switcher ---
function applyThemeForGameplay(levelNumber, themeKey) {
  if (!kitchen) return;
  // Visually distinguish Dino Diner (warm Food Truck / Brick) vs Robot Cyber Diner (Chrome Neon)
  if (themeKey === 'robot') {
    const ch = CHAPTERS.find((c) => c.id === 2) || CHAPTERS[0];
    const title = getLang() === 'tr' ? 'ROBOT SİBER DİNER' : 'ROBOT CYBER DINER';
    kitchen.applyTheme(ch.id, ch.arch, ch.theme, title, scene, sceneLights);
    applyHdriForChapter(ch.id);
    return;
  }
  if (themeKey === 'dino') {
    const ch = CHAPTERS.find((c) => c.id === 1) || CHAPTERS[0];
    const title = getLang() === 'tr' ? 'DİNO BURGER DİNER' : 'DINO BURGER DINER';
    kitchen.applyTheme(ch.id, ch.arch, ch.theme, title, scene, sceneLights);
    applyHdriForChapter(ch.id);
    return;
  }
  applyChapterThemeForLevel(levelNumber);
}

function applyChapterThemeForLevel(levelNumber) {
  if (!kitchen) return;
  const ch = getChapterForLevel(levelNumber);
  kitchen.applyTheme(ch.id, ch.arch, ch.theme, tChapter(ch.id), scene, sceneLights);
  applyHdriForChapter(ch.id);
}

function applyChapterThemeById(chapterId) {
  if (!kitchen) return;
  const ch = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
  kitchen.applyTheme(ch.id, ch.arch, ch.theme, tChapter(ch.id), scene, sceneLights);
  applyHdriForChapter(ch.id);
}

// --- Live Counter Helpers ---
function getActiveSeat() {
  if (customerSeats.length === 0) return null;
  const found = customerSeats.find((s) => s.id === activeSeatId && s.mood !== 'happy');
  if (found) return found;
  const fallback = customerSeats.find((s) => s.mood !== 'happy') || null;
  activeSeatId = fallback ? fallback.id : null;
  return fallback;
}

function getNextBurgerSeat() {
  const active = getActiveSeat();
  if (active && !active.burgerDone) return active;
  const waitingBurger = customerSeats
    .filter((s) => s.mood !== 'happy' && !s.burgerDone)
    .sort((a, b) => a.patience - b.patience);
  return waitingBurger[0] || null;
}

function getLowestPatienceSeconds() {
  const waiting = customerSeats.filter((s) => s.mood !== 'happy');
  if (waiting.length === 0) return levelPlan?.basePatience || 45;
  let minP = Infinity;
  for (let i = 0; i < waiting.length; i++) {
    if (waiting[i].patience < minP) minP = waiting[i].patience;
  }
  return Number.isFinite(minP) ? minP : 30;
}

function buildOrderForSeat(levelConfig, plan, avoidTitleKey = '') {
  const order = generateLevelOrder(levelConfig, { avoidTitleKey });
  if (plan.isBoss) {
    const reqs = order.requirements.map((r) => ({ ...r }));
    if (reqs.length > 0 && reqs[0].target < 2) {
      reqs[0].target = 2;
    }
    const used = new Set(reqs.map((r) => r.key));
    const extraCandidates = (order.pool || []).filter((k) => !used.has(k));
    let toAdd = 2;
    while (toAdd > 0 && extraCandidates.length > 0 && reqs.length < 6) {
      const idx = Math.floor(Math.random() * extraCandidates.length);
      const pick = extraCandidates.splice(idx, 1)[0];
      reqs.push({ key: pick, target: 1 });
      toAdd -= 1;
    }
    order.requirements = reqs;
  }
  return order;
}

function syncCounterUI() {
  if (phase !== 'playing' && phase !== 'paused' && phase !== 'winning' && phase !== 'failing') {
    showCustomerCounter(false);
    return;
  }

  const active = getActiveSeat();
  const layersForActive = active ? active.layers : ['bottomBun'];

  if (gameMode === 'endless') {
    hudLevelEl.textContent = t('hudEndless', { count: ordersCompletedInRun + 1 });
  } else {
    hudLevelEl.textContent = t('hudLevel', { level: currentLevelConfig.level });
  }

  renderCustomerCounter({
    seats: customerSeats,
    activeSeatId: active ? active.id : null,
    themeKey: levelPlan.themeKey,
    isBoss: levelPlan.isBoss,
    completedCount: ordersCompletedInRun,
    totalOrders: levelPlan.totalOrders,
    gameMode,
    getOrderProgressFn: getOrderProgress,
    currentBurgerLayers: layersForActive
  });

  const anyDrinkNeeded =
    levelPlan.drinkChance > 0 ||
    levelPlan.bossDrinks > 0 ||
    customerSeats.some((s) => s.drinksNeeded > 0);

  renderDrinkStation({
    themeKey: levelPlan.themeKey,
    state: drinkState,
    fillProgress: drinkFillProgress,
    visible: anyDrinkNeeded && phase === 'playing'
  });
}

function rebuildHandStackFromLayers(layers) {
  clearBurgerStackGroup();
  if (!layers || layers.length === 0) return;

  for (let i = 0; i < layers.length; i++) {
    const piece = createFoodMesh(layers[i], { withShadow: true, stacked: true });
    piece.position.y = activeStackHeight;
    activeStackGroup.add(piece);

    stackLayerEntries.push({
      mesh: piece,
      baseY: activeStackHeight,
      height: piece.userData.layerHeight,
      impact: i === layers.length - 1 ? 0.55 : 0,
      phase: i * 0.7
    });
    activeStackHeight += piece.userData.layerHeight;
  }
}

function syncHandToActiveSeat() {
  const active = getActiveSeat();
  if (!active || active.burgerDone) {
    clearBurgerStackGroup();
    return;
  }
  rebuildHandStackFromLayers(active.layers);
}

function spawnNextCustomerSeat() {
  if (customerSeats.length >= levelPlan.maxSeats) return false;
  if (gameMode === 'campaign' && ordersSpawnedInRun >= levelPlan.totalOrders) return false;

  const seatOrder = buildOrderForSeat(currentLevelConfig, levelPlan, lastOrderTitleKey);
  lastOrderTitleKey = seatOrder.titleKey;

  let drinksNeeded = 0;
  if (levelPlan.isBoss) {
    drinksNeeded = levelPlan.bossDrinks || 2;
  } else if (levelPlan.drinkChance >= 1) {
    drinksNeeded = 1;
  } else if (levelPlan.drinkChance > 0 && Math.random() < levelPlan.drinkChance) {
    drinksNeeded = 1;
  }

  const maxPatience = levelPlan.basePatience + (drinksNeeded > 0 ? 6 : 0);
  const newSeat = {
    id: ++seatIdCounter,
    order: seatOrder,
    layers: ['bottomBun'],
    burgerDone: false,
    drinksNeeded,
    drinksServed: 0,
    patience: maxPatience,
    maxPatience,
    mood: 'idle',
    leaveTimer: 0
  };

  ordersSpawnedInRun += 1;
  customerSeats.push(newSeat);

  if (!activeSeatId || !customerSeats.some((s) => s.id === activeSeatId && s.mood !== 'happy')) {
    activeSeatId = newSeat.id;
    syncHandToActiveSeat();
  }

  syncCounterUI();
  return true;
}

function handleSeatSelect(seatId) {
  if (phase !== 'playing') return;
  const target = customerSeats.find((s) => s.id === seatId && s.mood !== 'happy');
  if (!target) return;

  // If the drink is ready and the tapped customer needs a drink, serve them directly!
  if (drinkState === 'ready' && target.drinksServed < target.drinksNeeded) {
    serveDrinkToSeat(target);
    if (!target.burgerDone) {
      activeSeatId = target.id;
      syncHandToActiveSeat();
    }
    syncCounterUI();
    return;
  }

  if (activeSeatId !== target.id) {
    activeSeatId = target.id;
    syncHandToActiveSeat();
    syncCounterUI();
  }
}

function serveDrinkToSeat(targetSeat) {
  if (!targetSeat || targetSeat.mood === 'happy') return false;

  drinkState = 'idle';
  drinkFillProgress = 0;
  targetSeat.drinksServed += 1;
  targetSeat.patience = Math.min(targetSeat.maxPatience + 8, targetSeat.patience + DRINK_PATIENCE_BONUS);

  spawnDrinkFlyAnimation(levelPlan.themeKey, targetSeat.id);
  soundEngine.playRequirementHit(Math.min(6, catchStreak));
  const drinkPts = Math.round(140 * (activeBuffs.turboRemaining > 0 ? 2 : 1));
  addScore(drinkPts);

  const isTr = getLang() === 'tr';
  spawnFloatText(`🥤 +${DRINK_PATIENCE_BONUS}s  +${drinkPts}`, 'gold');

  if (targetSeat.burgerDone && targetSeat.drinksServed >= targetSeat.drinksNeeded) {
    completeCustomerOrder(targetSeat, isTr ? 'Harika menü!' : 'Awesome combo!');
  } else {
    syncCounterUI();
  }
  return true;
}

function handleDrinkStationTap() {
  if (phase !== 'playing') return;

  if (drinkState === 'idle') {
    drinkState = 'pouring';
    drinkFillProgress = 0;
    syncCounterUI();
    return;
  }

  if (drinkState === 'pouring') {
    return;
  }

  if (drinkState === 'ready') {
    const active = getActiveSeat();
    let recipient = null;
    if (active && active.drinksServed < active.drinksNeeded) {
      recipient = active;
    } else {
      const thirsty = customerSeats
        .filter((s) => s.mood !== 'happy' && s.drinksServed < s.drinksNeeded)
        .sort((a, b) => a.patience - b.patience);
      recipient = thirsty[0] || null;
    }

    if (!recipient) {
      const isTr = getLang() === 'tr';
      spawnFloatText(isTr ? 'İçecek bekleyen yok' : 'No drink needed', 'muted');
      return;
    }

    serveDrinkToSeat(recipient);
  }
}

function getSeatServeWorldPos(seatId) {
  const idx = customerSeats.findIndex((s) => s.id === seatId);
  const count = Math.max(1, customerSeats.length);
  const spreadX = count === 1 ? 0 : count === 2 ? (idx === 0 ? -1.45 : 1.45) : (idx - 1) * 1.75;
  return new THREE.Vector3(spreadX, 2.35, -3.2);
}

function completeCustomerOrder(seat, quote) {
  if (!seat || seat.mood === 'happy') return;

  seat.mood = 'happy';
  seat.leaveTimer = 0.85;
  ordersCompletedInRun += 1;

  // Reward remaining waiting customers with +15s patience bonus
  customerSeats.forEach((other) => {
    if (other.id !== seat.id && other.mood !== 'happy') {
      other.patience = Math.min(other.maxPatience + 10, other.patience + BURGER_PATIENCE_BONUS);
    }
  });

  const scoreMultiplier = activeBuffs.turboRemaining > 0 ? 2 : 1;

  if (gameMode === 'endless') {
    const bonusPts = calculateServeBonus(seat.patience, scoreMultiplier, {
      isEndless: true,
      waveNumber: ordersCompletedInRun
    });
    addScore(bonusPts);
    soundEngine.playEndlessWaveUp();
    spawnFloatText(`🍔 #${ordersCompletedInRun}  +${bonusPts}`, 'gold');
    showCustomerBubble(quote, 'good');

    // Escalate wave & alternate Dino/Robot every 5 endless orders
    currentLevelConfig = getEndlessWaveConfig(ordersCompletedInRun + 1);
    const nextTheme = Math.floor(ordersCompletedInRun / 5) % 2 === 0 ? 'dino' : 'robot';
    if (levelPlan.themeKey !== nextTheme) {
      levelPlan = { ...levelPlan, themeKey: nextTheme };
      applyThemeForGameplay(currentLevelConfig.level, nextTheme);
    }

    if (activeSeatId === seat.id) {
      const next = customerSeats.find((s) => s.id !== seat.id && s.mood !== 'happy') || null;
      activeSeatId = next ? next.id : null;
      syncHandToActiveSeat();
    }
    syncCounterUI();
    return;
  }

  // Campaign Mode: Check if all orders for this level are served
  if (ordersCompletedInRun >= levelPlan.totalOrders) {
    phase = 'winning';
    const remSec = Math.max(0, seat.patience);
    const serveBonus = calculateServeBonus(remSec, scoreMultiplier, { isFinalBurger: true });
    addScore(serveBonus);

    soundEngine.setUrgent(false);
    soundEngine.setTurbo(false);
    activeBuffs.turboRemaining = 0;
    activeBuffs.cleanRemaining = 0;
    updateBuffPillsUI();
    if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

    clearBurgerStackGroup();
    syncCounterUI();

    soundEngine.playLevelWin();
    spawnFloatText(`${t('orderUp')} +${serveBonus}`, 'gold');
    showCustomerBubble(quote, 'good');

    const resultInfo = markLevelCompleted(currentLevelConfig, remSec, runScore);
    progress = resultInfo.progress;

    const theme = CUSTOMER_THEMES[levelPlan.themeKey] || CUSTOMER_THEMES.dino;
    const isTr = getLang() === 'tr';
    const reasonStr = levelPlan.isBoss
      ? (isTr ? `Boss ${theme.nameTr} bayıldı!` : `Boss ${theme.nameEn} loved it!`)
      : (isTr
          ? `${ordersCompletedInRun}/${levelPlan.totalOrders} ${theme.nameTr} mutlu ayrıldı!`
          : `${ordersCompletedInRun}/${levelPlan.totalOrders} ${theme.nameEn}s left happy!`);

    endScreenTimeout = setTimeout(() => {
      openCampaignResultModal(true, reasonStr, resultInfo, false);
    }, 820);
    return;
  }

  // Mid-level customer satisfied -> keep playing
  const midBonus = calculateServeBonus(seat.patience, scoreMultiplier, { isFinalBurger: false });
  addScore(midBonus);
  soundEngine.playEndlessWaveUp();
  spawnFloatText(`✓ ${ordersCompletedInRun}/${levelPlan.totalOrders}  +${BURGER_PATIENCE_BONUS}s`, 'gold');
  showCustomerBubble(quote, 'good');

  if (activeSeatId === seat.id) {
    const next = customerSeats
      .filter((s) => s.id !== seat.id && s.mood !== 'happy')
      .sort((a, b) => a.patience - b.patience)[0] || null;
    activeSeatId = next ? next.id : null;
    syncHandToActiveSeat();
  }
  seatSpawnDelay = Math.min(seatSpawnDelay, 0.75);
  syncCounterUI();
}

// --- Full Live Language Application (TR <-> EN) ---
function rebuildActiveBeltLabelsForLanguage() {
  clearFoodTemplateCache();
  for (let i = 0; i < activeFallingItems.length; i++) {
    const it = activeFallingItems[i];
    if (it.isJoker) continue;
    const oldMesh = it.mesh;
    const freshMesh = createFoodMesh(it.type, { withShadow: true, stacked: false });
    freshMesh.position.copy(oldMesh.position);
    freshMesh.rotation.copy(oldMesh.rotation);

    const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
    hitMesh.position.y = 0.30;
    hitMesh.userData.itemRef = it;
    freshMesh.add(hitMesh);

    scene.remove(oldMesh);
    scene.add(freshMesh);
    it.mesh = freshMesh;
    it.hitMesh = hitMesh;
  }
}

function applyLanguageToDOM() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = lang === 'tr' ? 'Burger Mutfağı 3D' : 'Burger Kitchen 3D';

  splashKicker.textContent = t('welcomeTo');
  splashTitle.textContent = t('gameTitle');

  onbBadge.textContent = t('onboardingBadge');
  onbTitle.textContent = t('onboardingTitle');
  onbSubtitle.textContent = t('onboardingSubtitle');
  onbSelectTitle.textContent = t('ctrlSelectTitle');
  onbSelectDesc.textContent = t('ctrlSelectDesc');
  onbSlideTitle.textContent = t('ctrlSlideTitle');
  onbSlideDesc.textContent = t('ctrlSlideDesc');
  btnOnbStart.textContent = t('onboardingStart');
  btnOnbLangTr.classList.toggle('active', lang === 'tr');
  btnOnbLangEn.classList.toggle('active', lang === 'en');

  homeTitle.innerHTML = lang === 'tr'
    ? 'BURGER<br /><span>MUTFAĞI</span>'
    : 'BURGER<br /><span>KITCHEN</span>';
  btnHomeLevels.textContent = t('homeLevelsBtn');
  btnHomeEndless.textContent = t('homeEndlessBtn');

  levelsBadge.textContent = t('levelsBadge');
  levelsTitle.textContent = t('levelsTitle');

  pauseTitle.textContent = t('pauseTitle');
  btnResume.textContent = t('btnResume');
  btnPauseRestart.textContent = t('btnRestart');
  btnPauseSettings.textContent = t('btnSettings');
  btnPauseHome.textContent = t('btnMainMenu');

  settingsBadge.textContent = t('settingsBadge');
  settingsTitle.textContent = t('settingsTitle');
  lblSettingLang.textContent = t('settingLang');
  lblSettingMusic.textContent = t('settingMusic');
  lblSettingSfx.textContent = t('settingSfx');
  lblSettingControls.textContent = t('settingControls');
  lblSettingHaptics.textContent = t('settingHaptics');
  btnCtrlSelect.textContent = t('ctrlSelectBtn');
  btnCtrlSlide.textContent = t('ctrlSlideBtn');
  btnCloseSettings.textContent = t('btnDone');
  btnResetProgress.textContent = t('btnResetProgress');
  btnLangTr.classList.toggle('active', lang === 'tr');
  btnLangEn.classList.toggle('active', lang === 'en');

  lblStatScore.textContent = t('statScore');
  lblStatBest.textContent = t('statBestScore');
  lblStatSpeed.textContent = t('statSpeed');
  btnResultRevive.textContent = t('btnReviveAd');

  syncSettingsUI();
  updateControlModeVisuals();
  refreshHomeText();
  refreshIngredientsGuideLanguage();
  updateBuffPillsUI();

  if (phase === 'playing' || phase === 'paused') {
    applyThemeForGameplay(currentLevelConfig.level, levelPlan.themeKey);
    if (gameMode === 'endless') {
      pauseLevelBadge.textContent = t('pauseEndlessBadge', { count: ordersCompletedInRun + 1 });
    } else {
      currentLevelConfig = getLevelConfig(currentLevelConfig.level);
      pauseLevelBadge.textContent = t('pauseBadge', {
        level: currentLevelConfig.level,
        chapter: levelPlan.themeKey === 'robot' ? 'ROBOT DINER' : 'DINO DINER'
      });
    }
    syncCounterUI();
    if (phase === 'paused') renderer.render(scene, camera);
  } else {
    const previewPlan = getLevelCustomerPlan(lastPlayedLevel || 1, 'campaign');
    applyThemeForGameplay(lastPlayedLevel || 1, previewPlan.themeKey);
  }

  if (!modalLevels.classList.contains('hidden')) renderLevelsModal();
}

function refreshHomeText() {
  const displayLvl = Math.max(1, Math.min(TOTAL_LEVELS, lastPlayedLevel || progress.unlockedLevel));
  const previewPlan = getLevelCustomerPlan(displayLvl, 'campaign');
  const theme = CUSTOMER_THEMES[previewPlan.themeKey] || CUSTOMER_THEMES.dino;
  const isTr = getLang() === 'tr';
  const totalStars = getTotalStars(progress);

  homeProgressPill.textContent = t('homeProgress', {
    level: DEV_UNLOCK_ALL_LEVELS ? TOTAL_LEVELS : progress.unlockedLevel,
    total: TOTAL_LEVELS
  });
  homeStarsPill.textContent = t('homeStars', { earned: totalStars, max: MAX_STARS });
  homeChapterTag.textContent = isTr
    ? `🦖 ${theme.nameTr.toUpperCase()} DİNER • BÖLÜM ${displayLvl}`
    : `🦖 ${theme.nameEn.toUpperCase()} DINER • LEVEL ${displayLvl}`;
  btnHomePlay.textContent = t('homePlayBtn', { level: displayLvl });
}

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
  setTimeout(() => el.remove(), 880);
}

function showCustomerBubble(quote, mood = 'good') {
  customerBubble.textContent = `"${quote}"`;
  customerBubble.className = mood;
  customerBubble.classList.remove('hidden');
  if (bubbleTimeout) clearTimeout(bubbleTimeout);
  bubbleTimeout = setTimeout(() => customerBubble.classList.add('hidden'), 1800);
}

function addScore(points) {
  if (!points || points <= 0) return;
  runScore += points;
  hudScoreEl.textContent = runScore.toLocaleString();
  hudScorePill.classList.remove('score-bump');
  void hudScorePill.offsetWidth;
  hudScorePill.classList.add('score-bump');
}

function updateControlModeVisuals() {
  const isSlide = settings.controlMode === 'slide';
  controlHintEl.textContent = isSlide ? t('hintSlide') : t('hintSelect');

  if (!isSlide) {
    targetHandX = 0;
  }
  if (kitchen && kitchen.laneHighlightMesh) {
    kitchen.laneHighlightMesh.visible = isSlide && phase === 'playing';
  }
}

// --- Platform Belt Joker Buffs ---
function resetBuffs() {
  activeBuffs.turboRemaining = 0;
  activeBuffs.cleanRemaining = 0;
  soundEngine.setTurbo(false);
  updateBuffPillsUI();
}

function updateBuffPillsUI() {
  const turboOn = activeBuffs.turboRemaining > 0 && phase === 'playing';
  const cleanOn = activeBuffs.cleanRemaining > 0 && phase === 'playing';

  hudX2Badge.classList.toggle('hidden', !turboOn);
  pillJokerTurbo.classList.toggle('hidden', !turboOn);
  if (turboOn) {
    pillJokerTurbo.textContent = t('jokerTurboPill', { sec: Math.ceil(activeBuffs.turboRemaining) });
  }

  pillJokerClean.classList.toggle('hidden', !cleanOn);
  if (cleanOn) {
    pillJokerClean.textContent = t('jokerCleanPill', { sec: Math.ceil(activeBuffs.cleanRemaining) });
  }

  effectOverlay.classList.toggle('turbo-on', turboOn);
  effectOverlay.classList.toggle('clean-on', cleanOn);
}

function isBadForAllSeats(itemType) {
  const waiting = customerSeats.filter((s) => s.mood !== 'happy' && !s.burgerDone);
  if (waiting.length === 0) return false;
  return waiting.every((s) => isBadForOrder(s.order, itemType));
}

function triggerBeltJokerPickup(jokerType, worldPos) {
  if (phase !== 'playing') return;
  const burstOrigin = worldPos ? worldPos.clone() : new THREE.Vector3(handX, 0.5, currentHandZ);

  if (jokerType === 'jokerTime') {
    customerSeats.forEach((s) => {
      if (s.mood !== 'happy') {
        s.patience = Math.min(s.maxPatience + 10, s.patience + JOKER_TIME_BONUS);
      }
    });
    soundEngine.playJokerTime();
    spawnFloatText(t('jokerTimeFloat'), 'gold');
    spawn3DBurst(burstOrigin, 0x4ade80, 12, 1.8);
    updateCustomerPatienceUI(customerSeats, levelPlan.themeKey);
  } else if (jokerType === 'jokerTurbo') {
    activeBuffs.turboRemaining = JOKER_TURBO_DURATION;
    soundEngine.playJokerTurbo();
    soundEngine.setTurbo(true);
    spawnFloatText(t('jokerTurboFloat'), 'gold');
    spawn3DBurst(burstOrigin, 0xfacc15, 12, 1.9);
  } else if (jokerType === 'jokerClean') {
    activeBuffs.cleanRemaining = JOKER_CLEAN_DURATION;
    soundEngine.playJokerClean();
    spawnFloatText(t('jokerCleanFloat'), 'joker');
    spawn3DBurst(burstOrigin, 0x22d3ee, 12, 1.9);

    let zapped = 0;
    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const it = activeFallingItems[i];
      if (isBadForAllSeats(it.type)) {
        spawn3DBurst(it.mesh.position, 0x22d3ee, 8, 1.6);
        scene.remove(it.mesh);
        activeFallingItems.splice(i, 1);
        zapped += 1;
      }
    }
    if (zapped > 0) triggerCameraShake(0.12);
  }

  updateBuffPillsUI();
}

function getEffectiveBeltSpeed() {
  const base = currentLevelConfig.beltSpeed;
  if (activeBuffs.turboRemaining > 0) {
    return Math.min(MAX_TURBO_BELT_SPEED, base * 2.0);
  }
  return base;
}

// --- Clear Foreground Burger ---
function clearBurgerStackGroup() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackGroup.position.set(0, 0, 0);
  activeStackGroup.rotation.set(0, 0, 0);
  activeStackGroup.scale.set(1, 1, 1);
  activeStackHeight = 0.02;
  stackLayerEntries = [];
  stackInertiaX = 0;
  stackInertiaVelX = 0;
  chefHandGroup.add(activeStackGroup);
}

// --- Calm, Weighty Stack Wobble, Depth Ordering & Slide-Mode Inertia Physics ---
function triggerDominoRipple() {
  const n = stackLayerEntries.length;
  for (let i = 0; i < n; i++) {
    const distFromTop = (n - 1) - i;
    if (distFromTop <= 3) {
      const strength = Math.pow(0.60, distFromTop);
      stackLayerEntries[i].impact = Math.max(stackLayerEntries[i].impact, strength);
    }
  }
}

function updateStackWobblePhysics(dt, elapsed, handVelX) {
  const n = stackLayerEntries.length;
  if (n === 0) return;

  const targetLean = THREE.MathUtils.clamp(-handVelX * 0.035, -0.22, 0.22);
  const springAccel = (targetLean - stackInertiaX) * 26 - stackInertiaVelX * 8.5;
  stackInertiaVelX += springAccel * dt;
  stackInertiaX += stackInertiaVelX * dt;

  const tallness = Math.max(0, (n - 3) / 7);

  let runningY = 0.02;
  for (let i = 0; i < n; i++) {
    const entry = stackLayerEntries[i];
    const m = entry.mesh;
    const isSprite = Boolean(m.userData.isStackSprite);

    if (entry.impact > 0.001) {
      entry.impact = Math.max(0, entry.impact - dt * 3.6);
    }
    const squash = Math.sin(entry.impact * Math.PI) * 0.11;
    m.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);

    const heightRatio = i / Math.max(1, n - 1);
    const curve = heightRatio * heightRatio;

    const swayAmp = tallness * 0.024 * curve;
    const swayX = Math.sin(elapsed * 1.45 + i * 0.28) * swayAmp;
    const swayZ = Math.cos(elapsed * 1.20 + i * 0.32) * (swayAmp * (isSprite ? 0.12 : 0.35));
    const inertiaOffsetX = stackInertiaX * curve * 0.26;

    const zLayerStep = i * 0.012;

    m.position.x = swayX + inertiaOffsetX;
    m.position.z = zLayerStep + swayZ;
    m.position.y = runningY;

    m.rotation.z = -(swayX + inertiaOffsetX) * 0.28;
    m.rotation.x = isSprite ? 0 : swayZ * 0.25;

    runningY += entry.height * (1 - squash * 0.25);
  }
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
    duration: isTrash ? 0.54 : 0.48,
    isTrash
  });
}

function clearStarTimers() {
  starRevealTimers.forEach((id) => clearTimeout(id));
  starRevealTimers = [];
}

function clearLevelEntities() {
  if (endScreenTimeout) {
    clearTimeout(endScreenTimeout);
    endScreenTimeout = null;
  }
  hideDestructionOverlay();
  clearStarTimers();
  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];
  flyingAnimations.forEach((a) => scene.remove(a.mesh));
  flyingAnimations = [];
  hideAllParticles();
  effectOverlay.classList.remove('turbo-on', 'clean-on');
}

// --- 4-Lane Anti-Clumping, Platform-Joker & Cleanse-Aware Spawner ---
const hitSphereGeo = new THREE.SphereGeometry(0.94, 6, 6);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  const targetSeat = getNextBurgerSeat();
  if (!targetSeat) return;

  const candidateLanes = [0, 1, 2, 3].filter((idx) => {
    const hasRecentInLane = activeFallingItems.some(
      (it) => it.laneIdx === idx && it.mesh.position.z < SPAWN_Z + 1.85
    );
    return !hasRecentInLane;
  });

  const pool = candidateLanes.length > 0 ? candidateLanes : [0, 1, 2, 3];
  const filteredPool = pool.filter((idx) => idx !== lastSpawnLane);
  const finalLanePool = filteredPool.length > 0 ? filteredPool : pool;
  const laneIdx = finalLanePool[Math.floor(Math.random() * finalLanePool.length)];
  lastSpawnLane = laneIdx;

  const activeNearTopKeys = activeFallingItems
    .filter((it) => it.mesh.position.z < -3.2)
    .map((it) => it.type);
  const activeBeltKeys = activeFallingItems.map((it) => it.type);

  const type = pickNextSpawnIngredient({
    levelConfig: currentLevelConfig,
    order: targetSeat.order,
    addedKeys: targetSeat.layers,
    recentHistory: recentSpawnHistory,
    activeNearTopKeys,
    activeBeltKeys,
    cleanActive: activeBuffs.cleanRemaining > 0,
    turboActive: activeBuffs.turboRemaining > 0,
    levelTimer: getLowestPatienceSeconds(),
    jokerSpawnAllowed: jokerCooldown <= 0
  });

  if (isJokerKey(type)) {
    jokerCooldown = 11.5;
  } else {
    recentSpawnHistory.push(type);
    if (recentSpawnHistory.length > 10) recentSpawnHistory.shift();
  }

  const mesh = createFoodMesh(type, { withShadow: true, stacked: false });
  mesh.position.set(LANES[laneIdx], 1.62, SPAWN_Z);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = isJokerKey(type) ? 0.36 : 0.30;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
    isJoker: isJokerKey(type),
    mesh,
    hitMesh,
    laneIdx,
    vy: 0,
    tipping: false,
    pitch: 0
  };
  hitMesh.userData.itemRef = itemObj;
  activeFallingItems.push(itemObj);
}

// --- Market-to-Burger Launch Helpers ---
function launchItemArrivalAnimation(item, fromSlideCatch = false) {
  if (item.mesh.userData.contactShadow) {
    item.mesh.userData.contactShadow.visible = false;
  }

  const meta = getArrivalEffectMeta(item.type);

  if (meta.kind === 'squeeze') {
    magnetAnimations.push({
      item,
      kind: 'squeeze',
      colorHex: meta.colorHex,
      start: item.mesh.position.clone(),
      t: fromSlideCatch ? 0.30 : 0,
      duration: fromSlideCatch ? 0.30 : 0.34,
      fxFired: false,
      landed: false
    });
    return;
  }

  if (fromSlideCatch) {
    const landPos = new THREE.Vector3(handX, 0.16 + activeStackHeight, currentHandZ);
    if (meta.kind === 'slice') {
      spawnSlashVfx(landPos, meta.colorHex);
      spawn3DBurst(landPos, meta.colorHex, 7, 1.4);
    } else if (meta.kind === 'sear') {
      spawnPopRingVfx(landPos, meta.colorHex);
      spawn3DBurst(landPos, meta.colorHex, 6, 1.2);
    }
    scene.remove(item.mesh);
    handleIngredientLanded(item);
    return;
  }

  magnetAnimations.push({
    item,
    kind: meta.kind,
    colorHex: meta.colorHex,
    start: item.mesh.position.clone(),
    t: 0,
    duration: 0.22,
    fxFired: false,
    landed: false
  });
}

function handleSelectItemTap(item) {
  const idx = activeFallingItems.indexOf(item);
  if (idx !== -1) activeFallingItems.splice(idx, 1);

  if (item.isJoker) {
    const pos = item.mesh.position.clone();
    scene.remove(item.mesh);
    triggerBeltJokerPickup(item.type, pos);
    return;
  }

  // If the current active seat only needs a drink, auto-switch to a seat still needing a burger
  const active = getActiveSeat();
  if (active && active.burgerDone) {
    const nextBurger = getNextBurgerSeat();
    if (nextBurger) {
      activeSeatId = nextBurger.id;
      syncHandToActiveSeat();
      syncCounterUI();
    } else {
      scene.remove(item.mesh);
      return;
    }
  }

  launchItemArrivalAnimation(item, false);
}

// --- Wrong Item / Early Top Bun Penalty (-3s on Active Customer's Patience, Keep Burger) ---
function applyWrongItemPenalty(seat, reason, penaltySec = WRONG_PENALTY_SEC) {
  if (phase !== 'playing' || !seat) return;

  catchStreak = 0;
  seat.patience = Math.max(0, seat.patience - penaltySec);
  updateCustomerPatienceUI(customerSeats, levelPlan.themeKey);
  flashSeatPenalty(seat.id);

  soundEngine.playTrashFail();
  triggerCameraShake(0.12);
  spawn3DBurst(new THREE.Vector3(handX, activeStackHeight + 0.16, currentHandZ), 0xef4444, 8, 1.5);
  spawnFloatText(`-${penaltySec}s`, 'bad');
  showCustomerBubble(reason, 'bad');

  if (seat.patience <= 0) {
    triggerDestructionFail(reason, true);
  }
}

// --- Destruction Fail Sequence (Spoiled Hazard OR Customer Runs Out of Patience) ---
function triggerDestructionFail(reason, isTimeout = false) {
  if (phase !== 'playing') return;
  phase = 'failing';
  soundEngine.setUrgent(false);
  soundEngine.setTurbo(false);
  activeBuffs.turboRemaining = 0;
  activeBuffs.cleanRemaining = 0;
  updateBuffPillsUI();
  if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

  hudHeartEl.textContent = isTimeout ? '💥' : '💔';
  hudHeartEl.classList.add('broken');

  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];

  if (isTimeout) {
    soundEngine.playTimeOutFail();
  } else {
    soundEngine.playTrashFail();
  }
  triggerCameraShake(0.32);

  if (kitchen && activeStackGroup.children.length > 0) {
    flingStackTo(kitchen.trashTargetPos, true);
    activeStackGroup = new THREE.Group();
    stackLayerEntries = [];
    chefHandGroup.add(activeStackGroup);
  }

  let endlessSummary = null;
  if (gameMode === 'endless') {
    endlessSummary = recordEndlessRun(ordersCompletedInRun, runScore);
    progress = endlessSummary.progress;
  }

  playDestructionSequence(levelPlan.themeKey, reason, () => {
    if (gameMode === 'endless') {
      openEndlessResultModal(reason, endlessSummary);
    } else {
      openCampaignResultModal(false, reason, null, isTimeout);
    }
  });
}

function handleIngredientLanded(item) {
  if (phase !== 'playing') return;

  if (item.isJoker) {
    triggerBeltJokerPickup(item.type, item.mesh.position);
    return;
  }

  let targetSeat = getActiveSeat();
  if (targetSeat && targetSeat.burgerDone) {
    targetSeat = getNextBurgerSeat();
    if (targetSeat) {
      activeSeatId = targetSeat.id;
      syncHandToActiveSeat();
    }
  }
  if (!targetSeat) return;

  const scoreMultiplier = activeBuffs.turboRemaining > 0 ? 2 : 1;
  const streakBonus = catchStreak >= 1 ? Math.min(125, catchStreak * 25) : 0;
  const evalRes = evaluateIngredientAction(targetSeat.order, targetSeat.layers, item.type, {
    scoreMultiplier,
    streakBonus
  });

  // Duplicate recipe item -> NO penalty, ignore cleanly
  if (evalRes.status === 'duplicate_ignored') {
    soundEngine.playRepeatCatch(true);
    spawn3DBurst(new THREE.Vector3(handX, activeStackHeight + 0.14, currentHandZ), 0xffffff, 5, 1.0);
    spawnFloatText(evalRes.label, 'muted');
    return;
  }

  // Wrong non-recipe item or early Top Bun -> -3s penalty, keep burger intact
  if (evalRes.status === 'wrong_ingredient_penalty' || evalRes.status === 'top_bun_fail') {
    applyWrongItemPenalty(targetSeat, evalRes.reason, evalRes.penaltySec || WRONG_PENALTY_SEC);
    return;
  }

  // Stack piece visually
  const placed = createFoodMesh(item.type, { withShadow: true, stacked: true });
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);

  stackLayerEntries.push({
    mesh: placed,
    baseY: activeStackHeight,
    height: placed.userData.layerHeight,
    impact: 0.85,
    phase: Math.random() * Math.PI * 2
  });
  activeStackHeight += placed.userData.layerHeight;
  triggerDominoRipple();

  // Spoiled / burnt hazard -> Dino/Robot destroys the shop & cancels the whole level!
  if (evalRes.status === 'spoiled_fail') {
    triggerDestructionFail(evalRes.reason, false);
    return;
  }

  targetSeat.layers.push(item.type);
  catchStreak += 1;

  if (evalRes.status === 'top_bun_win') {
    targetSeat.burgerDone = true;
    const servePos = getSeatServeWorldPos(targetSeat.id);
    spawn3DBurst(new THREE.Vector3(handX, activeStackHeight + 0.30, currentHandZ), 0xfde047, 14, 2.0);

    magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
    magnetAnimations = [];

    flingStackTo(servePos, false);
    activeStackGroup = new THREE.Group();
    stackLayerEntries = [];
    activeStackHeight = 0.02;
    chefHandGroup.add(activeStackGroup);

    if (targetSeat.drinksServed >= targetSeat.drinksNeeded) {
      completeCustomerOrder(targetSeat, evalRes.quote);
    } else {
      // Burger served, customer still waiting for their drink -> give +15s patience & switch to next burger
      targetSeat.patience = Math.min(targetSeat.maxPatience + 10, targetSeat.patience + BURGER_PATIENCE_BONUS);
      const isTr = getLang() === 'tr';
      soundEngine.playEndlessWaveUp();
      spawnFloatText(`🍔 ✓  +${BURGER_PATIENCE_BONUS}s`, 'gold');
      showCustomerBubble(isTr ? 'Şimdi içeceğimi ver!' : 'Now pour my drink!', 'good');

      const nextBurger = getNextBurgerSeat();
      if (nextBurger) {
        activeSeatId = nextBurger.id;
        syncHandToActiveSeat();
      } else {
        clearBurgerStackGroup();
      }
      syncCounterUI();
    }
    return;
  }

  if (evalRes.points > 0) {
    addScore(evalRes.points);
  }

  const landingPos = new THREE.Vector3(handX, activeStackHeight + 0.12, currentHandZ);
  soundEngine.playRequirementHit(Math.min(6, Math.max(0, catchStreak - 1)));
  spawnFloatText(catchStreak >= 2 ? `${evalRes.label}  ×${catchStreak}` : evalRes.label, 'gold');
  spawn3DBurst(landingPos, 0xfde047, 8, 1.4);

  if (evalRes.becameReady) {
    setTimeout(() => {
      if (phase === 'playing') soundEngine.playTopBunReady();
    }, 170);
  }

  syncCounterUI();
}

// --- Screen & Modal Navigation ---
function hideAllOverlays() {
  modalOnboarding.classList.add('hidden');
  homeScreen.classList.add('hidden');
  modalLevels.classList.add('hidden');
  modalPause.classList.add('hidden');
  modalSettings.classList.add('hidden');
  modalResult.classList.add('hidden');
  closeIngredientsGuide();
  hideDestructionOverlay();
}

function openOnboardingModal() {
  phase = 'onboarding';
  clearLevelEntities();
  clearBurgerStackGroup();
  chefHandGroup.visible = false;
  showCustomerCounter(false);
  hideAllOverlays();
  hudEl.classList.add('hidden');
  onboardingChoice = settings.controlMode;
  btnOnbSelect.classList.toggle('active', onboardingChoice === 'select');
  btnOnbSlide.classList.toggle('active', onboardingChoice === 'slide');

  applyThemeForGameplay(1, 'dino');
  applyLanguageToDOM();
  modalOnboarding.classList.remove('hidden');
  startRenderLoop();
}

function openHomeScreen(playSwoop = false) {
  phase = 'home';
  clearLevelEntities();
  clearBurgerStackGroup();
  chefHandGroup.visible = false;
  showCustomerCounter(false);
  hideAllOverlays();
  hudEl.classList.add('hidden');
  customerBubble.classList.add('hidden');
  if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setTurbo(false);
  soundEngine.setMusicMode('menu');

  progress = loadProgress();
  const playTarget = Math.max(1, Math.min(TOTAL_LEVELS, lastPlayedLevel || progress.unlockedLevel));
  const previewPlan = getLevelCustomerPlan(playTarget, 'campaign');

  applyThemeForGameplay(playTarget, previewPlan.themeKey);
  refreshHomeText();

  btnHomePlay.onclick = () => {
    soundEngine.init();
    soundEngine.playUiClick();
    startLevel(playTarget);
  };

  if (playSwoop) {
    introSwoopProgress = 0;
    introSwoopActive = true;
  }

  homeScreen.classList.remove('hidden');
  startRenderLoop();
}

function openLevelsModal() {
  soundEngine.init();
  soundEngine.playUiClick();
  progress = loadProgress();
  selectedChapterId = getChapterForLevel(lastPlayedLevel || progress.unlockedLevel).id;
  renderLevelsModal();
  modalLevels.classList.remove('hidden');
}

function renderLevelsModal() {
  const totalStars = getTotalStars(progress);
  levelsSummary.textContent = DEV_UNLOCK_ALL_LEVELS
    ? t('levelsSummaryDev', { stars: totalStars, maxStars: MAX_STARS })
    : t('levelsSummary', {
        unlocked: progress.unlockedLevel,
        total: TOTAL_LEVELS,
        stars: totalStars,
        maxStars: MAX_STARS
      });

  chapterTabsEl.innerHTML = '';
  CHAPTERS.forEach((ch) => {
    const tab = document.createElement('button');
    tab.className = `chapter-tab${ch.id === selectedChapterId ? ' active' : ''}`;
    tab.textContent = `${ch.start}–${ch.end}`;
    tab.onclick = () => {
      soundEngine.playUiClick();
      selectedChapterId = ch.id;
      applyChapterThemeById(ch.id);
      renderLevelsModal();
    };
    chapterTabsEl.appendChild(tab);
  });

  const activeChapter = CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0];
  const isTr = getLang() === 'tr';
  chapterNameLabel.textContent = activeChapter.id === 1
    ? (isTr ? '1–10: Dino Diner  •  11–20: Robot Diner' : '1–10: Dino Diner  •  11–20: Robot Diner')
    : t('chapterLabel', { id: activeChapter.id, name: tChapter(activeChapter.id) });

  levelGridEl.innerHTML = '';
  for (let lvl = activeChapter.start; lvl <= activeChapter.end; lvl++) {
    const unlocked = isLevelUnlocked(lvl, progress);
    const stars = progress.stars[lvl] || 0;
    const isDone = stars > 0;
    const isCurrent = lvl === progress.unlockedLevel;
    const planPreview = getLevelCustomerPlan(lvl, 'campaign');
    const iconTag = planPreview.isBoss ? '👑' : (planPreview.themeKey === 'robot' ? '🤖' : '🦖');

    const btn = document.createElement('button');
    btn.className = 'level-tile';
    if (!unlocked) btn.classList.add('locked');
    else if (isDone) btn.classList.add('completed');
    if (isCurrent) btn.classList.add('current');
    btn.disabled = !unlocked;

    const starStr = isDone ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : '';
    btn.innerHTML = `
      <span class="lvl-num">${unlocked ? lvl : '🔒'}</span>
      ${isDone
        ? `<span class="lvl-stars">${starStr}</span>`
        : `<span class="lvl-sub">${iconTag}</span>`}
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

function beginRunCommon(mode, levelNumber) {
  clearLevelEntities();
  hideAllOverlays();
  introSwoopActive = false;
  camera.position.copy(gameplayCamPos);
  camera.lookAt(gameplayCamLook);

  gameMode = mode;
  if (mode === 'campaign') {
    lastPlayedLevel = levelNumber;
    currentLevelConfig = getLevelConfig(levelNumber);
  } else {
    currentLevelConfig = getEndlessWaveConfig(1);
  }

  levelPlan = getLevelCustomerPlan(currentLevelConfig.level, mode);
  applyThemeForGameplay(currentLevelConfig.level, levelPlan.themeKey);

  customerSeats = [];
  activeSeatId = null;
  ordersSpawnedInRun = 0;
  ordersCompletedInRun = 0;
  seatSpawnDelay = 1.6;
  lastOrderTitleKey = '';

  drinkState = 'idle';
  drinkFillProgress = 0;

  catchStreak = 0;
  runScore = 0;
  hudScoreEl.textContent = '0';
  spawnTimer = 0.25;
  jokerCooldown = 5.5;
  lastSpawnLane = -1;
  recentSpawnHistory = [];

  handX = 0;
  prevHandX = 0;
  smoothedHandVelX = 0;
  targetHandX = 0;
  currentHandZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
  chefHandGroup.position.set(0, 0.14, currentHandZ);
  chefHandGroup.visible = true;

  hudHeartEl.textContent = '❤️';
  hudHeartEl.classList.remove('broken');
  hudEl.classList.remove('hidden');
  customerBubble.classList.add('hidden');

  phase = 'playing';
  resetBuffs();
  updateControlModeVisuals();
  showCustomerCounter(true);

  // Seat the first customer immediately (extra seats walk in cleanly via seatSpawnDelay)
  spawnNextCustomerSeat();

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setTurbo(false);
  soundEngine.setMusicMode('game');
  startRenderLoop();
}

function startLevel(levelNumber) {
  beginRunCommon('campaign', levelNumber);
}

function startEndlessMode() {
  beginRunCommon('endless', 1);
}

function openPauseMenu() {
  if (phase !== 'playing') return;
  soundEngine.playUiClick();
  phase = 'paused';
  soundEngine.setPaused(true);
  stopRenderLoop();

  pauseLevelBadge.textContent = gameMode === 'endless'
    ? t('pauseEndlessBadge', { count: ordersCompletedInRun + 1 })
    : t('pauseBadge', {
        level: currentLevelConfig.level,
        chapter: levelPlan.themeKey === 'robot' ? 'ROBOT DINER' : 'DINO DINER'
      });
  modalPause.classList.remove('hidden');
}

function resumeFromPause() {
  if (phase !== 'paused') return;
  soundEngine.playUiClick();
  closeIngredientsGuide();
  modalPause.classList.add('hidden');
  soundEngine.setPaused(false);
  phase = 'playing';
  updateBuffPillsUI();
  syncCounterUI();
  startRenderLoop();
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
  closeIngredientsGuide();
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
  controlDescEl.textContent = isSelect ? t('ctrlSelectDesc') : t('ctrlSlideDesc');

  btnToggleHaptics.classList.toggle('on', settings.hapticsEnabled);
  btnToggleHaptics.textContent = settings.hapticsEnabled ? t('toggleOn') : t('toggleOff');

  if (settings.adsRemoved) {
    btnRemoveAds.textContent = t('btnAdsActive');
    btnRemoveAds.classList.add('owned');
    adsStatusNote.textContent = t('adsActiveNote');
  } else {
    btnRemoveAds.textContent = t('btnRemoveAds');
    btnRemoveAds.classList.remove('owned');
    adsStatusNote.textContent = t('adsNote');
  }
}

function animateStarReveal(starsEarned) {
  clearStarTimers();
  resStarEls.forEach((el) => el.classList.remove('earned'));
  resultStarsRow.classList.remove('hidden');

  for (let i = 1; i <= starsEarned; i++) {
    const id = setTimeout(() => {
      if (resStarEls[i - 1]) {
        resStarEls[i - 1].classList.add('earned');
        soundEngine.playStarReveal(i);
      }
    }, i * 220);
    starRevealTimers.push(id);
  }
}

function openCampaignResultModal(won, reasonText, resultInfo = null, isTimeout = false) {
  phase = 'result';
  showCustomerCounter(false);
  hudEl.classList.add('hidden');
  modalPause.classList.add('hidden');
  closeIngredientsGuide();

  const bestScoreForLevel = progress.bestScores[currentLevelConfig.level] || 0;
  lblStatTime.textContent = t('statBurgers');
  resScore.textContent = runScore.toLocaleString();
  resBest.textContent = Math.max(bestScoreForLevel, won ? runScore : 0).toLocaleString();
  resTime.textContent = `${ordersCompletedInRun}/${levelPlan.totalOrders}`;
  resSpeed.textContent = `${currentLevelConfig.speedMultiplier.toFixed(2)}×`;

  if (won) {
    const isFinalLevel = currentLevelConfig.level >= TOTAL_LEVELS;
    const starsEarned = resultInfo?.starsEarned || 1;

    resultBadge.textContent = t('resClearedBadge', { level: currentLevelConfig.level });
    resultBadge.className = 'modal-badge win';
    resultIcon.textContent = levelPlan.isBoss ? '👑' : (levelPlan.themeKey === 'robot' ? '🤖' : '🦖');
    resultTitle.textContent = isFinalLevel ? t('resMasterTitle') : t('resWinTitle');
    resultReason.textContent = reasonText;

    const threeStarTarget = currentLevelConfig.starThresholds?.[2] || 1550;
    if (starsEarned < 3) {
      resultExtraNote.textContent = t('resStarHint', { target: threeStarTarget.toLocaleString() });
      resultExtraNote.classList.remove('hidden');
    } else {
      resultExtraNote.classList.add('hidden');
    }
    btnResultRevive.classList.add('hidden');

    animateStarReveal(starsEarned);

    if (isFinalLevel) {
      btnResultPrimary.textContent = t('btnReplayFinal');
      btnResultPrimary.onclick = () => {
        soundEngine.playUiClick();
        startLevel(TOTAL_LEVELS);
      };
    } else {
      const nextLvl = currentLevelConfig.level + 1;
      lastPlayedLevel = nextLvl;
      btnResultPrimary.textContent = t('btnNextLevel', { level: nextLvl });
      btnResultPrimary.onclick = () => {
        soundEngine.playUiClick();
        startLevel(nextLvl);
      };
    }
  } else {
    clearStarTimers();
    resultStarsRow.classList.add('hidden');
    resultExtraNote.classList.add('hidden');
    btnResultRevive.classList.toggle('hidden', settings.adsRemoved);

    const theme = CUSTOMER_THEMES[levelPlan.themeKey] || CUSTOMER_THEMES.dino;
    const isTr = getLang() === 'tr';

    resultBadge.textContent = t('resFailedBadge', { level: currentLevelConfig.level });
    resultBadge.className = 'modal-badge fail';
    resultIcon.textContent = isTimeout ? '💥' : '🗑️';
    resultTitle.textContent = isTr ? theme.destroyTitleTr : theme.destroyTitleEn;
    resultReason.textContent = reasonText;

    btnResultPrimary.textContent = t('btnRetryLevel', { level: currentLevelConfig.level });
    btnResultPrimary.onclick = () => {
      soundEngine.playUiClick();
      startLevel(currentLevelConfig.level);
    };
  }

  btnResultSecondary.textContent = t('btnHome');
  btnResultSecondary.onclick = () => {
    soundEngine.playUiClick();
    openHomeScreen(false);
  };

  modalResult.classList.remove('hidden');
}

function openEndlessResultModal(reasonText, summary) {
  phase = 'result';
  showCustomerCounter(false);
  hudEl.classList.add('hidden');
  modalPause.classList.add('hidden');
  closeIngredientsGuide();
  clearStarTimers();
  resultStarsRow.classList.add('hidden');
  resultExtraNote.classList.add('hidden');
  btnResultRevive.classList.add('hidden');

  resultBadge.textContent = t('resEndlessBadge');
  resultBadge.className = 'modal-badge endless';
  resultIcon.textContent = summary?.isNewRecord ? '🏆' : '♾️';
  resultTitle.textContent = summary?.isNewRecord ? t('newRecord') : t('resEndlessTitle');
  resultReason.textContent = `${t('endlessReason', { count: ordersCompletedInRun })} (${reasonText})`;

  lblStatTime.textContent = t('statBurgers');
  resScore.textContent = runScore.toLocaleString();
  resBest.textContent = (progress.endlessBestScore || 0).toLocaleString();
  resTime.textContent = `${ordersCompletedInRun}`;
  resSpeed.textContent = `${currentLevelConfig.speedMultiplier.toFixed(2)}×`;

  btnResultPrimary.textContent = t('btnRetryEndless');
  btnResultPrimary.onclick = () => {
    soundEngine.playUiClick();
    startEndlessMode();
  };

  btnResultSecondary.textContent = t('btnHome');
  btnResultSecondary.onclick = () => {
    soundEngine.playUiClick();
    openHomeScreen(false);
  };

  modalResult.classList.remove('hidden');
}

// --- Dual Control Input ('select' | 'slide') ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let activeSlidePointerId = null;

function mapScreenXToLaneWorld(clientX) {
  const norm = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  return Math.max(-SLIDE_CLAMP_X, Math.min(SLIDE_CLAMP_X, norm * 2.95));
}

function raycastFallingIngredient(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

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
  if (
    e.target.closest('button') ||
    e.target.closest('.modal-card') ||
    e.target.closest('#modal-ingredients') ||
    e.target.closest('#customer-counter-stage') ||
    e.target.closest('#drink-station-btn')
  ) {
    return;
  }

  if (phase !== 'playing') return;

  if (settings.controlMode === 'select') {
    const hitItem = raycastFallingIngredient(e.clientX, e.clientY);
    if (hitItem && activeFallingItems.includes(hitItem)) {
      handleSelectItemTap(hitItem);
    }
    return;
  }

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
    if (isIngredientsGuideOpen()) {
      soundEngine.playUiClick();
      closeIngredientsGuide();
    } else if (phase === 'playing') {
      openPauseMenu();
    } else if (phase === 'paused' && modalSettings.classList.contains('hidden')) {
      resumeFromPause();
    }
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// --- Onboarding & Language Listeners ---
function switchLanguage(lang) {
  soundEngine.init();
  soundEngine.playUiClick();
  setLang(lang);
  settings = saveSettings({ language: lang });
  rebuildActiveBeltLabelsForLanguage();
  applyLanguageToDOM();
}

btnOnbLangTr.onclick = () => switchLanguage('tr');
btnOnbLangEn.onclick = () => switchLanguage('en');

btnOnbSelect.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  onboardingChoice = 'select';
  btnOnbSelect.classList.add('active');
  btnOnbSlide.classList.remove('active');
};

btnOnbSlide.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  onboardingChoice = 'slide';
  btnOnbSlide.classList.add('active');
  btnOnbSelect.classList.remove('active');
};

btnOnbStart.onclick = () => {
  soundEngine.init();
  soundEngine.playSplashChime();
  settings = saveSettings({ controlMode: onboardingChoice, onboardingDone: true });
  syncSettingsUI();
  openHomeScreen(true);
};

// --- Home, Levels, Pause & Settings Listeners ---
btnHomeSettings.onclick = () => openSettingsModal('home');
btnHomeLevels.onclick = openLevelsModal;
btnHomeEndless.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  startEndlessMode();
};

btnCloseLevels.onclick = () => {
  soundEngine.playUiClick();
  modalLevels.classList.add('hidden');
  const previewPlan = getLevelCustomerPlan(lastPlayedLevel || progress.unlockedLevel, 'campaign');
  applyThemeForGameplay(lastPlayedLevel || progress.unlockedLevel, previewPlan.themeKey);
};

btnResultRevive.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  showToast(t('reviveToastPending'));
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
  if (gameMode === 'endless') startEndlessMode();
  else startLevel(currentLevelConfig.level);
};
btnPauseSettings.onclick = () => {
  modalPause.classList.add('hidden');
  openSettingsModal('pause');
};
btnPauseHome.onclick = () => {
  soundEngine.playUiClick();
  openHomeScreen(false);
};

btnLangTr.onclick = () => switchLanguage('tr');
btnLangEn.onclick = () => switchLanguage('en');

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

btnToggleHaptics.onclick = () => {
  soundEngine.init();
  settings = saveSettings({ hapticsEnabled: !settings.hapticsEnabled });
  soundEngine.setHapticsEnabled(settings.hapticsEnabled);
  soundEngine.playUiClick();
  syncSettingsUI();
};

btnRemoveAds.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  if (settings.adsRemoved) {
    showToast(t('adsToastActive'));
    return;
  }
  showToast(t('adsToastPending'));
};

btnResetProgress.onclick = () => {
  soundEngine.init();
  soundEngine.playUiClick();
  if (window.confirm(t('confirmReset'))) {
    progress = resetProgress();
    lastPlayedLevel = 1;
    showToast(t('toastReset'));
    closeSettingsModal();
    openHomeScreen(false);
  }
};

btnCloseSettings.onclick = closeSettingsModal;
window.addEventListener('resize', () => {
  updateCameraForAspect();
  if (phase === 'paused') renderer.render(scene, camera);
});

// --- Adaptive 30 FPS (Menu) / 60 FPS (Gameplay) / 0 FPS (Paused/Background) Loop ---
function animate(now) {
  rafId = null;
  if (!shouldRenderLoopRun()) return;
  rafId = requestAnimationFrame(animate);

  const isActiveGameplay = phase === 'playing' || phase === 'winning' || phase === 'failing';
  const deltaMs = now - lastRenderTime;

  if (!isActiveGameplay && deltaMs < MENU_FRAME_MS - 1.5) {
    return;
  }

  lastRenderTime = now;
  const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
  simElapsed += dt;
  const elapsed = simElapsed;

  if (introSwoopActive) {
    introSwoopProgress = Math.min(1, introSwoopProgress + dt / 1.25);
    const ease = 1 - Math.pow(1 - introSwoopProgress, 3);
    const startPos = new THREE.Vector3(0, homeCamPos.y + 2.8, homeCamPos.z + 2.4);
    const startLook = new THREE.Vector3(0, homeCamLook.y + 1.2, homeCamLook.z - 1.8);
    camera.position.lerpVectors(startPos, homeCamPos, ease);
    const curLook = new THREE.Vector3().lerpVectors(startLook, homeCamLook, ease);
    camera.lookAt(curLook);
    if (introSwoopProgress >= 1) {
      introSwoopActive = false;
    }
  } else if (phase === 'home' || phase === 'onboarding') {
    camera.position.set(
      homeCamPos.x + Math.sin(elapsed * 0.30) * 0.18,
      homeCamPos.y + Math.cos(elapsed * 0.25) * 0.04,
      homeCamPos.z
    );
    camera.lookAt(homeCamLook);
  } else if (cameraShake > 0.001) {
    cameraShake = Math.max(0, cameraShake - dt * 1.4);
    camera.position.set(
      gameplayCamPos.x + (Math.random() - 0.5) * cameraShake,
      gameplayCamPos.y + (Math.random() - 0.5) * cameraShake * 0.7,
      gameplayCamPos.z
    );
    camera.lookAt(gameplayCamLook);
  } else if (phase === 'playing') {
    camera.position.copy(gameplayCamPos);
    camera.lookAt(gameplayCamLook);
  }

  if (kitchen) {
    const activeSpeed = phase === 'playing' ? getEffectiveBeltSpeed() : 0.70;
    kitchen.updateBelt(dt, activeSpeed, elapsed);
  }

  if (phase !== 'home' && phase !== 'onboarding') {
    const desiredZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
    currentHandZ += (desiredZ - currentHandZ) * (1 - Math.exp(-12 * dt));
    chefHandGroup.position.z = currentHandZ;
    updateStackWobblePhysics(dt, elapsed, smoothedHandVelX);
  }

  // Update Pooled Particles, Knife-Slash Arcs & Sear-Pop Rings
  for (let i = 0; i < particlePool.length; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    p.life += dt;
    const ratio = p.life / p.maxLife;
    if (ratio >= 1) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    p.vy -= p.gravity * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.scale.setScalar(1 - ratio * 0.75);
    p.mesh.material.opacity = 1 - ratio;
  }

  for (let i = 0; i < slashPool.length; i++) {
    const s = slashPool[i];
    if (!s.active) continue;
    s.life += dt;
    const r = s.life / s.maxLife;
    if (r >= 1) {
      s.active = false;
      s.mesh.visible = false;
      continue;
    }
    s.mesh.scale.setScalar(0.55 + r * 1.15);
    s.mesh.rotation.z = s.startRotZ + r * 2.2;
    s.mesh.material.opacity = (1 - r) * 0.96;
  }

  for (let i = 0; i < popRingPool.length; i++) {
    const pr = popRingPool[i];
    if (!pr.active) continue;
    pr.life += dt;
    const r = pr.life / pr.maxLife;
    if (r >= 1) {
      pr.active = false;
      pr.mesh.visible = false;
      continue;
    }
    pr.mesh.scale.setScalar(0.45 + r * 1.35);
    pr.mesh.material.opacity = (1 - r) * 0.88;
  }

  // Market-to-Burger Arrival Animations
  for (let i = magnetAnimations.length - 1; i >= 0; i--) {
    const mag = magnetAnimations[i];
    mag.t += dt / mag.duration;
    const p = Math.min(1, mag.t);
    const mesh = mag.item.mesh;
    const isSprite = Boolean(mesh.userData.isBeltSprite);

    if (mag.kind === 'squeeze') {
      const hoverPos = new THREE.Vector3(handX, 0.16 + activeStackHeight + 1.08, currentHandZ);

      if (p < 0.42) {
        const k = p / 0.42;
        const ease = 1 - Math.pow(1 - k, 2);
        mesh.position.lerpVectors(mag.start, hoverPos, ease);
        mesh.position.y += Math.sin(k * Math.PI) * 0.35;
        mesh.rotation.z = THREE.MathUtils.lerp(0, Math.PI, ease);
        mesh.rotation.x = isSprite ? 0 : THREE.MathUtils.lerp(0, 0.25, ease);
        mesh.scale.setScalar(1);
      } else if (p < 0.74) {
        const k = (p - 0.42) / 0.32;
        const sq = Math.sin(k * Math.PI);
        mesh.position.copy(hoverPos);
        mesh.position.y -= sq * 0.16;
        mesh.rotation.set(isSprite ? 0 : 0.25, 0, Math.PI);
        mesh.scale.set(1 + sq * 0.26, 1 - sq * 0.26, 1 + sq * 0.26);

        if (!mag.fxFired) {
          mag.fxFired = true;
          const nozzlePos = new THREE.Vector3(handX, hoverPos.y - 0.88, currentHandZ);
          spawnSauceStreamBurst(nozzlePos, mag.colorHex, 10);
        }
        if (!mag.landed && p >= 0.56) {
          mag.landed = true;
          handleIngredientLanded(mag.item);
        }
      } else {
        const k = (p - 0.74) / 0.26;
        mesh.position.copy(hoverPos);
        mesh.position.y += k * 0.65;
        mesh.scale.setScalar(Math.max(0.01, 1 - k));
      }

      if (p >= 1) {
        scene.remove(mesh);
        const curIdx = magnetAnimations.indexOf(mag);
        if (curIdx !== -1) magnetAnimations.splice(curIdx, 1);
        if (!mag.landed) {
          mag.landed = true;
          handleIngredientLanded(mag.item);
        }
      }
      continue;
    }

    const ease = 1 - Math.pow(1 - p, 2);
    const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, currentHandZ);
    mesh.position.lerpVectors(mag.start, dest, ease);
    mesh.position.y += Math.sin(p * Math.PI) * 0.82;

    if (isSprite) {
      mesh.rotation.z = Math.sin(p * Math.PI * 2.0) * 0.18;
      mesh.rotation.x *= 0.85;
    } else {
      mesh.rotation.y += dt * 11;
      mesh.rotation.x *= 0.85;
    }

    if (!mag.fxFired && p >= 0.76) {
      mag.fxFired = true;
      if (mag.kind === 'slice') {
        spawnSlashVfx(dest, mag.colorHex);
        spawn3DBurst(dest, mag.colorHex, 7, 1.4);
      } else if (mag.kind === 'sear') {
        spawnPopRingVfx(dest, mag.colorHex);
        spawn3DBurst(dest, mag.colorHex, 6, 1.2);
      }
    }

    if ((mag.kind === 'slice' || mag.kind === 'sear') && p > 0.82) {
      const s = 1 - ((p - 0.82) / 0.18) * 0.35;
      mesh.scale.set(1 + (1 - s) * 0.5, s, 1 + (1 - s) * 0.5);
    }

    if (p >= 1) {
      scene.remove(mesh);
      const curIdx = magnetAnimations.indexOf(mag);
      if (curIdx !== -1) magnetAnimations.splice(curIdx, 1);
      handleIngredientLanded(mag.item);
    }
  }

  for (let i = flyingAnimations.length - 1; i >= 0; i--) {
    const anim = flyingAnimations[i];
    anim.t += dt / anim.duration;
    const p = Math.min(1, anim.t);
    anim.mesh.position.lerpVectors(anim.start, anim.end, p);
    anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.55 : 0.75);

    if (anim.isTrash) {
      anim.mesh.rotation.z += dt * 6.5;
      anim.mesh.scale.setScalar(1 - 0.35 * p);
    } else {
      anim.mesh.rotation.z = Math.sin(p * Math.PI * 1.5) * 0.12;
      anim.mesh.rotation.y = Math.sin(p * Math.PI) * 0.14;
      anim.mesh.scale.setScalar(Math.max(0.18, 1 - 0.62 * p));
    }

    if (p >= 1) {
      scene.remove(anim.mesh);
      flyingAnimations.splice(i, 1);
    }
  }

  if (phase === 'playing') {
    // 1. Buff timers
    let buffChanged = false;
    if (activeBuffs.turboRemaining > 0) {
      activeBuffs.turboRemaining = Math.max(0, activeBuffs.turboRemaining - dt);
      buffChanged = true;
      if (activeBuffs.turboRemaining === 0) {
        soundEngine.setTurbo(false);
      }
    }
    if (activeBuffs.cleanRemaining > 0) {
      activeBuffs.cleanRemaining = Math.max(0, activeBuffs.cleanRemaining - dt);
      buffChanged = true;
    }
    if (buffChanged) updateBuffPillsUI();

    if (jokerCooldown > 0) {
      jokerCooldown = Math.max(0, jokerCooldown - dt);
    }

    // 2. Drink Dispenser pouring timer
    if (drinkState === 'pouring') {
      drinkFillProgress = Math.min(1, drinkFillProgress + dt / DRINK_POUR_SECONDS);
      if (drinkFillProgress >= 1) {
        drinkState = 'ready';
        soundEngine.playTopBunReady();
      }
      renderDrinkStation({
        themeKey: levelPlan.themeKey,
        state: drinkState,
        fillProgress: drinkFillProgress,
        visible: true
      });
    }

    // 3. Staggered Customer Seat Arrivals & Departures
    let seatsChanged = false;
    for (let i = customerSeats.length - 1; i >= 0; i--) {
      const s = customerSeats[i];
      if (s.mood === 'happy') {
        s.leaveTimer -= dt;
        if (s.leaveTimer <= 0) {
          customerSeats.splice(i, 1);
          seatsChanged = true;
        }
      }
    }

    const canSpawnMore =
      customerSeats.length < levelPlan.maxSeats &&
      (gameMode === 'endless' || ordersSpawnedInRun < levelPlan.totalOrders);

    if (canSpawnMore) {
      if (customerSeats.length === 0) {
        spawnNextCustomerSeat();
        seatSpawnDelay = 1.8;
      } else {
        seatSpawnDelay -= dt;
        if (seatSpawnDelay <= 0) {
          spawnNextCustomerSeat();
          seatSpawnDelay = 2.1;
        }
      }
    } else if (seatsChanged) {
      syncHandToActiveSeat();
      syncCounterUI();
    }

    // 4. Individual Customer Patience Drain (Fair scaling when 2-3 seats are active)
    const waitingSeats = customerSeats.filter((s) => s.mood !== 'happy');
    const drainRate = waitingSeats.length >= 3 ? 0.68 : waitingSeats.length === 2 ? 0.80 : 1.0;
    let snappedSeat = null;
    let minRatio = 1;

    for (let i = 0; i < waitingSeats.length; i++) {
      const s = waitingSeats[i];
      s.patience = Math.max(0, s.patience - dt * drainRate);
      const r = s.maxPatience > 0 ? s.patience / s.maxPatience : 0;
      if (r < minRatio) minRatio = r;
      if (s.patience <= 0 && !snappedSeat) {
        snappedSeat = s;
      }
    }

    updateCustomerPatienceUI(customerSeats, levelPlan.themeKey);
    soundEngine.setUrgent(minRatio <= 0.28 && waitingSeats.length > 0);

    if (snappedSeat) {
      const theme = CUSTOMER_THEMES[levelPlan.themeKey] || CUSTOMER_THEMES.dino;
      const isTr = getLang() === 'tr';
      triggerDestructionFail(
        isTr ? `${theme.nameTr} beklemekten çıldırdı!` : `${theme.nameEn} lost patience!`,
        true
      );
    }

    // 5. Hand movement & slide highlight
    if (settings.controlMode === 'slide') {
      if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-SLIDE_CLAMP_X, targetHandX - dt * 5.2);
      if (keys['arrowright'] || keys['d']) targetHandX = Math.min(SLIDE_CLAMP_X, targetHandX + dt * 5.2);
    } else {
      targetHandX = 0;
    }

    prevHandX = handX;
    const smoothLerp = 1 - Math.exp(-18 * dt);
    handX += (targetHandX - handX) * smoothLerp;
    chefHandGroup.position.x = handX;

    const instVelX = dt > 0.0001 ? (handX - prevHandX) / dt : 0;
    smoothedHandVelX += (instVelX - smoothedHandVelX) * (1 - Math.exp(-12 * dt));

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
      kitchen.laneHighlightMesh.position.x += (nearestLaneX - kitchen.laneHighlightMesh.position.x) * (1 - Math.exp(-22 * dt));
    }

    // 6. Conveyor spawning & movement
    const effectiveSpeed = getEffectiveBeltSpeed();
    const speedBoostRatio = effectiveSpeed / Math.max(0.1, currentLevelConfig.beltSpeed);
    spawnTimer -= dt * speedBoostRatio;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = currentLevelConfig.spawnInterval;
    }

    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      if (!item.tipping && pos.y > BELT_Y) {
        item.vy -= 17 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      if (item.isJoker) {
        const spinRoot = item.mesh.userData.jokerSpinRoot;
        if (spinRoot) {
          if (item.mesh.userData.isBeltSprite) {
            spinRoot.rotation.y = Math.sin(elapsed * 2.4 + item.laneIdx) * 0.26;
          } else {
            spinRoot.rotation.y += dt * 3.0;
          }
          spinRoot.position.y = 0.44 + Math.sin(elapsed * 4.2 + item.laneIdx) * 0.08;
        }
        const halo = item.mesh.userData.jokerHaloRing;
        if (halo) {
          const pulse = 1.0 + Math.sin(elapsed * 5.5) * 0.10;
          halo.scale.set(pulse, pulse, 1);
        }
      }

      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 1.05) puff.position.y = 0.24;
        });
      }
      if (item.mesh.userData.flies) {
        item.mesh.userData.flies.forEach((fly) => {
          const ph = fly.userData.phase + elapsed * 7;
          const baseY = fly.userData.baseY ?? 0.30;
          fly.position.set(Math.cos(ph) * 0.32, baseY + Math.sin(ph * 1.6) * 0.11, Math.sin(ph) * 0.32);
        });
      }

      if (
        settings.controlMode === 'slide' &&
        pos.z >= BELT_END_Z - 0.16 &&
        pos.z <= SLIDE_HAND_Z + 0.28 &&
        pos.y > -0.05
      ) {
        if (Math.abs(pos.x - handX) <= SLIDE_CATCH_RADIUS) {
          activeFallingItems.splice(i, 1);
          if (item.isJoker) {
            const jPos = item.mesh.position.clone();
            scene.remove(item.mesh);
            triggerBeltJokerPickup(item.type, jPos);
          } else {
            launchItemArrivalAnimation(item, true);
          }
          continue;
        }
      }

      if (pos.z >= BELT_END_Z - 0.12) {
        if (!item.tipping) {
          item.tipping = true;
          item.vy = -0.35;
          if (item.mesh.userData.contactShadow) {
            item.mesh.userData.contactShadow.visible = false;
          }
        }
        const edgeProgress = Math.max(0, Math.min(1, (pos.z - (BELT_END_Z - 0.12)) / 0.54));
        pos.z += effectiveSpeed * (0.52 - 0.28 * edgeProgress) * dt;
        item.vy -= 18.0 * dt;
        pos.y += item.vy * dt;

        item.pitch = Math.min(1.50, item.pitch + dt * (4.6 + effectiveSpeed * 0.65));
        item.mesh.rotation.x = item.pitch;

        if (pos.y < -0.74 || pos.z > 3.65) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
        }
      } else {
        pos.z += effectiveSpeed * dt;
      }
    }
  }

  renderer.render(scene, camera);
}

// --- Safe Manifest-Driven Splash Boot Sequence ---
async function bootGame() {
  try {
    const startMs = performance.now();

    initIngredientsGuide({
      onClickSound: () => {
        soundEngine.init();
        soundEngine.playUiClick();
      },
      settingsAnchorBtn: btnResetProgress
    });

    initCustomerCounter({
      getBeltSpriteUrl,
      onSelectSeat: handleSeatSelect,
      onDrinkTap: handleDrinkStationTap,
      onClickSound: () => {
        soundEngine.init();
        soundEngine.playUiClick();
      }
    });

    applyLanguageToDOM();
    splashBarFill.style.width = '14%';
    splashStatus.textContent = t('splashBuilding');

    const manifest = await loadAssetManifest();
    manifestBeltSprites = { ...(manifest?.textures?.beltSprites || {}) };
    const initialChapter = getChapterForLevel(progress.unlockedLevel);

    let modelProg = 0;
    let texProg = 0;
    let hdriProg = 0;
    const syncBar = () => {
      const combined = modelProg * 0.50 + texProg * 0.30 + hdriProg * 0.20;
      splashBarFill.style.width = `${Math.round(16 + combined * 74)}%`;
    };

    await Promise.all([
      preloadCustomModels(manifest, (r) => { modelProg = r; syncBar(); }),
      preloadRealTextures(manifest, (r) => { texProg = r; syncBar(); }),
      preloadInitialHdri(manifest, initialChapter.id, (r) => { hdriProg = r; syncBar(); })
    ]);

    splashBarFill.style.width = '94%';
    splashStatus.textContent = t('splashPreheating');

    kitchen = buildKitchenEnvironment(scene, LANES, initialChapter.theme, initialChapter.arch);
    chefHandGroup.visible = false;
    const startPlan = getLevelCustomerPlan(progress.unlockedLevel, 'campaign');
    applyThemeForGameplay(progress.unlockedLevel, startPlan.themeKey);
    updateControlModeVisuals();
    renderer.render(scene, camera);

    const elapsedMs = performance.now() - startMs;
    const remainingMs = Math.max(0, 500 - elapsedMs);
    await new Promise((r) => setTimeout(r, remainingMs));

    splashBarFill.style.width = '100%';
    splashStatus.textContent = t('splashReady');

    setTimeout(() => {
      try {
        if (!settings.onboardingDone) {
          openOnboardingModal();
        } else {
          openHomeScreen(true);
        }
      } catch (uiErr) {
        showFatalError('OPEN_SCREEN', uiErr);
      }
      splashScreen.classList.add('fade-out');
      setTimeout(() => splashScreen.classList.add('hidden'), 560);
    }, 220);
  } catch (bootErr) {
    showFatalError('BOOT', bootErr);
  }
}

bootGame();
