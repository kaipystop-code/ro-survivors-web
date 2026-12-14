// generado por game/pwa-plugin.ts: no editar a mano
// SHELL, ASSETS, RELEASE y PRECACHE se rellenan al servir o publicar el juego (scripts/precache.py): no guardes aquí sus valores
const SHELL = 'ro-shell-0054dd5ca1fb';
const ASSETS = 'ro-assets-4d7eee1a28e1';
const FONTS = 'ro-fonts';
// versión de release.json: la página solo avisa al jugador cuando cambia
const RELEASE = "1.7.0";
const PRECACHE = JSON.parse(atob('W1siYXBwLWljb25zL2FwcC1yby0xOTIucG5nIiwzMDk5NF0sWyJhcHAtaWNvbnMvYXBwLXJvLTUxMi5wbmciLDEzNzY1NF0sWyJhcHAtaWNvbnMvYXBwLXJvLWFwcGxlLTE4MC5wbmciLDI0NTkxXSxbImFwcC1pY29ucy9hcHAtcm8tbWFza2FibGUtNTEyLnBuZyIsMTA4MDc3XSxbImFwcC1pY29ucy9mYXZpY29uLXJvLTY0LnBuZyIsNTAwOV0sWyJhcHAtbWFuaWZlc3QuanNvbiIsNjY1XSxbImF1dG9wbGF5LmpzIiwxNzA5NDNdLFsiYnVpbGQvQml0bWFwRm9udC1CMk1JcTU2Ti5qcyIsMTMzNjRdLFsiYnVpbGQvQ2FudmFzUG9vbC1iTHFEV2JVcS5qcyIsNzg2Ml0sWyJidWlsZC9DYW52YXNSZW5kZXJlci1DVnRIbWk2WS5qcyIsMTg4MjddLFsiYnVpbGQvRmlsdGVyLUNkZ0hZVTB6LmpzIiwxMTMxXSxbImJ1aWxkL1JlbmRlclRhcmdldFN5c3RlbS1ERnZocDVkdC5qcyIsNTQyMjRdLFsiYnVpbGQvVGV4dFN0eWxlLUNLOU1LN3ZPLmpzIiwyMjE1Ml0sWyJidWlsZC9XZWJHTFJlbmRlcmVyLURqYVpWUGpNLmpzIiw3NDE4OV0sWyJidWlsZC9XZWJHUFVSZW5kZXJlci1Ea3d3a1ZfUy5qcyIsNTY3NzZdLFsiYnVpbGQvYnJvd3NlckFsbC0xUVFzaUF6Ry5qcyIsNDQ0NTVdLFsiYnVpbGQvZ2V0UG8yVGV4dHVyZUZyb21Tb3VyY2UtQmlIdzA1YmsuanMiLDcwMF0sWyJidWlsZC9nZXRUZXhlbFJhbmdlUmVjdHMtRDY0RmZUZVQuanMiLDEwNTYyXSxbImJ1aWxkL21haW4tQjVmUFpIMU0uanMiLDE5ODI2NDFdLFsiYnVpbGQvbWFpbi1oT2NPNnB6dS5jc3MiLDI1NDU4MV0sWyJidWlsZC9zb3VsX2xpbmtlci1KSTdfWnpGdy5qcyIsMzMxNzg3NF0sWyJidWlsZC90YWxlbnRzLUMzcWdlYTAzLmpzIiw5NjE2XSxbImJ1aWxkL3dlYndvcmtlckFsbC1DS09QTk5uVi5qcyIsMTU1MDJdLFsiaW5kZXguaHRtbCIsNTEzODNdLFsicmVsZWFzZS5qc29uIiw5Nzg5XSxbInNhdmUtY29kZS11aS5qcyIsNzE3MV0sWyJzYXZlLWNvZGUuanMiLDU0MzRdLFsic2F2ZS1oaXN0b3J5LmpzIiwxODM1XSxbInNhdmUtdHJhbnNmZXIuY3NzIiwzNjgxXSxbInNhdmUtdHJhbnNmZXIuanMiLDI2Mjg3XSxbInN0YW5kYWxvbmUtYWR2YW5jZWQtb3V0Zml0cy5qcyIsNTc5XSxbInN0YW5kYWxvbmUtYWR2YW5jZWQtcHJvZ3Jlc3Npb24uanMiLDU1NV0sWyJzdGFuZGFsb25lLWFkdmFuY2VkLXNraWxsLW5hbWVzLmpzIiwyODQ2XSxbInN0YW5kYWxvbmUtYWR2YW5jZWQtc2tpbGxzLmpzIiw1NTU3N10sWyJzdGFuZGFsb25lLWFudC1oZWxsLmpzIiw5ODg2XSxbInN0YW5kYWxvbmUtYXdha2VuaW5nLmpzIiwyMDA0XSxbInN0YW5kYWxvbmUtYmF0dGxlLWNvbnRyb2xzLmpzIiwxMzIxM10sWyJzdGFuZGFsb25lLWJpb2xhYi1hdXJhLmpzIiwzMTk0XSxbInN0YW5kYWxvbmUtYm9zcy1mdXJ5LmpzIiw0NjU5XSxbInN0YW5kYWxvbmUtYm9zcy1zdW1tb25zLmpzIiwxNjQwXSxbInN0YW5kYWxvbmUtY2FyZC10cmlnZ2Vycy5qcyIsNTk5XSxbInN0YW5kYWxvbmUtY2hhdC1rZXlib2FyZC5qcyIsMjM1N10sWyJzdGFuZGFsb25lLWNvbnRlbnQuY3NzIiwxMjc2MV0sWyJzdGFuZGFsb25lLWNvbnRlbnQuanMiLDE3ODMyXSxbInN0YW5kYWxvbmUtZmFsY29uLmpzIiw2ODEwXSxbInN0YW5kYWxvbmUtZ2Vhci1zY29yZS5qcyIsNDkyM10sWyJzdGFuZGFsb25lLWdlZmZlbi1kdW5nZW9uLmpzIiw2MTM1XSxbInN0YW5kYWxvbmUtZ2xhc3QtaGVpbS1zdG9yeS5qcyIsMjE1NzBdLFsic3RhbmRhbG9uZS1nbGFzdC1oZWltLmpzIiwyMDY1XSxbInN0YW5kYWxvbmUtaXRlbS1wYWdlcy5qcyIsMjE3M10sWyJzdGFuZGFsb25lLWpld2VsZXIuanMiLDU4NjRdLFsic3RhbmRhbG9uZS1sYWJ5cmludGguanMiLDMxMjldLFsic3RhbmRhbG9uZS1taXJyb3ItaW1hZ2UuanMiLDg1MDddLFsic3RhbmRhbG9uZS1uZXdzLmpzIiw0MzQ4XSxbInN0YW5kYWxvbmUtb3JjLXZpbGxhZ2UuanMiLDI3MDldLFsic3RhbmRhbG9uZS1wYXJ0eS1jaGF0LmpzIiwxMDExNV0sWyJzdGFuZGFsb25lLXBhcnR5LWNsaWVudC5qcyIsMTQ5ODFdLFsic3RhbmRhbG9uZS1wYXJ0eS1jb21iYXQuanMiLDM2ODhdLFsic3RhbmRhbG9uZS1wYXJ0eS1jb25maWcuanNvbiIsNzJdLFsic3RhbmRhbG9uZS1wYXJ0eS1oZWFsaW5nLmpzIiwzNTgyXSxbInN0YW5kYWxvbmUtcGFydHktaW52aXRlLmpzIiwxNzc0XSxbInN0YW5kYWxvbmUtcGFydHktbG9vdC1mZWVkLmpzIiwxNTM0XSxbInN0YW5kYWxvbmUtcGFydHktcGlja2VyLXRhcHMuanMiLDIyMjhdLFsic3RhbmRhbG9uZS1wYXJ0eS1wcm90b2NvbC5qcyIsMTAwMjldLFsic3RhbmRhbG9uZS1wYXJ0eS11aS5qcyIsMTg4MjddLFsic3RhbmRhbG9uZS1wYXJ0eS13aW5kb3cuanMiLDEwMTY1XSxbInN0YW5kYWxvbmUtcGFydHkuY3NzIiwzMDYzNV0sWyJzdGFuZGFsb25lLXByZXNldHMuanMiLDM1MjVdLFsic3RhbmRhbG9uZS1weXJhbWlkLXBsYXllci5qcyIsNDI5M10sWyJzdGFuZGFsb25lLXB5cmFtaWQtc3RhdHVzLmpzIiw2MzQwXSxbInN0YW5kYWxvbmUtcHlyYW1pZC5qcyIsMTEwMzNdLFsic3RhbmRhbG9uZS1zcGxhc2guY3NzIiw1MTI2XSxbInN0YW5kYWxvbmUtc3RhZ2Utc3RhdGUuanMiLDYwMjldLFsic3RhbmRhbG9uZS10b3dlci1ydW50aW1lLmpzIiw0MTQxXSxbInN0YW5kYWxvbmUtdG93ZXIuanMiLDEyMjk3XSxbInN0YW5kYWxvbmUtdG93bi1jYW1lcmEuanMiLDYxODhdLFsic3RhbmRhbG9uZS10b3duLWNhcHRhaW4uanMiLDM2NTRdLFsic3RhbmRhbG9uZS10b3duLWNoYXQtZmVlZC5qcyIsNjk1M10sWyJzdGFuZGFsb25lLXRvd24tY2hhdC1wcm90b2NvbC5qcyIsNTIzMV0sWyJzdGFuZGFsb25lLXRvd24tY2hhdC5qcyIsODM0N10sWyJzdGFuZGFsb25lLXRvd24tY29uZmlnLmpzb24iLDQ0OF0sWyJzdGFuZGFsb25lLXRvd24taW5zcGVjdC1wcm90b2NvbC5qcyIsNTMxMV0sWyJzdGFuZGFsb25lLXRvd24taW5zcGVjdC5qcyIsNDY4Ml0sWyJzdGFuZGFsb25lLXRvd24tbW90aW9uLmpzIiwzNDg0XSxbInN0YW5kYWxvbmUtdG93bi1uZXR3b3JrLmpzIiwxNDIxNV0sWyJzdGFuZGFsb25lLXRvd24tcGFydHktcHJvdG9jb2wuanMiLDEyNzddLFsic3RhbmRhbG9uZS10b3duLXBhcnR5LmpzIiw5NTAwXSxbInN0YW5kYWxvbmUtdG93bi1wcm90b2NvbC5qcyIsOTIwNF0sWyJzdGFuZGFsb25lLXRvd24tcXVpY2stcGFydHkuanMiLDEzMTQ4XSxbInN0YW5kYWxvbmUtdG93bi1yb29tcy1jbGllbnQuanMiLDc1NzVdLFsic3RhbmRhbG9uZS10b3duLXJvb21zLmNzcyIsNTg5OV0sWyJzdGFuZGFsb25lLXRvd24tcm9vbXMuanMiLDE3MjE5XSxbInN0YW5kYWxvbmUtdG93bi1zZXJ2aWNlcy5qcyIsNjQ3NV0sWyJzdGFuZGFsb25lLXRvd24td2hpc3Blci5qcyIsODQyMV0sWyJzdGFuZGFsb25lLXRvd24uY3NzIiw4MjA3XSxbInN0YW5kYWxvbmUtdG93bi5qcyIsMjEwNjhdLFsic3RhbmRhbG9uZS13ZWFwb24tZHJvcHMuanMiLDE1MTVdLFsic3RhbmRhbG9uZS13b3JsZC1ib3NzLXByb3RvY29sLmpzIiw3NDg2XSxbInN0YW5kYWxvbmUtd29ybGQtYm9zcy5qcyIsMjQzOTBdLFsidG9vbGJveC5qcyIsMTg3NjIzXSxbInZlbmRvci9zdXBhYmFzZS1jbGllbnQuanMiLDIyNzYyMl1d'));
const SCOPE = new URL(self.registration.scope);
const INDEX = new URL('index.html', SCOPE).href;

