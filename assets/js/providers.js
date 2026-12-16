/* =========================================================
   BIBLIA TAKATIFU — Vyanzo vya Biblia (Open Bible APIs)
   Imeundwa na SKY TANZANIA TECHNOLOGY
   ---------------------------------------------------------
   1. Free Use Bible API (HelloAO)  bible.helloao.org   — Biblia nzima, matoleo mengi ya Kiswahili, bila key
   2. getBible API v2               api.getbible.net    — Swahili (Agano Jipya), bila key
   3. bible-api.com                 bible-api.com       — Swahili (Agano Jipya) + mstari wa nasibu, bila key
   4. The Bible API (Netlify)       thebibleapi.netlify.app — Swahili + utafutaji wa maneno, bila key
   5. API.Bible (hiari)             rest.api.bible      — SUV, Habari Njema n.k. (inahitaji API key)
   ========================================================= */
(function (global) {
  'use strict';
  const { BOOKS, BY_ID, byEnglish } = global.BIBLE;

  const API = {
    helloao: 'https://bible.helloao.org',
    getbible: 'https://api.getbible.net/v2',
    bibleapi: 'https://bible-api.com',
    netlify: 'https://thebibleapi.netlify.app/.netlify/functions',
    apibible: 'https://rest.api.bible/v1'
  };

  const SOURCES = {
    helloao:  { name: 'Free Use Bible API (HelloAO)', site: 'https://bible.helloao.org', note: 'Biblia nzima • Bila key • Kiswahili matoleo kadhaa' },
    getbible: { name: 'getBible API v2', site: 'https://getbible.net', note: 'Agano Jipya • Public Domain' },
    bibleapi: { name: 'bible-api.com', site: 'https://bible-api.com', note: 'Agano Jipya • Public Domain • Mstari wa nasibu' },
    netlify:  { name: 'The Bible API', site: 'https://thebibleapi.netlify.app', note: 'Kiswahili • Utafutaji wa maneno' },
    apibible: { name: 'API.Bible', site: 'https://api.bible', note: 'SUV, Habari Njema n.k. • Inahitaji API key' }
  };

  const SW_LANGS = ['swh', 'swa', 'swc', 'sw'];
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('biblia.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('biblia.' + k, JSON.stringify(v)); } catch (e) { /* storage full */ } }
  };

  /* ------------------------- NET ------------------------- */
  const mem = new Map();
  const net = {
    proxy: null, // {ok:true, apibible:bool}
    async detectProxy() {
      try {
        const r = await timeoutFetch('proxy.php?ping=1', {}, 4000);
        const j = await r.json();
        this.proxy = j && j.ok ? j : null;
      } catch (e) { this.proxy = null; }
      return this.proxy;
    },
    viaProxy(url) { return 'proxy.php?u=' + encodeURIComponent(url); },
    async json(url, opt = {}) {
      if (mem.has(url)) return mem.get(url);
      const p = (async () => {
        let res, err;
        if (!opt.proxyOnly) {
          try {
            res = await timeoutFetch(url, { headers: opt.headers || {} }, opt.timeout || 20000);
          } catch (e) { err = e; }
        }
        if ((!res || (!res.ok && res.status !== 404)) && this.proxy) {
          try { res = await timeoutFetch(this.viaProxy(url), {}, opt.timeout || 30000); } catch (e) { err = e; }
        }
        if (!res) throw err || new Error('Mtandao haupatikani');
        if (!res.ok) { const e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
        return res.json();
      })();
      mem.set(url, p);
      p.catch(() => mem.delete(url));
      return p;
    }
  };

  function timeoutFetch(url, init, ms) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    return fetch(url, Object.assign({}, init, { signal: ctl.signal })).finally(() => clearTimeout(t));
  }

  /* --------------------- NORMALIZERS --------------------- */
  // Muundo wa ndani: { items:[{type:'heading',text}|{type:'verse',n,segs:[{t,red,poem,br,note}]}], footnotes:{id:text}, audio, copyright }
  function normHelloAO(json) {
    const ch = json.chapter || {};
    const items = [];
    const footnotes = {};
    (ch.footnotes || []).forEach(f => { footnotes[f.noteId] = f.text; });
    (ch.content || []).forEach(it => {
      if (!it) return;
      if (it.type === 'heading') items.push({ type: 'heading', text: flat(it.content) });
      else if (it.type === 'hebrew_subtitle') items.push({ type: 'subtitle', text: flat(it.content) });
      else if (it.type === 'verse') {
        const segs = [];
        (it.content || []).forEach(c => {
          if (typeof c === 'string') segs.push({ t: c });
          else if (c && typeof c.text === 'string') segs.push({ t: c.text, red: !!c.wordsOfJesus, poem: c.poem || 0 });
          else if (c && c.noteId != null) segs.push({ note: c.noteId });
          else if (c && c.lineBreak) segs.push({ br: true });
          else if (c && c.heading) segs.push({ head: String(c.heading) });
        });
        items.push({ type: 'verse', n: it.number, segs });
      }
    });
    let audio = null;
    const al = json.thisChapterAudioLinks;
    if (al && typeof al === 'object') { const k = Object.keys(al)[0]; if (k) audio = al[k]; }
    return { items, footnotes, audio };
  }
  function flat(c) {
    if (!c) return '';
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.map(flat).join(' ').replace(/\s+/g, ' ').trim();
    if (typeof c.text === 'string') return c.text;
    return '';
  }
  function normSimple(verses) {
    return {
      items: (verses || []).map((v, i) => {
        if (typeof v === 'string') return { type: 'verse', n: i + 1, segs: [{ t: v }] };
        return { type: 'verse', n: +(v.verse || v.number || v.verse_nr || i + 1), segs: [{ t: String(v.text || '').trim() }] };
      }),
      footnotes: {}
    };
  }
  function parseApiBibleHtml(html) {
    const doc = new DOMParser().parseFromString('<div id="r">' + html + '</div>', 'text/html');
    const root = doc.getElementById('r');
    const items = [];
    let cur = null;
    const walk = (node, red) => {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) {
          const t = n.textContent;
          if (cur && t) cur.segs.push({ t, red });
        } else if (n.nodeType === 1) {
          const cls = n.getAttribute('class') || '';
          if (n.hasAttribute('data-number') && /\bv\b/.test(cls)) {
            cur = { type: 'verse', n: +n.getAttribute('data-number'), segs: [] };
            items.push(cur);
          } else if (/\b(note|f|x)\b/.test(cls)) {
            /* ruka maelezo ya chini */
          } else walk(n, red || /\bwj\b/.test(cls));
        }
      });
    };
    Array.from(root.children).forEach(p => {
      const cls = p.getAttribute('class') || '';
      if (/^(s\d?|ms\d?|mr|d|sp|qa|r)$/.test(cls.split(' ')[0])) {
        const t = p.textContent.trim();
        if (t) items.push({ type: 'heading', text: t });
      } else {
        if (cur) cur.segs.push({ br: false });
        walk(p, false);
      }
    });
    return { items: items.filter(i => i.type !== 'verse' || i.segs.some(s => s.t && s.t.trim())), footnotes: {} };
  }

  /* ------------------------ PROVIDERS ------------------------ */
  const P = {};

  // 1) HelloAO — Free Use Bible API
  P.helloao = {
    async discover() {
      const j = await net.json(API.helloao + '/api/available_translations.json');
      return (j.translations || [])
        .filter(t => SW_LANGS.includes(String(t.language || '').toLowerCase()))
        .map(t => ({
          key: 'helloao:' + t.id, provider: 'helloao', id: t.id,
          name: t.name || t.englishName || t.id,
          short: t.shortName || t.id,
          english: t.englishName || '',
          books: t.numberOfBooks || 0,
          full: (t.numberOfBooks || 0) >= 66,
          license: t.licenseUrl || '', website: t.website || '',
          lang: t.language
        }))
        .sort((a, b) => b.books - a.books);
    },
    async books(v) {
      const j = await net.json(`${API.helloao}/api/${encodeURIComponent(v.id)}/books.json`);
      return (j.books || []).map(b => b.id).filter(id => BY_ID[id]);
    },
    async chapter(v, book, ch) {
      const j = await net.json(`${API.helloao}/api/${encodeURIComponent(v.id)}/${book}/${ch}.json`);
      return normHelloAO(j);
    },
    fullUrl(v) { return `${API.helloao}/api/${encodeURIComponent(v.id)}/complete.json`; },
    parseFull(j) {
      const out = {};
      (j.books || []).forEach(b => {
        if (!BY_ID[b.id]) return;
        out[b.id] = {};
        (b.chapters || []).forEach(c => {
          const chJson = c.chapter ? c : { chapter: c };
          const n = chJson.chapter.number;
          out[b.id][n] = normHelloAO(chJson);
        });
      });
      return out;
    }
  };

  // 2) getBible v2
  P.getbible = {
    async discover() {
      const j = await net.json(API.getbible + '/translations.json');
      const list = Array.isArray(j) ? j : Object.values(j || {});
      return list.filter(t => t && (String(t.lang).toLowerCase() === 'sw' || /swahili|kiswahili/i.test(t.language || '')))
        .map(t => ({
          key: 'getbible:' + t.abbreviation, provider: 'getbible', id: t.abbreviation,
          name: (t.translation || 'Swahili') + (t.abbreviation === 'swahili' ? ' — Agano Jipya' : ''),
          short: String(t.abbreviation || '').toUpperCase().slice(0, 8), books: 27, full: false,
          license: t.distribution_license || 'Public Domain', website: 'https://getbible.net'
        }));
    },
    async books(v) {
      const j = await net.json(`${API.getbible}/${v.id}/books.json`);
      const list = Array.isArray(j) ? j : Object.values(j || {});
      return list.map(b => BOOKS[(+b.nr || +b.book_nr) - 1]).filter(Boolean).map(b => b.id);
    },
    async chapter(v, book, ch) {
      const j = await net.json(`${API.getbible}/${v.id}/${BY_ID[book].nr}/${ch}.json`);
      return normSimple(j.verses);
    },
    fullUrl(v) { return `${API.getbible}/${v.id}.json`; },
    parseFull(j) {
      const out = {};
      const books = Array.isArray(j.books) ? j.books : Object.values(j.books || {});
      books.forEach(b => {
        const bk = BOOKS[(+b.nr || +b.book_nr) - 1]; if (!bk) return;
        out[bk.id] = {};
        const chs = Array.isArray(b.chapters) ? b.chapters : Object.values(b.chapters || {});
        chs.forEach(c => { out[bk.id][+c.chapter] = normSimple(c.verses); });
      });
      return out;
    }
  };

  // 3) bible-api.com
  P.bibleapi = {
    async books(v) {
      const j = await net.json(`${API.bibleapi}/data/${v.id}`);
      return (j.books || []).map(b => String(b.id).toUpperCase()).filter(id => BY_ID[id]);
    },
    async chapter(v, book, ch) {
      const j = await net.json(`${API.bibleapi}/data/${v.id}/${book}/${ch}`);
      return normSimple(j.verses);
    },
    async random(v) {
      const j = await fetch(`${API.bibleapi}/data/${v.id}/random/NT`).then(r => r.json());
      const r = j.random_verse || j;
      return { book: String(r.book_id).toUpperCase(), chapter: +r.chapter, verse: +r.verse, text: String(r.text || '').trim() };
    }
  };

  // 4) The Bible API (Netlify)
  P.netlify = {
    async books(v) {
      const j = await net.json(`${API.netlify}/getBooks?translation=${v.id}`);
      if (j.translation && j.translation !== v.id) throw new Error('Toleo halipatikani');
      return (j.books || []).map(b => byEnglish(b.name || b.book || b)).filter(Boolean).map(b => b.id);
    },
    async chapter(v, book, ch) {
      const j = await net.json(`${API.netlify}/getChapter?book=${encodeURIComponent(BY_ID[book].en)}&chapter=${ch}&translation=${v.id}`);
      if (j.translation && j.translation !== v.id) throw Object.assign(new Error('Kitabu hakipo'), { status: 404 });
      return normSimple(j.verses || j.text || []);
    },
    async search(v, q, limit = 100) {
      const j = await net.json(`${API.netlify}/search?q=${encodeURIComponent(q)}&limit=${limit}&translation=${v.id}`);
      const arr = j.results || j.matches || j.verses || [];
      return arr.map(r => {
        const b = byEnglish(r.book || r.book_name || '');
        return b ? { book: b.id, chapter: +r.chapter, verse: +r.verse, text: String(r.text || '').trim() } : null;
      }).filter(Boolean);
    },
    async verseOfDay(v) {
      const j = await net.json(`${API.netlify}/verseOfDay?translation=${v.id}`);
      const b = byEnglish(j.book || '');
      return b ? { book: b.id, chapter: +j.chapter, verse: +j.verse, text: String(j.text || '').trim() } : null;
    }
  };

  // 5) API.Bible (hiari — inahitaji key; inapitia proxy.php ili key isionekane)
  P.apibible = {
    headers() { const k = LS.get('apibibleKey', ''); return k ? { 'api-key': k } : {}; },
    enabled() { return !!(LS.get('apibibleKey', '') || (net.proxy && net.proxy.apibible)); },
    req(path) {
      const url = API.apibible + path;
      if (net.proxy && net.proxy.apibible) return net.json('proxy.php?apibible=' + encodeURIComponent(path), { proxyOnly: false, headers: {} });
      return net.json(url, { headers: this.headers() });
    },
    async discover() {
      if (!this.enabled()) return [];
      const lists = await Promise.allSettled(['swh', 'swa', 'swc'].map(l => this.req('/bibles?language=' + l)));
      const seen = new Set(); const out = [];
      lists.forEach(r => (r.status === 'fulfilled' ? (r.value.data || []) : []).forEach(b => {
        if (seen.has(b.id)) return; seen.add(b.id);
        out.push({ key: 'apibible:' + b.id, provider: 'apibible', id: b.id,
          name: b.nameLocal || b.name, short: b.abbreviationLocal || b.abbreviation || 'API', books: 66,
          full: true, license: b.copyright || '', website: 'https://api.bible', english: b.name });
      }));
      return out;
    },
    async books(v) {
      const j = await this.req(`/bibles/${v.id}/books`);
      return (j.data || []).map(b => b.id).filter(id => BY_ID[id]);
    },
    async chapter(v, book, ch) {
      const j = await this.req(`/bibles/${v.id}/chapters/${book}.${ch}?content-type=html&include-notes=false&include-titles=true&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false`);
      const d = j.data || {};
      const out = parseApiBibleHtml(d.content || '');
      out.copyright = d.copyright || '';
      return out;
    }
  };

  // 6) Biblia iliyo NDANI ya app (assets/bible/bible.json) — mf. Swahili Revised Union Version
  //    yenye leseni. Faili likiwepo, app inatumia toleo hili PEKEE na inafanya kazi bila mtandao.
  P.local = {
    data: null,
    url: 'assets/bible/bible.json',
    datUrl: 'assets/bible/bible.dat',   // gzip + XOR (tools/import_bible.py --protect)
    KEY: 'SKY-TANZANIA-TECHNOLOGY::BIBLIA-TAKATIFU',
    async readDat(res) {
      const buf = new Uint8Array(await res.arrayBuffer());
      const k = new TextEncoder().encode(this.KEY);
      for (let i = 0; i < buf.length; i++) buf[i] ^= k[i % k.length];
      const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      return JSON.parse(await new Response(stream).text());
    },
    async books() {
      return BOOKS.map(b => b.id).filter(id => this.data && this.data.books[id]);
    },
    async chapter(v, book, ch) {
      const out = this.build(book, ch);
      if (!out) throw Object.assign(new Error('Haipo'), { status: 404 });
      return out;
    },
    build(book, ch) {
      const b = this.data && this.data.books[book];
      const verses = b && b[ch - 1];
      if (!verses) return null;
      const heads = (this.data.headings || {})[book + '.' + ch] || {};
      const items = [];
      verses.forEach((t, i) => {
        if (t == null) return;
        const n = i + 1;
        if (heads[n]) items.push({ type: 'heading', text: heads[n] });
        items.push({ type: 'verse', n, segs: [{ t: String(t) }] });
      });
      return { items, footnotes: {}, copyright: this.data.meta.copyright || '' };
    },
    all() {
      const out = {};
      Object.keys(this.data.books).forEach(bk => {
        if (!BY_ID[bk]) return;
        out[bk] = {};
        this.data.books[bk].forEach((_, i) => { const c = this.build(bk, i + 1); if (c) out[bk][i + 1] = c; });
      });
      return out;
    }
  };

  const Local = {
    active: false,
    version: null,
    async detect() {
      try {
        let j = null;
        if ('DecompressionStream' in global) {
          try {
            const d = await timeoutFetch(P.local.datUrl, { cache: 'no-cache' }, 8000);
            if (d.ok) j = await P.local.readDat(d);
          } catch (e) { j = null; }
        }
        if (!j) {
          const r = await timeoutFetch(P.local.url, { cache: 'no-cache' }, 8000);
          if (!r.ok) return false;
          j = await r.json();
        }
        if (!j || !j.meta || !j.books || !Object.keys(j.books).length) return false;
        P.local.data = j;
        const m = j.meta;
        const count = Object.keys(j.books).filter(id => BY_ID[id]).length;
        this.version = {
          key: 'local:' + (m.id || 'bible'), provider: 'local', id: m.id || 'bible',
          name: m.name || 'Biblia Takatifu', short: m.short || 'BIBLIA', english: m.english || '',
          books: count, full: count >= 66, license: m.copyright || '', website: m.website || ''
        };
        SOURCES.local = { name: m.publisher || 'Imo ndani ya app', site: m.website || '', note: 'Inafanya kazi bila mtandao' };
        Registry.versions = [this.version];
        this.active = true;
        return true;
      } catch (e) { return false; }
    }
  };

  /* ----------------------- REGISTRY ----------------------- */
  const SEED = [
    { key: 'getbible:swahili', provider: 'getbible', id: 'swahili', name: 'Swahili — Agano Jipya', short: 'SWNT', books: 27, full: false, license: 'Public Domain', website: 'https://getbible.net' },
    { key: 'bibleapi:swahili', provider: 'bibleapi', id: 'swahili', name: 'Swahili Bible (bible-api.com)', short: 'SWB', books: 26, full: false, license: 'Public Domain', website: 'https://bible-api.com' },
    { key: 'netlify:swahili', provider: 'netlify', id: 'swahili', name: 'Swahili Bible (The Bible API)', short: 'TBA', books: 27, full: false, license: '', website: 'https://thebibleapi.netlify.app' }
  ];

  const Registry = {
    versions: LS.get('versions', SEED),
    bookCache: {},
    async refresh() {
      if (Local.active) return this.versions;
      const found = await Promise.allSettled([P.helloao.discover(), P.getbible.discover(), P.apibible.discover()]);
      const list = [];
      found.forEach(r => { if (r.status === 'fulfilled') list.push(...r.value); });
      const keys = new Set(list.map(v => v.key));
      SEED.forEach(s => { if (!keys.has(s.key)) list.push(s); });
      // Toleo kamili (vitabu 66) liwe la kwanza
      list.sort((a, b) => (b.full - a.full) || (b.books - a.books) || (a.provider === 'helloao' ? -1 : 1));
      if (list.length) { this.versions = list; LS.set('versions', list); }
      return this.versions;
    },
    get(key) { return this.versions.find(v => v.key === key) || this.versions[0]; },
    defaultKey() { const f = this.versions.find(v => v.full) || this.versions[0]; return f.key; },
    async books(v) {
      if (this.bookCache[v.key]) return this.bookCache[v.key];
      const cached = LS.get('books.' + v.key, null);
      try {
        const ids = await P[v.provider].books(v);
        if (ids && ids.length) { this.bookCache[v.key] = ids; LS.set('books.' + v.key, ids); return ids; }
      } catch (e) { if (cached) return (this.bookCache[v.key] = cached); }
      if (cached) return (this.bookCache[v.key] = cached);
      // Ikishindikana: kisia kutokana na idadi ya vitabu
      return v.full ? BOOKS.map(b => b.id) : BOOKS.filter(b => b.testament === 'AJ').map(b => b.id);
    },
    async chapter(v, book, ch) {
      const off = await Offline.chapter(v, book, ch);
      if (off) return off;
      return P[v.provider].chapter(v, book, ch);
    },
    source(v) { return SOURCES[v.provider]; },
    canDownload(v) { return !Local.active && !!P[v.provider].fullUrl; }
  };

  /* ---------------- OFFLINE (Biblia nzima) ---------------- */
  const OFF_CACHE = 'biblia-offline-v1';
  const Offline = {
    loaded: {},      // key -> parsed {BOOK:{ch:normalized}}
    index: {},       // key -> [{b,c,v,t}]
    has(v) { return v.provider === 'local' || !!LS.get('offline', {})[v.key]; },
    async download(v, onProgress) {
      const url = P[v.provider].fullUrl(v);
      let res;
      try { res = await fetch(url); } catch (e) { res = null; }
      if ((!res || !res.ok) && net.proxy) res = await fetch(net.viaProxy(url));
      if (!res || !res.ok) throw new Error('Imeshindikana kupakua');
      const total = +res.headers.get('content-length') || 0;
      const reader = res.body && res.body.getReader ? res.body.getReader() : null;
      let text;
      if (reader) {
        const chunks = []; let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value); got += value.length;
          onProgress && onProgress(got, total);
        }
        const blob = new Blob(chunks, { type: 'application/json' });
        text = await blob.text();
      } else text = await res.text();
      const json = JSON.parse(text);
      if ('caches' in global) {
        const c = await caches.open(OFF_CACHE);
        await c.put(url, new Response(text, { headers: { 'Content-Type': 'application/json' } }));
      }
      this.loaded[v.key] = P[v.provider].parseFull(json);
      const off = LS.get('offline', {}); off[v.key] = { at: Date.now(), size: text.length }; LS.set('offline', off);
      return true;
    },
    async load(v) {
      if (this.loaded[v.key]) return this.loaded[v.key];
      if (v.provider === 'local') return (this.loaded[v.key] = P.local.all());
      if (!this.has(v) || !('caches' in global)) return null;
      const c = await caches.open(OFF_CACHE);
      const r = await c.match(P[v.provider].fullUrl(v));
      if (!r) return null;
      this.loaded[v.key] = P[v.provider].parseFull(await r.json());
      return this.loaded[v.key];
    },
    async chapter(v, book, ch) {
      if (v.provider === 'local') return P.local.build(book, ch);
      if (!this.has(v)) return null;
      const d = await this.load(v);
      return d && d[book] && d[book][ch] ? d[book][ch] : null;
    },
    async remove(v) {
      if ('caches' in global) { const c = await caches.open(OFF_CACHE); await c.delete(P[v.provider].fullUrl(v)); }
      delete this.loaded[v.key]; delete this.index[v.key];
      const off = LS.get('offline', {}); delete off[v.key]; LS.set('offline', off);
    },
    async search(v, q, limit = 300) {
      const d = await this.load(v);
      if (!d) return null;
      if (!this.index[v.key]) {
        const idx = [];
        BOOKS.forEach(b => {
          const chs = d[b.id]; if (!chs) return;
          Object.keys(chs).sort((a, z) => a - z).forEach(c => {
            chs[c].items.forEach(it => {
              if (it.type === 'verse') idx.push({ b: b.id, c: +c, v: it.n, t: it.segs.map(s => s.t || '').join('').replace(/\s+/g, ' ').trim() });
            });
          });
        });
        this.index[v.key] = idx;
      }
      const words = fold(q).split(/\s+/).filter(Boolean);
      const out = [];
      for (const r of this.index[v.key]) {
        const f = fold(r.t);
        if (words.every(w => f.includes(w))) { out.push({ book: r.b, chapter: r.c, verse: r.v, text: r.t }); if (out.length >= limit) break; }
      }
      return out;
    }
  };
  function fold(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  global.BibleData = { API, SOURCES, P, net, Registry, Offline, Local, LS, fold };
})(window);
