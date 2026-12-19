import { getLang } from './i18n.js';

export const CUSTOMER_THEMES = {
  dino: {
    key: 'dino',
    nameTr: 'Dinozor',
    nameEn: 'Dino',
    idleImg: './textures/sprites/dino_idle.png',
    happyImg: './textures/sprites/dino_happy.png',
    angryImg: './textures/sprites/dino_angry.png',
    drinkImg: './textures/sprites/drink_dino.png',
    drinkNameTr: 'Lav İçecek',
    drinkNameEn: 'Lava Slush',
    accent: '#f97316',
    drinkFill: 'linear-gradient(180deg, #fb923c 0%, #dc2626 100%)',
    destroyTitleTr: 'DİNO DÜKKANI YIKTI!',
    destroyTitleEn: 'DINO SMASHED THE SHOP!'
  },
  robot: {
    key: 'robot',
    nameTr: 'Robot',
    nameEn: 'Robot',
    idleImg: './textures/sprites/robot_idle.png',
    happyImg: './textures/sprites/robot_happy.png',
    angryImg: './textures/sprites/robot_angry.png',
    drinkImg: './textures/sprites/drink_robot.png',
    drinkNameTr: 'Siber Shake',
    drinkNameEn: 'Cyber Shake',
    accent: '#22d3ee',
    drinkFill: 'linear-gradient(180deg, #67e8f9 0%, #0284c7 100%)',
    destroyTitleTr: 'ROBOT MUTFAĞI LAZERLEDİ!',
    destroyTitleEn: 'ROBOT VAPORIZED THE KITCHEN!'
  }
};

/**
 * Levels 1-10 = Dino, Levels 11-20 = Robot, alternating every 10 levels for testing.
 */
export function getCustomerThemeForLevel(levelNumber, gameMode = 'campaign') {
  const lvl = Math.max(1, Number(levelNumber) || 1);
  const blockIdx = Math.floor((lvl - 1) / 10);
  if (gameMode === 'endless') {
    return blockIdx % 2 === 0 ? 'dino' : 'robot';
  }
  return blockIdx % 2 === 0 ? 'dino' : 'robot';
}

/**
 * Escalates seats, order counts, drinks, and Level 10/20 Boss inside each 10-level chapter.
 */
export function getLevelCustomerPlan(levelNumber, gameMode = 'campaign') {
  const themeKey = getCustomerThemeForLevel(levelNumber, gameMode);
  if (gameMode === 'endless') {
    return {
      themeKey,
      maxSeats: 2,
      totalOrders: 999,
      basePatience: 46,
      drinkChance: 0.65,
      isBoss: false,
      bossDrinks: 0
    };
  }

  const posInChapter = ((Math.max(1, Number(levelNumber) || 1) - 1) % 10) + 1;

  if (posInChapter === 1) {
    return { themeKey, maxSeats: 1, totalOrders: 1, basePatience: 58, drinkChance: 0, isBoss: false, bossDrinks: 0 };
  }
  if (posInChapter === 2) {
    return { themeKey, maxSeats: 1, totalOrders: 2, basePatience: 54, drinkChance: 1.0, isBoss: false, bossDrinks: 0 };
  }
  if (posInChapter <= 4) {
    return { themeKey, maxSeats: 2, totalOrders: 3, basePatience: 52, drinkChance: 0.65, isBoss: false, bossDrinks: 0 };
  }
  if (posInChapter <= 6) {
    return { themeKey, maxSeats: 2, totalOrders: 4, basePatience: 48, drinkChance: 0.75, isBoss: false, bossDrinks: 0 };
  }
  if (posInChapter <= 9) {
    return { themeKey, maxSeats: 3, totalOrders: 5, basePatience: 46, drinkChance: 0.80, isBoss: false, bossDrinks: 0 };
  }
  // Level 10, 20, 30... -> Giant Chapter Boss!
  return { themeKey, maxSeats: 1, totalOrders: 1, basePatience: 62, drinkChance: 1.0, isBoss: true, bossDrinks: 2 };
}

let counterRootEl = null;
let counterSeatsRowEl = null;
let counterStatusPillEl = null;
let drinkBtnEl = null;
let drinkFillEl = null;
let drinkImgEl = null;
let drinkLabelEl = null;
let destroyOverlayEl = null;
let destroyTimer = null;

