import { selectSpoken } from './spoken.js';

const limit = (s) => String(s ?? '').slice(0, 320);
export const quote = (s) => JSON.stringify(limit(s));
const problems = {
  'no-speech': 'No speech recognized. Wait for Listening, then say the whole word.',
  'ended-empty':
    'Recognition ended without a transcript. Check the mic level, then let Test speech finish automatically.',
  aborted: 'The browser interrupted recognition. Check the focus events below.',
  'not-allowed': 'Access denied. Check microphone permission for this site in your browser.',
  'service-not-allowed': 'The speech service is disabled. Check Siri or try keyboard dictation.',
  'language-not-supported': 'This language is unavailable for live speech. Try keyboard dictation.',
  'audio-capture': 'No microphone input. Check your audio device.',
  'cue-failed': 'The spoken cue did not play. Turn off the cue or try keyboard dictation.',
  network: 'Speech service connection failed. Check your connection.',
  timeout: 'The speech service timed out. Check permissions and try again.',
  unsupported: 'Browser recognition is unavailable. Try keyboard dictation.',
};

// Both the isolated test and in-game attempts share this short-lived trace.
export function makeVoiceLog(locale, api, draw, time = () => performance.now()) {
  let start, rows, last;
  function select() {
    last = {
      status: 'Ready',
      note: 'Choose a word to test speech or dictation.',
      expected: [],
      heard: [],
      state: 'ready',
    };
  }
  function reset() {
    start = time();
    rows = [];
    select();
    trace('setup', locale + ' · ' + api);
  }
  function trace(name, detail = '') {
    const elapsed = ((time() - start) / 1000).toFixed(2);
    rows.push([elapsed + 's', name, limit(detail)]);
    if (rows.length > 80) rows.shift();
    draw(last, rows);
  }
  function begin(source, expected) {
    last = {
      source,
      status: 'Starting…',
      note: 'Waiting for the speech service.',
      expected: expected.map(limit),
      heard: [],
      state: 'waiting',
    };
    trace('attempt', source + ' · expected ' + last.expected.join(' / '));
  }
  function listening(phase = 'listening') {
    const phases = {
      cue: ['Playing cue…', 'Wait until the microphone is ready.'],
      starting: ['Starting…', 'Wait for Listening before you speak.'],
      listening: ['Listening…', 'Say the word once, then wait. The microphone should stop on its own.'],
      finishing: ['Checking…', 'Waiting for the final transcript.'],
    };
    if (!phases[phase]) return;
    const [status, note] = phases[phase];
    Object.assign(last, { status, note, state: 'waiting' });
    draw(last, rows);
  }
  function cancel(why) {
    if (last.state !== 'waiting') return;
    Object.assign(last, { status: 'Stopped', state: 'ready', note: why });
    trace('cancel', why);
  }
  function failed(reason, message) {
    const muted = reason === 'audio-capture' && /source is muted/i.test(message || '');
    Object.assign(last, {
      status: reason === 'ended-empty' ? 'No transcript' : reason || 'unavailable',
      state: 'issue',
      note: muted
        ? 'The browser reported a muted microphone. Check the audio input or try keyboard dictation.'
        : problems[reason] || 'Live speech failed. Try the keyboard field.',
    });
    trace('failure', reason);
  }
  function result(choices, match) {
    last.heard = choices.slice(0, 3).map(limit);
    last.matched = match?.word;
    const index = match ? choices.findIndex((x) => selectSpoken([x], [match], locale.slice(0, 2))) : -1;
    Object.assign(last, {
      status: match ? 'Matched' : 'No match',
      state: match ? 'match' : 'issue',
      note: match
        ? (index > 0 ? 'Alternative ' + index + ' matched ' : 'Matched ') + quote(match.word) + '.'
        : 'Compare the text with the full word, including accents.',
    });
    for (const [i, text] of last.heard.entries()) trace(i ? 'alternative ' + i : 'transcript', quote(text));
    trace('match', match ? 'yes · ' + quote(match.word) : 'no');
  }
  function report() {
    return ['Voice debugger · ' + locale + ' · ' + api, ...rows.map((r) => r.join(' ').trimEnd())].join(
      '\n',
    );
  }
  reset();
  return { trace, select, reset, begin, listening, failed, cancel, result, report };
}
