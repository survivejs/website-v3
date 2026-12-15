import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVoice } from '../../assets/games/shared/voice.js';
function setup(locale) {
  const events = [];
  class Rec {
    start() {
      events.push('start');
      this.onstart();
    }
    result(...texts) {
      this.onresult({ resultIndex: 0, results: [texts.map((transcript) => ({ transcript }))] });
    }
    abort() {
      events.push('abort');
      this.onend();
    }
    constructor() {
      browser.current = this;
    }
  }
  const browser = {
    webkitSpeechRecognition: Rec,
    SpeechSynthesisUtterance: class {
      constructor(t) {
        this.text = t;
      }
    },
    speechSynthesis: {
      cancel: () => events.push('cancel'),
      getVoices: () => [{ lang: 'en-US' }, { lang: locale, localService: true }],
      speak: (u) => events.push(u),
    },
  };
  const handlers = {
    status: (s) => events.push(s),
    failed: (r) => events.push('failed ' + r),
    heard: (c) => events.push(c),
  };
  return { voice: makeVoice(locale, handlers, browser), browser, events, handlers };
}
test('A tap opens one listening window, only the first final result counts', () => {
  for (const locale of ['fi-FI', 'de-DE']) {
    const { voice, browser, events } = setup(locale);
    assert.deepEqual(events, []);
    voice.listen();
    const rec = browser.current;
    assert.equal(rec.lang, locale);
    assert.equal(rec.continuous, false);
    rec.onresult({ results: [{ isFinal: false }] });
    assert.ok(voice.listening);
    rec.result('x', 'y');
    rec.result('too late');
    rec.onend();
    assert.equal(voice.listening, false);
    assert.deepEqual(events, ['starting', 'start', 'listening', '', ['x', 'y']]);
  }
});
test('Cancelling, denial and unsupported devices leave the mic off and release the clock', () => {
  const { voice, browser, events, handlers } = setup('fi-FI');
  voice.listen();
  const stale = browser.current;
  voice.stop();
  voice.listen();
  stale.result('this is ignored');
  assert.equal(voice.listening, true);
  browser.current.onerror({ error: 'not-allowed' });
  assert.equal(voice.listening, false);
  assert.equal(events.at(-1), 'failed not-allowed');
  assert.equal(events.some(Array.isArray), false);
  makeVoice('fi-FI', handlers, {}).listen();
  assert.equal(events.at(-1), 'failed unsupported');
});
test('Playback and recording never overlap, with locale selection for clues and answers', () => {
  const { voice, events } = setup('de-DE');
  voice.speak('die Tür');
  assert.equal(events.at(-1).voice.lang, 'de-DE');
  voice.listen();
  assert.equal(events[1], 'cancel');
  voice.speak('door', 'en-US');
  assert.equal(voice.listening, false);
  assert.equal(events.at(-1).text, 'door');
  assert.equal(events.at(-1).lang, 'en-US');
  assert.ok(events.includes('abort'));
  voice.speak('hei', 'fi-FI', () => events.push('no voice'));
  assert.equal(events.at(-1), 'no voice');
});

test('Listening holds the clock and spawn schedule without stalling entrance animations', async () => {
  const { Round } = await import('../../assets/games/nachtwache/rules.js');
  const first = { de: 'hallo', fi: 'hei' };
  const game = new Round([[first, { de: 'bitte', fi: 'kiitos' }]], {
    mode: 'learn',
    pace: 'fast',
    articles: true,
  });
  game.key('h');
  const target = game.targets[0];
  const gap = game.gap;
  game.step(12, true);
  assert.equal(target.age, 12);
  assert.equal(target.progress, 0);
  assert.equal(game.gap, gap);
  assert.equal(game.done, 0);
  assert.equal(game.lives, 3);
  assert.equal(game.buffer, 'h');
  game.step(0.1);
  assert.ok(target.progress > 0);
  assert.ok(game.gap < gap);
});
