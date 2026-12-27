/* ---------- الكتالوج (بوابة الطلب الإلكتروني): الأصناف بلا أسعار، استيراد من إكسل ---------- */
var CA = null;
const CA_PAGE = 100, CA_BR = { n: 'نيسان', t: 'تويوتا' };
function caS() { return CA || (CA = { byCat: (() => { try { return localStorage.getItem('ca-bycat') !== '0'; } catch (e) { return true; } })(), rows: [], loaded: false, loading: false, more: false, q: '', brand: '', cat: '', cats: [], err: '', busy: false, tot: null, tok: 0 }); }
function viewCatalog() {
  const head = '<h2>الكتالوج</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض الكتالوج.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div id="ca-body">'+SKL(5)+'</div>';
}
async function caOwner() {
  const c = typeof CU !== 'undefined' && CU && CU.rows && CU.rows[0]; if (c && c.owner_id) return c.owner_id;
  try { const r = await cloud.http('/rest/v1/customers?select=owner_id&limit=1'); if (r && r[0]) return r[0].owner_id; } catch (e) { }
  /* الموظف لا يرى جدول العملاء: مالك بياناته من الخادم نفسه، وهو ما يعتمده التخزين في التحقق */
  try { const o = await cloud.http('/rest/v1/rpc/data_owner', { method: 'POST', body: '{}' }); if (typeof o === 'string' && /^[0-9a-f-]{36}$/i.test(o)) return o; } catch (e) { }
  return uidOf();
}
function caQuery(offset) {
  const s = caS(); let u = '/rest/v1/catalog_items?select=id,no,descr,brand,category,sort_key,price_a,price_b,price_c,active&order=brand.asc,sort_key.asc,no.asc&limit=' + (CA_PAGE + 1) + '&offset=' + offset;
  if (s.brand) u += '&brand=eq.' + s.brand;
  if (s.cat) u += '&category=eq.' + encodeURIComponent(s.cat);
  const q = String(s.q || '').trim().replace(/[,()*%\\"]/g, ' ').replace(/\s+/g, ' ');
  if (q) u += '&and=' + encodeURIComponent('(' + q.split(' ').filter(Boolean).map(w => 'or(no.ilike.*' + w + '*,descr.ilike.*' + w + '*)').join(',') + ')');
  return u;
}
async function caCount(extra) {
  await cloud.fresh(); if (!cloud.sess) return null;
  try {
    const r = await fetch(CLOUD.url + '/rest/v1/catalog_items?select=id&limit=1' + (extra || ''), { headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + cloud.sess.access_token, Prefer: 'count=exact', Range: '0-0' } });
    const m = /\/(\d+)$/.exec(r.headers.get('content-range') || ''); return m ? +m[1] : null;
  } catch (e) { return null; }
}
async function caLoadStats() {
  const s = caS();
  const [all, n, t, np] = await Promise.all([caCount(''), caCount('&brand=eq.n'), caCount('&brand=eq.t'), caCount('&price_a=is.null&price_b=is.null&price_c=is.null')]);
  s.tot = { all, n, t, np };
  try { const r = await cloud.http('/rest/v1/rpc/catalog_categories', { method: 'POST', body: '{}' }); if (Array.isArray(r)) s.cats = r.map(x => x.category || x).filter(Boolean); } catch (e) { }
  caDrawHead();
}
async function caLoad(force, more) {
  const s = caS(); if (s.loading && !force) return; if (s.loaded && !force && !more) { caDraw(); return; }
  s.loading = true; s.err = ''; const tok = ++s.tok; { const l0 = document.getElementById('ca-list'); if (l0 && force) l0.style.opacity = '.55'; } if (!more && force) { s.gc = null; s.gcErr = ''; s.gRows = new Map(); }
  try {
    const off = more ? s.rows.length : 0, r = await cloud.http(caQuery(off)) || [];
    if (tok !== s.tok) return;
    s.more = r.length > CA_PAGE; const part = r.slice(0, CA_PAGE); s.rows = more ? s.rows.concat(part) : part; s.loaded = true;
  } catch (e) { if (tok !== s.tok) return; s.err = String((e && e.message) || e); }
  s.loading = false; caDraw(); if (!more && (force || !s.tot)) caLoadStats();
}
function caDraw() {
  const b = document.getElementById('ca-body'); if (!b || page !== 'catalog') return;
  const s = caS();
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل الكتالوج: ' + esc(s.err.slice(0, 140)) + '</p><p class="note">تأكد من تشغيل ملفات قاعدة البيانات (portal-schema وportal-tiers وportal-super) في Supabase.</p><button class="btn" data-ca="reload">إعادة المحاولة</button>'; return; }
  if (!s.loaded) { b.innerHTML = ''+SKL(5)+''; return; }
  if (document.getElementById('ca-q') && document.getElementById('ca-list')) { document.getElementById('ca-list').style.opacity = ''; caList(); return; }
  b.innerHTML = `<div id="ca-head"></div><div class="tool"><div class="grow"><input id="ca-q" type="search" placeholder="ابحث برقم القطعة أو الوصف" aria-label="بحث في الكتالوج" value="${esc(s.q)}"></div>
    <select id="ca-bf" aria-label="تصفية بالماركة"><option value="">كل الماركات</option><option value="n" ${s.brand === 'n' ? 'selected' : ''}>نيسان</option><option value="t" ${s.brand === 't' ? 'selected' : ''}>تويوتا</option></select>
    <select id="ca-cf" aria-label="تصفية بالتصنيف"></select>
    <label class="chk sw" title="تجميع أصناف كل دليل حسب الأقسام"><input type="checkbox" id="ca-bc" ${s.byCat ? 'checked' : ''}> الأقسام</label><button class="btn" data-ca="new">صنف جديد</button><button class="btn primary" data-ca="imp">استيراد من إكسل</button></div><div id="ca-list"></div>`;
  caDrawHead(); caList();
}
function caDrawHead() {
  const s = caS(), h = document.getElementById('ca-head'), cf = document.getElementById('ca-cf');
  if (cf) cf.innerHTML = '<option value="">كل التصنيفات</option>' + s.cats.map(c => `<option value="${esc(c)}" ${s.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
  if (!h) return; const t = s.tot, f = v => v == null ? '…' : v.toLocaleString('en-US');
  h.innerHTML = `<div class="tiles"><div class="tile"><div class="l">إجمالي الأصناف</div><div class="v">${f(t && t.all)}</div></div><div class="tile"><div class="l">نيسان · تويوتا</div><div class="v" style="font-size:20px">${f(t && t.n)} · ${f(t && t.t)}</div></div><div class="tile"><div class="l">بلا أي سعر</div><div class="v">${f(t && t.np)}</div><div class="s">تُسعَّر لاحقًا من ملفات الفئات</div></div></div>`;
}
const caPr = v => v == null ? '<span class="chip" title="بلا سعر">—</span>' : '<span class="chip" style="color:var(--good,inherit)">✓</span>';
const caRow = r => `<tr class="${r.active ? '' : 'cu-off'}"><td dir="ltr" style="text-align:right;font-weight:600">${esc(r.no)}</td><td>${esc(r.descr)}</td><td>${CA_BR[r.brand] || esc(r.brand)}</td><td>${esc(r.category || '')}</td><td>${caPr(r.price_a)}</td><td>${caPr(r.price_b)}</td><td>${caPr(r.price_c)}</td><td><label class="chk"><input type="checkbox" data-cap="${r.id}" ${r.active ? 'checked' : ''} aria-label="فعّال"></label></td><td class="cu-act"><button class="btn sm" data-ca="edit" data-id="${r.id}">تعديل</button></td></tr>`;
const CA_TH = '<thead><tr><th>رقم القطعة</th><th>الوصف</th><th>الماركة</th><th>التصنيف</th><th>A</th><th>B</th><th>C</th><th>فعّال</th><th></th></tr></thead>';
/* عرض الكتالوج كقوائم منسدلة حسب التصنيف (عند عدم البحث أو التصفية بتصنيف) */
async function caLoadGroups() {
  const s = caS(); if (s.gc || s.gcLoading) return; s.gcLoading = true; const tok = s.tok;
  try {
    const M = { n: new Map(), t: new Map() }; let off = 0;
    for (; ;) {
      const r = await cloud.http('/rest/v1/catalog_items?select=category,brand,sort_key&order=brand.asc,sort_key.asc&limit=1000&offset=' + off) || [];
      r.forEach(x => { const m = M[x.brand]; if (!m) return; const k = x.category || 'بلا تصنيف', o = m.get(k); if (o) { o.n++; if (x.sort_key < o.ord) o.ord = x.sort_key; } else m.set(k, { cat: k, n: 1, ord: x.sort_key }); });
      if (r.length < 1000) break; off += 1000;
    }
    if (tok === s.tok) s.gc = { n: [...M.n.values()].sort((a, b) => a.ord - b.ord), t: [...M.t.values()].sort((a, b) => a.ord - b.ord) };
  } catch (e) { s.gcErr = String((e && e.message) || e); }
  s.gcLoading = false; caList();
}
async function caGroupMore(key) {
  const s = caS(), [br, cat] = [key.slice(0, 1), key.slice(2)]; s.gRows = s.gRows || new Map(); let g = s.gRows.get(key); if (!g) { g = { rows: [], more: false, busy: false }; s.gRows.set(key, g); } if (g.busy) return; g.busy = true; caList();
  try {
    let u = '/rest/v1/catalog_items?select=id,no,descr,brand,category,sort_key,price_a,price_b,price_c,active&order=sort_key.asc,no.asc&limit=101&offset=' + g.rows.length + '&brand=eq.' + br;
    if (cat !== '*') u += cat === 'بلا تصنيف' ? '&category=is.null' : '&category=eq.' + encodeURIComponent(cat);
    const r = await cloud.http(u) || []; g.more = r.length > 100; const part = r.slice(0, 100); g.rows = g.rows.concat(part);
    part.forEach(x => { if (!s.rows.some(y => y.id === x.id)) s.rows.push(x); });
  } catch (e) { g.err = String((e && e.message) || e); }
  g.busy = false; caList();
}
function caList() {
  const el = document.getElementById('ca-list'); if (!el) return; const s = caS();
  if (!s.q && !s.cat) {
    if (!s.gc) { el.innerHTML = s.gcErr ? '<p class="note" style="color:var(--bad)">تعذر تحميل التصنيفات: ' + esc(s.gcErr.slice(0, 120)) + '</p>' : SKL(4); if (!s.gcLoading && !s.gcErr) caLoadGroups(); return; }
    if (!s.gc.n.length && !s.gc.t.length) { el.innerHTML = '<p class="note">الكتالوج فارغ. ابدأ بـ «استيراد من إكسل» أو «صنف جديد».</p>'; return; }
    s.gOpen = s.gOpen || new Set();
    const brandBlock = (br, title) => { const list = s.gc[br]; if (s.brand && s.brand !== br) return ''; const bo = s.gOpen.has(br), tot = list.reduce((a, c) => a + c.n, 0);
      return `<div class="ca-g ca-b${bo ? ' open' : ''}"><button type="button" class="ca-gh" data-cagb="${br}" aria-expanded="${bo}"><span class="ca-ga" aria-hidden="true">›</span><b>${title}</b><span class="chip">${tot.toLocaleString('en-US')} صنف</span></button>${bo && !s.byCat ? (() => { const key = br + '|*', g = s.gRows && s.gRows.get(key); if (!g && !s.gcLoading) setTimeout(() => caGroupMore(key), 0); return `<div class="ca-gb">${g && g.rows.length ? `<div class="tw"><table class="cu-t">${CA_TH}<tbody>${g.rows.map(caRow).join('')}</tbody></table></div>${g.more ? `<div style="margin-top:8px"><button class="btn" data-cagm="${key}" ${g.busy ? 'disabled' : ''}>عرض المزيد</button></div>` : ''}` : (g && g.err ? '<p class="note" style="color:var(--bad)">تعذر التحميل.</p>' : SKL(2))}</div>`; })() : bo ? `<div class="ca-gb">${list.length ? list.map(c => { const key = br + '|' + c.cat, op = s.gOpen.has(key), g = s.gRows && s.gRows.get(key);
        return `<div class="ca-g${op ? ' open' : ''}"><button type="button" class="ca-gh" data-cag="${esc(key)}" aria-expanded="${op}"><span class="ca-ga" aria-hidden="true">›</span><b>${esc(c.cat)}</b><span class="chip">${c.n.toLocaleString('en-US')}</span></button>${op ? `<div class="ca-gb">${g && g.rows.length ? `<div class="tw"><table class="cu-t">${CA_TH}<tbody>${g.rows.map(caRow).join('')}</tbody></table></div>${g.more ? `<div style="margin-top:8px"><button class="btn" data-cagm="${esc(key)}" ${g.busy ? 'disabled' : ''}>عرض المزيد</button></div>` : ''}` : (g && g.err ? '<p class="note" style="color:var(--bad)">تعذر التحميل.</p>' : SKL(2))}</div>` : ''}</div>`; }).join('') : '<p class="note">لا أصناف.</p>'}</div>` : ''}</div>`; };
    el.innerHTML = brandBlock('n', 'دليل نيسان') + brandBlock('t', 'دليل تويوتا');
    return;
  }
  if (!s.rows.length) { el.innerHTML = '<p class="note">' + (s.q || s.brand || s.cat ? 'لا توجد أصناف مطابقة.' : 'الكتالوج فارغ. ابدأ بـ «استيراد من إكسل» أو «صنف جديد».') + '</p>'; return; }
  el.innerHTML = `<div class="tw"><table class="cu-t">${CA_TH}<tbody>${s.rows.map(caRow).join('')}</tbody></table></div>${s.more ? '<div style="margin-top:10px"><button class="btn" data-ca="more">عرض المزيد</button></div>' : ''}<p class="note">المعروض ${s.rows.length}${s.more ? ' (يوجد المزيد)' : ''}.</p>`;
}
function caDlg(title, html) {
  let d = document.getElementById('ca-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'ca-d'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cax]')) { if (!caS().busy) d.close(); } }); }
  d.innerHTML = `<div class="h"><b>${esc(title)}</b><button class="btn sm" type="button" data-cax="1">إغلاق</button></div><div class="b" style="padding:14px 18px">${html}</div>`;
  if (!d.open) d.showModal(); return d;
}
const caNum = v => { const x = String(v ?? '').trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،\s]/g, ''); if (x === '') return null; const n = Number(x); return isFinite(n) && n >= 0 ? n : NaN; };
const caNo = v => String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, '').toUpperCase();
function caEdit(id) {
  const r = id ? caS().rows.find(x => x.id === id) : null; if (id && !r) return;
  const d = caDlg(r ? 'تعديل صنف' : 'صنف جديد', `${cuField('ca-fn', 'رقم القطعة', r && r.no, '', 'dir="ltr" maxlength="60"' + (r ? ' readonly' : ''))}${cuField('ca-fd', 'الوصف', r && r.descr, '', 'maxlength="200"')}
    <label class="cu-f"><span>الماركة</span><select id="ca-fb" ${r ? 'disabled' : ''}><option value="n" ${r && r.brand === 'n' ? 'selected' : ''}>نيسان</option><option value="t" ${r && r.brand === 't' ? 'selected' : ''}>تويوتا</option></select></label>
    ${cuField('ca-fc', 'التصنيف (اختياري)', r && r.category)}
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${['a', 'b', 'c'].map(k => cuField('ca-p' + k, 'سعر ' + k.toUpperCase(), r && r['price_' + k] != null ? r['price_' + k] : '', 'بلا سعر', 'inputmode="decimal" dir="ltr"')).join('')}</div>
    <p class="note">اترك السعر فارغًا ليبقى الصنف بلا سعر (لا يظهر سعره لأي عميل). الأسعار تُرفع لاحقًا بالجملة من ملفات الفئات.</p>
    <p class="note" id="ca-er" style="color:var(--bad)" hidden></p><div style="margin-top:12px"><button class="btn primary" data-ca="save" data-id="${id || ''}">حفظ</button></div>`);
  setTimeout(() => { const f = d.querySelector(r ? '#ca-fd' : '#ca-fn'); if (f) f.focus(); }, 30);
}
async function caSave(id) {
  const d = document.getElementById('ca-d'), er = d.querySelector('#ca-er'), v = k => d.querySelector(k).value.trim(), fail = m => { er.textContent = m; er.hidden = false; };
  const no = caNo(v('#ca-fn')), descr = v('#ca-fd'); if (!no) return fail('اكتب رقم القطعة.'); if (!descr) return fail('اكتب وصف الصنف.');
  const p = ['a', 'b', 'c'].map(k => caNum(v('#ca-p' + k))); if (p.some(x => Number.isNaN(x))) return fail('الأسعار أرقام موجبة فقط.');
  const body = { descr, category: v('#ca-fc') || null, price_a: p[0], price_b: p[1], price_c: p[2] }, s = caS(); s.busy = true;
  try {
    if (id) await cloud.http('/rest/v1/catalog_items?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
    else { body.no = no; body.brand = d.querySelector('#ca-fb').value; body.owner_id = await caOwner(); body.sort_key = 1000000; await cloud.http('/rest/v1/catalog_items', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) }); }
    s.busy = false; d.close(); toast(id ? 'حُفظ التعديل' : 'أُضيف الصنف'); caLoad(true);
  } catch (e) { s.busy = false; fail(/duplicate|unique|23505|409/i.test(String(e.message) + (e.status || '')) ? 'هذا الرقم موجود في الكتالوج لهذه الماركة.' : 'تعذر الحفظ: ' + String(e.message || e).slice(0, 100)); }
}
/* ---- استيراد إكسل ---- */
var CAI = null;
const CA_H = { no: /^(رقم|الرقم|oem|part|partno|no|number|code|الكود|كود)( |$)/i, descr: /(وصف|الوصف|الاسم|اسم|البيان|بيان|الصنف|description|descr|name|item)/i, cat: /(تصنيف|التصنيف|فئه|فئة|الفئة|القسم|قسم|category|group)/i };
function caParse(aoa) {
  let hi = -1, c = { no: -1, descr: -1, cat: -1 };
  for (let i = 0; i < Math.min(aoa.length, 15) && hi < 0; i++) {
    const row = aoa[i].map(x => normAr(x)), f = { no: -1, descr: -1, cat: -1 };
    row.forEach((h, j) => { if (!h) return; if (f.cat < 0 && CA_H.cat.test(h)) f.cat = j; else if (f.no < 0 && CA_H.no.test(h)) f.no = j; else if (f.descr < 0 && CA_H.descr.test(h)) f.descr = j; });
    if (f.no >= 0 && f.descr >= 0) { hi = i; c = f; }
  }
  if (hi < 0) { hi = -1; c = { no: 0, descr: 1, cat: aoa[0] && aoa[0].length > 2 ? 2 : -1 }; }
  const out = [], seen = new Set(); let bad = 0, dup = 0;
  for (let i = hi + 1; i < aoa.length; i++) {
    const r = aoa[i], no = caNo(r[c.no]), descr = String(r[c.descr] ?? '').replace(/\s+/g, ' ').trim();
    if (!no && !descr) continue; if (!no || !descr || no.length > 60) { bad++; continue; }
    if (seen.has(no)) { dup++; continue; } seen.add(no);
    out.push({ no, descr: descr.slice(0, 200), category: c.cat >= 0 ? (String(r[c.cat] ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || null) : undefined });
  }
  return { items: out, bad, dup, hasCat: c.cat >= 0, guessed: hi < 0 && aoa.length > 0 && hi === -1 && c.no === 0 };
}
function caImpDlg() {
  CAI = { items: [], bad: 0, dup: 0, hasCat: false, name: '' };
  caDlg('استيراد أصناف من إكسل', `<p class="note" style="margin-top:0">ارفع ملف إكسل أو CSV يحوي عمودًا لرقم القطعة وعمودًا للوصف، وعمودًا للتصنيف إن وُجد. تُستورد الأصناف <b>بلا أسعار</b>، ويُحفظ ترتيبها كما في الملف. إن كان الرقم موجودًا مسبقًا فيُحدَّث وصفه وتصنيفه ولا تتأثر أسعاره.</p>
    <label class="cu-f"><span>الماركة</span><select id="ca-ib"><option value="n">نيسان</option><option value="t">تويوتا</option></select></label>
    <label class="cu-f"><span>الملف</span><input id="ca-if" type="file" accept=".xlsx,.xls,.csv"></label>
    <div id="ca-ipv"></div><p class="note" id="ca-ipr"></p><div style="margin-top:12px"><button class="btn primary" data-ca="impgo" disabled>ابدأ الاستيراد</button></div>`);
}
async function caImpFile(file) {
  const d = document.getElementById('ca-d'), pv = d.querySelector('#ca-ipv'), go = d.querySelector('[data-ca=impgo]'); go.disabled = true; pv.innerHTML = '<p class="note">جارٍ قراءة الملف…</p>';
  try {
    const buf = await file.arrayBuffer(), wb = XLSX.read(buf, { type: 'array' }); let best = null;
    wb.SheetNames.forEach(sn => { const a = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }).filter(r => r.some(x => String(x ?? '').trim() !== '')); if (!best || a.length > best.length) best = a; });
    const p = caParse(best || []); Object.assign(CAI, p, { name: file.name });
    if (!p.items.length) { pv.innerHTML = '<p class="note" style="color:var(--bad)">لم أجد أصنافًا صالحة. تأكد أن في الملف عمودًا لرقم القطعة وآخر للوصف.</p>'; return; }
    pv.innerHTML = `<p class="note" style="margin-bottom:6px">وجدت <b>${p.items.length.toLocaleString('en-US')}</b> صنفًا${p.hasCat ? ' مع التصنيف' : ' (بلا عمود تصنيف)'}${p.dup ? ` · مكرر في الملف ${p.dup}` : ''}${p.bad ? ` · ناقص وتُجوهل ${p.bad}` : ''}.</p><div class="tw" style="max-height:190px"><table class="cu-t"><tbody>${p.items.slice(0, 5).map(x => `<tr><td dir="ltr" style="text-align:right">${esc(x.no)}</td><td>${esc(x.descr)}</td><td>${esc(x.category || '')}</td></tr>`).join('')}</tbody></table></div>`;
    go.disabled = false;
  } catch (e) { pv.innerHTML = '<p class="note" style="color:var(--bad)">تعذرت قراءة الملف: ' + esc(String(e.message || e).slice(0, 100)) + '</p>'; }
}
async function caImpGo() {
  const d = document.getElementById('ca-d'), pr = d.querySelector('#ca-ipr'), go = d.querySelector('[data-ca=impgo]'), s = caS();
  if (!CAI || !CAI.items.length) return; const brand = d.querySelector('#ca-ib').value; go.disabled = true; s.busy = true; pr.style.color = '';
  let done = 0; const owner = await caOwner(), n = CAI.items.length;
  try {
    for (let i = 0; i < n; i += 500) {
      const body = CAI.items.slice(i, i + 500).map((x, j) => { const o = { owner_id: owner, brand, no: x.no, descr: x.descr, sort_key: i + j + 1, active: true }; if (x.category !== undefined) o.category = x.category; return o; });
      await cloud.http('/rest/v1/catalog_items?on_conflict=owner_id,brand,no', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body) });
      done += body.length; pr.textContent = `تم ${done.toLocaleString('en-US')} من ${n.toLocaleString('en-US')}…`;
    }
    pr.textContent = `اكتمل: استُورد ${done.toLocaleString('en-US')} صنفًا (${CA_BR[brand]}).`; go.textContent = 'تم';
    CAI = null; s.cat = ''; caLoad(true);
  } catch (e) { pr.style.color = 'var(--bad)'; pr.textContent = 'توقف الاستيراد: ' + String(e.message || e).slice(0, 120) + ` (استُورد ${done}؛ يمكنك إعادة المحاولة بنفس الملف دون تكرار).`; go.disabled = false; }
  s.busy = false;
}
async function caToggle(id, on, undo) {
  try { await cloud.http('/rest/v1/catalog_items?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ active: on }) }); const r = caS().rows.find(x => x.id === id); if (r) r.active = on; const tr = document.querySelector('[data-cap="' + id + '"]'); if (tr) tr.closest('tr').classList.toggle('cu-off', !on); toast('حُفظ'); }
  catch (e) { toast('تعذر الحفظ'); if (undo) undo(); }
}
document.addEventListener('click', e => {
  const gb = e.target.closest('[data-cagb]'); if (gb) { const s = caS(), b = gb.dataset.cagb; s.gOpen = s.gOpen || new Set(); if (s.gOpen.has(b)) s.gOpen.delete(b); else s.gOpen.add(b); caList(); return; }
  const gh = e.target.closest('[data-cag]'); if (gh) { const s = caS(), c = gh.dataset.cag; s.gOpen = s.gOpen || new Set(); if (s.gOpen.has(c)) s.gOpen.delete(c); else { s.gOpen.add(c); if (!(s.gRows && s.gRows.get(c))) caGroupMore(c); } caList(); return; }
  const gm = e.target.closest('[data-cagm]'); if (gm) { caGroupMore(gm.dataset.cagm); return; }
  const t = e.target.closest('[data-ca]'); if (!t) return; const a = t.dataset.ca, id = t.dataset.id;
  if (a === 'new') caEdit(''); else if (a === 'edit') caEdit(id); else if (a === 'save') caSave(id); else if (a === 'imp') caImpDlg(); else if (a === 'impgo') caImpGo(); else if (a === 'reload') caLoad(true); else if (a === 'more') caLoad(false, true);
});
document.addEventListener('change', e => {
  const t = e.target, s = CA;
  if (t.id === 'ca-if') { if (t.files && t.files[0]) caImpFile(t.files[0]); return; }
  if (t.id === 'ca-bc' && s) { s.byCat = t.checked; try { localStorage.setItem('ca-bycat', t.checked ? '1' : '0'); } catch (e) { } caList(); return; }
  if (t.id === 'ca-bf' && s) { s.brand = t.value; caLoad(true); return; }
  if (t.id === 'ca-cf' && s) { s.cat = t.value; caLoad(true); return; }
  if (t.dataset && t.dataset.cap) caToggle(t.dataset.cap, t.checked, () => { t.checked = !t.checked; });
});
document.addEventListener('input', e => { if (e.target.id === 'ca-q') { const s = caS(); clearTimeout(s.qt); const v = e.target.value; s.qt = setTimeout(() => { s.q = v; caLoad(true); }, 300); } });

