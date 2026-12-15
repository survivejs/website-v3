// A pocket musette, a nylon string and a page turn, sampled once on first use.
(() => {
  'use strict';
  const voices = new Set();
  const phrase = [0, 4, 7, 9, 7, 4, 2, 4, 7, 12, 9, 7];
  const level = 0.7;
  let ctx, bus, reed, string, paper;
  let enabled = true;

  function instruments(audio) {
    const rate = 24000;
    const sample = (seconds, render) => {
      const buffer = audio.createBuffer(1, Math.round(seconds * rate), rate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = render(i / rate);
      return buffer;
    };
    const c = 2 * Math.PI * 261.626;
    const { sin, exp } = Math;

    // Two accordion reeds tuned a few cents apart produce the musette shimmer.
    function rank(x) {
      return 0.52 * sin(x) + 0.2 * sin(2 * x) + 0.1 * sin(3 * x) + 0.045 * sin(5 * x);
    }
    const accordion = sample(1, (t) => 0.62 * rank(c * t) + 0.38 * rank(c * t * 1.01));
    const guitar = sample(
      0.82,
      (t) =>
        0.63 * sin(c * t) * exp(-6 * t) +
        0.24 * sin(2.002 * c * t) * exp(-12 * t) +
        0.1 * sin(3.008 * c * t) * exp(-26 * t) +
        0.05 * sin(5.021 * c * t) * exp(-50 * t),
    );

    // A soft sweep of filtered noise and a shorter flutter as the page lands.
    let fast = 0,
      slow = 0;
    const page = sample(0.36, (t) => {
      fast += 0.57 * (Math.random() * 2 - 1 - fast);
      slow += 0.18 * (fast - slow);
      const sweep = exp(-(((t - 0.11) / 0.064) ** 2));
      const flutter = exp(-(((t - 0.247) / 0.036) ** 2));
      return (fast - slow) * (sweep + 0.62 * flutter);
    });
    return [accordion, guitar, page];
  }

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
        [reed, string, paper] = instruments(next);
        voices.clear();
        ctx = next;
        bus = output;
      }
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
    } catch {
      // A blocked audio context must not prevent keyboard play.
    }
  }

  function setEnabled(on) {
    if (enabled === Boolean(on)) return;
    enabled = Boolean(on);
    if (enabled) unlock();
    if (!ctx || ctx.state === 'closed') return;
    try {
      const now = ctx.currentTime;
      bus.gain.setTargetAtTime(enabled ? level : 0, now, 0.003);
      if (!enabled) {
        // Also cancel any future notes in a chapter-ending phrase.
        for (const voice of voices) voice.stop(now + 0.015);
      }
    } catch {
      // The audio device can disappear when switching apps on a phone.
    }
  }

  function play(name, index = 0) {
    if (!enabled || !ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    const speech = window.speechSynthesis;
    const volume = speech?.speaking || speech?.pending ? 0.18 : 1;

    function note(instrument, semitones, delay, strength, length) {
      if (voices.size >= 24) return;
      const voice = ctx.createBufferSource();
      const envelope = ctx.createGain();
      const start = now + delay;
      const gain = envelope.gain;
      const peak = strength * volume;
      voice.buffer = instrument;
      voice.playbackRate.value = 2 ** (semitones / 12);
      gain.setValueAtTime(0, start);
      gain.linearRampToValueAtTime(peak, start + (instrument === reed ? 0.028 : 0.003));
      gain.setValueAtTime(peak, start + length * 0.68);
      gain.exponentialRampToValueAtTime(0.0001, start + length);
      voice.connect(envelope);
      envelope.connect(bus);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        envelope.disconnect();
      };
      voice.start(start);
      voice.stop(start + length + 0.005);
      voices.add(voice);
    }

    function melody(notes, beat, hold, strength) {
      notes.forEach((key, i) => {
        const last = i === notes.length - 1;
        note(reed, key, 0.04 + i * beat, strength, last ? hold : beat * 1.18);
      });
    }
    try {
      switch (name) {
        case 'click':
          note(string, 7, 0, 0.08, 0.085);
          break;
        case 'start':
          note(paper, 1, 0, 0.04, 0.34);
          note(string, -12, 0.04, 0.13, 0.56);
          melody([4, 7, 9, 7], 0.11, 0.22, 0.087);
          break;
        case 'letter':
          note(string, phrase[Math.abs(Math.trunc(index) || 0) % phrase.length], 0, 0.079, 0.14);
          break;
        case 'clear':
          note(string, 4, 0, 0.105, 0.18);
          note(string, 12, 0.055, 0.074, 0.18);
          break;
        case 'error':
          note(string, -5, 0, 0.12, 0.09);
          note(string, -6, 0.045, 0.11, 0.11);
          break;
        case 'hurt':
          note(string, -2, 0, 0.14, 0.16);
          note(string, -9, 0.085, 0.12, 0.2);
          break;
        case 'hint':
          note(string, 2, 0, 0.11, 0.31);
          note(string, 9, 0.085, 0.1, 0.29);
          break;
        case 'wave':
          note(paper, 0, 0, 0.07, 0.36);
          note(string, -5, 0.04, 0.13, 0.5);
          melody([2, 5, 11, 12], 0.135, 0.33, 0.095);
          break;
        case 'win':
          note(paper, -1, 0, 0.065, 0.38);
          note(string, -12, 0.04, 0.13, 0.6);
          note(string, -5, 0.46, 0.12, 0.49);
          note(string, -12, 0.88, 0.15, 0.7);
          note(string, 4, 0.93, 0.1, 0.45);
          melody([4, 7, 12, 11, 9, 7, 12], 0.14, 0.44, 0.105);
          break;
        case 'lose':
          melody([7, 4, 2, -3], 0.16, 0.39, 0.078);
          note(string, -15, 0.52, 0.12, 0.6);
          break;
      }
    } catch {
      // Output may have been interrupted by the microphone or a device change.
    }
  }

  window.audioFX = { unlock, setEnabled, play };
})();
