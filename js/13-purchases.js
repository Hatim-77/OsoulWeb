'use strict';
/* ===== المشتريات: قراءة فقط من أساس عبر الدالة asas-purchases (فواتير المشتريات وأصنافها). لا تكتب شيئًا في أساس ولا تحفظ شيئًا على الجهاز.
   لمسة القسم: ملخص الموردين، وتغيّر سعر الشراء لكل صنف بين آخر شراءين (لنعرف ما ارتفعت تكلفته). فواتير موردي البضاعة المصوّرة تبقى في «المدخلات» ===== */
const PU = { busy: false, done: false, err: '', inv: [], items: [], byDoc: {}, asOf: '', from: '', trunc: false, upd: 0, tab: 'inv', q: '', bas: { busy: false, err: '', sig: '', sum: '', alerts: {}, sup: {} } };
const puN = v => (v == null ? 0 : +v || 0), puD = v => String(v || '').slice(0, 10);
const puPg = () => page === 'purch';
const PU_MAX = 300;

async function puLoad(silent) {
  if (PU.busy) return;
  PU.busy = true; PU.err = ''; if (!silent) puRedraw();
  try {
    const post = kind => cloud.http('/functions/v1/asas-purchases', { method: 'POST', body: JSON.stringify({ kind }) });
    const [a, b] = await Promise.all([post('invoices'), post('items')]);
    PU.inv = ((a && a.rows) || []).map(r => ({ id: r.docId, date: puD(r.date), no: r.invoiceNo, sup: String(r.supplierName || ''), tin: String(r.supplierTIN || ''), cash: !!r.isCash, type: String(r.invoiceType || ''), before: puN(r.beforeTaxTotal), tax: puN(r.tax), total: puN(r.invoiceTotal), disc: puN(r.discount) }))
      .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : puN(y.id) - puN(x.id)));
    PU.items = ((b && b.rows) || []).map(r => ({ doc: r.docId, date: puD(r.date), no: r.invoiceNo, part: String(r.itemNo || ''), name: String(r.itemName || ''), qty: puN(r.quantity), price: puN(r.purchasePrice), total: puN(r.total) }));
    PU.byDoc = {}; for (const x of PU.items) (PU.byDoc[x.doc] || (PU.byDoc[x.doc] = [])).push(x);
    PU.asOf = (a && a.asOf) || ''; PU.from = (a && a.from) || '';
    PU.trunc = !!((a && a.truncated) || (b && b.truncated) || (a && a.count > (a.rows || []).length) || (b && b.count > (b.rows || []).length));
    PU.raw = (a && a.rows) || []; PU.done = true; PU.upd = Date.now(); setTimeout(puBasLoad, 0); setTimeout(inpSync, 0);
  } catch (e) { PU.err = e && e.status === 403 ? 'ليست لديك صلاحية «المشتريات».' : 'تعذرت قراءة المشتريات من أساس: ' + ((e && e.message) || ''); }
  PU.busy = false; puRedraw();
}
/* أي هذه الفواتير لم تعد موجودة في أساس؟ قراءة فقط. ما ظهر في القائمة موجود، وما غاب عنها تُقرأ فاتورته برقمها.
   نتحقق أولًا بفاتورة معروفة (شاهد) أن القراءة برقم الفاتورة تعمل، ثم لا نحكم بالحذف إلا برد «غير موجودة» صريح من المسار نفسه؛ وأي خطأ أو رد غامض يعني: موجودة */
