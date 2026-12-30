/*
 * Runs any questionnaire registered in window.QUESTIONNAIRES (see data/).
 * Everything happens in the browser: answers are never stored or sent.
 */
(function () {
  var UI = {
    es: {
      pageTitle: 'Cuestionarios de autodetección',
      notice: 'Esto es una autodetección, no un diagnóstico. Solo un profesional de la salud puede diagnosticar. Si tu resultado es alto, consulta a un psiquiatra.',
      legend: 'Las casillas sombreadas son las que cuentan para el puntaje.',
      score: 'Ver mi puntaje',
      clear: 'Borrar respuestas',
      missing: 'Contesta todas las preguntas para ver tu puntaje.',
      result: 'Tu puntaje',
      of: 'de',
      privacy: 'Tus respuestas se quedan en tu navegador. No se guardan ni se envían.',
      source: 'Fuente y términos de uso'
    },
    en: {
      pageTitle: 'Self-screening questionnaires',
      notice: 'This is a screening, not a diagnosis. Only a health professional can diagnose. If your score is high, see a psychiatrist.',
      legend: 'Shaded boxes are the ones that count toward the score.',
      score: 'See my score',
      clear: 'Clear answers',
      missing: 'Answer every question to see your score.',
      result: 'Your score',
      of: 'of',
      privacy: 'Your answers stay in your browser. They are never stored or sent.',
      source: 'Source and terms of use'
    }
  };

  var list = window.QUESTIONNAIRES || [];
  var lang = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  var current = null;

  var el = function (id) { return document.getElementById(id); };

  function make(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function renderList() {
    var nav = el('q-list');
    nav.textContent = '';
    list.forEach(function (q) {
      var a = make('a', { href: '#' + q.id, class: 'q-card' });
      a.appendChild(make('strong', {}, q.title[lang]));
      a.appendChild(make('span', { class: 'muted' }, q.summary[lang]));
      nav.appendChild(a);
    });
  }

  function renderQuestionnaire() {
    var q = current;
    el('q-run').hidden = !q;
    if (!q) return;

    // Keep answers already given when switching language.
    var picked = q.items.map(function (_, i) {
      var r = document.querySelector('input[name="item-' + i + '"]:checked');
      return r ? r.value : null;
    });

    el('q-title').textContent = q.title[lang];
    el('q-instructions').textContent = q.instructions[lang];
    el('q-credit').textContent = q.credit[lang] + ' ';
    var src = make('a', { href: q.sourceUrl, target: '_blank', rel: 'noopener' }, UI[lang].source);
    el('q-credit').appendChild(src);

    var box = el('q-items');
    box.textContent = '';
    q.items.forEach(function (item, i) {
      var fs = make('fieldset', { class: 'q-item' });
      fs.appendChild(make('legend', {}, (i + 1) + '. ' + item[lang]));
      var row = make('div', { class: 'q-options' });
      q.options[lang].forEach(function (label, v) {
        var id = 'item-' + i + '-' + v;
        var wrap = make('label', { for: id, class: v >= item.countsFrom ? 'q-opt shaded' : 'q-opt' });
        var input = make('input', { type: 'radio', name: 'item-' + i, id: id, value: String(v) });
        if (picked[i] === String(v)) input.checked = true;
        wrap.appendChild(input);
        wrap.appendChild(make('span', {}, label));
        row.appendChild(wrap);
      });
      fs.appendChild(row);
      box.appendChild(fs);
    });

    if (!el('q-result').hidden) showScore();
  }

  function showScore() {
    var q = current;
    var answers = q.items.map(function (_, i) {
      var r = document.querySelector('input[name="item-' + i + '"]:checked');
      return r ? Number(r.value) : null;
    });
    if (answers.indexOf(null) !== -1) {
      el('q-error').textContent = UI[lang].missing;
      el('q-result').hidden = true;
      return;
    }
    el('q-error').textContent = '';

    var score = answers.reduce(function (sum, a, i) {
      return sum + (a >= q.items[i].countsFrom ? 1 : 0);
    }, 0);
    var band = q.results.filter(function (r) { return score >= r.min; })[0];

    var out = el('q-result');
    out.textContent = '';
    out.className = 'q-result ' + band.level;
    out.appendChild(make('p', { class: 'q-score' }, UI[lang].result + ': ' + score + ' ' + UI[lang].of + ' ' + q.maxScore));
    out.appendChild(make('p', {}, band[lang]));
    out.appendChild(make('p', { class: 'muted' }, UI[lang].notice));
    out.hidden = false;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (n) {
      n.textContent = UI[lang][n.getAttribute('data-t')];
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    renderList();
    renderQuestionnaire();
  }

  function route() {
    var id = location.hash.slice(1);
    current = list.filter(function (q) { return q.id === id; })[0] || null;
    if (!current && list.length === 1) current = list[0];
    el('q-result').hidden = true;
    el('q-error').textContent = '';
    el('q-form').reset();
    renderQuestionnaire();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () {
      lang = b.getAttribute('data-lang');
      applyLang();
    });
  });

  el('q-form').addEventListener('submit', function (e) {
    e.preventDefault();
    showScore();
  });
  el('q-form').addEventListener('reset', function () {
    el('q-result').hidden = true;
    el('q-error').textContent = '';
  });
  window.addEventListener('hashchange', route);

  applyLang();
  route();
})();
