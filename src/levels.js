import { tChapter } from './i18n.js';

const PROGRESS_SAVE_KEY = 'burger_kitchen_progress_v5';
const SETTINGS_SAVE_KEY = 'burger_kitchen_settings_v4';

// Set to false before Play Store release to enforce sequential unlocking
export const DEV_UNLOCK_ALL_LEVELS = true;

export const TOTAL_LEVELS = 200;
export const MAX_STARS = TOTAL_LEVELS * 3; // 600 stars total
export const BURGERS_PER_LEVEL = 1;
export const LEVEL_TIME_LIMIT = 60;
export const BASE_BELT_SPEED = 2.35; // 1.00x (2.35) at L1 -> 3.10x (7.29) at L200
export const BASE_SPAWN_INTERVAL = 0.72;

/**
 * 10 Completely Different 3D Kitchen Architectures (20 levels per chapter = 200 levels).
 * `arch` drives unique 3D room geometry & props in models.js (not just color swaps).
 */
export const CHAPTERS = [
  {
    id: 1, start: 1, end: 20, arch: 'foodTruck',
    theme: {
      wallStyle: 'corrugated',
      wallPrimary: '#d97706',
      wallSecondary: '#b45309',
      wallAccent: '#fef08a',
      groutColor: '#78350f',
      metalColor: 0xdbe3ec,
      metalMetalness: 0.80,
      metalRoughness: 0.24,
      beltBg: '#1e222a',
      beltSlatColor: 0x2c3340,
      beltLaneLine: 'rgba(250, 204, 21, 0.52)',
      railGlowColor: 0xf59e0b,
      railGlowIntensity: 0.25,
      bgHex: 0x9bd0f5,
      hemiSky: 0xfff4d6,
      hemiGround: 0x6b4c35,
      sunColor: 0xffe9bd,
      sunIntensity: 1.25,
      pointColor: 0xffc66d,
      signTop: '#991b1b',
      signBot: '#ea580c',
      signBorder: '#fde047'
    }
  },
  {
    id: 2, start: 21, end: 40, arch: 'retroDiner',
    theme: {
      wallStyle: 'checker',
      wallPrimary: '#fef9e7',
      wallSecondary: '#14b8a6',
      wallAccent: '#dc2626',
      groutColor: '#94a3b8',
      metalColor: 0xf8fafc,
      metalMetalness: 0.94,
      metalRoughness: 0.12,
      beltBg: '#1c222e',
      beltSlatColor: 0x2a3242,
      beltLaneLine: 'rgba(244, 63, 94, 0.62)',
      railGlowColor: 0x5eead4,
      railGlowIntensity: 0.65,
      bgHex: 0xd5eeea,
      hemiSky: 0xf0fdfa,
      hemiGround: 0x6e3b3b,
      sunColor: 0xfff5e4,
      sunIntensity: 1.22,
      pointColor: 0xffd285,
      signTop: '#0f766e',
      signBot: '#dc2626',
      signBorder: '#fef08a'
    }
  },
  {
    id: 3, start: 41, end: 60, arch: 'coastalPier',
    theme: {
      wallStyle: 'coastal',
      wallPrimary: '#f8fafc',
      wallSecondary: '#0284c7',
      wallAccent: '#38bdf8',
      groutColor: '#cbd5e1',
      metalColor: 0xe2e8f0,
      metalMetalness: 0.78,
      metalRoughness: 0.24,
      beltBg: '#1b2636',
      beltSlatColor: 0x28384d,
      beltLaneLine: 'rgba(56, 189, 248, 0.62)',
      railGlowColor: 0x38bdf8,
      railGlowIntensity: 0.35,
      bgHex: 0x7dd3fc,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x7a6a52,
      sunColor: 0xfffdf0,
      sunIntensity: 1.34,
      pointColor: 0xffe8a3,
      signTop: '#0369a1',
      signBot: '#0284c7',
      signBorder: '#fde047'
    }
  },
  {
    id: 4, start: 61, end: 80, arch: 'smokehouse',
    theme: {
      wallStyle: 'brick',
      wallPrimary: '#9a3412',
      wallSecondary: '#7c2d12',
      wallAccent: '#b45309',
      groutColor: '#44403c',
      metalColor: 0x3f3a36,
      metalMetalness: 0.84,
      metalRoughness: 0.34,
      beltBg: '#1b1715',
      beltSlatColor: 0x2c2420,
      beltLaneLine: 'rgba(249, 115, 22, 0.68)',
      railGlowColor: 0xf97316,
      railGlowIntensity: 0.85,
      bgHex: 0x3d2216,
      hemiSky: 0xffd29d,
      hemiGround: 0x2e150c,
      sunColor: 0xffbe76,
      sunIntensity: 1.15,
      pointColor: 0xff7b29,
      signTop: '#451a03',
      signBot: '#9a3412',
      signBorder: '#f59e0b'
    }
  },
  {
    id: 5, start: 81, end: 100, arch: 'tokyoIzakaya',
    theme: {
      wallStyle: 'neon',
      wallPrimary: '#1e1b4b',
      wallSecondary: '#312e81',
      wallAccent: '#ec4899',
      groutColor: '#090d1f',
      metalColor: 0x94a3b8,
      metalMetalness: 0.88,
      metalRoughness: 0.18,
      beltBg: '#0f1628',
      beltSlatColor: 0x1c2540,
      beltLaneLine: 'rgba(34, 211, 238, 0.82)',
      railGlowColor: 0x22d3ee,
      railGlowIntensity: 1.95,
      bgHex: 0x100d29,
      hemiSky: 0xc7d2fe,
      hemiGround: 0x3b1240,
      sunColor: 0xffeef8,
      sunIntensity: 1.10,
      pointColor: 0xf472b6,
      signTop: '#581c87',
      signBot: '#be185d',
      signBorder: '#22d3ee'
    }
  },
  {
    id: 6, start: 101, end: 120, arch: 'industrialLoft',
    theme: {
      wallStyle: 'slate',
      wallPrimary: '#334155',
      wallSecondary: '#1e293b',
      wallAccent: '#d97736',
      groutColor: '#0f172a',
      metalColor: 0xb87333,
      metalMetalness: 0.88,
      metalRoughness: 0.22,
      beltBg: '#161b24',
      beltSlatColor: 0x252d3b,
      beltLaneLine: 'rgba(251, 191, 36, 0.58)',
      railGlowColor: 0xf59e0b,
      railGlowIntensity: 0.55,
      bgHex: 0x252e3d,
      hemiSky: 0xe2e8f0,
      hemiGround: 0x332720,
      sunColor: 0xffecd1,
      sunIntensity: 1.18,
      pointColor: 0xffb85c,
      signTop: '#0f172a',
      signBot: '#334155',
      signBorder: '#fbbf24'
    }
  },
  {
    id: 7, start: 121, end: 140, arch: 'parisianBistro',
    theme: {
      wallStyle: 'emerald',
      wallPrimary: '#065f46',
      wallSecondary: '#047857',
      wallAccent: '#fbbf24',
      groutColor: '#064e3b',
      metalColor: 0xeab308,
      metalMetalness: 0.90,
      metalRoughness: 0.18,
      beltBg: '#1a2320',
      beltSlatColor: 0x263430,
      beltLaneLine: 'rgba(251, 191, 36, 0.62)',
      railGlowColor: 0xfbbf24,
      railGlowIntensity: 0.65,
      bgHex: 0x0d3d2f,
      hemiSky: 0xfef9c3,
      hemiGround: 0x243b2c,
      sunColor: 0xfff3d1,
      sunIntensity: 1.24,
      pointColor: 0xfcd34d,
      signTop: '#064e3b',
      signBot: '#065f46',
      signBorder: '#fbbf24'
    }
  },
  {
    id: 8, start: 141, end: 160, arch: 'sunsetRooftop',
    theme: {
      wallStyle: 'terracotta',
      wallPrimary: '#d97757',
      wallSecondary: '#c25938',
      wallAccent: '#fbbf24',
      groutColor: '#9a3f26',
      metalColor: 0xd98a4a,
      metalMetalness: 0.85,
      metalRoughness: 0.22,
      beltBg: '#241b18',
      beltSlatColor: 0x362823,
      beltLaneLine: 'rgba(251, 146, 60, 0.70)',
      railGlowColor: 0xfb923c,
      railGlowIntensity: 0.85,
      bgHex: 0xfb923c,
      hemiSky: 0xffedd5,
      hemiGround: 0x5c2618,
      sunColor: 0xffb36b,
      sunIntensity: 1.30,
      pointColor: 0xfdba74,
      signTop: '#7c2d12',
      signBot: '#ea580c',
      signBorder: '#fef08a'
    }
  },
  {
    id: 9, start: 161, end: 180, arch: 'obsidianSteakhouse',
    theme: {
      wallStyle: 'obsidianMarble',
      wallPrimary: '#141418',
      wallSecondary: '#23232b',
      wallAccent: '#f59e0b',
      groutColor: '#09090b',
      metalColor: 0xf59e0b,
      metalMetalness: 0.94,
      metalRoughness: 0.14,
      beltBg: '#0c0d10',
      beltSlatColor: 0x1b1d24,
      beltLaneLine: 'rgba(250, 204, 21, 0.80)',
      railGlowColor: 0xf59e0b,
      railGlowIntensity: 1.65,
      bgHex: 0x0e0e14,
      hemiSky: 0xfef3c7,
      hemiGround: 0x261d14,
      sunColor: 0xffe4a8,
      sunIntensity: 1.24,
      pointColor: 0xfbbf24,
      signTop: '#09090b',
      signBot: '#27272a',
      signBorder: '#fbbf24'
    }
  },
  {
    id: 10, start: 181, end: 200, arch: 'michelinHall',
    theme: {
      wallStyle: 'whiteMarble',
      wallPrimary: '#f8fafc',
      wallSecondary: '#e2e8f0',
      wallAccent: '#eab308',
      groutColor: '#cbd5e1',
      metalColor: 0xfbbf24,
      metalMetalness: 0.96,
      metalRoughness: 0.10,
      beltBg: '#1c2029',
      beltSlatColor: 0x2b313e,
      beltLaneLine: 'rgba(253, 224, 71, 0.84)',
      railGlowColor: 0xfde047,
      railGlowIntensity: 1.45,
      bgHex: 0xf3f0e6,
      hemiSky: 0xffffff,
      hemiGround: 0x8c7b60,
      sunColor: 0xfffdf5,
      sunIntensity: 1.32,
      pointColor: 0xfef08a,
      signTop: '#1c1917',
      signBot: '#44403c',
      signBorder: '#fde047'
    }
  }
];

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  bestTimes: {},       // { [levelNumber]: bestSecondsRemaining }
  bestScores: {},      // { [levelNumber]: bestLevelScore }
  stars: {},           // { [levelNumber]: 1 | 2 | 3 }
  totalScore: 0,       // Cumulative career score
  endlessBestScore: 0,
  endlessBestBurgers: 0
};