const PU_KEEP = new Map(); /* فاتورة غابت عن القائمة ولم يتأكد حذفها: لا نعيد قراءتها قبل دقيقتين */
async function puGone(ids, force) {
  const out = new Set(); if (force || !PU.done || Date.now() - PU.upd > 120000) await puLoad(true);
  if (!PU.done || PU.err || PU.busy || PU.trunc || !PU.inv.length) return out;
  const have = new Set(PU.inv.map(v => String(v.id))), miss = [...new Set(ids.map(String))].filter(i => /^\d{1,12}$/.test(i) && !have.has(i) && (force || !(PU_KEEP.get(i) > Date.now()))).slice(0, 10); if (!miss.length) return out;
  const read = async id => ((await cloud.http('/functions/v1/asas-purchases', { method: 'POST', body: JSON.stringify({ kind: 'shape', id }) })) || {}).results || [];
  const ok = x => x.status === 200 && /"supplier":\{"id":\d+/.test(x.body || ''), no = x => [400, 404, 410].includes(x.status) || (x.status === 200 && /"code":"?(400|404|410)\b/.test(x.body || ''));
  const P = (await read(String(PU.inv[0].id))).filter(x => /orignal-data/.test(x.path) && ok(x)).map(x => x.path.replace(/\d+/, '#')); if (!P.length) return out;
  for (const id of miss) { const R = await read(id), S = R.filter(x => P.includes(String(x.path).replace(/\d+/, '#'))); if (S.length === P.length && S.every(no) && !R.some(ok)) out.add(id); else PU_KEEP.set(id, Date.now() + 120000); }
  return out;
}
/* المراقب: ما دامت «المدخلات» أو «المشتريات» مفتوحة وظاهرة يقرأ فواتير آخر 30 يومًا من أساس كل 15 ثانية (لا السنة كلها، فتبقى القراءة خفيفة مهما كثرت الفواتير؛ والأقدم تُراجع عند أول فتح للصفحة)، وفورًا عند فتح الصفحة أو الرجوع إلى البرنامج. إذا تغيّر شيء (إضافة أو تعديل أو حذف) يحدّث المشتريات ثم يزامن المدخلات. قراءة فقط */
const PU_W = { busy: false, next: 0, every: 15000, days: 30 };
const puSig = (L, from) => JSON.stringify((L || []).filter(r => puD(r.date) >= from).map(r => [r.docId, r.invoiceNo, r.date, r.supplierName, r.isCash, r.invoiceTotal, r.tax]));
async function puTick() {
  if (PU_W.busy || PU.busy || Date.now() < PU_W.next || document.hidden || !(page === 'inputs' || puPg())) return;
  const lk = INP.rows.map(r => r.data && r.data.asas).filter(x => x && x.id), inv = asasPg('purch') && (puPg() || lk.some(x => x.kind !== 'receipt'));
  if (!inv && !lk.length) return;
  PU_W.busy = true; PU_W.next = Date.now() + PU_W.every - 1000;
  try {
    if (inv && !PU.done) await puLoad(true);
    else if (inv) {
      const w = new Date(Date.now() - PU_W.days * 864e5).toISOString().slice(0, 10), from = w > PU.from ? w : PU.from;
      const a = await cloud.http('/functions/v1/asas-purchases', { method: 'POST', body: JSON.stringify({ kind: 'invoices', from }) });
      if (puSig(a && a.rows, from) !== puSig(PU.raw, from)) await puLoad(true); else PU.upd = Date.now();
    }
    await inpSync();
  } catch (_) { PU_W.next = Date.now() + 60000; /* تعذّرت القراءة: نهدأ دقيقة */ }
  PU_W.busy = false;
}
setInterval(puTick, PU_W.every);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { PU_W.next = 0; puTick(); } });
function puRedraw() { const h = $('#hist'); if (h && puPg()) { h.innerHTML = viewPurch(); } }

/* ملخص الموردين: عدد الفواتير والإجمالي قبل الضريبة وآخر فاتورة */
function puSuppliers() {
  const m = new Map(); let all = 0;
  for (const v of PU.inv) { const k = v.sup || 'بلا اسم'; const s = m.get(k) || { name: k, n: 0, before: 0, last: '' }; s.n++; s.before += v.before; if (v.date > s.last) s.last = v.date; m.set(k, s); all += v.before; }
  return [...m.values()].map(s => ({ ...s, share: all > 0 ? s.before / all * 100 : 0 })).sort((a, b) => b.before - a.before);
}
/* تغيّر سعر الشراء: لكل صنف اشتُري مرتين فأكثر، سعر آخر شراء مقابل ما قبله (حسب التاريخ) */
function puPrices() {
  const m = new Map(), sup = {}; for (const v of PU.inv) sup[v.id] = v.sup;
  for (const x of PU.items) { if (!x.part || !(x.price > 0)) continue; (m.get(x.part) || m.set(x.part, []).get(x.part)).push(x); }
  const out = [];
  for (const [part, L] of m) {
    L.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : puN(a.doc) - puN(b.doc)));
    if (L.length < 2) continue;
    const last = L[L.length - 1], prev = L[L.length - 2];
    if (Math.abs(last.price - prev.price) < 0.005) continue;
    out.push({ part, name: last.name, prev: prev.price, prevDate: prev.date, last: last.price, lastDate: last.date, pct: (last.price - prev.price) / prev.price * 100, sup: sup[last.doc] || '', n: L.length });
  }
  return out.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
}
/* «بصير» في المشتريات: يكتب ملخصًا وتنبيهات أسعار وملاحظات للموردين من أرقام يحسبها التطبيق (الدالة basir، الوضع purch).
   يعمل تلقائيًا بلا زر، ولا يُستدعى إلا إذا تغيّرت الأرقام فعلًا؛ والجواب محفوظ في السحابة (analysis_cache) لا على الجهاز */
