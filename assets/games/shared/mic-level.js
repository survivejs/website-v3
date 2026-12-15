// Debugger only. Measure short windows in memory and discard the samples.
// This stream is independent of the browser's speech recognition service.
export function rmsDb(samples) {
  let total = 0;
  for (const value of samples) total += value * value;
  return 10 * Math.log10(Math.max(1e-10, total / samples.length));
}

const errors = {
  NotAllowedError: 'Microphone access denied. Check site and system permissions.',
  NotFoundError: 'No microphone found. Check the selected input.',
  NotReadableError: 'Cannot open this microphone. Check the device or try another input.',
  NotSupportedError: 'This browser cannot measure microphone input.',
  AbortError: 'The browser interrupted the microphone check.',
};

export function makeLevelCheck({ status, level, trace }, browser = window) {
  let active;
  function release(stream) {
    for (const track of stream?.getTracks() || []) {
      try {
        track.stop();
      } catch {}
    }
  }
  function stop(reason = 'stopped', message = '') {
    const run = active;
    if (!run) return;
    active = null;
    clearTimeout(run.timer);
    if (run.frame != null) browser.cancelAnimationFrame(run.frame);
    release(run.stream);
    try {
      run.source?.disconnect();
    } catch {}
    try {
      run.context?.close().catch(() => {});
    } catch {}
    const result = run.count
      ? 'peak ' + Math.round(run.peak) + ' dBFS · ' + run.count + ' readings'
      : 'no readings';
    trace('mic check', reason + ' · ' + result);
    level(run.peak, run.count ? run.peak : null);
    if (!message) {
      if (!run.count) message = 'Check stopped before any readings.';
      else if (run.peak <= -99.5)
        message = 'No signal measured. Check the selected input and mute controls.';
      else if (run.peak < -60) message = 'Very low input. Check input volume and try again.';
      else message = 'Input detected. Try Test speech next.';
    }
    status('done', message, run.label);
  }
  function error(run, e) {
    if (active !== run) return;
    // Never log arbitrary error messages, device labels or identifiers.
    const name = Object.hasOwn(errors, e?.name) ? e.name : 'unavailable';
    stop(name, errors[name] || 'Unable to measure the microphone. Check your audio input.');
  }
  async function start() {
    if (active) return;
    const run = (active = { peak: -100, count: 0, label: '' });
    trace('mic check', 'requesting audio');
    status('starting', 'Waiting for microphone access…', '');
    level(-100, null);
    const devices = browser.navigator.mediaDevices;
    const Audio = browser.AudioContext || browser.webkitAudioContext;
    if (!devices?.getUserMedia || !Audio) return error(run, { name: 'NotSupportedError' });
    run.timer = setTimeout(
      () => stop('timeout', 'Microphone did not start. Check access and try again.'),
      30000,
    );
    try {
      // Resume within the tap gesture on WebKit, even if permission is pending.
      const context = (run.context = new Audio());
      const ready = context.state === 'running' ? undefined : context.resume();
      const capture = devices.getUserMedia({ audio: true }).then((stream) => {
        if (active !== run) return release(stream);
        run.stream = stream;
      });
      await Promise.all([ready, capture]);
      if (active !== run) return;
      const track = run.stream.getAudioTracks()[0];
      if (!track || track.readyState === 'ended') return error(run, { name: 'NotReadableError' });
      run.label = track.label || 'Default input';
      const report = () => {
        if (active !== run) return;
        trace('mic track', track.muted ? 'muted' : 'live');
        status(
          'measuring',
          track.muted
            ? 'Microphone muted. Check your input.'
            : 'Speak now. The check stops after 5 seconds.',
          run.label,
        );
      };
      track.onmute = track.onunmute = report;
      track.onended = () => {
        if (active === run) stop('ended', 'Microphone disconnected. Try again.');
      };
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      const data = new Float32Array(analyser.fftSize);
      run.source = context.createMediaStreamSource(run.stream);
      run.source.connect(analyser);
      // Do not connect to speakers. Keep only the peak in the event log.
      report();
      function read() {
        if (active !== run) return;
        try {
          if (context.state === 'running' && !track.muted) {
            analyser.getFloatTimeDomainData(data);
            const db = rmsDb(data);
            run.count++;
            run.peak = Math.max(run.peak, db);
            level(db, run.peak);
          }
          run.frame = browser.requestAnimationFrame(read);
        } catch (e) {
          error(run, e);
        }
      }
      clearTimeout(run.timer);
      run.timer = setTimeout(() => {
        if (active !== run) return;
        if (track.muted) return stop('muted', 'Microphone muted. Check your input.');
        if (context.state !== 'running') return stop('interrupted', 'Audio was suspended. Try again.');
        stop('complete');
      }, 5000);
      read();
    } catch (e) {
      error(run, e);
    }
  }
  return {
    start,
    stop,
    get active() {
      return !!active;
    },
  };
}