const DEFAULT_SETTINGS = {
  language: 'tr',         // Turkish default, switchable to 'en'
  musicVolume: 0.55,
  sfxVolume: 0.85,
  controlMode: 'select',  // 'select' | 'slide'
  hapticsEnabled: true,
  adsRemoved: false,
  onboardingDone: false
};

export function getChapterForLevel(levelNumber) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  return CHAPTERS.find((c) => lvl >= c.start && lvl <= c.end) || CHAPTERS[0];
}

export function getThemeForLevel(levelNumber) {
  return getChapterForLevel(levelNumber).theme;
}

/**
 * Generates deterministic config for Levels 1..200:
 * - Always 1 signature burger per level, 1 heart, fixed 60-second clock
 * - Speed scales smoothly from 1.00x (Level 1) to 3.10x (Level 200)
 * - Introduces sauces, seafood (Fish & Salmon), double portions, combo proteins, and forbidden rules
 */
export function getLevelConfig(levelNumber) {
  const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  const chapterObj = getChapterForLevel(level);

  const speedRatio = (level - 1) / (TOTAL_LEVELS - 1);
  const speedMultiplier = Number((1 + speedRatio * 2.10).toFixed(2));
  const beltSpeed = Number((BASE_BELT_SPEED * speedMultiplier).toFixed(2));

  const spawnInterval = Math.max(
    0.26,
    Number((BASE_SPAWN_INTERVAL / Math.pow(speedMultiplier, 0.72)).toFixed(2))
  );

  // Spoiled hazard ratio rises smoothly from 10% (L1) to 34% (L200)
  const spoiledChance = Number((0.10 + speedRatio * 0.24).toFixed(2));

  let minFillings = 2;
  let requiredTags = 0;
  let requireSauce = false;
  let maxForbidden = 0;
  let allowDoubleQty = false;
  let allowComboProtein = false;
  const allowSeafood = level >= 12;
  const seafoodSpotlight = chapterObj.id === 3; // Chapter 3 (L41–60): Coastal Pier Grill

  if (level <= 10) {
    minFillings = 2;
    requiredTags = 0;
  } else if (level <= 20) {
    minFillings = 3;
    requiredTags = 1;
  } else if (level <= 40) {
    minFillings = 3;
    requiredTags = 1;
    requireSauce = true;
    maxForbidden = 1;
  } else if (level <= 60) {
    minFillings = 3;
    requiredTags = 1;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = level >= 50;
  } else if (level <= 90) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = true;
  } else if (level <= 115) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 1;
    allowDoubleQty = true;
    allowComboProtein = true;
  } else if (level <= 145) {
    minFillings = 4;
    requiredTags = 2;
    requireSauce = true;
    maxForbidden = 2;
    allowDoubleQty = true;
    allowComboProtein = true;
  } else if (level <= 180) {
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

  // 3-Star thresholds: [1★ clear, 2★ paired + steady pace, 3★ fast + paired / x2 belt pickup]
  const twoStar = 1050 + chapterObj.id * 45;
  const threeStar = 1480 + chapterObj.id * 65;

  return {
    level,
    chapterId: chapterObj.id,
    arch: chapterObj.arch,
    chapter: tChapter(chapterObj.id),
    theme: chapterObj.theme,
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
    allowComboProtein,
    allowSeafood,
    seafoodSpotlight,
    starThresholds: [1, twoStar, threeStar]
  };
}

