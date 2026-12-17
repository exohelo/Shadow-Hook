/* share-sw.js — #sharein(oct5) — THINGS SHARED IN FROM THE PHONE'S SHARE MENU.
   ────────────────────────────────────────────────────────────────────────────
   The manifest's share_target puts "Shadow Hook" in Android's share sheet. A share arrives as a
   POST to /share-in/ — and a static host can't take a POST — so this small worker, registered by
   index.html for that one path only, catches it and hands it to the app through its own cache:
     • PDFs (dispatch summaries) → /__share-in/…   → the app opens at /?share-in=N (as before)
     • #dec16 a link, text, photo or video from another app (TikTok, Instagram, Facebook…)
                                  → /__share-post/… → the app opens at /?share-post=1 and
                                    share_post.js starts a Board post with it filled in.
   It lives apart from sw.js on purpose: its scope is /share-in/ and nothing else, so the app's
   own worker (caching, updates, alerts) is untouched and never needs editing for this.
   ──────────────────────────────────────────────────────────────────────────── */
const SHARE_CACHE = 'shadowhook-share';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'POST') return;            // only the share sheet's POST — anything else passes straight through
  e.respondWith((async () => {
    let n = 0, post = false;
    try {
      const fd = await req.formData();
      const c = await caches.open(SHARE_CACHE);
      const stamp = Date.now();
      const pdfs = fd.getAll('pdf').filter((f) => f && typeof f === 'object' && f.size > 0);
      for (const f of pdfs) {
        n++;
        await c.put(new Request('/__share-in/' + stamp + '-' + n), new Response(f, {
          headers: {
            'content-type': f.type || 'application/pdf',
            'x-file-name': encodeURIComponent(f.name || ('sheet-' + n + '.pdf'))
          }
        }));
      }
      if (!n) {
        /* a post from another app: the words/link, plus at most one photo or video */
        const s = (k) => { const v = fd.get(k); return typeof v === 'string' ? v.slice(0, 2000) : ''; };
        const info = { title: s('title'), text: s('text'), url: s('url'), at: stamp };
        const media = fd.getAll('media').filter((f) => f && typeof f === 'object' && f.size > 0)[0];
        if (media) {
          await c.put(new Request('/__share-post/' + stamp + '-media'), new Response(media, {
            headers: { 'content-type': media.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(media.name || 'shared') }
          }));
          info.media = true;
        }
        if (info.title || info.text || info.url || info.media) {
          await c.put(new Request('/__share-post/' + stamp + '-info'), new Response(JSON.stringify(info), { headers: { 'content-type': 'application/json' } }));
          post = true;
        }
      }
    } catch (_) {}
    return Response.redirect(new URL(post ? '../?share-post=1' : '../?share-in=' + n, self.registration.scope).href, 303);
  })());
});
