import { getLang, tIngredient } from './i18n.js';

const GUIDE_CATEGORIES = [
  {
    id: 'proteins',
    tr: 'Ekmek & Etler',
    en: 'Buns & Proteins',
    items: [
      { key: 'topBun', belt: 'topBun.png', stack: 'topBun.png' },
      { key: 'bottomBun', belt: 'bottomBun.png', stack: 'bottomBun.png' },
      { key: 'patty', belt: 'patty.png', stack: 'patty.png' },
      { key: 'chicken', belt: 'chicken.png', stack: 'chicken.png' },
      { key: 'sausage', belt: 'sausage.png', stack: 'sausage_slice.png' },
      { key: 'fish', belt: 'fish.png', stack: 'fish.png' },
      { key: 'salmon', belt: 'salmon.png', stack: 'salmon.png' }
    ]
  },
  {
    id: 'extras',
    tr: 'Peynir & Ekstralar',
    en: 'Cheeses & Extras',
    items: [
      { key: 'cheese', belt: 'cheese.png', stack: 'cheese.png' },
      { key: 'swissCheese', belt: 'swissCheese.png', stack: 'swissCheese.png' },
      { key: 'halloumi', belt: 'halloumi.png', stack: 'halloumi.png' },
      { key: 'bacon', belt: 'bacon.png', stack: 'bacon.png' },
      { key: 'friedEgg', belt: 'friedEgg.png', stack: 'friedEgg.png' },
      { key: 'onionRings', belt: 'onionRings.png', stack: 'onionRings.png' },
      { key: 'hashBrown', belt: 'hashBrown.png', stack: 'hashBrown_slice.png' },
      { key: 'caramelizedOnion', belt: 'caramelizedOnion.png', stack: 'caramelizedOnion.png' }
    ]
  },
  {
    id: 'veggies',
    tr: 'Sebzeler',
    en: 'Veggies',
    items: [
      { key: 'tomato', belt: 'tomato.png', stack: 'tomato_slice.png' },
      { key: 'lettuce', belt: 'lettuce.png', stack: 'lettuce_slice.png' },
      { key: 'arugula', belt: 'arugula.png', stack: 'arugula_slice.png' },
      { key: 'spinach', belt: 'spinach.png', stack: 'spinach_slice.png' },
      { key: 'onion', belt: 'onion.png', stack: 'onion_slice.png' },
      { key: 'pickles', belt: 'pickles.png', stack: 'pickle_slice.png' },
      { key: 'jalapeno', belt: 'jalapeno.png', stack: 'jalapeno_slice.png' },
      { key: 'roastedPepper', belt: 'roastedPepper.png', stack: 'roastedPepper_slice.png' },
      { key: 'avocado', belt: 'avocado.png', stack: 'avocado_slice.png' },
      { key: 'mushroom', belt: 'mushroom.png', stack: 'mushroom_slice.png' },
      { key: 'lemon', belt: 'lemon.png', stack: 'lemon_slice.png' }
    ]
  },
  {
    id: 'sauces',
    tr: 'Soslar',
    en: 'Sauces',
    items: [
      { key: 'ketchup', belt: 'ketchup.png', stack: 'ketchup_swirl.png' },
      { key: 'mayo', belt: 'mayo.png', stack: 'mayo_swirl.png' },
      { key: 'mustard', belt: 'mustard.png', stack: 'mustard_swirl.png' },
      { key: 'ranch', belt: 'ranch.png', stack: 'ranch_swirl.png' },
      { key: 'bbq', belt: 'bbq.png', stack: 'bbq_swirl.png' },
      { key: 'sriracha', belt: 'sriracha.png', stack: 'sriracha_swirl.png' },
      { key: 'garlicMayo', belt: 'garlicMayo.png', stack: 'garlicMayo_swirl.png' },
      { key: 'honeyMustard', belt: 'honeyMustard.png', stack: 'honeyMustard_swirl.png' },
      { key: 'tartar', belt: 'tartar.png', stack: 'tartar_swirl.png' },
      { key: 'truffleMayo', belt: 'truffleMayo.png', stack: 'truffleMayo_swirl.png' }
    ]
  },
  {
    id: 'hazards',
    tr: 'Bozuk / Yanık',
    en: 'Spoiled / Burnt',
    isHazard: true,
    items: [
      { key: 'burntPatty', belt: 'burntPatty.png', stack: 'burntPatty.png' },
      { key: 'burntBread', belt: 'burntBread.png', stack: 'burntBread.png' },
      { key: 'burntSausage', belt: 'burntSausage.png', stack: 'burntSausage_slice.png' },
      { key: 'spoiledTomato', belt: 'spoiledTomato.png', stack: 'spoiledTomato_slice.png' },
      { key: 'rottenLettuce', belt: 'rottenLettuce.png', stack: 'rottenLettuce.png' },
      { key: 'moldyCheese', belt: 'moldyCheese.png', stack: 'moldyCheese.png' },
      { key: 'rottenOnion', belt: 'rottenOnion.png', stack: 'rottenOnion_slice.png' },
      { key: 'spoiledSauce', belt: 'spoiledSauce.png', stack: 'spoiledSauce_swirl.png' },
      { key: 'spoiledFish', belt: 'spoiledFish.png', stack: 'spoiledFish.png' }
    ]
  }
];