let beltSpriteUrlFn = (k) => `./textures/sprites/${k}.png`;
let onSelectSeatFn = () => {};
let onDrinkTapFn = () => {};
let clickSoundFn = () => {};

const seatDomRefs = new Map();

function injectStyles() {
  if (document.getElementById('customer-counter-styles')) return;
  const style = document.createElement('style');
  style.id = 'customer-counter-styles';
  style.textContent = `
    body.live-counter-active #order-card {
      display: none !important;
    }

    #customer-counter-stage {
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 52px);
      left: 50%;
      transform: translateX(-50%);
      width: min(500px, calc(100vw - 12px));
      z-index: 320;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
    }
    #customer-counter-stage.hidden {
      display: none !important;
    }

    .cc-status-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 3px 12px;
      border-radius: 999px;
      background: rgba(20, 14, 10, 0.78);
      border: 1.5px solid rgba(251, 191, 36, 0.45);
      color: #fef3c7;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
    }

    .cc-seats-row {
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 6px;
      padding: 0 2px;
      box-sizing: border-box;
    }

    .cc-seat-card {
      pointer-events: auto;
      position: relative;
      flex: 1 1 0;
      max-width: 185px;
      display: flex;
      flex-direction: column;
      align-items: center;
      background: linear-gradient(180deg, rgba(28, 20, 15, 0.86) 0%, rgba(16, 12, 10, 0.92) 100%);
      border: 2px solid rgba(255, 255, 255, 0.18);
      border-radius: 16px;
      padding: 5px 5px 6px;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.42);
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    .cc-seat-card.boss {
      max-width: 270px;
      border-color: rgba(251, 146, 60, 0.85);
      box-shadow: 0 0 0 2px rgba(249, 115, 22, 0.35), 0 8px 22px rgba(0, 0, 0, 0.55);
    }
    .cc-seat-card.active {
      border-color: #facc15;
      box-shadow: 0 0 0 2.5px rgba(250, 204, 21, 0.45), 0 8px 20px rgba(0, 0, 0, 0.52);
      transform: translateY(-2px);
    }
    .cc-seat-card.danger {
      border-color: #ef4444;
      animation: ccSeatJitter 0.32s ease-in-out infinite;
    }
    .cc-seat-card.happy {
      border-color: #22c55e;
      box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.45);
      transform: scale(1.04);
    }
    .cc-seat-card.penalty-shake {
      animation: ccPenaltyShake 0.28s ease !important;
      border-color: #ef4444 !important;
    }

    .cc-target-pill {
      position: absolute;
      top: -8px;
      left: 50%;
      transform: translateX(-50%);
      padding: 1px 7px;
      border-radius: 999px;
      background: #facc15;
      color: #1c1917;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
    }

    .cc-avatar-wrap {
      width: 68px;
      height: 68px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      margin-top: 1px;
    }
    .cc-seats-row.three-seats .cc-avatar-wrap {
      width: 56px;
      height: 56px;
    }
    .cc-seat-card.boss .cc-avatar-wrap {
      width: 84px;
      height: 84px;
    }
    .cc-avatar-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45));
      animation: ccIdleBob 2.2s ease-in-out infinite;
    }
    .cc-seat-card.happy .cc-avatar-img {
      animation: ccHappyBounce 0.42s ease-in-out infinite alternate;
    }
    .cc-seat-card.danger .cc-avatar-img {
      animation: ccAngryShake 0.18s linear infinite;
    }

    .cc-patience-track {
      width: 100%;
      height: 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
      margin: 3px 0 5px;
    }
    .cc-patience-fill {
      height: 100%;
      width: 100%;
      border-radius: 999px;
      background: #22c55e;
      transition: width 0.12s linear, background-color 0.2s ease;
    }
    .cc-patience-fill.warn {
      background: #f59e0b;
    }
    .cc-patience-fill.danger {
      background: #ef4444;
    }

    .cc-bubble {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 4px 3px;
      border-radius: 11px;
      background: rgba(255, 250, 238, 0.94);
      box-sizing: border-box;
    }

    .cc-icon-slot {
      position: relative;
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: #fffbeb;
      border: 1.5px solid rgba(180, 120, 45, 0.42);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2px;
      box-sizing: border-box;
    }
    .cc-seats-row.three-seats .cc-icon-slot {
      width: 28px;
      height: 28px;
      border-radius: 7px;
    }
    .cc-seat-card.boss .cc-icon-slot {
      width: 38px;
      height: 38px;
    }
    .cc-icon-slot img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      pointer-events: none;
    }
    .cc-icon-slot.done {
      opacity: 0.44;
      border-color: #16a34a;
      background: #dcfce7;
    }
    .cc-icon-slot.done img {
      filter: grayscale(0.45);
    }
    .cc-icon-slot.drink-slot {
      border-color: #0284c7;
      background: #e0f2fe;
    }
    .cc-icon-slot.ready-bun {
      border-color: #16a34a;
      background: #fef08a;
      box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.45);
      animation: ccPulse 0.65s ease-in-out infinite alternate;
    }

    .cc-icon-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      min-width: 15px;
      height: 15px;
      padding: 0 3px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 900;
      line-height: 15px;
      text-align: center;
      color: #fff;
      background: #d97706;
      border: 1.5px solid #fffbeb;
    }
    .cc-icon-badge.done {
      background: #16a34a;
    }
    .cc-icon-badge.drink {
      background: #0284c7;
    }

    /* Bottom-Left Drink Dispenser Station */
    #drink-station-btn {
      position: fixed;
      left: 12px;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 26px);
      z-index: 330;
      width: 78px;
      height: 98px;
      border-radius: 18px;
      border: 2.5px solid rgba(251, 191, 36, 0.65);
      background: rgba(20, 14, 10, 0.88);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.50);
      padding: 6px 5px 5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      overflow: hidden;
      cursor: pointer;
      color: #fffbeb;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      -webkit-tap-highlight-color: transparent;
      transition: transform 0.14s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    #drink-station-btn.hidden {
      display: none !important;
    }
    #drink-station-btn:active {
      transform: scale(0.94);
    }
    #drink-station-btn.pouring {
      border-color: #38bdf8;
    }
    #drink-station-btn.ready {
      border-color: #22c55e;
      box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.45), 0 8px 24px rgba(34, 197, 94, 0.35);
      animation: ccPulse 0.65s ease-in-out infinite alternate;
    }
    .drink-fill-bg {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 0%;
      opacity: 0.45;
      pointer-events: none;
      transition: height 0.08s linear;
    }
    .drink-station-img {
      position: relative;
      z-index: 2;
      width: 56px;
      height: 56px;
      object-fit: contain;
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5));
      pointer-events: none;
    }
    .drink-station-label {
      position: relative;
      z-index: 2;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      background: rgba(0, 0, 0, 0.55);
      padding: 2px 6px;
      border-radius: 999px;
      white-space: nowrap;
      pointer-events: none;
    }

    /* Flying Drink Animation */
    .cc-flying-drink {
      position: fixed;
      z-index: 360;
      width: 58px;
      height: 58px;
      object-fit: contain;
      pointer-events: none;
      transition: transform 0.34s cubic-bezier(0.22, 0.9, 0.35, 1), opacity 0.34s ease;
      filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.45));
    }

    /* Full-Screen Destruction Fail Overlay */
    #destruction-overlay {
      position: fixed;
      inset: 0;
      z-index: 980;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      pointer-events: none;
      background: radial-gradient(circle at center, rgba(220, 38, 38, 0.32) 0%, rgba(15, 5, 5, 0.88) 85%);
      animation: ccDestroyBgShake 0.42s ease-in-out infinite;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
    }
    #destruction-overlay.hidden {
      display: none !important;
    }
    .dest-monster-img {
      width: min(310px, 76vw);
      height: min(310px, 76vw);
      object-fit: contain;
      z-index: 3;
      filter: drop-shadow(0 16px 32px rgba(0, 0, 0, 0.75));
      animation: ccMonsterLunge 0.38s cubic-bezier(0.2, 1.35, 0.4, 1) forwards;
    }
    .dest-banner {
      position: relative;
      z-index: 5;
      margin-top: 8px;
      padding: 10px 20px;
      border-radius: 16px;
      background: linear-gradient(135deg, #dc2626, #991b1b);
      border: 2.5px solid #fde047;
      color: #fffbeb;
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 0.04em;
      text-align: center;
      text-transform: uppercase;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65);
    }
    .dest-reason {
      position: relative;
      z-index: 5;
      margin-top: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.72);
      color: #fecaca;
      font-size: 13px;
      font-weight: 800;
    }
    /* Dino Claw Slash VFX */
    .dest-claw {
      position: absolute;
      z-index: 4;
      width: 145vw;
      height: 16px;
      background: linear-gradient(90deg, transparent 0%, #fb923c 25%, #fef08a 50%, #ef4444 75%, transparent 100%);
      box-shadow: 0 0 22px #f97316, 0 0 42px #dc2626;
      border-radius: 999px;
      opacity: 0;
      transform: rotate(-32deg) scaleX(0);
      animation: ccClawRip 0.32s ease-out forwards;
    }
    .dest-claw.c1 { top: 34%; animation-delay: 0.04s; }
    .dest-claw.c2 { top: 48%; animation-delay: 0.14s; }
    .dest-claw.c3 { top: 62%; animation-delay: 0.24s; }

    /* Robot Laser Scorch VFX */
    .dest-laser {
      position: absolute;
      z-index: 4;
      width: 150vw;
      height: 20px;
      background: linear-gradient(180deg, #ef4444 0%, #ffffff 50%, #ef4444 100%);
      box-shadow: 0 0 26px #ef4444, 0 0 56px #dc2626;
      opacity: 0;
      animation: ccLaserSweep 0.45s ease-in-out forwards;
    }
    .dest-laser.l1 { top: 36%; transform: rotate(-12deg); animation-delay: 0.05s; }
    .dest-laser.l2 { top: 58%; transform: rotate(10deg); animation-delay: 0.18s; }

    @keyframes ccIdleBob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-3px); }
    }
    @keyframes ccHappyBounce {
      from { transform: translateY(0) scale(1.0); }
      to { transform: translateY(-6px) scale(1.08); }
    }
    @keyframes ccAngryShake {
      0% { transform: translate(-2px, 0) rotate(-2deg); }
      50% { transform: translate(2px, -1px) rotate(2deg); }
      100% { transform: translate(-2px, 0) rotate(-2deg); }
    }
    @keyframes ccSeatJitter {
      0%, 100% { transform: translateX(0); }
      50% { transform: translateX(2px); }
    }
    @keyframes ccPenaltyShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-6px); }
      65% { transform: translateX(6px); }
    }
    @keyframes ccPulse {
      from { transform: scale(1.0); }
      to { transform: scale(1.07); }
    }
    @keyframes ccMonsterLunge {
      0% { transform: scale(0.35) translateY(45px); opacity: 0.2; }
      70% { transform: scale(1.16) translateY(-10px); opacity: 1; }
      100% { transform: scale(1.05) translateY(0); opacity: 1; }
    }
    @keyframes ccDestroyBgShake {
      0%, 100% { transform: translate(0, 0); }
      25% { transform: translate(-5px, 4px); }
      50% { transform: translate(5px, -4px); }
      75% { transform: translate(-4px, -3px); }
    }
    @keyframes ccClawRip {
      0% { opacity: 0; transform: rotate(-32deg) scaleX(0.1); }
      45% { opacity: 1; transform: rotate(-32deg) scaleX(1.05); }
      100% { opacity: 0.85; transform: rotate(-32deg) scaleX(1.0); }
    }
    @keyframes ccLaserSweep {
      0% { opacity: 0; transform: scaleY(0.1) rotate(-10deg); }
      35% { opacity: 1; transform: scaleY(1.35) rotate(-10deg); }
      100% { opacity: 0.82; transform: scaleY(0.75) rotate(-10deg); }
    }
  `;
  document.head.appendChild(style);
}

