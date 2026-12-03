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

const wheel = createWheel(dom.svg, COLOR_OPTIONS);
const confetti = createConfetti(dom.confetti);
const byId = new Map(COLOR_OPTIONS.map((c) => [c.id, c]));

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

const STYLE_REASONS = {
  black: 'Your answers lean toward a sleek, understated look that pairs easily with everything.',
  silver: 'Your answers lean toward a polished, classic finish that feels bright and versatile.',
  glacier: 'Your answers lean toward a calm, fresh look with a cool hint of color.',
  burgundy: 'Your answers lean toward a richer, more expressive finish that stands out with confidence.',
};

let chatStep = 0;
let chatScores = Object.fromEntries(COLOR_OPTIONS.map((color) => [color.id, 0]));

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
  dom.resultEyebrow.textContent = source === 'spin' ? 'The wheel has chosen' : 'Your selection';
  dom.resultName.textContent = color.name;
  dom.resultTagline.textContent = color.tagline;
  dom.resultDesc.textContent = color.description;
  restartAnimation(dom.result, 'is-revealing');
  restartAnimation(dom.phones, 'is-changing');
}

function showIdleResult() {
  dom.result.dataset.state = 'idle';
  dom.result.classList.remove('is-revealing');
  dom.resultEyebrow.textContent = 'Ready when you are';
  dom.resultName.textContent = 'Find your finish';
  dom.resultTagline.textContent = '';
  dom.resultDesc.textContent =
    'Spin the wheel for a random pick, or choose a finish below. The iPhone preview updates instantly.';
}

function updateRadios(id) {
  dom.swatches.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.checked = input.value === id;
  });
}

function updateCounter() {
  dom.spinCount.textContent = String(state.history.length);
  restartAnimation(dom.spinCount, 'is-bumped');
}

function showHistoryNotice(message = '') {
  dom.historyNotice.textContent = message;
  dom.historyNotice.hidden = !message;
}

function renderHistory() {
  const total = state.history.length;
  dom.historyCount.textContent = `${total} saved`;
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
    name.textContent = color?.name ?? record.colorId;
    finish.append(swatch, name);

    const time = document.createElement('time');
    time.className = 'history__time';
    time.dateTime = record.spunAt;
    time.textContent = new Intl.DateTimeFormat(undefined, {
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
    button.textContent = `Preview ${action.name}`;
    bubble.appendChild(button);
  }
  item.appendChild(bubble);
  dom.chatThread.appendChild(item);
  item.scrollIntoView({ block: 'nearest' });
}

function showChatQuestion() {
  const question = STYLE_QUESTIONS[chatStep];
  dom.chatProgress.textContent = `Question ${chatStep + 1} of ${STYLE_QUESTIONS.length}`;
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
  const runnerUp = ranked.find((entry) => entry.color.id !== color.id);
  const margin = recommendation.percentage - runnerUp.percentage;
  const confidence = margin >= 20 ? 'Clear preference' : margin >= 8 ? 'Good fit' : 'Close call';
  dom.chatProgress.textContent = 'Your style match';
  const analysisText =
    margin === 0
      ? `Your answers tie ${color.name} with ${runnerUp.color.name}. ${STYLE_REASONS[color.id]}`
      : `${color.name} leads ${runnerUp.color.name} by ${margin} points. ${STYLE_REASONS[color.id]}`;

  const analytics = document.createElement('div');
  analytics.className = 'chat-analytics';
  const summary = document.createElement('p');
  summary.className = 'chat-analytics__summary';
  summary.textContent = `${confidence}. ${analysisText} ${runnerUp.color.name} scores ${runnerUp.percentage}%.`;
  analytics.appendChild(summary);

  const heading = document.createElement('p');
  heading.className = 'chat-analytics__label';
  heading.textContent = 'Match scores from your answers';
  analytics.appendChild(heading);
  const list = document.createElement('ul');
  list.className = 'chat-scores';
  ranked.forEach(({ color: option, percentage }) => {
    const item = document.createElement('li');
    item.className = 'chat-score';
    const label = document.createElement('span');
    label.className = 'chat-score__name';
    label.textContent = option.name;
    const track = document.createElement('span');
    track.className = 'chat-score__track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', `${option.name} match`);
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
    value.textContent = `${percentage}%`;
    item.append(label, track, value);
    list.appendChild(item);
  });
  analytics.appendChild(list);

  addChatMessage(
    `Based on your six style preferences, I’d suggest ${color.name}. This is a preference match for fun, not a personality test.`,
    'assistant',
    color
  );
  dom.chatThread.lastElementChild.querySelector('.chat-message__bubble').appendChild(analytics);
  dom.chatOptions.replaceChildren();
  dom.chatRestart.hidden = false;
  announce(`Finish Finder recommends ${color.name}.`);
}

