'use strict';
/* ---------- مخزون أساس: قراءة فقط عبر الدالة asas-read، باتصال شركة المستخدم ---------- */
const AS = { autoErr: '', trunc: false, items: [], loaded: false, loading: false, err: '', q: '', f: 'all', lim: 200, upd: null, asOf: '', count: 0, mv: null, fullAt: 0, priceAt: 0, ref: false };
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
  stkIndex(); STK.loaded = true; STK.err = '';
}
async function asWait() { for (let k = 0; k < 120 && AS.loading; k++) await new Promise(r => setTimeout(r, 500)); }
async function asLoad(silent) {
  if (AS.loading) return; AS.loading = true; if (!silent) AS.err = '';
  /* بصمة حركة الأصناف وقت القراءة الكاملة: يقارَن بها عند «تحديث» فلا يُقرأ إلا ما تغيّر */
  const mvP = asMoves(); AS.mv = null;
  try { const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'stock', limit: 20000 }) }); AS.items = Array.isArray(r && r.items) ? r.items : []; AS.count = (r && r.count) || AS.items.length; AS.asOf = (r && r.asOf) || ''; AS.trunc = !!(r && r.truncated); AS.upd = Date.now(); AS.loaded = true; AS.autoErr = ''; AS.fullAt = AS.priceAt = Date.now(); mvP.then(m => { AS.mv = m; }); stkSyncFromAs(); }
  catch (e) { const m = e && e.status === 403 ? (asasOk() ? e.message : 'لا تملك صلاحية المخزون.') : 'تعذر جلب البيانات من أساس: ' + ((e && e.message) || ''); if (silent) AS.autoErr = m; else AS.err = m; }
  try { await inbLoad(true); } catch (e) { }
  AS.loading = false; if (page !== 'asas-stock' && page !== 'stock') return;
  /* التحديث الصامت يبدّل الملخص والجدول فقط، فلا يضيع موضع البحث أو التمرير */
  const t = silent && document.getElementById('as-top');
  if (t) { t.innerHTML = asTop(); asFill(); } else { $('#hist').innerHTML = viewAsasStock(); asFill(); }
}
/* حركة الأصناف منذ تاريخ محدّد: رقم الصنف ← بصمة حركته. null إن تعذّرت، فيُقرأ المخزون كاملًا */
async function asMoves(from) {
  try { const r = await dgCall('asas-read', { action: 'stockMoves', from }); return r && r.ok && !r.truncated ? { from: r.from, sig: new Map(r.items.map(x => [String(x.itemNo), x])) } : null; }
  catch (e) { return null; }
}
/* الأسعار والتكلفة من تقرير الأصناف وحده. أساس لا يوفّر «المتغير منها» فتُقرأ كلها؛ وإن اختلفت قائمة الأصناف نفسها قُرئ المخزون كاملًا */
const AS_PRICE_KEYS = ['itemName', 'categoryName', 'costPrice', 'sellingPrice', 'wholesalePrice', 'lowestPrice'];
async function asPrices() {
  const r = await dgCall('asas-read', { action: 'stockPrices' });
  if (!r || r.truncated || !Array.isArray(r.items)) return;
  const by = new Map(AS.items.map(i => [String(i.itemNo), i]));
  if (r.items.length !== AS.items.length || r.items.some(x => !by.has(String(x.itemNo)))) return asLoad(true);
  let ch = false;
  for (const x of r.items) { const i = by.get(String(x.itemNo)); for (const k of AS_PRICE_KEYS) if (i[k] !== x[k]) { i[k] = x[k]; ch = true; } }
  AS.priceAt = Date.now(); if (ch) stkSyncFromAs();
}
/* «تحديث»: يقرأ الأصناف التي تغيّرت حركتها فقط (ومنها المحذوفة والمعدّلة). القراءة الكاملة حين لا يمكن ذلك: صنف جديد، أو بلا معرّف، أو تغيّرات كثيرة.
   والتحديث التلقائي يقرأ كاملًا كل نصف ساعة لالتقاط الأسعار والتكلفة. */