export function initCustomerCounter({ getBeltSpriteUrl, onSelectSeat, onDrinkTap, onClickSound } = {}) {
  if (typeof getBeltSpriteUrl === 'function') beltSpriteUrlFn = getBeltSpriteUrl;
  if (typeof onSelectSeat === 'function') onSelectSeatFn = onSelectSeat;
  if (typeof onDrinkTap === 'function') onDrinkTapFn = onDrinkTap;
  if (typeof onClickSound === 'function') clickSoundFn = onClickSound;

  injectStyles();

  if (!counterRootEl) {
    counterRootEl = document.createElement('div');
    counterRootEl.id = 'customer-counter-stage';
    counterRootEl.className = 'hidden';

    counterStatusPillEl = document.createElement('div');
    counterStatusPillEl.className = 'cc-status-bar';

    counterSeatsRowEl = document.createElement('div');
    counterSeatsRowEl.className = 'cc-seats-row';

    counterRootEl.append(counterStatusPillEl, counterSeatsRowEl);
    document.body.appendChild(counterRootEl);
  }

  if (!drinkBtnEl) {
    drinkBtnEl = document.createElement('button');
    drinkBtnEl.type = 'button';
    drinkBtnEl.id = 'drink-station-btn';
    drinkBtnEl.className = 'hidden';

    drinkFillEl = document.createElement('div');
    drinkFillEl.className = 'drink-fill-bg';

    drinkImgEl = document.createElement('img');
    drinkImgEl.className = 'drink-station-img';
    drinkImgEl.draggable = false;

    drinkLabelEl = document.createElement('span');
    drinkLabelEl.className = 'drink-station-label';

    drinkBtnEl.append(drinkFillEl, drinkImgEl, drinkLabelEl);
    drinkBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      clickSoundFn();
      onDrinkTapFn();
    });
    document.body.appendChild(drinkBtnEl);
  }

  if (!destroyOverlayEl) {
    destroyOverlayEl = document.createElement('div');
    destroyOverlayEl.id = 'destruction-overlay';
    destroyOverlayEl.className = 'hidden';
    document.body.appendChild(destroyOverlayEl);
  }
}

