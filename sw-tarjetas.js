/* Service worker de la app Esencia (index.html): permite instalarla y abrirla aunque falle la señal.
   - La app (index.html) se pide primero a internet para tener siempre la última versión; sin señal, se abre la guardada.
   - Librerías (html2canvas, lector de texto), íconos y fotos se guardan la primera vez y se reutilizan.
   - Tu hoja de Google (pedidos, precios, guardar descripción) NUNCA se guarda aquí: siempre va directo a internet.
   Si cambias este archivo, sube el número de VERSION. */
const VERSION = 'esencia-v2';
const BASE = ['./index.html', './manifest-tarjetas.json', './iconos/icono-192.png', './iconos/icono-512.png', './iconos/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return;      // datos de tu hoja: siempre en vivo
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('.html'))) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copia)); } return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  const guardable = url.origin === location.origin || /(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|tessdata\.projectnaptha\.com|perfumes-puebla\.netlify\.app)$/.test(url.hostname);
  if (!guardable) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(req).then(g => {
    const red = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => g);
    return g || red;
  })));
});
