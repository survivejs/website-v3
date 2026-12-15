const alternatives = { ä: 'ae', ö: 'oe' };

// Keep progress in displayed characters and the buffer in actual keystrokes.
// Reinsert skipped separators only in the display so Backspace undoes one key.
export function readPrefix(word, raw, shortcuts = true) {
  word = word.toLowerCase();
  raw = raw.toLowerCase();
  let i = 0,
    j = 0,
    text = '';
  while (i < word.length && j < raw.length) {
    const c = word[i];
    if (c === ' ') {
      if (raw[j] === ' ') j++;
      text += ' ';
    } else if (raw[j] === c) {
      text += raw[j++];
    } else {
      const alt = shortcuts && alternatives[c];
      if (!alt || raw[j] !== alt[0]) return null;
      text += raw[j++];
      // A partial shortcut remains valid without highlighting the letter yet.
      if (j === raw.length) break;
      if (raw[j] !== alt[1]) return null;
      text += raw[j++];
    }
    i++;
  }
  return j === raw.length ? { progress: i, text } : null;
}

export function match(word, raw, shortcuts = true) {
  return readPrefix(word, raw, shortcuts)?.progress ?? -1;
}

export function shuffled(items) {
  let copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function deck(words, options, stats) {
  let used = new Set();
  return [5, 7, 9].map((size, i) => {
    const level = options.level === 'auto' ? i + 1 : Number(options.level);
    const pool = shuffled(words.filter((w) => w.level === level && !used.has(w.fi)));
    const missed = pool.filter((w) => stats[w.fi]?.review);
    const unseen = pool.filter((w) => !stats[w.fi]);
    // Keep at least one piece of Finnish culture in each wave.
    const stories = pool.filter((w) => ['Folklore', 'Culture'].includes(w.category));
    const motif = ['seppä', 'kantele', 'Väinämöinen'][i];
    const cultural =
      stories.find((w) => w.fi === motif && !stats[w.fi]) ||
      stories.find((w) => !stats[w.fi]) ||
      stories[0];
    const priority = [
      ...new Set([...missed.slice(0, 2), ...(cultural ? [cultural] : []), ...unseen, ...pool]),
    ].slice(0, size);
    let list = shuffled(priority);
    if (i === 0 && level === 1) {
      // Start new learners with a familiar, short word.
      let first =
        pool.find((w) => w.fi === 'hei' && !stats[w.fi]) || list.find((w) => w.fi.length < 6) || list[0];
      list = [...new Set([first, ...(cultural ? [cultural] : []), ...list])].slice(0, size);
    }
    for (const w of list) used.add(w.fi);
    return list;
  });
}

// Game time advances only when the caller steps the round. All feedback,
// storage and rendering live outside this class.
export class Round {
  constructor(waves, settings, review = false) {
    this.waves = waves;
    this.settings = { ...settings };
    this.review = review;
    this.mode = review ? 'recall' : settings.mode;
    this.lives = 3;
    this.score = 0;
    this.streak = 0;
    this.history = [];
    this.index = -1;
    this.next();
  }
  next() {
    this.index++;
    this.buffer = '';
    this.list = this.waves[this.index];
    this.dealt = 0;
    this.done = 0;
    this.targets = [];
    this.phase = 'active';
    this.last = this.index === this.waves.length - 1;
    this.limit = this.review
      ? 1
      : { calm: [1, 1, 1], normal: [1, 2, 3], fast: [2, 3, 3] }[this.settings.pace][this.index];
    this.waiting = this.index === 0 && !this.review;
    // Open later waves with a group, then stagger reinforcements.
    this.spawn();
    if (this.index > 0) {
      for (let i = 1; i < this.limit; i++) this.spawn();
      this.targets.forEach((o, i) => (o.progress = 0.075 * (this.limit - i - 1)));
    }
  }
  spawn() {
    if (this.dealt >= this.list.length || this.targets.length >= this.limit) return;
    const w = this.list[this.dealt++];
    const lanes = this.limit === 1 ? [0] : this.limit === 2 ? [-1, 1] : [0, -1, 1];
    const start = this.limit === 1 ? 0 : (this.dealt - 1) % lanes.length;
    const lane = lanes
      .slice(start)
      .concat(lanes.slice(0, start))
      .find((n) => !this.targets.some((t) => t.lane === n));
    // Whenever possible the Finnish name is carried by the animal itself.
    const preferred = ['kettu', 'karhu', 'pöllö'].indexOf(w.fi);
    let type = preferred >= 0 ? preferred : (this.dealt - 1 + this.index) % 3;
    while (this.targets.some((t) => t.type === type)) type = (type + 1) % 3;
    const word = w.fi;
    const factor =
      { calm: 1.55, normal: 1, fast: 0.63 }[this.settings.pace] * (this.mode === 'recall' ? 1.52 : 1);
    const duration = (6.6 + word.length * 0.67 - this.index * 0.76) * factor;
    this.targets.push({
      w,
      word,
      type,
      lane,
      age: 0,
      hint: false,
      mistakes: 0,
      progress: this.review ? 0.16 : 0,
      duration,
    });
    this.gap = (2.65 - this.index * 0.44) * factor;
  }
  matching(raw = this.buffer) {
    return this.targets
      .filter((t) => match(t.word, raw, this.settings.shortcuts) >= 0)
      .sort((a, b) => b.progress - a.progress);
  }
  key(k) {
    if (this.phase !== 'active' || !this.targets.length) return;
    if (k === 'Backspace') {
      this.buffer = this.buffer.slice(0, -1);
      return { kind: 'edit' };
    }
    if (k === '?' && this.mode === 'recall') {
      const target = this.matching().find((t) => !t.hint) || this.targets.find((t) => !t.hint);
      if (!target) return;
      target.hint = true;
      this.streak = 0;
      return { kind: 'hint', target };
    }
    if (!/^[a-zäö ]$/i.test(k)) return;
    if (k === ' ' && !this.buffer) return;
    const raw = this.buffer + k.toLowerCase();
    const matches = this.matching(raw);
    if (!matches.length) {
      // A stray or repeated space should never break a streak.
      if (k === ' ') return;
      const target = this.matching()[0];
      if (!target) return;
      target.mistakes++;
      this.streak = 0;
      return { kind: 'error', target };
    }
    this.waiting = false;
    this.buffer = raw;
    const full = matches.find((t) => match(t.word, raw, this.settings.shortcuts) === t.word.length);
    if (full) return this.resolve(full, true);
    return { kind: 'letter', target: matches[0] };
  }
  resolve(t, success) {
    const clean = success && !t.hint && !t.mistakes;
    if (clean) this.streak++;
    else this.streak = 0;
    const value =
      success && !this.review
        ? Math.round(
            (50 +
              t.word.length * 8 +
              Math.max(0, Math.round((1 - t.progress) * 40)) +
              Math.min(10, this.streak) * 5) *
              (this.mode === 'recall' && !t.hint ? 2 : 1),
          )
        : 0;
    this.score += value;
    if (!success) this.lives--;
    const record = { w: t.w, success, clean, hint: t.hint, mistakes: t.mistakes, wave: this.index };
    this.history.push(record);
    this.targets.splice(this.targets.indexOf(t), 1);
    this.done++;
    if (success || !this.matching().length) this.buffer = '';
    if (!this.lives) this.phase = 'lost';
    else if (this.done === this.list.length) this.phase = this.last ? 'won' : 'between';
    if (!this.targets.length) this.gap = this.review ? 1.12 : 0.32;
    else if (this.gap < 0.46) this.gap = 0.46;
    return { kind: success ? 'clear' : 'hurt', target: t, value, record };
  }
  step(dt, clockPaused = false) {
    if (this.phase !== 'active') return;
    // Finish the entrance animation even during a microphone permission prompt.
    for (let t of this.targets) t.age += dt;
    if (this.waiting || clockPaused) return;
    this.gap -= dt;
    if (!this.review) {
      for (let t of this.targets) {
        t.progress += dt / t.duration;
        if (t.progress >= 1) return this.resolve(t, false);
      }
    }
    if (this.gap <= 0 && this.targets.length < this.limit && this.dealt < this.list.length) {
      this.spawn();
      return { kind: 'spawn' };
    }
  }
}

export function saveRecord(stats, record) {
  const key = record.w.fi;
  const entry = (stats[key] ??= { seen: 0, correct: 0 });
  entry.seen++;
  if (record.clean) entry.correct++;
  entry.review = !record.clean;
}
