export const frenchKey = /^[a-zàâäæçéèêëîïôöœùûüÿ ’‘ʼ'-]$/i;
const ligatures = { œ: 'oe', æ: 'ae' };

function normalize(text) {
  return text.toLowerCase().normalize('NFC').replace(/['‘ʼ]/g, '’');
}

// The buffer keeps physical keystrokes, while progress counts French letters.
// A typed o before the e of œ is editable but does not yet reveal that letter.
export function readPrefix(word, raw, shortcuts = true) {
  word = normalize(word);
  raw = normalize(raw);
  let progress = 0,
    j = 0;
  while (j < raw.length && progress < word.length) {
    const letter = word[progress];
    if (letter === raw[j]) {
      j++;
    } else if (letter !== ' ') {
      if (!shortcuts) return null;
      const plain = ligatures[letter] || letter.normalize('NFD')[0];
      if (plain[0] !== raw[j++]) return null;
      if (plain.length === 2) {
        if (j === raw.length) return { progress, text: word.slice(0, progress) + plain[0] };
        if (plain[1] !== raw[j++]) return null;
      }
    }
    progress++;
  }
  return j === raw.length ? { progress, text: word.slice(0, progress) } : null;
}

export function match(word, raw, shortcuts = true) {
  return readPrefix(word, raw, shortcuts)?.progress ?? -1;
}

export function shuffled(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Each chapter has story words for all three difficulty settings. Reserve the
// later chapters' words when playing the whole book at a single level.
const stories = [
  [
    ['le renard', 'le corbeau', 'le fromage', 'le bec', 'la branche'],
    ['la voix', 'la plume', 'chanter'],
    ['la flatterie', 'écouter', 'le déjeuner'],
  ],
  [
    ['le pas', 'vite', 'aller'],
    ['le lièvre', 'la tortue', 'la course', 'courir', 'gagner'],
    ['la patience', 'la victoire', 'doucement'],
  ],
  [
    ['le roi', 'la patte', 'l’arbre'],
    ['le piège', 'la corde', 'aider'],
    ['le rat', 'la fourmi', 'la forêt', 'le filet', 'le lion'],
  ],
];

export function deck(words, options, stats) {
  const used = new Set();
  const levels = stories.map((_, i) => (options.level === 'auto' ? i + 1 : Number(options.level)));
  const chapters = stories.map((story, i) => story[levels[i] - 1]);
  return [5, 7, 9].map((size, i) => {
    const reserved = new Set(chapters.slice(i + 1).flat());
    const pool = shuffled(
      words.filter((w) => w.level === levels[i] && !used.has(w.fr) && !reserved.has(w.fr)),
    );
    const story = chapters[i].map((fr) => pool.find((w) => w.fr === fr)).filter(Boolean);
    const missed = pool.filter((w) => stats[w.fr]?.review);
    const unseen = pool.filter((w) => !stats[w.fr]);
    const fresh = story.filter((w) => !stats[w.fr]);
    // The opening run teaches the words in the illustration. Later runs mix
    // familiar story characters with missed entries and new vocabulary.
    const lead = fresh.length ? fresh : shuffled(story).slice(0, 1);
    const lion = story.find((w) => w.fr === 'le lion');
    const chosen = [...new Set([...lead, ...missed.slice(0, 2), ...unseen, ...pool])]
      .filter((w) => w !== lion)
      .slice(0, lion ? size - 1 : size);
    const list = [
      ...chosen.filter((w) => lead.includes(w)),
      ...shuffled(chosen.filter((w) => !lead.includes(w))),
    ];
    if (lion) list.push(lion);
    for (const w of list) used.add(w.fr);
    return list;
  });
}

const animals = ['le renard', 'le corbeau', 'la tortue', 'le lièvre', 'la fourmi', 'le lion', 'le rat'];
const casts = [
  [0, 1, 0, 1, 4],
  [3, 2, 4],
  [6, 4, 2, 1, 3, 0],
];
const timing = [1, 0.96, 1.18, 0.88, 1, 1.08, 1];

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
    // Give the lion the stage to himself for the last word of the book.
    const finale = !this.review && this.index === 2 && this.dealt === this.list.length - 1;
    if (finale && this.targets.length) return;
    if (finale) this.limit = 1;
    const w = this.list[this.dealt++];
    const lanes = this.limit === 1 ? [0] : this.limit === 2 ? [-1, 1] : [0, -1, 1];
    const start = this.limit === 1 ? 0 : (this.dealt - 1) % lanes.length;
    const lane = lanes
      .slice(start)
      .concat(lanes.slice(0, start))
      .find((n) => !this.targets.some((t) => t.lane === n));
    const cast = casts[this.index];
    const name = animals.indexOf(w.fr);
    const preferred = finale ? 5 : name >= 0 ? name : cast[(this.dealt - 1) % cast.length];
    const type = [preferred, ...cast].find((id) => !this.targets.some((t) => t.type === id));
    const word = w.fr;
    const factor =
      { calm: 1.55, normal: 1, fast: 0.63 }[this.settings.pace] * (this.mode === 'recall' ? 1.52 : 1);
    const duration = (6.6 + word.length * 0.67 - this.index * 0.76) * factor * timing[type];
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
    return true;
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
    if (!frenchKey.test(k)) return;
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
    if (this.gap <= 0 && this.spawn()) return { kind: 'spawn' };
  }
}

export function saveRecord(stats, record) {
  const key = record.w.fr;
  const entry = (stats[key] ??= { seen: 0, correct: 0 });
  entry.seen++;
  if (record.clean) entry.correct++;
  entry.review = !record.clean;
}
