export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun',      short: 'Bottom Bun',   category: 'bun' },
  topBun:    { name: 'Top Bun',         short: 'Top Bun',      category: 'bun' },

  // Proteins
  patty:     { name: 'Beef Patty',      short: 'Beef',         category: 'protein' },
  chicken:   { name: 'Crispy Chicken',  short: 'Chicken',      category: 'protein' },
  sausage:   { name: 'Grilled Sausage', short: 'Sausage',      category: 'protein' },

  // Cheeses & Rich Extras
  cheese:      { name: 'Cheddar',          short: 'Cheddar',      category: 'extra' },
  swissCheese: { name: 'Swiss Cheese',     short: 'Swiss',        category: 'extra' },
  bacon:       { name: 'Crispy Bacon',     short: 'Bacon',        category: 'extra' },
  friedEgg:    { name: 'Fried Egg',        short: 'Fried Egg',    category: 'extra' },
  onionRings:  { name: 'Onion Rings',      short: 'Onion Rings',  category: 'extra' },
  hashBrown:   { name: 'Hash Brown',       short: 'Hash Brown',   category: 'extra' },
  mushroom:    { name: 'Mushrooms',        short: 'Mushroom',     category: 'extra' },
  avocado:     { name: 'Avocado',          short: 'Avocado',      category: 'extra' },

  // Greens & Fresh Veggies
  lettuce:       { name: 'Lettuce',           short: 'Lettuce',    category: 'veg' },
  arugula:       { name: 'Arugula',           short: 'Arugula',    category: 'veg' },
  spinach:       { name: 'Fresh Spinach',     short: 'Spinach',    category: 'veg' },
  pickles:       { name: 'Pickles',           short: 'Pickles',    category: 'veg' },
  tomato:        { name: 'Tomato',            short: 'Tomato',     category: 'veg' },
  onion:         { name: 'Red Onion',         short: 'Onion',      category: 'veg' },
  jalapeno:      { name: 'Jalapeño',          short: 'Jalapeño',   category: 'veg' },
  roastedPepper: { name: 'Roasted Pepper',    short: 'Red Pepper', category: 'veg' },

  // 8 Distinct Sauces
  mayo:         { name: 'Mayonnaise',       short: 'Mayo',          category: 'sauce' },
  ketchup:      { name: 'Ketchup',          short: 'Ketchup',       category: 'sauce' },
  mustard:      { name: 'Mustard',          short: 'Mustard',       category: 'sauce' },
  ranch:        { name: 'Ranch Sauce',      short: 'Ranch',         category: 'sauce' },
  bbq:          { name: 'BBQ Sauce',        short: 'BBQ',           category: 'sauce' },
  sriracha:     { name: 'Spicy Sriracha',   short: 'Sriracha',      category: 'sauce' },
  garlicMayo:   { name: 'Garlic Herb Mayo', short: 'Garlic Mayo',   category: 'sauce' },
  honeyMustard: { name: 'Honey Mustard',    short: 'Honey Mustard', category: 'sauce' },

  // 8 Distinct Spoiled / Burnt Hazards (instant trash + level fail)
  burntPatty:    { name: 'Burnt Meat',     short: 'Burnt Meat',     category: 'spoiled' },
  burntBread:    { name: 'Burnt Bread',    short: 'Burnt Bread',    category: 'spoiled' },
  burntSausage:  { name: 'Burnt Sausage',  short: 'Burnt Sausage',  category: 'spoiled' },
  spoiledTomato: { name: 'Spoiled Tomato', short: 'Spoiled Tomato', category: 'spoiled' },
  rottenLettuce: { name: 'Rotten Lettuce', short: 'Rotten Lettuce', category: 'spoiled' },
  moldyCheese:   { name: 'Moldy Cheese',   short: 'Moldy Cheese',   category: 'spoiled' },
  rottenOnion:   { name: 'Rotten Onion',   short: 'Rotten Onion',   category: 'spoiled' },
  spoiledSauce:  { name: 'Spoiled Sauce',  short: 'Spoiled Sauce',  category: 'spoiled' }
};

export const PROTEIN_KEYS = ['patty', 'chicken', 'sausage'];

export const EXTRA_KEYS = [
  'cheese', 'swissCheese', 'bacon', 'friedEgg',
  'onionRings', 'hashBrown', 'mushroom', 'avocado'
];

export const VEG_KEYS = [
  'lettuce', 'arugula', 'spinach', 'pickles',
  'tomato', 'onion', 'jalapeno', 'roastedPepper'
];

export const SAUCE_KEYS = [
  'mayo', 'ketchup', 'mustard', 'ranch',
  'bbq', 'sriracha', 'garlicMayo', 'honeyMustard'
];

