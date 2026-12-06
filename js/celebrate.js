(function () {
  var ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h4v10H3z"/><path d="M7 11l4-8c1.8 0 3 1.3 3 3v4h5.5c1.2 0 2 1 1.8 2.2l-1.2 7c-.2 1.1-1 1.8-2 1.8H7"/></svg>';
  var CSS =
    '.wc-holder{overflow-x:clip}' +
    '.wc-conf{position:fixed;pointer-events:none;z-index:9998}' +
    '.wc-stamp{position:absolute;top:18px;right:14px;z-index:5;display:flex;align-items:center;gap:9px;padding:7px 16px 7px 11px;border:3px solid var(--mark);border-radius:10px;background:transparent;color:var(--mark);opacity:.8;pointer-events:none;transform:rotate(-4deg);animation:wcStamp .5s cubic-bezier(.3,0,.6,1) both}' +
    '.wc-stamp.still{animation:none}' +
    '.wc-stamp svg{flex:none;transform-origin:30% 90%}' +
    '.wc-stamp:not(.still) svg{animation:wcThumb .7s ease-out .5s both}' +
    '@keyframes wcThumb{0%{transform:none}40%{transform:translateY(-5px) rotate(-16deg) scale(1.2)}100%{transform:none}}' +
    '.wc-stamp span{font:800 18px/1.05 Poppins,Montserrat,sans-serif;letter-spacing:.2px;white-space:nowrap}' +
    '@keyframes wcStamp{0%{opacity:0;transform:scale(2.4) rotate(-14deg)}72%{opacity:.8;transform:scale(1) rotate(-4deg)}86%{transform:scale(1.03) rotate(-4deg)}100%{transform:scale(1) rotate(-4deg)}}';
  var ctx = null;
  function style() {
    if (document.getElementById('welp-celebrate-style')) return;
    var st = document.createElement('style');
    st.id = 'welp-celebrate-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function sound() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime + 0.35;
      var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      lp.type = 'lowpass';
      lp.frequency.value = 400;
      g.gain.setValueAtTime(1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.32);
      var len = Math.floor(ctx.sampleRate * 0.22), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      var n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = buf;
      f.type = 'bandpass';
      f.frequency.value = 2200;
      f.Q.value = 0.7;
      ng.gain.value = 0.22;
      n.connect(f);
      f.connect(ng);
      ng.connect(ctx.destination);
      n.start(t + 0.015);
    } catch (e) {}
  }
  function confetti(box) {
    var cv = document.createElement('canvas'), W = cv.width = Math.round(box.w), H = cv.height = Math.round(box.h);
    cv.className = 'wc-conf';
    cv.style.left = box.x + 'px';
    cv.style.top = box.y + 'px';
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    document.body.appendChild(cv);
    var c = cv.getContext('2d'), colors = ['#e5484d', '#e0a800', '#2f9e5b', '#3b82f6', '#a855f7', '#ec4899'], parts = [], t0 = Date.now();
    for (var i = 0; i < 160; i++) {
      parts.push({ x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, s: 6 + Math.random() * 6, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.3, c: colors[i % colors.length] });
    }
    (function frame() {
      c.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.vy += 0.05;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.a);
        c.fillStyle = p.c;
        c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        c.restore();
      });
      if (Date.now() - t0 < 4200) requestAnimationFrame(frame); else cv.remove();
    })();
  }
  window.WELP_CELEBRATE = function (el, text, quiet, holder) {
    holder = holder || el;
    style();
    var area = (el.closest && el.closest('.stage')) || el;
    var r = area.getBoundingClientRect();
    var x = Math.max(r.left, 0), y = Math.max(r.top, 0);
    var box = { x: x, y: y, w: Math.max(0, Math.min(r.right, window.innerWidth) - x), h: Math.max(0, Math.min(r.bottom, window.innerHeight) - y) };
    if (!box.w || !box.h) return;
    var old = holder.querySelector('.wc-stamp');
    if (old) old.remove();
    if (window.getComputedStyle(holder).position === 'static') holder.style.position = 'relative';
    var st = document.createElement('div');
    st.className = 'wc-stamp' + (quiet ? ' still' : '');
    st.innerHTML = ICON;
    var t = document.createElement('span');
    t.textContent = text || 'Well done!';
    st.appendChild(t);
    holder.classList.add('wc-holder');
    holder.appendChild(st);
    if (quiet) return;
    sound();
    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) confetti(box);
  };
})();
