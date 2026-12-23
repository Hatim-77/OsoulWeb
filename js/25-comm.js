/* ---------- قسم «التواصل مع العميل» لفريق الشركة ---------- */
const SC = { cur: '', q: '', cust: null, last: {} };
const scCust = id => (SC.cust || []).find(c => c.id === id);
const scName = c => c.company || c.name || '—';
const scUnread = () => (OR && OR.unread ? OR.unread.size : 0);
const scBadgeHtml = () => scUnread() ? `<span class="ordn">${scUnread()}</span>` : '';
function scBadge() { portBadge(); document.querySelectorAll('button[data-page="chats"]').forEach(b => { const o = b.querySelector('.ordn'); if (o) o.remove(); if (scUnread()) b.insertAdjacentHTML('beforeend', scBadgeHtml()); }); }
function viewChats() {
  const head = '<h2>التواصل مع العميل</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض المحادثات.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div style="margin:0 0 10px">' + chSoundBtn('btn sm') + '</div><div id="sc-body">' + SKL(4) + '</div>';
}
async function scLoad() {
  const s = orS(); if (!s.loaded) await orLoad();
  if (!orS().loaded && page === 'chats') { if (orS().err) { const b = document.getElementById('sc-body'); if (b) b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل المحادثات.</p>'; } else setTimeout(scLoad, 600); return; }
  try {
    SC.cust = await cloud.http('/rest/v1/customers?select=id,owner_id,name,company,city,phone&order=name&limit=1000') || [];
    const m = await cloud.http('/rest/v1/order_messages?select=customer_id,created_at&order=created_at.desc&limit=400') || []; SC.last = {}; m.forEach(x => { if (x.customer_id && !SC.last[x.customer_id]) SC.last[x.customer_id] = new Date(x.created_at).getTime(); });
  } catch (e) { const b = document.getElementById('sc-body'); if (b) b.innerHTML = '<p class="note">المحادثة غير مفعّلة بعد: شغّل ملف order-chat.sql في Supabase.</p>'; return; }
  scDraw();
}
function scDraw() {
  const b = document.getElementById('sc-body'); if (!b || page !== 'chats') return;
  b.innerHTML = '<div class="sc"><div class="sc-l"><input id="sc-q" class="inp" type="search" placeholder="ابحث باسم العميل أو جواله" value="' + esc(SC.q) + '" aria-label="بحث"><div id="sc-list"></div></div><div class="sc-c" id="sc-chat"></div></div>';
  scList(); scChat();
}
/* قائمة المحادثات: العملاء الذين لديهم محادثة، وعند البحث كل العملاء ليتمكن الموظف من بدء محادثة */
function scRows() {
  const q = normAr(SC.q), un = orS().unread || new Set(), L = SC.last || {};
  return (SC.cust || []).filter(c => q ? qHas([c.name, c.company, c.phone, c.city].join(' '), q) : (L[c.id] || un.has(c.id))).sort((x, y) => (un.has(y.id) - un.has(x.id)) || (L[y.id] || 0) - (L[x.id] || 0));
}
function scList() {
  const el = document.getElementById('sc-list'); if (!el) return; const un = orS().unread || new Set(), L = scRows();
  if (!L.some(r => r.id === SC.cur)) SC.cur = L.length ? L[0].id : '';
  el.innerHTML = L.slice(0, 80).map(r => `<button type="button" class="sc-li${r.id === SC.cur ? ' on' : ''}" data-sc="${r.id}"><span>${esc(scName(r))}</span>${un.has(r.id) ? '<span class="chu">جديدة</span>' : ''}</button>`).join('') || '<p class="note">' + (SC.q ? 'لا نتائج.' : 'لا توجد محادثات بعد. ابحث عن عميل لبدء محادثة معه.') + '</p>';
}
function scChat() {
  const el = document.getElementById('sc-chat'); if (!el) return; const r = scCust(SC.cur);
  if (!r) { el.innerHTML = ''; return; } orS().cur = r;
  el.innerHTML = `<div class="sc-t">${esc(scName(r))}${r.phone ? ' · <span dir="ltr">' + esc(r.phone) + '</span>' : ''}</div>` + chBox(r.id, 's'); chLoad(r.id, 's');
  cloud.http('/rest/v1/chat_locks?select=locked&customer_id=eq.' + r.id + '&limit=1').then(L => { SC.lk = SC.lk || {}; SC.lk[r.id] = !!(L && L[0] && L[0].locked); chLockBtn(r.id); }).catch(() => { });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b || page !== 'chats') return; SC.cur = b.dataset.sc; scList(); scChat(); });
