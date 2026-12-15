import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVoice } from '../../assets/games/shared/voice.js';

function setup() {
  const events = [],
    heard = [],
    failures = [];
  const browser = {
    webkitSpeechRecognition: class {
      start() {
        browser.current = this;
      }
      abort() {
        this.onend();
      }
    },
  };
  const handlers = {
    trace: (name, detail) => events.push([name, detail]),
    status() {},
    heard: (choices) => heard.push(choices),
    failed: (reason) => failures.push(reason),
  };
  const voice = makeVoice('fi-FI', handlers, browser);
  return { voice, browser, events, heard, failures, handlers };
}

test('Tracing reports capture events and result counts without transcript text', () => {
  const { voice, browser, events, heard, failures } = setup();
  voice.listen();
  const rec = browser.current;
  rec.onstart();
  const capture = ['audiostart', 'soundstart', 'speechstart', 'speechend', 'soundend', 'audioend'];
  for (const name of capture) rec['on' + name]();
  rec.onresult({ results: [] });
  rec.onresult({ results: [Object.assign([{ transcript: 'private' }], { isFinal: false })] });
  assert.equal(voice.listening, true);
  rec.onresult({ results: [[{ transcript: 'secret' }, { transcript: 'answer' }]] });
  rec.onend();
  assert.deepEqual(events, [
    ['start', 'fi-FI'],
    ['listening', ''],
    ...capture.map((name) => [name, '']),
    ['result', 'empty'],
    ['result', 'interim'],
    ['result', 'final (2)'],
    ['end', ''],
    ['stop', ''],
  ]);
  assert.deepEqual(heard, [['secret', 'answer']]);
  assert.deepEqual(failures, []);
});

test('Stale recognition and abort events cannot appear in the next session', () => {
  const { voice, browser, events, failures } = setup();
  voice.listen();
  const old = browser.current;
  voice.stop();
  voice.listen();
  old.onstart();
  old.onaudiostart();
  old.onresult({ results: [] });
  old.onerror({ error: 'aborted' });
  old.onnomatch();
  old.onend();
  assert.deepEqual(events, [
    ['start', 'fi-FI'],
    ['stop', ''],
    ['start', 'fi-FI'],
  ]);
  browser.current.onerror({ error: 'not-allowed', message: 'Access denied' });
  assert.deepEqual(events.slice(-2), [
    ['error', 'not-allowed · Access denied'],
    ['stop', ''],
  ]);
  assert.deepEqual(failures, ['not-allowed']);
});

test('An empty final, a no-match event and a silent end have distinct diagnostics', () => {
  const { voice, browser, events, failures } = setup();
  voice.listen();
  browser.current.onresult({ results: [[]] });
  voice.listen();
  browser.current.onnomatch();
  voice.listen();
  browser.current.onend();
  assert.deepEqual(
    events.filter(([name]) => !['start', 'stop'].includes(name)),
    [
      ['result', 'empty final'],
      ['nomatch', 'no-speech'],
      ['end', 'no final result'],
    ],
  );
  assert.deepEqual(failures, ['no-speech', 'no-speech', 'ended-empty']);
});

test('Timeout traces identify which watchdog expired', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { voice, browser, events, failures } = setup();
  voice.listen();
  t.mock.timers.tick(18000);
  voice.listen();
  browser.current.onstart();
  t.mock.timers.tick(10000);
  assert.deepEqual(
    events.filter(([name]) => name === 'timeout'),
    [
      ['timeout', '18000 ms'],
      ['timeout', '10000 ms'],
    ],
  );
  assert.deepEqual(failures, ['timeout', 'timeout']);
});

test('Unavailable recognizers and startup exceptions report an error', () => {
  const { browser, handlers, events, failures } = setup();
  makeVoice('de-DE', handlers, {}).listen();
  browser.webkitSpeechRecognition.prototype.start = () => {
    throw new Error('Cannot start');
  };
  makeVoice('de-DE', handlers, browser).listen();
  assert.deepEqual(
    events.filter(([name]) => name === 'error'),
    [
      ['error', 'unsupported'],
      ['error', 'unavailable · Error · Cannot start'],
    ],
  );
  assert.deepEqual(failures, ['unsupported', 'unavailable']);
});

test('A broken trace callback cannot interfere with normal recognition', () => {
  const { voice, browser, heard, handlers } = setup();
  handlers.trace = () => {
    throw new Error('Trace unavailable');
  };
  voice.listen();
  browser.current.onstart();
  browser.current.onresult({ results: [[{ transcript: 'kiitos' }]] });
  browser.current.onend();
  assert.deepEqual(heard, [['kiitos']]);
  assert.equal(voice.listening, false);
});

test('Listening waits for audio capture after the recognizer starts', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { voice, browser, handlers, events, failures } = setup();
  const states = [];
  browser.webkitSpeechRecognition.prototype.onaudiostart = null;
  handlers.status = (s) => states.push(s);
  voice.listen();
  browser.current.onstart();
  t.mock.timers.tick(310);
  assert.deepEqual(states, ['starting']);
  browser.current.onaudiostart();
  t.mock.timers.tick(2000);
  assert.deepEqual(states, ['starting', 'listening']);
  assert.deepEqual(events.slice(-2), [
    ['audiostart', ''],
    ['listening', ''],
  ]);
  browser.current.onerror({ error: 'no-speech' });
  assert.deepEqual(events.slice(-2), [
    ['error', 'no-speech'],
    ['stop', ''],
  ]);
  assert.deepEqual(failures, ['no-speech']);
});

test('A missing audio event does not hang the UI or revive a cancelled session', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { voice, browser, handlers } = setup();
  browser.webkitSpeechRecognition.prototype.onaudiostart = null;
  const states = [];
  handlers.status = (s) => states.push(s);
  voice.listen();
  browser.current.onstart();
  voice.stop();
  t.mock.timers.tick(1500);
  assert.deepEqual(states, ['starting', '']);
  voice.listen();
  browser.current.onstart();
  t.mock.timers.tick(1500);
  browser.current.onaudiostart();
  assert.deepEqual(states, ['starting', '', 'starting', 'listening']);
  voice.stop();
});
