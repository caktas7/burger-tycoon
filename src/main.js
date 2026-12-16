import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  getLang,
  setLang,
  t,
  tChapter
} from './i18n.js';
import {
  DEV_UNLOCK_ALL_LEVELS,
  TOTAL_LEVELS,
  CHAPTERS,
  getChapterForLevel,
  getLevelConfig,
  loadProgress,
  isLevelUnlocked,
  getCareerScore,
  markLevelCompleted,
  resetProgress,
  loadSettings,
  saveSettings
} from './levels.js';
import {
  generateLevelOrder,
  getOrderProgress,
  calculateServeBonus,
  evaluateIngredientAction,
  isBadForOrder,
  pickNextSpawnIngredient
} from './economy.js';
import { soundEngine } from './audio.js';
import { preloadCustomModels } from './modelLoader.js';
import { createFoodMesh, buildKitchenEnvironment } from './models.js';

// --- Wider (4.44) & Longer (16.2) 4-Lane Conveyor + Recessed Drop-Pit Constants ---
const LANES = [-1.66, -0.55, 0.55, 1.66];
const SPAWN_Z = -13.20;
const BELT_END_Z = 2.60;
const BELT_Y = 0.14;
const SELECT_HAND_Z = 4.46; // Clearly separated across the recessed drop-pit
const SLIDE_HAND_Z = 3.06;  // Positioned right at the front roller catch line
const SLIDE_CLAMP_X = 1.74;
const SLIDE_CATCH_RADIUS = 0.64;

const TURBO_DURATION = 10.0;
const CLEAN_DURATION = 15.0;
const MAX_TURBO_BELT_SPEED = 9.0; // Safety cap so Level 100 + x2 stays playable

// --- Persistent Progress & Settings (Turkish Default) ---
let progress = loadProgress();
let settings = loadSettings();
setLang(settings.language);
document.documentElement.lang = getLang();
soundEngine.applySettings(settings);

// --- Runtime State ---
// 'splash' | 'onboarding' | 'home' | 'playing' | 'paused' | 'failing' | 'winning' | 'result'
let phase = 'splash';
let settingsReturnTarget = 'home'; // 'home' | 'pause'
let selectedChapterId = getChapterForLevel(progress.unlockedLevel).id;
let lastPlayedLevel = progress.unlockedLevel;
let onboardingChoice = settings.controlMode;

let currentLevelConfig = getLevelConfig(progress.unlockedLevel);
let currentOrder = null;
let currentBurgerLayers = [];
let levelTimer = 60;
let runScore = 0;
let spawnTimer = 0.30;
let lastSpawnLane = -1;
let recentSpawnHistory = [];

// 3 One-Use-Per-Level Jokers
let jokers = {
  timeUsed: false,
  turboUsed: false,
  cleanUsed: false,
  turboRemaining: 0,
  cleanRemaining: 0
};

let handX = 0;
let targetHandX = 0;
let currentHandZ = SELECT_HAND_Z;
let stackBounce = 0;

let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let particleBursts = [];
let trashLidBounce = 0;
let bubbleTimeout = null;
let toastTimeout = null;
let endScreenTimeout = null;
let timerFlashTimeout = null;

// Opening camera swoop state
let introSwoopProgress = 0;
let introSwoopActive = false;
const gameplayCamPos = new THREE.Vector3();
const gameplayCamLook = new THREE.Vector3();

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
const homeScorePill = document.getElementById('home-score-pill');
const btnHomeSettings = document.getElementById('btn-home-settings');
const homeChapterTag = document.getElementById('home-chapter-tag');
const homeTitle = document.getElementById('home-title');
const btnHomePlay = document.getElementById('btn-home-play');
const btnHomeLevels = document.getElementById('btn-home-levels');

const hudEl = document.getElementById('hud');
const hudLevelEl = document.getElementById('hud-level');
const hudHeartEl = document.getElementById('hud-heart');
const hudScorePill = document.getElementById('hud-score-pill');
const hudScoreEl = document.getElementById('hud-score');
const hudX2Badge = document.getElementById('hud-x2-badge');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');

const orderCardEl = document.getElementById('order-card');
const orderBadgeEl = document.getElementById('order-badge');
const orderTitleEl = document.getElementById('order-title');
const orderTimerEl = document.getElementById('order-timer');
const orderTagsEl = document.getElementById('order-tags');

const btnJokerTime = document.getElementById('btn-joker-time');
const lblJokerTime = document.getElementById('lbl-joker-time');
const btnJokerTurbo = document.getElementById('btn-joker-turbo');
const lblJokerTurbo = document.getElementById('lbl-joker-turbo');
const cdJokerTurbo = document.getElementById('cd-joker-turbo');
const btnJokerClean = document.getElementById('btn-joker-clean');
const lblJokerClean = document.getElementById('lbl-joker-clean');
const cdJokerClean = document.getElementById('cd-joker-clean');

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
const btnRemoveAds = document.getElementById('btn-remove-ads');
const adsStatusNote = document.getElementById('ads-status-note');
const btnResetProgress = document.getElementById('btn-reset-progress');
const btnCloseSettings = document.getElementById('btn-close-settings');

