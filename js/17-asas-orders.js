'use strict';
/* ---------- حجز بضاعة من أساس: قراءة فقط. الحجز مستند مستقل لا يخصم من الكمية؛ يتحول إلى فاتورة مبيعات فيتأثر المخزون عندها ---------- */
const BK = { autoErr: '', trunc: false, rows: [], loaded: false, loading: false, err: '', q: '', f: 'all', upd: null, asOf: '' };
async function bkLoad(silent) {
  if (BK.loading) return; BK.loading = true; if (!silent) BK.err = '';
  try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'bookings' }) }); BK.rows = Array.isArray(r && r.bookings) ? r.bookings : []; BK.asOf = (r && r.asOf) || ''; BK.trunc = !!(r && r.truncated); BK.upd = Date.now(); BK.loaded = true; BK.autoErr = ''; }
  catch (e) { const m = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب الحجوزات من أساس: ' + ((e && e.message) || ''); if (silent) BK.autoErr = m; else BK.err = m; }
  BK.loading = false; if (page !== 'asas-book') return;
  const t = silent && document.getElementById('bk-top');
  if (t) { t.innerHTML = bkTop(); bkFill(); } else { $('#hist').innerHTML = viewAsasBook(); bkFill(); }
}
const bkSt = s => ({ 1: ['#e6f4ea', '#1e6b34'], 2: ['#e8eefc', '#2a4aa0'], 3: ['#fdf1e0', '#8a5a0a'], 4: ['#f3e8fb', '#6a2a9a'] }[s] || ['#eee', '#444']);
const bkNm = s => ({ 1: 'فعال', 2: 'صدر بفاتورة', 3: 'منتهي' }[s] || 'حالة ' + s);
const bkDt = d => { try { return new Date(d).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return d || ''; } };
function bkRows() {
  const q = BK.q.trim().toLowerCase(); let n = 0, html = '';
  const list = sortApply('bk', BK.rows, sOpts(r => Date.parse(r.date) || 0, sNum('total', 'الإجمالي', r => r.total), sName('cust', 'اسم العميل', r => r.customer)), () => bkFill());
  for (const r of list) {
    if (BK.f !== 'all' && String(r.status) !== BK.f) continue;
    if (q && !qHas(String(r.no) + ' ' + (r.customer || '') + ' ' + (r.salesman || ''), q)) continue;
    n++; const c = bkSt(r.status);
    html += `<tr><td>${esc(String(r.no == null ? '' : r.no))}</td><td>${esc(r.customer || '')}</td><td>${esc(r.salesman || '') || '<span class="mut">—</span>'}</td><td>${esc(bkDt(r.date))}</td><td>${r.cash ? 'نقدي' : 'آجل'}</td><td><span class="asb" style="background:${c[0]};color:${c[1]}">${esc(bkNm(r.status))}</span></td><td>${stkNf(r.amount)}</td><td>${stkNf(r.tax)}</td><td><b>${stkNf(r.total)}</b></td><td><button class="btn sm" data-bk="view" data-id="${r.id}" data-no="${esc(String(r.no))}">عرض</button> ${r.status === 1 && asasOk() ? `<button class="btn sm primary" data-bk="inv" data-id="${r.id}">مراجعة الفاتورة</button> ` : ''}${r.status === 1 ? `<button class="btn sm" data-bk="cancel" data-id="${r.id}" data-no="${esc(String(r.no))}" style="color:var(--accent)">إلغاء</button>` : ''}</td></tr>`;
  }
  return { html, n };
}
function bkFill() {
  const t = document.getElementById('bk-body'); if (!t) return; const r = bkRows();
  t.innerHTML = r.html || '<tr><td colspan="10" class="mut">لا توجد حجوزات مطابقة.</td></tr>';
  const c = document.getElementById('bk-cnt'); if (c) c.textContent = r.n + ' حجز';
}
function bkTop() {
  const tot = BK.rows.reduce((s, r) => s + (+r.total || 0), 0), sts = [...new Set(BK.rows.map(r => String(r.status)))].sort();
  return `${updLine(BK.upd, 'data-bk="reload"')}${BK.autoErr ? `<p class="note">تعذّر التحديث التلقائي الأخير: ${esc(BK.autoErr)}</p>` : ''}
  <div class="stk-sum"><div><span>عدد الحجوزات</span><b>${BK.rows.length}</b></div><div><span>إجمالي الحجوزات</span><b>${stkNf(tot)}</b></div><div><span>فعّالة</span><b>${BK.rows.filter(r => r.status === 1).length}</b></div><div><span>صدرت بفاتورة</span><b>${BK.rows.filter(r => r.status === 2).length}</b></div></div>
  ${BK.trunc ? '<p class="note">تنبيه: توقفت القراءة قبل نهاية التقرير لطول المدة، فالقائمة ناقصة. اضغط «تحديث من أساس» لإعادة المحاولة.</p>' : ''}`;
}
function viewAsasBook() {
  const head = (asasExec() ? qvSw('asas-book') : '') + '<h2>حجز بضاعة <span class="asb eq">تجريبي</span></h2>';
  if (!asasExec()) return head + '<p class="note">لا تملك صلاحية هذا القسم.</p>';
  if (BK.err) return head + `<p class="note">${esc(BK.err)}</p><button class="btn" data-bk="reload">إعادة المحاولة</button>`;
  if (!BK.loaded) { bkLoad(); return head + '<p class="sub">جارٍ جلب الحجوزات من أساس…</p>'; }
  const sts = [...new Set(BK.rows.map(r => String(r.status)))].sort();
  return head + `<div id="bk-top">${bkTop()}</div>
  <div class="tool"><div class="grow"><input id="bk-q" type="search" placeholder="ابحث برقم الحجز أو العميل أو المندوب" autocomplete="off" value="${esc(BK.q)}" aria-label="بحث في حجز البضاعة"></div>${sortBtn('bk')}</div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية">${[['all', 'الكل']].concat(sts.map(x => [x, bkNm(+x)])).map(x => `<button type="button" data-bk="f" data-v="${x[0]}" class="${BK.f === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="bk-cnt"></p>
  <div class="tw"><table class="cu-t rc-sticky"><thead><tr><th>الرقم</th><th>العميل</th><th>المندوب</th><th>التاريخ</th><th>النوع</th><th>الحالة</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th><th></th></tr></thead><tbody id="bk-body"></tbody></table></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-bk]'); if (!t) return; const a = t.dataset.bk;
  if (a === 'inv') ivOpen(t.dataset.id);
  else if (a === 'cancel') docCancel('booking', t.dataset.id, t.dataset.no);
  else if (a === 'view') asDocView('booking', t.dataset.id, t.dataset.no);
  else if (a === 'reload') { BK.loaded = false; BK.err = ''; if (page === 'asas-book') $('#hist').innerHTML = viewAsasBook(); }
  else if (a === 'f') { BK.f = t.dataset.v; document.querySelectorAll('[data-bk="f"]').forEach(x => x.classList.toggle('on', x === t)); bkFill(); }
});
document.addEventListener('input', e => { if (e.target.id === 'bk-q') { BK.q = e.target.value; bkFill(); } });
/* ---------- عروض الأسعار من أساس: قراءة فقط. الحجز مستند مستقل لا يخصم من الكمية؛ يتحول إلى فاتورة مبيعات فيتأثر المخزون عندها ---------- */
const OF = { autoErr: '', trunc: false, rows: [], loaded: false, loading: false, err: '', q: '', f: 'all', upd: null, asOf: '' };
async function ofLoad(silent) {
  if (OF.loading) return; OF.loading = true; if (!silent) OF.err = '';
  try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'offers' }) }); OF.rows = Array.isArray(r && r.offers) ? r.offers : []; OF.asOf = (r && r.asOf) || ''; OF.trunc = !!(r && r.truncated); OF.upd = Date.now(); OF.loaded = true; OF.autoErr = ''; }
  catch (e) { const m = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب عروض الأسعار من أساس: ' + ((e && e.message) || ''); if (silent) OF.autoErr = m; else OF.err = m; }
  OF.loading = false; if (page !== 'asas-offer') return; if (OF.loaded) setTimeout(oblLoad, 0);
  const t = silent && document.getElementById('of-top');
  if (t) { t.innerHTML = ofTop(); ofFill(); } else { $('#hist').innerHTML = viewAsasOffer(); ofFill(); }
}
const ofNm = s => String(s == null ? '' : s);
const ofSt = s => ({ 'غير مدرجة': ['#fdf1e0', '#8a5a0a'], 'مدرجة': ['#e6f4ea', '#1e6b34'], 'ملغاة': ['#fde8e8', '#a02a2a'] }[String(s)] || ['#eee', '#444']);
function ofRows() {
  const q = OF.q.trim().toLowerCase(); let n = 0, html = '';
  const list = sortApply('of', OF.rows, sOpts(r => Date.parse(r.date) || 0, sNum('total', 'الإجمالي', r => r.total), sName('cust', 'اسم العميل', r => r.customer)), () => ofFill());
  for (const r of list) {
    if (OF.f !== 'all' && String(r.status) !== OF.f) continue;
    if (q && !qHas(String(r.no) + ' ' + ((obOf(r.id) || {}).no || '') + ' ' + (r.customer || '') + ' ' + (r.salesman || ''), q)) continue;
    n++; const c = ofSt(r.status);
    html += `<tr><td>${esc(String(r.no == null ? '' : r.no))}</td><td>${esc(r.customer || '')}</td><td>${esc(r.salesman || '') || '<span class="mut">—</span>'}</td><td>${esc(bkDt(r.date))}</td><td>${r.cash ? 'نقدي' : 'آجل'}</td><td><span class="asb" style="background:${c[0]};color:${c[1]}">${esc(ofNm(r.status))}</span></td><td>${ofBkCell(r)}</td><td>${stkNf(r.amount)}</td><td>${stkNf(r.tax)}</td><td><b>${stkNf(r.total)}</b></td><td><button class="btn sm" data-of="view" data-id="${r.id}" data-no="${esc(String(r.no))}">عرض</button> ${String(r.status) === 'ملغاة' ? '' : `<button class="btn sm qwaic" type="button" data-pop="ofwa" data-id="${r.id}" aria-haspopup="menu" aria-expanded="false" title="إرسال العرض عبر واتساب" aria-label="إرسال العرض عبر واتساب">${WA_ICO}</button>`} ${String(r.status) === 'غير مدرجة' ? `<button class="btn sm" data-of="book" data-id="${r.id}" data-no="${esc(String(r.no))}">حوّل إلى حجز</button> ` : ''}${String(r.status).startsWith('مدرجة') ? '' : `<button class="btn sm" data-of="cancel" data-id="${r.id}" data-no="${esc(String(r.no))}" style="color:var(--accent)">حذف</button>`}</td></tr>`;
  }
  return { html, n };
}
function ofFill() {
  const t = document.getElementById('of-body'); if (!t) return; const r = ofRows();
  t.innerHTML = r.html || '<tr><td colspan="11" class="mut">لا توجد عروض مطابقة.</td></tr>';
  const c = document.getElementById('of-cnt'); if (c) c.textContent = r.n + ' عرض';
}
function ofTop() {
  const tot = OF.rows.reduce((s, r) => s + (+r.total || 0), 0), sts = [...new Set(OF.rows.map(r => String(r.status)))].sort();
  return `${updLine(OF.upd, 'data-of="reload"')}${OF.autoErr ? `<p class="note">تعذّر التحديث التلقائي الأخير: ${esc(OF.autoErr)}</p>` : ''}
  <div class="stk-sum"><div><span>عدد العروض</span><b>${OF.rows.length}</b></div><div><span>إجمالي العروض</span><b>${stkNf(tot)}</b></div></div>
  ${OF.trunc ? '<p class="note">تنبيه: توقفت القراءة قبل نهاية التقرير لطول المدة، فالقائمة ناقصة. اضغط «تحديث من أساس» لإعادة المحاولة.</p>' : ''}`;
}
function viewAsasOffer() {
  const head = (asasExec() ? qvSw('asas-offer') : '') + '<h2>عروض العملاء <span class="asb eq">تجريبي</span></h2>';
  if (!asasExec()) return head + '<p class="note">لا تملك صلاحية هذا القسم.</p>';
  if (OF.err) return head + `<p class="note">${esc(OF.err)}</p><button class="btn" data-of="reload">إعادة المحاولة</button>`;
  if (!OF.loaded) { ofLoad(); return head + '<p class="sub">جارٍ جلب عروض الأسعار من أساس…</p>'; }
  const sts = [...new Set(OF.rows.map(r => String(r.status)))].sort();
  return head + `<div id="of-top">${ofTop()}</div>
  <div class="tool"><div class="grow"><input id="of-q" type="search" placeholder="ابحث برقم العرض أو الحجز أو العميل أو المندوب" autocomplete="off" value="${esc(OF.q)}" aria-label="بحث في حجز البضاعة"></div>${sortBtn('of')}</div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية">${[['all', 'الكل']].concat(sts.map(x => [x, ofNm(x)])).map(x => `<button type="button" data-of="f" data-v="${x[0]}" class="${OF.f === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="of-cnt"></p>
  <div class="tw"><table class="cu-t rc-sticky"><thead><tr><th>الرقم</th><th>العميل</th><th>المندوب</th><th>التاريخ</th><th>النوع</th><th>الحالة</th><th>رقم الحجز</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th><th></th></tr></thead><tbody id="of-body"></tbody></table></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-of]'); if (!t) return; const a = t.dataset.of;
  if (a === 'cancel') docCancel('offer', t.dataset.id, t.dataset.no);
  else if (a === 'book') ofBook(t, t.dataset.id, t.dataset.no);
  else if (a === 'view') asDocView('offer', t.dataset.id, t.dataset.no);
  else if (a === 'reload') { OF.loaded = false; OF.err = ''; if (page === 'asas-offer') $('#hist').innerHTML = viewAsasOffer(); }
  else if (a === 'f') { OF.f = t.dataset.v; document.querySelectorAll('[data-of="f"]').forEach(x => x.classList.toggle('on', x === t)); ofFill(); }
});
document.addEventListener('input', e => { if (e.target.id === 'of-q') { OF.q = e.target.value; ofFill(); } });
/* عرض السعر يبقى في أساس بعد الحجز لأنه مربوط به (أساس يرفض حذفه)؛ موعد حذفه عند تحويله إلى فاتورة مبيعات */
/* تحويل عرض غير مدرج إلى حجز بضاعة: يقرأ الخادم العرض من أساس ويبني منه الحجز، ولا يُنفَّذ شيء إلا بعد التأكيد */
async function ofBook(btn, id, no) {
  if (btn.disabled) return; btn.disabled = true;
  if (!await uiConfirm('تحويل العرض رقم ' + no + ' إلى حجز', docWho(OF.rows, id) + 'سيُحجز المخزون بأصنافه وأسعاره.', 'تحويل إلى حجز')) { btn.disabled = false; return; }
  const of = OF.rows.find(r => String(r.id) === String(id)); /* مبلغا العرض ليطابقهما الخادم */
  const old = btn.textContent; btn.textContent = 'جارٍ التحويل…';
  try { if (!APV.refsBr) { const rf = await dgCall('asas-read', { action: 'refs' }); APV.refs = rf.rows || []; APV.refsBr = rf.branchId; APV.refsAt = Date.now(); } if (!APV.refsBr) throw new Error('لم يُعرف الفرع من أساس.'); /* الموظف الافتراضي يُستعمل فقط إن كان العرض محفوظًا بلا موظف */ const def = await apvDefaults().catch(() => null); const r = await dgCall('asas-write', { action: 'booking-from-offer', requestId: apvRid(), offerPriceId: +id, expectAmount: of && of.amount, expectTotal: of && of.total, branchId: String(APV.refsBr), salesmanId: def && def.sm, costCenterId: def && def.cc }); BK.loaded = false; OF.loaded = false; oblSet(r && r.id, id); qLinkSet('asasNo', no, { bookNo: String((r && r.no) || '') }); toast('أُنشئ حجز البضاعة رقم ' + (r && r.no != null ? r.no : '')); if (page === 'asas-offer') $('#hist').innerHTML = viewAsasOffer(); }
  catch (e) { btn.disabled = false; btn.textContent = old; toast('تعذّر التحويل: ' + dgErr(e)); }
}

