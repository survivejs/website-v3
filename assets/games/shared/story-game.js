import { icon, svg } from '../shared/icons.js';
import { selectSpoken } from '../shared/spoken.js';
import { makeVoice } from '../shared/voice.js';
import { makeKeyboard } from '../shared/touch.js';

// Sampo and Fables share controls, speech, the wordbook and the round lifecycle.
// Each game supplies its own language rules, narrative, vocabulary and 3D stage.
export function runStoryGame({
  locale,
  language,
  storage,
  makeStage,
  tale,
  typing,
  rules,
  dictationMode = false,
}) {
  const code = locale.slice(0, 2);
  const { Round, deck, readPrefix, saveRecord, shuffled: shuffle } = rules;
  const { chapters, storyLine } = tale;

  const $ = (id) => document.getElementById(id);
  const words = window.WORDS,
    sound = window.audioFX,
    stage = makeStage();
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storage)) || {};
  } catch {}
  const settings = Object.assign(
    {
      level: 'auto',
      mode: 'learn',
      pace: 'normal',
      sound: true,
      keypad: 'auto',
      speak: false,
      shortcuts: true,
      still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    },
    saved.settings,
  );
  const stats = saved.stats || {};
  const keyboard = makeKeyboard(code, settings, (key) => {
    if (!game || page || game.phase !== 'active') return;
    sound.unlock();
    typeKey(key);
  });
  let best = saved.best || 0,
    canSave = true;
  function save() {
    try {
      localStorage.setItem(storage, JSON.stringify({ settings, stats, best }));
    } catch {
      canSave = false;
    }
  }
  function toggleHUD() {
    $('best').textContent = best.toLocaleString('en-US');
    $('mode-label').textContent = { learn: 'Learn mode', recall: 'Recall mode', dictee: 'Dictée' }[
      settings.mode
    ];
    $('sound').setAttribute('aria-pressed', String(settings.sound));
    $('sound').title = settings.sound ? 'Mute sound' : 'Enable sound';
    $('sound').firstElementChild.innerHTML = svg(settings.sound ? 'sound' : 'mute');
    sound.setEnabled(settings.sound);
  }
  toggleHUD();
  const debugMode = new URLSearchParams(location.search).get('debug') === 'voice';
  let diagnostics;
  const voice = makeVoice(locale, {
    status: voiceStatus,
    heard: answer,
    failed: voiceFailure,
    trace: debugMode ? (name, detail) => diagnostics?.trace(name, detail) : undefined,
  });
  function stopListening(reason) {
    if (voice.listening) diagnostics?.cancel(reason);
    voice.stop();
  }
  const synth = voice.output;
  if (settings.mode === 'dictee' && !synth) {
    settings.mode = 'learn';
    toggleHUD();
  }
  let voiceIntro = true,
    statusTimer,
    startingMic = false;
  function stopSpeech() {
    voice.silence();
  }
  function voiceNotice(text, ms = 0) {
    clearTimeout(statusTimer);
    const node = $('voice-status');
    node.textContent = text;
    node.hidden = !text;
    $('input-line').classList.toggle('has-status', !!text);
    if (ms) statusTimer = setTimeout(() => voiceNotice(''), ms);
  }
  function listenForAnswer() {
    diagnostics?.begin(
      'Game microphone',
      game.targets.map((t) => t.word),
    );
    voice.listen({ cue: diagnostics?.cue });
  }
  function voiceStatus(state) {
    startingMic = state === 'starting';
    if (state) diagnostics?.listening(state);
    const mic = $('mic');
    mic.setAttribute('aria-pressed', String(!!state));
    mic.title = state ? 'Cancel listening (/)' : 'Speak in ' + language + ' (/)';
    mic.setAttribute('aria-label', state ? 'Cancel listening' : 'Speak in ' + language);
    mic.firstElementChild.innerHTML = svg(state ? 'stop' : 'mic');
    voiceNotice(
      {
        cue: 'Wait for the cue…',
        starting: 'Starting microphone…',
        listening: 'Listening in ' + language + '…',
        finishing: 'Checking answer…',
      }[state] || '',
    );
    if (!state) previous = lastPaint = performance.now();
  }
  function speak(w, button) {
    playText(w[code], locale, button);
  }
  function playText(text, lang, button) {
    if (voice.listening) diagnostics?.cancel('Pronunciation requested');
    diagnostics?.trace('playback', lang + ' · ' + text);
    voice.speak(text, lang, () => {
      diagnostics?.trace('playback error', lang);
      const error = 'No ' + (lang === 'en-US' ? 'English' : language) + ' voice available.';
      if (page) {
        let note = $('voice-note');
        if (!note) {
          note = document.createElement('p');
          note.id = 'voice-note';
          note.className = 'book-note';
          $('footer').append(note);
        }
        note.textContent = error;
        if (button?.isConnected) button.title = error;
      } else if (game) voiceNotice(error, 2500);
    });
  }
  function readTarget(t) {
    if (!t || page || game?.phase !== 'active') return;
    const clue = game.mode === 'recall' && !t.hint && !game.listen;
    playText(clue ? t.w.en : t.word, clue ? 'en-US' : locale);
  }
  function answer(choices) {
    if (!game || page || game.phase !== 'active' || !game.targets.length) return;
    const target = selectSpoken(choices, game.targets, code);
    diagnostics?.result(choices, target);
    if (target) {
      game.waiting = false;
      handle(game.resolve(target, true));
    } else {
      // Recognition errors never flag a vocabulary item for review.
      const heard = choices[0].trim();
      voiceNotice(heard ? 'Heard “' + heard.slice(0, 22) + '” · Retry' : 'Try again', 2500);
    }
  }
  function voiceFailure(reason, message) {
    diagnostics?.failed(reason, message);
    if (page || !game || game.phase !== 'active' || document.hidden) return;
    if (reason === 'ended-empty') return voiceNotice('No transcript returned · Retry', 2300);
    if (['no-speech', 'aborted'].includes(reason)) return voiceNotice('No answer heard · Retry', 2300);
    const explanation =
      {
        'not-allowed': 'Microphone access was denied.',
        'service-not-allowed': 'The speech service is disabled.',
        'language-not-supported': language + ' recognition is unavailable.',
        'audio-capture': /source is muted/i.test(message || '')
          ? 'The browser reported a muted microphone.'
          : 'The microphone is unavailable.',
        'cue-failed': 'The Safari cue did not play. Turn it off in Voice log to retry.',
        network: 'The speech service could not connect.',
        timeout: 'No response from the speech service.',
      }[reason] || 'Speech recognition is unavailable in this browser.';
    dictation(explanation);
  }
  function dictation(explanation = '') {
    stopListening('Switched to keyboard');
    diagnostics?.trace('dictation', explanation || 'Keyboard field opened');
    voice.silence();
    const prompts = game.targets.map((t) => (game.mode === 'recall' && !t.hint ? t.w.en : t.word));
    dialog(
      'dictation',
      'Keyboard dictation',
      (explanation ? '<p class="voice-help">' + explanation + '</p>' : '') +
        '<p class="voice-help">Use your keyboard’s microphone to dictate one answer in ' +
        language +
        '.</p>' +
        '<p id="voice-choices"></p><input type="text" id="dictate" lang="' +
        locale +
        '" placeholder="' +
        language +
        ' answer" aria-label="' +
        language +
        ' answer" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">',
      button('close', 'Back') + main('submit-spoken', 'Check answer'),
    );
    $('voice-choices').textContent = prompts.join(' · ');
  }
  function beginVoice() {
    if (!game || game.phase !== 'active' || !game.targets.length) return;
    if (voice.listening) {
      stopListening('Microphone tapped again');
      return;
    }
    voice.silence();
    if (!voice.input) {
      diagnostics?.begin(
        'Game microphone',
        game.targets.map((t) => t.word),
      );
      diagnostics?.failed('unsupported');
      return dictation('Live speech recognition is unavailable in this browser.');
    }
    if (voiceIntro) {
      dialog(
        'voice',
        'Speak in ' + language,
        lesson(
          'mic',
          '<b>Say one answer.</b> The timer pauses while you speak. Tap the microphone again to cancel.',
        ) +
          lesson(
            'sound',
            '<b>Listen to a word</b> by tapping it. In Recall, you’ll hear the English clue until you reveal the answer.',
          ) +
          '<p class="voice-help">Your browser may send audio to its speech service. The game saves no audio or transcripts.</p>',
        button('dictation', 'Use dictation') + main('start-mic', 'Start listening'),
      );
      return;
    }
    listenForAnswer();
  }
  function typeKey(k) {
    stopListening('Keyboard or hint used');
    voiceNotice('');
    handle(game.key(k));
  }
  const missing = () => words.filter((w) => stats[w[code]]?.review);
  let game = null,
    page = '',
    queue = [],
    previous = 0,
    notice = 0,
    lastPaint = -1,
    delay = 0,
    bookFilter = 'all';

  const button = (action, label, cls = 'secondary', extra = '') =>
    '<button data-go="' + action + '" class="' + cls + '" ' + extra + '>' + label + '</button>';
  const main = (action, label) => button(action, label, 'primary');
  const lesson = (symbol, desc) =>
    '<div class="lesson">' + icon(symbol) + '<div>' + desc + '</div></div>';
  const info = (title, desc) => '<div><b>' + title + '</b><small>' + desc + '</small></div>';
  function dialog(name, title, content, foot = '', nested = false) {
    stopListening('Opened ' + name);
    voiceNotice('');
    if (!page) queue = [];
    if (nested && page) queue.push(page);
    page = name;
    $('shade').hidden = false;
    for (const node of [$('home'), $('play'), document.querySelector('.controls')]) node.inert = true;
    $('dialog').dataset.page = name;
    $('dialog-title').textContent = title;
    $('content').innerHTML = content;
    $('footer').innerHTML = foot;
    $('content').scrollTop = 0;
    $('dialog').querySelector('.close').hidden = ['lost', 'won', 'between'].includes(page);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  function dismiss() {
    // Clear a dictated answer even when the player backs out without submitting.
    if (page === 'dictation') $('content').replaceChildren();
    queue = [];
    page = '';
    $('shade').hidden = true;
    for (const node of [$('home'), $('play'), document.querySelector('.controls')]) node.inert = false;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    previous = performance.now();
    lastPaint = -1;
  }
  function closeDialog() {
    stopSpeech();
    if (queue.length) {
      const previous = queue.pop();
      if (previous === 'pause') return pause();
      if (previous === 'book') return book();
    }
    if (game && game.phase !== 'active') return home();
    dismiss();
  }
  function story() {
    dialog(
      'story',
      tale.title,
      tale.intro + chapters.map((_, i) => storyLine(i)).join('') + (tale.source || ''),
      main('lore-practice', tale.practice),
    );
  }
  function help() {
    const keys = settings.shortcuts ? typing.help : typing.strictHelp;
    dialog(
      'help',
      'How to play',
      lesson('keyboard', tale.task) +
        lesson(
          'mic',
          'Tap the microphone or press <kbd>/</kbd> and say one ' +
            language +
            ' answer. Tap a word to hear it or press <kbd>.</kbd> for the nearest one. Recall reads the English clue.',
        ) +
        lesson('heart', tale.goal + ' Each word that runs out of time costs one heart.') +
        lesson(
          'brain',
          '<b>Recall mode</b> gives you the English clue. Press <kbd>?</kbd> to reveal the ' +
            language +
            ' word. Review missed words in the Wordbook.',
        ) +
        lesson(
          'erase',
          '<b>Backspace</b> undoes a letter. Spaces and capitals are optional. ' + keys + typing.tip,
        ) +
        lesson(
          'pause',
          'Tap the keys on your phone. Use the pause button or press <kbd>Return</kbd> to pause or resume. You can change the on-screen keyboard in Settings.',
        ),
      game ? main('close', 'Back') : main('start', 'Start game'),
      !!game,
    );
  }
  function options() {
    const select = (key, title, desc, choices) =>
      '<label class="option">' +
      info(title, desc) +
      '<select data-setting="' +
      key +
      '">' +
      Object.entries(choices)
        .map(
          ([v, label]) =>
            '<option value="' +
            v +
            '" ' +
            (settings[key] === v ? 'selected' : '') +
            '>' +
            label +
            '</option>',
        )
        .join('') +
      '</select></label>';
    const toggle = (key, title, desc) =>
      '<label class="option">' +
      info(title, desc) +
      '<input type="checkbox" data-setting="' +
      key +
      '" ' +
      (settings[key] ? 'checked' : '') +
      '></label>';
    dialog(
      'settings',
      'Settings',
      select(
        'level',
        'Vocabulary',
        settings.level === 'auto' ? 'Longer words in each chapter.' : 'Use the same level throughout.',
        { auto: 'Progressive', 1: 'Starter', 2: 'Everyday', 3: 'Challenge' },
      ) +
        select('keypad', 'On-screen keyboard', 'Auto shows the keys on phones.', {
          auto: 'Auto',
          on: 'On',
          off: 'Off',
        }) +
        select('pace', 'Pace', 'Gentle shows one word at a time.', {
          calm: 'Gentle',
          normal: 'Normal',
          fast: 'Fast',
        }) +
        toggle('shortcuts', typing.label, typing.description) +
        (synth
          ? toggle(
              'speak',
              'Read answers aloud',
              'Hear ' + language + ' after each word when sound is on.',
            )
          : '') +
        toggle('still', 'Reduce motion', 'Limit swaying, floating and flashing effects.') +
        (canSave ? '' : '<p class="book-note">Progress will last until you close this page.</p>'),
      '<a class="source" href="https://github.com/survivejs/website-v3/tree/main/assets/games" rel="noopener noreferrer" target="_blank">View source</a>' +
        main('close', 'Done'),
    );
  }
  function modes() {
    const choice = (v, symbol, label, desc) =>
      button(
        v,
        icon(symbol) +
          '<div><b>' +
          label +
          '</b><br>' +
          desc +
          '</div>' +
          (settings.mode === v ? icon('check') : ''),
        'lesson choice',
        'aria-pressed="' + (settings.mode === v) + '"',
      );
    dialog(
      'mode',
      'Game mode',
      choice(
        'learn',
        'cap',
        'Learn',
        'See the ' + language + ' spelling and English meaning together.',
      ) +
        choice(
          'recall',
          'brain',
          'Recall',
          'Translate the English clue into ' + language + '. Earn double points without a hint.',
        ) +
        (dictationMode && synth
          ? choice(
              'dictee',
              'sound',
              'Dictée',
              'Hear one word at a time and spell it without a timer. Tap the clue to replay the French.',
            )
          : ''),
    );
  }
  function row(w, mark) {
    const audio = synth
      ? button(
          'listen',
          icon('sound'),
          'mini',
          'aria-label="Listen to ' + w[code] + '" data-id="' + words.indexOf(w) + '"',
        )
      : '';
    return (
      '<div class="wordrow"><b lang="' +
      code +
      '">' +
      w[code] +
      (w.gender ? ' <small class="gender">' + w.gender + '.</small>' : '') +
      '</b><span>' +
      w.en +
      '</span>' +
      (mark
        ? '<i data-icon="' +
          mark +
          '" title="' +
          (mark === 'check' ? 'Correct' : 'Review') +
          '">' +
          svg(mark) +
          '</i>'
        : '<span></span>') +
      audio +
      '</div>'
    );
  }
  let selected = [];
  function filterBook() {
    const compact = (s) => typing.fold(s.toLowerCase().replace(/\s+/g, ''));
    const q = compact($('search').value);
    bookFilter = $('filter').value;
    selected = words.filter(
      (w) =>
        (bookFilter === 'all' ||
          (bookFilter === 'review' && stats[w[code]]?.review) ||
          (bookFilter === 'seen' && stats[w[code]]) ||
          w.category === bookFilter) &&
        (!q ||
          compact(w.en).includes(q) ||
          compact(w[code]).includes(q) ||
          typing.alt?.(compact(w[code]))?.includes(q)),
    );
    $('word-count').innerHTML =
      '<span>' +
      selected.length +
      (selected.length === 1 ? ' word' : ' words') +
      '</span><span>' +
      missing().length +
      ' to review</span>';
    $('book-list').innerHTML = selected
      .map((w) => row(w, stats[w[code]]?.review ? 'repeat' : stats[w[code]] ? 'check' : ''))
      .join('');
    $('drill').disabled = !selected.length;
    $('drill').textContent =
      'Practise ' + Math.min(10, selected.length) + ' ' + (selected.length === 1 ? 'word' : 'words');
    $('drill-missed').disabled = !missing().length;
  }
  function book() {
    const categories = [...new Set(words.map((w) => w.category))];
    dialog(
      'book',
      'Wordbook',
      '<div class="filter"><input type="search" autocorrect="off" autocomplete="off" autocapitalize="off" placeholder="Search either language" aria-label="Search words" id="search"><select id="filter" aria-label="Filter words"><option value="all">All topics</option><option value="review">To review</option><option value="seen">Seen</option>' +
        categories.map((cat) => '<option>' + cat + '</option>').join('') +
        '</select></div><div id="word-count"></div><div id="book-list"></div>',
      button('missed', 'Review missed', 'secondary', 'id="drill-missed"') +
        button('drill', '', 'primary', 'id="drill"') +
        '<p class="book-note">Practise in Recall mode without a timer. Press ? for a hint.</p>',
    );
    $('filter').value = bookFilter;
    filterBook();
  }
  function pause() {
    if (!game || game.phase !== 'active') return;
    diagnostics?.trace('pause', 'Game paused');
    stopSpeech();
    dialog(
      'pause',
      'Paused',
      '<div class="pause-list">' +
        button('help', icon('help') + 'How to play') +
        button('restart', icon('repeat') + 'Restart') +
        button('home', 'Main menu') +
        '</div>',
      main('close', 'Resume'),
    );
  }
  function results() {
    const between = game.phase === 'between',
      lost = game.phase === 'lost';
    const list = between ? game.history.filter((o) => o.wave === game.index) : game.history;
    const mistakes = list.filter((o) => !o.clean).length;
    const stat = (n, label) => '<div><b>' + n + '</b>' + label + '</div>';
    const pending = game.history.filter((o) => !o.clean).map((o) => o.w);
    const title = between
      ? chapters[game.index].complete || chapters[game.index].name + ' complete'
      : game.review
        ? 'Practice complete'
        : lost
          ? 'Out of hearts'
          : tale.ending;
    let foot = between
      ? button('home', 'Main menu') + main('next', 'Next chapter')
      : button('home', 'Main menu') +
        (pending.length ? button('retry', 'Review ' + pending.length) : '') +
        main('restart', game.review ? 'Practise again' : 'Play again');
    const summary =
      '<div class="scores">' +
      (game.review ? '' : stat(game.score, 'Score')) +
      stat(
        list.filter((o) => o.success).length + ' / ' + list.length,
        game.review ? 'Correct' : tale.unit,
      ) +
      stat(mistakes, 'To review') +
      '</div>';
    const details =
      '<div class="summary-title"><span>' +
      (mistakes ? 'Review these first' : 'All correct on the first try') +
      '</span></div>' +
      list
        .slice()
        .sort((a, b) => a.clean - b.clean)
        .map((o) => row(o.w, o.clean ? 'check' : 'repeat'))
        .join('');
    const story = game.review || lost ? '' : storyLine(game.index, true);
    dialog(game.phase, title, summary + story + details, foot);
    sound.play(lost ? 'lose' : between ? 'wave' : 'win');
  }
  function home() {
    stopListening('Main menu');
    voiceNotice('');
    game = null;
    stage.reset();
    delay = 0;
    dismiss();
    stopSpeech();
    toggleHUD();
    $('home').hidden = false;
    $('play').hidden = true;
    $('pause').hidden = true;
    $('settings').hidden = false;
    $('tags').replaceChildren();
    $('damage').className = '';
  }
  function start(reviewList) {
    stopSpeech();
    const review = Array.isArray(reviewList);
    if (review && !reviewList.length) return;
    const waves = review ? [shuffle(reviewList)] : deck(words, settings, stats);
    const listen = !review && dictationMode && synth && settings.mode === 'dictee';
    game = new Round(waves, listen ? { ...settings, mode: 'recall', pace: 'calm' } : settings, review);
    game.listen = listen;
    $('home').hidden = true;
    $('play').hidden = false;
    $('settings').hidden = true;
    $('pause').hidden = false;
    newWave();
  }
  function newWave() {
    stopListening('Next round');
    voiceNotice('');
    dismiss();
    delay = 0;
    notice = 0;
    stage.reset();
    $('tags').replaceChildren();
    $('damage').className = '';
    $('message').innerHTML = '';
    $('hint').hidden = game.mode !== 'recall';
    $('hearts').hidden = $('score').parentElement.hidden = game.review;
    $('vitals').hidden = game.review;
    $('key-guide').textContent = settings.shortcuts ? typing.guide : typing.strictGuide;
    $('wave-name').textContent = game.review
      ? 'Practice'
      : game.index + 1 + ' · ' + chapters[game.index].name;
    if (game.listen) $('key-guide').textContent = 'Tap to replay · No timer';
    $('tale-mark').hidden = game.review;
    $('tale-mark').dataset.level = game.index;
    sound.play('start');
    sync();
  }
  function sync() {
    $('score').textContent = game.score;
    $('hearts').innerHTML = Array.from(
      { length: 3 },
      (_, i) => '<i class="' + (game.lives > i ? '' : 'spent') + '">' + svg('heart') + '</i>',
    ).join('');
    $('hearts').setAttribute('aria-label', game.lives + ' hearts');
    $('count').textContent = game.done + ' / ' + game.list.length;
    $('bar').style.width = (100 * game.done) / game.list.length + '%';
    const raw = game.buffer;
    let shown;
    $('typed').classList.toggle('empty', !raw);
    $('erase').disabled = !raw;
    $('hint').disabled = !game.targets.some((t) => !t.hint);
    keyboard.update();
    $('mic').disabled = $('pronounce').disabled = !game.targets.length;
    if (game.waiting && notice <= 0) $('message').textContent = 'Type or tap the mic to start';
    else if (!game.waiting && notice <= 0) $('message').textContent = '';
    for (let t of game.targets) {
      if (!t.tag) {
        t.tag = document.createElement('button');
        t.tag.type = 'button';
        t.tag.addEventListener('click', () => {
          t.tag.blur();
          readTarget(t);
        });
        $('tags').append(t.tag);
        if (game.listen) readTarget(t);
      }
      t.waveLimit = game.limit;
      const tag = t.tag,
        prefix = readPrefix(t.word, raw, settings.shortcuts);
      const n = prefix?.progress ?? 0;
      if (prefix) shown ??= prefix.text;
      const label = '<span class="hit">' + t.word.slice(0, n) + '</span>' + t.word.slice(n);
      const hidden = game.mode === 'recall' && !t.hint;
      tag.setAttribute('aria-label', 'Listen to ' + (hidden ? t.w.en : t.word));
      tag.className =
        'tag' +
        (game.limit === 1 ? ' solo' : '') +
        (raw && prefix ? ' target' : '') +
        (Math.max(t.word.length, t.w.en.length) > 10 ? ' long' : '');
      if (hidden && t.w.en.length > 15) tag.classList.add('wide-clue');
      const mask = t.word.slice(n).replace(/[^ ]/g, '•');
      tag.innerHTML =
        (hidden
          ? '<div class="clue">' +
            t.w.en +
            '</div><div class="masked" lang="' +
            code +
            '"><span class="hit">' +
            t.word.slice(0, n) +
            '</span>' +
            mask +
            '</div>'
          : '<div lang="' + code + '">' + label + '</div><div class="en">' + t.w.en + '</div>') +
        (game.review || game.listen ? '' : '<div class="timer"><b></b></div>');
      t.meter = tag.querySelector('.timer b');
    }
    $('typed').textContent =
      shown ||
      (game.mode === 'learn' ? 'Type or speak in ' + language + '…' : 'Answer in ' + language + '…');
  }
  function say(html, secs) {
    notice = secs;
    $('message').innerHTML = html;
  }
  function flash(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }
  function handle(event) {
    if (!event) return;
    const { kind, target, value, record } = event;
    if (kind === 'letter') {
      sound.play('letter', game.buffer.length - 1);
      if (!settings.still) {
        stage.burst(target.actor, 'letter');
        target.pulse = 0.165;
      }
      notice = 0;
    }
    if (kind === 'error') {
      sound.play('error');
      flash($('input-line'), 'error');
      say('Try another letter', 0.7);
    }
    if (kind === 'hint') {
      sound.play('hint');
      say('Hint used · added to review', 1.45);
    }
    if (kind === 'clear' || kind === 'hurt') {
      saveRecord(stats, record);
      best = Math.max(best, game.score);
      save();
      voiceNotice('');
      if (target.tag) target.tag.remove();
      sound.play(kind);
      if (settings.sound && settings.speak && !game.listen) speak(target.w);
      if (kind === 'hurt' && !settings.still) flash($('damage'), 'flash');
      const bonus = kind === 'hurt' ? '−1 ♥' : game.review ? '✓' : '+' + value;
      if (!settings.still) {
        stage.burst(target.actor, kind, bonus);
        if (kind === 'clear' && !game.review) stage.collect(target.actor);
      }
      const answer = '<b lang="' + code + '">' + target.w[code] + '</b> · ' + target.w.en;
      say(
        answer + (game.streak >= 3 && !game.review ? ' &nbsp; ' + game.streak + ' in a row' : ''),
        game.review ? 1.8 : 1.55,
      );
      if (game.phase !== 'active') delay = 1.18;
    }
    sync();
  }
  function action(key, btn) {
    sound.unlock();
    if (!['listen', 'narrate', 'sound', 'mic', 'start-mic', 'pronounce'].includes(key))
      sound.play('click');
    switch (key) {
      case 'mic':
        return beginVoice();
      case 'start-mic':
        voiceIntro = false;
        dismiss();
        return listenForAnswer();
      case 'pronounce':
        return readTarget(game.matching()[0]);
      case 'dictation':
        return dictation();
      case 'submit-spoken': {
        const text = $('dictate').value.trim();
        if (!text) return $('dictate').focus();
        diagnostics?.begin(
          'Game keyboard dictation',
          game.targets.map((t) => t.word),
        );
        dismiss();
        return answer([text]);
      }
      case 'start':
        return start();
      case 'home':
        return home();
      case 'pause':
        return pause();
      case 'restart':
        return start(game.review ? game.list : undefined);
      case 'next':
        stopSpeech();
        game.next();
        return newWave();
      case 'story':
        return story();
      case 'narrate':
        return playText(chapters[Number(btn.dataset.id)].text, locale, btn);
      case 'lore-practice':
        return start(shuffle(words.filter((w) => w.category === tale.category)).slice(0, 10));
      case 'help':
        return help();
      case 'settings':
        return options();
      case 'book':
        return book();
      case 'mode':
        return modes();
      case 'learn':
      case 'recall':
      case 'dictee':
        settings.mode = key;
        save();
        toggleHUD();
        return closeDialog();
      case 'close':
        return closeDialog();
      case 'listen':
        return speak(words[Number(btn.dataset.id)], btn);
      case 'drill':
        return start(shuffle(selected).slice(0, 10));
      case 'missed':
        return start(missing());
      case 'retry':
        return start(game.history.filter((o) => !o.clean).map((o) => o.w));
      case 'clear':
        return typeKey('Backspace');
      case 'hint':
        return typeKey('?');
      case 'sound':
        settings.sound = !settings.sound;
        toggleHUD();
        save();
        if (!settings.sound) stopSpeech();
        else sound.play('click');
    }
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-go]');
    if (!btn || btn.disabled) return;
    if (e.detail > 0) btn.blur();
    action(btn.dataset.go, btn);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'search') filterBook();
    if (e.target.id === 'dictate') diagnostics?.trace('input', e.inputType || 'field changed');
  });
  document.addEventListener('change', (e) => {
    const node = e.target,
      key = node.dataset.setting;
    if (key) {
      settings[key] = node.type === 'checkbox' ? node.checked : node.value;
      if (key === 'keypad') keyboard.configure();
      if (key === 'level')
        node.parentElement.querySelector('small').textContent =
          node.value === 'auto' ? 'Longer words in each chapter.' : 'Use the same level throughout.';
      if (key === 'speak' && settings.speak && settings.sound) speak(words[0]);
      if (key === 'speak' && !settings.speak) stopSpeech();
      save();
      sound.unlock();
      sound.play('click');
    }
    if (node.id === 'filter') filterBook();
  });
  // Physical keyboard input is handled at the document level. No text field
  // is focused during play, so iPadOS won't cover the scene with its keyboard.
  document.addEventListener('keydown', (e) => {
    if (diagnostics?.open || e.metaKey || e.ctrlKey || e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (voice.listening) return stopListening('Escape');
      if (page) closeDialog();
      else if (game) pause();
      return;
    }
    if (e.key === 'Enter' && page === 'dictation' && e.target.id === 'dictate') {
      e.preventDefault();
      if (!e.repeat) action('submit-spoken');
      return;
    }
    if (['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'Enter') {
      if (e.target.closest('button,a')) return;
      e.preventDefault();
      if (e.repeat) return;
      sound.unlock();
      if (page === 'pause' || page === 'settings') return closeDialog();
      if (page === 'voice') return action('start-mic');
      if (page === 'between') return action('next');
      if (page === 'won' || page === 'lost') return action('restart');
      if (page) return;
      if (game) return pause();
      return start();
    }
    if (!game || page || game.phase !== 'active') return;
    if (e.key === '/' || e.key === '.') {
      e.preventDefault();
      if (!e.repeat) action(e.key === '/' ? 'mic' : 'pronounce');
      return;
    }
    if (e.key === 'Backspace' || e.key === '?' || typing.keys.test(e.key.normalize('NFC'))) {
      e.preventDefault();
      if (e.repeat && e.key !== 'Backspace') return;
      sound.unlock();
      typeKey(e.key.normalize('NFC'));
    }
  });
  function autoPause() {
    if (diagnostics?.open) return;
    if (game && !page && game.phase === 'active') pause();
    stopSpeech();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) autoPause();
  });
  window.addEventListener('blur', () => {
    diagnostics?.trace('blur', startingMic ? 'Starting mic, pause skipped' : 'Window lost focus');
    if (!startingMic) autoPause();
  });
  window.addEventListener('pagehide', autoPause);
  $('game').inert = false;

  function frame(now) {
    requestAnimationFrame(frame);
    if (page || document.hidden || diagnostics?.open) return;
    // Limit rendering on high-refresh screens. Pause on long interruptions.
    if (now - lastPaint < 1000 / (settings.still ? 30 : 60) - 1) return;
    if (previous && now - previous > 1700 && game?.phase === 'active' && !voice.listening) {
      pause();
      return;
    }
    const dt = previous ? Math.min(0.16, (now - previous) / 1000) : 0;
    previous = lastPaint = now;
    if (game) {
      if (notice > 0) {
        notice -= dt;
        if (notice <= 0) $('message').textContent = game.waiting ? 'Type or tap the mic to start' : '';
      }
      handle(game.step(dt, voice.listening || (game.listen && game.targets.length > 0)));
      for (let o of game.targets)
        if (o.meter) {
          o.meter.style.transform = 'scaleX(' + Math.max(0, 1 - o.progress) + ')';
          o.tag.classList.toggle('urgent', o.progress > 0.76);
        }
      if (delay > 0) {
        delay -= dt;
        if (delay <= 0) results();
      }
    }
    stage.draw(dt, game?.targets, settings.still, false);
  }
  requestAnimationFrame(frame);

  if (debugMode) {
    import('../shared/voice-debug.js').then(({ installVoiceDebug }) => {
      diagnostics = installVoiceDebug({
        locale,
        beforeOpen() {
          stopListening('Opened voice log');
          stopSpeech();
        },
        afterClose() {
          previous = lastPaint = performance.now();
        },
      });
      diagnostics.show();
    });
  }
}
