'use strict';
/* ===== عميل عرض السعر: يُختار من عملاء أساس في صفحة عرض السعر ويُستعمل في الطباعة وفي «اعتمد» ===== */
let _qct = 0;
/* اقتراحات العملاء أزرارًا: attr خاصية الزر، وقيمتها ترتيب العميل في القائمة */
const qcSugs = (l, attr) => l.length ? `<div class="rt-sugs" role="listbox" aria-label="العملاء">${l.slice(0, 12).map((c, k) => `<button type="button" class="rt-sug" role="option" ${attr}="${k}">${esc(c.name)}${c.no ? ' · ' + esc(c.no) : ''}</button>`).join('')}</div>` : '<p class="note" style="margin:0">لا يوجد عميل في أساس بهذا الاسم.</p>';
document.addEventListener('input', e => {
  const t = e.target.closest && e.target.closest('[data-qcs]'); if (!t) return;
  Q.cust = t.value; qCustUnlink(); qSave(); qRefreshSoon();
  const pk = document.getElementById('qc-pk'), sg = document.getElementById('qc-sug'); if (pk) pk.textContent = '';
  clearTimeout(_qct); const v = t.value.trim();
  if (!v || !asasLook()) { if (sg) sg.innerHTML = ''; return; }
  if (sg) sg.innerHTML = '<p class="note" style="margin:0">جارٍ البحث في أساس…</p>';
  _qct = setTimeout(async () => {
    try {
      const r = await dgCall('asas-read', { action: 'customers', q: v }); if (t.value.trim() !== v) return;
      const l = r.customers || []; window._qcl = l;
      if (sg) sg.innerHTML = qcSugs(l, 'data-qcpick');
    } catch (err) { if (sg) sg.innerHTML = `<p class="note">${dgErr(err)}</p>`; }
  }, 350);
});
document.addEventListener('click', e => {
  const cb = e.target.closest && e.target.closest('[data-qcash]'); if (cb) { Q.cash = cb.dataset.qcash === '1'; cb.parentNode.querySelectorAll('[data-qcash]').forEach(x => { const on = (x.dataset.qcash === '1') === Q.cash; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); qSave(); qRefresh(); return; }
  const b = e.target.closest && e.target.closest('[data-qcpick]'); if (!b) return;
  const c = (window._qcl || [])[+b.dataset.qcpick]; if (!c) return;
  if (String(Q.custId) !== String(c.id)) qCustUnlink(); Q.cust = c.name; Q.custId = c.id; Q.custNo = c.no || ''; if (_cuPrev && String(_cuPrev.custId) === String(c.id)) Object.assign(Q, _cuPrev, { custId: c.id }); qSave();
  const i = document.getElementById('qc-s'), sg = document.getElementById('qc-sug'), pk = document.getElementById('qc-pk');
  if (i) i.value = c.name; if (sg) sg.innerHTML = ''; if (pk) pk.textContent = 'العميل المختار من أساس، رقمه: ' + (c.no || c.id);
  qRefresh();
  qcDetails(c);
});
/* عميل آخر: لا يبقى جوال العميل السابق ولا رقمه الضريبي، ولا رقم عرضه أو حجزه (كي لا يُحجز له ما اعتُمد لغيره) */
let _cuPrev = null;
const qCustUnlink = () => { if (Q.custId) _cuPrev = { custId: Q.custId, asasNo: Q.asasNo, bookNo: Q.bookNo, cphone: Q.cphone, caddr: Q.caddr, cvat: Q.cvat, apvSig: Q.apvSig }; Q.custId = Q.custNo = Q.cphone = Q.caddr = Q.cvat = Q.asasNo = Q.bookNo = ''; };
/* خانة العميل ونوع البيع: تظهر في وضع «إنشاء عرض لعميل» داخل صفحة عرض السعر */
const QC_BLOCK = () => `<div class="qgrid qcrow"><label class="qf1"><span>العميل (من عملاء أساس)</span><input id="qc-s" data-qcs type="search" value="${esc(Q.cust || '')}" autocomplete="off" maxlength="80" placeholder="اكتب اسم العميل أو رقمه ثم اختره"><div id="qc-sug"></div><small class="mut" id="qc-pk">${Q.custId ? 'العميل المختار من أساس، رقمه: ' + esc(Q.custNo || Q.custId) : ''}</small></label><div class="qf1 qnaf"><span>نوع البيع</span><div class="rt-sugs" role="radiogroup" aria-label="نوع البيع"><button type="button" class="rt-sug${Q.cash ? '' : ' on'}" role="radio" aria-checked="${!Q.cash}" data-qcash="0">آجل</button><button type="button" class="rt-sug${Q.cash ? ' on' : ''}" role="radio" aria-checked="${!!Q.cash}" data-qcash="1">نقدي</button></div></div></div>`;
/* تفاصيل العميل (الهاتف والعنوان والرقم الضريبي) من بطاقته في أساس، قراءة فقط */
async function qcDetails(c) {
  const pk = document.getElementById('qc-pk'), mine = x => Q.custId === x.id;
  try {
    const r = await dgCall('asas-read', { action: 'customer', id: c.id }); if (!mine(c)) return;
    const f = r.fields || {}, ks = Object.keys(f), pick = re => ks.filter(k => re.test(k) && !/fax/i.test(k)).map(k => String(f[k]).trim()).filter(Boolean);
    Q.cphone = pick(/phone|mobile|tel/i)[0] || ''; Q.caddr = [...new Set(ks.filter(k => /address|street|city|region|neighborhood|district|country$/i.test(k) && !/code|fax/i.test(k)).map(k => String(f[k]).trim()).filter(Boolean))].join('، '); Q.cvat = pick(/vat|tax|\btin\b/i)[0] || '';
    qSave(); qRefresh();
    if (pk) pk.textContent = 'العميل المختار من أساس، رقمه: ' + (c.no || c.id) + (ks.length ? ' · الهاتف: ' + (Q.cphone || '—') + ' · الرقم الضريبي: ' + (Q.cvat || '—') : (r.tried && r.tried.some(t => t.status === 200) ? ' · لا توجد تفاصيل مسجلة للعميل' : ' · تعذّر جلب تفاصيل العميل'));
  } catch (e) { if (pk) pk.textContent += ' · تعذّر جلب تفاصيل البطاقة: ' + dgErr(e); }
}
/* المكتبات والخط يُحمَّلان عند اقتراب المؤشر من أزرار الملف، فلا ينتظرهما أول ضغط */
['pointerover', 'pointerdown'].forEach(n => document.addEventListener(n, e => { if (e.target.closest && e.target.closest('[data-qact="wa"],[data-qact="wan"],[data-qact="dl"],[data-pop="ofwa"]')) ptLibs().catch(() => { }); }, { passive: true }));
/* ===== إرسال عرض السعر عبر واتساب: يُرفع ملف PDF ويُوضع رابطه في نص الرسالة. وإن تعذّر الرفع: ورقة واحدة تُنسخ صورةً ويلصقها الموظف بـ Ctrl+V، وأكثر من ورقة تنزل ملف PDF واحدًا يُرفق في المحادثة. الرقم من بطاقة العميل في أساس أو يُكتب يدويًا ===== */
const QWA = { man: false, name: '', num: '', text: '', auto: '', file: null, sent: false, note: '', cands: [], tm: 0 };
const qWaDlg = () => document.getElementById('qwa-d');
/* رابط العرض: مجلد عشوائي لا يُخمَّن يبدأ بتاريخه، وفيه الملف باسم واضح (التخزين لا يقبل أسماء عربية)، وتفتحه صفحة q.html. يبقى 30 يومًا ثم يحذفه جهاز مرسله عند أول إرسال لاحق */
const QLK = { bucket: 'quotes', days: 30 };
const qLkDel = names => cloud.http('/storage/v1/object/' + QLK.bucket, { method: 'DELETE', body: JSON.stringify({ prefixes: names }) }).catch(() => { });
function qLkNew() {
  const id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 26), a = s => String(s || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 30), day = a(qToday()),
    key = day.replace(/-/g, '') + id + '/' + [coIsDef(CO) ? 'OSOUL-PARTS-CO' : a(CO.slug), 'Quotation', a(qShownNo()) || day].filter(Boolean).join('-');
  return { key, url: new URL('q.html', location.href.split('#')[0]).href.split('?')[0] + '#' + key };
}
async function qLkSweep() {
  const ls = async (prefix, limit) => await cloud.http('/storage/v1/object/list/' + QLK.bucket, { method: 'POST', body: JSON.stringify({ prefix, limit, sortBy: { column: 'name', order: 'asc' } }) }) || [];
  /* عمر المجلد من التاريخ في أول اسمه، وعمر الملف القديم من تاريخ رفعه */
  const age = x => Date.now() - (x.id ? Date.parse(x.created_at) : Date.parse(x.name.replace(/^(\d{4})(\d\d)(\d\d).*$/, '$1-$2-$3')));
  try { const old = []; for (const x of (await ls('', 1000)).filter(x => age(x) > (QLK.days + (x.id ? 0 : 1)) * 864e5).slice(0, 100)) { if (x.id) old.push(x.name); else for (const f of await ls(x.name, 10)) old.push(x.name + '/' + f.name); } if (old.length) await qLkDel(old); } catch (e) { }
}
const qLkPut = (key, blob) => cloud.http('/storage/v1/object/' + QLK.bucket + '/' + key + '.pdf', { method: 'POST', headers: { 'Content-Type': 'application/pdf', 'x-upsert': 'false' }, body: blob });
/* تجهيز واحد في كل مرة. النافذة مفتوحة والرابط في الرسالة، وهنا يُجهَّز الملف ويُرفع خلفها ثم يعمل زر الإرسال. وإن تعذّر الرفع يعود الإرسال إلى الصورة أو الملف */
async function qWaPrep(f) { const before = QWA.job; let done; QWA.job = new Promise(r => { done = r; }); await before; try { await qWaBuild(f); } finally { done(); } }
async function qWaBuild(f) {
  const live = () => QWA.file === f, step = s => { f.step = s; if (live()) qWaSync(); };
  await new Promise(r => setTimeout(r, 60)); if (!live()) return; /* لتظهر النافذة قبل بدء العمل */
  try { const p = await qWaAs(() => qPdfFile('')); if (!live()) return; step('جارٍ الرفع…'); await qLkPut(f.link.key, p.blob); if (live()) step(''); else qLkDel([f.link.key + '.pdf']); }
  catch (e) {
    if (!live()) return; let b = null; try { b = await qWaAs(qSendFile); } catch (x) { }
    if (!live()) return; if (!b) { toast('تعذر تجهيز العرض. تأكد من الاتصال بالإنترنت.'); qWaDlg().close(); return; }
    QWA.file = b; QWA.text = QWA.text.replace(f.link.url, '').replace(/\n{2,}/g, '\n'); QWA.auto = QWA.auto.replace(f.link.url, '').replace(/\n{2,}/g, '\n'); qWaText(); qWaDraw();
  }
}
/* الرقم الدولي من 11 إلى 15 خانة، ورقم الجوال السعودي 12 خانة تبدأ بـ 9665 */
const qWaOk = n => n.startsWith('966') ? /^9665\d{8}$/.test(n) : /^\d{11,15}$/.test(n);
/* بطاقة أساس قد تحمل رقمين في خانة واحدة: يؤخذ أول رقم صالح */
const qWaFirst = l => l.flatMap(v => String(v || '').split(/[\/،,;|]|\s-\s/)).map(rcWaNum).find(qWaOk) || '';
/* رسم ورقة عرض غير المفتوح: تُبدَّل بيانات Q ثم تُعاد في اللحظة نفسها (بناء الورقة متزامن، فلا يُحفظ شيء من المبدَّل) */
function qAsDoc(d, fn) { const keep = { ...Q }, dls = DLS; Object.assign(Q, d); DLS = null; try { return fn(); } finally { Object.keys(d).forEach(k => { if (k in keep) Q[k] = keep[k]; else delete Q[k]; }); DLS = dls; } }
const qWaAs = fn => QWA.doc ? qAsDoc(QWA.doc, fn) : fn();
/* إرسال عرض معتمد من «عروض العملاء»: الأصناف والأسعار تُقرأ من النظام المحاسبي نفسه */
POPS.ofwa = b => popShow(b, 'إرسال العرض', '<button type="button" role="menuitem" data-v="cu">إرسال للعميل</button><button type="button" role="menuitem" data-v="num">إدخال رقم</button>', ev => { const v = ev.target.closest('[data-v]'); if (v) { srtHide(); ofSend(b.dataset.id, v.dataset.v === 'num'); } });
async function ofSend(id, man) {
  const row = OF.rows.find(r => String(r.id) === String(id)); if (!row || OF.sending) return; OF.sending = true; toast('جارٍ تحميل العرض…');
  try {
    const r = await cloud.http('/functions/v1/asas-docs', { method: 'POST', body: JSON.stringify({ action: 'preview', type: 'offer', id: String(id) }) }), h = r.header || {}, it = Array.isArray(r.items) ? r.items : [];
    if (!it.length) { toast('لا توجد أصناف في هذا العرض.'); return; }
    if (+r.itemsCount > it.length) { toast('العرض أكثر من ' + it.length + ' صنفًا، ولا يمكن إرساله من هنا بعد.'); return; } /* لا يُرسل عرض ناقص */
    const c = h.customer || {};
    qWaOpen(man, {
      mode: 'cust', gen: false, cust: String(c.name || h.customerName || row.customer || ''), custId: c.id != null ? String(c.id) : '', custNo: '', cphone: '', caddr: '', cvat: '', cash: !!row.cash,
      asasNo: String(row.no), bookNo: '', date: String(h.dateTime || row.date || '').slice(0, 10), valid: 7, year: +String(h.dateTime || row.date || '').slice(0, 4) || new Date().getFullYear(), sheets: [], vat: it.some(x => +x.taxValue > 0), disc: 0, np: false, nq: false, na: false, kind: '', split: false, flat: false,
      items: it.map(x => { const q = +x.quantity || 0, pr = +x.price || 0; return { id: uid(), on: true, no: String(x.itemNo == null ? '' : x.itemNo), desc: String(x.itemName || ''), qty: q, price: q > 0 ? Math.round((pr * q - (+x.discount || 0)) / q * 1e4) / 1e4 : pr }; })
    });
  } catch (e) { toast('تعذّر تحميل العرض: ' + dgErr(e)); }
  finally { OF.sending = false; }
}
const qWaTxt = () => { const lk = QWA.file && QWA.file.link, no = qShownNo(), co = coIsDef(CO) ? byCoName().split('  -  ')[0] : basirCtx().name; return `السلام عليكم${QWA.name ? ' ' + QWA.name : ''}\n${lk ? '' : 'مرفق لكم '}عرض السعر${no ? (qNoLbl() === 'رقم الحجز' ? '، رقم الحجز ' : ' رقم ') + no : ''}${lk ? ':\n' + lk.url : '.'}\n${co}`.trim(); };
function qWaText() { const old = QWA.auto; QWA.auto = qWaAs(qWaTxt); if (QWA.text === old || !QWA.text) QWA.text = QWA.auto; const t = document.getElementById('qwa-t'); if (t) t.value = QWA.text; }
const qWaNumHtml = () => { const n = rcWaNum(QWA.num); return QWA.note ? esc(QWA.note) : !n ? '' : qWaOk(n) ? 'يُرسل إلى: <b dir="ltr">+' + esc(n) + '</b>' : 'الرقم غير صحيح.'; };
const qWaBtns = () => `<button type="button" class="btn primary" data-qwa="go"${qWaOk(rcWaNum(QWA.num)) && !QWA.file.step ? '' : ' disabled'}>${WA_ICO} ${QWA.file.step || 'فتح المحادثة'}</button>`;
function qWaSync() { const d = qWaDlg(); if (!d || !QWA.file) return; d.querySelector('#qwa-n').innerHTML = qWaNumHtml(); d.querySelector('.f').innerHTML = qWaBtns(); }
function qWaDraw() {
  const d = qWaDlg(), look = asasLook(); if (!d) return;
  d.innerHTML = `<div class="h"><b>${WA_ICO} إرسال عرض السعر</b><button type="button" class="btn sm" data-qwa="x">إغلاق</button></div><div class="b">
  ${QWA.man || !look ? '' : `<label class="qf1"><span>العميل</span><input type="search" id="qwa-c" value="${esc(QWA.name)}" autocomplete="off" maxlength="80" placeholder="اكتب اسم العميل أو رقمه ثم اختره"></label><div id="qwa-s"></div>`}
  <label class="qf1"><span>رقم واتساب</span><input type="tel" id="qwa-p" dir="ltr" inputmode="tel" value="${esc(QWA.num)}" autocomplete="off" maxlength="24" placeholder="05xxxxxxxx"></label><p class="note" id="qwa-n"></p>
  <label class="qf1"><span>نص الرسالة</span><textarea id="qwa-t" rows="5">${esc(QWA.text)}</textarea></label>
  <p class="note">${QWA.file.link ? '' : QWA.file.img ? 'بعد فتح المحادثة اضغط <kbd>Ctrl</kbd> + <kbd>V</kbd> للصق صورة العرض ثم أرسل.' : `ينزل العرض ملف PDF عند فتح المحادثة (عدد الصفحات: ${QWA.file.pages}). اسحبه إليها، أو أرفقه من زر + ثم «مستند».`}</p></div><div class="f"></div>`;
  qWaSync();
}
/* رقم العميل من بطاقته في أساس (الجوال قبل الهاتف)، وإن لم يُجلب فمن العرض نفسه */
async function qWaCard(id, alt) {
  const tk = QWA.tk = {}; QWA.num = qWaFirst([alt]); QWA.note = QWA.num ? '' : 'جارٍ جلب رقم العميل…'; let l = [];
  const put = () => { const p = document.getElementById('qwa-p'); if (p) p.value = QWA.num; qWaSync(); }; put();
  try { const f = (await dgCall('asas-read', { action: 'customer', id })).fields || {}, ks = Object.keys(f).filter(k => !/fax/i.test(k)), by = re => ks.filter(k => re.test(k)).map(k => f[k]); l = [...by(/whats/i), ...by(/mobile/i), ...by(/phone|tel/i)]; } catch (e) { }
  if (QWA.tk !== tk) return; QWA.num = qWaFirst(l) || QWA.num; QWA.note = QWA.num ? '' : 'لا يوجد رقم جوال لهذا العميل. اكتبه يدويًا.'; put();
}
/* إنهاء الإرسال الحالي: ما رُفع ولم يُرسل يُحذف */
function qWaEnd() { const f = QWA.file; if (f && f.link && !QWA.sent && !f.step) qLkDel([f.link.key + '.pdf']); QWA.file = null; QWA.tk = null; }
function qWaOpen(man, doc) {
  qWaEnd(); QWA.doc = doc || null;
  const s = qWaAs(() => ({ n: qTotals().sel.length, cust: String(Q.cust || '').trim(), phone: Q.cphone, id: Q.custId }));
  if (!s.n) { toast('أضف صنفًا واحدًا على الأقل إلى العرض'); return; }
  Object.assign(QWA, { man, name: man ? '' : s.cust, num: man ? '' : qWaFirst([s.phone]), text: '', auto: '', file: null, sent: false, note: '', cands: [], tk: null });
  if (!doc) { qKeep(true); if (qAfterNo(() => qWaOpen(man, doc))) return; } /* الرسالة تحمل الرقم النهائي */
  const f = QWA.file = { link: qWaAs(qLkNew), step: 'جارٍ التجهيز…' }; qWaText();
  let d = qWaDlg(); if (!d) { d = document.createElement('dialog'); d.id = 'qwa-d'; document.body.appendChild(d); d.addEventListener('click', qWaClick); d.addEventListener('input', qWaInput); d.addEventListener('close', () => { if (!d.open) qWaEnd(); /* قد يصل الحدث بعد أن فُتحت من جديد */ }); }
  qWaDraw(); d.showModal(); qWaPrep(f);
  if (!man && s.id && asasLook()) qWaCard(s.id, s.phone); else { const x = document.getElementById(!man && asasLook() ? 'qwa-c' : 'qwa-p'); if (x) x.focus(); }
}
function qWaInput(e) {
  const t = e.target;
  if (t.id === 'qwa-t') QWA.text = t.value;
  else if (t.id === 'qwa-p') { QWA.tk = null; QWA.num = t.value; QWA.note = ''; qWaSync(); }
  else if (t.id === 'qwa-c') { /* تغيير الاسم يلغي رقم العميل السابق، حتى لا يذهب العرض إلى غيره */
    QWA.tk = null; QWA.name = ''; QWA.num = ''; QWA.note = ''; document.getElementById('qwa-p').value = ''; qWaText(); qWaSync();
    clearTimeout(QWA.tm); const v = t.value.trim(), sg = document.getElementById('qwa-s'); if (!v) { sg.innerHTML = ''; return; }
    sg.innerHTML = '<p class="note">جارٍ البحث…</p>';
    QWA.tm = setTimeout(async () => { let h; try { const r = await dgCall('asas-read', { action: 'customers', q: v }); QWA.cands = r.customers || []; h = qcSugs(QWA.cands, 'data-qwa="pick" data-k'); } catch (x) { h = `<p class="note">${dgErr(x)}</p>`; } if (t.isConnected && t.value.trim() === v) sg.innerHTML = h; }, 350);
  }
}
function qWaClick(e) {
  const d = qWaDlg(), b = e.target.closest('[data-qwa]'); if (e.target === d) { d.close(); return; } if (!b) return; const a = b.dataset.qwa;
  if (a === 'x') d.close();
  else if (a === 'pick') { const c = QWA.cands[+b.dataset.k]; if (!c) return; QWA.name = c.name; document.getElementById('qwa-c').value = c.name; document.getElementById('qwa-s').innerHTML = ''; qWaText(); qWaCard(c.id, ''); }
  else if (a === 'go') {
    const n = rcWaNum(QWA.num), f = QWA.file; if (!f || f.step || !qWaOk(n)) return;
    waOpen(n, QWA.text, waCan() && f.img, 'نُسخت صورة العرض. اضغط Ctrl+V في خانة الكتابة ثم أرسل.');
    if (QWA.sent) return; QWA.sent = true;
    if (f.link) qLkSweep(); else if (f.blob) appDl(f.blob, f.name); /* فتح المحادثة مرة أخرى لا يُنزّل نسخة ثانية */
  }
}
/* ===== مساعدات استدعاء دوال أساس وقراءة ردودها ===== */
const dgCall = (fn, body) => cloud.http('/functions/v1/' + fn, { method: 'POST', body: JSON.stringify(body) });
const dgUw = v => (v && typeof v === 'object' && Array.isArray(v._first)) ? v._first : v;
function dgVal(v, k, d = 0) { v = dgUw(v); if (v && typeof v === 'object' && d < 7) { if (k in v && v[k] != null && typeof v[k] !== 'object') return v[k]; for (const x of Object.values(v)) { const r = dgVal(x, k, d + 1); if (r !== undefined) return r; } } }
/* الرفض 403: سبب الخادم إن كان عربيًا (مثل «الكتابة غير مفعّلة»)، وإلا فنقص صلاحية */
const dgErr = e => { const m = String((e && e.message) || ''); return esc(e && e.status === 403 && !/[\u0600-\u06FF]/.test(m) ? 'ليس لحسابك صلاحية لهذا الإجراء.' : m || 'تعذّر التنفيذ'); };
function dgItemsOf(v, d = 0) { v = dgUw(v); if (Array.isArray(v)) return v.length && v[0] && typeof v[0] === 'object' && 'itemId' in v[0] ? v : []; if (v && typeof v === 'object' && d < 7) for (const x of Object.values(v)) { const r = dgItemsOf(x, d + 1); if (r.length) return r; } return []; }
/* أرشيف الإلغاء للحجوزات وحدها؛ عروض الأسعار تُحذف بلا أرشفة */
const AR = { err: '', rows: [], loaded: false, loading: false, q: '' };
/* «ألغاه» يظهر باسم صاحب الحساب لا ببريده */
const arWho = em => (AR.names && AR.names[String(em || '').toLowerCase()]) || String(em || '').split('@')[0];
async function arLoad() {
  if (AR.loading) return; AR.loading = true; AR.err = '';
  try { const r = await cloud.http('/functions/v1/asas-docs', { method: 'POST', body: JSON.stringify({ action: 'archive-list' }) }); AR.rows = (Array.isArray(r && r.rows) ? r.rows : []).filter(x => x.doc_type === 'booking'); AR.loaded = true;
    try { AR.names = Object.fromEntries((await cloud.http('/rest/v1/app_users?select=email,name') || []).filter(u => u.email && u.name).map(u => [u.email.toLowerCase(), u.name])); } catch (e) { } }
  catch (e) { AR.err = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب الأرشيف: ' + ((e && e.message) || ''); }
  AR.loading = false; if (page !== 'asas-arch') return; $('#hist').innerHTML = viewAsasArch(); arFill();
}
const arSt = { deleted: ['محذوف من أساس', '#e6f4ea', '#1e6b34'], delete_failed: ['لم يُحذف من أساس', '#fde8e8', '#a32020'], pending: ['جارٍ', '#fdf1e0', '#8a5a0a'] };
function arRows() {
  const q = AR.q.trim().toLowerCase(); let n = 0, html = '';
  const list = sortApply('ar', AR.rows, sOpts(r => Date.parse(r.created_at) || 0, sNum('total', 'الإجمالي', r => r.total), sName('by', 'اسم الموظف', r => arWho(r.by_email))), () => arFill());
  for (const r of list) {
    if (q && !qHas((r.doc_no || '') + ' ' + (r.customer || '') + ' ' + (r.reason || '') + ' ' + arWho(r.by_email) + ' ' + (r.by_email || ''), q)) continue;
    n++; const st = arSt[r.state] || ['?', '#eee', '#444'];
    html += `<tr><td>${esc(r.doc_no || '')}</td><td>${esc(r.customer || '')}</td><td>${r.total == null ? '<span class="mut">—</span>' : stkNf(r.total)}</td><td>${esc(r.reason || '')}</td><td>${esc(arWho(r.by_email))}</td><td>${esc(bkDt(r.created_at))}</td><td><span class="asb" style="background:${st[1]};color:${st[2]}">${st[0]}</span>${r.error ? `<div class="no">${esc(r.error)}</div>` : ''}</td><td><button class="btn sm" data-ar="view" data-id="${r.id}">التفاصيل</button></td></tr>`;
  }
  return { html, n };
}
function arFill() {
  const t = document.getElementById('ar-body'); if (!t) return; const r = arRows();
  t.innerHTML = r.html || '<tr><td colspan="8" class="mut">لا توجد سجلات مطابقة.</td></tr>';
  const c = document.getElementById('ar-cnt'); if (c) c.textContent = r.n + ' سجل';
}
function arTop() {
  const ok = AR.rows.filter(r => r.state === 'deleted'), by = {}; ok.forEach(r => { by[r.reason] = (by[r.reason] || 0) + 1; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = top.length ? top[0][1] : 1, val = ok.reduce((s, r) => s + (+r.total || 0), 0);
  return `<div class="stk-sum"><div><span>الحجوزات الملغاة</span><b>${ok.length}</b></div><div><span>إجمالي قيمتها</span><b>${stkNf(val)}</b></div><div><span>لم تُحذف من أساس</span><b class="${AR.rows.some(r => r.state === 'delete_failed') ? 'stk0' : ''}">${AR.rows.filter(r => r.state === 'delete_failed').length}</b></div></div>
  ${top.length ? `<h3 style="margin:14px 0 6px">أكثر أسباب الإلغاء</h3><div>${top.map(([k, v]) => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><span style="min-width:190px">${esc(k)}</span><i style="display:block;height:10px;border-radius:5px;background:var(--accent-fill);width:${Math.max(6, Math.round(v / mx * 220))}px"></i><b>${v}</b></div>`).join('')}</div>` : ''}`;
}
function viewAsasArch() {
  const head = (asasExec() ? qvSw('asas-arch') : '') + '<h2>أرشيف الإلغاء <span class="asb eq">تجريبي</span></h2>';
  if (!asasExec()) return head + '<p class="note">لا تملك صلاحية هذا القسم.</p>';
  if (AR.err) return head + `<p class="note">${esc(AR.err)}</p><button class="btn" data-ar="reload">إعادة المحاولة</button>`;
  if (!AR.loaded) { arLoad(); return head + '<p class="sub">جارٍ جلب الأرشيف…</p>'; }
  return head + `<p class="sub"><button class="btn sm" data-ar="reload">تحديث</button></p>${arTop()}
  <div class="tool"><div class="grow"><input id="ar-q" type="search" placeholder="ابحث برقم الحجز أو العميل أو السبب" autocomplete="off" value="${esc(AR.q)}" aria-label="بحث في الأرشيف"></div>${sortBtn('ar')}</div>
  <p class="mut" style="margin:8px 2px" id="ar-cnt"></p>
  <div class="tw"><table class="cu-t"><thead><tr><th>الرقم</th><th>العميل</th><th>الإجمالي</th><th>السبب</th><th>ألغاه</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead><tbody id="ar-body"></tbody></table></div>`;
}
const DOC_COLS = [['itemNo', 'رقم الصنف'], ['itemName', 'الاسم'], ['warehouseName', 'المستودع'], ['unitName', 'الوحدة'], ['quantity', 'الكمية'], ['price', 'السعر'], ['discount', 'الخصم'], ['taxValue', 'الضريبة']];
async function asDocView(type, id, no) {
  const nm = type === 'booking' ? 'حجز رقم ' : 'عرض سعر رقم ';
  orDlg(nm + esc(String(no || '')), '<p class="sub">جارٍ التحميل من أساس…</p>');
  try {
    const r = await cloud.http('/functions/v1/asas-docs', { method: 'POST', body: JSON.stringify({ action: 'preview', type, id: String(id) }) });
    const h = r.header || {}, it = Array.isArray(r.items) ? r.items : [];
    const row = (type === 'booking' ? BK.rows : OF.rows).find(x => String(x.id) === String(id)) || {};
    const cust = (h.customer && h.customer.name) || h.customerName || row.customer || '—';
    const nn = v => (v == null ? 0 : +v || 0), tax = it.reduce((q, x) => q + nn(x.taxValue), 0);
    const tot = h.amountTotal != null ? nn(h.amountTotal) : it.reduce((q, x) => q + nn(x.price) * nn(x.quantity) - nn(x.discount), 0) + tax, pre = tot - tax;
    const dtot = `<div class="stk-sum" style="margin-top:12px"><div><span>المجموع قبل الضريبة</span><b>${stkNf(pre)}</b></div><div><span>إجمالي الضريبة</span><b>${stkNf(tax)}</b></div><div><span>الإجمالي</span><b>${stkNf(tot)}</b></div></div>`;
    let cols = DOC_COLS.filter(c => it.some(x => x && x[c[0]] != null));
    if (!cols.length && it.length) cols = Object.keys(it[0]).filter(k => it[0][k] === null || typeof it[0][k] !== 'object').slice(0, 8).map(k => [k, k]);
    const cell = v => v == null ? '<span class="mut">—</span>' : esc(typeof v === 'number' ? stkNf(v) : String(v));
    /* مقارنة كمية كل صنف بالمتوفر في المخزون (كمية المستودع في أساس)؛ الصنف المكرر يُجمع */
    const need = {}; it.forEach(x => { if (x && x.itemNo != null) need[x.itemNo] = (need[x.itemNo] || 0) + nn(x.quantity); });
    const draw = (stk, stkErr) => {
      const neg = it.filter(x => x && stk && stk[x.itemNo] != null && need[x.itemNo] > nn(stk[x.itemNo]));
      const negNos = new Set(neg.map(x => x.itemNo)), unk = stk ? Object.keys(need).filter(n => stk[n] == null).length : 0, unkT = unk ? ` تعذّرت قراءة رصيد <b>${unk}</b> من الأصناف.` : '';
      const sumLine = stkErr ? `<p class="note">تعذّر قراءة المخزون للمقارنة: ${esc(stkErr)}</p>` : !stk ? '<p class="sub">جارٍ مقارنة الكميات بالمخزون…</p>' : negNos.size ? `<p class="note" style="border-color:#7c5cff"><b>${negNos.size}</b> من الأصناف سيُباع بالسالب (الكمية المطلوبة أكبر من المتوفر في المخزون).${unkT}</p>` : unk ? `<p class="note">${unkT}</p>` : '<p class="sub">كل الأصناف كمياتها متوفرة في المخزون.</p>';
      const nameCell = x => esc(String(x.itemName == null ? '' : x.itemName)) + (negNos.has(x.itemNo) ? `<div><span class="asb hi">بالسالب: المتوفر ${stkNf(nn(stk[x.itemNo]))} والمطلوب ${stkNf(need[x.itemNo])}</span></div>` : '');
      orDlg(nm + esc(String(h.no != null ? h.no : no || '')),
        `<p class="sub">العميل: <b>${esc(cust)}</b> · التاريخ: <b>${esc(bkDt(h.dateTime))}</b> · عدد الأصناف: <b>${r.itemsCount == null ? it.length : r.itemsCount}</b>${h.note ? '<br>ملاحظة: ' + esc(h.note) : ''}</p>
        ${it.length ? sumLine : ''}
        ${it.length ? `<div class="tw"><table class="cu-t"><thead><tr>${cols.map(c => `<th>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${it.map(x => `<tr>${cols.map(c => `<td>${c[0] === 'itemName' ? nameCell(x) : cell(x[c[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${dtot}` : '<p class="note">لا أصناف في هذا المستند.</p>'}`);
    };
    draw(null, '');
    if (!it.length) return;
    try {
      /* أرصدة أصناف هذا المستند وحدها (ثوانٍ)؛ والقراءة الكاملة احتياط إن تعذّر ذلك */
      const stk = {}, put = r => (Array.isArray(r && r.items) ? r.items : []).forEach(x => { stk[x.itemNo] = asAv(x); });
      try { put(await dgCall('asas-read', { action: 'docStock', type, id: String(id) })); } catch (_) { }
      if (!Object.keys(stk).length) put(await dgCall('asas-read', { action: 'stock', itemNos: Object.keys(need), limit: 200 }));
      if (document.getElementById('or-d') && document.getElementById('or-d').open) draw(stk, '');
    } catch (e2) { if (document.getElementById('or-d') && document.getElementById('or-d').open) draw(null, (e2 && e2.message) || ''); }
  } catch (e) { orDlg('تفاصيل المستند', `<p class="note">${esc((e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : (e && e.message) || ''))}</p>`); }
}
async function arView(id) {
  orDlg('تفاصيل الحجز الملغى', '<p class="sub">جارٍ التحميل…</p>');
  try {
    const r = (await cloud.http('/functions/v1/asas-docs', { method: 'POST', body: JSON.stringify({ action: 'archive-get', id: +id }) })).row || {}, it = Array.isArray(r.items) ? r.items : [];
    const keys = it.length ? DOC_COLS.filter(c => c[0] in it[0]).map(c => c[0]) : [], kl = Object.fromEntries(DOC_COLS);
    orDlg('حجز رقم ' + esc(r.doc_no || ''), `<p class="sub">العميل: <b>${esc(r.customer || '—')}</b> · الإجمالي: <b>${r.total == null ? '—' : stkNf(r.total)}</b> · السبب: <b>${esc(r.reason || '')}</b><br>ألغاه ${esc(arWho(r.by_email))} في ${esc(bkDt(r.created_at))}</p>
      ${it.length ? `<div class="tw"><table class="cu-t"><thead><tr>${keys.map(k => `<th>${esc(kl[k] || k)}</th>`).join('')}</tr></thead><tbody>${it.map(x => `<tr>${keys.map(k => `<td>${x[k] == null ? '<span class="mut">—</span>' : esc(String(x[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="note">لا أصناف محفوظة.</p>'}`);
  } catch (e) { orDlg('تفاصيل الحجز الملغى', `<p class="note">${esc((e && e.message) || '')}</p>`); }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ar]'); if (!t) return; const a = t.dataset.ar;
  if (a === 'reload') { AR.loaded = false; AR.err = ''; if (page === 'asas-arch') $('#hist').innerHTML = viewAsasArch(); }
  else if (a === 'view') arView(t.dataset.id);
});
document.addEventListener('input', e => { if (e.target.id === 'ar-q') { AR.q = e.target.value; arFill(); } });
/* تحديث تلقائي مؤقت للتجربة: كل 30 ثانية (المخزون الكبير كل 60 ثانية) ما دامت إحدى صفحتي أساس مفتوحة والتبويب ظاهر. سيحلّ محلّه المراقب الدائم في الخادم (المهمة 77) */
function asAuto() {
  if (document.hidden || (!asasOk() && !asasPg(page))) return;
  if (page === 'asas-recv' && RC.loaded && !RC.loading && Date.now() - (RC.upd || 0) >= 30000) rcLoad(true);
  else if (rcPg() && RC.loaded && !RC.loading && Date.now() - (RC.upd || 0) >= 60000) { rcLoad(true); if (RC.rec.done) rcRecLoad(true); if (RC.age.done) rcAgeLoad(true); }
  else if (page === 'asas-book' && BK.loaded && !BK.loading && Date.now() - (BK.upd || 0) >= 30000) bkLoad(true);
  else if (page === 'asas-offer' && OF.loaded && !OF.loading && Date.now() - (OF.upd || 0) >= 30000) ofLoad(true);
}
setInterval(asAuto, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) asAuto(); });

function viewVault() {
  const head = '<h2>الملفات</h2>';
  if (!cloud.on) return head + '<p class="note">المزامنة السحابية غير مفعّلة، وقسم الملفات يحتاجها لحفظ الملفات.</p>';
  if (!cloud.sess) return head + '<p class="sub">ملفاتك وصورك محفوظة وتصلك من أي جهاز.</p><button class="btn primary" id="acct-in">تسجيل الدخول</button>';
  return head + `<div class="tool"><div class="grow"><input id="v-q" type="search" placeholder="ابحث باسم ملف أو مجلد" aria-label="بحث في الملفات" value="${esc(V.q)}"></div>
    <button class="btn primary" data-vact="pick">رفع ملفات</button>${sortBtn('vault')}<button type="button" class="vdots tb" data-vact="menu" data-k="g" aria-label="خيارات الملفات" title="خيارات">${ICO.dots}</button><input type="file" id="v-in" multiple hidden></div>
  <nav class="vcrumb" id="v-crumb" aria-label="مسار المجلد"></nav><div id="v-grid"></div>`;
}
function vCrumb() {
  const c = $('#v-crumb'); if (!c) return;
  const parts = V.path ? V.path.split('/') : [];
  c.innerHTML = (parts.length ? `<button type="button" class="vback" data-vact="up" aria-label="رجوع" title="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span>رجوع</span></button>` : '') + `<button type="button" class="vcr${parts.length ? '' : ' on'}" data-vact="nav" data-p="">الملفات</button>` + parts.map((n, k) => { const p = parts.slice(0, k + 1).join('/'); return `<span class="sep">›</span><button type="button" class="vcr${k === parts.length - 1 ? ' on' : ''}" data-vact="nav" data-p="${esc(p)}" data-f="${esc(p)}">${esc(n)}</button>`; }).join('');
}
function vGrid() {
  const g = $('#v-grid'); if (!g) return; vCrumb();
  if (V.loading && !V.loaded) { g.innerHTML = SKL(); return; }
  if (V.err) { g.innerHTML = `<p class="note" style="color:var(--bad)">${esc(V.err)}</p><button class="btn" data-vact="retry">إعادة المحاولة</button>`; return; }
  const q = normAr(V.q || '');
  const dirs = q ? vAllFolders().filter(f => qHas(vLeaf(f), q)) : vKids(V.path);
  const files = sortApply('vault', V.items.filter(i => q ? qHas(i.name, q) : vFold(i) === V.path), sOpts(i => Date.parse(i.created_at) || 0, sName('name', 'الاسم', i => i.name), sNum('size', 'الحجم', i => i.size)), () => vGrid());
  const sel = V.sel, on = k => !!sel && vOn(k), box = k => sel ? `<button type="button" class="vsel" role="checkbox" aria-checked="${on(k) ? 'true' : 'false'}" aria-label="تحديد"></button>` : '';
  const bar = sel ? `<div class="vbar"><button type="button" class="btn primary" data-vact="seldl"${vSelList().length ? '' : ' disabled'}>تنزيل (${vSelList().length})</button><button type="button" class="btn" data-vact="selall">تحديد الكل</button><button type="button" class="btn" data-vact="selx">إلغاء</button></div>` : '';
  if (!dirs.length && !files.length) { g.innerHTML = bar + `<p class="note">${q ? 'لا توجد نتائج مطابقة.' : V.path ? 'هذا المجلد فارغ. ارفع ملفات إليه أو أنشئ مجلدًا بداخله من زر ⋮ أعلى الصفحة.' : 'قسم الملفات فارغ. اضغط «رفع ملفات» لإضافة أول ملف.'}</p>`; return; }
  g.innerHTML = bar + '<div class="vgrid">' + dirs.map(f => {
    const n = vCount(f), sub = vKids(f).length;
    return `<div class="vc vfc${on('d:' + f) ? ' on' : ''}" data-fp="${esc(f)}" data-f="${esc(f)}">${box('d:' + f)}<button type="button" class="vt fd" data-vact="openf" aria-label="فتح المجلد">${ICO.fold}</button><div class="vr"><b class="vn2" title="${esc(f)}">${esc(vLeaf(f))}</b><button type="button" class="vdots" data-vact="menu" data-k="d" aria-label="خيارات المجلد">${ICO.dots}</button></div><div class="vm">${n} ملف${sub ? ' · ' + sub + ' مجلد' : ''}${q && vPar(f) ? ' · في ' + esc(vPar(f)) : ''}</div></div>`;
  }).join('') + files.map(i => {
    const u = V.urls[i.id], img = vIsImg(i) && u ? `<img src="${esc(u.u)}" alt="" loading="lazy">` : `<span class="vx">${esc((String(i.name).split('.').pop() || '').slice(0, 4).toUpperCase())}</span>`;
    return `<div class="vc${on('f:' + i.id) ? ' on' : ''}" data-id="${i.id}" draggable="${sel ? 'false' : 'true'}">${box('f:' + i.id)}<button type="button" class="vt" data-vact="open" aria-label="فتح الملف">${img}</button><div class="vr"><b class="vn2" title="${esc(i.name)}">${esc(i.name)}</b><button type="button" class="vdots" data-vact="menu" data-k="f" aria-label="خيارات الملف">${ICO.dots}</button></div><div class="vm">${vSize(+i.size || 0)} · ${fmtWhen(Date.parse(i.created_at))}${q ? ' · ' + esc(vFold(i)) : ''}</div></div>`;
  }).join('') + '</div>';
  const miss = files.filter(i => vIsImg(i) && !V.urls[i.id]); if (miss.length) vSign(miss).then(() => { if (page === 'vault') vGridSoft(); });
}
let vSoft = 0; const vGridSoft = () => { clearTimeout(vSoft); vSoft = setTimeout(vGrid, 50); };
/* تصغير الصور الكبيرة قبل الرفع */
async function vShrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); if (b && b.size < file.size) return new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { }
  return file;
}
async function vUpload(list, to) {
  const uid = vUid(); if (!uid) { toast('سجّل الدخول أولًا'); return; }
  let ok = 0; V.up += list.length; vBusy();
  for (const f0 of list) {
    try {
      if (f0.size > VAULT.max * 4) throw new Error('too large');
      const f = await vShrink(f0); if (f.size > VAULT.max) throw new Error('too large');
      const ext = (f.name.match(/\.([A-Za-z0-9]{1,8})$/) || [])[0] || '', path = uid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext.toLowerCase();
      let store = 'r2', sha = null, r2err = null;
      try {
        const ct = f.type || 'application/octet-stream', sg = await vFn({ action: 'sign-put', bucket: VAULT.bucket, key: path, contentType: ct });
        const pr = await fetch(sg.url, { method: 'PUT', headers: { 'Content-Type': sg.contentType || ct }, body: f }); if (!pr.ok) throw new Error('r2 ' + pr.status);
        try { sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))).map(x => x.toString(16).padStart(2, '0')).join(''); } catch (_) { }
      } catch (e0) { store = 'supabase'; sha = null; r2err = String((e0 && e0.message) || e0 || 'unknown').slice(0, 200); await cloud.http('/storage/v1/object/' + VAULT.bucket + '/' + path, { method: 'POST', headers: { 'Content-Type': f.type || 'application/octet-stream', 'x-upsert': 'false' }, body: f }); }
      const row = await cloud.http('/rest/v1/vault_files', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ name: f.name, folder: (to ?? V.path) || (/^image\//.test(f.type) ? 'صور' : 'عام'), size: f.size, mime: f.type || '', path, store, sha256: sha, r2_error: r2err }) });
      if (row && row[0]) { V.items.unshift(row[0]); ok++; }
    } catch (e) { toast('تعذر رفع «' + f0.name + '»: ' + vErr(e)); }
    V.up--; vBusy();
  }
  V.loaded = true; V.err = ''; await vSign(V.items.filter(i => vIsImg(i) && !V.urls[i.id])); vGrid(); vUsage();
  if (ok) toast(ok === 1 ? 'تم رفع الملف' : 'تم رفع ' + ok + ' ملفات');
}
function vBusy() { const b = document.querySelector('[data-vact=pick]'); if (b) { b.disabled = V.up > 0; b.textContent = V.up > 0 ? 'جارٍ الرفع (' + V.up + ')...' : 'رفع ملفات'; } }
/* معاينة الملف داخل التطبيق (صورة أو PDF) على كل الأجهزة */
let vObj = '', vTok = 0;
const vPrev = it => vIsImg(it) || /pdf/i.test(it.mime || '') || /\.pdf$/i.test(it.name);
async function vView(it, url) {
  let d = document.getElementById('v-view');
  if (!d) { d = document.createElement('dialog'); d.id = 'v-view'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => { vTok++; if (vObj) { URL.revokeObjectURL(vObj); vObj = ''; } d.innerHTML = ''; }); }
  const my = ++vTok, isPdf = /pdf/i.test(it.mime || '') || /\.pdf$/i.test(it.name), img = vIsImg(it);
  d.innerHTML = `<div class="h"><button type="button" class="vback" data-vx="x" aria-label="رجوع" title="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span>رجوع</span></button><b>${esc(it.name)}</b><span class="vhb">${isPdf ? '<a class="btn sm" data-vx="ext" target="_blank" rel="noopener">فتح في الجهاز</a>' : ''}<button type="button" class="btn sm" data-vx="dl">تنزيل</button></span></div><div class="b" id="v-vb"><p class="note">جارٍ التحميل...</p></div>`;
  d.querySelector('[data-vx=x]').onclick = () => d.close(); d.querySelector('[data-vx=dl]').onclick = () => vDownload(it);
  if (!d.open) d.showModal();
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('http ' + r.status);
    let b = await r.blob(); if (my !== vTok) return; if (isPdf) b = new Blob([b], { type: 'application/pdf' });
    vObj = URL.createObjectURL(b); const box = d.querySelector('#v-vb'), ex = d.querySelector('[data-vx=ext]'); if (ex) ex.href = vObj;
    if (img) { box.innerHTML = `<img src="${vObj}" alt="" class="vimg">`; return; }
    if (isPdf) {
      /* عرض صفحات الـ PDF بمكتبة pdf.js ليعمل على أندرويد وآيفون وسطح المكتب */
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), native = navigator.pdfViewerEnabled === true && !ios && !/Android/i.test(navigator.userAgent);
      if (native) d.querySelector('[data-vx=dl]').remove(); /* عارض المتصفح فيه تنزيل وطباعة، فلا يتكرر الزر. على الجوال لا شريط له فيبقى */
      if (!native && window.pdfjsLib) {
        try {
          
          const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await b.arrayBuffer()), isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise; if (my !== vTok) return;
          box.classList.add('pg'); box.innerHTML = '';
          const W = Math.max(280, box.clientWidth - 16), dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
          for (let n = 1; n <= doc.numPages; n++) {
            const pg = await doc.getPage(n); if (my !== vTok) return;
            const v0 = pg.getViewport({ scale: 1 }), sc = W / v0.width, v = pg.getViewport({ scale: sc * dpr }), c = document.createElement('canvas');
            c.width = v.width; c.height = v.height; c.style.width = Math.round(v.width / dpr) + 'px'; c.style.height = Math.round(v.height / dpr) + 'px'; c.className = 'vpg'; box.appendChild(c);
            await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
          }
          return;
        } catch (e) { if (my !== vTok) return; box.classList.remove('pg'); }
      }
      box.innerHTML = `<iframe src="${vObj}" class="vpdf" title="${esc(it.name)}"></iframe>`; return;
    }
    d.close(); toast('لا تتوفر معاينة لهذا النوع، استخدم «تنزيل»');
  } catch (e) { if (my === vTok) { d.close(); toast('تعذر فتح الملف'); } }
}
async function vDownload(it) {
  let href = '';
  if (it.store === 'r2') { try { const r = await vFn({ action: 'sign-get', bucket: VAULT.bucket, key: it.path, download: it.name }); href = (r && r.url) || ''; } catch (e) { } if (!href) { await vSbSign([it]); const u0 = V.urls[it.id]; if (u0) href = u0.u + (u0.u.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(it.name); } }
  else { await vSign([it]); const u = V.urls[it.id]; if (u) href = u.u + (u.u.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(it.name); }
  if (!href) { toast('تعذر تنزيل الملف'); return; }
  const l = document.createElement('a'); l.href = href; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove();
}
/* «تنزيل الكل»: ملفات المجلد وما تحته في ملف مضغوط واحد بترتيب مجلداتها، ويمر عبر «التنزيلات» */
let vZipBusy = false;
const vIn = fp => V.items.filter(i => !fp || vUnder(vFold(i), fp));
/* التحديد: V.sel = null خارج وضع التحديد، وإلا مفاتيح «f:رقم الملف» و«d:مسار المجلد» */
const vSelList = () => V.items.filter(i => V.sel.has('f:' + i.id) || [...V.sel].some(k => k.startsWith('d:') && vUnder(vFold(i), k.slice(2))));
const vSelSet = on => { V.sel = on ? new Set(on === true ? [] : [on]) : null; vGrid(); };
/* ما بداخل مجلد محدد محدد أيضًا: covered = مجلد محدد فوق هذا المسار */
const vCovered = p => [...V.sel].find(k => k.startsWith('d:') && vUnder(p, k.slice(2)));
const vKeyUp = k => k.startsWith('d:') ? vPar(k.slice(2)) : vFold(V.items.find(i => 'f:' + i.id === k) || {});
const vOn = k => V.sel.has(k) || (!!vKeyUp(k) && !!vCovered(vKeyUp(k)));
function vSelOff(k) {
  /* استثناء عنصر من مجلد محدد: يُفكّ المجلد إلى محتوياته ثم يُزال العنصر وحده */
  for (let d; vKeyUp(k) && (d = vCovered(vKeyUp(k)));) { const p = d.slice(2); V.sel.delete(d); vKids(p).forEach(f => V.sel.add('d:' + f)); V.items.filter(i => vFold(i) === p).forEach(i => V.sel.add('f:' + i.id)); }
  V.sel.delete(k);
}
const vSelTog = k => { vOn(k) ? vSelOff(k) : V.sel.add(k); vGrid(); };
/* نقل المجلد المحدد أو حذفه: يتبعه تحديده أو يزول (np فارغ = حُذف) */
const vSelFolder = (oldp, np) => { if (V.sel) V.sel = new Set([...V.sel].map(k => k.startsWith('d:') && vUnder(k.slice(2), oldp) ? (np ? 'd:' + np + k.slice(2 + oldp.length) : '') : k).filter(Boolean)); };
const vSelKey = c => c.dataset.id ? 'f:' + c.dataset.id : 'd:' + c.dataset.fp;
async function vSelDl() {
  const list = vSelList(); if (!list.length) { toast('لا ملفات في التحديد'); return; }
  if (list.length === 1 && ![...V.sel].some(k => k.startsWith('d:'))) await vDownload(list[0]);
  else if (!await vZip(list)) return;
  vSelSet(false);
}
async function vZip(list) {
  if (vZipBusy || !list.length) return;
  if (!window.JSZip) { toast('تعذر تجهيز الملف المضغوط، أعد المحاولة'); return; }
  if (list.reduce((s, i) => s + (+i.size || 0), 0) > 500 * 1048576) { toast('الحجم كبير، حدّد ملفات أقل'); return; }
  vZipBusy = true; toast('جارٍ تجهيز ' + list.length + ' ملف');
  try {
    await vSign(list);
    const zip = new JSZip(), used = new Set(), q = list.slice(); let bad = 0;
    const place = it => { const nm = String(it.name).replace(/[\\/]/g, '-'), dot = nm.lastIndexOf('.'), a = dot > 0 ? nm.slice(0, dot) : nm, z = dot > 0 ? nm.slice(dot) : '', dir = vFold(it); let n = 1, p = dir + '/' + nm; while (used.has(p.toLowerCase())) p = dir + '/' + a + ' (' + (++n) + ')' + z; used.add(p.toLowerCase()); return p; };
    const paths = new Map(list.map(it => [it.id, place(it)]));
    const worker = async () => { for (let it; (it = q.shift());) { try { const r = await fetch(V.urls[it.id].u); if (!r.ok) throw new Error('http ' + r.status); zip.file(paths.get(it.id), await r.blob()); } catch (e) { bad++; } } };
    await Promise.all(Array.from({ length: Math.min(4, list.length) }, worker));
    if (bad === list.length) { toast('تعذر تنزيل الملفات'); return; }
    await appDl(await zip.generateAsync({ type: 'blob' }), 'الملفات.zip');
    if (bad) toast('لم ينزل ' + bad + ' من الملفات');
    return true;
  } catch (e) { toast('تعذر تجهيز الملف المضغوط'); } finally { vZipBusy = false; }
}
async function vOpen(it) { if (!vPrev(it)) { vDownload(it); return; } await vSign([it]); const u = V.urls[it.id]; if (!u) { toast('تعذر فتح الملف'); return; } vView(it, u.u); }
/* نافذة صغيرة للأسئلة والتأكيد واختيار المجلد */
function vDlg(html) {
  let d = document.getElementById('v-dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'v-dlg'; document.body.appendChild(d); }
  d.innerHTML = html; if (!d.open) d.showModal(); return d;
}
const vAsk = (title, value, okTxt) => new Promise(res => {
  const d = vDlg(`<form method="dialog" class="vq"><b>${esc(title)}</b><input id="v-dv" maxlength="60" value="${esc(value || '')}" autocomplete="off"><div class="r"><button type="button" class="btn" data-no="1">إلغاء</button><button class="btn primary" value="ok">${esc(okTxt || 'حفظ')}</button></div></form>`);
  const inp = d.querySelector('#v-dv'); let done = false; const fin = v => { if (done) return; done = true; d.close(); res(v); };
  d.querySelector('[data-no]').onclick = () => fin(null); d.onclose = () => fin(null); d.querySelector('form').onsubmit = e => { e.preventDefault(); fin(inp.value.trim()); };
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
});
const vConfirm = (title, msg, okTxt) => new Promise(res => {
  const d = vDlg(`<div class="vq"><b>${esc(title)}</b><p>${esc(msg)}</p><div class="r"><button type="button" class="btn" data-no="1">إلغاء</button><button type="button" class="btn primary danger" data-ok="1">${esc(okTxt || 'تأكيد')}</button></div></div>`);
  let done = false; const fin = v => { if (done) return; done = true; d.close(); res(v); };
  d.querySelector('[data-no]').onclick = () => fin(false); d.querySelector('[data-ok]').onclick = () => fin(true); d.onclose = () => fin(false);
});
const vPick = (title, exclude, allowRoot) => new Promise(res => {
  const all = vAllFolders().filter(f => !exclude || !vUnder(f, exclude)), depth = f => f.split('/').length - 1;
  const d = vDlg(`<div class="vq"><b>${esc(title)}</b><div class="vpick">${allowRoot ? '<button type="button" class="vpi" data-pp="">الملفات (المستوى الرئيسي)</button>' : ''}${all.map(f => `<button type="button" class="vpi" data-pp="${esc(f)}" style="padding-inline-start:${12 + depth(f) * 18}px">${ICO.fold}${esc(vLeaf(f))}</button>`).join('')}</div><div class="r"><button type="button" class="btn" data-no="1">إلغاء</button></div></div>`);
  let done = false; const fin = v => { if (done) return; done = true; d.close(); res(v); };
  d.querySelector('[data-no]').onclick = () => fin(null); d.onclose = () => fin(null); d.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => fin(b.dataset.pp));
});
const vName = n => { n = (n || '').trim(); if (!n) return ''; if (/[\/\\]/.test(n)) { toast('اسم المجلد لا يحتوي على /'); return ''; } return n.slice(0, 40); };
/* نقل ملف إلى مجلد */
async function vMove(id, folder) {
  const it = V.items.find(x => x.id === id); if (!it || !folder || vFold(it) === folder) return;
  try { await cloud.http('/rest/v1/vault_files?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ folder }) }); it.folder = folder; vGrid(); toast('نُقل الملف إلى «' + vLeaf(folder) + '»'); }
  catch (e) { toast('تعذر النقل: ' + vErr(e)); }
}
/* إعادة تسمية مجلد أو نقله (يغيّر مسار كل ما بداخله) */
async function vFolderMove(oldp, newp) {
  if (!newp || oldp === newp) return; if (vUnder(newp, oldp)) { toast('لا يمكن نقل المجلد إلى داخل نفسه'); return; }
  try {
    const dist = [...new Set(V.items.map(vFold).filter(f => vUnder(f, oldp)))];
    for (const f of dist) await cloud.http('/rest/v1/vault_files?folder=eq.' + encodeURIComponent(f), { method: 'PATCH', body: JSON.stringify({ folder: newp + f.slice(oldp.length) }) });
    V.items.forEach(i => { const f = vFold(i); if (vUnder(f, oldp)) i.folder = newp + f.slice(oldp.length); }); vSelFolder(oldp, newp);
    const ex = [...V.extra].map(p => vUnder(p, oldp) ? newp + p.slice(oldp.length) : p); V.extra = new Set(ex); V.extra.add(newp); V.hide.delete(newp);
    if (['صور', 'كتالوجات', 'فواتير'].includes(oldp)) V.hide.add(oldp);
    if (V.path && vUnder(V.path, oldp)) V.path = newp + V.path.slice(oldp.length);
    vSaveF(); vGrid(); toast('تم');
  } catch (e) { toast('تعذر التنفيذ: ' + vErr(e)); }
}
async function vFolderDel(p) {
  const n = V.items.filter(i => vUnder(vFold(i), p)).length, dest = vPar(p) || 'عام';
  if (p === 'عام') { toast('مجلد «عام» أساسي ولا يُحذف'); return; }
  if (!await vConfirm('حذف المجلد «' + vLeaf(p) + '»؟', n ? 'ستُنقل ' + n + ' ملفات بداخله (مع المجلدات الفرعية) إلى «' + vLeaf(dest) + '» ولن يُحذف أي ملف.' : 'المجلد فارغ وسيُحذف.', 'حذف المجلد')) return;
  try {
    if (n) {
      const dist = [...new Set(V.items.map(vFold).filter(f => vUnder(f, p)))];
      for (const f of dist) await cloud.http('/rest/v1/vault_files?folder=eq.' + encodeURIComponent(f), { method: 'PATCH', body: JSON.stringify({ folder: dest }) });
      V.items.forEach(i => { if (vUnder(vFold(i), p)) i.folder = dest; }); vSelFolder(p, '');
    }
    V.extra = new Set([...V.extra].filter(x => !vUnder(x, p))); if (['صور', 'كتالوجات', 'فواتير'].includes(p)) V.hide.add(p);
    if (V.path && vUnder(V.path, p)) V.path = vPar(p); vSaveF(); vGrid(); vUsage(); toast('حُذف المجلد');
  } catch (e) { toast('تعذر حذف المجلد: ' + vErr(e)); }
}
async function vNewFolder(parent) {
  const n = vName(await vAsk('مجلد جديد' + (parent ? ' داخل «' + vLeaf(parent) + '»' : ''), '', 'إنشاء')); if (!n) return;
  const p = parent ? parent + '/' + n : n; if (vAllFolders().includes(p)) { toast('يوجد مجلد بهذا الاسم'); return; }
  V.extra.add(p); V.hide.delete(p); vSaveF(); V.path = p; V.q = ''; const qi = $('#v-q'); if (qi) qi.value = ''; vGrid(); toast('أُنشئ المجلد «' + n + '»');
}
/* قائمة الخيارات ⋮ */
function vMenuClose() { const m = document.getElementById('v-menu'); if (m) m.remove(); }
function vMenu(btn) {
  vMenuClose(); const k = btn.dataset.k, card = btn.closest('.vc'), m = document.createElement('div'); m.id = 'v-menu'; m.setAttribute('role', 'menu');
  let rows = [];
  if (k === 'g') rows = [['newf', 'مجلد جديد +'], ...(V.items.length ? [['sel', 'تحديد للتنزيل']] : []), ['refresh', 'تحديث القائمة']];
  else if (k === 'd') rows = [['openf', 'فتح'], ['newsub', 'مجلد جديد بداخله'], ['pick', 'تحديد'], ['renf', 'إعادة التسمية'], ['movf', 'نقل إلى...'], ['delf', 'حذف المجلد', 1]];
  else rows = [['open', vPrev((V.items.find(x => x.id === card.dataset.id)) || {}) ? 'فتح' : 'تنزيل'], ['dl', 'تنزيل'], ['pick', 'تحديد'], ['ren', 'إعادة التسمية'], ['mov', 'نقل إلى...'], ['del', 'حذف', 1]].filter((r, i, a) => !(r[0] === 'dl' && a[0][1] === 'تنزيل'));
  m.innerHTML = rows.map(r => `<button type="button" role="menuitem" data-vm="${r[0]}"${r[2] ? ' class="bad"' : ''}>${esc(r[1])}</button>`).join('');
  m._ctx = { card, k }; document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  let x = r.left; if (x + w > innerWidth - 8) x = innerWidth - w - 8; if (x < 8) x = 8;
  let y = r.bottom + 4; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 4);
  m.style.left = x + 'px'; m.style.top = y + 'px';
}
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.vc[data-id]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; } });
const vDrop = e => e.target.closest && e.target.closest('[data-f]');
document.addEventListener('dragover', e => { const f = vDrop(e); if (f && f.dataset.f && V.items.length) { e.preventDefault(); f.classList.add('drop'); } });
document.addEventListener('dragleave', e => { const f = vDrop(e); if (f) f.classList.remove('drop'); });
document.addEventListener('drop', e => { const f = vDrop(e); if (!f || !f.dataset.f) return; const id = e.dataTransfer.getData('text/plain'); if (!id || !V.items.some(x => x.id === id)) return; e.preventDefault(); f.classList.remove('drop'); vMove(id, f.dataset.f); });
document.addEventListener('click', async e => {
  const mi = e.target.closest('#v-menu [data-vm]');
  if (mi) {
    const m = mi.closest('#v-menu'), c = m._ctx, card = c.card, a = mi.dataset.vm; vMenuClose();
    const it = card && card.dataset.id ? V.items.find(x => x.id === card.dataset.id) : null, fp = card && card.dataset.fp;
    if (a === 'newf') vNewFolder(V.path); else if (a === 'refresh') { V.loaded = false; vLoad(true); }
    else if (a === 'openf') { V.path = fp; V.q = ''; const qi = $('#v-q'); if (qi) qi.value = ''; vGrid(); }
    else if (a === 'newsub') vNewFolder(fp);
    else if (a === 'renf') { const n = vName(await vAsk('إعادة تسمية المجلد', vLeaf(fp))); if (!n || n === vLeaf(fp)) return; const np = (vPar(fp) ? vPar(fp) + '/' : '') + n; if (vAllFolders().includes(np)) { toast('يوجد مجلد بهذا الاسم'); return; } vFolderMove(fp, np); }
    else if (a === 'movf') { const to = await vPick('نقل المجلد «' + vLeaf(fp) + '» إلى', fp, true); if (to == null || to === vPar(fp)) return; const np = (to ? to + '/' : '') + vLeaf(fp); if (vAllFolders().includes(np)) { toast('يوجد مجلد بهذا الاسم في الوجهة'); return; } vFolderMove(fp, np); }
    else if (a === 'delf') vFolderDel(fp);
    else if (a === 'sel') vSelSet(true); else if (a === 'pick') { const k = vSelKey(card); if (!V.sel) vSelSet(k); else { if (!vOn(k)) V.sel.add(k); vGrid(); } }
    else if (a === 'open' && it) vOpen(it); else if (a === 'dl' && it) vDownload(it);
    else if (a === 'ren' && it) { const n = await vAsk('إعادة تسمية الملف', it.name); if (!n || n === it.name) return; try { await cloud.http('/rest/v1/vault_files?id=eq.' + encodeURIComponent(it.id), { method: 'PATCH', body: JSON.stringify({ name: n }) }); it.name = n; vGrid(); toast('تم تغيير الاسم'); } catch (e2) { toast('تعذر تغيير الاسم: ' + vErr(e2)); } }
    else if (a === 'mov' && it) { const to = await vPick('نقل الملف إلى', '', false); if (to) vMove(it.id, to); }
    else if (a === 'del' && it) {
      if (!await vConfirm('حذف الملف؟', '«' + it.name + '» سيُحذف نهائيًا.', 'حذف')) return;
      try {
        if (it.store === 'r2') { await vFn({ action: 'delete', bucket: VAULT.bucket, key: it.path }); try { await cloud.http('/storage/v1/object/' + VAULT.bucket, { method: 'DELETE', body: JSON.stringify({ prefixes: [it.path] }) }); } catch (_) { } }
        else await cloud.http('/storage/v1/object/' + VAULT.bucket, { method: 'DELETE', body: JSON.stringify({ prefixes: [it.path] }) });
        await cloud.http('/rest/v1/vault_files?id=eq.' + encodeURIComponent(it.id), { method: 'DELETE' });
        V.items = V.items.filter(x => x.id !== it.id); delete V.urls[it.id]; vGrid(); vUsage(); toast('حُذف الملف');
      } catch (e2) { toast('تعذر الحذف: ' + vErr(e2)); }
    }
    return;
  }
  /* الضغط في أي مكان من بطاقة الملف أو المجلد يفتحها، ما عدا زر ⋮ */
  const t = e.target.closest('[data-vact]') || (!e.target.closest('#v-menu') && e.target.closest('.vc[data-id], .vc[data-fp]')?.querySelector('.vt'));
  if (!e.target.closest('#v-menu') && !(t && t.dataset.vact === 'menu')) vMenuClose();
  /* وضع التحديد: الضغط على الملف يحدده، والمجلد يُحدَّد من مربعه ويُفتح من بقيته */
  const sc = V.sel && !e.target.closest('.vdots') && e.target.closest('#v-grid .vc');
  if (sc && (sc.dataset.id || e.target.closest('.vsel'))) { e.preventDefault(); vSelTog(vSelKey(sc)); return; }
  if (!t) return; const a = t.dataset.vact, card = t.closest('.vc'), it = card && card.dataset.id && V.items.find(x => x.id === card.dataset.id);
  if (a === 'pick') $('#v-in').click();
  else if (a === 'retry') { V.loaded = false; vLoad(true); }
  else if (a === 'selx') vSelSet(false);
  else if (a === 'seldl') vSelDl();
  else if (a === 'selall') { const ks = [...document.querySelectorAll('#v-grid .vc')].map(vSelKey), all = ks.every(vOn); ks.forEach(k => all ? vSelOff(k) : vOn(k) || V.sel.add(k)); vGrid(); }
  else if (a === 'nav') { V.path = t.dataset.p; vGrid(); }
  else if (a === 'up') { V.path = vPar(V.path); vGrid(); }
  else if (a === 'openf') { V.path = card.dataset.fp; V.q = ''; const qi = $('#v-q'); if (qi) qi.value = ''; vGrid(); }
  else if (a === 'menu') { e.stopPropagation(); const open = document.getElementById('v-menu'); if (open && open._btn === t) { vMenuClose(); return; } vMenu(t); const mm = document.getElementById('v-menu'); if (mm) mm._btn = t; }
  else if (a === 'open' && it) vOpen(it);
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (document.getElementById('v-menu')) { vMenuClose(); return; } if (V.sel && page === 'vault' && e.target.id !== 'v-q' && !document.querySelector('dialog[open]')) vSelSet(false); });
window.addEventListener('scroll', vMenuClose, { passive: true }); window.addEventListener('resize', vMenuClose);
document.addEventListener('change', e => { const t = e.target; if (t.id === 'v-in') { const l = [...t.files]; t.value = ''; if (l.length) vUpload(l); } });
document.addEventListener('input', e => { if (e.target.id === 'v-q') { V.q = e.target.value; vGrid(); } });
/* لا يُنقل التركيز إلى أول زر في النافذة عند فتحها بالفأرة أو اللمس، فلا يظهر إطار التركيز الأحمر */
{ let kb = false; addEventListener('keydown', () => { kb = true; }, true); addEventListener('pointerdown', () => { kb = false; }, true);
  const o = HTMLDialogElement.prototype.showModal; HTMLDialogElement.prototype.showModal = function () { o.apply(this, arguments); if (!kb) { const a = document.activeElement; if (a && this.contains(a) && /^(BUTTON|A)$/.test(a.tagName)) a.blur(); } }; }
/* تعطيل التكبير بالقرص ليبدو كتطبيق (آيفون) */
['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
window.addEventListener('hashchange', () => { const p = ['history', 'mine', 'toyota', 'all', 'quote', 'vault', 'stock', 'customers', 'catalog', 'orders', 'rep-sales', 'rep-items', 'rep-custs', 'dash', 'returns', 'chats', 'pstats', 'asas-stock', 'asas-recv', 'asas-rcpt', 'asas-fin', 'asas-stmt', 'asas-book', 'asas-offer', 'asas-arch', 'asas-buy', 'inputs', 'purch'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'nissan'; if (p !== page) { page = p; render(); } });
render();
cloud.run();
