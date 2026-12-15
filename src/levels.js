const PROGRESS_SAVE_KEY = 'burger_kitchen_progress_v2';
const SETTINGS_SAVE_KEY = 'burger_kitchen_settings_v1';

export const TOTAL_LEVELS = 100;
export const BURGERS_PER_LEVEL = 1;
export const LEVEL_TIME_LIMIT = 60; // Fixed 60s for every level
export const BASE_BELT_SPEED = 2.25; // 1.0x at Level 1 -> 3.0x (6.75) at Level 100
export const BASE_SPAWN_INTERVAL = 0.72;

export const CHAPTERS = [
  { id: 1,  start: 1,  end: 10,  name: 'Opening Shift' },
  { id: 2,  start: 11, end: 20,  name: 'Sauce Station' },
  { id: 3,  start: 21, end: 30,  name: 'Picky Guests' },
  { id: 4,  start: 31, end: 40,  name: 'Double Portions' },
  { id: 5,  start: 41, end: 50,  name: 'Combo Grill' },
  { id: 6,  start: 51, end: 60,  name: 'Lunch Rush' },
  { id: 7,  start: 61, end: 70,  name: 'Bistro Specials' },
  { id: 8,  start: 71, end: 80,  name: 'Dinner Rush' },
  { id: 9,  start: 81, end: 90,  name: 'Executive Line' },
  { id: 10, start: 91, end: 100, name: 'Master Chef' }
];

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

export function getChapterForLevel(levelNumber) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  return CHAPTERS.find((c) => lvl >= c.start && lvl <= c.end) || CHAPTERS[0];
}

/**
 * Generates deterministic config for Levels 1..100:
 * - Fixed 1 burger per level, 1 heart, fixed 60-second timer
 * - Speed scales linearly from 1.00x (Level 1) to 3.00x (Level 100)
 * - Order complexity & spoiled hazard rate climb steadily across all 10 chapters
 */
export function getLevelConfig(levelNumber) {
  const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  const chapterObj = getChapterForLevel(level);

  // Smooth linear ramp: 1.00x at Level 1 -> 3.00x at Level 100
  const speedRatio = (level - 1) / (TOTAL_LEVELS - 1);
  const speedMultiplier = Number((1 + speedRatio * 2.0).toFixed(2));
  const beltSpeed = Number((BASE_BELT_SPEED * speedMultiplier).toFixed(2));

  // Keep visible item density balanced on the longer 4-lane belt as speed rises
  const spawnInterval = Math.max(
    0.28,
    Number((BASE_SPAWN_INTERVAL / Math.pow(speedMultiplier, 0.72)).toFixed(2))
  );

  // Spoiled hazard ratio rises gently from 10% (Level 1) to 33% (Level 100)
  const spoiledChance = Number((0.10 + speedRatio * 0.23).toFixed(2));

  let minFillings = 2;
  let requiredTags = 0;
  let requireSauce = false;
  let maxForbidden = 0;
  let allowDoubleQty = false;
  let allowComboProtein = false;

  if (level <= 5) {
    minFillings = 2;
    requiredTags = 0;
  } else if (level <= 10) {
    minFillings = 3;
    requiredTags = 1;
  } else if (level <= 20) {
    minFillings = 3;
    requiredTags = 1;
    requireSauce = true;
    maxForbidden = 1;
  } else if (level <= 30) {
    minFillings = 3;
    requiredTags = 1;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = level >= 26;
  } else if (level <= 45) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = true;
  } else if (level <= 55) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = true;
    allowComboProtein = true;
  } else if (level <= 70) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 2;
    allowDoubleQty = true;
    allowComboProtein = true;
  } else if (level <= 90) {
    minFillings = 5;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 2;
    allowDoubleQty = true;
    allowComboProtein = true;
  } else {
    minFillings = 5;
    requiredTags = 3;
    requireSauce = true;
    maxForbidden = 2;
    allowDoubleQty = true;
    allowComboProtein = true;
  }

  return {
    level,
    chapterId: chapterObj.id,
    chapter: chapterObj.name,
    burgerCount: BURGERS_PER_LEVEL,
    hearts: 1,
    timeLimit: LEVEL_TIME_LIMIT,
    speedMultiplier,
    beltSpeed,
    spawnInterval,
    spoiledChance,
    minFillings,
    requiredTags,
    requireSauce,
    maxForbidden,
    allowDoubleQty,
    allowComboProtein
  };
}

export const LEVELS = Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelConfig(i + 1));

// --- Progression Persistence ---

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

// --- Settings Persistence ---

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
