'use strict';
/* ---------- مخزون أساس: قراءة فقط عبر الدالة asas-read، باتصال شركة المستخدم ---------- */
const AS = { autoErr: '', trunc: false, items: [], loaded: false, loading: false, err: '', q: '', f: 'all', lim: 200, upd: null, asOf: '', count: 0, sig: null, fullAt: 0, priceAt: 0, ref: false };
/* الاتصال المحاسبي يُضبط لكل شركة من «بوصلة»، ويصل مع صلاحيات الحساب (ME.acct)؛ ومدير الشركة المرتبطة له كل أقسامه */
function asasOk() { try { return !!(cloud.sess && ME.acct && ME.acct.owner); } catch (e) { return false; } }
/* صلاحية صفحة من أقسام أساس: مدير الشركة دائمًا، والموظف بصلاحية صريحة (a_*) تمنحها لوحة الصلاحيات؛ والخادم يتحقق منها مرة ثانية */
const ASAS_PG = { 'asas-stock': 'a_stock', 'asas-buy': 'a_buy', 'asas-recv': 'a_recv', 'asas-rcpt': 'a_rcpt', 'asas-fin': 'a_rcpt', 'asas-stmt': 'a_recv', inputs: 'a_inputs', purch: 'a_purch' }, ASAS_QV = ['asas-book', 'asas-offer', 'asas-arch'];
const asasPm = k => !!(cloud.sess && typeof ME !== 'undefined' && ME.acct && ME.perms && ME.perms[k] === true);
const asasPg = p => asasOk() || (ASAS_QV.includes(p) ? asasPm('a_exec') : !!ASAS_PG[p] && (asasPm(ASAS_PG[p]) || (p !== 'purch' && asasPm('a_all'))));
const asasAny = () => Object.keys(ASAS_PG).some(asasPg);
const ASAS_OPS = ASAS_PAGES, asasOps = () => ASAS_OPS.find(asasPg);
/* الاعتماد والتنفيذ (عروض الأسعار والحجوزات) وبطاقة العميل والبحث وبصير: المالك دائمًا، والموظف بصلاحيته؛ والخادم يتحقق مرة ثانية */
const asasExec = () => asasOk() || asasPm('a_exec'), asasLook = () => asasExec() || asasPm('a_lookup'), asasBas = () => asasOk() || asasPm('a_basir');
const ASAS_TAB = { 'asas-stock': ['المخزون', 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8'], 'asas-buy': ['قائمة الشراء', 'M6 6h15l-2 9H8zM6 6L5 3H2M9 20a1 1 0 1 0 0-.01M18 20a1 1 0 1 0 0-.01'], purch: ['المشتريات', 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2M9.5 13h5'], inputs: ['المدخلات', 'M12 3v10M8 9.5l4 4 4-4M3.5 14.5h4.2l1.2 2.5h6.2l1.2-2.5h4.2V20h-17z'], 'asas-recv': ['ذمم العملاء', 'M12 3v18M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H7'], 'asas-rcpt': ['سندات القبض', 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6'], 'asas-fin': ['التقارير المالية', 'M4 19V9M10 19V5M16 19v-7M22 19v-4'], 'asas-stmt': ['كشف الحساب', 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6'] };
/* قائمة «مركز العمليات»: المخزون وقائمة الشراء وذمم العملاء وسندات القبض وكشف الحساب والتقارير المالية (العملاء الصامتون وسلوك السداد) والمدخلات */
function asasTabs() { const L = ASAS_OPS.filter(asasPg); return L.length ? '<div class="portal-h asas-h">مركز العمليات<span class="t-only"> (تجريبي)</span></div>' + L.map(p => `<button data-page="${p}" class="${page === p ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="${ASAS_TAB[p][1]}"/></svg>${ASAS_TAB[p][0]}</button>`).join('') : ''; }
/* حدّ التنبيه على السعر المرتفع: أعلى من التكلفة بأكثر من 50% (سيصير قابلًا للضبط من الإعدادات) */
const AS_HI = 1.5;
function asBad(i) { const c = +i.costPrice || 0, out = []; if (c > 0) { [['البيع', i.sellingPrice], ['الجملة', i.wholesalePrice], ['أدنى سعر', i.lowestPrice]].forEach(([n, v]) => { v = +v || 0; if (v > 0 && v < c) out.push(['lt', n]); else if (v > 0 && v === c) out.push(['eq', n]); else if (v > c * AS_HI) out.push(['hi', n]); }); } return out; }
/* المخزون الموحّد: لحساب المالك يُبنى مخزون البرنامج (المقارنة وعرض السعر والطلبات) من أساس نفسه */
const asCostOk = () => asasOk() || AS.items.some(i => i.costPrice != null);
const asStockOk = () => asasOk() || (typeof ME !== 'undefined' && !!ME.acct && typeof stkOn === 'function' && stkOn());
function stkSyncFromAs() {
  if (!asStockOk() || !AS.loaded) return;
  const b = new Date(AS.upd || Date.now()).toISOString();
  STK.items = AS.items.map(i => ({ part_no: i.itemNo, name: i.itemName || null, cat: i.categoryName || null, grp: i.categoryName || null, qty: asAv(i) || 0, cost: i.costPrice != null && +i.costPrice > 0 ? +i.costPrice : null, batch: b }));
  stkIndex(); STK.loaded = true; STK.err = ''; qFixNames();
}
/* أصناف في العرض حُفظت باسم مكسور: تأخذ الاسم السليم من المخزون برقمها */
function qFixNames() {
  const bad = Q.items.filter(i => String(i.desc || '').includes('\uFFFD')); if (!bad.length) return;
  const n = new Map(STK.items.map(x => [x.part_no, x.name]));
  let done = false; bad.forEach(i => { const v = n.get(i.no); if (v && !v.includes('\uFFFD')) { i.desc = v; done = true; } });
  if (done) { qSave(); if (page === 'quote') setTimeout(() => { const a = document.activeElement; if (!(a && a.closest && a.closest('input,textarea,select'))) render(); }, 0); }
}
/* بعض أسماء الأصناف تصل من النظام المحاسبي بحرف مكسور (رمزا استفهام بدل حرف). يُرمَّم من الكلمة نفسها في بقية الأسماء،
   وتبقى كما هي إن لم يكفِ الباقي منها (أقل من حرفين) */
