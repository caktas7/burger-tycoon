import { getLang } from './i18n.js';

export const CUSTOMER_THEMES = {
  dino: {
    key: 'dino',
    nameTr: 'Dinozor',
    nameEn: 'Dino',
    roomCandidates: [
      './textures/sprites/room_dino.jpg',
      './textures/sprites/room_dino.jpeg',
      './textures/sprites/room_dino.png',
      './textures/sprites/room_dino.jpg.jpeg',
      './textures/sprites/room_dino.JPG',
      './textures/room_dino.jpg',
      './textures/room_dino.jpeg'
    ],
    idleImg: './textures/sprites/dino_idle.png',
    happyImg: './textures/sprites/dino_happy.png',
    angryImg: './textures/sprites/dino_angry.png',
    drinkImg: './textures/sprites/drink_dino.png',
    drinkNameTr: 'Lav İçecek',
    drinkNameEn: 'Lava Slush',
    accent: '#f97316',
    drinkFill: 'linear-gradient(180deg, #fb923c 0%, #dc2626 100%)',
    destroyTitleTr: 'DİNO RESTORANI YIKTI!',
    destroyTitleEn: 'DINO SMASHED THE DINER!'
  },
  robot: {
    key: 'robot',
    nameTr: 'Robot',
    nameEn: 'Robot',
    roomCandidates: [
      './textures/sprites/room_robot.jpg',
      './textures/sprites/room_robot.jpeg',
      './textures/sprites/room_robot.png',
      './textures/sprites/room_robot.jpg.jpeg',
      './textures/sprites/room_robot.JPG',
      './textures/room_robot.jpg',
      './textures/room_robot.jpeg'
    ],
    idleImg: './textures/sprites/robot_idle.png',
    happyImg: './textures/sprites/robot_happy.png',
    angryImg: './textures/sprites/robot_angry.png',
    drinkImg: './textures/sprites/drink_robot.png',
    drinkNameTr: 'Siber Shake',
    drinkNameEn: 'Cyber Shake',
    accent: '#22d3ee',
    drinkFill: 'linear-gradient(180deg, #67e8f9 0%, #0284c7 100%)',
    destroyTitleTr: 'ROBOT RESTORANI LAZERLEDİ!',
    destroyTitleEn: 'ROBOT VAPORIZED THE DINER!'
  }
};

export function getCustomerThemeForLevel(levelNumber, gameMode = 'campaign') {
  const lvl = Math.max(1, Number(levelNumber) || 1);
  const blockIdx = Math.floor((lvl - 1) / 10);
  if (gameMode === 'endless') {
    return blockIdx % 2 === 0 ? 'dino' : 'robot';
  }
  return blockIdx % 2 === 0 ? 'dino' : 'robot';
}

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
  return { themeKey, maxSeats: 1, totalOrders: 1, basePatience: 62, drinkChance: 1.0, isBoss: true, bossDrinks: 2 };
}

