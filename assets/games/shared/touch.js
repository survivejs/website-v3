// Keep the two French layers the same height so the targets never jump.
export function frenchRows(short, accents = false) {
  if (accents) {
    return short
      ? [
          [...'àâäæéèêëç', 'Backspace'],
          [...'îïôöœùûüÿ'],
          ['Letters', "'", '-', ' ', '?'],
        ]
      : [
          [...'àâäæç'],
          [...'éèêëîï'],
          [...'ôöœùûüÿ', 'Backspace'],
          ['Letters', ' ', '?'],
        ];
  }
  return short
    ? [
        [...'azertyuiop', 'Backspace'],
        [...'qsdfghjklm', "'"],
        ['Accents', ...'wxcvbn', '-', ' ', '?'],
      ]
    : [
        [...'azertyuiop'],
        [...'qsdfghjklm'],
        [...'wxcvbn', "'", '-', 'Backspace'],
        ['Accents', ' ', '?'],
      ];
}

// The letter pad uses the same key handler as physical keys. It never needs a
// focused text input, so it leaves the whole game visible in mobile Safari.
export function makeKeyboard(language, settings, accept) {
  const byId = (id) => document.getElementById(id);
  const root = byId('game'),
    typing = byId('typing'),
    message = byId('message');
  const pad = document.createElement('div');
  pad.id = 'keypad';
  pad.setAttribute('role', 'group');
  const name = { de: 'German', fi: 'Finnish', fr: 'French' }[language];
  pad.setAttribute('aria-label', name + ' keyboard');
  typing.append(pad);
  const isPhone = matchMedia('(max-width: 600px), (max-width: 1000px) and (max-height: 500px)');
  const isShort = matchMedia('(orientation: landscape) and (max-height: 600px)');
  const german = language === 'de';
  let lastKind = '';
  const labels = { Backspace: '⌫', ' ': 'space', '?': '?  Hint', Accents: 'éç', Letters: 'ABC' };
  const names = { ' ': 'Space', '?': 'Hint' };
  function configure() {
    const visible = settings.keypad === 'on' || (settings.keypad !== 'off' && isPhone.matches);
    const compact = visible || isPhone.matches;
    const short = isShort.matches;
    const kind = [visible, compact, short].join('-');
    if (kind === lastKind) return;
    lastKind = kind;
    root.classList.toggle('compact', compact);
    root.classList.toggle('pad-on', visible);
    pad.hidden = !visible;
    if (compact) typing.prepend(message);
    else typing.before(message);
    if (!visible) return pad.replaceChildren();
    pad.className = name.toLowerCase() + (short ? ' short' : '');
    if (language === 'fr') return drawKeys(frenchRows(short));
    const rows = short
      ? [
          [...'qwertyuiop', ...(german ? ['ü'] : []), 'Backspace'],
          [...'asdfghjklöä', ...(german ? ['ß'] : [])],
          [...'zxcvbnm', ...(german ? [' '] : []), '?'],
        ]
      : [
          [...'qwertyuiop'],
          [...'asdfghjkl'],
          [...'zxcvbnm', 'Backspace'],
          [...(german ? 'üöäß' : 'öä'), ...(german ? [' '] : []), '?'],
        ];
    drawKeys(rows);
  }
  function drawKeys(rows) {
    pad.replaceChildren();
    for (const keys of rows) {
      const row = document.createElement('div');
      row.className = 'key-row';
      for (const key of keys) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.key = key;
        button.setAttribute('aria-label', names[key] || key);
        button.textContent = labels[key] || key;
        if (labels[key]) button.classList.add('command');
        if (language === 'fr' ? key === 'Accents' : 'äöüß'.includes(key)) button.classList.add('special');
        row.append(button);
      }
      pad.append(row);
    }
    update();
  }
  function update() {
    const hint = pad.querySelector('[data-key="?"]');
    if (hint) {
      hint.hidden = byId('hint').hidden;
      hint.disabled = byId('hint').disabled;
    }
  }
  function press(event) {
    const button = event.target.closest('button');
    if (!button || button.disabled || button.hidden || pad.hidden) return;
    const key = button.dataset.key;
    if (language === 'fr' && (key === 'Accents' || key === 'Letters' || /^[à-ÿœ]$/.test(key))) {
      // One accented character returns to AZERTY, just like a single Shift.
      const focused = document.activeElement === button;
      const accents = key === 'Accents';
      drawKeys(frenchRows(isShort.matches, accents));
      if (focused) pad.querySelector(accents ? '[data-key="Letters"]' : '[data-key="Accents"]').focus();
      if (!labels[key]) accept(key);
      return;
    }
    // Each finger fires independently, including quick double letters.
    button.classList.add('pressed');
    clearTimeout(button.flash);
    button.flash = setTimeout(() => button.classList.remove('pressed'), 105);
    accept(key);
  }
  pad.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    press(event);
  });
  // Assistive activation produces clicks without a preceding pointer press.
  pad.addEventListener('click', (event) => {
    if (event.detail === 0) press(event);
  });
  pad.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('resize', configure);
  configure();
  return { configure, update };
}