function asFix(list) {
  const bad = list.filter(i => String(i.itemName || '').includes('\uFFFD')); if (!bad.length) return list;
  const n = new Map(), run = /[\u0621-\u064A\uFFFD]+/g;
  for (const i of list) for (const w of String(i.itemName || '').match(run) || []) if (!w.includes('\uFFFD')) n.set(w, (n.get(w) || 0) + 1);
  for (const i of bad) i.itemName = i.itemName.replace(run, w => {
    if (!w.includes('\uFFFD') || w.replace(/\uFFFD/g, '').length < 2) return w;
    const re = new RegExp('^' + w.replace(/\uFFFD+/g, g => '[\u0621-\u064A]{' + Math.ceil(g.length / 2) + '}') + '$');
    let best = w, c = 0; for (const [x, k] of n) if (k > c && re.test(x)) { best = x; c = k; }
    return best;
  });
  return list;
}
/* آخر قراءة ناجحة تُحفظ في السحابة، فيبقى المخزون ظاهرًا إذا تعطّل النظام المحاسبي، بوسم واضح أنه غير متزامن */
const AS_KEYS = ['itemNo', 'itemId', 'itemName', 'categoryName', 'unitName', 'qty', 'booked', 'inTransit', 'costPrice', 'sellingPrice', 'wholesalePrice', 'lowestPrice'];
let asSaved = { sig: '', at: 0 };
function asSnapPut() {
  if (!AS.items.length || AS.trunc) return;
  const rows = AS.items.map(i => AS_KEYS.map(k => i[k] ?? null)), sig = JSON.stringify(rows); /* أي تغير، ومنه المحجوز */
  if (sig === asSaved.sig || Date.now() - asSaved.at < 600000) return; /* تُكتب عند تغيّرها، ولا أكثر من مرة كل 10 دقائق */
  asSaved = { sig, at: Date.now() }; acx.put('stock:snap', { at: AS.upd, keys: AS_KEYS, rows });
}
async function asSnapUse(err) {
  if (!AS.loaded) {
    let v = null; try { v = await acx.get('stock:snap'); } catch (e) { }
    if (!v || !Array.isArray(v.rows) || !v.rows.length) return false;
    AS.items = asFix(v.rows.map(r => Object.fromEntries(v.keys.map((k, j) => [k, r[j]])))); AS.count = AS.items.length; AS.upd = v.at; AS.loaded = true; AS.sig = null; AS.fullAt = AS.priceAt = 0; stkSyncFromAs();
  }
  AS.stale = { err }; return true;
}
/* وسم «لا توجد مزامنة»: في المخزون وعرض السعر، لأن الكميات الظاهرة قديمة */
const asStaleBar = () => !AS.stale ? '' : `<div class="as-stale" role="alert"><b>لا توجد مزامنة مع النظام المحاسبي</b><span>الكميات والأسعار من آخر قراءة: <bdi dir="ltr">${new Date(AS.upd).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</bdi></span></div>`;
async function asWait() { for (let k = 0; k < 120 && AS.loading; k++) await new Promise(r => setTimeout(r, 500)); }
async function asLoad(silent) {
  if (AS.loading) return; AS.loading = true; if (!silent) AS.err = '';
  const sigP = asSig(); /* البصمة تُطلب قبل القراءة: ما يتغير أثناءها يظهر في المقارنة التالية ولا يضيع */
  try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'stock', limit: 20000 }) }); AS.items = asFix(Array.isArray(r && r.items) ? r.items : []); AS.count = (r && r.count) || AS.items.length; AS.asOf = (r && r.asOf) || ''; AS.trunc = !!(r && r.truncated); AS.upd = Date.now(); AS.loaded = true; AS.autoErr = ''; AS.fullAt = AS.priceAt = Date.now(); AS.sig = await sigP; AS.stale = null; stkSyncFromAs(); asSnapPut(); }
  catch (e) { const m = e && e.status === 403 ? (asasOk() ? e.message : 'لا تملك صلاحية المخزون.') : 'تعذر جلب البيانات من أساس: ' + ((e && e.message) || ''); AS.tryAt = Date.now(); const denied = e && (e.status === 403 || e.status === 401);
    if (!denied && await asSnapUse(m)) { AS.err = ''; AS.autoErr = ''; } else if (silent) AS.autoErr = m; else AS.err = m; }
  try { await inbLoad(true); } catch (e) { }
  AS.loading = false; if (page !== 'asas-stock' && page !== 'stock') return;
  /* التحديث الصامت يبدّل الملخص والجدول فقط، فلا يضيع موضع البحث أو التمرير */
  const t = silent && document.getElementById('as-top');
  if (t) { t.innerHTML = asTop(); asFill(); } else { $('#hist').innerHTML = viewAsasStock(); asFill(); }
}
/* بصمة إجماليات المخزون: تتغير مع أي بيع أو شراء أو حجز أو حذف. null إن تعذّرت */
async function asSig() { try { const r = await dgCall('asas-read', { action: 'stockSig' }); return r && r.ok ? r.sig : null; } catch (e) { return null; } }
/* الأسعار والتكلفة من تقرير الأصناف وحده. أساس لا يوفّر «المتغير منها» فتُقرأ كلها؛ وإن اختلفت قائمة الأصناف نفسها قُرئ المخزون كاملًا */
const AS_PRICE_KEYS = ['itemName', 'categoryName', 'costPrice', 'sellingPrice', 'wholesalePrice', 'lowestPrice'];
async function asPrices() {
  const r = await dgCall('asas-read', { action: 'stockPrices' });
  if (!r || r.truncated || !Array.isArray(r.items)) return;
  asFix(r.items);
  const by = new Map(AS.items.map(i => [String(i.itemNo), i]));
  if (r.items.length !== AS.items.length || r.items.some(x => !by.has(String(x.itemNo)))) return asLoad(true);
  let ch = false;
  for (const x of r.items) { const i = by.get(String(x.itemNo)); for (const k of AS_PRICE_KEYS) if (i[k] !== x[k]) { i[k] = x[k]; ch = true; } }
  AS.priceAt = Date.now(); if (ch) stkSyncFromAs();
}
/* «تحديث» اليدوي والتلقائي (كل 20 ثانية والصفحة مفتوحة): يسأل أولًا «هل تغيّر المخزون؟»، ولا يقرأ الأصناف إلا إن تغيّر.
   التلقائي بلا تغيّر: الأسعار كل 5 دقائق وقراءة كاملة كل نصف ساعة. وإن تعذّرت البصمة فقراءة كاملة كل 10 دقائق لا أكثر. */