let activeCatId = 'proteins';
let overlayEl = null;
let badgeEl = null;
let titleEl = null;
let subEl = null;
let tabsEl = null;
let gridEl = null;
let closeBtnEl = null;
let homeBtnEl = null;
let pauseBtnEl = null;
let clickSoundFn = () => {};

function injectStyles() {
  if (document.getElementById('ing-guide-styles')) return;
  const style = document.createElement('style');
  style.id = 'ing-guide-styles';
  style.textContent = `
    #modal-ingredients {
      position: fixed;
      inset: 0;
      z-index: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(15, 10, 6, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }
    #modal-ingredients.hidden {
      display: none !important;
    }
    .ing-guide-card {
      width: min(460px, 100%);
      max-height: 86vh;
      display: flex;
      flex-direction: column;
      background: linear-gradient(165deg, #2a1c12 0%, #1a110b 100%);
      border: 2px solid rgba(251, 191, 36, 0.42);
      border-radius: 22px;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.65);
      color: #fffbeb;
      overflow: hidden;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
    }
    .ing-guide-header {
      padding: 16px 18px 10px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid rgba(251, 191, 36, 0.16);
    }
    .ing-guide-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #fde047;
      background: rgba(245, 158, 11, 0.18);
      border: 1px solid rgba(250, 204, 21, 0.35);
      border-radius: 999px;
      padding: 3px 10px;
      margin-bottom: 4px;
    }
    .ing-guide-title {
      margin: 0;
      font-size: 21px;
      font-weight: 900;
      line-height: 1.15;
    }
    .ing-guide-sub {
      margin: 4px 0 0;
      font-size: 12px;
      color: #fed7aa;
      opacity: 0.9;
    }
    .ing-guide-close {
      border: none;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.12);
      color: #fffbeb;
      font-size: 18px;
      font-weight: 800;
      cursor: pointer;
      flex-shrink: 0;
    }
    .ing-guide-tabs {
      display: flex;
      gap: 6px;
      padding: 10px 14px;
      overflow-x: auto;
      scrollbar-width: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .ing-guide-tabs::-webkit-scrollbar {
      display: none;
    }
    .ing-guide-tab {
      border: 1px solid rgba(251, 191, 36, 0.25);
      background: rgba(255, 255, 255, 0.06);
      color: #fde68a;
      font-size: 12px;
      font-weight: 800;
      padding: 7px 12px;
      border-radius: 999px;
      white-space: nowrap;
      cursor: pointer;
    }
    .ing-guide-tab.active {
      background: linear-gradient(135deg, #f59e0b, #ea580c);
      color: #fff;
      border-color: #fde047;
    }
    .ing-guide-tab.hazard-tab.active {
      background: linear-gradient(135deg, #dc2626, #991b1b);
      border-color: #fca5a5;
    }
    .ing-guide-grid {
      padding: 14px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    .ing-item-card {
      background: rgba(255, 248, 235, 0.06);
      border: 1px solid rgba(251, 191, 36, 0.18);
      border-radius: 14px;
      padding: 10px 8px 9px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
    }
    .ing-item-card.hazard {
      background: rgba(185, 28, 28, 0.16);
      border-color: rgba(248, 113, 113, 0.42);
    }
    .ing-item-imgs {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 58px;
      width: 100%;
    }
    .ing-item-imgs img {
      width: 54px;
      height: 54px;
      object-fit: contain;
      filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45));
    }
    .ing-item-imgs.single img {
      width: 62px;
      height: 62px;
    }
    .ing-arrow {
      font-size: 14px;
      font-weight: 900;
      color: #fbbf24;
      opacity: 0.85;
    }
    .ing-item-name {
      font-size: 13px;
      font-weight: 800;
      color: #fffbeb;
      line-height: 1.2;
    }
    .ing-item-tag {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 2px 7px;
      border-radius: 999px;
      color: #fed7aa;
      background: rgba(255, 255, 255, 0.08);
    }
    .ing-item-card.hazard .ing-item-tag {
      color: #fecaca;
      background: rgba(220, 38, 38, 0.45);
    }
  `;
  document.head.appendChild(style);
}