const modalResult = document.getElementById('modal-result');
const resultBadge = document.getElementById('result-badge');
const resultIcon = document.getElementById('result-icon');
const resultTitle = document.getElementById('result-title');
const resultReason = document.getElementById('result-reason');
const lblStatScore = document.getElementById('lbl-stat-score');
const resScore = document.getElementById('res-score');
const lblStatBest = document.getElementById('lbl-stat-best');
const resBest = document.getElementById('res-best');
const lblStatTime = document.getElementById('lbl-stat-time');
const resTime = document.getElementById('res-time');
const lblStatSpeed = document.getElementById('lbl-stat-speed');
const resSpeed = document.getElementById('res-speed');
const btnResultPrimary = document.getElementById('btn-result-primary');
const btnResultSecondary = document.getElementById('btn-result-secondary');

// --- Renderer + Rich AgX PBR Environment ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe5c889);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.58;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 70);

/**
 * Portrait-first tapping camera framed tightly around the wider (4.44) & longer (16.2) 4-lane belt:
 * - Fills ~86% of screen width with the 4 chunky lanes while letting the red Trash Can peek in on the right.
 * - Keeps the bottom prep board clear and leaves crisp headroom at the top for ORDER + 3 Joker buttons.
 */
function updateCameraForAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = 56;

  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const frontNdcY = 0.78;
  const alphaBelow = Math.atan(frontNdcY * tanHalfV);
  const pitchFront = THREE.MathUtils.degToRad(48.5);
  const camPitch = pitchFront - alphaBelow;

  const desiredHalfWidth = 2.66;
  const effectiveAspect = Math.min(aspect, 0.70);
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

  if (!introSwoopActive && phase !== 'home' && phase !== 'onboarding') {
    camera.position.copy(gameplayCamPos);
    camera.lookAt(gameplayCamLook);
  }
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
updateCameraForAspect();

// --- Theme-Synced Multi-Point Lighting + Warm Rim Light ---
const hemiLight = new THREE.HemisphereLight(0xffe9b8, 0x6b4b32, 0.78);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe7b8, 1.22);
sunLight.position.set(-4.0, 12.0, 5.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.bias = -0.0005;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -6.8;
sunLight.shadow.camera.right = 6.8;
sunLight.shadow.camera.top = 15.5;
sunLight.shadow.camera.bottom = -15.5;
scene.add(sunLight);

// Subtle warm rim-light from behind the conveyor to make every food silhouette pop cleanly
const rimLight = new THREE.DirectionalLight(0xfff1d6, 0.55);
rimLight.position.set(2.5, 6.5, -14.0);
scene.add(rimLight);

const warmBackLamp = new THREE.PointLight(0xffbe5c, 1.50, 18);
warmBackLamp.position.set(0, 4.6, -10.5);
scene.add(warmBackLamp);

const warmMidLamp = new THREE.PointLight(0xffc970, 1.30, 17);
warmMidLamp.position.set(0, 4.5, -4.5);
scene.add(warmMidLamp);

const warmFrontLamp = new THREE.PointLight(0xffd485, 1.05, 14);
warmFrontLamp.position.set(0, 4.2, 2.2);
scene.add(warmFrontLamp);

const sceneLights = {
  hemi: hemiLight,
  sun: sunLight,
  points: [warmBackLamp, warmMidLamp, warmFrontLamp]
};

// --- Kitchen & Chef Burger Plate ---
let kitchen = null;

const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.14, SELECT_HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.53, 0.44, 0.085, 32),
  new THREE.MeshPhysicalMaterial({ color: 0xfefce8, roughness: 0.12, clearcoat: 0.90 })
);
handBase.castShadow = true;
handBase.receiveShadow = true;
chefHandGroup.add(handBase);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.042;
chefHandGroup.add(activeStackGroup);

// --- 3D Particle Bursts (Sparkles on Goal/Catch & Cyan Zaps on Temizle) ---
const burstGeo = new THREE.SphereGeometry(0.065, 6, 6);

function spawn3DBurst(originVec3, colorHex, count = 10, spread = 1.6) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95
    });
    const p = new THREE.Mesh(burstGeo, mat);
    p.position.copy(originVec3);
    p.position.y += 0.12;
    scene.add(p);

    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const spd = (0.7 + Math.random() * 0.8) * spread;
    particleBursts.push({
      mesh: p,
      vx: Math.cos(ang) * spd,
      vy: 1.8 + Math.random() * 1.9,
      vz: Math.sin(ang) * spd,
      life: 0,
      maxLife: 0.38 + Math.random() * 0.18
    });
  }
}

// --- Chapter Kitchen Theme Switcher ---
function applyChapterThemeForLevel(levelNumber) {
  if (!kitchen) return;
  const ch = getChapterForLevel(levelNumber);
  const title = tChapter(ch.id);
  kitchen.applyTheme(ch.id, ch.theme, title, scene, sceneLights);
}

