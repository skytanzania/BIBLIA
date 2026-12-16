/* =========================================================
   BIBLIA TAKATIFU — Service Worker (Offline)
   © SKY TANZANIA TECHNOLOGY
   ========================================================= */
const VERSION = 'v1.2.0';
const SHELL = 'biblia-shell-' + VERSION;
const APIC = 'biblia-api-v1';
const FONTS = 'biblia-fonts-v1';

const SHELL_FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'assets/css/app.css', 'assets/css/fonts.css',
  'assets/fonts/cormorant-garamond-latin-500-italic.woff2',
  'assets/fonts/cormorant-garamond-latin-500-normal.woff2',
  'assets/fonts/cormorant-garamond-latin-600-italic.woff2',
  'assets/fonts/cormorant-garamond-latin-600-normal.woff2',
  'assets/fonts/cormorant-garamond-latin-700-normal.woff2',
  'assets/fonts/noto-serif-latin-400-italic.woff2',
  'assets/fonts/noto-serif-latin-400-normal.woff2',
  'assets/fonts/noto-serif-latin-600-normal.woff2',
  'assets/fonts/nunito-sans-latin-400-normal.woff2',
  'assets/fonts/nunito-sans-latin-600-normal.woff2',
  'assets/fonts/nunito-sans-latin-700-normal.woff2',

  'assets/js/books.js', 'assets/js/content.js', 'assets/js/providers.js', 'assets/js/app.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/maskable-512.png'
];

const API_HOSTS = ['bible.helloao.org', 'api.getbible.net', 'bible-api.com', 'thebibleapi.netlify.app', 'rest.api.bible'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('biblia-shell-') && k !== SHELL).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

function isFull(url) {
  // Faili kubwa za Biblia nzima zinahifadhiwa na app yenyewe (biblia-offline-v1)
  return /\/complete\.json$/.test(url.pathname) || (url.hostname === 'api.getbible.net' && /^\/v2\/[^/]+\.json$/.test(url.pathname) && !/translations|checksum/.test(url.pathname));
}
function isVolatile(url) {
  // Orodha na vitu vinavyobadilika — jaribu mtandao kwanza
  return /available_translations|translations\.json|books\.json|getBooks|\/random|search|verseOfDay|\/bibles(\?|$)/.test(url.pathname + url.search)
    || (url.hostname === 'bible-api.com' && /^\/data\/[^/]+\/?$/.test(url.pathname));
}

async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) c.put(req, res.clone());
  return res;
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res && res.ok) c.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await c.match(req);
    if (hit) return hit;
    throw e;
  }
}
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (API_HOSTS.includes(url.hostname)) {
    if (isFull(url)) return; // ruhusu ipite moja kwa moja
    e.respondWith(isVolatile(url) ? networkFirst(req, APIC) : cacheFirst(req, APIC));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req, FONTS));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('proxy.php')) {
      if (/ping=1/.test(url.search) || /complete\.json/.test(decodeURIComponent(url.search))) return;
      e.respondWith(networkFirst(req, APIC));
      return;
    }
    if (/\/assets\/bible\/bible\.(json|dat)$/.test(url.pathname)) {
      e.respondWith(networkFirst(req, SHELL));
      return;
    }
    if (req.mode === 'navigate') {
      e.respondWith(fetch(req).then(res => { caches.open(SHELL).then(c => c.put('index.html', res.clone())); return res; })
        .catch(() => caches.match('index.html')));
      return;
    }
    e.respondWith(staleWhileRevalidate(req, SHELL));
  }
});
