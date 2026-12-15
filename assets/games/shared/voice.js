// One utterance at a time. Never start automatically or keep a recording.
// A fresh recognizer and identity checks isolate late callbacks on Safari.
export function makeVoice(locale, handlers, browser = window) {
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  const synth = browser.speechSynthesis;
  let active = null,
    utterance = null,
    watchdog;
  function trace(name, detail = '') {
    try {
      handlers.trace?.(name, detail);
    } catch {}
  }
  function silence() {
    if (!utterance) return;
    utterance = null;
    try {
      synth.cancel();
    } catch {}
  }

  // A normal single-answer session ends by itself. In particular, never
  // abort WebKit from its own final result handler.
  function release(abort = false) {
    if (!active) return;
    const previous = active;
    active = null;
    clearTimeout(watchdog);
    if (previous.state === 'cue') silence();
    if (abort && previous.session) {
      try {
        previous.session.abort();
      } catch {}
    }
    trace('stop');
    handlers.status('');
  }
  function stop() {
    release(true);
  }
  function finish() {
    active?.finish?.('button');
  }

  function listen({ cue = '' } = {}) {
    if (active) return stop();
    silence();
    const attempt = { state: 'starting', session: null };
    active = attempt;
    function status(state) {
      attempt.state = state;
      handlers.status(state);
    }
    function fail(reason, event = 'error', detail = reason, abort = false, message = '') {
      if (active !== attempt) return;
      trace(event, detail);
      release(abort);
      handlers.failed(reason, message);
    }
    function arm(ms, callback) {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        if (active !== attempt) return;
        if (callback) return callback();
        fail('timeout', 'timeout', ms + ' ms', true);
      }, ms);
    }
    function start() {
      if (active !== attempt) return;
      status('starting');
      trace('start', locale);
      if (!Recognition) return fail('unsupported');
      let session;
      try {
        session = new Recognition();
      } catch (error) {
        return fail(
          'unsupported',
          'error',
          ['unsupported', error?.name, error?.message].filter(Boolean).join(' · '),
        );
      }
      attempt.session = session;
      let finalChoices;
      function deliver() {
        if (active !== attempt) return;
        release();
        handlers.heard(finalChoices);
      }
      attempt.finish = (why) => {
        if (active !== attempt || attempt.state !== 'listening' || finalChoices) return;
        if (typeof session.stop !== 'function') return fail('timeout', 'timeout', '10000 ms', true);
        trace('finish', why);
        status('finishing');
        // stop() requests the remaining transcript. abort() would discard it.
        arm(3500);
        try {
          session.stop();
        } catch (error) {
          fail('unavailable', 'error', error?.message || 'Could not finish', true);
        }
      };
      try {
        session.lang = locale;
        session.continuous = false;
        session.interimResults = false;
        session.maxAlternatives = 3;
        if (handlers.trace) {
          for (const name of ['soundstart', 'speechstart', 'speechend', 'soundend', 'audioend']) {
            session['on' + name] = () => {
              if (attempt === active) trace(name);
            };
          }
        }
        // Chrome may start the recognition service several hundred milliseconds
        // before capture. Do not invite a short answer in that gap.
        const reportsAudio = 'onaudiostart' in session;
        function ready() {
          if (active !== attempt || attempt.state !== 'starting' || finalChoices) return;
          trace('listening');
          status('listening');
          arm(10000, () => attempt.finish('time limit'));
        }
        session.onaudiostart = () => {
          if (active !== attempt) return;
          trace('audiostart');
          ready();
        };
        session.onstart = () => {
          if (active !== attempt || attempt.state !== 'starting' || finalChoices) return;
          if (!reportsAudio) return ready();
          trace('recognizer ready');
          // Some implementations expose the handler but never fire the event.
          arm(1000, () => {
            trace('audiostart missing', 'using recognizer start');
            ready();
          });
        };
        session.onresult = (event) => {
          if (active !== attempt || finalChoices) return;
          const result = event.results?.[event.resultIndex || 0];
          if (!result) return trace('result', 'empty');
          if (result.isFinal === false) return trace('result', 'interim');
          const choices = Array.from(result, (entry) => entry.transcript).filter(Boolean);
          if (!choices.length) return fail('no-speech', 'result', 'empty final');
          trace('result', 'final (' + choices.length + ')');
          finalChoices = choices;
          // Let audio capture end before playing a correct answer. Some engines
          // occasionally omit end, so do not hold a valid answer indefinitely.
          arm(750, deliver);
        };
        session.onnomatch = () => (finalChoices ? deliver() : fail('no-speech', 'nomatch'));
        session.onend = () => {
          if (active !== attempt) return;
          if (!finalChoices) return fail('ended-empty', 'end', 'no final result');
          trace('end');
          deliver();
        };
        session.onerror = (e) => {
          if (finalChoices) return deliver();
          fail(e.error, 'error', [e.error, e.message].filter(Boolean).join(' · '), false, e.message);
        };
        arm(18000);
        session.start();
      } catch (error) {
        fail(
          'unavailable',
          'error',
          ['unavailable', error?.name, error?.message].filter(Boolean).join(' · '),
          true,
        );
      }
    }
    if (!cue || !Recognition) return start();
    // Optional iPadOS workaround for WebKit bug 321436. Start only from the
    // requested cue's own end event. A late callback must never open the mic.
    status('cue');
    trace('cue', locale + ' · ' + cue);
    arm(6500, () => fail('cue-failed', 'cue error', 'No playback completion'));
    play(
      cue,
      locale,
      () => fail('cue-failed', 'cue error', 'Playback unavailable'),
      () => {
        if (active !== attempt) return;
        trace('cue end');
        start();
      },
    );
  }
  function speak(text, language = locale, onFailure = () => {}) {
    stop();
    return play(text, language, onFailure);
  }
  function play(text, language, onFailure, onEnd) {
    silence();
    if (!synth || !browser.SpeechSynthesisUtterance) return onFailure();
    try {
      const voices = synth.getVoices();
      const available = voices.filter(
        (v) => v.lang.toLowerCase().split(/[-_]/)[0] === language.slice(0, 2),
      );
      const match =
        available.find((v) => v.lang === language && v.localService) ||
        available.find((v) => v.lang === language) ||
        available[0];
      if (!match && voices.length) return onFailure();
      const u = new browser.SpeechSynthesisUtterance(text);
      u.lang = language;
      if (match) u.voice = match;
      u.rate = 0.88;
      utterance = u;
      u.onend = () => {
        if (utterance !== u) return;
        utterance = null;
        onEnd?.();
      };
      u.onerror = (e) => {
        if (utterance !== u) return;
        utterance = null;
        if (onEnd || !['canceled', 'interrupted'].includes(e.error)) onFailure();
      };
      synth.speak(u);
    } catch {
      utterance = null;
      onFailure();
    }
  }
  return {
    listen,
    finish,
    stop,
    silence,
    speak,
    get listening() {
      return !!active;
    },
    input: !!Recognition,
    output: !!(synth && browser.SpeechSynthesisUtterance),
  };
}
