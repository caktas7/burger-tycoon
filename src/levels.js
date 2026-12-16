import { tChapter } from './i18n.js';

const PROGRESS_SAVE_KEY = 'burger_kitchen_progress_v3';
const SETTINGS_SAVE_KEY = 'burger_kitchen_settings_v2';

// Set to false before Play Store release to enforce normal sequential unlocking
export const DEV_UNLOCK_ALL_LEVELS = true;

export const TOTAL_LEVELS = 100;
export const BURGERS_PER_LEVEL = 1;
export const LEVEL_TIME_LIMIT = 60; // Fixed 60s for every level
export const BASE_BELT_SPEED = 2.35; // 1.00x (2.35) at L1 -> 3.00x (7.05) at L100
export const BASE_SPAWN_INTERVAL = 0.70;

/**
 * 10 Distinct Kitchen Themes (1 per 10-level chapter).
 * Drives procedural wall textures, counter materials, rails/chutes, pendant lamps,
 * LED accents, ambient tint, and background mood in textures.js & models.js.
 */
export const CHAPTERS = [
  {
    id: 1, start: 1, end: 10,
    theme: {
      wallStyle: 'warmTile',
      wallPrimary: '#f6df9e',
      wallSecondary: '#e5c473',
      wallAccent: '#c2410c',
      groutColor: '#b99b6b',
      counterStyle: 'wood',
      counterPrimary: '#9c5f2c',
      counterSecondary: '#864e20',
      cabinetColor: 0x0f766e,
      metalColor: 0xdbe3ec,
      metalMetalness: 0.78,
      metalRoughness: 0.24,
      beltBg: '#22262e',
      beltLaneLine: 'rgba(245, 158, 11, 0.48)',
      lampColors: [0xdc2626, 0xeab308, 0x0d9488],
      ledColor: 0xffc864,
      bgHex: 0xe5c889,
      hemiSky: 0xffe9b8,
      hemiGround: 0x6b4b32,
      sunColor: 0xffe7b8,
      sunIntensity: 1.18,
      pointColor: 0xffbe5c,
      signTop: '#991b1b',
      signBot: '#c2410c',
      signBorder: '#facc15'
    }
  },
  {
    id: 2, start: 11, end: 20,
    theme: {
      wallStyle: 'checker',
      wallPrimary: '#fef9e7',
      wallSecondary: '#14b8a6',
      wallAccent: '#dc2626',
      groutColor: '#94a3b8',
      counterStyle: 'stone',
      counterPrimary: '#f8fafc',
      counterSecondary: '#e2e8f0',
      cabinetColor: 0xdc2626,
      metalColor: 0xf1f5f9,
      metalMetalness: 0.90,
      metalRoughness: 0.14,
      beltBg: '#1e2430',
      beltLaneLine: 'rgba(244, 63, 94, 0.55)',
      lampColors: [0xef4444, 0x14b8a6, 0xfef08a],
      ledColor: 0x5eead4,
      bgHex: 0xd7ece8,
      hemiSky: 0xf0fdfa,
      hemiGround: 0x64403e,
      sunColor: 0xfff5e0,
      sunIntensity: 1.22,
      pointColor: 0xffd180,
      signTop: '#0f766e',
      signBot: '#dc2626',
      signBorder: '#fef08a'
    }
  },
  {
    id: 3, start: 21, end: 30,
    theme: {
      wallStyle: 'coastal',
      wallPrimary: '#f8fafc',
      wallSecondary: '#0284c7',
      wallAccent: '#38bdf8',
      groutColor: '#cbd5e1',
      counterStyle: 'wood',
      counterPrimary: '#c9ad88',
      counterSecondary: '#b2946d',
      cabinetColor: 0x0369a1,
      metalColor: 0xe2e8f0,
      metalMetalness: 0.80,
      metalRoughness: 0.22,
      beltBg: '#1d2836',
      beltLaneLine: 'rgba(56, 189, 248, 0.58)',
      lampColors: [0x0284c7, 0xf8fafc, 0xf59e0b],
      ledColor: 0x7dd3fc,
      bgHex: 0xcbe8f6,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x6b604f,
      sunColor: 0xfffbeb,
      sunIntensity: 1.30,
      pointColor: 0xffe6a3,
      signTop: '#0369a1',
      signBot: '#0284c7',
      signBorder: '#fde047'
    }
  },
  {
    id: 4, start: 31, end: 40,
    theme: {
      wallStyle: 'brick',
      wallPrimary: '#9a3412',
      wallSecondary: '#7c2d12',
      wallAccent: '#b45309',
      groutColor: '#44403c',
      counterStyle: 'wood',
      counterPrimary: '#5c3419',
      counterSecondary: '#472510',
      cabinetColor: 0x292524,
      metalColor: 0xd97736,
      metalMetalness: 0.86,
      metalRoughness: 0.26,
      beltBg: '#1c1917',
      beltLaneLine: 'rgba(249, 115, 22, 0.62)',
      lampColors: [0xb45309, 0xd97736, 0x991b1b],
      ledColor: 0xfb923c,
      bgHex: 0x5c3624,
      hemiSky: 0xffd7a8,
      hemiGround: 0x3b1f14,
      sunColor: 0xffc785,
      sunIntensity: 1.15,
      pointColor: 0xff8c38,
      signTop: '#451a03',
      signBot: '#9a3412',
      signBorder: '#f59e0b'
    }
  },
  {
    id: 5, start: 41, end: 50,
    theme: {
      wallStyle: 'slate',
      wallPrimary: '#334155',
      wallSecondary: '#1e293b',
      wallAccent: '#f59e0b',
      groutColor: '#0f172a',
      counterStyle: 'stone',
      counterPrimary: '#64748b',
      counterSecondary: '#475569',
      cabinetColor: 0x1e293b,
      metalColor: 0x334155,
      metalMetalness: 0.84,
      metalRoughness: 0.30,
      beltBg: '#161b24',
      beltLaneLine: 'rgba(251, 191, 36, 0.56)',
      lampColors: [0x1e293b, 0xf59e0b, 0x1e293b],
      ledColor: 0xfde047,
      bgHex: 0x334155,
      hemiSky: 0xe2e8f0,
      hemiGround: 0x332b24,
      sunColor: 0xfff0d4,
      sunIntensity: 1.16,
      pointColor: 0xffc46b,
      signTop: '#0f172a',
      signBot: '#334155',
      signBorder: '#fbbf24'
    }
  },
  {
    id: 6, start: 51, end: 60,
    theme: {
      wallStyle: 'neon',
      wallPrimary: '#1e1b4b',
      wallSecondary: '#312e81',
      wallAccent: '#ec4899',
      groutColor: '#090d1f',
      counterStyle: 'stone',
      counterPrimary: '#1e293b',
      counterSecondary: '#0f172a',
      cabinetColor: 0x312e81,
      metalColor: 0x94a3b8,
      metalMetalness: 0.88,
      metalRoughness: 0.16,
      beltBg: '#0f172a',
      beltLaneLine: 'rgba(34, 211, 238, 0.72)',
      lampColors: [0xec4899, 0x06b6d4, 0xa855f7],
      ledColor: 0x22d3ee,
      bgHex: 0x18153b,
      hemiSky: 0xc7d2fe,
      hemiGround: 0x3b1240,
      sunColor: 0xfef0ff,
      sunIntensity: 1.12,
      pointColor: 0xf472b6,
      signTop: '#581c87',
      signBot: '#be185d',
      signBorder: '#22d3ee'
    }
  },
  {
    id: 7, start: 61, end: 70,
    theme: {
      wallStyle: 'emerald',
      wallPrimary: '#065f46',
      wallSecondary: '#047857',
      wallAccent: '#fbbf24',
      groutColor: '#064e3b',
      counterStyle: 'marble',
      counterPrimary: '#faf5eb',
      counterSecondary: '#e5dac3',
      cabinetColor: 0x064e3b,
      metalColor: 0xeab308,
      metalMetalness: 0.88,
      metalRoughness: 0.20,
      beltBg: '#1b2421',
      beltLaneLine: 'rgba(251, 191, 36, 0.58)',
      lampColors: [0xfef3c7, 0xd97706, 0xfef3c7],
      ledColor: 0xfde68a,
      bgHex: 0x114f3d,
      hemiSky: 0xfef9c3,
      hemiGround: 0x243b2c,
      sunColor: 0xfff3d1,
      sunIntensity: 1.22,
      pointColor: 0xfcd34d,
      signTop: '#064e3b',
      signBot: '#065f46',
      signBorder: '#fbbf24'
    }
  },
  {
    id: 8, start: 71, end: 80,
    theme: {
      wallStyle: 'terracotta',
      wallPrimary: '#d97757',
      wallSecondary: '#c25938',
      wallAccent: '#fbbf24',
      groutColor: '#9a3f26',
      counterStyle: 'marble',
      counterPrimary: '#efe1cc',
      counterSecondary: '#d8c2a3',
      cabinetColor: 0x7c2d12,
      metalColor: 0xc27836,
      metalMetalness: 0.84,
      metalRoughness: 0.24,
      beltBg: '#261d19',
      beltLaneLine: 'rgba(251, 146, 60, 0.65)',
      lampColors: [0xf97316, 0xfef08a, 0xea580c],
      ledColor: 0xfdba74,
      bgHex: 0xd47d58,
      hemiSky: 0xffedd5,
      hemiGround: 0x6b3220,
      sunColor: 0xffb36b,
      sunIntensity: 1.28,
      pointColor: 0xfb923c,
      signTop: '#9a3412',
      signBot: '#ea580c',
      signBorder: '#fef08a'
    }
  },
  {
    id: 9, start: 81, end: 90,
    theme: {
      wallStyle: 'obsidianMarble',
      wallPrimary: '#141418',
      wallSecondary: '#23232b',
      wallAccent: '#f59e0b',
      groutColor: '#09090b',
      counterStyle: 'darkMarble',
      counterPrimary: '#18181b',
      counterSecondary: '#27272a',
      cabinetColor: 0x18181b,
      metalColor: 0xf59e0b,
      metalMetalness: 0.94,
      metalRoughness: 0.15,
      beltBg: '#0c0d10',
      beltLaneLine: 'rgba(250, 204, 21, 0.72)',
      lampColors: [0xf59e0b, 0x18181b, 0xf59e0b],
      ledColor: 0xfacc15,
      bgHex: 0x141419,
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
    id: 10, start: 91, end: 100,
    theme: {
      wallStyle: 'whiteMarble',
      wallPrimary: '#f8fafc',
      wallSecondary: '#e2e8f0',
      wallAccent: '#eab308',
      groutColor: '#cbd5e1',
      counterStyle: 'marble',
      counterPrimary: '#ffffff',
      counterSecondary: '#f1f5f9',
      cabinetColor: 0xfef9e7,
      metalColor: 0xfbbf24,
      metalMetalness: 0.95,
      metalRoughness: 0.12,
      beltBg: '#1e222b',
      beltLaneLine: 'rgba(253, 224, 71, 0.78)',
      lampColors: [0xfef08a, 0xffffff, 0xfef08a],
      ledColor: 0xfffbeb,
      bgHex: 0xf1efe7,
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
  bestTimes: {},   // { [levelNumber]: bestSecondsRemaining }
  bestScores: {},  // { [levelNumber]: bestLevelScore }
  totalScore: 0    // Cumulative career score across all cleared runs
};

const DEFAULT_SETTINGS = {
  language: 'tr',         // Turkish default, switchable to 'en'
  musicVolume: 0.55,
  sfxVolume: 0.85,
  controlMode: 'select',  // 'select' | 'slide'
  adsRemoved: false,
  onboardingDone: false   // Triggers first-launch control selector once
};

export function getChapterForLevel(levelNumber) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  return CHAPTERS.find((c) => lvl >= c.start && lvl <= c.end) || CHAPTERS[0];
}

export function getThemeForLevel(levelNumber) {
  return getChapterForLevel(levelNumber).theme;
}

/**
 * Generates deterministic config for Levels 1..100:
 * - Fixed 1 burger per level, 1 heart, fixed 60-second timer
 * - Speed scales linearly from 1.00x (Level 1) to 3.00x (Level 100)
 * - Unlocks sauces, seafood (Fish & Salmon), double portions, combo proteins, and forbidden rules
 */
export function getLevelConfig(levelNumber) {
  const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber || 1)));
  const chapterObj = getChapterForLevel(level);

  const speedRatio = (level - 1) / (TOTAL_LEVELS - 1);
  const speedMultiplier = Number((1 + speedRatio * 2.0).toFixed(2));
  const beltSpeed = Number((BASE_BELT_SPEED * speedMultiplier).toFixed(2));

  const spawnInterval = Math.max(
    0.27,
    Number((BASE_SPAWN_INTERVAL / Math.pow(speedMultiplier, 0.72)).toFixed(2))
  );

  // Spoiled hazard ratio rises smoothly from 10% (Level 1) to 33% (Level 100)
  const spoiledChance = Number((0.10 + speedRatio * 0.23).toFixed(2));

  let minFillings = 2;
  let requiredTags = 0;
  let requireSauce = false;
  let maxForbidden = 0;
  let allowDoubleQty = false;
  let allowComboProtein = false;
  const allowSeafood = level >= 6;
  const seafoodSpotlight = chapterObj.id === 3; // Chapter 3: Coastal Seafood Grill spotlight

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
    seafoodSpotlight
  };
}

