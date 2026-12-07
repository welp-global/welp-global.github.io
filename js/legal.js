(function () {
  var doc = document.body.dataset.doc;
  var langs = window.WELP_LEGAL_LANGS || [];
  var box = document.getElementById('doc');
  var select = document.getElementById('lang');
  var saved = '';
  try { var s = JSON.parse(localStorage.getItem('welp-lang')); saved = s && typeof s.code === 'string' ? s.code : ''; } catch (e) {}
  var asked = new URLSearchParams(location.search).get('lang') || '';
  var has = function (c) { return langs.some(function (l) { return l.code === c; }); };
  var start = has(asked) ? asked : has(saved) ? saved : 'en';

  langs.forEach(function (l) {
    var o = document.createElement('option');
    o.value = l.code;
    o.textContent = l.name;
    select.appendChild(o);
  });

  function show(code) {
    var render = function () {
      var data = window.WELP_LEGAL && window.WELP_LEGAL[code];
      if (!data) return;
      box.innerHTML = data[doc];
      document.documentElement.lang = code;
      var h = box.querySelector('h1');
      if (h) document.title = h.textContent + ' \u2014 WELP!';
      select.value = code;
    };
    if (window.WELP_LEGAL && window.WELP_LEGAL[code]) { render(); return; }
    var el = document.createElement('script');
    el.src = 'i18n/legal/' + code + '.js';
    el.onload = render;
    document.head.appendChild(el);
  }

  select.addEventListener('change', function () { show(select.value); });
  show(start);
})();