/**
 * Generates dynamic scaling wave config for Endless Rush Mode ('Sonsuz Mod').
 * Rotates through all 10 unique 3D kitchen architectures every 3 burgers served.
 */
export function getEndlessWaveConfig(burgerNumber) {
  const wave = Math.max(1, Math.floor(burgerNumber || 1));
  const chapterIndex = Math.floor((wave - 1) / 3) % CHAPTERS.length;
  const chapterObj = CHAPTERS[chapterIndex];

  const speedMultiplier = Number(Math.min(3.30, 1.15 + (wave - 1) * 0.10).toFixed(2));
  const beltSpeed = Number((BASE_BELT_SPEED * speedMultiplier).toFixed(2));
  const spawnInterval = Math.max(
    0.25,
    Number((BASE_SPAWN_INTERVAL / Math.pow(speedMultiplier, 0.72)).toFixed(2))
  );
  const spoiledChance = Number(Math.min(0.35, 0.12 + (wave - 1) * 0.015).toFixed(2));

  return {
    level: wave,
    isEndless: true,
    chapterId: chapterObj.id,
    arch: chapterObj.arch,
    chapter: tChapter(chapterObj.id),
    theme: chapterObj.theme,
    burgerCount: 999,
    hearts: 1,
    timeLimit: 45,
    bonusSecPerBurger: 12,
    speedMultiplier,
    beltSpeed,
    spawnInterval,
    spoiledChance,
    minFillings: wave <= 2 ? 3 : wave <= 6 ? 4 : 5,
    requiredTags: wave <= 2 ? 1 : wave <= 8 ? 2 : 3,
    requireSauce: wave >= 2,
    maxForbidden: wave <= 3 ? 0 : wave <= 8 ? 1 : 2,
    allowDoubleQty: wave >= 5,
    allowComboProtein: wave >= 6,
    allowSeafood: true,
    seafoodSpotlight: chapterObj.id === 3,
    starThresholds: [1, 1500, 3000]
  };
}

