import { COLOR_OPTIONS } from './colors.js';
import { randomInt, randomFloat } from './random.js';
import { createWheel, mod } from './wheel.js';
import { sound } from './audio.js';
import { createConfetti } from './confetti.js';
import { loadSpinHistory, saveSpinHistory } from './history.js';

/* ---------- Config ---------- */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const SPIN_DURATION = 4400; // ms of main spin (+ ~260 ms wind-up ≈ 4.7 s total)
const WINDUP_DURATION = 260;
const ALIGN_DURATION = 750;
const RESET_DURATION = 900;

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const dom = {
  root: document.documentElement,
  rotor: $('wheel-rotor'),
  svg: $('wheel-svg'),
  pointer: $('wheel-pointer'),
  wheel: $('wheel'),
  spinBtn: $('spin-btn'),
  spinLabel: $('spin-label'),
  resetBtn: $('reset-btn'),
  soundBtn: $('sound-toggle'),
  spinCount: $('spin-count'),
  lastResult: $('last-result'),
  phones: $('phones'),
  result: $('result'),
  resultEyebrow: $('result-eyebrow'),
  resultName: $('result-name'),
  resultTagline: $('result-tagline'),
  resultDesc: $('result-desc'),
  picker: $('picker'),
  swatches: $('swatches'),
  screenFinish: $('screen-finish'),
  screenDate: $('screen-date'),
  status: $('sr-status'),
  confetti: $('confetti'),
  historyCount: $('history-count'),
  historyEmpty: $('history-empty'),
  historyList: $('spin-history'),
  historyNotice: $('history-notice'),
  languageBtn: $('language-toggle'),
  chatThread: $('chat-thread'),
  chatOptions: $('chat-options'),
  chatRestart: $('chat-restart'),
  chatProgress: $('chat-progress'),
};

/* ---------- State ---------- */
let historyLoadError = null;
let savedHistory = [];
try {
  savedHistory = loadSpinHistory();
} catch (error) {
  historyLoadError = error;
}

const state = {
  rotation: 0, // degrees, clockwise
  spinning: false,
  history: savedHistory,
  lastSpinId: savedHistory[savedHistory.length - 1]?.colorId ?? null,
  hasSpun: false,
  selectedId: null,
};

let wheel = createWheel(dom.svg, COLOR_OPTIONS);
const confetti = createConfetti(dom.confetti);
const byId = new Map(COLOR_OPTIONS.map((c) => [c.id, c]));
const LANGUAGE_KEY = 'icr-language';
const ARABIC_COLORS = {
  black: { name: 'أسود', tagline: 'أنيق وخالد', description: 'أسود جرافيتي عميق وهادئ، ينسجم بسهولة مع مختلف الأغطية والإكسسوارات.' },
  silver: { name: 'فضي', tagline: 'بريق كلاسيكي', description: 'مظهر معدني فاتح ونقي يلتقط الضوء ويمنح التصميم إحساساً بسيطاً وأنيقاً.' },
  glacier: { name: 'جليدي', tagline: 'بارد وهادئ', description: 'أزرق جليدي ناعم بلمسة من الصقيع؛ لون منعش وهادئ يتغير برفق مع الضوء.' },
  burgundy: { name: 'عنابي', tagline: 'غني وجريء', description: 'أحمر داكن بلون النبيذ ودفء عميق؛ اختيار واثق وأنيق ولافت.' },
};