let stageRootEl = null;
let roomBgImgEl = null;
let roomDiagEl = null;
let seatsRowEl = null;
let counterLedgeEl = null;
let counterBarsRowEl = null;
let statusTagEl = null;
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
    body.live-counter-active #hud {
      z-index: 280 !important;
      pointer-events: none;
    }
    body.live-counter-active #hud button {
      pointer-events: auto;
    }
    body.live-counter-active #customer-bubble {
      top: calc(clamp(236px, 37vh, 336px) + 10px) !important;
      bottom: auto !important;
      z-index: 290 !important;
    }

    /* Real Full-Width Restaurant Dining Room Window */
    #customer-counter-stage {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      width: 100vw;
      height: clamp(236px, 37vh, 336px);
      z-index: 240;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      background: linear-gradient(180deg, #4b2615 0%, #2b160c 100%);
      font-family: system-ui, -apple-system, Roboto, sans-serif;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.58);
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    #customer-counter-stage.robot-bg {
      background: linear-gradient(180deg, #0f293a 0%, #0b1320 100%);
    }
    #customer-counter-stage.hidden {
      display: none !important;
    }

    .cc-room-bg {
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      max-width: none !important;
      display: block !important;
      opacity: 1 !important;
      object-fit: cover !important;
      object-position: center 42% !important;
      z-index: 1 !important;
      pointer-events: none !important;
    }
    .cc-room-vignette {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 2;
      pointer-events: none;
      background:
        linear-gradient(180deg, rgba(14, 9, 6, 0.42) 0%, rgba(14, 9, 6, 0.06) 30%, rgba(14, 9, 6, 0.02) 74%, rgba(14, 9, 6, 0.30) 100%);
    }
    .cc-room-diag {
      position: absolute;
      bottom: 34px;
      left: 8px;
      z-index: 20;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(185, 28, 28, 0.92);
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      pointer-events: none;
    }
    .cc-room-diag.hidden {
      display: none !important;
    }

    /* Customers Sitting Inside the Room Behind the Counter */
    .cc-seats-row {
      position: relative;
      z-index: 3;
      width: 100%;
      flex: 1;
      display: flex;
      align-items: flex-end;
      justify-content: space-evenly;
      padding: calc(env(safe-area-inset-top, 0px) + 46px) 6px 0;
      box-sizing: border-box;
      gap: 4px;
    }

    .cc-diner-slot {
      position: relative;
      flex: 1 1 0;
      max-width: 240px;
      height: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      cursor: pointer;
    }
    .cc-diner-slot.boss {
      max-width: 340px;
    }

    .cc-char-col {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      flex-shrink: 0;
    }

    .cc-avatar-img {
      width: 122px;
      height: 122px;
      object-fit: contain;
      object-position: bottom center;
      margin-bottom: -14px;
      filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.55));
      transition: transform 0.16s ease, filter 0.16s ease;
      animation: ccIdleBob 2.4s ease-in-out infinite;
      pointer-events: none;
    }
    .cc-seats-row.two-seats .cc-avatar-img {
      width: 102px;
      height: 102px;
      margin-bottom: -12px;
    }
    .cc-seats-row.three-seats .cc-avatar-img {
      width: 82px;
      height: 82px;
      margin-bottom: -10px;
    }
    .cc-diner-slot.boss .cc-avatar-img {
      width: 148px;
      height: 148px;
      margin-bottom: -16px;
    }

    .cc-diner-slot.active .cc-avatar-img {
      filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.65)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.6));
    }
    .cc-diner-slot.happy .cc-avatar-img {
      animation: ccHappyBounce 0.38s ease-in-out infinite alternate;
      filter: drop-shadow(0 0 14px rgba(74, 222, 128, 0.7)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.5));
    }
    .cc-diner-slot.angry .cc-avatar-img {
      animation: ccAngryRage 0.16s linear infinite;
      filter: drop-shadow(0 0 16px rgba(239, 68, 68, 0.9)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.65));
    }
    .cc-diner-slot.penalty-slam .cc-avatar-img {
      animation: ccAngrySlam 0.34s ease-out;
    }

    .cc-anger-mark {
      position: absolute;
      top: 4px;
      right: 6px;
      z-index: 6;
      font-size: 24px;
      line-height: 1;
      opacity: 0;
      transform: scale(0.5);
      transition: opacity 0.14s ease, transform 0.14s ease;
      pointer-events: none;
      filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.6));
    }
    .cc-diner-slot.angry .cc-anger-mark {
      opacity: 1;
      transform: scale(1.1);
      animation: ccPulse 0.35s ease-in-out infinite alternate;
    }

    .cc-serving-arrow {
      position: absolute;
      top: -4px;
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
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
      z-index: 6;
      white-space: nowrap;
      pointer-events: none;
    }

    /* Comic Speech Bubble Floating Beside the Customer */
    .cc-speech-bubble {
      position: relative;
      align-self: center;
      margin-bottom: 22px;
      margin-left: -10px;
      max-width: 158px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 6px 7px;
      border-radius: 14px;
      background: rgba(255, 252, 242, 0.96);
      border: 2.5px solid #92400e;
      box-shadow: 0 5px 14px rgba(0, 0, 0, 0.38);
      z-index: 5;
      box-sizing: border-box;
    }
    .cc-speech-bubble::before {
      content: '';
      position: absolute;
      left: -8px;
      bottom: 14px;
      width: 0;
      height: 0;
      border-top: 6px solid transparent;
      border-bottom: 6px solid transparent;
      border-right: 9px solid #92400e;
    }
    .cc-speech-bubble::after {
      content: '';
      position: absolute;
      left: -5px;
      bottom: 15px;
      width: 0;
      height: 0;
      border-top: 5px solid transparent;
      border-bottom: 5px solid transparent;
      border-right: 7px solid #fffcf2;
    }

    .cc-seats-row.two-seats .cc-diner-slot,
    .cc-seats-row.three-seats .cc-diner-slot {
      flex-direction: column-reverse;
      align-items: center;
      justify-content: flex-start;
    }
    .cc-seats-row.two-seats .cc-speech-bubble,
    .cc-seats-row.three-seats .cc-speech-bubble {
      margin: 0 0 4px 0;
      max-width: 96%;
      padding: 4px 5px;
    }
    .cc-seats-row.two-seats .cc-speech-bubble::before,
    .cc-seats-row.three-seats .cc-speech-bubble::before {
      left: 50%;
      bottom: -8px;
      transform: translateX(-50%);
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 8px solid #92400e;
      border-bottom: none;
    }
    .cc-seats-row.two-seats .cc-speech-bubble::after,
    .cc-seats-row.three-seats .cc-speech-bubble::after {
      left: 50%;
      bottom: -5px;
      transform: translateX(-50%);
      border-left: 5px solid transparent;
      border-right: 5px solid transparent;
      border-top: 6px solid #fffcf2;
      border-bottom: none;
    }

    .cc-diner-slot.active .cc-speech-bubble {
      border-color: #facc15;
      box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.55), 0 6px 16px rgba(0, 0, 0, 0.42);
    }
    .cc-diner-slot.angry .cc-speech-bubble {
      border-color: #dc2626;
      background: #fef2f2;
    }
    .cc-diner-slot.happy .cc-speech-bubble {
      border-color: #16a34a;
      background: #f0fdf4;
    }

    .cc-icon-slot {
      position: relative;
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: #fffbeb;
      border: 1.5px solid rgba(180, 120, 45, 0.40);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2px;
      box-sizing: border-box;
    }
    .cc-seats-row.two-seats .cc-icon-slot {
      width: 31px;
      height: 31px;
    }
    .cc-seats-row.three-seats .cc-icon-slot {
      width: 26px;
      height: 26px;
      border-radius: 7px;
    }
    .cc-diner-slot.boss .cc-icon-slot {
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
      opacity: 0.42;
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
    .cc-icon-badge.done { background: #16a34a; }
    .cc-icon-badge.drink { background: #0284c7; }

    /* Physical Service Counter Ledge Separating Dining Room from Conveyor */
    .cc-counter-ledge {
      position: relative;
      z-index: 8;
      width: 100%;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 10px;
      box-sizing: border-box;
      background: linear-gradient(180deg, #b87333 0%, #8b4513 42%, #5c2d0c 100%);
      border-top: 3px solid #f5c07a;
      border-bottom: 3px solid #2b1405;
      box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.45);
    }
    .cc-counter-ledge.robot-theme {
      background: linear-gradient(180deg, #475569 0%, #1e293b 45%, #0f172a 100%);
      border-top: 3px solid #38bdf8;
      border-bottom: 3px solid #020617;
      box-shadow: 0 -4px 14px rgba(56, 189, 248, 0.35);
    }

    .cc-counter-bars {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: space-evenly;
      gap: 10px;
    }
    .cc-patience-wrap {
      flex: 1;
      max-width: 150px;
      height: 11px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.58);
      border: 1.5px solid rgba(255, 255, 255, 0.25);
      overflow: hidden;
      padding: 1px;
      box-sizing: border-box;
    }
    .cc-patience-wrap.active {
      border-color: #facc15;
    }
    .cc-patience-fill {
      height: 100%;
      width: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #22c55e, #4ade80);
      transition: width 0.12s linear;
    }
    .cc-patience-fill.warn {
      background: linear-gradient(90deg, #d97706, #fbbf24);
    }
    .cc-patience-fill.danger {
      background: linear-gradient(90deg, #b91c1c, #ef4444);
    }

    .cc-status-tag {
      flex-shrink: 0;
      margin-left: 8px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.55);
      border: 1px solid rgba(253, 224, 71, 0.45);
      color: #fef3c7;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      white-space: nowrap;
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
      background: radial-gradient(circle at center, rgba(220, 38, 38, 0.36) 0%, rgba(15, 5, 5, 0.90) 85%);
      animation: ccDestroyBgShake 0.42s ease-in-out infinite;
      font-family: system-ui, -apple-system, Roboto, sans-serif;
    }
    #destruction-overlay.hidden {
      display: none !important;
    }
    .dest-monster-img {
      width: min(320px, 78vw);
      height: min(320px, 78vw);
      object-fit: contain;
      z-index: 3;
      filter: drop-shadow(0 16px 32px rgba(0, 0, 0, 0.78));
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
      50% { transform: translateY(-4px); }
    }
    @keyframes ccHappyBounce {
      from { transform: translateY(0) scale(1.0); }
      to { transform: translateY(-8px) scale(1.08); }
    }
    @keyframes ccAngryRage {
      0% { transform: translate(-3px, 0) rotate(-3deg) scale(1.06); }
      50% { transform: translate(3px, -2px) rotate(3deg) scale(1.09); }
      100% { transform: translate(-3px, 0) rotate(-3deg) scale(1.06); }
    }
    @keyframes ccAngrySlam {
      0% { transform: scale(1.0); }
      35% { transform: scale(1.22) translateY(-10px); }
      70% { transform: scale(0.95) translateY(5px); }
      100% { transform: scale(1.06) translateY(0); }
    }
    @keyframes ccPulse {
      from { transform: scale(1.0); }
      to { transform: scale(1.08); }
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

  if (!stageRootEl) {
    stageRootEl = document.createElement('div');
    stageRootEl.id = 'customer-counter-stage';
    stageRootEl.className = 'hidden';

    roomBgImgEl = document.createElement('img');
    roomBgImgEl.className = 'cc-room-bg';
    roomBgImgEl.draggable = false;
    roomBgImgEl.alt = '';

    const vignette = document.createElement('div');
    vignette.className = 'cc-room-vignette';

    roomDiagEl = document.createElement('div');
    roomDiagEl.className = 'cc-room-diag hidden';

    seatsRowEl = document.createElement('div');
    seatsRowEl.className = 'cc-seats-row';

    counterLedgeEl = document.createElement('div');
    counterLedgeEl.className = 'cc-counter-ledge';

    counterBarsRowEl = document.createElement('div');
    counterBarsRowEl.className = 'cc-counter-bars';

    statusTagEl = document.createElement('div');
    statusTagEl.className = 'cc-status-tag';

    counterLedgeEl.append(counterBarsRowEl, statusTagEl);
    stageRootEl.append(roomBgImgEl, vignette, roomDiagEl, seatsRowEl, counterLedgeEl);
    document.body.appendChild(stageRootEl);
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
  if (stageRootEl) stageRootEl.classList.toggle('hidden', !visible);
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

function setRoomBackground(theme) {
  if (!roomBgImgEl || !stageRootEl) return;
  stageRootEl.classList.toggle('robot-bg', theme.key === 'robot');

  if (roomBgImgEl.dataset.themeKey === theme.key && roomBgImgEl.dataset.loaded === '1') return;

  const candidates = theme.roomCandidates || [`./textures/sprites/room_${theme.key}.jpg`];
  let idx = 0;

  roomBgImgEl.dataset.themeKey = theme.key;
  roomBgImgEl.dataset.loaded = '0';
  if (roomDiagEl) roomDiagEl.classList.add('hidden');

  roomBgImgEl.onload = () => {
    roomBgImgEl.dataset.loaded = '1';
    if (roomDiagEl) roomDiagEl.classList.add('hidden');
  };

  roomBgImgEl.onerror = () => {
    idx += 1;
    if (idx < candidates.length) {
      roomBgImgEl.src = candidates[idx];
    } else if (roomDiagEl) {
      roomDiagEl.textContent = `ROOM IMG FAIL: room_${theme.key}.jpg`;
      roomDiagEl.classList.remove('hidden');
    }
  };

  roomBgImgEl.src = candidates[0];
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
  if (!seatsRowEl || !counterBarsRowEl || !statusTagEl) return;
  const theme = CUSTOMER_THEMES[themeKey] || CUSTOMER_THEMES.dino;
  const isTr = getLang() === 'tr';

  setRoomBackground(theme);
  counterLedgeEl.classList.toggle('robot-theme', themeKey === 'robot');

  if (isBoss) {
    statusTagEl.textContent = '👑 BOSS';
  } else if (gameMode === 'endless') {
    statusTagEl.textContent = `♾️ ${completedCount}`;
  } else {
    statusTagEl.textContent = `🍔 ${completedCount}/${totalOrders}`;
  }

  seatsRowEl.className = `cc-seats-row${seats.length >= 3 ? ' three-seats' : seats.length === 2 ? ' two-seats' : ''}`;
  seatsRowEl.innerHTML = '';
  counterBarsRowEl.innerHTML = '';
  seatDomRefs.clear();

  seats.forEach((seat) => {
    const isActive = seat.id === activeSeatId;
    const ratio = seat.maxPatience > 0 ? Math.max(0, Math.min(1, seat.patience / seat.maxPatience)) : 1;
    const isAngry = seat.mood !== 'happy' && ((seat.angryTimer || 0) > 0 || ratio <= 0.30);

    const slot = document.createElement('div');
    slot.className = 'cc-diner-slot';
    if (isBoss) slot.classList.add('boss');
    if (isActive && seat.mood !== 'happy') slot.classList.add('active');
    if (seat.mood === 'happy') slot.classList.add('happy');
    else if (isAngry) slot.classList.add('angry');

    const charCol = document.createElement('div');
    charCol.className = 'cc-char-col';

    if (isActive && seats.length > 1 && seat.mood !== 'happy') {
      const arrow = document.createElement('span');
      arrow.className = 'cc-serving-arrow';
      arrow.textContent = isTr ? '▼ SERVİS' : '▼ SERVE';
      charCol.appendChild(arrow);
    }

    const angerMark = document.createElement('span');
    angerMark.className = 'cc-anger-mark';
    angerMark.textContent = '💢';
    charCol.appendChild(angerMark);

    const avatarImg = document.createElement('img');
    avatarImg.className = 'cc-avatar-img';
    avatarImg.draggable = false;
    avatarImg.src = seat.mood === 'happy'
      ? theme.happyImg
      : isAngry
        ? theme.angryImg
        : theme.idleImg;
    charCol.appendChild(avatarImg);

    const bubble = document.createElement('div');
    bubble.className = 'cc-speech-bubble';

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

    slot.append(charCol, bubble);
    slot.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      clickSoundFn();
      onSelectSeatFn(seat.id);
    });
    seatsRowEl.appendChild(slot);

    const pWrap = document.createElement('div');
    pWrap.className = `cc-patience-wrap${isActive ? ' active' : ''}`;
    const pFill = document.createElement('div');
    pFill.className = `cc-patience-fill${ratio <= 0.30 ? ' danger' : ratio <= 0.55 ? ' warn' : ''}`;
    pFill.style.width = `${Math.round(ratio * 100)}%`;
    pWrap.appendChild(pFill);
    counterBarsRowEl.appendChild(pWrap);

    seatDomRefs.set(seat.id, {
      slot,
      avatarImg,
      fill: pFill,
      lastState: seat.mood === 'happy' ? 'happy' : isAngry ? 'angry' : 'idle'
    });
  });
}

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

    const nextMood = seat.mood === 'happy'
      ? 'happy'
      : ((seat.angryTimer || 0) > 0 || ratio <= 0.30)
        ? 'angry'
        : 'idle';

    if (ref.lastState !== nextMood) {
      ref.lastState = nextMood;
      ref.avatarImg.src = nextMood === 'happy'
        ? theme.happyImg
        : nextMood === 'angry'
          ? theme.angryImg
          : theme.idleImg;
      ref.slot.classList.toggle('angry', nextMood === 'angry');
    }
  }
}

export function flashSeatPenalty(seatId) {
  const ref = seatDomRefs.get(seatId);
  if (!ref) return;
  ref.slot.classList.remove('penalty-slam');
  void ref.slot.offsetWidth;
  ref.slot.classList.add('penalty-slam');
  setTimeout(() => ref.slot.classList.remove('penalty-slam'), 360);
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
    ? seatRef.slot.getBoundingClientRect()
    : { left: window.innerWidth * 0.5 - 24, top: 90, width: 48, height: 48 };

  const flyer = document.createElement('img');
  flyer.src = theme.drinkImg;
  flyer.className = 'cc-flying-drink';
  flyer.style.left = `${startRect.left + startRect.width * 0.5 - 29}px`;
  flyer.style.top = `${startRect.top + 10}px`;
  document.body.appendChild(flyer);

  const dx = (endRect.left + endRect.width * 0.5) - (startRect.left + startRect.width * 0.5);
  const dy = (endRect.top + endRect.height * 0.55) - (startRect.top + 10);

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
