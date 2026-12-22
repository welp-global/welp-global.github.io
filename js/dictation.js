(function () {
  const SPEEDS = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 1.1, 1.2];
  const ICONS = {
    play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    prev: '<path d="M19 5l-10 7 10 7zM5 5v14"/>', next: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
    repeat: '<path d="M4 12V9a3 3 0 0 1 3-3h13l-3-3M20 12v3a3 3 0 0 1-3 3H4l3 3"/>',
    gauge: '<path d="M4 18a9 9 0 1 1 16 0M12 14l4-4"/>',
    gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    text: '<path d="M5 6h14M5 12h14M5 18h9"/>'
  };
  const cfg = { speed: 1, repeat: 0, pause: 1 };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('welp-dict') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('welp-dict', JSON.stringify(cfg)); } catch (e) {} };
  let root = null, lang = 'en', audio = null, timer = 0, frame = 0;

  const side = document.createElement('div'); side.className = 'dz-side';
  let level = '';
  const s = (k, en) => ((window.WELP_STRINGS && window.WELP_STRINGS.home) || {})[k] || en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = n => `<svg viewBox="0 0 24 24" class="dz-i">${ICONS[n]}</svg>`;
  const btn = (cls, html, fn) => { const b = el('button', cls); b.type = 'button'; b.innerHTML = html; b.addEventListener('click', fn); return b; };
  const tr = (id, i) => (lang !== 'en' && window.WELP_DICT_TR && window.WELP_DICT_TR[id] && window.WELP_DICT_TR[id][i]) || '';
  const norm = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
  const words = t => t.trim().split(/\s+/).filter(w => norm(w));

  function stop() {
    clearTimeout(timer); cancelAnimationFrame(frame);
    if (audio) { audio.pause(); audio.onended = null; audio = null; }
    if (root) root.querySelectorAll('.dz-on').forEach(x => x.classList.remove('dz-on'));
  }

  function load(src, done) {
    const x = document.createElement('script'); x.src = src; x.onload = done; x.onerror = done; document.head.appendChild(x);
  }

  function open(body) {
    stop(); lang = 'en';
    try { const v = JSON.parse(localStorage.getItem('welp-lang')); if (v && /^[a-z]{2}$/.test(v.code)) lang = v.code; } catch (e) {}
    body.textContent = '';
    root = el('div', 'dz'); body.appendChild(root);
    const box = root;
    const go = () => { if (box === root && box.isConnected) resume(); };
    const texts = () => { if (lang === 'uk' && !window.WELP_DICT_TR) load('i18n/dictation/' + lang + '.js', go); else go(); };
    if (window.WELP_DICT) texts(); else load('dictation/data.js', texts);
  }

  function list(current) {
    side.textContent = '';
    const bar = el('div', 'dz-levels');
    ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach(l => {
      const b = btn('dz-level', l, () => { level = level === l ? '' : l; list(current); });
      b.setAttribute('aria-pressed', String(level === l)); bar.appendChild(b);
    });
    side.appendChild(bar);
    window.WELP_DICT.filter(x => !level || x.level === level).forEach(x => {
      const b = btn('dz-lesson', '', () => player(x, 0)); b.textContent = x.title;
      if (x === current) b.setAttribute('aria-current', 'true');
      side.appendChild(b);
    });
    for (let n = 0; n < 4; n++) { const b = btn('dz-lesson', '&nbsp;', () => {}); b.disabled = true; side.appendChild(b); }
  }

  function resume() {
    const [id, index] = Array.isArray(cfg.pos) ? cfg.pos : [];
    const lesson = window.WELP_DICT.find(x => x.id === id) || window.WELP_DICT[0];
    player(lesson, lesson.parts[index] ? index : 0);
  }

  function player(lesson, index) {
    stop(); root.textContent = '';
    cfg.pos = [lesson.id, index]; save(); list(lesson);
    const [text, src] = lesson.parts[index];
    root.appendChild(el('div', 'dz-count', `${index + 1} / ${lesson.parts.length} · ${lesson.level}`));

    const field = el('div', 'dz-field');
    const input = el('textarea'); input.rows = 3; input.placeholder = s('dictPh', 'Type what you hear…');
    input.setAttribute('autocomplete', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('autocapitalize', 'off'); input.spellcheck = false;
    field.appendChild(input);
    const result = el('div', 'dz-result'); result.setAttribute('aria-live', 'polite');

    let ring, playBtn;
    const state = on => { playBtn.classList.toggle('dz-on', on); playBtn.lastChild.innerHTML = icon(on ? 'pause' : 'play'); };
    const halt = () => { stop(); state(false); };
    const tick = a => { if (audio !== a) return; if (a.duration) ring.style.strokeDashoffset = 339 * (1 - a.currentTime / a.duration); frame = requestAnimationFrame(() => tick(a)); };
    const play = (file, left) => {
      halt();
      const a = audio = new Audio(file);
      a.defaultPlaybackRate = a.playbackRate = cfg.speed;
      a.onended = () => {
        ring.style.strokeDashoffset = 0;
        if (left > 0) timer = setTimeout(() => play(file, left - 1), cfg.pause * 1000);
        else halt();
      };
      state(true); tick(a);
      a.play().catch(() => { if (audio === a) halt(); });
    };
    const toggle = () => { if (playBtn.classList.contains('dz-on')) halt(); else play(src, cfg.repeat); };
    const jump = n => { if (n >= 0 && n < lesson.parts.length) player(lesson, n); };

    const pad = el('div', 'dz-pad');
    const speed = btn('dz-k dz-up', icon('gauge') + '<span></span>', () => {
      cfg.speed = SPEEDS[(SPEEDS.indexOf(cfg.speed) + 1) % SPEEDS.length]; save(); labels();
      if (audio) audio.playbackRate = cfg.speed;
    });
    const rep = btn('dz-k dz-down', icon('repeat') + '<span></span>', () => { cfg.repeat = (cfg.repeat + 1) % 4; save(); labels(); });
    const labels = () => { speed.lastChild.textContent = cfg.speed + 'x'; rep.lastChild.textContent = '×' + (cfg.repeat + 1); };
    playBtn = btn('dz-play', '<svg class="dz-ring" viewBox="0 0 116 116"><circle cx="58" cy="58" r="54"/><circle class="dz-prog" cx="58" cy="58" r="54"/></svg><span></span>', toggle);
    playBtn.lastChild.innerHTML = icon('play');
    ring = playBtn.querySelector('.dz-prog');
    const prev = btn('dz-k dz-left', icon('prev'), () => jump(index - 1)); prev.disabled = index === 0;
    const next = btn('dz-k dz-right', icon('next'), () => jump(index + 1)); next.disabled = index === lesson.parts.length - 1;
    pad.append(speed, prev, playBtn, next, rep);
    labels();

    const panel = el('div', 'dz-panel'); panel.hidden = true;
    let shown = '';
    const toggleSoft = (which, fill) => {
      shown = shown === which ? '' : which;
      panel.textContent = ''; panel.hidden = !shown;
      settings.setAttribute('aria-pressed', String(shown === 'set'));
      full.setAttribute('aria-pressed', String(shown === 'text'));
      if (shown) fill();
    };
    const settings = btn('dz-sk', icon('gear'), () => toggleSoft('set', () => {
      panel.appendChild(el('span', '', s('dictPause', 'Pause between repeats')));
      const row = el('div', 'dz-chips');
      [1, 2, 3].forEach(n => {
        const c = btn('dz-chip', n + ' s', () => { cfg.pause = n; save(); row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === c))); });
        c.setAttribute('aria-pressed', String(cfg.pause === n)); row.appendChild(c);
      });
      panel.appendChild(row);
    }));
    const full = btn('dz-sk', icon('text'), () => toggleSoft('text', () => {
      lesson.parts.forEach(([t, file], n) => {
        const row = btn('dz-line', icon('play') + '<span><b></b><small></small></span>', () => play(file, 0));
        row.querySelector('b').textContent = t; row.querySelector('small').textContent = tr(lesson.id, n);
        panel.appendChild(row);
      });
    }));
    const soft = el('div', 'dz-soft'); soft.append(settings, full);

    const answer = solved => {
      result.textContent = '';
      const target = words(text), typed = words(input.value);
      let n = 0;
      while (n < target.length && typed[n] !== undefined && norm(typed[n]) === norm(target[n])) n++;
      const right = n === target.length && typed.length === target.length;
      field.classList.toggle('dz-right', right);
      if (right || solved) {
        result.appendChild(el('p', 'dz-answer', text));
        const t = tr(lesson.id, index); if (t) result.appendChild(el('p', 'dz-tr', t));
        check.hidden = true; skip.hidden = true; after.hidden = false;
        return;
      }
      result.appendChild(el('b', '', s('dictWrong', 'Try again')));
      const line = el('p', 'dz-answer');
      target.forEach((w, i) => {
        if (i) line.append(' ');
        if (i < n) line.append(w);
        else if (i === n) line.appendChild(el('mark', '', w));
        else line.append(w.replace(/[\p{L}\p{N}]/gu, '*'));
      });
      result.appendChild(line);
    };

    const actions = el('div', 'dz-actions');
    const check = btn('dz-go', '', () => answer(false)); check.textContent = s('dictCheck', 'Check');
    const skip = btn('dz-alt', '', () => answer(true)); skip.textContent = s('dictSkip', 'Skip');
    const after = el('div', 'dz-actions'); after.hidden = true;
    const again = btn('dz-alt', '', () => play(src, 0)); again.textContent = s('dictRepeat', 'Repeat');
    const onward = btn('dz-go', '', () => { if (index < lesson.parts.length - 1) { jump(index + 1); return; }
      const all = window.WELP_DICT;
      player(all[(all.indexOf(lesson) + 1) % all.length], 0); });
    onward.textContent = s('dictNext', 'Next');
    after.append(again, onward);
    actions.append(check, skip, after);

    input.addEventListener('input', () => { if (!after.hidden) { after.hidden = true; check.hidden = false; skip.hidden = false; result.textContent = ''; field.classList.remove('dz-right'); } });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); if (after.hidden) answer(false); else onward.click(); }
    });
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) {
      input.addEventListener('focus', () => root.classList.add('dz-typing'));
      input.addEventListener('blur', () => root.classList.remove('dz-typing'));
    }
    pad.addEventListener('pointerdown', e => e.preventDefault());
    root.classList.remove('dz-typing');
    root.append(field, pad, soft, panel, actions, result);
  }

  window.welpDictation = { open, stop, side };
})();