const ENGLISH_TEXT = {
  brand: 'iPhone Color Roulette', sound: 'Sound effects', eyebrow: 'Pro Max · Finish Selector',
  heroQuestion: 'Can’t decide?', heroAccent: 'Let the wheel choose.',
  heroLede: 'Four finishes, one spin. Spins are random, avoid repeating your last result, and are saved on this device.',
  wheel: 'The Wheel', spin: 'Spin the Wheel', spinAgain: 'Spin Again', spinning: 'Spinning…', reset: 'Reset',
  savedSpins: 'Saved spins', lastResult: 'Last result', preview: 'The Preview', front: 'Front', back: 'Back',
  ready: 'Ready when you are', findFinish: 'Find your finish',
  idleDescription: 'Spin the wheel for a random pick, or choose a finish below. The iPhone preview updates instantly.',
  spinResult: 'The wheel has chosen', manualResult: 'Your selection', picker: 'Or choose a finish yourself',
  finder: 'Finish Finder', finderSubtitle: 'A six-question style check, just for fun', startOver: 'Start over',
  yourMatch: 'Your style match', closeCall: 'Close call', goodFit: 'Good fit', clearPreference: 'Clear preference',
  matchScores: 'Match scores from your answers', match: 'match',
  sixPreferences: 'Based on your six style preferences, I’d suggest {color}. This is a preference match for fun, not a personality test.',
  tie: 'Your answers tie {color} with {runner}. {reason}',
  leads: '{color} leads {runner} by {margin} points. {reason}',
  runnerScore: '{color} scores {score}%.', chatIntro: 'Not sure which finish fits? I’ll compare six style preferences and show how each color matches.',
  wheelAria: 'Roulette wheel with four finishes: Black, Silver, Glacier and Burgundy',
  choices: 'Answer choices', conversation: 'Finish Finder conversation', spinsSaved: '{count} saved',
  savedResults: 'Saved spin results',
  historyEmpty: 'Your spins will be saved here on this device.',
  historyError: 'Existing history could not be loaded, so this spin was not saved. {error}',
  storageError: 'This spin could not be saved. Check this browser’s available storage.',
  colorBlack: 'Black', colorSilver: 'Silver', colorGlacier: 'Glacier', colorBurgundy: 'Burgundy',
  taglineBlack: 'Timeless & discreet', taglineSilver: 'Classic brilliance', taglineGlacier: 'Cool & serene', taglineBurgundy: 'Rich & bold',
  reasonBlack: 'Your answers lean toward a sleek, understated look that pairs easily with everything.',
  reasonSilver: 'Your answers lean toward a polished, classic finish that feels bright and versatile.',
  reasonGlacier: 'Your answers lean toward a calm, fresh look with a cool hint of color.',
  reasonBurgundy: 'Your answers lean toward a richer, more expressive finish that stands out with confidence.',
  q1: 'What kind of first impression do you like?', q1a1: 'Understated and timeless', q1a2: 'Bright and polished', q1a3: 'Fresh and calm', q1a4: 'Rich and expressive',
  q2: 'How visible should your phone color be?', q2a1: 'Low-key; it should blend in', q2a2: 'Subtle, with a little light', q2a3: 'A cool hint of color', q2a4: 'Noticeable and distinctive',
  q3: 'Which colors do you usually gravitate toward?', q3a1: 'Dark neutrals', q3a2: 'Pale neutrals and metallics', q3a3: 'Cool blues and soft tones', q3a4: 'Warm, deep shades',
  q4: 'What matters most when choosing a finish?', q4a1: 'Easy to pair with cases and accessories', q4a2: 'A clean, bright look', q4a3: 'A calm color that still feels different', q4a4: 'A strong accent that feels personal',
  q5: 'Pick the everyday mood you want from your phone.', q5a1: 'Sleek and composed', q5a2: 'Crisp and classic', q5a3: 'Light and peaceful', q5a4: 'Confident and warm',
  q6: 'How do you feel about your choice standing out over time?', q6a1: 'I prefer a dependable classic', q6a2: 'I like bright, refined details', q6a3: 'I want a refreshing change', q6a4: 'I enjoy a bold signature look',
  select: 'Switch language to Arabic', skip: 'Skip to content',
  disclaimer: 'Finish names and colors are illustrative concepts created for this roulette. They are not official Apple product finishes or specifications. iPhone is a trademark of Apple Inc.; this project is not affiliated with or endorsed by Apple.',
  statusSpinning: 'Spinning the wheel…', selected: '{color} selected. {tagline}.',
  wheelLanded: 'The wheel landed on {color}. {tagline}.', wheelUnsaved: 'The wheel landed on {color}, but the spin was not saved.',
  resetDone: 'Wheel reset. Saved spin history kept.', finderSuggests: 'Finish Finder recommends {color}.',
  soundOn: 'Sound effects on', soundOff: 'Sound effects muted', soundMute: 'Mute sound effects', soundEnable: 'Turn sound effects on',
};