// Measure the space between the controls and keyboard only on layout changes.
export function phoneStage() {
  const el = (id) => document.getElementById(id);
  const root = el('game'),
    play = el('play'),
    typing = el('typing');
  let dirty = true,
    bounds;
  const invalidate = () => {
    dirty = true;
  };
  window.addEventListener('resize', invalidate);
  const observer = new ResizeObserver(invalidate);
  for (const node of [root, play, typing, el('vitals'), el('wave')]) observer.observe(node);
  return function viewport() {
    if (!root.classList.contains('compact')) return null;
    if (!dirty) return bounds;
    dirty = false;
    const head = Math.max(
      el('pause').getBoundingClientRect().bottom,
      el('vitals').getBoundingClientRect().bottom,
      el('wave').querySelector('.track').getBoundingClientRect().bottom,
    );
    const narrow = root.clientWidth < 600;
    const gap = root.clientHeight < 390 ? 3 : 8;
    const top = head + gap,
      bottom = typing.getBoundingClientRect().top - gap;
    const width = el('tags').clientWidth;
    const line = el('input-line').getBoundingClientRect();
    bounds = {
      top,
      bottom,
      height: bottom - top,
      width,
      inset: (root.clientWidth - width) / 2,
      narrow,
      line: line.y + line.height / 2,
    };
    return bounds;
  };
}

// Spread the labels across three lanes in landscape. A narrow portrait
// screen uses a triangle so two long translations need only share one row.
export function placeTarget(box, target, waveLimit, progress, phase, headFactor) {
  const narrow = box.narrow;
  const triangle = narrow && waveLimit === 3;
  const lane = target.lane,
    single = waveLimit === 1;
  const h = triangle ? box.height * 0.5 : box.height;
  const y = box.top + (triangle && lane !== 0 ? h : 0);
  const lanes = narrow ? 0.246 : waveLimit === 2 ? 0.205 : 0.322;
  const px =
    box.inset +
    box.width * (0.5 + lane * lanes) +
    Math.sin(phase * 0.58) * Math.min(box.width * 0.004, h * 0.015);
  const label = target.tag.offsetHeight;
  const available = Math.max(8, h - label - 7);
  const cap = single ? 0.237 : narrow ? 0.143 : 0.109;
  const rMax = Math.min(box.width * cap, available / (headFactor + 1.41));
  const r = rMax * (0.59 + 0.41 * progress);
  const idle = Math.min(available * 0.017, 3) * Math.sin(phase);
  const py = y + label + 5 + available * 0.5 + r * (headFactor - 1.36) * 0.5 + idle;
  const tagY = Math.max(y + label, py - r * headFactor - 6);
  return { r, px, py, tagY };
}
