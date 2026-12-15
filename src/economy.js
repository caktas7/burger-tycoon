export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun',      short: 'Bottom Bun', category: 'bun' },
  topBun:    { name: 'Top Bun',         short: 'Top Bun',    category: 'bun' },

  // Proteins
  patty:     { name: 'Beef Patty',      short: 'Beef',       category: 'protein' },
  chicken:   { name: 'Crispy Chicken',  short: 'Chicken',    category: 'protein' },
  sausage:   { name: 'Grilled Sausage', short: 'Sausage',    category: 'protein' },
  bacon:     { name: 'Crispy Bacon',    short: 'Bacon',      category: 'extra' },

  // Cheese & Rich Extras
  cheese:    { name: 'Cheddar',         short: 'Cheddar',    category: 'cheese' },
  friedEgg:  { name: 'Fried Egg',       short: 'Fried Egg',  category: 'extra' },
  mushroom:  { name: 'Mushrooms',       short: 'Mushroom',   category: 'veg' },
  avocado:   { name: 'Avocado',         short: 'Avocado',    category: 'green' },

  // Greens & Fresh Veggies
  lettuce:   { name: 'Lettuce',         short: 'Lettuce',    category: 'green' },
  arugula:   { name: 'Arugula',         short: 'Arugula',    category: 'green' },
  pickles:   { name: 'Pickles',         short: 'Pickles',    category: 'green' },
  tomato:    { name: 'Tomato',          short: 'Tomato',     category: 'veg' },
  onion:     { name: 'Red Onion',       short: 'Onion',      category: 'veg' },
  jalapeno:  { name: 'Jalapeño',        short: 'Jalapeño',   category: 'green' },

  // Sauces
  mayo:      { name: 'Mayonnaise',      short: 'Mayo',       category: 'sauce' },
  ketchup:   { name: 'Ketchup',         short: 'Ketchup',    category: 'sauce' },
  mustard:   { name: 'Mustard',         short: 'Mustard',    category: 'sauce' },
  ranch:     { name: 'Ranch Sauce',     short: 'Ranch',      category: 'sauce' },
  bbq:       { name: 'BBQ Sauce',       short: 'BBQ',        category: 'sauce' },

  // 6 Distinct Spoiled / Burnt Hazards (instant trash + level fail)
  burntPatty:    { name: 'Burnt Meat',     short: 'Burnt Meat',     category: 'spoiled' },
  burntBread:    { name: 'Burnt Bread',    short: 'Burnt Bread',    category: 'spoiled' },
  burntSausage:  { name: 'Burnt Sausage',  short: 'Burnt Sausage',  category: 'spoiled' },
  spoiledTomato: { name: 'Spoiled Tomato', short: 'Spoiled Tomato', category: 'spoiled' },
  rottenLettuce: { name: 'Rotten Lettuce', short: 'Rotten Lettuce', category: 'spoiled' },
  moldyCheese:   { name: 'Moldy Cheese',   short: 'Moldy Cheese',   category: 'spoiled' }
};

export const EDIBLE_POOL = [
  'patty', 'chicken', 'sausage', 'bacon',
  'cheese', 'friedEgg', 'mushroom', 'avocado',
  'lettuce', 'arugula', 'pickles', 'tomato', 'onion', 'jalapeno',
  'mayo', 'ketchup', 'mustard', 'ranch', 'bbq',
  'topBun'
];

