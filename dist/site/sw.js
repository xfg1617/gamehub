/* GameHub app helper (Dec 10 2026). Lets phones and computers install GameHub as an app.
   Always asks the network first, so every update reaches players at once; the last page seen is
   kept only so the app can still open (and say it's offline) when there is no connection. */
const KEEP = 'gh-page-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;   // everything else goes straight to the network
  e.respondWith(fetch(r).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(KEEP).then((c) => c.put('/', copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.open(KEEP).then((c) => c.match('/')).then((hit) => hit || new Response(
    '<!doctype html><meta name="viewport" content="width=device-width"><body style="background:#0B1A2B;color:#F7F4EC;font:700 18px sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center">You are offline.<br>Connect to the internet to play GameHub.</body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))));
});
