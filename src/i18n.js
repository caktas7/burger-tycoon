/**
 * Central localization engine for Burger Mutfağı 3D (v2).
 * - Default language: Turkish ('tr'), live-switchable to English ('en').
 * - Uses WebView-safe split().join() interpolation (never crashes older Android WebViews).
 * - Covers 200 levels, 10 distinct 3D kitchen architectures, Endless Rush,
 *   platform Joker pickups, 45 ingredients, and 14 signature burger titles.
 */

let currentLang = 'tr';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'tr';
  return currentLang;
}

export const CHAPTER_NAMES = {
  tr: {
    1: 'Sokak Yemek Kamyonu',
    2: "50'ler Retro Diner",
    3: 'Sahil İskele Izgara',
    4: 'Odun Ateşi Fırını',
    5: 'Tokyo Gece Mutfağı',
    6: 'Endüstriyel Loft',
    7: 'Paris Bistrosu',
    8: 'Gün Batımı Teras',
    9: 'Obsidyen & Altın',
    10: 'Grand Michelin Salonu'
  },
  en: {
    1: 'Street Food Truck',
    2: '50s Chrome Diner',
    3: 'Coastal Pier Grill',
    4: 'Wood-Fired Smokehouse',
    5: 'Tokyo Night Izakaya',
    6: 'Industrial Loft',
    7: 'Parisian Bistro',
    8: 'Sunset Rooftop',
    9: 'Obsidian Steakhouse',
    10: 'Grand Michelin Hall'
  }
};

export const ORDER_TITLES = {
  tr: {
    beef_burger: 'Et Burger',
    chicken_burger: 'Tavuk Burger',
    sausage_burger: 'Sucuk Burger',
    fish_burger: 'Balık Burger',
    salmon_burger: 'Somon Burger',
    beef_sausage: 'Et + Sucuk',
    chicken_bacon: 'Tavuk + Pastırma',
    double_beef: 'Çift Et Burger',
    beef_chicken: 'Et + Tavuk',
    double_sausage: 'Çift Sucuk',
    beef_bacon: 'Et + Pastırma',
    double_fish: 'Çift Balık Burger',
    surf_turf: 'Et + Balık',
    salmon_avocado: 'Somon + Avokado'
  },
  en: {
    beef_burger: 'Beef Burger',
    chicken_burger: 'Chicken Burger',
    sausage_burger: 'Sausage Burger',
    fish_burger: 'Fish Burger',
    salmon_burger: 'Salmon Burger',
    beef_sausage: 'Beef + Sausage',
    chicken_bacon: 'Chicken + Bacon',
    double_beef: 'Double Beef',
    beef_chicken: 'Beef + Chicken',
    double_sausage: 'Double Sausage',
    beef_bacon: 'Beef + Bacon',
    double_fish: 'Double Fish',
    surf_turf: 'Surf & Turf',
    salmon_avocado: 'Salmon + Avocado'
  }
};

