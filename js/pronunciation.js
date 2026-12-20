(function () {
  var T = {
    pronIntro: 'Optional pronunciation self-check.',
    pronStep1: 'Choose a playback mode and a sample.',
    pronStep2: 'Press and hold the microphone button to record your voice. The animated circle shows how much time is left.',
    pronStep3: 'Release the button to hear your recording and compare it with the sample.',
    pronModeSR: 'Sample → You',
    pronModeSRS: 'Sample → You → Sample',
    pronModeRS: 'You → Sample',
    pronHintSR: 'The sample plays when you choose it, then your recording.',
    pronHintSRS: 'The sample plays when you choose it, then your recording, then the sample again.',
    pronHintRS: 'The sample does not play when you choose it. After recording you hear yourself first, then the sample.',
    pronNoMic: 'The microphone is not available. Allow access or open the site over HTTPS.',
    pronQuiet: 'Nothing was heard. Try again closer to the microphone.',
    pronMicCheck: 'Still nothing was heard. Check that your microphone is connected, unmuted and selected as the input device in your system sound settings.'
  };
  function tx(k) { var H = (window.WELP_STRINGS && window.WELP_STRINGS.home) || {}; return H[k] || T[k]; }
  var L = 'abcdefghijklmnopqrstuvwxyz'.split('');
  var PRESETS = [
    { id: 'l1', limit: 2, items: L.map(function (c) { return { text: c.toUpperCase() + c, src: 'audio/alphabet/' + (c === 'z' ? 'zee' : c) + '.mp3' }; }) }
  ];
  var ctx = null, cache = {}, cur = null, rec = null, stream = null, mine = null, sample = null;
  var warmAt = 0, idle = 0, active = null, pend = null, opening = null;
  function ac() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); warmAt = performance.now(); }
    if (ctx.state === 'suspended') { ctx.resume(); warmAt = performance.now(); }
    return ctx;
  }
  function load(url) {
    if (cache[url]) return cache[url];
    cache[url] = fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      return new Promise(function (ok, no) { ac().decodeAudioData(b, ok, no); });
    }).catch(function () { return { fb: url }; });
    return cache[url];
  }
  var playing = null, seqT = 0;
  function stopAll() {
    clearTimeout(seqT);
    if (playing) { playing.onended = null; try { playing.stop(); } catch (e) {} playing = null; }
  }
  function play(b, done, g) {
    if (!b) return;
    stopAll();
    if (b.fb) {
      var el = new Audio(b.fb), h = { onended: null, stop: function () { el.pause(); } };
      el.onended = function () { if (playing === h) { playing = null; if (done) done(); } };
      playing = h; el.play().catch(function () {});
      return;
    }
    var c = ac(), n = c.createBufferSource(), wait = Math.max(0, 0.3 - (performance.now() - warmAt) / 1000);
    var gn = c.createGain(); gn.gain.value = g || 1;
    n.buffer = b; n.connect(gn); gn.connect(c.destination);
    n.onended = function () { if (playing === n) { playing = null; if (done) done(); } };
    var t0 = c.currentTime + wait;
    if (g) {
      var fo = Math.min(0.1, b.duration / 3);
      gn.gain.setValueAtTime(0, t0);
      gn.gain.linearRampToValueAtTime(g, t0 + 0.02);
      gn.gain.setValueAtTime(g, Math.max(t0 + 0.02, t0 + b.duration - fo));
      gn.gain.linearRampToValueAtTime(0, t0 + b.duration);
    }
    playing = n; n.start(t0);
  }
  function live() { return !!stream && stream.getAudioTracks().some(function (t) { return t.readyState === 'live'; }); }
  function getStream() {
    clearTimeout(idle);
    if (live()) return Promise.resolve(stream);
    if (pend) return pend;
    pend = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) { stream = s; pend = null; return s; }, function (e) { pend = null; throw e; });
    return pend;
  }
  function park() {
    clearTimeout(idle);
    idle = setTimeout(function () {
      if (rec) return;
      if (active && active.offsetParent !== null && !document.hidden) { park(); return; }
      if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    }, 5000);
  }
  function warm() {
    if (!navigator.permissions || !navigator.permissions.query || !navigator.mediaDevices || !window.MediaRecorder) return;
    navigator.permissions.query({ name: 'microphone' }).then(function (p) {
      if (p.state !== 'granted') return;
      var was = live();
      opening = getStream().then(function () { return was ? 0 : new Promise(function (ok) { setTimeout(ok, 600); }); }).then(function () { opening = null; park(); }).catch(function () { opening = null; });
    }).catch(function () {});
  }
  function trim(b) {
    var s = Math.round(b.sampleRate * 0.15), e = Math.round(b.sampleRate * 0.06), n = b.length - s - e, o, k;
    if (n < b.sampleRate * 0.3) return b;
    o = ac().createBuffer(b.numberOfChannels, n, b.sampleRate);
    for (k = 0; k < b.numberOfChannels; k++) o.copyToChannel(b.getChannelData(k).subarray(s, s + n), k);
    return o;
  }
  function afterMic(fn) { if (opening) opening.then(fn); else fn(); }
  function after(ms, fn) { seqT = setTimeout(fn, ms); }
  function style() {
    if (document.getElementById('welp-pron-style')) return;
    var st = document.createElement('style');
    st.id = 'welp-pron-style';
    st.textContent = '.pr{display:flex;flex-direction:column;text-align:left}.pr-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.pr-item,.pr-mode{font:inherit;cursor:pointer;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text);min-width:42px;border-radius:12px;padding:8px 10px;font-size:14px;font-weight:600}.pr-item.on,.pr-mode.on{background:var(--mark);color:var(--on-mark);border-color:var(--mark)}.pr-mode{padding:8px 14px}.pr-mh{margin:10px 0 24px;font-size:14px;line-height:1.5;color:var(--muted);text-align:center}.pr-act{display:flex;gap:16px;justify-content:center;align-items:center;padding:24px 0 12px}.pr-rec{width:112px;height:112px;display:grid;place-items:center;border:2px solid var(--mark);border-radius:50%;background:var(--mark);color:var(--on-mark);cursor:pointer;position:relative;--ring:var(--mark);touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none}.pr-rec svg{width:52px;height:52px}.pr-disc{position:absolute;top:0;right:0;bottom:0;left:0;border-radius:50%;background:var(--mark);transform:scale(0)}.pr-rec.rec{background:transparent}.pr-rec.rec::after{display:none}.pr-rec.rec svg{visibility:hidden}.pr-rec.rec .pr-disc{animation:prMelt var(--lim) linear forwards}@keyframes prMelt{from{transform:scale(1)}to{transform:scale(0)}}@media (prefers-reduced-motion:reduce){.pr-rec.rec .pr-disc{animation:none;transform:scale(1)}}.pr-msg{color:var(--muted);font-size:13px;text-align:center;min-height:18px;margin:0}';
    document.head.appendChild(st);
  }
  function btn(cls, text, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', fn); return b; }
  function open(body) {
    style();
    ac();
    body.textContent = '';
    var pi = 0, ii = 0, KEY = 'welp-pron', saved = {}, MODES = [{ k: 'SR', auto: true, again: false }, { k: 'SRS', auto: true, again: true }, { k: 'RS', auto: false, again: true }];
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    ii = Math.max(0, Math.min(PRESETS[pi].items.length - 1, saved[PRESETS[pi].id] | 0));
    var mi = Math.max(0, Math.min(MODES.length - 1, saved.m | 0));
    function persist() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
    var root = document.createElement('div'); root.className = 'pr'; body.appendChild(root); active = root;
    root.addEventListener('pointerdown', ac);
    var intro = document.createElement('div'); intro.className = 'sec-intro';
    var hint = document.createElement('p'); hint.textContent = tx('pronIntro'); intro.appendChild(hint);
    var steps = document.createElement('ol');
    ['pronStep1', 'pronStep2', 'pronStep3'].forEach(function (k) { var li = document.createElement('li'); li.textContent = tx(k); steps.appendChild(li); });
    intro.appendChild(steps); root.appendChild(intro);
    var modeRow = document.createElement('div'); modeRow.className = 'pr-row'; root.appendChild(modeRow);
    var modeHint = document.createElement('p'); modeHint.className = 'pr-mh'; root.appendChild(modeHint);
    function paintMode() {
      Array.prototype.forEach.call(modeRow.children, function (c, n) { c.classList.toggle('on', n === mi); });
      modeHint.textContent = tx('pronHint' + MODES[mi].k);
    }
    MODES.forEach(function (m, n) { modeRow.appendChild(btn('pr-mode', tx('pronMode' + m.k), function () { mi = n; saved.m = n; persist(); paintMode(); })); });
    paintMode();
    var itemRow = document.createElement('div'); itemRow.className = 'pr-row'; root.appendChild(itemRow);
    var act = document.createElement('div'); act.className = 'pr-act'; root.appendChild(act);
    var msg = document.createElement('p'); msg.className = 'pr-msg'; root.appendChild(msg);
    var recB = document.createElement('button');
    recB.type = 'button'; recB.className = 'pr-rec pulse';
    recB.innerHTML = '<span class="pr-disc"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>';
    var fails = 0, holding = false, ups = ['pointerup', 'pointercancel', 'mouseup', 'touchend', 'touchcancel', 'blur'];
    function press() {
      if (holding || rec) return;
      holding = true; stopAll();
      ups.forEach(function (t) { window.addEventListener(t, release, true); });
      start();
    }
    function release() {
      ups.forEach(function (t) { window.removeEventListener(t, release, true); });
      holding = false;
      var r0 = rec;
      if (r0 && r0.state === 'recording') r0.stop();
    }
    recB.addEventListener('pointerdown', function (e) { e.preventDefault(); press(); });
    recB.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    recB.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    recB.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') release(); });
    act.append(recB);
    function select(auto) {
      var it = PRESETS[pi].items[ii];
      Array.prototype.forEach.call(itemRow.children, function (c, n) { c.classList.toggle('on', n === ii); });
      stopAll(); mine = null; sample = null; msg.textContent = '';
      load(it.src).then(function (b) { sample = b; if (auto) { if (MODES[mi].auto) afterMic(function () { if (sample === b) play(sample, function () { setTimeout(warm, 400); }); }); else warm(); } }).catch(function () { msg.textContent = ''; });
    }
    function items() {
      itemRow.textContent = '';
      PRESETS[pi].items.forEach(function (it, n) { itemRow.appendChild(btn('pr-item', it.text, function () { ii = n; saved[PRESETS[pi].id] = n; persist(); select(true); })); });
    }
    function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { msg.textContent = tx('pronNoMic'); return; }
      getStream().then(function (s) {
        if (!holding) { park(); return; }
        var chunks = [], r = new MediaRecorder(s), timer, lim = PRESETS[pi].limit;
        rec = r;
        r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        r.onstop = function () {
          clearTimeout(timer);
          park();
          rec = null; recB.classList.remove('rec');
          new Blob(chunks).arrayBuffer().then(function (ab) { return new Promise(function (ok, no) { ac().decodeAudioData(ab, ok, no); }); }).then(function (b0) {
            var b = trim(b0), pk = 0, k, d, i;
            for (k = 0; k < b.numberOfChannels; k++) { d = b.getChannelData(k); for (i = 0; i < d.length; i++) { if (d[i] > pk) pk = d[i]; else if (-d[i] > pk) pk = -d[i]; } }
            var ch = b.getChannelData(0), w = Math.max(1, Math.round(b.sampleRate * 0.02)), lv = [], hot = 0, j, e, th;
            for (i = 0; i + w <= ch.length; i += w) { e = 0; for (j = i; j < i + w; j++) e += ch[j] * ch[j]; lv.push(Math.sqrt(e / w)); }
            th = Math.max(0.002, lv.slice().sort(function (x, y) { return x - y; })[Math.floor(lv.length * 0.1)] * 3);
            lv.forEach(function (x) { if (x > th) hot++; });
            if (hot < 5) throw 0;
            var g = Math.min(0.9 / pk, 40);
            fails = 0; msg.textContent = ''; mine = b;
            after(1000, function () { play(mine, MODES[mi].again ? function () { after(1000, function () { play(sample); }); } : null, g); });
          }).catch(function () { fails++; if (fails >= 3) { fails = 0; msg.textContent = tx('pronMicCheck'); } else msg.textContent = tx('pronQuiet'); });
        };
        r.onstart = function () {
          if (rec !== r) return;
          recB.style.setProperty('--lim', lim + 's'); recB.classList.add('rec');
          timer = setTimeout(function () { if (rec === r && r.state === 'recording') r.stop(); }, lim * 1000);
        };
        r.start();
      }).catch(function () { msg.textContent = tx('pronNoMic'); });
    }
    items();
    select();
    warm();
  }
  function onShow() { if (!document.hidden && active && active.offsetParent !== null) warm(); }
  document.addEventListener('visibilitychange', onShow);
  window.addEventListener('focus', onShow);
  window.WELP_PRON = { open: open, presets: PRESETS };
})();