const ARABIC_TEXT = {
  brand: 'عجلة ألوان iPhone',
  sound: 'المؤثرات الصوتية',
  eyebrow: 'Pro Max · اختيار اللون',
  heroQuestion: 'لا تستطيع الاختيار؟',
  heroAccent: 'دع العجلة تختار.',
  heroLede: 'أربعة ألوان وفرصة واحدة. كل دورة عشوائية، وتتجنب تكرار النتيجة السابقة، وتُحفظ على هذا الجهاز.',
  wheel: 'العجلة',
  spin: 'أدر العجلة',
  spinAgain: 'أدر مرة أخرى',
  spinning: 'جارٍ الدوران…',
  reset: 'إعادة ضبط',
  savedSpins: 'الدورات المحفوظة',
  lastResult: 'آخر نتيجة',
  preview: 'المعاينة',
  front: 'الواجهة',
  back: 'الخلفية',
  ready: 'جاهز عندما تكون كذلك',
  findFinish: 'اختر لونك',
  idleDescription: 'أدر العجلة لاختيار عشوائي، أو اختر لوناً أدناه. ستتغير معاينة iPhone فوراً.',
  spinResult: 'اختارت العجلة',
  manualResult: 'اختيارك',
  picker: 'أو اختر اللون بنفسك',
  finder: 'مساعد اختيار اللون',
  finderSubtitle: 'أسئلة سريعة عن ذوقك، للتسلية فقط',
  startOver: 'ابدأ من جديد',
  yourMatch: 'اللون الأنسب لك',
  closeCall: 'النتيجة متقاربة',
  goodFit: 'اختيار مناسب',
  clearPreference: 'تفضيل واضح',
  matchScores: 'نسب التوافق حسب إجاباتك',
  match: 'نسبة التوافق',
  sixPreferences: 'بناءً على تفضيلاتك الستة، أقترح لك اللون {color}. هذا ترشيح لذوقك للتسلية، وليس اختباراً للشخصية.',
  tie: 'إجاباتك متعادلة بين {color} و{runner}. {reason}',
  leads: 'يتقدم {color} على {runner} بفارق {margin} نقطة. {reason}',
  runnerScore: 'نسبة توافق {color}: {score}٪.',
  chatIntro: 'لست متأكداً من اللون المناسب؟ سأقارن ستة من تفضيلاتك وأوضح مدى توافق كل لون.',
  wheelAria: 'عجلة بأربعة ألوان: الأسود والفضي والجليدي والعنابي',
  choices: 'خيارات الإجابة',
  conversation: 'محادثة مساعد اختيار اللون',
  spinsSaved: '{count} محفوظ',
  historyEmpty: 'ستظهر دوراتك هنا على هذا الجهاز.',
  savedResults: 'نتائج الدورات المحفوظة',
  historyError: 'تعذر تحميل السجل السابق، لذلك لم تُحفظ هذه الدورة. {error}',
  storageError: 'تعذر حفظ هذه الدورة. تحقق من المساحة المتاحة في المتصفح.',
  colorBlack: 'أسود',
  colorSilver: 'فضي',
  colorGlacier: 'جليدي',
  colorBurgundy: 'عنابي',
  taglineBlack: 'أنيق وخالد',
  taglineSilver: 'بريق كلاسيكي',
  taglineGlacier: 'بارد وهادئ',
  taglineBurgundy: 'غني وجريء',
  reasonBlack: 'تميل إجاباتك إلى مظهر أنيق وهادئ ينسجم بسهولة مع كل شيء.',
  reasonSilver: 'تميل إجاباتك إلى لون كلاسيكي ومشرق ومتعدد الاستخدامات.',
  reasonGlacier: 'تميل إجاباتك إلى مظهر هادئ ومنعش بلمسة باردة من اللون.',
  reasonBurgundy: 'تميل إجاباتك إلى لون غني وجريء يعبر عن الثقة والتميّز.',
  q1: 'ما الانطباع الأول الذي تفضله؟',
  q1a1: 'هادئ وخالد',
  q1a2: 'مشرق وأنيق',
  q1a3: 'منعش وهادئ',
  q1a4: 'غني ومعبر',
  q2: 'ما مدى وضوح لون هاتفك الذي تفضله؟',
  q2a1: 'هادئ وينسجم مع محيطي',
  q2a2: 'ناعم مع لمسة من الإشراق',
  q2a3: 'لمسة باردة من اللون',
  q2a4: 'واضح ومميز',
  q3: 'إلى أي الألوان تميل عادةً؟',
  q3a1: 'الألوان الداكنة المحايدة',
  q3a2: 'الألوان الفاتحة والمعدنية',
  q3a3: 'الأزرق البارد والألوان الناعمة',
  q3a4: 'الألوان الدافئة والعميقة',
  q4: 'ما الأهم عند اختيار اللون؟',
  q4a1: 'أن ينسجم مع الأغطية والإكسسوارات',
  q4a2: 'مظهر نظيف ومشرق',
  q4a3: 'لون هادئ ومختلف قليلاً',
  q4a4: 'لمسة قوية تعبّر عن ذوقي',
  q5: 'ما الإحساس الذي تريده من هاتفك كل يوم؟',
  q5a1: 'أنيق ومتزن',
  q5a2: 'نقي وكلاسيكي',
  q5a3: 'فاتح ومريح',
  q5a4: 'واثق ودافئ',
  q6: 'كيف تحب أن يبدو اختيارك مع مرور الوقت؟',
  q6a1: 'أفضل لوناً كلاسيكياً موثوقاً',
  q6a2: 'أحب التفاصيل المشرقة والأنيقة',
  q6a3: 'أريد تغييراً منعشاً',
  q6a4: 'أحب مظهراً جريئاً يميزني',
  select: 'التبديل إلى الإنجليزية',
  skip: 'انتقل إلى المحتوى',
  disclaimer: 'الأسماء والألوان المعروضة تصورات توضيحية وليست ألواناً أو مواصفات رسمية لمنتجات Apple. iPhone علامة تجارية لشركة Apple Inc. هذا المشروع غير تابع لشركة Apple ولا يحظى بتأييدها.',
  statusSpinning: 'العجلة تدور…',
  selected: 'تم اختيار {color}. {tagline}.',
  wheelLanded: 'توقفت العجلة على {color}. {tagline}.',
  wheelUnsaved: 'توقفت العجلة على {color}، لكن لم تُحفظ الدورة.',
  resetDone: 'تمت إعادة ضبط العجلة. احتُفظ بسجل الدورات.',
  finderSuggests: 'مساعد اختيار اللون يوصي بلون {color}.',
  soundOn: 'تم تشغيل المؤثرات الصوتية',
  soundOff: 'تم كتم المؤثرات الصوتية',
  soundMute: 'كتم المؤثرات الصوتية',
  soundEnable: 'تشغيل المؤثرات الصوتية',
  dateStyle: 'ar',
};

const STYLE_QUESTIONS = [
  {
    prompt: 'What kind of first impression do you like?',
    options: [
      { label: 'Understated and timeless', scores: { black: 3, silver: 1 } },
      { label: 'Bright and polished', scores: { silver: 3, glacier: 1 } },
      { label: 'Fresh and calm', scores: { glacier: 3, silver: 1 } },
      { label: 'Rich and expressive', scores: { burgundy: 3 } },
    ],
  },
  {
    prompt: 'How visible should your phone color be?',
    options: [
      { label: 'Low-key; it should blend in', scores: { black: 3, silver: 1 } },
      { label: 'Subtle, with a little light', scores: { silver: 3, black: 1 } },
      { label: 'A cool hint of color', scores: { glacier: 3, silver: 1 } },
      { label: 'Noticeable and distinctive', scores: { burgundy: 3 } },
    ],
  },
  {
    prompt: 'Which colors do you usually gravitate toward?',
    options: [
      { label: 'Dark neutrals', scores: { black: 3, burgundy: 1 } },
      { label: 'Pale neutrals and metallics', scores: { silver: 3, glacier: 1 } },
      { label: 'Cool blues and soft tones', scores: { glacier: 3, silver: 1 } },
      { label: 'Warm, deep shades', scores: { burgundy: 3, black: 1 } },
    ],
  },
  {
    prompt: 'What matters most when choosing a finish?',
    options: [
      { label: 'Easy to pair with cases and accessories', scores: { black: 3, silver: 2 } },
      { label: 'A clean, bright look', scores: { silver: 3, glacier: 1 } },
      { label: 'A calm color that still feels different', scores: { glacier: 3, silver: 1 } },
      { label: 'A strong accent that feels personal', scores: { burgundy: 3 } },
    ],
  },
  {
    prompt: 'Pick the everyday mood you want from your phone.',
    options: [
      { label: 'Sleek and composed', scores: { black: 3, silver: 1 } },
      { label: 'Crisp and classic', scores: { silver: 3, black: 1 } },
      { label: 'Light and peaceful', scores: { glacier: 3 } },
      { label: 'Confident and warm', scores: { burgundy: 3 } },
    ],
  },
  {
    prompt: 'How do you feel about your choice standing out over time?',
    options: [
      { label: 'I prefer a dependable classic', scores: { black: 3, silver: 2 } },
      { label: 'I like bright, refined details', scores: { silver: 3 } },
      { label: 'I want a refreshing change', scores: { glacier: 3 } },
      { label: 'I enjoy a bold signature look', scores: { burgundy: 3 } },
    ],
  },
];

