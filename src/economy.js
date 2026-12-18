import { getLang, tIngredient } from './i18n.js';

export const JOKER_KEYS = ['jokerTime', 'jokerTurbo', 'jokerClean'];

export const SPOILED_KEYS = [
  'burntPatty',
  'burntBread',
  'burntSausage',
  'spoiledTomato',
  'rottenLettuce',
  'moldyCheese',
  'rottenOnion',
  'spoiledSauce',
  'spoiledFish'
];

const SPOILED_SET = new Set(SPOILED_KEYS);

const PROTEIN_KEYS = ['patty', 'chicken', 'sausage', 'fish', 'salmon'];
const CHEESE_KEYS = ['cheese', 'swissCheese', 'halloumi'];
const EXTRA_KEYS = ['bacon', 'friedEgg', 'onionRings', 'hashBrown', 'caramelizedOnion'];
const VEGGIE_KEYS = [
  'lettuce', 'tomato', 'pickles', 'onion', 'arugula', 'spinach',
  'jalapeno', 'roastedPepper', 'avocado', 'mushroom', 'lemon'
];
const SAUCE_KEYS = [
  'ketchup', 'mayo', 'mustard', 'bbq', 'ranch', 'tartar',
  'sriracha', 'garlicMayo', 'honeyMustard', 'truffleMayo'
];

// Progressive ingredient unlock tiers (simple early levels -> full gourmet roster later)
const TIER_UNLOCKS = [
  {
    minLevel: 1,
    goods: ['patty', 'chicken', 'cheese', 'lettuce', 'tomato', 'pickles', 'ketchup', 'mayo'],
    hazards: ['burntPatty', 'spoiledTomato', 'rottenLettuce']
  },
  {
    minLevel: 6,
    goods: ['onion', 'bacon', 'sausage', 'mustard', 'bbq'],
    hazards: ['burntBread', 'moldyCheese']
  },
  {
    minLevel: 16,
    goods: ['fish', 'swissCheese', 'friedEgg', 'onionRings', 'ranch', 'tartar', 'lemon'],
    hazards: ['burntSausage', 'rottenOnion']
  },
  {
    minLevel: 31,
    goods: ['salmon', 'halloumi', 'hashBrown', 'mushroom', 'jalapeno', 'arugula', 'sriracha', 'garlicMayo', 'honeyMustard'],
    hazards: ['spoiledSauce', 'spoiledFish']
  },
  {
    minLevel: 51,
    goods: ['spinach', 'avocado', 'roastedPepper', 'caramelizedOnion', 'truffleMayo'],
    hazards: []
  }
];

