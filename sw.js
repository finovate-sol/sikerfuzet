// Sikerfüzet / Szem service worker
// - Oldalak (HTML): hálózat először (kivéve a gyors.html-t: az gyorsítótárból azonnal), rövid várakozással; ha nincs net vagy túl lassú, a legutóbbi mentett változat.
//   Így a frissítés ugyanúgy azonnal megjön (az index.html build-ellenőrzése is működik), de térerő nélkül is megnyílik.
// - Statikus fájlok (js, képek, ikonok, betűk, CDN-könyvtárak): gyorsítótárból azonnal, háttérben frissítve.
// - Firebase / Google API hívásokat nem érinti.
const VER = 'sf-v4';
const STATIKUS = /\.(?:js|css|png|jpe?g|webp|svg|gif|ico|woff2?|ttf|json|pdf)$/i;
const CDN = /^https:\/\/(?:cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|www\.gstatic\.com\/firebasejs)\//;

self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
    e.waitUntil((async () => {
        for(const k of await caches.keys()) if(k !== VER) await caches.delete(k);
        await self.clients.claim();
    })());
});

const tarol = async (req, res) => { if(res && (res.ok || res.type === 'opaque')){ const c = await caches.open(VER); await c.put(req, res.clone()); } return res; };

self.addEventListener('fetch', e => {
    const req = e.request;
    if(req.method !== 'GET') return;
    const url = new URL(req.url);
    const sajat = url.origin === self.location.origin;
    // a build-ellenőrzés (?nc=…) és a kifejezetten gyorsítótár nélküli kérések mindig a hálózatra mennek
    if(sajat && url.searchParams.has('nc')) return;
    if(req.cache === 'no-store' || req.cache === 'reload') return;

    if(req.mode === 'navigate' && sajat){
        e.respondWith((async () => {
            const kulcs = new Request(url.origin + url.pathname);
            // A Gyors rögzítés azonnal kell: gyorsítótárból jön, a frissítés a háttérben töltődik le (a következő megnyitásra).
            if(url.pathname.endsWith('/gyors.html')){
                const c = await caches.match(kulcs);
                const friss = fetch(url.origin + url.pathname, { cache: 'no-cache', credentials: 'same-origin' }).then(r => tarol(kulcs, r)).catch(() => null);
                if(c){ e.waitUntil(friss); return c; }
                const r = await friss; if(r) return r;
                return fetch(req);
            }
            // cache:'no-cache' – a böngésző HTTP-gyorsítótára (GitHub Pages: 10 perc) se adja a régit
            const halo = fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(r => r.redirected ? fetch(req) : r).then(r => tarol(kulcs, r));
            const varakozas = new Promise(ok => setTimeout(ok, 3500));
            try {
                const r = await Promise.race([halo, varakozas.then(() => null)]);
                if(r) return r;
                const c = await caches.match(kulcs); if(c) return c;
                return await halo;
            } catch(err){
                const c = await caches.match(kulcs); if(c) return c;
                throw err;
            }
        })());
        return;
    }

    if((sajat && STATIKUS.test(url.pathname) && !url.pathname.endsWith('/sw.js')) || CDN.test(req.url)){
        e.respondWith((async () => {
            const c = await caches.match(req);
            const friss = fetch(req).then(r => tarol(req, r)).catch(() => null);
            if(c){ e.waitUntil(friss); return c; }
            const r = await friss; if(r) return r;
            return fetch(req);
        })());
    }
});

// Web Push: az automatizmusok (Mail inbox…) üzenetei és feladatai – a Quick zárva is lehet
self.addEventListener('push', e => {
    let d = {}; try { d = e.data ? e.data.json() : {}; } catch(_){ d = { szoveg: e.data ? e.data.text() : '' }; }
    e.waitUntil(self.registration.showNotification(d.cim || 'Quick', {
        body: d.szoveg || '', tag: d.tag || 'quick', renotify: true,
        icon: 'icons/gyors/icon-192.png?v=2', badge: 'icons/gyors/icon-192.png?v=2', data: { url: d.url || 'gyors.html' } }));
});
self.addEventListener('notificationclick', e => {
    e.notification.close();
    const cel = new URL((e.notification.data && e.notification.data.url) || 'gyors.html', self.registration.scope).href;
    e.waitUntil((async () => {
        const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const q = l.find(c => c.url.includes('gyors.html')) || l[0];
        if(q){ await q.focus(); if(!q.url.includes('gyors.html') && q.navigate) await q.navigate(cel); return; }
        await self.clients.openWindow(cel);
    })());
});