export function showCustomerCounter(visible) {
  document.body.classList.toggle('live-counter-active', Boolean(visible));
  if (counterRootEl) counterRootEl.classList.toggle('hidden', !visible);
  if (!visible && drinkBtnEl) drinkBtnEl.classList.add('hidden');
}

function makeIconSlot(imgSrc, { done = false, current = 0, target = 1, isReadyBun = false, isDrink = false } = {}) {
  const slot = document.createElement('div');
  slot.className = 'cc-icon-slot';
  if (done) slot.classList.add('done');
  if (isReadyBun) slot.classList.add('ready-bun');
  if (isDrink) slot.classList.add('drink-slot');

  const img = document.createElement('img');
  img.src = imgSrc;
  img.draggable = false;
  slot.appendChild(img);

  if (done) {
    const b = document.createElement('span');
    b.className = 'cc-icon-badge done';
    b.textContent = '✓';
    slot.appendChild(b);
  } else if (target > 1) {
    const b = document.createElement('span');
    b.className = `cc-icon-badge${isDrink ? ' drink' : ''}`;
    b.textContent = current > 0 ? `${current}/${target}` : `×${target}`;
    slot.appendChild(b);
  }
  return slot;
}

export function renderCustomerCounter({
  seats = [],
  activeSeatId = null,
  themeKey = 'dino',
  isBoss = false,
  completedCount = 0,
  totalOrders = 1,
  gameMode = 'campaign',
  getOrderProgressFn,
  currentBurgerLayers = []
}) {
  if (!counterSeatsRowEl || !counterStatusPillEl) return;
  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  const isTr = getLang() === 'tr';

  if (isBoss) {
    counterStatusPillEl.textContent = isTr
      ? `👑 BOSS ${theme.nameTr.toUpperCase()} GELDİ!`
      : `👑 BOSS ${theme.nameEn.toUpperCase()} ARRIVED!`;
  } else if (gameMode === 'endless') {
    counterStatusPillEl.textContent = `♾️ ${theme.nameEn.toUpperCase()} • 🍔 ${completedCount}`;
  } else {
    counterStatusPillEl.textContent = isTr
      ? `🍽️ ${theme.nameTr} • ${completedCount}/${totalOrders} SİPARİŞ`
      : `🍽️ ${theme.nameEn} • ${completedCount}/${totalOrders} ORDERS`;
  }

  counterSeatsRowEl.className = `cc-seats-row${seats.length >= 3 ? ' three-seats' : ''}`;
  counterSeatsRowEl.innerHTML = '';
  seatDomRefs.clear();

  seats.forEach((seat) => {
    const isActive = seat.id === activeSeatId;
    const ratio = seat.maxPatience > 0 ? Math.max(0, Math.min(1, seat.patience / seat.maxPatience)) : 1;
    const isDanger = seat.mood === 'angry' || (seat.mood !== 'happy' && ratio <= 0.30);

    const card = document.createElement('div');
    card.className = 'cc-seat-card';
    if (isBoss) card.classList.add('boss');
    if (isActive && seat.mood !== 'happy') card.classList.add('active');
    if (seat.mood === 'happy') card.classList.add('happy');
    else if (isDanger) card.classList.add('danger');

    if (isActive && seats.length > 1 && seat.mood !== 'happy') {
      const pill = document.createElement('span');
      pill.className = 'cc-target-pill';
      pill.textContent = isTr ? 'AKTİF' : 'SERVING';
      card.appendChild(pill);
    }

    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'cc-avatar-wrap';
    const avatarImg = document.createElement('img');
    avatarImg.className = 'cc-avatar-img';
    avatarImg.draggable = false;
    avatarImg.src = seat.mood === 'happy'
      ? theme.happyImg
      : isDanger
        ? theme.angryImg
        : theme.idleImg;
    avatarWrap.appendChild(avatarImg);

    const track = document.createElement('div');
    track.className = 'cc-patience-track';
    const fill = document.createElement('div');
    fill.className = `cc-patience-fill${ratio <= 0.30 ? ' danger' : ratio <= 0.55 ? ' warn' : ''}`;
    fill.style.width = `${Math.round(ratio * 100)}%`;
    track.appendChild(fill);

    const bubble = document.createElement('div');
    bubble.className = 'cc-bubble';

    if (seat.mood === 'happy') {
      bubble.appendChild(makeIconSlot(beltSpriteUrlFn('topBun'), { done: true }));
    } else {
      const layersForSeat = isActive ? currentBurgerLayers : ['bottomBun'];
      const prog = getOrderProgressFn(seat.order, layersForSeat);

      if (seat.burgerDone) {
        bubble.appendChild(makeIconSlot(beltSpriteUrlFn('topBun'), { done: true }));
      } else {
        prog.requirements.forEach((req) => {
          bubble.appendChild(
            makeIconSlot(beltSpriteUrlFn(req.key), {
              done: req.done,
              current: req.current,
              target: req.target
            })
          );
        });
        if (prog.allRequirementsMet) {
          bubble.appendChild(makeIconSlot(beltSpriteUrlFn('topBun'), { isReadyBun: true }));
        }
      }

      if (seat.drinksNeeded > 0) {
        const drinksDone = seat.drinksServed >= seat.drinksNeeded;
        bubble.appendChild(
          makeIconSlot(theme.drinkImg, {
            done: drinksDone,
            current: seat.drinksServed,
            target: seat.drinksNeeded,
            isDrink: true
          })
        );
      }
    }

    card.append(avatarWrap, track, bubble);
    card.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      clickSoundFn();
      onSelectSeatFn(seat.id);
    });

    counterSeatsRowEl.appendChild(card);
    seatDomRefs.set(seat.id, { card, avatarImg, fill, lastState: seat.mood === 'happy' ? 'happy' : isDanger ? 'angry' : 'idle' });
  });
}