async function asRefresh(auto) {
  if (AS.loading || AS.ref) return;
  if (auto && AS.stale && Date.now() - (AS.tryAt || 0) < 300000) return; /* النظام المحاسبي معطّل: محاولة كل 5 دقائق لا كل 20 ثانية */
  if (AS.stale) { await asLoad(true); return; }
  AS.ref = true; if (!auto) asPaintTop();
  try {
    const sig = await asSig(), age = Date.now() - AS.fullAt, same = sig && AS.sig && sig === AS.sig;
    if (same && !(auto && age > 1800000)) { if (!auto || Date.now() - AS.priceAt > 300000) await asPrices(); AS.upd = Date.now(); AS.autoErr = ''; }
    else if (!auto || (sig && AS.sig ? age > 45000 : age > 600000)) await asLoad(true);
  } catch (e) { AS.autoErr = (e && e.message) || 'خطأ'; }
  AS.ref = false; asPaintTop(); if (document.getElementById('as-body')) asFill();
}
function asPaintTop() { const t = document.getElementById('as-top'); if (t) t.innerHTML = asTop(); }
/* سطر التحديث الموحّد في صفحات النظام المحاسبي: الوقت وزر «تحديث» فقط */
const updLine = (at, attr, busy, extra = '') => `<p class="sub">آخر تحديث: ${asTm(at)} · <button type="button" class="rl" ${attr}${busy ? ' disabled' : ''}>${busy ? 'جارٍ التحديث…' : 'تحديث'}</button>${extra}</p>`;
/* المتوفر للبيع = الكمية الفعلية − المحجوز (الحجز الفعّال لا يغيّر الفعلية في أساس لكنه ينقص المتوفر) */
const asAv = i => (i && i.qty != null ? (+i.qty || 0) - (+i.booked || 0) : null);
const asN = v => (v == null ? '<span class="mut">—</span>' : (+v === 0 ? '<span class="mut">0</span>' : '<b>' + stkNf(v) + '</b>'));
/* ترتيب المخزون: الأول هو ترتيب النظام المحاسبي كما وصل، والتكلفة لمن يراها فقط */
const asSorts = () => [['def', 'الافتراضي', () => 0], ['cat', 'التصنيف', (a, b) => sTxt(a.categoryName, b.categoryName) || sTxt(a.itemName, b.itemName)], sName('name', 'الاسم (أبجدي)', i => i.itemName), sName('no', 'رقم الصنف', i => i.itemNo),
  ['qtyd', 'الكمية: الأكثر', (a, b) => (a.qty == null) - (b.qty == null) || b.qty - a.qty], ['qtya', 'الكمية: الأقل', (a, b) => (a.qty == null) - (b.qty == null) || a.qty - b.qty], sNum('price', 'سعر البيع: الأعلى', i => i.sellingPrice), ...(asCostOk() ? [sNum('cost', 'التكلفة: الأعلى', i => i.costPrice)] : [])];
