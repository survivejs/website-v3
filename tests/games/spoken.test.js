import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectSpoken } from '../../assets/games/shared/spoken.js';
import { Round } from '../../assets/games/nachtwache/rules.js';

test('Voice uses one complete alternative and honours the displayed German article', () => {
  const cat = { word: 'die Katze' },
    door = { word: 'die Tür' };
  const pick = (...phrases) => selectSpoken(phrases, [door, cat], 'de');
  for (const heard of [' „DIE KATZE!“ ', 'dieKatze', 'die,   Katze.']) assert.equal(pick(heard), cat);
  assert.equal(pick('unknown', 'die Katze', 'die Tür'), cat);
  assert.equal(pick('die', 'Katze'), undefined);
  for (const heard of ['Katze', 'der Katze', 'die Kat', 'die Katzen', 'die Katze und die Tür', '…', ''])
    assert.equal(pick(heard), undefined);
  const bare = { word: 'Katze' };
  assert.equal(selectSpoken(['katze'], [bare], 'de'), bare);
  assert.equal(selectSpoken(['die Katze'], [bare], 'de'), undefined);
});

test('Voice recognises German alternatives without dropping accents or guessing between targets', () => {
  for (const [word, heard] of [
    ['die Straße', 'DIE STRASSE.'],
    ['die Tür', 'Die Tuer'],
    ['hören', 'hoeren'],
    ['das Mädchen', 'das Maedchen'],
  ]) {
    const target = { word };
    assert.equal(selectSpoken([heard], [target], 'de'), target);
  }
  assert.equal(selectSpoken(['die Tur'], [{ word: 'die Tür' }], 'de'), undefined);
  const mass = { word: 'Masse' };
  assert.equal(selectSpoken(['MASSE'], [{ word: 'Maße' }, mass], 'de'), mass);
});

test('Finnish voice keeps native vowels and doubled letters distinct, even across word breaks', () => {
  const table = { word: 'pöytä' },
    fridge = { word: 'jääkaappi' };
  const pick = (text) => selectSpoken([text], [table, fridge], 'fi');
  assert.equal(pick('PÖYTÄ!'.normalize('NFD')), table);
  assert.equal(pick('Jää kaappi.'), fridge);
  for (const heard of ['poyta', 'poeytae', 'jäkaappi', 'jääkaapi', 'pöytä jääkaappi', 'pöytä 2'])
    assert.equal(pick(heard), undefined);
  assert.equal(selectSpoken(['pöytä'], [], 'fi'), undefined);
});

test('Every spoken German answer selects exactly one real round target with either article setting', async () => {
  globalThis.window = {};
  await import('../../assets/games/nachtwache/words.js');
  const { WORDS } = window;
  assert.equal(WORDS.length, 192);
  for (const articles of [true, false]) {
    const settings = { mode: 'recall', pace: 'normal', articles };
    const targets = WORDS.map((w) => new Round([[w]], settings).targets[0]);
    for (const target of targets) {
      const expected = articles ? target.w.de : target.w.de.replace(/^(der|die|das) /, '');
      const compact = expected.replaceAll(' ', '');
      const alternatives = [expected, compact, '„' + expected.toUpperCase().normalize('NFD') + '!“'];
      for (const heard of alternatives) assert.equal(selectSpoken([heard], targets, 'de'), target, heard);
      const others = targets.filter((other) => other !== target);
      assert.equal(selectSpoken(alternatives, others, 'de'), undefined, expected);
      for (let i = 1; i < compact.length; i++) {
        const partial = compact.slice(0, i);
        assert.equal(selectSpoken([partial], targets, 'de'), undefined, partial);
      }
    }
  }
});