// --- Full Live Language Application (TR <-> EN) ---
function applyLanguageToDOM() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = lang === 'tr' ? 'Burger Mutfağı 3D' : 'Burger Kitchen 3D';

  // Splash
  splashKicker.textContent = t('welcomeTo');
  splashTitle.textContent = t('gameTitle');

  // Onboarding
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

  // Home Screen
  homeTitle.innerHTML = lang === 'tr'
    ? 'BURGER<br /><span>MUTFAĞI</span>'
    : 'BURGER<br /><span>KITCHEN</span>';
  btnHomeLevels.textContent = t('homeLevelsBtn');

  // HUD & Jokers
  orderBadgeEl.textContent = t('orderBadge');
  lblJokerTime.textContent = t('jokerTime');
  lblJokerTurbo.textContent = t('jokerTurbo');
  lblJokerClean.textContent = t('jokerClean');

  // Levels Modal
  levelsBadge.textContent = t('levelsBadge');
  levelsTitle.textContent = t('levelsTitle');

  // Pause Modal
  pauseTitle.textContent = t('pauseTitle');
  btnResume.textContent = t('btnResume');
  btnPauseRestart.textContent = t('btnRestart');
  btnPauseSettings.textContent = t('btnSettings');
  btnPauseHome.textContent = t('btnMainMenu');

  // Settings Modal
  settingsBadge.textContent = t('settingsBadge');
  settingsTitle.textContent = t('settingsTitle');
  lblSettingLang.textContent = t('settingLang');
  lblSettingMusic.textContent = t('settingMusic');
  lblSettingSfx.textContent = t('settingSfx');
  lblSettingControls.textContent = t('settingControls');
  btnCtrlSelect.textContent = t('ctrlSelectBtn');
  btnCtrlSlide.textContent = t('ctrlSlideBtn');
  btnCloseSettings.textContent = t('btnDone');
  btnResetProgress.textContent = t('btnResetProgress');
  btnLangTr.classList.toggle('active', lang === 'tr');
  btnLangEn.classList.toggle('active', lang === 'en');

  // Result Stats Labels
  lblStatScore.textContent = t('statScore');
  lblStatBest.textContent = t('statBestScore');
  lblStatTime.textContent = t('statTimeLeft');
  lblStatSpeed.textContent = t('statSpeed');

  // Refresh dynamic panels & 3D kitchen sign
  syncSettingsUI();
  updateControlModeVisuals();
  refreshHomeText();
  if (phase === 'playing' || phase === 'paused') {
    currentLevelConfig = getLevelConfig(currentLevelConfig.level);
    pauseLevelBadge.textContent = t('pauseBadge', {
      level: currentLevelConfig.level,
      chapter: currentLevelConfig.chapter.toUpperCase()
    });
    renderOrderCard(false);
    applyChapterThemeForLevel(currentLevelConfig.level);
  } else {
    applyChapterThemeForLevel(lastPlayedLevel);
  }
  if (!modalLevels.classList.contains('hidden')) {
    renderLevelsModal();
  }
}

function refreshHomeText() {
  const displayLvl = Math.max(1, Math.min(TOTAL_LEVELS, lastPlayedLevel || progress.unlockedLevel));
  const chapter = getChapterForLevel(displayLvl);
  const career = getCareerScore(progress);

  homeProgressPill.textContent = t('homeProgress', {
    level: DEV_UNLOCK_ALL_LEVELS ? TOTAL_LEVELS : progress.unlockedLevel,
    total: TOTAL_LEVELS
  });
  homeScorePill.textContent = t('homeScore', { score: career.toLocaleString() });
  homeChapterTag.textContent = t('homeChapterTag', {
    id: chapter.id,
    name: tChapter(chapter.id).toUpperCase()
  });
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
  setTimeout(() => el.remove(), 860);
}