export const LEVELS = Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelConfig(i + 1));

// --- Progression, Stars & Endless Persistence ---

function cloneDefaultProgress() {
  return {
    ...DEFAULT_PROGRESS,
    bestTimes: {},
    bestScores: {},
    stars: {}
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_SAVE_KEY);
    if (!raw) return cloneDefaultProgress();
    const parsed = JSON.parse(raw);

    return {
      unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1)),
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
      totalScore: Math.max(0, Math.floor(Number(parsed.totalScore) || 0)),
      endlessBestScore: Math.max(0, Math.floor(Number(parsed.endlessBestScore) || 0)),
      endlessBestBurgers: Math.max(0, Math.floor(Number(parsed.endlessBestBurgers) || 0))
    };
  } catch {
    return cloneDefaultProgress();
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
  if (DEV_UNLOCK_ALL_LEVELS) {
    return levelNumber >= 1 && levelNumber <= TOTAL_LEVELS;
  }
  return levelNumber >= 1 && levelNumber <= progress.unlockedLevel;
}

export function getTotalStars(progress = loadProgress()) {
  return Object.values(progress.stars || {}).reduce(
    (sum, s) => sum + Math.max(0, Math.min(3, Number(s) || 0)),
    0
  );
}

export function calculateLevelStars(levelConfig, runScore) {
  const [, twoStar, threeStar] = levelConfig.starThresholds || [1, 1100, 1550];
  if (runScore >= threeStar) return 3;
  if (runScore >= twoStar) return 2;
  return 1;
}

