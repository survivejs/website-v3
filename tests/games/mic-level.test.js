import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLevelCheck, rmsDb } from '../../assets/games/shared/mic-level.js';

function setup() {
  const requests = [],
    contexts = [],
    actions = [],
    peaks = [],
    traces = [];
  let grant, deny;
  const pending = new Promise((resolve, reject) => {
    grant = resolve;
    deny = reject;
  });
  const tracks = [1, 2].map((n) => ({
    kind: 'audio',
    label: 'Private microphone ' + n,
    id: 'secret-track-' + n,
    readyState: 'live',
    getSettings: () => ({ deviceId: 'secret-device-' + n, groupId: 'secret-group-' + n }),
    stop() {
      this.readyState = 'ended';
    },
  }));
  const stream = { id: 'secret-stream', getTracks: () => tracks, getAudioTracks: () => tracks };
  const browser = {
    navigator: {
      mediaDevices: {
        getUserMedia(options) {
          requests.push(options);
          return pending;
        },
      },
    },
    AudioContext: class {
      constructor() {
        this.state = 'running';
        contexts.push(this);
        actions.push('context');
      }
      async resume() {
        actions.push('resume');
        this.state = 'running';
      }
      async close() {
        this.state = 'closed';
      }
      createMediaStreamSource() {
        actions.push('source');
        return { connect: () => actions.push('connect'), disconnect() {} };
      }
      createAnalyser() {
        actions.push('analyser');
        return {
          fftSize: 2048,
          getFloatTimeDomainData: (data) => data.fill(0.5),
          disconnect() {},
        };
      }
    },
    requestAnimationFrame() {
      actions.push('frame');
      return 1;
    },
    cancelAnimationFrame() {},
  };
  const check = makeLevelCheck(
    {
      status: () => actions.push('status'),
      level: (db, peak) => peaks.push(peak),
      trace: (...args) => {
        traces.push(args);
        actions.push('trace');
      },
    },
    browser,
  );
  const assertPrivate = () => assert.doesNotMatch(JSON.stringify(traces), /Private microphone|secret-/i);
  return {
    check,
    requests,
    contexts,
    actions,
    tracks,
    traces,
    peaks,
    grant: () => grant(stream),
    deny,
    assertPrivate,
  };
}

test('RMS uses full-scale decibels with a finite floor for silence', () => {
  assert.equal(rmsDb(new Float32Array(16)), -100);
  assert.equal(rmsDb(Float32Array.of(1, -1)), 0);
  assert.ok(Math.abs(rmsDb(Float32Array.of(0.5, -0.5)) + 6.0206) < 0.001);
  assert.ok(Math.abs(rmsDb(Float32Array.of(1, 0, -1, 0)) + 3.0103) < 0.001);
});

test('Mic capture requires start, and stop closes the context and releases every track', async () => {
  const { check, requests, contexts, tracks, grant, assertPrivate } = setup();
  assert.equal(check.active, false);
  assert.deepEqual(requests, []);
  grant();
  await check.start();
  assert.deepEqual(requests, [{ audio: true }]);
  assert.equal(check.active, true);
  assert.ok(contexts.some((context) => context.state === 'running'));
  await check.stop();
  assert.equal(check.active, false);
  assert.ok(contexts.every((context) => context.state === 'closed'));
  assert.ok(tracks.every((track) => track.readyState === 'ended'));
  assertPrivate();
});

test('Cancelling a pending permission request discards a late stream without restarting the meter', async () => {
  const { check, requests, tracks, contexts, actions, grant, assertPrivate } = setup();
  const starting = check.start();
  await Promise.resolve();
  assert.deepEqual(requests, [{ audio: true }]);
  await check.stop();
  const afterStop = [...actions];
  grant();
  await starting;
  assert.equal(check.active, false);
  assert.ok(tracks.every((track) => track.readyState === 'ended'));
  assert.ok(contexts.every((context) => context.state === 'closed'));
  assert.deepEqual(actions, afterStop);
  assert.deepEqual(requests, [{ audio: true }]);
  assertPrivate();
});

test('Permission denial resolves safely without leaking device details in diagnostics', async () => {
  const { check, contexts, requests, deny, peaks, assertPrivate } = setup();
  const starting = check.start();
  deny(new DOMException('Private microphone 1 blocked (secret-device-1)', 'NotAllowedError'));
  await assert.doesNotReject(starting);
  assert.equal(peaks.at(-1), null);
  assert.deepEqual(requests, [{ audio: true }]);
  assert.equal(check.active, false);
  assert.ok(contexts.every((context) => context.state === 'closed'));
  assertPrivate();
});

test('Five seconds of sampling logs peak RMS, closes capture and ignores late events', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { check, grant, tracks, traces, contexts, assertPrivate } = setup();
  grant();
  await check.start();
  t.mock.timers.tick(4999);
  assert.equal(check.active, true);
  t.mock.timers.tick(1);
  assert.equal(check.active, false);
  assert.ok(tracks.every((track) => track.readyState === 'ended'));
  assert.equal(contexts[0].state, 'closed');
  assert.match(traces.at(-1)[1], /complete · peak -6 dBFS/);
  const count = traces.length;
  tracks[0].onmute();
  tracks[0].onended();
  assert.equal(traces.length, count);
  assertPrivate();
});

test('Muted tracks and disconnected devices never log a fabricated level', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const disconnect of [true, false]) {
    const { check, grant, tracks, traces, peaks, assertPrivate } = setup();
    tracks[0].muted = true;
    grant();
    await check.start();
    assert.equal(check.active, true);
    if (disconnect) tracks[0].onended();
    t.mock.timers.tick(5000);
    assert.equal(check.active, false);
    assert.equal(peaks.at(-1), null);
    assert.equal(traces.at(-1)[1], (disconnect ? 'ended' : 'muted') + ' · no readings');
    assertPrivate();
  }
});
