export const INGREDIENTS = {
  bottomBun: { name: 'Bottom Bun', category: 'bun' },
  topBun:    { name: 'Top Bun',    category: 'bun' },

  // Proteins
  patty:     { name: 'Beef Patty',      category: 'protein', label: 'Beef' },
  chicken:   { name: 'Crispy Chicken',  category: 'protein', label: 'Chicken' },
  sausage:   { name: 'Grilled Sausage', category: 'protein', label: 'Sausage' },
  bacon:     { name: 'Crispy Bacon',    category: 'extra' },

  // Rich Toppings & Cheese
  cheese:    { name: 'Cheddar',         category: 'cheese' },
  friedEgg:  { name: 'Fried Egg',       category: 'extra' },
  mushroom:  { name: 'Mushrooms',       category: 'veg' },
  avocado:   { name: 'Avocado',         category: 'green' },

  // Greens & Fresh Veggies
  lettuce:   { name: 'Lettuce',         category: 'green' },
  arugula:   { name: 'Arugula',         category: 'green' },
  pickles:   { name: 'Pickles',         category: 'green' },
  tomato:    { name: 'Tomato',          category: 'veg' },
  onion:     { name: 'Red Onion',       category: 'veg' },
  jalapeno:  { name: 'Jalapeño',        category: 'green' },

  // Sauces
  mayo:      { name: 'Mayonnaise',      category: 'sauce' },
  ketchup:   { name: 'Ketchup',         category: 'sauce' },
  mustard:   { name: 'Mustard',         category: 'sauce' },
  ranch:     { name: 'Ranch Sauce',     category: 'sauce' },
  bbq:       { name: 'BBQ Sauce',       category: 'sauce' },

  // 6 Distinct Spoiled / Burnt Hazards
  burntPatty:    { name: 'Burnt Meat',     category: 'spoiled' },
  burntBread:    { name: 'Burnt Bread',    category: 'spoiled' },
  burntSausage:  { name: 'Burnt Sausage',  category: 'spoiled' },
  spoiledTomato: { name: 'Spoiled Tomato', category: 'spoiled' },
  rottenLettuce: { name: 'Rotten Lettuce', category: 'spoiled' },
  moldyCheese:   { name: 'Moldy Cheese',   category: 'spoiled' }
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

export function generateCustomerOrder() {
  const count = Math.random() < 0.35 ? 2 : 1;

  const proteins = [
    { key: 'patty',   title: 'Beef Burger' },
    { key: 'chicken', title: 'Chicken Burger' },
    { key: 'sausage', title: 'Sausage Burger' }
  ];
  const main = proteins[Math.floor(Math.random() * proteins.length)];

  const avoidPool = ['mayo', 'onion', 'pickles', 'ketchup', 'mustard', 'jalapeno', 'mushroom'];
  const wantPool = ['cheese', 'bacon', 'friedEgg', 'avocado', 'ranch', 'bbq', 'pickles', 'tomato', 'jalapeno'];

  let avoidKey = null;
  let wantKey = null;
  let note = '';

  const roll = Math.random();
  if (roll < 0.42) {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    note = `No ${INGREDIENTS[avoidKey].name}`;
  } else if (roll < 0.74) {
    wantKey = wantPool[Math.floor(Math.random() * wantPool.length)];
    note = `With ${INGREDIENTS[wantKey].name}`;
  } else {
    avoidKey = avoidPool[Math.floor(Math.random() * avoidPool.length)];
    const validWants = wantPool.filter((k) => k !== avoidKey);
    wantKey = validWants[Math.floor(Math.random() * validWants.length)];
    note = `With ${INGREDIENTS[wantKey].name} • No ${INGREDIENTS[avoidKey].name}`;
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
    return { mood: 'bad', quote: `Where is my ${INGREDIENTS[order.proteinKey].label}?!` };
  }
  if (hasAvoided) {
    return { mood: 'bad', quote: `Ugh! I asked for NO ${INGREDIENTS[order.avoidKey].name}!` };
  }
  if (tooSmall) {
    return { mood: 'bad', quote: 'Too empty! Add more toppings next time!' };
  }
  if (wrongProtein) {
    return { mood: 'bad', quote: `Why is there ${INGREDIENTS[wrongProtein].label} in my ${order.title}?` };
  }
  if (missingWanted) {
    return { mood: 'gold', quote: `Tasty, though you forgot the ${INGREDIENTS[order.wantKey].name}!` };
  }
  if (generous) {
    return { mood: 'gold', quote: `Loaded ${order.title}! Thank you, Chef!` };
  }
  return { mood: 'good', quote: `Thanks! Delicious ${order.title}!` };
}
