export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun', category: 'bun' },
  topBun:    { name: 'Top Bun',    category: 'bun' },

  // Proteins
  patty:     { name: 'Beef Patty',      category: 'protein', label: 'Beef' },
  chicken:   { name: 'Crispy Chicken',  category: 'protein', label: 'Chicken' },
  sausage:   { name: 'Grilled Sausage', category: 'protein', label: 'Sausage' },

  // Cheese
  cheese:    { name: 'Cheddar',         category: 'cheese' },

  // Greens & Veggies
  lettuce:   { name: 'Lettuce',         category: 'green' },
  arugula:   { name: 'Arugula',         category: 'green' },
  pickles:   { name: 'Pickles',         category: 'green' },
  tomato:    { name: 'Tomato',          category: 'veg' },
  onion:     { name: 'Onion',           category: 'veg' },

  // Sauces
  mayo:      { name: 'Mayonnaise',      category: 'sauce' },
  ketchup:   { name: 'Ketchup',         category: 'sauce' },
  ranch:     { name: 'Ranch Sauce',     category: 'sauce' },
  bbq:       { name: 'BBQ Sauce',       category: 'sauce' },

  // Spoiled / Overcooked Hazards
  burntPatty:    { name: 'Burnt Meat',     category: 'spoiled' },
  spoiledTomato: { name: 'Spoiled Tomato', category: 'spoiled' },
  rottenLettuce: { name: 'Rotten Lettuce', category: 'spoiled' }
};

export const SPOILED_KEYS = ['burntPatty', 'spoiledTomato', 'rottenLettuce'];

export function generateCustomerOrder() {
  const count = Math.random() < 0.35 ? 2 : 1;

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

  const roll = Math.random();
  if (roll < 0.45) {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    note = `No ${INGREDIENTS[avoidKey].name}`;
  } else if (roll < 0.78) {
    wantKey = wantPool[Math.floor(Math.random() * wantPool.length)];
    note = `With ${INGREDIENTS[wantKey].name}`;
  } else {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    const validWants = wantPool.filter((k) => k !== avoidKey);
    wantKey = validWants[Math.floor(Math.random() * validWants.length)];
    note = `With ${INGREDIENTS[wantKey].name}, No ${INGREDIENTS[avoidKey].name}`;
  }

  return {
    count,
    proteinKey: main.key,
    title: main.title,
    avoidKey,
    wantKey,
    note,
    minFillings: 3
  };
}

export function evaluateCompletedBurger(order, addedKeys) {
  const fillings = addedKeys.filter((k) => k !== 'bottomBun' && k !== 'topBun');
  const hasProtein = fillings.includes(order.proteinKey);
  const wrongProtein = fillings.find(
    (k) => INGREDIENTS[k]?.category === 'protein' && k !== order.proteinKey
  );
  const hasAvoided = order.avoidKey ? fillings.includes(order.avoidKey) : false;
  const missingWanted = order.wantKey ? !fillings.includes(order.wantKey) : false;
  const tooSmall = fillings.length < order.minFillings;
  const generous = fillings.length >= order.minFillings + 2;

  if (!hasProtein) {
    return { mood: 'bad', quote: `Where is my ${INGREDIENTS[order.proteinKey].label}?!`, happy: false };
  }
  if (hasAvoided) {
    return { mood: 'bad', quote: `Ugh! I asked for NO ${INGREDIENTS[order.avoidKey].name}!`, happy: false };
  }
  if (tooSmall) {
    return { mood: 'bad', quote: 'Too empty! Add more fresh toppings next time!', happy: false };
  }
  if (wrongProtein) {
    return { mood: 'bad', quote: `Hey, why is there ${INGREDIENTS[wrongProtein].label} in here?`, happy: false };
  }
  if (missingWanted) {
    return { mood: 'gold', quote: `Tasty, though you forgot the ${INGREDIENTS[order.wantKey].name}!`, happy: true };
  }
  if (generous) {
    return { mood: 'gold', quote: `Amazing loaded ${order.title}! Thank you, Chef!`, happy: true };
  }
  return { mood: 'good', quote: `Thanks! Delicious ${order.title}!`, happy: true };
}
