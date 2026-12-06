(function () {
  var BASE = 'audio/alphabet/';
  var WORDS = 'audio/words/';
  var D = [['A', 'eɪ', 1], ['B', 'biː'], ['C', 'siː'], ['D', 'diː'], ['E', 'iː', 1], ['F', 'ɛf'], ['G', 'dʒiː'], ['H', 'eɪtʃ'], ['I', 'aɪ', 1], ['J', 'dʒeɪ'], ['K', 'keɪ'], ['L', 'ɛl'], ['M', 'ɛm'], ['N', 'ɛn'], ['O', 'oʊ', 1], ['P', 'piː'], ['Q', 'kjuː'], ['R', 'ɑːr'], ['S', 'ɛs'], ['T', 'tiː'], ['U', 'juː', 1], ['V', 'viː'], ['W', 'ˈdʌbəl.juː'], ['X', 'ɛks'], ['Y', 'waɪ'], ['Z', 'ziː', 0, 'zee']];
  var CSS = '.alpha{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 10px;--cols:7}' +
    '.alpha-cell{flex:0 0 calc((100% - (var(--cols) - 1) * 10px) / var(--cols));display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 4px 10px;border:1px solid transparent;border-radius:14px;background:none;color:var(--text);font:inherit;cursor:pointer;transition:background .15s,transform .1s;-webkit-tap-highlight-color:transparent}' +
    '.alpha-cell:hover,.alpha-cell.playing{background:var(--input-bg)}' +
    '.alpha-cell.playing{transform:scale(1.06)}' +
    ':root[data-theme="contrast"] .alpha-cell:hover,:root[data-theme="contrast"] .alpha-cell.playing{border-color:var(--link);box-shadow:inset 0 0 0 1px var(--link)}' +
    '.alpha-cell .l{font-size:40px;font-weight:600;line-height:1}' +
    '.alpha-cell.v .l{color:#e5484d}' +
    '.alpha-cell .p{font-size:13px;color:var(--muted)}' +
    '.alpha.no-tr .p{visibility:hidden}' +
    '@media (max-width:560px){.alpha{--cols:4}}' +
    '.alpha-bar{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:38px}' +
    '.alpha-chip{display:flex;align-items:center;justify-content:center;width:64px;height:30px;padding:0;border-radius:15px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}' +
    '.alpha-chip:hover{filter:brightness(1.06)}' +
    '.alpha-chip svg{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.alpha-chip.on{background:var(--mark);color:var(--on-mark);border-color:transparent}' +
    '.doc{text-align:left;font-size:16px;line-height:1.7;color:var(--text)}' +
    '.doc h3{margin:28px 0 10px;padding-bottom:6px;border-bottom:1px solid var(--card-border);font-size:18px;font-weight:600;line-height:1.3}' +
    '.doc h3:first-child{margin-top:0}' +
    '.doc p{margin:0 0 12px}' +
    '.doc ul{margin:0 0 14px;padding-left:24px}' +
    '.doc li{margin:5px 0}' +
    '.doc strong{font-weight:600}' +
    '.doc .w{cursor:pointer}' +
    '.doc .w.v{color:#e5484d}' +
    '.doc .w:hover{color:var(--link)}';
  function style() {
    if (document.getElementById('l001-style')) return;
    var st = document.createElement('style');
    st.id = 'l001-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function fl(r) { return r[3] || r[0].toLowerCase(); }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function letters(m, list) {
    var plain = list.charAt(0) === '=';
    if (plain) list = list.slice(1);
    return list.split(/(,\s*)/).map(function (tok) {
      if (!/^[A-Za-z]$/.test(tok)) return /^,\s*$/.test(tok) ? ' ' : tok;
      var t = D.filter(function (r) { return r[0] === tok.toUpperCase(); })[0];
      return '<span class="w' + (!plain && t && t[2] === 1 ? ' v' : '') + '" data-a="' + (t ? fl(t) : tok.toLowerCase()) + '">' + tok + '</span>';
    }).join('');
  }
  function inline(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{(.+?)\}/g, letters).replace(/~(.+?)~/g, function (m, w) {
      return '<span class="w" data-w="' + w.toLowerCase().replace(/’/g, "'") + '">' + w + '</span>';
    }).replace(/@(.+?)\|(.+?)@/g, function (m, f, t) {
      return '<span class="w" data-a="' + f + '">' + t + '</span>';
    });
  }
  function blocks(list, into) {
    (list || []).forEach(function (b) {
      var e;
      if (b[0] === 'ul') {
        e = document.createElement('ul');
        b[1].forEach(function (x) { var li = document.createElement('li'); li.innerHTML = inline(x); e.appendChild(li); });
      } else {
        e = document.createElement(b[0] === 'h' ? 'h3' : 'p');
        e.innerHTML = inline(b[1]);
      }
      into.appendChild(e);
    });
  }
  var audio = null, active = null, seq = null;
  var warm = {}, queue = [], busy = 0;
  function pump() {
    while (busy < 2 && queue.length) {
      busy++;
      fetch(queue.shift()).then(function (r) { return r.blob(); }).catch(function () {}).then(function () { busy--; pump(); });
    }
  }
  function preload(urls) {
    urls.forEach(function (u) { if (!warm[u]) { warm[u] = 1; queue.push(u); } });
    setTimeout(pump, 800);
  }
  preload([1, 2, 3, 4, 5, 6].map(function (n) { return 'audio/titles/1.' + n + '.mp3'; }));
  var ICON = {
    shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    off: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24">' + ICON[name] + '</svg>'; }
  function shuffled(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function stopSeq() {
    if (!seq) return;
    clearTimeout(seq.t);
    seq.chip.classList.remove('on');
    seq = null;
  }
  function startSeq(chip, cells, lead) {
    var same = seq && seq.chip === chip;
    if (audio) { audio.pause(); }
    if (active) { active.classList.remove('playing'); active = null; }
    stopSeq();
    if (same) return;
    var s = seq = { chip: chip, t: 0 }, i = 0;
    chip.classList.add('on');
    s.t = setTimeout(step, lead ? 0 : 1000);
    function step() {
      if (seq !== s) return;
      var c = cells[i++];
      if (!c || !c.b.isConnected) { stopSeq(); return; }
      var next = function () {
        c.b.classList.remove('playing');
        if (seq !== s) return;
        if (i >= cells.length) { stopSeq(); return; }
        s.t = setTimeout(step, 450);
      };
      var go = function () {
        if (seq !== s) return;
        var a = new Audio(BASE + c.f);
        audio = a;
        a.onended = next;
        a.onerror = next;
        a.play().catch(next);
      };
      c.b.classList.add('playing');
      active = c.b;
      if (lead) s.t = setTimeout(go, lead); else go();
    }
  }
  function play(file, cell) {
    stopSeq();
    if (audio) { audio.pause(); }
    if (active) { active.classList.remove('playing'); }
    audio = new Audio(BASE + file);
    active = cell;
    cell.classList.add('playing');
    audio.onended = function () { cell.classList.remove('playing'); };
    audio.onerror = function () { cell.classList.remove('playing'); };
    audio.play().catch(function () { cell.classList.remove('playing'); });
  }
  function playWord(w) {
    stopSeq();
    if (audio) { audio.pause(); }
    if (active) { active.classList.remove('playing'); active = null; }
    audio = new Audio(WORDS + encodeURIComponent(w.replace(/['’]/g, '')) + '.mp3');
    audio.play().catch(function () {});
  }
  function playAlpha(name) {
    stopSeq();
    if (audio) { audio.pause(); }
    if (active) { active.classList.remove('playing'); active = null; }
    audio = new Audio(BASE + name + '.mp3');
    audio.play().catch(function () {});
  }
  function basics(el) {
    style();
    el.textContent = '';
    var T = (window.WELP_LESSONS && window.WELP_LESSONS.l001 && window.WELP_LESSONS.l001.basics) || [];
    var doc = document.createElement('div');
    doc.className = 'doc';
    blocks(T, doc);
    doc.addEventListener('click', function (e) {
      var t = e.target.closest('.w');
      if (!t) return;
      if (t.dataset.a) playAlpha(t.dataset.a); else playWord(t.dataset.w);
    });
    el.appendChild(doc);
    preload([].map.call(doc.querySelectorAll('.w'), function (w) {
      return w.dataset.a ? BASE + w.dataset.a + '.mp3' : WORDS + encodeURIComponent(w.dataset.w.replace(/['’]/g, '')) + '.mp3';
    }));
  }
  function table(el) {
    style();
    stopSeq();
    el.textContent = '';
    var grid = document.createElement('div');
    grid.className = 'alpha';
    var cells = [];
    D.forEach(function (r) {
      var b = document.createElement('button');
      var cell = { b: b, r: r, f: fl(r) + '.mp3' };
      b.type = 'button';
      b.className = 'alpha-cell' + (r[2] === 1 ? ' v' : '');
      b.innerHTML = '<span class="l">' + r[0] + r[0].toLowerCase() + '</span><span class="p">[' + r[1] + ']</span>';
      b.addEventListener('click', function () { play(cell.f, b); });
      grid.appendChild(b);
      cells.push(cell);
    });
    var bar = document.createElement('div');
    bar.className = 'alpha-bar';
    [['A–G', 0, 6], ['H–N', 7, 13], ['O–U', 14, 20], ['V–Z', 21, 25], ['A–Z', 0, 25]].forEach(function (p) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'alpha-chip';
      chip.textContent = p[0];
      chip.addEventListener('click', function () { startSeq(chip, cells.slice(p[1], p[2] + 1)); });
      bar.appendChild(chip);
    });
    var rnd = document.createElement('button');
    rnd.type = 'button';
    rnd.className = 'alpha-chip';
    rnd.innerHTML = icon('shuffle');
    rnd.addEventListener('click', function () { startSeq(rnd, shuffled(cells), 1500); });
    bar.appendChild(rnd);
    var eye = document.createElement('button');
    eye.type = 'button';
    eye.className = 'alpha-chip';
    function paintEye() {
      var off = grid.classList.contains('no-tr');
      eye.innerHTML = icon(off ? 'off' : 'eye');
      eye.classList.toggle('on', off);
    }
    try { if (sessionStorage.getItem('welp-notr')) grid.classList.add('no-tr'); } catch (e) {}
    paintEye();
    eye.addEventListener('click', function () {
      var off = grid.classList.toggle('no-tr');
      try { if (off) sessionStorage.setItem('welp-notr', '1'); else sessionStorage.removeItem('welp-notr'); } catch (e) {}
      paintEye();
    });
    bar.appendChild(eye);
    var L = window.WELP_LESSONS && window.WELP_LESSONS.l001;
    if (L && L.tableIntro) {
      var intro = document.createElement('p');
      intro.className = 'sec-intro';
      intro.textContent = L.tableIntro;
      el.appendChild(intro);
    }
    el.appendChild(grid);
    el.appendChild(bar);
    preload(cells.map(function (c) { return BASE + c.f; }));
  }
  var SX_CSS = '.sx{max-width:860px;margin:0 auto;text-align:center;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;container-type:inline-size}' +
    '.sx-pool{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:12px;margin:0 0 44px}' +
    '.sx-b{width:64px;height:64px;padding:0;display:grid;place-items:center;border:1px solid var(--card-border);border-radius:32px;background:var(--input-bg);color:var(--text);font:inherit;font-size:28px;font-weight:600;line-height:1;cursor:grab;touch-action:none}' +
    '.sx-b:hover{border-color:var(--link)}' +
    '.sx-b.lift{opacity:.25}' +
    '.sx-ghost{position:fixed;z-index:9999;margin:0;pointer-events:none;cursor:grabbing;box-shadow:0 8px 22px rgba(0,0,0,.35)}' +
    '.sx-ghost.back{transition:left .22s ease,top .22s ease}' +
    '.sx-ghost.bad{border-color:#e5484d;background:color-mix(in srgb,#e5484d 25%,var(--input-bg))}' +
    '.sx-boxes{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:14px}' +
    '.sx-box{--n:7;--t:var(--text);flex:0 0 auto;display:flex;flex-direction:column;border:1.5px dashed var(--t);border-radius:14px;background:var(--input-bg);transition:background .15s}' +
    '.sx-box.v{--t:#e5484d}' +
    '.sx-box.bad{background:color-mix(in srgb,#e5484d 22%,var(--input-bg))}' +
    '.sx-box.good{background:color-mix(in srgb,#2f9e5b 20%,var(--input-bg))}' +
    '.sx-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:10px 14px 6px;font-size:15px;font-weight:600}' +
    '.sx-head{color:var(--t)}' +
    '.sx-cnt{font-size:12px;font-weight:600;color:inherit}' +
    '.sx-in{box-sizing:border-box;display:grid;grid-template-columns:repeat(var(--n),52px);align-content:start;gap:5px;padding:4px 8px 12px}' +
    '.sx-c{min-width:0;aspect-ratio:1;padding:0;display:grid;place-items:center;border-radius:50%;background:var(--bg,var(--card-bg));border:1px solid var(--card-border);font-size:20px;font-weight:600;line-height:1;color:var(--text)}' +
    '.sx-b.ph,.sx-c.ph{visibility:hidden}' +
    '.sx-end{display:flex;flex-direction:column;align-items:center;justify-content:center;margin:6px 0 44px}' +
    '.sx-end p{margin:0 0 10px}' +
    '.sx-ok{color:#2f9e5b;font-weight:600}' +
    '.sx-err{color:#e5484d;font-weight:600}' +
    '.sx-score{margin:0 0 16px;font-size:22px;font-weight:600}' +
    '.sx-btn{height:38px;padding:0 24px;border:0;border-radius:19px;background:var(--mark);color:var(--on-mark);font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '.sx-btn:hover{filter:brightness(1.08)}' +
    '.mx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:18px 12px;justify-items:center}' +
    '.mx-t{width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 0;border-radius:14px;transition:background .15s}' +
    '.mx-t.over{background:color-mix(in srgb,var(--link) 14%,transparent)}' +
    '.mx-t.bad{background:color-mix(in srgb,#e5484d 22%,transparent)}' +
    '.mx-t.good{background:color-mix(in srgb,#2f9e5b 20%,transparent)}' +
    '.mx-l{font-size:30px;font-weight:600;line-height:1;color:var(--text)}' +
    '.mx-d{width:64px;height:64px;box-sizing:border-box;display:grid;place-items:center;border:2px dashed var(--card-border);border-radius:50%}' +
    '.mx-d.on{border:1px solid var(--card-border);background:var(--input-bg)}' +
    '.mx-c{font-size:28px;font-weight:600;line-height:1;color:var(--text)}' +
    '.mx-d.over{background:color-mix(in srgb,var(--link) 14%,transparent)}' +
    '.mx-d.bad{background:color-mix(in srgb,#e5484d 22%,transparent)}' +
    '.mx-d.good{background:color-mix(in srgb,#2f9e5b 20%,transparent)}' +
    '.fg-grid{display:grid;grid-template-columns:repeat(2,max-content);justify-content:center;gap:18px 48px;margin-top:6px}' +
    '.fg-row{display:flex;gap:8px}' +
    '.fg-k{width:56px;height:56px;box-sizing:border-box;display:grid;place-items:center;border:1px solid var(--card-border);border-radius:50%;background:var(--input-bg);font-size:22px;font-weight:600;line-height:1;color:var(--text)}' +
    '.fg .mx-d{width:56px;height:56px}' +
    '.fg .mx-c{font-size:22px}' +
    '.fg .sx-b{width:56px;height:56px;font-size:22px;border-radius:28px}' +
    '.lc{display:flex;flex-direction:column;align-items:center;gap:28px;min-height:380px;padding-top:12px}' +
    '.lc-n{font-size:15px;font-weight:600;color:var(--muted)}' +
    '.lc-say{width:112px;height:112px;display:grid;place-items:center;border:2px solid var(--mark);border-radius:50%;background:transparent;color:var(--mark);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '.lc-say svg{width:52px;height:52px}' +
    '.lc-say.on .w{animation:lcWave 1s ease-in-out infinite}' +
    '.lc-say.on .w2{animation-delay:.25s}' +
    '@keyframes lcWave{0%,100%{opacity:.2}45%{opacity:1}}' +
    '.lc-say.hot{background:var(--mark);color:var(--on-mark)}' +
    '.lc-opts.locked{opacity:.35;pointer-events:none}' +
    '@media (prefers-reduced-motion:reduce){.lc-say.on .w{animation:none}}' +
    '.lc-opts{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}' +
    '.lc-res{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:14px 0 18px}' +
    '.lc-r{min-width:48px;height:48px;padding:0 8px;box-sizing:border-box;display:grid;place-items:center;border:2px solid;border-radius:24px;font-size:20px;font-weight:600;line-height:1}' +
    '.lc-r.good{color:#2f9e5b;border-color:#2f9e5b}' +
    '.lc-r.bad{color:#e5484d;border-color:#e5484d}' +
    '.lc .sx-b{width:88px;height:88px;font-size:34px;border-radius:44px;cursor:pointer;touch-action:manipulation}' +
    '.lc .sx-b.good{background:color-mix(in srgb,#2f9e5b 28%,var(--input-bg))}' +
    '.lc .sx-b.bad{background:color-mix(in srgb,#e5484d 28%,var(--input-bg))}' +
    '.lc .sx-b.off{opacity:.35;pointer-events:none}' +
    '@container (max-width:740px){.lc .sx-b{width:68px;height:68px;font-size:28px;border-radius:34px}.lc-opts{gap:10px}.fg-grid{grid-template-columns:max-content;gap:14px}.fg-row{gap:6px}.fg-k,.fg .mx-d{width:46px;height:46px}.fg-k,.fg .mx-c,.fg .sx-b{font-size:19px}.fg .sx-b{width:46px;height:46px;border-radius:23px}.mx-d{width:56px;height:56px}.mx-c{font-size:24px}.sx-boxes{flex-direction:column;align-items:stretch;gap:10px}.sx-in{grid-template-columns:repeat(auto-fill,minmax(46px,1fr))}.sx-pool{gap:8px}.sx-b{width:56px;height:56px;font-size:24px;border-radius:28px}}';
  var SX_EN = {
    intro: 'Sort the letters into groups: vowels and consonants. Drag each letter into the right container.',
    done: 'All letters sorted!',
    mistakes: 'Mistakes: {n}',
    perfect: 'No mistakes at all!',
    again: 'Try again'
  };
  var SX_KEY = 'welp-sort-l001';
  var SX_G = ['Vowels', 'Consonants'];
  function mkx(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function setDone(k, on) {
    try {
      var d = JSON.parse(localStorage.getItem('welp-done')) || {}, key = 'l001:' + k;
      if (!!d[key] === on) return;
      if (on) d[key] = 1; else delete d[key];
      localStorage.setItem('welp-done', JSON.stringify(d));
      if (window.WELP_SYNC) window.WELP_SYNC.touch('done');
      window.dispatchEvent(new Event('welp-done'));
    } catch (e) {}
  }
  function cheer(target, quiet, holder, k) {
    setDone(k, true);
    if (window.WELP_CELEBRATE) { window.WELP_CELEBRATE(target, undefined, quiet, holder); return; }
    var sc = document.createElement('script');
    sc.src = 'js/celebrate.js';
    sc.onload = function () { window.WELP_CELEBRATE(target, undefined, quiet, holder); };
    document.head.appendChild(sc);
  }
  var FG_KEY = 'welp-fill-l001';
  var FG_EN = {
    intro: 'Some letters of the alphabet are missing. Drag each missing letter to its place.',
    done: 'All letters are in place!',
    mistakes: 'Mistakes: {n}',
    perfect: 'No mistakes at all!',
    again: 'Try again'
  };
  var LC_KEY = 'welp-listen-l001';
  var LC_EN = {
    intro: 'Listen to the letter and choose it on the screen. Press the speaker to hear it again.',
    done: 'All letters recognised!',
    mistakes: 'Mistakes: {n}',
    perfect: 'No mistakes at all!',
    again: 'Try again'
  };
  var MX_KEY = 'welp-match-l001';
  var MX_EN = {
    intro: 'Match each uppercase letter with its lowercase pair. Drag the lowercase letter under the right capital.',
    done: 'All pairs matched!',
    mistakes: 'Mistakes: {n}',
    perfect: 'No mistakes at all!',
    again: 'Try again'
  };
  function sxStyle() {
    if (document.getElementById('l001-sx-style')) return;
    var st = document.createElement('style');
    st.id = 'l001-sx-style';
    st.textContent = SX_CSS;
    document.head.appendChild(st);
  }
  function sortLetters(el) {
    style();
    sxStyle();
    stopSeq();
    el.textContent = '';
    var ro = null;
    var L = (window.WELP_LESSONS && window.WELP_LESSONS.l001 && window.WELP_LESSONS.l001.sort) || {};
    var S = function (k) { return L[k] || SX_EN[k]; };
    var intro = document.createElement('p');
    intro.className = 'sec-intro';
    intro.textContent = S('intro');
    var box = document.createElement('div');
    box.className = 'sx';
    el.appendChild(intro);
    el.appendChild(box);
    function mk(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    }
    function group(r) { return r[2] === 1 ? 0 : 1; }
    function face(r) {
      var up = r[0], lo = up.toLowerCase(), f = Math.floor(Math.random() * 3);
      if (up === 'I' && f === 0) f = 2;
      if (up === 'L' && f === 1) f = 2;
      return f === 0 ? up : f === 1 ? lo : up + lo;
    }
    function sxLoad() {
      try { var v = JSON.parse(localStorage.getItem(SX_KEY)); return v && Array.isArray(v.o) && Array.isArray(v.p) ? v : null; } catch (e) { return null; }
    }
    function sxClear() {
      try { localStorage.removeItem(SX_KEY); } catch (e) {}
    }
    function start() {
      box.textContent = '';
      var sv = sxLoad(), set = [], faces = {};
      if (sv) {
        sv.o.forEach(function (x) {
          var r = D.filter(function (q) { return q[0] === x[0]; })[0];
          if (r) { set.push(r); faces[x[0]] = x[1]; }
        });
        if (set.length !== D.length) sv = null;
      }
      if (!sv) {
        set = shuffled(D.slice());
        set.forEach(function (r) { faces[r[0]] = face(r); });
        sv = { o: set.map(function (r) { return [r[0], faces[r[0]]]; }), p: [], m: 0 };
      }
      function sxSave() {
        try { localStorage.setItem(SX_KEY, JSON.stringify(sv)); } catch (e) {}
      }
      sxSave();
      var total = set.length, left = total, mistakes = sv.m || 0, drag = null;
      var pool = mk('div', 'sx-pool'), boxes = mk('div', 'sx-boxes'), boxEls = [], counts = [0, 0], need = [0, 0];
      set.forEach(function (r) { need[group(r)]++; });
      [0, 1].forEach(function (g) {
        var c = mk('div', 'sx-box' + (g === 0 ? ' v' : ''));
        var head = mk('div', 'sx-head'), cnt = mk('span', 'sx-cnt', '0 / ' + need[g]);
        head.appendChild(mk('span', '', SX_G[g]));
        head.appendChild(cnt);
        var inner = mk('div', 'sx-in');
        c.appendChild(head);
        c.appendChild(inner);
        c.g = g;
        c.inner = inner;
        c.cnt = cnt;
        boxes.appendChild(c);
        boxEls.push(c);
      });
      set.forEach(function (r) {
        if (sv.p.indexOf(r[0]) >= 0) {
          var t0 = boxEls[group(r)];
          t0.inner.appendChild(mk('span', 'sx-c', faces[r[0]]));
          counts[t0.g]++;
          left--;
          return;
        }
        var b = mk('button', 'sx-b', faces[r[0]]);
        b.type = 'button';
        b.row = r;
        b.face = b.textContent;
        b.addEventListener('click', function (e) { e.stopPropagation(); });
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) {
          if (drag || (e.button !== undefined && e.button !== 0)) return;
          var rect = b.getBoundingClientRect();
          var ghost = b.cloneNode(true);
          ghost.className = 'sx-b sx-ghost';
          ghost.style.width = rect.width + 'px';
          ghost.style.height = rect.height + 'px';
          ghost.style.left = rect.left + 'px';
          ghost.style.top = rect.top + 'px';
          document.body.appendChild(ghost);
          b.classList.add('lift');
          drag = { b: b, ghost: ghost, dx: e.clientX - rect.left, dy: e.clientY - rect.top, home: rect };
          try { b.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        b.addEventListener('pointermove', function (e) {
          if (!drag || drag.b !== b) return;
          drag.ghost.style.left = (e.clientX - drag.dx) + 'px';
          drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
        });
        function release(e, cancel) {
          if (!drag || drag.b !== b) return;
          var d = drag;
          drag = null;
          try { b.releasePointerCapture(e.pointerId); } catch (err) {}
          var t = cancel ? null : boxAt(e.clientX, e.clientY);
          if (t && t.g === group(r)) {
            d.ghost.remove();
            b.remove();
            var chip = mk('span', 'sx-c', b.face);
            t.inner.appendChild(chip);
            counts[t.g]++;
            t.cnt.textContent = counts[t.g] + ' / ' + need[t.g];
            flash(t, 'good');
            playAlpha(fl(r));
            left--;
            sv.p.push(r[0]);
            sv.m = mistakes;
            sxSave();
            if (!left) finish(true);
            return;
          }
          if (t) { mistakes++; sv.m = mistakes; sxSave(); flash(t, 'bad'); d.ghost.classList.add('bad'); }
          var home = b.getBoundingClientRect();
          d.ghost.classList.add('back');
          d.ghost.style.left = home.left + 'px';
          d.ghost.style.top = home.top + 'px';
          setTimeout(function () { d.ghost.remove(); b.classList.remove('lift'); }, 240);
        }
        b.addEventListener('pointerup', function (e) { release(e, false); });
        b.addEventListener('pointercancel', function (e) { release(e, true); });
        pool.appendChild(b);
      });
      function boxAt(x, y) {
        for (var i = 0; i < boxEls.length; i++) {
          var rc = boxEls[i].getBoundingClientRect();
          if (x >= rc.left && x <= rc.right && y >= rc.top && y <= rc.bottom) return boxEls[i];
        }
        return null;
      }
      function flash(c, cls) {
        c.classList.add(cls);
        setTimeout(function () { c.classList.remove(cls); }, 420);
      }
      function finish(fresh) {
        var end = mk('div', 'sx-end');
        end.appendChild(mk('p', 'sx-score', S('done')));
        end.appendChild(mk('p', mistakes ? 'sx-err' : 'sx-ok', mistakes ? S('mistakes').replace('{n}', mistakes) : S('perfect')));
        var again = mk('button', 'sx-btn', S('again'));
        again.type = 'button';
        again.addEventListener('click', function () { setDone(4, false); sxClear(); start(); });
        end.appendChild(again);
        end.style.minHeight = pool.style.minHeight;
        pool.replaceWith(end);
        if (!mistakes) cheer(el, !fresh, box, 4);
      }
      box.appendChild(pool);
      box.appendChild(boxes);
      function fit() {
        if (!box.isConnected) { if (ro) ro.disconnect(); return; }
        boxEls.forEach(function (c) {
          var ph = [];
          c.inner.style.minHeight = '';
          for (var i = counts[c.g]; i < need[c.g]; i++) { var p = mk('span', 'sx-c ph', 'Aa'); c.inner.appendChild(p); ph.push(p); }
          c.inner.style.minHeight = c.inner.offsetHeight + 'px';
          ph.forEach(function (p) { p.remove(); });
        });
        if (!pool.isConnected) return;
        var pp = [];
        pool.style.minHeight = '';
        for (var k = left; k < total; k++) { var q = mk('span', 'sx-b ph', 'Aa'); pool.appendChild(q); pp.push(q); }
        pool.style.minHeight = pool.offsetHeight + 'px';
        pp.forEach(function (q) { q.remove(); });
      }
      if (ro) ro.disconnect();
      if (window.ResizeObserver) {
        var lw = box.offsetWidth;
        ro = new ResizeObserver(function () { if (box.offsetWidth !== lw) { lw = box.offsetWidth; fit(); } });
        ro.observe(box);
      }
      boxEls.forEach(function (c) { c.cnt.textContent = counts[c.g] + ' / ' + need[c.g]; });
      fit();
      if (!left) finish(false);
    }
    start();
  }
  function matchPairs(el) {
    style();
    sxStyle();
    stopSeq();
    el.textContent = '';
    var mk = mkx, ro = null;
    var L = (window.WELP_LESSONS && window.WELP_LESSONS.l001 && window.WELP_LESSONS.l001.match) || {};
    var S = function (k) { return L[k] || MX_EN[k]; };
    var intro = mk('p', 'sec-intro', S('intro'));
    var box = mk('div', 'sx');
    el.appendChild(intro);
    el.appendChild(box);
    function rowOf(up) { return D.filter(function (q) { return q[0] === up; })[0]; }
    function pick() {
      return shuffled(D.slice()).map(function (r) { return r[0]; });
    }
    function mxLoad() {
      try {
        var v = JSON.parse(localStorage.getItem(MX_KEY));
        if (v && Array.isArray(v.o) && v.o.length === D.length && Array.isArray(v.p) && v.o.every(rowOf)) return v;
      } catch (e) {}
      return null;
    }
    function start() {
      box.textContent = '';
      var sv = mxLoad() || { o: pick(), p: [], m: 0 };
      function mxSave() {
        try { localStorage.setItem(MX_KEY, JSON.stringify(sv)); } catch (e) {}
      }
      mxSave();
      var total = sv.o.length, left = total, mistakes = sv.m || 0, drag = null;
      var pool = mk('div', 'sx-pool'), grid = mk('div', 'mx-grid'), slots = [];
      sv.o.slice().sort().forEach(function (up) {
        var t = mk('div', 'mx-t'), lab = mk('span', 'mx-l', up), dz = mk('div', 'mx-d');
        t.appendChild(lab);
        t.appendChild(dz);
        t.k = up;
        t.dz = dz;
        grid.appendChild(t);
        slots.push(t);
      });
      function slotOf(up) { return slots.filter(function (t) { return t.k === up; })[0]; }
      function put(up) {
        var dz = slotOf(up).dz;
        dz.classList.add('on');
        dz.appendChild(mk('span', 'mx-c', up.toLowerCase()));
      }
      function boxAt(x, y) {
        for (var i = 0; i < slots.length; i++) {
          var rc = slots[i].getBoundingClientRect();
          if (x >= rc.left && x <= rc.right && y >= rc.top && y <= rc.bottom && !slots[i].dz.classList.contains('on')) return slots[i];
        }
        return null;
      }
      function flash(c, cls) {
        c.classList.add(cls);
        setTimeout(function () { c.classList.remove(cls); }, 420);
      }
      sv.o.forEach(function (up) {
        var r = rowOf(up);
        if (sv.p.indexOf(up) >= 0) { put(up); left--; return; }
        var b = mk('button', 'sx-b', up.toLowerCase());
        b.type = 'button';
        b.addEventListener('click', function (e) { e.stopPropagation(); });
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) {
          if (drag || (e.button !== undefined && e.button !== 0)) return;
          var rect = b.getBoundingClientRect();
          var ghost = b.cloneNode(true);
          ghost.className = 'sx-b sx-ghost';
          ghost.style.width = rect.width + 'px';
          ghost.style.height = rect.height + 'px';
          ghost.style.left = rect.left + 'px';
          ghost.style.top = rect.top + 'px';
          document.body.appendChild(ghost);
          b.classList.add('lift');
          drag = { ghost: ghost, dx: e.clientX - rect.left, dy: e.clientY - rect.top, over: null };
          try { b.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        b.addEventListener('pointermove', function (e) {
          if (!drag) return;
          drag.ghost.style.left = (e.clientX - drag.dx) + 'px';
          drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
          var t = boxAt(e.clientX, e.clientY);
          if (drag.over && drag.over !== t) drag.over.classList.remove('over');
          if (t) t.classList.add('over');
          drag.over = t;
        });
        function release(e, cancel) {
          if (!drag) return;
          var d = drag;
          drag = null;
          if (d.over) d.over.classList.remove('over');
          try { b.releasePointerCapture(e.pointerId); } catch (err) {}
          var t = cancel ? null : boxAt(e.clientX, e.clientY);
          if (t && t.k === up) {
            d.ghost.remove();
            b.remove();
            put(up);
            flash(t, 'good');
            playAlpha(fl(r));
            left--;
            sv.p.push(up);
            sv.m = mistakes;
            mxSave();
            if (!left) finish(true);
            return;
          }
          if (t && !(up === 'L' && t.k === 'I')) { mistakes++; sv.m = mistakes; mxSave(); flash(t, 'bad'); d.ghost.classList.add('bad'); }
          var home = b.getBoundingClientRect();
          d.ghost.classList.add('back');
          d.ghost.style.left = home.left + 'px';
          d.ghost.style.top = home.top + 'px';
          setTimeout(function () { d.ghost.remove(); b.classList.remove('lift'); }, 240);
        }
        b.addEventListener('pointerup', function (e) { release(e, false); });
        b.addEventListener('pointercancel', function (e) { release(e, true); });
        pool.appendChild(b);
      });
      function finish(fresh) {
        var end = mk('div', 'sx-end');
        end.appendChild(mk('p', 'sx-score', S('done')));
        end.appendChild(mk('p', mistakes ? 'sx-err' : 'sx-ok', mistakes ? S('mistakes').replace('{n}', mistakes) : S('perfect')));
        var again = mk('button', 'sx-btn', S('again'));
        again.type = 'button';
        again.addEventListener('click', function () {
          try { localStorage.removeItem(MX_KEY); } catch (e) {}
          setDone(3, false);
          start();
        });
        end.appendChild(again);
        end.style.minHeight = pool.style.minHeight;
        pool.replaceWith(end);
        if (!mistakes) cheer(el, !fresh, box, 3);
      }
      function fit() {
        if (!box.isConnected) { if (ro) ro.disconnect(); return; }
        if (!pool.isConnected) return;
        var pp = [];
        pool.style.minHeight = '';
        for (var k = left; k < total; k++) { var q = mk('span', 'sx-b ph', 'a'); pool.appendChild(q); pp.push(q); }
        pool.style.minHeight = pool.offsetHeight + 'px';
        pp.forEach(function (q) { q.remove(); });
      }
      box.appendChild(pool);
      box.appendChild(grid);
      if (ro) ro.disconnect();
      if (window.ResizeObserver) {
        var lw = box.offsetWidth;
        ro = new ResizeObserver(function () { if (box.offsetWidth !== lw) { lw = box.offsetWidth; fit(); } });
        ro.observe(box);
      }
      fit();
      if (!left) finish(false);
    }
    start();
  }
  function fillGaps(el) {
    style();
    sxStyle();
    stopSeq();
    el.textContent = '';
    var mk = mkx, ro = null;
    var L = (window.WELP_LESSONS && window.WELP_LESSONS.l001 && window.WELP_LESSONS.l001.fill) || {};
    var S = function (k) { return L[k] || FG_EN[k]; };
    var intro = mk('p', 'sec-intro', S('intro'));
    var box = mk('div', 'sx fg');
    el.appendChild(intro);
    el.appendChild(box);
    var ALPHA = D.map(function (r) { return r[0]; });
    var TYPES = [0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
    function rowOf(up) { return D.filter(function (q) { return q[0] === up; })[0]; }
    function face(l, t) { return t === 2 ? l + l.toLowerCase() : t === 1 ? l.toLowerCase() : l; }
    function fresh() {
      var rows = null, att = 0;
      while (!rows && att < 600) {
        att++;
        var single = att > 500, ns = [], used = {}, ok = true, out = [];
        for (var q = 0; q < 10; q++) ns.push(single ? 1 : 1 + Math.floor(Math.random() * 3));
        ns.sort();
        var types = shuffled(TYPES), base = [];
        for (var b = 0; b < 10; b++) base.push(Math.min(20, Math.max(0, Math.round(b * 20 / 9) + Math.floor(Math.random() * 3) - 1)));
        if (base.filter(function (v, x) { return base.indexOf(v) === x; }).length < 10) continue;
        base = shuffled(base);
        for (var i = 0; i < 10 && ok; i++) {
          var opts = [];
          for (var j0 = 0; j0 <= 6 - ns[i]; j0++) {
            var free = true;
            for (var k = 0; k < ns[i]; k++) if (used[base[i] + j0 + k]) free = false;
            for (var k2 = 0; k2 < ns[i]; k2++) {
              var lt = ALPHA[base[i] + j0 + k2];
              if ((types[i] === 0 && lt === 'I') || (types[i] === 1 && lt === 'L')) free = false;
            }
            if (free) opts.push(j0);
          }
          if (!opts.length) { ok = false; break; }
          var pick = opts[Math.floor(Math.random() * opts.length)];
          for (var m = 0; m < ns[i]; m++) used[base[i] + pick + m] = 1;
          out.push([types[i], base[i], pick, ns[i]]);
        }
        if (ok) rows = out;
      }
      if (!rows) rows = TYPES.map(function (t, i) { return [t, i * 2, 2, 1]; });
      var items = [];
      rows.forEach(function (r) { for (var k = 0; k < r[3]; k++) items.push([ALPHA[r[1] + r[2] + k], r[0]]); });
      return { r: rows, o: shuffled(items), p: [], m: 0 };
    }
    function fgLoad() {
      try {
        var v = JSON.parse(localStorage.getItem(FG_KEY));
        if (v && Array.isArray(v.r) && v.r.length === 10 && Array.isArray(v.o) && Array.isArray(v.p) && v.o.every(function (x) { return rowOf(x[0]) && !(x[0] === 'I' && x[1] === 0) && !(x[0] === 'L' && x[1] === 1); })) return v;
      } catch (e) {}
      return null;
    }
    function start() {
      box.textContent = '';
      var sv = fgLoad() || fresh();
      function fgSave() {
        try { localStorage.setItem(FG_KEY, JSON.stringify(sv)); } catch (e) {}
      }
      fgSave();
      var total = sv.o.length, left = total, mistakes = sv.m || 0, drag = null;
      var pool = mk('div', 'sx-pool'), grid = mk('div', 'fg-grid'), slots = [];
      sv.r.forEach(function (fr, ri) {
        var row = mk('div', 'fg-row');
        for (var j = 0; j < 6; j++) {
          var up = ALPHA[fr[1] + j];
          if (j >= fr[2] && j < fr[2] + fr[3]) {
            var dz = mk('div', 'mx-d');
            dz.k = up;
            dz.t = fr[0];
            dz.id = ri + '-' + j;
            row.appendChild(dz);
            slots.push(dz);
          } else {
            row.appendChild(mk('span', 'fg-k', face(up, fr[0])));
          }
        }
        grid.appendChild(row);
      });
      function slotOf(id) { return slots.filter(function (t) { return t.id === id; })[0]; }
      function put(slot) {
        slot.classList.add('on');
        slot.appendChild(mk('span', 'mx-c', face(slot.k, slot.t)));
      }
      function boxAt(x, y) {
        for (var i = 0; i < slots.length; i++) {
          var rc = slots[i].getBoundingClientRect();
          if (x >= rc.left && x <= rc.right && y >= rc.top && y <= rc.bottom && !slots[i].classList.contains('on')) return slots[i];
        }
        return null;
      }
      function flash(c, cls) {
        c.classList.add(cls);
        setTimeout(function () { c.classList.remove(cls); }, 420);
      }
      sv.p.forEach(function (x) {
        var sl = slotOf(x[1]);
        if (sl) { put(sl); left--; }
      });
      sv.o.forEach(function (item, idx) {
        if (sv.p.some(function (x) { return x[0] === idx; })) return;
        var r = rowOf(item[0]);
        var b = mk('button', 'sx-b', face(item[0], item[1]));
        b.type = 'button';
        b.addEventListener('click', function (e) { e.stopPropagation(); });
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) {
          if (drag || (e.button !== undefined && e.button !== 0)) return;
          var rect = b.getBoundingClientRect();
          var ghost = b.cloneNode(true);
          ghost.className = 'sx-b sx-ghost';
          ghost.style.width = rect.width + 'px';
          ghost.style.height = rect.height + 'px';
          ghost.style.left = rect.left + 'px';
          ghost.style.top = rect.top + 'px';
          document.body.appendChild(ghost);
          b.classList.add('lift');
          drag = { ghost: ghost, dx: e.clientX - rect.left, dy: e.clientY - rect.top, over: null };
          try { b.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        b.addEventListener('pointermove', function (e) {
          if (!drag) return;
          drag.ghost.style.left = (e.clientX - drag.dx) + 'px';
          drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
          var t = boxAt(e.clientX, e.clientY);
          if (drag.over && drag.over !== t) drag.over.classList.remove('over');
          if (t) t.classList.add('over');
          drag.over = t;
        });
        function release(e, cancel) {
          if (!drag) return;
          var d = drag;
          drag = null;
          if (d.over) d.over.classList.remove('over');
          try { b.releasePointerCapture(e.pointerId); } catch (err) {}
          var t = cancel ? null : boxAt(e.clientX, e.clientY);
          if (t && t.k === item[0] && face(t.k, t.t) === face(item[0], item[1])) {
            d.ghost.remove();
            b.remove();
            put(t);
            flash(t, 'good');
            playAlpha(fl(r));
            left--;
            sv.p.push([idx, t.id]);
            sv.m = mistakes;
            fgSave();
            if (!left) finish(true);
            return;
          }
          if (t) { mistakes++; sv.m = mistakes; fgSave(); flash(t, 'bad'); d.ghost.classList.add('bad'); }
          var home = b.getBoundingClientRect();
          d.ghost.classList.add('back');
          d.ghost.style.left = home.left + 'px';
          d.ghost.style.top = home.top + 'px';
          setTimeout(function () { d.ghost.remove(); b.classList.remove('lift'); }, 240);
        }
        b.addEventListener('pointerup', function (e) { release(e, false); });
        b.addEventListener('pointercancel', function (e) { release(e, true); });
        pool.appendChild(b);
      });
      function finish(fresh) {
        var end = mk('div', 'sx-end');
        end.appendChild(mk('p', 'sx-score', S('done')));
        end.appendChild(mk('p', mistakes ? 'sx-err' : 'sx-ok', mistakes ? S('mistakes').replace('{n}', mistakes) : S('perfect')));
        var again = mk('button', 'sx-btn', S('again'));
        again.type = 'button';
        again.addEventListener('click', function () {
          try { localStorage.removeItem(FG_KEY); } catch (e) {}
          setDone(5, false);
          start();
        });
        end.appendChild(again);
        end.style.minHeight = pool.style.minHeight;
        pool.replaceWith(end);
        if (!mistakes) cheer(el, !fresh, box, 5);
      }
      function fit() {
        if (!box.isConnected) { if (ro) ro.disconnect(); return; }
        if (!pool.isConnected) return;
        var pp = [];
        pool.style.minHeight = '';
        for (var k = left; k < total; k++) { var q = mk('span', 'sx-b ph', 'A'); pool.appendChild(q); pp.push(q); }
        pool.style.minHeight = pool.offsetHeight + 'px';
        pp.forEach(function (q) { q.remove(); });
      }
      box.appendChild(pool);
      box.appendChild(grid);
      if (ro) ro.disconnect();
      if (window.ResizeObserver) {
        var lw = box.offsetWidth;
        ro = new ResizeObserver(function () { if (box.offsetWidth !== lw) { lw = box.offsetWidth; fit(); } });
        ro.observe(box);
      }
      fit();
      if (!left) finish(false);
    }
    start();
  }
  function listenChoose(el) {
    style();
    sxStyle();
    stopSeq();
    el.textContent = '';
    var mk = mkx;
    var L = (window.WELP_LESSONS && window.WELP_LESSONS.l001 && window.WELP_LESSONS.l001.listen) || {};
    var S = function (k) { return L[k] || LC_EN[k]; };
    var ALPHA = D.map(function (r) { return r[0]; });
    var cur = null, started = false, N = 10, COUNTS = [4, 4, 5, 5, 6, 7, 8, 8, 9, 10];
    var SAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w w1" d="M15.5 9a4 4 0 0 1 0 6"/><path class="w w2" d="M18 6.5a8 8 0 0 1 0 11"/></svg>';
    el.appendChild(mk('p', 'sec-intro', S('intro')));
    var box = mk('div', 'sx lc');
    el.appendChild(box);
    function rowOf(up) { return D.filter(function (q) { return q[0] === up; })[0]; }
    function face(l, t) { return t === 2 ? l + l.toLowerCase() : t === 1 ? l.toLowerCase() : l; }
    function fresh() {
      var prev = -1;
      var q = shuffled(ALPHA).slice(0, N).map(function (l, i) {
        var others = shuffled(ALPHA.filter(function (x) { return x !== l; })).slice(0, COUNTS[i] - 1), n = COUNTS[i], at;
        do { at = 1 + Math.floor(Math.random() * (n - 2)); } while (at === prev);
        prev = at;
        others.splice(at, 0, l);
        return [l, others.map(function (x) { return [x, x === 'I' ? 1 + Math.floor(Math.random() * 2) : x === 'L' ? 2 * Math.floor(Math.random() * 2) : Math.floor(Math.random() * 3)]; })];
      });
      return { q: q, i: 0, m: 0, w: [] };
    }
    function load() {
      try {
        var v = JSON.parse(localStorage.getItem(LC_KEY));
        if (v && Array.isArray(v.q) && v.q.length === N && typeof v.i === 'number' && v.q.every(function (x) { return rowOf(x[0]) && Array.isArray(x[1]) && x[1].every(function (y) { return Array.isArray(y) && !(y[0] === 'I' && y[1] === 0) && !(y[0] === 'L' && y[1] === 1); }); })) return v;
      } catch (e) {}
      return null;
    }
    var sv = load() || fresh();
    if (!Array.isArray(sv.w)) sv.w = [];
    function save() {
      try { localStorage.setItem(LC_KEY, JSON.stringify(sv)); } catch (e) {}
    }
    save();
    function say(l) {
      playAlpha(fl(rowOf(l)));
      var a = audio;
      if (!a) return;
      var on = function () { if (a === audio && cur) cur.classList.add('on'); };
      var off = function () { if (a === audio && cur) cur.classList.remove('on'); };
      a.addEventListener('playing', on);
      a.addEventListener('ended', off);
      a.addEventListener('pause', off);
      a.addEventListener('error', off);
    }
    function finish(quiet) {
      box.textContent = '';
      var end = mk('div', 'sx-end');
      end.appendChild(mk('p', 'sx-score', S('done')));
      end.appendChild(mk('p', sv.m ? 'sx-err' : 'sx-ok', sv.m ? S('mistakes').replace('{n}', sv.m) : S('perfect')));
      var res = mk('div', 'lc-res');
      sv.q.forEach(function (x, i) {
        var o = x[1].filter(function (y) { return y[0] === x[0]; })[0];
        res.appendChild(mk('span', 'lc-r ' + (sv.w.indexOf(i) >= 0 ? 'bad' : 'good'), face(x[0], o[1])));
      });
      end.appendChild(res);
      var again = mk('button', 'sx-btn', S('again'));
      again.type = 'button';
      again.addEventListener('click', function () {
        setDone(6, false);
        sv = fresh();
        save();
        render();
      });
      end.appendChild(again);
      box.appendChild(end);
      if (!sv.m) cheer(el, quiet, box, 6);
    }
    function render() {
      if (!box.isConnected) return;
      box.textContent = '';
      if (sv.i >= N) { finish(true); return; }
      var q = sv.q[sv.i], busy = false;
      box.appendChild(mk('span', 'lc-n', (sv.i + 1) + ' / ' + N));
      var sp = mk('button', 'lc-say' + (started ? '' : ' hot pulse')), opts = mk('div', 'lc-opts' + (started ? '' : ' locked'));
      sp.type = 'button';
      sp.innerHTML = SAY;
      cur = sp;
      sp.addEventListener('click', function () {
        say(q[0]);
        if (!started) {
          started = true;
          sp.classList.remove('hot', 'pulse');
          opts.classList.remove('locked');
        }
      });
      box.appendChild(sp);
      q[1].forEach(function (o) {
        var l = o[0], b = mk('button', 'sx-b', face(l, o[1]));
        b.type = 'button';
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          if (busy) return;
          if (l === q[0]) {
            busy = true;
            b.classList.add('good');
            sv.i++;
            save();
            setTimeout(function () {
              if (sv.i >= N) finish(false); else { render(); }
            }, 500);
            return;
          }
          sv.m++;
          if (sv.w.indexOf(sv.i) < 0) sv.w.push(sv.i);
          save();
          b.classList.add('bad');
          setTimeout(function () { b.classList.add('off'); }, 300);
        });
        opts.appendChild(b);
      });
      box.appendChild(opts);
      if (started) setTimeout(function () { if (box.isConnected) say(q[0]); }, 120);
    }
    render();
  }
  function pronunciation(el) {
    if (window.WELP_PRON) { window.WELP_PRON.open(el); return; }
    var sc = document.createElement('script');
    sc.src = 'js/pronunciation.js?' + Date.now();
    sc.onload = function () { sc.remove(); if (el.isConnected) window.WELP_PRON.open(el); };
    document.head.appendChild(sc);
  }
  window.WELP_VIEWS = window.WELP_VIEWS || {};
  window.WELP_VIEWS.l001 = [basics, table, pronunciation, matchPairs, sortLetters, fillGaps, listenChoose];
})();
