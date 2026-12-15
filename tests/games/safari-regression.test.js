import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVoice } from '../../assets/games/shared/voice.js';

function setup(t, locale = 'de-DE') {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [],
    heard = [],
    failures = [];
  const browser = {
    cancellations: 0,
    webkitSpeechRecognition: class {
      start() {
        calls.push('start');
        browser.session = this;
        this.onstart();
      }
      stop() {
        calls.push('stop'); // WebKit can deliver the final answer later.
      }
      abort() {
        calls.push('abort');
        this.onend?.();
      }
      final(transcript) {
        const result = Object.assign([{ transcript }], { isFinal: true });
        this.onresult({ resultIndex: 0, results: [result] });
        this.onend?.();
      }
    },
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text;
      }
    },
    speechSynthesis: {
      getVoices: () => [{ lang: locale, localService: true }],
      speak: (cue) => {
        browser.cue = cue;
      },
      cancel: () => browser.cancellations++,
    },
  };
  const voice = makeVoice(
    locale,
    {
      status() {},
      heard: (choices) => heard.push(choices),
      failed: (reason) => failures.push(reason),
    },
    browser,
  );
  return { voice, browser, calls, heard, failures };
}

test('A spoken cue finishes in the game language before WebKit opens the mic', (t) => {
  const { voice, browser, calls } = setup(t);
  voice.listen({ cue: 'Bereit' });
  assert.ok(browser.cue, 'Expected a spoken cue');
  assert.equal(browser.cue.text, 'Bereit');
  assert.equal(browser.cue.lang, 'de-DE');
  assert.equal(calls.includes('start'), false);
  browser.cue.onend();
  t.mock.timers.tick(1000);
  assert.equal(browser.session.lang, 'de-DE');
  assert.equal(calls.filter((call) => call === 'start').length, 1);
  voice.stop();
});

test('Cancelling a cue blocks its late end event and any fallback timers', (t) => {
  const { voice, browser, calls, failures } = setup(t, 'fi-FI');
  voice.listen({ cue: 'Valmis' });
  const cue = browser.cue;
  assert.ok(cue, 'Expected a spoken cue');
  const lateEnd = cue.onend.bind(cue);
  const before = browser.cancellations;
  voice.stop();
  lateEnd();
  t.mock.timers.tick(60000);
  assert.ok(browser.cancellations > before);
  assert.ok(!calls.includes('start'));
  assert.equal(voice.listening, false);
  assert.deepEqual(failures, []);
});

test('Finish asks WebKit to stop capturing and still accepts a delayed final result', (t) => {
  const { voice, browser, calls, heard, failures } = setup(t);
  voice.listen();
  voice.finish();
  assert.deepEqual(calls, ['start', 'stop']);
  assert.deepEqual(heard, []);
  t.mock.timers.tick(100);
  browser.session.final('der Baum');
  assert.deepEqual(heard, [['der Baum']]);
  assert.deepEqual(failures, []);
  assert.deepEqual(calls, ['start', 'stop']);
  assert.equal(voice.listening, false);
});

test('A normal WebKit final followed by end scores once without aborting or stopping', (t) => {
  const { voice, browser, calls, heard, failures } = setup(t, 'fi-FI');
  voice.listen();
  browser.session.final('metsä');
  t.mock.timers.tick(60000);
  assert.deepEqual(heard, [['metsä']]);
  assert.deepEqual(failures, []);
  assert.deepEqual(calls, ['start']);
  assert.equal(voice.listening, false);
});

test('A stalled cue never opens the mic, even if playback ends much later', (t) => {
  const { voice, browser, calls, failures } = setup(t);
  voice.listen({ cue: 'Bereit' });
  const old = browser.cue;
  t.mock.timers.tick(10000);
  old.onend();
  assert.equal(voice.listening, false);
  assert.deepEqual(failures, ['cue-failed']);
  assert.deepEqual(calls, []);
});

test('Muted capture fails once and does not interfere with a new attempt', (t) => {
  const { voice, browser, heard, calls, failures } = setup(t);
  voice.listen({ cue: 'Bereit' });
  browser.cue.onend();
  const old = browser.session;
  old.onerror({ error: 'audio-capture', message: 'Source is muted' });
  assert.equal(voice.listening, false);
  voice.listen({ cue: 'Bereit' });
  old.final('stale');
  browser.cue.onend();
  browser.session.final('danke');
  assert.deepEqual(failures, ['audio-capture']);
  assert.deepEqual(heard, [['danke']]);
  assert.deepEqual(calls, ['start', 'start']);
});

test('The listening limit asks for a transcript before giving up', (t) => {
  const { voice, browser, heard, calls, failures } = setup(t);
  voice.listen();
  t.mock.timers.tick(10000);
  assert.deepEqual(calls, ['start', 'stop']);
  voice.finish();
  t.mock.timers.tick(300);
  browser.session.final('danke');
  assert.deepEqual(heard, [['danke']]);
  assert.deepEqual(failures, []);
  assert.deepEqual(calls, ['start', 'stop']);
});

test('Missing end after a final result cannot leave a round stuck', (t) => {
  const { voice, browser, heard, calls } = setup(t);
  voice.listen();
  browser.session.onresult({ results: [[{ transcript: 'danke' }]] });
  t.mock.timers.tick(1500);
  assert.equal(voice.listening, false);
  browser.session.onend();
  assert.deepEqual(heard, [['danke']]);
  assert.deepEqual(calls, ['start']);
});