export const LEVELS = Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelConfig(i + 1));

// --- Progression & Arcade Score Persistence ---

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_SAVE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, bestTimes: {}, bestScores: {} };
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1)),
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      totalScore: Math.max(0, Math.floor(Number(parsed.totalScore) || 0))
    };
  } catch {
    return { ...DEFAULT_PROGRESS, bestTimes: {}, bestScores: {} };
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

export function getCareerScore(progress = loadProgress()) {
  const sumBest = Object.values(progress.bestScores || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  return Math.max(progress.totalScore || 0, sumBest);
}

export function markLevelCompleted(levelNumber, secondsRemaining = 0, runScore = 0) {
  const progress = loadProgress();
  const roundedTime = Math.max(0, Math.floor(secondsRemaining));
  const roundedScore = Math.max(0, Math.floor(runScore));

  const prevBestTime = progress.bestTimes[levelNumber] ?? -1;
  if (roundedTime > prevBestTime) {
    progress.bestTimes[levelNumber] = roundedTime;
  }

  const prevBestScore = progress.bestScores[levelNumber] ?? 0;
  if (roundedScore > prevBestScore) {
    progress.bestScores[levelNumber] = roundedScore;
  }

  progress.totalScore = (progress.totalScore || 0) + roundedScore;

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
  return { ...DEFAULT_PROGRESS, bestTimes: {}, bestScores: {} };
}

// --- Settings Persistence (Turkish Default, Language, Volumes, Controls, Onboarding) ---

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