const TOTAL = PRECACHE.reduce((n, [, size]) => n + size, 0) || 1;

// lo que lleva bajado, a las páginas abiertas (como mucho cada 100 ms): la portada enseña «Actualizando… X%» (pwa.ts)
let loaded = 0;
let lastReport = 0;
async function report(force) {
  const now = Date.now();
  if (!force && now - lastReport < 100) return;
  lastReport = now;
  const p = Math.min(1, loaded / TOTAL);
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ t: 'sw-progress', p });
}

// cada archivo se cuenta mientras llega (leyendo una copia) y se guarda entero; si falla uno, falla la instalación
// (como addAll) y se queda la versión de antes
async function precache() {
  const cache = await caches.open(SHELL);
  await Promise.all(PRECACHE.map(async ([u]) => {
    // cache: 'reload' para no meter en la caché nueva una copia vieja de la caché HTTP
    const res = await fetch(new Request(u, { cache: 'reload' }));
    if (!res.ok) throw new Error(u + ': ' + res.status);
    const body = res.clone().body;
    if (body) {
      const reader = body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        loaded += value.length;
        void report(false);
      }
    }
    await cache.put(u, res);
  }));
  await report(true);
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache());
});

self.addEventListener('activate', (e) => {
  const keep = [SHELL, ASSETS, FONTS];
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ro-') && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// precarga desde la plaza (prefetch.ts): la página manda los archivos de los mapas de sus stages y aquí se bajan y
// guardan de uno en uno, sin pasar por la página (en el iPhone, la memoria de la página es la que cierra Safari).
// 'warm-stop' (al salir de la plaza) la corta para dejar la red a la partida.
let warmGen = 0;
let warmAbort = null;
async function warm(gen, urls) {
  const cache = await openCache(ASSETS);
  if (!cache) return;
  const abort = (warmAbort = new AbortController());
  for (const u of urls) {
    if (gen !== warmGen) return;
    try {
      if (await cached(cache, u, { ignoreVary: true })) continue;
      const net = new URL(u);
      net.searchParams.set('v', ASSETS);
      const res = await fetch(net.href, { signal: abort.signal, priority: 'low' });
      if (res.ok && res.status === 200 && gen === warmGen) await cache.put(u, res).catch(() => {});
    } catch {
      // cortada o sin red: lo que falte se bajará al jugar
    }
  }
}

// la página manda 'skip-waiting' cuando el jugador acepta la versión nueva
self.addEventListener('message', (e) => {
  const d = e.data;
  if (d === 'skip-waiting') self.skipWaiting();
  else if (d && d.t === 'release?') e.ports[0]?.postMessage({ t: 'release', release: RELEASE });
  else if (d && (d.t === 'warm' || d.t === 'warm-stop')) {
    warmGen++;
    warmAbort?.abort();
    warmAbort = null;
    if (d.t !== 'warm' || !Array.isArray(d.urls)) return;
    const urls = d.urls.filter((u) => typeof u === 'string' && u.startsWith(SCOPE.origin + SCOPE.pathname + 'assets/'));
    e.waitUntil(warm(warmGen, urls));
  }
});

// ignoreVary: el servidor puede mandar "Vary: Origin" y los módulos JS/CSS se piden con cabecera Origin
// version: se añade a la URL al bajarlo (?v=) para que la CDN (Cloudflare) no devuelva la copia de antes del despliegue
// la caché puede fallar (borrados los datos del sitio con el worker aún vivo, almacenamiento lleno o bloqueado): entonces
// se va a la red como sin worker, en vez de dejar la página sin sus archivos
const openCache = (name) => caches.open(name).catch(() => null);
const cached = (cache, req, opts) => (cache ? cache.match(req, opts).catch(() => undefined) : undefined);
const store = (cache, req, res) => void cache?.put(req, res).catch(() => {});

async function cacheFirst(req, cacheName, version) {
  const cache = await openCache(cacheName);
  const hit = await cached(cache, req, { ignoreVary: true });
  if (hit) return hit;
  let net = req;
  if (version) {
    const u = new URL(req.url);
    u.searchParams.set('v', version);
    net = u.href;
  }
  const res = await fetch(net);
  if (res.ok && res.status === 200) store(cache, req, res.clone());
  return res;
}

// el índice de los assets va siempre a la red (la caché solo sin conexión): si se pidió mientras se subía un
// despliegue y se guardó uno viejo, con cacheFirst se quedaría atascado y el código nuevo no encontraría lo nuevo
async function networkFirst(req, cacheName) {
  const cache = await openCache(cacheName);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.ok && res.status === 200) store(cache, req, res.clone());
    return res;
  } catch (err) {
    const hit = await cached(cache, req, { ignoreVary: true });
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await openCache(cacheName);
  const hit = await cached(cache, req, { ignoreVary: true });
  const net = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') store(cache, req, res.clone());
    return res;
  });
  return hit || net;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // la música va por <audio>, que pide trozos (Range): esa la sirve la red tal cual
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, FONTS));
    return;
  }
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;

  // solo la portada es el juego; otras páginas (legal.html) van a la red como cualquier web
  if (req.mode === 'navigate' && (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html')) {
    e.respondWith(caches.match(INDEX, { cacheName: SHELL, ignoreVary: true }).catch(() => undefined).then((r) => r || fetch(req)));
    return;
  }
  if (url.pathname === SCOPE.pathname + 'assets/manifest.json') {
    e.respondWith(networkFirst(req, ASSETS));
    return;
  }
  if (url.pathname.startsWith(SCOPE.pathname + 'assets/')) {
    e.respondWith(cacheFirst(req, ASSETS, ASSETS));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: SHELL, ignoreSearch: true, ignoreVary: true }).catch(() => undefined).then((r) => r || fetch(req)));
});