// Curated culinary burger recipes grouped by difficulty
const RECIPES = [
  // --- Tier 1: Levels 1+ (2-3 exact items, fast & intuitive) ---
  {
    id: 'classic_cheese',
    minLevel: 1,
    maxLevel: 40,
    tr: 'Klasik Cheeseburger',
    en: 'Classic Cheeseburger',
    reqs: [{ key: 'patty', target: 1 }, { key: 'cheese', target: 1 }, { key: 'ketchup', target: 1 }]
  },
  {
    id: 'simple_chicken',
    minLevel: 1,
    maxLevel: 45,
    tr: 'Tavuk Burger',
    en: 'Crispy Chicken Burger',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'lettuce', target: 1 }, { key: 'mayo', target: 1 }]
  },
  {
    id: 'garden_beef',
    minLevel: 1,
    maxLevel: 45,
    tr: 'Bahçe Burger',
    en: 'Garden Beef Burger',
    reqs: [{ key: 'patty', target: 1 }, { key: 'lettuce', target: 1 }, { key: 'tomato', target: 1 }]
  },
  {
    id: 'pickle_beef',
    minLevel: 1,
    maxLevel: 50,
    tr: 'Turşulu Burger',
    en: 'Dill Pickle Burger',
    reqs: [{ key: 'patty', target: 1 }, { key: 'pickles', target: 1 }, { key: 'ketchup', target: 1 }]
  },
  {
    id: 'cheesy_chicken',
    minLevel: 2,
    maxLevel: 55,
    tr: 'Peynirli Tavuk Burger',
    en: 'Cheesy Chicken',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'cheese', target: 1 }, { key: 'tomato', target: 1 }]
  },

  // --- Tier 2: Levels 6+ (3-4 exact items, bacon/sausage/bbq/onion) ---
  {
    id: 'bbq_bacon',
    minLevel: 6,
    maxLevel: 120,
    tr: 'Barbekü Bacon Burger',
    en: 'Smoky BBQ Bacon',
    reqs: [{ key: 'patty', target: 1 }, { key: 'bacon', target: 1 }, { key: 'cheese', target: 1 }, { key: 'bbq', target: 1 }]
  },
  {
    id: 'sausage_mustard',
    minLevel: 6,
    maxLevel: 120,
    tr: 'Hardallı Sosis Burger',
    en: 'Grilled Sausage Burger',
    reqs: [{ key: 'sausage', target: 1 }, { key: 'onion', target: 1 }, { key: 'pickles', target: 1 }, { key: 'mustard', target: 1 }]
  },
  {
    id: 'double_cheese',
    minLevel: 8,
    maxLevel: 150,
    tr: 'Double Cheeseburger',
    en: 'Double Cheeseburger',
    reqs: [{ key: 'patty', target: 2 }, { key: 'cheese', target: 2 }, { key: 'ketchup', target: 1 }]
  },
  {
    id: 'chicken_bbq',
    minLevel: 8,
    maxLevel: 130,
    tr: 'Barbekü Tavuk Burger',
    en: 'BBQ Chicken Crunch',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'onion', target: 1 }, { key: 'lettuce', target: 1 }, { key: 'bbq', target: 1 }]
  },

  // --- Tier 3: Levels 16+ (4 items, fish/egg/onion rings/swiss/ranch) ---
  {
    id: 'crispy_fish',
    minLevel: 16,
    maxLevel: 200,
    tr: 'Çıtır Balık Burger',
    en: 'Crispy Fish Fillet',
    reqs: [{ key: 'fish', target: 1 }, { key: 'lettuce', target: 1 }, { key: 'lemon', target: 1 }, { key: 'tartar', target: 1 }]
  },
  {
    id: 'breakfast_burger',
    minLevel: 16,
    maxLevel: 200,
    tr: 'Kahvaltı Burger',
    en: 'Sunrise Egg Burger',
    reqs: [{ key: 'patty', target: 1 }, { key: 'friedEgg', target: 1 }, { key: 'bacon', target: 1 }, { key: 'cheese', target: 1 }]
  },
  {
    id: 'swiss_chicken_ranch',
    minLevel: 18,
    maxLevel: 200,
    tr: 'Ranch Tavuk Burger',
    en: 'Swiss Chicken Ranch',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'swissCheese', target: 1 }, { key: 'tomato', target: 1 }, { key: 'ranch', target: 1 }]
  },
  {
    id: 'rodeo_ring',
    minLevel: 20,
    maxLevel: 200,
    tr: 'Rodeo Soğan Halkalı',
    en: 'Rodeo Onion Ring',
    reqs: [{ key: 'patty', target: 1 }, { key: 'onionRings', target: 1 }, { key: 'cheese', target: 1 }, { key: 'bbq', target: 1 }]
  },

  // --- Tier 4: Levels 31+ (4-5 items, salmon/halloumi/spicy/mushroom/garlic) ---
  {
    id: 'grilled_salmon',
    minLevel: 31,
    maxLevel: 200,
    tr: 'Izgara Somon Burger',
    en: 'Grilled Salmon Burger',
    reqs: [{ key: 'salmon', target: 1 }, { key: 'arugula', target: 1 }, { key: 'lemon', target: 1 }, { key: 'tartar', target: 1 }]
  },
  {
    id: 'spicy_jalapeno',
    minLevel: 31,
    maxLevel: 200,
    tr: 'Acılı Jalapeno Burger',
    en: 'Fiery Jalapeno Melt',
    reqs: [{ key: 'patty', target: 1 }, { key: 'cheese', target: 1 }, { key: 'jalapeno', target: 1 }, { key: 'onion', target: 1 }, { key: 'sriracha', target: 1 }]
  },
  {
    id: 'halloumi_honey',
    minLevel: 33,
    maxLevel: 200,
    tr: 'Hellimli Tavuk Burger',
    en: 'Halloumi Honey Chicken',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'halloumi', target: 1 }, { key: 'arugula', target: 1 }, { key: 'honeyMustard', target: 1 }]
  },
  {
    id: 'mushroom_swiss',
    minLevel: 35,
    maxLevel: 200,
    tr: 'Mantarlı İsviçre Burger',
    en: 'Mushroom Swiss',
    reqs: [{ key: 'patty', target: 1 }, { key: 'swissCheese', target: 1 }, { key: 'mushroom', target: 1 }, { key: 'garlicMayo', target: 1 }]
  },
  {
    id: 'hashbrown_tower',
    minLevel: 38,
    maxLevel: 200,
    tr: 'Mücverli Dev Burger',
    en: 'Hash Brown Stack',
    reqs: [{ key: 'patty', target: 1 }, { key: 'hashBrown', target: 1 }, { key: 'friedEgg', target: 1 }, { key: 'cheese', target: 1 }, { key: 'ketchup', target: 1 }]
  },

  // --- Tier 5: Levels 51+ (5-6 items, gourmet truffle/avocado/caramelized/roasted pepper) ---
  {
    id: 'truffle_gourmet',
    minLevel: 51,
    maxLevel: 200,
    tr: 'Trüflü Gurme Burger',
    en: 'Black Truffle Gourmet',
    reqs: [{ key: 'patty', target: 1 }, { key: 'swissCheese', target: 1 }, { key: 'caramelizedOnion', target: 1 }, { key: 'mushroom', target: 1 }, { key: 'truffleMayo', target: 1 }]
  },
  {
    id: 'california_salmon',
    minLevel: 51,
    maxLevel: 200,
    tr: 'Avokadolu Somon',
    en: 'Avocado Salmon Club',
    reqs: [{ key: 'salmon', target: 1 }, { key: 'avocado', target: 1 }, { key: 'spinach', target: 1 }, { key: 'lemon', target: 1 }, { key: 'garlicMayo', target: 1 }]
  },
  {
    id: 'mediterranean_halloumi',
    minLevel: 55,
    maxLevel: 200,
    tr: 'Akdeniz Köz Biberli',
    en: 'Mediterranean Roast',
    reqs: [{ key: 'chicken', target: 1 }, { key: 'halloumi', target: 1 }, { key: 'roastedPepper', target: 1 }, { key: 'spinach', target: 1 }, { key: 'garlicMayo', target: 1 }]
  },
  {
    id: 'fire_sausage_deluxe',
    minLevel: 60,
    maxLevel: 200,
    tr: 'Acılı Sosis Deluxe',
    en: 'Fire Sausage Deluxe',
    reqs: [{ key: 'sausage', target: 1 }, { key: 'cheese', target: 1 }, { key: 'roastedPepper', target: 1 }, { key: 'jalapeno', target: 1 }, { key: 'sriracha', target: 1 }]
  },
  {
    id: 'emperor_double',
    minLevel: 70,
    maxLevel: 200,
    tr: 'İmparator Double Burger',
    en: 'Emperor Double Stack',
    reqs: [{ key: 'patty', target: 2 }, { key: 'cheese', target: 2 }, { key: 'bacon', target: 1 }, { key: 'caramelizedOnion', target: 1 }, { key: 'truffleMayo', target: 1 }]
  }
];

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