async function asRefresh(auto) {
  if (AS.loading || AS.ref) return;
  AS.ref = true; asPaintTop();
  try {
    const now = AS.mv && !(auto && Date.now() - AS.fullAt > 1800000) ? await asMoves(AS.mv.from) : null;
    let list = null;
    if (now) {
      const by = new Map(AS.items.map(i => [String(i.itemNo), i]));
      const nos = [...new Set([...now.sig.keys(), ...AS.mv.sig.keys()])].filter(n => (now.sig.get(n) || {}).sig !== (AS.mv.sig.get(n) || {}).sig);
      list = nos.map(n => { const i = by.get(n); if (i && !i.itemId) i.itemId = (now.sig.get(n) || AS.mv.sig.get(n) || {}).itemId; return i; });
      if (list.length > 300 || list.some(i => !i || !i.itemId)) list = null;
    }
    if (list) {
      AS.upd = Date.now(); await asLive(list); await inbLoad(true); AS.mv = now; AS.autoErr = '';
      /* الكميات تظهر أولًا ثم الأسعار. التلقائي يقرأ الأسعار عند وجود حركة (تتغير بها التكلفة) أو كل 5 دقائق */
      if (!auto || list.length || Date.now() - AS.priceAt > 300000) { if (document.getElementById('as-body')) asFill(); await asPrices(); }
    }
    else await asLoad(true);
  } catch (e) { AS.autoErr = (e && e.message) || 'خطأ'; }
  AS.ref = false; asPaintTop(); if (document.getElementById('as-body')) asFill();
}
function asPaintTop() { const t = document.getElementById('as-top'); if (t) t.innerHTML = asTop(); }
/* سطر التحديث الموحّد في صفحات النظام المحاسبي: الوقت وزر «تحديث» فقط */
const updLine = (at, attr, busy, extra = '') => `<p class="sub">آخر تحديث: ${asTm(at)} · <button type="button" class="rl" ${attr}${busy ? ' disabled' : ''}>${busy ? 'جارٍ التحديث…' : 'تحديث'}</button>${extra}</p>`;
/* المتوفر للبيع = الكمية الفعلية − المحجوز (الحجز الفعّال لا يغيّر الفعلية في أساس لكنه ينقص المتوفر) */
const asAv = i => (i && i.qty != null ? (+i.qty || 0) - (+i.booked || 0) : null);
const asN = v => (v == null ? '<span class="mut">—</span>' : (+v === 0 ? '<span class="mut">0</span>' : '<b>' + stkNf(v) + '</b>'));
function asRows() {
  const q = AS.q.trim().toLowerCase(); let n = 0, html = ''; const shown = [];
  for (const i of AS.items) {
    const bad = asBad(i), lt = bad.filter(x => x[0] === 'lt');
    if (AS.f === 'under' && !lt.length) continue; if (AS.f === 'high' && !bad.some(x => x[0] === 'hi')) continue; if (AS.f === 'zero' && !(i.qty != null && +i.qty <= 0)) continue;
    if (q && !qHas((i.itemNo || '') + ' ' + (i.itemName || '') + ' ' + (i.categoryName || ''), q)) continue;
    n++; if (n > AS.lim) continue; shown.push(i);
    const pr = v => (+v > 0 ? stkNf(v) : '<span class="mut">—</span>'), w = [];
    if (lt.length) w.push(`<span class="asb bad">تحت التكلفة: ${lt.map(x => x[1]).join('، ')}</span>`);
    const eq = bad.filter(x => x[0] === 'eq'); if (eq.length) w.push(`<span class="asb eq">يساوي التكلفة: ${eq.map(x => x[1]).join('، ')}</span>`);
    const hi = bad.filter(x => x[0] === 'hi'); if (hi.length) w.push(`<span class="asb hi">أعلى من التكلفة بأكثر من 50%: ${hi.map(x => x[1]).join('، ')}</span>`);
    html += `<tr><td>${esc(i.itemNo)}</td><td>${esc(i.itemName)}${w.length ? '<div>' + w.join(' ') + '</div>' : ''}</td><td>${esc(i.categoryName || '')}</td><td class="${+i.qty <= 0 ? 'stk0' : ''}">${i.qty == null ? '<span class="mut">—</span>' : '<b>' + stkNf(i.qty) + '</b>'}</td><td>${asN(INB.loaded ? ((+i.inTransit || 0) + inbQty(i.itemNo)) : i.inTransit)}</td><td>${pr(i.costPrice)}</td><td>${pr(i.lowestPrice)}</td><td>${pr(i.wholesalePrice)}</td><td>${pr(i.sellingPrice)}</td></tr>`;
  }
  return { html, n, more: n > AS.lim, shown };
}
function asFill() {
  const t = document.getElementById('as-body'); if (!t) return; const r = asRows(); AS.shown = r.shown;
  t.innerHTML = r.html || '<tr><td colspan="9" class="mut">لا توجد أصناف مطابقة.</td></tr>';
  const m = document.getElementById('as-more'); if (m) { m.style.display = r.more ? '' : 'none'; m.textContent = 'عرض المزيد (' + Math.max(0, r.n - AS.lim) + ')'; }
  const c = document.getElementById('as-cnt'); if (c) c.textContent = r.n + ' صنف';
}
const asTm = ts => { try { return new Date(ts).toLocaleTimeString('en-GB'); } catch (e) { return ''; } };
/* تحديث سريع لأرصدة أصناف محدّدة من أساس (الكمية والمحجوز وقيد التحويل فقط) دون سحب المخزون كله؛ يحتاج رقم الصنف (itemId) الذي يأتي مع السحب الكامل */
async function asLive(list) {
  const ids = [], by = new Map();
  for (const i of list) if (i && i.itemId) { ids.push(i.itemId); by.set(String(i.itemNo), i); }
  if (!ids.length) return false;
  let ch = false;
  for (let k = 0; k < ids.length; k += 60) {
    const r = await dgCall('asas-read', { action: 'stockItems', itemIds: ids.slice(k, k + 60) });
    (Array.isArray(r && r.items) ? r.items : []).forEach(x => { const i = by.get(String(x.itemNo)); if (i && (i.qty !== x.qty || i.booked !== x.booked || i.inTransit !== x.inTransit)) { i.qty = x.qty; i.booked = x.booked; i.inTransit = x.inTransit; ch = true; } });
  }
  AS.live = Date.now(); if (ch) stkSyncFromAs();
  return ch;
}
/* كل 20 ثانية تُحدَّث أرصدة الأصناف الظاهرة على الشاشة فقط في صفحة المخزون (حتى 60 صنفًا) */
async function asLiveTick() {
  if (document.hidden || AS.liveBusy || AS.loading || !AS.loaded || (page !== 'asas-stock' && page !== 'stock') || !asStockOk() || document.querySelector('dialog[open]')) return;
  const body = document.getElementById('as-body'); if (!body || !AS.shown) return;
  const nos = new Set([...body.querySelectorAll('tr')].filter(tr => { const r = tr.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map(tr => tr.firstElementChild && tr.firstElementChild.textContent.trim()));
  const list = AS.shown.filter(i => nos.has(String(i.itemNo))).slice(0, 60); if (!list.length) return;
  AS.liveBusy = true;
  try { const ch = await asLive(list); AS.liveErr = ''; if (ch && (page === 'asas-stock' || page === 'stock')) asFill(); } catch (e) { AS.liveErr = (e && e.message) || 'خطأ'; /* يبقى السحب الكامل الدوري */ }
  AS.liveBusy = false;
}
setInterval(asLiveTick, 20000);
function asTop() {
  const tq = AS.items.reduce((s, i) => s + (+i.qty || 0), 0), tc = AS.items.reduce((s, i) => s + (+i.qty || 0) * (+i.costPrice || 0), 0), lt = AS.items.filter(i => asBad(i).some(x => x[0] === 'lt')).length, z = AS.items.filter(i => i.qty != null && +i.qty <= 0).length, hiN = AS.items.filter(i => asBad(i).some(x => x[0] === 'hi')).length;
  return `${updLine(AS.upd, 'data-as="reload"', AS.ref)}${AS.autoErr ? `<p class="note">تعذّر التحديث التلقائي الأخير: ${esc(AS.autoErr)}</p>` : ''}${AS.liveErr ? `<p class="note">تعذّر التحديث السريع للأصناف الظاهرة (يستمر التحديث الكامل): ${esc(AS.liveErr)}</p>` : ''}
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
  <div class="tool"><div class="grow"><input id="as-q" type="search" placeholder="ابحث برقم الصنف أو الاسم أو التصنيف" autocomplete="off" value="${esc(AS.q)}" aria-label="بحث في مخزون أساس"></div><button class="btn" type="button" data-as="inb">بضاعة في الطريق</button></div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية">${[['all', 'الكل'], ['high', 'سعرها أعلى من التكلفة'], ['zero', 'كميتها صفر أو أقل']].filter(x => asCostOk() || x[0] === 'all' || x[0] === 'zero').map(x => `<button type="button" data-as="f" data-v="${x[0]}" class="${AS.f === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="as-cnt"></p>
  <div class="tw"><table class="cu-t"><thead><tr><th>رقم الصنف</th><th>الاسم</th><th>التصنيف</th><th>الكمية</th><th>في الطريق</th><th>التكلفة</th><th>أدنى سعر</th><th>الجملة</th><th>البيع</th></tr></thead><tbody id="as-body"></tbody></table></div>
  <button class="btn" id="as-more" data-as="more" style="margin-top:10px;display:none"></button>`;
}
/* أيقونة «بصير»: الباء بنقطتها الذهبية. الحالة s = idle | read | done | hello */
function bsrDefs() { if (document.getElementById('bsr-defs') || !document.body) return; const d = document.createElement('div'); d.id = 'bsr-defs'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = '<svg width="0" height="0"><defs><linearGradient id="bsrG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--bsr)"/><stop offset="1" style="stop-color:var(--bsr2)"/></linearGradient><radialGradient id="bsrD" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" style="stop-color:var(--bsr-gold)"/><stop offset="1" stop-color="#c47d12"/></radialGradient></defs></svg>'; document.body.appendChild(d); }
function bsrIco(s, cls) { bsrDefs(); return '<svg class="bsr' + (cls ? ' ' + cls : '') + '" data-s="' + (s || 'idle') + '" viewBox="0 0 64 64" aria-hidden="true"><path class="bw" pathLength="100" d="M9 15v17c0 8 5.5 12 13 12h20c7.5 0 13-4 13-12"/><path class="bfr" d="M5 15V5h10M49 5h10v10M59 49v10H49M15 59H5V49"/><g class="bdg"><circle class="rg" cx="32" cy="53" r="8.2"/><circle class="bd" cx="32" cy="53" r="5"/><circle class="gl" cx="33.7" cy="51.2" r="1.4"/></g></svg>'; }