export const SPOILED_KEYS = [
  'burntPatty', 'burntBread', 'burntSausage', 'spoiledTomato',
  'rottenLettuce', 'moldyCheese', 'rottenOnion', 'spoiledSauce'
];

export const EDIBLE_POOL = [
  ...PROTEIN_KEYS,
  ...EXTRA_KEYS,
  ...VEG_KEYS,
  ...SAUCE_KEYS,
  'topBun'
];

const SINGLE_PROTEINS = [
  { title: 'Beef Burger',    reqs: [{ key: 'patty',   target: 1 }] },
  { title: 'Chicken Burger', reqs: [{ key: 'chicken', target: 1 }] },
  { title: 'Sausage Burger', reqs: [{ key: 'sausage', target: 1 }] }
];

const COMBO_PROTEINS = [
  { title: 'Beef + Sausage',  reqs: [{ key: 'patty',   target: 1 }, { key: 'sausage', target: 1 }] },
  { title: 'Chicken + Bacon', reqs: [{ key: 'chicken', target: 1 }, { key: 'bacon',   target: 1 }] },
  { title: 'Double Beef',     reqs: [{ key: 'patty',   target: 2 }] },
  { title: 'Beef + Chicken',  reqs: [{ key: 'patty',   target: 1 }, { key: 'chicken', target: 1 }] },
  { title: 'Double Sausage',  reqs: [{ key: 'sausage', target: 2 }] },
  { title: 'Beef + Bacon',    reqs: [{ key: 'patty',   target: 1 }, { key: 'bacon',   target: 1 }] }
];

const DOUBLE_QTY_POOL = [
  'mushroom', 'cheese', 'swissCheese', 'bacon',
  'pickles', 'tomato', 'jalapeno', 'onionRings'
];

const FORBIDDEN_POOL = [
  'mayo', 'ketchup', 'mustard', 'ranch', 'bbq', 'sriracha',
  'onion', 'pickles', 'jalapeno', 'mushroom', 'tomato', 'roastedPepper'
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
 * Generates the single signature burger order for a level (1..100).
 */
export function generateLevelOrder(levelConfig) {
  const useCombo = levelConfig.allowComboProtein && (levelConfig.level >= 70 || Math.random() < 0.65);
  const base = useCombo ? pickRandom(COMBO_PROTEINS) : pickRandom(SINGLE_PROTEINS);

  const requirements = base.reqs.map((r) => ({
    key: r.key,
    label: INGREDIENTS[r.key].short,
    target: r.target
  }));

  const usedKeys = new Set(requirements.map((r) => r.key));
  let remainingTags = levelConfig.requiredTags || 0;

  // Guarantee a sauce requirement in sauce-enabled chapters so sauces shine
  if (levelConfig.requireSauce && remainingTags > 0) {
    const sauceKey = pickRandom(SAUCE_KEYS);
    usedKeys.add(sauceKey);
    requirements.push({
      key: sauceKey,
      label: INGREDIENTS[sauceKey].short,
      target: 1
    });
    remainingTags -= 1;
  }

  // Add remaining required toppings (with 2x extra quantities in mid/late chapters)
  const toppingCandidates = shuffle([...EXTRA_KEYS, ...VEG_KEYS].filter((k) => !usedKeys.has(k)));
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

    requirements.push({
      key,
      label: INGREDIENTS[key].short,
      target
    });
  }

  // Add forbidden ("✕ No X") rules that never conflict with required items
  const numForbidden = levelConfig.maxForbidden || 0;
  const forbiddenCandidates = shuffle(FORBIDDEN_POOL.filter((k) => !usedKeys.has(k)));
  const forbidden = forbiddenCandidates.slice(0, numForbidden).map((key) => ({
    key,
    label: INGREDIENTS[key].short
  }));

  const totalRequiredItems = requirements.reduce((sum, r) => sum + r.target, 0);
  const minFillings = Math.max(levelConfig.minFillings || 2, totalRequiredItems);

  return {
    title: base.title,
    requirements,
    forbidden,
    minFillings,
    totalRequiredItems
  };
}

/**
 * Computes live check-off progress for the top ORDER bar and smart spawner.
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
    return { ...req, current, done };
  });

  const fillingsCount = fillings.length;
  const minFillingsMet = fillingsCount >= order.minFillings;
  const allRequirementsMet = allReqsDone && minFillingsMet;

  return {
    requirements,
    forbidden: order.forbidden,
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
 * Evaluates catching/tapping a single ingredient under the 1-Heart rule.
 */