export const INGREDIENT_NAMES = {
  tr: {
    bottomBun:        { name: 'Alt Ekmek',         short: 'Alt Ekmek' },
    topBun:           { name: 'Üst Ekmek',         short: 'Üst Ekmek' },

    // Proteins (5)
    patty:            { name: 'Dana Köfte',        short: 'Köfte' },
    chicken:          { name: 'Çıtır Tavuk',       short: 'Tavuk' },
    sausage:          { name: 'Izgara Sucuk',      short: 'Sucuk' },
    fish:             { name: 'Çıtır Balık',       short: 'Balık' },
    salmon:           { name: 'Izgara Somon',      short: 'Somon' },

    // Cheeses & Rich Extras (10)
    cheese:           { name: 'Cheddar Peyniri',   short: 'Cheddar' },
    swissCheese:      { name: 'İsviçre Peyniri',   short: 'İsviçre' },
    halloumi:         { name: 'Izgara Hellim',     short: 'Hellim' },
    bacon:            { name: 'Çıtır Pastırma',    short: 'Pastırma' },
    friedEgg:         { name: 'Sahanda Yumurta',   short: 'Yumurta' },
    onionRings:       { name: 'Soğan Halkası',     short: 'Soğan Halkası' },
    hashBrown:        { name: 'Patates Mücver',    short: 'Hash Brown' },
    mushroom:         { name: 'Mantar',            short: 'Mantar' },
    avocado:          { name: 'Avokado',           short: 'Avokado' },
    caramelizedOnion: { name: 'Karamelize Soğan',  short: 'Karamelize Soğan' },

    // Greens & Fresh Veggies (9)
    lettuce:          { name: 'Marul',             short: 'Marul' },
    arugula:          { name: 'Roka',              short: 'Roka' },
    spinach:          { name: 'Taze Ispanak',      short: 'Ispanak' },
    pickles:          { name: 'Turşu',             short: 'Turşu' },
    tomato:           { name: 'Domates',           short: 'Domates' },
    onion:            { name: 'Kırmızı Soğan',     short: 'Soğan' },
    jalapeno:         { name: 'Jalapeño',          short: 'Jalapeño' },
    roastedPepper:    { name: 'Köz Kırmızı Biber', short: 'Köz Biber' },
    lemon:            { name: 'Limon Dilimi',      short: 'Limon' },

    // Sauces (10)
    mayo:             { name: 'Mayonez',           short: 'Mayonez' },
    ketchup:          { name: 'Ketçap',            short: 'Ketçap' },
    mustard:          { name: 'Hardal',            short: 'Hardal' },
    ranch:            { name: 'Ranch Sos',         short: 'Ranch' },
    bbq:              { name: 'Barbekü Sos',       short: 'BBQ' },
    sriracha:         { name: 'Acı Sriracha',      short: 'Sriracha' },
    garlicMayo:       { name: 'Sarımsaklı Mayo',   short: 'Sarımsaklı' },
    honeyMustard:     { name: 'Ballı Hardal',      short: 'Ballı Hardal' },
    tartar:           { name: 'Tartar Sos',        short: 'Tartar' },
    truffleMayo:      { name: 'Trüflü Mayo',       short: 'Trüf Mayo' },

    // Spoiled / Burnt Hazards (9)
    burntPatty:       { name: 'Yanık Köfte',       short: 'Yanık Köfte' },
    burntBread:       { name: 'Yanık Ekmek',       short: 'Yanık Ekmek' },
    burntSausage:     { name: 'Yanık Sucuk',       short: 'Yanık Sucuk' },
    spoiledTomato:    { name: 'Bozuk Domates',     short: 'Bozuk Domates' },
    rottenLettuce:    { name: 'Çürük Marul',       short: 'Çürük Marul' },
    moldyCheese:      { name: 'Küflü Peynir',      short: 'Küflü Peynir' },
    rottenOnion:      { name: 'Çürük Soğan',       short: 'Çürük Soğan' },
    spoiledSauce:     { name: 'Bozuk Sos',         short: 'Bozuk Sos' },
    spoiledFish:      { name: 'Bozuk Balık',       short: 'Bozuk Balık' }
  },
  en: {
    bottomBun:        { name: 'Bottom Bun',        short: 'Bottom Bun' },
    topBun:           { name: 'Top Bun',           short: 'Top Bun' },

    // Proteins (5)
    patty:            { name: 'Beef Patty',        short: 'Beef' },
    chicken:          { name: 'Crispy Chicken',    short: 'Chicken' },
    sausage:          { name: 'Grilled Sausage',   short: 'Sausage' },
    fish:             { name: 'Crispy Fish',       short: 'Fish' },
    salmon:           { name: 'Grilled Salmon',    short: 'Salmon' },

    // Cheeses & Rich Extras (10)
    cheese:           { name: 'Cheddar',           short: 'Cheddar' },
    swissCheese:      { name: 'Swiss Cheese',      short: 'Swiss' },
    halloumi:         { name: 'Grilled Halloumi',  short: 'Halloumi' },
    bacon:            { name: 'Crispy Bacon',      short: 'Bacon' },
    friedEgg:         { name: 'Fried Egg',         short: 'Fried Egg' },
    onionRings:       { name: 'Onion Rings',       short: 'Onion Rings' },
    hashBrown:        { name: 'Hash Brown',        short: 'Hash Brown' },
    mushroom:         { name: 'Mushrooms',         short: 'Mushroom' },
    avocado:          { name: 'Avocado',           short: 'Avocado' },
    caramelizedOnion: { name: 'Caramelized Onion', short: 'Caramel Onion' },

    // Greens & Fresh Veggies (9)
    lettuce:          { name: 'Lettuce',           short: 'Lettuce' },
    arugula:          { name: 'Arugula',           short: 'Arugula' },
    spinach:          { name: 'Fresh Spinach',     short: 'Spinach' },
    pickles:          { name: 'Pickles',           short: 'Pickles' },
    tomato:           { name: 'Tomato',            short: 'Tomato' },
    onion:            { name: 'Red Onion',         short: 'Onion' },
    jalapeno:         { name: 'Jalapeño',          short: 'Jalapeño' },
    roastedPepper:    { name: 'Roasted Pepper',    short: 'Red Pepper' },
    lemon:            { name: 'Fresh Lemon',       short: 'Lemon' },

    // Sauces (10)
    mayo:             { name: 'Mayonnaise',        short: 'Mayo' },
    ketchup:          { name: 'Ketchup',           short: 'Ketchup' },
    mustard:          { name: 'Mustard',           short: 'Mustard' },
    ranch:            { name: 'Ranch Sauce',       short: 'Ranch' },
    bbq:              { name: 'BBQ Sauce',         short: 'BBQ' },
    sriracha:         { name: 'Spicy Sriracha',    short: 'Sriracha' },
    garlicMayo:       { name: 'Garlic Herb Mayo',  short: 'Garlic Mayo' },
    honeyMustard:     { name: 'Honey Mustard',     short: 'Honey Mustard' },
    tartar:           { name: 'Tartar Sauce',      short: 'Tartar' },
    truffleMayo:      { name: 'Truffle Mayo',      short: 'Truffle Mayo' },

    // Spoiled / Burnt Hazards (9)
    burntPatty:       { name: 'Burnt Meat',        short: 'Burnt Meat' },
    burntBread:       { name: 'Burnt Bread',       short: 'Burnt Bread' },
    burntSausage:     { name: 'Burnt Sausage',     short: 'Burnt Sausage' },
    spoiledTomato:    { name: 'Spoiled Tomato',    short: 'Spoiled Tomato' },
    rottenLettuce:    { name: 'Rotten Lettuce',    short: 'Rotten Lettuce' },
    moldyCheese:      { name: 'Moldy Cheese',      short: 'Moldy Cheese' },
    rottenOnion:      { name: 'Rotten Onion',      short: 'Rotten Onion' },
    spoiledSauce:     { name: 'Spoiled Sauce',     short: 'Spoiled Sauce' },
    spoiledFish:      { name: 'Spoiled Fish',      short: 'Spoiled Fish' }
  }
};

