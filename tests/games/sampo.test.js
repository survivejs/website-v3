import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deck, match, readPrefix, Round, saveRecord } from '../../assets/games/sampo/rules.js';

globalThis.window = {};
await import('../../assets/games/sampo/words.js');
const { WORDS } = window;
const prefs = { level: 'auto', mode: 'learn', pace: 'normal', shortcuts: true };
const get = (fi) => WORDS.find((w) => w.fi === fi);
const ascii = (s) => s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe');
const type = (game, s) => [...s].map((k) => game.key(k)).at(-1);
const cultural = (w) => ['Culture', 'Folklore'].includes(w.category);

function variants(fi) {
  // The keyboard may support one Finnish vowel directly but not the other.
  return [...fi.toLowerCase()].reduce(
    (prefixes, c) =>
      prefixes.flatMap((p) => [...new Set(c === ' ' ? [c, ''] : [c, ascii(c)])].map((end) => p + end)),
    [''],
  );
}

function until(game, condition) {
  let limit = 4000;
  while (!condition(game) && --limit) game.step(0.04);
  assert.ok(limit > 0, 'Game should advance');
}

test('All Finnish targets, capitals and mixed keyboard spellings complete unambiguously', () => {
  assert.equal(WORDS.length, 216);
  assert.equal(new Set(WORDS.map((w) => w.en)).size, WORDS.length);
  const spellings = WORDS.flatMap((w) => variants(w.fi).map((text) => ({ w, text })));
  for (const { w, text } of spellings) {
    assert.ok(!spellings.some((v) => v.w !== w && v.text.startsWith(text)), w.fi);
    for (const raw of new Set([w.fi, text, text.toUpperCase()])) {
      assert.equal(match(w.fi, raw), w.fi.length);
      for (let i = 0; i < raw.length; i++) {
        const progress = match(w.fi, raw.slice(0, i));
        assert.ok(progress >= 0 && progress < w.fi.length, raw);
      }
      const game = new Round([[w]], prefs);
      const event = type(game, raw);
      assert.equal(event.kind, 'clear');
      assert.equal(event.record.clean, true);
      assert.equal(event.record.w.fi, w.fi);
    }
    const strict = new Round([[w]], { ...prefs, shortcuts: false });
    assert.equal(type(strict, w.fi.toUpperCase()).kind, 'clear');
    if (text !== w.fi.toLowerCase()) assert.equal(match(w.fi, text, false), -1);
  }
});

test('Partial ae and oe can be edited and strict spelling rejects them', () => {
  assert.equal(match('pöytä', 'po'), 1);
  assert.equal(match('pöytä', 'poe'), 2);
  assert.equal(match('pöytä', 'poeyta'), 4);
  assert.equal(match('pöytä', 'poyta'), -1);
  const game = new Round([[get('pöytä')]], prefs);
  type(game, 'poe');
  game.key('Backspace');
  assert.equal(game.buffer, 'po');
  assert.equal(game.key('y').kind, 'error');
  assert.equal(game.buffer, 'po');
  assert.equal(type(game, 'eytä').kind, 'clear');
  const strict = new Round([[get('pöytä')]], { ...prefs, shortcuts: false });
  assert.equal(type(strict, 'po').kind, 'error');
  assert.equal(strict.buffer, 'p');
  assert.equal(type(strict, 'öytä').kind, 'clear');
});

test('Finnish long vowels and doubled consonants require every letter', () => {
  assert.equal(match('jääkaappi', 'jäkaappi'), -1);
  assert.equal(match('jääkaappi', 'jääkaapi'), -1);
  assert.equal(match('jääkaappi', 'jaeae'), 3);
  assert.equal(match('mökki', 'möki'), -1);
  assert.equal(match('tee', 'te'), 2);
  const game = new Round([[get('jääkaappi')]], prefs);
  assert.equal(type(game, 'jaeäkaapp').kind, 'letter');
  assert.equal(game.key('i').kind, 'clear');
});

test('Every wave includes culture or folklore even after all cultural words have been seen', () => {
  const stats = Object.fromEntries(WORDS.filter(cultural).map((w) => [w.fi, { seen: 1 }]));
  for (const level of ['1', '2', '3', 'auto']) {
    const waves = deck(WORDS, { ...prefs, level }, stats);
    assert.deepEqual(
      waves.map((wave) => wave.length),
      [5, 7, 9],
    );
    assert.ok(waves.every((wave) => wave.some(cultural)));
    assert.ok(
      waves.every((wave, i) => wave.every((w) => w.level === (level === 'auto' ? i + 1 : Number(level)))),
    );
  }
});

