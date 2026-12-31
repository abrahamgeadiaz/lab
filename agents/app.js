// Agent pipeline dashboard: reads status.json and redraws every minute.
(function () {
  'use strict';

  var STAGES = ['design', 'build', 'review', 'test', 'done'];
  var REFRESH_MS = 60000;

  var UI = {
    es: {
      title: 'Mis agentes',
      links: 'Links de mis apps',
      footer: 'Se actualiza solo cada minuto. Este estatus es público: sin datos privados.',
      stages: { design: 'Diseño', build: 'Construcción', review: 'Revisión', test: 'Pruebas', done: 'Listo' },
      results: { running: 'Trabajando', waiting: 'Esperando', PASS: 'Pasó', FAIL: 'Falló' },
      now: 'Ahora',
      active: function (n) { return n === 1 ? '1 en curso' : n + ' en curso'; },
      finished: function (n) { return n === 1 ? '1 lista' : n + ' listas'; },
      updated: 'Actualizado',
      empty: 'Todavía no hay corridas. Cuando un agente empiece, aparece aquí.',
      error: 'No pude leer el estatus. Lo intento otra vez en un minuto.',
      loading: 'Cargando…',
      ago: function (m) {
        if (m < 1) return 'hace un momento';
        if (m < 60) return 'hace ' + m + ' min';
        var h = Math.floor(m / 60);
        if (h < 24) return 'hace ' + h + ' h';
        return 'hace ' + Math.floor(h / 24) + ' d';
      },
      pipeline: 'Etapas',
      lang: 'es-MX'
    },
    en: {
      title: 'My agents',
      links: 'Links to my apps',
      footer: 'Refreshes every minute. This status is public: no private data.',
      stages: { design: 'Design', build: 'Build', review: 'Review', test: 'Testing', done: 'Done' },
      results: { running: 'Working', waiting: 'Waiting', PASS: 'Passed', FAIL: 'Failed' },
      now: 'Now',
      active: function (n) { return n + ' in progress'; },
      finished: function (n) { return n + ' done'; },
      updated: 'Updated',
      empty: 'No runs yet. When an agent starts, it shows up here.',
      error: "Couldn't read the status. Trying again in a minute.",
      loading: 'Loading…',
      ago: function (m) {
        if (m < 1) return 'just now';
        if (m < 60) return m + ' min ago';
        var h = Math.floor(m / 60);
        if (h < 24) return h + ' h ago';
        return Math.floor(h / 24) + ' d ago';
      },
      pipeline: 'Stages',
      lang: 'en-US'
    }
  };

  var lang = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  var data = null;
  var failed = false;

  var list = document.getElementById('ag-list');
  var summary = document.getElementById('ag-summary');

  function t(key) { return UI[lang][key]; }

  function make(tag, attrs, text) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (text != null) el.textContent = text;
    return el;
  }

  function minutesSince(iso) {
    var ms = Date.now() - new Date(iso).getTime();
    return isNaN(ms) ? 0 : Math.max(0, Math.floor(ms / 60000));
  }

  function isDone(run) {
    return run.stage === 'done' || run.result === 'FAIL';
  }

  function stepState(run, i) {
    var current = STAGES.indexOf(run.stage);
    if (run.stage === 'done') return 'done';
    if (i < current) return 'done';
    if (i > current) return 'todo';
    if (run.result === 'FAIL') return 'fail';
    if (run.result === 'waiting') return 'wait';
    return 'now';
  }

  function stepTag(run, state) {
    if (state === 'now') return t('now');
    if (state === 'wait' || state === 'fail') return t('results')[run.result];
    return '';
  }

  function renderRun(run) {
    var card = make('article', { class: 'ag-card' + (isDone(run) ? ' is-finished' : '') });

    var head = make('div', { class: 'ag-head' });
    head.appendChild(make('h2', { class: 'ag-app' }, run.app || run.id));
    var result = run.stage === 'done' ? 'PASS' : (run.result || 'running');
    head.appendChild(make('span', { class: 'ag-badge ag-' + result.toLowerCase() }, t('results')[result] || result));
    card.appendChild(head);

    if (run.goal) card.appendChild(make('p', { class: 'ag-goal' }, run.goal));

    var ol = make('ol', { class: 'ag-pipe', 'aria-label': t('pipeline') });
    STAGES.forEach(function (stage, i) {
      var state = stepState(run, i);
      var li = make('li', { class: 'ag-step is-' + state });
      if (state === 'now' || state === 'wait' || state === 'fail') li.setAttribute('aria-current', 'step');
      var mark = make('span', { class: 'ag-mark', 'aria-hidden': 'true' },
        state === 'done' ? '✓' : state === 'fail' ? '✕' : String(i + 1));
      li.appendChild(mark);
      var label = make('span', { class: 'ag-label' }, t('stages')[stage]);
      var tag = stepTag(run, state);
      if (tag) label.appendChild(make('small', { class: 'ag-tag' }, tag));
      li.appendChild(label);
      ol.appendChild(li);
    });
    card.appendChild(ol);

    if (run.note) card.appendChild(make('p', { class: 'ag-note' }, run.note));

    var meta = [run.agent, t('ago')(minutesSince(run.updated_at))].filter(Boolean).join(' · ');
    card.appendChild(make('p', { class: 'ag-meta' }, meta));
    return card;
  }

  function render() {
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) {
      el.textContent = t(el.getAttribute('data-t'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });

    list.textContent = '';
    if (!data) {
      summary.textContent = failed ? '' : t('loading');
      if (failed) list.appendChild(make('p', { class: 'ag-empty is-error' }, t('error')));
      return;
    }

    var runs = (data.runs || []).slice().sort(function (a, b) {
      if (isDone(a) !== isDone(b)) return isDone(a) ? 1 : -1;
      return String(b.updated_at).localeCompare(String(a.updated_at));
    });
    var active = runs.filter(function (r) { return !isDone(r); }).length;

    var parts = [t('active')(active), t('finished')(runs.length - active)];
    if (data.updated_at) parts.push(t('updated') + ' ' + t('ago')(minutesSince(data.updated_at)));
    summary.textContent = parts.join(' · ');

    if (failed) list.appendChild(make('p', { class: 'ag-empty is-error' }, t('error')));
    if (!runs.length) {
      list.appendChild(make('p', { class: 'ag-empty' }, t('empty')));
      return;
    }
    runs.forEach(function (run) { list.appendChild(renderRun(run)); });
  }

  function load() {
    fetch('status.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .then(function (json) { data = json; failed = false; })
      .catch(function () { failed = true; })
      .then(render);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); render(); });
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) load();
  });

  render();
  load();
  setInterval(load, REFRESH_MS);
})();
