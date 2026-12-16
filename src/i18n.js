/**
 * Central localization engine for Burger Kitchen 3D.
 * - Default language: Turkish ('tr'), live-switchable to English ('en') in Settings or Onboarding.
 * - Covers all UI labels, 44 ingredients, 14 burger titles, 10 chapter themes, jokers, and feedback.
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
    1: 'Mahalle Büfesi',
    2: "Retro 50'ler",
    3: 'Sahil Balıkçısı',
    4: 'Odun Ateşi',
    5: 'Modern Bistro',
    6: 'Neon Gece',
    7: 'Paris Mutfağı',
    8: 'Teras Gün Batımı',
    9: 'Obsidyen & Altın',
    10: 'Michelin Zirvesi'
  },
  en: {
    1: 'Street Diner',
    2: '50s Retro Diner',
    3: 'Coastal Seafood Grill',
    4: 'Rustic Smokehouse',
    5: 'Urban Loft Kitchen',
    6: 'Tokyo Night Kitchen',
    7: 'Parisian Artisan',
    8: 'Sunset Rooftop',
    9: 'Obsidian Gold Steakhouse',
    10: 'Grand Luxury Michelin'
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

    // Proteins
    patty:            { name: 'Dana Köfte',        short: 'Köfte' },
    chicken:          { name: 'Çıtır Tavuk',       short: 'Tavuk' },
    sausage:          { name: 'Izgara Sucuk',      short: 'Sucuk' },
    fish:             { name: 'Çıtır Balık',       short: 'Balık' },
    salmon:           { name: 'Izgara Somon',      short: 'Somon' },

    // Cheeses & Rich Extras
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

    // Greens & Fresh Veggies
    lettuce:          { name: 'Marul',             short: 'Marul' },
    arugula:          { name: 'Roka',              short: 'Roka' },
    spinach:          { name: 'Taze Ispanak',      short: 'Ispanak' },
    pickles:          { name: 'Turşu',             short: 'Turşu' },
    tomato:           { name: 'Domates',           short: 'Domates' },
    onion:            { name: 'Kırmızı Soğan',     short: 'Soğan' },
    jalapeno:         { name: 'Jalapeño',          short: 'Jalapeño' },
    roastedPepper:    { name: 'Köz Kırmızı Biber', short: 'Köz Biber' },
    lemon:            { name: 'Limon Dilimi',      short: 'Limon' },

    // 10 Sauces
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

    // 9 Spoiled / Burnt Hazards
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

    // Proteins
    patty:            { name: 'Beef Patty',        short: 'Beef' },
    chicken:          { name: 'Crispy Chicken',    short: 'Chicken' },
    sausage:          { name: 'Grilled Sausage',   short: 'Sausage' },
    fish:             { name: 'Crispy Fish',       short: 'Fish' },
    salmon:           { name: 'Grilled Salmon',    short: 'Salmon' },

    // Cheeses & Rich Extras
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

    // Greens & Fresh Veggies
    lettuce:          { name: 'Lettuce',           short: 'Lettuce' },
    arugula:          { name: 'Arugula',           short: 'Arugula' },
    spinach:          { name: 'Fresh Spinach',     short: 'Spinach' },
    pickles:          { name: 'Pickles',           short: 'Pickles' },
    tomato:           { name: 'Tomato',            short: 'Tomato' },
    onion:            { name: 'Red Onion',         short: 'Onion' },
    jalapeno:         { name: 'Jalapeño',          short: 'Jalapeño' },
    roastedPepper:    { name: 'Roasted Pepper',    short: 'Red Pepper' },
    lemon:            { name: 'Fresh Lemon',       short: 'Lemon' },

    // 10 Sauces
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

    // 9 Spoiled / Burnt Hazards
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
    splashBuilding: 'Mutfak ve tezgah hazırlanıyor...',
    splashPreheating: 'Izgara ve bant ısıtılıyor...',
    splashReady: 'Mutfak Hazır!',

    // First-Launch Onboarding
    onboardingBadge: 'İLK KURULUM',
    onboardingTitle: 'Nasıl Oynamak İstersin?',
    onboardingSubtitle: 'Kontrol şeklini istediğin zaman Ayarlar menüsünden değiştirebilirsin.',
    ctrlSelectTitle: '👆 Dokunarak Seç',
    ctrlSelectDesc: 'Banttan geçen malzemelere dokun, doğrudan burgerine uçsun.',
    ctrlSlideTitle: '↔️ Kaydırarak Yakala',
    ctrlSlideDesc: 'Parmağını sağa sola kaydırarak burgeri 4 şeritte gezdir.',
    onboardingStart: 'BAŞLA ▶',

    // Home Screen
    homeProgress: '🏆 SVY {level} / {total}',
    homeScore: '⭐ {score} PUAN',
    homeChapterTag: 'BÖLÜM {id} • {name}',
    homePlayBtn: '▶ SEVİYE {level} OYNA',
    homeLevelsBtn: '☰ SEVİYELER (1 – 100)',

    // HUD & Top ORDER Bar
    hudLevel: 'SVY {level}',
    hudScore: '{score}',
    orderBadge: 'SİPARİŞ',
    toppingsTag: 'Malzeme {cur}/{min}',
    toppingsDoneTag: '✓ Malzeme {min}/{min}',
    noForbidden: '✕ {label} Yok',
    readyTopBun: '+ ÜST EKMEK!',
    hintSelect: 'BİR MALZEMEYE DOKUNARAK BURGERİNE EKLE',
    hintSlide: 'PARMAĞINI KAYDIRARAK 4 ŞERİTTEN MALZEME YAKALA',

    // 3 Jokers
    jokerTime: '+10sn',
    jokerTurbo: 'x2 Hız',
    jokerClean: 'Temizle',
    jokerTimeFloat: '+10 SN!',
    jokerTurboFloat: 'x2 TURBO & PUAN!',
    jokerCleanFloat: 'TEMİZLENDİ! (15sn)',

    // Floating Feedback & Scoring
    repeatLabel: 'Tekrar',
    pairBonusLabel: 'Uyumlu!',
    zeroPtsLabel: 'Aynı (+0)',
    timeUp: 'SÜRE BİTTİ!',
    trashed: 'ÇÖPE GİTTİ!',
    orderUp: 'SİPARİŞ HAZIR! 🎉',

    // Evaluation Reasons & Quotes
    failSpoiled: 'Eyvah! {item} burgeri mahvetti!',
    failForbidden: 'Müşteri {item} istememişti!',
    failMissingOne: '{item} eksik kaldı!',
    failMissingMore: '{count} adet daha {item} gerekliydi!',
    failTooEmpty: 'Burger boş kaldı! {count} malzeme daha gerekliydi!',
    failTimeout: 'Sipariş bitmeden süre doldu!',
    winQuote: 'Harika! Nefis bir {title}!',
    winReason: '{title} {time} kala servis edildi!',

    // Levels Modal
    levelsBadge: '100 SEVİYE • 10 MUTFAK TEMASI',
    levelsTitle: 'Seviye Seç',
    levelsSummary: 'Açık: {unlocked} / {total} • Geçilen: {cleared}',
    levelsSummaryDev: 'TEST MODU: Tüm 100 Seviye & 10 Mutfak Açık! • Geçilen: {cleared}',
    chapterLabel: 'Bölüm {id}: {name}',

    // Pause Modal
    pauseBadge: 'SEVİYE {level} • {chapter}',
    pauseTitle: 'Oyun Duraklatıldı',
    btnResume: '▶ DEVAM ET',
    btnRestart: '↻ SEVİYEYİ TEKRARLA',
    btnSettings: '⚙️ AYARLAR',
    btnMainMenu: '🏠 ANA MENÜ',

    // Settings Modal
    settingsBadge: 'TERCİHLER',
    settingsTitle: 'Ayarlar',
    settingLang: '🌍 Dil / Language',
    settingMusic: '🎵 Müzik Sesi',
    settingSfx: '🔊 Efekt Sesi (SFX)',
    settingControls: '🎮 Kontrol Tipi',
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
    confirmReset: 'Tüm skorlar ve seviye ilerlemesi sıfırlansın mı?',
    toastReset: 'İlerleme sıfırlandı.',

    // Result Modal
    resClearedBadge: 'SEVİYE {level} GEÇİLDİ',
    resFailedBadge: 'SEVİYE {level} BAŞARISIZ',
    resMasterTitle: 'Usta Şef!',
    resWinTitle: 'Sipariş Hazır!',
    resFailTitle: 'Burger Çöpe Gitti!',
    statScore: 'Puan',
    statBestScore: 'En İyi',
    statTimeLeft: 'Kalan Süre',
    statSpeed: 'Bant Hızı',
    btnNextLevel: 'SONRAKİ: SEVİYE {level} ▶',
    btnReplayFinal: 'SEVİYE 100 TEKRAR OYNA',
    btnRetryLevel: '↻ SEVİYE {level} TEKRARLA',
    btnHome: '🏠 ANA MENÜ'
  },
  en: {
    // Splash
    welcomeTo: 'WELCOME TO',
    gameTitle: 'BURGER KITCHEN',
    splashBuilding: 'Building kitchen & counter...',
    splashPreheating: 'Preheating grill & conveyor...',
    splashReady: 'Kitchen Ready!',

    // First-Launch Onboarding
    onboardingBadge: 'QUICK SETUP',
    onboardingTitle: 'Choose Your Controls',
    onboardingSubtitle: 'You can switch control styles anytime in Settings.',
    ctrlSelectTitle: '👆 Tap to Select',
    ctrlSelectDesc: 'Tap any rolling ingredient to launch it straight onto your burger.',
    ctrlSlideTitle: '↔️ Slide to Catch',
    ctrlSlideDesc: 'Drag your finger left and right to glide across all 4 conveyor lanes.',
    onboardingStart: 'START COOKING ▶',

    // Home Screen
    homeProgress: '🏆 LVL {level} / {total}',
    homeScore: '⭐ {score} PTS',
    homeChapterTag: 'CHAPTER {id} • {name}',
    homePlayBtn: '▶ PLAY LEVEL {level}',
    homeLevelsBtn: '☰ LEVELS (1 – 100)',

    // HUD & Top ORDER Bar
    hudLevel: 'LVL {level}',
    hudScore: '{score}',
    orderBadge: 'ORDER',
    toppingsTag: 'Toppings {cur}/{min}',
    toppingsDoneTag: '✓ Toppings {min}/{min}',
    noForbidden: '✕ No {label}',
    readyTopBun: '+ TOP BUN!',
    hintSelect: 'TAP ANY ROLLING INGREDIENT TO LAUNCH ONTO BURGER',
    hintSlide: 'SLIDE FINGER ACROSS SCREEN TO CATCH FROM 4 LANES',

    // 3 Jokers
    jokerTime: '+10s',
    jokerTurbo: 'x2 Turbo',
    jokerClean: 'Clean',
    jokerTimeFloat: '+10 SEC!',
    jokerTurboFloat: 'x2 SPEED & PTS!',
    jokerCleanFloat: 'BELT CLEANSED! (15s)',

    // Floating Feedback & Scoring
    repeatLabel: 'Repeat',
    pairBonusLabel: 'Great Pair!',
    zeroPtsLabel: 'Same (+0)',
    timeUp: 'TIME UP!',
    trashed: 'TRASHED!',
    orderUp: 'ORDER UP! 🎉',

    // Evaluation Reasons & Quotes
    failSpoiled: 'Yuck! {item} ruined the burger!',
    failForbidden: 'Customer asked for NO {item}!',
    failMissingOne: 'Missing {item}!',
    failMissingMore: 'Needed {count} more {item}!',
    failTooEmpty: 'Too empty! Needed {count} more topping(s)!',
    failTimeout: 'Time ran out before the order was ready!',
    winQuote: 'Awesome! Delicious {title}!',
    winReason: 'Served {title} with {time} remaining!',

    // Levels Modal
    levelsBadge: '100 LEVELS • 10 KITCHEN THEMES',
    levelsTitle: 'Select Level',
    levelsSummary: 'Unlocked: {unlocked} / {total} • Cleared: {cleared}',
    levelsSummaryDev: 'TEST MODE: All 100 Levels & 10 Kitchens Unlocked! • Cleared: {cleared}',
    chapterLabel: 'Chapter {id}: {name}',

    // Pause Modal
    pauseBadge: 'LEVEL {level} • {chapter}',
    pauseTitle: 'Kitchen Paused',
    btnResume: '▶ RESUME',
    btnRestart: '↻ RESTART LEVEL',
    btnSettings: '⚙️ SETTINGS',
    btnMainMenu: '🏠 MAIN MENU',

    // Settings Modal
    settingsBadge: 'PREFERENCES',
    settingsTitle: 'Settings',
    settingLang: '🌍 Language / Dil',
    settingMusic: '🎵 Music Volume',
    settingSfx: '🔊 Sound Effects (SFX)',
    settingControls: '🎮 Control Mode',
    ctrlSelectBtn: '👆 Tap to Select',
    ctrlSlideBtn: '↔️ Slide Burger',
    btnRemoveAds: '⭐ REMOVE ADS',
    btnAdsActive: '✓ AD-FREE ACTIVE',
    adsNote: 'Connects to Google Play Billing when published to Play Store.',
    adsActiveNote: 'Thank you! Ads are disabled for this build.',
    adsToastPending: 'Play Store Billing will unlock Remove Ads on release!',
    adsToastActive: 'Ad-Free status is already active.',
    btnDone: 'DONE',
    btnResetProgress: 'Reset Levels & High Scores',
    confirmReset: 'Reset all scores and level progress back to Level 1?',
    toastReset: 'Progress reset to Level 1.',

    // Result Modal
    resClearedBadge: 'LEVEL {level} CLEARED',
    resFailedBadge: 'LEVEL {level} FAILED',
    resMasterTitle: 'Master Chef!',
    resWinTitle: 'Order Up!',
    resFailTitle: 'Burger Trashed!',
    statScore: 'Score',
    statBestScore: 'Best',
    statTimeLeft: 'Time Left',
    statSpeed: 'Belt Speed',
    btnNextLevel: 'NEXT: LEVEL {level} ▶',
    btnReplayFinal: 'REPLAY LEVEL 100',
    btnRetryLevel: '↻ RETRY LEVEL {level}',
    btnHome: '🏠 MAIN MENU'
  }
};

export function t(key, vars = {}) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS.tr;
  let str = dict[key] ?? UI_STRINGS.tr[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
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