const ARABIC_QUESTIONS = [
  { prompt: 'q1', options: ['q1a1', 'q1a2', 'q1a3', 'q1a4'] },
  { prompt: 'q2', options: ['q2a1', 'q2a2', 'q2a3', 'q2a4'] },
  { prompt: 'q3', options: ['q3a1', 'q3a2', 'q3a3', 'q3a4'] },
  { prompt: 'q4', options: ['q4a1', 'q4a2', 'q4a3', 'q4a4'] },
  { prompt: 'q5', options: ['q5a1', 'q5a2', 'q5a3', 'q5a4'] },
  { prompt: 'q6', options: ['q6a1', 'q6a2', 'q6a3', 'q6a4'] },
];

const STYLE_REASONS = {
  black: 'Your answers lean toward a sleek, understated look that pairs easily with everything.',
  silver: 'Your answers lean toward a polished, classic finish that feels bright and versatile.',
  glacier: 'Your answers lean toward a calm, fresh look with a cool hint of color.',
  burgundy: 'Your answers lean toward a richer, more expressive finish that stands out with confidence.',
};

let chatStep = 0;
let chatScores = Object.fromEntries(COLOR_OPTIONS.map((color) => [color.id, 0]));
let chatAnswers = [];
let language = readLanguage();

function readLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

function text(key, values = {}) {
  const phrase = language === 'ar' ? ARABIC_TEXT[key] ?? ENGLISH_TEXT[key] ?? key : ENGLISH_TEXT[key] ?? key;
  return phrase.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

function displayColor(color) {
  if (language === 'en') return color;
  return { ...color, ...ARABIC_COLORS[color.id] };
}

function colorName(color) {
  return displayColor(color).name;
}

function questionCopy(index) {
  if (language !== 'ar') return STYLE_QUESTIONS[index];
  const translated = ARABIC_QUESTIONS[index];
  return {
    prompt: text(translated.prompt),
    options: STYLE_QUESTIONS[index].options.map((option, optionIndex) => ({
      ...option,
      label: text(translated.options[optionIndex]),
    })),
  };
}

function applyLanguage() {
  const previousAnswers = [...chatAnswers];
  const arabic = language === 'ar';
  document.documentElement.lang = language;
  document.documentElement.dir = arabic ? 'rtl' : 'ltr';
  dom.languageBtn.textContent = arabic ? 'English' : 'العربية';
  dom.languageBtn.lang = arabic ? 'en' : 'ar';
  dom.languageBtn.setAttribute('aria-label', text('select'));

  const staticText = {
    'brand-name': 'brand',
    'hero-eyebrow': 'eyebrow',
    'hero-question': 'heroQuestion',
    'hero-accent': 'heroAccent',
    'hero-lede': 'heroLede',
    'stage-title': 'wheel',
    'reset-btn': 'reset',
    'spins-label': 'savedSpins',
    'last-result-label': 'lastResult',
    'showcase-title': 'preview',
    'front-label': 'front',
    'back-label': 'back',
    'picker-legend': 'picker',
    'finish-chat-title': 'finder',
    'history-title': 'savedSpins',
    'history-empty': 'historyEmpty',
    disclaimer: 'disclaimer',
  };
  Object.entries(staticText).forEach(([id, key]) => {
    const node = $(id);
    if (node) node.textContent = text(key);
  });
  document.title = arabic ? 'عجلة ألوان iPhone — اختر لونك' : 'iPhone Color Roulette — Spin to find your finish';
  document.querySelector('.brand').setAttribute('aria-label', text('brand'));
  document.querySelector('meta[name="description"]').content = arabic
    ? 'اختر لون iPhone من خلال عجلة تفاعلية أو أجب عن أسئلة مساعد اختيار اللون.'
    : 'Spin an animated roulette wheel or answer a few style questions to find your iPhone finish.';
  document.querySelector('.skip-link').textContent = text('skip');
  document.querySelector('.finish-chat__subtitle').textContent = text('finderSubtitle');
  dom.chatThread.setAttribute('aria-label', text('conversation'));
  dom.chatOptions.setAttribute('aria-label', text('choices'));
  dom.historyList.setAttribute('aria-label', text('savedResults'));
  dom.svg.setAttribute('aria-label', text('wheelAria'));
  dom.chatRestart.textContent = text('startOver');
  dom.spinLabel.textContent = state.spinning
    ? text('spinning')
    : state.hasSpun
      ? text('spinAgain')
      : text('spin');
  dom.spinBtn.title = text('spin');
  dom.soundBtn.setAttribute('aria-label', text('sound'));
  dom.historyCount.textContent = text('spinsSaved', { count: new Intl.NumberFormat(language).format(state.history.length) });
  renderSoundToggle();
  renderSwatches();
  setupScreenDate();
  renderHistory();

  const selectedColor = byId.get(state.selectedId);
  if (selectedColor) {
    const localized = displayColor(selectedColor);
    applyFinish(localized);
    showResult(localized, dom.result.dataset.state === 'idle' ? 'manual' : dom.result.dataset.state);
  } else if (dom.result.dataset.state === 'idle') {
    showIdleResult();
  }

  wheel = createWheel(dom.svg, COLOR_OPTIONS.map(displayColor));
  if (selectedColor) wheel.setHighlight(COLOR_OPTIONS.indexOf(selectedColor));
  resetChat();
  previousAnswers.forEach((answerIndex) => applyChatAnswer(answerIndex));
}

function saveLanguagePreference() {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    announce(language === 'ar' ? 'لن يتم حفظ اللغة بعد إغلاق الصفحة.' : 'Language preference could not be saved.');
  }
}