const UI_STRINGS = {
  tr: {
    // Splash
    welcomeTo: 'HOŞ GELDİN',
    gameTitle: 'BURGER MUTFAĞI',
    splashBuilding: 'Mutfak ve bant hazırlanıyor...',
    splashPreheating: 'Izgara ısıtılıyor...',
    splashReady: 'Mutfak Hazır!',

    // First-Launch Onboarding
    onboardingBadge: 'HIZLI KURULUM',
    onboardingTitle: 'Kontrol Şeklini Seç',
    onboardingSubtitle: 'Kontrol şeklini istediğin zaman Ayarlar menüsünden değiştirebilirsin.',
    ctrlSelectTitle: '👆 Dokunarak Seç',
    ctrlSelectDesc: 'Banttan geçen malzemelere ve jokerlere dokun, doğrudan burgerine uçsun.',
    ctrlSlideTitle: '↔️ Kaydırarak Yakala',
    ctrlSlideDesc: 'Parmağını sağa sola kaydırarak 4 şeritten malzeme ve joker yakala.',
    onboardingStart: 'MUTFAĞA GİR ▶',

    // Home Screen
    homeProgress: '🏆 SVY {level} / {total}',
    homeStars: '⭐ {earned} / {max}',
    homeChapterTag: 'BÖLÜM {id} • {name}',
    homePlayBtn: '▶ SEVİYE {level} OYNA',
    homeLevelsBtn: '☰ SEVİYELER',
    homeEndlessBtn: '♾️ SONSUZ MOD',

    // HUD & Top ORDER Ticket
    hudLevel: 'SVY {level}',
    hudEndless: '♾️ #{count}',
    orderBadge: 'SİPARİŞ',
    orderEndlessBadge: '♾️ #{count}',
    toppingsTag: 'Malzeme {cur}/{min}',
    toppingsDoneTag: '✓ Malzeme {min}/{min}',
    noForbidden: '✕ {label} Yok',
    readyTopBun: '+ ÜST EKMEK!',
    hintSelect: 'MALZEMELERE & BANT JOKERLERİNE DOKUN',
    hintSlide: 'PARMAĞINI KAYDIRARAK 4 ŞERİTTEN YAKALA',

    // Platform Joker Pickups & Active Status Pills
    jokerTimeFloat: '⏱️ +10 SN BONUS!',
    jokerTurboFloat: '⚡ x2 HIZ & ÇİFT PUAN!',
    jokerCleanFloat: '🧹 BANT TEMİZLENDİ!',
    jokerTurboPill: '⚡ x2 • {sec}s',
    jokerCleanPill: '🧹 TEMİZ • {sec}s',

    // Floating Feedback & Scoring
    repeatLabel: 'Tekrar',
    zeroPtsLabel: 'Aynı (+0)',
    timeUp: 'SÜRE BİTTİ!',
    trashed: 'ÇÖPE GİTTİ!',
    orderUp: 'SİPARİŞ HAZIR! 🎉',
    endlessBonusFloat: 'BURGER #{count}! +{sec} SN!',
    newRecord: '🏆 YENİ REKOR!',

    // Evaluation Reasons & Quotes
    failSpoiled: 'Eyvah! {item} burgeri mahvetti!',
    failForbidden: 'Müşteri {item} istememişti!',
    failMissingOne: '{item} eksik kaldı!',
    failMissingMore: '{count} adet daha {item} gerekliydi!',
    failTooEmpty: 'Burger boş kaldı! {count} malzeme daha gerekliydi!',
    failTimeout: 'Sipariş bitmeden süre doldu!',
    winQuote: 'Harika! Nefis bir {title}!',
    winReason: '{title} {time} kala servis edildi!',
    endlessReason: 'Arka arkaya {count} burger servis ettin!',

    // Levels Modal (200 Levels × 10 Unique Kitchens)
    levelsBadge: '200 SEVİYE • 10 FARKLI MUTFAK',
    levelsTitle: 'Seviye Seç',
    levelsSummary: 'Açık: {unlocked}/{total} • ⭐ {stars}/{maxStars}',
    levelsSummaryDev: 'TEST MODU (200 Seviye Açık) • ⭐ {stars}/{maxStars}',
    chapterLabel: 'Bölüm {id}: {name}',

    // Pause Modal
    pauseBadge: 'SEVİYE {level} • {chapter}',
    pauseEndlessBadge: '♾️ SONSUZ MOD • BURGER #{count}',
    pauseTitle: 'Oyun Duraklatıldı',
    btnResume: '▶ DEVAM ET',
    btnRestart: '↻ TEKRARLA',
    btnSettings: '⚙️ AYARLAR',
    btnMainMenu: '🏠 ANA MENÜ',

    // Settings Modal
    settingsBadge: 'TERCİHLER',
    settingsTitle: 'Ayarlar',
    settingLang: '🌍 Dil / Language',
    settingMusic: '🎵 Müzik Sesi',
    settingSfx: '🔊 Efekt Sesi (SFX)',
    settingControls: '🎮 Kontrol Tipi',
    settingHaptics: '📳 Titreşim',
    toggleOn: 'AÇIK',
    toggleOff: 'KAPALI',
    ctrlSelectBtn: '👆 Dokunarak Seç',
    ctrlSlideBtn: '↔️ Kaydırarak Yakala',
    btnRemoveAds: '⭐ REKLAMLARI KALDIR',
    btnAdsActive: '✓ REKLAMSIZ MOD AKTİF',
    adsNote: 'Play Store yayınında Google Play Faturalandırma ile aktif olur.',
    adsActiveNote: 'Teşekkürler! Reklamlar devre dışı bırakıldı.',
    adsToastPending: 'Reklamları Kaldır özelliği Play Store yayınında aktif olacak!',
    adsToastActive: 'Reklamsız mod zaten aktif.',
    btnDone: 'TAMAM',
    btnResetProgress: 'İlerlemeyi ve Skorları Sıfırla',
    confirmReset: 'Tüm yıldızlar ve rekorlar sıfırlansın mı?',
    toastReset: 'İlerleme sıfırlandı.',

    // Result Modal
    resClearedBadge: 'SEVİYE {level} GEÇİLDİ',
    resFailedBadge: 'SEVİYE {level} BAŞARISIZ',
    resEndlessBadge: '♾️ SONSUZ MOD SONUCU',
    resMasterTitle: 'Efsane Şef!',
    resWinTitle: 'Sipariş Hazır!',
    resFailTitle: 'Burger Çöpe Gitti!',
    resEndlessTitle: 'Vardiya Tamamlandı!',
    resStarHint: '3★ hedefi: {target} puan',
    statScore: 'Puan',
    statBestScore: 'En İyi',
    statTimeLeft: 'Kalan Süre',
    statBurgers: 'Burger',
    statSpeed: 'Bant Hızı',
    btnNextLevel: 'SONRAKİ: SEVİYE {level} ▶',
    btnReplayFinal: 'SEVİYE 200 TEKRAR OYNA',
    btnRetryLevel: '↻ SEVİYE {level} TEKRARLA',
    btnRetryEndless: '↻ SONSUZ MOD TEKRAR',
    btnReviveAd: '📺 +15sn DEVAM ET (REKLAM)',
    reviveToastPending: 'Ödüllü reklam devam etme Play Store yayınında aktif olacak!',
    btnHome: '🏠 ANA MENÜ'
  },
  en: {
    // Splash
    welcomeTo: 'WELCOME TO',
    gameTitle: 'BURGER KITCHEN',
    splashBuilding: 'Building kitchen & conveyor...',
    splashPreheating: 'Preheating grill...',
    splashReady: 'Kitchen Ready!',

    // First-Launch Onboarding
    onboardingBadge: 'QUICK SETUP',
    onboardingTitle: 'Choose Your Controls',
    onboardingSubtitle: 'You can switch control styles anytime in Settings.',
    ctrlSelectTitle: '👆 Tap to Select',
    ctrlSelectDesc: 'Tap rolling ingredients & belt jokers to launch them straight onto your burger.',
    ctrlSlideTitle: '↔️ Slide to Catch',
    ctrlSlideDesc: 'Drag your finger left and right to catch items & jokers across all 4 lanes.',
    onboardingStart: 'START COOKING ▶',

    // Home Screen
    homeProgress: '🏆 LVL {level} / {total}',
    homeStars: '⭐ {earned} / {max}',
    homeChapterTag: 'CHAPTER {id} • {name}',
    homePlayBtn: '▶ PLAY LEVEL {level}',
    homeLevelsBtn: '☰ LEVELS',
    homeEndlessBtn: '♾️ ENDLESS RUSH',

    // HUD & Top ORDER Ticket
    hudLevel: 'LVL {level}',
    hudEndless: '♾️ #{count}',
    orderBadge: 'ORDER',
    orderEndlessBadge: '♾️ #{count}',
    toppingsTag: 'Toppings {cur}/{min}',
    toppingsDoneTag: '✓ Toppings {min}/{min}',
    noForbidden: '✕ No {label}',
    readyTopBun: '+ TOP BUN!',
    hintSelect: 'TAP ROLLING INGREDIENTS & BELT JOKERS',
    hintSlide: 'SLIDE ACROSS SCREEN TO CATCH FROM 4 LANES',

    // Platform Joker Pickups & Active Status Pills
    jokerTimeFloat: '⏱️ +10 SEC BONUS!',
    jokerTurboFloat: '⚡ x2 SPEED & SCORE!',
    jokerCleanFloat: '🧹 BELT CLEANSED!',
    jokerTurboPill: '⚡ x2 • {sec}s',
    jokerCleanPill: '🧹 CLEAN • {sec}s',

    // Floating Feedback & Scoring
    repeatLabel: 'Repeat',
    zeroPtsLabel: 'Same (+0)',
    timeUp: 'TIME UP!',
    trashed: 'TRASHED!',
    orderUp: 'ORDER UP! 🎉',
    endlessBonusFloat: 'BURGER #{count}! +{sec} SEC!',
    newRecord: '🏆 NEW RECORD!',

    // Evaluation Reasons & Quotes
    failSpoiled: 'Yuck! {item} ruined the burger!',
    failForbidden: 'Customer asked for NO {item}!',
    failMissingOne: 'Missing {item}!',
    failMissingMore: 'Needed {count} more {item}!',
    failTooEmpty: 'Too empty! Needed {count} more topping(s)!',
    failTimeout: 'Time ran out before the order was ready!',
    winQuote: 'Awesome! Delicious {title}!',
    winReason: 'Served {title} with {time} remaining!',
    endlessReason: 'Served {count} burgers back-to-back!',

    // Levels Modal (200 Levels × 10 Unique Kitchens)
    levelsBadge: '200 LEVELS • 10 UNIQUE KITCHENS',
    levelsTitle: 'Select Level',
    levelsSummary: 'Unlocked: {unlocked}/{total} • ⭐ {stars}/{maxStars}',
    levelsSummaryDev: 'TEST MODE (All 200 Open) • ⭐ {stars}/{maxStars}',
    chapterLabel: 'Chapter {id}: {name}',

    // Pause Modal
    pauseBadge: 'LEVEL {level} • {chapter}',
    pauseEndlessBadge: '♾️ ENDLESS RUSH • BURGER #{count}',
    pauseTitle: 'Kitchen Paused',
    btnResume: '▶ RESUME',
    btnRestart: '↻ RESTART',
    btnSettings: '⚙️ SETTINGS',
    btnMainMenu: '🏠 MAIN MENU',

    // Settings Modal
    settingsBadge: 'PREFERENCES',
    settingsTitle: 'Settings',
    settingLang: '🌍 Language / Dil',
    settingMusic: '🎵 Music Volume',
    settingSfx: '🔊 Sound Effects (SFX)',
    settingControls: '🎮 Control Mode',
    settingHaptics: '📳 Haptic Feedback',
    toggleOn: 'ON',
    toggleOff: 'OFF',
    ctrlSelectBtn: '👆 Tap to Select',
    ctrlSlideBtn: '↔️ Slide Burger',
    btnRemoveAds: '⭐ REMOVE ADS',
    btnAdsActive: '✓ AD-FREE ACTIVE',
    adsNote: 'Connects to Google Play Billing when published to Play Store.',
    adsActiveNote: 'Thank you! Ads are disabled for this build.',
    adsToastPending: 'Play Store Billing will unlock Remove Ads on release!',
    adsToastActive: 'Ad-Free status is already active.',
    btnDone: 'DONE',
    btnResetProgress: 'Reset Progress & High Scores',
    confirmReset: 'Reset all stars and high scores back to start?',
    toastReset: 'Progress reset.',

    // Result Modal
    resClearedBadge: 'LEVEL {level} CLEARED',
    resFailedBadge: 'LEVEL {level} FAILED',
    resEndlessBadge: '♾️ ENDLESS RUSH RESULT',
    resMasterTitle: 'Legendary Chef!',
    resWinTitle: 'Order Up!',
    resFailTitle: 'Burger Trashed!',
    resEndlessTitle: 'Shift Complete!',
    resStarHint: '3★ target: {target} pts',
    statScore: 'Score',
    statBestScore: 'Best',
    statTimeLeft: 'Time Left',
    statBurgers: 'Burgers',
    statSpeed: 'Belt Speed',
    btnNextLevel: 'NEXT: LEVEL {level} ▶',
    btnReplayFinal: 'REPLAY LEVEL 200',
    btnRetryLevel: '↻ RETRY LEVEL {level}',
    btnRetryEndless: '↻ PLAY ENDLESS AGAIN',
    btnReviveAd: '📺 +15s REVIVE (AD)',
    reviveToastPending: 'Rewarded Ad revive unlocks on Play Store release!',
    btnHome: '🏠 MAIN MENU'
  }
};

export function t(key, vars = {}) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS.tr;
  let str = dict[key] ?? UI_STRINGS.tr[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.split(`{${k}}`).join(String(v));
  }
  return str;
}

export function tIngredient(key, short = true) {
  const dict = INGREDIENT_NAMES[currentLang] || INGREDIENT_NAMES.tr;
  const entry = dict[key] || INGREDIENT_NAMES.tr[key];
  if (!entry) return key;
  return short ? entry.short : entry.name;
}

export function tChapter(chapterId) {
  const dict = CHAPTER_NAMES[currentLang] || CHAPTER_NAMES.tr;
  return dict[chapterId] || CHAPTER_NAMES.tr[chapterId] || `Chapter ${chapterId}`;
}

export function tOrderTitle(titleKey) {
  const dict = ORDER_TITLES[currentLang] || ORDER_TITLES.tr;
  return dict[titleKey] || ORDER_TITLES.tr[titleKey] || titleKey;
}