/**
 * Ultra-light per-frame bar & mood update (never rebuilds DOM, keeps phone cool at 60 FPS).
 */
export function updateCustomerPatienceUI(seats = [], themeKey = 'dino') {
  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  for (let i = 0; i < seats.length; i++) {
    const seat = seats[i];
    const ref = seatDomRefs.get(seat.id);
    if (!ref) continue;

    const ratio = seat.maxPatience > 0 ? Math.max(0, Math.min(1, seat.patience / seat.maxPatience)) : 1;
    ref.fill.style.width = `${(ratio * 100).toFixed(1)}%`;

    const barCls = ratio <= 0.30 ? 'cc-patience-fill danger' : ratio <= 0.55 ? 'cc-patience-fill warn' : 'cc-patience-fill';
    if (ref.fill.className !== barCls) ref.fill.className = barCls;

    const nextMood = seat.mood === 'happy' ? 'happy' : (ratio <= 0.30 ? 'angry' : 'idle');
    if (ref.lastState !== nextMood) {
      ref.lastState = nextMood;
      ref.avatarImg.src = nextMood === 'happy'
        ? theme.happyImg
        : nextMood === 'angry'
          ? theme.angryImg
          : theme.idleImg;
      ref.card.classList.toggle('danger', nextMood === 'angry');
    }
  }
}

