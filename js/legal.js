(function () {
  var doc = new URLSearchParams(location.search).get('doc') === 'terms' ? 'terms' : 'privacy';
  var langs = window.WELP_LEGAL_LANGS || [];
  var box = document.getElementById('doc');
  var btn = document.getElementById('lang-btn');
  var list = document.getElementById('lang-list');
  var curFlag = btn.querySelector('img');
  var curCode = btn.querySelector('span');
  var current = '';
  var saved = '';
  try { var s = JSON.parse(localStorage.getItem('welp-lang')); saved = s && typeof s.code === 'string' ? s.code : ''; } catch (e) {}
  var asked = new URLSearchParams(location.search).get('lang') || '';
  var has = function (c) { return langs.some(function (l) { return l.code === c; }); };
  var start = has(asked) ? asked : has(saved) ? saved : 'en';

  langs.forEach(function (l) {
    var li = document.createElement('li');
    var img = document.createElement('img');
    var name = document.createElement('span');
    li.setAttribute('role', 'option');
    li.tabIndex = -1;
    li.dataset.code = l.code;
    img.alt = '';
    img.loading = 'lazy';
    img.src = 'icons/flags/' + l.flag + '.svg';
    name.textContent = l.name;
    li.appendChild(img);
    li.appendChild(name);
    list.appendChild(li);
  });

  function items() { return Array.prototype.slice.call(list.children); }
  function isOpen() { return !list.hidden; }
  function open() {
    list.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    var sel = items().filter(function (li) { return li.dataset.code === current; })[0];
    if (sel) { sel.focus(); sel.scrollIntoView({ block: 'nearest' }); }
  }
  function close(refocus) {
    list.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
  }
  function mark(code) {
    var l = langs.filter(function (x) { return x.code === code; })[0];
    if (!l) return;
    current = code;
    curFlag.src = 'icons/flags/' + l.flag + '.svg';
    curCode.textContent = code.toUpperCase();
    items().forEach(function (li) { li.setAttribute('aria-selected', String(li.dataset.code === code)); });
  }

  function show(code) {
    var render = function () {
      var data = window.WELP_LEGAL && window.WELP_LEGAL[code];
      if (!data) return;
      box.innerHTML = data[doc];
      document.documentElement.lang = code;
      var h = box.querySelector('h1');
      if (h) document.title = h.textContent + ' \u2014 WELP!';
      mark(code);
    };
    if (window.WELP_LEGAL && window.WELP_LEGAL[code]) { render(); return; }
    var el = document.createElement('script');
    el.src = 'i18n/legal/' + code + '.js';
    el.onload = render;
    document.head.appendChild(el);
  }

  btn.addEventListener('click', function () { if (isOpen()) close(false); else open(); });
  btn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) open(); }
  });
  list.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (!li) return;
    close(true);
    if (li.dataset.code !== current) show(li.dataset.code);
  });
  list.addEventListener('keydown', function (e) {
    var all = items(), i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); all[Math.max(i - 1, 0)].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); all[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); all[all.length - 1].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (document.activeElement.dataset.code) document.activeElement.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(false);
  });
  document.addEventListener('click', function (e) { if (isOpen() && !e.target.closest('#lang')) close(false); });

  mark(start);
  show(start);
})();
