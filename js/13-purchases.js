'use strict';
/* ===== المشتريات: فواتير موردي البضاعة (تصوير وقراءة بـ«بصير») ومشتريات أساس (قراءة فقط).
   هذه نسخة أولى: الصفحة والصلاحية، وأداة فحص مؤقتة تكشف مسارات المشتريات في أساس لنعرف شكل البيانات قبل التصميم. لا تكتب شيئًا في أساس ===== */
const PU = { busy: false, hits: null, err: '', q: '' };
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
  return head + `<p class="note">قسم فواتير الموردين (قطع الغيار): تصوير الفاتورة وقراءتها، ومقارنتها بمشتريات أساس. قيد الإنشاء.</p>
  <div class="card"><h3>فحص مسارات المشتريات في أساس (مؤقت)</h3><p class="note">قراءة فقط. يعرض المسارات المتاحة لنعرف أين تُقرأ فواتير الشراء.</p>
  <div class="row">${btn('purchase', 'مسارات المشتريات')}${btn('supplier', 'مسارات الموردين')}${btn('invoice', 'مسارات الفواتير')}</div>${list}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pu="find"]'); if (b) puFind(b.dataset.q); });
