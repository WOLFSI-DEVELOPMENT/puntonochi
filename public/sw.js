// PuntoNochi now sends people to Nochi (see "redirects" in vercel.json). Versions 3 to 6 of this file opened a saved copy
// of the app without asking the server, so this one deletes every saved copy and reloads the open windows.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('puntonochi-shell-')).map((key) => caches.delete(key)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: 'window' });
    await Promise.allSettled(windows
      .filter((client) => !/^\/(admin|menu|privacidad|terminos)(\/|$)/.test(new URL(client.url).pathname))
      .map((client) => client.navigate(client.url)));
  })());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || '' }; }
  event.waitUntil(self.registration.showNotification(payload.title || 'PuntoNochi', {
    body: payload.body || 'Hay novedades de Nochistlán para ti.',
    icon: payload.icon || '/pwa-192.png',
    badge: '/pwa-192.png',
    tag: payload.tag || `puntonochi-${Date.now()}`,
    data: { url: payload.url || '/noticias' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/noticias', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const existing = windows.find((client) => client.url.startsWith(self.location.origin));
    if (existing) return existing.navigate(target).then(() => existing.focus());
    return clients.openWindow(target);
  }));
});