function getUnlockedPools(levelNumber) {
  const lvl = Math.max(1, Number(levelNumber) || 1);
  const goods = [];
  const hazards = [];

  for (const tier of TIER_UNLOCKS) {
    if (lvl >= tier.minLevel) {
      goods.push(...tier.goods);
      hazards.push(...tier.hazards);
    }
  }
  return { goods, hazards };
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

function buildProceduralOrder(levelNumber, goods) {
  const proteins = PROTEIN_KEYS.filter((k) => goods.includes(k));
  const cheeses = CHEESE_KEYS.filter((k) => goods.includes(k));
  const extras = EXTRA_KEYS.filter((k) => goods.includes(k));
  const veggies = VEGGIE_KEYS.filter((k) => goods.includes(k));
  const sauces = SAUCE_KEYS.filter((k) => goods.includes(k));

  const mainProtein = pickRandom(proteins);
  const reqs = [];
  const used = new Set([mainProtein]);

  const doubleProtein = levelNumber >= 45 && (mainProtein === 'patty' || mainProtein === 'chicken') && Math.random() < 0.28;
  reqs.push({ key: mainProtein, target: doubleProtein ? 2 : 1 });

  // Target distinct items scales smoothly with level
  const targetDistinct = levelNumber < 12 ? 3 : levelNumber < 35 ? 4 : levelNumber < 85 ? 5 : 6;

  if (cheeses.length > 0 && reqs.length < targetDistinct && Math.random() < 0.80) {
    const ch = pickRandom(cheeses);
    used.add(ch);
    reqs.push({ key: ch, target: doubleProtein && Math.random() < 0.5 ? 2 : 1 });
  }

  if (extras.length > 0 && reqs.length < targetDistinct && Math.random() < 0.72) {
    const ex = pickRandom(extras);
    if (!used.has(ex)) {
      used.add(ex);
      reqs.push({ key: ex, target: 1 });
    }
  }

  // Always pair with 1 sauce
  if (sauces.length > 0 && reqs.length < targetDistinct) {
    const sc = pickRandom(sauces);
    used.add(sc);
    reqs.push({ key: sc, target: 1 });
  }

  // Fill remaining slots with fresh veggies
  const shuffledVeggies = [...veggies].sort(() => Math.random() - 0.5);
  for (const v of shuffledVeggies) {
    if (reqs.length >= targetDistinct) break;
    if (!used.has(v)) {
      used.add(v);
      reqs.push({ key: v, target: 1 });
    }
  }

  const proteinNamesTr = {
    patty: 'Özel Dana Burger',
    chicken: 'Özel Tavuk Burger',
    sausage: 'Özel Sosis Burger',
    fish: 'Özel Balık Burger',
    salmon: 'Özel Somon Burger'
  };
  const proteinNamesEn = {
    patty: 'Chef Beef Special',
    chicken: 'Chef Chicken Special',
    sausage: 'Chef Sausage Special',
    fish: 'Chef Fish Special',
    salmon: 'Chef Salmon Special'
  };

  return {
    id: `proc_${mainProtein}_${reqs.map((r) => r.key).join('_')}`,
    tr: proteinNamesTr[mainProtein] || 'Şefin Burgeri',
    en: proteinNamesEn[mainProtein] || 'Chef’s Special',
    reqs
  };
}

export function generateLevelOrder(levelConfig, opts = {}) {
  const lvl = Math.max(1, Number(levelConfig?.level) || 1);
  const { goods, hazards } = getUnlockedPools(lvl);
  const avoidKey = opts.avoidTitleKey || '';

  const eligible = RECIPES.filter(
    (r) => lvl >= r.minLevel && lvl <= r.maxLevel && r.id !== avoidKey
  );

  let chosen;
  // Early levels stick closely to curated classic burgers; mid/late mix in procedural specials
  const useProcedural = eligible.length === 0 || (lvl >= 25 && Math.random() < 0.38);
  if (!useProcedural) {
    // On Level 1-3, keep the very first burgers super clean & 2-3 ingredients
    if (lvl <= 3) {
      const starter = eligible.filter((r) => r.reqs.length <= 3);
      chosen = pickRandom(starter.length > 0 ? starter : eligible);
    } else {
      chosen = pickRandom(eligible);
    }
  } else {
    chosen = buildProceduralOrder(lvl, goods);
  }

  // Hazard spawn rate ramps cleanly from 8% on Level 1 to 20% in late chapters
  const hazardChance = Math.min(0.20, 0.08 + lvl * 0.0008);

  return {
    titleKey: chosen.id,
    titleTr: chosen.tr,
    titleEn: chosen.en,
    requirements: chosen.reqs.map((r) => ({ key: r.key, target: r.target })),
    pool: goods,
    allowedHazards: hazards,
    hazardChance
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
  const itemName = tIngredient(itemType);

  // 1. Spoiled or burnt hazard -> immediate burger fail
  if (isSpoiledKey(itemType)) {
    return {
      status: 'spoiled_fail',
      points: 0,
      reason: isTr ? `Bozuk malzeme: ${itemName}!` : `Spoiled item: ${itemName}!`
    };
  }

  const progBefore = getOrderProgress(order, addedKeys);

  // 2. Top Bun -> completes burger ONLY if every exact requirement is fulfilled
  if (itemType === 'topBun') {
    if (progBefore.allRequirementsMet) {
      return {
        status: 'top_bun_win',
        points: Math.round(150 * mult),
        quote: isTr ? pickRandom(WIN_QUOTES_TR) : pickRandom(WIN_QUOTES_EN)
      };
    }
    return {
      status: 'top_bun_fail',
      points: 0,
      reason: isTr
        ? 'Malzemeler bitmeden üst ekmek koydun!'
        : 'Added top bun before finishing the recipe!'
    };
  }

  // 3. Exact-match check: ingredient MUST be in the recipe
  const req = (order?.requirements || []).find((r) => r.key === itemType);
  if (!req) {
    return {
      status: 'wrong_ingredient_fail',
      points: 0,
      reason: isTr
        ? `Siparişte yok: ${itemName}!`
        : `Not in this order: ${itemName}!`
    };
  }

  // 4. Exact-count check: catching MORE than requested -> burger fail
  const counts = countByKey(addedKeys);
  const currentCount = counts[itemType] || 0;
  if (currentCount >= req.target) {
    return {
      status: 'excess_ingredient_fail',
      points: 0,
      reason: isTr
        ? `Fazla malzeme: ${itemName}!`
        : `Too much ${itemName}!`
    };
  }

  // 5. Valid exact ingredient catch!
  const nextAdded = [...addedKeys, itemType];
  const progAfter = getOrderProgress(order, nextAdded);
  const completedReqCount = progAfter.requirements.filter((r) => r.done).length;
  const pts = Math.round(120 * mult);

  return {
    status: 'requirement_hit',
    points: pts,
    label: `+${pts} ${itemName}`,
    completedReqCount,
    becameReady: !progBefore.allRequirementsMet && progAfter.allRequirementsMet,
    isRepeat: false,
    isRelated: false
  };
}

/**
 * Used by Cleanse Joker to zap bad items currently rolling on the belt.
 * Zaps spoiled/burnt hazards and wrong (non-recipe) decoys, never zapping needed items or Top Bun.
 */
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

  // 1. Occasional 3D Platform Joker Pickup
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

  // 2. Ready for Top Bun -> guarantee Top Bun arrives promptly so 3 burgers fit smoothly in 60s
  if (allReady) {
    if (!topBunOnBelt && Math.random() < 0.62) {
      return 'topBun';
    }
    if (!activeNearTopKeys.includes('topBun') && Math.random() < 0.34) {
      return 'topBun';
    }
  }

  // 3. Spoiled / Burnt hazard (suppressed during Cleanse Joker)
  const hazards = order?.allowedHazards || SPOILED_KEYS;
  const hazardRate = cleanActive ? 0 : (order?.hazardChance ?? 0.12);
  if (hazards.length > 0 && Math.random() < hazardRate) {
    const freshHaz = hazards.filter((h) => !activeNearTopKeys.includes(h));
    return pickRandom(freshHaz.length > 0 ? freshHaz : hazards);
  }

  // 4. Needed recipe ingredients (high reliability so player never gets starved by RNG)
  const needChance = lvl <= 10 ? 0.64 : lvl <= 35 ? 0.58 : 0.52;
  if (missingReqs.length > 0 && Math.random() < needChance) {
    const notOnBelt = missingReqs.filter((k) => !activeBeltKeys.includes(k));
    if (notOnBelt.length > 0) {
      return pickRandom(notOnBelt);
    }
    const notNearTop = missingReqs.filter((k) => !activeNearTopKeys.includes(k));
    return pickRandom(notNearTop.length > 0 ? notNearTop : missingReqs);
  }

  // 5. Decoys (tempting wrong proteins, wrong cheeses/sauces, or early Top Bun)
  if (!allReady && !topBunOnBelt && Math.random() < 0.14) {
    return 'topBun';
  }

  const reqKeySet = new Set((order?.requirements || []).map((r) => r.key));
  const pool = order?.pool || TIER_UNLOCKS[0].goods;
  const decoys = pool.filter((k) => !reqKeySet.has(k));

  if (decoys.length > 0) {
    const lastTwo = recentHistory.slice(-2);
    const freshDecoys = decoys.filter((k) => !lastTwo.includes(k) && !activeNearTopKeys.includes(k));
    return pickRandom(freshDecoys.length > 0 ? freshDecoys : decoys);
  }

  return missingReqs.length > 0 ? pickRandom(missingReqs) : 'topBun';
}
