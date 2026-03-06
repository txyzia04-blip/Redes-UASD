// ============================================
// SERVICE WORKER — Unidad III Redes UASD
// Versión: 1.0
// ============================================

const CACHE_NAME = 'redes-uasd-v1';

// Archivos que se guardan para uso sin internet
const ARCHIVOS_CACHE = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  // Fuentes de Google (se guardan la primera vez)
  'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Outfit:wght@300;400;600;700;900&display=swap',
  'https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRUEZ2RFq7AwU.woff2',
  'https://fonts.gstatic.com/s/outfit/v11/QGYyz_MVcBeNP4NjuGObqx1XmO1I4TC1C4G-EiAou6Y.woff2'
];

// ——— INSTALACIÓN: guarda todo en caché ———
self.addEventListener('install', event => {
  console.log('[SW] Instalando y guardando archivos...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        // Guardamos los archivos locales primero (críticos)
        return cache.addAll([
          './index.html',
          './manifest.json'
        ]).then(() => {
          // Intentamos guardar las fuentes (pueden fallar sin internet, no es crítico)
          return cache.addAll(ARCHIVOS_CACHE.filter(url => url.startsWith('https://')))
            .catch(() => console.log('[SW] Fuentes no disponibles offline, se cargarán cuando haya internet'));
        });
      })
      .then(() => {
        console.log('[SW] ¡Instalación completa! App lista para usar sin internet.');
        return self.skipWaiting();
      })
  );
});

// ——— ACTIVACIÓN: limpia cachés viejos ———
self.addEventListener('activate', event => {
  console.log('[SW] Activando nueva versión...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Eliminando caché viejo:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ——— FETCH: responde con caché si no hay internet ———
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        // Si está en caché, lo devuelve inmediatamente
        if (cachedResponse) {
          return cachedResponse;
        }

        // Si no está en caché, intenta la red
        return fetch(event.request)
          .then(networkResponse => {
            // Si la respuesta es válida, la guarda en caché para después
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, responseClone);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Sin internet y sin caché — devuelve página de error amigable
            if (event.request.destination === 'document') {
              return new Response(`
                <!DOCTYPE html>
                <html lang="es">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>Sin conexión</title>
                  <style>
                    body { background: #080c14; color: #e8edf5; font-family: sans-serif;
                           display: flex; align-items: center; justify-content: center;
                           min-height: 100vh; text-align: center; padding: 20px; }
                    h1 { color: #00e5ff; font-size: 2rem; margin-bottom: 16px; }
                    p { color: #8aa0bc; margin-bottom: 24px; }
                    button { background: rgba(0,229,255,0.1); border: 1px solid #00e5ff;
                             color: #00e5ff; padding: 12px 24px; border-radius: 10px;
                             cursor: pointer; font-size: 14px; }
                  </style>
                </head>
                <body>
                  <div>
                    <h1>📡 Sin conexión</h1>
                    <p>No hay internet. Abre la app nuevamente<br>cuando tengas conexión para actualizarla.</p>
                    <button onclick="location.reload()">🔄 Reintentar</button>
                  </div>
                </body>
                </html>
              `, { headers: { 'Content-Type': 'text/html' } });
            }
          });
      })
  );
});
