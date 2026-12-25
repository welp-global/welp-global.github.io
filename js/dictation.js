(function () {
  const ICONS = {
    play: '<path class="f" d="M8 5l12 7-12 7z"/>', pause: '<path class="f" d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
    prev: '<path d="M6 5v14"/><path class="f" d="M19 5v14l-10-7z"/>', next: '<path d="M18 5v14"/><path class="f" d="M5 5v14l10-7z"/>',
    back: '<path d="M5.5 8A8 8 0 1 1 4 13M5 3v5h5"/><text x="12" y="16">10</text>',
    fwd: '<path d="M18.500 8A8 8 0 1 0 20 13M19 3v5h-5"/><text x="12" y="16">30</text>',
    shuffle: '<path d="M3 7h4l9 10h5M3 17h4l9-10h5M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    repeat: '<path d="M4 12v-1a4 4 0 0 1 4-4h12M17 4l3 3-3 3M20 12v1a4 4 0 0 1-4 4H4M7 14l-3 3 3 3"/>'
  };
  const cfg = { pos: null };
  try {
    const v = JSON.parse(localStorage.getItem('welp-dict'));
    if (v && Array.isArray(v.pos)) cfg.pos = v.pos;
    if (v) { cfg.shuffle = v.shuffle === true; cfg.repeat = v.repeat === true; if (typeof v.open === 'string') cfg.open = v.open; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem('welp-dict', JSON.stringify(cfg)); } catch (e) {} };
  let root = null, lang = 'en', audio = null, frame = 0;

  const side = document.createElement('div'); side.className = 'dz-side';
  let level = '';
  const FOLDERS = [['dictWords', 'Words'], ['dictNumbers', 'Numbers'], ['dictPhrases', 'Phrases'], ['dictDialogues', 'Dialogues'], ['dictTexts', 'Mini-Texts'], ['dictRiddles', 'Riddles'], ['dictSpelling', 'Spelling Traps'], ['dictIrregular', 'Irregular Verbs'], ['dictPhrasal', 'Phrasal Verbs'], ['dictIdioms', 'Idioms and Slang']];
  const s = (k, en) => ((window.WELP_STRINGS && window.WELP_STRINGS.home) || {})[k] || en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = (n, off) => `<svg viewBox="0 0 24 24" class="dz-i">${ICONS[n]}${off ? '<path d="M4 3l16 18"/>' : ''}</svg>`;
  const clock = t => { const n = Math.floor(t) || 0, p = v => String(v).padStart(2, '0'); return `${Math.floor(n / 3600)}:${p(Math.floor(n / 60) % 60)}:${p(n % 60)}`; };
  const fit = () => {
    const edit = root && root.querySelector('.dz-edit'), stage = root && root.closest('.stage');
    if (edit && stage) edit.style.minHeight = Math.round(Math.min(stage.clientHeight, window.innerHeight) / 2) + 'px';
  };
  window.addEventListener('resize', fit);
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
    if (audio) { audio.pause(); audio.onended = audio.onplay = audio.onpause = audio.onloadedmetadata = audio.ontimeupdate = null; audio = null; }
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
    const dock = side.parentElement, top = dock ? dock.scrollTop : 0;
    side.textContent = '';
    const bar = el('div', 'dz-levels');
    ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach(l => {
      const b = btn('dz-level', l, () => { level = level === l ? '' : l; list(current); });
      b.setAttribute('aria-pressed', String(level === l)); bar.appendChild(b);
    });
    side.appendChild(bar);
    const open = cfg.open === undefined ? current.folder : cfg.open;
    FOLDERS.forEach(([key, name], n) => {
      const head = btn('dz-lesson', '', () => { cfg.open = open === key ? '' : key; save(); list(current); });
      head.textContent = `${n + 1}. ${s(key, name)}`;
      head.setAttribute('aria-expanded', String(open === key));
      side.appendChild(head);
      if (open !== key) return;
      window.WELP_DICT.filter(x => x.folder === key).forEach((x, k) => {
        if (level && x.level && x.level !== level) return;
        const b = btn('dz-item', '', () => player(x, 0));
        b.appendChild(el('span', '', `${n + 1}.${k + 1} ${x.title}`));
        if (x.level) b.appendChild(el('span', 'dz-lv', x.level));
        if (x === current) b.setAttribute('aria-current', 'true');
        side.appendChild(b);
      });
    });
    if (dock) dock.scrollTop = top;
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

    const win = el('div', 'dz-win'), box = el('div', 'dz-box'), edit = el('div', 'dz-edit');
    const input = el('textarea'); input.rows = 3; input.placeholder = s('dictPh', 'Type what you hear…');
    input.setAttribute('autocomplete', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('autocapitalize', 'off'); input.setAttribute('enterkeyhint', 'done'); input.spellcheck = false;
    const view = el('div', 'dz-view'); view.setAttribute('aria-live', 'polite');
    const note = el('div', 'dz-tr');
    edit.append(input, view); box.append(edit, note); win.appendChild(box);

    let solved = false;
    const clear = () => { view.textContent = ''; note.textContent = ''; solved = false; win.classList.remove('dz-checked', 'dz-right'); };
    const check = () => {
      clear();
      const target = words(text), typed = words(input.value);
      let n = 0;
      while (n < target.length && typed[n] !== undefined && norm(typed[n]) === norm(target[n])) n++;
      win.classList.add('dz-checked');
      if (n === target.length && typed.length === target.length) {
        solved = true; win.classList.add('dz-right');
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

    const a = audio = new Audio();
    a.preload = 'metadata';
    a.src = src;

    const count = lesson.parts.length, last = index === count - 1;
    const following = () => {
      if (!cfg.shuffle || count < 2) return index + 1;
      const n = Math.floor(Math.random() * (count - 1));
      return n < index ? n : n + 1;
    };
    const jump = (to, n) => { player(to, n); root.querySelector('.dz-play').click(); };

    const bar = el('div', 'dz-bar'), line = el('div', 'dz-line'), seek = el('input', 'dz-seek');
    const now = el('span', '', clock(0)), total = el('span', '', clock(0));
    seek.type = 'range'; seek.min = 0; seek.max = 1; seek.step = 'any'; seek.value = 0;
    line.append(now, seek, total);

    const draw = () => {
      const t = a.currentTime, len = a.duration || 0;
      now.textContent = clock(a.ended ? Math.ceil(len) : t);
      seek.value = len ? t / len : 0;
      seek.style.setProperty('--p', 100 * seek.value + '%');
    };
    const tick = () => { if (audio !== a || a.paused) return; draw(); frame = requestAnimationFrame(tick); };
    const play = () => { a.play().catch(() => {}); };
    const skip = sec => { if (a.duration) { a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + sec)); draw(); } };
    const playBtn = btn('dz-play', icon('play'), () => { if (a.paused) play(); else a.pause(); });
    a.onloadedmetadata = () => { total.textContent = clock(Math.ceil(a.duration)); };
    a.onplay = () => { playBtn.innerHTML = icon('pause'); cancelAnimationFrame(frame); tick(); };
    a.onpause = () => { playBtn.innerHTML = icon('play'); draw(); };
    a.ontimeupdate = draw;
    a.onended = () => { if (cfg.repeat) play(); };
    seek.addEventListener('input', () => { if (a.duration) { a.currentTime = seek.value * a.duration; draw(); } });

    const toggle = (key, name) => {
      const b = btn('dz-btn', '', () => { cfg[key] = !cfg[key]; save(); paint(); });
      const paint = () => {
        b.innerHTML = icon(name, !cfg[key]);
        b.setAttribute('aria-pressed', String(!!cfg[key]));
        if (key === 'shuffle') next.disabled = count < 2 || (!cfg.shuffle && last);
      };
      return { b, paint };
    };
    const prev = btn('dz-btn', icon('prev'), () => jump(lesson, index - 1));
    const next = btn('dz-btn', icon('next'), () => jump(lesson, following()));
    prev.disabled = index === 0;
    const shuffle = toggle('shuffle', 'shuffle'), repeat = toggle('repeat', 'repeat');
    shuffle.paint(); repeat.paint();

    const btns = el('div', 'dz-btns');
    btns.append(shuffle.b, prev, btn('dz-btn', icon('back'), () => skip(-10)), playBtn, btn('dz-btn', icon('fwd'), () => skip(30)), next, repeat.b);
    const row = el('div', 'dz-row'); row.append(el('div', 'dz-count', `${index + 1} / ${count}${lesson.level ? ' · ' + lesson.level : ''}`), btns);
    bar.append(line, row);
    bar.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    box.appendChild(bar);

    input.addEventListener('input', clear);
    input.addEventListener('pointerdown', () => { if (!solved) clear(); });
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (!solved) { check(); return; }
      if (!next.disabled) { jump(lesson, following()); return; }
      const all = window.WELP_DICT;
      jump(all[(all.indexOf(lesson) + 1) % all.length], 0);
    });
    root.appendChild(win);
    fit();
    if (typing) input.focus();
  }

  window.welpDictation = { open, stop, side };
})();
