// Service Worker for EduPath - Caching & Offline Support
// Version 2 - Performance optimized
const CACHE_NAME = 'edupath-v5';
const STATIC_CACHE = 'edupath-static-v5';
const DYNAMIC_CACHE = 'edupath-dynamic-v5';
const API_CACHE = 'edupath-api-v5';
const PDF_CACHE = 'edupath-pdf-v1';

// Static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/favicon.ico',
  '/favicon.png',
  '/placeholder.svg',
];

// Cache strategies
const CACHE_STRATEGIES = {
  cacheFirst: ['image', 'font', 'style'],
  networkFirst: ['document'],
  staleWhileRevalidate: ['script'],
};

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== DYNAMIC_CACHE && key !== API_CACHE && key !== PDF_CACHE)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch event - serve from cache with strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) return;

  // PDFs (books) — cache-first, forever. Once a book is opened it works offline.
  // Also covers Range requests gracefully by passing through to the network when the cached response can't satisfy them.
  if (isPdfRequest(request, url)) {
    event.respondWith(pdfCacheFirst(request));
    return;
  }

  // API requests - network first with cache fallback
  if (url.pathname.includes('/rest/') || url.pathname.includes('/functions/')) {
    event.respondWith(networkFirstWithCache(request, API_CACHE, 60000)); // 1 min cache
    return;
  }

  // Static assets (images, fonts) - cache first
  if (isStaticAsset(request)) {
    event.respondWith(cacheFirstWithNetwork(request, STATIC_CACHE));
    return;
  }

  // JS/CSS bundles - stale while revalidate
  if (isBundleAsset(request)) {
    event.respondWith(staleWhileRevalidate(request, DYNAMIC_CACHE));
    return;
  }

  // HTML pages - network first
  if (request.destination === 'document') {
    event.respondWith(networkFirstWithCache(request, DYNAMIC_CACHE, 300000)); // 5 min cache
    return;
  }

  // Default - network with cache fallback
  event.respondWith(networkFirstWithCache(request, DYNAMIC_CACHE, 600000)); // 10 min cache
});

// Cache-first strategy
async function cacheFirstWithNetwork(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return offlineFallback();
  }
}

// Network-first strategy with cache fallback
async function networkFirstWithCache(request, cacheName, maxAge = 300000) {
  const cache = await caches.open(cacheName);

  try {
    const response = await fetch(request);
    if (response.ok) {
      const responseClone = response.clone();
      cache.put(request, responseClone);
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    return offlineFallback();
  }
}

// Stale-while-revalidate strategy
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(() => cached);

  return cached || fetchPromise;
}

// Helper functions
function isStaticAsset(request) {
  const url = new URL(request.url);
  return (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.match(/\.(png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|eot)$/)
  );
}

function isBundleAsset(request) {
  const url = new URL(request.url);
  return url.pathname.match(/\.(js|css)$/) || url.pathname.includes('/assets/');
}

// PDFs from Supabase Storage (books bucket) or any same-origin .pdf
function isPdfRequest(request, url) {
  if (url.pathname.endsWith('.pdf')) return true;
  // Supabase storage public objects path
  if (url.pathname.includes('/storage/v1/object/') && url.pathname.includes('/books/')) return true;
  return false;
}

// Cache-first for PDFs. Skips Range requests (browser/pdf.js may send them) — those go to network.
async function pdfCacheFirst(request) {
  // pdf.js typically requests full body, but if a Range header is present we can't satisfy from a full-body cache reliably.
  if (request.headers.get('range')) {
    try { return await fetch(request); } catch { return offlineFallback(); }
  }
  const cache = await caches.open(PDF_CACHE);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const fallback = await cache.match(request, { ignoreVary: true });
    return fallback || offlineFallback();
  }
}

// Offline fallback page with EduPath branding
function offlineFallback() {
  const html = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EduPath – Offline</title>
  <link rel="icon" type="image/png" href="/favicon.png">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; background: #fafaf8; color: #1a1a1a; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .container { text-align: center; padding: 2rem; max-width: 420px; }
    .logo { width: 64px; height: 64px; margin: 0 auto 1.5rem; }
    h1 { font-size: 1.5rem; font-weight: 800; text-transform: uppercase; margin-bottom: 0.75rem; letter-spacing: -0.02em; }
    p { color: #666; font-size: 0.95rem; line-height: 1.5; margin-bottom: 1.5rem; }
    button { background: #1a1a1a; color: #fafaf8; border: none; padding: 0.75rem 2rem; font-weight: 700; font-size: 0.875rem; text-transform: uppercase; cursor: pointer; letter-spacing: 0.05em; }
    button:hover { background: #333; }
  </style>
</head>
<body>
  <div class="container">
    <img src="/favicon.png" alt="EduPath" class="logo">
    <h1>Internet aloqasi yo'q</h1>
    <p>Hozirda internetga ulanish imkoni yo'q. Iltimos, ulanishingizni tekshirib, qaytadan urinib ko'ring.</p>
    <button onclick="location.reload()">Qayta yuklash</button>
  </div>
</body>
</html>`;
  return new Response(html, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}