function showCustomerBubble(quote, mood = 'good') {
  customerBubble.textContent = `"${quote}"`;
  customerBubble.className = mood;
  customerBubble.classList.remove('hidden');
  if (bubbleTimeout) clearTimeout(bubbleTimeout);
  bubbleTimeout = setTimeout(() => customerBubble.classList.add('hidden'), 2200);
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
  if (kitchen) {
    if (kitchen.prepBoardMesh) kitchen.prepBoardMesh.visible = !isSlide;
    if (kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = isSlide && phase === 'playing';
  }
}

// --- 3 One-Use-Per-Level Jokers ---
function resetJokers() {
  jokers = {
    timeUsed: false,
    turboUsed: false,
    cleanUsed: false,
    turboRemaining: 0,
    cleanRemaining: 0
  };
  soundEngine.setTurbo(false);
  updateJokerUI();
}

function updateJokerUI() {
  const turboActive = jokers.turboRemaining > 0;
  const cleanActive = jokers.cleanRemaining > 0;

  // +10sn Time Joker
  btnJokerTime.disabled = jokers.timeUsed || phase !== 'playing';
  btnJokerTime.classList.toggle('used', jokers.timeUsed);

  // x2 Turbo Speed + Double Score Joker
  btnJokerTurbo.disabled = jokers.turboUsed || phase !== 'playing';
  btnJokerTurbo.classList.toggle('active', turboActive);
  btnJokerTurbo.classList.toggle('used', jokers.turboUsed && !turboActive);
  cdJokerTurbo.classList.toggle('hidden', !turboActive);
  if (turboActive) cdJokerTurbo.textContent = `${Math.ceil(jokers.turboRemaining)}s`;
  hudX2Badge.classList.toggle('hidden', !turboActive);

  // 15s Cleanse Joker
  btnJokerClean.disabled = jokers.cleanUsed || phase !== 'playing';
  btnJokerClean.classList.toggle('active', cleanActive);
  btnJokerClean.classList.toggle('used', jokers.cleanUsed && !cleanActive);
  cdJokerClean.classList.toggle('hidden', !cleanActive);
  if (cleanActive) cdJokerClean.textContent = `${Math.ceil(jokers.cleanRemaining)}s`;

  // Full-screen glowing edge border feedback
  effectOverlay.classList.toggle('turbo-on', turboActive && phase === 'playing');
  effectOverlay.classList.toggle('clean-on', cleanActive && phase === 'playing');
}

function activateTimeJoker() {
  if (phase !== 'playing' || jokers.timeUsed) return;
  soundEngine.init();
  jokers.timeUsed = true;
  levelTimer += 10;
  soundEngine.playJokerTime();
  spawnFloatText(t('jokerTimeFloat'), 'gold');

  orderTimerEl.classList.add('boost-flash');
  if (timerFlashTimeout) clearTimeout(timerFlashTimeout);
  timerFlashTimeout = setTimeout(() => orderTimerEl.classList.remove('boost-flash'), 650);

  updateTimerUI();
  updateJokerUI();
}

function activateTurboJoker() {
  if (phase !== 'playing' || jokers.turboUsed) return;
  soundEngine.init();
  jokers.turboUsed = true;
  jokers.turboRemaining = TURBO_DURATION;
  soundEngine.playJokerTurbo();
  soundEngine.setTurbo(true);
  spawnFloatText(t('jokerTurboFloat'), 'gold');
  spawn3DBurst(new THREE.Vector3(handX, 0.4, currentHandZ), 0xfacc15, 14, 1.9);
  updateJokerUI();
}

function activateCleanJoker() {
  if (phase !== 'playing' || jokers.cleanUsed) return;
  soundEngine.init();
  jokers.cleanUsed = true;
  jokers.cleanRemaining = CLEAN_DURATION;
  soundEngine.playJokerClean();
  spawnFloatText(t('jokerCleanFloat'), 'joker');

  // Instantly zap every spoiled & forbidden item currently on the belt in a puff of cyan sparkles!
  for (let i = activeFallingItems.length - 1; i >= 0; i--) {
    const it = activeFallingItems[i];
    if (isBadForOrder(currentOrder, it.type)) {
      spawn3DBurst(it.mesh.position, 0x22d3ee, 10, 1.7);
      scene.remove(it.mesh);
      activeFallingItems.splice(i, 1);
    }
  }
  updateJokerUI();
}

function getEffectiveBeltSpeed() {
  const base = currentLevelConfig.beltSpeed;
  if (jokers.turboRemaining > 0) {
    return Math.min(MAX_TURBO_BELT_SPEED, base * 2.0);
  }
  return base;
}

// --- Burger Stack & Animations ---
function resetHandWithBottomBun() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.042;
  chefHandGroup.add(activeStackGroup);

  const bun = createFoodMesh('bottomBun', { stacked: true });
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
  particleBursts.forEach((p) => scene.remove(p.mesh));
  particleBursts = [];
  effectOverlay.classList.remove('turbo-on', 'clean-on');
}

