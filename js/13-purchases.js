'use strict';
/* ===== المشتريات: فواتير موردي البضاعة (تصوير وقراءة بـ«بصير») ومشتريات أساس (قراءة فقط).
   هذه نسخة أولى: الصفحة والصلاحية، وأداة فحص مؤقتة تكشف مسارات المشتريات في أساس لنعرف شكل البيانات قبل التصميم. لا تكتب شيئًا في أساس ===== */
const PU = { busy: false, hits: null, err: '', q: '', smp: null, smpT: '' };
/* عينة من تقرير مشتريات في أساس (قراءة فقط): نرى شكل الصفوف قبل تصميم القسم. المسارات تحت /purchase/reports/ المسموحة أصلًا في asas-read */
async function puSample(path, title) {
  if (PU.busy) return; PU.busy = true; PU.err = ''; PU.smp = null; PU.smpT = title; puRedraw();
  try {
    const pg = await dgCall('asas-read', { action: 'ping' }), br = (pg && pg.info && pg.info.branches) || [], branchId = br[0] && br[0].id;
    if (!branchId) throw new Error('لم يُعثر على الفرع');
    const t = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), q = { branchId: String(branchId), fromDateTime: t.slice(0, 4) + '-01-01T00:00:00', toDateTime: t + 'T23:59:59', pageNumber: '1' };
    PU.smp = await dgCall('asas-read', { action: 'get', path, query: q, sample: 2 });
  } catch (e) { PU.err = 'تعذرت القراءة: ' + ((e && e.message) || ''); }
  PU.busy = false; puRedraw();
}
async function puFind(q) {
  if (PU.busy) return; PU.busy = true; PU.err = ''; PU.q = q; puRedraw();
  try { const r = await dgCall('asas-read', { action: 'find', q, any: true, methods: false }); PU.hits = (r && r.hits) || []; }
  catch (e) { PU.err = 'تعذر الفحص: ' + ((e && e.message) || ''); PU.hits = null; }
  PU.busy = false; puRedraw();
}
function puRedraw() { const h = $('#hist'); if (h && page === 'purch') h.innerHTML = viewPurch(); }
function viewPurch() {
  const head = '<h2>المشتريات</h2>';
  if (!asasPg('purch')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  const btn = (q, t) => `<button type="button" class="ib" data-pu="find" data-q="${esc(q)}"${PU.busy ? ' disabled' : ''}>${esc(t)}</button>`;
  const list = PU.err ? `<p class="note">${esc(PU.err)}</p>` : PU.busy ? SKL(3) : PU.hits === null ? '' : !PU.hits.length ? '<p class="note">لا توجد مسارات مطابقة.</p>'
    : '<ul class="pu-l">' + PU.hits.map(h => `<li><bdi dir="ltr">${esc(h.path)}</bdi>${h.summary ? ' — ' + esc(h.summary) : ''}${h.params && h.params.length ? ' <span class="note">(' + esc(h.params.join('، ')) + ')</span>' : ''}</li>`).join('') + '</ul>';
  const sm = (path, t) => `<button type="button" class="ib" data-pu="smp" data-path="${esc(path)}" data-t="${esc(t)}"${PU.busy ? ' disabled' : ''}>${esc(t)}</button>`;
  const smp = PU.smp ? `<h4>${esc(PU.smpT)}</h4><pre dir="ltr" style="white-space:pre-wrap;word-break:break-all;font-size:12px;max-height:60vh;overflow:auto">${esc(JSON.stringify(PU.smp, null, 1).slice(0, 7000))}</pre>` : '';
  return head + `<p class="note">قسم قراءة مشتريات أساس (قراءة فقط). قيد الإنشاء.</p>
  <div class="card"><h3>عينة من تقارير المشتريات في أساس (مؤقت)</h3><p class="note">لنعرف شكل البيانات قبل تصميم القسم. قراءة فقط.</p>
  <div class="row">${sm('/purchase/reports/purchase-report/purchase-invoices/data-for-view', 'عينة: فواتير المشتريات')}${sm('/purchase/reports/purchase-report/purchase-invoices-items/data-for-view', 'عينة: أصناف الفواتير')}${sm('/purchase/reports/item-purchase-prices-report/data-for-view', 'عينة: أسعار شراء الأصناف')}${sm('/accounting/reports/suppliers-balances-report/data-for-view', 'عينة: أرصدة الموردين')}${sm('/accounting/reports/supplier-aged-payables-report/data-for-view', 'عينة: أعمار ذمم الموردين')}${sm('/purchase/reports/supplier-items-movement-report/data-for-view', 'عينة: حركة أصناف المورد')}</div>${smp}</div>
  <div class="card"><h3>فحص مسارات المشتريات في أساس (مؤقت)</h3><p class="note">قراءة فقط. يعرض المسارات المتاحة لنعرف أين تُقرأ فواتير الشراء.</p>
  <div class="row">${btn('purchase', 'مسارات المشتريات')}${btn('supplier', 'مسارات الموردين')}${btn('invoice', 'مسارات الفواتير')}</div>${list}</div>`;
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-pu]'); if (!t) return; if (t.dataset.pu === 'find') puFind(t.dataset.q); else if (t.dataset.pu === 'smp') puSample(t.dataset.path, t.dataset.t); });
