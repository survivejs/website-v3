import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVoiceLog } from '../../assets/games/shared/voice-log.js';
import { selectSpoken } from '../../assets/games/shared/spoken.js';

function setup(lang) {
  let current,
    events,
    now = 0;
  const log = makeVoiceLog(
    lang,
    'webkitSpeechRecognition',
    (attempt, rows) => {
      current = attempt;
      events = rows;
    },
    () => now,
  );
  return {
    log,
    advance: (ms) => {
      now += ms;
    },
    get current() {
      return current;
    },
    get events() {
      return events;
    },
  };
}

test('Game log shows requested language, alternatives and the actual matched word', () => {
  const s = setup('de-DE');
  const words = [{ word: 'die Tür' }, { word: 'das Haus' }];
  const choices = ['die Tiere', 'Die Tuer.', 'die Zeit'];
  s.log.begin(
    'Game microphone',
    words.map((t) => t.word),
  );
  s.log.listening();
  assert.equal(s.current.state, 'waiting');
  s.advance(1280);
  s.log.result(choices, selectSpoken(choices, words, 'de'));
  assert.equal(s.current.matched, 'die Tür');
  assert.match(s.current.note, /Alternative 1 matched/);
  assert.deepEqual(s.current.heard, choices);
  assert.match(s.log.report(), /de-DE · webkitSpeechRecognition/);
  assert.match(s.log.report(), /1.28s transcript "die Tiere"/);
  assert.match(s.log.report(), /alternative 2 "die Zeit"/);
  assert.match(s.log.report(), /match yes · "die Tür"/);
});
test('Keyboard mismatch, cancellation and a browser error stay distinct', () => {
  const s = setup('fi-FI');
  s.log.begin('Keyboard test', ['pöytä']);
  s.log.result(['poyta'], undefined);
  assert.equal(s.current.status, 'No match');
  s.log.begin('Microphone test', ['pöytä']);
  s.log.trace('blur', 'Window lost focus');
  s.log.cancel('Opened pause');
  assert.equal(s.current.status, 'Stopped');
  assert.deepEqual(s.current.heard, []);
  s.log.begin('Game microphone', ['kiitos']);
  s.log.failed('not-allowed');
  assert.equal(s.current.status, 'not-allowed');
  assert.match(s.log.report(), /Window lost focus[\s\S]+Opened pause[\s\S]+not-allowed/);
  assert.deepEqual(s.current.expected, ['kiitos']);
});
test('Temporary log has a fixed bound, preserves raw text safely and fully resets', () => {
  const s = setup('fi-FI');
  for (let n = 0; n < 100; n++) s.log.trace('focus', String(n));
  assert.equal(s.events.length, 80);
  const text = '</span>\nexample';
  s.log.begin('Keyboard test', ['pöllö']);
  s.log.result([text], undefined);
  assert.deepEqual(s.current.heard, [text]);
  assert.ok(s.log.report().includes(JSON.stringify(text)));
  s.log.reset();
  assert.equal(s.events.length, 1);
  assert.equal(s.current.state, 'ready');
  assert.deepEqual(s.current.heard, []);
  assert.doesNotMatch(s.log.report(), /example|pöllö|Keyboard test/);
});
