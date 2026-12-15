const SAVE_KEY = 'burger_tycoon_3d_v1';

export const DAILY_RENT = 25.0;

export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun', cost: 0.45, polarizing: false, generous: false },
  patty:     { name: 'Beef Patty', cost: 1.65, polarizing: false, generous: true },
  cheese:    { name: 'Cheddar',    cost: 0.70, polarizing: false, generous: true },
  lettuce:   { name: 'Lettuce',    cost: 0.30, polarizing: false, generous: false },
  tomato:    { name: 'Tomato',     cost: 0.35, polarizing: false, generous: false },
  onion:     { name: 'Onion',      cost: 0.25, polarizing: true,  generous: false },
  topBun:    { name: 'Top Bun',    cost: 0.45, polarizing: false, generous: false }
};

export const PRICE_TIERS = [
  { level: 1, name: 'Level 1 – Budget',  price: 6,  desc: 'High volume, razor-thin margins' },
  { level: 2, name: 'Level 2 – Fair',    price: 9,  desc: 'Balanced traffic & early growth' },
  { level: 3, name: 'Level 3 – Gourmet', price: 13, desc: 'Strong profit, stricter guests' },
  { level: 4, name: 'Level 4 – Premium', price: 18, desc: 'VIP expectations, high penalty' },
  { level: 5, name: 'Level 5 – Luxury',  price: 25, desc: 'Requires elite 4.8★+ reputation' }
];

const DEFAULT_STATE = {
  brandName: 'SMASH CART',
  day: 1,
  bank: 120.0,
  rating: 3.0,
  priceLevel: 2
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
    // Ignore storage quota errors in private browsing
  }
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
  return { ...DEFAULT_STATE };
}

/**
 * Perceived Value = Shop Rating - Price Level
 * Controls daily customer volume and multi-burger order sizes.
 */
export function calculateShiftForecast(rating, priceLevel) {
  const perceivedValue = Number((rating - priceLevel).toFixed(2));
  let customerCount = 5;
  let maxBurgersPerOrder = 1;
  let label = 'Steady traffic';

  if (perceivedValue >= 1.5) {
    customerCount = 8;
    maxBurgersPerOrder = 3;
    label = 'Packed line! High volume & multi-burger combos';
  } else if (perceivedValue >= 0.5) {
    customerCount = 6;
    maxBurgersPerOrder = 2;
    label = 'Healthy demand with regular double orders';
  } else if (perceivedValue >= -0.3) {
    customerCount = 5;
    maxBurgersPerOrder = 2;
    label = 'Moderate traffic; mistakes will hurt margins';
  } else if (perceivedValue >= -1.2) {
    customerCount = 3;
    maxBurgersPerOrder = 1;
    label = 'Overpriced! Slow foot traffic — rent risk';
  } else {
    customerCount = 2;
    maxBurgersPerOrder = 1;
    label = 'Sticker shock! Almost no customers will order';
  }

  return { perceivedValue, customerCount, maxBurgersPerOrder, label };
}

export function generateCustomerOrder(rating, maxBurgersPerOrder) {
  let burgerCount = 1;
  if (maxBurgersPerOrder >= 3 && Math.random() < 0.35) burgerCount = 3;
  else if (maxBurgersPerOrder >= 2 && Math.random() < 0.5) burgerCount = 2;

  const recipes = [
    ['patty', 'cheese', 'topBun'],
    ['patty', 'cheese', 'lettuce', 'topBun'],
    ['patty', 'tomato', 'lettuce', 'topBun'],
    ['patty', 'cheese', 'tomato', 'topBun'],
    ['patty', 'cheese', 'patty', 'topBun'],
    ['patty', 'onion', 'cheese', 'topBun']
  ];

  const burgers = [];
  for (let i = 0; i < burgerCount; i++) {
    const pick = recipes[Math.floor(Math.random() * recipes.length)];
    burgers.push([...pick]);
  }
  return burgers;
}

export function generateReviews(stats, oldRating, newRating, priceLevel) {
  const reviews = [];

  if (stats.generousCount > 0) {
    reviews.push('"Chef slipped an extra patty/cheese in for free — generous legend!"');
  }
  if (stats.onionPenalties > 0) {
    reviews.push('"I did NOT order onions! Ruined the whole bite."');
  }
  if (stats.trashedBurgers > 0) {
    reviews.push('"Saw a spatula fly into a burger and straight into the trash... slow service!"');
  }
  if (stats.messyCount > 0) {
    reviews.push('"Tasted okay, though the layers were stacked out of order."');
  }
  if (oldRating - priceLevel < -0.5) {
    reviews.push(`"Way too pricey at Level ${priceLevel} for our current rating."`);
  }
  if (reviews.length === 0) {
    if (newRating >= oldRating) {
      reviews.push('"Crisp stacking, fresh ingredients, and fast counter service!"');
    } else {
      reviews.push('"Decent burger, hoping for faster service next shift."');
    }
  }
  return reviews.slice(0, 3);
}
