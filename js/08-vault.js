'use strict';
/* ---------- المخزن: ملفات وصور محفوظة في Supabase Storage (لكل حساب مخزنه الخاص) ---------- */
const VAULT = { bucket: 'vault', max: 25 * 1024 * 1024 };
const V = { items: [], loaded: false, loading: false, path: '', q: '', urls: {}, err: '', up: 0 };
const vLs = (k, d) => { try { return JSON.parse(lsGet(k) || d); } catch (e) { return JSON.parse(d); } };
V.extra = new Set(vLs('usool-vextra', '[]')); V.hide = new Set(vLs('usool-vhide', '[]'));
const vSaveF = () => { lsSet('usool-vextra', JSON.stringify([...V.extra])); lsSet('usool-vhide', JSON.stringify([...V.hide])); };
const vUid = () => { if (typeof ME !== 'undefined' && ME && ME.owner) return ME.owner; try { return JSON.parse(atob(cloud.sess.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } };
const vSize = n => n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' جيجابايت' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' ميجابايت' : Math.max(1, Math.round(n / 1024)) + ' كيلوبايت';
const vIsImg = i => /^image\//.test(i.mime || '');
const vErr = e => { const m = String((e && e.message) || e || ''), st = e && e.status ? ' [' + e.status + ']' : ''; return vErr0(e) + (/غير مُجهَّز|غير موجود/.test(vErr0(e)) ? ' (التفصيل: ' + m.slice(0, 90) + st + ')' : ''); };
const vErr0 = e => { const m = String((e && e.message) || e || ''); return /relation|vault_files|PGRST20|schema cache|404|not found/i.test(m) && !/Bucket not found/i.test(m) ? 'قسم الملفات غير مُجهَّز بعد في Supabase. شغّل ملف vault.sql مرة واحدة في SQL Editor.' : /Bucket not found/i.test(m) ? 'مجلد التخزين غير موجود في Supabase. شغّل ملف vault.sql مرة واحدة.' : /too large|payload|413|exceeded/i.test(m) ? 'الملف أكبر من الحد المسموح.' : m.slice(0, 140); };
/* التخزين: الملفات الجديدة والمنقولة على Cloudflare R2 عبر الدالة file-sign (روابط موقّعة مؤقتة)، وتبقى نسخ Supabase القديمة احتياطًا */
const vFn = body => cloud.http('/functions/v1/file-sign', { method: 'POST', body: JSON.stringify(body) });
async function vSbSign(list) {
  if (!list.length) return;
  try {
    const r = await cloud.http('/storage/v1/object/sign/' + VAULT.bucket, { method: 'POST', body: JSON.stringify({ expiresIn: 3600, paths: list.map(i => i.path) }) });
    (r || []).forEach(x => { const it = list.find(i => i.path === x.path); if (it && x.signedURL) V.urls[it.id] = { u: CLOUD.url + '/storage/v1' + x.signedURL, exp: Date.now() + 3300000 }; });
  } catch (e) { }
}
async function vSign(items) {
  const need = items.filter(i => !V.urls[i.id] || V.urls[i.id].exp < Date.now());
  if (!need.length) return;
  const r2 = need.filter(i => i.store === 'r2'), sb = need.filter(i => i.store !== 'r2'), q = r2.slice();
  const worker = async () => { for (let i; (i = q.shift());) { try { const r = await vFn({ action: 'sign-get', bucket: VAULT.bucket, key: i.path }); if (r && r.url) V.urls[i.id] = { u: r.url, exp: Date.now() + 3300000, r2: 1 }; else sb.push(i); } catch (e) { sb.push(i); } } };
  await Promise.all(Array.from({ length: Math.min(6, r2.length) }, worker));
  await vSbSign(sb);
}
async function vLoad(force) {
  if (V.loading || (V.loaded && !force) || !cloud.on || !cloud.sess) return;
  V.loading = true; V.err = ''; vGrid();
  try { V.items = (await cloud.http('/rest/v1/vault_files?select=*&order=created_at.desc')) || []; V.loaded = true; await vSign(V.items.filter(vIsImg)); }
  catch (e) { V.err = vErr(e); }
  V.loading = false; vGrid(); vUsage();
}
let vSyncBusy = 0;
/* تحديث هادئ للمخزن كل بضع ثوانٍ: يظهر حذف ورفع ونقل الملفات من الأجهزة الأخرى دون وميض */
async function vSyncQuiet() {
  if (vSyncBusy || V.loading || V.up || !V.loaded || !cloud.on || !cloud.sess || page !== 'vault' || document.hidden) return;
  const dlg = document.querySelector('dialog[open]'); if (dlg) return;
  vSyncBusy = 1;
  try {
    const r = (await cloud.http('/rest/v1/vault_files?select=id,name,folder&order=created_at.desc')) || [], k = x => x.id + '|' + x.name + '|' + (x.folder || '');
    if (r.map(k).join('~') !== V.items.map(k).join('~')) {
      const full = (await cloud.http('/rest/v1/vault_files?select=*&order=created_at.desc')) || []; await vSign(full.filter(vIsImg)); V.items = full; vMenuClose(); vGrid();
    }
  } catch (e) { }
  vSyncBusy = 0;
}
(function vaultLoop() { setTimeout(async () => { await vSyncQuiet(); vaultLoop(); }, (window.RT && RT.ok) ? 60000 : idleMs() < 60000 ? 6000 : idleMs() < 300000 ? 20000 : 60000); })(); document.addEventListener('visibilitychange', () => { if (!document.hidden) vSyncQuiet(); });

/* التحديث الفوري: اتصال Realtime يُخبر هذا الجهاز لحظة تغيّر العروض أو الملفات من أي جهاز آخر فيسحب التغيير فورًا.
   المراجعة الدورية تبقى احتياطًا، وتتباطأ فقط عند نجاح الاشتراك. يلزم تشغيل ملف realtime.sql مرة واحدة في Supabase. */
var RT = { ws: null, ok: false, ref: 1, hb: null, tk: '', wait: 2000, timer: null, t1: 0, t2: 0 };
const rtTopic = 'realtime:osoul-sync', rtTopicO = 'realtime:osoul-orders', rtTopicP = 'realtime:osoul-portal2', rtTopicM = 'realtime:osoul-chat', rtTopicT = 'realtime:osoul-typing', rtTopicL = 'realtime:osoul-locks';
/* من يستقبل التحديث اللحظي: موظف البوابة (s) أو العميل (c) */
const rtWho = () => portalOk() ? 's' : (typeof cpOn === 'function' && cpOn() ? 'c' : '');
function rtSend(o) { try { if (RT.ws && RT.ws.readyState === 1) RT.ws.send(JSON.stringify(o)); } catch (_) { } }
function rtStop() { RT.lj = false; RT.oj = false; RT.pj = false; RT.mj = false; RT.tj = false; clearInterval(RT.hb); clearTimeout(RT.timer); RT.ok = false; const w = RT.ws; RT.ws = null; if (w) { w.onopen = w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch (_) { } } }
function rtBeat() {
  if (RT.seen && Date.now() - RT.seen > 70000 && RT.ws) { const w = RT.ws; try { w.close(); } catch (_) { } setTimeout(() => { if (RT.ws === w) { rtStop(); rtStart(); } }, 1500); return; } /* لا رد منذ دقيقة: الاتصال ميت بصمت فنعيده */
  rtSend({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(RT.ref++) });
  if (cloud.sess && cloud.sess.access_token !== RT.tk) { RT.tk = cloud.sess.access_token; rtSend({ topic: rtTopic, event: 'access_token', payload: { access_token: RT.tk }, ref: String(RT.ref++) }); if (RT.oj) rtSend({ topic: rtTopicO, event: 'access_token', payload: { access_token: RT.tk }, ref: String(RT.ref++) }); if (RT.pj) rtSend({ topic: rtTopicP, event: 'access_token', payload: { access_token: RT.tk }, ref: String(RT.ref++) }); if (RT.mj) rtSend({ topic: rtTopicM, event: 'access_token', payload: { access_token: RT.tk }, ref: String(RT.ref++) }); if (RT.tj) rtSend({ topic: rtTopicT, event: 'access_token', payload: { access_token: RT.tk }, ref: String(RT.ref++) }); }
}
/* تنبيه الشركة بالطلبات الجديدة: شارة بعدد الجديد وصوت وإشعار لحظة وصول طلب من عميل (حساب البوابة فقط) */
var ORN = { n: 0, base: '' };
function ordBadgeHtml() { return ORN && ORN.n ? `<i class="ordn">${ORN.n > 99 ? '99+' : ORN.n}</i>` : ''; }
/* شارة بوابة الطلب الإلكتروني: مجموع الطلبات الجديدة والمرتجعات الجديدة والمحادثات غير المقروءة */
const portTotal = () => (ORN && ORN.n || 0) + (typeof RTN !== "undefined" && RTN && RTN.n || 0) + (typeof scUnread === 'function' ? scUnread() : 0);
const portBadgeHtml = () => { const n = portTotal(); return n ? `<i class="ordn">${n > 99 ? '99+' : n}</i>` : ''; };
function portBadge() { document.querySelectorAll('#portslot .portalb:not(.asasb)').forEach(b => { const o = b.querySelector('.ordn'); if (o) o.remove(); const h = portBadgeHtml(); if (h) b.insertAdjacentHTML('beforeend', h); }); }
function ordBadge() {
  portBadge();
  document.querySelectorAll('button[data-page="orders"]').forEach(b => { const o = b.querySelector('.ordn'); if (o) o.remove(); if (ORN.n) b.insertAdjacentHTML('beforeend', ordBadgeHtml()); });
  if (!ORN.base) ORN.base = document.title.replace(/^\(\d+\)\s*/, ''); document.title = (ORN.n ? '(' + ORN.n + ') ' : '') + ORN.base;
}
async function ordCount() {
  if (!portalOk()) return;
  try { const r = await cloud.http('/rest/v1/orders?select=id&status=eq.new&limit=500'); ORN.n = (r || []).length; ordBadge(); } catch (_) { }
}
/* شارة المرتجعات الجديدة على زر «المرتجعات» */
var RTN = { n: 0 };
function retBadgeHtml() { return RTN.n ? `<i class="ordn">${RTN.n > 99 ? '99+' : RTN.n}</i>` : ''; }
function retBadge() { portBadge(); document.querySelectorAll('button[data-page="returns"]').forEach(b => { const o = b.querySelector('.ordn'); if (o) o.remove(); if (RTN.n) b.insertAdjacentHTML('beforeend', retBadgeHtml()); }); }
async function retCount() {
  if (!portalOk()) return;
  try { const r = await cloud.http('/rest/v1/returns?select=id&status=eq.new&limit=500'); RTN.n = (r || []).length; retBadge(); } catch (_) { }
}
/* نغمة الطلب الجديد: أربع نغمات صاعدة بجرس مميز (ميلودي «مي - صول# - سي - مي») تختلف عن أي تنبيه معتاد */
/* نغمة المرتجعات: نغمتان هابطتان هادئتان، تختلف عن نغمة الطلبات الصاعدة */
/* سياق الصوت المشترك لكل النغمات (يُنشأ مرة واحدة ويُستأنف إن كان موقوفًا) */
function sndCtx() { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; const c = ordBeep.c || (ordBeep.c = new C()); if (c.state === 'suspended') c.resume(); return c; }
function retBeep() {
  try {
    const c = sndCtx(); if (!c) return;
    const out = c.createGain(); out.gain.value = .45; out.connect(c.destination); const t0 = c.currentTime + .02;
    [[783.99, 0, .45], [587.33, .2, .9]].forEach(([f, t, d]) => {
      [[1, .55], [2, .18]].forEach(([m, v]) => { const o = c.createOscillator(), g = c.createGain(), a = t0 + t; o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + .01); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g); g.connect(out); o.start(a); o.stop(a + d + .05); });
    });
  } catch (_) { }
}
function ordBeep() {
  try {
    const c = sndCtx(); if (!c) return;
    const out = c.createGain(); out.gain.value = .5; out.connect(c.destination); const t0 = c.currentTime + .02;
    [[659.25, 0, .5], [830.61, .13, .5], [987.77, .26, .55], [1318.51, .40, 1.1]].forEach(([f, t, d]) => {
      [[1, .55], [2, .22], [3.01, .08]].forEach(([m, v]) => { const o = c.createOscillator(), g = c.createGain(), a = t0 + t; o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g); g.connect(out); o.start(a); o.stop(a + d + .05); });
    });
  } catch (_) { }
}
async function ordNotify(rec) {
  if (!portalOk() || !rec) return;
  if (rec.source && rec.source !== 'portal') { ordCount(); return; }
  let nm = ''; try { const r = await cloud.http('/rest/v1/customers?select=name,company&id=eq.' + encodeURIComponent(rec.customer_id) + '&limit=1'); if (r && r[0]) nm = r[0].company || r[0].name || ''; } catch (_) { }
  ORN.n++; ordBadge(); ordBeep();
  const msg = 'وصل طلب جديد #' + rec.seq + (nm ? ' من ' + nm : ''); toast(msg);
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    const o = { body: msg, icon: 'icon-192.png', tag: 'osoul-order', lang: 'ar', dir: 'rtl' };
    try { if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification('طلب جديد', o)).catch(() => { new Notification('طلب جديد', o); }); else new Notification('طلب جديد', o); } catch (_) { }
  }
  if (OR) OR.loaded = false; if (page === 'orders' && !document.querySelector('#or-d[open]')) orLoad(true);
}
/* موظف البوابة: تحديث الإحصاءات والتقارير والمرتجعات والطلبات فور أي تغيير دون إعادة تحميل الصفحة */
function stFresh() {
  clearTimeout(stFresh.t); stFresh.t = setTimeout(() => {
    if (DB) DB.loaded = false; if (RP) RP.loaded = false;
    if (page === 'dash') dbLoad(true, true); else if (/^rep-/.test(page)) rpLoad(true, true);
  }, 700);
}
async function stLive(d) {
  stFresh(); const r = d.record || {};
  if (d.table === 'returns') {
    if (d.type === 'INSERT') {
      let nm = ''; try { const c = await cloud.http('/rest/v1/customers?select=name,company&id=eq.' + encodeURIComponent(r.customer_id) + '&limit=1'); if (c && c[0]) nm = c[0].company || c[0].name || ''; } catch (_) { }
      RTN.n++; retBadge(); retBeep(); toast('وصل طلب إرجاع جديد #' + r.seq + (nm ? ' من ' + nm : ''));
    }
    clearTimeout(stLive.t); stLive.t = setTimeout(() => { retCount(); if (RN) RN.loaded = false; if (page === 'returns' && !document.querySelector('#rt-d[open]')) rnLoad(true); }, 500);
  } else {
    clearTimeout(stLive.t2); stLive.t2 = setTimeout(() => { if (OR) OR.loaded = false; if (page === 'orders' && !document.querySelector('#or-d[open]')) orLoad(true); }, 500);
  }
}
/* العميل: تحديث حالة الطلبات والمرتجعات والمستندات لحظيًا مع إشعار بالتغيير */
function cpLive(d) {
  if (!CP || !CP.me || CP.me.preview) return;
  clearTimeout(cpLive.t); const k = d.table; cpLive.k = cpLive.k || {}; cpLive.k[k] = d;
  cpLive.t = setTimeout(async () => {
    const ev = cpLive.k; cpLive.k = {};
    const open = [...document.querySelectorAll('.cp-od:not([hidden])')].map(x => x.id);
    const oldO = new Map((CP.orders || []).map(o => [o.id, o.status])), oldR = new Map((CP.returns || []).map(o => [o.id, o.status]));
    if (ev.orders || ev.order_docs) { CP.orders = null; CP.ob = null; }
    if (ev.returns) { CP.returns = null; CP.rob = null; }
    try {
      if (CP.tab === 'docs' && (ev.orders || ev.order_docs)) { CP.orders = null; await cpDocsView(true); } else if (CP.tab === 'orders') await cpOrdersView(true); else if (ev.orders || ev.order_docs) { CP.orders = await cloud.http('/rest/v1/orders?select=id,seq,status,note,created_at,cancel_reason,canceled_by&order=created_at.desc&limit=300') || []; try { CP.docs = await cloud.http('/rest/v1/order_docs?select=id,order_id,kind,name,path,created_at&order=created_at.desc&limit=1000') || []; } catch (_) { } }
      if (CP.tab === 'returns') await cpReturnsView(true); else if (ev.returns) CP.returns = await cloud.http('/rest/v1/returns?select=id,seq,status,reason,note,staff_note,created_at,orders(seq)&order=created_at.desc&limit=60') || [];
    } catch (_) { return; }
    (CP.orders || []).forEach(o => { if (oldO.has(o.id) && oldO.get(o.id) !== o.status) toast('تغيّرت حالة طلبك #' + o.seq + ' إلى «' + (CP_ST[o.status] || o.status) + '»', 'ok'); });
    (CP.returns || []).forEach(o => { if (oldR.has(o.id) && oldR.get(o.id) !== o.status) toast('تغيّرت حالة مرتجعك #' + o.seq + ' إلى «' + (CP_RST[o.status] || o.status) + '»', 'ok'); });
    if (ev.order_docs && ev.order_docs.type === 'INSERT') toast('أرسلت الشركة مستندًا جديدًا لأحد طلباتك', 'ok');
    open.forEach(id => { const el = document.getElementById(id); if (!el) return; if (id.startsWith('od-')) cpOpenOrder(id.slice(3)); else if (id.startsWith('rd-')) cpOpenReturn(id.slice(3)); });
  }, 500);
}
function rtChange(d) {
  if (d.table === 'offers') { clearTimeout(RT.t1); RT.t1 = setTimeout(() => cloud.run(), 350); }
  else if (d.table === 'returns' || d.table === 'order_docs') { if (rtWho() === 'c') cpLive(d); else if (rtWho() === 's') stLive(d); }
  else if (d.table === 'order_messages') chLive(d);
  else if (d.table === 'order_typing') chTypingLive(d);
  else if (d.table === 'chat_locks') chLockLive(d);
  else if (d.table === 'orders' && rtWho() === 'c') cpLive(d);
  else if (d.table === 'orders') { stFresh(); if (d.type === 'INSERT') ordNotify(d.record); else { clearTimeout(RT.t3); RT.t3 = setTimeout(() => { ordCount(); if (OR) OR.loaded = false; if (page === 'orders' && !document.querySelector('#or-d[open]')) orLoad(true); }, 600); } }
  else if (d.table === 'vault_files') { clearTimeout(RT.t2); RT.t2 = setTimeout(() => { if (page === 'vault' && V.loaded) vSyncQuiet(); else V.loaded = false; }, 350); }
}
/* قناة مستقلة للطلبات حتى لا يتعطل تحديث العروض والملفات إن لم يُشغَّل orders-realtime.sql بعد */
function rtJoinOrders() { if (RT.oj || !RT.ws || RT.ws.readyState !== 1 || !rtWho()) return; RT.oj = true; rtSend({ topic: rtTopicO, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'orders' }] }, access_token: cloud.sess.access_token }, ref: String(RT.ref++), join_ref: '2' }); if (rtWho() === 's') { ordCount(); retCount(); } }
/* قناة ثانية للمرتجعات ومستندات الطلبات (يلزم portal-realtime.sql) */
function rtJoinP() { if (RT.pj || !RT.ws || RT.ws.readyState !== 1 || !rtWho()) return; RT.pj = true; rtSend({ topic: rtTopicP, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'returns' }, { event: '*', schema: 'public', table: 'order_docs' }] }, access_token: cloud.sess.access_token }, ref: String(RT.ref++), join_ref: '3' }); }
/* قناة مستقلة لرسائل الطلبات حتى لا يتعطل غيرها إن لم يُشغَّل order-chat.sql بعد */
/* قناة مستقلة لقفل المحادثة اليدوي (يلزم order-chat.sql) */
function rtJoinL() { if (RT.lj || !RT.ws || RT.ws.readyState !== 1 || !rtWho()) return; RT.lj = true; rtSend({ topic: rtTopicL, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'chat_locks' }] }, access_token: cloud.sess.access_token }, ref: String(RT.ref++), join_ref: '6' }); }
/* قناة مستقلة لمؤشر كتابة العميل (للموظفين فقط، ويلزم order-chat.sql) */
function rtJoinT() { if (RT.tj || !RT.ws || RT.ws.readyState !== 1 || rtWho() !== 's') return; RT.tj = true; rtSend({ topic: rtTopicT, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'order_typing' }] }, access_token: cloud.sess.access_token }, ref: String(RT.ref++), join_ref: '5' }); }
function rtJoinM() { if (RT.mj || !RT.ws || RT.ws.readyState !== 1 || !rtWho()) return; RT.mj = true; rtSend({ topic: rtTopicM, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: 'INSERT', schema: 'public', table: 'order_messages' }] }, access_token: cloud.sess.access_token }, ref: String(RT.ref++), join_ref: '4' }); }
function rtStart() {
  if (RT.ws || !cloud.on || !cloud.sess || typeof WebSocket === 'undefined') return;
  let w; try { w = new WebSocket(CLOUD.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(CLOUD.key) + '&vsn=1.0.0'); } catch (_) { return; }
  RT.ws = w; RT.ok = false; RT.seen = Date.now();
  w.onopen = () => {
    RT.wait = 2000; RT.tk = cloud.sess.access_token;
    rtSend({ topic: rtTopic, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'offers' }, { event: '*', schema: 'public', table: 'vault_files' }] }, access_token: RT.tk }, ref: String(RT.ref++), join_ref: '1' });
    clearInterval(RT.hb); RT.hb = setInterval(rtBeat, 25000); rtJoinOrders(); rtJoinP(); rtJoinM(); rtJoinT(); rtJoinL();
  };
  w.onmessage = ev => {
    RT.seen = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
    if (m.event === 'system' && m.payload && m.payload.extension === 'postgres_changes') { if (m.topic === rtTopic) RT.ok = m.payload.status === 'ok'; return; }
    if (m.event === 'postgres_changes' && m.payload && m.payload.data) rtChange(m.payload.data);
  };
  w.onclose = w.onerror = () => { if (RT.ws !== w) return; rtStop(); RT.timer = setTimeout(rtStart, RT.wait); RT.wait = Math.min(RT.wait * 2, 60000); };
}
setInterval(() => { if (cloud.on && cloud.sess) { rtStart(); rtJoinOrders(); rtJoinP(); rtJoinM(); rtJoinT(); rtJoinL(); } else if (RT.ws) rtStop(); }, 5000);
/* عند العودة للتطبيق قد يكون نظام الجوال قطع الاتصال بصمت، فنعيد فتحه */
document.addEventListener('visibilitychange', () => { if (!document.hidden && cloud.on && cloud.sess) { rtStop(); rtStart(); } });
function vInit() { vGrid(); vUsage(); vLoad(); }
function vUsage() { }
const vFold = i => i.folder || 'عام';
const vPar = p => { const k = p.lastIndexOf('/'); return k < 0 ? '' : p.slice(0, k); };
const vLeaf = p => p.slice(p.lastIndexOf('/') + 1);
const vUnder = (f, p) => f === p || f.startsWith(p + '/');
const vAllFolders = () => {
  const s = new Set(), add = p => { const a = p.split('/'); for (let k = 1; k <= a.length; k++) s.add(a.slice(0, k).join('/')); };
  V.items.forEach(i => add(vFold(i))); ['عام', 'صور', 'كتالوجات', 'فواتير'].forEach(k => { if (k === 'عام' || !V.hide.has(k)) add(k); }); V.extra.forEach(p => { if (p) add(p); });
  return [...s].sort((a, b) => a.localeCompare(b, 'ar'));
};
const vKids = p => vAllFolders().filter(f => vPar(f) === p);
const vCount = p => V.items.filter(i => vUnder(vFold(i), p)).length;
const ICO = { dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>', fold: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>' };
