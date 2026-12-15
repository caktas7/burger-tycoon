const PROGRESS_SAVE_KEY = 'burger_kitchen_progress_v1';
const SETTINGS_SAVE_KEY = 'burger_kitchen_settings_v1';

export const TOTAL_LEVELS = 30;
export const BURGERS_PER_LEVEL = 3;
export const BASE_BELT_SPEED = 2.15;
export const BASE_SPAWN_INTERVAL = 0.72; // 4-lane conveyor cadence
export const BASE_SECONDS_PER_BURGER = 60; // Change to 40 later if you want a tighter 120s clock

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  bestTimes: {} // { [levelNumber]: bestSecondsRemaining }
};

const DEFAULT_SETTINGS = {
  musicVolume: 0.55,
  sfxVolume: 0.85,
  controlMode: 'select', // 'select' (default) | 'slide'
  adsRemoved: false
};

/**
 * Generates deterministic config for any level (1..30, and future-proofed beyond 30).
 * - Fixed 3 burgers per level on one shared timer
 * - Speed rises +5% every 3 levels, capped at +100% (2.00x base speed)
 * - Timer starts at 60s per burger (180s total) and drops 1s per burger (-3s total) every 3 levels
 */
export function getLevelConfig(levelNumber) {
  const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  const tier = Math.floor((level - 1) / 3); // 0 for L1-3, 1 for L4-6, ..., 9 for L28-30

  // +5% every 3 levels, strictly capped at +100% (2.00x)
  const speedMultiplier = Math.min(2.0, Number((1 + tier * 0.05).toFixed(2)));
  const beltSpeed = Number((BASE_BELT_SPEED * speedMultiplier).toFixed(2));
  const spawnInterval = Math.max(0.36, Number((BASE_SPAWN_INTERVAL / Math.sqrt(speedMultiplier)).toFixed(2)));

  // Shared timer for all 3 burgers: (60 - tier) * 3 seconds, floored at 60s
  const secondsPerBurger = Math.max(20, BASE_SECONDS_PER_BURGER - tier);
  const timeLimit = secondsPerBurger * BURGERS_PER_LEVEL;

  // Order complexity, spoiled food density, and chapter label
  let chapter = 'Opening Shift';
  let minFillings = 2;
  let maxForbidden = 0;
  let requiredTags = 0;
  let allowDoubleQty = false;
  let allowComboProtein = false;
  let spoiledChance = 0.12;

  if (level <= 3) {
    chapter = 'Opening Shift';
    minFillings = 2;
    maxForbidden = 0;
    requiredTags = 0;
    spoiledChance = 0.10 + (level - 1) * 0.02;
  } else if (level <= 6) {
    chapter = 'Picky Guests';
    minFillings = 3;
    maxForbidden = 1;
    requiredTags = 0;
    spoiledChance = 0.15;
  } else if (level <= 9) {
    chapter = 'Special Toppings';
    minFillings = 3;
    maxForbidden = 1;
    requiredTags = 1;
    spoiledChance = 0.17;
  } else if (level <= 12) {
    chapter = 'Extra Portions';
    minFillings = 3;
    maxForbidden = 1;
    requiredTags = 1;
    allowDoubleQty = true;
    spoiledChance = 0.19;
  } else if (level <= 18) {
    chapter = 'Combo Grill';
    minFillings = 3;
    maxForbidden = 1;
    requiredTags = 1;
    allowDoubleQty = true;
    allowComboProtein = true;
    spoiledChance = 0.21;
  } else if (level <= 24) {
    chapter = 'Dinner Rush';
    minFillings = 4;
    maxForbidden = 2;
    requiredTags = 1;
    allowDoubleQty = true;
    allowComboProtein = true;
    spoiledChance = 0.24;
  } else {
    chapter = 'Master Chef';
    minFillings = 4;
    maxForbidden = 2;
    requiredTags = 2;
    allowDoubleQty = true;
    allowComboProtein = true;
    spoiledChance = 0.27;
  }

  return {
    level,
    tier,
    chapter,
    burgerCount: BURGERS_PER_LEVEL,
    hearts: 1,
    speedMultiplier,
    beltSpeed,
    spawnInterval,
    timeLimit,
    minFillings,
    maxForbidden,
    requiredTags,
    allowDoubleQty,
    allowComboProtein,
    spoiledChance
  };
}

export const LEVELS = Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelConfig(i + 1));

// --- Progression Persistence (Offline localStorage) ---

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_SAVE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, bestTimes: {} };
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1)),
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {}
    };
  } catch {
    return { ...DEFAULT_PROGRESS, bestTimes: {} };
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function isLevelUnlocked(levelNumber, progress = loadProgress()) {
  return levelNumber >= 1 && levelNumber <= progress.unlockedLevel;
}

export function markLevelCompleted(levelNumber, secondsRemaining = 0) {
  const progress = loadProgress();
  const roundedTime = Math.max(0, Math.floor(secondsRemaining));
  const prevBest = progress.bestTimes[levelNumber] ?? -1;

  if (roundedTime > prevBest) {
    progress.bestTimes[levelNumber] = roundedTime;
  }
  if (levelNumber >= progress.unlockedLevel && levelNumber < TOTAL_LEVELS) {
    progress.unlockedLevel = levelNumber + 1;
  }

  saveProgress(progress);
  return progress;
}

export function resetProgress() {
  try {
    localStorage.removeItem(PROGRESS_SAVE_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_PROGRESS, bestTimes: {} };
}

// --- Settings Persistence (Volumes, Controls, Remove Ads) ---

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_SAVE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      controlMode: parsed.controlMode === 'slide' ? 'slide' : 'select',
      adsRemoved: Boolean(parsed.adsRemoved)
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partialUpdate) {
  const current = loadSettings();
  const next = {
    musicVolume: clamp01(partialUpdate.musicVolume, current.musicVolume),
    sfxVolume: clamp01(partialUpdate.sfxVolume, current.sfxVolume),
    controlMode: partialUpdate.controlMode === 'slide'
      ? 'slide'
      : partialUpdate.controlMode === 'select'
        ? 'select'
        : current.controlMode,
    adsRemoved: partialUpdate.adsRemoved !== undefined ? Boolean(partialUpdate.adsRemoved) : current.adsRemoved
  };

  try {
    localStorage.setItem(SETTINGS_SAVE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

function clamp01(val, fallback) {
  const num = Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}