export function flashSeatPenalty(seatId) {
  const ref = seatDomRefs.get(seatId);
  if (!ref) return;
  ref.card.classList.remove('penalty-shake');
  void ref.card.offsetWidth;
  ref.card.classList.add('penalty-shake');
  setTimeout(() => ref.card.classList.remove('penalty-shake'), 300);
}

export function renderDrinkStation({ themeKey = 'dino', state = 'idle', fillProgress = 0, visible = false }) {
  if (!drinkBtnEl) return;
  drinkBtnEl.classList.toggle('hidden', !visible);
  if (!visible) return;

  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  const isTr = getLang() === 'tr';

  if (drinkImgEl.dataset.src !== theme.drinkImg) {
    drinkImgEl.src = theme.drinkImg;
    drinkImgEl.dataset.src = theme.drinkImg;
  }
  drinkFillEl.style.background = theme.drinkFill;
  drinkFillEl.style.height = `${Math.round(Math.max(0, Math.min(1, fillProgress)) * 100)}%`;

  drinkBtnEl.classList.toggle('pouring', state === 'pouring');
  drinkBtnEl.classList.toggle('ready', state === 'ready');

  if (state === 'ready') {
    drinkLabelEl.textContent = isTr ? 'SERVİS ET!' : 'SERVE!';
  } else if (state === 'pouring') {
    drinkLabelEl.textContent = `${Math.round(fillProgress * 100)}%`;
  } else {
    drinkLabelEl.textContent = isTr ? 'DOLDUR' : 'POUR';
  }
}

