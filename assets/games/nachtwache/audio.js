// Nachtwache's small instrument bank. All effects are synthesized locally.
(() => {
  'use strict';
  let context, output;
  let enabled = true;
  const voices = new Set();
  const scale = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2];

  // Call on a real gesture, including the first one after returning to the tab.
  function unlock() {
    if (!enabled) return;
    try {
      if (!context || context.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const next = new Audio();
        const bus = next.createGain();
        bus.gain.value = 0.6;
        bus.connect(next.destination);
        voices.clear();
        context = next;
        output = bus;
      }
      if (context.state !== 'running') context.resume()?.catch(() => {});
    } catch {
      /* Play silently when the browser blocks audio. */
    }
  }

  function setEnabled(on) {
    if (enabled === Boolean(on)) return;
    enabled = Boolean(on);
    if (enabled) {
      unlock();
      try {
        output?.gain.setTargetAtTime(0.6, context.currentTime, 0.006);
      } catch {}
      return;
    }
    if (!context) return;
    // Cancel even the notes of a jingle that haven't started yet.
    for (const voice of voices) {
      try {
        voice.stop(context.currentTime + 0.012);
      } catch {}
    }
    try {
      output.gain.setTargetAtTime(0, context.currentTime, 0.003);
    } catch {}
  }

  function play(name, index = 0) {
    if (!enabled || !context || context.state === 'closed') return;
    const now = context.currentTime;
    // Semitones relative to D4. A tiny pitch drop softens the transient.
    function note(pitch, delay, duration, volume, type = 'sine', bend = 0.18) {
      if (voices.size >= 48) return;
      const tone = context.createOscillator();
      const env = context.createGain();
      const start = now + delay;
      const hz = 293.665 * Math.pow(2, pitch / 12);
      tone.type = type;
      tone.frequency.setValueAtTime(hz * Math.pow(2, bend / 12), start);
      tone.frequency.exponentialRampToValueAtTime(hz, start + duration * 0.36);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(volume, start + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      tone.connect(env);
      env.connect(output);
      tone.onended = () => {
        voices.delete(tone);
        tone.disconnect();
        env.disconnect();
      };
      tone.start(start);
      tone.stop(start + duration + 0.01);
      voices.add(tone);
    }

    function chime(pitch, delay, duration) {
      note(pitch, delay, duration, 0.115);
      note(pitch + 12.06, delay, duration * 0.55, 0.032);
      note(pitch + 19.17, delay, duration * 0.28, 0.012);
    }

    try {
      switch (name) {
        case 'click':
          note(4, 0, 0.12, 0.1, 'triangle', 4);
          note(16, 0, 0.08, 0.04);
          break;
        case 'start':
          [0, 7, 14, 16].forEach((p, i) => chime(p, i * 0.095, 0.55));
          break;
        case 'letter': {
          const p = scale[Math.abs(Math.trunc(index) || 0) % scale.length];
          note(p, 0, 0.145, 0.072, 'triangle', 1.1);
          note(p + 12, 0, 0.11, 0.024);
          break;
        }
        case 'error':
          note(-9, 0, 0.15, 0.12, 'triangle', 7);
          note(-16, 0.035, 0.14, 0.1);
          break;
        case 'clear':
          chime(12, 0, 0.38);
          chime(19, 0.072, 0.56);
          break;
        case 'hurt':
          note(-5, 0, 0.31, 0.15, 'triangle', 7);
          note(-12, 0.105, 0.42, 0.16, 'triangle', 6);
          break;
        case 'wave':
          [4, 7, 12].forEach((p, i) => chime(p, 0.15 + i * 0.115, 0.7));
          break;
        case 'win':
          [0, 4, 7, 12, 16, 19, 24].forEach((p, i) => chime(p, 0.14 + i * 0.12, 0.95));
          note(-12, 0.5, 1.2, 0.12, 'triangle');
          note(12, 0.86, 1.2, 0.095);
          break;
        case 'lose':
          [7, 3, 0, -5, -12].forEach((p, i) => chime(p, 0.25 + i * 0.18, 0.96));
          break;
        case 'hint':
          chime(7, 0, 0.34);
          chime(14, 0.11, 0.42);
          break;
      }
    } catch {
      /* Audio availability never affects gameplay. */
    }
  }

  window.audioFX = { unlock, setEnabled, play };
})();