/* ---------- Easing ---------- */
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/* ---------- Wheel rotation ---------- */
function setRotation(deg) {
  state.rotation = deg;
  dom.rotor.style.transform = `rotate(${deg}deg)`;
}

let pointerAnim = null;
function flickPointer() {
  if (reducedMotion.matches || typeof dom.pointer.animate !== 'function') return;
  if (pointerAnim && pointerAnim.playState === 'running') return;
  pointerAnim = dom.pointer.animate(
    [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-16deg)', offset: 0.3 }, { transform: 'rotate(0deg)' }],
    { duration: 150, easing: 'ease-out' }
  );
}

let activeAnimation = null;
/**
 * Animate the wheel to an absolute rotation. Resolves true when finished,
 * false if it was cancelled by a newer animation.
 */
function animateRotation(target, duration, easing) {
  if (activeAnimation) activeAnimation.cancel();
  const from = state.rotation;
  const start = performance.now();
  let lastPeg = Math.floor(from / wheel.pegAngle);

  return new Promise((resolve) => {
    let rafId = 0;
    let done = false;
    const finish = (completed) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(rafId);
      if (activeAnimation === handle) activeAnimation = null;
      resolve(completed);
    };
    const handle = { cancel: () => finish(false) };
    activeAnimation = handle;

    const step = (now) => {
      if (done) return;
      const t = duration <= 0 ? 1 : Math.min(1, (now - start) / duration);
      const rotation = from + (target - from) * easing(t);
      setRotation(rotation);
      const peg = Math.floor(rotation / wheel.pegAngle);
      if (peg !== lastPeg) {
        lastPeg = peg;
        sound.tick();
        flickPointer();
      }
      if (t < 1) rafId = requestAnimationFrame(step);
      else finish(true);
    };
    rafId = requestAnimationFrame(step);
  });
}

/** Keep the stored angle small; visually identical. */
function normalizeRotation() {
  setRotation(mod(state.rotation, 360));
}

/** Shortest rotation that centres segment `index` under the pointer. */
function rotationToCenter(index) {
  const desired = mod(-(index + 0.5) * wheel.segmentAngle, 360);
  const diff = mod(desired - mod(state.rotation, 360) + 180, 360) - 180;
  return state.rotation + diff;
}

/* ---------- UI updates ---------- */
function applyFinish(color) {
  const s = dom.root.style;
  s.setProperty('--finish-light', color.finish.light);
  s.setProperty('--finish-base', color.finish.base);
  s.setProperty('--finish-dark', color.finish.dark);
  s.setProperty('--frame-light', color.frame.light);
  s.setProperty('--frame-base', color.frame.base);
  s.setProperty('--frame-dark', color.frame.dark);
  s.setProperty('--ambient', color.accent);
  dom.screenFinish.textContent = color.name;
}

function restartAnimation(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // force reflow so the animation replays
  node.classList.add(className);
}

function showResult(color, source) {
  dom.result.dataset.state = source;
  dom.result.style.setProperty('--chip', color.swatch);
  dom.result.style.setProperty('--chip-light', color.finish.light);
  dom.result.style.setProperty('--accent', color.accent);
  dom.resultEyebrow.textContent = text(source === 'spin' ? 'spinResult' : 'manualResult');
  dom.resultName.textContent = color.name;
  dom.resultTagline.textContent = color.tagline;
  dom.resultDesc.textContent = color.description;
  restartAnimation(dom.result, 'is-revealing');
  restartAnimation(dom.phones, 'is-changing');
}

function showIdleResult() {
  dom.result.dataset.state = 'idle';
  dom.result.classList.remove('is-revealing');
  dom.resultEyebrow.textContent = text('ready');
  dom.resultName.textContent = text('findFinish');
  dom.resultTagline.textContent = '';
  dom.resultDesc.textContent =
    text('idleDescription');
}

function updateRadios(id) {
  dom.swatches.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.checked = input.value === id;
  });
}

function updateCounter() {
  dom.spinCount.textContent = new Intl.NumberFormat(language).format(state.history.length);
  restartAnimation(dom.spinCount, 'is-bumped');
}

