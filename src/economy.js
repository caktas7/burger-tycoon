const SAVE_KEY = 'burger_tycoon_3d_v2';

export const DAILY_RENT = 25.0;

export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun', cost: 0.40, category: 'bun' },
  topBun:    { name: 'Top Bun',    cost: 0.40, category: 'bun' },

  // Proteins
  patty:     { name: 'Beef Patty',     cost: 1.75, category: 'protein', label: 'Beef' },
  chicken:   { name: 'Crispy Chicken', cost: 1.55, category: 'protein', label: 'Chicken' },
  sausage:   { name: 'Grilled Sausage',cost: 1.45, category: 'protein', label: 'Sausage' },

  // Cheese
  cheese:    { name: 'Cheddar',        cost: 0.65, category: 'cheese' },

  // Greens & Veggies
  lettuce:   { name: 'Lettuce',        cost: 0.25, category: 'green' },
  arugula:   { name: 'Arugula',        cost: 0.35, category: 'green' },
  pickles:   { name: 'Pickles',        cost: 0.25, category: 'green' },
  tomato:    { name: 'Tomato',         cost: 0.30, category: 'veg' },
  onion:     { name: 'Onion',          cost: 0.20, category: 'veg' },

  // Sauces
  mayo:      { name: 'Mayonnaise',     cost: 0.20, category: 'sauce' },
  ketchup:   { name: 'Ketchup',        cost: 0.15, category: 'sauce' },
  ranch:     { name: 'Ranch Sauce',    cost: 0.30, category: 'sauce' },
  bbq:       { name: 'BBQ Sauce',      cost: 0.25, category: 'sauce' },

  // Spoiled / Ruined Hazards (replaces kitchen gadgets)
  burntPatty:    { name: 'Burnt Meat',     cost: 0, category: 'spoiled' },
  spoiledTomato: { name: 'Spoiled Tomato', cost: 0, category: 'spoiled' },
  rottenLettuce: { name: 'Rotten Lettuce', cost: 0, category: 'spoiled' }
};

export const SPOILED_KEYS = ['burntPatty', 'spoiledTomato', 'rottenLettuce'];

export const PRICE_TIERS = [
  { level: 1, name: 'Level 1 – Budget',  price: 5,  minFillings: 2, desc: 'High traffic, tight $5 budget' },
  { level: 2, name: 'Level 2 – Fair',    price: 8,  minFillings: 3, desc: 'Balanced volume & healthy margin' },
  { level: 3, name: 'Level 3 – Gourmet', price: 12, minFillings: 4, desc: 'Guests expect generous layers' },
  { level: 4, name: 'Level 4 – Premium', price: 16, minFillings: 5, desc: 'Strict quality & zero mistakes' },
  { level: 5, name: 'Level 5 – Luxury',  price: 22, minFillings: 6, desc: 'Elite 4.8★+ stacked masterpieces' }
];

const DEFAULT_STATE = {
  brandName: 'SMASH CART',
  day: 1,
  bank: 120.0,
  rating: 3.0,
  priceLevel: 1
};

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
  return { ...DEFAULT_STATE };
}

export function calculateShiftForecast(rating, priceLevel) {
  const perceivedValue = Number((rating - priceLevel).toFixed(2));
  let customerCount = 5;
  let maxBurgersPerOrder = 1;
  let label = 'Steady traffic';

  if (perceivedValue >= 1.5) {
    customerCount = 8;
    maxBurgersPerOrder = 3;
    label = 'Busy line! Great demand & combo orders';
  } else if (perceivedValue >= 0.5) {
    customerCount = 6;
    maxBurgersPerOrder = 2;
    label = 'Healthy foot traffic with double orders';
  } else if (perceivedValue >= -0.3) {
    customerCount = 5;
    maxBurgersPerOrder = 2;
    label = 'Moderate traffic; watch your ingredient costs';
  } else if (perceivedValue >= -1.2) {
    customerCount = 3;
    maxBurgersPerOrder = 1;
    label = 'Overpriced! Slow traffic — rent risk';
  } else {
    customerCount = 2;
    maxBurgersPerOrder = 1;
    label = 'Sticker shock! Almost no customers';
  }

  return { perceivedValue, customerCount, maxBurgersPerOrder, label };
}

/**
 * Generates compact, realistic natural-language orders with price expectations.
 * Example: "1× Chicken Burger — No Mayo" (Pays $5)
 */
