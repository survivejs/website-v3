import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectSpoken } from '../../assets/games/shared/spoken.js';
import { frenchRows } from '../../assets/games/shared/touch.js';

globalThis.window = {};
await import('../../assets/games/fables/words.js');
const targets = window.WORDS.map(({ fr }) => ({ word: fr }));

test('Both French keypad sizes can type the entire deck without accent shortcuts', () => {
  for (const short of [true, false]) {
    const letters = frenchRows(short);
    const accents = frenchRows(short, true);
    assert.equal(letters.length, short ? 3 : 4);
    assert.equal(accents.length, letters.length);
    assert.equal(letters[0].slice(0, 10).join(''), 'azertyuiop');
    assert.ok(letters.flat().includes('Accents'));
    assert.ok(accents.flat().includes('Letters'));
    for (const layer of [letters, accents]) {
      for (const key of ['Backspace', ' ', '?']) assert.ok(layer.flat().includes(key));
    }
    const available = new Set([...letters.flat(), ...accents.flat()]);
    for (const { word } of targets) {
      for (const key of word.toLowerCase().replaceAll('’', "'")) {
        assert.ok(available.has(key), `Missing ${key} in ${word}`);
      }
    }
  }
});

test('Speech recognizes French dictation variants while retaining accents and articles', () => {
  const school = { word: 'l’école' };
  const heart = { word: 'le cœur' };
  const maybe = { word: 'peut-être' };
  const pick = (...choices) => selectSpoken(choices, [school, heart, maybe], 'fr');
  for (const text of ["L'ÉCOLE.", '« l’école »', 'l école', 'lʼécole'.normalize('NFD')]) {
    assert.equal(pick(text), school);
  }
  assert.equal(pick('unknown', 'le coeur'), heart);
  assert.equal(pick('Peut être'), maybe);
  assert.equal(pick('peut‑être'), maybe);
  assert.equal(pick('l', 'école'), undefined);
  for (const text of ['école', "l'ecole", 'la cœur', 'le cœur et la tête', 'peut-etre']) {
    assert.equal(pick(text), undefined);
  }
  for (const target of targets) {
    const text = target.word.toUpperCase().replaceAll('’', "'").normalize('NFD');
    assert.equal(selectSpoken([text], targets, 'fr'), target, target.word);
  }
});