document.addEventListener('input', e => { if (e.target && e.target.id === 'sc-q') { SC.q = e.target.value; const o = SC.cur; scList(); if (SC.cur !== o) scChat(); } });
/* إحصائيات استخدام بوابة العملاء (للمدير): الدخول والمدة والصفحات وأكثر العملاء استخدامًا */
const orKind = d => { const k = catOf(d || ''); return CAT_NAME[k] || (k === 'أخرى' ? 'أخرى' : k); };
var PS = null;
function psS() { return PS || (PS = { d: 30, data: null, rep: null, tab: 'use', loading: false, err: '' }); }
function viewPStats() {
  const head = '<h2>الإحصائيات والتقارير</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض الإحصائيات.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  const s = psS();
  return head + `<div class="tool" id="ps-tabs">${[['use', 'استخدام البوابة'], ['ret', 'المرتجعات'], ['chat', 'الشكاوى والاستفسارات']].map(([k, t]) => `<button class="btn ${s.tab === k ? 'primary' : ''}" data-pst="${k}">${t}</button>`).join('')}</div><div id="ps-body">` + SKL(5) + '</div>';
}
async function psLoad(force) {
  const s = psS(); if (s.loading) return; const rp = s.tab !== 'use'; if ((rp ? s.rep : s.data) && !force) { psDraw(); return; }
  s.loading = true; s.err = '';
  try { if (rp) s.rep = await cloud.http('/rest/v1/rpc/staff_reports', { method: 'POST', body: JSON.stringify({ p_days: s.d }) }); else s.data = await cloud.http('/rest/v1/rpc/staff_portal_stats', { method: 'POST', body: JSON.stringify({ p_days: s.d }) }); }
  catch (e) { s.err = String((e && e.message) || e); }
  s.loading = false; psDraw();
}
const psDur = sec => { sec = Math.round(sec || 0); if (sec < 60) return sec + ' ث'; const m = Math.round(sec / 60); if (m < 60) return m + ' د'; const h = Math.floor(m / 60), r = m % 60; return h + ' س' + (r ? ' و' + r + ' د' : ''); };
const PS_PG = { order: 'طلب جديد', orders: 'طلباتي', fav: 'المفضلة', docs: 'فواتيري', chat: 'تواصل معنا', returns: 'المرتجعات', settings: 'الإعدادات' };
function psDraw() {
  const b = document.getElementById('ps-body'); if (!b || page !== 'pstats') return; const s = psS();
  if (s.tab !== 'use') { psDrawRep(b, s); return; }
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل الإحصائيات: ' + esc(s.err.slice(0, 140)) + '</p><p class="note">إن لم تُشغّل ملف portal-stats.sql في Supabase بعد، فشغّله أولًا.</p>'; return; }
  if (!s.data) { b.innerHTML = SKL(5); return; }
  const d = s.data, tile = (l, v, sub) => `<div class="tile"><div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  const dev = d.devices || {}, dv = ['mobile', 'tablet', 'desktop'].map(k => [{ mobile: 'جوال', tablet: 'لوحي', desktop: 'حاسب' }[k], dev[k] || 0]).filter(x => x[1]);
  const pg = d.pages || [], pmax = Math.max(1, ...pg.map(x => x.n)), cs = d.customers || [], day = d.daily || [], dmax = Math.max(1, ...day.map(x => x.sessions));
  const bar = (n, m) => `<span style="display:inline-block;height:8px;border-radius:4px;background:var(--accent,#d6382f);width:${Math.max(4, Math.round(n / m * 100))}%;vertical-align:middle"></span>`;
  b.innerHTML = `<div class="tool"><div class="grow"></div>${[7, 30, 90].map(n => `<button class="btn ${s.d === n ? 'primary' : ''}" data-ps="${n}">${n === 7 ? 'آخر أسبوع' : n === 30 ? 'آخر شهر' : 'آخر 3 أشهر'}</button>`).join('')}</div>
  <div class="tiles">${tile('دخلوا اليوم', d.active_1d, 'عميل خلال آخر 24 ساعة')}${tile('دخلوا هذا الأسبوع', d.active_7d, 'من ' + d.customers_total + ' عميل')}${tile('دخلوا هذا الشهر', d.active_30d, 'من ' + d.customers_total + ' عميل')}</div>
  <div class="tiles">${tile('عدد الزيارات', d.sessions, 'خلال الفترة المختارة')}${tile('متوسط مدة الزيارة', psDur(d.avg_secs), 'إجمالي ' + psDur(d.total_secs))}${tile('طلبوا فعلًا', d.ordered, 'من أصل ' + d.users + ' دخلوا')}</div>
  ${dv.length ? `<p class="note">الأجهزة: ${dv.map(([n, v]) => n + ' ' + v).join(' · ')}</p>` : ''}
  <h3 style="margin:18px 0 8px">الصفحات الأكثر زيارة</h3>${pg.length ? `<table class="tbl"><tbody>${pg.map(x => `<tr><td style="width:34%">${esc(PS_PG[x.page] || x.page)}</td><td>${bar(x.n, pmax)}</td><td style="width:60px;text-align:end">${x.n}</td></tr>`).join('')}</tbody></table>` : '<p class="note">لا توجد زيارات مسجّلة بعد؛ يبدأ التسجيل من أول دخول للعملاء بعد تحديث التطبيق.</p>'}
  <h3 style="margin:18px 0 8px">الزيارات اليومية</h3>${day.length ? `<table class="tbl"><tbody>${day.slice().reverse().map(x => `<tr><td style="width:34%">${esc(x.d)}</td><td>${bar(x.sessions, dmax)}</td><td style="width:110px;text-align:end">${x.sessions} زيارة · ${x.users} عميل</td></tr>`).join('')}</tbody></table>` : '<p class="note">—</p>'}
  <h3 style="margin:18px 0 8px">العملاء</h3>${cs.length ? `<table class="tbl"><thead><tr><th>العميل</th><th>الزيارات</th><th>المدة</th><th>الصفحات</th><th>آخر دخول</th></tr></thead><tbody>${cs.map(x => `<tr><td>${esc(x.name || '—')}</td><td>${x.sessions}</td><td>${psDur(x.secs)}</td><td>${x.pages}</td><td>${fmtWhen(new Date(x.last_seen).getTime())}</td></tr>`).join('')}</tbody></table>` : '<p class="note">لا يوجد عملاء دخلوا خلال هذه الفترة.</p>'}`;
}
document.addEventListener('click', e => {
  const tb = e.target.closest('[data-pst]'); if (tb) { const s = psS(); s.tab = tb.dataset.pst; s.err = ''; document.querySelectorAll('#ps-tabs [data-pst]').forEach(x => x.classList.toggle('primary', x === tb)); psDraw(); psLoad(); return; }
  const t = e.target.closest('[data-ps]'); if (!t) return; const s = psS(); s.d = +t.dataset.ps || 30; s.data = null; s.rep = null; psDraw(); psLoad(true);
});
/* تقارير المرتجعات والشكاوى والاستفسارات */
function psDrawRep(b, s) {
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل التقارير: ' + esc(s.err.slice(0, 140)) + '</p><p class="note">إن لم تُشغّل ملف portal-reports.sql في Supabase بعد، فشغّله أولًا.</p>'; return; }
  if (!s.rep) { b.innerHTML = SKL(5); return; }
  const d = s.rep, tile = (l, v, sub) => `<div class="tile"><div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`, N = v => (+v || 0).toLocaleString('en-US'), pct = (a, t) => t ? Math.round(a / t * 100) + '%' : '—';
  const bar = (n, m) => `<span style="display:inline-block;height:8px;border-radius:4px;background:var(--accent,#d6382f);width:${Math.max(4, Math.round(n / m * 100))}%;vertical-align:middle"></span>`;
  const per = `<div class="tool"><div class="grow"></div>${[7, 30, 90].map(n => `<button class="btn ${s.d === n ? 'primary' : ''}" data-ps="${n}">${n === 7 ? 'آخر أسبوع' : n === 30 ? 'آخر شهر' : 'آخر 3 أشهر'}</button>`).join('')}</div>`;
  if (s.tab === 'ret') {
    const r = d.ret || {}, st = r.by_status || {}, rs = r.by_reason || {}, it = r.items || [], cs = r.custs || [], im = Math.max(1, ...it.map(x => x.qty)), cm = Math.max(1, ...cs.map(x => x.returns));
    const sm = Math.max(1, ...Object.values(rs), 1);
    b.innerHTML = per + (r.total ? `<div class="tiles">${tile('عدد المرتجعات', N(r.total), 'خلال الفترة المختارة')}${tile('عملاء أرجعوا', N(r.customers), 'من ' + N(d.customers_total) + ' عميل (' + pct(r.customers, d.customers_total) + ')')}${tile('نسبة القبول', pct((st.accepted || 0) + (st.done || 0), r.total - (st.new || 0) - (st.review || 0)), 'من المرتجعات المحسومة')}</div>
      <div class="tiles">${tile('الكمية المطلوبة', N(r.qty_asked), 'قطعة')}${tile('الكمية المقبولة', N(r.qty_accepted), pct(r.qty_accepted, r.qty_asked) + ' من المطلوب')}${tile('قيمة المقبول', N(r.value_accepted), 'قبل الضريبة، بالريال')}${tile('متوسط مدة البتّ', psDur(r.avg_decide_secs), 'من الطلب إلى القرار')}</div>
      <p class="note">الحالات: ${Object.keys(RN_ST).filter(k => st[k]).map(k => RN_ST[k] + ' ' + st[k]).join(' · ') || '—'}</p>
      <h3 style="margin:18px 0 8px">أسباب الإرجاع</h3><table class="tbl"><tbody>${Object.keys(RN_RSN).filter(k => rs[k]).sort((a, c) => rs[c] - rs[a]).map(k => `<tr><td style="width:34%">${RN_RSN[k]}</td><td>${bar(rs[k], sm)}</td><td style="width:90px;text-align:end">${rs[k]} (${pct(rs[k], r.total)})</td></tr>`).join('')}</tbody></table>
      <h3 style="margin:18px 0 8px">أكثر الأصناف إرجاعًا</h3><table class="tbl"><thead><tr><th>الصنف</th><th></th><th>الكمية</th><th>المرات</th><th>المقبول</th></tr></thead><tbody>${it.map(x => `<tr><td><b dir="ltr">${esc(x.no)}</b><div class="note" style="margin:0">${esc(x.descr || '')}</div></td><td style="width:22%">${bar(x.qty, im)}</td><td>${N(x.qty)}</td><td>${x.times}</td><td>${N(x.accepted)}</td></tr>`).join('')}</tbody></table>
      <h3 style="margin:18px 0 8px">أكثر العملاء إرجاعًا</h3><table class="tbl"><thead><tr><th>العميل</th><th></th><th>المرتجعات</th><th>الكمية</th><th>قيمة المقبول</th></tr></thead><tbody>${cs.map(x => `<tr><td>${esc(x.name || '—')}</td><td style="width:22%">${bar(x.returns, cm)}</td><td>${x.returns}</td><td>${N(x.qty)}</td><td>${N(x.value)}</td></tr>`).join('')}</tbody></table>` : '<p class="note">لا توجد مرتجعات خلال هذه الفترة.</p>');
    return;
  }
  const C = d.chat || {}, blk = (k, nm) => { const x = C[k]; if (!x) return `<h3 style="margin:18px 0 8px">${nm}</h3><p class="note">لا توجد ${nm} خلال هذه الفترة.</p>`;
    const cm = Math.max(1, ...(x.custs || []).map(c => c.n));
    return `<h3 style="margin:18px 0 8px">${nm}</h3><div class="tiles">${tile('العدد', N(x.total), N(x.customers) + ' عميل')}${tile('تمت معالجتها', N(x.resolved), pct(x.resolved, x.total) + ' من الإجمالي')}${tile('قيد المتابعة', N(x.open), x.waiting ? N(x.waiting) + ' لم يُردّ عليها بعد' : 'كلها رُدّ عليها')}${x.cancelled ? tile('ألغاها العميل', N(x.cancelled)) : ''}</div>
      <div class="tiles">${tile('متوسط سرعة الرد', x.answered ? psDur(x.avg_first_secs) : '—', 'من وصول الرسالة إلى أول رد')}${tile('متوسط مدة الحل', x.resolved ? psDur(x.avg_resolve_secs) : '—', 'من البداية إلى الإنهاء')}${tile('رُدّ عليها خلال ساعة', N(x.fast_1h), pct(x.fast_1h, x.answered) + ' من المردود عليها')}${tile('تأخر الرد أكثر من يوم', N(x.slow_day))}</div>
      ${(x.custs || []).length ? `<table class="tbl"><thead><tr><th>العميل</th><th></th><th>العدد</th></tr></thead><tbody>${x.custs.map(c => `<tr><td>${esc(c.name || '—')}</td><td style="width:40%">${bar(c.n, cm)}</td><td style="width:60px;text-align:end">${c.n}</td></tr>`).join('')}</tbody></table>` : ''}`; };
  b.innerHTML = per + (C.cmp || C.inq ? blk('cmp', 'الشكاوى') + blk('inq', 'الاستفسارات') : '<p class="note">لا توجد شكاوى أو استفسارات خلال هذه الفترة.</p>');
}
function viewReturns() {
  const head = '<h2>المرتجعات</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض المرتجعات.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div id="rt-body">' + SKL(5) + '</div>';
}
async function rnLoad(force) {
  const s = rnS(); if (s.loading || (s.loaded && !force)) { rnDraw(); return; }
  s.loading = true; s.err = '';
  try { s.rows = await cloud.http('/rest/v1/returns?select=id,seq,status,reason,note,staff_note,created_at,decided_at,order_id,customer_id,customers(name,company,city,phone),orders(seq)&order=created_at.desc&limit=500') || []; s.loaded = true; }
  catch (e) { s.err = String((e && e.message) || e); }
  s.loading = false; if (s.loaded) { RTN.n = s.rows.filter(r => r.status === 'new').length; retBadge(); } rnDraw();
}
const rnName = r => (r.customers && (r.customers.company || r.customers.name)) || '—';
function rnFiltered() {
  const s = rnS(), q = normAr(s.q), t = r => new Date(r.created_at).getTime(), k = s.sort || 'new', ord = Object.keys(RN_ST);
  const L = s.rows.filter(r => (!s.st || r.status === s.st) && (!q || qHas([r.seq, rnName(r), r.orders && r.orders.seq, r.note].join(' '), q)));
  if (k === 'old') L.sort((x, y) => t(x) - t(y)); else if (k === 'cust') L.sort((x, y) => rnName(x).localeCompare(rnName(y), 'ar') || t(y) - t(x)); else if (k === 'st') L.sort((x, y) => ord.indexOf(x.status) - ord.indexOf(y.status) || t(y) - t(x)); else L.sort((x, y) => t(y) - t(x));
  return L;
}
function rnDraw() {
  const b = document.getElementById('rt-body'); if (!b || page !== 'returns') return; const s = rnS();
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل المرتجعات: ' + esc(s.err.slice(0, 140)) + '</p><p class="note">إن لم تُشغّل ملف returns.sql في Supabase بعد، فشغّله أولًا.</p><button class="btn" data-rt="reload">إعادة المحاولة</button>'; return; }
  if (!s.loaded) { b.innerHTML = SKL(5); return; }
  const cnt = t => s.rows.filter(r => r.status === t).length;
  b.innerHTML = `<div class="tiles">${['new', 'review', 'accepted', 'rejected'].map(t => `<div class="tile"><div class="l">${RN_ST[t]}</div><div class="v">${cnt(t)}</div></div>`).join('')}</div>
  <div class="tool"><button class="btn ${s.view === 'ret' ? 'primary' : ''}" data-rt="v-ret">حسب المرتجع</button><button class="btn ${s.view === 'items' ? 'primary' : ''}" data-rt="v-items">الأصناف المرتجعة</button><div class="grow"><input id="rt-q" type="search" placeholder="ابحث برقم المرتجع أو الطلب أو العميل أو الصنف" aria-label="بحث في المرتجعات" value="${esc(s.q)}"></div>
    <select id="rt-sf" aria-label="تصفية بالحالة"><option value="">كل الحالات</option>${Object.keys(RN_ST).map(t => `<option value="${t}" ${s.st === t ? 'selected' : ''}>${RN_ST[t]}</option>`).join('')}</select>
    ${soBtn('rt-so', [['new', 'الأحدث أولًا'], ['old', 'الأقدم أولًا'], ['cust', 'العميل (أبجديًا)'], ['st', 'الحالة']], s.sort || 'new')}
    <button class="btn" data-rt="reload">تحديث</button></div><div id="rt-list"></div>`;
  rnList();
}
async function rnLoadItems() {
  const s = rnS(); if (s.its || s.itsBusy) return; s.itsBusy = true; s.itsErr = '';
  try { s.its = await cloud.http('/rest/v1/return_items?select=id,item_no,descr,brand,qty,accepted_qty,unit_price,returns!inner(id,seq,status,reason,created_at,customers(name,company,city),orders(seq))&limit=3000') || []; }
  catch (e) { s.itsErr = String((e && e.message) || e); }
  s.itsBusy = false; rnList();
}
function rnItemsList(el) {
  const s = rnS(); if (s.itsErr) { el.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل الأصناف: ' + esc(s.itsErr.slice(0, 140)) + '</p>'; return; }
  if (!s.its) { el.innerHTML = SKL(4); rnLoadItems(); return; }
  const q = normAr(s.q), t = x => new Date(x.returns.created_at).getTime(), nm = x => (x.returns.customers && (x.returns.customers.company || x.returns.customers.name)) || '—', ord = Object.keys(RN_ST), k = s.sort || 'new';
  const L = s.its.filter(x => x.returns && (!s.st || x.returns.status === s.st) && (!q || qHas([x.item_no, x.descr, nm(x), x.returns.seq, x.returns.orders && x.returns.orders.seq].join(' '), q)));
  if (k === 'old') L.sort((x, y) => t(x) - t(y)); else if (k === 'cust') L.sort((x, y) => nm(x).localeCompare(nm(y), 'ar') || t(y) - t(x)); else if (k === 'st') L.sort((x, y) => ord.indexOf(x.returns.status) - ord.indexOf(y.returns.status) || t(y) - t(x)); else L.sort((x, y) => t(y) - t(x));
  const G = new Map(); L.forEach(x => { const k = x.brand + '|' + x.item_no; let g = G.get(k); if (!g) { g = { k, no: x.item_no, d: x.descr, br: x.brand, qty: 0, acc: 0, rets: new Set(), last: 0, lines: [] }; G.set(k, g); } g.qty += x.qty; g.acc += (+x.accepted_qty || 0); g.rets.add(x.returns.id); g.last = Math.max(g.last, t(x)); g.lines.push(x); });
  const A = [...G.values()].sort((x, y) => y.qty - x.qty || x.no.localeCompare(y.no)), req = A.reduce((a, g) => a + g.qty, 0), acc = A.reduce((a, g) => a + g.acc, 0); s.open = s.open || new Set();
  el.innerHTML = A.length ? `<div class="tw"><table class="or-t"><thead><tr><th>الصنف</th><th>الماركة</th><th>عدد المرتجعات</th><th>المطلوب</th><th>المقبول</th><th>آخر مرتجع</th></tr></thead><tbody>${A.map(g => { const op = s.open.has(g.k); return `<tr class="or-row" data-rt="grp" data-k="${esc(g.k)}"><td><div>${esc(g.d)}</div><div class="no" dir="ltr">${esc(g.no)}</div></td><td>${g.br === 't' ? 'تويوتا' : 'نيسان'}</td><td>${g.rets.size}</td><td><b>${g.qty}</b></td><td>${g.acc}</td><td>${fmtWhen(g.last)} <span aria-hidden="true">${op ? '▴' : '▾'}</span></td></tr>${op ? g.lines.map(x => `<tr class="or-row" data-rt="open" data-id="${x.returns.id}" style="background:var(--panel2)"><td colspan="2" style="padding-inline-start:26px"><b>#${x.returns.seq}</b> · ${esc(nm(x))}</td><td>${x.returns.orders ? 'طلب #' + x.returns.orders.seq : '—'} · ${esc(RN_RSN[x.returns.reason] || '')}</td><td>${x.qty}</td><td>${x.accepted_qty == null ? '—' : x.accepted_qty}</td><td><span class="or-st ${x.returns.status}">${RN_ST[x.returns.status] || x.returns.status}</span></td></tr>`).join('') : ''}`; }).join('')}</tbody></table></div><p class="note">${A.length} صنفًا · المطلوب ${nf.format(req)} · المقبول ${nf.format(acc)}. اضغط الصنف لترى مرتجعاته.</p>` : '<p class="note">لا توجد أصناف مرتجعة بهذا البحث.</p>';
}
function rnList() {
  const el = document.getElementById('rt-list'); if (!el) return; if (rnS().view === 'items') { rnItemsList(el); return; } const rows = rnFiltered();
  el.innerHTML = rows.length ? `<div class="tw"><table class="or-t"><thead><tr><th>المرتجع</th><th>العميل</th><th>الطلب</th><th>السبب</th><th>التاريخ</th><th>الحالة</th></tr></thead><tbody>${rows.map(r => `<tr class="or-row" data-rt="open" data-id="${r.id}"><td><b>#${r.seq}</b></td><td><div class="cu-n">${esc(rnName(r))}</div>${r.customers && r.customers.city ? `<div class="no">${esc(r.customers.city)}</div>` : ''}</td><td>${r.orders ? '#' + r.orders.seq : '—'}</td><td>${esc(RN_RSN[r.reason] || '')}</td><td>${fmtWhen(new Date(r.created_at).getTime())}</td><td><span class="or-st ${r.status}">${RN_ST[r.status] || r.status}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">' + (rnS().rows.length ? 'لا توجد مرتجعات بهذا البحث.' : 'لا توجد مرتجعات بعد. تظهر هنا الطلبات التي يرسلها العملاء من صفحة طلباتهم المكتملة.') + '</p>';
}
function rnDlg(title, html) {
  let d = document.getElementById('rt-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'rt-d'; d.style.maxWidth = '820px'; d.style.width = '96vw'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-rtx]')) { if (!rnS().busy) d.close(); } }); }
  d.innerHTML = `<div class="h"><b>${title}</b><button class="btn sm" type="button" data-rtx="1">إغلاق</button></div><div class="b" style="padding:14px 18px">${html}</div>`;
  if (!d.open) d.showModal(); return d;
}
async function rnOpen(id) {
  const s = rnS(), r = s.rows.find(x => x.id === id); if (!r) return; s.cur = r; s.items = [];
  rnDlg('مرتجع #' + r.seq, SKL(4));
  try { s.items = await cloud.http('/rest/v1/return_items?select=id,item_no,descr,brand,qty,accepted_qty,unit_price&return_id=eq.' + id + '&order=item_no.asc&limit=300') || []; rnDetail(); }
  catch (e) { rnDlg('مرتجع #' + r.seq, '<p class="note" style="color:var(--bad)">تعذر تحميل البنود: ' + esc(String((e && e.message) || e).slice(0, 140)) + '</p>'); }
}
/* شريط حالة المرتجع للموظف: يشبه شريط العميل، لكن كل حالة فيه زر يغيّرها */
function rnBar(cur) {
  const K = ['new', 'review', 'accepted', 'done'], idx = K.indexOf(cur);
  const seg = (k, i, rej) => `<button type="button" class="rt-sg${rej ? ' rej' : ''}${(rej ? cur === 'rejected' : i <= idx) ? ' on' : ''}${cur === k ? ' cur st-' + k : ''}" data-rts="${k}" role="radio" aria-checked="${cur === k}"><i></i><span>${rej ? '✕' : stIc(k)}${RN_ST[k]}</span></button>`;
  return `<div class="rt-trk" role="radiogroup" aria-label="حالة المرتجع">${K.map((k, i) => seg(k, i, false)).join('')}<span class="rt-sep"></span>${seg('rejected', 0, true)}</div>`;
}
/* ردود مقترحة لمراجعة المرتجع: تتغيّر بتغيّر الحالة المختارة، وبضغطة واحدة تُوضع في خانة «ردّ الشركة» ويمكن تعديلها قبل الحفظ */
const RN_SUG = {
  new: ['استلمنا طلب الإرجاع وسنراجعه في أقرب وقت.', 'نرجو تزويدنا بصورة واضحة للصنف ورقم القطعة المطبوع عليه.'],
  review: ['نراجع طلب الإرجاع الآن، وسنوافيكم بالنتيجة قريبًا.', 'نرجو إبقاء الصنف في عبوته الأصلية إلى حين انتهاء المراجعة.', 'نرجو تزويدنا بصورة للصنف ورقم القطعة المطبوع عليه.'],
  accepted: ['قُبل طلب الإرجاع. نرجو إحضار الأصناف إلى المستودع في أقرب وقت.', 'قُبل طلب الإرجاع. سيتواصل معكم مندوبنا لاستلام الأصناف.', 'قُبل الإرجاع جزئيًا بحسب الكميات الموضّحة، وسيُعالَج الرصيد بعد استلام الأصناف.'],
  done: ['اكتمل الإرجاع، وسيُعالَج المبلغ في حسابكم بإذن الله.', 'تم استلام الأصناف واكتملت معالجة المرتجع.'],
  rejected: ['نعتذر، تعذّر قبول الإرجاع لانقضاء مدة الإرجاع المسموح بها.', 'نعتذر، تعذّر قبول الإرجاع لأن الصنف غير مطابق لحالته عند البيع.', 'نعتذر، لا يمكن إرجاع هذا الصنف لأنه صنف خاص بالطلب.', 'نعتذر، تعذّر قبول الإرجاع. للاستفسار يرجى التواصل معنا.']
};
function rnSugDraw(d) { const v = d.querySelector('#rt-st'), b = d.querySelector('#rt-sug'); if (!v || !b) return; b.innerHTML = (RN_SUG[v.value] || []).map((t, i) => `<button type="button" class="rt-sug" data-rtsug="${i}">${esc(t)}</button>`).join(''); }
function rnBarSync(d) { const v = d.querySelector('#rt-st'), b = d.querySelector('#rt-bar'); if (v && b) b.innerHTML = rnBar(v.value); rnSugDraw(d); }
function rnDetail() {
  const s = rnS(), r = s.cur; if (!r) return; const c = r.customers || {};
  rnDlg('مرتجع #' + r.seq, `<div class="or-hd"><div><b>${esc(c.company || c.name || '—')}</b>${c.city ? `<div class="no">${esc(c.city)}</div>` : ''}${c.phone ? `<div class="no" dir="ltr">${esc(cuShow(c.phone))}</div>` : ''}<div class="no">${fmtWhen(new Date(r.created_at).getTime())} · من الطلب ${r.orders ? '#' + r.orders.seq : '—'}</div><div class="no">السبب: ${esc(RN_RSN[r.reason] || '')}</div></div>
    <div class="rt-stw"><div class="rt-sth"><b>حالة المرتجع</b><span class="note">اضغط على أي حالة لتغييرها، ثم اضغط «حفظ»</span></div><input type="hidden" id="rt-st" value="${r.status}"><div id="rt-bar">${rnBar(r.status)}</div></div></div>
    ${r.note ? `<p class="note">ملاحظة العميل: ${esc(r.note)}</p>` : ''}
    <div class="tw"><table><thead><tr><th>الصنف</th><th>المطلوب</th><th>المقبول</th><th>سعر الوحدة</th></tr></thead><tbody>${s.items.map(i => `<tr><td><div>${esc(i.descr)}</div><div class="no" dir="ltr">${esc(i.item_no)}</div></td><td>${i.qty}</td><td><input class="or-pi" type="number" min="0" max="${i.qty}" step="1" style="width:78px" data-rta="${i.id}" data-max="${i.qty}" value="${i.accepted_qty == null ? '' : i.accepted_qty}" placeholder="${i.qty}"></td><td>${i.unit_price == null ? '—' : rpM(+i.unit_price)}</td></tr>`).join('')}</tbody></table></div>
    <label class="cu-f" style="margin-top:10px"><span>ردّ الشركة (يراه العميل)</span><input id="rt-sn" type="text" maxlength="500" value="${esc(r.staff_note || '')}" placeholder="مثال: أحضر القطعة إلى المستودع"></label>
    <div class="rt-sugw"><span class="note">ردود مقترحة، اضغط على أحدها لوضعه ثم عدّله إن شئت:</span><div id="rt-sug" class="rt-sugs">${(RN_SUG[r.status] || []).map((t, i) => `<button type="button" class="rt-sug" data-rtsug="${i}">${esc(t)}</button>`).join('')}</div></div>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-rt="all">قبول كل الكميات</button><button class="btn" data-rt="none">رفض الكل</button><button class="btn primary" data-rt="save">حفظ</button></div><p class="note" id="rt-er" style="color:var(--bad)" hidden></p>`);
}
async function rnSave() {
  const s = rnS(), r = s.cur, d = document.getElementById('rt-d'); if (!r || !d || s.busy) return;
  const er = d.querySelector('#rt-er'), st = d.querySelector('#rt-st').value, sn = d.querySelector('#rt-sn').value.trim() || null; s.busy = true; er.hidden = true;
  try {
    for (const i of s.items) {
      const inp = d.querySelector('[data-rta="' + i.id + '"]'); if (!inp) continue; const raw = inp.value.trim(), v = raw === '' ? null : Math.floor(+raw);
      if (v !== null && !(v >= 0 && v <= i.qty)) throw new Error('الكمية المقبولة يجب أن تكون بين 0 والمطلوب');
      if ((i.accepted_qty == null ? null : +i.accepted_qty) !== v) { await cloud.http('/rest/v1/return_items?id=eq.' + i.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ accepted_qty: v }) }); i.accepted_qty = v; }
    }
    if ((st === 'accepted' || st === 'done') && s.items.length && s.items.every(i => i.accepted_qty == null)) throw new Error('حدّد الكميات المقبولة أولًا (أو اضغط «قبول كل الكميات»)');
    await cloud.http('/rest/v1/returns?id=eq.' + r.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: st, staff_note: sn }) });
    r.status = st; r.staff_note = sn; s.its = null; s.busy = false; d.close(); toast('حُفظ المرتجع'); RTN.n = s.rows.filter(x => x.status === 'new').length; retBadge(); rnList(); rnDraw(); DB = null;
  } catch (e) { s.busy = false; er.textContent = 'تعذر الحفظ: ' + String((e && e.message) || e).slice(0, 140); er.hidden = false; }
}
document.addEventListener('click', e => {
  const sq = e.target.closest('[data-rtsug]'); if (sq) { const d1 = document.getElementById('rt-d'), v1 = d1 && d1.querySelector('#rt-st'), i1 = d1 && d1.querySelector('#rt-sn'), t1 = v1 && (RN_SUG[v1.value] || [])[+sq.dataset.rtsug]; if (i1 && t1) { i1.value = t1.slice(0, 500); i1.focus(); } return; }
  const sg = e.target.closest('[data-rts]'); if (sg) { const d0 = document.getElementById('rt-d'), v = d0 && d0.querySelector('#rt-st'); if (v) { v.value = sg.dataset.rts; rnBarSync(d0); } return; }
  const t = e.target.closest('[data-rt]'); if (!t) return; const a = t.dataset.rt, d = document.getElementById('rt-d');
  if (a === 'open') rnOpen(t.dataset.id); else if (a === 'save') rnSave(); else if (a === 'reload') { rnS().its = null; rnLoad(true); } else if (a === 'grp') { const o = rnS().open || (rnS().open = new Set()), k = t.dataset.k; if (o.has(k)) o.delete(k); else o.add(k); rnList(); } else if (a === 'v-ret' || a === 'v-items') { rnS().view = a === 'v-items' ? 'items' : 'ret'; rnDraw(); }
  else if ((a === 'all' || a === 'none') && d) { d.querySelectorAll('[data-rta]').forEach(i => { i.value = a === 'all' ? i.dataset.max : '0'; }); d.querySelector('#rt-st').value = a === 'all' ? 'accepted' : 'rejected'; rnBarSync(d); }
});
document.addEventListener('change', e => { const i = e.target.id; if (i === 'rt-sf') { rnS().st = e.target.value; rnList(); } else if (i === 'rt-so') { rnS().sort = e.target.value; rnList(); } });
document.addEventListener('input', e => { if (e.target.id === 'rt-q') { const s = rnS(); clearTimeout(s.qt); const v = e.target.value; s.qt = setTimeout(() => { s.q = v; rnList(); }, 180); } });
const dbCss = document.createElement('style'); dbCss.textContent = '#db-body .tiles{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:10px 0}#db-body .tile{padding:7px 11px;border-radius:10px}#db-body .tile .l{font-size:11.5px}#db-body .tile .v{font-size:18px;line-height:1.25}#db-body .tile .no{font-size:10.5px}#db-body .tile .v.pos{color:var(--good,#1f9d55)}#db-body .tile .v.neg{color:var(--bad,#e5483f)}'; document.head.appendChild(dbCss);
const rpCss = document.createElement('style'); rpCss.textContent = '.rp-ch{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:0 0 14px}.rp-ch svg{width:100%;height:auto;display:block}.rp-bar{height:4px;background:var(--panel2);border-radius:3px;margin-top:6px;max-width:220px;overflow:hidden}.rp-bar i{display:block;height:100%;background:var(--accent-fill,#d6382f);border-radius:3px}'; document.head.appendChild(rpCss);

