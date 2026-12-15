import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeTarget } from '../../assets/games/shared/touch.js';

test('Phone layout keeps every label above the keys at approach and timeout', () => {
  for (const [width, height, narrow, inset] of [
    [320, 190, true, 0],
    [390, 356, true, 0],
    [667, 92, false, 0],
    [728, 92, false, 58],
    [826, 168, false, 54],
  ]) {
    const box = { width, height, narrow, inset, top: 51 };
    for (const limit of [1, 2, 3]) {
      const lanes = limit === 1 ? [0] : limit === 2 ? [-1, 1] : [0, -1, 1];
      for (const lane of lanes)
        for (const p of [0, 0.5, 1])
          for (const phase of [-1.57, 1.57])
            for (const factor of [1.94, 1.58, 1.32, 1.26]) {
              const label = narrow ? 52 : 39;
              const t = placeTarget(box, { lane, tag: { offsetHeight: label } }, limit, p, phase, factor);
              assert.ok(t.tagY - label >= box.top - 2);
              assert.ok(t.py + t.r * 1.35 <= box.top + box.height + 1);
              assert.ok(t.px >= inset + width * 0.15 && t.px <= inset + width * 0.85);
              assert.ok(t.r > 0);
            }
    }
  }
});