/* ===== ربط العرض بحجزه: رقم الحجز يظهر بجانب عرضه، ولا يُنشأ العرض نفسه مرتين. تقرير الحجوزات لا يذكر العرض، فيُقرأ رقمه من كل حجز مرة واحدة ويُحفظ في السحابة (الربط لا يتغير) ===== */
const OBL = { m: new Map(), init: null, busy: false, done: false }; /* m: معرّف الحجز ← معرّف عرضه */
/* 0 = حجز مباشر بلا عرض: يُحفظ أيضًا فلا يُقرأ الحجز مرة أخرى */
const oblSet = (bid, oid) => { if (!bid || oid == null) return; OBL.m.set(String(bid), String(oid)); acx.put('bko:' + bid, +oid); };
const ofBooked = r => String(r.status).startsWith('مدرجة');
const obOf = oid => BK.rows.find(b => OBL.m.get(String(b.id)) === String(oid));
/* تجهيز الربط المحفوظ وقائمة الحجوزات */
async function oblInit() {
  if (!OBL.init) OBL.init = acx.list('bko:').then(l => l.forEach(x => OBL.m.set(x.k.slice(4), String(x.v)))).catch(() => { });
  await OBL.init; while (BK.loading) await new Promise(r => setTimeout(r, 150)); if (!BK.loaded) await bkLoad(true);
}
const oblRead = l => Promise.all(l.map(b => bookingOfferId(b.id).then(o => oblSet(b.id, o)).catch(() => { })));
/* حجز عرض بعينه، ولو لم تُفتح قائمة العروض: يُبحث في حجوزات العميل نفسه */
async function obFind(o) {
  if (!ofBooked(o)) return null; await oblInit();
  const l = BK.rows.filter(b => !OBL.m.has(String(b.id)) && normAr(b.customer || '') === normAr(o.customer || '')).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 12);
  for (let i = 0; i < l.length && !obOf(o.id); i += 3) await oblRead(l.slice(i, i + 3));
  return obOf(o.id) || null;
}
async function oblLoad() {
  if (OBL.busy) return; OBL.busy = true; OBL.done = false;
  try {
    await oblInit(); ofFill();
    const need = () => OF.rows.some(r => ofBooked(r) && !obOf(r.id));
    const l = BK.rows.filter(b => !OBL.m.has(String(b.id))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    /* الأحدث أولًا، ثلاثة معًا، ويتوقف متى عُرف حجز كل عرض مدرج أو غادر المستخدم الصفحة */
    for (let i = 0; i < l.length && need() && page === 'asas-offer'; i += 3) { await oblRead(l.slice(i, i + 3)); ofFill(); }
  } finally { OBL.busy = false; OBL.done = true; ofFill(); }
}
const bkChip = b => `<button type="button" class="bkno" data-bk="view" data-id="${esc(String(b.id))}" data-no="${esc(String(b.no))}" title="عرض الحجز">حجز رقم ${esc(String(b.no))}</button>`;
const ofBkCell = r => { const b = obOf(r.id); return b ? bkChip(b) : ofBooked(r) && !OBL.done ? '<span class="mut">جارٍ الجلب…</span>' : '<span class="mut">—</span>'; };
/* عروض أساس الآن (لا أقدم من 15 ثانية)، ويُرفع خطأ إن تعذّرت القراءة */
async function ofFresh() {
  while (OF.loading) await new Promise(r => setTimeout(r, 150));
  if (!OF.loaded || Date.now() - (OF.upd || 0) > 15000) { await ofLoad(true); if (OF.autoErr) throw new Error(OF.autoErr); }
  return OF.rows;
}
/* العرض المفتوح (أو المسودة الأخرى) المرتبط بمستند في أساس: يُحدَّث عند الحجز أو الإلغاء */
function qLinkSet(k, no, v) { [Q, Q.alt].forEach(q => { if (q && no != null && String(q[k] || '') === String(no)) Object.assign(q, v); }); qSave(); if (page === 'quote') qRefresh(); }
const qApvBtns = () => !Q.asasNo && !Q.bookNo ? '<button class="btn" data-qact="apv" title="ينشئ عرض سعر في أساس من الأصناف المحدّدة">اعتمد عرض سعر</button><button class="btn" data-qact="apvb" title="ينشئ حجز بضاعة في أساس مباشرة، بلا عرض سعر">اعتمد حجز بضاعة</button>'
  : `<span class="qdone">${Q.asasNo ? `<span>عرض رقم <b>${esc(Q.asasNo)}</b></span>` : ''}${Q.bookNo ? `<span class="bkno">حجز رقم ${esc(Q.bookNo)}</span>` : ''}</span>${Q.bookNo ? '' : '<button class="btn" data-qact="apvb" title="ينشئ حجز بضاعة مرتبطًا بهذا العرض في أساس">حوّل إلى حجز</button>'}`;
/* عرض سبق اعتماده: يُحجز مرة واحدة ولا يُنشأ ثانية. تُعاد true إن جاز إنشاء عرض جديد */
/* الجودة المطلوبة وجودة صنف أساس: تختلفان فقط إن ذُكرتا معًا ولم تتطابقا */
const sameQ = (i, v) => { const a = mtQual(i.no, i.desc + ' ' + (i.ask || i.brand || '')), c = mtQual(v.itemNo, v.itemName || ''); return !a || !c || a === c; };
/* بصمة ما على الصفحة وقت الاعتماد: أي تغيير في صنف أو كمية أو سعر يظهر قبل التحويل */
const apvSigOf = () => qSel().map(i => [mtNo(i.no), Math.max(1, Math.floor(+i.qty) || 1), qR2(+i.price || 0)].join(':')).sort().join('|');
async function apvGuard(bk) {
  if (!Q.asasNo && Q.bookNo) { /* حجز مباشر */
    const n = Q.bookNo; try { while (BK.loading) await new Promise(r => setTimeout(r, 150)); await bkLoad(true); if (BK.autoErr) throw new Error(BK.autoErr); } catch (e) { toast('تعذّر التحقق من الحجز رقم ' + n + '، فلم يُنشأ شيء.'); return false; }
    if (!BK.trunc && !BK.rows.some(r => String(r.no) === String(n))) { qLinkSet('bookNo', n, { bookNo: '' }); return true; }
    await uiConfirm('سبق حجز هذه الأصناف', 'أُنشئ لها حجز رقم ' + n + '. لحجز آخر اضغط «عرض جديد».', 'حسنًا'); return false;
  }
  if (!Q.asasNo) return true;
  const no = Q.asasNo; let o; toast('جارٍ التحقق من العرض في أساس…');
  try { o = (await ofFresh()).find(r => String(r.no) === String(no)); if (!o && OF.trunc) throw new Error('قائمة العروض ناقصة'); } catch (e) { toast('تعذّر التحقق من العرض رقم ' + no + '، فلم يُنشأ شيء.'); return false; }
  if (!o || String(o.status) === 'ملغاة') { if (!await uiConfirm('العرض رقم ' + no + ' غير موجود في أساس', 'لم يعد العرض موجودًا في أساس أو أُلغي. هل تنشئ عرضًا جديدًا؟', 'إنشاء عرض جديد')) return false; qLinkSet('asasNo', no, { asasNo: '', bookNo: '' }); return true; }
  if (ofBooked(o)) { const b = await obFind(o).catch(() => null); if (b) qLinkSet('asasNo', no, { bookNo: String(b.no) }); await uiConfirm('سبق حجز هذا العرض', 'العرض رقم ' + no + (b ? ' له حجز رقم ' + b.no : ' له حجز في أساس') + '. لعرض آخر اضغط «عرض جديد».', 'حسنًا'); return false; }
  if (bk) {
    /* الصفحة تغيّرت بعد الاعتماد (عميل أو أصناف أو كميات أو أسعار): لا يُحجز العرض القديم بصمت */
    const L = qSel(), tot = qR2(L.reduce((a, i) => a + qR2(Math.max(1, Math.floor(+i.qty) || 1) * (+i.price || 0)) + apvTaxOf(Math.max(1, Math.floor(+i.qty) || 1), i.price), 0));
    if (normAr(o.customer || '') !== normAr(Q.cust || '') || (Q.apvSig ? Q.apvSig !== apvSigOf() : Math.abs((+o.total || 0) - tot) > 0.05)) {
      if (!await uiConfirm('العرض رقم ' + no + ' يختلف عن الصفحة', 'العرض في أساس: ' + (o.customer || '') + '، الإجمالي ' + stkNf(o.total) + '. هل تنشئ حجزًا جديدًا بما على الصفحة؟ ويبقى العرض رقم ' + no + ' في أساس.', 'حجز جديد')) return false;
      qLinkSet('asasNo', no, { asasNo: '', bookNo: '' }); return true;
    }
    await ofBook({}, o.id, o.no);
  } else await uiConfirm('سبق إنشاء هذا العرض', 'أُنشئ العرض برقم ' + no + '. لعرض آخر اضغط «عرض جديد».', 'حسنًا');
  return false;
}
/* عرض مطابق في أساس: العميل نفسه والإجمالي نفسه ثم الأصناف والكميات والأسعار نفسها. العرض المفتوح يُعدّ مكررًا دائمًا، والمحجوز في يومه فقط (قد يكرر العميل طلبه لاحقًا). bk: يُبحث في الحجوزات الفعّالة لليوم نفسه */
async function apvDup(S, bk) {
  let l; try { if (bk) { while (BK.loading) await new Promise(r => setTimeout(r, 150)); await bkLoad(true); l = BK.rows; } else l = await ofFresh(); } catch (e) { return null; }
  const nm = normAr(S.cust.name), sub = qR2(S.rows.reduce((s, x) => s + qR2(x.q * (+x.i.price || 0)), 0)), tot = qR2(sub + S.rows.reduce((s, x) => s + apvTaxOf(x.q, x.i.price), 0)), day = new Date().toDateString();
  const key = (i, q, pr) => [+i, +q, qR2(+pr)].join('|'), mine = new Set(S.rows.map(x => key(x.r.itemId, x.q, x.i.price)));
  /* الدالة تُرجع أول 10 أصناف وعدد الأصناف كلها: يكفي مع تطابق الإجمالي */
  const cnt = v => { if (!v || typeof v !== 'object') return 0; if (v._first && v._first[0] && 'itemId' in v._first[0]) return v._count; for (const x of Object.values(v)) { const n = cnt(x); if (n) return n; } return 0; };
  const c = l.filter(r => normAr(r.customer || '') === nm && Math.abs(r.total - tot) < 0.05 && (bk ? r.status === 1 && new Date(r.date).toDateString() === day : String(r.status) !== 'ملغاة' && (!ofBooked(r) || new Date(r.date).toDateString() === day))).slice(0, 5);
  for (const r of c) { try { const d = await dgCall('asas-read', { action: 'get', path: `/${bk ? 'internalBooked' : 'offerPrice'}/${r.id}/orignal-data-with-details-and-specific-show-data`, sample: 10 }), v = d && d.body && d.body.data, its = dgItemsOf(v); if (its.length && (cnt(v) || its.length) === S.rows.length && its.every(x => mine.has(key(x.itemId, x.quantity, x.price)))) return r; } catch (e) { } }
  return null;
}
/* ---------- إلغاء الحجز (بسبب إلزامي وأرشفة) أو حذف عرض السعر (بتأكيد وبلا أرشفة) في أساس عبر الدالة asas-docs ---------- */
const RSN_DOC = ['العميل ألغى الطلب', 'العميل وجد سعرًا أفضل', 'العميل لم يستلم في الموعد', 'البضاعة غير متوفرة', 'خطأ في الصنف أو الكمية', 'تكرار المستند'];
let docBusy = false;
/* العميل والإجمالي في سطر التأكيد، كي لا يُضغط الصف الخطأ */
const docWho = (rows, id) => { const r = rows.find(x => String(x.id) === String(id)); return r ? (r.customer || '') + ' · ' + stkNf(r.total) + '. ' : ''; };
const docDel = (type, id, reason) => cloud.http('/functions/v1/asas-docs', { method: 'POST', body: JSON.stringify({ action: 'cancel', type, id: String(id), reason }) });
/* إلغاء الحجز يُلغي عرض السعر المرتبط معه: يُقرأ رقمه قبل الحذف، فبعده لا يمكن قراءة الحجز */
async function bookingOfferId(id) {
  const r = await dgCall('asas-read', { action: 'get', path: `/internalBooked/${id}/orignal-data-with-details-and-specific-show-data`, sample: 1 }), d = r && r.body && r.body.data;
  if (!d) throw new Error('no booking data');
  return dgVal(d, 'offerPriceId') || 0;
}
async function docCancel(type, id, no) {
  if (docBusy) return; docBusy = true;
  const bk = type === 'booking';
  try {
    let offerId = 0;
    if (bk) {
      toast('جارٍ التحقق من عرض السعر المرتبط…');
      try { offerId = await bookingOfferId(id); } catch (e) { toast('تعذّرت قراءة عرض السعر المرتبط، فلم يُلغَ شيء.'); return; }
    }
    const reason = bk ? await rsnAsk('إلغاء الحجز رقم ' + no, docWho(BK.rows, id) + 'سيُحذف الحجز' + (offerId ? ' وعرض السعر المرتبط به' : '') + ' من أساس نهائيًا. اختر سبب الإلغاء.', RSN_DOC, 'إلغاء وحذف من أساس') : '';
    if (bk ? !reason : !await uiConfirm('حذف عرض السعر رقم ' + no, docWho(OF.rows, id) + 'سيُحذف من أساس نهائيًا ولا يمكن استرجاعه.', 'حذف', true)) return;
    toast('جارٍ الحذف من أساس…');
    await docDel(type, id, reason);
    let left = '';
    if (offerId) { try { await docDel('offer', offerId); } catch (e) { left = (e && e.message) || 'تعذّر التنفيذ'; } }
    if (bk) qLinkSet('bookNo', no, { bookNo: '', ...(offerId && !left ? { asasNo: '' } : {}) }); else qLinkSet('asasNo', no, { asasNo: '', bookNo: '' });
    if (bk) AR.loaded = BK.loaded = false; if (!bk || offerId) OF.loaded = false;
    if (bk && page === 'asas-book') $('#hist').innerHTML = viewAsasBook(); else if (page === 'asas-offer') $('#hist').innerHTML = viewAsasOffer();
    if (left) await uiConfirm('أُلغي الحجز ولم يُلغَ عرض السعر', left, 'حسنًا');
    else toast(offerId ? 'أُلغي الحجز وحُذف عرض السعر المرتبط به' : bk ? 'أُلغي الحجز وحُفظ في الأرشيف' : 'حُذف عرض السعر من أساس');
  } catch (e) { toast('تعذّر الحذف: ' + ((e && e.message) || '')); }
  finally { docBusy = false; }
}
/* ===== «اعتمد»: إنشاء عرض سعر، أو حجز بضاعة مباشر بلا عرض، في أساس من صفحة «إنشاء عرض سعر». لا يُنفَّذ شيء في أساس إلا بضغط الموظف «اعتمد» في الحوار. العميل من أساس ولا يُنشأ عميل جديد، ونوع السعر 1 فقط ===== */
const APV = { refs: null, refsAt: 0, def: null, busy: false, S: null };
const apvKey = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9\u0660-\u0669]/g, '');
const apvRid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/[^\w-]/g, '').slice(0, 40).padEnd(16, '0');
const apvFresh = t => t && Date.now() - t < 600000;
/* ما تحتاجه نافذة الاعتماد يُحفظ في السحابة لكل مستخدم، فلا تنتظر قائمة أصناف أساس كاملة ولا بحث المعرّفات في كل مرة */
const apvKept = async (k, age) => { try { const o = await acx.get(k); return o && Date.now() - o.t < age ? o : null; } catch (e) { return null; } };
async function apvRefs(force) {
  if (!force && APV.refs && apvFresh(APV.refsAt)) return { rows: APV.refs, branchId: APV.refsBr, at: APV.refsAt };
  const o = !force && await apvKept('apvrefs', 432e5);
  if (o && o.rows && o.rows.length) return { rows: o.rows.map(a => ({ itemNo: a[0], itemId: a[1], unitId: a[2], warehouseId: a[3], unitName: a[4] })), branchId: o.br, at: o.t };
  const r = await dgCall('asas-read', { action: 'refs' });
  if (r.rows && r.rows.length && !r.truncated) acx.put('apvrefs', { t: Date.now(), br: r.branchId, rows: r.rows.map(x => [x.itemNo, x.itemId, x.unitId, x.warehouseId, x.unitName]) });
  return { ...r, at: Date.now() };
}
/* رفض أساس للاعتماد قد يكون من محفوظ قديم: يُنسى فيُقرأ من جديد في المرة التالية */
function apvForget() { APV.def = null; APV.refsAt = 0; return Promise.all(['apvdef', 'apvrefs', 'apvid'].map(k => acx.put(k, { t: 0 }))); }
async function apvDefaults() {
  if (APV.def && apvFresh(APV.defAt)) return APV.def;
  try { localStorage.removeItem('apv-def'); } catch (e) { } /* نسخة قديمة كانت تحمل مستودع حساب آخر */
  /* الموظف ومركز التكلفة والمستودع: من أحدث حجوزات أساس أولًا (أساس لا يقبل الحجز إلا على مستودع صحيح للصنف، أما العرض فيقبل أي مستودع)، ثم من العروض إن لم يوجد حجز. لا يُحفظ على الجهاز */
  const kept = await apvKept('apvdef', 432e5); if (kept && kept.sm && kept.wh) { APV.defAt = Date.now(); return (APV.def = { sm: kept.sm, cc: kept.cc, wh: kept.wh }); }
  let err;
  for (const [action, root] of [['bookings', 'internalBooked'], ['offers', 'offerPrice']]) {
    let rows = [];
    try { const o = await dgCall('asas-read', { action }); rows = (o[action] || []).filter(x => x.id).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6); } catch (e) { err = e; continue; }
    for (const row of rows) {
      let d; try { const r = await dgCall('asas-read', { action: 'get', path: `/${root}/${row.id}/orignal-data-with-details-and-specific-show-data`, sample: 10 }); d = r && r.body && r.body.data; } catch (e) { err = e; continue; }
      if (!d) continue; const its = dgItemsOf(d), sm = dgVal(d, 'salesmanId'), wh = its[0] && its[0].warehouseId;
      if (!sm || !wh) continue;
      APV.defAt = Date.now(); APV.def = { sm, cc: dgVal(d, 'costCenterId'), wh }; if (action === 'bookings') acx.put('apvdef', { t: Date.now(), ...APV.def }); return APV.def; /* مستودع العرض قد لا يقبله الحجز فلا يُحفظ */
    }
  }
  throw err || new Error('لم أجد في أساس حجزًا أو عرضًا سابقًا يحمل الموظف والمستودع.');
}
function apvCl() {
  const S = APV.S; if (!S) return '';
  if (S.picked && S.cust) return '';
  if (S.cands.length) return `<div class="rt-sugs" role="radiogroup" aria-label="العميل">${S.cands.map(c => `<button type="button" class="rt-sug${S.cust && S.cust.id === c.id ? ' on' : ''}" role="radio" aria-checked="${!!(S.cust && S.cust.id === c.id)}" data-apvc="${c.id}">${esc(c.name)}${c.no ? ' · ' + esc(c.no) : ''}</button>`).join('')}</div>`;
  if (S.loading) return '<p class="mut" style="margin:0">جارٍ البحث في أساس…</p>';
  return String(S.q || '').trim() ? `<p class="note" style="color:var(--bad);margin:0">لا يوجد عميل في أساس بهذا الاسم. سجّل العميل في أساس أولًا، فلا يُنشأ عميل جديد من هنا.</p>` : '<p class="note" style="margin:0">ابحث بالاسم أو الرقم لاختيار العميل من عملاء أساس.</p>';
}
function apvSync() {
  const S = APV.S, d = document.getElementById('apv-d'); if (!S || !d) return;
  const l = d.querySelector('#apv-cl'); if (l) l.innerHTML = apvCl();
  const pk = d.querySelector('#apv-pk'); if (pk) { pk.hidden = !S.cust; pk.innerHTML = 'العميل المختار: <b>' + (S.cust ? esc(S.cust.name) : '') + '</b>'; }
  const b = d.querySelector('[data-apvok]'); if (b) b.disabled = !(S.cust && S.rows.length) || S.busy;
}
/* تكلفة صنف أساس من المخزون المحمّل (للمالك فقط)؛ null إن لم تُعرف */
function apvCost(x) {
  const l = stkOf(x.r.itemNo).filter(i => i.cost != null && +i.cost > 0); if (!l.length) return null;
  return +(l.find(i => apvKey(i.part_no) === apvKey(x.r.itemNo)) || l[0]).cost;
}
/* هل سعر البيع في العرض يساوي التكلفة أو أقل منها؟ */
const apvLow = x => { const c = apvCost(x); return c != null && +x.i.price <= c; };
/* أي عرض أو حجز لعميل يُنشأ بضريبة تُضاف فوق السعر (نوعها في أساس 2)، كما في ورقة العرض؛ والحجز يشترطها */
const APV_TAX = 2;
const apvTaxOf = (q, price) => qR2(qR2(q * (+price || 0)) * QVAT);
function apvSums(rows) {
  const sub = qR2(rows.reduce((s, x) => s + qR2(x.q * (+x.i.price || 0)), 0)), vat = qR2(rows.reduce((s, x) => s + apvTaxOf(x.q, x.i.price), 0));
  return [['المجموع قبل الضريبة', sub], ['ضريبة القيمة المضافة 15%', vat], ['الإجمالي', qR2(sub + vat)]].map(([t, v], k) => `<div style="display:flex;justify-content:space-between;gap:12px${k === 2 ? ';font-weight:700' : ''}"><span>${t}</span><span>${stkNf(v)}</span></div>`).join('');
}
/* المتاح لكل صنف كما في أساس لحظة فتح النافذة (الفعلي ناقص المحجوز). تنبيه لا يمنع الاعتماد. الصنف المكرر في أكثر من سطر يُقارن بمجموع كمياته */
async function apvStock(S) {
  const ids = [...new Set(S.rows.map(x => x.r.itemId))], part = []; for (let k = 0; k < ids.length; k += 60) part.push(ids.slice(k, k + 60)); if (!part.length) return;
  try { const R = await Promise.all(part.map(itemIds => dgCall('asas-read', { action: 'stockItems', itemIds }))); S.av = new Map(R.flatMap(o => o.items || []).filter(x => x.qty != null).map(x => [apvKey(x.itemNo), (+x.qty || 0) - (+x.booked || 0)])); }
  catch (e) { S.avErr = true; }
  if (APV.S === S) apvAvSync();
}
function apvAv(x) {
  const S = APV.S, k = apvKey(x.r.itemNo), a = S.av && S.av.get(k); if (a === undefined) return '';
  return S.rows.reduce((t, y) => t + (apvKey(y.r.itemNo) === k ? y.q : 0), 0) > a ? `<span class="asb eq">المتوفر <bdi dir="ltr">${stkNf(a)}</bdi></span>` : '';
}
const apvAvNote = S => S.av || !S.rows.length ? '' : S.avErr ? 'تعذّرت قراءة المتوفر من أساس' : 'جارٍ قراءة المتوفر من أساس…';
function apvAvSync() {
  const d = document.getElementById('apv-d'), S = APV.S; if (!d || !S) return;
  d.querySelectorAll('[data-apvav]').forEach(e => { e.innerHTML = apvAv(S.rows[+e.dataset.apvav]); }); const n = d.querySelector('#apv-avn'); if (n) { n.textContent = apvAvNote(S); n.hidden = !n.textContent; }
}
function apvDraw() {
  const d = document.getElementById('apv-d'), S = APV.S; if (!d || !S) return;
  const bk = S.bk, ok = S.cust && S.rows.length;
  d.querySelector('.h').innerHTML = `<b>${bk ? 'اعتماد حجز بضاعة في أساس' : 'اعتماد عرض سعر في أساس'}</b>`;
  d.querySelector('.b').innerHTML = S.done ? `<p style="margin:0 0 6px"><span class="asb eq">تم</span> أُنشئ ${S.done.bookNo ? 'حجز البضاعة' : 'عرض السعر'} رقم <b>${esc(S.done.bookNo || S.done.offerNo)}</b> في أساس.</p><p class="note" style="margin:6px 0 0">${S.done.bookNo ? 'الكمية المحجوزة نقصت من «المتوفرة» ولم تنقص من «الفعلية».' : 'عرض السعر لا يخصم من المخزون.'}</p><div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px"><button class="btn primary" type="button" data-apvno>إغلاق</button>${S.done.bookNo ? '<button class="btn" type="button" data-apvgo="asas-book">فتح حجز البضاعة</button>' : '<button class="btn" type="button" data-apvgo="asas-offer">فتح عروض الأسعار</button>'}</div>`
    : `<p class="note" style="margin-top:0;color:var(--ink)">${bk ? 'سيُنشأ في أساس حجز بضاعة مباشرة، بلا عرض سعر.' : 'سيُنشأ عرض سعر في أساس. لا يخصم من المخزون.'} لا يُنفَّذ شيء إلا بضغط «اعتمد».</p>
    <h3 style="margin:10px 0 6px;font-size:15px">العميل في أساس</h3><label class="cu-f" style="margin:0 0 8px"><span>اكتب اسم العميل أو رقمه</span><input id="apv-s" data-apvs type="search" value="${esc(S.q || '')}" autocomplete="off" maxlength="80"></label><div id="apv-cl">${apvCl()}</div><p class="note" id="apv-pk" style="margin:8px 0 0" ${S.cust ? '' : 'hidden'}>العميل المختار: <b>${S.cust ? esc(S.cust.name) : ''}</b></p>
    <h3 style="margin:14px 0 6px;font-size:15px">نوع البيع</h3><div class="rt-sugs" role="radiogroup" aria-label="نوع البيع"><button type="button" class="rt-sug${S.cash ? ' on' : ''}" role="radio" aria-checked="${!!S.cash}" data-apvcash="1">نقدي</button><button type="button" class="rt-sug${S.cash ? '' : ' on'}" role="radio" aria-checked="${!S.cash}" data-apvcash="0">آجل</button></div>
    <label class="cu-f" style="margin:12px 0 0"><span>ملاحظات (اختياري)</span><textarea data-apvn rows="2" maxlength="300">${esc(S.note || '')}</textarea></label>
    <h3 style="margin:14px 0 6px;font-size:15px">الأصناف</h3>
    <div class="tw"><table class="cu-t"><thead><tr><th>رقم الصنف</th><th>السعر</th><th>الكمية</th></tr></thead><tbody>${S.rows.map((x, k) => `<tr><td dir="ltr" style="text-align:start">${esc(x.i.no)}<div class="mut" dir="auto" style="font-size:12px;text-align:left">${esc(x.i.desc || '')}</div>${apvKey(x.i.no) === apvKey(x.r.itemNo) ? '' : `<div class="mut" dir="rtl" style="font-size:12px;text-align:left">رقمه في أساس: <bdi dir="ltr">${esc(x.r.itemNo)}</bdi></div>`}${x.r.unitName ? `<div class="mut" dir="rtl" style="font-size:12px;text-align:left">الوحدة: ${esc(x.r.unitName)}</div>` : ''}</td><td>${stkNf(x.i.price)}${apvLow(x) ? '<div><span class="asb bad">' + (+x.i.price < apvCost(x) ? 'السعر أقل من التكلفة' : 'السعر يساوي التكلفة') + '</span></div>' : ''}</td><td><div><input type="number" min="1" max="99999" step="1" value="${x.q}" data-apvq="${k}" class="sm" aria-label="الكمية"><div data-apvav="${k}" role="status">${apvAv(x)}</div></div></td></tr>`).join('')}</tbody></table></div><p class="note" id="apv-avn" style="margin:8px 0 0" ${apvAvNote(S) ? '' : 'hidden'}>${apvAvNote(S)}</p>
    ${S.miss.length ? `<p class="note" style="margin:8px 0 0">لن تُرسل ${S.miss.length} صنفًا:${S.miss.some(i => !i.why) ? ' غير موجودة في أساس: ' + S.miss.filter(i => !i.why).map(i => esc(i.no)).join('، ') : ''}</p>` + S.miss.filter(i => i.why).map(i => `<p class="note" style="margin:4px 0 0">${esc(i.no)} (${esc(i.why)})</p>`).join('') : ''}
    <div id="apv-t" style="margin:10px 0 0">${apvSums(S.rows)}</div>
    ${S.err ? `<div class="note" role="alert" style="color:var(--bad);margin:10px 0 0">${S.err}</div>` : ''}
    <div style="margin-top:14px;display:flex;gap:8px"><button class="btn primary" type="button" data-apvok ${ok && !S.busy ? '' : 'disabled'}>${S.busy ? 'جارٍ الإرسال…' : 'اعتمد'}</button><button class="btn" type="button" data-apvno ${S.busy ? 'disabled' : ''}>رجوع</button></div>`;
}
async function apvOpen(bk, keep) { /* keep: إعادة تحميل بعد رفض أساس لبيانات محفوظة */
  if (!asasExec() || APV.busy || APV.chk) return;
  if (!keep) { APV.chk = true; try { if (!await apvGuard(bk)) return; } finally { APV.chk = false; } }
  { const was = JSON.parse(JSON.stringify(Q.items)), n = qMergeDup(); if (n) { const now = Q.items; Q.items = was; qSnap(); Q.items = now; qSave(); render(); toast('جُمعت كميات الأصناف المكررة (' + n + ')'); } } /* قبل الإرسال إلى أساس */
  const sel = Q.items.filter(i => i.on && String(i.no || '').trim());
  if (!sel.length) { toast('حدّد أصنافًا في العرض أولًا'); return; }
  if (!String(Q.cust || '').trim() && !Q.custId) { toast('اختر العميل من عملاء أساس أولًا'); const ci = document.getElementById('qc-s'); if (ci) { ci.scrollIntoView({ block: 'center' }); ci.focus(); } return; }
  if (sel.length > 100) { toast('المحدّد ' + sel.length + ' صنفًا. حدّد الأصناف المطلوبة فقط (الحد الأقصى 100) ثم اعتمد'); return; }
  const nop = sel.filter(i => !(+i.price > 0)); if (nop.length) { toast('أصناف بلا سعر: ' + nop.slice(0, 3).map(i => i.no).join('، ') + (nop.length > 3 ? '…' : '')); return; }
  let d = document.getElementById('apv-d'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'apv-d'; d.style.width = 'min(560px,calc(100% - 24px))'; d.innerHTML = '<div class="h"></div><div class="b" style="padding:14px 18px"><p class="sub">جارٍ التجهيز من أساس…</p></div>';
  d.addEventListener('cancel', e => { if (APV.busy) e.preventDefault(); else { APV.S = null; } });
  d.addEventListener('close', apvBack); d.addEventListener('click', apvClick); d.addEventListener('input', e => { const nt = e.target.closest('[data-apvn]'); if (nt && APV.S) { APV.S.note = nt.value; return; } const sq = e.target.closest('[data-apvs]'); if (sq && APV.S) { const S = APV.S; S.q = sq.value; S.picked = false; S.cust = null; clearTimeout(S.tm); if (!S.q.trim()) { S.cands = []; S.cust = null; S.loading = false; apvSync(); return; } S.loading = true; apvSync(); S.tm = setTimeout(() => apvFind(S.q), 350); return; } const q = e.target.closest('[data-apvq]'); if (!q || !APV.S) return; const x = APV.S.rows[+q.dataset.apvq]; if (x) { x.q = Math.max(1, Math.min(99999, Math.floor(+q.value) || 1)); x.i.qty = x.q; APV.qch = true; const t = d.querySelector('#apv-t'); if (t) t.innerHTML = apvSums(APV.S.rows); apvAvSync(); } });
  document.body.appendChild(d); d.showModal(); d.querySelector('.h').innerHTML = `<b>${bk ? 'اعتماد حجز بضاعة في أساس' : 'اعتماد عرض سعر في أساس'}</b>`;
  const S = APV.S = { bk, cash: !!Q.cash, note: '', q: '', loading: false, rows: [], miss: [], cands: [], cust: null, err: '', busy: false, done: null, def: null };
  try {
    /* نحمّل مخزون البرنامج أولًا لنعرف أرقام أساس المحتملة لكل صنف، ثم نطلب من أساس معرّفات هذه الأرقام وحدها */
    if (!STK.loaded && typeof stkLoad === 'function') { try { await stkLoad(); } catch (e) { } }
    const cand = new Map(); sel.forEach(i => { const l = [String(i.no), ...(STK.loaded ? stkOf(i.no) : []).map(it => String(it.part_no))]; cand.set(i, [...new Set(l)]); });
    const want = [...new Set([...cand.values()].flat())].slice(0, 200);
    let [def, rfr] = await Promise.all([apvDefaults(), apvRefs()]);
    /* صنف لا أثر له في المحفوظ، أو رقم في المخزون غائب عنه: قد يكون أُضيف في أساس بعده. إن تعذّرت القراءة يبقى المحفوظ */
    if (Date.now() - rfr.at > 6e5) { const has = new Set((rfr.rows || []).map(r => apvKey(r.itemNo))), there = n => has.has(apvKey(n)); if (sel.some(i => { const [own, ...stock] = cand.get(i); return stock.some(n => !there(n)) || !(there(own) || stock.some(there)); })) { try { rfr = await apvRefs(true); } catch (e) { } } }
    const rf = rfr.rows || []; S.keys = (rfr.sampleKeys || []).join(', '); APV.refs = rf; APV.refsBr = rfr.branchId; APV.refsAt = rfr.at;
    S.cached = !keep; S.def = { ...def, br: def.br || APV.refsBr }; S.q = String(Q.cust || ''); if (Q.custId) { S.cust = { id: Q.custId, name: Q.cust, no: Q.custNo }; S.picked = true; } if (!S.def.br) throw new Error('لم يُعرف الفرع من أساس.');
    Q.items.filter(i => i.on && !String(i.no || '').trim() && String(i.desc || '').trim()).forEach(i => S.miss.push({ no: i.desc, why: 'بلا رقم صنف' }));
    const by = new Map(); rf.forEach(r => { const k = apvKey(r.itemNo); if (k && !by.has(k)) by.set(k, r); });
    const pick = [];
    sel.forEach(i => {
      let m = [...new Map(cand.get(i).map(n => [apvKey(n), by.get(apvKey(n))]).filter(x => x[1])).values()];
      /* رقم الصنف في العرض قد يحمل بادئة أو لاحقة: نبحث عن أطول رقم أساس يقع داخله (6 خانات فأكثر) ولا نقبل إلا إن كان وحيدًا */
      if (!m.length) { const q = apvKey(i.no); let best = [], len = 0; by.forEach((v, k) => { if (k.length >= 10 && q.includes(k) && sameQ(i, v)) { if (k.length > len) { len = k.length; best = [v]; } else if (k.length === len) best.push(v); } }); m = best; }
      /* عدة جودات للصنف: نعتمد رقمه هو (الذي يقع داخل رقم الصنف في العرض) إن كان وحيدًا، ولا نخمّن غيره */
      if (m.length > 1) { const q = apvKey(i.no), own = m.filter(x => { const k = apvKey(x.itemNo); return k.length >= 6 && q.includes(k); }), L = Math.max(0, ...own.map(x => apvKey(x.itemNo).length)), top = own.filter(x => apvKey(x.itemNo).length === L); if (top.length === 1) m = top; }
      const other = m.filter(v => !sameQ(i, v)); m = m.filter(v => sameQ(i, v));
      if (m.length === 1) pick.push({ i, r: m[0] });
      else S.miss.push({ no: i.no, why: !m.length && other.length ? 'موجود في أساس بجودة أخرى: ' + other.map(x => x.itemNo).join(' / ') + ' (اختره من وسم الصنف إن كان المقصود)' : m.length > 1 ? 'جودات متعددة في أساس: ' + m.map(x => x.itemNo).join(' / ') : (() => { const nk = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), alt = cand.get(i).filter(c => nk(c) !== nk(i.no)); const near = stkNear(i.no).map(x => x.part_no); return near.length ? 'ليس برقمه. قريب منه: ' + near.join(' / ') + ' (اختره من وسم الصنف إن كان المقصود)' : alt.length ? 'لا يوجد في أساس (جرّبنا أيضًا: ' + alt.join(' / ') + ')' : ''; })() });
    });
    /* تقرير الأصناف لا يحمل المعرّفات: نطلبها من أساس لأرقام الأصناف المطابقة فقط (قراءة فقط) */
    const need = [...new Set(pick.filter(x => x.r.itemId == null || x.r.unitId == null).map(x => String(x.r.itemNo)))];
    let idm = new Map(), info = '';
    /* المعرّفات التي جُلبت سابقًا تُستعمل من المحفوظ، ولا يُطلب من أساس إلا الجديد */
    const unit = new Map(pick.map(x => [String(x.r.itemNo), x.r.unitName || ''])), idk = no => S.def.br + '|' + apvKey(no) + '|' + unit.get(no), old = need.length ? (await apvKept('apvid', 432e5) || { m: {} }).m || {} : {}, ids = Object.fromEntries(Object.entries(old).filter(([, a]) => Date.now() - a[3] < 432e5)); /* لكل معرّف عمره الخاص */
    const ask = need.filter(no => { const a = ids[idk(no)]; if (a) idm.set(apvKey(no), { itemId: a[0], unitId: a[1], warehouseId: a[2] }); return !a; });
    if (ask.length) {
      try {
        const un = {}; pick.forEach(x => { if (x.r.unitName) un[String(x.r.itemNo)] = x.r.unitName; }); /* الدالة تقبل 8 أصناف في الطلب: تُطلب على دفعات حتى آخرها */
        const ir = { rows: [], tried: [], cands: [] };
        for (let k = 0; k < ask.length; k += 8) { const r = await dgCall('asas-read', { action: 'items', itemNos: ask.slice(k, k + 8), unitNames: un }); ir.rows.push(...(r.rows || [])); Object.assign(ir, { tried: r.tried, cands: r.cands, path: r.path, unitTried: r.unitTried, upaths: r.upaths }); }
        (ir.rows || []).forEach(x => { if (x.itemId != null && x.unitId != null && x.itemNo != null && !idm.has(apvKey(x.itemNo))) idm.set(apvKey(x.itemNo), x); });
        if (!idm.size) info = ' — لم يُرجع أساس معرّفات من: ' + ((ir.tried || []).map(t => t.path + (t.err ? ' [' + t.err + ']' : '') + (t.keys && t.keys.length ? ' {' + t.keys.join(',') + '}' : '')).join(' ; ') || (ir.cands || []).join(' ; ') || 'لا مسار'); if (!idm.size && ir.path) info = ' — صنف أساس وُجد (' + ((ir.rows || []).map(x => x.itemId).join(',')) + ') لكن الوحدة لم تُجلب. مسارات الوحدات: ' + ((ir.unitTried || []).map(t => t.path + ' [' + t.status + '] {' + (t.keys || []).join(',') + '}').join(' ; ') || (ir.upaths || []).join(' ; ') || 'لا يوجد مسار');
      } catch (e) { info = ' — ' + dgErr(e); }
      const got = ask.filter(no => idm.has(apvKey(no)));
      if (got.length) { got.forEach(no => { const x = idm.get(apvKey(no)); ids[idk(no)] = [x.itemId, x.unitId, x.warehouseId, Date.now()]; }); acx.put('apvid', { t: Date.now(), m: ids }); }
    }
    pick.forEach(x => {
      const e = x.r.itemId != null && x.r.unitId != null ? x.r : idm.get(apvKey(x.r.itemNo));
      if (e) S.rows.push({ i: x.i, r: { itemNo: x.r.itemNo, unitName: x.r.unitName || '', itemId: e.itemId, unitId: e.unitId, warehouseId: e.warehouseId ?? x.r.warehouseId ?? S.def.wh ?? null }, q: Math.max(1, Math.min(99999, Math.floor(+x.i.qty) || 1)) });
      else S.miss.push({ no: x.i.no, why: 'موجود في أساس (' + x.r.itemNo + ') لكن تعذّر جلب معرّفه' + info });
    });
    if (!S.rows.length) S.err = 'لا يوجد في أساس أي من الأصناف المحدّدة.';
  } catch (e) { S.err = dgErr(e); }
  if (keep) Object.assign(S, keep, S.err ? { err: S.err } : {});
  apvDraw(); apvStock(S); if (S.q.trim()) apvFind(S.q);
  if (keep && S.err) d.querySelector('[data-apvok]')?.scrollIntoView({ block: 'end' });
}
async function apvFind(q) {
  const S = APV.S; if (!S) return; S.loading = true; apvSync();
  try { const r = await dgCall('asas-read', { action: 'customers', q: q.trim() }); if (APV.S !== S || S.q !== q) return; S.cands = r.customers || []; if (S.cust && !S.cands.some(c => c.id === S.cust.id)) S.cust = null; if (!S.cust && S.cands.length === 1) S.cust = S.cands[0]; }
  catch (e) { if (APV.S !== S || S.q !== q) return; S.cands = []; S.err = dgErr(e); }
  S.loading = false; apvSync();
}
/* الكمية المعدّلة في نافذة الاعتماد تُعدَّل في العرض نفسه (x.i هو صنف العرض)، فتُرسم قائمته وورقته من جديد عند الإغلاق */
function apvBack() { if (!APV.qch) return; APV.qch = false; const b = $('#q-rows'); if (b && page === 'quote') { b.innerHTML = qRows(); qGrowAll(); } qSave(); qRefresh(); }
function apvClick(e) {
  const S = APV.S, d = document.getElementById('apv-d'); if (!S || !d) return;
  const c = e.target.closest('[data-apvc]'); if (c && !S.busy) { S.cust = S.cands.find(x => String(x.id) === c.dataset.apvc) || null; S.err = ''; if (S.cust) { clearTimeout(S.tm); S.q = S.cust.name; S.picked = true; S.loading = false; const si = d.querySelector('#apv-s'); if (si) si.value = S.cust.name; } apvSync(); return; }
  const cs = e.target.closest('[data-apvcash]'); if (cs && !S.busy) { S.cash = cs.dataset.apvcash === '1'; d.querySelectorAll('[data-apvcash]').forEach(b => { const on = (b.dataset.apvcash === '1') === S.cash; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); return; }
  if (e.target.closest('[data-apvno]')) { if (!S.busy) { d.close(); d.remove(); APV.S = null; } return; }
  const go = e.target.closest('[data-apvgo]'); if (go) { if (!S.busy) { const pg = go.dataset.apvgo; d.close(); d.remove(); APV.S = null; page = pg; try { location.hash = pg; } catch (x) { } render(); window.scrollTo(0, 0); } return; }
  if (e.target.closest('[data-apvok]')) apvSend();
}
async function apvSend() {
  const S = APV.S; if (!S || S.busy || APV.busy || !S.cust || !S.rows.length) return;
  const d = document.getElementById('apv-d'); d.querySelectorAll('[data-apvq]').forEach(x => { const r = S.rows[+x.dataset.apvq]; if (r) r.q = Math.max(1, Math.min(99999, Math.floor(+x.value) || 1)); });
  const def = S.def, wh = r => r.r.warehouseId != null ? r.r.warehouseId : def.wh;
  if (S.rows.some(r => wh(r) == null)) { S.err = 'لا يوجد مستودع لأحد الأصناف.'; apvDraw(); return; }
  const body = { branchId: String(def.br), customerId: +S.cust.id, salesmanId: +def.sm, ...(def.cc ? { costCenterId: +def.cc } : {}), priceType: 1, taxAppliedType: APV_TAX, isCash: !!S.cash, note: String(S.note || '').trim().slice(0, 300),
    items: S.rows.map(r => ({ itemId: r.r.itemId, unitId: r.r.unitId, warehouseId: +wh(r), quantity: r.q, price: +r.i.price, taxValue: apvTaxOf(r.q, r.i.price), itemNo: r.r.itemNo })) };
  const low = S.rows.filter(apvLow);
  if (low.length) { /* تنبيه لا يمنع: يُطلب تأكيد صريح داخل التطبيق قبل إرسال سعر لا يزيد على التكلفة */
    if (S.chk) return; S.chk = true;
    const go = await uiConfirm('سعر لا يزيد على التكلفة', low.length + ' صنف سعره يساوي التكلفة أو أقل منها (مثل ' + low[0].i.no + '). هل تعتمد في أساس رغم ذلك؟', 'اعتمد رغم ذلك', true);
    S.chk = false; if (!go) return;
  }
  S.busy = true; APV.busy = true; S.err = ''; apvDraw();
  const step = S.bk ? 'حجز البضاعة' : 'عرض السعر';
  try {
    const dup = await apvDup(S, S.bk); if (dup) throw Object.assign(new Error('dup'), { dup, bk: S.bk ? null : await obFind(dup).catch(() => null) });
    const r = await dgCall('asas-write', { action: S.bk ? 'booking-create' : 'offer-create', requestId: apvRid(), ...body });
    if (S.bk) { BK.loaded = false; oblSet(r.id, 0); S.done = { bookNo: r.no }; } else { OF.loaded = false; S.done = { offerNo: r.no }; }
    /* ما لم يُرسل يُلغى تحديده، فتطابق الورقة ما في أساس */
    const sent = new Set(S.rows.map(x => x.i)), left = qSel().filter(i => !sent.has(i)); left.forEach(i => { i.on = false; }); if (left.length) APV.qch = true; Q.apvSig = apvSigOf();
    Q.asasNo = String(S.done.offerNo || ''); Q.bookNo = String(S.done.bookNo || ''); Q.cust = S.cust.name; Q.custId = S.cust.id; Q.custNo = S.cust.no || ''; Q.cash = !!S.cash; qSave(); qRefresh();
    toast('تم الاعتماد في أساس' + (left.length ? '، وأُلغي تحديد ' + left.length + ' صنف لم يُرسل' : ''));
  } catch (e) {
    const b = e.bk;
    S.err = e.dup && S.bk ? `لهذه الأصناف حجز اليوم رقم <b>${esc(String(e.dup.no))}</b> للعميل نفسه، فلم يُنشأ حجز مكرر.` : e.dup ? `هذا العرض موجود في أساس برقم <b>${esc(String(e.dup.no))}</b>${b ? ` وله حجز رقم <b>${esc(String(b.no))}</b>` : ''}، فلم يُنشأ عرض مكرر.` : 'تعذّر إنشاء ' + step + '. ' + dgErr(e) + (e && e.data && e.status !== 403 ? `<details><summary class="mut">التفاصيل</summary><pre dir="ltr" style="text-align:left;white-space:pre-wrap">${esc(JSON.stringify(e.data, null, 2))}</pre></details>` : '');
    if (!e.dup && e.status !== 403) { await apvForget(); /* الرفض قد يكون من محفوظ قديم: تُقرأ البيانات من أساس في النافذة نفسها */
      if (S.cached) { S.busy = false; APV.busy = false; if (APV.S === S) { d.close(); d.remove(); return apvOpen(S.bk, { note: S.note, cash: S.cash, cust: S.cust, q: S.q, picked: true, err: S.err }); } } }
  }
  S.busy = false; APV.busy = false; const qs = [...d.querySelectorAll('[data-apvq]')].map(x => x.value); apvDraw(); d.querySelectorAll('[data-apvq]').forEach((x, k) => { x.value = qs[k]; });
  if (S.err) { const ok = d.querySelector('[data-apvok]'); if (ok) ok.scrollIntoView({ block: 'end' }); }
}
/* ---------- مراجعة فاتورة المبيعات من حجز: قراءة فقط، لا ترسل شيئًا إلى أساس. للمالك لأن فيها التكلفة والربح ---------- */
const ivN = v => v == null ? '<span class="mut">غير محدد</span>' : '<bdi dir="ltr">' + stkNf(v) + '</bdi>';
const ivPct = (p, net) => p == null || !(net > 0) ? '' : ' <small><bdi dir="ltr">' + Math.round(p / net * 100) + '%</bdi></small>';
function ivHtml(r, vat, row) {
  const b = r.booking, t = r.totals, low = r.lines.filter(l => l.profit != null && l.profit < 0).length;
  const warn = [b.status === 2 && row.status !== 2 && 'الحجز صدر بفاتورة', row.status && row.status !== 1 && 'حالة الحجز: ' + bkNm(row.status), row.total != null && Math.abs(row.total - t.total) > 0.05 && 'الإجمالي يختلف عن إجمالي الحجز ' + stkNf(row.total), vat === '' && 'العميل بلا رقم ضريبي', low && low + ' صنف أقل من التكلفة', t.missing && t.missing + ' صنف تكلفته غير محددة'].filter(Boolean);
  return `<div class="iv-h"><b>${esc(b.customerName || '')}</b><span>${b.isCash ? 'نقدي' : 'آجل'}${vat ? ' · الرقم الضريبي ' + esc(vat) : ''}</span></div>
  ${warn.map(w => `<p class="iv-w">${esc(w)}</p>`).join('')}
  <table class="iv-t"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>التكلفة</th><th>الربح</th></tr></thead><tbody>${r.lines.map(l => `<tr${l.profit != null && l.profit < 0 ? ' class="low"' : ''}><td class="it"><bdi dir="ltr">${esc(l.itemNo)}</bdi>${l.name && l.name !== l.itemNo ? `<small>${esc(l.name)}</small>` : ''}</td><td data-l="الكمية">${l.qty}</td><td data-l="السعر">${stkNf(l.price)}</td><td data-l="التكلفة">${ivN(l.cost)}</td><td data-l="الربح">${ivN(l.profit)}${ivPct(l.profit, l.net)}</td></tr>`).join('')}</tbody></table>
  <dl class="iv-s"><dt>قبل الضريبة</dt><dd>${stkNf(t.sub)}</dd><dt>الضريبة</dt><dd>${stkNf(t.tax)}</dd><dt>الإجمالي</dt><dd><b>${stkNf(t.total)}</b></dd><dt>ربح الفاتورة</dt><dd><b>${ivN(t.profit)}</b>${ivPct(t.profit, t.sub)}</dd></dl>`;
}
async function ivOpen(id) {
  let d = document.getElementById('iv-d'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'iv-d';
  d.innerHTML = '<div class="h"><b>مراجعة الفاتورة</b><button class="btn sm" type="button" data-iv="x">إغلاق</button></div><div class="b"><p class="sub">جارٍ القراءة من أساس…</p></div>';
  d.addEventListener('click', e => { if (e.target.closest('[data-iv=x]')) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.appendChild(d); d.showModal();
  const box = d.querySelector('.b');
  try {
    const r = await cloud.http('/functions/v1/asas-write', { method: 'POST', body: JSON.stringify({ action: 'invoice-preview', bookingId: +id }) });
    /* الرقم الضريبي من بطاقة العميل: null = تعذّرت قراءته فلا يُقال إنه ناقص */
    let vat = null; try { const c = await dgCall('asas-read', { action: 'customer', id: r.booking.customerId }), f = c.fields || {}, k = Object.keys(f).find(x => /(^|\.)tin$/i.test(x)); if (Object.keys(f).length) vat = String((k && f[k]) || '').trim(); } catch (e) { }
    const row = BK.rows.find(x => String(x.id) === String(id)) || {};
    if (d.isConnected) box.innerHTML = ivHtml(r, vat, row);
  } catch (e) { if (d.isConnected) box.innerHTML = `<p class="note">تعذّرت المراجعة: ${esc((e && e.data && e.data.error) || (e && e.message) || '')}</p>`; }
}