function puBasFacts() {
  const S = puSuppliers(), P = puPrices(), r1 = v => Math.round(v * 10) / 10, c = (v, n) => String(v || '').slice(0, n);
  return {
    totals: { invoices: PU.inv.length, beforeTax: Math.round(PU.inv.reduce((a, v) => a + v.before, 0)), tax: Math.round(PU.inv.reduce((a, v) => a + v.tax, 0)), suppliers: S.length, from: PU.from, to: PU.asOf },
    suppliers: S.slice(0, 15).map(x => ({ name: c(x.name, 150), invoices: x.n, beforeTax: Math.round(x.before), share: r1(x.share), last: x.last })),
    prices: P.slice(0, 20).map(x => ({ no: c(x.part, 40), name: c(x.name, 80), prev: x.prev, last: x.last, pct: r1(x.pct), prevDate: x.prevDate, lastDate: x.lastDate, supplier: c(x.sup, 150) }))
  };
}
/* معاينة إرسال فاتورة المشتريات (المصوّرة في «المدخلات») إلى أساس. للمالك فقط، وتبني الجسم وتفحصه ولا ترسل شيئًا إلى أساس ولا تكتب في قاعدة البيانات.
   المورد يُعرف من فواتيره السابقة في أساس، والأصناف من أرقام القطع؛ وإن نقص شيء يتوقف الفحص ويُعرض ما ينقص ليربطه الموظف بموجود */
