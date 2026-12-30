/*
 * Conversational runner for every questionnaire in window.QUESTIONNAIRES.
 * One question at a time; answer with a button, by typing, or by voice.
 * Everything happens in the browser: answers are never stored or sent.
 */
(function () {
  var UI = {
    es: {
      pageTitle: 'Cuestionarios de autodetección',
      notice: 'Esto es una autodetección, no un diagnóstico. Solo un profesional de la salud puede diagnosticar. Si tu resultado es alto, consulta a un psiquiatra.',
      hello: 'Hola. Te haré unas preguntas, una a la vez. Contesta con los botones, escribiendo con tus palabras (por ejemplo "seguido" o "casi nunca") o con el micrófono.',
      starting: 'Empecemos con: ',
      placeholder: 'Escribe tu respuesta…',
      send: 'Enviar',
      mic: 'Hablar',
      micOn: 'Escuchando…',
      speak: 'Leer en voz alta',
      undo: 'Corregir la anterior',
      restart: 'Empezar de nuevo',
      notUnderstood: 'No te entendí. ¿Me lo dices con una de estas opciones?',
      shadedHint: 'Los botones sombreados son los que cuentan para el puntaje.',
      done: 'Listo, terminamos. Estos son tus resultados:',
      result: 'Puntaje',
      of: 'de',
      combinedTitle: 'Estimado combinado',
      combinedNote: 'Promedio ponderado de los cuestionarios de esta página, cada uno llevado a una escala de 0 a 100. No es una escala validada ni un diagnóstico: solo un resumen.',
      weights: 'Pesos',
      notIncluded: 'aún no está en la página',
      privacy: 'Tus respuestas se quedan en tu navegador. No se guardan ni se envían.',
      source: 'Fuente y términos de uso',
      lang: 'es-MX'
    },
    en: {
      pageTitle: 'Self-screening questionnaires',
      notice: 'This is a screening, not a diagnosis. Only a health professional can diagnose. If your score is high, see a psychiatrist.',
      hello: 'Hi. I will ask you a few questions, one at a time. Answer with the buttons, in your own words (for example "often" or "hardly ever") or with the microphone.',
      starting: 'Let\'s start with: ',
      placeholder: 'Type your answer…',
      send: 'Send',
      mic: 'Speak',
      micOn: 'Listening…',
      speak: 'Read aloud',
      undo: 'Fix the last one',
      restart: 'Start over',
      notUnderstood: 'I didn\'t get that. Could you pick one of these?',
      shadedHint: 'Shaded buttons are the ones that count toward the score.',
      done: 'All done. Here are your results:',
      result: 'Score',
      of: 'of',
      combinedTitle: 'Combined estimate',
      combinedNote: 'Weighted average of the questionnaires on this page, each scaled to 0-100. It is not a validated scale or a diagnosis: just a summary.',
      weights: 'Weights',
      notIncluded: 'not on the page yet',
      privacy: 'Your answers stay in your browser. They are never stored or sent.',
      source: 'Source and terms of use',
      lang: 'en-US'
    }
  };

  // Words that map free-text answers to the 5-point frequency scale.
  // The longest phrase found wins, so "casi nunca" beats "nunca".
  var WORDS = [
    [4, ['muy frecuentemente', 'muy seguido', 'muy a menudo', 'casi siempre', 'todo el tiempo', 'siempre', 'constantemente', 'very often', 'all the time', 'almost always', 'always', 'constantly']],
    [1, ['casi nunca', 'rara vez', 'raramente', 'pocas veces', 'muy poco', 'rarely', 'hardly ever', 'seldom', 'almost never', 'not often']],
    [2, ['a veces', 'aveces', 'algunas veces', 'de vez en cuando', 'ocasionalmente', 'en ocasiones', 'mas o menos', 'sometimes', 'occasionally', 'now and then', 'once in a while']],
    [3, ['frecuentemente', 'seguido', 'seguida', 'frecuente', 'muchas veces', 'a menudo', 'bastante', 'often', 'frequently', 'a lot', 'usually']],
    [0, ['nunca', 'jamas', 'para nada', 'never', 'not at all']]
  ];

  function fold(text) {
    return ' ' + text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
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
  function weightOf(id) {
    var entry = weights.filter(function (e) { return e.id === id; })[0];
    return entry ? entry.weight : 0;
  }
  var lang = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  var steps = []; // flat list of {test, index}
  tests.forEach(function (q) {
    q.items.forEach(function (_, i) { steps.push({ test: q, index: i }); });
  });
  var answers = [];
  var missed = false;
  var speakOn = false;

  var el = function (id) { return document.getElementById(id); };
  function make(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }
  function t(key) { return UI[lang][key]; }

  function bubble(who, text, extra) {
    var b = make('div', { class: 'chat-msg ' + who + (extra ? ' ' + extra : '') }, text);
    el('chat-log').appendChild(b);
    return b;
  }

  function say(text) {
    if (!speakOn || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = t('lang');
    window.speechSynthesis.speak(u);
  }

  function scoreOf(q) {
    var offset = -1;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].test === q) { offset = i; break; }
    }
    return q.items.reduce(function (sum, item, i) {
      return sum + (answers[offset + i] >= item.countsFrom ? 1 : 0);
    }, 0);
  }

  function renderResults() {
    bubble('bot', t('done'));
    var box = make('div', { class: 'chat-msg bot q-results' });
    var totalW = 0;
    var sum = 0;
    tests.forEach(function (q) {
      var s = scoreOf(q);
      var band = q.results.filter(function (r) { return s >= r.min; })[0];
      var card = make('div', { class: 'q-result ' + band.level });
      card.appendChild(make('p', { class: 'q-score' }, q.title[lang]));
      card.appendChild(make('p', {}, t('result') + ': ' + s + ' ' + t('of') + ' ' + q.maxScore));
      card.appendChild(make('p', {}, band[lang]));
      box.appendChild(card);
      var w = weightOf(q.id);
      totalW += w;
      sum += w * (s / q.maxScore) * 100;
    });

    if (totalW > 0) {
      var c = make('div', { class: 'q-result combined' });
      c.appendChild(make('p', { class: 'q-score' }, t('combinedTitle') + ': ' + Math.round(sum / totalW) + ' / 100'));
      c.appendChild(make('p', { class: 'muted' }, t('combinedNote')));
      var parts = weights.map(function (entry) {
        var here = tests.some(function (x) { return x.id === entry.id; });
        return entry.name[lang] + (here ? '' : ' (' + t('notIncluded') + ')') + ': ' + entry.weight + '%';
      });
      c.appendChild(make('p', { class: 'muted' }, t('weights') + ': ' + parts.join(' · ')));
      box.appendChild(c);
    }
    box.appendChild(make('p', { class: 'muted' }, t('notice')));
    el('chat-log').appendChild(box);
    say(t('done'));
  }

  function render() {
    el('chat-log').textContent = '';
    bubble('bot', t('hello'));
    var lastTest = null;
    steps.forEach(function (s, n) {
      if (n > answers.length) return;
      if (s.test !== lastTest) {
        lastTest = s.test;
        bubble('bot', t('starting') + s.test.title[lang] + '. ' + s.test.instructions[lang], 'intro');
      }
      bubble('bot', (s.index + 1) + '. ' + s.test.items[s.index][lang]);
      if (n < answers.length) bubble('me', s.test.options[lang][answers[n]]);
    });

    var replies = el('chat-replies');
    replies.textContent = '';
    var current = steps[answers.length];
    if (current) {
      if (missed) bubble('bot', t('notUnderstood'), 'warn');
      current.test.options[lang].forEach(function (label, v) {
        var shaded = v >= current.test.items[current.index].countsFrom;
        var b = make('button', { type: 'button', class: 'chip' + (shaded ? ' shaded' : '') }, label);
        b.addEventListener('click', function () { answer(v); });
        replies.appendChild(b);
      });
      el('chat-hint').textContent = t('shadedHint');
    } else {
      renderResults();
      el('chat-hint').textContent = '';
    }
    el('chat-form').hidden = !current;
    el('chat-undo').hidden = answers.length === 0;

    var credit = el('chat-credit');
    credit.textContent = '';
    tests.forEach(function (q) {
      var p = make('p', {}, q.credit[lang] + ' ');
      p.appendChild(make('a', { href: q.sourceUrl, target: '_blank', rel: 'noopener' }, t('source')));
      credit.appendChild(p);
    });

    var log = el('chat-log');
    log.scrollTop = log.scrollHeight;
    if (current && !missed) say(current.test.items[current.index][lang]);
  }

  function answer(v) {
    missed = false;
    answers.push(v);
    render();
  }

  function submitText(text) {
    var current = steps[answers.length];
    if (!current || !text.trim()) return;
    var v = parseAnswer(text, current.test.options[lang]);
    if (v === null) {
      missed = true;
      render();
      return;
    }
    answer(v);
  }

  function applyLang() {
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (n) {
      n.textContent = t(n.getAttribute('data-t'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    el('chat-text').placeholder = t('placeholder');
    render();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); applyLang(); });
  });

  el('chat-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = el('chat-text').value;
    el('chat-text').value = '';
    submitText(text);
  });

  el('chat-undo').addEventListener('click', function () { missed = false; answers.pop(); render(); });
  el('chat-restart').addEventListener('click', function () { missed = false; answers = []; render(); });

  var speakBtn = el('chat-speak');
  if (window.speechSynthesis) {
    speakBtn.addEventListener('click', function () {
      speakOn = !speakOn;
      speakBtn.setAttribute('aria-pressed', String(speakOn));
      if (speakOn) render(); else window.speechSynthesis.cancel();
    });
  } else {
    speakBtn.hidden = true;
  }

  // Voice input uses the browser's own speech recognition service.
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var micBtn = el('chat-mic');
  if (Rec) {
    var rec = null;
    micBtn.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      rec = new Rec();
      rec.lang = t('lang');
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      micBtn.textContent = t('micOn');
      rec.onresult = function (e) {
        var alts = Array.prototype.map.call(e.results[0], function (a) { return a.transcript; });
        var current = steps[answers.length];
        var hit = current && alts.filter(function (a) { return parseAnswer(a, current.test.options[lang]) !== null; })[0];
        submitText(hit || alts[0]);
      };
      rec.onend = function () { rec = null; micBtn.textContent = t('mic'); };
      rec.start();
    });
  } else {
    micBtn.hidden = true;
  }

  window.__parseAnswer = parseAnswer; // for tests
  applyLang();
})();
