// Links to each of my apps. To add one, add an entry to APPS.
// This page is public: only links that are public already or ask for my login.
(function () {
  'use strict';

  var UI = {
    es: {
      title: 'Mis apps',
      intro: 'Los links de cada app en un solo lugar.',
      footer: 'Los links con candado piden mi cuenta.',
      lock: 'pide cuenta',
      kinds: {
        prod: 'Producción', staging: 'Staging', repo: 'Repo', board: 'Agentes',
        vercel: 'Vercel', site: 'Sitio', quiz: 'Cuestionarios',
        nostaging: 'Sin staging'
      },
      lang: 'es-MX'
    },
    en: {
      title: 'My apps',
      intro: 'Links to each app in one place.',
      footer: 'Links with a lock ask for my login.',
      lock: 'login required',
      kinds: {
        prod: 'Production', staging: 'Staging', repo: 'Repo', board: 'Agents',
        vercel: 'Vercel', site: 'Site', quiz: 'Questionnaires',
        nostaging: 'No staging'
      },
      lang: 'en-US'
    }
  };

  // First link of each app is its main one (filled button).
  // An entry without url shows as plain text (e.g. no staging).
  // lock: true marks links that ask for a login (private repo, Vercel).
  var APPS = [
    {
      name: 'Kidezy',
      about: { es: 'Salud y desarrollo de los niños.', en: "Kids' health and growth." },
      links: [
        { kind: 'prod', url: 'https://todo-para-mi-frontend.onrender.com' },
        { kind: 'staging', url: 'https://todo-para-mi-frontend-staging.onrender.com' },
        { kind: 'board', url: '../agents/' },
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/todo-para-mi', lock: true }
      ]
    },
    {
      name: 'BYO Home',
      about: { es: 'Diseña tu casa en 3D.', en: 'Design your home in 3D.' },
      links: [
        { kind: 'prod', url: 'https://byo-home.vercel.app' },
        { kind: 'staging', url: 'https://byo-home-git-mvp-scaffold-gebos.vercel.app', lock: true },
        { kind: 'board', url: '../agents/' },
        { kind: 'vercel', url: 'https://vercel.com/gebos/byo-home', lock: true },
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/byo-home', lock: true }
      ]
    },
    {
      name: { es: 'Página personal', en: 'Personal site' },
      about: { es: 'Mi currículum y proyectos.', en: 'My resume and projects.' },
      links: [
        { kind: 'site', url: 'https://abrahamgeadiaz.github.io' },
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/abrahamgeadiaz.github.io' }
      ]
    },
    {
      name: 'Lab',
      about: { es: 'Herramientas y experimentos.', en: 'Tools and experiments.' },
      links: [
        { kind: 'board', url: '../agents/' },
        { kind: 'quiz', url: '../cuestionarios/' },
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/lab' }
      ]
    },
    {
      name: 'Outage Explorer',
      about: { es: 'Datos de paros nucleares (EIA). Terminado.', en: 'Nuclear outage data (EIA). Finished.' },
      links: [
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/outage-explorer' }
      ]
    },
    {
      name: 'The Alarm Buddy',
      about: { es: 'Alarma con un compañero. En pausa.', en: 'Alarm with a buddy. Paused.' },
      links: [
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/the-alarm', lock: true }
      ]
    },
    {
      name: 'Claude Playground',
      about: { es: 'Pruebas de agentes y skills.', en: 'Agent and skill sandbox.' },
      links: [
        { kind: 'repo', url: 'https://github.com/abrahamgeadiaz/claude-playground', lock: true }
      ]
    }
  ];

  var lang = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  var list = document.getElementById('ln-list');

  function t(key) { return UI[lang][key]; }
  function pick(v) { return typeof v === 'string' ? v : v[lang]; }

  function make(tag, attrs, text) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (text != null) el.textContent = text;
    return el;
  }

  function lockIcon() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'ln-lock');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var body = document.createElementNS(ns, 'rect');
    [['x', '3'], ['y', '7'], ['width', '10'], ['height', '7'], ['rx', '1.5']].forEach(function (a) { body.setAttribute(a[0], a[1]); });
    var shackle = document.createElementNS(ns, 'path');
    shackle.setAttribute('d', 'M5.5 7V5a2.5 2.5 0 0 1 5 0v2');
    shackle.setAttribute('fill', 'none');
    svg.appendChild(body);
    svg.appendChild(shackle);
    return svg;
  }

  function renderApp(app) {
    var card = make('article', { class: 'ln-card' });
    card.appendChild(make('h2', { class: 'ln-app' }, pick(app.name)));
    card.appendChild(make('p', { class: 'ln-about' }, pick(app.about)));

    var ul = make('ul', { class: 'ln-links' });
    app.links.forEach(function (link, i) {
      if (!link.url) {
        var none = make('li');
        none.appendChild(make('span', { class: 'ln-none' }, t('kinds')[link.kind]));
        ul.appendChild(none);
        return;
      }
      var external = /^https?:/.test(link.url);
      var attrs = { class: 'ln-link' + (i === 0 ? ' is-main' : ''), href: link.url };
      if (external) { attrs.target = '_blank'; attrs.rel = 'noopener'; }
      var a = make('a', attrs, t('kinds')[link.kind]);
      if (link.lock) {
        a.appendChild(lockIcon());
        a.appendChild(make('span', { class: 'ln-sr' }, ' (' + t('lock') + ')'));
      }
      var li = make('li');
      li.appendChild(a);
      ul.appendChild(li);
    });
    card.appendChild(ul);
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
    APPS.forEach(function (app) { list.appendChild(renderApp(app)); });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); render(); });
  });

  render();
})();
