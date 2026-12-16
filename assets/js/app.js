/* =========================================================
   BIBLIA TAKATIFU — Programu kuu
   © SKY TANZANIA TECHNOLOGY • 0612710364
   ========================================================= */
(function () {
  'use strict';
  const { BOOKS, BY_ID, GROUPS, parseRef, TOTAL_CHAPTERS } = window.BIBLE;
  const { Registry, Offline, Local, P, net, LS, SOURCES, fold } = window.BibleData;
  const { TOPICS, DAILY, BLESSINGS } = window.CONTENT;

  const NATIVE = window.AndroidBridge || null; // App ya Android (APK/AAB)
  const APP = { name: 'Biblia Takatifu', version: '1.0.0', brand: 'SKY TANZANIA TECHNOLOGY', web: 'https://skytanzania.github.io/BIBLIA/', phone: '0612710364', wa: '255612710364' };

  /* ------------------------ STATE ------------------------ */
  const S = {
    settings: Object.assign({ theme: 'usiku', fontSize: 19, lineHeight: 1.75, font: 'serif', red: true, nums: true, rate: 0.95, version: null }, LS.get('settings', {})),
    last: LS.get('last', { book: 'JHN', ch: 1 }),
    bookmarks: LS.get('bookmarks', {}),
    highlights: LS.get('highlights', {}),
    notes: LS.get('notes', {}),
    history: LS.get('history', []),
    plan: LS.get('plan', { start: null, done: {} }),
    selected: new Set(),
    chapter: null,  // {v, book, ch, data}
    installEvt: null
  };
  const save = k => LS.set(k, S[k]);
  const saveSettings = () => { LS.set('settings', S.settings); applySettings(); };

  /* ----------------------- HELPERS ----------------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const view = () => $('#view');
  const ver = () => Registry.get(S.settings.version || Registry.defaultKey());
  const refLabel = (b, c, v, ve) => `${BY_ID[b].name} ${c}${v ? ':' + v + (ve && ve !== v ? '–' + ve : '') : ''}`;
  const vkey = (b, c, v) => `${b}.${c}.${v}`;
  const dayOfYear = (d = new Date()) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);

  function toast(msg, ms = 2200) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
  }
  function sheet(html, cls = '') {
    const s = $('#sheet'); s.className = 'sheet open ' + cls; $('#sheet-body').innerHTML = html;
    $('#scrim').classList.add('show');
    return s;
  }
  function closeSheet() { $('#sheet').classList.remove('open'); $('#scrim').classList.remove('show'); }
  function loading(msg = 'Inapakia Neno…') {
    return `<div class="loading"><div class="halo"><span></span></div><p>${esc(msg)}</p></div>`;
  }
  function greet() {
    const h = new Date().getHours();
    return h < 12 ? 'Habari za asubuhi' : h < 16 ? 'Habari za mchana' : h < 19 ? 'Habari za jioni' : 'Usiku mwema';
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); toast('Imenakiliwa ✓'); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); toast('Imenakiliwa ✓'); }
  }
  async function shareText(t) {
    if (NATIVE) { NATIVE.shareText(t); return; }
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
  }
  const signature = '\n\n📖 Biblia Takatifu — ' + APP.brand;

  /* --------------------- VERSE TEXT --------------------- */
  const verseText = it => it.segs.map(s => s.t || '').join('').replace(/\s+/g, ' ').trim();

  async function versionWithBook(book) {
    const v = ver();
    const ids = await Registry.books(v);
    if (ids.includes(book)) return v;
    for (const alt of Registry.versions) {
      if (alt.key === v.key) continue;
      try { if ((await Registry.books(alt)).includes(book)) return alt; } catch (e) { /* jaribu jingine */ }
    }
    return v;
  }
  async function getPassage(ref) {
    const r = typeof ref === 'string' ? parseRef(ref) : ref;
    if (!r) throw new Error('Rejea si sahihi');
    const v = await versionWithBook(r.book);
    const data = await Registry.chapter(v, r.book, r.chapter);
    const from = r.verse || 1, to = r.verseEnd || r.verse || 999;
    const verses = data.items.filter(i => i.type === 'verse' && i.n >= from && i.n <= to);
    return { ref: r, v, label: refLabel(r.book, r.chapter, r.verse, r.verseEnd), text: verses.map(verseText).join(' '), verses };
  }

  /* ---------------------- SETTINGS ---------------------- */
  function applySettings() {
    const d = document.documentElement;
    d.dataset.theme = S.settings.theme;
    d.style.setProperty('--fs', S.settings.fontSize + 'px');
    d.style.setProperty('--lh', S.settings.lineHeight);
    d.dataset.font = S.settings.font;
    d.dataset.red = S.settings.red ? '1' : '0';
    d.dataset.nums = S.settings.nums ? '1' : '0';
    const meta = $('meta[name=theme-color]');
    const bar = S.settings.theme === 'mwanga' ? '#f6efe0' : S.settings.theme === 'ngozi' ? '#e9dcc0' : '#140b2b';
    if (meta) meta.content = bar;
    if (NATIVE && NATIVE.setBars) NATIVE.setBars(bar, S.settings.theme !== 'usiku');
  }

  /* ----------------------- ROUTER ----------------------- */
  const routes = {
    home: renderHome, books: renderBooks, chapters: renderChapters, read: renderRead,
    search: renderSearch, saved: renderSaved, topics: renderTopics, topic: renderTopic,
    plan: renderPlan, settings: renderSettings, about: renderAbout, more: renderMore, versions: renderVersions
  };
  function go(h) { location.hash = h; }
  function route() {
    stopSpeech();
    S.selected.clear(); hideActionBar(); closeSheet();
    const raw = location.hash.replace(/^#\/?/, '') || 'home';
    const [path, qs] = raw.split('?');
    const parts = path.split('/').map(decodeURIComponent);
    const name = routes[parts[0]] ? parts[0] : 'home';
    const params = new URLSearchParams(qs || '');
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === ({ chapters: 'books', read: 'books', topic: 'more', topics: 'more', plan: 'more', settings: 'more', about: 'more', versions: 'more' }[name] || name)));
    document.body.dataset.route = name;
    window.scrollTo(0, 0);
    routes[name](parts.slice(1), params);
  }
  function setTitle(t, sub = '') {
    $('#title').innerHTML = `<b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  }

  /* ------------------------ HOME ------------------------ */
  async function renderHome() {
    setTitle(APP.name, 'Neno la Mungu kwa Kiswahili');
    const last = S.last;
    const day = dayOfYear();
    view().innerHTML = `
      <section class="hero">
        <div class="rays"></div>
        <div class="emblem">${EMBLEM}</div>
        <p class="greet">${greet()} 🙏</p>
        <h1>Biblia Takatifu</h1>
        <p class="bless">${esc(BLESSINGS[day % BLESSINGS.length])}</p>
      </section>
      <section class="card votd" id="votd">
        <div class="card-h"><span class="tag">✦ Mstari wa Leo</span><span class="date">${new Date().toLocaleDateString('sw-TZ', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
        <div class="votd-body">${loading('Inaleta mstari wa leo…')}</div>
      </section>
      <a class="card resume" href="#/read/${last.book}/${last.ch}">
        <div class="ic">📖</div>
        <div><small>Endelea kusoma</small><b>${esc(refLabel(last.book, last.ch))}</b></div>
        <span class="arrow">›</span>
      </a>
      <div class="grid4">
        <a class="tile" href="#/books?t=AK"><i>📜</i><b>Agano la Kale</b><small>Vitabu 39</small></a>
        <a class="tile" href="#/books?t=AJ"><i>✝️</i><b>Agano Jipya</b><small>Vitabu 27</small></a>
        <a class="tile" href="#/topics"><i>🕊️</i><b>Mada za Kiroho</b><small>Faraja, Imani…</small></a>
        <a class="tile" href="#/plan"><i>🗓️</i><b>Mpango wa Kusoma</b><small>Biblia kwa mwaka</small></a>
        <a class="tile" href="#/read/MAT/6/9"><i>🙏</i><b>Sala ya Bwana</b><small>Mathayo 6:9–13</small></a>
        <a class="tile" href="#/read/PSA/23"><i>🐑</i><b>Zaburi 23</b><small>Bwana ni mchungaji</small></a>
      </div>
      <button class="install hidden" id="installBtn">⬇️ Sakinisha App kwenye simu yako</button>
      ${brandFooter()}
    `;
    if (S.installEvt) $('#installBtn').classList.remove('hidden');
    $('#installBtn').onclick = async () => { if (!S.installEvt) return; S.installEvt.prompt(); S.installEvt = null; $('#installBtn').classList.add('hidden'); };
    loadVotd();
  }
  async function loadVotd() {
    const box = $('#votd .votd-body'); if (!box) return;
    const token = loadVotd.t = (loadVotd.t || 0) + 1;
    const start = dayOfYear() % DAILY.length;
    try {
      let p = null;
      for (let i = 0; i < 3 && !p; i++) {
        try { const x = await getPassage(DAILY[(start + i) % DAILY.length]); if (x.text) p = x; } catch (e) { if (i === 2) throw e; }
      }
      if (token !== loadVotd.t) return;
      if (!p) throw new Error('empty');
      box.innerHTML = `
        <blockquote>“${esc(p.text)}”</blockquote>
        <cite>— ${esc(p.label)} <em>(${esc(p.v.short)})</em></cite>
        <div class="row-btns">
          <a class="btn ghost" href="#/read/${p.ref.book}/${p.ref.chapter}/${p.ref.verse || ''}">Soma sura</a>
          <button class="btn ghost" data-a="copy">Nakili</button>
          <button class="btn ghost" data-a="share">Shiriki</button>
          <button class="btn gold" data-a="img">Picha</button>
        </div>`;
      const full = `“${p.text}”\n— ${p.label}${signature}`;
      box.querySelector('[data-a=copy]').onclick = () => copyText(full);
      box.querySelector('[data-a=share]').onclick = () => shareText(full);
      box.querySelector('[data-a=img]').onclick = () => verseImage(p.text, p.label);
    } catch (e) {
      if (token !== loadVotd.t) return;
      box.innerHTML = `<p class="muted">Hakuna mtandao kwa sasa. Fungua kitabu ulichokisoma awali, au pakua Biblia nzima kwa matumizi bila mtandao.</p><a class="btn ghost" href="#/settings">Pakua Biblia (Offline)</a>`;
    }
  }

  /* ------------------------ BOOKS ------------------------ */
  async function renderBooks(_, q) {
    const t = q.get('t') || (BY_ID[S.last.book].testament);
    setTitle('Vitabu vya Biblia', ver().name);
    view().innerHTML = `
      <div class="seg">
        <a href="#/books?t=AK" class="${t === 'AK' ? 'on' : ''}">Agano la Kale</a>
        <a href="#/books?t=AJ" class="${t === 'AJ' ? 'on' : ''}">Agano Jipya</a>
      </div>
      <input class="filter" id="bookFilter" placeholder="🔍 Tafuta kitabu… (mf. Yohana)" autocomplete="off">
      <div id="bookList">${loading('Inaandaa vitabu…')}</div>`;
    const avail = new Set(await Registry.books(ver()).catch(() => BOOKS.map(b => b.id)));
    const list = BOOKS.filter(b => b.testament === t);
    let html = ''; let g = null;
    list.forEach(b => {
      if (b.group !== g) { if (g) html += '</div>'; g = b.group; html += `<h3 class="grp" style="--c:${GROUPS[g].color}">${GROUPS[g].name}</h3><div class="books">`; }
      const ok = avail.has(b.id);
      html += `<a class="book ${ok ? '' : 'na'}" style="--c:${GROUPS[b.group].color}" href="#/chapters/${b.id}" data-n="${esc(fold(b.name + ' ' + b.aliases.join(' ')))}">
        <span class="bn">${esc(b.name)}</span><small>${b.chapters} ${b.chapters === 1 ? 'sura' : 'sura'}</small></a>`;
    });
    html += '</div>';
    $('#bookList').innerHTML = html;
    $('#bookFilter').oninput = e => {
      const f = fold(e.target.value.trim());
      $$('.book', $('#bookList')).forEach(a => { a.style.display = !f || a.dataset.n.includes(f) ? '' : 'none'; });
    };
  }
  function renderChapters([book]) {
    const b = BY_ID[book]; if (!b) return go('#/books');
    setTitle(b.name, `Sura ${b.chapters}`);
    let h = `<div class="chap-head" style="--c:${GROUPS[b.group].color}"><small>${GROUPS[b.group].name} • ${b.testament === 'AK' ? 'Agano la Kale' : 'Agano Jipya'}</small><h2>${esc(b.name)}</h2><p>Chagua sura</p></div><div class="chaps">`;
    for (let i = 1; i <= b.chapters; i++) h += `<a href="#/read/${b.id}/${i}" class="${S.last.book === b.id && S.last.ch === i ? 'cur' : ''}">${i}</a>`;
    view().innerHTML = h + '</div>';
  }

  /* ------------------------ READER ------------------------ */
  async function renderRead([book, ch, vs]) {
    const b = BY_ID[book]; if (!b) return go('#/books');
    ch = Math.min(Math.max(parseInt(ch, 10) || 1, 1), b.chapters);
    const target = parseInt(vs, 10) || null;
    const v = ver();
    setTitle(`${b.name} ${ch}`, v.name);
    S.last = { book, ch }; save('last');
    S.history = [{ book, ch, at: Date.now() }, ...S.history.filter(h => !(h.book === book && h.ch === ch))].slice(0, 60); save('history');

    view().innerHTML = `
      <div class="reader-bar">
        <button class="chip" id="verChip">📚 ${esc(v.short)}</button>
        <a class="chip" href="#/chapters/${book}">${esc(b.name)} ${ch} ▾</a>
        <button class="chip icon" id="ttsBtn" title="Sikiliza">🔊</button>
        <button class="chip icon" id="fontBtn" title="Ukubwa wa herufi">Aa</button>
      </div>
      <article class="chapter" id="chapter">${loading()}</article>
      <nav class="chap-nav">
        <button id="prevCh">‹ Iliyotangulia</button>
        <button id="nextCh">Inayofuata ›</button>
      </nav>`;
    $('#verChip').onclick = () => versionPicker(book, ch);
    $('#fontBtn').onclick = fontSheet;
    $('#ttsBtn').onclick = () => speakChapter();
    const nav = neighbour(book, ch);
    $('#prevCh').disabled = !nav.prev; $('#nextCh').disabled = !nav.next;
    $('#prevCh').onclick = () => nav.prev && go(`#/read/${nav.prev.book}/${nav.prev.ch}`);
    $('#nextCh').onclick = () => nav.next && go(`#/read/${nav.next.book}/${nav.next.ch}`);
    prefetch(nav.next);

    const box = $('#chapter');
    try {
      const avail = await Registry.books(v);
      if (!avail.includes(book)) throw Object.assign(new Error('missing'), { status: 404 });
      const data = await Registry.chapter(v, book, ch);
      if (!data.items.some(i => i.type === 'verse')) throw Object.assign(new Error('empty'), { status: 404 });
      S.chapter = { v, book, ch, data };
      box.innerHTML = chapterHtml(b, ch, data, v);
      bindVerses(box);
      if (target) {
        const el = box.querySelector(`.v[data-v="${target}"]`);
        if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); }
      }
    } catch (e) {
      S.chapter = null;
      if (e.status === 404) {
        const alts = [];
        for (const alt of Registry.versions) {
          if (alt.key === v.key) continue;
          const ids = await Registry.books(alt).catch(() => []);
          if (ids.includes(book)) alts.push(alt);
        }
        box.innerHTML = `<div class="empty"><div class="emblem sm">${EMBLEM}</div><h3>${esc(b.name)} haipo katika toleo hili</h3>
          <p>Toleo <b>${esc(v.name)}</b> halina kitabu hiki. Chagua toleo lingine:</p>
          <div class="alt-list">${alts.map(a => `<button class="btn ghost" data-k="${esc(a.key)}">${esc(a.name)}</button>`).join('') || '<p class="muted">Hakuna toleo jingine lenye kitabu hiki kwa sasa.</p>'}</div></div>`;
        $$('[data-k]', box).forEach(btn => btn.onclick = () => { S.settings.version = btn.dataset.k; saveSettings(); route(); });
      } else {
        box.innerHTML = `<div class="empty"><div class="emblem sm">${EMBLEM}</div><h3>Hakuna mtandao</h3>
          <p>Imeshindikana kuleta ${esc(b.name)} ${ch}. Hakikisha una intaneti, au pakua Biblia nzima kwa matumizi bila mtandao.</p>
          <button class="btn gold" id="retry">Jaribu tena</button> <a class="btn ghost" href="#/settings">Pakua Offline</a></div>`;
        $('#retry').onclick = () => route();
      }
    }
    bindSwipe(nav);
  }
  function neighbour(book, ch) {
    const i = BOOKS.findIndex(b => b.id === book);
    const b = BOOKS[i];
    const prev = ch > 1 ? { book, ch: ch - 1 } : i > 0 ? { book: BOOKS[i - 1].id, ch: BOOKS[i - 1].chapters } : null;
    const next = ch < b.chapters ? { book, ch: ch + 1 } : i < BOOKS.length - 1 ? { book: BOOKS[i + 1].id, ch: 1 } : null;
    return { prev, next };
  }
  function prefetch(n) { if (n) Registry.chapter(ver(), n.book, n.ch).catch(() => {}); }

  function chapterHtml(b, ch, data, v) {
    let h = `<header class="ch-title"><small>${esc(b.testament === 'AK' ? 'Agano la Kale' : 'Agano Jipya')}</small><h1>${esc(b.name)}</h1><div class="ch-num"><span>Sura</span>${ch}</div></header>`;
    let first = true;
    data.items.forEach(it => {
      if (it.type === 'heading') h += `<h4 class="sec">${esc(it.text)}</h4>`;
      else if (it.type === 'subtitle') h += `<p class="subt">${esc(it.text)}</p>`;
      else if (it.type === 'verse') {
        const k = vkey(b.id, ch, it.n);
        const hl = S.highlights[k] ? ` hl-${S.highlights[k].c}` : '';
        const bm = S.bookmarks[k] ? '<i class="mk bm">🔖</i>' : '';
        const nt = S.notes[k] ? '<i class="mk nt">✎</i>' : '';
        const poem = it.segs.some(s => s.poem) ? ' poem' : '';
        let inner = '';
        it.segs.forEach(s => {
          if (s.head) inner += `<span class="ihead">${esc(s.head)}</span>`;
          else if (s.br) inner += '<br>';
          else if (s.note != null) { const t = data.footnotes[s.note]; if (t) inner += `<button class="fn" data-fn="${esc(t)}">*</button>`; }
          else if (s.t) inner += s.red ? `<span class="wj">${esc(s.t)}</span>` : esc(s.t);
        });
        h += `<p class="v${hl}${poem}${first ? ' first' : ''}" data-v="${it.n}"><sup>${it.n}</sup>${inner}${bm}${nt}</p>`;
        first = false;
      }
    });
    const src = Registry.source(v);
    h += `<footer class="ch-foot">
      ${data.audio ? `<audio controls preload="none" src="${esc(data.audio)}"></audio>` : ''}
      <p>${esc(v.name)}${data.copyright ? ' • ' + esc(data.copyright) : ''}</p>
      <p class="src">${src.site ? `Chanzo: <a href="${esc(src.site)}" target="_blank" rel="noopener">${esc(src.name)}</a>` : esc(src.name)}${v.license && /^https?:/.test(v.license) ? ` • <a href="${esc(v.license)}" target="_blank" rel="noopener">Leseni</a>` : v.license ? ' • ' + esc(v.license) : ''}</p>
      <p class="brand-line">✦ ${APP.brand} ✦</p></footer>`;
    return h;
  }

  function bindVerses(box) {
    box.addEventListener('click', e => {
      const fn = e.target.closest('.fn');
      if (fn) { e.stopPropagation(); sheet(`<h3>Maelezo ya chini</h3><p class="fn-text">${esc(fn.dataset.fn)}</p><button class="btn ghost block" onclick="closeSheet()">Funga</button>`); return; }
      const p = e.target.closest('.v'); if (!p) return;
      const n = +p.dataset.v;
      if (S.selected.has(n)) { S.selected.delete(n); p.classList.remove('sel'); } else { S.selected.add(n); p.classList.add('sel'); }
      S.selected.size ? showActionBar() : hideActionBar();
    });
  }

  function selectedVerses() {
    if (!S.chapter) return [];
    const ns = [...S.selected].sort((a, b) => a - b);
    return ns.map(n => S.chapter.data.items.find(i => i.type === 'verse' && i.n === n)).filter(Boolean);
  }
  function selectedRef() {
    const ns = [...S.selected].sort((a, b) => a - b);
    const { book, ch } = S.chapter;
    const contiguous = ns.every((n, i) => !i || n === ns[i - 1] + 1);
    return BY_ID[book].name + ' ' + ch + ':' + (contiguous ? (ns.length > 1 ? ns[0] + '–' + ns[ns.length - 1] : ns[0]) : ns.join(','));
  }

  function showActionBar() {
    const bar = $('#actionbar');
    bar.innerHTML = `
      <div class="ab-top"><b>${esc(selectedRef())}</b><button class="x" id="abClose">✕</button></div>
      <div class="colors">${['gold', 'rose', 'sky', 'mint', 'lilac'].map(c => `<button class="dot hl-${c}" data-c="${c}"></button>`).join('')}<button class="dot clear" data-c="">⌫</button></div>
      <div class="ab-btns">
        <button data-a="bm">🔖<span>Alamisho</span></button>
        <button data-a="note">✎<span>Kumbukumbu</span></button>
        <button data-a="copy">⧉<span>Nakili</span></button>
        <button data-a="share">↗<span>Shiriki</span></button>
        <button data-a="img">🖼<span>Picha</span></button>
        <button data-a="tts">🔊<span>Sikiliza</span></button>
      </div>`;
    bar.classList.add('show');
    $('#abClose').onclick = clearSelection;
    $$('.dot', bar).forEach(d => d.onclick = () => { highlight(d.dataset.c); });
    $$('.ab-btns button', bar).forEach(btn => btn.onclick = () => verseAction(btn.dataset.a));
  }
  function hideActionBar() { const b = $('#actionbar'); if (b) b.classList.remove('show'); }
  function clearSelection() { S.selected.clear(); $$('.v.sel').forEach(p => p.classList.remove('sel')); hideActionBar(); }

  function highlight(c) {
    const { book, ch } = S.chapter;
    selectedVerses().forEach(it => {
      const k = vkey(book, ch, it.n);
      if (c) S.highlights[k] = { c, t: verseText(it), at: Date.now() }; else delete S.highlights[k];
      const p = $(`.v[data-v="${it.n}"]`);
      p.className = p.className.replace(/\bhl-\w+/g, '').trim() + (c ? ' hl-' + c : '');
    });
    save('highlights'); toast(c ? 'Imeangaziwa ✓' : 'Rangi imeondolewa'); clearSelection();
  }
  function verseAction(a) {
    const its = selectedVerses(); if (!its.length) return;
    const { book, ch } = S.chapter;
    const text = its.map(verseText).join(' ');
    const ref = selectedRef();
    const full = `“${text}”\n— ${ref}${signature}`;
    if (a === 'copy') { copyText(full); clearSelection(); }
    else if (a === 'share') { shareText(full); clearSelection(); }
    else if (a === 'img') { verseImage(text, ref); }
    else if (a === 'tts') { speakTexts(its.map(i => ({ n: i.n, t: verseText(i) }))); clearSelection(); }
    else if (a === 'bm') {
      const k = vkey(book, ch, its[0].n);
      if (S.bookmarks[k]) { delete S.bookmarks[k]; toast('Alamisho imeondolewa'); }
      else { S.bookmarks[k] = { ref, t: text, at: Date.now(), b: book, c: ch, v: its[0].n }; toast('Imehifadhiwa kwenye Alamisho 🔖'); }
      save('bookmarks'); refreshMarks(its); clearSelection();
    } else if (a === 'note') {
      const k = vkey(book, ch, its[0].n);
      const cur = S.notes[k] ? S.notes[k].note : '';
      sheet(`<h3>✎ Kumbukumbu — ${esc(ref)}</h3><blockquote class="q">${esc(text)}</blockquote>
        <textarea id="noteTxt" rows="5" placeholder="Andika tafakari yako, ombi au funzo…">${esc(cur)}</textarea>
        <div class="row-btns"><button class="btn gold" id="noteSave">Hifadhi</button>${cur ? '<button class="btn ghost" id="noteDel">Futa</button>' : ''}<button class="btn ghost" onclick="closeSheet()">Ghairi</button></div>`);
      $('#noteSave').onclick = () => {
        const val = $('#noteTxt').value.trim();
        if (val) S.notes[k] = { ref, t: text, note: val, at: Date.now(), b: book, c: ch, v: its[0].n }; else delete S.notes[k];
        save('notes'); closeSheet(); toast('Kumbukumbu imehifadhiwa ✓'); refreshMarks(its); clearSelection();
      };
      const del = $('#noteDel'); if (del) del.onclick = () => { delete S.notes[k]; save('notes'); closeSheet(); refreshMarks(its); clearSelection(); };
    }
  }

  function refreshMarks(its) {
    const { book, ch } = S.chapter;
    its.forEach(it => {
      const p = $(`.v[data-v="${it.n}"]`); if (!p) return;
      $$('.mk', p).forEach(m => m.remove());
      const k = vkey(book, ch, it.n);
      if (S.bookmarks[k]) p.insertAdjacentHTML('beforeend', '<i class="mk bm">🔖</i>');
      if (S.notes[k]) p.insertAdjacentHTML('beforeend', '<i class="mk nt">✎</i>');
    });
  }

  function versionPicker(book, ch) {
    if (Local.active) {
      const v = ver();
      sheet(`<h3>📚 ${esc(v.name)}</h3><p class="fn-text">${esc(v.license)}</p><p class="muted small">✓ Toleo hili limo ndani ya app — linafanya kazi bila mtandao.</p><button class="btn ghost block" onclick="closeSheet()">Sawa</button>`);
      return;
    }
    const cur = ver().key;
    const groups = {};
    Registry.versions.forEach(v => { (groups[v.provider] = groups[v.provider] || []).push(v); });
    let h = '<h3>📚 Chagua Toleo la Biblia</h3><p class="muted small">Matoleo yote ya Kiswahili yanayopatikana kutoka kwenye API huru</p>';
    Object.keys(groups).forEach(p => {
      h += `<h5 class="src-h">${esc(SOURCES[p].name)} <small>${esc(SOURCES[p].note)}</small></h5>`;
      groups[p].forEach(v => {
        h += `<button class="ver ${v.key === cur ? 'on' : ''}" data-k="${esc(v.key)}"><b>${esc(v.name)}</b><small>${esc(v.short)} • ${v.full ? 'Biblia nzima' : 'Sehemu'}${Offline.has(v) ? ' • ✓ Offline' : ''}</small></button>`;
      });
    });
    h += `<button class="btn ghost block" id="refreshVer">↻ Tafuta matoleo mapya</button>`;
    sheet(h, 'tall');
    $$('.ver').forEach(b => b.onclick = () => { S.settings.version = b.dataset.k; saveSettings(); closeSheet(); toast('Toleo: ' + ver().name); route(); });
    $('#refreshVer').onclick = async () => { toast('Inatafuta matoleo…'); await Registry.refresh(); versionPicker(book, ch); };
  }

  function fontSheet() {
    sheet(`<h3>Aa — Mwonekano wa Kusoma</h3>
      <label class="lbl">Ukubwa wa herufi <b id="fsv">${S.settings.fontSize}</b></label>
      <input type="range" min="14" max="32" value="${S.settings.fontSize}" id="fs">
      <label class="lbl">Nafasi kati ya mistari <b id="lhv">${S.settings.lineHeight}</b></label>
      <input type="range" min="1.3" max="2.3" step="0.05" value="${S.settings.lineHeight}" id="lh">
      <div class="themes">${themeButtons()}</div>
      <div class="seg small"><a data-f="serif" class="${S.settings.font === 'serif' ? 'on' : ''}">Serif</a><a data-f="sans" class="${S.settings.font === 'sans' ? 'on' : ''}">Sans</a></div>
      <button class="btn ghost block" onclick="closeSheet()">Sawa</button>`);
    $('#fs').oninput = e => { S.settings.fontSize = +e.target.value; $('#fsv').textContent = e.target.value; saveSettings(); };
    $('#lh').oninput = e => { S.settings.lineHeight = +e.target.value; $('#lhv').textContent = e.target.value; saveSettings(); };
    bindThemeButtons();
    $$('[data-f]').forEach(a => a.onclick = () => { S.settings.font = a.dataset.f; saveSettings(); $$('[data-f]').forEach(x => x.classList.toggle('on', x === a)); });
  }
  function themeButtons() {
    return [['usiku', 'Usiku Mtakatifu', '🌙'], ['mwanga', 'Mwanga wa Asubuhi', '☀️'], ['ngozi', 'Ngozi ya Kale', '📜']]
      .map(([k, n, i]) => `<button class="theme t-${k} ${S.settings.theme === k ? 'on' : ''}" data-t="${k}"><span>${i}</span>${n}</button>`).join('');
  }
  function bindThemeButtons() {
    $$('[data-t]').forEach(b => b.onclick = () => { S.settings.theme = b.dataset.t; saveSettings(); $$('[data-t]').forEach(x => x.classList.toggle('on', x === b)); });
  }

  function bindSwipe(nav) {
    const el = $('#chapter'); if (!el) return;
    let x0 = null, y0 = null;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 90 && Math.abs(dy) < 50) {
        const t = dx < 0 ? nav.next : nav.prev;
        if (t) go(`#/read/${t.book}/${t.ch}`);
      }
      x0 = null;
    }, { passive: true });
  }

  /* --------------------- TEXT TO SPEECH --------------------- */
  let speaking = false;
  function swVoice() {
    const vs = speechSynthesis.getVoices();
    return vs.find(v => /^sw/i.test(v.lang)) || null;
  }
  function speakChapter() {
    if (speaking) return stopSpeech();
    if (!S.chapter) return;
    speakTexts(S.chapter.data.items.filter(i => i.type === 'verse').map(i => ({ n: i.n, t: verseText(i) })));
  }
  let ttsQueue = null;
  function speakTexts(list) {
    if (!NATIVE && !('speechSynthesis' in window)) return toast('Kifaa hiki hakina sauti ya kusoma');
    stopSpeech();
    speaking = true; $('#ttsBtn') && ($('#ttsBtn').textContent = '⏹');
    const voice = NATIVE ? null : swVoice();
    if (NATIVE ? !NATIVE.ttsSwahili() : !voice) toast('Sauti ya Kiswahili haijapatikana kwenye kifaa — inatumia sauti iliyopo', 3500);
    let i = 0;
    const next = () => {
      $$('.v.reading').forEach(p => p.classList.remove('reading'));
      if (!speaking || i >= list.length) return stopSpeech();
      const it = list[i++];
      const p = $(`.v[data-v="${it.n}"]`);
      if (p) { p.classList.add('reading'); p.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      if (NATIVE) {
        const id = 'v' + it.n + '_' + Date.now();
        ttsQueue = { id, next };
        NATIVE.speak(it.t, id, S.settings.rate);
        return;
      }
      const u = new SpeechSynthesisUtterance(it.t);
      u.lang = voice ? voice.lang : 'sw-TZ'; if (voice) u.voice = voice;
      u.rate = S.settings.rate;
      u.onend = next; u.onerror = next;
      speechSynthesis.speak(u);
    };
    next();
  }
  window.__ttsDone = (id, err) => {
    if (!ttsQueue || ttsQueue.id !== id) return;
    const n = ttsQueue.next; ttsQueue = null;
    if (err) { stopSpeech(); toast('Sauti ya kusoma haipatikani kwenye kifaa hiki'); return; }
    n();
  };
  function stopSpeech() {
    speaking = false; ttsQueue = null;
    if (NATIVE) NATIVE.stopSpeak();
    else if ('speechSynthesis' in window) speechSynthesis.cancel();
    $$('.v.reading').forEach(p => p.classList.remove('reading'));
    const b = $('#ttsBtn'); if (b) b.textContent = '🔊';
  }

  /* ------------------------ SEARCH ------------------------ */
  async function renderSearch(_, q) {
    const query = q.get('q') || '';
    setTitle('Tafuta', 'Maneno au marejeo — mf. “Yohana 3:16”');
    view().innerHTML = `
      <form class="searchbox" id="sForm"><input id="sq" type="search" value="${esc(query)}" placeholder="Tafuta neno… au andika Zab 23" autocomplete="off" enterkeyhint="search"><button>🔍</button></form>
      <div class="chips">${['upendo', 'amani', 'neema', 'imani', 'Yohana 3:16', 'Zaburi 91', 'Flp 4:13'].map(s => `<a class="chip" href="#/search?q=${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}</div>
      <div id="sRes"></div>`;
    $('#sForm').onsubmit = e => { e.preventDefault(); const v = $('#sq').value.trim(); if (v) go('#/search?q=' + encodeURIComponent(v)); };
    if (!query) { $('#sRes').innerHTML = searchHint(); return; }
    const ref = /\d/.test(query) ? parseRef(query) : null;
    const res = $('#sRes');
    if (ref) {
      res.innerHTML = `<a class="card resume" href="#/read/${ref.book}/${ref.chapter}/${ref.verse || ''}"><div class="ic">➜</div><div><small>Nenda kwenye</small><b>${esc(refLabel(ref.book, ref.chapter, ref.verse, ref.verseEnd))}</b></div><span class="arrow">›</span></a><div id="refPrev">${loading()}</div>`;
      try {
        const p = await getPassage(ref);
        $('#refPrev').innerHTML = p.verses.length ? `<div class="card"><blockquote>${p.verses.slice(0, 30).map(i => `<sup>${i.n}</sup> ${esc(verseText(i))}`).join(' ')}</blockquote><cite>${esc(p.v.name)}</cite></div>` : '';
      } catch (e) { $('#refPrev').innerHTML = ''; }
      return;
    }
    res.innerHTML = loading('Inatafuta katika Neno…');
    const v = ver();
    let hits = null, where = '';
    try {
      if (Offline.has(v)) { hits = await Offline.search(v, query); where = v.name + ' (offline)'; }
      if (!hits) {
        const off = Registry.versions.find(x => Offline.has(x));
        if (off) { hits = await Offline.search(off, query); where = off.name + ' (offline)'; }
      }
      if (!hits) { hits = await P.netlify.search({ id: 'swahili' }, query, 150); where = 'The Bible API — Swahili'; }
    } catch (e) { hits = null; }
    if (!hits) { res.innerHTML = `<div class="empty"><p>Utafutaji umeshindikana. Pakua Biblia nzima ili utafute bila mtandao katika vitabu vyote 66.</p><a class="btn gold" href="#/settings">Pakua Biblia</a></div>`; return; }
    const words = fold(query).split(/\s+/).filter(Boolean);
    const mark = t => { let s = esc(t); words.forEach(w => { s = s.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); }); return s; };
    res.innerHTML = `<p class="muted small">Matokeo ${hits.length}${hits.length >= 150 ? '+' : ''} • ${esc(where)}</p>` +
      (hits.length ? hits.map(h => `<a class="hit" href="#/read/${h.book}/${h.chapter}/${h.verse}"><b>${esc(refLabel(h.book, h.chapter, h.verse))}</b><span>${mark(h.text)}</span></a>`).join('')
        : `<div class="empty"><p>Hakuna matokeo ya “${esc(query)}”.</p></div>`) +
      (!Offline.has(v) ? `<p class="hint">💡 Pakua <b>Biblia nzima</b> kwenye Mipangilio ili utafute Agano la Kale na Jipya bila mtandao.</p>` : '');
  }
  function searchHint() {
    return `<div class="card soft"><h4>Jinsi ya kutafuta</h4><ul class="tips">
      <li><b>Rejea:</b> Yohana 3:16, Zab 23, 1 Kor 13:4-7, Mwa 1</li>
      <li><b>Neno:</b> upendo, neema, “mchungaji mwema”</li>
      <li><b>Bila mtandao:</b> pakua Biblia nzima kwenye Mipangilio</li></ul></div>`;
  }

  /* ------------------------ SAVED ------------------------ */
  function renderSaved(_, q) {
    const t = q.get('t') || 'bm';
    setTitle('Hazina Yangu', 'Alamisho, rangi na kumbukumbu');
    const tabs = [['bm', 'Alamisho'], ['hl', 'Rangi'], ['nt', 'Kumbukumbu'], ['his', 'Historia']];
    let list = [];
    if (t === 'bm') list = Object.entries(S.bookmarks).map(([k, x]) => ({ k, ...x }));
    if (t === 'hl') list = Object.entries(S.highlights).map(([k, x]) => { const [b, c, v] = k.split('.'); return { k, ref: refLabel(b, +c, +v), b, c: +c, v: +v, ...x }; });
    if (t === 'nt') list = Object.entries(S.notes).map(([k, x]) => ({ k, ...x }));
    list.sort((a, b) => b.at - a.at);
    let body;
    if (t === 'his') {
      body = S.history.length ? S.history.map(h => `<a class="hit" href="#/read/${h.book}/${h.ch}"><b>${esc(refLabel(h.book, h.ch))}</b><span class="muted">${new Date(h.at).toLocaleString('sw-TZ')}</span></a>`).join('') + '<button class="btn ghost block" id="clrHis">Futa historia</button>' : emptySaved('Bado hujasoma sura yoyote.');
    } else {
      body = list.length ? list.map(x => {
        const [b, c, v] = x.k.split('.');
        return `<div class="saved ${t === 'hl' ? 'hl-' + x.c : ''}"><a href="#/read/${b}/${c}/${v}"><b>${esc(x.ref)}</b><p>${esc(x.t)}</p>${x.note ? `<p class="note">✎ ${esc(x.note)}</p>` : ''}</a><button class="del" data-k="${esc(x.k)}" title="Futa">🗑</button></div>`;
      }).join('') : emptySaved(t === 'bm' ? 'Gusa mstari wowote unaposoma kisha chagua 🔖 Alamisho.' : t === 'hl' ? 'Gusa mstari kisha chagua rangi ili kuuangazia.' : 'Gusa mstari kisha chagua ✎ Kumbukumbu ili kuandika tafakari.');
    }
    view().innerHTML = `<div class="seg four">${tabs.map(([k, n]) => `<a href="#/saved?t=${k}" class="${t === k ? 'on' : ''}">${n}</a>`).join('')}</div><div class="saved-list">${body}</div>`;
    $$('.del').forEach(b => b.onclick = () => {
      const store = t === 'bm' ? 'bookmarks' : t === 'hl' ? 'highlights' : 'notes';
      delete S[store][b.dataset.k]; save(store); route();
    });
    const ch = $('#clrHis'); if (ch) ch.onclick = () => { S.history = []; save('history'); route(); };
  }
  const emptySaved = m => `<div class="empty"><div class="emblem sm">${EMBLEM}</div><p>${esc(m)}</p></div>`;

  /* ------------------------ TOPICS ------------------------ */
  function renderTopics() {
    setTitle('Mada za Kiroho', 'Maandiko kwa kila hali ya maisha');
    view().innerHTML = `<div class="topics">${TOPICS.map(t => `<a class="topic" href="#/topic/${t.id}"><i>${t.icon}</i><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></a>`).join('')}</div>${brandFooter()}`;
  }
  async function renderTopic([id]) {
    const t = TOPICS.find(x => x.id === id); if (!t) return go('#/topics');
    setTitle(t.name, t.desc);
    view().innerHTML = `<div class="topic-head"><i>${t.icon}</i><h2>${esc(t.name)}</h2><p>${esc(t.desc)}</p></div><div id="tl">${t.refs.map((r, i) => `<div class="card tv" id="tv${i}"><b>${esc(r)}</b>${loading('')}</div>`).join('')}</div>`;
    t.refs.forEach(async (r, i) => {
      const box = $('#tv' + i); if (!box) return;
      try {
        const p = await getPassage(r);
        box.innerHTML = `<b>${esc(p.label)}</b><blockquote>${esc(p.text)}</blockquote>
          <div class="row-btns"><a class="btn ghost" href="#/read/${p.ref.book}/${p.ref.chapter}/${p.ref.verse || ''}">Soma</a><button class="btn ghost" data-a="share">Shiriki</button><button class="btn ghost" data-a="img">Picha</button></div>`;
        box.querySelector('[data-a=share]').onclick = () => shareText(`“${p.text}”\n— ${p.label}${signature}`);
        box.querySelector('[data-a=img]').onclick = () => verseImage(p.text, p.label);
      } catch (e) {
        const ref = parseRef(r);
        box.innerHTML = `<b>${esc(r)}</b><p class="muted">Haikupatikana sasa.</p>${ref ? `<a class="btn ghost" href="#/read/${ref.book}/${ref.chapter}/${ref.verse || ''}">Fungua</a>` : ''}`;
      }
    });
  }

  /* --------------------- READING PLAN --------------------- */
  const FLAT = []; BOOKS.forEach(b => { for (let c = 1; c <= b.chapters; c++) FLAT.push({ book: b.id, ch: c }); });
  const planDay = d => FLAT.slice(Math.floor((d - 1) * TOTAL_CHAPTERS / 365), Math.floor(d * TOTAL_CHAPTERS / 365));
  function renderPlan(_, q) {
    if (!S.plan.start) { S.plan.start = new Date().toISOString().slice(0, 10); save('plan'); }
    const today = Math.min(365, Math.max(1, Math.floor((new Date() - new Date(S.plan.start)) / 864e5) + 1));
    const d = Math.min(365, Math.max(1, parseInt(q.get('d'), 10) || today));
    const chs = planDay(d);
    const done = Object.keys(S.plan.done).length;
    setTitle('Mpango wa Kusoma', 'Biblia nzima kwa siku 365');
    view().innerHTML = `
      <div class="card plan-top">
        <div class="ring" style="--p:${(done / 365 * 100).toFixed(1)}"><span>${done}<small>/365</small></span></div>
        <div><h3>Siku ya ${d}</h3><p class="muted">Ulianza: ${new Date(S.plan.start).toLocaleDateString('sw-TZ')}</p><p>${Math.round(done / 365 * 100)}% ya Biblia imekamilika</p></div>
      </div>
      <div class="day-nav"><a class="chip" href="#/plan?d=${Math.max(1, d - 1)}">‹ Jana</a><a class="chip" href="#/plan?d=${today}">Leo</a><a class="chip" href="#/plan?d=${Math.min(365, d + 1)}">Kesho ›</a></div>
      <div class="plan-list">${chs.map(c => `<a class="hit" href="#/read/${c.book}/${c.ch}"><b>📖 ${esc(refLabel(c.book, c.ch))}</b><span class="arrow">›</span></a>`).join('')}</div>
      <button class="btn ${S.plan.done[d] ? 'ghost' : 'gold'} block" id="markDay">${S.plan.done[d] ? '✓ Umemaliza siku hii — Ondoa' : 'Nimemaliza kusoma leo ✓'}</button>
      <div class="days">${Array.from({ length: 365 }, (_, i) => `<a href="#/plan?d=${i + 1}" class="${S.plan.done[i + 1] ? 'ok' : ''} ${i + 1 === d ? 'cur' : ''}" title="Siku ${i + 1}"></a>`).join('')}</div>
      <button class="btn ghost block" id="resetPlan">Anza upya mpango</button>`;
    $('#markDay').onclick = () => { if (S.plan.done[d]) delete S.plan.done[d]; else { S.plan.done[d] = Date.now(); toast('Hongera! Mungu akubariki 🙏'); } save('plan'); route(); };
    $('#resetPlan').onclick = () => { if (confirm('Anza mpango upya?')) { S.plan = { start: new Date().toISOString().slice(0, 10), done: {} }; save('plan'); route(); } };
  }

  /* ----------------------- SETTINGS ----------------------- */
  function renderSettings() {
    setTitle('Mipangilio', 'Mwonekano, matoleo na offline');
    const v = ver();
    view().innerHTML = `
      <h3 class="h">Mandhari</h3>
      <div class="themes">${themeButtons()}</div>
      <h3 class="h">Kusoma</h3>
      <div class="card soft">
        <label class="lbl">Ukubwa wa herufi <b id="fsv">${S.settings.fontSize}</b></label>
        <input type="range" min="14" max="32" value="${S.settings.fontSize}" id="fs">
        <label class="lbl">Kasi ya sauti ya kusoma <b id="rtv">${S.settings.rate}</b></label>
        <input type="range" min="0.6" max="1.4" step="0.05" value="${S.settings.rate}" id="rt">
        ${toggle('red', 'Maneno ya Yesu kwa rangi nyekundu')}
        ${toggle('nums', 'Onyesha namba za mistari')}
      </div>
      <h3 class="h">Toleo la Biblia</h3>
      <a class="card resume" href="#/versions"><div class="ic">📚</div><div><small>Toleo la sasa</small><b>${esc(v.name)}</b></div><span class="arrow">›</span></a>
      ${Local.active ? `<h3 class="h">Biblia Bila Mtandao</h3>
      <div class="card soft"><p>✓ <b>Biblia yote imo ndani ya app.</b> Unaweza kusoma, kutafuta na kusikiliza bila intaneti wala bando.</p><p class="small muted">${esc(v.license)}</p></div>` : `<h3 class="h">Biblia Bila Mtandao (Offline)</h3>
      <div class="card soft" id="offBox">${offlineHtml()}</div>
      <h3 class="h">API.Bible (hiari)</h3>
      <div class="card soft">
        <p class="small muted">API.Bible ina matoleo kama <b>Swahili Union Version</b> na <b>Biblia Habari Njema</b>. Pata key bure kwenye <a href="https://api.bible" target="_blank" rel="noopener">api.bible</a>. ${net.proxy && net.proxy.apibible ? '<b>✓ Key imewekwa kwenye seva (proxy.php).</b>' : 'Kwa usalama zaidi, weka key ndani ya <code>proxy.php</code> kwenye seva yako.'}</p>
        <input id="abk" class="filter" placeholder="API key (si lazima)" value="${esc(LS.get('apibibleKey', ''))}">
        <button class="btn ghost block" id="abkSave">Hifadhi key na tafuta matoleo</button>
      </div>`}
      <h3 class="h">Data</h3>
      <div class="card soft">
        <button class="btn ghost block" id="exportBtn">⬇️ Hamisha alamisho na kumbukumbu (backup)</button>
        <label class="btn ghost block">⬆️ Rejesha backup<input type="file" id="importFile" accept="application/json" hidden></label>
        <button class="btn ghost block" id="clearCache">🧹 Futa cache ya sura</button>
      </div>
      ${brandFooter()}`;
    bindThemeButtons();
    $('#fs').oninput = e => { S.settings.fontSize = +e.target.value; $('#fsv').textContent = e.target.value; saveSettings(); };
    $('#rt').oninput = e => { S.settings.rate = +e.target.value; $('#rtv').textContent = e.target.value; saveSettings(); };
    $$('[data-tg]').forEach(i => i.onchange = () => { S.settings[i.dataset.tg] = i.checked; saveSettings(); });
    if (!Local.active) bindOffline();
    if ($('#abkSave')) $('#abkSave').onclick = async () => { LS.set('apibibleKey', $('#abk').value.trim()); toast('Inatafuta matoleo…'); await Registry.refresh(); toast('Matoleo ' + Registry.versions.length + ' yamepatikana'); };
    $('#exportBtn').onclick = () => {
      const data = { app: 'biblia-takatifu', at: new Date().toISOString(), bookmarks: S.bookmarks, highlights: S.highlights, notes: S.notes, plan: S.plan };
      const name = 'biblia-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      if (NATIVE) { NATIVE.saveFile(name, JSON.stringify(data, null, 1)); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      a.download = name; a.click();
    };
    $('#importFile').onchange = async e => {
      try {
        const d = JSON.parse(await e.target.files[0].text());
        ['bookmarks', 'highlights', 'notes'].forEach(k => { S[k] = Object.assign({}, S[k], d[k] || {}); save(k); });
        if (d.plan) { S.plan = d.plan; save('plan'); }
        toast('Backup imerejeshwa ✓');
      } catch (er) { toast('Faili si sahihi'); }
    };
    $('#clearCache').onclick = async () => {
      if ('caches' in window) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('biblia-api')).map(k => caches.delete(k))); }
      toast('Cache imefutwa');
    };
  }
  const toggle = (k, label) => `<label class="tg"><span>${esc(label)}</span><input type="checkbox" data-tg="${k}" ${S.settings[k] ? 'checked' : ''}><i></i></label>`;

  function offlineHtml() {
    const dl = Registry.versions.filter(v => Registry.canDownload(v));
    return `<p class="small muted">Pakua Biblia nzima mara moja — utaisoma na kutafuta maneno hata bila intaneti.</p>` +
      dl.map(v => `<div class="off-row" data-k="${esc(v.key)}"><div><b>${esc(v.name)}</b><small>${esc(SOURCES[v.provider].name)} • ${v.full ? 'Vitabu 66' : 'Agano Jipya'}</small><div class="bar"><i></i></div></div>
        ${Offline.has(v) ? `<button class="btn ghost sm" data-del>✓ Imepakuliwa • Futa</button>` : `<button class="btn gold sm" data-dl>⬇ Pakua</button>`}</div>`).join('');
  }
  function bindOffline() {
    $$('#offBox .off-row').forEach(row => {
      const v = Registry.get(row.dataset.k);
      const dl = row.querySelector('[data-dl]'), del = row.querySelector('[data-del]');
      if (dl) dl.onclick = async () => {
        dl.disabled = true; dl.textContent = 'Inapakua…';
        const bar = row.querySelector('.bar i'); row.classList.add('busy');
        try {
          await Offline.download(v, (got, total) => {
            bar.style.width = total ? (got / total * 100).toFixed(0) + '%' : Math.min(95, got / 1e5) + '%';
            dl.textContent = (got / 1048576).toFixed(1) + ' MB';
          });
          toast('Biblia imepakuliwa — sasa inafanya kazi bila mtandao 🙏', 3500);
        } catch (e) { toast('Imeshindikana kupakua. Jaribu tena.'); }
        $('#offBox').innerHTML = offlineHtml(); bindOffline();
      };
      if (del) del.onclick = async () => { await Offline.remove(v); $('#offBox').innerHTML = offlineHtml(); bindOffline(); };
    });
  }

  function renderVersions() {
    if (Local.active) {
      const v = ver();
      setTitle('Toleo la Biblia', 'Limo ndani ya app');
      view().innerHTML = `<div class="card brand-card"><small>Toleo pekee la app hii</small><h2>${esc(v.name)}</h2><p>${esc(v.license)}</p><p class="small muted">✓ Vitabu ${v.books} • Linafanya kazi bila mtandao</p></div>${brandFooter()}`;
      return;
    }
    setTitle('Matoleo ya Biblia', 'Open Bible APIs za Kiswahili');
    const cur = ver().key;
    view().innerHTML = `<div class="card soft"><p class="small">Programu hii inakusanya matoleo <b>yote ya Kiswahili</b> yaliyo wazi kutoka kwenye API huru za Biblia. Chagua unalopenda.</p></div>` +
      Object.keys(SOURCES).map(p => {
        const vs = Registry.versions.filter(v => v.provider === p);
        return `<h3 class="h">${esc(SOURCES[p].name)}</h3><p class="muted small src-note">${esc(SOURCES[p].note)} • <a href="${SOURCES[p].site}" target="_blank" rel="noopener">${SOURCES[p].site.replace('https://', '')}</a></p>` +
          (vs.length ? vs.map(v => `<button class="ver ${v.key === cur ? 'on' : ''}" data-k="${esc(v.key)}"><b>${esc(v.name)}</b><small>${esc(v.short)} • ${v.full ? 'Biblia nzima (66)' : 'Agano Jipya'}${v.english ? ' • ' + esc(v.english) : ''}</small></button>`).join('')
            : `<p class="muted small">${p === 'apibible' ? 'Weka API key kwenye Mipangilio ili kuwezesha.' : 'Hakuna toleo lililopatikana kwa sasa.'}</p>`);
      }).join('') + `<button class="btn ghost block" id="rf">↻ Onyesha upya orodha</button>`;
    $$('.ver').forEach(b => b.onclick = () => { S.settings.version = b.dataset.k; saveSettings(); toast('Toleo: ' + ver().name); renderVersions(); });
    $('#rf').onclick = async () => { toast('Inatafuta…'); await Registry.refresh(); renderVersions(); };
  }

  /* ------------------------ MORE / ABOUT ------------------------ */
  function renderMore() {
    setTitle('Zaidi', APP.brand);
    view().innerHTML = `<div class="menu">
      <a href="#/topics"><i>🕊️</i>Mada za Kiroho</a>
      <a href="#/plan"><i>🗓️</i>Mpango wa Kusoma Biblia</a>
      <a href="#/versions"><i>📚</i>Matoleo ya Biblia</a>
      <a href="#/settings"><i>⚙️</i>Mipangilio &amp; Offline</a>
      <a href="#/saved?t=his"><i>🕘</i>Historia ya Kusoma</a>
      <a href="#" id="shareApp"><i>↗</i>Shiriki App hii</a>
      <a href="#/about"><i>✦</i>Kuhusu — Sky Tanzania Technology</a>
    </div>${brandFooter()}`;
    $('#shareApp').onclick = e => { e.preventDefault(); shareText('📖 Soma Biblia Takatifu kwa Kiswahili bure: ' + (NATIVE || location.protocol !== 'https:' ? APP.web : location.href.split('#')[0]) + '\nImeundwa na ' + APP.brand); };
  }
  function renderAbout() {
    setTitle('Kuhusu', APP.brand);
    view().innerHTML = `
      <section class="hero about">
        <div class="rays"></div><div class="emblem">${EMBLEM}</div>
        <h1>Biblia Takatifu</h1><p class="bless">Toleo ${NATIVE && NATIVE.version ? NATIVE.version() : APP.version} • Neno la Mungu kwa Kiswahili</p>
      </section>
      <div class="card brand-card">
        <small>Imeundwa na</small>
        <h2>SKY TANZANIA TECHNOLOGY</h2>
        <p>Teknolojia kwa utukufu wa Mungu na maendeleo ya jamii.</p>
        <div class="row-btns"><a class="btn gold" href="tel:${APP.phone}">📞 ${APP.phone}</a><a class="btn ghost" href="https://wa.me/${APP.wa}" target="_blank" rel="noopener">WhatsApp</a></div>
        <h4>Huduma zetu</h4>
        <ul class="svc"><li>Kutengeneza Websites &amp; Mobile Apps</li><li>Livestream, Picha &amp; Drone za matukio</li><li>Mfumo wa biashara — SALEMASTER</li><li>IT &amp; ICT Services</li><li>Graphics &amp; 3D Printing</li><li>Usimamizi wa Mitandao ya Kijamii</li><li>Mafunzo ya IT/ICT mtandaoni</li></ul>
      </div>
      ${Local.active ? `<h3 class="h">Maandiko</h3><div class="card src"><b>${esc(ver().name)}</b><small>${esc(ver().license)}</small></div>` : `<h3 class="h">Vyanzo vya Maandiko (Open APIs)</h3>
      ${Object.values(SOURCES).filter(s => s.site).map(s => `<a class="card src" href="${s.site}" target="_blank" rel="noopener"><b>${esc(s.name)}</b><small>${esc(s.note)}</small></a>`).join('')}`}
      <p class="small muted center">Haki za kila tafsiri ni za wamiliki wake. Leseni ya kila toleo inaonyeshwa chini ya kila sura.</p>
      ${brandFooter()}`;
  }
  function brandFooter() {
    return `<footer class="brand-foot"><div class="cross-sm">✝</div><p>Imeundwa kwa upendo na</p><b>SKY TANZANIA TECHNOLOGY</b><a href="tel:${APP.phone}">${APP.phone}</a></footer>`;
  }

  /* --------------------- VERSE IMAGE --------------------- */
  async function verseImage(text, ref) {
    const W = 1080, H = 1350;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    try { await Promise.all([document.fonts.load('600 60px "Cormorant Garamond"'), document.fonts.load('italic 40px "Cormorant Garamond"')]); } catch (e) { /* tumia font iliyopo */ }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1659'); g.addColorStop(0.55, '#160c33'); g.addColorStop(1, '#0b0620');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(W / 2, 250, 10, W / 2, 250, 700); rg.addColorStop(0, 'rgba(255,215,120,.45)'); rg.addColorStop(1, 'rgba(255,215,120,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2, 250); x.globalAlpha = 0.14; x.fillStyle = '#ffe4a0';
    for (let i = 0; i < 36; i++) { x.rotate(Math.PI / 18); x.beginPath(); x.moveTo(-6, 0); x.lineTo(6, 0); x.lineTo(0, 900); x.fill(); }
    x.restore();
    x.fillStyle = '#f3d27a'; x.fillRect(W / 2 - 9, 160, 18, 170); x.fillRect(W / 2 - 55, 205, 110, 18);
    x.strokeStyle = 'rgba(243,210,122,.55)'; x.lineWidth = 3; x.strokeRect(50, 50, W - 100, H - 100);
    x.textAlign = 'center'; x.fillStyle = '#fbf3dc';
    let size = text.length > 380 ? 40 : text.length > 240 ? 48 : text.length > 140 ? 56 : 64;
    let lines;
    for (;;) {
      x.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
      lines = wrap(x, '“' + text + '”', W - 220);
      if (lines.length * size * 1.3 < 720 || size < 30) break;
      size -= 4;
    }
    const lh = size * 1.3; let y = 420 + (720 - lines.length * lh) / 2 + size;
    lines.forEach(l => { x.fillText(l, W / 2, y); y += lh; });
    x.font = `italic 600 46px "Cormorant Garamond", Georgia, serif`; x.fillStyle = '#f3d27a';
    x.fillText('— ' + ref, W / 2, Math.min(y + 50, H - 190));
    x.font = '600 26px "Noto Serif", Georgia, serif'; x.fillStyle = 'rgba(251,243,220,.75)';
    x.fillText('BIBLIA TAKATIFU', W / 2, H - 125);
    x.font = '500 22px "Noto Serif", Georgia, serif'; x.fillStyle = 'rgba(243,210,122,.85)';
    x.fillText('SKY TANZANIA TECHNOLOGY • ' + APP.phone, W / 2, H - 88);
    const url = c.toDataURL('image/png');
    sheet(`<h3>🖼 Picha ya Mstari</h3><img class="vimg" src="${url}" alt="${esc(ref)}"><div class="row-btns"><a class="btn gold" id="imgSave" download="${esc(ref.replace(/[^\w]+/g, '-'))}.png" href="${url}">⬇ Pakua</a><button class="btn ghost" id="imgShare">↗ Shiriki</button><button class="btn ghost" onclick="closeSheet()">Funga</button></div>`, 'tall');
    if (NATIVE) $('#imgSave').onclick = e => { e.preventDefault(); NATIVE.saveImage(url, 'biblia-' + ref.replace(/[^\w]+/g, '-')); };
    $('#imgShare').onclick = async () => {
      if (NATIVE) { NATIVE.shareImage(url, '— ' + ref + signature); return; }
      try {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], 'biblia-mstari.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: ref + signature });
        else toast('Pakua picha kisha ishiriki WhatsApp');
      } catch (e) { /* ameghairi */ }
    };
  }
  function wrap(x, text, max) {
    const words = text.split(' '); const lines = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line);
    return lines;
  }

  /* ------------------------ EMBLEM ------------------------ */
  const EMBLEM = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
    <radialGradient id="eg" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff6d6"/><stop offset=".45" stop-color="#f3d27a" stop-opacity=".55"/><stop offset="1" stop-color="#f3d27a" stop-opacity="0"/></radialGradient>
    <linearGradient id="eg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c1"/><stop offset="1" stop-color="#c9961f"/></linearGradient></defs>
    <circle cx="60" cy="52" r="52" fill="url(#eg)"/>
    <g stroke="#f3d27a" stroke-opacity=".35" stroke-width="1.2">${Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return `<line x1="${60 + Math.cos(a) * 26}" y1="${52 + Math.sin(a) * 26}" x2="${60 + Math.cos(a) * 50}" y2="${52 + Math.sin(a) * 50}"/>`; }).join('')}</g>
    <rect x="55" y="16" width="10" height="66" rx="2" fill="url(#eg2)"/><rect x="38" y="32" width="44" height="10" rx="2" fill="url(#eg2)"/>
    <path d="M18 92 Q39 82 60 92 Q81 82 102 92 L102 104 Q81 94 60 104 Q39 94 18 104 Z" fill="#fbf3dc" stroke="#c9961f" stroke-width="1.5"/>
    <line x1="60" y1="92" x2="60" y2="104" stroke="#c9961f" stroke-width="1.5"/></svg>`;

  /* ------------------------ BOOT ------------------------ */
  window.closeSheet = closeSheet;
  // Kitufe cha nyuma cha Android: funga sheet/uchaguzi kwanza
  window.__nativeBack = () => {
    if ($('#sheet').classList.contains('open')) { closeSheet(); return true; }
    if (S.selected.size) { clearSelection(); return true; }
    if (speaking) { stopSpeech(); return true; }
    return false;
  };
  async function boot() {
    applySettings();
    $('#scrim').onclick = () => { closeSheet(); };
    $('#brandHome').onclick = () => go('#/home');
    $('#topSearch').onclick = () => go('#/search');
    window.addEventListener('hashchange', route);
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; const b = $('#installBtn'); if (b) b.classList.remove('hidden'); });
    $('#splash .emblem').innerHTML = EMBLEM;
    if (await Local.detect()) {
      // Toleo lenye leseni limo ndani ya app: hakuna API wala mtandao unaohitajika
      S.settings.version = Local.version.key; LS.set('settings', S.settings);
    } else net.detectProxy().then(() => Registry.refresh()).then(() => {
      if (!S.settings.version || !Registry.versions.some(v => v.key === S.settings.version)) { S.settings.version = Registry.defaultKey(); LS.set('settings', S.settings); }
      const r = document.body.dataset.route;
      if (r === 'home') loadVotd();
      if (r === 'read' && !S.chapter) route();
    }).catch(() => {});
    route();
    let seen = false; try { seen = sessionStorage.getItem('biblia.splash') === '1'; sessionStorage.setItem('biblia.splash', '1'); } catch (e) { /* */ }
    setTimeout(() => $('#splash').classList.add('gone'), seen ? 0 : 1400);
    if (NATIVE) document.documentElement.classList.add('native');
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    window.addEventListener('online', () => toast('Umeunganishwa na mtandao ✓'));
    window.addEventListener('offline', () => toast('Uko nje ya mtandao — sura ulizosoma zinapatikana'));
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
