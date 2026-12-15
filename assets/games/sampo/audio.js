// A small, original instrument inspired by a five-string kantele.
// The string is synthesized once per audio context. Each key reuses its buffer.
(() => {
  'use strict';
  const tuning = [0, 2, 3, 5, 7]; // D E F G A
  const phrase = [0, 1, 2, 4, 3, 2, 1, 3, 2, 1, 0, 2, 3, 4];
  const voices = new Set();
  const level = 0.72;
  let ctx, bus, string;
  let enabled = true;

  function makeString(audio) {
    const rate = 32000;
    const source = audio.createBuffer(1, rate * 2, rate);
    const data = source.getChannelData(0);

    // Slightly stretched overtones decay faster than the fundamental.
    // A close pair of pitches adds a gentle shimmer to the sustained tone.
    function partial(frequency, amount, decay) {
      const angle = (2 * Math.PI * frequency) / rate;
      const damping = Math.exp(-1 / (decay * rate));
      const a = 2 * Math.cos(angle) * damping;
      const b = damping * damping;
      let y1 = 0;
      let y2 = (-Math.sin(angle) * amount) / damping;
      for (let i = 0; i < data.length; i++) {
        const sample = a * y1 - b * y2;
        data[i] += sample;
        y2 = y1;
        y1 = sample;
      }
    }
    const root = 293.665;
    partial(root, 0.55, 0.37);
    partial(root + 1.15, 0.12, 0.44);
    partial(root * 2.001, 0.28, 0.24);
    partial(root * 3.005, 0.13, 0.16);
    partial(root * 4.009, 0.072, 0.098);
    partial(root * 5.017, 0.037, 0.074);
    partial(root * 7.044, 0.039, 0.049);
    partial(root * 8.058, 0.028, 0.038);
    partial(181, 0.13, 0.042); // Short body resonance.
    for (let i = 0; i < 80; i++) data[i] *= i / 80;
    for (let i = 1; i < 900; i++) data[data.length - i] *= i / 900;
    return source;
  }

  // Call on a real gesture, including after returning from another tab.
  function unlock() {
    if (!enabled) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const next = new Audio();
        const output = next.createGain();
        output.gain.value = level;
        output.connect(next.destination);
        const pluck = makeString(next);
        voices.clear();
        ctx = next;
        bus = output;
        string = pluck;
      }
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
    } catch {
      // The game can run without audio.
    }
  }

  function setEnabled(on) {
    if (enabled === Boolean(on)) return;
    enabled = Boolean(on);
    if (enabled) unlock();
    if (!ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    try {
      bus.gain.setTargetAtTime(enabled ? level : 0, now, 0.003);
    } catch {}
    if (!enabled) {
      // Stop any remaining tones, including future notes of a scheduled cadence.
      for (const voice of voices) {
        try {
          voice.stop(now + 0.015);
        } catch {}
      }
    }
  }

  function play(name, index = 0) {
    if (!enabled || !ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    function pluck(key, delay, volume, length, octave = 0) {
      if (voices.size >= 24) return;
      const voice = ctx.createBufferSource();
      const envelope = ctx.createGain();
      const start = now + delay;
      voice.buffer = string;
      voice.playbackRate.value = 2 ** (octave + tuning[key] / 12);
      envelope.gain.setValueAtTime(volume, start);
      envelope.gain.setValueAtTime(volume, start + length * 0.18);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
      voice.connect(envelope);
      envelope.connect(bus);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        envelope.disconnect();
      };
      voice.start(start);
      voice.stop(start + length + 0.008);
      voices.add(voice);
    }

    try {
      switch (name) {
        case 'click':
          pluck(4, 0, 0.107, 0.115);
          break;
        case 'start':
          [0, 4, 2, 1, 0].forEach((key, i) => pluck(key, i * 0.105, i === 4 ? 0.15 : 0.12, 0.96));
          break;
        case 'letter':
          pluck(phrase[Math.abs(Math.trunc(index) || 0) % phrase.length], 0, 0.092, 0.245);
          break;
        case 'clear':
          pluck(0, 0, 0.146, 0.65);
          pluck(4, 0.059, 0.114, 0.73);
          pluck(0, 0.124, 0.073, 0.53, 1);
          break;
        case 'error':
          pluck(1, 0, 0.155, 0.114, -1);
          pluck(0, 0.045, 0.138, 0.125, -1);
          break;
        case 'hurt':
          [4, 2, 0].forEach((key, i) => pluck(key, i * 0.098, 0.19, 0.47, -1));
          break;
        case 'hint':
          pluck(1, 0, 0.114, 0.49);
          pluck(3, 0.136, 0.109, 0.71);
          break;
        case 'wave':
          [0, 2, 3, 4].forEach((key, i) => pluck(key, 0.06 + i * 0.13, 0.136, 0.95));
          pluck(0, 0.45, 0.107, 1.18, -1);
          break;
        case 'win':
          [0, 1, 2, 4, 3, 1, 0].forEach((key, i) => pluck(key, 0.06 + i * 0.164, 0.139, 1.17));
          pluck(0, 0.06, 0.126, 1.36, -1);
          pluck(4, 1.083, 0.112, 1.34);
          pluck(0, 1.142, 0.089, 1.17, 1);
          break;
        case 'lose':
          [4, 3, 2, 1].forEach((key, i) => pluck(key, 0.1 + i * 0.196, 0.125, 0.87));
          pluck(0, 0.965, 0.168, 1.42, -1);
          break;
      }
    } catch {
      // A suspended context or unavailable output must not interrupt typing.
    }
  }

  window.audioFX = { unlock, setEnabled, play };
})();
