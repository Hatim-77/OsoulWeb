'use strict';
/* ---------- ذمم العملاء من أساس (تجريبي): قراءة فقط عبر الدالة asas-read، لحساب المالك فقط ---------- */
const RC = { autoErr: '', trunc: false, rows: [], loaded: false, loading: false, err: '', q: '', f: 'due', upd: null, asOf: '', age: { busy: false, done: false, map: {}, err: '', n: 0, tot: 0 }, rec: { busy: false, done: false, rows: [], err: '', keys: '' }, take: { thr: 30, beh: { busy: false, done: false, map: {}, err: '', n: 0, tot: 0, skip: 0 }, pay: { busy: false, done: false, map: {}, err: '', n: 0, tot: 0 } } };
/* أعمار الديون: تُقرأ من تقرير «أعمار ذمم العملاء» في أساس نفسه (قراءة فقط) بشرائح 30 يومًا */
const RC_B = ['رصيد افتتاحي', '30 يومًا', '60 يومًا', '90 يومًا', 'أكثر من 90 يومًا', 'آخر دفعة'];
const rcAgeCells = c => {
  const a = RC.age.map[c.id]; if (!a) return '<td colspan="6" class="mut">—</td>';
  const amt = (v, bad) => `<td class="${bad && v > 0.005 ? 'stk0' : ''}">${v > 0.005 || v < -0.005 ? stkNf(v) : '<span class="mut">—</span>'}</td>`;
  const last = a.lastDate ? `<span dir="ltr">${esc(String(a.lastDate).slice(0, 10))}</span> · ${stkNf(a.lastAmt)}${a.days != null ? '<br><span class="mut">قبل ' + a.days + ' يومًا</span>' : ''}` : '<span class="mut">لا دفعات</span>';
  return amt(a.open, true) + amt(a.p[0]) + amt(a.p[1]) + amt(a.p[2]) + amt(a.p[3], true) + `<td>${last}</td>`;
};
async function rcAgeLoad(silent) {
  if (RC.age.busy) return;
  const old = RC.age;
  RC.age = silent && old.done ? { ...old, busy: true, err: '' } : { busy: true, done: false, map: {}, err: '', n: 0, tot: RC.rows.length };
  const refresh = () => { const t = document.getElementById('rc-top'); if (t && page === 'asas-recv') { t.innerHTML = rcTop(); rcFill(); } };
  if (!silent) refresh();
  try {
    const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'aging', periodInDays: 30 }) });
    const rows = (r && r.rows) || [], n = v => +v || 0, m = {};
    RC.age.keys = ((r && r.keys) || []).join('، '); RC.age.read = rows.length;
    for (const x of rows) m[x.customerId] = { open: n(x.openingBalance), p: [n(x.firstPeriod), n(x.secondPeriod), n(x.thirdPeriod), n(x.fourthPeriod)], lastDate: x.lastReceiptDate || null, lastAmt: n(x.lastReceiptAmount), days: x.daysSinceLastReceipt == null ? null : x.daysSinceLastReceipt };
    RC.age.map = m; RC.age.upd = Date.now();
    if (r && r.truncated) RC.age.err = 'توقفت قراءة التقرير قبل نهايته فالأعمار ناقصة. أعد المحاولة.';
    RC.age.done = true;
  } catch (e) { RC.age.err = 'تعذر جلب أعمار الديون من أساس: ' + ((e && e.message) || ''); }
  RC.age.busy = false;
  if (page === 'asas-recv') { $('#hist').innerHTML = viewAsasRecv(); rcFill(); } else if (page === 'asas-stmt') stmDraw(); else if (rcPg()) rcptRedraw();
}
async function rcLoad(silent) {
  if (RC.loading) return; RC.loading = true; if (!silent) RC.err = '';
  try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'receivables' }) }); RC.rows = Array.isArray(r && r.customers) ? r.customers : []; RC.asOf = (r && r.asOf) || ''; RC.trunc = !!(r && r.truncated); RC.upd = Date.now(); RC.loaded = true; RC.autoErr = ''; }
  catch (e) { const m = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب الذمم من أساس: ' + ((e && e.message) || ''); if (silent) RC.autoErr = m; else RC.err = m; }
  RC.loading = false; if (page === 'asas-stmt') { $('#hist').innerHTML = viewAsasStmt(); return; } if (rcPg()) { if (silent && document.getElementById('rcpt-top')) rcptRedraw(); else $('#hist').innerHTML = rcView(); return; } if (page !== 'asas-recv') return;
  const t = silent && document.getElementById('rc-top');
  if (t) { t.innerHTML = rcTop(); rcFill(); } else { $('#hist').innerHTML = viewAsasRecv(); rcFill(); }
}
/* صفحتا «سندات القبض» و«متابعة التحصيل» تشتركان في البيانات والتحميل التلقائي، وتختلف كل منهما في ما تعرضه */
const rcPg = () => page === 'asas-rcpt' || page === 'asas-fin', rcView = () => viewAsasRcpt(page === 'asas-fin' ? 'fol' : '');
const rcOver = c => c.limit != null && c.limit > 0 && c.balance > c.limit;
/* سندات القبض: تُقرأ من تقرير «سندات القبض» في أساس نفسه (قراءة فقط) لكل العملاء من بداية السنة المالية */
const rcRecF = r => ({ id: r.docId ?? r.id ?? '', date: String(r.date || r.docDate || r.dateTime || '').slice(0, 10), no: r.docNo ?? r.no ?? '', who: String(r.description || '').replace(/\s+/g, ' ').trim() || ((RC.rec.names || {})[r.docId ?? r.id] || ''), amt: +(r.docTotal ?? r.total ?? r.amount ?? r.value ?? 0) || 0 });
function rcRecHtml() {
  if (!RC.rec.done) return '';
  const q = RC.q.trim().toLowerCase();
  const LN = rcCache().lines, lnOf = x => (x.id && LN[x.id]) || [];
  const list = RC.rec.rows.map(rcRecF).filter(x => !q || (x.who + ' ' + x.no + ' ' + lnOf(x).map(l => l.a + ' ' + l.d + ' ' + l.r).join(' ')).toLowerCase().includes(q)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const tot = list.reduce((s, x) => s + x.amt, 0);
  const body = list.map(x => `<tr><td>${esc(x.date)}</td><td>${esc(String(x.no))}</td><td>${esc(x.who) || '<span class="mut">—</span>'}</td><td>${stkNf(x.amt)}</td><td>${x.id ? `<button type="button" class="btn sm" data-rc="recd" data-id="${esc(String(x.id))}" data-no="${esc(String(x.no))}">التفاصيل</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">لا توجد سندات مطابقة.</td></tr>';
  return `<p class="sub" style="margin-top:20px"><b>سندات القبض</b> · ${list.length} سند · الإجمالي ${stkNf(tot)}</p>${RC.rec.err ? `<p class="note">${esc(RC.rec.err)}</p>` : ''}<p class="mut" style="margin:4px 2px">إجمالي كل سند كما في أساس؛ والسند المركّب (الذي يخصّ أكثر من عميل) يُكتب بيانه «سند مركّب · عدد العملاء»، وتفاصيل عملائه في زر «التفاصيل».</p><div class="tw"><table class="cu-t"><thead><tr><th>التاريخ</th><th>رقم السند</th><th>البيان</th><th>المبلغ</th><th></th></tr></thead><tbody>${body}</tbody></table></div>`;
}
/* «بصير» في سندات القبض: يرتّب أولوية التحصيل ويصوغ رسائل الواتساب من أرقام يحسبها التطبيق (لا يعرف نظامًا محاسبيًا بعينه). الدالة: basir */
RC.bas = { busy: false, err: '', map: {}, sig: undefined };
const basirCtx = () => ({ name: (CO && (CO.pub || CO.name)) || '', business: (CO && CO.business) || '', currency: (CO && CO.currency) || '' });
function rcSilent(thr) {
  const bm = RC.bas.map || {}, rk = x => (bm[x.c.id] ? bm[x.c.id].rank : 1e6);
  return RC.rows.filter(c => c.balance > 0.005).map(c => { const a = RC.age.map[c.id], d = a ? a.days : null; return { c, a, d }; }).filter(x => x.d == null || x.d > thr)
    .sort((x, y) => rk(x) - rk(y) || (y.c.balance * (y.d == null ? 365 : y.d)) - (x.c.balance * (x.d == null ? 365 : x.d)));
}
function rcBasRows() {
  const bh = RC.take.beh.map || {};
  const full = RC.age.done && RC.take.beh.done;
  const rows = (full ? rcPlan() : rcSilent(RC.take.thr)).slice(0, 15).map(({ c, a, d }) => { const m = bh[c.id], tr = m ? rcTrend(m.spans) : null;
    return { id: String(c.id), name: c.name || '', balance: c.balance, silentDays: d, avgDays: m && m.avg != null ? m.avg : null, trend: tr ? (tr.c === 'asb bad' ? 'worse' : tr.c === 'asb ok' ? 'better' : 'steady') : null, lastPaid: a && a.lastAmt ? a.lastAmt : null }; });
  /* البصمة تتغير بتغيّر فعلي فقط: لا تدخل فيها شريحة العرض (30/45/60/90) ولا مرور الأيام اليومي (تُقرَّب الأيام إلى شرائح 30) */
  return { rows, sig: (full ? '' : RC.take.thr) + '#' + rows.map(r => [r.id, Math.round(r.balance), r.silentDays == null ? '' : Math.floor(r.silentDays / 30), r.avgDays, r.trend].join('|')).join(';') };
}
async function rcBasLoad() {
  if (!asasBas()) return; /* «بصير»: المالك أو صاحب صلاحية «أساس: بصير» */
  const B = RC.bas; if (B.busy) return; const { rows, sig } = rcBasRows(); B.sig = sig; if (!rows.length) return;
  if (!RCM.ready) { await rcCacheInit(); } const ck = rcHash(sig), hit = RCM.bas[ck]; /* نفس المعطيات سبق أن قرأها بصير: لا استدعاء جديد */
  if (hit && hit.map && Date.now() - (hit.t || 0) < 7 * 864e5) { B.map = hit.map; if (rcPg()) rcRecFill(); return; }
  B.busy = true; B.err = ''; const fill = () => { if (rcPg()) rcRecFill(); }; fill();
  const call = async (mode, rs) => cloud.http('/functions/v1/basir', { method: 'POST', body: JSON.stringify({ mode, company: basirCtx(), rows: rs }) });
  try {
    const a = await call('advise', rows), map = {};
    for (const x of (a && a.items) || []) map[x.id] = { rank: x.rank, action: x.action, reason: x.reason };
    B.map = map; rcCachePut('bas', ck, { map, t: Date.now() }); fill();
  } catch (e) { B.err = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : e && e.code === 'credits' ? 'رصيد خدمة بصير غير كافٍ.' : 'تعذرت استشارة بصير: ' + ((e && e.message) || ''); }
  B.busy = false; fill();
}
const rcWaNum = m => { let d = String(m || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = ((CO && CO.cc) || '966') + d.slice(1); return d; };
/* ترتيب نص الواتساب: بلا كلمة «السيد»، تحية في سطر، ثم سطر لكل جملة، والتوقيع في سطر أخير (بلا تعديل في دالة بصير) */
const rcWaFmt = t => String(t || '').replace(/\r/g, '').replace(/(^|\s)السيد\s*\/?\s*(?=\S)/g, '$1').replace(/^(السلام عليكم[^،\n]{0,40}،)\s*/, '$1\n').replace(/([.؟!])[ \t]+/g, '$1\n').replace(/\n{2,}/g, '\n').trim();
/* قوالب رسائل التحصيل: يحرّرها المالك وتُحفظ في السحابة، ويركّبها التطبيق بالكود من أرقام العميل الفعلية (فلا تتغير الأرقام ولا تُستدعى دالة بصير للصياغة).
   المتغيرات: {الاسم} {الرصيد} {العملة} {الأيام} {الشركة}. الحالة تُختار من صمت العميل: لم يسدد، أكثر من 90 / 60 / 30 يومًا، تجاوز الحد، ثم العادية */
const RC_TPL_VARS = ['{الاسم}', '{الرصيد}', '{العملة}', '{الأيام}', '{الشركة}'];
const RC_TPL_KEYS = [['std', 'الحالة العادية'], ['d30', 'صامت أكثر من 30 يومًا'], ['d60', 'صامت أكثر من 60 يومًا'], ['d90', 'صامت أكثر من 90 يومًا'], ['never', 'لم يسدد أبدًا'], ['over', 'متجاوز حد الائتمان']];
const rcTplMk = mid => `السلام عليكم {الاسم}\nنود تذكيركم بأن رصيدكم المستحق لدى {الشركة} هو {الرصيد} {العملة}${mid}.\nنرجو إفادتنا بموعد السداد المناسب لكم.\nشاكرين تعاونكم.\n{الشركة}`;
const RC_TPL_DEF = {
  std: rcTplMk(''),
  d30: rcTplMk('، وقد مضى على آخر دفعة وصلتنا منكم {الأيام} يومًا'),
  d60: rcTplMk('، وقد مضى على آخر دفعة وصلتنا منكم {الأيام} يومًا'),
  d90: rcTplMk('، وقد مضى على آخر دفعة وصلتنا منكم {الأيام} يومًا'),
  never: rcTplMk('، ولم يصلنا أي سداد حتى الآن'),
  over: rcTplMk('، وهو يتجاوز حد الائتمان المحدد لكم')
};
const rcTplGet = k => { const t = RCM.tpl.main; return t && typeof t[k] === 'string' && t[k].trim() ? t[k] : RC_TPL_DEF[k]; };
function rcTplKey(c) {
  const g = rcSig(c); if (g.fresh) return 'std'; const d = g.silent;
  return d == null ? 'never' : d > 90 ? 'd90' : d > 60 ? 'd60' : d > 30 ? 'd30' : g.over ? 'over' : 'std';
}
function rcMsgText(c) {
  const x = basirCtx(), g = rcSig(c), v = { 'الاسم': c.name || '', 'الرصيد': stkNf(c.balance), 'العملة': x.currency, 'الأيام': g.silent == null ? '' : String(g.silent), 'الشركة': x.name };
  return rcTplGet(rcTplKey(c)).replace(/\{([^{}]+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/[ \t]+([.،])/g, '$1');
}
const rcTplDlgHtml = () => `<div class="h"><b>قوالب رسائل التحصيل</b><button type="button" class="btn sm" data-rcdx="1">إغلاق</button></div><div class="b" style="padding:12px 18px">
  <p class="sub">تُرسل الرسالة بالقالب المناسب لحالة كل عميل، وتُستبدل المتغيرات بأرقامه الفعلية: ${RC_TPL_VARS.map(v => `<b dir="rtl">${v}</b>`).join('، ')}.</p>
  ${RC_TPL_KEYS.map(([k, n]) => `<label class="fld" style="display:block;margin:10px 0"><span>${n}</span><textarea class="inp" rows="5" data-tpl="${k}" style="width:100%">${esc(rcTplGet(k))}</textarea></label>`).join('')}
  <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn pri" data-rc="tplsave">حفظ</button><button type="button" class="btn" data-rc="tplreset">استعادة الصياغة الافتراضية</button></div><p class="note" id="rc-tpl-s" style="margin-top:8px"></p></div>`;
function rcTplSave(reset) {
  const o = {}; document.querySelectorAll('#rcd-d [data-tpl]').forEach(t => { const v = reset ? '' : t.value.trim(); if (v && v !== RC_TPL_DEF[t.dataset.tpl]) o[t.dataset.tpl] = v; });
  RCM.tpl.main = o; acx.put('rc:tpl:main', o); rcRecDlg(rcTplDlgHtml()); const s = document.getElementById('rc-tpl-s'); if (s) s.textContent = reset ? 'عادت الصياغة الافتراضية.' : 'حُفظت القوالب.';
}
const WA_ICO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-4px"><path fill="#25D366" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
const waBtn = id => `<button type="button" class="btn sm" data-rc="wa" data-id="${esc(String(id))}" title="رسالة تحصيل عبر واتساب" aria-label="رسالة تحصيل عبر واتساب">${WA_ICO}</button>`;
/* نافذة واتساب: نص الرسالة قابل للتعديل، وصورة كشف الحساب تُجهَّز تلقائيًا وتُنسخ عند فتح المحادثة (فيلصقها الموظف بـ Ctrl+V)، وعلى الجوال تُرسَل بمشاركة الجهاز */
const WAS = { id: '', n: '', text: '', img: true, blob: null, busy: false, err: '' };
const waCan = () => !!(navigator.clipboard && window.ClipboardItem);
function waDlgHtml() {
  const wait = WAS.img && WAS.busy, pst = WAS.img && WAS.blob && !WAS.err ? `<div style="margin:8px 0;padding:10px 12px;border:1px solid var(--line);border-right:3px solid #C8102E;border-radius:8px;line-height:1.9"><b>بعد فتح المحادثة:</b><br>1. اضغط داخل خانة كتابة الرسالة.<br>2. اضغط <kbd style="border:1px solid var(--line);border-radius:5px;padding:1px 7px">Ctrl</kbd> + <kbd style="border:1px solid var(--line);border-radius:5px;padding:1px 7px">V</kbd> للصق صورة الكشف (على الجوال: اضغط مطوّلًا ثم «لصق»).<br>3. اضغط إرسال.</div>` : '', st = WAS.err ? `<p class="note">${esc(WAS.err)}</p>` : wait ? '<p class="sub">جارٍ تجهيز صورة الكشف…</p>' : WAS.img && WAS.blob ? `<p class="note" style="color:var(--ok,#4cc38a)">صورة الكشف جاهزة، وتُنسخ تلقائيًا عند فتح المحادثة.</p>` : '';
  return `<div class="h"><b>${WA_ICO} رسالة تحصيل</b><button type="button" class="btn sm" data-rcdx="1">إغلاق</button></div><div class="b" style="padding:12px 18px">
  <label class="fld" style="display:block"><span>نص الرسالة</span><textarea id="wa-t" class="inp" rows="8" style="width:100%">${esc(WAS.text)}</textarea></label>
  <label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" data-wa="img" ${WAS.img ? 'checked' : ''}> إرفاق كشف الحساب كصورة</label>${st}
  ${pst}<div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn pri" data-wa="go" ${wait ? 'disabled' : ''}>فتح المحادثة</button></div></div>`;
}
async function waPrep(c) {
  try {
    let d = STM.res && STM.res.doc && STM.id === String(c.id) ? STM.res.doc : null;
    if (!d) { const r = await stmBuild(c); if (!r || !r.doc) throw new Error((r && r.err) || 'تعذر جلب الكشف'); d = r.doc; }
    const host = stmSheet(c, d, true); document.body.appendChild(host);
    try { await Promise.all([...host.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0)); await pdfLibs(); const cv = await html2canvas(host, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, onclone: dd => pdfCloneClean(dd, true) }); const b = await new Promise(r => cv.toBlob(r, 'image/png')); if (WAS.id === String(c.id)) WAS.blob = b; } finally { host.remove(); }
  } catch (e) { if (WAS.id === String(c.id)) { WAS.err = 'تعذر تجهيز صورة الكشف: ' + ((e && e.message) || ''); WAS.img = false; } }
  if (WAS.id === String(c.id)) { WAS.busy = false; const d = document.getElementById('rcd-d'); if (d && d.open && d.querySelector('#wa-t')) { WAS.text = d.querySelector('#wa-t').value; rcRecDlg(waDlgHtml()); } }
}
function waGo() {
  const url = 'https://wa.me/' + WAS.n + '?text=' + encodeURIComponent(WAS.text);
  if (WAS.img && WAS.blob && waCan()) { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': WAS.blob })]).then(() => toast('نُسخ الكشف. اضغط Ctrl+V في خانة الكتابة لإلصاقه ثم أرسل.'), () => toast('تعذر نسخ الكشف تلقائيًا.')); } catch (e) { } }
  window.open(url, '_blank', 'noopener');
}
document.addEventListener('click', e => { const t = e.target.closest('[data-wa]'); if (t && t.dataset.wa === 'go') { const x = document.getElementById('wa-t'); if (x) WAS.text = x.value; waGo(); } });
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-wa="img"]')) { const x = document.getElementById('wa-t'); if (x) WAS.text = x.value; WAS.img = e.target.checked; rcRecDlg(waDlgHtml()); } });
function rcWa(id) {
  const c = RC.rows.find(x => String(x.id) === String(id)); if (!c) return; const n = rcWaNum(c.mobile), x = basirCtx();
  if (!n) { rcRecDlg('<div class="h"><b>واتساب</b><button type="button" class="btn sm" data-rcdx="1">إغلاق</button></div><div class="b" style="padding:12px 18px"><p class="note">لا يوجد رقم جوال لهذا العميل في أساس.</p></div>'); return; }
  Object.assign(WAS, { id: String(c.id), n, text: rcWaFmt(rcMsgText(c)), img: true, blob: null, busy: true, err: '' }); rcRecDlg(waDlgHtml()); waPrep(c);
}
function rcRecFill() { const t = document.getElementById('rc-rec'), tp = document.getElementById('rcpt-top'); if (tp) tp.innerHTML = rcptTop(); if (t) t.innerHTML = page === 'asas-fin' ? rcTakeHtml('fol') : rcTakeHtml() + rcRecHtml(); rcAuto(); }
/* ذاكرة تحليل التحصيل: أسطر السندات لا تتغير فلا تُجلب مرتين، وتحليل العميل يُعاد فقط إذا تغيّر رصيده أو آخر سند له. تُحفظ في السحابة (acx) وتُقرأ مرة واحدة عند أول فتح */
const RCM = { pay: {}, beh: {}, lines: {}, names: {}, bas: {}, terms: {}, dig: {}, ans: {}, asq: {}, tpl: {}, ready: false, p: null };
const rcCache = () => RCM;
function rcCachePut(sec, id, val) { RCM[sec][id] = val; acx.put('rc:' + sec + ':' + id, val); }
function rcCacheInit() {
  if (!RCM.p) RCM.p = (async () => {
    try { ['asas_take_v1', 'asas_chart_v2', 'asas_chart'].forEach(k => localStorage.removeItem(k)); } catch (_) { }
    try { for (const x of await acx.list('rc:')) { const m = /^rc:(pay|beh|lines|names|bas|terms|dig|ans|asq|tpl):(.*)$/.exec(x.k); if (m) RCM[m[1]][m[2]] = x.v; } acx.old(); } catch (_) { }
    RCM.ready = true;
  })();
  return RCM.p;
}
async function rcRecLoad(silent) {
  if (RC.rec.busy) return;
  const old = RC.rec;
  RC.rec = silent && old.done ? { ...old, busy: true, err: '' } : { busy: true, done: false, rows: [], err: '', keys: '', names: {} };
  const refresh = () => { if (rcPg()) rcptRedraw(); };
  if (!silent) refresh();
  try {
    const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'receipts' }) });
    RC.rec.rows = (r && r.rows) || []; RC.rec.keys = ((r && r.keys) || []).join('، ');
    if (r && r.truncated) RC.rec.err = 'توقفت قراءة التقرير قبل نهايته فالقائمة ناقصة. أعد المحاولة.';
    RC.rec.done = true; RC.rec.upd = Date.now();
    rcRecNames();
  } catch (e) { RC.rec.err = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب سندات القبض من أساس: ' + ((e && e.message) || ''); }
  RC.rec.busy = false; refresh();
}
/* تفاصيل سند القبض: صفوف السند المركّب كما في أساس (قراءة فقط) في نافذة التطبيق */
const rcLnF = r => {
  const pick = (...ks) => { for (const k of ks) { const v = r[k]; if (v != null && typeof v !== 'object' && String(v).trim() !== '') return v; } return ''; };
  const acc = pick('accountCardName', 'accountName', 'accountCardFullName', 'accountFullName', 'account');
  const no = pick('accountCardNo', 'accountNo', 'accountNumber');
  return { acc: String(acc || ''), no: String(no || ''), desc: String(pick('description', 'notes', 'note', 'statement') || '').replace(/\s+/g, ' ').trim(), pay: String(pick('paymentMethodName', 'paymentMethod', 'paymentWayName', 'paymentOptionName') || ''), amt: +pick('amount', 'value', 'total', 'creditAmount') || 0, doc: String(pick('docNo', 'documentNo', 'referenceNo', 'refNo') || ''), date: String(pick('docDate', 'documentDate', 'referenceDate', 'refDate', 'docDateTime', 'date', 'dateTime') || '').slice(0, 10) };
};
function rcRecDlg(html) {
  let d = document.getElementById('rcd-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'rcd-d'; d.style.width = 'min(760px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-rcdx]')) d.close(); }); }
  d.innerHTML = html; if (!d.open) d.showModal();
}
async function rcRecDetail(id, no) {
  const head = `<div class="h"><b>تفاصيل سند القبض رقم ${esc(no)}</b><button type="button" class="btn sm" data-rcdx="1">إغلاق</button></div>`;
  rcRecDlg(head + '<div class="b" style="padding:12px 18px"><p class="sub">جارٍ جلب تفاصيل السند من أساس…</p></div>');
  try {
    const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'receiptLines', docId: id }) });
    const rows = ((r && r.rows) || []).map(rcLnF);
    const tot = rows.reduce((s, x) => s + x.amt, 0);
    const mapped = rows.some(x => x.acc || x.amt);
    const body = rows.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.no)}${x.no && x.acc ? ' / ' : ''}${esc(x.acc)}</td><td>${esc(x.desc) || '<span class="mut">—</span>'}</td><td>${esc(x.pay) || '<span class="mut">—</span>'}</td><td>${stkNf(x.amt)}</td><td>${esc(x.doc) || '<span class="mut">—</span>'}</td><td>${esc(x.date) || '<span class="mut">—</span>'}</td></tr>`).join('');
    rcRecDlg(head + `<div class="b" style="max-height:62vh;overflow:auto;padding:12px 18px"><p class="mut" style="margin:0 0 10px">${rows.length} سطر · الإجمالي ${stkNf(tot)}</p>${rows.length ? `<div class="tw"><table class="cu-t"><thead><tr><th>الرقم</th><th>الحساب</th><th>البيان</th><th>طريقة الدفع</th><th>المبلغ</th><th>رقم المستند</th><th>تاريخ المستند</th></tr></thead><tbody>${body}</tbody></table></div>` : '<p class="note">لا توجد أسطر لهذا السند.</p>'}${rows.length && !mapped ? `<p class="note">تعذّر التعرّف على حقول السطر؛ أرسل لي هذه الأسماء: ${esc(((r && r.keys) || []).join('، '))}</p>` : ''}${r && r.truncated ? '<p class="note">القائمة ناقصة لأن القراءة توقفت قبل نهايتها.</p>' : ''}</div>`);
  } catch (e) { rcRecDlg(head + `<div class="b" style="padding:12px 18px"><p class="note">${e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب تفاصيل السند من أساس: ' + esc((e && e.message) || '')}</p></div>`); }
}
/* أسطر كل سند قبض تُجلب مرة واحدة وتُحفظ في السحابة (السند لا يتغير): منها يُعرض السند المركّب موزعًا على عملائه، ويُملأ بيان السند الخالي منه. طلب واحد لكل سند وبحد أقصى 25 في الدفعة */
const rcLnPack = l => ({ a: l.acc, n: l.no, d: l.desc, p: l.pay, m: l.amt, r: l.doc });
async function rcRecNames() {
  await rcCacheInit(); const run = RC.rec, C = rcCache(), all = run.rows.filter(r => (r.docId ?? r.id)).slice().sort((a, b) => String(b.date || b.docDate || '').localeCompare(String(a.date || a.docDate || '')));
  const nameOf = ls => { const ns = [...new Set(ls.map(l => l.a).filter(Boolean))]; return ns.length > 1 ? 'سند مركّب · ' + ns.length + ' عملاء' : (ns[0] || ''); };
  for (const r of all) { const id = r.docId ?? r.id; if (!String(r.description || '').trim() && !run.names[id]) { const nm = C.names[id] || (C.lines[id] ? nameOf(C.lines[id]) : ''); if (nm) run.names[id] = nm; } }
  if (rcPg()) rcRecFill();
  for (const r of all.filter(r => !C.lines[r.docId ?? r.id]).slice(0, 25)) {
    if (RC.rec !== run) return; const id = r.docId ?? r.id;
    try {
      const x = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'receiptLines', docId: id }) });
      const ls = ((x && x.rows) || []).map(rcLnF).map(rcLnPack);
      if (ls.length) { rcCachePut('lines', id, ls); const nm = nameOf(ls); if (nm && !String(r.description || '').trim()) { run.names[id] = nm; rcCachePut('names', id, nm); } if (rcPg()) rcRecFill(); }
    } catch (_) { /* يبقى السند سطرًا واحدًا ويُعرض التفصيل بزر «التفاصيل» */ }
  }
}
/* كشف حساب العميل (قراءة فقط من أساس): الفواتير المفتوحة بتسوية السندات على الأقدم أولًا كما يفعل أساس، وملخص تحصيل. لا يظهر الكشف إلا إذا طابق رصيده رصيد العميل في الذمم */
const rcAgeCls = d => d > 90 ? 'asb bad' : d > 60 ? 'asb hi' : d > 30 ? 'asb eq' : 'mut';
const rcDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
function rcStmtCalc(rows, today) {
  const inv = [], pay = []; let open = 0;
  for (const r of rows) {
    const d = r.date || '', name = String(r.doc || '');
    if (!d && !name && !r.no) { open += (+r.debit || 0) - (+r.credit || 0); continue; } /* سطر «الرصيد السابق» */
    if (+r.debit > 0) inv.push({ date: d, no: r.no, name, amt: +r.debit, left: +r.debit, closed: '' });
    if (+r.credit > 0) pay.push({ date: d, no: r.no, name, amt: +r.credit, rcpt: /قبض/.test(name) });
  }
  if (open > 0) inv.unshift({ date: '', no: '', name: 'رصيد سابق', amt: open, left: open, closed: '', first: true });
  else if (open < 0) pay.unshift({ date: '', no: '', name: 'رصيد سابق دائن', amt: -open, rcpt: false });
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  inv.sort((a, b) => (a.first ? -1 : b.first ? 1 : byDate(a, b))); pay.sort(byDate);
  for (const p of pay) {
    let left = p.amt;
    for (const v of inv) { if (left <= 0.004) break; if (v.left <= 0.004) continue; const t = Math.min(v.left, left); v.left -= t; left -= t; if (v.left <= 0.004) v.closed = p.date; }
  }
  const openInv = inv.filter(v => v.left > 0.004).map(v => ({ ...v, age: v.date ? rcDays(v.date, today) : null }));
  const spans = inv.filter(v => v.left <= 0.004 && v.date && v.closed).sort((a, b) => (a.closed < b.closed ? -1 : a.closed > b.closed ? 1 : 0)).map(v => Math.max(0, rcDays(v.date, v.closed)));
  const rc = pay.filter(p => p.rcpt).sort(byDate), last = rc[rc.length - 1] || null;
  return { openInv, avg: spans.length ? Math.round(spans.reduce((a, b) => a + b, 0) / spans.length) : null, n: spans.length, last, spans };
}
/* قسم «كشف الحساب» (التقارير المالية): يختار الموظف عميلًا فيُجلب كشفه من أساس (قراءة فقط) ثم يُعرض بقراءة سريعة تُحسب هنا من أرقام الكشف نفسه ولا تُخمَّن */
const STM = { id: '', busy: false, res: null, q: '', pdf: false, out: null, from: '', to: '', raw: null, inv: true };
/* كشف الحساب بصيغة PDF بهوية الشركة: يُبنى ورقة A4 بيضاء من أرقام الكشف نفسها ثم يُحفظ في «التنزيلات» (لا تنزيل مباشر للمتصفح) */
function stmSheet(c, d, short) {
  let logo = ''; try { logo = coIsDef(CO) ? (QD.own || '') : (CO.logo || ''); } catch (e) { }
  let C = { addr: '', rows: [] }; try { C = qcoGet(); } catch (e) { }
  const W = short ? 560 : 794, fs = short ? 12.5 : 12.5, cur = basirCtx().currency || '', m = v => stkNf(v), RED = '#C8102E', cell = 'padding:' + (short ? '4px 6px' : '7px 9px') + ';border:1px solid #d9dce1;text-align:center;font-size:' + fs + 'px;background:transparent!important;color:#15181C!important;position:static!important;box-shadow:none!important;min-width:0!important;max-width:none!important', th = 'padding:' + (short ? '5px 6px' : '8px 9px') + ';border:1px solid #15181C;border-bottom:3px solid '+RED+';background:#15181C!important;color:#fff!important;position:static!important;font-size:' + (short ? 12 : 12.5) + 'px;font-weight:700';
  /* صورة الواتساب المختصرة تحمل آخر 20 حركة، وما قبلها يُطوى في سطر «رصيد سابق» ليبقى الرصيد الجاري صحيحًا */
  let mvd = d.rows, cut = 0;
  if (short && mvd.length > 20) { cut = mvd.length - 20; const o = mvd.slice(0, cut).reduce((t, x) => t + (+x.debit || 0) - (+x.credit || 0), 0); mvd = [{ date: null, doc: null, no: null, debit: o > 0 ? o : 0, credit: o < 0 ? -o : 0 }, ...mvd.slice(cut)]; }
  let run = 0; const mv = mvd.map((x, i) => { run += (+x.debit || 0) - (+x.credit || 0); const op = !x.date && !x.doc && !x.no; return `<tr style="background:${i % 2 ? '#f2f3f5' : '#fff'}"><td style="${cell};white-space:nowrap;width:1%;padding-inline:4px" dir="ltr">${esc(x.date || '—')}</td><td style="${cell};text-align:right">${op ? 'رصيد سابق' : esc(x.doc || '')}${short && !op && x.no != null && x.no !== '' ? '<div style="font-size:10.5px;color:#5b6270;white-space:nowrap">رقم ' + esc(String(x.no)) + '</div>' : ''}</td>${short ? '' : `<td style="${cell};white-space:nowrap;width:70px">${esc(String(x.no == null ? '' : x.no))}</td>`}<td style="${cell};text-align:right">${esc(x.note || '')}</td><td style="${cell}">${x.debit ? m(x.debit) : '—'}</td><td style="${cell}">${x.credit ? m(x.credit) : '—'}</td><td style="${cell};font-weight:700">${m(run)}</td></tr>`; }).join('');
  const ois = short ? d.openInv.slice(0, 6) : d.openInv, zb = i => `<tr style="background:${i % 2 ? '#f2f3f5' : '#fff'}">`;
  const oi = ois.map((v, i) => zb(i) + `<td style="${cell}" dir="ltr">${esc(v.date || '—')}</td><td style="${cell}">${esc(String(v.no || v.name || ''))}</td>${short ? '' : `<td style="${cell}">${m(v.amt)}</td><td style="${cell}">${m(v.amt - v.left)}</td>`}<td style="${cell};font-weight:700;color:${RED}!important">${m(v.left)}</td><td style="${cell}">${v.age == null ? '—' : v.age + ' يومًا'}</td></tr>`).join('') || `<tr><td colspan="${short ? 4 : 6}" style="${cell}">لا توجد فواتير مفتوحة.</td></tr>`;
  const oiMore = short && d.openInv.length > ois.length ? `<tr><td colspan="4" style="${cell}">و${d.openInv.length - ois.length} فواتير أخرى في الكشف الكامل</td></tr>` : '';
  const box = (l, v, red) => `<div style="flex:1;border:1px solid #d9dce1;border-top:3px solid ${RED};border-radius:8px;padding:9px 12px;text-align:center"><div style="font-size:${short ? 13 : 11.5}px;color:#5b6270">${l}</div><div style="font-size:${short ? 21 : 17}px;font-weight:700;margin-top:3px;${red ? 'color:' + RED : ''}">${v}</div></div>`;
  const host = document.createElement('div'); host.dir = 'rtl'; host.style.cssText = 'position:absolute;left:-99999px;top:0;width:' + W + 'px;background:#fff;color:#15181C;padding:' + (short ? '22px' : '36px 40px') + ';box-sizing:border-box;font-family:Cairo,Arial,sans-serif';
  host.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #15181C;box-shadow:0 4px 0 -1px #C8102E;padding-bottom:12px"><div><div style="font-size:19px;font-weight:700">${esc(byCoName())}</div></div>${logo ? `<img src="${esc(logo)}" alt="" style="max-height:62px;max-width:220px">` : ''}</div>
  <div style="text-align:center;font-size:22px;font-weight:700;margin:20px 0 4px">كشف حساب عميل</div><div style="width:56px;height:3px;background:${RED};margin:0 auto 8px"></div><div style="text-align:center;font-size:12.5px;color:#5b6270;margin-bottom:14px">${(d.from || d.to) ? esc(stmRngTxt(d.from, d.to)) : 'حتى تاريخ ' + esc(d.today)}</div>
  <div style="display:flex;gap:10px;margin-bottom:12px;font-size:${short ? 14.5 : 14}px;flex-wrap:wrap"><div style="flex:${short ? '1 1 100%' : '2'};border:1px solid #d9dce1;border-radius:8px;padding:9px 12px"><b>${esc(c.name || '')}</b><div style="font-size:${short ? 12 : 12}px;color:#5b6270;margin-top:3px">${c.no != null ? 'رقم العميل: ' + esc(String(c.no)) : ''}${c.mobile ? ' &nbsp;•&nbsp; ' + esc(c.mobile) : ''}</div></div>${box('الرصيد المستحق (' + esc(cur) + ')', m(c.balance), c.balance > 0)}${box('متأخر عن مدة السداد (' + d.term + ' يومًا)', m(d.od), d.od > 0)}</div>
  ${STM.inv === false ? '' : `<div style="font-weight:700;font-size:${short ? 13.5 : 14}px;margin:14px 0 6px;border-right:4px solid ${RED};padding-right:8px">فواتير تجاوزت الحد (${d.openInv.length}) · الإجمالي ${m(d.tl)} · الحد ${d.term} يومًا</div><table style="width:100%;border-collapse:collapse"><thead><tr><th style="${th}">التاريخ</th><th style="${th}">الفاتورة</th>${short ? '' : `<th style="${th}">المبلغ</th><th style="${th}">المسدَّد</th>`}<th style="${th}">الباقي</th><th style="${th}">العمر</th></tr></thead><tbody>${oi}${oiMore}</tbody></table>`}
  ${`<div style="font-weight:700;margin:18px 0 6px;border-right:4px solid ${RED};padding-right:8px">حركة الحساب (${d.rows.length})${cut ? ' · آخر 20 حركة' : ''}</div><table style="width:100%;border-collapse:collapse"><thead><tr><th style="${th};width:1%">التاريخ</th><th style="${th}">المستند</th>${short ? '' : `<th style="${th};white-space:nowrap">الرقم</th>`}<th style="${th}">البيان</th><th style="${th}">مدين</th><th style="${th}">دائن</th><th style="${th}">الرصيد</th></tr></thead><tbody>${mv}</tbody></table>${d.from || d.to ? `<div style="margin-top:6px;font-size:12.5px;color:#5b6270">إجمالي المدين ${m(d.tot.dr)} • إجمالي الدائن ${m(d.tot.cr)} • الرصيد في نهاية الفترة ${m(d.tot.bal)}</div>` : ''}`}
  ${short ? (C.addr ? `<div style="margin-top:12px;font-size:12px;color:#5b6270;text-align:center">${esc(C.addr)}</div>` : '') : `<div style="margin-top:18px;border-top:2px solid ${RED};padding-top:8px;font-size:11.5px;color:#5b6270;text-align:center">${(() => { const it = [...(C.addr ? [esc(C.addr)] : []), ...(C.rows || []).map(([i, l, v]) => esc(l) + ': <bdi dir="ltr">' + esc(v) + '</bdi>')], ln = a => '<div style="display:flex;justify-content:center;gap:6px 18px;flex-wrap:wrap;margin-top:3px">' + a.map(x => '<span style="white-space:nowrap">' + x + '</span>').join('') + '</div>'; return ln(it.slice(0, 3)) + ln(it.slice(3)); })()}</div>`}`;
  return host;
}
/* معاينة صورة الطباعة قبل الحفظ: الزر يحفظ الملف على الجهاز مباشرة ويضيف نسخة إلى «التنزيلات» تلقائيًا */
function stmPrev() {
  const o = STM.out; if (!o) return;
  rcRecDlg(`<div class="h"><b>معاينة كشف الحساب</b><button type="button" class="btn sm" data-rcdx="1">إغلاق</button></div><div class="b" style="padding:12px 18px"><div class="row" style="gap:8px;margin-bottom:10px"><button type="button" class="btn pri" data-stm="save">حفظ على الجهاز</button></div><div style="background:#fff;border-radius:10px;overflow:hidden"><img src="${o.img}" alt="معاينة كشف الحساب" style="display:block;width:100%;height:auto"></div></div>`);
}
async function stmPdf() {
  const c = RC.rows.find(x => String(x.id) === STM.id), d = STM.res && STM.res.doc; if (!c || !d || STM.pdf) return;
  STM.pdf = true; stmDraw(); toast('جارٍ تجهيز كشف الحساب...');
  const host = stmSheet(c, d, false);
  document.body.appendChild(host);
  try {
    await Promise.all([...host.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0));
    const r = await appPdfEl(host, 'كشف-حساب-' + String(c.name || c.no || '').replace(/[\\/:*?"<>|\s]+/g, '-') + '-' + d.today + '.pdf', true); STM.out = { blob: r.blob, name: r.name, img: r.cv.toDataURL('image/jpeg', 0.85) }; stmPrev();
  } catch (e) { toast('تعذر تجهيز ملف PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.'); }
  host.remove(); STM.pdf = false; stmDraw();
}

/* فترة كشف الحساب: الحركات قبل «من تاريخ» تُطوى في سطر «رصيد سابق»، وما بعد «إلى تاريخ» يُحذف. تُحسب من الحركات المقروءة دون طلب جديد من أساس */
const stmMov = (rows, from, to) => {
  if (!from && !to) return rows;
  const pre = [], mid = [];
  rows.forEach(x => { const d = x.date; if (!d) (from ? pre : mid).push(x); else if (from && d < from) pre.push(x); else if (!(to && d > to)) mid.push(x); });
  const o = pre.reduce((s, x) => s + (+x.debit || 0) - (+x.credit || 0), 0);
  return Math.abs(o) > 0.004 ? [{ date: null, doc: null, no: null, debit: o > 0 ? o : 0, credit: o < 0 ? -o : 0 }, ...mid] : mid;
};
const stmRngTxt = (f, t) => f && t ? `من ${f} إلى ${t}` : f ? `من ${f} حتى اليوم` : t ? `حتى ${t}` : 'كل الحركات حتى اليوم';
/* الكشف يُقرأ للسنة الحالية والماضية (كي تبقى الفواتير القديمة بتواريخها)، ويُعرض افتراضيًا من أول السنة الحالية وما قبلها «رصيد سابق» */
const stmDef = () => (RC.asOf || new Date().toISOString()).slice(0, 4) + '-01-01';
/* اكتشاف حقول كشف أساس (للمالك): يحفظ في السحابة أسماء الحقول وعدد الحركات التي لها بيان لكل نوع مستند (دون أي اسم أو مبلغ)، ومواصفات التقرير مرة واحدة، لنعرف أين يأتي «البيان» */
function stmDbg(r) {
  try { const by = {}; ((r && r.rows) || []).forEach(x => { const k = x.doc || '—', o = by[k] || (by[k] = { n: 0, note: 0 }); o.n++; if (x.note) o.note++; }); acx.put('dbg:stm', { t: Date.now(), keys: r.keys || [], noteKey: r.noteKey || null, by }); } catch (e) { }
}
async function stmProbe() {
  if (STM.probed) return; STM.probed = 1;
  try { if (await acx.get('dbg:probe:v1')) return; const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'probe' }) }); if (r) acx.put('dbg:probe:v1', { t: Date.now(), r }); } catch (e) { }
}
/* حساب العميل في شجرة الحسابات (يضعه في c.acc)؛ يعيد نص الخطأ إن تعذّر. يستعمله كشف الحساب وسند القبض */
async function custAcc(c) {
  if (c.acc) return ''; {
    /* تقرير الذمم لا يحمل معرّف الحساب: نأخذه من شجرة الحسابات بمطابقة رقم حساب العميل، وعند غيابه باسمه إن كان فريدًا */
    /* الشجرة محفوظة في السحابة أسبوعًا: عميل أُنشئ بعدها لا يظهر فيها، فإن غاب حسابه أعدنا جلبها من أساس مرة واحدة */
    const find = ch => { const leaf = (ch || []).filter(a => a[3] === 1), byNo = c.accNo != null ? leaf.filter(a => String(a[0]) === String(c.accNo)) : [], byNm = byNo.length ? [] : leaf.filter(a => a[1] === c.name); return byNo.length === 1 ? byNo[0] : byNm.length === 1 ? byNm[0] : null; };
    let ch = await accLoad(), hit = find(ch); if (!hit) { ch = await accLoad(true) || ch; hit = find(ch); }
    if (hit && hit[6] != null) c.acc = hit[6];
    else return !ch ? 'تعذر تحميل شجرة الحسابات: ' + (ACC.err || '') : hit ? 'شجرة الحسابات لا تحمل معرّف هذا الحساب، فلا يمكن جلب كشفه.' : 'لم أجد حساب هذا العميل في شجرة الحسابات' + (c.accNo != null ? ' (رقم الحساب ' + c.accNo + ')' : ' ولا يوجد رقم حساب له في تقرير الذمم') + '.';
  }
  return '';
}
async function stmBuild(c, fresh) {
  const er = await custAcc(c); if (er) return { err: er };
  const r = !fresh && STM.raw && STM.raw.id === String(c.id) ? STM.raw.r : await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'statement', accountCardIds: [String(c.acc)] }) });
  STM.raw = { id: String(c.id), r };
  if (fresh) stmDbg(r);
  const rows = (r && r.rows) || [], bal = rows.reduce((s, x) => s + (+x.debit || 0) - (+x.credit || 0), 0);
  if (!rows.length || Math.abs(bal - c.balance) > 0.05) return { err: `لم يطابق رصيد الكشف (${stkNf(bal)}) رصيد العميل في الذمم (${stkNf(c.balance)})، فلن أعرض الكشف حتى لا يُعرض حساب خاطئ. أرسل لي هذا: رقم الحساب ${c.acc}، والحقول: ${((r && r.keys) || []).join('، ')}` };
  const today = RC.asOf || new Date().toISOString().slice(0, 10), k = rcStmtCalc(rows, today);
  /* المتأخر يُقاس بمدة سداد هذا العميل نفسه (لا برقم ثابت)، وهي المدة نفسها التي يقوم عليها جدول فواتير تجاوزت الحد */
  const tm = rcTermOf(c.id), ov = k.openInv.filter(v => v.first || (v.age != null && v.age > tm.days)), ovTl = ov.reduce((t, v) => t + v.left, 0), od = ovTl, tl = k.openInv.reduce((s, v) => s + v.left, 0);
  const old = k.openInv.reduce((m, v) => (v.age != null && v.age > m ? v.age : m), 0);
  /* قراءة سريعة: كل سطر يُحسب من الكشف وحده، وتظهر الأسطر التي تنطبق على هذا العميل فقط */
  const rd = [];
  if (c.balance <= 0.004) rd.push('لا ذمة على هذا العميل حاليًا.');
  else {
    rd.push(od > 0 ? `منها ${stkNf(od)} متأخرة عن مدة سداده (${tm.days} يومًا)، وأقدم فاتورة مفتوحة عمرها ${old} يومًا.` : `لا يوجد متأخر عن مدة سداده (${tm.days} يومًا)، وأقدم فاتورة مفتوحة عمرها ${old} يومًا.`);
    if (k.avg != null && old > k.avg + 15) rd.push(`عادته أن يسدّد خلال ${k.avg} يومًا، وأقدم فاتورة مفتوحة تجاوزتها بـ ${old - k.avg} يومًا.`);
  }
  rd.push(k.last ? `آخر سند قبض ${stkNf(k.last.amt)}${k.last.date ? ' بتاريخ ' + k.last.date + ' (قبل ' + Math.max(0, rcDays(k.last.date, today)) + ' يومًا)' : ''}.` : 'لا يوجد سند قبض له منذ بداية السنة المالية.');
  if (c.limit > 0) rd.push(rcOver(c) ? `تجاوز حد الائتمان (${stkNf(c.limit)}) بمقدار ${stkNf(c.balance - c.limit)}.` : `المتاح من حد الائتمان (${stkNf(c.limit)}): ${stkNf(c.limit - c.balance)}.`);
  const sum = `<div class="stk-sum"><div><span>الرصيد</span><b>${stkNf(c.balance)}</b></div><div><span>متأخر عن مدته</span><b class="${od ? 'stk0' : ''}">${stkNf(od)}</b><small class="mut">مدة سداده ${tm.days} يومًا${tm.def ? ' (افتراضية)' : ''}</small></div><div><span>آخر سند قبض</span><b>${k.last ? stkNf(k.last.amt) : '—'}</b>${k.last && k.last.date ? `<small class="mut">${esc(k.last.date)}</small>` : ''}</div><div><span>متوسط أيام السداد</span><b>${k.avg == null ? '—' : k.avg + ' يومًا'}</b>${k.n ? `<small class="mut">من ${k.n} فاتورة مسدّدة</small>` : ''}</div></div><ul class="stm-rd">${rd.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  /* حركة الحساب كلها بالترتيب الزمني كما في أساس، مع الرصيد الجاري بعد كل حركة */
  const rng = STM.id === String(c.id) ? { from: STM.from || '', to: STM.to || '' } : { from: stmDef(), to: '' }, mov = stmMov(rows, rng.from, rng.to), per = mov.filter(x => x.date || x.doc || x.no), tot = { dr: per.reduce((s, x) => s + (+x.debit || 0), 0), cr: per.reduce((s, x) => s + (+x.credit || 0), 0), bal: 0 };
  let run = 0;
  const mvRows = mov.map(x => { run += (+x.debit || 0) - (+x.credit || 0); const rc = /قبض/.test(x.doc || ''), op = !x.date && !x.doc && !x.no; return `<tr><td style="white-space:nowrap;width:1%">${esc(x.date || '—')}</td><td>${op ? '<span class="mut">رصيد سابق</span>' : rc ? '<b>' + esc(x.doc) + '</b>' : esc(x.doc || '')}</td><td style="white-space:nowrap;min-width:72px">${esc(String(x.no == null ? '' : x.no))}</td><td>${esc(x.note || '')}</td><td>${x.debit ? stkNf(x.debit) : '<span class="mut">—</span>'}</td><td>${x.credit ? '<b>' + stkNf(x.credit) + '</b>' : '<span class="mut">—</span>'}</td><td>${stkNf(run)}</td></tr>`; }).join('');
  tot.bal = run;
  const rngBar = `<div class="stm-rng"><label>من تاريخ<input type="date" id="stm-from" value="${esc(rng.from)}" max="${esc(today)}"></label><label>إلى تاريخ<input type="date" id="stm-to" value="${esc(rng.to)}" max="${esc(today)}"></label>${rng.from || rng.to ? '<button type="button" class="btn sm" data-stm="rngclr">كل السنة المالية</button>' : ''}<label class="stm-chk"><input type="checkbox" id="stm-inv"${STM.inv === false ? '' : ' checked'}>إدراج جدول فواتير تجاوزت الحد في الكشف</label></div>`;
  const mv = `${rngBar}<p class="mut" style="margin:6px 0 4px">حركة الحساب (${mov.length}) · ${stmRngTxt(rng.from, rng.to)}</p><div class="tw"><table class="cu-t"><thead><tr><th style="width:1%">التاريخ</th><th>المستند</th><th style="white-space:nowrap">الرقم</th><th>البيان</th><th>مدين</th><th>دائن</th><th>الرصيد</th></tr></thead><tbody>${mvRows}</tbody></table></div>${rng.from || rng.to ? `<p class="mut" style="margin:6px 0 0">إجمالي المدين <b>${stkNf(tot.dr)}</b> · إجمالي الدائن <b>${stkNf(tot.cr)}</b> · الرصيد في نهاية الفترة <b>${stkNf(tot.bal)}</b></p>` : ''}`;
  const body = ov.map(v => `<tr><td>${esc(v.date || '—')}</td><td>${esc(String(v.no || v.name || ''))}</td><td>${stkNf(v.amt)}</td><td>${stkNf(v.amt - v.left)}</td><td><b>${stkNf(v.left)}</b></td><td>${v.age == null ? '<span class="mut">—</span>' : `<span class="${rcAgeCls(v.age)}">${v.age} يومًا</span>`}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">لا توجد فواتير تجاوزت الحد.</td></tr>';
  return { html: `${sum}<p class="mut" style="margin:10px 0 4px">فواتير تجاوزت الحد (${ov.length}) · الإجمالي ${stkNf(ovTl)} · الحد ${tm.days} يومًا${tm.def ? ' (افتراضي)' : ''} · تُسوّى السندات على الأقدم أولًا كما في أساس</p><div class="tw"><table class="cu-t"><thead><tr><th>التاريخ</th><th>الفاتورة</th><th>المبلغ</th><th>المسدَّد</th><th>الباقي</th><th>العمر</th></tr></thead><tbody>${body}</tbody></table></div>${mv}${r.truncated ? '<p class="note">القراءة توقفت قبل نهاية الكشف.</p>' : ''}`, doc: { rows: mov, openInv: ov, od, tl: ovTl, term: tm.days, today, from: rng.from, to: rng.to, tot } };
}
function stmList() {
  const q = STM.q.trim().toLowerCase(), all = RC.rows.slice().sort((a, b) => b.balance - a.balance);
  const list = (q ? all.filter(c => ((c.no || '') + ' ' + (c.name || '') + ' ' + (c.mobile || '')).toLowerCase().includes(q)) : all.filter(c => c.balance > 0)).slice(0, q ? 30 : 12);
  const cap = q ? `نتائج البحث (${list.length})` : 'أعلى الأرصدة على العملاء';
  if (!list.length) return `<p class="mut" style="margin:8px 2px">${q ? 'لا يوجد عميل مطابق.' : 'لا توجد أرصدة على العملاء.'}</p>`;
  return `<p class="mut" style="margin:8px 2px">${cap}</p><div class="tw"><table class="cu-t rc-sticky"><thead><tr><th>الرقم</th><th>العميل</th><th>الجوال</th><th>الرصيد</th><th>آخر دفعة</th><th></th><th></th></tr></thead><tbody>${list.map(c => { const a = RC.age.map[c.id]; return `<tr class="${String(c.id) === STM.id ? 'on' : ''}"><td>${esc(String(c.no == null ? '' : c.no))}</td><td>${esc(c.name || '')}${rcOver(c) ? '<div><span class="asb bad">تجاوز حد الائتمان</span></div>' : ''}</td><td>${esc(c.mobile || '')}</td><td class="${c.balance > 0 ? 'stk0' : ''}"><b>${stkNf(c.balance)}</b></td><td>${a && a.lastDate ? `<span dir="ltr">${esc(String(a.lastDate).slice(0, 10))}</span>${a.days != null ? '<br><span class="mut">قبل ' + a.days + ' يومًا</span>' : ''}` : `<span class="mut">${RC.age.done ? 'لا سند قبض' : '…'}</span>`}</td><td>${c.mobile && c.balance > 0 ? waBtn(c.id) : ''}</td><td><button type="button" class="stm-go" data-stm="pick" data-id="${esc(String(c.id))}">عرض الكشف</button></td></tr>`; }).join('')}</tbody></table></div>`;
}
function stmView() {
  if (!STM.id) return '';
  const c = RC.rows.find(x => String(x.id) === STM.id); if (!c) return '';
  const h = `<div class="stm-h"><h3>${esc(c.name || '')}</h3>${c.balance > 0 ? `${waBtn(c.id)}` : ''}<button type="button" class="btn sm" data-stm="pick" data-id="${esc(String(c.id))}"${STM.busy ? ' disabled' : ''}>تحديث الكشف</button></div>`;
  if (STM.res && STM.res.doc) return h.replace('</div>', `<button type="button" class="btn sm" data-stm="pdf" ${STM.pdf ? 'disabled' : ''}>${STM.pdf ? 'جارٍ التجهيز…' : 'تنزيل PDF'}</button></div>`) + STM.res.html;
  if (STM.busy) return h + '<p class="sub">جارٍ جلب كشف الحساب من أساس…</p>';
  return h + (STM.res && STM.res.err ? `<p class="note">${esc(STM.res.err)}</p>` : (STM.res && STM.res.html) || '');
}
function stmDlg() {
  let d = document.getElementById('stm-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'stm-d'; d.style.width = 'min(980px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-stmx]')) d.close(); }); }
  d.innerHTML = '<div class="h"><b>كشف الحساب</b><button type="button" class="btn sm" data-stmx="1">إغلاق</button></div><div class="b" style="padding:12px 18px"><div id="stm-view"></div></div>'; if (!d.open) d.showModal(); return d;
}
const stmDraw = () => { const v = document.getElementById('stm-view'); if (v) v.innerHTML = stmView(); const l = document.getElementById('stm-list'); if (l) l.innerHTML = stmList(); };
async function stmPick(id) {
  const c = RC.rows.find(x => String(x.id) === String(id)); if (!c || STM.busy) return;
  if (STM.id !== String(id)) { STM.from = stmDef(); STM.to = ''; STM.raw = null; }
  STM.id = String(id); STM.busy = true; STM.res = null; stmDlg(); stmDraw();
  try { STM.res = await stmBuild(c, true); } catch (e) { STM.res = { err: e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب كشف الحساب من أساس: ' + ((e && e.message) || '') }; }
  STM.busy = false; stmDraw();
}
async function stmRange() {
  const c = RC.rows.find(x => String(x.id) === STM.id); if (!c || STM.busy || !STM.res || !STM.res.doc) return;
  STM.out = null;
  try { STM.res = await stmBuild(c, false); } catch (e) { toast('تعذر تطبيق الفترة على الكشف.'); }
  stmDraw();
}
document.addEventListener('change', e => {
  const i = e.target.id; if (i === 'stm-inv') { STM.inv = e.target.checked; return; } if (i !== 'stm-from' && i !== 'stm-to') return;
  const f = i === 'stm-from' ? e.target.value : STM.from, t = i === 'stm-to' ? e.target.value : STM.to;
  if (f && t && f > t) { toast('تاريخ البداية يجب ألا يتجاوز تاريخ النهاية.'); e.target.value = i === 'stm-from' ? STM.from : STM.to; return; }
  STM.from = f; STM.to = t; stmRange();
});
function viewAsasStmt() {
  const head = '<h2>كشف الحساب <span class="asb eq">تجريبي</span></h2>';
  if (!asasPg('asas-stmt')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  if (RC.err) return head + `<p class="note">${esc(RC.err)}</p><button class="btn" data-rc="reload">إعادة المحاولة</button>`;
  if (!RC.loaded) { rcLoad(); return head + '<p class="sub">جارٍ جلب العملاء من أساس…</p>'; }
  if (!RC.age.done && !RC.age.busy && !RC.age.err) rcAgeLoad();
  stmProbe();
  return head + `<p class="sub">قراءة فقط من أساس (حساب التجربة)، حتى تاريخ ${esc(RC.asOf)}. الكشف لا يُعرض إلا إذا طابق رصيده رصيد العميل في الذمم.</p><div class="tool"><div class="grow"><input id="stm-q" type="search" placeholder="ابحث برقم العميل أو اسمه أو جواله" autocomplete="off" value="${esc(STM.q)}" aria-label="بحث عن عميل"></div></div><div id="stm-list">${stmList()}</div>`;
}
document.addEventListener('click', e => { const t = e.target.closest('[data-stm="pick"]'); if (t) stmPick(t.dataset.id); if (e.target.closest('[data-stm="pdf"]')) stmPdf(); if (e.target.closest('[data-stm="rngclr"]')) { STM.from = STM.to = ''; stmRange(); } if (e.target.closest('[data-stm="save"]') && STM.out) { dlSaveDevice(STM.out); appDl(STM.out.blob, STM.out.name); } });
document.addEventListener('input', e => { if (e.target.id === 'stm-q') { STM.q = e.target.value; const l = document.getElementById('stm-list'); if (l) l.innerHTML = stmList(); } });
/* تحليل التحصيل فوق سندات القبض: (1) التحصيل بالأرقام وطرق الدفع، (2) العملاء الصامتون (عليهم رصيد ولا سند منذ مدة)، (3) سلوك السداد لكل عميل. الأرقام تُحسب هنا من بيانات أساس المقروءة ولا تُخمَّن */
const rcAvg = a => a.reduce((x, y) => x + y, 0) / a.length;
const rcPayName = n => (/كاش|نقد/.test(n || '') ? 'نقدي' : String(n || '').trim() || 'غير محدد');
function rcTrend(sp) {
  if (!sp || sp.length < 4) return null;
  const h = Math.floor(sp.length / 2), d = rcAvg(sp.slice(-h)) - rcAvg(sp.slice(0, h));
  const a = Math.round(rcAvg(sp.slice(0, h))), b = Math.round(rcAvg(sp.slice(-h)));
  return d > 7 ? { t: 'يتأخر أكثر', c: 'asb bad', a, b } : d < -7 ? { t: 'يتحسّن', c: 'asb ok', a, b } : { t: 'ثابت', c: 'mut', a, b };
}
/* تصنيف سلوك السداد بالنسبة إلى حدّ العميل نفسه (مدة استحقاق فواتيره الآجلة في أساس؛ وإن لم تُقرأ فالحدّ الافتراضي): منتظم ضمن الحدّ، متأخر حتى مهلة بعده، وما فوق ذلك متأخر جدًا */
const RC_TERM_DEF = 60, RC_TERM_GRACE = 30;
const RC_BEH_NAMES = [{ t: 'منتظم', c: 'asb ok' }, { t: 'متأخر', c: 'asb eq' }, { t: 'متأخر جدًا', c: 'asb bad' }];
const rcTermOf = id => { const k = RCM.terms[id]; return k && k.days > 0 ? { days: k.days, def: false } : { days: RC_TERM_DEF, def: true, raw: k && k.raw }; };
const rcBehCls = (avg, term) => RC_BEH_NAMES[avg <= term ? 0 : avg <= term + RC_TERM_GRACE ? 1 : 2];
/* مدة الاستحقاق من حقول بطاقة العميل: رقم صريح في حقل اسمه days، أو نص مثل «أربعة أيام» أو «60 يومًا» أو «ثلاثة أشهر». لا يُؤخذ رقم مجرد من حقل معرّف */
function rcArDays(t) {
  t = String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); const mo = /شهر|اشهر|شهور/.test(t);
  const m = /(\d+)/.exec(t); if (m) return +m[1] * (mo ? 30 : 1);
  const W = [['خمسه واربعين', 45], ['خمسه واربعون', 45], ['خمسه عشر', 15], ['ستين', 60], ['ستون', 60], ['تسعين', 90], ['تسعون', 90], ['ثلاثين', 30], ['ثلاثون', 30], ['عشرين', 20], ['عشرون', 20], ['اربعين', 40], ['اربعون', 40], ['خمسين', 50], ['خمسون', 50], ['سبعين', 70], ['سبعون', 70], ['ثمانين', 80], ['ثمانون', 80], ['مائه', 100], ['مئه', 100], ['ثلاثه', 3], ['اربعه', 4], ['خمسه', 5], ['سته', 6], ['سبعه', 7], ['ثمانيه', 8], ['تسعه', 9], ['عشره', 10], ['يومان', 2], ['يومين', 2], ['اسبوعين', 14], ['اسبوع', 7], ['شهرين', 60], ['شهران', 60], ['شهر', 30], ['يوم', 1]];
  W.sort((a, b) => b[0].length - a[0].length); const h = W.find(x => t.includes(x[0])); if (!h) return null;
  return h[1] * (mo && h[1] < 30 ? 30 : 1);
}
function rcTermParse(f) {
  let days = null; const raw = [];
  for (const [k, v] of Object.entries(f || {})) {
    let tx = ''; if (typeof v === 'string') { tx = v; try { const o = JSON.parse(v); if (o && typeof o === 'object') tx = Object.entries(o).filter(([a, b]) => /name|text|title|label|display/i.test(a) && typeof b === 'string').map(x => x[1]).join(' '); } catch (_) { } }
    else if (typeof v === 'number') tx = /days?$/i.test(k) ? String(v) : '';
    raw.push(k.split('.').pop() + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 60));
    if (days == null && tx) { const d = rcArDays(tx); if (d > 0 && d <= 730) days = d; }
  }
  return { days, raw: raw.slice(0, 4).join(' · ') };
}
/* حدّ استحقاق كل عميل عليه رصيد: قراءة فقط من بطاقته في أساس، يُحفظ في السحابة أسبوعًا، وبحدّ 20 عميلًا في كل مرة */
async function rcTermLoad(run) {
  const B = RC.take.beh, todo = RC.rows.filter(c => c.balance > 0.005 && B.map[c.id] && (!RCM.terms[c.id] || Date.now() - RCM.terms[c.id].t > 7 * 864e5)).slice(0, 20);
  let i = 0;
  for (const c of todo) {
    if (RC.take.beh !== run) return;
    try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'customer-terms', id: String(c.id) }) }); const p = rcTermParse(r && r.fields); rcCachePut('terms', c.id, { t: Date.now(), days: p.days, raw: p.raw }); }
    catch (e) { if (e && e.status === 403) return; }
    if (++i % 4 === 0 && rcPg()) rcRecFill();
  }
  if (i && rcPg()) rcRecFill();
}
function rcTakeNums() {
  const t = RC.asOf || new Date().toISOString().slice(0, 10), rs = RC.rec.rows.map(rcRecF), sum = a => a.reduce((s, x) => s + x.amt, 0);
  const day = rs.filter(x => x.date === t), wk = rs.filter(x => x.date && rcDays(x.date, t) >= 0 && rcDays(x.date, t) <= 6), mo = rs.filter(x => x.date.slice(0, 7) === t.slice(0, 7));
  return { t, day, wk, mo, d: sum(day), w: sum(wk), m: sum(mo), due: RC.rows.reduce((s, c) => s + (c.balance > 0 ? c.balance : 0), 0) };
}
/* إشارات التحصيل لكل عميل عليه رصيد: تُحسب من أرقام أساس المقروءة (أعمار الديون وكشف الحساب) ولا تُخمَّن. تغذّي «خطة اليوم» و«الإنذار المبكر» ومدخلات بصير */
/* حدود التحليل في مكان واحد: لا رقم مكتوب داخل المنطق، وكل عميل جديد يدخل التحليل تلقائيًا بمدته وسجله هو */
const RC_CFG = { silent: 30, nearLimit: 0.85, minPaid: 3, soon: 7, horizon: 30, planMax: 10, warnMax: 8 };
function rcSig(c) {
  const a = RC.age.map[c.id], m = (RC.take.beh.map || {})[c.id], term = rcTermOf(c.id).days, tr = m ? rcTrend(m.spans) : null, inv = (m && m.inv) || [];
  const late = inv.reduce((s, x) => s + (x[0] != null && x[0] > term ? x[1] : 0), 0), old0 = inv.reduce((mx, x) => (x[0] != null && x[0] > mx ? x[0] : mx), 0), ab = a ? (a.open > 0.005 ? 365 : a.p[3] > 0.005 ? 120 : a.p[2] > 0.005 ? 90 : a.p[1] > 0.005 ? 60 : a.p[0] > 0.005 ? 30 : 0) : 0, old = Math.max(old0, ab);
  return { c, a, m: m || null, tr, term, late, old, silent: a ? a.days : null, worse: !!(tr && tr.c === 'asb bad'), over: rcOver(c), near: c.limit > 0 && !rcOver(c) && c.balance >= c.limit * RC_CFG.nearLimit, fresh: !(a && a.lastDate) && old <= term };
}
/* خطة اليوم: من نتصل به أو نراسله الآن. النقاط من التأخر عن مدة العميل نفسه والصمت وتراجع سلوكه وتجاوز حد الائتمان، وتُضرب في حجم الرصيد */
function rcPlan() {
  const out = [];
  for (const c of RC.rows) {
    if (!(c.balance > 0.005)) continue;
    const g = rcSig(c), why = []; let p = 0;
    if (g.late > 0) { p += 3 * Math.min(1, g.late / c.balance); why.push(`متأخر عن مدته (${g.term} يومًا): ${stkNf(g.late)}`); }
    if (!g.fresh && (g.silent == null || g.silent > RC_CFG.silent)) { p += Math.min(g.silent == null ? 180 : g.silent, 180) / 60; why.push(g.silent == null ? 'لا سندات قبض له' : `لم يسدّد منذ ${g.silent} يومًا`); }
    if (g.worse) { p += 1; why.push('صار يتأخر أكثر من السابق'); }
    if (g.over) { p += 1; why.push('تجاوز حد الائتمان'); }
    if (p > (g.worse ? 1 : 0)) out.push({ c, a: g.a, d: g.silent, g, why, score: c.balance * (1 + p), act: g.over || g.late > c.balance * 0.5 || g.silent == null || g.silent > 60 ? 'call' : 'message' });
  }
  return out.sort((x, y) => y.score - x.score);
}
/* الإنذار المبكر: عملاء ما زالوا ضمن مدتهم ولم يصمتوا، لكن مؤشراتهم تتغير. تذكير لطيف الآن أيسر من تحصيل متأخر لاحقًا */
function rcWarn() {
  const out = [];
  for (const c of RC.rows) {
    if (!(c.balance > 0.005)) continue;
    const g = rcSig(c); if (g.fresh || g.silent == null || g.silent > RC_CFG.silent || g.late > 0 || g.over) continue;
    const why = []; let p = 0;
    if (g.worse) { p++; why.push(`كان يسدّد خلال ${g.tr.a} يومًا وصار ${g.tr.b}`); }
    if (g.m && g.m.avg != null && g.old > g.m.avg + 10) { p++; why.push(`أقدم فاتورة مفتوحة عمرها ${g.old} يومًا وعادته ${g.m.avg}`); }
    if (g.near) { p++; why.push(`بلغ ${Math.round(c.balance / c.limit * 100)}% من حد الائتمان`); }
    if (p) out.push({ c, why, score: c.balance * p });
  }
  return out.sort((x, y) => y.score - x.score);
}
/* توقّع التحصيل: لكل فاتورة مفتوحة، موعدها المتوقع = عمرها الآن + (عادة العميل في السداد − عمرها). يُحسب من أرقام الكشف فقط ولا يُؤخذ إلا لعميل له 3 فواتير مسدّدة فأكثر؛ وما تجاوز عادته يُعرض منفصلًا لأنه لا يصح توقّعه */
function rcForecast() {
  const out = { d7: 0, d30: 0, behind: 0, noHist: 0, rows: [], n: 0 };
  for (const c of RC.rows) {
    if (!(c.balance > 0.005)) continue;
    const m = (RC.take.beh.map || {})[c.id], inv = (m && m.inv) || [];
    if (!m || m.avg == null || m.n < RC_CFG.minPaid || !inv.length) { out.noHist += c.balance; continue; }
    let a7 = 0, a30 = 0, bh = 0, nx = null;
    for (const [age, left] of inv) {
      if (age == null) { bh += left; continue; }
      const rem = m.avg - age;
      if (rem < 0) bh += left; else { if (rem <= RC_CFG.soon) a7 += left; if (rem <= RC_CFG.horizon) a30 += left; if (rem <= RC_CFG.horizon && (nx == null || rem < nx)) nx = rem; }
    }
    const cap = v => Math.min(v, c.balance);
    a7 = cap(a7); a30 = cap(a30); bh = cap(bh); out.d7 += a7; out.d30 += a30; out.behind += bh; out.n++;
    if (a30 > 0) out.rows.push({ c, a7, a30, nx, avg: m.avg });
  }
  out.rows.sort((x, y) => x.nx - y.nx || y.a30 - x.a30);
  return out;
}
/* بصير: لقطة وقائع موحّدة يحسبها التطبيق (لا أرقام من بصير) تغذّي الملخص الأسبوعي والمحادثة الحرة. لا اسم شركة ولا نظام محاسبي فيها */
const rcBasErr = e => e && e.status === 403 ? 'هذا القسم لحساب المالك أو لمن مُنح صلاحية «بصير».' : e && e.code === 'credits' ? 'رصيد خدمة بصير غير كافٍ.' : e && e.code === 'busy' ? 'خدمة بصير مشغولة الآن، أعد المحاولة بعد قليل.' : 'تعذرت استشارة بصير: ' + ((e && e.message) || '');
const rcBasPost = body => cloud.http('/functions/v1/basir', { method: 'POST', body: JSON.stringify({ ...body, company: basirCtx() }) });
function rcFacts() {
  const t = RC.asOf || new Date().toISOString().slice(0, 10), rs = RC.rec.rows.map(rcRecF), wk = rs.filter(x => x.date && rcDays(x.date, t) >= 0 && rcDays(x.date, t) <= 6);
  const owing = RC.rows.filter(c => c.balance > 0.005), fc = rcForecast(), bh = RC.take.beh.map || {};
  const trOf = id => { const m = bh[id], tr = m ? rcTrend(m.spans) : null; return tr ? (tr.c === 'asb bad' ? 'worse' : tr.c === 'asb ok' ? 'better' : 'steady') : null; };
  const cus = owing.slice().sort((a, b) => b.balance - a.balance).slice(0, 30).map(c => { const g = rcSig(c); return { id: String(c.id), name: c.name || '', balance: c.balance, limit: c.limit || null, overLimit: g.over, silentDays: g.silent, avgPayDays: g.m ? g.m.avg : null, trend: trOf(c.id), oldestOpenDays: g.old || null, termDays: g.term }; });
  return {
    asOf: t, totals: { customersOwing: owing.length, balance: owing.reduce((s, c) => s + c.balance, 0), overLimit: owing.filter(rcOver).length },
    week: { collected: wk.reduce((s, x) => s + x.amt, 0), receipts: wk.length },
    forecast: { next7: fc.d7, next30: fc.d30, beyondHabit: fc.behind, noHistory: fc.noHist },
    plan: rcPlan().slice(0, 10).map(x => ({ id: String(x.c.id), name: x.c.name || '', balance: x.c.balance, why: x.why })),
    warnings: rcWarn().slice(0, 8).map(x => ({ id: String(x.c.id), name: x.c.name || '', balance: x.c.balance, why: x.why })),
    improved: owing.filter(c => trOf(c.id) === 'better').slice(0, 8).map(c => ({ id: String(c.id), name: c.name || '' })),
    worsened: owing.filter(c => trOf(c.id) === 'worse').slice(0, 8).map(c => ({ id: String(c.id), name: c.name || '' })),
    customers: cus
  };
}
/* الملخص الأسبوعي: يُولَّد تلقائيًا مرة في الأسبوع ويُحفظ في السحابة (acx) فلا يُستهلك رصيد بصير عند كل فتح */
RC.dig = { busy: false, err: '', res: null, wk: '' };
const rcWeekKey = () => 'w' + Math.floor(Date.parse(RC.asOf || new Date().toISOString().slice(0, 10)) / 6048e5);
async function rcDigLoad() {
  const D = RC.dig; if (D.busy || !asasBas() || !RC.age.done || !RC.take.beh.done) return; const k = rcWeekKey();
  if (D.res && D.wk === k) return;
  if (RCM.dig[k]) { D.res = RCM.dig[k]; D.wk = k; if (rcPg()) rcDigFill(); return; }
  D.busy = true; D.err = ''; const fill = () => { if (rcPg()) rcDigFill(); }; fill();
  try { const r = await rcBasPost({ mode: 'digest', facts: rcFacts() }); if (r && r.summary) { D.res = { summary: r.summary, priorities: r.priorities || [] }; D.wk = k; rcCachePut('dig', k, D.res); } else D.err = 'لم يصل ملخص من بصير.'; }
  catch (e) { D.err = rcBasErr(e); }
  D.busy = false; fill();
}
/* نوافذ بصير: ملخص الأسبوع ومحادثته، بهوية بصير (شارته وألوانه). الأزرار في أعلى «التقارير المالية» والمحتوى في نافذة */
function bsrDlg(html, w) {
  let d = document.getElementById('bsr-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'bsr-d'; d.className = 'bsr-dlg'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-bsrx]')) d.close(); }); d.addEventListener('close', () => { d.dataset.k = ''; }); }
  d.style.width = 'min(' + (w || 640) + 'px,calc(100% - 24px))'; d.innerHTML = html; if (!d.open) d.showModal(); return d;
}
const bsrHead = (t, sub, st) => `<div class="bsr-h">${bsrIco(st || 'idle')}<div class="tx"><b>بصير</b><span>${esc(t)}${sub ? ' · ' + esc(sub) : ''}</span></div><button type="button" class="btn sm" data-bsrx="1">إغلاق</button></div>`;
/* عنوان قسم موحّد في التقارير المالية: عنوان واضح بشريط لون خاص بكل قسم، وعدّادات، وسطر شرح */
const rcSec = (k, t, meta, d) => `<div class="rc-sec ${k}"><div class="rc-sh"><h3>${t}</h3>${(meta || []).map(m => `<span class="rc-m">${m}</span>`).join('')}</div>${d ? `<p class="rc-d">${d}</p>` : ''}</div>`;
const rcBsrBar = () => asasBas() ? `<div class="bsr-bar"><button class="btn bsr-btn" type="button" data-rc="bsrdig">${bsrIco(RC.dig.busy ? 'think' : 'idle')}ملخّص الأسبوع</button><button class="btn bsr-btn" type="button" data-rc="bsrchat">${bsrIco('hello')}اسأل بصير</button></div>` : '';
const rcDigFill = () => { const d = document.getElementById('bsr-d'); if (d && d.open && d.dataset.k === 'dig') d.innerHTML = rcDigDlg(); };
function rcDigDlg() {
  const D = RC.dig, nm = id => { const c = RC.rows.find(x => String(x.id) === String(id)); return c; };
  let body;
  if (D.res) body = `<div class="by-bz"><div class="tx"><span style="opacity:1;font-size:15px;line-height:2">${esc(D.res.summary)}</span></div></div><p class="sub" style="margin:14px 2px 6px"><b>أولويات هذا الأسبوع</b></p>${D.res.priorities.map((p, i) => { const c = p.id ? nm(p.id) : null; return `<div class="bsr-pr"><span class="n">${i + 1}</span><div class="tx">${c ? `<b>${esc(c.name || '')}</b> <span class="mut">· ${stkNf(c.balance)} ${esc(basirCtx().currency || '')}</span>` : ''}<div>${esc(p.text)}</div></div>${c && c.mobile ? `${waBtn(c.id)}` : ''}</div>`; }).join('')}<p class="mut" style="margin:12px 2px 0;font-size:12px">يُعدّ تلقائيًا مرة في الأسبوع من أرقام أساس حتى ${esc(RC.asOf || '')}. الأرقام يحسبها التطبيق وبصير يصيغ ويرتّب فقط.</p>`;
  else if (D.err) body = `<p class="note">${esc(D.err)}</p>`;
  else body = `<div class="bsr-wait">${bsrIco('think')}<span>${RC.age.done && RC.take.beh.done ? 'بصير يعدّ الملخص…' : 'ينتظر اكتمال تحليل الذمم…'}</span></div>`;
  return bsrHead('ملخّص الأسبوع', '', D.busy ? 'think' : D.res ? 'done' : 'idle') + `<div class="b bsr-b">${body}</div>`;
}
function rcDigOpen() { const d = bsrDlg(rcDigDlg(), 620); d.dataset.k = 'dig'; rcDigLoad(); }
/* محادثة حرة مع بصير: تُرسَل معها لقطة الوقائع الحالية، والمحادثة في الذاكرة فقط (لا حفظ على الجهاز) */
RC.chat = { msgs: [], busy: false, err: '', draft: '' };
const RC_CHAT_Q = ['من أهم عميل أتصل به اليوم ولماذا؟', 'كم أتوقع أن أحصّل خلال 30 يومًا؟', 'من العملاء الذين ساء سلوكهم في السداد؟'];
function rcChatLog() {
  const C = RC.chat;
  const ms = C.msgs.map((m, mi) => m.live && !m.text ? '' : m.role === 'user' ? `<div class="bsr-m u">${esc(m.text)}</div>` : `<div class="bsr-m a">${bsrIco('idle')}<div class="tx">${esc(m.text)}${m.edit ? rcEditHtml(m, mi) : ''}${(m.ids || []).map(id => { const c = RC.rows.find(x => String(x.id) === String(id)); return c ? `<div class="bsr-c"><b>${esc(c.name || '')}</b> <span class="mut">${stkNf(c.balance)}</span>${c.mobile ? ` <button type="button" class="btn sm" data-rc="wa" data-id="${esc(String(id))}" title="رسالة تحصيل عبر واتساب" aria-label="رسالة تحصيل عبر واتساب">${WA_ICO}</button>` : ''}</div>` : ''; }).join('')}</div></div>`).join('');
  const hi = C.msgs.length ? '' : `<div class="bsr-m a">${bsrIco('hello')}<div class="tx">أهلًا، أنا بصير. اسألني عن العملاء والتحصيل وأجيبك من أرقام أساس الظاهرة هنا، ولا أخمّن.<div class="bsr-q">${rcChatTop().map(q => `<button type="button" class="btn sm" data-rc="bsrq" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div></div>`;
  return hi + ms + (C.busy && !(C.msgs.length && C.msgs[C.msgs.length - 1].live && C.msgs[C.msgs.length - 1].text) ? `<div class="bsr-m a">${bsrIco('think')}<div class="tx mut">بصير يكتب…</div></div>` : '') + (C.err ? `<p class="note">${esc(C.err)}</p>` : '');
}
function rcChatDlg() { return bsrHead('محادثة', '', RC.chat.busy ? 'think' : 'idle') + `<div class="b bsr-b"><div id="bsr-log">${rcChatLog()}</div></div><div class="bsr-in"><input id="rc-chat-q" type="text" maxlength="300" placeholder="اكتب سؤالك لبصير" autocomplete="off" value="${esc(RC.chat.draft)}" aria-label="سؤال لبصير"><button type="button" class="btn primary" data-rc="chat">أرسل</button></div>`; }
function rcChatOpen() { const d = bsrDlg(rcChatDlg(), 620); d.dataset.k = 'chat'; bsrDown(); const i = document.getElementById('rc-chat-q'); if (i) i.focus(); }
const bsrDown = () => { const b = document.querySelector('#bsr-d .bsr-b'); if (b) b.scrollTop = b.scrollHeight; };
const rcChatFill = () => { const d = document.getElementById('bsr-d'); if (!d || !d.open || d.dataset.k !== 'chat') return; const l = document.getElementById('bsr-log'); if (l) { l.innerHTML = rcChatLog(); bsrDown(); } const h = d.querySelector('.bsr-h svg.bsr'); if (h) h.outerHTML = bsrIco(RC.chat.busy ? 'think' : 'idle'); };
/* بث الجواب: يصل نص بصير كلمة بكلمة؛ وإن تعذّر البث عدنا للطلب العادي */
async function rcBasStream(body, onT) {
  await cloud.fresh(); if (!cloud.sess) throw new Error('auth');
  const ac = new AbortController(), tk = setTimeout(() => ac.abort(), 60000);
  try {
    const r = await fetch(CLOUD.url + '/functions/v1/basir', { method: 'POST', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json', Authorization: 'Bearer ' + cloud.sess.access_token }, body: JSON.stringify({ ...body, company: basirCtx(), stream: true }), signal: ac.signal });
    if (!r.ok) { let j = null; try { j = await r.json(); } catch (_) { } const e = new Error((j && (j.error || j.message)) || ('http ' + r.status)); e.status = r.status; e.code = j && j.code; throw e; }
    if (!r.body || !r.body.getReader) { const e = new Error('nostream'); e.nostream = true; throw e; }
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', full = '';
    for (;;) {
      const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!ln.startsWith('data:')) continue;
        let j = null; try { j = JSON.parse(ln.slice(5)); } catch (_) { continue; }
        if (j.err) throw new Error('تعذر إكمال الجواب'); if (j.t) { full += j.t; onT(full); }
      }
    }
    return full;
  } finally { clearTimeout(tk); }
}
const rcHash = t => { let h = 5381; t = String(t); for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const rcNormAr = t => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?!.,،]/g, ' ').replace(/\s+/g, ' ').trim();
const rcAnsSplit = full => { const p = String(full).split(/\n?\s*IDS:/); return { text: p[0].trim(), ids: (p[1] || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 8) }; };
/* أجوبة فورية للأرقام البسيطة: يحسبها التطبيق نفسه بلا استدعاء النموذج */
function rcInstant(q) {
  const n = rcNormAr(q), f = rcFacts(), cur = basirCtx().currency || '', m = v => stkNf(v) + ' ' + cur;
  if (/(اجمالي|مجموع|كم).*(مديوني|الذمم|الديون|المستحق)/.test(n)) return { text: `إجمالي المديونية ${m(f.totals.balance)} على ${f.totals.customersOwing} من العملاء.`, ids: [] };
  if (/(كم|عدد).*(متجاوز|تجاوز).*(حد|ائتمان)/.test(n)) { const o = f.customers.filter(c => c.overLimit); return { text: `عدد العملاء المتجاوزين لحد الائتمان: ${f.totals.overLimit}.` + (o.length ? ' أبرزهم:' : ''), ids: o.slice(0, 5).map(c => c.id) }; }
  if (/(حصل|تحصيل|سدد|قبض).*(الاسبوع)/.test(n)) return { text: `المحصَّل خلال آخر 7 أيام ${m(f.week.collected)} في ${f.week.receipts} سند.`, ids: [] };
  if (/(توقع|متوقع).*(\b7\b|سبعه|اسبوع)/.test(n)) return { text: `المتوقع تحصيله خلال 7 أيام ${m(f.forecast.next7)}. تقدير من عادة كل عميل وليس وعدًا.`, ids: [] };
  if (/(توقع|متوقع).*(30|ثلاثين|شهر)/.test(n)) return { text: `المتوقع تحصيله خلال 30 يومًا ${m(f.forecast.next30)}، وهناك ${m(f.forecast.beyondHabit)} تجاوز عادة أصحابه فلا يصح توقعه. تقدير وليس وعدًا.`, ids: [] };
  return null;
}
const rcChatTop = () => { const a = Object.values(RCM.asq || {}).filter(x => x && x.q && x.n >= 2).sort((x, y) => y.n - x.n || y.t - x.t).slice(0, 3).map(x => x.q); return a.length ? a.concat(RC_CHAT_Q).slice(0, 3) : RC_CHAT_Q; };
let rcChatRaf = 0;
async function rcChatSend() {
  const C = RC.chat, q = (C.draft || '').trim(); if (C.busy || !q || !asasBas() || !RC.age.done) return;
  const hist = C.msgs.slice(-8).map(m => ({ role: m.role, text: m.text })), nq = rcNormAr(q);
  C.msgs.push({ role: 'user', text: q }); C.draft = ''; C.err = ''; const inp = document.getElementById('rc-chat-q'); if (inp) { inp.value = ''; inp.focus(); }
  const qk = rcHash(nq), cur = RCM.asq[qk]; rcCachePut('asq', qk, { q: (cur && cur.q) || q, n: ((cur && cur.n) || 0) + 1, t: Date.now() });
  const ins = rcInstant(q); if (ins) { C.msgs.push({ role: 'assistant', text: ins.text, ids: ins.ids }); rcChatFill(); return; }
  if (rcIsEdit(nq)) { rcChatEdit(q); return; }
  const facts = rcFacts(), fk = rcHash(JSON.stringify([facts.totals, facts.week, facts.forecast, facts.plan.map(x => x.id + ':' + x.balance)]) + '|' + hist.slice(-2).map(h => h.text).join('|') + '|' + nq);
  const hit = RCM.ans[fk]; if (hit && Date.now() - hit.t < 12 * 864e5) { C.msgs.push({ role: 'assistant', text: hit.text, ids: hit.ids || [] }); rcChatFill(); return; }
  C.busy = true; const msg = { role: 'assistant', text: '', ids: [], live: true }; C.msgs.push(msg); rcChatFill();
  const paint = () => { if (!rcChatRaf) rcChatRaf = requestAnimationFrame(() => { rcChatRaf = 0; rcChatFill(); }); };
  try {
    let full = '';
    try { full = await rcBasStream({ mode: 'ask', question: q, history: hist, facts }, t => { msg.text = t.replace(/\n?\s*IDS:[\s\S]*$/, '').replace(/\n?\s*I(D(S)?)?$/, '').trimEnd(); paint(); }); }
    catch (e) { if (msg.text || !(e && (e.nostream || e.name === 'TypeError'))) throw e; const r = await rcBasPost({ mode: 'ask', question: q, history: hist, facts }); full = ((r && r.answer) || '') + ((r && r.ids && r.ids.length) ? '\nIDS: ' + r.ids.join(',') : ''); }
    const a = rcAnsSplit(full); msg.text = a.text || 'تعذّر تكوين جواب من الأرقام المتاحة.'; msg.ids = a.ids; msg.live = false;
    if (a.text) rcCachePut('ans', fk, { text: a.text, ids: a.ids, t: Date.now() });
  } catch (e) { C.msgs = C.msgs.filter(x => x !== msg); C.err = rcBasErr(e); }
  C.busy = false; rcChatFill();
}
/* تعديل قوالب رسائل التحصيل من المحادثة: بصير يقترح الصياغة فقط، وتُعرض معاينة (قبل/بعد) ولا يُحفظ شيء إلا بعد ضغط «اعتمد» */
const rcIsEdit = nq => /(قالب|قوالب|صياغه الرساله|صياغه رساله|نص الرساله|نص رساله|رساله (التحصيل|الواتس|التذكير|المطالبه))/.test(nq) && /(عدل|غير|بدل|استبدل|اجعل|اضف|احذف|ازل|اختصر|اعد صياغ|اكتب|حسن|خفف|شدد)/.test(nq);
const rcTplAll = () => { const o = {}; RC_TPL_KEYS.forEach(([k]) => { o[k] = rcTplGet(k); }); return o; };
async function rcChatEdit(q) {
  const C = RC.chat; C.busy = true; rcChatFill();
  try {
    if (!RCM.ready) await rcCacheInit();
    const cur = rcTplAll(), r = await rcBasPost({ mode: 'edit', instruction: q, templates: cur, vars: RC_TPL_VARS }), t = {};
    for (const [k] of RC_TPL_KEYS) { const v = r && r.templates && typeof r.templates[k] === 'string' ? r.templates[k].trim() : ''; if (v && v !== cur[k] && (v.match(/\{[^{}]{1,30}\}/g) || []).every(x => RC_TPL_VARS.includes(x))) t[k] = v; }
    const n = Object.keys(t).length;
    C.msgs.push({ role: 'assistant', text: n ? ((r && r.summary) || 'هذا التعديل المقترح على القوالب.') + ' راجع الصياغة ثم اضغط «اعتمد» ليُحفظ.' : ((r && r.summary) || 'لم أجد في القوالب ما يلزم تعديله بهذا الطلب.'), edit: n ? { t, old: cur, st: 'pending' } : null });
  } catch (e) { C.err = rcBasErr(e); }
  C.busy = false; rcChatFill();
}
function rcEditHtml(m, mi) {
  const e = m.edit, ks = RC_TPL_KEYS.filter(([k]) => e.t[k]);
  const body = ks.map(([k, n]) => `<div class="bsr-ed"><b>${esc(n)}</b><div class="o"><span>قبل</span>${esc(e.old[k])}</div><div class="n"><span>بعد</span>${esc(e.t[k])}</div></div>`).join('');
  const act = e.st === 'pending' ? `<div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn pri sm" data-rc="edok" data-i="${mi}">اعتمد</button><button type="button" class="btn sm" data-rc="edno" data-i="${mi}">تجاهل</button></div>` : e.st === 'done' ? '<p class="note" style="margin-top:8px">اعتُمد التعديل وحُفظ في القوالب.</p>' : '<p class="mut" style="margin-top:8px">تُجوهل التعديل.</p>';
  return body + act;
}
async function rcChatEditAct(ok, i) {
  const m = RC.chat.msgs[i]; if (!m || !m.edit || m.edit.st !== 'pending') return;
  if (ok) {
    if (!RCM.ready) await rcCacheInit();
    const o = Object.assign({}, RCM.tpl.main || {}); for (const k of Object.keys(m.edit.t)) { if (m.edit.t[k] === RC_TPL_DEF[k]) delete o[k]; else o[k] = m.edit.t[k]; }
    RCM.tpl.main = o; acx.put('rc:tpl:main', o);
  }
  m.edit.st = ok ? 'done' : 'skip'; rcChatFill();
}
function rcPlanHtml() {
  if (!RC.age.done || !RC.take.beh.done) return '<p class="mut" style="margin-top:12px">جارٍ تحليل أعمار الديون وسلوك السداد لبناء خطة اليوم والإنذار المبكر…</p>';
  const bm = RC.bas.map || {}, pl = rcPlan().slice(0, RC_CFG.planMax), wn = rcWarn().slice(0, RC_CFG.warnMax), ch = w => w.map(x => `<span class="asb eq">${esc(x)}</span>`).join(' ');
  const wa = c => c.mobile ? `${waBtn(c.id)}` : '<span class="mut">لا جوال</span>';
  const nm = c => esc(c.name || '') + (c.mobile ? `<div class="mut" dir="ltr">${esc(c.mobile)}</div>` : '');
  const lbl = { call: ['اتصال', 'asb bad'], message: ['رسالة', 'asb eq'], wait: ['انتظار', 'asb hi'] };
  const rows = pl.map((x, i) => { const b = bm[x.c.id], k = lbl[(b && b.action) || x.act] || lbl[x.act]; return `<tr><td>${i + 1}</td><td>${nm(x.c)}</td><td><b>${stkNf(x.c.balance)}</b></td><td>${ch(x.why)}</td><td><span class="${k[1]}">${k[0]}</span>${b && b.reason ? `<div class="rc-bast">${esc(b.reason)}</div>` : ''}</td><td>${wa(x.c)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="mut">لا يوجد عميل يحتاج متابعة اليوم.</td></tr>';
  const wr = wn.map(x => `<tr><td>${nm(x.c)}</td><td><b>${stkNf(x.c.balance)}</b></td><td>${ch(x.why)}</td><td>${wa(x.c)}</td></tr>`).join('') || '<tr><td colspan="4" class="mut">لا توجد مؤشرات تغيّر عند العملاء الذين لم يتأخروا.</td></tr>';
  const fc = rcForecast(), cur = (basirCtx().currency || '').trim(), tile = (t, v, s) => `<div><span>${t} · ${s}</span><b>${stkNf(v)} ${esc(cur)}</b></div>`;
  const fr = fc.rows.slice(0, RC_CFG.warnMax).map(x => `<tr><td>${nm(x.c)}</td><td>${stkNf(x.a30)}</td><td>${x.nx <= 0 ? 'الآن' : 'بعد ' + Math.round(x.nx) + ' يومًا'}</td><td class="mut">عادته ${x.avg} يومًا</td></tr>`).join('');
  const tot = RC.rows.reduce((q, c) => q + (c.balance > 0.005 ? c.balance : 0), 0), later = Math.max(0, tot - fc.d30 - fc.behind - fc.noHist);
  const segs = [[fc.d7, 'var(--acc,#2F9FA8)', 'خلال 7 أيام'], [Math.max(0, fc.d30 - fc.d7), 'color-mix(in srgb,var(--acc,#2F9FA8) 45%,transparent)', 'من 8 إلى 30 يومًا'], [later, 'rgba(128,128,128,.35)', 'بعد 30 يومًا'], [fc.behind, 'rgba(128,128,128,.6)', 'تجاوز عادته'], [fc.noHist, 'rgba(128,128,128,.18)', 'بلا سجل كافٍ']].filter(x => x[0] > 0.005);
  const fcBar = tot > 0 ? `<div style="display:flex;gap:2px;height:12px;margin:10px 2px 4px;direction:rtl" role="img" aria-label="توزيع الرصيد حسب موعد التحصيل المتوقع">${segs.map(x => `<div title="${x[2]}: ${stkNf(x[0])}" style="flex:${x[0]} 1 0;background:${x[1]};border-radius:3px;min-width:3px"></div>`).join('')}</div><div class="mut" style="display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 2px 10px;font-size:12px">${segs.map(x => `<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${x[1]};margin-inline-end:5px"></i>${x[2]} · ${Math.round(x[0] / tot * 100)}%</span>`).join('')}</div>` : '';
  const fcast = `${rcSec('fc', 'توقّع التحصيل', [`${fc.n} عميل`], 'موعد سداد كل فاتورة مفتوحة من عادة عميلها، ولا يُحسب إلا لمن له ثلاث فواتير مسدّدة فأكثر. تقدير لا وعد.')}<div class="stk-sum">${tile('خلال 7 أيام', fc.d7, 'متوقع')}${tile('خلال 30 يومًا', fc.d30, 'متوقع')}${tile('تجاوز عادته', fc.behind, 'لا يصح توقّعه')}${tile('بلا سجل كافٍ', fc.noHist, 'لا توقّع له')}</div>${fcBar}${fr ? `<div class="tw"><table class="cu-t"><thead><tr><th>العميل</th><th>المتوقع خلال 30 يومًا</th><th>الموعد</th><th></th></tr></thead><tbody>${fr}</tbody></table></div>` : ''}`;
  return `${rcSec('plan', 'خطة اليوم', [`${pl.length} عميل`, `${stkNf(pl.reduce((s, x) => s + x.c.balance, 0))} عليهم`], 'من نتصل به أو نراسله اليوم، مرتبون بالأولوية: التأخر عن مدة العميل نفسه، والصمت، وتراجع سلوكه، وتجاوز حد الائتمان، مع حجم الرصيد. توصية بصير تظهر تحت الخطوة حين تصل.')}<div class="tw"><table class="cu-t"><thead><tr><th>#</th><th>العميل</th><th>الرصيد</th><th>لماذا</th><th>الخطوة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>${RC.bas.busy ? '<p class="mut" style="margin:6px 2px">جارٍ استشارة بصير…</p>' : ''}${RC.bas.err ? `<p class="note">${esc(RC.bas.err)}</p>` : ''}
  ${rcSec('warn', 'إنذار مبكر', [`${wn.length} عميل`], 'عملاء ما زالوا ضمن مدتهم ولم يصمتوا، لكن مؤشراتهم تتغير. تذكير لطيف الآن أيسر من تحصيل متأخر لاحقًا.')}<div class="tw"><table class="cu-t"><thead><tr><th>العميل</th><th>الرصيد</th><th>ما لاحظناه</th><th></th></tr></thead><tbody>${wr}</tbody></table></div>${fcast}`;
}
function rcTakeHtml(w) {
  if (!RC.rec.done && !RC.age.done) return '';
  const T = RC.take, card = (l, v, sm) => `<div><span>${l}</span><b>${v}</b>${sm ? `<small class="mut">${sm}</small>` : ''}</div>`;
  const fol = w === 'fol'; /* fol: العملاء الصامتون وسلوك السداد (قسم التقارير المالية)، وغيره: التحصيل بالأرقام (قسم سندات القبض) */
  let h = fol ? '' : '<p class="sub" style="margin-top:20px"><b>تحليل التحصيل</b></p>';
  /* 1) التحصيل بالأرقام */
  if (fol) { } else if (RC.rec.done) {
    const n = rcTakeNums(), pct = n.due > 0 ? Math.round(n.m / n.due * 100) : null, mp = T.pay.map, ks = Object.keys(mp).sort((a, b) => mp[b] - mp[a]);
    h += `<div class="stk-sum">${card('اليوم', stkNf(n.d), n.day.length + ' سند')}${card('آخر 7 أيام', stkNf(n.w), n.wk.length + ' سند')}${card('هذا الشهر', stkNf(n.m), n.mo.length + ' سند')}${card('المستحق على العملاء الآن', stkNf(n.due), pct == null ? '' : 'حُصِّل هذا الشهر ما يعادل ' + pct + '% منه')}</div>`;
    /* طرق الدفع: بطاقة لكل طريقة بمبلغها ونسبتها من تحصيل الشهر؛ وما لم تُعرف طريقته يظهر بطاقةً مستقلة بدل أن يختفي من المجموع */
    const sm = ks.reduce((t, k) => t + (+mp[k] || 0), 0), un = n.m - sm, pc = v => n.m > 0 ? Math.round(v / n.m * 100) + '%' : '', pb = (k, v, u) => `<div class="rc-pm${u ? ' u' : ''}"><span>${esc(k)}</span><b>${stkNf(v)}</b><small>${pc(v)}</small><i style="width:${n.m > 0 ? Math.max(3, Math.round(v / n.m * 100)) : 0}%"></i></div>`;
    h += `<p class="sub" style="margin:14px 2px 0"><b>طرق الدفع هذا الشهر</b></p>` + (T.pay.done ? `<div class="rc-pms">${ks.length ? ks.map(k => pb(k, mp[k])).join('') + (un > 0.5 ? pb('غير محدد', un, 1) : '') : '<span class="mut">لا بيانات</span>'}</div>` + (T.pay.n < n.mo.length ? `<p class="note" style="margin:0 2px">قُرئ ${T.pay.n} من ${n.mo.length} سندًا</p>` : '') : `<p class="mut" style="margin:6px 2px">جارٍ حساب طرق الدفع…${T.pay.busy ? ' ' + T.pay.n + ' من ' + T.pay.tot : ''}</p>`) + (T.pay.err ? `<p class="note">${esc(T.pay.err)}</p>` : '');
  } else h += '<p class="mut">جارٍ جلب سندات القبض لحساب التحصيل اليومي والشهري…</p>';
  /* 0) خطة اليوم والإنذار المبكر (قسم التقارير المالية) */
  if (fol) h += rcPlanHtml();
  /* 2) العملاء الصامتون */
  if (!fol) { } else if (RC.age.done) {
    const thr = T.thr, bh = T.beh.map;
    const list = rcSilent(thr), bm = RC.bas.map || {};
    const tot = list.reduce((s, x) => s + x.c.balance, 0);
    const rows = list.map(({ c, a, d }) => `<tr><td>${esc(c.name || '')}</td><td>${esc(c.mobile || '')}</td><td><b>${stkNf(c.balance)}</b></td><td>${a && a.lastDate ? `<span dir="ltr">${esc(String(a.lastDate).slice(0, 10))}</span> · ${stkNf(a.lastAmt)}` : '<span class="mut">لا سندات</span>'}</td><td>${d == null ? '<span class="asb bad">لم يدفع</span>' : `<span class="${rcAgeCls(d)}">${d} يومًا</span>`}</td><td>${bm[c.id] ? `<div class="rc-basw"><span class="asb ${bm[c.id].action === 'call' ? 'bad' : bm[c.id].action === 'message' ? 'eq' : 'hi'}">${bm[c.id].action === 'call' ? 'اتصال' : bm[c.id].action === 'message' ? 'رسالة' : 'انتظار'}</span><span class="rc-bast">${esc(bm[c.id].reason || '')}</span></div>` : '<span class="mut">—</span>'}</td><td>${c.mobile ? `${waBtn(c.id)}` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">لا يوجد عملاء صامتون بهذه المدة.</td></tr>';
    h += `${rcSec('sil', 'العملاء الصامتون', [`${list.length} عميل`, `${stkNf(tot)} عليهم`], '')}<div class="cp-vw stk-bf" role="group" aria-label="مدة الصمت">${[30, 45, 60, 90].map(v => `<button type="button" data-rc="thr" data-v="${v}" class="${thr === v ? 'on' : ''}">أكثر من ${v} يومًا</button>`).join('')}</div><p class="mut" style="margin:6px 2px">عليهم رصيد ولم يسدّدوا سندًا منذ المدة المحددة، مرتبون بالأخطر: الرصيد الأكبر مع الصمت الأطول.</p><div class="tw"><table class="cu-t"><thead><tr><th>العميل</th><th>الجوال</th><th>الرصيد</th><th>آخر سند</th><th>منذ</th><th>توصية بصير</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>${RC.bas.busy ? '<p class="mut" style="margin:6px 2px">جارٍ استشارة بصير…</p>' : ''}${RC.bas.err ? `<p class="note">${esc(RC.bas.err)}</p>` : ''}`;
  } else h += '<p class="mut" style="margin-top:12px">جارٍ حساب أعمار الديون لمعرفة العملاء الصامتين…</p>';
  /* 3) سلوك السداد */
  if (!fol) return h;
  const B = T.beh;
  h += `${rcSec('beh', 'سلوك السداد', B.done ? [] : [B.busy ? 'جارٍ التحليل… ' + B.n + ' من ' + B.tot : B.err ? '' : 'يبدأ تلقائيًا بعد طرق الدفع…'].filter(Boolean), '')}${B.err ? `<p class="note">${esc(B.err)}</p>` : ''}`;
  if (B.done) {
    const ls = RC.rows.filter(c => B.map[c.id] && B.map[c.id].n).sort((a, b) => B.map[b.id].avg - B.map[a.id].avg);
    const cnt = RC_BEH_NAMES.map(k => ({ k, n: ls.filter(c => rcBehCls(B.map[c.id].avg, rcTermOf(c.id).days).t === k.t).length }));
    const rows = ls.map(c => { const m = B.map[c.id], tr = rcTrend(m.spans), tm = rcTermOf(c.id), k = rcBehCls(m.avg, tm.days); return `<tr><td>${esc(c.name || '')}</td><td><span class="${k.c}">${k.t}</span></td><td>يسدّد عادةً بعد <b>${m.avg}</b> يومًا</td><td>${tm.days} يومًا${tm.def ? ' <span class="mut">(افتراضي)</span>' + (tm.raw ? '<div class="mut" dir="auto">' + esc(tm.raw) + '</div>' : '') : ''}</td><td>${tr ? `<span class="${tr.c}">${tr.t}</span> <span class="mut">من ${tr.a} إلى ${tr.b} يومًا</span>` : '<span class="mut">بيانات قليلة</span>'}</td><td>${m.n}</td><td>${m.last ? stkNf(m.last.amt) + ' <span class="mut" dir="ltr">' + esc(m.last.date || '') + '</span>' : '<span class="mut">—</span>'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="mut">لا توجد فواتير مسدّدة بعد لحساب سلوك السداد.</td></tr>';
    h += ls.length ? `<p style="margin:8px 2px">${cnt.map(x => `<span class="${x.k.c}">${x.k.t}</span> ${x.n}`).join(' · ')} <span class="mut">من ${ls.length} عميل</span></p>` : '';
    h += `<p class="mut" style="margin:6px 2px">كم يومًا يستغرق كل عميل في السداد، وهل يتحسّن أم يتأخر أكثر.</p><div class="tw"><table class="cu-t"><thead><tr><th>العميل</th><th>التصنيف</th><th>مدة السداد</th><th>حدّ العميل</th><th>الاتجاه</th><th>الفواتير المحسوبة</th><th>آخر سند</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  return h;
}
/* طرق الدفع هذا الشهر: أسطر سندات الشهر (طلب لكل سند لم يُحفظ من قبل، حدّه 40) مجمّعة بطريقة الدفع؛ تبدأ تلقائيًا */
const rcPaySig = n => n.mo.length + ':' + n.m;
async function rcPayLoad() {
  const P0 = RC.take.pay; if (P0.busy || !RC.rec.done) return;
  const nums = rcTakeNums(), mo = nums.mo.filter(x => x.id).slice(0, 40), run = RC.rec, C = rcCache();
  const Q = RC.take.pay = { busy: true, done: P0.done, map: P0.map || {}, err: '', n: 0, tot: mo.length, sig: rcPaySig(nums) }, fill = () => { if (rcPg()) rcRecFill(); };
  fill();
  try {
    const map = {};
    for (const x of mo) {
      if (RC.rec !== run) { Q.busy = false; return; }
      let br = C.pay[x.id];
      if (!br) {
        const L = C.lines[x.id], r = L ? null : await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'receiptLines', docId: x.id }) });
        br = {}; for (const l of (L ? L.map(q => ({ pay: q.p, amt: q.m })) : ((r && r.rows) || []).map(rcLnF))) { const k = rcPayName(l.pay); br[k] = (br[k] || 0) + l.amt; }
        rcCachePut('pay', x.id, br);
      }
      for (const k in br) map[k] = (map[k] || 0) + br[k];
      Q.n++;
    }
    Q.map = map; Q.done = true;
  } catch (e) { Q.err = 'تعذرت قراءة أسطر السندات: ' + ((e && e.message) || ''); }
  Q.busy = false; fill();
}
/* سلوك السداد: كشف حساب العملاء الذين عليهم رصيد على دفعات (30 حسابًا للطلب)، ولا يُحلَّل عميل لا يطابق كشفه رصيده؛ يبدأ تلقائيًا ولا يُعاد جلب عميل لم يتغير رصيده ولا آخر سند له */
async function rcBehLoad() {
  const B0 = RC.take.beh; if (B0.busy || !RC.loaded) return;
  const prev = B0.done ? B0.map : null, nm = {}, C = rcCache();
  const run = RC.take.beh = { busy: true, done: B0.done, map: prev || nm, err: '', n: 0, tot: 0, skip: 0, why: [], sig: RC.upd + '|' + (RC.age.upd || 0) }, fill = () => { if (rcPg()) rcRecFill(); };
  const why = (c, w) => { run.skip++; run.why.push((c.name || '') + ': ' + w); }, put = (c, fp, v, w) => { rcCachePut('beh', c.id, { fp, v, w, t: Date.now() }); if (v) nm[c.id] = v; else why(c, w || 'تعذر التحليل'); };
  fill();
  try {
    const ch = await accLoad(); if (!ch) throw new Error(ACC.err || 'تعذر تحميل شجرة الحسابات');
    const leaf = ch.filter(a => a[3] === 1), todo = [];
    for (const c of RC.rows.filter(x => x.balance > 0.005)) {
      const a = RC.age.map[c.id], fp = c.balance + '|' + ((a && a.lastDate) || '') + '|v2', k = C.beh[c.id];
      if (k && k.fp === fp && (k.v || (k.w && Date.now() - (k.t || 0) < 600000))) { if (k.v) nm[c.id] = k.v; else why(c, k.w); continue; }
      const byNo = c.accNo != null ? leaf.filter(x => String(x[0]) === String(c.accNo)) : [], byNm = byNo.length ? [] : leaf.filter(x => x[1] === c.name), h = byNo.length === 1 ? byNo[0] : byNm.length === 1 ? byNm[0] : null;
      const id = c.acc || (h && h[6]); if (id) todo.push({ c, id: String(id), fp }); else why(c, 'لا يوجد له حساب مطابق في شجرة الحسابات');
    }
    run.tot = todo.length; fill();
    const today = RC.asOf || new Date().toISOString().slice(0, 10);
    for (let i = 0; i < todo.length; i += 30) {
      if (RC.take.beh !== run) return;
      const part = todo.slice(i, i + 30);
      const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'statement', accountCardIds: part.map(x => x.id) }) });
      const by = {}; for (const x of (r && r.rows) || []) (by[String(x.acc)] = by[String(x.acc)] || []).push(x);
      for (const { c, id, fp } of part) {
        const rows = by[id] || [], bal = rows.reduce((s, x) => s + (+x.debit || 0) - (+x.credit || 0), 0);
        if (r && r.truncated) { why(c, 'توقفت قراءة الكشف قبل نهايته'); continue; }
        if (!rows.length) { put(c, fp, null, 'لا حركات في كشف حسابه'); continue; }
        if (Math.abs(bal - c.balance) > 0.05) { put(c, fp, null, 'مجموع كشفه ' + stkNf(bal) + ' لا يطابق رصيده ' + stkNf(c.balance) + ' (غالبًا رصيد مرحَّل من سنة سابقة)'); continue; }
        const k = rcStmtCalc(rows, today); put(c, fp, { avg: k.avg, n: k.n, spans: k.spans, last: k.last, inv: k.openInv.slice(0, 40).map(v => [v.age, Math.round(v.left * 100) / 100]) });
      }
      run.n = Math.min(todo.length, i + part.length); if (!prev) fill();
    }
    run.map = nm; run.done = true; fill(); await rcTermLoad(run);
  } catch (e) { run.err = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر تحليل سلوك السداد: ' + ((e && e.message) || ''); }
  run.busy = false; fill();
}
/* يبدأ تحليل التحصيل وحده: طرق الدفع أولًا ثم سلوك السداد، ويُعاد عند تغيّر البيانات بعد التحديث التلقائي */
function rcAuto() {
  if (!rcPg() || !RC.loaded) return; if (!RCM.ready) { rcCacheInit().then(rcAuto); return; } const T = RC.take;
  if (RC.rec.done && !T.pay.busy && T.pay.sig !== rcPaySig(rcTakeNums())) rcPayLoad();
  if (RC.age.done && !T.pay.busy && !T.beh.busy && (T.pay.sig !== undefined || RC.rec.err) && T.beh.sig !== RC.upd + '|' + (RC.age.upd || 0)) rcBehLoad();
  else if (RC.age.done && !T.pay.busy && !T.beh.busy && T.beh.sig !== undefined && !RC.bas.busy && RC.bas.sig !== rcBasRows().sig) rcBasLoad();
  if (page === 'asas-fin' && RC.age.done && T.beh.done && !T.beh.busy) rcDigLoad();
}
function rcRows() {
  const q = RC.q.trim().toLowerCase(); let n = 0, html = '';
  const list = RC.rows.slice().sort((a, b) => b.balance - a.balance);
  for (const c of list) {
    if (RC.f === 'due' && !(c.balance > 0)) continue; if (RC.f === 'over' && !rcOver(c)) continue; if (RC.f === 'cr' && !(c.balance < 0)) continue;
    if (q && !((c.no || '') + ' ' + (c.name || '') + ' ' + (c.mobile || '')).toLowerCase().includes(q)) continue;
    n++;
    html += `<tr class="${rcOver(c) ? 'as-lt' : ''}"><td>${esc(String(c.no == null ? '' : c.no))}</td><td>${esc(c.name || '')}${rcOver(c) ? '<div><span class="asb bad">تجاوز حد الائتمان</span></div>' : ''}</td><td>${esc(c.mobile || '')}</td><td>${c.limit ? stkNf(c.limit) : '<span class="mut">—</span>'}</td><td>${stkNf(c.debit)}</td><td>${stkNf(c.credit)}</td><td class="${c.balance < 0 ? '' : c.balance > 0 ? 'stk0' : ''}"><b>${stkNf(c.balance)}</b></td>${RC.age.done ? rcAgeCells(c) : ''}</tr>`;
  }
  return { html, n };
}
function rcFill() {
  const t = document.getElementById('rc-body'); if (!t) return; const r = rcRows();
  t.innerHTML = r.html || `<tr><td colspan="${RC.age.done ? 13 : 7}" class="mut">لا يوجد عملاء مطابقون.</td></tr>`;
  const c = document.getElementById('rc-cnt'); if (c) c.textContent = r.n + ' عميل';
}
function rcTop() {
  const due = RC.rows.filter(c => c.balance > 0), tot = due.reduce((s, c) => s + c.balance, 0), ov = RC.rows.filter(rcOver).length, cr = RC.rows.filter(c => c.balance < 0).length;
  return `<p class="sub">قراءة فقط من أساس (حساب التجربة)، حتى تاريخ ${esc(RC.asOf)}. آخر تحديث: ${asTm(RC.upd)} · يتحدّث تلقائيًا كل 30 ثانية والصفحة مفتوحة. <button class="btn sm" data-rc="reload">تحديث من أساس</button> ${RC.age.busy ? '<span class="mut">جارٍ حساب أعمار الديون… ' + RC.age.n + ' من ' + RC.age.tot + '</span>' : ''}</p>${RC.age.err ? `<p class="note">${esc(RC.age.err)}</p>` : ''}${RC.age.done ? '<p class="note">الأعمار من تقرير «أعمار ذمم العملاء» في أساس نفسه، وشرائحه 30 يومًا.</p>' : ''}${RC.autoErr ? `<p class="note">تعذّر التحديث التلقائي الأخير: ${esc(RC.autoErr)}</p>` : ''}
  <div class="stk-sum"><div><span>عدد العملاء</span><b>${RC.rows.length}</b></div><div><span>إجمالي الذمم (على العملاء)</span><b>${stkNf(tot)}</b></div><div><span>عملاء عليهم رصيد</span><b>${due.length}</b></div><div><span>تجاوزوا حد الائتمان</span><b class="${ov ? 'stk0' : ''}">${ov}</b></div><div><span>أرصدة دائنة (لهم)</span><b>${cr}</b></div></div>
  ${RC.trunc ? '<p class="note">تنبيه: توقفت القراءة قبل نهاية التقرير لطول المدة، فالقائمة ناقصة. اضغط «تحديث من أساس» لإعادة المحاولة.</p>' : ''}`;
}
/* قسم «سندات القبض»: يجلب الذمم والسندات والأعمار تلقائيًا ثم يعرض تحليل التحصيل وجدول السندات */
const rcptBusy = () => RC.loading || RC.rec.busy || RC.age.busy || RC.take.pay.busy || RC.take.beh.busy || RC.bas.busy;
const rcptTop = () => `<p class="sub">قراءة فقط من أساس (حساب التجربة)، حتى تاريخ ${esc(RC.asOf)}. ${RC.rec.busy ? 'جارٍ جلب السندات… ' : ''}${RC.age.busy ? 'جارٍ حساب أعمار الديون… ' : ''}آخر تحديث: ${asTm(RC.upd)} · يتحدّث تلقائيًا كل دقيقة. <button type="button" class="btn sm" data-rc="rcref"${rcptBusy() ? ' disabled' : ''}>${rcptBusy() ? 'جارٍ التحديث…' : 'تحديث الآن'}</button></p>${RC.rec.err ? `<p class="note">${esc(RC.rec.err)}</p>` : ''}${RC.age.err ? `<p class="note">${esc(RC.age.err)}</p>` : ''}`;
function rcptRedraw() { const t = document.getElementById('rcpt-top'); if (t) t.innerHTML = rcptTop(); rcRecFill(); }
function viewAsasRcpt(fol) {
  const head = `<h2>${fol ? 'التقارير المالية' : 'سندات القبض'} <span class="asb eq">تجريبي</span></h2>`;
  if (!asasPg(fol ? 'asas-fin' : 'asas-rcpt')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  if (RC.err) return head + `<p class="note">${esc(RC.err)}</p><button class="btn" data-rc="reload">إعادة المحاولة</button>`;
  if (!RC.loaded) { rcLoad(); return head + '<p class="sub">جارٍ جلب أرصدة العملاء من أساس…</p>'; }
  if (!RC.rec.done && !RC.rec.busy && !RC.rec.err) rcRecLoad();
  if (!RC.age.done && !RC.age.busy && !RC.age.err) rcAgeLoad();
  setTimeout(rcAuto, 0);
 if (fol) return head + rcBsrBar() + `<div id="rcpt-top">${rcptTop()}</div><div id="rc-rec">${rcTakeHtml(fol)}</div>`;
  return head + `<div id="rcpt-top">${rcptTop()}</div><div class="tool"><div class="grow"><input id="rc-q" type="search" placeholder="ابحث برقم السند أو باسم العميل" autocomplete="off" value="${esc(RC.q)}" aria-label="بحث في سندات القبض"></div></div><div id="rc-rec">${rcTakeHtml()}${rcRecHtml()}</div>`;
}
function viewAsasRecv() {
  const head = '<h2>ذمم العملاء <span class="asb eq">تجريبي</span></h2>';
  if (!asasPg('asas-recv')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  if (RC.err) return head + `<p class="note">${esc(RC.err)}</p><button class="btn" data-rc="reload">إعادة المحاولة</button>`;
  if (!RC.loaded) { rcLoad(); return head + '<p class="sub">جارٍ جلب أرصدة العملاء من أساس…</p>'; }
  if (!RC.age.done && !RC.age.busy && !RC.age.err) rcAgeLoad();
  return head + `<div id="rc-top">${rcTop()}</div>
  <div class="tool"><div class="grow"><input id="rc-q" type="search" placeholder="ابحث برقم العميل أو اسمه أو جواله" autocomplete="off" value="${esc(RC.q)}" aria-label="بحث في ذمم العملاء"></div></div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية">${[['due', 'عليهم رصيد'], ['over', 'تجاوزوا الحد'], ['cr', 'أرصدة دائنة'], ['all', 'الكل']].map(x => `<button type="button" data-rc="f" data-v="${x[0]}" class="${RC.f === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="rc-cnt"></p>
  <div class="tw"><table class="cu-t rc-sticky"><thead><tr><th>الرقم</th><th>العميل</th><th>الجوال</th><th>حد الائتمان</th><th>مدين</th><th>دائن</th><th>الرصيد</th>${RC.age.done ? RC_B.map(x => `<th>${x}</th>`).join('') : ''}</tr></thead><tbody id="rc-body"></tbody></table></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-rc]'); if (!t) return; const a = t.dataset.rc;
  if (a === 'reload') { RC.loaded = false; RC.err = ''; RC.age = { busy: false, done: false, map: {}, err: '', n: 0, tot: 0 }; RC.rec = { busy: false, done: false, rows: [], err: '', keys: '' }; RC.take.beh = { busy: false, done: false, map: {}, err: '', n: 0, tot: 0, skip: 0 }; RC.take.pay = { busy: false, done: false, map: {}, err: '', n: 0, tot: 0 }; if (page === 'asas-recv') $('#hist').innerHTML = viewAsasRecv(); else if (rcPg()) $('#hist').innerHTML = rcView(); else if (page === 'asas-stmt') $('#hist').innerHTML = viewAsasStmt(); }
  else if (a === 'rec') rcRecLoad();
  else if (a === 'recd') rcRecDetail(t.dataset.id, t.dataset.no);
  else if (a === 'rcref') { if (rcPg() && !rcptBusy()) { RC.take.pay.sig = RC.take.beh.sig = RC.bas.sig = undefined; rcLoad(true); rcRecLoad(true); rcAgeLoad(true); rcptRedraw(); } }
  else if (a === 'wa') rcWa(t.dataset.id);
  else if (a === 'chat') rcChatSend();
  else if (a === 'tpl') rcCacheInit().then(() => rcRecDlg(rcTplDlgHtml()));
  else if (a === 'tplsave') rcTplSave(false);
  else if (a === 'tplreset') rcTplSave(true);
  else if (a === 'bsrdig') rcDigOpen();
  else if (a === 'bsrchat') rcChatOpen();
  else if (a === 'edok' || a === 'edno') rcChatEditAct(a === 'edok', +t.dataset.i);
  else if (a === 'bsrq') { RC.chat.draft = t.dataset.q || ''; rcChatSend(); }
  else if (a === 'thr') { RC.take.thr = +t.dataset.v || 30; rcRecFill(); }
  else if (a === 'f') { RC.f = t.dataset.v; document.querySelectorAll('[data-rc="f"]').forEach(x => x.classList.toggle('on', x === t)); rcFill(); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'rc-chat-q' && e.key === 'Enter') { e.preventDefault(); rcChatSend(); } });
document.addEventListener('input', e => { if (e.target.id === 'rc-chat-q') RC.chat.draft = e.target.value; if (e.target.id === 'rc-q') { RC.q = e.target.value; rcFill(); rcRecFill(); } });