function resetChat() {
  chatStep = 0;
  chatScores = Object.fromEntries(COLOR_OPTIONS.map((color) => [color.id, 0]));
  dom.chatThread.replaceChildren();
  dom.chatProgress.textContent = `Question 1 of ${STYLE_QUESTIONS.length}`;
  dom.chatRestart.hidden = true;
  addChatMessage('Not sure which finish fits? I’ll compare six style preferences and show how each color matches.', 'assistant');
  showChatQuestion();
}

function handleChatChoice(event) {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  if (target.dataset.finishId) {
    selectManually(target.dataset.finishId);
    return;
  }
  if (target.dataset.optionIndex === undefined) return;

  const question = STYLE_QUESTIONS[chatStep];
  const choice = question.options[Number(target.dataset.optionIndex)];
  if (!choice) return;
  addChatMessage(choice.label, 'user');
  Object.entries(choice.scores).forEach(([id, score]) => {
    chatScores[id] += score;
  });
  chatStep += 1;
  dom.chatOptions.replaceChildren();
  if (chatStep < STYLE_QUESTIONS.length) showChatQuestion();
  else finishChat();
}

function updateLastResult(color) {
  if (!color) {
    dom.lastResult.textContent = '—';
    dom.lastResult.style.removeProperty('--dot');
    dom.lastResult.classList.remove('has-dot');
    return;
  }
  dom.lastResult.textContent = color.name;
  dom.lastResult.style.setProperty('--dot', color.swatch);
  dom.lastResult.classList.add('has-dot');
}

function updateSpinLabel() {
  dom.spinLabel.textContent = state.spinning ? 'Spinning…' : state.hasSpun ? 'Spin Again' : 'Spin the Wheel';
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
  applyFinish(color);
  showResult(color, source);
  wheel.setHighlight(COLOR_OPTIONS.indexOf(color));
}

async function spin() {
  if (state.spinning) return;
  sound.unlock();
  confetti.clear();
  setBusy(true);
  wheel.setHighlight(null);
  announce('Spinning the wheel…');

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
    showHistoryNotice(`Existing history could not be loaded, so this spin was not saved. ${historyLoadError.message}`);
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
      showHistoryNotice(error.message);
    }
  }
  updateLastResult(landed);
  celebrate(landed);
  announce(
    saveError
      ? `The wheel landed on ${landed.name}, but the spin was not saved.`
      : `The wheel landed on ${landed.name}. ${landed.tagline}.`
  );
}

function selectManually(id) {
  if (state.spinning || !byId.has(id)) return;
  sound.unlock();
  const color = byId.get(id);
  select(id, 'manual');
  announce(`${color.name} selected. ${color.tagline}.`);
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
  applyFinish(COLOR_OPTIONS[0]);
  showIdleResult();
  restartAnimation(dom.phones, 'is-changing');
  const diff = mod(-mod(state.rotation, 360) + 180, 360) - 180;
  animateRotation(state.rotation + diff, RESET_DURATION, easeInOutCubic).then((ok) => {
    if (ok) setRotation(0);
  });
  announce('Wheel reset. Saved spin history kept.');
}

/* ---------- Setup ---------- */
function renderSwatches() {
  const fragment = document.createDocumentFragment();
  COLOR_OPTIONS.forEach((color) => {
    const label = document.createElement('label');
    label.className = 'swatch';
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
    name.textContent = color.name;

    const desc = document.createElement('span');
    desc.className = 'swatch__tagline';
    desc.id = `swatch-desc-${color.id}`;
    desc.textContent = color.tagline;

    label.append(input, chip, name, desc);
    fragment.appendChild(label);
  });
  dom.swatches.replaceChildren(fragment);

  dom.swatches.addEventListener('change', (event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.checked) selectManually(input.value);
  });
}

function setupSoundToggle() {
  const render = () => {
    dom.soundBtn.setAttribute('aria-pressed', String(sound.enabled));
    dom.soundBtn.title = sound.enabled ? 'Mute sound effects' : 'Turn sound effects on';
  };
  dom.soundBtn.addEventListener('click', () => {
    sound.setEnabled(!sound.enabled);
    render();
    announce(sound.enabled ? 'Sound effects on' : 'Sound effects muted');
  });
  render();
}

function setupScreenDate() {
  try {
    dom.screenDate.textContent = new Intl.DateTimeFormat('en-US', {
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
  if (historyLoadError) showHistoryNotice(historyLoadError.message);
  updateSpinLabel();

  dom.spinBtn.addEventListener('click', spin);
  dom.resetBtn.addEventListener('click', reset);
  dom.chatOptions.addEventListener('click', handleChatChoice);
  dom.chatThread.addEventListener('click', handleChatChoice);
  dom.chatRestart.addEventListener('click', resetChat);
  document.body.classList.add('is-ready');
}

init();