const puGrab = (t, re) => { const m = re.exec(t || ''); return m ? m[1] : null; };
const PU_C = { sup: new Map(), refs: null, ids: new Map() }, PU_TTL = 600000; /* ذاكرة مؤقتة في الصفحة فقط (ليست على الجهاز) لتسريع الاعتماد المتكرر */
async function puPvSupplier(name) {
  const q = puNorm(name); if (!q) return { err: 'اسم المورد فارغ.' };
  const hit = PU_C.sup.get(q); if (hit && hit.t > Date.now()) return hit.v;
  const v = await puPvSupplier0(name, q); if (!v.err) PU_C.sup.set(q, { t: Date.now() + PU_TTL, v }); return v;
}
async function puPvSupplier0(name, q) {
  if (!PU.done) await puLoad(true);
  let L = PU.inv.filter(v => puNorm(v.sup) === q);
  if (!L.length) L = PU.inv.filter(v => { const s = puNorm(v.sup); return s && (s.includes(q) || q.includes(s)); });
  const names = [...new Set(L.map(v => v.sup))];
  if (!names.length) return { err: 'المورد «' + name + '» ليس بين موردي فواتير الشراء في أساس. اربطه بمورد موجود قبل الإرسال.' };
  if (names.length > 1) return { err: 'أكثر من مورد يطابق الاسم: ' + names.join(' / ') + '. اكتب الاسم كما في أساس.' };
  const r = await cloud.http('/functions/v1/asas-purchases', { method: 'POST', body: JSON.stringify({ kind: 'shape', id: String(L[0].id) }) });
  const o = ((r && r.results) || []).find(x => /orignal-data/.test(x.path) && x.status === 200), t = o && o.body;
  const id = puGrab(t, /"supplier":\{"id":(\d+)/); if (!id) return { err: 'تعذّر معرفة رقم المورد في أساس من فاتورته السابقة.' };
  return { id: +id, name: names[0], branchId: String((r && r.branchId) || ''), cc: puGrab(t, /"costCenterId":(\d+)/), wh: puGrab(t, /"warehouseId":(\d+)/) };
}
async function puPvItems(goods, defWh) {
  if (!(PU_C.refs && PU_C.refs.t > Date.now())) { const r0 = await dgCall('asas-read', { action: 'refs' }), m = new Map(); (r0.rows || []).forEach(r => { const k = apvKey(r.itemNo); if (k && !m.has(k)) m.set(k, r); }); PU_C.refs = { t: Date.now() + PU_TTL, by: m, branchId: r0.branchId }; }
  const rf = { branchId: PU_C.refs.branchId }, by = PU_C.refs.by;
  /* رقم القطعة في الفاتورة قد يحمل لاحقة (مثل .CA): نبدأ بالتطابق التام، ثم بأطول رقم أساس يقع داخله (6 خانات فأكثر) إن كان وحيدًا */
  const find = n => { const q = apvKey(n); if (!q) return null; if (by.has(q)) return by.get(q); let best = [], len = 0; by.forEach((v, k) => { if (k.length >= 6 && q.includes(k)) { if (k.length > len) { len = k.length; best = [v]; } else if (k.length === len) best.push(v); } }); return best.length === 1 ? best[0] : null; };
  const near = n => { const q = apvKey(n).slice(0, 7), o = []; by.forEach((v, k) => { if (q.length >= 5 && k.startsWith(q) && o.length < 3) o.push(v.itemNo); }); return o; };
  const hit = goods.map(g => ({ g, r: g.n ? find(g.n) : null })), miss = hit.filter(x => !x.r).map(x => Object.assign({ near: near(x.g.n) }, x.g));
  const need0 = [...new Set(hit.filter(x => x.r).map(x => String(x.r.itemNo)))], un = {}; hit.forEach(x => { if (x.r && x.r.unitName) un[String(x.r.itemNo)] = x.r.unitName; });
  const idm = new Map(), need = need0.filter(n => { const c = PU_C.ids.get(apvKey(n)); if (c && c.t > Date.now()) { idm.set(apvKey(n), c.v); return false; } return true; });
  if (need.length) { const ir = await dgCall('asas-read', { action: 'items', itemNos: need.slice(0, 60), unitNames: un }); (ir.rows || []).forEach(x => { if (x.itemId != null && x.unitId != null && !idm.has(apvKey(x.itemNo))) { idm.set(apvKey(x.itemNo), x); PU_C.ids.set(apvKey(x.itemNo), { t: Date.now() + PU_TTL, v: x }); } }); }
  const rows = [], noId = [];
  hit.forEach(x => { if (!x.r) return; const e = idm.get(apvKey(x.r.itemNo)); if (!e) { noId.push(x.g); return; } rows.push({ g: x.g, itemNo: x.r.itemNo, itemId: e.itemId, unitId: e.unitId, warehouseId: e.warehouseId ?? x.r.warehouseId ?? defWh ?? null }); });
  return { rows, miss, noId, branchId: rf.branchId };
}
/* تسخين مسبق: فور قراءة «بصير» للفاتورة ونحن نراجعها، نجلب المورد والأصناف من أساس (قراءة فقط) فيصير الاعتماد أسرع. لا يكتب شيئًا في أساس */
function puWarm(r) {
  try {
    if (typeof asasExec !== 'function' || !asasExec()) return;
    const goods = (Array.isArray(r.goods) ? r.goods : []).filter(l => l && (l.n || l.d)).map(l => ({ n: String(l.n || '').trim(), d: String(l.d || '').trim(), q: +l.q || 0, p: +l.p || 0 }));
    if (r.party) puPvSupplier(r.party).catch(() => { });
    if (goods.length) puPvItems(goods, null).catch(() => { });
  } catch (e) { }
}
/* إنشاء فاتورة الشراء في النظام المحاسبي عند «اعتمد» في المدخلات؛ الضغط على «اعتمد» هو التأكيد الصريح. تتحقق الدالة العامة acct-write من التأكيد والإجمالي وتمنع التكرار بمفتاح ثابت للمستند، ولا يُحفظ المدخل عندنا إلا بعد نجاح الإنشاء */
const puKey = (D, t) => { const s = JSON.stringify([D.partyId, D.partyInvoiceNo || '', D.partyInvoiceDate || '', D.isCash, t, D.lines.map(l => [l.itemId, l.quantity, l.price])]); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'pi-' + (h >>> 0).toString(36) + '-' + s.length.toString(36) + (D.partyInvoiceNo ? '-' + String(D.partyInvoiceNo).replace(/[^A-Za-z0-9]/g, '').slice(0, 20) : ''); };
function puAsasFail(t, h) { puDlg(`<div class="h"><b>${esc(t)}</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="padding:12px 18px">${h}<p class="mut" style="margin:10px 0 0">لم يُحفظ المدخل ولم يتغيّر شيء في أساس.</p></div>`); return null; }
function puAsasDelFail(e) {
  const d = (e && e.data) || {}, st = d.steps || [], errs = st.flatMap(x => x.errors || []);
  puDlg(`<div class="h"><b>تعذّر حذف الفاتورة من أساس</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="padding:12px 18px"><p class="note">${esc(d.error || (e && e.message) || 'تعذّر الحذف')}</p>${errs.length ? `<ul>${errs.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}<p class="mut" style="margin:10px 0 0">${d.unposted ? 'أُلغي ترحيل القيد في أساس لكن الفاتورة لم تُحذف. ' : ''}لم يُحذف المدخل من البرنامج.</p></div>`);
}
async function puAsasPush(g, amt) {
  const party = g('#inp-p'), goods = inpPlRead().filter(l => l.n.trim() || +l.q || +l.p).map(l => ({ n: l.n.trim(), d: l.d.trim(), q: +l.q || 0, p: +l.p || 0 }));
  try {
    puDlg('<div class="b" style="padding:18px"><p class="mut" role="status" style="margin:0">جارٍ التحقق من المورد والأصناف في أساس…</p></div>');
    const [S, I] = await Promise.all([puPvSupplier(party), puPvItems(goods, null)]);
    if (S.err) return puAsasFail('تعذّر الاعتماد: المورد', `<p class="note">${esc(S.err)}</p>`);
    const bad = [...I.miss, ...I.noId];
    if (bad.length) return puAsasFail('تعذّر الاعتماد: صنف غير مربوط بأساس', `<p class="note">اربط الصنف بصنف موجود في أساس ثم اعتمد من جديد.</p><ul>${bad.map(x => `<li><bdi dir="ltr">${esc(x.n || '—')}</bdi> ${esc(x.d)}${x.near && x.near.length ? '<br><span class="mut">أقرب في أساس: <bdi dir="ltr">' + x.near.map(esc).join(' / ') + '</bdi></span>' : ''}</li>`).join('')}</ul>`);
    if (I.rows.some(r => r.warehouseId == null) && !S.wh) return puAsasFail('تعذّر الاعتماد: المستودع', '<p class="note">لم يُعرف مستودع بعض الأصناف في أساس.</p>');
    const vr = g('#inp-vr') === '0' ? 0 : 15, br = S.branchId || String(I.branchId || '');
    const D = { type: 'purchase_invoice', branchId: br, partyId: S.id, costCenterId: S.cc ? +S.cc : undefined, isCash: g('#inp-pay') !== 'credit', taxMode: 2, taxRate: vr, partyInvoiceNo: g('#inp-iv') || undefined, partyInvoiceDate: g('#inp-d2') || undefined, note: g('#inp-n') || undefined, lines: I.rows.map(x => ({ itemId: x.itemId, unitId: x.unitId, warehouseId: x.warehouseId ?? +S.wh, quantity: x.g.q, price: x.g.p, description: x.g.d || undefined })) };
    /* الإجمالي يُحسب هنا بالقاعدة نفسها في الخادم (الضريبة لكل سطر مقرّبة لخانتين)، والخادم يرفض الإنشاء إن لم يطابقه، فلا حاجة إلى طلب معاينة منفصل يؤخّر الاعتماد */
    const r2 = v => Math.round(v * 100) / 100, bf = D.lines.reduce((a, l) => a + l.quantity * l.price, 0), tx = D.lines.reduce((a, l) => a + r2(l.quantity * l.price * vr / 100), 0);
    const T = { beforeTax: r2(bf), tax: r2(tx), total: r2(bf + tx) }, df = Math.abs(amt - T.total);
    if (!(T.total > 0) || df > 0.05) return puAsasFail('تعذّر الاعتماد: الإجمالي لا يطابق', `<p class="note">إجمالي الأصناف بعد الضريبة <b>${stkNf(T.total || 0)}</b> يختلف عن إجمالي الفاتورة المُدخل <b>${stkNf(amt)}</b> بمقدار ${stkNf(df)}. راجع الأسعار: يجب أن تكون قبل الضريبة.</p>`);
    const key = puKey(D, T.total);
    if (INP.asas && INP.asas.key === key) return INP.asas.res; /* أُنشئت في أساس وتعذّر الحفظ عندنا: لا إنشاء ثانٍ */
    puDlg('<div class="b" style="padding:18px"><p class="mut" role="status" style="margin:0">جارٍ إنشاء الفاتورة في أساس…</p></div>');
    const ac = new AbortController(), tk = setTimeout(() => ac.abort(), 60000);
    try {
      const r = await cloud.http('/functions/v1/acct-write', { method: 'POST', signal: ac.signal, body: JSON.stringify({ action: 'create', confirm: true, expectTotal: T.total, docKey: key, doc: D }) });
      const x = (r && r.result) || {};
      if (!x.no && !x.id) return puAsasFail('تعذّر تأكيد الإنشاء في أساس', '<p class="note">ردّ أساس بالنجاح لكن لم يصل رقم الفاتورة، فلا أستطيع تأكيد إنشائها. افتح «المشتريات» في أساس وتحقق قبل أي إعادة؛ لن يسمح البرنامج بإنشائها مرة ثانية.</p>');
      const res = { id: x.id, no: x.no, entryNo: x.entryNo, total: x.total }; INP.asas = { key, res }; PU.done = false; /* تُقرأ المشتريات من أساس من جديد عند فتح القسم ليظهر فيها ما أُنشئ للتو */ const pd = document.getElementById('pu-d'); if (pd) pd.close(); return res;
    } finally { clearTimeout(tk); }
  } catch (e) {
    const d = (e && e.data) || {}, errs = (d.result && d.result.errors) || [], pv = d.previous && d.previous.result;
    if (e && (e.status === 0 || e.name === 'AbortError')) return puAsasFail('انقطع الاتصال', '<p class="note">انقطع الاتصال قبل أن يصل الرد، فقد تكون الفاتورة أُنشئت في أساس. تحقق من فواتير المشتريات في أساس قبل أي إعادة.</p>');
    if (e && e.status === 409) return puAsasFail('سبق إنشاء هذه الفاتورة في أساس', `<p class="note">${esc(d.error || '')}${pv && pv.no ? ' (رقم ' + esc(pv.no) + ')' : ''}</p>`);
    return puAsasFail('رفض أساس الفاتورة', errs.length ? `<ul>${errs.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : `<p class="note">${esc(d.error || (e && e.message) || 'تعذّر الإنشاء')}</p>`);
  }
}
function puBasBox() {
  if (!asasBas()) return '<div id="pu-bas"></div>';
  const B = PU.bas; let h = '';
  if (B.busy) h = `<div class="by-bz run" role="status">${bsrIco('read')}<div class="tx"><b>بصير يقرأ مشترياتك…</b></div></div>`;
  else if (B.err) h = `<p class="note">${esc(B.err)} <button type="button" class="btn sm" data-pu="bas">إعادة المحاولة</button></p>`;
  else if (B.sum) h = `<button type="button" class="btn bsr-btn" data-pu="basv">${bsrIco('done')}رأي بصير</button>`;
  return `<div id="pu-bas">${h}</div>`;
}
function puBasPaint() { const e = document.getElementById('pu-bas'); if (e && puPg()) e.outerHTML = puBasBox(); if (puPg() && PU.tab !== 'inv') puRedraw(); }
async function puBasLoad() {
  const B = PU.bas; if (!puPg() || !PU.done || B.busy || !asasBas()) return;
  const f = puBasFacts(); if (!f.suppliers.length && !f.prices.length) return;
  const sig = JSON.stringify([f.totals.invoices, f.totals.beforeTax, f.totals.tax, f.totals.suppliers, f.suppliers, f.prices]);
  if (sig === B.sig) return; /* الأرقام لم تتغير: لا قراءة جديدة */
  B.sig = sig; B.busy = true; B.err = ''; puBasPaint();
  try {
    const ck = 'pbas:' + rcHash(sig); let r = null;
    try { r = await acx.get(ck); } catch (_) { }
    if (!(r && typeof r.summary === 'string')) {
      r = await cloud.http('/functions/v1/basir', { method: 'POST', body: JSON.stringify({ mode: 'purch', company: basirCtx(), facts: f }) });
      if (r) acx.put(ck, { summary: r.summary || '', alerts: r.alerts || [], suppliers: r.suppliers || [], t: Date.now() });
    }
    B.sum = (r && r.summary) || ''; B.alerts = {}; B.sup = {};
    for (const x of (r && r.alerts) || []) B.alerts[x.no] = x.text;
    for (const x of (r && r.suppliers) || []) B.sup[x.name] = x.text;
  } catch (e) { B.err = e && e.status === 403 ? 'هذا القسم لحساب المالك أو من له صلاحية «بصير».' : e && e.code === 'credits' ? 'رصيد خدمة بصير غير كافٍ.' : 'تعذرت قراءة بصير: ' + ((e && e.message) || ''); }
  B.busy = false; puBasPaint();
}
const puNorm = s => String(s || '').toLowerCase().replace(/[\s\-_\/]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function puFiltered() {
  const q = normAr(PU.q); if (!q) return PU.inv;
  const hit = new Set(PU.items.filter(x => qHas(x.part, q)).map(x => x.doc));
  return PU.inv.filter(v => qHas([v.sup, v.no, v.tin].join(' '), q) || hit.has(v.id));
}

/* نوع الفاتورة: «مشتريات» هو الأصل فلا يُكرَّر، وأي نوع آخر (كالمرتجع) بشارته ولونه */
const puTypeChip = t => !t || /^(1|purchase|مشتريات)/i.test(String(t).trim()) ? '' : ` <span class="asb ${/مرتجع|return/i.test(t) ? 'bad' : 'eq'}">${esc(t)}</span>`;
function puStat(t, v) { return `<div style="flex:1 1 150px;min-width:140px;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px 16px"><div class="mut" style="font-size:13px">${esc(t)}</div><div style="font-size:22px;font-weight:600;margin-top:4px">${v}</div></div>`; }
function puTop() {
  const b = PU.inv.reduce((s, v) => s + v.before, 0), t = PU.inv.reduce((s, v) => s + v.tax, 0), sn = new Set(PU.inv.map(v => v.sup)).size;
  return `${updLine(PU.upd, 'data-pu="reload"', PU.busy)}
  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px">${puStat('عدد الفواتير', stkNf(PU.inv.length))}${puStat('المشتريات قبل الضريبة', stkNf(b))}${puStat('الضريبة', stkNf(t))}${puStat('عدد الموردين', stkNf(sn))}</div>
  ${puBasBox()}
  ${PU.trunc ? '<p class="note">القراءة لم تكتمل، فبعض الفواتير أو الأصناف قد تكون ناقصة.</p>' : ''}`;
}
function puTabs() {
  const T = [['inv', 'الفواتير'], ['sup', 'الموردون'], ['pr', 'تغيّر الأسعار']];
  return '<div class="pu-tabs" role="tablist">' + T.map(([k, t]) => `<button type="button" class="chip pu-tab${PU.tab === k ? ' on' : ''}" data-pu="tab" data-k="${k}"${PU.tab === k ? ' aria-pressed="true"' : ''}>${t}</button>`).join('') + '</div>';
}
function puInvRows() {
  const L = sortApply('pu', puFiltered(), sOpts(v => Date.parse(v.date) || 0, sNum('total', 'الإجمالي', v => v.total), sName('sup', 'اسم المورد', v => v.sup)), () => { const el = document.getElementById('pu-list'); if (el) el.innerHTML = puInvRows(); }), cut = L.slice(0, PU_MAX);
  if (!L.length) return '<p class="note">لا توجد فواتير مطابقة.</p>';
  return `<p class="mut" style="margin:0 0 8px">${stkNf(L.length)} فاتورة${L.length > PU_MAX ? ' (تُعرض أول ' + PU_MAX + '، ضيّق البحث لرؤية الباقي)' : ''}</p><div class="tw"><table class="cu-t pu-t"><thead><tr><th>التاريخ</th><th>رقم الفاتورة</th><th class="pu-w">المورد</th><th>النوع</th><th class="pu-n">قبل الضريبة</th><th class="pu-n">الضريبة</th><th class="pu-n">الإجمالي</th><th class="pu-a"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">إجراء</span></th></tr></thead><tbody>` +
    cut.map(v => `<tr><td data-l="التاريخ"><bdi dir="ltr">${esc(v.date)}</bdi></td><td data-l="رقم الفاتورة">${esc(v.no)}</td><td class="pu-w" data-l="المورد">${esc(v.sup) || '<span class="mut">—</span>'}</td><td data-l="النوع"><span class="asb ${v.cash ? 'ok' : 'eq'}">${v.cash ? 'نقدي' : 'آجل'}</span>${puTypeChip(v.type)}</td><td class="pu-n" data-l="قبل الضريبة">${stkNf(v.before)}</td><td class="pu-n" data-l="الضريبة">${stkNf(v.tax)}</td><td class="pu-n" data-l="الإجمالي"><b>${stkNf(v.total)}</b></td><td><button type="button" class="btn sm" data-pu="det" data-id="${esc(v.id)}">التفاصيل</button></td></tr>`).join('') + '</tbody></table></div>';
}
function puSupRows() {
  const L = puSuppliers(); if (!L.length) return '<p class="note">لا توجد فواتير.</p>';
  return `<div class="tw"><table class="cu-t pu-t"><thead><tr><th class="pu-w">المورد</th><th class="pu-n">الفواتير</th><th class="pu-n">المشتريات قبل الضريبة</th><th class="pu-n">النسبة</th><th>آخر فاتورة</th><th class="pu-w">رأي بصير</th><th class="pu-a"></th></tr></thead><tbody>` +
    L.map(s => `<tr><td class="pu-w">${esc(s.name)}</td><td class="pu-n" data-l="الفواتير">${stkNf(s.n)}</td><td class="pu-n" data-l="قبل الضريبة"><b>${stkNf(s.before)}</b></td><td class="pu-n" data-l="النسبة">${s.share.toFixed(1)}%</td><td data-l="آخر فاتورة"><bdi dir="ltr">${esc(s.last)}</bdi></td><td class="pu-w" data-l="رأي بصير">${esc(PU.bas.sup[s.name] || '')}</td><td><button type="button" class="btn sm" data-pu="sup" data-n="${esc(s.name)}">فواتيره</button></td></tr>`).join('') + '</tbody></table></div>';
}
function puPriceRows() {
  const L = puPrices(); if (!L.length) return '<p class="note">لا يوجد صنف اشتُري مرتين بسعرين مختلفين بعد.</p>';
  return `<p class="mut" style="margin:0 0 8px">أصناف تغيّر سعر شرائها بين آخر شراءين، الأكبر تغيّرًا أولًا. الارتفاع يعني ارتفاع تكلفتك.</p><div class="tw"><table class="cu-t pu-t"><thead><tr><th>رقم القطعة</th><th class="pu-w">الصنف</th><th class="pu-n">السعر السابق</th><th class="pu-n">آخر سعر</th><th class="pu-n">التغيّر</th><th class="pu-w">المورد الأخير</th><th class="pu-w">رأي بصير</th></tr></thead><tbody>` +
    L.slice(0, 100).map(p => `<tr><td><bdi dir="ltr">${esc(p.part)}</bdi></td><td class="pu-w" data-l="الصنف">${esc(p.name)}</td><td class="pu-n" data-l="السعر السابق">${stkNf(p.prev)} <span class="mut"><bdi dir="ltr">${esc(p.prevDate)}</bdi></span></td><td class="pu-n" data-l="آخر سعر"><b>${stkNf(p.last)}</b> <span class="mut"><bdi dir="ltr">${esc(p.lastDate)}</bdi></span></td><td class="pu-n" data-l="التغيّر"><span class="asb ${p.pct > 0 ? 'bad' : 'ok'}">${p.pct > 0 ? '▲' : '▼'} ${Math.abs(p.pct).toFixed(1)}%</span></td><td class="pu-w" data-l="المورد الأخير">${esc(p.sup) || '<span class="mut">—</span>'}</td><td class="pu-w" data-l="رأي بصير">${esc(PU.bas.alerts[p.part] || '')}</td></tr>`).join('') + '</tbody></table></div>';
}
function puBody() { return PU.tab === 'sup' ? puSupRows() : PU.tab === 'pr' ? puPriceRows() : `<div class="tool"><div class="grow"><input id="pu-q" type="search" placeholder="ابحث باسم المورد أو رقم الفاتورة أو رقم القطعة" autocomplete="off" value="${esc(PU.q)}" aria-label="بحث في فواتير المشتريات"></div>${sortBtn('pu')}</div><div id="pu-list">${puInvRows()}</div>`; }

function viewPurch() {
  const head = '<h2>المشتريات <span class="asb eq">تجريبي</span></h2>';
  if (!asasPg('purch')) return head + '<p class="note">ليست لديك صلاحية «المشتريات».</p>';
  if (PU.err) return head + `<p class="note">${esc(PU.err)}</p><button class="btn" data-pu="reload">إعادة المحاولة</button>`;
  if (!PU.done) { puLoad(); return head + SKL(3); }
  setTimeout(puTick, 0);
  return head + puTop() + puTabs() + puBody();
}

function puDlg(html) {
  let d = document.getElementById('pu-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'pu-d'; d.style.width = 'min(820px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-pux]')) d.close(); }); }
  d.innerHTML = html; if (!d.open) d.showModal();
}
/* فواتير مورد واحد بأصنافها كلها في نافذة واحدة (الأحدث أولًا) */
function puItemsTbl(L) {
  return L.length ? `<div class="tw"><table class="cu-t pu-t"><thead><tr><th>#</th><th>رقم القطعة</th><th class="pu-w">الصنف</th><th class="pu-n">الكمية</th><th class="pu-n">سعر الشراء</th><th class="pu-n">الإجمالي</th></tr></thead><tbody>` +
    L.map((x, i) => `<tr><td>${i + 1}</td><td><bdi dir="ltr">${esc(x.part)}</bdi></td><td class="pu-w">${esc(x.name)}</td><td class="pu-n" data-l="الكمية">${stkNf(x.qty)}</td><td class="pu-n" data-l="سعر الشراء">${stkNf(x.price)}</td><td class="pu-n" data-l="الإجمالي">${stkNf(x.total)}</td></tr>`).join('') + '</tbody></table></div>' : '<p class="note">لا توجد أصناف مقروءة لهذه الفاتورة.</p>';
}
function puSupDetail(name) {
  const L = PU.inv.filter(v => (v.sup || 'بلا اسم') === name); if (!L.length) return;
  const b = L.reduce((a, v) => a + v.before, 0), t = L.reduce((a, v) => a + v.total, 0);
  const blocks = L.map(v => `<div style="margin:0 0 18px"><p style="margin:0 0 8px"><b>فاتورة رقم ${esc(v.no)}</b> · <bdi dir="ltr">${esc(v.date)}</bdi> <span class="asb ${v.cash ? 'ok' : 'eq'}">${v.cash ? 'نقدي' : 'آجل'}</span>${puTypeChip(v.type)}<br><span class="mut">قبل الضريبة ${stkNf(v.before)} · الضريبة ${stkNf(v.tax)} · الإجمالي</span> <b>${stkNf(v.total)}</b></p>${puItemsTbl(PU.byDoc[v.id] || [])}</div>`).join('');
  puDlg(`<div class="h"><b>فواتير ${esc(name)}</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="max-height:72vh;overflow:auto;padding:12px 18px"><p class="mut" style="margin:0 0 14px">${stkNf(L.length)} فاتورة · قبل الضريبة ${stkNf(b)} · الإجمالي <b>${stkNf(t)}</b></p>${blocks}</div>`);
}
function puDetail(id) {
  const v = PU.inv.find(x => String(x.id) === String(id)); if (!v) return;
  const body = puItemsTbl(PU.byDoc[v.id] || []);
  puDlg(`<div class="h"><b>فاتورة مشتريات رقم ${esc(v.no)}</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="max-height:66vh;overflow:auto;padding:12px 18px"><p class="mut" style="margin:0 0 10px">${esc(v.sup) || 'بلا مورد'} · ${esc(v.date)} · ${v.cash ? 'نقدي' : 'آجل'}${v.tin ? ' · الرقم الضريبي <bdi dir="ltr">' + esc(v.tin) + '</bdi>' : ''}<br>قبل الضريبة ${stkNf(v.before)} · الضريبة ${stkNf(v.tax)} · الإجمالي <b>${stkNf(v.total)}</b></p>${body}</div>`);
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-pu]'); if (!t || !puPg()) return;
  const a = t.dataset.pu;
  if (a === 'tab') { PU.tab = t.dataset.k; puRedraw(); }
  else if (a === 'det') puDetail(t.dataset.id);
  else if (a === 'sup') puSupDetail(t.dataset.n || '');
  else if (a === 'bas') { PU.bas.sig = ''; puBasLoad(); }
  else if (a === 'basv') puDlg(`<div class="h"><b>رأي بصير</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="padding:14px 18px"><p style="margin:0;line-height:1.9">${esc(PU.bas.sum)}</p></div>`);
  else if (a === 'reload') { PU.err = ''; puLoad(); }
});
document.addEventListener('input', e => { const i = e.target; if (i && i.id === 'pu-q' && puPg()) { PU.q = i.value; const l = document.getElementById('pu-list'); if (l) l.innerHTML = puInvRows(); } });
