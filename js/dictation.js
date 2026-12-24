(function () {
  const ICONS = {
    play: '<path d="M8 5l12 7-12 7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
    prev: '<path d="M5 5h3v14H5zM14 5v14l-6-7zM20 5v14l-6-7z"/>', next: '<path d="M16 5h3v14h-3zM4 5l6 7-6 7zM10 5l6 7-6 7z"/>'
  };
  const cfg = { pos: null };
  try {
    const v = JSON.parse(localStorage.getItem('welp-dict'));
    if (v && Array.isArray(v.pos)) cfg.pos = v.pos;
  } catch (e) {}
  const save = () => { try { localStorage.setItem('welp-dict', JSON.stringify(cfg)); } catch (e) {} };
  let root = null, lang = 'en', audio = null, frame = 0;

  const side = document.createElement('div'); side.className = 'dz-side';
  let level = '';
  const s = (k, en) => ((window.WELP_STRINGS && window.WELP_STRINGS.home) || {})[k] || en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = n => `<svg viewBox="0 0 24 24" class="dz-i">${ICONS[n]}</svg>`;
  const btn = (cls, html, fn) => { const b = el('button', cls); b.type = 'button'; b.innerHTML = html; b.addEventListener('click', fn); return b; };
  const tr = (id, i) => (lang !== 'en' && window.WELP_DICT_TR && window.WELP_DICT_TR[id] && window.WELP_DICT_TR[id][i]) || '';
  const norm = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
  const words = t => t.trim().split(/\s+/).filter(w => norm(w));

  function matched(typed, target) {
    const keys = w => [...w].map((c, i) => [norm(c), i]).filter(x => x[0]);
    const a = keys(typed), b = keys(target);
    const m = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i][j] = a[i][0] === b[j][0] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
    const hit = new Set();
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      if (a[i][0] === b[j][0]) { hit.add(b[j][1]); i++; j++; }
      else if (m[i + 1][j] >= m[i][j + 1]) i++; else j++;
    }
    return hit;
  }

  function stop() {
    cancelAnimationFrame(frame);
    if (audio) { audio.pause(); audio.onended = null; audio = null; }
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
    const [id, index] = cfg.pos || [];
    const lesson = window.WELP_DICT.find(x => x.id === id) || window.WELP_DICT[0];
    player(lesson, lesson.parts[index] ? index : 0);
  }

  function player(lesson, index) {
    const typing = document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA';
    stop(); root.textContent = '';
    cfg.pos = [lesson.id, index]; save();
    list(lesson);
    const [text, src] = lesson.parts[index];
    root.appendChild(el('div', 'dz-count', `${index + 1} / ${lesson.parts.length} · ${lesson.level}`));

    const field = el('div', 'dz-field'), box = el('div', 'dz-box'), edit = el('div', 'dz-edit');
    const input = el('textarea'); input.rows = 3; input.placeholder = s('dictPh', 'Type what you hear…');
    input.setAttribute('autocomplete', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('autocapitalize', 'off'); input.setAttribute('enterkeyhint', 'done'); input.spellcheck = false;
    const view = el('div', 'dz-view'); view.setAttribute('aria-live', 'polite');
    const note = el('div', 'dz-tr');
    edit.append(input, view); box.append(edit, note); field.appendChild(box);

    let solved = false;
    const clear = () => { view.textContent = ''; note.textContent = ''; solved = false; field.classList.remove('dz-checked', 'dz-right'); };
    const check = () => {
      clear();
      const target = words(text), typed = words(input.value);
      let n = 0;
      while (n < target.length && typed[n] !== undefined && norm(typed[n]) === norm(target[n])) n++;
      field.classList.add('dz-checked');
      if (n === target.length && typed.length === target.length) {
        solved = true; field.classList.add('dz-right');
        view.append(text + ' ');
        view.insertAdjacentHTML('beforeend', '<svg class="ico dz-thumb"><use href="#i-thumb"/></svg>');
        note.textContent = tr(lesson.id, index);
        return;
      }
      target.forEach((w, i) => {
        if (i) view.append(' ');
        if (i < n) view.append(w);
        else if (i === n) {
          const hit = matched(typed[i] || '', w), mark = el('mark');
          [...w].forEach((c, k) => mark.append(typed[i] && norm(c) && !hit.has(k) ? el('u', '', c) : c));
          view.appendChild(mark);
        } else view.append(w.replace(/[\p{L}\p{N}]/gu, '*'));
      });
    };

    let playBtn, fill;
    const state = on => { playBtn.innerHTML = icon(on ? 'pause' : 'play'); };
    const halt = () => { stop(); state(false); };
    const tick = a => { if (audio !== a) return; if (a.duration) fill.style.width = 100 * a.currentTime / a.duration + '%'; frame = requestAnimationFrame(() => tick(a)); };
    const play = () => {
      halt();
      const a = audio = new Audio(src);
      a.onended = () => { fill.style.width = '100%'; halt(); };
      state(true); tick(a);
      a.play().catch(() => { if (audio === a) halt(); });
    };
    const jump = (to, n) => { player(to, n); root.querySelector('.dz-play').click(); };

    const bar = el('div', 'dz-bar');
    const seek = el('div', 'dz-seek'); fill = el('span'); seek.appendChild(fill);
    const prev = btn('dz-step', icon('prev'), () => jump(lesson, index - 1));
    playBtn = btn('dz-play', icon('play'), () => { if (audio) halt(); else play(); });
    const next = btn('dz-step', icon('next'), () => jump(lesson, index + 1));
    prev.disabled = index === 0;
    next.disabled = index === lesson.parts.length - 1;
    const row = el('div', 'dz-row'); row.append(prev, playBtn, next);
    bar.append(seek, row);
    bar.addEventListener('pointerdown', e => e.preventDefault());

    input.addEventListener('input', clear);
    input.addEventListener('pointerdown', () => { if (!solved) clear(); });
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (!solved) { check(); return; }
      if (index < lesson.parts.length - 1) { jump(lesson, index + 1); return; }
      const all = window.WELP_DICT;
      jump(all[(all.indexOf(lesson) + 1) % all.length], 0);
    });
    root.append(field, bar);
    if (typing) input.focus();
  }

  window.welpDictation = { open, stop, side };
})();