function asRows() {
  const q = AS.q.trim().toLowerCase(); let n = 0, html = '';
  for (const i of sortApply('as', AS.items, asSorts(), () => { AS.lim = 200; asFill(); })) {
    const bad = asBad(i), lt = bad.filter(x => x[0] === 'lt');
    if (AS.f === 'under' && !lt.length) continue; if (AS.f === 'high' && !bad.some(x => x[0] === 'hi')) continue; if (AS.f === 'zero' && !(i.qty != null && +i.qty <= 0)) continue;
    if (q && !qHas((i.itemNo || '') + ' ' + (i.itemName || '') + ' ' + (i.categoryName || ''), q)) continue;
    n++; if (n > AS.lim) continue;
    const pr = v => (+v > 0 ? stkNf(v) : '<span class="mut">—</span>'), w = [];
    if (lt.length) w.push(`<span class="asb bad">تحت التكلفة: ${lt.map(x => x[1]).join('، ')}</span>`);
    const eq = bad.filter(x => x[0] === 'eq'); if (eq.length) w.push(`<span class="asb eq">يساوي التكلفة: ${eq.map(x => x[1]).join('، ')}</span>`);
    const hi = bad.filter(x => x[0] === 'hi'); if (hi.length) w.push(`<span class="asb hi">أعلى من التكلفة بأكثر من 50%: ${hi.map(x => x[1]).join('، ')}</span>`);
    html += `<tr><td>${esc(i.itemNo)}</td><td>${esc(i.itemName)}${w.length ? '<div>' + w.join(' ') + '</div>' : ''}</td><td>${esc(i.categoryName || '')}</td><td class="${+i.qty <= 0 ? 'stk0' : ''}">${i.qty == null ? '<span class="mut">—</span>' : '<b>' + stkNf(i.qty) + '</b>'}</td><td>${asN(INB.loaded ? ((+i.inTransit || 0) + inbQty(i.itemNo)) : i.inTransit)}</td><td>${pr(i.costPrice)}</td><td>${pr(i.lowestPrice)}</td><td>${pr(i.wholesalePrice)}</td><td>${pr(i.sellingPrice)}</td></tr>`;
  }
  return { html, n, more: n > AS.lim };
}
function asFill() {
  const t = document.getElementById('as-body'); if (!t) return; const r = asRows();
  t.innerHTML = r.html || '<tr><td colspan="9" class="mut">لا توجد أصناف مطابقة.</td></tr>';
  const m = document.getElementById('as-more'); if (m) { m.style.display = r.more ? '' : 'none'; m.textContent = 'عرض المزيد (' + Math.max(0, r.n - AS.lim) + ')'; }
  const c = document.getElementById('as-cnt'); if (c) c.textContent = r.n + ' صنف';
}
const asTm = ts => { try { return new Date(ts).toLocaleTimeString('en-GB'); } catch (e) { return ''; } };
/* وأثناء الانقطاع تستمر المحاولة من أي صفحة، ويختفي الوسم عند عودة الاتصال */
async function asLiveTick() {
  if (document.hidden || !AS.loaded || !(AS.stale || page === 'asas-stock' || page === 'stock') || !asStockOk() || document.querySelector('dialog[open]')) return;
  const was = !!AS.stale; await asRefresh(true); if (was && !AS.stale) document.querySelectorAll('.as-stale').forEach(x => x.remove());
}
setInterval(asLiveTick, 20000);
function asTop() {
  const tq = AS.items.reduce((s, i) => s + (+i.qty || 0), 0), tc = AS.items.reduce((s, i) => s + (+i.qty || 0) * (+i.costPrice || 0), 0), lt = AS.items.filter(i => asBad(i).some(x => x[0] === 'lt')).length, z = AS.items.filter(i => i.qty != null && +i.qty <= 0).length, hiN = AS.items.filter(i => asBad(i).some(x => x[0] === 'hi')).length;
  return `${asStaleBar()}${updLine(AS.upd, 'data-as="reload"', AS.ref)}${AS.autoErr ? `<p class="note">تعذّر التحديث التلقائي الأخير: ${esc(AS.autoErr)}</p>` : ''}
  <div class="stk-sum"><div><span>عدد الأصناف</span><b>${AS.items.length}</b></div><div><span>إجمالي الكمية</span><b>${stkNf(tq)}</b></div>${asCostOk() ? `<div><span>قيمة المخزون (بالتكلفة)</span><b>${stkNf(tc)}</b></div><div><span>أصناف سعرها أعلى من التكلفة بأكثر من 50%</span><b>${hiN}</b></div>` : ''}<div><span>أصناف كميتها صفر أو أقل</span><b>${z}</b></div></div>
  ${AS.count > AS.items.length ? `<p class="note">المعروض ${AS.items.length} من ${AS.count} صنفًا.</p>` : ''}
  ${AS.trunc ? '<p class="note">تنبيه: توقفت القراءة قبل نهاية التقرير لطول المدة، فالقائمة ناقصة. اضغط «تحديث من أساس» لإعادة المحاولة.</p>' : ''}`;
}
function viewAsasStock() {
  const head = '<h2>المخزون</h2>';
  if (!asStockOk()) return head + '<p class="note">لا تملك صلاحية هذا القسم.</p>';
  if (AS.err) return head + `<p class="note">${esc(AS.err)}</p><button class="btn" data-as="reload">إعادة المحاولة</button>`;
  if (!AS.loaded) { asLoad(); return head + '<p class="sub">جارٍ جلب المخزون من أساس…</p>'; }
  return head + `<div id="as-top">${asTop()}</div>
  <div class="tool as-tool"><div class="grow"><input id="as-q" type="search" placeholder="ابحث برقم الصنف أو الاسم أو التصنيف" autocomplete="off" value="${esc(AS.q)}" aria-label="بحث في مخزون أساس"></div>${sortBtn('as')}<button class="btn" type="button" data-as="inb">بضاعة في الطريق</button></div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية">${[['all', 'الكل'], ['high', 'سعرها أعلى من التكلفة'], ['zero', 'كميتها صفر أو أقل']].filter(x => asCostOk() || x[0] === 'all' || x[0] === 'zero').map(x => `<button type="button" data-as="f" data-v="${x[0]}" class="${AS.f === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="as-cnt"></p>
  <div class="tw"><table class="cu-t"><thead><tr><th>رقم الصنف</th><th>الاسم</th><th>التصنيف</th><th>الكمية</th><th>في الطريق</th><th>التكلفة</th><th>أدنى سعر</th><th>الجملة</th><th>البيع</th></tr></thead><tbody id="as-body"></tbody></table></div>
  <button class="btn" id="as-more" data-as="more" style="margin-top:10px;display:none"></button>`;
}
/* أيقونة «بصير»: الباء بنقطتها الذهبية. الحالة s = idle | read | done | hello */
function bsrDefs() { if (document.getElementById('bsr-defs') || !document.body) return; const d = document.createElement('div'); d.id = 'bsr-defs'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = '<svg width="0" height="0"><defs><linearGradient id="bsrG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--bsr)"/><stop offset="1" style="stop-color:var(--bsr2)"/></linearGradient><radialGradient id="bsrD" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" style="stop-color:var(--bsr-gold)"/><stop offset="1" stop-color="#c47d12"/></radialGradient></defs></svg>'; document.body.appendChild(d); }
function bsrIco(s, cls) { bsrDefs(); return '<svg class="bsr' + (cls ? ' ' + cls : '') + '" data-s="' + (s || 'idle') + '" viewBox="0 0 64 64" aria-hidden="true"><path class="bw" pathLength="100" d="M9 15v17c0 8 5.5 12 13 12h20c7.5 0 13-4 13-12"/><path class="bfr" d="M5 15V5h10M49 5h10v10M59 49v10H49M15 59H5V49"/><g class="bdg"><circle class="rg" cx="32" cy="53" r="8.2"/><circle class="bd" cx="32" cy="53" r="5"/><circle class="gl" cx="33.7" cy="51.2" r="1.4"/></g></svg>'; }