export function generateCustomerOrder(priceLevel, maxBurgersPerOrder) {
  const tier = PRICE_TIERS.find((t) => t.level === priceLevel) || PRICE_TIERS[0];

  let count = 1;
  if (maxBurgersPerOrder >= 3 && Math.random() < 0.3) count = 3;
  else if (maxBurgersPerOrder >= 2 && Math.random() < 0.45) count = 2;

  const proteins = [
    { key: 'patty',   title: 'Beef Burger' },
    { key: 'chicken', title: 'Chicken Burger' },
    { key: 'sausage', title: 'Sausage Burger' }
  ];
  const main = proteins[Math.floor(Math.random() * proteins.length)];

  const avoidPool = ['mayo', 'onion', 'pickles', 'ketchup', 'ranch'];
  const wantPool = ['cheese', 'ranch', 'bbq', 'pickles', 'arugula', 'tomato'];

  let avoidKey = null;
  let wantKey = null;
  let note = '';

  const styleRoll = Math.random();
  if (styleRoll < 0.45) {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    note = `No ${INGREDIENTS[avoidKey].name}`;
  } else if (styleRoll < 0.78) {
    wantKey = wantPool[Math.floor(Math.random() * wantPool.length)];
    note = `With ${INGREDIENTS[wantKey].name}`;
  } else {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    wantKey = wantPool.filter((k) => k !== avoidKey)[Math.floor(Math.random() * 5)];
    note = `With ${INGREDIENTS[wantKey].name}, No ${INGREDIENTS[avoidKey].name}`;
  }

  return {
    count,
    proteinKey: main.key,
    title: main.title,
    avoidKey,
    wantKey,
    note,
    pricePerBurger: tier.price,
    minFillings: tier.minFillings
  };
}

/**
 * Evaluates a completed burger based on customer's natural order, portion size vs price,
 * undesired ingredients, and profit/loss.
 */
export function evaluateCompletedBurger(order, addedKeys, burgerCost, priceLevel) {
  const fillings = addedKeys.filter((k) => k !== 'bottomBun' && k !== 'topBun');
  const hasProtein = fillings.includes(order.proteinKey);
  const wrongProtein = fillings.find(
    (k) => INGREDIENTS[k]?.category === 'protein' && k !== order.proteinKey
  );
  const hasAvoided = order.avoidKey ? fillings.includes(order.avoidKey) : false;
  const missingWanted = order.wantKey ? !fillings.includes(order.wantKey) : false;
  const tooSmall = fillings.length < order.minFillings;
  const generous = fillings.length >= order.minFillings + 2;

  const profit = Number((order.pricePerBurger - burgerCost).toFixed(2));
  const strictMult = priceLevel >= 4 ? 1.4 : 1.0;

  let ratingDelta = 0.08;
  let mood = 'good';
  let customerQuote = `Thanks! Tasty ${order.title}!`;
  let issueTag = null;

  if (!hasProtein) {
    ratingDelta = -0.35 * strictMult;
    mood = 'bad';
    customerQuote = `Where is my ${INGREDIENTS[order.proteinKey].label}?!`;
    issueTag = 'missingProtein';
  } else if (hasAvoided) {
    ratingDelta = -0.28 * strictMult;
    mood = 'bad';
    customerQuote = `Ugh! I asked for NO ${INGREDIENTS[order.avoidKey].name}!`;
    issueTag = 'undesired';
  } else if (tooSmall) {
    ratingDelta = -0.22 * strictMult;
    mood = 'bad';
    customerQuote = `Too empty for $${order.pricePerBurger}! Too expensive!`;
    issueTag = 'tooEmpty';
  } else if (wrongProtein) {
    ratingDelta = -0.16 * strictMult;
    mood = 'bad';
    customerQuote = `Wait, why is there ${INGREDIENTS[wrongProtein].label} in my ${order.title}?`;
    issueTag = 'undesired';
  } else if (missingWanted) {
    ratingDelta = -0.08 * strictMult;
    mood = 'gold';
    customerQuote = `Good, but you forgot the ${INGREDIENTS[order.wantKey].name}.`;
    issueTag = 'missingWant';
  } else if (generous) {
    ratingDelta = 0.16;
    mood = 'gold';
    customerQuote = `Loaded ${order.title}! Thank you, Chef!`;
  }

  return {
    ratingDelta,
    mood,
    customerQuote,
    profit,
    issueTag,
    generous
  };
}

export function generateReviews(stats, oldRating, newRating, priceLevel) {
  const reviews = [];

  if (stats.missingProteinCount > 0) {
    reviews.push('"Ordered a burger and didn\'t even get the meat I asked for!"');
  }
  if (stats.undesiredCount > 0) {
    reviews.push('"Kitchen ignored my \'No\' request and put unwanted toppings in."');
  }
  if (stats.tooEmptyCount > 0) {
    reviews.push('"Way too little inside for the price — felt ripped off."');
  }
  if (stats.trashedBurgers > 0) {
    reviews.push('"Spoiled/burnt ingredients slowed down the kitchen line."');
  }
  if (stats.lossBurgers > 0) {
    reviews.push('"Portions were huge for the price — great deal for us, pricey for the chef!"');
  }
  if (oldRating - priceLevel < -0.5) {
    reviews.push(`"Price Level ${priceLevel} feels steep for the current shop rating."`);
  }
  if (reviews.length === 0) {
    reviews.push(
      newRating >= oldRating
        ? '"Fresh greens, tasty sauces, and exact orders — thank you!"'
        : '"Solid burgers overall, keep an eye on portions and speed."'
    );
  }
  return reviews.slice(0, 3);
}