export function markLevelCompleted(levelConfig, secondsRemaining = 0, runScore = 0) {
  const progress = loadProgress();
  const levelNumber = levelConfig.level;
  const roundedTime = Math.max(0, Math.floor(secondsRemaining));
  const roundedScore = Math.max(0, Math.floor(runScore));
  const starsEarned = calculateLevelStars(levelConfig, roundedScore);

  const prevBestTime = progress.bestTimes[levelNumber] ?? -1;
  if (roundedTime > prevBestTime) {
    progress.bestTimes[levelNumber] = roundedTime;
  }

  const prevBestScore = progress.bestScores[levelNumber] ?? 0;
  const isNewBest = roundedScore > prevBestScore;
  if (isNewBest) {
    progress.bestScores[levelNumber] = roundedScore;
  }

  const prevStars = progress.stars[levelNumber] ?? 0;
  if (starsEarned > prevStars) {
    progress.stars[levelNumber] = starsEarned;
  }

  progress.totalScore = (progress.totalScore || 0) + roundedScore;

  if (levelNumber >= progress.unlockedLevel && levelNumber < TOTAL_LEVELS) {
    progress.unlockedLevel = levelNumber + 1;
  }

  saveProgress(progress);
  return { progress, starsEarned, isNewBest };
}

export function recordEndlessRun(burgersServed = 0, runScore = 0) {
  const progress = loadProgress();
  const cleanScore = Math.max(0, Math.floor(runScore));
  const cleanBurgers = Math.max(0, Math.floor(burgersServed));

  const isNewRecord = cleanScore > (progress.endlessBestScore || 0);
  if (isNewRecord) {
    progress.endlessBestScore = cleanScore;
  }
  if (cleanBurgers > (progress.endlessBestBurgers || 0)) {
    progress.endlessBestBurgers = cleanBurgers;
  }

  progress.totalScore = (progress.totalScore || 0) + cleanScore;
  saveProgress(progress);
  return { progress, isNewRecord };
}

export function resetProgress() {
  try {
    localStorage.removeItem(PROGRESS_SAVE_KEY);
  } catch {
    // Ignore
  }
  return cloneDefaultProgress();
}

// --- Settings Persistence (Turkish Default, Language, Volumes, Controls, Haptics) ---

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_SAVE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      language: parsed.language === 'en' ? 'en' : 'tr',
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      controlMode: parsed.controlMode === 'slide' ? 'slide' : 'select',
      hapticsEnabled: parsed.hapticsEnabled !== undefined ? Boolean(parsed.hapticsEnabled) : true,
      adsRemoved: Boolean(parsed.adsRemoved),
      onboardingDone: Boolean(parsed.onboardingDone)
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partialUpdate) {
  const current = loadSettings();
  const next = {
    language: partialUpdate.language === 'en'
      ? 'en'
      : partialUpdate.language === 'tr'
        ? 'tr'
        : current.language,
    musicVolume: clamp01(partialUpdate.musicVolume, current.musicVolume),
    sfxVolume: clamp01(partialUpdate.sfxVolume, current.sfxVolume),
    controlMode: partialUpdate.controlMode === 'slide'
      ? 'slide'
      : partialUpdate.controlMode === 'select'
        ? 'select'
        : current.controlMode,
    hapticsEnabled: partialUpdate.hapticsEnabled !== undefined
      ? Boolean(partialUpdate.hapticsEnabled)
      : current.hapticsEnabled,
    adsRemoved: partialUpdate.adsRemoved !== undefined ? Boolean(partialUpdate.adsRemoved) : current.adsRemoved,
    onboardingDone: partialUpdate.onboardingDone !== undefined
      ? Boolean(partialUpdate.onboardingDone)
      : current.onboardingDone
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