function showHistoryNotice(message = '') {
  dom.historyNotice.textContent = message;
  dom.historyNotice.hidden = !message;
}

function renderHistory() {
  const total = state.history.length;
  dom.historyCount.textContent = text('spinsSaved', { count: new Intl.NumberFormat(language).format(total) });
  dom.historyEmpty.textContent = text('historyEmpty');
  dom.historyEmpty.hidden = total > 0;

  const fragment = document.createDocumentFragment();
  state.history.slice().reverse().forEach((record, index) => {
    const color = byId.get(record.colorId);
    const item = document.createElement('li');
    item.className = 'history__item';

    const number = document.createElement('span');
    number.className = 'history__number';
    number.textContent = `#${total - index}`;

    const finish = document.createElement('span');
    finish.className = 'history__finish';
    const swatch = document.createElement('span');
    swatch.className = 'history__swatch';
    swatch.setAttribute('aria-hidden', 'true');
    swatch.style.backgroundColor = color?.swatch ?? '#777';
    const name = document.createElement('span');
    name.textContent = color ? colorName(color) : record.colorId;
    finish.append(swatch, name);

    const time = document.createElement('time');
    time.className = 'history__time';
    time.dateTime = record.spunAt;
    time.textContent = new Intl.DateTimeFormat(language === 'ar' ? 'ar' : undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(record.spunAt));

    item.append(number, finish, time);
    fragment.appendChild(item);
  });
  dom.historyList.replaceChildren(fragment);
}

