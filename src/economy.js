import { t, tIngredient, tOrderTitle } from './i18n.js';

export const INGREDIENTS = {
  bottomBun: { category: 'bun' },
  topBun:    { category: 'bun' },

  // Proteins (5)
  patty:   { category: 'protein' },
  chicken: { category: 'protein' },
  sausage: { category: 'protein' },
  fish:    { category: 'protein', seafood: true },
  salmon:  { category: 'protein', seafood: true },

  // Cheeses & Rich Extras (10)
  cheese:           { category: 'extra' },
  swissCheese:      { category: 'extra' },
  halloumi:         { category: 'extra' },
  bacon:            { category: 'extra' },
  friedEgg:         { category: 'extra' },
  onionRings:       { category: 'extra' },
  hashBrown:        { category: 'extra' },
  mushroom:         { category: 'extra' },
  avocado:          { category: 'extra' },
  caramelizedOnion: { category: 'extra' },

  // Greens & Fresh Veggies (9)
  lettuce:       { category: 'veg' },
  arugula:       { category: 'veg' },
  spinach:       { category: 'veg' },
  pickles:       { category: 'veg' },
  tomato:        { category: 'veg' },
  onion:         { category: 'veg' },
  jalapeno:      { category: 'veg' },
  roastedPepper: { category: 'veg' },
  lemon:         { category: 'veg' },

  // Sauces (10)
  mayo:         { category: 'sauce' },
  ketchup:      { category: 'sauce' },
  mustard:      { category: 'sauce' },
  ranch:        { category: 'sauce' },
  bbq:          { category: 'sauce' },
  sriracha:     { category: 'sauce' },
  garlicMayo:   { category: 'sauce' },
  honeyMustard: { category: 'sauce' },
  tartar:       { category: 'sauce' },
  truffleMayo:  { category: 'sauce' },

  // Spoiled / Burnt Hazards (9)
  burntPatty:    { category: 'spoiled' },
  burntBread:    { category: 'spoiled' },
  burntSausage:  { category: 'spoiled' },
  spoiledTomato: { category: 'spoiled' },
  rottenLettuce: { category: 'spoiled' },
  moldyCheese:   { category: 'spoiled' },
  rottenOnion:   { category: 'spoiled' },
  spoiledSauce:  { category: 'spoiled' },
  spoiledFish:   { category: 'spoiled', seafood: true }
};

export const LAND_PROTEIN_KEYS = ['patty', 'chicken', 'sausage'];
export const SEAFOOD_PROTEIN_KEYS = ['fish', 'salmon'];
export const PROTEIN_KEYS = [...LAND_PROTEIN_KEYS, ...SEAFOOD_PROTEIN_KEYS];

export const EXTRA_KEYS = [
  'cheese', 'swissCheese', 'halloumi', 'bacon', 'friedEgg',
  'onionRings', 'hashBrown', 'mushroom', 'avocado', 'caramelizedOnion'
];

export const VEG_KEYS = [
  'lettuce', 'arugula', 'spinach', 'pickles',
  'tomato', 'onion', 'jalapeno', 'roastedPepper', 'lemon'
];

export const SAUCE_KEYS = [
  'mayo', 'ketchup', 'mustard', 'ranch', 'bbq',
  'sriracha', 'garlicMayo', 'honeyMustard', 'tartar', 'truffleMayo'
];

export const SPOILED_KEYS = [
  'burntPatty', 'burntBread', 'burntSausage', 'spoiledTomato',
  'rottenLettuce', 'moldyCheese', 'rottenOnion', 'spoiledSauce', 'spoiledFish'
];

export const EDIBLE_POOL = [
  ...PROTEIN_KEYS,
  ...EXTRA_KEYS,
  ...VEG_KEYS,
  ...SAUCE_KEYS,
  'topBun'
];

/**
 * Culinary pairing map ("related" extras per protein family).
 * Related toppings pay higher arcade points (+60 -> +40 -> +25 -> +10 -> 0)
 * than neutral toppings (+30 -> +20 -> +10 -> +5 -> 0).
 */
