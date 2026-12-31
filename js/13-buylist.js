'use strict';
/* ===== قائمة الشراء: ترتيب الأصناف التي تنفد أو قاربت على النفاد، مع قراءة الذكاء ===== */
const BY = { sold: null, span: 90, loading: false, err: '', days: 90, cover: 30, target: 45, f: 'all', q: '', ai: {}, aiBusy: false, aiMsg: '', sel: {}, qty: {}, path: '', upd: null, trunc: false };
const byN = v => { v = +v; return isFinite(v) ? v : 0; };
function byRedraw() { if (page !== 'asas-buy') return; const h = $('#hist'); if (h) { h.innerHTML = viewAsasBuy(); byFill(); } }
/* مبيعات الأصناف: تُحفظ في السحابة (analysis_cache) فتظهر القائمة فورًا من آخر حساب، ثم تُحدَّث بصمت في الخلفية إن مضى على الحفظ أكثر من 10 دقائق. جلب المخزون ومبيعات أساس والوارد يجري معًا لا بالتتابع */
const BY_FRESH = 10 * 60e3;
const bySalesApply = (r, at) => { BY.sold = new Map((r.sold || []).map(x => [String(x.itemNo), x])); BY.span = r.days || BY.days; BY.path = r.path || ''; BY.trunc = !!r.truncated; BY.upd = at; };
const bySalesPut = (key, r, at) => cloud.http('/rest/v1/analysis_cache?on_conflict=user_id,k', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ k: key, v: { at, days: r.days || BY.days, path: r.path || '', trunc: !!r.truncated, sold: (r.sold || []).map(x => [String(x.itemNo), byN(x.qty)]) }, updated_at: new Date().toISOString() }]) }).catch(() => { });
const bySalesErr = r => 'تعذر تحديد تقرير مبيعات الأصناف في أساس.' + (r && r.tried && r.tried.length ? ' جُرّب: ' + r.tried.map(x => x.path.split('/').slice(-2, -1)[0] + (x.error ? ' (' + String(x.error).slice(0, 60) + ')' : x.rows === 0 ? ' (فارغ)' : ' (حقول غير مفهومة)')).join('، ') : '');
async function byLoad() {
  if (BY.loading) return; BY.loading = true; BY.err = ''; const force = BY.force, key = 'buysales:' + BY.days; BY.force = false;
  try {
    const cg = force ? Promise.resolve(null) : acx.get(key).catch(() => null);
    const stockP = (async () => { if (!AS.loaded) { if (AS.loading) await asWait(); if (!AS.loaded) await asLoad(true); } })(), inbP = inbLoad(true);
    const cached = await cg, hit = cached && Array.isArray(cached.sold) && cached.at;
    const fetchSales = () => cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'sales', days: BY.days }) });
    const salesP = !hit || Date.now() - cached.at > BY_FRESH ? fetchSales() : null; salesP && salesP.catch(() => { });
    await Promise.all([stockP, inbP]);
    if (!AS.loaded) throw new Error('تعذر تحميل المخزون من أساس.');
    if (hit) {
      bySalesApply({ sold: cached.sold.map(x => ({ itemNo: x[0], qty: x[1] })), days: cached.days, path: cached.path, truncated: cached.trunc }, cached.at); BY.ai = {}; await byCacheLoad();
      BY.loading = false; byRedraw();
      if (salesP) { try { const r = await salesP; if (r && r.ok) { const at = Date.now(); bySalesApply(r, at); BY.ai = {}; await byCacheLoad(); bySalesPut(key, r, at); byRedraw(); } } catch (_) { /* تبقى النسخة المحفوظة */ } }
      byAiAuto(); return;
    }
    const r = await salesP;
    if (!r || !r.ok) { BY.sold = null; BY.err = bySalesErr(r); }
    else { const at = Date.now(); bySalesApply(r, at); BY.ai = {}; await byCacheLoad(); bySalesPut(key, r, at); }
  } catch (e) { BY.sold = null; BY.err = e && e.status === 403 ? 'هذا القسم لحساب المالك فقط.' : 'تعذر جلب المبيعات من أساس: ' + ((e && e.message) || ''); }
  BY.loading = false; byRedraw(); byAiAuto();
}
/* قائمة قرأها بصير من قبل: ما تغيّرت أرقامه أو دخل جديدًا يُقرأ وحده دون ضغط الزر. وما لم يُقرأ قط ينتظر الزر */
function byAiAuto() { if (page === 'asas-buy' && bsrOn() && Object.keys(BY.ai).length && byRows().some(r => !BY.ai[r.no])) byAi(true); }
/* قراءة بصير محفوظة في السحابة (analysis_cache): تُستعاد عند فتح القائمة، ولا يُرسل إلى بصير إلا الصنف الذي تغيّرت أرقامه */
const bySig = r => [Math.round((r.qty + r.inb) * 100) / 100, r.sold, BY.span, r.sug].join('|');
async function byCacheLoad() {
  let l = []; try { l = await acx.list('buy:'); } catch (_) { }
  BY.cache = new Map(l.filter(x => x && x.v).map(x => [String(x.k).slice(4), x.v]));
  const prev = BY.ext; BY.ext = true; const all = byRows(); BY.ext = prev; let n = 0, mon = false;
  all.forEach(r => { const c = BY.cache.get(r.no); if (c && c.s === bySig(r)) { BY.ai[r.no] = { no: r.no, tag: c.t, reason: String(c.r || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632), qty: c.q, s: c.s }; n++; if (r.st === 'x') mon = true; } });
  if (n) { if (mon) BY.ext = true; BY.aiMsg = n === byRows().length ? 'هذه قراءة بصير المحفوظة، ولم تتغير أرقام الأصناف منذ آخر قراءة.' : 'قراءة بصير محفوظة لـ ' + n + ' صنفًا. اضغط «رأي بصير» ليقرأ الأصناف الجديدة أو المتغيرة فقط.'; }
}
const byCachePut = arr => arr.length ? cloud.http('/rest/v1/analysis_cache?on_conflict=user_id,k', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(arr.map(x => ({ k: 'buy:' + x.no, v: { s: x.s, t: x.tag, r: x.reason, q: x.qty }, updated_at: new Date().toISOString() }))) }).catch(() => { }) : null;
function byRows() {
  const out = []; if (!BY.sold) return out; const q = BY.q.trim().toLowerCase();
  for (const i of AS.items) {
    const no = String(i.itemNo), s = BY.sold.get(no), sold = s ? Math.max(0, byN(s.qty)) : 0, inb = inbQty(no), qty = byN(asAv(i)), eff = qty + inb, rate = sold / BY.span, e = eff <= 0;
    const cover = e ? 0 : rate > 0 ? eff / rate : Infinity;
    const mon = BY.ext && !e && rate > 0 && cover > BY.cover && cover <= BY.cover * 2;
    if (!((e && sold > 0) || (rate > 0 && cover <= BY.cover) || mon)) continue;
    if (q && !qHas(no + ' ' + (i.itemName || ''), q)) continue;
    const st = e ? 'e' : cover <= 7 ? 'c' : mon ? 'x' : 'w';
    out.push({ no, name: i.itemName || '', qty, inb, sold, rate, cover, st, sug: Math.max(1, Math.ceil(rate * BY.target - eff)) }); /* eff سالبًا يُضاف: يُعوَّض العجز ثم تُغطى المدة */
  }
  out.sort((a, b) => (a.st === 'x') !== (b.st === 'x') ? (a.st === 'x' ? 1 : -1) : (a.st === 'e') !== (b.st === 'e') ? (a.st === 'e' ? -1 : 1) : a.st === 'e' ? b.sold - a.sold : a.cover - b.cover);
  return out;
}
const BY_ST = { e: 'منتهٍ', c: 'حرج', w: 'قارب على النفاد', x: 'للمراقبة' }, BY_AI = { buy: 'اشترِ الآن', watch: 'راقب' };
/* الكمية المطلوبة: ما كتبه الموظف، وإلا اقتراح بصير على ألا يقل عن العجز، وإلا الحساب */
const byQ = r => BY.qty[r.no] != null ? BY.qty[r.no] : BY.ai[r.no] ? Math.max(BY.ai[r.no].qty, Math.ceil(-(r.qty + r.inb))) : r.sug;
const byCov = r => r.st === 'e' ? 'منتهٍ' : isFinite(r.cover) ? Math.max(1, Math.round(r.cover)) + ' يومًا' : '—';
function byShown() { return byRows().filter(r => BY.f === 'all' || r.st === BY.f); }
function viewAsasBuy() {
  const head = '<h2>قائمة الشراء</h2>';
  if (!asasPg('asas-buy')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  if (BY.err) return head + `<p class="note">${esc(BY.err)}</p><button class="btn" data-by="reload">إعادة المحاولة</button>`;
  if (!BY.sold) { byLoad(); return head + '<p class="sub">جارٍ حساب سرعة البيع من أساس…</p>'; }
  const all = byRows(), n = k => all.filter(r => r.st === k).length;
  const grp = (k, lbl, arr) => `<div class="cp-vw stk-bf" role="group" aria-label="${lbl}"><span class="mut" style="padding:0 6px">${lbl}</span>${arr.map(x => `<button type="button" data-by="${k}" data-v="${x[0]}" class="${String(BY[k]) === String(x[0]) ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
  return head + asStaleBar() + `${BY.trunc ? '<p class="note">توقفت قراءة المبيعات قبل نهاية التقرير، فالأرقام ناقصة.</p>' : ''}
  <div class="stk-sum"><div><span>أصناف منتهية لها مبيعات</span><b class="${n('e') ? 'stk0' : ''}">${n('e')}</b></div><div><span>أصناف حرجة (تكفي 7 أيام فأقل)</span><b>${n('c')}</b></div><div><span>أصناف قاربت على النفاد</span><b>${n('w')}</b></div></div>
  ${grp('days', 'مدة قياس البيع', [[30, '30 يومًا'], [90, '90 يومًا'], [180, '180 يومًا']])}${grp('cover', 'قارب على النفاد إذا كفى', [[14, '14 يومًا'], [30, '30 يومًا'], [45, '45 يومًا']])}${grp('target', 'الكمية تغطي', [[30, '30 يومًا'], [45, '45 يومًا'], [60, '60 يومًا']])}${grp('f', 'الحالة', [['all', 'الكل'], ['e', 'منتهٍ'], ['c', 'حرج'], ['w', 'قارب على النفاد']].concat(BY.ext ? [['x', 'للمراقبة']] : []))}
  <div class="tool"><div class="grow"><input id="by-q" type="search" placeholder="ابحث برقم الصنف أو الاسم" autocomplete="off" value="${esc(BY.q)}" aria-label="بحث في قائمة الشراء"></div>
  <button class="btn bsr-btn" type="button" data-by="ai" ${BY.aiBusy ? 'disabled' : ''}>${BY.aiBusy ? bsrIco('read') + 'بصير يقرأ…' : bsrIco('idle') + 'رأي بصير'}</button> <button class="btn" type="button" data-by="export">عرض القائمة وتصديرها</button></div>
  <div id="by-bz">${byBzHtml()}</div>
  <p class="mut" style="margin:8px 2px" id="by-cnt"></p>
  <div class="tw"><table class="cu-t"><thead><tr><th><input type="checkbox" data-byk="all" aria-label="تحديد الكل"></th><th>رقم الصنف</th><th>الاسم</th><th>الكمية</th><th>المباع</th><th>يكفي</th><th>الحالة</th><th>الكمية المطلوبة</th><th class="bsr-th">${bsrIco('idle')}رأي بصير</th></tr></thead><tbody id="by-body"></tbody></table></div>`;
}
function byFill() {
  const t = document.getElementById('by-body'); if (!t) return; const rows = byShown(); const fr = BY.fresh; BY.fresh = null;
  t.innerHTML = rows.map(r => { const a = BY.ai[r.no]; return `<tr${fr && fr.has(r.no) ? ' class="by-in"' : ''}><td><input type="checkbox" data-byk="sel" data-no="${esc(r.no)}" ${BY.sel[r.no] ? 'checked' : ''} aria-label="تحديد"></td><td>${esc(r.no)}</td><td>${esc(r.name)}</td><td class="${r.qty <= 0 ? 'stk0' : ''}"><bdi dir="ltr">${stkNf(r.qty)}</bdi>${r.inb ? `<div class="mut" style="font-size:12px">+ ${stkNf(r.inb)} في الطريق</div>` : ''}</td><td>${stkNf(r.sold)}</td><td>${byCov(r)}</td><td><span class="byb ${r.st}">${BY_ST[r.st]}</span></td><td><input type="number" min="0" step="1" class="by-q" data-byk="qty" data-no="${esc(r.no)}" value="${byQ(r)}" aria-label="الكمية المطلوبة"></td><td>${a ? `<span class="byb ${a.tag}">${BY_AI[a.tag]}</span><div class="mut" style="font-size:12px">${esc(a.reason)}</div>` : '<span class="mut">—</span>'}</td></tr>`; }).join('') || '<tr><td colspan="9" class="mut">لا توجد أصناف تحتاج إلى شراء بهذه الشروط.</td></tr>';
  const c = document.getElementById('by-cnt'); if (c) c.textContent = rows.length + ' صنف';
}
const byAiCnt = () => { const c = { buy: 0, watch: 0, skip: 0 }; Object.values(BY.ai).forEach(x => { if (c[x.tag] != null) c[x.tag]++; }); return c; };
function byBzHtml() {
  if (BY.aiBusy) { const p = BY.prog || { done: 0, total: 0 }; return `<div class="by-bz run" role="status" aria-live="polite">${bsrIco('read')}<div class="tx"><b>بصير يقرأ قائمتك…</b><span>${p.done ? 'يقرأ الأصناف: ' + p.done + ' من ' + p.total : 'يجمع أرقام المبيعات والكميات من أساس'}</span></div></div>`; }
  if (BY.aiMsg) { const c = byAiCnt(), ok = Object.keys(BY.ai).length > 0; return `<div class="by-bz done" role="status">${bsrIco(ok ? 'done' : 'idle')}<div class="tx"><b>${ok ? 'هذه قراءة بصير' : 'بصير'}</b><span>${esc(BY.aiMsg)}</span>${ok ? `<div class="chips"><span class="byb buy">اشترِ الآن: ${c.buy}</span><span class="byb watch">راقب: ${c.watch}</span></div>` : ''}</div></div>`; }
  return '';
}
function byBz() { const e = document.getElementById('by-bz'); if (e) e.innerHTML = byBzHtml(); }
/* auto: يُكمل الناقص من القائمة الحالية دون توسيعها إلى أصناف المراقبة */
const byAi = auto => BY.aiBusy ? BY.aiJob : (BY.aiJob = byAiRun(auto));
async function byAiRun(auto) {
  const q0 = BY.q; if (auto) BY.q = ''; if (!auto) BY.ext = true; const all = byRows(); BY.q = q0; if (!all.length) { if (!auto) BY.ext = false; return; }
  const rows = all.filter(r => !(BY.ai[r.no] && BY.ai[r.no].s === bySig(r)));
  if (!rows.length) { if (!auto) BY.aiMsg = 'لا تغيّر في أرقام الأصناف منذ آخر قراءة، فلم يُرسل شيء إلى بصير.'; if (!auto) byRedraw(); return; }
  rows.forEach(r => { delete BY.ai[r.no]; });
  BY.aiBusy = true; BY.aiMsg = ''; BY.fresh = new Set(); BY.prog = { done: 0, total: rows.length }; byRedraw();
  const CH = 40, total = rows.length, again = new Set(); let fail = '', got = 0;
  while (rows.length) {
    const part = rows.splice(0, CH);
    try {
      const r = await cloud.http('/functions/v1/basir', { method: 'POST', body: JSON.stringify({ mode: 'buy', company: basirCtx(), rows: part.map(x => ({ no: x.no, name: x.name, qty: x.qty + (x.inb || 0), sold: x.sold, days: BY.span, rate: x.rate, cover: isFinite(x.cover) ? x.cover : null, suggested: x.sug })) }) });
      const sg = new Map(part.map(x => [x.no, bySig(x)])), it = ((r && r.items) || []).filter(x => sg.has(x.no)); it.forEach(x => { if (x.tag !== 'buy') x.tag = 'watch'; x.reason = String(x.reason || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632); x.s = sg.get(x.no); BY.ai[x.no] = x; (BY.fresh = BY.fresh || new Set()).add(x.no); got++; }); byCachePut(it.filter(x => x.s));
      /* صنف أسقطه الرد يُطلب مرة ثانية فقط */
      part.forEach(x => { if (!BY.ai[x.no] && !again.has(x.no)) { again.add(x.no); rows.push(x); } });
    } catch (e) { fail = e && e.status === 429 ? 'الخدمة مشغولة، أعد المحاولة بعد قليل.' : e && e.status === 403 ? 'هذه الميزة لحساب المالك فقط.' : e && e.status === 404 ? 'دالة بصير غير منشورة بالإصدار المطلوب في Supabase.' : 'تعذرت القراءة الآن.'; break; }
    BY.prog.done = Math.min(total, got); byBz(); byFill();
  }
  BY.aiMsg = fail ? (got ? 'قرأ بصير ' + got + ' صنفًا من ' + total + ' ثم توقف: ' + fail : fail) : 'قرأ بصير ' + (got === all.length ? 'كل الأصناف (' + got + ')' : got + ' صنفًا جديدًا أو متغيّرًا، وبقيت قراءة الباقي كما هي') + '. القرار لك، والكمية قابلة للتعديل.';
  BY.aiBusy = false; byRedraw();
}
