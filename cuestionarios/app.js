/*
 * Card-based runner for every questionnaire in window.QUESTIONNAIRES.
 * One question per card; answer by tapping, typing, or speaking.
 * Everything happens in the browser: answers are never stored or sent.
 */
(function () {
  var UI = {
    es: {
      mic: 'Platicarlo',
      micOn: 'Te escucho…',
      speak: 'Leer en voz alta',
      heard: 'Escuché: ',
      introTitle: '¿Qué tan seguido te pasa?',
      introText: 'Son preguntas cortas sobre los últimos 6 meses. Toca una opción, escríbela o dila en voz alta.',
      introNote: 'Es una autodetección, no un diagnóstico.',
      questions: 'preguntas',
      minutes: 'unos 2 minutos',
      start: 'Empezar',
      of: 'de',
      question: 'Pregunta',
      shadedHint: 'Las opciones sombreadas suman al puntaje.',
      typeLabel: 'O escríbelo con tus palabras',
      placeholder: 'Ej. "seguido", "casi nunca"',
      ok: 'Listo',
      back: 'Anterior',
      notUnderstood: 'No te entendí. Prueba con "a veces", "seguido" o toca una opción.',
      resultTitle: 'Tu resultado',
      resultNote: 'No es un diagnóstico. Si salió alto, vale la pena hablar con un psiquiatra.',
      again: 'Volver a empezar',
      combinedTitle: 'Estimado combinado',
      combinedNote: 'Promedio ponderado, de 0 a 100. No está validado.',
      about: 'Sobre este cuestionario',
      source: 'Fuente y términos de uso',
      privacy: 'Tus respuestas se quedan en tu navegador. No se guardan ni se envían.',
      startWords: ['empezar', 'empieza', 'comenzar', 'listo', 'si', 'va'],
      lang: 'es-MX'
    },
    en: {
      mic: 'Talk it through',
      micOn: 'Listening…',
      speak: 'Read aloud',
      heard: 'I heard: ',
      introTitle: 'How often does it happen to you?',
      introText: 'Short questions about the past 6 months. Tap an option, type it, or say it out loud.',
      introNote: 'This is a screening, not a diagnosis.',
      questions: 'questions',
      minutes: 'about 2 minutes',
      start: 'Start',
      of: 'of',
      question: 'Question',
      shadedHint: 'Shaded options count toward the score.',
      typeLabel: 'Or type it in your own words',
      placeholder: 'e.g. "often", "hardly ever"',
      ok: 'Done',
      back: 'Back',
      notUnderstood: 'I didn\'t get that. Try "sometimes", "often", or tap an option.',
      resultTitle: 'Your result',
      resultNote: 'This is not a diagnosis. If it came out high, it is worth talking to a psychiatrist.',
      again: 'Start over',
      combinedTitle: 'Combined estimate',
      combinedNote: 'Weighted average, 0 to 100. Not validated.',
      about: 'About this questionnaire',
      source: 'Source and terms of use',
      privacy: 'Your answers stay in your browser. They are never stored or sent.',
      startWords: ['start', 'begin', 'go', 'yes', 'ready', 'ok'],
      lang: 'en-US'
    }
  };

  // Free-text and voice answers. The longest phrase found wins ("casi nunca" beats "nunca").
  var WORDS = [
    [4, ['muy frecuentemente', 'muy seguido', 'muy a menudo', 'casi siempre', 'todo el tiempo', 'siempre', 'constantemente', 'very often', 'all the time', 'almost always', 'always', 'constantly']],
    [1, ['casi nunca', 'rara vez', 'raramente', 'pocas veces', 'muy poco', 'rarely', 'hardly ever', 'seldom', 'almost never', 'not often']],
    [2, ['a veces', 'aveces', 'algunas veces', 'de vez en cuando', 'ocasionalmente', 'en ocasiones', 'mas o menos', 'sometimes', 'occasionally', 'now and then', 'once in a while']],
    [3, ['frecuentemente', 'seguido', 'seguida', 'frecuente', 'muchas veces', 'a menudo', 'bastante', 'often', 'frequently', 'a lot', 'usually']],
    [0, ['nunca', 'jamas', 'para nada', 'never', 'not at all']]
  ];

  function fold(text) {
    return ' ' + String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }

  function parseAnswer(text, labels) {
    var f = fold(text);
    var num = f.match(/^ ([1-5]) $/);
    if (num) return Number(num[1]) - 1;
    if (f === ' no ') return 0;
    for (var i = 0; i < labels.length; i++) {
      if (f === fold(labels[i])) return i;
    }
    var best = null;
    WORDS.forEach(function (group) {
      group[1].forEach(function (w) {
        if (f.indexOf(fold(w)) !== -1 && (best === null || w.length > best.len)) best = { value: group[0], len: w.length };
      });
    });
    return best ? best.value : null;
  }

  var tests = window.QUESTIONNAIRES || [];
  var weights = window.COMBINED_WEIGHTS || [];
  var lang = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  var steps = [];
  tests.forEach(function (q) {
    q.items.forEach(function (_, i) { steps.push({ test: q, index: i }); });
  });
  var answers = [];
  var screen = -1; // -1 intro, 0..n-1 questions, n result
  var speakOn = false;
  var busy = false;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var el = function (id) { return document.getElementById(id); };
  function t(key) { return UI[lang][key]; }
  function make(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function say(text) {
    if (!speakOn || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = t('lang');
    window.speechSynthesis.speak(u);
  }

  function scoreOf(q) {
    var offset = 0;
    while (steps[offset].test !== q) offset++;
    return q.items.reduce(function (sum, item, i) {
      return sum + (answers[offset + i] >= item.countsFrom ? 1 : 0);
    }, 0);
  }

  // ---------- Cards ----------

  function introCard() {
    var card = make('article', { class: 'qz-card qz-intro' });
    var count = steps.length;
    card.appendChild(make('p', { class: 'qz-kicker' }, tests.map(function (q) { return q.shortTitle[lang]; }).join(' · ') + ' · ' + count + ' ' + t('questions') + ' · ' + t('minutes')));
    card.appendChild(make('h1', { class: 'qz-question' }, t('introTitle')));
    card.appendChild(make('p', { class: 'qz-text' }, t('introText')));
    card.appendChild(make('p', { class: 'qz-note' }, t('introNote')));
    var go = make('button', { type: 'button', class: 'qz-primary' }, t('start'));
    go.addEventListener('click', function () { show(0, 1); });
    card.appendChild(go);
    return card;
  }

  function questionCard(n) {
    var s = steps[n];
    var item = s.test.items[s.index];
    var card = make('article', { class: 'qz-card' });
    card.appendChild(make('h1', { class: 'qz-question', id: 'qz-q' }, item[lang]));

    var opts = make('div', { class: 'qz-options', role: 'group', 'aria-labelledby': 'qz-q' });
    s.test.options[lang].forEach(function (label, v) {
      var shaded = v >= item.countsFrom;
      var b = make('button', { type: 'button', class: 'qz-option' + (shaded ? ' shaded' : ''), 'aria-pressed': String(answers[n] === v) });
      b.appendChild(make('span', { class: 'qz-key', 'aria-hidden': 'true' }, String(v + 1)));
      b.appendChild(make('span', {}, label));
      b.addEventListener('click', function () { choose(v); });
      opts.appendChild(b);
    });
    card.appendChild(opts);
    card.appendChild(make('p', { class: 'qz-hint' }, t('shadedHint')));

    var form = make('form', { class: 'qz-free', autocomplete: 'off' });
    var label = make('label', { for: 'qz-text', class: 'qz-label' }, t('typeLabel'));
    var row = make('div', { class: 'qz-free-row' });
    var input = make('input', { type: 'text', id: 'qz-text', placeholder: t('placeholder'), enterkeyhint: 'done' });
    row.appendChild(input);
    row.appendChild(make('button', { type: 'submit', class: 'qz-secondary' }, t('ok')));
    form.appendChild(label);
    form.appendChild(row);
    form.appendChild(make('p', { class: 'qz-error', id: 'qz-error', role: 'alert' }));
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitText(input.value);
    });
    card.appendChild(form);

    var back = make('button', { type: 'button', class: 'qz-back' }, '← ' + t('back'));
    back.addEventListener('click', function () { show(n - 1, -1); });
    card.appendChild(back);
    return card;
  }

  function resultCard() {
    var card = make('article', { class: 'qz-card qz-result' });
    card.appendChild(make('p', { class: 'qz-kicker' }, t('resultTitle')));
    var totalW = 0;
    var sum = 0;
    tests.forEach(function (q) {
      var s = scoreOf(q);
      var band = q.results.filter(function (r) { return s >= r.min; })[0];
      var block = make('div', { class: 'qz-score-block ' + band.level });
      var big = make('p', { class: 'qz-big' });
      big.appendChild(make('span', { class: 'qz-big-num' }, String(s)));
      big.appendChild(make('span', { class: 'qz-big-of' }, ' ' + t('of') + ' ' + q.maxScore));
      block.appendChild(big);
      block.appendChild(make('p', { class: 'qz-score-name' }, q.shortTitle[lang]));
      block.appendChild(make('p', { class: 'qz-band' }, band[lang]));
      card.appendChild(block);
      weights.forEach(function (e) {
        if (e.id === q.id) { totalW += e.weight; sum += e.weight * (s / q.maxScore) * 100; }
      });
    });
    // The combined estimate only means something once there is more than one test.
    if (tests.length > 1 && totalW > 0) {
      var c = make('div', { class: 'qz-score-block combined' });
      c.appendChild(make('p', { class: 'qz-big' }, Math.round(sum / totalW) + ' / 100'));
      c.appendChild(make('p', { class: 'qz-score-name' }, t('combinedTitle')));
      c.appendChild(make('p', { class: 'qz-note' }, t('combinedNote')));
      card.appendChild(c);
    }
    card.appendChild(make('p', { class: 'qz-note' }, t('resultNote')));
    var again = make('button', { type: 'button', class: 'qz-secondary' }, t('again'));
    again.addEventListener('click', function () { answers = []; show(-1, -1); });
    card.appendChild(again);
    return card;
  }

  function cardFor(n) {
    if (n < 0) return introCard();
    if (n >= steps.length) return resultCard();
    return questionCard(n);
  }

  // ---------- Navigation ----------

  function updateProgress() {
    var inQuestions = screen >= 0 && screen < steps.length;
    el('qz-progress').hidden = !inQuestions;
    if (inQuestions) {
      el('qz-progress-text').textContent = t('question') + ' ' + (screen + 1) + ' ' + t('of') + ' ' + steps.length;
      el('qz-bar-fill').style.width = ((screen + 1) / steps.length * 100) + '%';
    }
  }

  function show(n, dir) {
    var stage = el('qz-stage');
    var old = stage.firstElementChild;
    screen = n;
    var card = cardFor(n);
    updateProgress();

    if (old && !reduceMotion && dir) {
      busy = true;
      old.classList.add(dir > 0 ? 'leave-left' : 'leave-right');
      card.classList.add(dir > 0 ? 'enter-right' : 'enter-left');
      stage.appendChild(card);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { card.classList.remove('enter-right', 'enter-left'); });
      });
      setTimeout(function () {
        if (old.parentNode) old.parentNode.removeChild(old);
        busy = false;
      }, 320);
    } else {
      stage.textContent = '';
      stage.appendChild(card);
    }

    var heading = card.querySelector('.qz-question, .qz-kicker');
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });

    if (n >= 0 && n < steps.length) {
      var s = steps[n];
      say(s.test.items[s.index][lang] + '. ' + s.test.options[lang].join(', ') + '.');
    } else if (n >= steps.length) {
      var block = card.querySelector('.qz-band');
      say(block ? block.textContent : '');
    }
  }

  function choose(v) {
    if (busy || screen < 0 || screen >= steps.length) return;
    answers[screen] = v;
    var buttons = el('qz-stage').querySelectorAll('.qz-card:last-child .qz-option');
    Array.prototype.forEach.call(buttons, function (b, i) { b.setAttribute('aria-pressed', String(i === v)); });
    busy = true;
    setTimeout(function () { busy = false; show(screen + 1, 1); }, reduceMotion ? 120 : 260);
  }

  function submitText(text) {
    if (screen < 0 || screen >= steps.length || !String(text).trim()) return;
    var s = steps[screen];
    var v = parseAnswer(text, s.test.options[lang]);
    var err = el('qz-error');
    if (v === null) {
      if (err) {
        err.textContent = t('notUnderstood');
        var card = el('qz-stage').lastElementChild;
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      say(t('notUnderstood'));
      return;
    }
    choose(v);
  }

  // Number keys 1-5 answer, when the text field is not in use.
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
    var k = Number(e.key);
    if (k >= 1 && k <= 5) choose(k - 1);
  });

  // ---------- Voice ----------

  var speakBtn = el('qz-speak');
  if (window.speechSynthesis) {
    speakBtn.addEventListener('click', function () {
      speakOn = !speakOn;
      speakBtn.setAttribute('aria-pressed', String(speakOn));
      if (speakOn) show(screen, 0); else window.speechSynthesis.cancel();
    });
  } else {
    speakBtn.hidden = true;
  }

  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var micBtn = el('qz-mic');
  if (Rec) {
    var rec = null;
    micBtn.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      rec = new Rec();
      rec.lang = t('lang');
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      micBtn.setAttribute('aria-pressed', 'true');
      el('qz-mic-label').textContent = t('micOn');
      rec.onresult = function (e) {
        var alts = Array.prototype.map.call(e.results[0], function (a) { return a.transcript; });
        el('qz-heard').textContent = t('heard') + '"' + alts[0] + '"';
        if (screen < 0) {
          var said = fold(alts.join(' '));
          if (t('startWords').some(function (w) { return said.indexOf(' ' + w + ' ') !== -1; })) show(0, 1);
          return;
        }
        if (screen >= steps.length) return;
        var labels = steps[screen].test.options[lang];
        var hit = alts.filter(function (a) { return parseAnswer(a, labels) !== null; })[0];
        submitText(hit || alts[0]);
      };
      rec.onend = function () {
        rec = null;
        micBtn.setAttribute('aria-pressed', 'false');
        el('qz-mic-label').textContent = t('mic');
      };
      rec.start();
    });
  } else {
    micBtn.hidden = true;
  }

  // ---------- Language ----------

  function applyLang() {
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (n) {
      n.textContent = t(n.getAttribute('data-t'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    var credit = el('qz-credit');
    credit.textContent = '';
    tests.forEach(function (q) {
      credit.appendChild(make('p', {}, q.title[lang] + '. ' + q.instructions[lang]));
      var p = make('p', {}, q.credit[lang] + ' ');
      p.appendChild(make('a', { href: q.sourceUrl, target: '_blank', rel: 'noopener' }, t('source')));
      credit.appendChild(p);
    });
    el('qz-heard').textContent = '';
    show(screen, 0);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); applyLang(); });
  });

  window.__parseAnswer = parseAnswer; // for tests
  applyLang();
})();
