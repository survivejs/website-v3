import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectSpoken } from '../../assets/games/shared/spoken.js';
import { Round } from '../../assets/games/sampo/rules.js';

test('Every spoken Finnish answer selects exactly one real round target across word breaks', async () => {
  globalThis.window = {};
  await import('../../assets/games/sampo/words.js');
  const { WORDS } = window;
  assert.equal(WORDS.length, 216);
  const settings = { mode: 'recall', pace: 'normal' };
  const targets = WORDS.map((w) => new Round([[w]], settings).targets[0]);
  for (const target of targets) {
    const expected = target.w.fi;
    const compact = expected.replaceAll(' ', '');
    const mid = Math.floor(compact.length / 2);
    const split = compact.slice(0, mid) + ' ' + compact.slice(mid);
    const alternatives = [expected, split, '“' + compact.toUpperCase().normalize('NFD') + '!”'];
    for (const heard of alternatives) assert.equal(selectSpoken([heard], targets, 'fi'), target, heard);
    const others = targets.filter((other) => other !== target);
    assert.equal(selectSpoken(alternatives, others, 'fi'), undefined, expected);
    for (let i = 1; i < compact.length; i++) {
      const partial = compact.slice(0, i);
      assert.equal(selectSpoken([partial], targets, 'fi'), undefined, partial);
    }
  }
});