export function evaluateIngredientAction(order, addedKeysBefore, tappedKey) {
  const ing = INGREDIENTS[tappedKey];
  if (!ing) {
    return { status: 'extra_ok', label: '', becameReady: false, completedReqCount: 0 };
  }

  if (ing.category === 'spoiled') {
    return {
      status: 'spoiled_fail',
      reason: `Yuck! ${ing.name} ruined the burger!`
    };
  }

  const forbiddenMatch = order.forbidden.find((f) => f.key === tappedKey);
  if (forbiddenMatch) {
    return {
      status: 'forbidden_fail',
      reason: `Customer asked for NO ${forbiddenMatch.label}!`
    };
  }

  const before = getOrderProgress(order, addedKeysBefore);

  if (tappedKey === 'topBun') {
    if (before.allRequirementsMet) {
      return {
        status: 'top_bun_win',
        quote: `Thanks! Delicious ${order.title}!`
      };
    }

    const missingReq = before.requirements.find((r) => !r.done);
    if (missingReq) {
      const remaining = missingReq.target - missingReq.current;
      const reason = missingReq.target > 1
        ? `Needed ${remaining} more ${missingReq.label}!`
        : `Missing ${missingReq.label}!`;
      return { status: 'top_bun_fail', reason };
    }

    const needMore = order.minFillings - before.fillingsCount;
    return {
      status: 'top_bun_fail',
      reason: `Too empty! Needed ${needMore} more topping${needMore > 1 ? 's' : ''}!`
    };
  }

  const afterKeys = [...addedKeysBefore, tappedKey];
  const after = getOrderProgress(order, afterKeys);

  const reqBefore = before.requirements.find((r) => r.key === tappedKey);
  const reqAfter = after.requirements.find((r) => r.key === tappedKey);
  const advancedExplicitReq = Boolean(reqBefore && reqAfter && reqAfter.current > reqBefore.current);
  const becameReady = !before.allRequirementsMet && after.allRequirementsMet;

  if (advancedExplicitReq) {
    const label = reqAfter.target > 1
      ? `${reqAfter.label} ${reqAfter.current}/${reqAfter.target}!`
      : `✓ ${reqAfter.label}!`;
    return {
      status: 'requirement_hit',
      label,
      becameReady,
      completedReqCount: after.completedReqCount
    };
  }

  return {
    status: 'extra_ok',
    label: `+${ing.short}`,
    becameReady,
    completedReqCount: after.completedReqCount
  };
}

/**
 * Anti-clumping, category-balanced conveyor spawner:
 * - Blocks back-to-back identical items and stops multiple beefs/sausages from spawning together.
 * - Reserves ~25% of general edible spawns for Sauces so all 8 sauces appear frequently.
 * - Smoothly assists with needed order items and Top Buns without spamming them.
 */
export function pickNextSpawnIngredient({
  levelConfig,
  order,
  addedKeys,
  recentHistory = [],
  activeNearTopKeys = []
}) {
  const prog = getOrderProgress(order, addedKeys);
  const last4 = recentHistory.slice(-4);
  const last2 = recentHistory.slice(-2);

  const nearCounts = {};
  for (const k of activeNearTopKeys) {
    nearCounts[k] = (nearCounts[k] || 0) + 1;
  }

  const isCoolingDown = (key) => {
    // Proteins get stricter anti-clump cooldown so you never see beef/sausage clusters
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

  // 1. Spoiled hazard chance (never two identical spoiled items in a row)
  if (roll < levelConfig.spoiledChance) {
    return pickFreshFrom(SPOILED_KEYS);
  }

  // 2. Top Bun boost once all requirements are green (respects cooldown)
  if (prog.allRequirementsMet && !isCoolingDown('topBun') && Math.random() < 0.34) {
    return 'topBun';
  }

  // 3. Fair needed-ingredient assist (only picks items not currently clumping near the top)
  if (prog.neededKeys.length > 0 && Math.random() < 0.30) {
    const readyNeeded = prog.neededKeys.filter((k) => !isCoolingDown(k));
    if (readyNeeded.length > 0) {
      return pickRandom(readyNeeded);
    }
  }

  // 4. Category-balanced random draw (guarantees rich variety + ~25% sauces!)
  const catRoll = Math.random();
  if (catRoll < 0.25) {
    return pickFreshFrom(SAUCE_KEYS);
  }
  if (catRoll < 0.43) {
    // Only spawn an extra protein if fewer than 2 proteins are already near the top of the belt
    const activeProteinsNearTop = activeNearTopKeys.filter((k) => PROTEIN_KEYS.includes(k)).length;
    if (activeProteinsNearTop < 2) {
      return pickFreshFrom(PROTEIN_KEYS);
    }
    return pickFreshFrom(EXTRA_KEYS);
  }
  if (catRoll < 0.68) {
    return pickFreshFrom(EXTRA_KEYS);
  }
  if (catRoll < 0.93) {
    return pickFreshFrom(VEG_KEYS);
  }
  return isCoolingDown('topBun') ? pickFreshFrom(SAUCE_KEYS) : 'topBun';
}