const PROTEIN_PAIRINGS = {
  patty: [
    'cheese', 'swissCheese', 'halloumi', 'bacon', 'friedEgg', 'onionRings',
    'caramelizedOnion', 'mushroom', 'hashBrown', 'pickles', 'jalapeno',
    'tomato', 'onion', 'bbq', 'ketchup', 'mustard', 'truffleMayo', 'sriracha'
  ],
  sausage: [
    'cheese', 'halloumi', 'friedEgg', 'caramelizedOnion', 'roastedPepper',
    'mushroom', 'pickles', 'jalapeno', 'onion', 'ketchup', 'mustard',
    'bbq', 'sriracha', 'garlicMayo'
  ],
  chicken: [
    'swissCheese', 'cheese', 'bacon', 'avocado', 'hashBrown', 'onionRings',
    'lettuce', 'pickles', 'tomato', 'mayo', 'garlicMayo', 'ranch',
    'honeyMustard', 'sriracha'
  ],
  fish: [
    'tartar', 'lemon', 'lettuce', 'arugula', 'spinach', 'pickles',
    'onion', 'avocado', 'mayo', 'garlicMayo', 'roastedPepper'
  ],
  salmon: [
    'tartar', 'truffleMayo', 'lemon', 'avocado', 'arugula', 'spinach',
    'lettuce', 'onion', 'roastedPepper', 'swissCheese', 'garlicMayo'
  ]
};

// Diminishing-returns arcade score tables (indexed by prior occurrences on burger)
const REQ_HIT_POINTS = 150;
const RELATED_EXTRA_POINTS = [60, 40, 25, 10, 0];
const NEUTRAL_EXTRA_POINTS = [30, 20, 10, 5, 0];
const SERVE_BASE_BONUS = 300;
const SERVE_PER_SEC_BONUS = 15;

const LAND_SINGLES = [
  { titleKey: 'beef_burger',    reqs: [{ key: 'patty',   target: 1 }] },
  { titleKey: 'chicken_burger', reqs: [{ key: 'chicken', target: 1 }] },
  { titleKey: 'sausage_burger', reqs: [{ key: 'sausage', target: 1 }] }
];

const SEAFOOD_SINGLES = [
  { titleKey: 'fish_burger',   reqs: [{ key: 'fish',   target: 1 }] },
  { titleKey: 'salmon_burger', reqs: [{ key: 'salmon', target: 1 }] }
];

const LAND_COMBOS = [
  { titleKey: 'beef_sausage',   reqs: [{ key: 'patty',   target: 1 }, { key: 'sausage', target: 1 }] },
  { titleKey: 'chicken_bacon',  reqs: [{ key: 'chicken', target: 1 }, { key: 'bacon',   target: 1 }] },
  { titleKey: 'double_beef',    reqs: [{ key: 'patty',   target: 2 }] },
  { titleKey: 'beef_chicken',   reqs: [{ key: 'patty',   target: 1 }, { key: 'chicken', target: 1 }] },
  { titleKey: 'double_sausage', reqs: [{ key: 'sausage', target: 2 }] },
  { titleKey: 'beef_bacon',     reqs: [{ key: 'patty',   target: 1 }, { key: 'bacon',   target: 1 }] }
];

const SEAFOOD_COMBOS = [
  { titleKey: 'double_fish',    reqs: [{ key: 'fish',   target: 2 }] },
  { titleKey: 'surf_turf',      reqs: [{ key: 'patty',  target: 1 }, { key: 'fish',    target: 1 }] },
  { titleKey: 'salmon_avocado', reqs: [{ key: 'salmon', target: 1 }, { key: 'avocado', target: 1 }] }
];

const DOUBLE_QTY_POOL = [
  'mushroom', 'cheese', 'swissCheese', 'halloumi', 'bacon',
  'pickles', 'tomato', 'jalapeno', 'onionRings', 'caramelizedOnion'
];

