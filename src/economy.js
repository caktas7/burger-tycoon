import { getLang, tIngredient } from './i18n.js';
import { INGREDIENT_KEYS, HAZARD_KEYS } from './art.js';

export const JOKER_KEYS = ['jokerTime', 'jokerTurbo', 'jokerClean'];

export const SPOILED_KEYS = HAZARD_KEYS;
const SPOILED_SET = new Set(SPOILED_KEYS);

// Ingredients needed, by position (1-10) inside a chapter. 10 is the boss.
const ORDER_SIZE = [3, 3, 3, 4, 4, 4, 5, 5, 5, 6];

const WIN_QUOTES_TR = [
  'Tam istediğim gibi!',
  'Mükemmel lezzet!',
  'Ellerine sağlık şef!',
  'Şahane burger!',
  'Beş yıldızlık!'
];

const WIN_QUOTES_EN = [
  'Made to perfection!',
  'Exactly what I ordered!',
  'Chef’s kiss!',
  'Five-star burger!',
  'So fresh and juicy!'
];

export function isJokerKey(key) {
  return key === 'jokerTime' || key === 'jokerTurbo' || key === 'jokerClean';
}

export function isSpoiledKey(key) {
  return SPOILED_SET.has(key);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function countByKey(addedKeys) {
  const counts = Object.create(null);
  for (let i = 0; i < addedKeys.length; i++) {
    const k = addedKeys[i];
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
}

export function generateLevelOrder(levelConfig) {
  const lvl = Math.max(1, Number(levelConfig?.level) || 1);
  const endless = Boolean(levelConfig?.isEndless);
  const pos = ((lvl - 1) % 10) + 1;

  // Each chapter starts with 6 ingredients and reaches all 15 at its boss.
  const pool = INGREDIENT_KEYS.slice(0, endless ? 15 : Math.min(15, 5 + pos));
  const size = endless ? Math.min(6, 3 + Math.floor(lvl / 3)) : ORDER_SIZE[pos - 1];
  const picks = [...pool].sort(() => Math.random() - 0.5).slice(0, size);
  const isBoss = !endless && pos === 10;

  return {
    titleKey: picks.join('_'),
    titleTr: isBoss ? 'Patron Burgeri' : 'Şefin Burgeri',
    titleEn: isBoss ? 'Boss Burger' : 'Chef’s Special',
    requirements: picks.map((key) => ({ key, target: 1 })),
    pool,
    allowedHazards: endless ? HAZARD_KEYS : HAZARD_KEYS.slice(0, Math.min(5, 2 + Math.floor(pos / 3))),
    hazardChance: Math.min(0.20, 0.08 + lvl * 0.002)
  };
}

export function getOrderProgress(order, addedKeys = []) {
  const counts = countByKey(addedKeys);
  const isTr = getLang() === 'tr';

  let allRequirementsMet = true;
  const requirements = (order?.requirements || []).map((req) => {
    const current = counts[req.key] || 0;
    const done = current >= req.target;
    if (!done) allRequirementsMet = false;
    return {
      key: req.key,
      label: tIngredient(req.key),
      current: Math.min(current, req.target),
      target: req.target,
      done
    };
  });

  const fillingsCount = addedKeys.filter((k) => k !== 'bottomBun' && k !== 'topBun').length;

  return {
    title: isTr ? (order?.titleTr || 'Burger') : (order?.titleEn || 'Burger'),
    requirements,
    forbidden: [],
    fillingsCount,
    minFillings: 0,
    minFillingsMet: true,
    showFillingsTag: false,
    allRequirementsMet
  };
}

export function calculateServeBonus(levelTimer, scoreMultiplier = 1, opts = {}) {
  const mult = Math.max(1, Number(scoreMultiplier) || 1);
  if (opts.isEndless) {
    const wave = Math.max(1, Number(opts.waveNumber) || 1);
    return Math.round((250 + wave * 35) * mult);
  }
  if (opts.isFinalBurger) {
    const timeBonus = Math.max(0, Math.round(levelTimer * 18));
    return Math.round((350 + timeBonus) * mult);
  }
  return Math.round(220 * mult);
}

export function evaluateIngredientAction(order, addedKeys = [], itemType, opts = {}) {
  const isTr = getLang() === 'tr';
  const mult = Math.max(1, Number(opts.scoreMultiplier) || 1);
  const streakBonus = Math.max(0, Number(opts.streakBonus) || 0);
  const itemName = tIngredient(itemType);

  // 1. Spoiled or burnt hazard -> trash burger & cancel the whole level
  if (isSpoiledKey(itemType)) {
    return {
      status: 'spoiled_fail',
      points: 0,
      reason: isTr ? `Bozuk malzeme: ${itemName}!` : `Spoiled item: ${itemName}!`
    };
  }

  const progBefore = getOrderProgress(order, addedKeys);

  // 2. Top Bun -> finish burger if ready, otherwise -3s penalty (keep burger)
  if (itemType === 'topBun') {
    if (progBefore.allRequirementsMet) {
      return {
        status: 'top_bun_win',
        points: Math.round((150 + streakBonus) * mult),
        quote: isTr ? pickRandom(WIN_QUOTES_TR) : pickRandom(WIN_QUOTES_EN)
      };
    }
    return {
      status: 'top_bun_fail',
      penaltySec: 3,
      points: 0,
      reason: isTr
        ? 'Önce eksikleri tamamla! (-3sn)'
        : 'Finish the ingredients first! (-3s)'
    };
  }

  // 3. Wrong non-recipe ingredient -> -3s penalty (keep burger, don't add)
  const req = (order?.requirements || []).find((r) => r.key === itemType);
  if (!req) {
    return {
      status: 'wrong_ingredient_penalty',
      penaltySec: 3,
      points: 0,
      reason: isTr
        ? `Siparişte yok: ${itemName}! (-3sn)`
        : `Not in this order: ${itemName}! (-3s)`
    };
  }

  // 4. Same recipe ingredient tapped again after reaching target -> NO penalty, ignore cleanly
  const counts = countByKey(addedKeys);
  const currentCount = counts[itemType] || 0;
  if (currentCount >= req.target) {
    return {
      status: 'duplicate_ignored',
      penaltySec: 0,
      points: 0,
      label: isTr ? `✓ ${itemName}` : `✓ ${itemName}`
    };
  }

  // 5. Valid needed ingredient catch
  const nextAdded = [...addedKeys, itemType];
  const progAfter = getOrderProgress(order, nextAdded);
  const completedReqCount = progAfter.requirements.filter((r) => r.done).length;
  const pts = Math.round((120 + streakBonus) * mult);

  return {
    status: 'requirement_hit',
    points: pts,
    label: `+${pts}`,
    completedReqCount,
    becameReady: !progBefore.allRequirementsMet && progAfter.allRequirementsMet,
    isRepeat: false,
    isRelated: false
  };
}

export function isBadForOrder(order, itemType) {
  if (!itemType || itemType === 'topBun' || itemType === 'bottomBun' || isJokerKey(itemType)) {
    return false;
  }
  if (isSpoiledKey(itemType)) return true;
  const inRecipe = (order?.requirements || []).some((r) => r.key === itemType);
  return !inRecipe;
}

export function pickNextSpawnIngredient({
  levelConfig,
  order,
  addedKeys = [],
  recentHistory = [],
  activeNearTopKeys = [],
  activeBeltKeys = [],
  cleanActive = false,
  turboActive = false,
  levelTimer = 60,
  jokerSpawnAllowed = false
}) {
  const lvl = Math.max(1, Number(levelConfig?.level) || 1);

  if (jokerSpawnAllowed && Math.random() < 0.075) {
    const jokerPool = [];
    if (levelTimer <= 32) jokerPool.push('jokerTime', 'jokerTime');
    else jokerPool.push('jokerTime');
    if (!turboActive) jokerPool.push('jokerTurbo');
    if (!cleanActive) jokerPool.push('jokerClean');
    return pickRandom(jokerPool);
  }

  const counts = countByKey(addedKeys);
  const missingReqs = [];
  for (const req of order?.requirements || []) {
    const have = counts[req.key] || 0;
    if (have < req.target) {
      missingReqs.push(req.key);
    }
  }

  const allReady = missingReqs.length === 0;
  const topBunOnBelt = activeBeltKeys.includes('topBun');

  if (allReady) {
    if (!topBunOnBelt && Math.random() < 0.62) {
      return 'topBun';
    }
    if (!activeNearTopKeys.includes('topBun') && Math.random() < 0.34) {
      return 'topBun';
    }
  }

  const hazards = order?.allowedHazards || SPOILED_KEYS;
  const hazardRate = cleanActive ? 0 : (order?.hazardChance ?? 0.12);
  if (hazards.length > 0 && Math.random() < hazardRate) {
    const freshHaz = hazards.filter((h) => !activeNearTopKeys.includes(h));
    return pickRandom(freshHaz.length > 0 ? freshHaz : hazards);
  }

  const needChance = lvl <= 10 ? 0.64 : lvl <= 35 ? 0.58 : 0.52;
  if (missingReqs.length > 0 && Math.random() < needChance) {
    const notOnBelt = missingReqs.filter((k) => !activeBeltKeys.includes(k));
    if (notOnBelt.length > 0) {
      return pickRandom(notOnBelt);
    }
    const notNearTop = missingReqs.filter((k) => !activeNearTopKeys.includes(k));
    return pickRandom(notNearTop.length > 0 ? notNearTop : missingReqs);
  }

  if (!allReady && !topBunOnBelt && Math.random() < 0.14) {
    return 'topBun';
  }

  const reqKeySet = new Set((order?.requirements || []).map((r) => r.key));
  const pool = order?.pool || INGREDIENT_KEYS;
  const decoys = pool.filter((k) => !reqKeySet.has(k));

  if (decoys.length > 0) {
    const lastTwo = recentHistory.slice(-2);
    const freshDecoys = decoys.filter((k) => !lastTwo.includes(k) && !activeNearTopKeys.includes(k));
    return pickRandom(freshDecoys.length > 0 ? freshDecoys : decoys);
  }

  return missingReqs.length > 0 ? pickRandom(missingReqs) : 'topBun';
}
