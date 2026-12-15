import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deck, match, readPrefix, form, Round, saveRecord } from '../../assets/games/nachtwache/rules.js';
globalThis.window = {};
await import('../../assets/games/nachtwache/words.js');
const { WORDS } = window;
const prefs = { level: 'auto', mode: 'learn', pace: 'normal', articles: true };
const get = (de) => WORDS.find((w) => w.de === de);
const ascii = (s) =>
  s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss');
const type = (game, s) => [...s].map((k) => game.key(k)).at(-1);
function until(game, condition) {
  let limit = 4000;
  while (!condition(game) && --limit) game.step(0.04);
  assert.ok(limit > 0, 'Game should advance');
}
test('Every item is playable with and without articles, using original spelling, capitals or transliteration', () => {
  assert.equal(WORDS.length, 192);
  for (const articles of [true, false]) {
    const forms = WORDS.map((w) => form(w, articles));
    for (const word of forms) {
      assert.ok(
        !forms.some(
          (other) =>
            other !== word && ascii(other).replaceAll(' ', '').startsWith(ascii(word).replaceAll(' ', '')),
        ),
      );
      for (const representation of [
        word,
        ascii(word),
        word.toUpperCase(),
        word.replaceAll(' ', ''),
        ascii(word).replaceAll(' ', ''),
      ]) {
        assert.equal(match(word, representation), word.length);
        for (let i = 0; i < representation.length; i++)
          assert.ok(match(word, representation.slice(0, i)) >= 0);
      }
    }
    assert.equal(new Set(forms).size, forms.length);
  }
  assert.equal(match('die Tür', 'die tu'), 5);
  assert.equal(match('die Tür', 'die tur'), -1);
  assert.equal(match('groß', 'gros'), 3);
  assert.equal(match('groß', 'groẞ'), 4);
});
test('Three full waves can be cleared at every level, speed and mode', () => {
  for (const pace of ['calm', 'normal', 'fast'])
    for (const level of ['1', '2', '3', 'auto'])
      for (const mode of ['learn', 'recall']) {
        const settings = { ...prefs, level, pace, mode };
        const waves = deck(WORDS, settings, {});
        assert.equal(new Set(waves.flat().map((w) => w.de)).size, 21);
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
            let t = game.targets.at(-1);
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
test('Three ghosts reaching the player ends the game and a restart resets score and hearts', () => {
  const waves = deck(WORDS, prefs, {});
  const g = new Round(waves, prefs);
  g.key('h');
  until(g, (r) => r.phase === 'lost');
  assert.equal(g.lives, 0);
  assert.equal(g.history.filter((h) => !h.success).length, 3);
  assert.equal(g.key('a'), undefined);
  const retry = new Round(waves, prefs);
  assert.equal(retry.lives, 3);
  assert.equal(retry.score, 0);
  assert.equal(retry.buffer, '');
});
test('Article matching keeps multiple choices and survives a different ghost timing out', () => {
  const g = new Round([[get('hallo')], [get('die Tür'), get('die Katze'), get('das Bild')]], prefs);
  type(g, 'hallo');
  g.next();
  type(g, 'die ');
  assert.equal(g.matching().length, 2);
  type(g, 'K');
  assert.equal(g.matching()[0].word, 'die Katze');
  g.key('Backspace');
  type(g, 'T');
  assert.equal(g.matching()[0].word, 'die Tür');
  g.targets[1].progress = 0.999;
  g.step(0.05);
  assert.equal(g.lives, 2);
  assert.equal(g.buffer, 'die t');
  assert.equal(type(g, 'uer').kind, 'clear');
});
test('Hint, error and clean review change the wordbook correctly', () => {
  const stats = {};
  for (const k of ['?', 'x', '']) {
    const g = new Round([[get('der Apfel')]], prefs, true);
    g.step(1800);
    assert.equal(g.lives, 3);
    assert.equal(g.mode, 'recall');
    if (k) g.key(k);
    const event = type(g, 'der apfel');
    saveRecord(stats, event.record);
    assert.equal(stats['der Apfel'].review, !!k);
    assert.equal(g.phase, 'won');
    assert.equal(g.score, 0);
  }
  assert.equal(stats['der Apfel'].correct, 1);
  assert.equal(stats['der Apfel'].seen, 3);
});
test('Clean recall receives double points and article-free mode still records the full noun', () => {
  const game = (mode) => new Round([[get('der Käse')]], { ...prefs, mode, articles: false });
  const learn = type(game('learn'), 'kaese'),
    recall = type(game('recall'), 'käse');
  assert.equal(learn.value * 2, recall.value);
  assert.equal(learn.record.w.de, 'der Käse');
});

test('All 120 article targets accept either spacing without affecting scoring or review', () => {
  const nouns = WORDS.filter((w) => form(w, false) !== w.de);
  assert.equal(nouns.length, 120);
  for (const mode of ['learn', 'recall'])
    for (const w of nouns) {
      const game = () => new Round([[w]], { ...prefs, mode });
      const expected = type(game(), w.de);
      for (const input of [w.de.replace(' ', ''), ascii(w.de).replace(' ', ''), w.de.replace(' ', '   ')]) {
        const g = game();
        g.key(' ');
        assert.equal(g.waiting, true);
        const event = type(g, input);
        assert.equal(event.kind, 'clear', input);
        assert.ok(event.record.clean);
        assert.equal(event.record.w.de, w.de);
        assert.equal(event.value, expected.value);
        assert.equal(g.streak, 1);
      }
      const g = game();
      assert.equal(g.key(form(w, false)[0]).kind === 'clear', false);
      assert.equal(match(w.de, form(w, false)), -1);
    }
});
test('Space-free typing highlights the noun, keeps partial shortcuts and edits one real key at a time', () => {
  assert.deepEqual(readPrefix('die Katze', 'diek'), { progress: 5, text: 'die k' });
  assert.deepEqual(readPrefix('die Tür', 'dietu'), { progress: 5, text: 'die tu' });
  const g = new Round([[get('hallo')], [get('die Tür'), get('die Katze')]], prefs);
  type(g, 'hallo');
  g.next();
  type(g, 'diek');
  g.key('Backspace');
  assert.equal(g.buffer, 'die');
  assert.equal(g.matching().length, 2);
  type(g, 'tu');
  g.targets[1].progress = 0.999;
  g.step(0.05);
  assert.equal(g.buffer, 'dietu');
  assert.equal(type(g, 'er').kind, 'clear');
  const review = new Round([[get('die Straße')]], prefs, true);
  assert.equal(type(review, 'diestrasse').record.clean, true);
});