function renderGrid() {
  if (!tabsEl || !gridEl) return;
  const isTr = getLang() === 'tr';

  tabsEl.innerHTML = '';
  GUIDE_CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ing-guide-tab${cat.id === activeCatId ? ' active' : ''}${cat.isHazard ? ' hazard-tab' : ''}`;
    btn.textContent = isTr ? cat.tr : cat.en;
    btn.onclick = () => {
      clickSoundFn();
      activeCatId = cat.id;
      renderGrid();
    };
    tabsEl.appendChild(btn);
  });

  const activeCat = GUIDE_CATEGORIES.find((c) => c.id === activeCatId) || GUIDE_CATEGORIES[0];
  gridEl.innerHTML = '';
  gridEl.scrollTop = 0;

  activeCat.items.forEach((item) => {
    const card = document.createElement('div');
    card.className = `ing-item-card${activeCat.isHazard ? ' hazard' : ''}`;

    const transforms = item.belt !== item.stack;
    const imgsWrap = document.createElement('div');
    imgsWrap.className = `ing-item-imgs${transforms ? '' : ' single'}`;

    const imgBelt = document.createElement('img');
    imgBelt.src = `./textures/sprites/${item.belt}`;
    imgBelt.alt = item.key;
    imgBelt.loading = 'lazy';
    imgsWrap.appendChild(imgBelt);

    if (transforms) {
      const arrow = document.createElement('span');
      arrow.className = 'ing-arrow';
      arrow.textContent = '→';
      imgsWrap.appendChild(arrow);

      const imgStack = document.createElement('img');
      imgStack.src = `./textures/sprites/${item.stack}`;
      imgStack.alt = `${item.key} layer`;
      imgStack.loading = 'lazy';
      imgsWrap.appendChild(imgStack);
    }

    const nameEl = document.createElement('div');
    nameEl.className = 'ing-item-name';
    nameEl.textContent = tIngredient(item.key);

    const tagEl = document.createElement('div');
    tagEl.className = 'ing-item-tag';
    if (activeCat.isHazard) {
      tagEl.textContent = isTr ? '⚠️ YASAK / DOKUNMA' : '⚠️ AVOID';
    } else if (transforms) {
      tagEl.textContent = isTr ? 'Bant → Burger' : 'Belt → Burger';
    } else {
      tagEl.textContent = isTr ? 'Hazır Katman' : 'Ready Layer';
    }

    card.append(imgsWrap, nameEl, tagEl);
    gridEl.appendChild(card);
  });
}

export function isIngredientsGuideOpen() {
  return Boolean(overlayEl && !overlayEl.classList.contains('hidden'));
}

export function closeIngredientsGuide() {
  if (!overlayEl) return;
  overlayEl.classList.add('hidden');
}

export function openIngredientsGuide() {
  if (!overlayEl) return;
  clickSoundFn();
  refreshIngredientsGuideLanguage();
  overlayEl.classList.remove('hidden');
}

export function refreshIngredientsGuideLanguage() {
  const isTr = getLang() === 'tr';
  const btnText = isTr ? '📖 Malzemeler' : '📖 Ingredients';
  if (homeBtnEl) homeBtnEl.textContent = btnText;
  if (pauseBtnEl) pauseBtnEl.textContent = btnText;

  if (badgeEl) badgeEl.textContent = isTr ? 'MUTFAK REHBERİ' : 'KITCHEN GUIDE';
  if (titleEl) titleEl.textContent = isTr ? 'Tüm Malzemeler' : 'All Ingredients';
  if (subEl) {
    subEl.textContent = isTr
      ? 'Banttaki görünüm → Burgerdeki katman'
      : 'Conveyor look → Burger layer';
  }
  renderGrid();
}

export function initIngredientsGuide({ onClickSound, homeAnchorBtn, pauseAnchorBtn } = {}) {
  if (typeof onClickSound === 'function') clickSoundFn = onClickSound;
  injectStyles();

  if (!overlayEl) {
    overlayEl = document.createElement('div');
    overlayEl.id = 'modal-ingredients';
    overlayEl.className = 'hidden';

    const card = document.createElement('div');
    card.className = 'ing-guide-card modal-card';

    const header = document.createElement('div');
    header.className = 'ing-guide-header';

    const titleWrap = document.createElement('div');
    badgeEl = document.createElement('span');
    badgeEl.className = 'ing-guide-badge';
    titleEl = document.createElement('h2');
    titleEl.className = 'ing-guide-title';
    subEl = document.createElement('p');
    subEl.className = 'ing-guide-sub';
    titleWrap.append(badgeEl, titleEl, subEl);

    closeBtnEl = document.createElement('button');
    closeBtnEl.type = 'button';
    closeBtnEl.className = 'ing-guide-close';
    closeBtnEl.textContent = '✕';
    closeBtnEl.onclick = () => {
      clickSoundFn();
      closeIngredientsGuide();
    };

    header.append(titleWrap, closeBtnEl);

    tabsEl = document.createElement('div');
    tabsEl.className = 'ing-guide-tabs';

    gridEl = document.createElement('div');
    gridEl.className = 'ing-guide-grid';

    card.append(header, tabsEl, gridEl);
    overlayEl.appendChild(card);

    overlayEl.addEventListener('click', (e) => {
      if (e.target === overlayEl) {
        clickSoundFn();
        closeIngredientsGuide();
      }
    });

    document.body.appendChild(overlayEl);
  }

  if (homeAnchorBtn && !homeBtnEl) {
    homeBtnEl = document.createElement('button');
    homeBtnEl.type = 'button';
    homeBtnEl.id = 'btn-home-ingredients';
    homeBtnEl.className = homeAnchorBtn.className;
    homeBtnEl.onclick = openIngredientsGuide;
    homeAnchorBtn.insertAdjacentElement('afterend', homeBtnEl);
  }

  if (pauseAnchorBtn && !pauseBtnEl) {
    pauseBtnEl = document.createElement('button');
    pauseBtnEl.type = 'button';
    pauseBtnEl.id = 'btn-pause-ingredients';
    pauseBtnEl.className = pauseAnchorBtn.className;
    pauseBtnEl.onclick = openIngredientsGuide;
    pauseAnchorBtn.insertAdjacentElement('afterend', pauseBtnEl);
  }

  refreshIngredientsGuideLanguage();
}
