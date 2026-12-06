(function () {
  var A = window.WELP_AUTH;
  if (!A) return;
  var TABLE = 'user_data', TS = 'welp-sync-ts', UID = 'welp-sync-uid', SEEN = 'welp-sync-seen';
  var KEYS = { marks: 'welp-marks', done: 'welp-done' };
  var stamps = {}, known = {}, uid = null, timer = 0, due = 0, busy = false;

  function readStamps() {
    try { var v = JSON.parse(localStorage.getItem(TS)); stamps = v && typeof v === 'object' ? v : {}; } catch (e) { stamps = {}; }
  }
  function saveStamps() { try { localStorage.setItem(TS, JSON.stringify(stamps)); } catch (e) {} }
  function localValue(k) {
    var raw;
    try { raw = localStorage.getItem(KEYS[k]); } catch (e) { return undefined; }
    if (raw === null) return undefined;
    try { return JSON.parse(raw); } catch (e) { return undefined; }
  }
  function valid(k, v) {
    if (k === 'marks') return Array.isArray(v) && v.length <= 2000 && v.every(function (x) { return typeof x === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(x); });
    if (k === 'done') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
      var dk = Object.keys(v);
      return dk.length <= 1000 && dk.every(function (x) { return x.length <= 40 && v[x] === 1; });
    }
    return false;
  }
  function row() {
    return A.client.from(TABLE).select('data').eq('user_id', uid).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      return r.data && r.data.data && typeof r.data.data === 'object' ? r.data.data : {};
    });
  }
  function apply(k, v) {
    try {
      localStorage.setItem(KEYS[k], JSON.stringify(v));
      } catch (e) {}
  }
  function merge(remote) {
    var changed = [];
    Object.keys(KEYS).forEach(function (k) {
      var r = remote[k], lt = stamps[k] || 0;
      if (r && typeof r.t === 'number') known[k] = r.t;
      if (r && typeof r.t === 'number' && valid(k, r.v) && r.t > lt) {
        apply(k, r.v); stamps[k] = r.t; changed.push(k);
      } else if (!r && lt === 0) {
        var v = localValue(k);
        if (v !== undefined && valid(k, v)) stamps[k] = Date.now();
      }
    });
    return changed;
  }
  function push() {
    if (!uid || busy) return Promise.resolve();
    var patch = {}, n = 0;
    Object.keys(KEYS).forEach(function (k) {
      var lt = stamps[k] || 0;
      if (lt > (known[k] || 0)) {
        var v = localValue(k);
        if (v !== undefined && valid(k, v)) { patch[k] = { v: v, t: lt }; n++; }
      }
    });
    if (!n) return Promise.resolve();
    busy = true;
    return A.client.rpc('merge_user_data', { patch: patch }).then(function (r) {
      if (!r.error) Object.keys(patch).forEach(function (k) { known[k] = patch[k].t; });
    }).catch(function () {}).then(function () { busy = false; });
  }
  function schedule(ms) {
    var t = Date.now() + ms;
    if (timer && due <= t) return;
    clearTimeout(timer);
    due = t;
    timer = setTimeout(function () { timer = 0; due = 0; push(); }, ms);
  }
  function touch(k) {
    if (!KEYS[k]) { var f = Object.keys(KEYS).filter(function (n) { return KEYS[n] === k; })[0]; if (!f) return; k = f; }
    stamps[k] = Date.now();
    saveStamps();
    if (uid) schedule(3000);
  }
  function seen() {
    var n = Date.now(), l = 0;
    try { l = Number(localStorage.getItem(SEEN) || 0); } catch (e) {}
    if (n - l < 86400000) return;
    A.client.rpc('touch_seen').then(function (r) {
      if (!r.error) { try { localStorage.setItem(SEEN, String(n)); } catch (e) {} }
    }).catch(function () {});
  }
  function pull() {
    return A.session().then(function (s) {
      if (!s || !s.user) return;
      uid = s.user.id;
      var prev = null;
      try { prev = localStorage.getItem(UID); } catch (e) {}
      if (prev !== uid) { stamps = {}; try { localStorage.removeItem(SEEN); localStorage.setItem(UID, uid); } catch (e) {} saveStamps(); }
      seen();
      return row().then(function (remote) {
        known = {};
        var changed = merge(remote);
        saveStamps();
        changed.forEach(function (k) { window.dispatchEvent(new Event('welp-' + k)); });
        return push();
      });
    }).catch(function () {});
  }

  readStamps();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { clearTimeout(timer); timer = 0; due = 0; push(); } });
  window.WELP_SYNC = { touch: touch, pull: pull };
  pull();
})();