const FORBIDDEN_POOL = [
  'mayo', 'ketchup', 'mustard', 'ranch', 'bbq', 'sriracha', 'tartar',
  'onion', 'pickles', 'jalapeno', 'mushroom', 'tomato', 'roastedPepper', 'lemon'
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Builds the set of culinary-paired ("related") extra keys for a generated order.
 */
function buildRelatedSet(requirements) {
  const related = new Set();
  for (const r of requirements) {
    const list = PROTEIN_PAIRINGS[r.key];
    if (list) {
      list.forEach((k) => related.add(k));
    }
  }
  if (related.size === 0) {
    PROTEIN_PAIRINGS.patty.forEach((k) => related.add(k));
  }
  return Array.from(related);
}

/**
 * Generates the signature 1-burger order for a given level (1..100).
 * Stores language-neutral keys so live TR <-> EN switching updates UI immediately.
 */
export function generateLevelOrder(levelConfig) {
  const useCombo = levelConfig.allowComboProtein && (levelConfig.level >= 70 || Math.random() < 0.65);

  let base;
  if (levelConfig.seafoodSpotlight) {
    // Chapter 3 (Coastal Seafood Grill) spotlights Fish & Salmon burgers
    const pool = useCombo ? SEAFOOD_COMBOS : SEAFOOD_SINGLES;
    base = Math.random() < 0.78 ? pickRandom(pool) : pickRandom(LAND_SINGLES);
  } else if (levelConfig.allowSeafood) {
    const pool = useCombo
      ? [...LAND_COMBOS, ...SEAFOOD_COMBOS]
      : [...LAND_SINGLES, ...SEAFOOD_SINGLES];
    base = pickRandom(pool);
  } else {
    base = pickRandom(useCombo ? LAND_COMBOS : LAND_SINGLES);
  }

  const requirements = base.reqs.map((r) => ({
    key: r.key,
    target: r.target
  }));

  const usedKeys = new Set(requirements.map((r) => r.key));
  const relatedKeys = buildRelatedSet(requirements);
  let remainingTags = levelConfig.requiredTags || 0;

  // Prefer a culinary-paired sauce when sauce requirement is active
  if (levelConfig.requireSauce && remainingTags > 0) {
    const pairedSauces = SAUCE_KEYS.filter((k) => relatedKeys.includes(k) && !usedKeys.has(k));
    const saucePool = pairedSauces.length > 0 ? pairedSauces : SAUCE_KEYS.filter((k) => !usedKeys.has(k));
    const sauceKey = pickRandom(saucePool);
    usedKeys.add(sauceKey);
    requirements.push({ key: sauceKey, target: 1 });
    remainingTags -= 1;
  }

  // Pick additional required toppings (favoring culinary pairings so recipes feel authentic)
  const pairedToppings = shuffle(
    [...EXTRA_KEYS, ...VEG_KEYS].filter((k) => relatedKeys.includes(k) && !usedKeys.has(k))
  );
  const otherToppings = shuffle(
    [...EXTRA_KEYS, ...VEG_KEYS].filter((k) => !relatedKeys.includes(k) && !usedKeys.has(k))
  );
  const toppingCandidates = [...pairedToppings, ...otherToppings];
  let doubleApplied = false;

  for (let i = 0; i < remainingTags && i < toppingCandidates.length; i++) {
    const key = toppingCandidates[i];
    usedKeys.add(key);

    const canDouble =
      levelConfig.allowDoubleQty &&
      !doubleApplied &&
      DOUBLE_QTY_POOL.includes(key) &&
      Math.random() < 0.6;

    const target = canDouble ? 2 : 1;
    if (canDouble) doubleApplied = true;

    requirements.push({ key, target });
  }

  // Forbidden ("✕ No X") rules that never conflict with required ingredients
  const numForbidden = levelConfig.maxForbidden || 0;
  const forbiddenCandidates = shuffle(FORBIDDEN_POOL.filter((k) => !usedKeys.has(k)));
  const forbidden = forbiddenCandidates.slice(0, numForbidden).map((key) => ({ key }));

  const totalRequiredItems = requirements.reduce((sum, r) => sum + r.target, 0);
  const minFillings = Math.max(levelConfig.minFillings || 2, totalRequiredItems);

  return {
    titleKey: base.titleKey,
    requirements,
    forbidden,
    relatedKeys,
    minFillings,
    totalRequiredItems
  };
}

/**
 * Computes live check-off status with dynamically localized labels (TR / EN).
 */
export function getOrderProgress(order, addedKeys) {
  const fillings = addedKeys.filter((k) => k !== 'bottomBun' && k !== 'topBun');
  const counts = {};
  for (const k of fillings) {
    counts[k] = (counts[k] || 0) + 1;
  }

  let completedReqCount = 0;
  let allReqsDone = true;
  const neededKeys = [];

  const requirements = order.requirements.map((req) => {
    const current = Math.min(req.target, counts[req.key] || 0);
    const done = current >= req.target;
    if (done) {
      completedReqCount += 1;
    } else {
      allReqsDone = false;
      neededKeys.push(req.key);
    }
    return {
      ...req,
      label: tIngredient(req.key, true),
      current,
      done
    };
  });

  const forbidden = order.forbidden.map((f) => ({
    ...f,
    label: tIngredient(f.key, true)
  }));

  const fillingsCount = fillings.length;
  const minFillingsMet = fillingsCount >= order.minFillings;
  const allRequirementsMet = allReqsDone && minFillingsMet;

  return {
    title: tOrderTitle(order.titleKey),
    requirements,
    forbidden,
    fillingsCount,
    minFillings: order.minFillings,
    showFillingsTag: order.minFillings > order.totalRequiredItems,
    minFillingsMet,
    completedReqCount,
    allRequirementsMet,
    neededKeys
  };
}

/**
 * Calculates Top Bun serve completion bonus (base + time remaining bonus * x2 turbo multiplier).
 */
export function calculateServeBonus(secondsRemaining, scoreMultiplier = 1) {
  const base = SERVE_BASE_BONUS + Math.max(0, Math.floor(secondsRemaining)) * SERVE_PER_SEC_BONUS;
  return Math.round(base * scoreMultiplier);
}

/**
 * Evaluates catching/tapping a single ingredient with:
 * - 1-Heart instant fail for spoiled/forbidden/premature Top Bun
 * - Full arcade points (+150) for order requirements
 * - Culinary pairing bonus (+60 -> +40 -> +25 -> +10 -> 0) for related toppings
 * - Diminishing returns (+30 -> +20 -> +10 -> +5 -> 0) for neutral & repeated toppings
 */
export function evaluateIngredientAction(order, addedKeysBefore, tappedKey, options = {}) {
  const scoreMultiplier = options.scoreMultiplier || 1;
  const ing = INGREDIENTS[tappedKey];
  if (!ing) {
    return { status: 'extra_ok', points: 0, label: '', becameReady: false, completedReqCount: 0 };
  }

  // 1. Spoiled / burnt hazard -> instant fail
  if (ing.category === 'spoiled') {
    return {
      status: 'spoiled_fail',
      points: 0,
      reason: t('failSpoiled', { item: tIngredient(tappedKey, false) })
    };
  }

  // 2. Forbidden topping -> instant fail
  const forbiddenMatch = order.forbidden.find((f) => f.key === tappedKey);
  if (forbiddenMatch) {
    return {
      status: 'forbidden_fail',
      points: 0,
      reason: t('failForbidden', { item: tIngredient(tappedKey, true) })
    };
  }

  const before = getOrderProgress(order, addedKeysBefore);

  // 3. Top Bun -> complete burger or fail if incomplete
  if (tappedKey === 'topBun') {
    if (before.allRequirementsMet) {
      return {
        status: 'top_bun_win',
        points: 0, // Serve bonus calculated in main.js with live timer
        quote: t('winQuote', { title: tOrderTitle(order.titleKey) })
      };
    }

    const missingReq = before.requirements.find((r) => !r.done);
    if (missingReq) {
      const remaining = missingReq.target - missingReq.current;
      const reason = missingReq.target > 1
        ? t('failMissingMore', { count: remaining, item: missingReq.label })
        : t('failMissingOne', { item: missingReq.label });
      return { status: 'top_bun_fail', points: 0, reason };
    }

    const needMore = order.minFillings - before.fillingsCount;
    return {
      status: 'top_bun_fail',
      points: 0,
      reason: t('failTooEmpty', { count: needMore })
    };
  }

  // 4. Valid edible ingredient -> evaluate requirement hit vs. paired/diminishing extra
  const afterKeys = [...addedKeysBefore, tappedKey];
  const after = getOrderProgress(order, afterKeys);

  const reqBefore = before.requirements.find((r) => r.key === tappedKey);
  const reqAfter = after.requirements.find((r) => r.key === tappedKey);
  const advancedExplicitReq = Boolean(reqBefore && reqAfter && reqAfter.current > reqBefore.current);
  const becameReady = !before.allRequirementsMet && after.allRequirementsMet;

  if (advancedExplicitReq) {
    const pts = Math.round(REQ_HIT_POINTS * scoreMultiplier);
    const shortName = tIngredient(tappedKey, true);
    const baseLabel = reqAfter.target > 1
      ? `${shortName} ${reqAfter.current}/${reqAfter.target}`
      : `✓ ${shortName}`;
    return {
      status: 'requirement_hit',
      points: pts,
      basePoints: REQ_HIT_POINTS,
      isRelated: true,
      isRepeat: false,
      label: `${baseLabel} +${pts}`,
      becameReady,
      completedReqCount: after.completedReqCount
    };
  }

  // Count how many times this exact extra was already stacked (excluding required slots)
  const priorTotal = addedKeysBefore.filter((k) => k === tappedKey).length;
  const reqTarget = reqBefore ? reqBefore.target : 0;
  const priorExtraRepeats = Math.max(0, priorTotal - reqTarget);

  const isRelated = Boolean(order.relatedKeys && order.relatedKeys.includes(tappedKey));
  const table = isRelated ? RELATED_EXTRA_POINTS : NEUTRAL_EXTRA_POINTS;
  const basePoints = table[Math.min(priorExtraRepeats, table.length - 1)];
  const points = Math.round(basePoints * scoreMultiplier);
  const isRepeat = priorExtraRepeats > 0;
  const shortName = tIngredient(tappedKey, true);

  let label;
  if (points <= 0) {
    label = `${shortName} (${t('zeroPtsLabel')})`;
  } else if (isRepeat) {
    label = `+${points} (${t('repeatLabel')})`;
  } else if (isRelated) {
    label = `${shortName} +${points} ★`;
  } else {
    label = `${shortName} +${points}`;
  }

  return {
    status: 'extra_ok',
    points,
    basePoints,
    isRelated,
    isRepeat,
    repeatCount: priorExtraRepeats + 1,
    label,
    becameReady,
    completedReqCount: after.completedReqCount
  };
}

/**
 * Checks whether an ingredient is hazardous for the current order
 * (used by the 15s 'Temizle' joker to zap both spoiled & forbidden items off the belt).
 */
export function isBadForOrder(order, key) {
  const ing = INGREDIENTS[key];
  if (!ing) return false;
  if (ing.category === 'spoiled') return true;
  if (order && order.forbidden && order.forbidden.some((f) => f.key === key)) return true;
  return false;
}

/**
 * Anti-clumping, category-balanced, Temizle-aware conveyor spawner:
 * - During 'Temizle' (cleanActive = true): ZERO spoiled/forbidden items; sends strictly
 *   needed order ingredients (or Top Buns + safe related toppings once order goals are met).
 * - Normal mode: prevents protein clustering, reserves ~25% of general edible drops for sauces,
 *   and introduces Fish & Salmon smoothly once seafood is unlocked.
 */
export function pickNextSpawnIngredient({
  levelConfig,
  order,
  addedKeys,
  recentHistory = [],
  activeNearTopKeys = [],
  cleanActive = false
}) {
  const prog = getOrderProgress(order, addedKeys);
  const forbiddenSet = new Set((order.forbidden || []).map((f) => f.key));
  const last4 = recentHistory.slice(-4);
  const last2 = recentHistory.slice(-2);

  const nearCounts = {};
  for (const k of activeNearTopKeys) {
    nearCounts[k] = (nearCounts[k] || 0) + 1;
  }

  // --- TEMİZLE JOKER MODE (15 seconds of pure needed/safe spawns) ---
  if (cleanActive) {
    if (prog.neededKeys.length > 0) {
      // 80% directly needed order ingredients, 20% safe related bonus toppings
      if (Math.random() < 0.80) {
        const freshNeeded = prog.neededKeys.filter((k) => k !== recentHistory[recentHistory.length - 1]);
        return pickRandom(freshNeeded.length > 0 ? freshNeeded : prog.neededKeys);
      }
    } else {
      // Order requirements complete -> generously supply Top Bun + safe related extras
      if (!last2.includes('topBun') && Math.random() < 0.56) {
        return 'topBun';
      }
    }

    const safeRelated = (order.relatedKeys || []).filter((k) => !forbiddenSet.has(k));
    const freshSafe = safeRelated.filter((k) => !last2.includes(k));
    if (freshSafe.length > 0) return pickRandom(freshSafe);
    if (safeRelated.length > 0) return pickRandom(safeRelated);
    return 'topBun';
  }

  // --- NORMAL ANTI-CLUMPING MODE ---
  const activeProteins = levelConfig.allowSeafood ? PROTEIN_KEYS : LAND_PROTEIN_KEYS;
  const activeSpoiled = levelConfig.allowSeafood
    ? SPOILED_KEYS
    : SPOILED_KEYS.filter((k) => k !== 'spoiledFish');

  const isCoolingDown = (key) => {
    if (PROTEIN_KEYS.includes(key)) {
      if (last4.includes(key)) return true;
      if ((nearCounts[key] || 0) >= 1) return true;
    }
    if (key === 'topBun') {
      if (last2.includes('topBun')) return true;
      if ((nearCounts.topBun || 0) >= 1) return true;
    }
    if (last2.includes(key)) return true;
    if ((nearCounts[key] || 0) >= 2) return true;
    return false;
  };

  const pickFreshFrom = (pool) => {
    const fresh = pool.filter((k) => !isCoolingDown(k));
    if (fresh.length > 0) return pickRandom(fresh);
    const notLast = pool.filter((k) => k !== recentHistory[recentHistory.length - 1]);
    return pickRandom(notLast.length > 0 ? notLast : pool);
  };

  const roll = Math.random();

  // 1. Spoiled hazard chance
  if (roll < levelConfig.spoiledChance) {
    return pickFreshFrom(activeSpoiled);
  }

  // 2. Top Bun boost once all order goals are satisfied
  if (prog.allRequirementsMet && !isCoolingDown('topBun') && Math.random() < 0.35) {
    return 'topBun';
  }

  // 3. Fair needed-ingredient assist
  if (prog.neededKeys.length > 0 && Math.random() < 0.32) {
    const readyNeeded = prog.neededKeys.filter((k) => !isCoolingDown(k));
    if (readyNeeded.length > 0) {
      return pickRandom(readyNeeded);
    }
  }

  // 4. Category-balanced draw (guarantees rich variety + ~25% sauces)
  const catRoll = Math.random();
  if (catRoll < 0.25) {
    return pickFreshFrom(SAUCE_KEYS);
  }
  if (catRoll < 0.44) {
    const activeProteinsNearTop = activeNearTopKeys.filter((k) => PROTEIN_KEYS.includes(k)).length;
    if (activeProteinsNearTop < 2) {
      return pickFreshFrom(activeProteins);
    }
    return pickFreshFrom(EXTRA_KEYS);
  }
  if (catRoll < 0.69) {
    return pickFreshFrom(EXTRA_KEYS);
  }
  if (catRoll < 0.93) {
    return pickFreshFrom(VEG_KEYS);
  }
  return isCoolingDown('topBun') ? pickFreshFrom(SAUCE_KEYS) : 'topBun';
}