// --- Top-of-Screen ORDER Card Rendering ---
function renderOrderCard(animateSwap = false) {
  if (!currentOrder) return;

  const prog = getOrderProgress(currentOrder, currentBurgerLayers);
  hudLevelEl.textContent = t('hudLevel', { level: currentLevelConfig.level });
  orderTitleEl.textContent = prog.title;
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
      ? t('toppingsDoneTag', { min: prog.minFillings })
      : t('toppingsTag', { cur: prog.fillingsCount, min: prog.minFillings });
    orderTagsEl.appendChild(tag);
  }

  prog.forbidden.forEach((forb) => {
    const tag = document.createElement('span');
    tag.className = 'order-tag forb';
    tag.textContent = t('noForbidden', { label: forb.label });
    orderTagsEl.appendChild(tag);
  });

  if (prog.allRequirementsMet) {
    const bunTag = document.createElement('span');
    bunTag.className = 'order-tag ready-bun';
    bunTag.textContent = t('readyTopBun');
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

// --- 4-Lane Anti-Clumping, Sauce-Balanced, Temizle-Aware Spawner ---
const hitSphereGeo = new THREE.SphereGeometry(0.72, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  if (!currentOrder) return;

  const candidateLanes = [0, 1, 2, 3].filter((idx) => {
    const hasRecentInLane = activeFallingItems.some(
      (it) => it.laneIdx === idx && it.mesh.position.z < SPAWN_Z + 1.65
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

  const type = pickNextSpawnIngredient({
    levelConfig: currentLevelConfig,
    order: currentOrder,
    addedKeys: currentBurgerLayers,
    recentHistory: recentSpawnHistory,
    activeNearTopKeys,
    cleanActive: jokers.cleanRemaining > 0
  });

  recentSpawnHistory.push(type);
  if (recentSpawnHistory.length > 10) recentSpawnHistory.shift();

  const mesh = createFoodMesh(type, { withShadow: true, stacked: false });
  mesh.position.set(LANES[laneIdx], 1.56, SPAWN_Z);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = 0.12;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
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

// --- Tap-to-Select Flight Animation ---
function pullItemDirectlyToBurger(item) {
  const idx = activeFallingItems.indexOf(item);
  if (idx !== -1) activeFallingItems.splice(idx, 1);

  if (item.mesh.userData.contactShadow) {
    item.mesh.userData.contactShadow.visible = false;
  }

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
  soundEngine.setTurbo(false);
  jokers.turboRemaining = 0;
  jokers.cleanRemaining = 0;
  updateJokerUI();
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

  spawnFloatText(isTimeout ? t('timeUp') : t('trashed'), 'bad');
  showCustomerBubble(reason, 'bad');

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

  const scoreMultiplier = jokers.turboRemaining > 0 ? 2 : 1;
  const evalRes = evaluateIngredientAction(currentOrder, currentBurgerLayers, item.type, {
    scoreMultiplier
  });

  const placed = createFoodMesh(item.type, { withShadow: true, stacked: true });
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;
  stackBounce = 1.0; // Tactile squash-and-stretch landing bounce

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
    const serveBonus = calculateServeBonus(levelTimer, scoreMultiplier);
    addScore(serveBonus);

    soundEngine.setUrgent(false);
    soundEngine.setTurbo(false);
    jokers.turboRemaining = 0;
    jokers.cleanRemaining = 0;
    updateJokerUI();
    if (kitchen && kitchen.laneHighlightMesh) kitchen.laneHighlightMesh.visible = false;

    spawn3DBurst(new THREE.Vector3(handX, activeStackHeight + 0.25, currentHandZ), 0xfde047, 18, 2.2);

    const serveTarget = kitchen ? kitchen.serveTargetPos : new THREE.Vector3(-2.72, 0.14, 4.30);
    flingStackTo(serveTarget, false);

    activeStackGroup = new THREE.Group();
    chefHandGroup.add(activeStackGroup);

    soundEngine.playLevelWin();
    spawnFloatText(`${t('orderUp')} +${serveBonus}`, 'gold');
    showCustomerBubble(evalRes.quote, 'good');

    progress = markLevelCompleted(currentLevelConfig.level, levelTimer, runScore);
    const progNow = getOrderProgress(currentOrder, currentBurgerLayers);
    const reasonStr = t('winReason', {
      title: progNow.title,
      time: formatClock(levelTimer)
    });

    endScreenTimeout = setTimeout(() => {
      openResultModal(true, reasonStr);
    }, 760);
    return;
  }

  // Award Arcade Points (Requirement Hit vs. Paired Related Extra vs. Diminishing Repeat)
  if (evalRes.points > 0) {
    addScore(evalRes.points);
  }

  const landingPos = new THREE.Vector3(handX, activeStackHeight + 0.10, currentHandZ);

  if (evalRes.status === 'requirement_hit') {
    soundEngine.playRequirementHit(Math.max(0, evalRes.completedReqCount - 1));
    spawnFloatText(evalRes.label, 'gold');
    spawn3DBurst(landingPos, 0xfde047, 10, 1.5);
  } else if (evalRes.isRepeat) {
    soundEngine.playRepeatCatch(evalRes.points <= 0);
    spawnFloatText(evalRes.label, evalRes.points <= 0 ? 'muted' : 'good');
  } else if (evalRes.isRelated) {
    soundEngine.playRelatedCatch();
    spawnFloatText(evalRes.label, 'gold');
    spawn3DBurst(landingPos, 0x4ade80, 7, 1.2);
  } else {
    soundEngine.playCatch();
    spawnFloatText(evalRes.label, 'good');
    spawn3DBurst(landingPos, 0xfef3c7, 5, 1.0);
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
  modalOnboarding.classList.add('hidden');
  homeScreen.classList.add('hidden');
  modalLevels.classList.add('hidden');
  modalPause.classList.add('hidden');
  modalSettings.classList.add('hidden');
  modalResult.classList.add('hidden');
}

function buildShowcaseBurger() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.042;
  ['bottomBun', 'lettuce', 'patty', 'cheese', 'tomato', 'topBun'].forEach((k) => {
    const piece = createFoodMesh(k, { withShadow: true, stacked: true });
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
}

function openOnboardingModal() {
  phase = 'onboarding';
  clearLevelEntities();
  hideAllOverlays();
  hudEl.classList.add('hidden');
  onboardingChoice = settings.controlMode;
  btnOnbSelect.classList.toggle('active', onboardingChoice === 'select');
  btnOnbSlide.classList.toggle('active', onboardingChoice === 'slide');

  buildShowcaseBurger();
  applyChapterThemeForLevel(1);
  applyLanguageToDOM();
  modalOnboarding.classList.remove('hidden');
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
  soundEngine.setTurbo(false);
  soundEngine.setMusicMode('menu');

  progress = loadProgress();
  const playTarget = Math.max(1, Math.min(TOTAL_LEVELS, lastPlayedLevel || progress.unlockedLevel));

  applyChapterThemeForLevel(playTarget);
  refreshHomeText();

  btnHomePlay.onclick = () => {
    soundEngine.init();
    soundEngine.playUiClick();
    startLevel(playTarget);
  };

  buildShowcaseBurger();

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
  selectedChapterId = getChapterForLevel(lastPlayedLevel || progress.unlockedLevel).id;
  renderLevelsModal();
  modalLevels.classList.remove('hidden');
}

function renderLevelsModal() {
  const clearedCount = Object.keys(progress.bestTimes).length;
  levelsSummary.textContent = DEV_UNLOCK_ALL_LEVELS
    ? t('levelsSummaryDev', { cleared: clearedCount })
    : t('levelsSummary', {
        unlocked: progress.unlockedLevel,
        total: TOTAL_LEVELS,
        cleared: clearedCount
      });

  chapterTabsEl.innerHTML = '';
  CHAPTERS.forEach((ch) => {
    const tab = document.createElement('button');
    tab.className = `chapter-tab${ch.id === selectedChapterId ? ' active' : ''}`;
    tab.textContent = `${ch.start}–${ch.end}`;
    tab.onclick = () => {
      soundEngine.playUiClick();
      selectedChapterId = ch.id;
      // Live preview that chapter's 3D kitchen behind the modal!
      applyChapterThemeForLevel(ch.start);
      renderLevelsModal();
    };
    chapterTabsEl.appendChild(tab);
  });

  const activeChapter = CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0];
  chapterNameLabel.textContent = t('chapterLabel', {
    id: activeChapter.id,
    name: tChapter(activeChapter.id)
  });

  levelGridEl.innerHTML = '';
  for (let lvl = activeChapter.start; lvl <= activeChapter.end; lvl++) {
    const cfg = getLevelConfig(lvl);
    const unlocked = isLevelUnlocked(lvl, progress);
    const bestScore = progress.bestScores[lvl];
    const isDone = bestScore !== undefined;
    const isCurrent = lvl === progress.unlockedLevel;

    const btn = document.createElement('button');
    btn.className = 'level-tile';
    if (!unlocked) btn.classList.add('locked');
    else if (isDone) btn.classList.add('completed');
    if (isCurrent) btn.classList.add('current');
    btn.disabled = !unlocked;

    btn.innerHTML = `
      <span class="lvl-num">${unlocked ? lvl : '🔒'}</span>
      <span class="lvl-sub">${!unlocked ? `${cfg.speedMultiplier.toFixed(1)}×` : isDone ? `★${bestScore}` : `${cfg.speedMultiplier.toFixed(1)}×`}</span>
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

  lastPlayedLevel = levelNumber;
  currentLevelConfig = getLevelConfig(levelNumber);
  applyChapterThemeForLevel(levelNumber);

  currentOrder = generateLevelOrder(currentLevelConfig);
  levelTimer = currentLevelConfig.timeLimit;
  runScore = 0;
  hudScoreEl.textContent = '0';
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
  resetJokers();
  updateControlModeVisuals();
  resetHandWithBottomBun();
  updateTimerUI();

  soundEngine.setPaused(false);
  soundEngine.setUrgent(false);
  soundEngine.setTurbo(false);
  soundEngine.setMusicMode('game');
}

function openPauseMenu() {
  if (phase !== 'playing') return;
  soundEngine.playUiClick();
  phase = 'paused';
  soundEngine.setPaused(true);

  pauseLevelBadge.textContent = t('pauseBadge', {
    level: currentLevelConfig.level,
    chapter: currentLevelConfig.chapter.toUpperCase()
  });
  modalPause.classList.remove('hidden');
}

function resumeFromPause() {
  if (phase !== 'paused') return;
  soundEngine.playUiClick();
  modalPause.classList.add('hidden');
  soundEngine.setPaused(false);
  clock.getDelta();
  phase = 'playing';
  updateJokerUI();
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
  controlDescEl.textContent = isSelect ? t('ctrlSelectDesc') : t('ctrlSlideDesc');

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

function openResultModal(won, reasonText) {
  phase = 'result';
  hudEl.classList.add('hidden');
  modalPause.classList.add('hidden');

  const bestScoreForLevel = progress.bestScores[currentLevelConfig.level] || 0;
  resScore.textContent = runScore.toLocaleString();
  resBest.textContent = Math.max(bestScoreForLevel, won ? runScore : 0).toLocaleString();
  resTime.textContent = formatClock(levelTimer);
  resSpeed.textContent = `${currentLevelConfig.speedMultiplier.toFixed(2)}×`;

  if (won) {
    const isFinalLevel = currentLevelConfig.level >= TOTAL_LEVELS;
    resultBadge.textContent = t('resClearedBadge', { level: currentLevelConfig.level });
    resultBadge.className = 'modal-badge win';
    resultIcon.textContent = isFinalLevel ? '👑' : '🎉';
    resultTitle.textContent = isFinalLevel ? t('resMasterTitle') : t('resWinTitle');
    resultReason.textContent = reasonText;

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
    resultBadge.textContent = t('resFailedBadge', { level: currentLevelConfig.level });
    resultBadge.className = 'modal-badge fail';
    resultIcon.textContent = '🗑️';
    resultTitle.textContent = t('resFailTitle');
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

// --- Dual Control Input ('select' | buttery 1:1 'slide') ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let activeSlidePointerId = null;

function mapScreenXToLaneWorld(clientX) {
  const norm = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  return Math.max(-SLIDE_CLAMP_X, Math.min(SLIDE_CLAMP_X, norm * 2.25));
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
  if (phase !== 'playing') return;
  if (e.target.closest('button')) return;

  if (settings.controlMode === 'select') {
    const hitItem = raycastFallingIngredient(e.clientX, e.clientY);
    if (hitItem && activeFallingItems.includes(hitItem)) {
      pullItemDirectlyToBurger(hitItem);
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
    if (phase === 'playing') openPauseMenu();
    else if (phase === 'paused' && modalSettings.classList.contains('hidden')) resumeFromPause();
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// --- Onboarding Listeners ---
function switchLanguage(lang) {
  soundEngine.init();
  soundEngine.playUiClick();
  setLang(lang);
  settings = saveSettings({ language: lang });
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

// --- Home, Levels, Joker, Pause & Settings Listeners ---
btnHomeSettings.onclick = () => openSettingsModal('home');
btnHomeLevels.onclick = openLevelsModal;
btnCloseLevels.onclick = () => {
  soundEngine.playUiClick();
  modalLevels.classList.add('hidden');
  applyChapterThemeForLevel(lastPlayedLevel || progress.unlockedLevel);
};

btnJokerTime.onclick = activateTimeJoker;
btnJokerTurbo.onclick = activateTurboJoker;
btnJokerClean.onclick = activateCleanJoker;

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
window.addEventListener('resize', updateCameraForAspect);

// --- 60 FPS Main Render Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const isFrozen = phase === 'paused';

  // 1. Opening Camera Swoop & Gentle Live Home / Onboarding Breathing
  if (introSwoopActive) {
    introSwoopProgress = Math.min(1, introSwoopProgress + dt / 1.35);
    const ease = 1 - Math.pow(1 - introSwoopProgress, 3);
    const startPos = new THREE.Vector3(0, gameplayCamPos.y + 3.4, gameplayCamPos.z + 3.0);
    const startLook = new THREE.Vector3(0, gameplayCamLook.y + 1.5, gameplayCamLook.z - 2.2);
    camera.position.lerpVectors(startPos, gameplayCamPos, ease);
    const curLook = new THREE.Vector3().lerpVectors(startLook, gameplayCamLook, ease);
    camera.lookAt(curLook);
    if (introSwoopProgress >= 1) {
      introSwoopActive = false;
    }
  } else if (phase === 'home' || phase === 'onboarding') {
    camera.position.set(
      gameplayCamPos.x + Math.sin(elapsed * 0.48) * 0.28,
      gameplayCamPos.y + Math.cos(elapsed * 0.36) * 0.10,
      gameplayCamPos.z
    );
    camera.lookAt(gameplayCamLook);
  }

  // 2. Kitchen Belt, Front Roller, Grill Steam & Trash Lid Animations
  if (kitchen && !isFrozen) {
    const activeSpeed = phase === 'playing' ? getEffectiveBeltSpeed() : 0.65;
    const beltFactor = phase === 'playing' ? activeSpeed * 0.42 : 0.24;
    kitchen.beltTexture.offset.y -= dt * beltFactor;
    if (kitchen.beltNormal) kitchen.beltNormal.offset.y -= dt * beltFactor;
    if (kitchen.frontRoller) {
      kitchen.frontRoller.rotation.x += dt * (phase === 'playing' ? activeSpeed * 3.8 : 2.2);
    }

    kitchen.steamParticles.forEach((puff) => {
      puff.position.y += puff.userData.speed * dt;
      if (puff.position.y > 1.95) puff.position.y = 0.38;
      puff.material.opacity = Math.max(0, 0.28 * (1 - (puff.position.y - 0.38) / 1.57));
    });

    if (trashLidBounce > 0) {
      trashLidBounce = Math.max(0, trashLidBounce - dt * 2.1);
      kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.25;
    }
  }

  // 3. Burger Squash-and-Stretch Landing Spring + Select/Slide Z-Glide
  if (!isFrozen) {
    const desiredZ = settings.controlMode === 'slide' ? SLIDE_HAND_Z : SELECT_HAND_Z;
    currentHandZ += (desiredZ - currentHandZ) * (1 - Math.exp(-14 * dt));
    chefHandGroup.position.z = currentHandZ;

    if (stackBounce > 0) {
      stackBounce = Math.max(0, stackBounce - dt * 6.5);
      const squash = Math.sin(stackBounce * Math.PI) * 0.14;
      activeStackGroup.scale.set(1 + squash * 0.65, 1 - squash, 1 + squash * 0.65);
    } else {
      activeStackGroup.scale.set(1, 1, 1);
    }
  }

  // 4. 3D Particle Bursts
  if (!isFrozen) {
    for (let i = particleBursts.length - 1; i >= 0; i--) {
      const p = particleBursts[i];
      p.life += dt;
      const ratio = p.life / p.maxLife;
      if (ratio >= 1) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particleBursts.splice(i, 1);
        continue;
      }
      p.vy -= 7.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(1 - ratio * 0.75);
      p.mesh.material.opacity = 1 - ratio;
    }
  }

  // 5. Tapped Ingredients Flying Onto Burger (Select Mode)
  if (!isFrozen) {
    for (let i = magnetAnimations.length - 1; i >= 0; i--) {
      const mag = magnetAnimations[i];
      mag.t += dt / mag.duration;
      const p = Math.min(1, mag.t);
      const ease = 1 - Math.pow(1 - p, 2);

      const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, currentHandZ);
      mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
      mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.76;
      mag.item.mesh.rotation.y += dt * 10;
      mag.item.mesh.rotation.x *= 0.85;

      if (p >= 1) {
        scene.remove(mag.item.mesh);
        magnetAnimations.splice(i, 1);
        handleIngredientLanded(mag.item);
      }
    }

    // 6. Finished Burger Serving Arc & Failed Burger Trash-Fling Arc
    for (let i = flyingAnimations.length - 1; i >= 0; i--) {
      const anim = flyingAnimations[i];
      anim.t += dt / anim.duration;
      const p = Math.min(1, anim.t);
      anim.mesh.position.lerpVectors(anim.start, anim.end, p);
      anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.60 : 0.88);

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

  // 7. Active Gameplay Loop
  if (phase === 'playing') {
    // Update Joker Countdowns
    let jokerChanged = false;
    if (jokers.turboRemaining > 0) {
      jokers.turboRemaining = Math.max(0, jokers.turboRemaining - dt);
      jokerChanged = true;
      if (jokers.turboRemaining === 0) {
        soundEngine.setTurbo(false);
      }
    }
    if (jokers.cleanRemaining > 0) {
      jokers.cleanRemaining = Math.max(0, jokers.cleanRemaining - dt);
      jokerChanged = true;
    }
    if (jokerChanged) updateJokerUI();

    if (settings.controlMode === 'slide') {
      if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-SLIDE_CLAMP_X, targetHandX - dt * 4.2);
      if (keys['arrowright'] || keys['d']) targetHandX = Math.min(SLIDE_CLAMP_X, targetHandX + dt * 4.2);
    } else {
      targetHandX = 0;
    }

    const smoothLerp = 1 - Math.exp(-32 * dt);
    handX += (targetHandX - handX) * smoothLerp;
    chefHandGroup.position.x = handX;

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

    // Countdown Clock
    levelTimer -= dt;
    if (levelTimer <= 0) {
      levelTimer = 0;
      updateTimerUI();
      triggerLevelFail(t('failTimeout'), true);
    } else {
      updateTimerUI();
    }

    // Spawner (scales cadence cleanly during x2 Turbo so belt stays lively)
    const effectiveSpeed = getEffectiveBeltSpeed();
    const speedBoostRatio = effectiveSpeed / Math.max(0.1, currentLevelConfig.beltSpeed);
    spawnTimer -= dt * speedBoostRatio;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = currentLevelConfig.spawnInterval;
    }

    // Move Rolling Ingredients & Realistic Roller Tip-Over Physics
    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      if (!item.tipping && pos.y > BELT_Y) {
        item.vy -= 17 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 0.72) puff.position.y = 0.14;
        });
      }
      if (item.mesh.userData.flies) {
        item.mesh.userData.flies.forEach((fly) => {
          const ph = fly.userData.phase + elapsed * 7;
          fly.position.set(Math.cos(ph) * 0.27, 0.28 + Math.sin(ph * 1.6) * 0.09, Math.sin(ph) * 0.27);
        });
      }

      // Slide Mode ONLY: Catch items crossing the front roller onto the sliding burger
      if (
        settings.controlMode === 'slide' &&
        pos.z >= BELT_END_Z - 0.14 &&
        pos.z <= SLIDE_HAND_Z + 0.26 &&
        pos.y > -0.05
      ) {
        if (Math.abs(pos.x - handX) <= SLIDE_CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleIngredientLanded(item);
          continue;
        }
      }

      // Realistic Nose-Down Bend-Over Drop into the Recessed Drop-Pit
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

        if (pos.y < -0.72 || pos.z > 3.52) {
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

// --- Animated Splash Boot Sequence ---
async function bootGame() {
  const startMs = performance.now();
  applyLanguageToDOM();
  splashBarFill.style.width = '18%';
  splashStatus.textContent = t('splashBuilding');

  await preloadCustomModels((ratio) => {
    const pct = Math.round(20 + ratio * 65);
    splashBarFill.style.width = `${pct}%`;
  });

  splashBarFill.style.width = '92%';
  splashStatus.textContent = t('splashPreheating');

  const initialChapter = getChapterForLevel(progress.unlockedLevel);
  kitchen = buildKitchenEnvironment(scene, LANES, SELECT_HAND_Z, initialChapter.theme);
  applyChapterThemeForLevel(progress.unlockedLevel);
  updateControlModeVisuals();
  animate();

  const elapsedMs = performance.now() - startMs;
  const remainingMs = Math.max(0, 900 - elapsedMs);
  await new Promise((r) => setTimeout(r, remainingMs));

  splashBarFill.style.width = '100%';
  splashStatus.textContent = t('splashReady');

  setTimeout(() => {
    if (!settings.onboardingDone) {
      openOnboardingModal();
    } else {
      openHomeScreen(true);
    }
    splashScreen.classList.add('fade-out');
    setTimeout(() => splashScreen.classList.add('hidden'), 560);
  }, 220);
}

bootGame();
