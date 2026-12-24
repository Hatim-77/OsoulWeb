'use strict';
/* ===== المشتريات: قراءة فقط من أساس عبر الدالة asas-purchases (فواتير المشتريات وأصنافها). لا تكتب شيئًا في أساس ولا تحفظ شيئًا على الجهاز.
   لمسة القسم: ملخص الموردين، وتغيّر سعر الشراء لكل صنف بين آخر شراءين (لنعرف ما ارتفعت تكلفته). فواتير موردي البضاعة المصوّرة تبقى في «المدخلات» ===== */
const PU = { busy: false, done: false, err: '', inv: [], items: [], byDoc: {}, asOf: '', from: '', trunc: false, upd: 0, tab: 'inv', q: '' };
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
    PU.done = true; PU.upd = Date.now();
  } catch (e) { PU.err = e && e.status === 403 ? 'ليست لديك صلاحية «المشتريات».' : 'تعذرت قراءة المشتريات من أساس: ' + ((e && e.message) || ''); }
  PU.busy = false; puRedraw();
}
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
const puNorm = s => String(s || '').toLowerCase().replace(/[\s\-_\/]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function puFiltered() {
  const q = puNorm(PU.q); if (!q) return PU.inv;
  const hit = new Set(PU.items.filter(x => puNorm(x.part).includes(q)).map(x => x.doc));
  return PU.inv.filter(v => puNorm(v.sup).includes(q) || puNorm(v.no).includes(q) || puNorm(v.tin).includes(q) || hit.has(v.id));
}

function puStat(t, v) { return `<div style="flex:1 1 150px;min-width:140px;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px 16px"><div class="mut" style="font-size:13px">${esc(t)}</div><div style="font-size:22px;font-weight:600;margin-top:4px">${v}</div></div>`; }
function puTop() {
  const b = PU.inv.reduce((s, v) => s + v.before, 0), t = PU.inv.reduce((s, v) => s + v.tax, 0), sn = new Set(PU.inv.map(v => v.sup)).size;
  return `<p class="sub">قراءة فقط من أساس (حساب التجربة)، من ${esc(PU.from)} حتى ${esc(PU.asOf)}. آخر تحديث: ${asTm(PU.upd)}${PU.busy ? ' · جارٍ التحديث…' : ''}</p>
  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px">${puStat('عدد الفواتير', stkNf(PU.inv.length))}${puStat('المشتريات قبل الضريبة', stkNf(b))}${puStat('الضريبة', stkNf(t))}${puStat('عدد الموردين', stkNf(sn))}</div>
  ${PU.trunc ? '<p class="note">القراءة لم تكتمل، فبعض الفواتير أو الأصناف قد تكون ناقصة.</p>' : ''}`;
}
function puTabs() {
  const T = [['inv', 'الفواتير'], ['sup', 'الموردون'], ['pr', 'تغيّر الأسعار']];
  return '<div class="row" style="gap:8px;margin-bottom:12px">' + T.map(([k, t]) => `<button type="button" class="chip" data-pu="tab" data-k="${k}" style="cursor:pointer;font-family:inherit;padding:4px 14px${PU.tab === k ? ';border-color:var(--accent-fill);font-weight:700' : ''}"${PU.tab === k ? ' aria-pressed="true"' : ''}>${t}</button>`).join('') + '</div>';
}
function puInvRows() {
  const L = puFiltered(), cut = L.slice(0, PU_MAX);
  if (!L.length) return '<p class="note">لا توجد فواتير مطابقة.</p>';
  return `<p class="mut" style="margin:0 0 8px">${stkNf(L.length)} فاتورة${L.length > PU_MAX ? ' (تُعرض أحدث ' + PU_MAX + '، ضيّق البحث لرؤية الباقي)' : ''}</p><div class="tw"><table class="cu-t"><thead><tr><th>التاريخ</th><th>رقم الفاتورة</th><th>المورد</th><th>النوع</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th><th></th></tr></thead><tbody>` +
    cut.map(v => `<tr><td data-l="التاريخ"><bdi dir="ltr">${esc(v.date)}</bdi></td><td data-l="رقم الفاتورة">${esc(v.no)}</td><td data-l="المورد">${esc(v.sup) || '<span class="mut">—</span>'}</td><td data-l="النوع"><span class="asb ${v.cash ? 'ok' : 'eq'}">${v.cash ? 'نقدي' : 'آجل'}</span>${v.type && !/^(1|purchase)/i.test(v.type) ? ' <span class="mut">' + esc(v.type) + '</span>' : ''}</td><td data-l="قبل الضريبة">${stkNf(v.before)}</td><td data-l="الضريبة">${stkNf(v.tax)}</td><td data-l="الإجمالي"><b>${stkNf(v.total)}</b></td><td><button type="button" class="btn sm" data-pu="det" data-id="${esc(v.id)}">التفاصيل</button></td></tr>`).join('') + '</tbody></table></div>';
}
function puSupRows() {
  const L = puSuppliers(); if (!L.length) return '<p class="note">لا توجد فواتير.</p>';
  return `<div class="tw"><table class="cu-t"><thead><tr><th>المورد</th><th>الفواتير</th><th>المشتريات قبل الضريبة</th><th>النسبة</th><th>آخر فاتورة</th><th></th></tr></thead><tbody>` +
    L.map(s => `<tr><td>${esc(s.name)}</td><td data-l="الفواتير">${stkNf(s.n)}</td><td data-l="قبل الضريبة"><b>${stkNf(s.before)}</b></td><td data-l="النسبة">${s.share.toFixed(1)}%</td><td data-l="آخر فاتورة"><bdi dir="ltr">${esc(s.last)}</bdi></td><td><button type="button" class="btn sm" data-pu="sup" data-n="${esc(s.name)}">فواتيره</button></td></tr>`).join('') + '</tbody></table></div>';
}
function puPriceRows() {
  const L = puPrices(); if (!L.length) return '<p class="note">لا يوجد صنف اشتُري مرتين بسعرين مختلفين بعد.</p>';
  return `<p class="mut" style="margin:0 0 8px">أصناف تغيّر سعر شرائها بين آخر شراءين، الأكبر تغيّرًا أولًا. الارتفاع يعني ارتفاع تكلفتك.</p><div class="tw"><table class="cu-t"><thead><tr><th>رقم القطعة</th><th>الصنف</th><th>السعر السابق</th><th>آخر سعر</th><th>التغيّر</th><th>المورد الأخير</th></tr></thead><tbody>` +
    L.slice(0, 100).map(p => `<tr><td><bdi dir="ltr">${esc(p.part)}</bdi></td><td data-l="الصنف">${esc(p.name)}</td><td data-l="السعر السابق">${stkNf(p.prev)} <span class="mut"><bdi dir="ltr">${esc(p.prevDate)}</bdi></span></td><td data-l="آخر سعر"><b>${stkNf(p.last)}</b> <span class="mut"><bdi dir="ltr">${esc(p.lastDate)}</bdi></span></td><td data-l="التغيّر"><span class="asb ${p.pct > 0 ? 'bad' : 'ok'}">${p.pct > 0 ? '▲' : '▼'} ${Math.abs(p.pct).toFixed(1)}%</span></td><td data-l="المورد الأخير">${esc(p.sup) || '<span class="mut">—</span>'}</td></tr>`).join('') + '</tbody></table></div>';
}
function puBody() { return PU.tab === 'sup' ? puSupRows() : PU.tab === 'pr' ? puPriceRows() : `<div class="tool"><div class="grow"><input id="pu-q" type="search" placeholder="ابحث باسم المورد أو رقم الفاتورة أو رقم القطعة" autocomplete="off" value="${esc(PU.q)}" aria-label="بحث في فواتير المشتريات"></div></div><div id="pu-list">${puInvRows()}</div>`; }

function viewPurch() {
  const head = '<h2>المشتريات <span class="asb eq">تجريبي</span></h2>';
  if (!asasPg('purch')) return head + '<p class="note">ليست لديك صلاحية «المشتريات».</p>';
  if (PU.err) return head + `<p class="note">${esc(PU.err)}</p><button class="btn" data-pu="reload">إعادة المحاولة</button>`;
  if (!PU.done) { puLoad(); return head + SKL(3); }
  if (!PU.busy && Date.now() - PU.upd > 120000) setTimeout(() => { if (puPg()) puLoad(true); }, 0);
  return head + puTop() + puTabs() + puBody();
}

function puDlg(html) {
  let d = document.getElementById('pu-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'pu-d'; d.style.width = 'min(820px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-pux]')) d.close(); }); }
  d.innerHTML = html; if (!d.open) d.showModal();
}
function puDetail(id) {
  const v = PU.inv.find(x => String(x.id) === String(id)); if (!v) return;
  const L = PU.byDoc[v.id] || [];
  const body = L.length ? `<div class="tw"><table class="cu-t"><thead><tr><th>#</th><th>رقم القطعة</th><th>الصنف</th><th>الكمية</th><th>سعر الشراء</th><th>الإجمالي</th></tr></thead><tbody>` +
    L.map((x, i) => `<tr><td>${i + 1}</td><td><bdi dir="ltr">${esc(x.part)}</bdi></td><td>${esc(x.name)}</td><td>${stkNf(x.qty)}</td><td>${stkNf(x.price)}</td><td>${stkNf(x.total)}</td></tr>`).join('') + '</tbody></table></div>' : '<p class="note">لا توجد أصناف مقروءة لهذه الفاتورة.</p>';
  puDlg(`<div class="h"><b>فاتورة مشتريات رقم ${esc(v.no)}</b><button type="button" class="btn sm" data-pux="1">إغلاق</button></div><div class="b" style="max-height:66vh;overflow:auto;padding:12px 18px"><p class="mut" style="margin:0 0 10px">${esc(v.sup) || 'بلا مورد'} · ${esc(v.date)} · ${v.cash ? 'نقدي' : 'آجل'}${v.tin ? ' · الرقم الضريبي <bdi dir="ltr">' + esc(v.tin) + '</bdi>' : ''}<br>قبل الضريبة ${stkNf(v.before)} · الضريبة ${stkNf(v.tax)} · الإجمالي <b>${stkNf(v.total)}</b></p>${body}</div>`);
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-pu]'); if (!t || !puPg()) return;
  const a = t.dataset.pu;
  if (a === 'tab') { PU.tab = t.dataset.k; puRedraw(); }
  else if (a === 'det') puDetail(t.dataset.id);
  else if (a === 'sup') { PU.q = t.dataset.n || ''; PU.tab = 'inv'; puRedraw(); }
  else if (a === 'reload') { PU.err = ''; puLoad(); }
});
document.addEventListener('input', e => { const i = e.target; if (i && i.id === 'pu-q' && puPg()) { PU.q = i.value; const l = document.getElementById('pu-list'); if (l) l.innerHTML = puInvRows(); } });