export function spawnDrinkFlyAnimation(themeKey, targetSeatId) {
  if (!drinkBtnEl) return;
  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  const startRect = drinkBtnEl.getBoundingClientRect();
  const seatRef = seatDomRefs.get(targetSeatId);
  const endRect = seatRef
    ? seatRef.card.getBoundingClientRect()
    : { left: window.innerWidth * 0.5 - 24, top: 90, width: 48, height: 48 };

  const flyer = document.createElement('img');
  flyer.src = theme.drinkImg;
  flyer.className = 'cc-flying-drink';
  flyer.style.left = `${startRect.left + startRect.width * 0.5 - 29}px`;
  flyer.style.top = `${startRect.top + 10}px`;
  document.body.appendChild(flyer);

  const dx = (endRect.left + endRect.width * 0.5) - (startRect.left + startRect.width * 0.5);
  const dy = (endRect.top + endRect.height * 0.45) - (startRect.top + 10);

  requestAnimationFrame(() => {
    flyer.style.transform = `translate(${dx}px, ${dy}px) scale(0.72) rotate(14deg)`;
    flyer.style.opacity = '0.25';
  });

  setTimeout(() => flyer.remove(), 360);
}

export function hideDestructionOverlay() {
  if (destroyTimer) {
    clearTimeout(destroyTimer);
    destroyTimer = null;
  }
  if (destroyOverlayEl) {
    destroyOverlayEl.classList.add('hidden');
    destroyOverlayEl.innerHTML = '';
  }
}

export function playDestructionSequence(themeKey, reasonText, onComplete) {
  hideDestructionOverlay();
  if (!destroyOverlayEl) {
    if (typeof onComplete === 'function') onComplete();
    return;
  }

  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  const isTr = getLang() === 'tr';

  const vfxHtml = themeKey === 'robot'
    ? `<div class="dest-laser l1"></div><div class="dest-laser l2"></div>`
    : `<div class="dest-claw c1"></div><div class="dest-claw c2"></div><div class="dest-claw c3"></div>`;

  destroyOverlayEl.innerHTML = `
    ${vfxHtml}
    <img class="dest-monster-img" src="${theme.angryImg}" alt="" />
    <div class="dest-banner">${isTr ? theme.destroyTitleTr : theme.destroyTitleEn}</div>
    <div class="dest-reason">${reasonText || ''}</div>
  `;
  destroyOverlayEl.classList.remove('hidden');

  destroyTimer = setTimeout(() => {
    hideDestructionOverlay();
    if (typeof onComplete === 'function') onComplete();
  }, 1250);
}
