// Loaded only with ?debug=voice. No network, microphone or clipboard access on open.
import { makeLevelCheck } from './mic-level.js';
import { makeVoice } from './voice.js';
import { selectSpoken } from './spoken.js';
import { icon } from './icons.js';

import { makeVoiceLog, quote } from './voice-log.js';

const wave =
  '<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M2 10v4m5-9v14m5-17v20m5-15v10m5-7v4"/></svg></i>';
export function installVoiceDebug({ locale, beforeOpen, afterClose }) {
  const language = locale.slice(0, 2);
  const { cueWord, displayName, samples } = {
    de: {
      displayName: 'German',
      cueWord: 'Bereit',
      samples: ['danke', 'die Katze', 'die Tür', 'die Straße', 'das Mädchen', 'grün'],
    },
    fi: {
      displayName: 'Finnish',
      cueWord: 'Valmis',
      samples: ['kiitos', 'pöytä', 'pöllö', 'jääkaappi', 'keskiyö', 'syödä'],
    },
    fr: {
      displayName: 'French',
      cueWord: 'Prêt',
      samples: ['merci', 'le renard', 'l’école', 'le cœur', 'la forêt', 's’il vous plaît'],
    },
  }[language];
  const api = window.SpeechRecognition
    ? 'SpeechRecognition'
    : window.webkitSpeechRecognition
      ? 'webkitSpeechRecognition'
      : 'SpeechRecognition unavailable';
  const modal = document.createElement('dialog');
  modal.id = 'voice-debug';
  modal.className = 'vd-' + language;
  modal.setAttribute('aria-labelledby', 'vd-title');
  modal.innerHTML = `
    <header><h2 id="vd-title">Voice debugger</h2><span class="vd-locale">${locale}</span>
      <button class="round" id="vd-close" aria-label="Close debugger">${icon('x')}</button>
    </header>
    <div class="vd-body">
      <section class="vd-meter" aria-label="Microphone input">
        <div class="vd-row">
          <button id="vd-check" class="vd-minor">Check mic level</button>
          <div class="vd-reading">
            <div class="vd-track" aria-hidden="true"><div id="vd-bar"></div></div>
            <span id="vd-peak">Peak — dBFS</span>
          </div>
        </div>
        <p id="vd-mic-note" role="status">Speak for 5 seconds. Audio stays on this device.</p>
        <div id="vd-device"></div>
      </section>
      <section class="vd-tests">
        <label for="vd-sample">Test word</label>
        <div class="vd-row"><select id="vd-sample" lang="${locale}"></select>
          <button id="vd-hear" class="vd-minor" aria-label="Hear the test word">${icon('sound')}</button>
        </div>
        <label id="vd-cue-row"><span>Safari cue · “${cueWord}”</span><input id="vd-cue" type="checkbox" role="switch" aria-label="Safari cue"></label>
        <div class="vd-row vd-actions">
          <button id="vd-listen">${icon('mic')}Test speech</button>
          <button id="vd-finish" class="vd-minor" hidden>Finish</button>
          <button id="vd-cancel" class="vd-minor" hidden>Cancel</button>
        </div>
        <p id="vd-privacy">Wait for Listening, say the word once and let the test finish. Your browser may send audio to its speech service.</p>
        <label for="vd-dictate">Keyboard dictation</label>
        <form class="vd-row" id="vd-form">
          <input id="vd-dictate" type="text" lang="${locale}" placeholder="Dictate or type here" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="160" enterkeyhint="done" />
          <button type="submit" class="vd-minor">Check</button>
        </form>
        <p>Tap the field, then use the ${displayName} keyboard’s mic or Globe + D on Magic Keyboard.</p>
      </section>
      <section class="vd-output">
        <div class="vd-summary" role="status" aria-live="polite">
          <div class="vd-events"><strong id="vd-status"></strong><span id="vd-source"></span></div>
          <p id="vd-note"></p>
          <dl><dt>Expected</dt><dd id="vd-goal"></dd><dt>Heard</dt><dd id="vd-heard"></dd><dt>Alternatives</dt><dd id="vd-alts"></dd></dl>
        </div>
        <div class="vd-events">Event log <span id="vd-api"></span></div>
        <div id="vd-log" role="region" aria-label="Voice events" tabindex="0"></div>
      </section>
    </div>
    <footer><span id="vd-info" role="status"></span>
      <button class="vd-minor" id="vd-clear">Clear</button>
      <button class="vd-minor" id="vd-copy">Copy log</button>
    </footer>
    <textarea id="vd-manual" hidden readonly aria-label="Log to copy manually"></textarea>`;
  document.body.append(modal);
  const el = (id) => modal.querySelector('#vd-' + id);
  const sample = el('sample'),
    field = el('dictate'),
    mic = el('listen'),
    log = el('log');
  for (const s of samples) sample.add(new Option(s, s));
  el('api').textContent = api;
  const privacy = 'The log includes transcripts. Reload to erase it.';
  el('info').textContent = privacy;
  let latest;
  function draw(last, rows) {
    latest = last;
    el('source').textContent = last.source || '';
    el('status').textContent = last.status;
    el('status').dataset.state = last.state;
    el('note').textContent = last.note;
    el('goal').textContent = last.expected.join(' · ') || sample.value;
    el('heard').textContent = last.heard.length ? quote(last.heard[0]) : '—';
    el('alts').textContent = last.heard.slice(1).map(quote).join(' · ') || '—';
    // Raw speech is untrusted. Never interpolate it into HTML or a URL.
    const frag = document.createDocumentFragment();
    for (const [stamp, name, detail] of rows) {
      const line = document.createElement('div'),
        t = document.createElement('time'),
        event = document.createElement('b');
      t.textContent = stamp;
      event.textContent = name;
      line.append(t, event, document.createTextNode(detail ? '  ' + detail : ''));
      frag.append(line);
    }
    log.replaceChildren(frag);
    log.scrollTop = log.scrollHeight;
  }
  const monitor = makeVoiceLog(locale, api, draw);
  const trace = monitor.trace;
  const cue = el('cue');
  cue.checked = new URLSearchParams(location.search).get('cue') === '1';
  const selectedCue = () => (cue.checked ? cueWord : '');
  cue.onchange = () => trace('Safari cue', selectedCue() || 'off');
  // The browser may not expose microphone permission to web pages.
  // Never request a media stream just to inspect a setting.
  function environment() {
    trace(
      'context',
      (window.isSecureContext ? 'secure' : 'insecure') + ' · ' + (self === top ? 'top level' : 'embedded'),
    );
    try {
      const policy = document.permissionsPolicy || document.featurePolicy;
      if (policy?.allowsFeature('microphone') === false)
        trace('policy', 'Microphone blocked by page policy');
    } catch {}
    try {
      navigator.permissions.query({ name: 'microphone' }).then(
        (permission) => {
          const report = () => trace('mic permission', permission.state);
          report();
          permission.onchange = report;
        },
        () => trace('mic permission', 'Not exposed by browser'),
      );
    } catch {
      trace('mic permission', 'Not exposed by browser');
    }
  }
  environment();
  function showResult() {
    const body = modal.querySelector('.vd-body'),
      summary = modal.querySelector('.vd-summary');
    if (modal.open && summary.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom) {
      body.scrollTop += summary.getBoundingClientRect().top - body.getBoundingClientRect().top - 10;
    }
  }
  const target = () => ({ word: sample.value });
  function compare(choices) {
    monitor.result(choices, selectSpoken(choices, [target()], language));
    showResult();
  }
  const check = el('check');
  const micHint = el('mic-note').textContent;
  function paintLevel(db, peak) {
    el('bar').style.transform = 'scaleX(' + Math.min(1, Math.max(0, (db + 72) / 72)) + ')';
    el('peak').textContent = 'Peak ' + (peak == null ? '—' : Math.round(peak)) + ' dBFS';
  }
  function lockInputs(locked) {
    sample.disabled = cue.disabled = el('hear').disabled = locked;
  }
  const meter = makeLevelCheck({
    trace,
    level: paintLevel,
    status(state, note, label) {
      const busy = state !== 'done';
      check.textContent = busy ? 'Stop check' : 'Check mic level';
      check.classList.toggle('active', busy);
      mic.disabled = busy;
      lockInputs(busy);
      el('mic-note').textContent = note;
      el('device').textContent = label;
    },
  });
  check.onclick = () => {
    if (meter.active) return meter.stop();
    if (tester.listening) return;
    tester.silence();
    resetCopy();
    meter.start();
  };
  function showState(state) {
    lockInputs(!!state);
    check.disabled = !!state;
    el('finish').hidden = state !== 'listening';
    el('cancel').hidden = !state;
    mic.classList.toggle('active', !!state);
    mic.disabled = !!state;
    mic.innerHTML =
      {
        cue: 'Playing cue…',
        starting: 'Starting…',
        listening: 'Listening…',
        finishing: 'Checking…',
      }[state] || icon('mic') + 'Test speech';
    if (state) monitor.listening(state);
  }
  const tester = makeVoice(locale, {
    status: showState,
    trace,
    heard: compare,
    failed(reason, message) {
      monitor.failed(reason, message);
      showResult();
    },
  });
  function stop(reason) {
    meter.stop();
    if (tester.listening) monitor.cancel(reason);
    tester.stop();
    tester.silence();
  }
  el('cancel').onclick = () => stop('Cancelled by player');
  el('finish').onclick = () => tester.finish();
  mic.onclick = () => {
    if (meter.active || tester.listening) return;
    resetCopy();
    monitor.begin('Speech test', [sample.value]);
    tester.listen({ cue: selectedCue() });
  };
  sample.onchange = () => {
    stop('Changed test word');
    field.value = '';
    monitor.select();
    trace('word', sample.value);
  };
  el('hear').onclick = () => {
    stop('Playback requested');
    trace('playback', locale + ' · ' + sample.value);
    tester.speak(sample.value, locale, () => {
      trace('playback error', 'No ' + displayName + ' voice available');
      el('info').textContent = 'No ' + displayName + ' voice available.';
    });
  };
  field.onfocus = () => {
    stop('Keyboard field selected');
    trace('focus', 'test field');
  };
  field.oninput = (e) => trace('input', e.inputType || 'field changed');
  el('form').onsubmit = (e) => {
    e.preventDefault();
    stop('Keyboard check');
    if (!field.value.trim()) {
      field.focus();
      return;
    }
    field.blur();
    resetCopy();
    monitor.begin('Keyboard test', [sample.value]);
    compare([field.value]);
  };
  let reportId = 0;
  function resetCopy() {
    reportId++;
    el('manual').hidden = true;
    el('manual').value = '';
    el('info').textContent = privacy;
  }
  el('copy').onclick = async () => {
    resetCopy();
    const id = reportId,
      text = monitor.report();
    try {
      await navigator.clipboard.writeText(text);
      if (id === reportId) el('info').textContent = 'Log copied, including transcripts.';
    } catch {
      if (id !== reportId) return;
      const box = el('manual');
      el('info').textContent = 'Select and copy the log below.';
      box.value = text;
      box.hidden = false;
      box.focus();
      box.select();
    }
  };
  el('clear').onclick = () => {
    stop('Cleared');
    resetCopy();
    field.value = '';
    paintLevel(-100, null);
    el('mic-note').textContent = micHint;
    el('device').textContent = '';
    monitor.reset();
    modal.querySelector('.vd-body').scrollTop = 0;
  };
  function close() {
    stop('Closed debugger');
    resetCopy();
    field.blur();
    modal.close();
    afterClose();
  }
  el('close').onclick = close;
  modal.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  function open() {
    if (modal.open) return;
    beforeOpen();
    // Make the last round reproducible without changing its score or review list.
    if (latest.source?.startsWith('Game')) {
      sample.replaceChildren();
      for (const word of new Set([...latest.expected, ...samples])) sample.add(new Option(word, word));
      sample.value = latest.matched || latest.expected[0];
      field.value = '';
    }
    modal.showModal();
    modal.querySelector('.vd-body').scrollTop = 0;
    log.scrollTop = log.scrollHeight;
    if (latest.source) showResult();
  }
  function launcher() {
    const btn = document.createElement('button');
    btn.className = 'vd-launch pill';
    btn.title = 'Voice log';
    btn.setAttribute('aria-label', 'Voice log');
    btn.innerHTML = wave + '<span>Voice log</span>';
    btn.onclick = () => {
      btn.blur();
      open();
    };
    return btn;
  }
  document.querySelector('.controls').prepend(launcher());
  document.querySelector('.dialog-head .close').before(launcher());
  window.addEventListener('focus', () => trace('focus', 'window'));
  document.addEventListener('visibilitychange', () => {
    trace('visibility', document.visibilityState);
    if (document.hidden) stop('Page hidden');
  });
  window.addEventListener('pagehide', () => stop('Leaving page'));
  return {
    ...monitor,
    show: open,
    get cue() {
      return selectedCue();
    },
    get open() {
      return modal.open;
    },
  };
}
