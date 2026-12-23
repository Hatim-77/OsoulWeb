/* ---------- إعدادات العميل: التنبيهات والتفضيلات ومعلومات الشركة ---------- */
const CP_PF_K = ['n_orders', 'n_replies', 'n_docs', 'n_returns'];
const cpPrefs = () => (CP && CP.pf && CP.pf.prefs) || {};
async function cpPrefLoad() {
  if (!CP || !CP.me || CP.me.preview) return;
  try {
    const r = await cloud.http('/rest/v1/portal_prefs?select=n_orders,n_replies,n_docs,n_returns,prefs&limit=1') || [];
    CP.pf = r[0] || { n_orders: true, n_replies: true, n_docs: true, n_returns: true, prefs: {} };
    const p = CP.pf.prefs || {};
    if (p.brand === 'n' || p.brand === 't') CP.brand = p.brand;
    if (p.view === 'groups' || p.view === 'list') { CP.grp = p.view === 'groups'; try { localStorage.setItem('cp-grp', CP.grp ? '1' : '0'); } catch (_) { } }
    if (CP_SORTS.some(x => x[0] === p.sort)) { CP.sort = p.sort; try { localStorage.setItem('cp-sort', p.sort); } catch (_) { } }
    if (p.note && !CP.note) CP.note = p.note;
  } catch (_) { CP.pf = null; }
}
async function cpPrefSave(patch, prefsPatch) {
  if (!CP || !CP.me || CP.me.preview) return;
  const cur = CP.pf || { n_orders: true, n_replies: true, n_docs: true, n_returns: true, prefs: {} };
  const nx = { ...cur, ...(patch || {}), prefs: { ...(cur.prefs || {}), ...(prefsPatch || {}) } }; CP.pf = nx;
  try { await cloud.http('/rest/v1/portal_prefs?on_conflict=customer_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ customer_id: CP.me.id, n_orders: nx.n_orders !== false, n_replies: nx.n_replies !== false, n_docs: nx.n_docs !== false, n_returns: nx.n_returns !== false, prefs: nx.prefs, updated_at: new Date().toISOString() }) }); toast('حُفظ الاختيار', 'ok'); }
  catch (e) { toast('تعذر حفظ الاختيار. تأكد من تشغيل ملف portal-settings.sql.'); }
}
async function cpPushDraw() {
  const el = document.getElementById('cp-pushst'); if (!el) return; const st = await pushState();
  const M = { on: ['إشعارات الجوال مفعّلة على هذا الجهاز.', 'off', 'إيقاف الإشعارات'], off: ['فعّل الإشعارات ليصلك تنبيه لحظي بكل تغيّر يخص طلباتك حتى والتطبيق مغلق.', 'on', 'تفعيل إشعارات الجوال'], denied: ['الإشعارات محظورة لهذا الموقع. فعّلها من إعدادات الجوال أو المتصفح ثم أعد المحاولة.'], ios: ['لاستلام الإشعارات على الآيفون: افتح الموقع في سفاري، ثم اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من أيقونته.'], none: ['هذا المتصفح لا يدعم إشعارات الجوال.'] }[st] || ['هذا المتصفح لا يدعم إشعارات الجوال.'];
  el.innerHTML = `<p class="cp-sub" style="margin:0 0 10px">${M[0]}</p>${M[1] ? `<button type="button" class="cp-btn sm${M[1] === 'off' ? ' ghost' : ''}" data-cppush="${M[1]}">${M[2]}</button>` : ''}`;
  const fl = document.getElementById('cp-pfl'); if (fl) fl.style.opacity = st === 'on' ? '1' : '.55';
}
async function cpCoInfo() {
  const el = document.getElementById('cp-coi'); if (!el || !CP || !CP.me || CP.me.preview) return;
  let i = null; try { i = await cpRpc('portal_company_info'); } catch (_) { }
  const rows = []; const wa = i && i.whatsapp ? String(i.whatsapp).replace(/\D/g, '') : '';
  if (i && i.phone) rows.push(['الهاتف', `<a href="tel:${esc(String(i.phone).replace(/[^\d+]/g, ''))}" dir="ltr">${esc(i.phone)}</a>`]);
  if (wa) rows.push(['واتساب', `<a href="https://wa.me/${wa}" target="_blank" rel="noopener" dir="ltr">${esc(i.whatsapp)}</a>`]);
  if (i && i.email) rows.push(['البريد', `<a href="mailto:${esc(i.email)}" dir="ltr">${esc(i.email)}</a>`]);
  if (i && i.address) rows.push(['العنوان', esc(i.address)]);
  if (i && i.hours) rows.push(['ساعات العمل', esc(i.hours)]);
  if (i && i.returns) rows.push(['سياسة الإرجاع', esc(i.returns)]);
  if (!rows.length) { el.hidden = true; return; }
  el.hidden = false; el.querySelector('.cpi-b').innerHTML = rows.map(r => `<div class="cp-row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-cppush]'); if (b) {
    b.disabled = true;
    try { if (b.dataset.cppush === 'on') { await pushEnable('portal_push_subs'); toast('فُعّلت الإشعارات على هذا الجهاز', 'ok'); } else { await pushDisable('portal_push_subs'); toast('أُوقفت الإشعارات على هذا الجهاز'); } }
    catch (er) { toast(String((er && er.message) || er) === 'denied' ? 'لم يُسمح بالإشعارات. فعّلها من إعدادات الجهاز.' : 'تعذر تفعيل الإشعارات الآن. أعد المحاولة لاحقًا.'); }
    cpPushDraw(); return;
  }
  const v = e.target.closest('[data-cppv]'); if (v) {
    const k = v.dataset.cppv, val = v.dataset.v; v.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === v));
    if (k === 'brand') CP.brand = val; else if (k === 'view') { CP.grp = val === 'groups'; try { localStorage.setItem('cp-grp', CP.grp ? '1' : '0'); } catch (_) { } }
    cpPrefSave(null, { [k]: val });
  }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.id && !t.dataset) return;
  if (t.dataset && t.dataset.cppf) cpPrefSave({ [t.dataset.cppf]: t.checked });
  else if (t.id === 'cp-pf-sort') { CP.sort = t.value; try { localStorage.setItem('cp-sort', t.value); } catch (_) { } cpPrefSave(null, { sort: t.value }); }
  else if (t.id === 'cp-pf-note') { const v = t.value.trim().slice(0, 200); CP.note = CP.note || v; cpPrefSave(null, { note: v }); }
});
/* ---------- بيانات الاستلام: عناوين العميل (مدينة وحي أو موقع على الخريطة) ---------- */
(function () { if (document.getElementById('cpa-css')) return; const st = document.createElement('style'); st.id = 'cpa-css';
  st.textContent = '.cpa-r{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:0 0 8px;border:1.5px solid var(--line);border-radius:12px;background:var(--panel2)}.cpa-pk .cpa-r{cursor:pointer}.cpa-r.on{border-color:var(--accent-fill,#d6382f)}.cpa-d{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid var(--line);box-sizing:border-box}.cpa-pk .cpa-r.on .cpa-d{border:5px solid var(--accent-fill,#d6382f)}#cp-adb .cpa-d{display:none}.cpa-t{flex:1;min-width:0;overflow-wrap:anywhere}.cpa-df{display:inline-block;font-size:11.5px;padding:1px 8px;border-radius:999px;background:rgba(63,178,127,.18);color:#3fb27f;font-weight:700}.cpa-ac{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.cpa-loc{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px}.cpa-loc .cp-btn{flex:1 1 150px}#cpa-map{position:fixed;inset:0;z-index:2147483100;background:var(--panel,#111);display:flex;flex-direction:column;direction:rtl}#cpa-map .mh{display:flex;gap:8px;padding:10px;align-items:center}#cpa-map .mh input{flex:1;min-width:0;margin:0}#cpa-mc{flex:1;min-height:0}#cpa-map .leaflet-control-attribution{pointer-events:none;font-size:10px}#cpa-map .leaflet-control-attribution a{pointer-events:none;text-decoration:none;color:inherit}#cpa-map .cpa-loc{position:absolute;inset-inline-end:14px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:1000;width:48px;height:48px;border-radius:50%;border:0;background:#fff;color:#c03a30;box-shadow:0 3px 12px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}#cpa-map .cpa-loc svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}#cpa-map .cpa-loc:disabled{opacity:.6}#cpa-gh{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:16px}#cpa-gh .cpa-ghc{background:var(--panel,#1c1c20);color:var(--ink,#eee);border:1px solid var(--line,#333);border-radius:18px;padding:22px 20px;width:100%;max-width:400px;box-sizing:border-box}#cpa-gh h3{margin:0 0 10px;font-size:18px}#cpa-gh p{margin:0 0 16px;line-height:1.9;font-size:14.5px;color:var(--ink2,#cfcfd6)}#cpa-gh .cpa-ghb{display:flex;gap:8px}#cpa-gh .cpa-ghb .cp-btn{flex:1}#cpa-map .mf{display:flex;gap:8px;padding:10px 12px max(12px,env(safe-area-inset-bottom))}#cpa-map .mf .cp-btn{flex:1}.cpa-pin{width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--accent-fill,#d6382f);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);box-sizing:border-box}';
  document.head.appendChild(st); })();
const cpAdTxt = a => [a.city, a.district].filter(Boolean).join('، ') || 'موقع محدد على الخريطة';
async function cpAddrLoad(force) {
  if (!CP || !CP.me) return null; if (CP.me.preview) { CP.addr = CP.addr || []; return CP.addr; }
  if (Array.isArray(CP.addr) && !force) return CP.addr;
  try { CP.addr = await cloud.http('/rest/v1/portal_addresses?select=id,label,city,district,details,recipient_phone,lat,lng,is_default&order=created_at.asc&limit=30') || []; } catch (_) { CP.addr = null; return null; }
  if (!CP.addr.some(a => a.id === CP.adSel)) { const d = CP.addr.find(a => a.is_default) || CP.addr[0]; CP.adSel = d ? d.id : null; }
  return CP.addr;
}
const cpAdRow = (a, pick) => `<div class="cpa-r${pick && a.id === CP.adSel ? ' on' : ''}"${pick ? ` data-cpad="sel" data-id="${esc(a.id)}" role="radio" aria-checked="${a.id === CP.adSel}" tabindex="0"` : ''}><span class="cpa-d" aria-hidden="true"></span><div class="cpa-t"><b>${esc(a.label || 'عنوان')}</b> ${a.is_default ? '<span class="cpa-df">افتراضي</span>' : ''}<div class="cp-sub" style="margin:2px 0 0">${esc(cpAdTxt(a))}${a.details ? ' · ' + esc(a.details) : ''}</div></div>${pick ? '' : `<span class="cpa-ac"><button type="button" class="cp-btn sm ghost" data-cpad="edit" data-id="${esc(a.id)}">تعديل</button>${a.is_default ? '' : `<button type="button" class="cp-btn sm ghost" data-cpad="def" data-id="${esc(a.id)}">افتراضي</button>`}<button type="button" class="cp-btn sm ghost" data-cpad="del" data-id="${esc(a.id)}">حذف</button></span>`}</div>`;
function cpAdDraw() {
  const b = document.getElementById('cp-adb'); if (!b) return;
  if (CP.addr === undefined) { b.innerHTML = '<p class="cp-sub" style="margin:0">…</p>'; return; }
  if (CP.addr === null) { b.innerHTML = '<p class="cp-er">تعذر تحميل العناوين. أعد فتح الصفحة لاحقًا.</p>'; return; }
  b.innerHTML = (CP.addr.length ? CP.addr.map(a => cpAdRow(a, 0)).join('') : '<p class="cp-sub" style="margin:0 0 10px">لم تضف عنوانًا بعد. أضف عنوان التوصيل ليتم اختياره عند إتمام الطلب.</p>') + '<button type="button" class="cp-btn" data-cpad="new" data-ctx="set">+ إضافة عنوان</button>';
}
const cpAdPick = () => CP.addr === undefined ? '<p class="cp-sub">…</p>' : CP.addr === null ? '<p class="cp-er">تعذر تحميل العناوين.</p>' : `<div class="cpa-pk" role="radiogroup" aria-label="عنوان التوصيل"><p class="cp-sub" style="margin:10px 0 6px"><b>عنوان التوصيل</b> (مطلوب لإتمام الطلب)</p>${CP.addr.map(a => cpAdRow(a, 1)).join('')}<button type="button" class="cp-btn sm ghost" data-cpad="new" data-ctx="cart" style="margin-bottom:10px">+ إضافة عنوان جديد</button></div>`;
const cpAdPinTxt = () => { const e = document.getElementById('cpa-pin'); if (e && CP.adD) e.textContent = CP.adD.lat != null ? 'تم تحديد الموقع على الخريطة. يمكنك تعديل الحقول أدناه.' : 'لم يُحدَّد موقع على الخريطة (اختياري إن كتبت المدينة والحي).'; };
function cpAdForm(id, ctx) {
  const a = (CP.addr || []).find(x => x.id === id) || {};
  CP.adD = { id: id || null, lat: a.lat == null ? null : a.lat, lng: a.lng == null ? null : a.lng, ctx: ctx || 'set' };
  const f = (k, l, v, ph, ex) => `<label for="cpa-${k}">${l}</label><input id="cpa-${k}" class="cp-q" type="text" maxlength="${k === 'details' ? 300 : 80}" value="${esc(v || '')}" placeholder="${ph}" autocomplete="off"${ex || ''}>`;
  cpDlg(`<div class="cp-cdh"><h3>${id ? 'تعديل العنوان' : 'إضافة عنوان'}</h3><button type="button" class="cp-btn sm ghost" data-cpad="fx">إغلاق</button></div>
    <div class="cpa-loc"><button type="button" class="cp-btn" data-cpad="map">تحديد على الخريطة</button><button type="button" class="cp-btn ghost" data-cpad="gps">موقعي الحالي</button></div><p class="cp-sub" id="cpa-pin" style="margin:6px 0 0"></p>
    ${f('label', 'اسم العنوان', a.label, 'مثال: المستودع أو المحل')}${f('city', 'المدينة', a.city, 'مثال: جدة')}${f('district', 'الحي', a.district, 'مثال: الصفا')}${f('details', 'اسم الشارع (اختياري)', a.details, '')}${f('phone', 'جوال المستلم (اختياري)', a.recipient_phone, '05xxxxxxxx', ' dir="ltr" inputmode="tel"')}
    <p class="cp-er" id="cpa-er"></p><button type="button" class="cp-btn" data-cpad="save" style="width:100%">حفظ العنوان</button>`);
  cpAdPinTxt();
}
const cpAdBack = () => { if (CP.adD && CP.adD.ctx === 'cart' && CP.cart && CP.cart.size) cpCartDlg(false); else { const o = document.getElementById('cp-ov'); if (o) o.remove(); } cpAdDraw(); };
async function cpGeo(url) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(url, { signal: c.signal, headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('geo'); return await r.json(); } finally { clearTimeout(t); } }
async function cpAdFill(lat, lng) {
  const pin = document.getElementById('cpa-pin'); if (pin) pin.textContent = 'جارٍ تعبئة العنوان من الموقع…';
  try { const j = await cpGeo('https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&zoom=17&addressdetails=1&lat=' + lat + '&lon=' + lng), a = (j && j.address) || {};
    const city = a.city || a.town || a.village || a.municipality || a.county || a.state || '', dis = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.residential || '', rd = a.road || '';
    const set = (k, v, keep) => { const e = document.getElementById('cpa-' + k); if (e && v && !(keep && e.value.trim())) e.value = v; };
    set('city', city); set('district', dis); set('details', rd, 1);
  } catch (_) { toast('تعذرت تعبئة العنوان تلقائيًا. اكتب المدينة والحي.'); }
  cpAdPinTxt();
}
function cpMapLoad() { return window.L ? Promise.resolve() : new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; s.onload = ok; s.onerror = () => no(new Error('map')); document.head.appendChild(s); }); }
async function cpAdMap() {
  if (!CP.adD) return; try { await cpMapLoad(); } catch (_) { toast('تعذر تحميل الخريطة. تأكد من الاتصال.'); return; }
  const old = document.getElementById('cpa-map'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'cpa-map'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="mh"><input class="cp-q" id="cpa-ms" type="search" placeholder="ابحث عن مدينة أو حي" aria-label="بحث"><button type="button" class="cp-btn sm" id="cpa-mg">بحث</button></div><div id="cpa-mc"></div><div class="mf"><button type="button" class="cp-btn" id="cpa-mok">تأكيد الموقع</button><button type="button" class="cp-btn ghost" id="cpa-mx">إلغاء</button></div>';
  document.body.appendChild(ov);
  const d = CP.adD, has = d.lat != null, map = L.map('cpa-mc', { zoomControl: true }).setView(has ? [d.lat, d.lng] : [24.7136, 46.6753], has ? 16 : 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map); try { map.attributionControl.setPrefix(false); } catch (_) { }
  let mk = null, pos = has ? [d.lat, d.lng] : null;
  const put = ll => { pos = [ll.lat != null ? ll.lat : ll[0], ll.lng != null ? ll.lng : ll[1]]; if (!mk) { mk = L.marker(pos, { draggable: true, icon: L.divIcon({ className: '', html: '<div class="cpa-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 26] }) }).addTo(map); mk.on('dragend', () => put(mk.getLatLng())); } else mk.setLatLng(pos); };
  if (has) put(pos); map.on('click', e => put(e.latlng)); setTimeout(() => map.invalidateSize(), 60);
  const go = async () => { const q = ov.querySelector('#cpa-ms').value.trim(); if (!q) return; try { const r = await cpGeo('https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=ar&countrycodes=sa&limit=1&q=' + encodeURIComponent(q)); if (r && r[0]) { const ll = [+r[0].lat, +r[0].lon]; map.setView(ll, 15); put(ll); } else toast('لم يُعثر على هذا المكان. جرّب اسمًا آخر.'); } catch (_) { toast('تعذر البحث الآن.'); } };
  const lb = document.createElement('button'); lb.type = 'button'; lb.className = 'cpa-loc'; lb.setAttribute('aria-label', 'تحديد موقعي'); lb.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'; ov.appendChild(lb);
  lb.onclick = () => cpLocate((la, ln) => { put([la, ln]); map.setView([la, ln], 17); }, lb);
  ov.querySelector('#cpa-mg').onclick = go; ov.querySelector('#cpa-ms').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  ov.querySelector('#cpa-mx').onclick = () => { map.remove(); ov.remove(); };
  ov.querySelector('#cpa-mok').onclick = () => { if (!pos) { toast('المس الخريطة لوضع الدبوس على موقعك.'); return; } d.lat = +pos[0].toFixed(6); d.lng = +pos[1].toFixed(6); map.remove(); ov.remove(); cpAdPinTxt(); cpAdFill(d.lat, d.lng); };
}
/* تحديد موقع الجهاز: يطلب الإذن، وعند الرفض تظهر نافذة بتصميمنا تشرح التفعيل */
function cpLocate(ok, btn) {
  const done = () => { if (btn) btn.disabled = false; };
  const help = (title, txt) => {
    const old = document.getElementById('cpa-gh'); if (old) old.remove();
    const o = document.createElement('div'); o.id = 'cpa-gh'; o.dir = 'rtl';
    o.innerHTML = '<div class="cpa-ghc"><h3>' + esc(title) + '</h3><p>' + txt + '</p><div class="cpa-ghb"><button type="button" class="cp-btn" data-g="retry">حاول مرة أخرى</button><button type="button" class="cp-btn ghost" data-g="x">إغلاق</button></div></div>';
    o.addEventListener('click', e => { const g = e.target.closest('[data-g]'); if (e.target === o || (g && g.dataset.g === 'x')) o.remove(); else if (g) { o.remove(); cpLocate(ok, btn); } });
    (document.getElementById('cp') || document.body).appendChild(o);
  };
  if (!navigator.geolocation) { help('تحديد الموقع غير متاح', 'جهازك أو متصفحك لا يدعم تحديد الموقع. يمكنك تحديده على الخريطة بدلًا من ذلك.'); return; }
  if (btn) btn.disabled = true;
  navigator.geolocation.getCurrentPosition(p => { done(); ok(+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)); },
    er => { done(); if (er && er.code === 1) help('نحتاج إذنك لمعرفة موقعك', 'لم يُسمح للبوابة بالوصول إلى الموقع. لتفعيله في آيفون: افتح «الإعدادات» ثم «الخصوصية والأمان» ثم «خدمات الموقع» ثم «مواقع Safari» واختر «أثناء استخدام التطبيق». أو من Safari اضغط الرمز (aA) في شريط العنوان، ثم «إعدادات الموقع»، ثم «الموقع»، واختر «سماح». وبعد ذلك اضغط «حاول مرة أخرى».'); else help('تعذر تحديد موقعك', 'لم نتمكن من معرفة موقعك الآن. تأكد من تشغيل خدمات الموقع وحاول مرة أخرى، أو حدّده على الخريطة.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
}
function cpAdGps(btn) { cpLocate((la, ln) => { if (!CP.adD) return; CP.adD.lat = la; CP.adD.lng = ln; cpAdPinTxt(); cpAdFill(la, ln); }, btn); }
async function cpAdSave(btn) {
  const d = CP.adD; if (!d) return; const v = k => (document.getElementById('cpa-' + k).value || '').trim(), er = document.getElementById('cpa-er');
  const row = { label: v('label'), city: v('city'), district: v('district'), details: v('details'), recipient_phone: v('phone'), lat: d.lat, lng: d.lng };
  if (!row.city && d.lat == null) { er.textContent = 'اكتب المدينة أو حدّد الموقع على الخريطة.'; return; }
  if (!row.label) row.label = row.district || row.city || 'عنوان';
  if (row.recipient_phone && !/^[0-9+\s]{7,20}$/.test(row.recipient_phone)) { er.textContent = 'رقم جوال المستلم غير صحيح.'; return; }
  if (CP.me.preview) { toast('هذه معاينة: لا يُحفظ العنوان.'); return; }
  btn.disabled = true; er.textContent = '';
  try {
    if (d.id) await cloud.http('/rest/v1/portal_addresses?id=eq.' + encodeURIComponent(d.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    else { row.customer_id = CP.me.id; if (!CP.addr || !CP.addr.length) row.is_default = true; const r = await cloud.http('/rest/v1/portal_addresses', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) }); const n = Array.isArray(r) ? r[0] : r; if (n && n.id) CP.adSel = n.id; }
    await cpAddrLoad(true); toast('حُفظ العنوان'); cpAdBack();
  } catch (e) { btn.disabled = false; er.textContent = /too_many/.test(String(e && e.message || '')) ? 'وصلت إلى الحد الأقصى من العناوين (20). احذف عنوانًا قديمًا.' : 'تعذر حفظ العنوان. حاول مرة أخرى.'; }
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-cpad]'); if (!t || !CP) return; const a = t.dataset.cpad, id = t.dataset.id;
  if (a === 'sel') { CP.adSel = id; const el = document.getElementById('cp-adp'); if (el) el.innerHTML = cpAdPick(); const s = document.getElementById('cp-ser'); if (s) s.textContent = ''; }
  else if (a === 'new') cpAdForm(null, t.dataset.ctx);
  else if (a === 'edit') cpAdForm(id, 'set');
  else if (a === 'fx') cpAdBack();
  else if (a === 'map') cpAdMap();
  else if (a === 'gps') cpAdGps(t);
  else if (a === 'save') cpAdSave(t);
  else if (a === 'def') { try { await cloud.http('/rest/v1/portal_addresses?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ is_default: true }) }); await cpAddrLoad(true); cpAdDraw(); toast('عُيّن العنوان الافتراضي'); } catch (_) { toast('تعذر التعديل. حاول مرة أخرى.'); } }
  else if (a === 'del') { const x = (CP.addr || []).find(q => q.id === id); if (!await uiConfirm('حذف العنوان', 'سيُحذف «' + ((x && x.label) || 'العنوان') + '» من حسابك. الطلبات السابقة لا تتأثر.', 'حذف', 'إلغاء')) return;
    try { await cloud.http('/rest/v1/portal_addresses?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); if (CP.adSel === id) CP.adSel = null; await cpAddrLoad(true); cpAdDraw(); toast('حُذف العنوان'); } catch (_) { toast('تعذر الحذف. حاول مرة أخرى.'); } }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.cpa-pk .cpa-r[data-cpad="sel"]')) { e.preventDefault(); e.target.click(); } });
function cpSettingsView() {
  const m = document.getElementById('cp-main'), me = CP.me, pf = CP.pf || { n_orders: true, n_replies: true, n_docs: true, n_returns: true, prefs: {} }, p = pf.prefs || {};
  const sw = (k, t) => `<label class="cp-swr"><span>${t}</span><input type="checkbox" class="cp-swc" data-cppf="${k}"${pf[k] !== false ? ' checked' : ''}></label>`;
  const seg = (k, L, cur) => `<div class="cp-vw cp-pfv" role="group">${L.map(([v, t]) => `<button type="button" data-cppv="${k}" data-v="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const sorts = CP_SORTS.filter(x => x[0] !== 'brand' && !/^price/.test(x[0]) || (x[0] !== 'brand' && me.show_prices));
  m.innerHTML = `<h2 class="cp-h">الإعدادات</h2><p class="cp-sub cp-hi">بيانات حسابك وتنبيهاتك وتفضيلات الطلب.</p>
  <div class="cp-card cp-stc"><h3>الحساب</h3><div class="cp-row"><span>اسم الشركة</span><b>${esc(me.company || me.name || '')}</b></div><div class="cp-row"><span>الجوال</span><b dir="ltr">${esc(cuShow(me.phone))}</b></div>
    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="cp-btn" type="button" data-cpa="pw">تغيير كلمة المرور</button><button class="cp-btn ghost" type="button" data-cpa="out">تسجيل الخروج</button>${cpInstStandalone() ? '' : '<button class="cp-btn ghost" type="button" data-cpa="inst">تثبيت التطبيق على جهازك</button>'}</div></div>
  <div class="cp-card cp-stc"><h3>التنبيهات</h3><div id="cp-pushst"><p class="cp-sub" style="margin:0">…</p></div>
    <div id="cp-pfl" class="cp-swl"><p class="cp-sub" style="margin:14px 0 4px">أخبرني عند:</p>${sw('n_orders', 'تغيّر حالة طلبي')}${sw('n_replies', 'رد الشركة على محادثتي')}${sw('n_docs', 'وصول عرض سعر أو فاتورة')}${sw('n_returns', 'تغيّر حالة مرتجعي')}</div>
    <div style="margin-top:12px">${chSoundBtn('cp-btn ghost sm')}</div></div>
  <div class="cp-card cp-stc"><h3>تفضيلات الطلب</h3>
    <p class="cp-sub" style="margin:0 0 12px">الماركة عند فتح البوابة</p>${seg('brand', [['', 'الكل'], ['n', 'نيسان'], ['t', 'تويوتا']], p.brand === 'n' || p.brand === 't' ? p.brand : '')}
    <p class="cp-sub" style="margin:20px 0 12px">طريقة عرض الأصناف</p>${seg('view', [['list', 'قائمة واحدة'], ['groups', 'حسب الأقسام']], p.view === 'groups' || (!p.view && CP.grp) ? 'groups' : 'list')}
    <label class="cp-sob-l"><span class="cp-sub" style="display:block;margin:20px 0 12px">ترتيب الأصناف</span><select id="cp-pf-sort" class="cp-q" aria-label="ترتيب الأصناف">${sorts.map(x => `<option value="${x[0]}"${x[0] === cpSortV() ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label>
    <label style="display:block"><span class="cp-sub" style="display:block;margin:20px 0 12px">ملاحظة تُضاف إلى كل طلب (اختياري)</span><input id="cp-pf-note" class="cp-q" type="text" maxlength="200" value="${esc(p.note || '')}" placeholder="مثال: التسليم صباحًا" aria-label="ملاحظة افتراضية"></label></div>
  <div class="cp-card cp-stc" id="cp-coi" hidden><h3>معلومات الشركة</h3><div class="cpi-b"></div></div>
  <div class="cp-card cp-stc"><h3>بيانات الاستلام</h3><p class="cp-sub" style="margin:0 0 10px">أضف عناوين التوصيل بالمدينة والحي أو بتحديد الموقع على الخريطة، وتختار منها عند إتمام كل طلب.</p><div id="cp-adb"></div></div>`;
  cpPushDraw(); cpCoInfo(); cpAdDraw(); cpAddrLoad().then(cpAdDraw);
}
/* ---------- قراءة أرقام القطع من صورة (الدالة parts-vision على Supabase) ---------- */
async function visRead(file) {
  const r = await cloud.http('/functions/v1/parts-vision', { method: 'POST', body: JSON.stringify({ image: await imgJpegB64(file, 1280, .82) }) });
  visRead.dbg = r && r.debug || null;
  return (r && Array.isArray(r.items) ? r.items : []).filter(x => x && x.part);
}
const visDbg = () => { const d = visRead.dbg; visRead.dbg = null; return d ? '<br><small dir="ltr" style="opacity:.6;display:block;text-align:left;word-break:break-all">' + esc(String(d.stop || '') + ' ' + (d.types || []).join(',') + ' ' + String(d.text || '').slice(0, 160)) + '</small>' : ''; };
const visErr = e => e && e.status === 429 ? 'وصلت إلى الحد اليومي لقراءة الصور. حاول غدًا.' : e && e.status === 404 ? 'خدمة قراءة الصور غير مفعّلة بعد.' : e && e.status === 413 ? 'الصورة كبيرة جدًا.' : 'تعذرت قراءة الصورة. حاول مرة أخرى بصورة أوضح.';
const visPick = cb => { let f = document.getElementById('vis-f'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'vis-f'; f.style.cssText = 'position:fixed;left:50%;bottom:90px;width:2px;height:2px;opacity:0;pointer-events:none;z-index:2147483000'; document.body.appendChild(f); } f.value = ''; f.onchange = () => { const x = f.files && f.files[0]; if (x) cb(x); }; f.click(); };
/* كاميرا داخل التطبيق: تطلب إذن الجوال بعد شرح للعميل أول مرة، وتلتقط الصورة دون مغادرة البوابة. تعود إلى منتقي الصور إن لم يدعم المتصفح الكاميرا */
(function () { if (document.getElementById('cam-css')) return; const st = document.createElement('style'); st.id = 'cam-css';
  st.textContent = '#cam-ov{position:fixed;inset:0;z-index:2147483200;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;font-family:inherit}#cam-ov.cd{background:rgba(0,0,0,.86)}#cam-ov video,#cam-ov .cam-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}#cam-ov .cam-bar{position:absolute;left:0;right:0;bottom:max(26px,env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-around;padding:0 24px}#cam-ov .cam-ic{width:48px;height:48px;border-radius:50%;border:0;background:rgba(255,255,255,.2);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}#cam-ov .cam-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#cam-ov .cam-sh{width:74px;height:74px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.28);cursor:pointer;padding:0}#cam-ov .cam-sh:active{background:#fff}#cam-ov .cam-top{position:absolute;top:max(16px,env(safe-area-inset-top));inset-inline:16px;display:flex;justify-content:space-between;align-items:center}#cam-ov .cam-chip{border:0;border-radius:99px;padding:9px 16px;background:rgba(255,255,255,.2);color:#fff;font:inherit;font-size:14px;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}#cam-ov .cam-card{position:relative;background:#1c1c20;color:#eee;border:1px solid #333;border-radius:18px;padding:22px 20px;width:390px;max-width:calc(100% - 32px);box-sizing:border-box;text-align:start}#cam-ov .cam-card h3{margin:0 0 10px;font-size:18px}#cam-ov .cam-card p{margin:0 0 16px;line-height:1.85;font-size:14.5px;color:#cfcfd6}#cam-ov .cam-r{display:flex;flex-wrap:wrap;gap:10px}#cam-ov .cam-b{font:inherit;font-size:14.5px;border-radius:99px;padding:10px 18px;border:1px solid #444;background:transparent;color:#eee;cursor:pointer;min-height:42px}#cam-ov .cam-b.p{background:#d6382f;border-color:#d6382f;color:#fff;font-weight:700}';
  document.head.appendChild(st); })();
(function () { if (document.getElementById('cam-css2')) return; const st = document.createElement('style'); st.id = 'cam-css2';
  st.textContent = '#cam-ov:not(.cd){background:rgba(8,8,10,.94);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}#cam-ov .cam-box{position:absolute;inset:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom)) 12px;max-width:620px;margin:0 auto;border:3px solid var(--accent-fill,#d6382f);border-radius:26px;overflow:hidden;background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 0 30px color-mix(in srgb,var(--accent-fill,#d6382f) 55%,transparent)}#cam-ov .cam-fr{position:absolute;inset:16% 10%;pointer-events:none}#cam-ov .cam-fr i{position:absolute;width:34px;height:34px;border:0 solid var(--accent-fill,#d6382f);opacity:.95}#cam-ov .cam-fr i:nth-child(1){top:0;left:0;border-top-width:4px;border-left-width:4px;border-top-left-radius:14px}#cam-ov .cam-fr i:nth-child(2){top:0;right:0;border-top-width:4px;border-right-width:4px;border-top-right-radius:14px}#cam-ov .cam-fr i:nth-child(3){bottom:0;left:0;border-bottom-width:4px;border-left-width:4px;border-bottom-left-radius:14px}#cam-ov .cam-fr i:nth-child(4){bottom:0;right:0;border-bottom-width:4px;border-right-width:4px;border-bottom-right-radius:14px}#cam-ov .cam-nm{position:absolute;bottom:108px;inset-inline:0;text-align:center;font-weight:800;font-size:15px;letter-spacing:.2px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.7);pointer-events:none}#cam-ov .cam-top{top:14px;inset-inline:14px}#cam-ov .cam-sh{border-color:var(--accent-fill,#d6382f);background:rgba(255,255,255,.9);box-shadow:0 0 0 4px rgba(255,255,255,.35)}#cam-ov .cam-b.p{background:var(--accent-fill,#d6382f);border-color:var(--accent-fill,#d6382f)}#cam-ov .cam-bar{bottom:22px}';
  document.head.appendChild(st); })();
function camOpen(cb, onCancel) {
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.isSecureContext) { visPick(cb); return; }
  let old = document.getElementById('cam-ov'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'cam-ov'; ov.dir = 'rtl'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
  let stream = null, facing = 'environment', blob = null, shut = false, url = '';
  const IOSd = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ICX = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', ICF = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0113.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 01-13.7 5.6L4 16M4 20v-4h4"/></svg>';
  const stop = () => { if (stream) { stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null; } };
  const kd = e => { if (e.key === 'Escape') end(true); };
  const end = c => { if (shut) return; shut = true; stop(); if (url) URL.revokeObjectURL(url); ov.remove(); document.removeEventListener('keydown', kd); if (c && onCancel) onCancel(); };
  document.addEventListener('keydown', kd);
  const card = (title, text, btns) => new Promise(res => { stop(); ov.className = 'cd'; ov.innerHTML = '<div class="cam-card"><h3>' + esc(title) + '</h3><p>' + text + '</p><div class="cam-r">' + btns.map(b => '<button type="button" class="cam-b' + (b[2] ? ' p' : '') + '" data-k="' + b[0] + '">' + esc(b[1]) + '</button>').join('') + '</div></div>'; ov.onclick = e => { const k = e.target.closest('[data-k]'); if (k) { ov.onclick = null; res(k.dataset.k); } }; });
  const gallery = () => { end(false); visPick(cb); };
  async function live() {
    ov.className = ''; ov.innerHTML = '<div class="cam-box"><video playsinline muted autoplay></video><div class="cam-fr" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="cam-nm">' + esc(coPN()) + '</div><div class="cam-top"><button type="button" class="cam-ic" data-c="x" aria-label="إغلاق">' + ICX + '</button><button type="button" class="cam-chip" data-c="gal">اختيار من المعرض</button></div><div class="cam-bar"><span style="width:48px"></span><button type="button" class="cam-sh" data-c="shot" aria-label="التقاط الصورة"></button><button type="button" class="cam-ic" data-c="flip" aria-label="تبديل الكاميرا" hidden>' + ICF + '</button></div></div>';
    const v = ov.querySelector('video'); v.srcObject = stream; try { await v.play(); } catch (_) { }
    const tr = stream.getVideoTracks()[0]; if (tr) tr.onended = () => { if (!shut && !blob) open(); };
    try { const dv = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); if (dv.length > 1) ov.querySelector('[data-c=flip]').hidden = false; } catch (_) { }
    ov.onclick = async e => {
      const b = e.target.closest('[data-c]'); if (!b) return; const k = b.dataset.c;
      if (k === 'x') end(true); else if (k === 'gal') gallery();
      else if (k === 'flip') { facing = facing === 'environment' ? 'user' : 'environment'; stop(); open(); }
      else if (k === 'shot') {
        const w = v.videoWidth, h = v.videoHeight; if (!w || !h) return; const sc = Math.min(1, 1920 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        c.toBlob(bl => { if (!bl) return; blob = bl; url = URL.createObjectURL(bl); ov.innerHTML = '<div class="cam-box"><img class="cam-img" alt="الصورة الملتقطة" src="' + url + '"><div class="cam-nm">' + esc(coPN()) + '</div><div class="cam-bar" style="gap:12px"><button type="button" class="cam-b" data-c="re" style="background:rgba(255,255,255,.2);border-color:transparent;color:#fff">إعادة التصوير</button><button type="button" class="cam-b p" data-c="use">استخدام الصورة</button></div></div>'; ov.onclick = e2 => { const b2 = e2.target.closest('[data-c]'); if (!b2) return; if (b2.dataset.c === 're') { URL.revokeObjectURL(url); url = ''; blob = null; open(); } else if (b2.dataset.c === 'use') { const f = new File([blob], 'photo-' + Date.now() + '.jpg', { type: 'image/jpeg' }); end(false); cb(f); } }; }, 'image/jpeg', 0.88);
      }
    };
  }
  async function open() {
    try { stop(); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); try { localStorage.setItem('osoul-cam-ok', '1'); } catch (_) { } if (shut) { stop(); return; } await live(); }
    catch (e) {
      if (shut) return; const nm = e && e.name;
      if (nm === 'NotAllowedError' || nm === 'SecurityError' || nm === 'PermissionDeniedError') {
        try { localStorage.removeItem('osoul-cam-ok'); } catch (_) { }
        const how = IOSd ? 'افتح «الإعدادات» في الجوال، ثم Safari، ثم «الكاميرا»، واختر «سماح». أو اضغط على الرمز (aA) في شريط العنوان، ثم «إعدادات الموقع»، ثم «الكاميرا»، واختر «سماح».' : 'اضغط على رمز القفل بجانب عنوان الموقع، ثم «الأذونات»، ثم «الكاميرا»، واختر «سماح».';
        const k = await card('لم يُسمح بفتح الكاميرا', 'لتصوير الصورة من داخل البوابة يلزم السماح بالكاميرا. ' + how, [['retry', 'حاول مرة أخرى', 1], ['gal', 'اختيار من المعرض'], ['x', 'إغلاق']]);
        if (k === 'retry') { ov.className = ''; open(); } else if (k === 'gal') gallery(); else end(true);
      } else if (nm === 'NotFoundError' || nm === 'DevicesNotFoundError' || nm === 'OverconstrainedError') {
        const k = await card('لا توجد كاميرا متاحة', 'لم يتم العثور على كاميرا في هذا الجهاز. يمكنك اختيار صورة من المعرض.', [['gal', 'اختيار من المعرض', 1], ['x', 'إغلاق']]); if (k === 'gal') gallery(); else end(true);
      } else {
        try { localStorage.removeItem('osoul-cam-ok'); } catch (_) { }
        const k = await card('تعذر تشغيل الكاميرا', 'لم تبدأ الكاميرا (' + esc((e && (e.name || e.message)) || 'خطأ غير معروف') + '). أغلق أي تطبيق آخر يستخدم الكاميرا ثم حاول مرة أخرى، أو اختر صورة من المعرض.', [['retry', 'حاول مرة أخرى', 1], ['gal', 'اختيار من المعرض'], ['x', 'إغلاق']]);
        if (k === 'retry') { ov.className = ''; open(); } else if (k === 'gal') gallery(); else end(true);
      }
    }
  }
  (async () => {
    let ok = false; try { ok = localStorage.getItem('osoul-cam-ok') === '1'; } catch (_) { }
    if (!ok) { const k = await card('السماح باستخدام الكاميرا', 'لتصوير القائمة أو المرفق داخل البوابة نحتاج إلى إذنك لفتح كاميرا الجوال. بعد الضغط على «متابعة» ستظهر رسالة من جوالك، اختر «سماح». لا تُحفظ أي صورة إلا إذا اخترت استخدامها.', [['go', 'متابعة', 1], ['gal', 'اختيار من المعرض'], ['x', 'رجوع']]); if (k === 'gal') return gallery(); if (k !== 'go') return end(true); }
    open();
  })();
}
/* ---------- المفضلة ولصق القائمة ---------- */
function cpFavSave() { try { localStorage.setItem(cpFavKey(), JSON.stringify([...CP.fav.values()])); } catch (e) { } }
async function cpFavView() {
  const m = document.getElementById('cp-main'); m.innerHTML = '<h2 class="cp-h">المفضلة</h2><p class="cp-sub cp-hi">الأصناف التي حفظتها لتعود إليها بسرعة وتضيفها إلى طلبك.</p><div id="cp-fl">' + SKL(3) + '</div><div id="cp-cart"></div>';
  const list = [...CP.fav.values()];
  if (!list.length) { document.getElementById('cp-fl').innerHTML = EMP('box', 'لا توجد أصناف في المفضلة. اضغط النجمة بجانب أي صنف ليظهر هنا.'); cpCart(); return; }
  const out = [], tok = ++CP.t;
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(async f => { try { const r = await cpRpc('portal_search', { p_q: f.no, p_brand: null, p_limit: 8 }); const hit = (r || []).find(x => x.id === f.id); out.push(hit || { ...f, gone: true }); } catch (e) { out.push({ ...f, gone: true }); } }));
  if (CP.tab !== 'fav') return;
  CP.favRes = out.filter(x => !x.gone); const el = document.getElementById('cp-fl'); if (!el) return;
  const sp = !!CP.me.show_prices, gone = out.filter(x => x.gone);
  CP.favGone = gone; cpFavDraw();
}
function cpFavDraw() {
  const el = document.getElementById('cp-fl'); if (!el) return; const sp = !!CP.me.show_prices, gone = CP.favGone || [], all = CP.favRes || [];
  const nn = all.filter(x => x.brand === 'n').length, tt = all.filter(x => x.brand === 't').length, bf = nn && tt ? (CP.favf || '') : '', rows = cpSortRows(bf ? all.filter(x => x.brand === bf) : all);
  const bar = nn && tt ? `<div class="cp-vw" role="group" aria-label="تصفية المفضلة حسب الماركة" style="margin-bottom:10px">${[['', 'الكل', all.length], ['t', 'تويوتا', tt], ['n', 'نيسان', nn]].map(x => `<button type="button" data-cpa="fvf" data-v="${x[0]}" class="${x[0] === bf ? 'on' : ''}">${x[1]} (${x[2]})</button>`).join('')}</div>` : '';
  el.innerHTML = bar + (rows.length > 1 ? `<div class="cp-tools cp-acts">${cpSortBtn(!!(nn && tt))}</div>` : '') + (rows.length ? `<div class="cp-list">${cpHead(sp)}${rows.map(r => cpRow(r, sp)).join('')}</div>` : '') + (gone.length ? `<div class="cp-rs">لم تعد هذه الأصناف متاحة:<ul>${gone.map(g => `<li>${esc(g.no)} <button type="button" class="cp-btn sm ghost" data-cpfav="${esc(g.id)}">إزالة</button></li>`).join('')}</ul></div>` : '');
  cpCart();
}
const cpNorm = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const cpDig = v => String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
/* سطر مثل: 16400-0W000 x3  أو  16400-0W000 3  أو  3 × 16400-0W000 */
function cpParse(text) {
  const map = new Map();
  cpDig(text).split(/\r?\n|;|،/).forEach(line => {
    const tk = line.replace(/[×*]/g, ' x ').split(/[\s,\t:=]+/).filter(Boolean); if (!tk.length) return;
    let pi = tk.findIndex(w => /\d/.test(w) && cpNorm(w).length >= 4 && !/^x\d+$/i.test(w) && !/^(19|20)\d\d$/.test(w) && !/^\d{1,4}$/.test(w)); if (pi < 0) {
      /* سطر بوصف فقط (مثل «قماش صني أمامي» أو «مساعد التيما أمامي 2020»): يُبحث عنه بالكلمات */
      const FILL = /^(عدد|حبة|حبه|حبات|قطعة|قطع|الكمية|كمية|pcs|pc)$/i; let q = 1, w = tk.filter(x => !FILL.test(x));
      const xi = w.findIndex(x => /^x\d{1,3}$/i.test(x)); if (xi >= 0) { q = +w[xi].slice(1); w.splice(xi, 1); }
      else if (w.length > 1 && /^\d{1,3}$/.test(w[w.length - 1])) q = +w.pop(); else if (w.length > 1 && /^\d{1,3}$/.test(w[0])) q = +w.shift();
      const desc = w.filter(x => !/^x$/i.test(x)).join(' ').trim(); if (cpTx(desc).replace(/[^\u0600-\u06FFa-z]/g, '').length < 3) return;
      const k = 'd:' + cpTx(desc), o = map.get(k); q = Math.min(9999, Math.max(1, q)); if (o) o.qty = Math.min(9999, o.qty + q); else map.set(k, { part: '', desc, qty: q, hint: '' }); return;
    }
    const part = tk[pi]; let q = 1, qi = -1;
    for (let i = 0; i < tk.length; i++) { if (i === pi) continue; const w = tk[i].replace(/^x/i, ''); if (/^\d{1,4}$/.test(w)) { q = +w; qi = i; break; } }
    const hint = tk.filter((w, i) => i !== pi && i !== qi && !/^x$/i.test(w)).join(' ');
    q = Math.min(9999, Math.max(1, q)); const k = cpNorm(part), o = map.get(k); if (o) { o.qty = Math.min(9999, o.qty + q); if (hint && !o.hint) o.hint = hint; } else map.set(k, { part, qty: q, hint });
  });
  return [...map.values()];
}
/* الجوال فقط: تثبيت الخلفية أثناء فتح أي نافذة (iOS يتجاهل overflow:hidden على body) */
(function () {
  const mq = window.matchMedia('(max-width:760px)'); let y = 0, on = false;
  const sync = () => {
    if (!mq.matches && !on) return;
    const open = mq.matches && !!document.getElementById('cp-ov'), b = document.body;
    if (open && !on) { on = true; y = window.scrollY || 0; b.style.cssText += ';position:fixed;top:-' + y + 'px;left:0;right:0;width:100%'; }
    else if (!open && on) { on = false; b.style.position = b.style.top = b.style.left = b.style.right = b.style.width = ''; window.scrollTo(0, y); }
  };
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
})();
function cpDlg(html) { let o = document.getElementById('cp-ov'); if (!o) { o = document.createElement('div'); o.id = 'cp-ov'; o.className = 'cp-ov'; o.addEventListener('click', e => { if (e.target === o) o.remove(); }); document.getElementById('cp').appendChild(o); } delete o.dataset.cart; o.innerHTML = `<div class="cp-dl" role="dialog" aria-modal="true">${html}</div>`; return o; }
/* حروف يلتبس رسمها باليد في لاحقة الرقم (بعد الشرطة): نجرّب بدائلها عند عدم وجود تطابق */
const CP_SW = { '2': 'Z', 'Z': '2', '0': 'O', 'O': '0', '5': 'S', 'S': '5', '1': 'I', 'I': '1', '8': 'B', 'B': '8' };
function cpVariants(part) {
  const out = [part], i = part.indexOf('-'); if (i < 0) return out;
  const head = part.slice(0, i + 1), suf = part.slice(i + 1);
  for (let k = 0; k < suf.length && out.length < 7; k++) { const u = suf[k].toUpperCase(); if (CP_SW[u]) out.push(head + suf.slice(0, k) + CP_SW[u] + suf.slice(k + 1)); }
  return out;
}
const cpTx = t => String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9\u0600-\u06FF.]+/g, ' ').trim();
/* يطابق ما كتبه العميل بجانب الرقم (سيارة، موديل، حجم محرك، سلندر) مع وصف الأصناف المرشحة */
function cpPick(hint, opts) {
  const ws = cpTx(hint).split(' ').filter(w => w.length >= 2 || /\d/.test(w)); if (!ws.length) return null;
  const sc = opts.map(o => { const d = ' ' + cpTx((o.descr || '') + ' ' + (o.category || '')) + ' '; return ws.reduce((a, w) => a + (d.includes(w) ? 1 : 0), 0); });
  const m = Math.max(...sc); if (m < 1 || sc.filter(x => x === m).length !== 1) return null; return opts[sc.indexOf(m)];
}
/* رقم لم يوجد في الكتالوج: يؤكده العميل فيُضاف سطرًا خاصًا (طلب بحث)، وتبحث عنه الشركة وتسعّره */
const cpFreeOk = no => { const t = String(no || '').trim(); return /^[A-Za-z0-9][A-Za-z0-9\-\. \/]{3,38}$/.test(t) && /\d/.test(t); };
const CP_FREE_NOTE = 'سنبحث عنه ونعود إليك بالسعر';
const cpUnkHtml = unk => unk && unk.length ? `<div class="cp-amb"><p class="cp-sub">لم نجد هذه الأرقام في الكتالوج. اختر من المقترح إن وُجد، أو أضفها كما هي لنبحث عنها ونعود إليك بالسعر:</p>${unk.map((a, i) => `<div class="cp-ab"><b dir="ltr">${esc(a.part)}</b> ×${a.qty}${(a.sug || []).length ? `<small>هل تقصد:</small>${a.sug.map((o, j) => `<button type="button" class="cp-btn sm ghost" data-cpsg="${i}:${j}"><span dir="ltr">${esc(o.no)}</span> ${esc(String(o.descr || '').slice(0, 40))} · ${o.brand === 't' ? 'تويوتا' : o.brand === 'n' ? 'نيسان' : esc(o.brand || '')}</button>`).join('')}` : ''}<small>أو أضفه كما هو، واختر ماركة القطعة:</small><button type="button" class="cp-btn sm ghost" data-cpunk="${i}:t">إضافة كما هو · تويوتا</button><button type="button" class="cp-btn sm ghost" data-cpunk="${i}:n">إضافة كما هو · نيسان</button></div>`).join('')}</div>` : '';
async function cpAddLines(lines) {
  const miss = [], amb = [], near = [], unk = []; let ok = 0; CP.amb = []; CP.unk = [];
  const put = (hit, q) => { const old = CP.cart.get(hit.id); CP.cart.set(hit.id, { id: hit.id, no: hit.no, descr: hit.descr, brand: hit.brand, qty: Math.min(9999, (old ? old.qty : 0) + q), price: hit.price }); };
  /* أسطر الوصف فقط: بحث بالكلمات (كل الكلمات يجب أن تظهر في الوصف) مع مراعاة سنة الموديل ضمن نطاق السنوات المكتوب في الصنف */
  const descLines = lines.filter(L => L.desc && !L.part); lines = lines.filter(L => !(L.desc && !L.part));
  for (const L of descLines) {
    try {
      const yr = (L.desc.match(/\b(19|20)\d\d\b/) || [])[0], q = L.desc.replace(/\b(19|20)\d\d\b/g, ' ').replace(/\s+/g, ' ').trim();
      let r = await cpRpc('portal_search', { p_q: q, p_brand: null, p_limit: 60 }) || [];
      if (yr && r.length > 1) { const y = +yr, fy = r.filter(x => { const d = cpDig(String(x.descr || '')); if (new RegExp('(^|\\D)' + yr + '(\\D|$)').test(d)) return true; return [...d.matchAll(/(\d{4})\s*[\/\-]\s*(\d{4})/g)].some(m => Math.min(+m[1], +m[2]) <= y && y <= Math.max(+m[1], +m[2])); }); if (fy.length) r = fy; }
      r.sort((a, b) => String(a.descr || '').length - String(b.descr || '').length);
      if (r.length === 1) { put(r[0], L.qty); ok++; near.push(L.desc + ' ← ' + r[0].no + ' (حسب الوصف)'); }
      else if (r.length > 1) amb.push({ part: L.desc, qty: L.qty, hint: '', opts: r.slice(0, 8) });
      else miss.push(L.desc);
    } catch (e) { miss.push(L.desc); }
  }
  for (let i = 0; i < lines.length; i += 5) await Promise.all(lines.slice(i, i + 5).map(async L => {
    try { let hit = null, c = [];
      /* أرقام الشركة الداخلية تبدأ بحرف J (مثل J41060-6N091 أو JE4303-4CE1C) والكتالوج بدونه: نزيله قبل البحث */
      const bare = String(L.part).replace(/^j(?=\d|[a-z]\d)/i, '');
      for (const v of cpVariants(bare)) { const r = await cpRpc('portal_search', { p_q: v, p_brand: null, p_limit: 60 }) || [], k = cpNorm(v);
        hit = r.find(x => cpNorm(x.no) === k); if (hit) { if (v !== bare) near.push(L.part + ' ← ' + hit.no); break; }
        const cc = k.length >= 5 ? r.filter(x => cpNorm(x.no).startsWith(k)) : []; if (cc.length > 1 && k.length >= 7) { /* مفتاح كافٍ (نيسان 7 / تويوتا 10): إن كانت كل النتائج نفس القطعة بلواحق مختلفة (-JAPAN، -N…) نختار الأقصر رقمًا */
          const b10 = cpNorm(cc[0].no).slice(0, 10); if (cc.every(x => cpNorm(x.no).slice(0, 10) === b10)) { const pk = cpPick(L.hint, cc) || cc.slice().sort((x, y) => x.no.length - y.no.length)[0]; hit = pk; near.push(L.part + ' ← ' + pk.no); break; } }
        if (cc.length === 1) { hit = cc[0]; near.push(L.part + ' ← ' + hit.no); break; } if (cc.length > 1 && !c.length) c = cc; }
      if (!hit && c.length) { const pk = cpPick(L.hint, c); if (pk) { hit = pk; near.push(L.part + ' ← ' + pk.no + ' (حسب الوصف)'); } else { amb.push({ part: L.part, qty: L.qty, hint: L.hint, opts: c.slice(0, 6) }); return; } }
      if (!hit) { if (cpFreeOk(L.part)) { let sug = []; try { const k = cpNorm(L.part); if (k.length >= 5) { const r = await cpRpc('portal_search', { p_q: k.slice(0, 5), p_brand: null, p_limit: 60 }) || [], cl = x => { const n = cpNorm(x.no); let i = 0; while (i < k.length && i < n.length && k[i] === n[i]) i++; return i; }; sug = r.map(x => ({ x, c: cl(x) })).filter(o => o.c >= 5).sort((u, v) => v.c - u.c || String(u.x.no).length - String(v.x.no).length).slice(0, 4).map(o => o.x); } } catch (_) { } unk.push({ part: String(L.part).trim(), qty: L.qty, sug }); } else miss.push(L.part); return; } put(hit, L.qty); ok++; }
    catch (e) { miss.push(L.part); } }));
  CP.amb = amb; CP.unk = unk; cpSave(); cpCart(); cpRes(); return { ok, miss, amb, near, unk };
}
/* قراءة ملف xlsx بدون مكتبات: فك الأرشيف ثم استخراج نصوص الخلايا صفًّا صفًّا */
async function cpXlsxText(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer), td = new TextDecoder();
  let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('xlsx');
  const n = dv.getUint16(e + 10, true), F = {}; let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < n && dv.getUint32(p, true) === 0x02014b50; i++) { const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true); F[td.decode(buf.subarray(p + 46, p + 46 + nl))] = { m: dv.getUint16(p + 10, true), c: dv.getUint32(p + 20, true), o: dv.getUint32(p + 42, true) }; p += 46 + nl + xl + cl; }
  const rd = async nm => { const f = F[nm]; if (!f) return ''; const st = f.o + 30 + dv.getUint16(f.o + 26, true) + dv.getUint16(f.o + 28, true), d = buf.subarray(st, st + f.c); if (f.m === 0) return td.decode(d); return await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  const X = t => new DOMParser().parseFromString(t, 'application/xml'), ss = [];
  X(await rd('xl/sharedStrings.xml')).querySelectorAll('si').forEach(si => ss.push([...si.querySelectorAll('t')].map(t => t.textContent).join('')));
  const out = [];
  for (const nm of Object.keys(F).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort().slice(0, 3)) {
    X(await rd(nm)).querySelectorAll('row').forEach(r => { const cells = []; r.querySelectorAll('c').forEach(c => { const t = c.getAttribute('t'), v = c.querySelector('v'); let x = ''; if (t === 's') x = ss[+(v && v.textContent)] || ''; else if (t === 'inlineStr') x = [...c.querySelectorAll('t')].map(z => z.textContent).join(''); else if (v) x = v.textContent; if (x !== '') cells.push(String(x).trim()); }); if (cells.length) out.push(cells.join(' ')); });
  }
  return out.join('\n');
}
const cpB64 = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('read')); r.readAsDataURL(file); });
async function cpFileLines(file) {
  const nm = (file.name || '').toLowerCase(), ty = file.type || '';
  if (/^image\//.test(ty) || /\.(jpe?g|png|webp|heic|gif)$/.test(nm)) return (await visRead(file)).map(x => ({ part: x.part, qty: x.qty || 1, hint: x.note || '' }));
  if (ty === 'application/pdf' || /\.pdf$/.test(nm)) {
    if (file.size > 5 * 1048576) { const e = new Error('big'); e.status = 413; throw e; }
    const r = await cloud.http('/functions/v1/parts-vision', { method: 'POST', body: JSON.stringify({ pdf: await cpB64(file) }) });
    visRead.dbg = r && r.debug || null;
    return (r && Array.isArray(r.items) ? r.items : []).filter(x => x && x.part).map(x => ({ part: x.part, qty: x.qty || 1, hint: x.note || '' }));
  }
  if (/\.xlsx$/.test(nm)) return cpParse(await cpXlsxText(file));
  if (/\.xls$/.test(nm)) { const e = new Error('xls'); e.xls = 1; throw e; }
  return cpParse(await file.text());
}
function cpFileImport() {
  let f = document.getElementById('cp-imf'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*,.pdf,.xlsx,.csv,.txt'; f.id = 'cp-imf'; f.hidden = true; document.body.appendChild(f); }
  f.value = ''; f.onchange = async () => {
    const x = f.files && f.files[0]; if (!x) return;
    const o = cpDlg(`<h3>قراءة الملف</h3><p class="cp-sub" dir="auto">${esc(x.name)}</p><div id="cp-prs">${SKL(2)}</div><div class="row"><button class="cp-btn ghost" type="button" id="cp-pcl">إغلاق</button></div>`);
    o.querySelector('#cp-pcl').onclick = () => o.remove(); const box = o.querySelector('#cp-prs');
    try {
      const lines = await cpFileLines(x);
      if (!lines.length) { box.innerHTML = '<p class="cp-er">لم أجد أرقام قطع في الملف.' + visDbg() + '</p>'; return; }
      const { ok, miss, amb, near, unk } = await cpAddLines(lines.slice(0, 150));
      box.innerHTML = `<div class="cp-rs">قرأتُ <b>${lines.length}</b> صنف، وأُضيف <b>${ok}</b> إلى السلة. راجع الكميات في السلة قبل الإرسال.${near.length ? `<br>أُكملت أرقام ناقصة تلقائيًا:<ul>${near.map(m => `<li dir="ltr">${esc(m)}</li>`).join('')}</ul>` : ''}${miss.length ? `<br>تأكد من هذه الأصناف وأعد كتابتها بشكل أوضح:<ul>${miss.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}</div>${cpAmbHtml(amb)}${cpUnkHtml(unk)}`;
      if (ok || amb.length || unk.length) { toast('أُضيف ' + ok + ' صنف إلى السلة', 'ok'); const row = o.querySelector('.row'); row.insertAdjacentHTML('afterbegin', '<button class="cp-btn" type="button" id="cp-pvw">عرض السلة</button>'); o.querySelector('#cp-pvw').onclick = () => { o.remove(); cpCartDlg(); }; }
    } catch (e) { box.innerHTML = '<p class="cp-er">' + (e && e.xls ? 'صيغة xls القديمة غير مدعومة. احفظ الملف بصيغة xlsx أو PDF.' : esc(e && e.status ? visErr(e) : 'تعذرت قراءة الملف. تأكد من أنه xlsx أو PDF أو صورة أو CSV.')) + '</p>'; }
  }; f.click();
}
const cpAmbHtml = amb => amb.length ? `<div class="cp-amb"><p class="cp-sub">اختر الصنف المقصود:</p>${amb.map((a, i) => `<div class="cp-ab"><b dir="auto">${esc(a.part)}</b> ×${a.qty}${a.hint ? ` <small>${esc(a.hint)}</small>` : ''}${a.opts.map((o, j) => `<button type="button" class="cp-btn sm ghost" data-cpamb="${i}:${j}"><span dir="ltr">${esc(o.no)}</span> ${esc(o.descr || '')}</button>`).join('')}</div>`).join('')}</div>` : '';
function cpPasteOpen(shot, photo) {
  if (shot) { camOpen(f => cpPasteOpen(false, f), () => { }); return; }
  const o = cpDlg(`<h3>${photo ? 'الأصناف المقروءة من الصورة' : 'كتابة أو لصق قائمة أصناف'}</h3><p class="cp-sub">اكتب أو الصق أرقام القطع وكمياتها، كل صنف في سطر، مثل:</p><p class="cp-sub" dir="ltr" style="text-align:left;margin:0 0 10px;color:var(--ink)">16400-0W000 x3<br>90915-YZZD4 10</p><button class="cp-btn sm ghost" type="button" id="cp-pph" style="margin-bottom:8px;display:inline-flex;gap:6px;align-items:center"><svg style="width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg> تصوير أو اختيار صورة</button><textarea id="cp-pt" placeholder="16400-0W000 x3&#10;90915-YZZD4 10" aria-label="قائمة الأصناف"></textarea><div id="cp-prs"></div><div class="row"><button class="cp-btn" type="button" id="cp-pgo">إضافة إلى السلة</button><button class="cp-btn ghost" type="button" id="cp-pcl">إغلاق</button></div>`);
  const ta = o.querySelector('#cp-pt'); if (!photo) ta.focus(); o.querySelector('#cp-pcl').onclick = () => o.remove();
  const rd = async f => { const box = o.querySelector('#cp-prs'), bt = o.querySelector('#cp-pph'); bt.disabled = true; box.innerHTML = SKL(2);
    try { const it = await visRead(f); if (!it.length) { box.innerHTML = '<p class="cp-er">لم أجد أرقام قطع في الصورة. جرّب صورة أقرب وأوضح.' + visDbg() + '</p>'; }
      else { ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + it.map(x => x.part + ' x' + (x.qty || 1) + (x.note ? ' ' + x.note : '')).join('\n'); box.innerHTML = `<div class="cp-rs">قرأتُ <b>${it.length}</b> صنف من الصورة. راجع الأرقام وصحّح ما يلزم، ثم اضغط «إضافة إلى السلة».</div>`; } }
    catch (e) { box.innerHTML = '<p class="cp-er">' + esc(visErr(e)) + '</p>'; } bt.disabled = false; }; const ph = () => camOpen(rd);
  o.querySelector('#cp-pph').onclick = ph; if (photo) rd(photo);
  o.querySelector('#cp-pgo').onclick = async () => {
    const b = o.querySelector('#cp-pgo'), box = o.querySelector('#cp-prs'), lines = cpParse(ta.value);
    if (!lines.length) { box.innerHTML = '<p class="cp-er">لم أجد أرقام قطع أو أوصافًا في النص.</p>'; return; }
    if (lines.length > 150) { box.innerHTML = '<p class="cp-er">الحد الأقصى 150 صنفًا في المرة.</p>'; return; }
    b.disabled = true; b.innerHTML = '<span class="cp-spin"></span> جارٍ البحث…';
    const { ok, miss, amb, near, unk } = await cpAddLines(lines); b.disabled = false; b.textContent = 'إضافة إلى السلة';
    box.innerHTML = `<div class="cp-rs">أُضيف <b>${ok}</b> صنف إلى السلة.${near.length ? `<br>أُكملت أرقام ناقصة أو أوصاف تلقائيًا، راجعها في السلة.` : ''}${miss.length ? `<br>تأكد من هذه الأصناف وأعد كتابتها بشكل أوضح:<ul>${miss.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>${cpAmbHtml(amb)}${cpUnkHtml(unk)}`;
    if (ok && !miss.length && !amb.length && !unk.length) setTimeout(() => { const ov = document.getElementById('cp-ov'); if (ov) ov.remove(); }, 1200);
    toast(ok ? 'أُضيف ' + ok + ' صنف إلى السلة' : 'لم نجد أي صنف مطابق', ok ? 'ok' : 'er');
  };
}
document.addEventListener('click', async e => {
  if (!CP) return; const sp = e.target.closest('[data-cpstep]');
  if (sp) { const inp = sp.parentElement.querySelector('input'); if (inp) { const v = Math.min(9999, Math.max(1, (Math.floor(Number(inp.value)) || 1) + Number(sp.dataset.cpstep))); inp.value = v; inp.classList.remove('bump'); void inp.offsetWidth; inp.classList.add('bump'); if (inp.dataset.cpcq) inp.dispatchEvent(new Event('change', { bubbles: true })); } return; }
  if (e.target.closest('[data-cpgo]')) { cpCartDlg(); return; }
  const t = e.target.closest('[data-cpcs],[data-cpre],[data-cpwz],[data-cpchat],[data-cpgc],[data-cpt],[data-cpb],[data-cpadd],[data-cpdel],[data-cpdoc],[data-cpamb],[data-cpunk],[data-cpsg],[data-cpa],[data-cpo],[data-cpr],[data-cpretb],[data-cpfav]'); if (!t) return;
  if (t.dataset.cpcs) { CP.rp = !!t.dataset.cprp; if (CP.rp || t.dataset.cpcs !== 'chat') CP.fo = 0; CP.cs = t.dataset.cpcs; document.querySelectorAll('[data-cpcs]').forEach(b => b.classList.toggle('on', !!b.closest('.cp-vw') && b.dataset.cpcs === t.dataset.cpcs)); cpChatDraw(); }
  else if (t.dataset.cpre) cpReorder(t.dataset.cpre, t);
  else if (t.dataset.cpwz) cpWizAct(t.dataset.cpwz);
  
  else if (t.dataset.cpgc !== undefined) { return; const k = t.dataset.cpgc, S = CP.goAll ? (CP.gx = CP.gx || new Set()) : (CP.go = CP.go || new Set()); if (S.has(k)) S.delete(k); else S.add(k); const y0 = t.getBoundingClientRect().top; cpRes(); const nb = [...document.querySelectorAll('[data-cpgc]')].find(x => x.dataset.cpgc === k); if (nb) { const d = nb.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) window.scrollBy(0, d); } }
  else if (t.dataset.cpa === 'gall') { return; CP.goAll = !CP.goAll; CP.gx = new Set(); if (!CP.goAll) CP.go = new Set(); cpRes(); }
  else if (t.dataset.cpfav) { const id = t.dataset.cpfav; if (CP.fav.has(id)) CP.fav.delete(id); else { const r = cpFind(id); if (r) CP.fav.set(id, { id: r.id, no: r.no, descr: r.descr, brand: r.brand }); } cpFavSave(); if (CP.tab === 'fav') { const row = t.closest('.cp-it'); if (!CP.fav.has(id) && row) row.remove(); if (!CP.fav.size) cpFavView(); } else { t.classList.toggle('on', CP.fav.has(id)); t.setAttribute('aria-pressed', CP.fav.has(id)); } if (t.closest('li')) t.closest('li').remove(); }
  else if (t.dataset.cpa === 'paste') cpPasteOpen();
  else if (t.dataset.cpa === 'inst') { try { localStorage.setItem('cp-inst-d', '1'); } catch (_) { } const cb = document.getElementById('cp-inst'); if (cb) cb.remove(); cpInstall(); }
  else if (t.dataset.cpa === 'instx') { try { localStorage.setItem('cp-inst-x', String(Date.now())); } catch (_) { } const b = document.getElementById('cp-inst'); if (b) b.remove(); }
  else if (t.dataset.cpa === 'stmt') cpStmtView(CP.sp || 'm');
  else if (t.dataset.cpa === 'stmtp') cpStmtView(t.dataset.v);
  else if (t.dataset.cpa === 'stmtpdf') cpStmtPdf();
  else if (t.dataset.cpa === 'stmtback') cpDocsView();
  else if (t.dataset.cpa === 'shot') cpPasteOpen(true);
  else if (t.dataset.cpa === 'file') cpFileImport();
  else if (t.dataset.cpsg) { const [i, j] = t.dataset.cpsg.split(':').map(Number), a = (CP.unk || [])[i], o = a && a.sug && a.sug[j]; if (o) { const old = CP.cart.get(o.id); CP.cart.set(o.id, { id: o.id, no: o.no, descr: o.descr, brand: o.brand, qty: Math.min(9999, (old ? old.qty : 0) + a.qty), price: o.price }); cpSave(); cpCart(); toast('أُضيف إلى السلة', 'ok'); const row = t.closest('.cp-ab'); if (row) row.remove(); } }
  else if (t.dataset.cpunk) { const [i, br] = t.dataset.cpunk.split(':'), a = (CP.unk || [])[+i]; if (a) { const id = 'f:' + String(a.part).toUpperCase().replace(/[^A-Z0-9]/g, '') + ':' + br, old = CP.cart.get(id); CP.cart.set(id, { id, no: a.part, descr: CP_FREE_NOTE, brand: br, qty: Math.min(9999, (old ? old.qty : 0) + a.qty), price: null, free: true }); cpSave(); cpCart(); toast('أُضيف إلى السلة، وسنبحث عنه', 'ok'); const row = t.closest('.cp-ab'); if (row) row.remove(); } }
  else if (t.dataset.cpamb) { const [i, j] = t.dataset.cpamb.split(':').map(Number), a = (CP.amb || [])[i], o = a && a.opts[j]; if (o) { const old = CP.cart.get(o.id); CP.cart.set(o.id, { id: o.id, no: o.no, descr: o.descr, brand: o.brand, qty: Math.min(9999, (old ? old.qty : 0) + a.qty), price: o.price }); cpSave(); cpCart(); cpRes(); t.closest('.cp-ab').remove(); toast('أُضيف إلى السلة', 'ok'); } }
  else if (t.dataset.cpt) { CP.done = null; cpTab(t.dataset.cpt); }
  else if (t.dataset.cpb !== undefined) { CP.brand = t.dataset.cpb; document.querySelectorAll('.cp-bt').forEach(b => b.classList.toggle('on', b.dataset.cpb === CP.brand)); cpSearch(); }
  else if (t.dataset.cpadd) { const id = t.dataset.cpadd, r = cpFind(id), inp = document.querySelector('[data-cpq="' + id + '"]'), q = Math.floor(Number(inp && inp.value)); if (!r || !(q >= 1 && q <= 9999)) { toast('اكتب كمية صحيحة (1 إلى 9999)'); return; } CP.cart.set(id, { id, no: r.no, descr: r.descr, brand: r.brand, qty: q, price: r.price }); cpSave(); t.textContent = '✓ أُضيف'; t.classList.add('ok'); const row = t.closest('.cp-it'); if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); } setTimeout(() => { if (t.isConnected) { t.textContent = 'تحديث'; t.classList.remove('ok'); } }, 1100); cpCart(); }
  else if (t.dataset.cpdoc) { orDocOpen(t.dataset.cpdoc, t.dataset.n, t.dataset.nm); }
  else if (t.dataset.cpa === 'cf') { CP.cf = t.dataset.v || ''; cpCartDlg(true); }
  else if (t.dataset.cpa === 'fvf') { CP.favf = t.dataset.v || ''; cpFavDraw(); }
  else if (t.dataset.cpa === 'rtf') { CP.retf = t.dataset.v || ''; cpRetDraw(); }
  else if (t.dataset.cpa === 'obf') { CP.obf = t.dataset.v || ''; cpOrdersDraw(); }
  else if (t.dataset.cpa === 'dk') { CP.dk = t.dataset.v; cpDocsDraw(); }
  else if (t.dataset.cpa === 'dbf') { CP.dbf = t.dataset.v || ''; cpDocsDraw(); }
  else if (t.dataset.cpa === 'ocx') {
    t.disabled = true; const rs0 = await rsnAsk('إلغاء الطلب', 'اختر سبب إلغاء الطلب ليصل إلى ' + CO.pub + '.', RSN.orderC); t.disabled = false; if (!rs0) return; t.disabled = true;
    cpRpc('portal_cancel_order', { p_order: t.dataset.id, p_reason: rs0 }).then(ok => { if (ok === true || ok === 'true') { const o = (CP.orders || []).find(x => x.id === t.dataset.id); if (o) { o.status = 'canceled'; o.cancel_reason = rs0; o.canceled_by = 'customer'; } toast('أُلغي الطلب', 'ok'); cpOrdersDraw(); } else { t.disabled = false; toast('تعذر الإلغاء: قبلت الشركة الطلب أو تغيّرت حالته.'); if (CP.orders) { CP.orders = null; cpOrdersView(); } } }).catch(() => { t.disabled = false; toast('تعذر الإلغاء. تأكد من تشغيل ملف cancel-reasons.sql.'); });
  }
  else if (t.dataset.cpa === 'clr') { if (!t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'تأكيد الحذف'; setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.textContent = 'حذف الكل'; } }, 3000); } else { CP.cart.clear(); cpSave(); cpCart(); cpRes(); } }
  else if (t.dataset.cpdel) { CP.cart.delete(t.dataset.cpdel); cpSave(); cpCart(); cpRes(); }
  else if (t.dataset.cpo) cpOpenOrder(t.dataset.cpo);
  else if (t.dataset.cpr) cpOpenReturn(t.dataset.cpr);
  else if (t.dataset.cpretb) cpReturnDlg(t.dataset.cpretb);
  else if (t.dataset.cpa === 'more') cpMore();
  else if (t.dataset.cpa === 'of') { CP.of = t.dataset.v; cpOrdersDraw(); }
  else if (t.dataset.cpa === 'vw') { CP.grp = t.dataset.v === '1'; try { localStorage.setItem('cp-grp', CP.grp ? '1' : '0'); } catch (_) { } document.querySelectorAll('.cp-vw button[data-v]').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === CP.grp)); cpRes(); { const vw = document.querySelector('.cp-vw'); if (vw) { const r = vw.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .5) window.scrollBy(0, r.top - 90); } } }
  else if (t.dataset.cpa === 'submit') cpSubmit();
  else if (t.dataset.cpa === 'again') { CP.done = null; cpOrderView(); }
  else if (t.dataset.cpa === 'goto-orders') { CP.done = null; cpTab('orders'); }
  else if (t.dataset.cpa === 'pvx' || (CP.me.preview && (t.dataset.cpa === 'pw' || t.dataset.cpa === 'out'))) cpPvExit();
  else if (t.dataset.cpa === 'pw') pwOpen(false);
  else if (t.dataset.cpa === 'out') { cloud.logout(); CP = null; location.reload(); }
});
document.addEventListener('input', e => {
  if (!CP) return; const t = e.target;
  if (t.id === 'cp-q') { clearTimeout(CP.qt); const v = t.value; CP.qt = setTimeout(() => { CP.q = v; cpSearch(); }, 300); }
  else if (t.id === 'cp-note') CP.note = t.value;
});
document.addEventListener('change', e => {
  if (!CP) return; const t = e.target;
  if (t.id === 'cp-sort') { CP.sort = t.value; try { localStorage.setItem('cp-sort', t.value); } catch (_) { } if (CP.tab === 'order') { CP.res = []; CP.more = false; cpSearch(); } else if (CP.tab === 'fav') cpFavDraw(); return; }
  if (t.id === 'cp-pvp') { CP.me.show_prices = t.checked; CP.res = []; cpSearch(true); cpTab(CP.tab); return; }
  if (t.dataset && t.dataset.cpcq) { const x = CP.cart.get(t.dataset.cpcq), q = Math.floor(Number(t.value)); if (x && q >= 1 && q <= 9999) { x.qty = q; cpSave(); cpCart(); } else { toast('الكمية من 1 إلى 9999'); if (x) t.value = x.qty; } }
});
if (recov || recovErr) { /* رابط استعادة كلمة المرور: تظهر نافذة التعيين لا شاشة دخول البوابة */ }
else if (cpOn() || (cpIsOrderUrl() && !cloud.sess)) cpBoot();
/* رابط العميل على جهاز مسجَّل فيه موظف: بدل فتح شاشة الموظف بصمت، يُعرض خيار الخروج وفتح بوابة العملاء */
else if (cpIsOrderUrl() && cloud.sess && cloud.sess.kind !== 'customer') setTimeout(async () => {
  try { if (await uiConfirm('رابط العملاء', 'هذا الجهاز مسجَّل الدخول فيه بحساب موظف. للدخول إلى بوابة العملاء يلزم تسجيل الخروج أولًا. هل تريد تسجيل الخروج وفتح البوابة؟', 'تسجيل الخروج وفتح البوابة')) { cloud.logout(); location.reload(); } } catch (e) { }
}, 700);
tickV(() => { if (cpOn() && !CP) location.reload(); }, 1500);


/* تفاصيل الحساب: الاسم والبريد أو الجوال والدور */
document.addEventListener('click', e => {
  if (!e.target.closest('[data-acct]') || !cloud.sess) return;
  let d = document.getElementById('acct-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'acct-d'; document.body.appendChild(d); d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-ax]')) d.close(); }); }
  const nm = String(cloud.sess.name || '').replace(/[​-‏‪-‮⁦-⁩﻿]/g, '').trim(), em = cloud.sess.email || '', isPh = String(em).toLowerCase().endsWith(PH_DOM);
  d.innerHTML = `<div class="h"><b>تفاصيل الحساب</b><button class="btn sm" type="button" data-ax="1">إغلاق</button></div><div class="b"><div class="kv"><span>الاسم</span><b>${esc(nm || '—')}</b></div><div class="kv"><span>${isPh ? 'رقم الجوال' : 'البريد الإلكتروني'}</span><b dir="ltr">${esc(idShow(em))}</b></div><div class="kv"><span>الصفة</span><b>${ME && ME.role === 'admin' ? 'الحساب الرئيسي' : 'موظف'}</b></div></div>`;
  d.showModal();
});