export const SPOILED_KEYS = [
  'burntPatty',
  'burntBread',
  'burntSausage',
  'spoiledTomato',
  'rottenLettuce',
  'moldyCheese'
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

const REQUIRED_TOPPING_POOL = [
  'cheese', 'bacon', 'friedEgg', 'mushroom', 'avocado',
  'pickles', 'tomato', 'jalapeno', 'ranch', 'bbq', 'lettuce'
];

const DOUBLE_QTY_POOL = ['mushroom', 'cheese', 'bacon', 'pickles', 'tomato', 'jalapeno'];

const FORBIDDEN_POOL = [
  'mayo', 'onion', 'pickles', 'ketchup', 'mustard', 'ranch', 'bbq', 'jalapeno', 'mushroom', 'tomato'
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds the 3 orders for a given level config from src/levels.js.
 * Burger #1 is warm-up, Burger #2 ramps up, Burger #3 showcases the level's signature challenge.
 */
export function generateLevelOrders(levelConfig) {
  const count = levelConfig.burgerCount || 3;
  const singles = shuffle(SINGLE_PROTEINS);
  const combos = shuffle(COMBO_PROTEINS);
  const orders = [];

  for (let i = 0; i < count; i++) {
    const isFinalBurger = i === count - 1;
    const useCombo = levelConfig.allowComboProtein && (isFinalBurger || Math.random() < 0.5);

    const base = useCombo ? combos[i % combos.length] : singles[i % singles.length];
    const requirements = base.reqs.map((r) => ({
      key: r.key,
      label: INGREDIENTS[r.key].short,
      target: r.target
    }));

    const usedKeys = new Set(requirements.map((r) => r.key));

    // Add extra required toppings based on level complexity
    const numExtraReqs = levelConfig.requiredTags || 0;
    const extraCandidates = shuffle(REQUIRED_TOPPING_POOL.filter((k) => !usedKeys.has(k)));
    let doubleApplied = false;

    for (let e = 0; e < numExtraReqs && e < extraCandidates.length; e++) {
      const key = extraCandidates[e];
      usedKeys.add(key);

      const canDouble =
        levelConfig.allowDoubleQty &&
        !doubleApplied &&
        DOUBLE_QTY_POOL.includes(key) &&
        (isFinalBurger || Math.random() < 0.55);

      const target = canDouble ? 2 : 1;
      if (canDouble) doubleApplied = true;

      requirements.push({
        key,
        label: INGREDIENTS[key].short,
        target
      });
    }

    // Add forbidden ("✕ No X") tags that never conflict with required items
    const maxForb = levelConfig.maxForbidden || 0;
    const numForb = maxForb === 0
      ? 0
      : (isFinalBurger ? maxForb : Math.max(1, Math.min(maxForb, i === 0 ? 1 : maxForb)));

    const forbiddenCandidates = shuffle(FORBIDDEN_POOL.filter((k) => !usedKeys.has(k)));
    const forbidden = forbiddenCandidates.slice(0, numForb).map((key) => ({
      key,
      label: INGREDIENTS[key].short
    }));

    const totalRequiredItems = requirements.reduce((sum, r) => sum + r.target, 0);
    const minFillings = Math.max(levelConfig.minFillings || 2, totalRequiredItems);

    orders.push({
      burgerNumber: i + 1,
      title: base.title,
      requirements,
      forbidden,
      minFillings,
      totalRequiredItems
    });
  }

  return orders;
}

/**
 * Computes live check-off status for the front Order Card & smart conveyor spawner.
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
 * Evaluates a single ingredient catching/tapping event under the 1-Heart rule:
 * - Spoiled food -> instant fail + trash animation
 * - Forbidden topping -> instant fail + trash animation
 * - Top Bun -> passes burger if all requirements + minFillings are met, else instant fail + trash
 * - Required topping -> positive goal hit (+ notifies if burger just became ready for Top Bun)
 * - Other edible topping -> normal stack addition
 */
export function evaluateIngredientAction(order, addedKeysBefore, tappedKey) {
  const ing = INGREDIENTS[tappedKey];
  if (!ing) {
    return { status: 'extra_ok', label: '', becameReady: false, completedReqCount: 0 };
  }

  // 1. Spoiled / burnt hazard -> instant fail
  if (ing.category === 'spoiled') {
    return {
      status: 'spoiled_fail',
      reason: `Yuck! ${ing.name} ruined the burger!`
    };
  }

  // 2. Forbidden topping -> instant fail
  const forbiddenMatch = order.forbidden.find((f) => f.key === tappedKey);
  if (forbiddenMatch) {
    return {
      status: 'forbidden_fail',
      reason: `Customer asked for NO ${forbiddenMatch.label}!`
    };
  }

  const before = getOrderProgress(order, addedKeysBefore);

  // 3. Top Bun -> final check for this burger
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

  // 4. Valid edible ingredient -> check if it advanced an order goal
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