function addChatMessage(text, role, action) {
  const item = document.createElement('li');
  item.className = `chat-message chat-message--${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'chat-message__bubble';
  const copy = document.createElement('p');
  copy.textContent = text;
  bubble.appendChild(copy);
  if (action) {
    const button = document.createElement('button');
    button.className = 'chat-result__button';
    button.type = 'button';
    button.dataset.finishId = action.id;
    button.textContent = language === 'ar' ? `معاينة ${colorName(action)}` : `Preview ${colorName(action)}`;
    bubble.appendChild(button);
  }
  item.appendChild(bubble);
  dom.chatThread.appendChild(item);
  item.scrollIntoView({ block: 'nearest' });
}

function showChatQuestion() {
  const question = questionCopy(chatStep);
  dom.chatProgress.textContent =
    language === 'ar'
      ? `السؤال ${new Intl.NumberFormat('ar').format(chatStep + 1)} من ${new Intl.NumberFormat('ar').format(STYLE_QUESTIONS.length)}`
      : `Question ${chatStep + 1} of ${STYLE_QUESTIONS.length}`;
  addChatMessage(question.prompt, 'assistant');
  const fragment = document.createDocumentFragment();
  question.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'chat-option';
    button.type = 'button';
    button.dataset.optionIndex = String(index);
    button.textContent = option.label;
    fragment.appendChild(button);
  });
  dom.chatOptions.replaceChildren(fragment);
}

function finishChat() {
  const maxScores = Object.fromEntries(
    COLOR_OPTIONS.map((color) => [
      color.id,
      STYLE_QUESTIONS.reduce(
        (total, question) =>
          total + Math.max(...question.options.map((option) => option.scores[color.id] ?? 0)),
        0
      ),
    ])
  );
  const ranked = COLOR_OPTIONS.map((color) => ({
    color,
    percentage: Math.round((chatScores[color.id] / maxScores[color.id]) * 100),
  })).sort((a, b) => b.percentage - a.percentage);
  const leadingScore = ranked[0].percentage;
  const topChoices = ranked.filter((entry) => entry.percentage === leadingScore);
  const recommendation = topChoices[randomInt(topChoices.length)];
  const color = recommendation.color;
  const localizedColor = displayColor(color);
  const runnerUp = ranked.find((entry) => entry.color.id !== color.id);
  const localizedRunnerUp = displayColor(runnerUp.color);
  const margin = recommendation.percentage - runnerUp.percentage;
  const confidence = text(margin >= 20 ? 'clearPreference' : margin >= 8 ? 'goodFit' : 'closeCall');
  dom.chatProgress.textContent = text('yourMatch');
  const reasonKey = `reason${color.id[0].toUpperCase()}${color.id.slice(1)}`;
  const reason = text(reasonKey);
  const analysisText =
    margin === 0
      ? text('tie', { color: localizedColor.name, runner: localizedRunnerUp.name, reason })
      : text('leads', {
          color: localizedColor.name,
          runner: localizedRunnerUp.name,
          margin: new Intl.NumberFormat(language).format(margin),
          reason,
        });

  const analytics = document.createElement('div');
  analytics.className = 'chat-analytics';
  const summary = document.createElement('p');
  summary.className = 'chat-analytics__summary';
  summary.textContent = `${confidence}. ${analysisText} ${text('runnerScore', {
    color: localizedRunnerUp.name,
    score: new Intl.NumberFormat(language).format(runnerUp.percentage),
  })}`;
  analytics.appendChild(summary);

  const heading = document.createElement('p');
  heading.className = 'chat-analytics__label';
  heading.textContent = text('matchScores');
  analytics.appendChild(heading);
  const list = document.createElement('ul');
  list.className = 'chat-scores';
  ranked.forEach(({ color: option, percentage }) => {
    const item = document.createElement('li');
    item.className = 'chat-score';
    const label = document.createElement('span');
    label.className = 'chat-score__name';
    label.textContent = colorName(option);
    const track = document.createElement('span');
    track.className = 'chat-score__track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', `${colorName(option)} ${text('match')}`);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(percentage));
    const fill = document.createElement('span');
    fill.className = 'chat-score__fill';
    fill.style.width = `${percentage}%`;
    fill.style.setProperty('--score-color', option.swatch);
    track.appendChild(fill);
    const value = document.createElement('span');
    value.className = 'chat-score__value';
    value.textContent = `${new Intl.NumberFormat(language).format(percentage)}٪`;
    item.append(label, track, value);
    list.appendChild(item);
  });
  analytics.appendChild(list);

  addChatMessage(
    text('sixPreferences', { color: localizedColor.name }),
    'assistant',
    localizedColor
  );
  dom.chatThread.lastElementChild.querySelector('.chat-message__bubble').appendChild(analytics);
  dom.chatOptions.replaceChildren();
  dom.chatRestart.hidden = false;
  announce(text('finderSuggests', { color: localizedColor.name }));
}

function resetChat() {
  chatStep = 0;
  chatAnswers = [];
  chatScores = Object.fromEntries(COLOR_OPTIONS.map((color) => [color.id, 0]));
  dom.chatThread.replaceChildren();
  dom.chatProgress.textContent =
    language === 'ar'
      ? `السؤال ١ من ${new Intl.NumberFormat('ar').format(STYLE_QUESTIONS.length)}`
      : `Question 1 of ${STYLE_QUESTIONS.length}`;
  dom.chatRestart.hidden = true;
  addChatMessage(text('chatIntro'), 'assistant');
  showChatQuestion();
}

function applyChatAnswer(optionIndex) {
  const question = questionCopy(chatStep);
  const choice = question.options[optionIndex];
  if (!choice) return;
  addChatMessage(choice.label, 'user');
  Object.entries(STYLE_QUESTIONS[chatStep].options[optionIndex].scores).forEach(([id, score]) => {
    chatScores[id] += score;
  });
  chatAnswers.push(optionIndex);
  chatStep += 1;
  dom.chatOptions.replaceChildren();
  if (chatStep < STYLE_QUESTIONS.length) showChatQuestion();
  else finishChat();
}

function handleChatChoice(event) {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  if (target.dataset.finishId) {
    selectManually(target.dataset.finishId);
    return;
  }
  if (target.dataset.optionIndex === undefined) return;

  applyChatAnswer(Number(target.dataset.optionIndex));
}

function updateLastResult(color) {
  if (!color) {
    dom.lastResult.textContent = '—';
    dom.lastResult.style.removeProperty('--dot');
    dom.lastResult.classList.remove('has-dot');
    return;
  }
  dom.lastResult.textContent = colorName(color);
  dom.lastResult.style.setProperty('--dot', color.swatch);
  dom.lastResult.classList.add('has-dot');
}

function updateSpinLabel() {
  dom.spinLabel.textContent = state.spinning
    ? text('spinning')
    : state.hasSpun
      ? text('spinAgain')
      : text('spin');
}

function setBusy(busy) {
  state.spinning = busy;
  document.body.classList.toggle('is-spinning', busy);
  dom.spinBtn.setAttribute('aria-disabled', String(busy));
  dom.resetBtn.setAttribute('aria-disabled', String(busy));
  dom.picker.disabled = busy;
  updateSpinLabel();
}

function announce(message) {
  dom.status.textContent = '';
  // Small delay so repeated identical messages are still announced.
  window.setTimeout(() => {
    dom.status.textContent = message;
  }, 50);
}

function celebrate(color) {
  sound.win();
  if (reducedMotion.matches) return;
  const rect = dom.wheel.getBoundingClientRect();
  confetti.burst({
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height * 0.35,
    colors: [color.swatch, color.finish.light, color.accent, '#f5f5f7', '#d9c08a'],
  });
}

/* ---------- Actions ---------- */
function select(id, source) {
  const color = byId.get(id);
  if (!color) return;
  state.selectedId = id;
  updateRadios(id);
  const localized = displayColor(color);
  applyFinish(localized);
  showResult(localized, source);
  wheel.setHighlight(COLOR_OPTIONS.indexOf(color));
}

async function spin() {
  if (state.spinning) return;
  sound.unlock();
  confetti.clear();
  setBusy(true);
  wheel.setHighlight(null);
  announce(text('statusSpinning'));

  // Avoid repeating the previous spin while keeping the remaining choices random.
  const availableOptions = COLOR_OPTIONS
    .map((color, index) => ({ color, index }))
    .filter(({ color }) => color.id !== state.lastSpinId);
  const choices = availableOptions.length ? availableOptions : COLOR_OPTIONS.map((color, index) => ({ color, index }));
  const winnerIndex = choices[randomInt(choices.length)].index;
  // 2. Land somewhere inside that segment, away from the edges.
  const offsetInSegment = 0.12 + randomFloat() * 0.76;
  const landingLocalAngle = (winnerIndex + offsetInSegment) * wheel.segmentAngle;
  const desired = mod(-landingLocalAngle, 360);

  const fast = reducedMotion.matches;
  // Short wind-up pull-back before the release.
  if (!fast) await animateRotation(state.rotation - 9, WINDUP_DURATION, easeInOutSine);

  const turns = fast ? 1 : 5 + randomInt(3); // 5–7 full turns
  const delta = mod(desired - mod(state.rotation, 360), 360);
  const target = state.rotation + turns * 360 + delta;
  const completed = await animateRotation(target, fast ? 1400 : SPIN_DURATION, easeOutQuart);

  normalizeRotation();
  // 3. The displayed winner is read back from the wheel's final angle,
  //    so what the pointer shows is always what the page reports.
  const landed = COLOR_OPTIONS[wheel.indexAt(state.rotation)];

  if (!completed) {
    setBusy(false);
    return;
  }

  state.hasSpun = true;
  state.lastSpinId = landed.id;
  setBusy(false);
  select(landed.id, 'spin');
  let saveError = historyLoadError;
  if (historyLoadError) {
    showHistoryNotice(text('historyError', { error: historyLoadError.message }));
  } else {
    const nextHistory = [...state.history, { colorId: landed.id, spunAt: new Date().toISOString() }];
    try {
      saveSpinHistory(nextHistory);
      state.history = nextHistory;
      updateCounter();
      renderHistory();
      showHistoryNotice();
    } catch (error) {
      saveError = error;
      showHistoryNotice(language === 'ar' ? text('storageError') : error.message);
    }
  }
  updateLastResult(landed);
  celebrate(landed);
  const localized = displayColor(landed);
  announce(
    saveError
      ? text('wheelUnsaved', { color: localized.name })
      : text('wheelLanded', { color: localized.name, tagline: localized.tagline })
  );
}

function selectManually(id) {
  if (state.spinning || !byId.has(id)) return;
  sound.unlock();
  const color = byId.get(id);
  select(id, 'manual');
  const localized = displayColor(color);
  announce(text('selected', { color: localized.name, tagline: localized.tagline }));
  animateRotation(rotationToCenter(COLOR_OPTIONS.indexOf(color)), ALIGN_DURATION, easeInOutCubic).then((ok) => {
    if (ok) normalizeRotation();
  });
}

function reset() {
  if (state.spinning) return;
  sound.unlock();
  sound.soft();
  confetti.clear();
  state.hasSpun = false;
  state.selectedId = null;
  const latestSpin = state.history[state.history.length - 1];
  updateLastResult(latestSpin ? byId.get(latestSpin.colorId) : null);
  updateSpinLabel();
  updateRadios(null);
  wheel.setHighlight(null);
  applyFinish(displayColor(COLOR_OPTIONS[0]));
  showIdleResult();
  restartAnimation(dom.phones, 'is-changing');
  const diff = mod(-mod(state.rotation, 360) + 180, 360) - 180;
  animateRotation(state.rotation + diff, RESET_DURATION, easeInOutCubic).then((ok) => {
    if (ok) setRotation(0);
  });
  announce(text('resetDone'));
}

/* ---------- Setup ---------- */
function renderSwatches() {
  const fragment = document.createDocumentFragment();
  COLOR_OPTIONS.forEach((color) => {
    const label = document.createElement('label');
    label.className = 'swatch';
    const localized = displayColor(color);
    label.style.setProperty('--sw-light', color.finish.light);
    label.style.setProperty('--sw-base', color.finish.base);
    label.style.setProperty('--sw-dark', color.finish.dark);
    label.style.setProperty('--sw-accent', color.accent);

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'finish';
    input.value = color.id;
    input.className = 'swatch__input';
    input.setAttribute('aria-describedby', `swatch-desc-${color.id}`);

    const chip = document.createElement('span');
    chip.className = 'swatch__chip';
    chip.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'swatch__name';
    name.textContent = localized.name;

    const desc = document.createElement('span');
    desc.className = 'swatch__tagline';
    desc.id = `swatch-desc-${color.id}`;
    desc.textContent = localized.tagline;

    label.append(input, chip, name, desc);
    fragment.appendChild(label);
  });
  dom.swatches.replaceChildren(fragment);

  dom.swatches.addEventListener('change', (event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.checked) selectManually(input.value);
  });
}

function renderSoundToggle() {
  dom.soundBtn.setAttribute('aria-pressed', String(sound.enabled));
  dom.soundBtn.title = text(sound.enabled ? 'soundMute' : 'soundEnable');
}

function setupSoundToggle() {
  dom.soundBtn.addEventListener('click', () => {
    sound.setEnabled(!sound.enabled);
    renderSoundToggle();
    announce(text(sound.enabled ? 'soundOn' : 'soundOff'));
  });
  renderSoundToggle();
}

function setupScreenDate() {
  try {
    dom.screenDate.textContent = new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  } catch {
    /* keep static fallback */
  }
}

function init() {
  renderSwatches();
  setupSoundToggle();
  setupScreenDate();
  resetChat();
  renderHistory();
  updateCounter();
  setRotation(0);
  const latestSpin = state.history[state.history.length - 1];
  const latestColor = latestSpin ? byId.get(latestSpin.colorId) : null;
  if (latestColor) {
    state.hasSpun = true;
    select(latestColor.id, 'spin');
    updateLastResult(latestColor);
    setRotation(rotationToCenter(COLOR_OPTIONS.indexOf(latestColor)));
  } else {
    applyFinish(COLOR_OPTIONS[0]);
    showIdleResult();
  }
  if (historyLoadError) showHistoryNotice(text('historyError', { error: historyLoadError.message }));
  updateSpinLabel();

  dom.spinBtn.addEventListener('click', spin);
  dom.resetBtn.addEventListener('click', reset);
  dom.chatOptions.addEventListener('click', handleChatChoice);
  dom.chatThread.addEventListener('click', handleChatChoice);
  dom.chatRestart.addEventListener('click', resetChat);
  dom.languageBtn.addEventListener('click', () => {
    language = language === 'en' ? 'ar' : 'en';
    saveLanguagePreference();
    applyLanguage();
  });
  applyLanguage();
  document.body.classList.add('is-ready');
}

init();
