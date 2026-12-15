import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deck,
  frenchKey,
  match,
  readPrefix,
  Round,
  saveRecord,
} from '../../assets/games/fables/rules.js';

globalThis.window = {};
await import('../../assets/games/fables/words.js');
const { WORDS } = window;
const prefs = { level: 'auto', mode: 'learn', pace: 'normal' };
const get = (fr) => WORDS.find((w) => w.fr === fr);
const type = (game, text) => [...text].map((k) => game.key(k)).at(-1);
const ascii = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}| /gu, '')
    .replaceAll('œ', 'oe')
    .replaceAll('’', "'");

test('Every French prompt has a unique clue, can be typed and cannot swallow a longer answer', () => {
  assert.equal(WORDS.length, 216);
  assert.equal(new Set(WORDS.map((w) => w.en)).size, WORDS.length);
  for (const w of WORDS) {
    if (/^(?:l’|le |la |les |une? )/.test(w.fr)) assert.match(w.gender, /^[mf]$/);
    const folded = ascii(w.fr);
    assert.ok(!WORDS.some((other) => other !== w && ascii(other.fr).startsWith(folded)), w.fr);
    for (const raw of [w.fr, folded, w.fr.toUpperCase()]) {
      const game = new Round([[w]], { ...prefs, shortcuts: raw === folded });
      for (const key of raw) assert.ok(frenchKey.test(key), key);
      const event = type(game, raw);
      assert.equal(event.kind, 'clear', w.fr);
      assert.equal(event.record.clean, true, w.fr);
      assert.equal(event.record.w.fr, w.fr);
    }
  }
});

test('Elisions and hyphens are required. Accents and œ have optional keyboard shortcuts', () => {
  assert.equal(match('l’école', 'lecole'), -1);
  assert.equal(match('l’école', "L'ÉCOLE", false), 7);
  assert.equal(match('l’école', "l'ecole", false), -1);
  assert.deepEqual(readPrefix('l’école', "L'ec"), { progress: 4, text: 'l’éc' });
  assert.equal(match('où es-tu', 'ouestu'), -1);
  assert.equal(match('où es-tu', 'oues-tu'), 8);
  assert.equal(match('où es-tu', 'oùes-tu', false), 8);
  assert.equal(match('ça va', 'ça va'.normalize('NFD'), false), 5);
  assert.equal(match('ça va', 'ca va', false), -1);
  assert.equal(match('l’œuf', "l'oeuf", false), -1);
  assert.deepEqual(readPrefix('l’œuf', "l'o"), { progress: 2, text: 'l’o' });
  const game = new Round([[get('l’œuf')]], prefs);
  type(game, "l'oe");
  game.key('Backspace');
  assert.equal(game.buffer, "l'o");
  assert.equal(game.key('u').kind, 'error');
  assert.equal(type(game, 'euf').kind, 'clear');
});

test('Missing or repeated spaces do not alter French display, score or clean streak', () => {
  const phrase = 's’il vous plaît';
  const score = type(new Round([[get(phrase)]], prefs), phrase).value;
  for (const input of ["s'ilvousplait", 's’il  vousplait', "s'il vous plaît"]) {
    const game = new Round([[get(phrase)]], prefs);
    game.key(' ');
    game.step(120);
    assert.ok(game.waiting);
    const result = type(game, input);
    assert.ok(result.record.clean);
    assert.equal(result.value, score);
  }
  assert.equal(readPrefix(phrase, "s'ilvousplaî").text, 's’il vous plaî');
});

test('The first book teaches the three stories, then makes space for review and unseen words', () => {
  const first = deck(WORDS, prefs, {});
  const names = first.map((wave) => wave.map((w) => w.fr));
  assert.deepEqual(names[0], ['le renard', 'le corbeau', 'le fromage', 'le bec', 'la branche']);
  assert.deepEqual(names[1].slice(0, 3), ['le lièvre', 'la tortue', 'la course']);
  assert.deepEqual(names[2].slice(0, 4), ['le rat', 'la fourmi', 'la forêt', 'le filet']);
  assert.equal(names[2].at(-1), 'le lion');
  const stats = Object.fromEntries(names.flat().map((fr) => [fr, { seen: 1 }]));
  stats['le fromage'].review = true;
  const replay = deck(WORDS, prefs, stats);
  assert.ok(replay[0].includes(get('le fromage')));
  assert.ok(replay.every((wave) => wave.some((w) => !stats[w.fr])));
});

test('All paces and levels complete three chapters with a solo lion finale', () => {
  for (const pace of ['calm', 'normal', 'fast']) {
    for (const level of ['auto', '1', '2', '3']) {
      const settings = { ...prefs, pace, level };
      const waves = deck(WORDS, settings, {});
      assert.deepEqual(
        waves.map((wave) => wave.length),
        [5, 7, 9],
      );
      assert.equal(new Set(waves.flat().map((w) => w.fr)).size, 21);
      const game = new Round(waves, settings);
      const cast = new Set();
      for (const [index, wave] of waves.entries()) {
        if (index) game.next();
        assert.ok(wave.every((w) => w.level === (level === 'auto' ? index + 1 : Number(level))));
        for (let i = 0; i < wave.length; i++) {
          if (!game.targets.length) game.step(1);
          const target = game.targets.at(-1);
          cast.add(target.type);
          for (const key of ['type', 'lane']) {
            assert.equal(new Set(game.targets.map((t) => t[key])).size, game.targets.length);
          }
          if (index === 2 && i === 8) {
            assert.equal(target.type, 5);
            assert.equal(target.lane, 0);
            assert.equal(game.targets.length, 1);
          }
          assert.equal(type(game, target.word).kind, 'clear');
        }
        assert.equal(game.phase, index === 2 ? 'won' : 'between');
      }
      if (level === 'auto') assert.equal(cast.size, 7);
      assert.equal(game.lives, 3);
    }
  }
});

test('Waiting for voice pauses approach and an unrelated timeout keeps the typed prefix', () => {
  const game = new Round([[get('le renard')], [get('la tortue'), get('la course')]], prefs);
  type(game, 'lerenard');
  game.next();
  type(game, 'laco');
  const before = game.targets[0].progress;
  game.step(90, true);
  assert.equal(game.targets[0].progress, before);
  game.targets[0].progress = 0.999;
  assert.equal(game.step(0.1).record.w.fr, 'la tortue');
  assert.equal(game.lives, 2);
  assert.equal(game.buffer, 'laco');
  assert.equal(type(game, 'urse').kind, 'clear');
});

test('A hinted answer returns to the wordbook until a clean untimed recall', () => {
  const stats = {};
  for (const hint of [true, false]) {
    const game = new Round([[get('la forêt')]], prefs, true);
    game.step(1200);
    assert.equal(game.mode, 'recall');
    if (hint) assert.equal(game.key('?').kind, 'hint');
    saveRecord(stats, type(game, 'laforet').record);
    assert.equal(stats['la forêt'].review, hint);
    assert.equal(game.score, 0);
  }
  assert.deepEqual(stats['la forêt'], { seen: 2, correct: 1, review: false });
});