test('Three full waves can be cleared at every level, speed and mode', () => {
  for (const pace of ['calm', 'normal', 'fast'])
    for (const level of ['1', '2', '3', 'auto'])
      for (const mode of ['learn', 'recall']) {
        const settings = { ...prefs, level, pace, mode };
        const waves = deck(WORDS, settings, {});
        assert.equal(new Set(waves.flat().map((w) => w.fi)).size, 21);
        if (level === 'auto' || level === '1') assert.equal(waves[0][0].fi, 'hei');
        assert.ok(waves.every((wave) => wave.some(cultural)));
        const game = new Round(waves, settings);
        game.step(120);
        assert.equal(game.targets[0].progress, 0);
        for (let i = 0; i < 3; i++) {
          assert.equal(game.index, i);
          if (i && pace === 'normal') assert.equal(game.targets.length, i + 1);
          for (let j = 0; j < waves[i].length; j++) {
            until(game, (g) => g.targets.length);
            for (const key of ['lane', 'type'])
              assert.equal(new Set(game.targets.map((t) => t[key])).size, game.targets.length);
            const t = game.targets.at(-1);
            assert.equal(type(game, ascii(t.word)).kind, 'clear');
          }
          if (i < 2) {
            assert.equal(game.phase, 'between');
            game.next();
          }
        }
        assert.equal(game.phase, 'won');
        assert.equal(game.lives, 3);
        assert.equal(game.history.length, 21);
        assert.ok(game.score > 0);
      }
});

test('Three missed words end the game and restarting restores hearts and score', () => {
  const waves = deck(WORDS, prefs, {});
  const game = new Round(waves, prefs);
  assert.equal(type(game, 'hei').kind, 'clear');
  assert.ok(game.score > 0);
  for (const hearts of [2, 1, 0]) {
    until(game, (g) => g.lives === hearts);
    assert.equal(game.phase, hearts ? 'active' : 'lost');
  }
  assert.equal(game.history.filter((h) => !h.success).length, 3);
  assert.equal(game.key('a'), undefined);
  const retry = new Round(waves, prefs);
  assert.equal(retry.lives, 3);
  assert.equal(retry.score, 0);
  assert.equal(retry.buffer, '');
});

test('talo and talvi share a prefix and an unrelated timeout preserves the current word', () => {
  const game = new Round([[get('hei')], [get('talo'), get('talvi'), get('kiitos')]], prefs);
  type(game, 'hei');
  game.next();
  type(game, 'tal');
  assert.equal(game.matching().length, 2);
  game.key('v');
  assert.deepEqual(
    game.matching().map((t) => t.word),
    ['talvi'],
  );
  game.key('Backspace');
  assert.equal(game.matching().length, 2);
  game.key('V');
  game.targets[0].progress = 0.999;
  const miss = game.step(0.05);
  assert.equal(miss.record.w.fi, 'talo');
  assert.equal(game.lives, 2);
  assert.equal(game.buffer, 'talv');
  assert.equal(game.key('i').record.w.fi, 'talvi');
});

test('A hint, an error and a clean untimed review update the wordbook correctly', () => {
  const stats = {};
  for (const k of ['?', 'x', '']) {
    const game = new Round([[get('löyly')]], prefs, true);
    game.step(1800);
    assert.equal(game.lives, 3);
    assert.equal(game.mode, 'recall');
    if (k) assert.equal(game.key(k).kind, k === '?' ? 'hint' : 'error');
    const event = type(game, 'loeyly');
    saveRecord(stats, event.record);
    assert.equal(stats.löyly.review, !!k);
    assert.equal(game.phase, 'won');
    assert.equal(game.score, 0);
  }
  assert.deepEqual(stats.löyly, { seen: 3, correct: 1, review: false });
});

test('Clean recall doubles points, preserving the original Finnish spelling and proper name', () => {
  const game = (mode) => new Round([[get('Väinämöinen')]], { ...prefs, mode });
  const learn = type(game('learn'), 'vaeinaemoeinen');
  const recall = type(game('recall'), 'väinämöinen');
  assert.equal(learn.value * 2, recall.value);
  assert.equal(learn.record.w.fi, 'Väinämöinen');
  const assisted = game('recall');
  assisted.key('?');
  assert.ok(type(assisted, 'väinämöinen').value < recall.value);
});

test('Optional spaces work in phrases, including mixed keyboard shortcuts and strict spelling', () => {
  const phrase = { fi: 'hyvää yötä', en: 'good night' };
  assert.deepEqual(readPrefix(phrase.fi, 'hyvääyö'), { progress: 8, text: 'hyvää yö' });
  for (const mode of ['learn', 'recall']) {
    const game = (shortcuts = true) => new Round([[phrase]], { ...prefs, mode, shortcuts });
    const expected = type(game(), phrase.fi);
    for (const k of ['hyvääyötä', 'hyvaeaeyoetae', 'hyvää  yötä', 'hyvää yoetae']) {
      const event = type(game(), k);
      assert.equal(event.kind, 'clear');
      assert.equal(event.record.w.fi, phrase.fi);
      assert.equal(event.value, expected.value);
      assert.ok(event.record.clean);
    }
    assert.equal(type(game(false), 'hyvääyötä').kind, 'clear');
    assert.equal(type(game(false), 'hyva').kind, 'error');
  }
  const g = new Round([[phrase]], prefs, true);
  type(g, 'hyvääy');
  g.key('Backspace');
  assert.equal(g.buffer, 'hyvää');
  assert.equal(type(g, ' yötä').record.clean, true);
});
test('Stray spaces do not start a timer, give points or interrupt a streak', () => {
  const g = new Round([[get('hei'), get('pöytä')]], prefs);
  g.key(' ');
  g.step(60);
  assert.ok(g.waiting);
  assert.equal(type(g, 'h ei').record.clean, true);
  g.step(0.5);
  g.key(' ');
  assert.equal(type(g, 'pö ytä').record.clean, true);
  assert.equal(g.streak, 2);
});
