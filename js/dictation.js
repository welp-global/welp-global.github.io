(function () {
  const ICONS = {
    play: '<path class="f" d="M8 5l12 7-12 7z"/>', pause: '<path class="f" d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
    prev: '<path d="M6 5v14"/><path class="f" d="M19 5v14l-10-7z"/>', next: '<path d="M18 5v14"/><path class="f" d="M5 5v14l10-7z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    eraser: '<path d="m7 21-4.3-4.3a2 2 0 0 1 0-2.8l9.9-9.9a2 2 0 0 1 2.8 0l5.3 5.3a2 2 0 0 1 0 2.8L13 20M22 21H7M5 11l9 9"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    hint: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.500-2.2 1.500-3.500A6 6 0 0 0 6 8c0 1 .2 2.2 1.500 3.500.7.7 1.3 1.500 1.500 2.500M9 18h6M10 22h4"/>',
    repeat: '<path d="M4.2 9.5A8.3 8.3 0 0 1 18.5 6.2M19.8 14.5A8.3 8.3 0 0 1 5.5 17.8M19 2.5v4h-4M5 21.5v-4h4"/>'
  };
  const cfg = { pos: null };
  try {
    const v = JSON.parse(localStorage.getItem('welp-dict'));
    if (v && Array.isArray(v.pos)) cfg.pos = v.pos;
    if (v) { cfg.more = v.more; cfg.flip = v.flip === true; if (Array.isArray(v.rows)) cfg.rows = v.rows; cfg.repeat = Math.min(3, Number(v.repeat) || 0); cfg.gap = Math.min(15, Math.max(1, Number(v.gap) || 1)); if (typeof v.open === 'string') cfg.open = v.open; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem('welp-dict', JSON.stringify(cfg)); } catch (e) {} };
  let root = null, lang = 'en';
  const slots = [];
  const DRAG = 'text/welp-dict';
  const GRIP = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="5" r="1.7"/><circle cx="15" cy="5" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="19" r="1.7"/><circle cx="15" cy="19" r="1.7"/></svg>';

  const side = document.createElement('div'); side.className = 'dz-side';
  let level = '';
  const FOLDERS = [['dictWords', 'Words'], ['dictNumbers', 'Numbers'], ['dictPhrases', 'Phrases'], ['dictDialogues', 'Dialogues'], ['dictTexts', 'Mini-Texts'], ['dictRiddles', 'Riddles'], ['dictSpelling', 'Spelling Traps'], ['dictIrregular', 'Irregular Verbs'], ['dictPhrasal', 'Phrasal Verbs'], ['dictIdioms', 'Idioms and Slang']];
  const s = (k, en) => ((window.WELP_STRINGS && window.WELP_STRINGS.home) || {})[k] || en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = (n, off) => `<svg viewBox="0 0 24 24" class="dz-i">${ICONS[n]}${off ? '<path d="M4 3l16 18"/>' : ''}</svg>`;
  const clock = t => { const n = Math.floor(t) || 0, p = v => String(v).padStart(2, '0'); return `${Math.floor(n / 3600)}:${p(Math.floor(n / 60) % 60)}:${p(n % 60)}`; };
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

  function drop(n) {
    const p = slots[n];
    if (!p) return;
    cancelAnimationFrame(p.frame);
    if (p.halt) p.halt();
    p.a.pause(); p.a.onended = p.a.onplay = p.a.onpause = p.a.onloadedmetadata = p.a.ontimeupdate = null;
    slots[n] = null;
  }

  const stop = () => slots.forEach((p, n) => drop(n));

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
      if (key !== 'dictWords') {
        head.draggable = true;
        head.addEventListener('dragstart', e => e.dataTransfer.setData(DRAG, 'dir-' + key));
      }
      side.appendChild(head);
      if (open !== key) return;
      window.WELP_DICT.filter(x => x.folder === key).forEach((x, k) => {
        if (level && x.level && x.level !== level) return;
        const b = btn('dz-item', '', () => swap(root.firstChild, 0, x, 0));
        b.draggable = true;
        b.addEventListener('dragstart', e => e.dataTransfer.setData(DRAG, x.id));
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
    const lesson = find(id) || blank();
    player(lesson, lesson.parts[index] ? index : 0);
  }

  function player(lesson, index) {
    const typing = document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA';
    stop(); root.textContent = '';
    const top = pane(lesson, index, 0);
    top.dataset.row = 'main';
    root.append(top, zone());
    arrange();
    if (typing) root.querySelector('textarea').focus();
  }

  const blank = () => ({ id: '', empty: true, folder: '', parts: [['', '']] });

  const find = id => {
    if (!id) return blank();
    const dir = FOLDERS.find(x => 'dir-' + x[0] === id);
    if (!dir) return window.WELP_DICT.find(x => x.id === id);
    return { id, title: s(dir[0], dir[1]), folder: dir[0], whole: true, parts: [['and', 'audio/words/and.mp3']] };
  };

  const more = () => cfg.more || (cfg.more = {});

  const keyOf = slot => (slot === 2 ? 'r' : more().big ? 'big' : 'l');

  const saved = key => {
    const [id, index] = Array.isArray(more()[key]) ? more()[key] : ['', 0];
    const lesson = find(id);
    return lesson && lesson.parts[index] ? [lesson, index] : [blank(), 0];
  };

  function swap(win, slot, lesson, index) {
    const typing = win.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA';
    drop(slot);
    const fresh = pane(lesson, index, slot);
    Object.assign(fresh.dataset, win.dataset);
    fresh.style.order = win.style.order;
    win.replaceWith(fresh);
    if (typing) fresh.querySelector('textarea').focus();
    return fresh;
  }

  function droppable(box, done) {
    box.addEventListener('dragover', e => {
      if (!e.dataTransfer.types.includes(DRAG)) return;
      e.preventDefault();
    });
    box.addEventListener('drop', e => {
      const to = find(e.dataTransfer.getData(DRAG));
      if (!to) return;
      e.preventDefault();
      done(to);
    });
  }

  const tag = (node, key, value) => { node.dataset[key] = value; return node; };

  const rows = () => {
    const list = (cfg.rows || []).filter(x => x === 'main' || x === 'pair' || x === 'big');
    ['main', 'pair', 'big'].forEach(x => { if (!list.includes(x)) list.push(x); });
    return list;
  };

  function arrange() {
    const order = rows();
    root.querySelectorAll('[data-row]').forEach(n => { n.style.order = order.indexOf(n.dataset.row); });
    root.querySelectorAll('[data-half]').forEach(n => { n.style.order = (n.dataset.half === 'r') !== !!cfg.flip ? 1 : 0; });
  }

  function carry(e, item) {
    if (e.button > 0) return;
    e.preventDefault();
    const start = item.getBoundingClientRect(), gx = e.clientX - start.left, gy = e.clientY - start.top;
    const unit = item.dataset.half ? item.parentElement : item;
    const put = (x, y) => {
      item.style.transform = '';
      const r = item.getBoundingClientRect();
      item.style.transform = `translate(${x - gx - r.left}px, ${y - gy - r.top}px)`;
    };
    let dx = 0, dy = 0, lx = e.clientX, ly = e.clientY;
    const glide = change => {
      const nodes = [...root.querySelectorAll('[data-row], [data-half]')].filter(n => !n.contains(item) && !(n.dataset.half && !n.parentElement.contains(item)));
      const old = nodes.map(n => n.getBoundingClientRect());
      change(); arrange();
      nodes.forEach((n, i) => {
        n.getAnimations().forEach(x => x.cancel());
        const r = n.getBoundingClientRect(), mx = old[i].left - r.left, my = old[i].top - r.top;
        if (mx || my) n.animate([{ transform: `translate(${mx}px, ${my}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      });
    };
    const heading = (last, now, dir) => (now > last ? 1 : now < last ? -1 : dir);
    const follow = ev => {
      const x = ev.clientX, y = ev.clientY;
      dx = heading(lx, x, dx); dy = heading(ly, y, dy); lx = x; ly = y;
      put(x, y);
      const me = item.getBoundingClientRect();
      const other = item.dataset.half && [...unit.children].find(n => n !== item);
      if (other) {
        const q = other.getBoundingClientRect(), level = Math.abs(me.top - q.top) < q.height / 2;
        const right = item.style.order === '0';
        if (level && (right ? dx > 0 && me.right > q.left + q.width / 4 : dx < 0 && me.left < q.right - q.width / 4)) {
          glide(() => { cfg.flip = !cfg.flip; }); put(x, y);
          return;
        }
      }
      const order = rows(), from = order.indexOf(unit.dataset.row);
      const to = from + dy;
      const row = n => root.querySelector(`[data-row="${order[n]}"]`);
      const next = dy && (row(to) || row(to + dy));
      if (!next) return;
      const q = next.getBoundingClientRect(), part = Math.min(q.height, me.height) / 4;
      if (dy > 0 ? me.bottom < q.top + part : me.top > q.bottom - part) return;
      glide(() => {
        order.splice(order.indexOf(next.dataset.row), 0, order.splice(from, 1)[0]);
        cfg.rows = order;
      });
      put(x, y);
    };
    const end = () => {
      item.classList.remove('dz-moving'); item.style.transform = '';
      document.body.classList.remove('dnd');
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      save();
    };
    item.classList.add('dz-moving');
    document.body.classList.add('dnd');
    window.addEventListener('pointermove', follow);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  function adder(key, cls) {
    const fill = value => {
      more()[key] = value; save();
      if (key !== 'big' && b.parentElement.querySelector('.dz-win')) {
        b.replaceWith(tag(pane(...saved(key), key === 'r' ? 2 : 1), 'half', key));
      } else b.closest('.dz-zone').replaceWith(zone());
      arrange();
    };
    const b = btn('dz-add' + cls, '', () => fill(true));
    tag(b, key === 'big' ? 'row' : 'half', key);
    droppable(b, to => fill([to.id, 0]));
    return b;
  }

  function zone() {
    const box = el('div', 'dz-zone'), m = more();
    if (m.big) box.append(tag(pane(...saved('big'), 1), 'row', 'big'));
    else {
      const row = tag(el('div', 'dz-pair'), 'row', 'pair');
      row.append(m.l ? tag(pane(...saved('l'), 1), 'half', 'l') : adder('l', ''), m.r ? tag(pane(...saved('r'), 2), 'half', 'r') : adder('r', ''));
      box.append(row);
      if (!m.l && !m.r) box.append(adder('big', ' dz-add-big'));
    }
    return box;
  }

  function close(slot, win) {
    drop(slot);
    const m = more(), key = keyOf(slot);
    m[key] = false; save();
    if (m.l || m.r) win.replaceWith(adder(key, ''));
    else win.closest('.dz-zone').replaceWith(zone());
    arrange();
  }

  function pane(lesson, index, slot) {
    if (slot) more()[keyOf(slot)] = [lesson.id, index]; else cfg.pos = [lesson.id, index];
    save();
    if (!slot) list(lesson);
    const [text, src] = lesson.parts[index];

    const win = el('div', 'dz-win'), box = el('div', 'dz-box'), edit = el('div', 'dz-edit');
    const input = el('textarea'); input.rows = 3; input.placeholder = lesson.empty ? s('builderDrop', 'Drag here') : s('dictPh', 'Type what you hear…');
    input.readOnly = !!lesson.empty;
    input.setAttribute('autocomplete', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('autocapitalize', 'off'); input.setAttribute('enterkeyhint', 'done'); input.spellcheck = false;
    const view = el('div', 'dz-view'); view.setAttribute('aria-live', 'polite');
    const note = el('div', 'dz-tr');
    const folder = FOLDERS.findIndex(x => x[0] === lesson.folder);
    const place = window.WELP_DICT.filter(x => x.folder === lesson.folder).indexOf(lesson);
    const head = el('div', 'dz-head');
    const grip = el('span', 'dz-grip');
    grip.innerHTML = GRIP;
    grip.addEventListener('pointerdown', e => carry(e, win));
    head.append(grip, el('span', 'dz-name', lesson.empty ? '' : lesson.whole ? `${folder + 1}. ${lesson.title}` : `${folder + 1}.${place + 1} ${lesson.title}`));
    if (slot) head.append(btn('dz-x', icon('close'), () => close(slot, win)));
    edit.append(input, view); box.append(head, edit, note); win.appendChild(box);

    let solved = false;
    const clear = () => { view.textContent = ''; note.textContent = ''; solved = false; win.classList.remove('dz-checked'); };
    const check = () => {
      clear();
      const target = words(text), typed = words(input.value);
      let n = 0;
      while (n < target.length && typed[n] !== undefined && norm(typed[n]) === norm(target[n])) n++;
      win.classList.add('dz-checked');
      if (n === target.length && typed.length === target.length) {
        solved = true;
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

    const a = new Audio(), me = slots[slot] = { a, frame: 0 };
    a.preload = 'metadata';
    if (src) a.src = src;

    const count = lesson.parts.length, last = index === count - 1;
    const jump = (to, n) => swap(win, slot, to, n).querySelector('.dz-play').click();
    win.addEventListener('click', e => { if (!e.target.closest('.dz-x')) input.focus({ preventScroll: true }); });
    droppable(win, to => swap(win, slot, to, 0));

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
    const tick = () => { if (slots[slot] !== me || a.paused) return; draw(); me.frame = requestAnimationFrame(tick); };
    const play = () => { a.play().catch(() => {}); };
    let done = 0, wait = 0;
    const halt = () => {
      if (!wait) return;
      clearTimeout(wait); wait = 0;
      playBtn.innerHTML = icon('play');
    };
    me.halt = halt;
    const playBtn = btn('dz-play', icon('play'), () => {
      if (wait) { halt(); done = 0; return; }
      if (a.paused) play(); else a.pause();
    });
    a.onloadedmetadata = () => { total.textContent = clock(Math.ceil(a.duration)); };
    a.onplay = () => { halt(); slots.forEach(p => { if (p && p !== me) { if (p.halt) p.halt(); p.a.pause(); } }); playBtn.innerHTML = icon('pause'); cancelAnimationFrame(me.frame); tick(); };
    a.onpause = () => { playBtn.innerHTML = icon('play'); draw(); };
    a.ontimeupdate = draw;
    a.onended = () => {
      if (done >= (cfg.repeat || 0)) { done = 0; return; }
      done++;
      playBtn.innerHTML = icon('pause');
      wait = setTimeout(() => { wait = 0; play(); }, (cfg.gap || 1) * 1000);
    };
    seek.addEventListener('input', () => { halt(); if (a.duration) { a.currentTime = seek.value * a.duration; draw(); } });

    const prev = btn('dz-btn', icon('prev'), () => jump(lesson, index - 1));
    const next = btn('dz-btn', icon('next'), () => jump(lesson, index + 1));
    prev.disabled = index === 0;
    next.disabled = last;
    const repeat = btn('dz-btn', '', () => { cfg.repeat = ((cfg.repeat || 0) + 1) % 4; save(); slots.forEach(p => { if (p) p.paint(); }); });
    me.paint = () => {
      repeat.innerHTML = icon('repeat', !cfg.repeat);
      if (cfg.repeat > 1) repeat.firstChild.insertAdjacentHTML('beforeend', `<text x="12" y="15.3">${cfg.repeat - 1}</text>`);
      if (cfg.repeat) repeat.appendChild(el('span', 'dz-gap', String(cfg.gap || 1)));
      else halt();
      repeat.setAttribute('aria-pressed', String(!!cfg.repeat));
    };
    me.paint();
    repeat.classList.add('dz-repeat');
    repeat.addEventListener('wheel', e => {
      if (!cfg.repeat || !e.deltaY) return;
      e.preventDefault();
      cfg.gap = Math.min(15, Math.max(1, (cfg.gap || 1) + (e.deltaY < 0 ? 1 : -1)));
      save(); slots.forEach(p => { if (p) p.paint(); });
    }, { passive: false });

    const hint = () => {
      const target = words(text), typed = words(input.value);
      let n = 0;
      while (n < target.length && typed[n] !== undefined && norm(typed[n]) === norm(target[n])) n++;
      clear();
      input.value = target.slice(0, n + 1).join(' ') + (n + 1 < target.length ? ' ' : '');
      input.focus();
    };
    const reset = () => { clear(); input.value = ''; done = 0; halt(); a.pause(); a.currentTime = 0; draw(); input.focus(); };
    const lead = el('div', 'dz-lead'), keys = el('div', 'dz-btns'), tail = el('div', 'dz-btns');
    keys.append(btn('dz-btn', icon('eraser'), reset), prev);
    lead.append(el('div', 'dz-count', lesson.empty ? '0 / 0' : `${index + 1} / ${count}${lesson.level ? ' · ' + lesson.level : ''}`), keys);
    tail.append(next, repeat, btn('dz-btn', icon('hint'), hint), btn('dz-btn', icon('check'), check));
    const row = el('div', 'dz-row'); row.append(lead, playBtn, tail);
    bar.append(line, row);
    if (lesson.empty) bar.querySelectorAll('button, input').forEach(n => { n.disabled = true; });
    bar.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    box.appendChild(bar);

    input.addEventListener('input', clear);
    input.addEventListener('pointerdown', () => { if (!solved) clear(); });
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || lesson.empty) return;
      e.preventDefault();
      if (!solved) { check(); return; }
      if (!next.disabled) { jump(lesson, index + 1); return; }
      const all = window.WELP_DICT;
      jump(all[(all.indexOf(lesson) + 1) % all.length], 0);
    });
    return win;
  }

  window.welpDictation = { open, stop, side };
})();
