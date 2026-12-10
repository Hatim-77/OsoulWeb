/* خدمة التخزين المؤقت لتطبيق أصول القطع: تعمل بدون إنترنت بعد أول فتح */
const V = 'usool-v180', CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png?v=3', './icon-512.png?v=3'];
const LIBS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    /* الصفحة: الشبكة أولًا ليصل آخر إصدار، وإلا النسخة المحفوظة */
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(x => x || caches.match('./index.html'))));
  } else if (LIBS.includes(u.hostname)) {
    /* المكتبات والخطوط: من الذاكرة فورًا ثم تحديث في الخلفية */
    e.respondWith(caches.open(V).then(c => c.match(r).then(hit => { const net = fetch(r).then(res => { c.put(r, res.clone()); return res; }).catch(() => hit); return hit || net; })));
  }
  /* كل ما عدا ذلك (مثل المزامنة مع Supabase) يمرّ للشبكة دون تخزين */
});

/* إشعارات الطلبات الجديدة (Web Push): تصل حتى والتطبيق مغلق، وعند الضغط عليها يُفتح البرنامج على الطلبات */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'طلب جديد', { body: d.body || '', icon: d.icon || 'icon-192.png', badge: d.icon || 'icon-192.png', tag: d.tag || 'osoul-order', renotify: true, lang: 'ar', dir: 'rtl', data: { url: d.url || './#orders' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.url) || './#orders';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { for (const c of l) { if ('focus' in c) { try { if (c.navigate) c.navigate(u); } catch (_) { } return c.focus(); } } return self.clients.openWindow(u); }));
});
