'use strict';
/* ===== بضاعة في الطريق: طلبات الشراء من الموردين، تُرفع بملف إكسل أو صورة أو PDF مع اسم المورد ===== */
const INB = { rows: [], sum: {}, loaded: false, busy: false, err: '' };
const inbKey = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const RSN_INB = ['تغيّر قرار الشراء', 'المورد لم يوفر الأصناف', 'خطأ في الطلب', 'تكرار الطلب'];
async function inbLoad(force) {
  if (INB.busy || (INB.loaded && !force)) return; INB.busy = true;
  try {
    const o = await cloud.http('/rest/v1/inbound_orders?select=id,supplier,ref,ordered_on,expected_on,created_at,doc_id,inbound_items(id,item_no,item_name,qty)&status=eq.open&order=created_at.desc&limit=200');
    INB.rows = Array.isArray(o) ? o : []; INB.sum = {};
    INB.rows.forEach(r => (r.inbound_items || []).forEach(i => { const k = inbKey(i.item_no); INB.sum[k] = (INB.sum[k] || 0) + (+i.qty || 0); }));
    INB.loaded = true; INB.err = '';
  } catch (e) { INB.err = (e && e.message) || 'تعذر التحميل'; }
  INB.busy = false;
}
const inbQty = no => INB.sum[inbKey(no)] || 0;
const inbName = no => { const k = inbKey(no), it = (typeof AS !== 'undefined' && AS.items || []).find(x => inbKey(x.itemNo) === k); return it ? (it.itemName || '') : ''; };
const inbDate = s => { try { return new Date(s).toLocaleDateString('ar-SA-u-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return ''; } };
function inbDlg() { let d = document.getElementById('inb-d'); if (!d) { d = document.createElement('dialog'); d.id = 'inb-d'; d.style.width = 'min(860px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', inbClick); d.addEventListener('keydown', inbKeys); d.addEventListener('cancel', e => { e.preventDefault(); inbClose(); }); } return d; }
function inbClose() { const d = document.getElementById('inb-d'); if (d) { d.close(); d.remove(); } const n = document.getElementById('as-body'); if (n && typeof asFill === 'function') asFill(); }
async function inbOpen() {
  const d = inbDlg(); if (!d.open) d.showModal();
  d.innerHTML = '<div class="h"><b>بضاعة في الطريق</b></div><div class="b" style="padding:14px 18px">' + SKL(3) + '</div>';
  await inbLoad(true); inbDraw();
}
function inbDraw() {
  const d = inbDlg(); if (!d.open) return;
  const list = INB.err ? `<p class="note">${esc(INB.err)}</p>` : !INB.rows.length ? '<p class="note">لا توجد بضاعة في الطريق.</p>' : INB.rows.map(r => {
    const its = r.inbound_items || [], tot = its.reduce((s, i) => s + (+i.qty || 0), 0);
    return `<div class="card" style="margin:0 0 10px;padding:12px 14px" data-inb-o="${r.id}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>${esc(r.supplier)}</b><span class="mut">${inbDate(r.created_at)} · ${its.length} صنف · ${stkNf(tot)} قطعة</span></div>
    <details style="margin:8px 0"><summary class="mut" style="cursor:pointer">عرض الأصناف</summary><table class="cu-t" style="margin-top:6px"><thead><tr><th>رقم الصنف</th><th>الاسم</th><th>الكمية</th></tr></thead><tbody>${its.map(i => `<tr><td dir="ltr">${esc(i.item_no)}</td><td>${esc(i.item_name || inbName(i.item_no))}</td><td>${stkNf(i.qty)}</td></tr>`).join('')}</tbody></table></details>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm primary" type="button" data-inb="recv" data-id="${r.id}">تم الاستلام</button>${r.doc_id ? `<button class="btn sm" type="button" data-inb="view" data-doc="${r.doc_id}">عرض الفاتورة</button>` : ''}<button class="btn sm" type="button" data-inb="cancel" data-id="${r.id}">إلغاء الطلب</button></div></div>`;
  }).join('');
  d.innerHTML = `<div class="h"><b>بضاعة في الطريق</b><div style="display:flex;gap:8px"><button class="btn sm primary" type="button" data-inb="up">رفع طلب شراء</button><button class="btn sm" type="button" data-inb="man">إدخال يدوي</button><button class="btn sm" type="button" data-inb="x">إغلاق</button></div></div><div class="b" style="padding:14px 18px">${list}</div>`;
}
function inbPick() {
  let f = document.getElementById('inb-f'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'inb-f'; f.accept = 'image/*,.pdf,.xlsx,.csv,.txt'; f.hidden = true; document.body.appendChild(f); }
  f.value = ''; f.onchange = async () => {
    const x = f.files && f.files[0]; if (!x) return; const d = inbDlg();
    d.innerHTML = `<div class="h"><b>قراءة الملف</b></div><div class="b" style="padding:14px 18px"><p class="mut" dir="auto">${esc(x.name)}</p>${SKL(3)}</div>`;
    try {
      const lines = await cpFileLines(x);
      if (!lines.length) { toast('لم أجد أصنافًا في الملف'); inbDraw(); return; }
      INB_FILE = null; INB_SRC = x; INB_SUP = ''; inbReview(lines.slice(0, 300).map(l => ({ no: String(l.part || '').trim(), qty: Math.max(1, Math.round(+l.qty || 1)) })).filter(l => l.no));
    } catch (e) { toast(e && e.xls ? 'صيغة xls القديمة غير مدعومة. احفظ الملف بصيغة xlsx أو PDF.' : e && e.status ? visErr(e) : 'تعذرت قراءة الملف'); inbDraw(); }
  }; f.click();
}
let INB_DRAFT = null, INB_FILE = null, INB_SRC = null, INB_SUP = '';
/* اقتراحات أثناء الكتابة: أصناف المخزون (بالرقم أو الاسم بأي ترتيب) وموردو النظام المحاسبي مع موردي الطلبات السابقة. الأسهم وEnter للاختيار */
const inbSug = { 'inb-mn': [], 'inb-s': [] };
function inbFind(v) {
  const q = normAr(v), k = inbKey(v); if (q.replace(/ /g, '').length < 2) return [];
  const out = []; for (const x of AS.items || []) { const no = inbKey(x.itemNo), pre = k && (no.startsWith(k) || no.replace(/^[A-Z]+(?=\d)/, '').startsWith(k)); if (pre || qHas(x.itemNo + ' ' + (x.itemName || ''), q)) out.push([pre ? 0 : 1, x]); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, 8).map(o => o[1]);
}
let inbSupTm = 0, inbSupQ = '', inbSupL = [], inbSupPicked = false; /* آخر بحث عن الموردين في النظام المحاسبي ونتيجته؛ وبعد اختيار مورد لا تُفتح القائمة حتى يكتب الموظف */
function inbSupAsk(v) {
  clearTimeout(inbSupTm); const q = v.trim(); if (!q || q === inbSupQ) return;
  inbSupTm = setTimeout(async () => {
    let L = []; try { const r = await dgCall('asas-read', { action: 'suppliers', q }); L = ((r && r.suppliers) || []).map(x => String(x.name)); } catch (e) { return; /* تعذّر البحث: تبقى الأسماء السابقة */ }
    const el = document.getElementById('inb-s'); if (!el || el.value.trim() !== q) return;
    inbSupQ = q; inbSupL = L; if (document.activeElement === el && INB_SUP.trim() === q && !inbSupPicked) inbSugDraw('inb-s', el.value);
  }, 350);
}
const inbSups = v => [...new Set([...INB.rows.map(r => r.supplier).filter(s => qHas(s, v)), ...(v.trim() === inbSupQ ? inbSupL : inbSupL.filter(s => qHas(s, v)))])].filter(s => s !== v.trim()).slice(0, 8);
function inbSugDraw(id, v) {
  const box = document.getElementById(id + '-sg'); if (!box) return;
  const L = inbSug[id] = v == null ? [] : id === 'inb-mn' ? inbFind(v) : v.trim() ? inbSups(v) : [];
  box.innerHTML = L.map((x, i) => `<button type="button" class="ccs${i ? '' : ' act'}" data-inb="pick" data-f="${id}" data-i="${i}">${id === 'inb-mn' ? `<span class="n">${esc(x.itemNo)}</span><span class="d">${esc(x.itemName || '')}</span><b>المتوفر ${stkNf(asAv(x) || 0)}</b>` : `<span class="d">${esc(x)}</span>`}</button>`).join('');
}
function inbTake(id, i) {
  const x = inbSug[id][i], el = document.getElementById(id); if (x == null || !el) return; el.value = id === 'inb-mn' ? x.itemNo : x; if (id === 'inb-s') { INB_SUP = x; inbSupPicked = true; } inbSugDraw(id, null);
  const nx = document.getElementById(id === 'inb-mn' ? 'inb-mq' : 'inb-mn'); if (nx) { nx.focus(); if (id === 'inb-mn') nx.select(); }
}
function inbKeys(e) {
  const id = e.target.id; if (id === 'inb-mq' && e.key === 'Enter') { e.preventDefault(); return inbAdd(); }
  if (!inbSug[id] || !['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) return; const bs = [...document.querySelectorAll('#' + id + '-sg .ccs')];
  if (!bs.length) { if (e.key === 'Enter' && id === 'inb-mn') { e.preventDefault(); inbAdd(); } return; }
  e.preventDefault(); const at = bs.findIndex(b => b.classList.contains('act'));
  if (e.key === 'Escape') return inbSugDraw(id, null); if (e.key === 'Enter') return inbTake(id, Math.max(0, at));
  const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('act', i === n)); bs[n].scrollIntoView({ block: 'nearest' });
}
function inbReview(items) {
  INB_DRAFT = items; const d = inbDlg();
  d.innerHTML = `<div class="h"><b>مراجعة طلب الشراء</b><div style="display:flex;gap:8px"><button class="btn sm primary" type="button" data-inb="save">اعتمد وسجّل</button><button class="btn sm" type="button" data-inb="back">رجوع</button></div></div>
  <div class="b" style="padding:14px 18px"><label class="mut" for="inb-s">اسم المورد</label><input id="inb-s" type="search" placeholder="اكتب اسم المورد" autocomplete="off" value="${esc(INB_SUP)}"><div class="ccsug" id="inb-s-sg"></div>
  <label class="mut" style="display:block;margin-top:12px">فاتورة الشراء (اختيارية)</label><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 12px"><span id="inb-fn" dir="auto">${INB_FILE ? esc(INB_FILE.name) : 'لم تُرفق بعد'}</span><button class="btn sm" type="button" data-inb="inv">${INB_FILE ? 'تغيير الملف' : 'إرفاق الفاتورة'}</button>${INB_SRC && INB_FILE !== INB_SRC ? '<button class="btn sm" type="button" data-inb="same">الفاتورة هي الملف المقروء</button>' : ''}</div>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0"><input id="inb-mn" type="search" placeholder="ابحث برقم الصنف أو اسمه" autocomplete="off" style="flex:1;min-width:160px" aria-label="رقم الصنف أو اسمه"><input id="inb-mq" type="number" min="1" step="1" value="1" style="width:90px" aria-label="الكمية"><button class="btn sm" type="button" data-inb="add">إضافة صنف</button></div><div class="ccsug" id="inb-mn-sg"></div>
  <p class="mut" style="margin:12px 0 6px">${items.length ? 'عدد الأصناف: ' + items.length : 'لا أصناف بعد.'}</p>
  <div class="tw"><table class="cu-t"><thead><tr><th>رقم الصنف</th><th>الاسم في أساس</th><th>الكمية</th><th></th></tr></thead><tbody>${items.map((it, i) => { const nm = inbName(it.no); return `<tr data-i="${i}"><td dir="ltr">${esc(it.no)}</td><td>${nm ? esc(nm) : '<span class="mut">غير موجود في أساس</span>'}</td><td><input type="number" min="1" step="1" value="${it.qty}" data-inb-q="${i}" style="width:90px" aria-label="الكمية"></td><td><button class="btn sm" type="button" data-inb="del" data-i="${i}" aria-label="حذف الصنف">حذف</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
}
let inbBusy = false;
/* إضافة صنف يدويًا إلى مسودة الطلب مع إبقاء اسم المورد المكتوب */
function inbAdd() {
  const n = document.getElementById('inb-mn'), q = document.getElementById('inb-mq'), no = ((n && n.value) || '').trim();
  if (!no) { toast('اكتب رقم الصنف'); if (n) n.focus(); return; }
  /* رقم ناقص وله أصناف مطابقة: يختار من القائمة. والصنف الجديد غير الموجود في المخزون يُضاف كما كُتب */
  if (inbSug['inb-mn'].length && !inbSug['inb-mn'].some(x => inbKey(x.itemNo) === inbKey(no))) { toast('اختر الصنف من القائمة'); n.focus(); return; }
  inbSug['inb-mn'] = []; const ex = (INB_DRAFT || []).find(x => inbKey(x.no) === inbKey(no)), qty = Math.max(1, Math.round(+(q && q.value) || 1));
  if (ex) ex.qty += qty; else (INB_DRAFT = INB_DRAFT || []).push({ no, qty });
  inbReview(INB_DRAFT); const nn = document.getElementById('inb-mn'); if (nn) nn.focus();
}
const inbSha = async f => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))).map(x => x.toString(16).padStart(2, '0')).join('');
function inbPickInv() {
  let f = document.getElementById('inb-if'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'inb-if'; f.accept = 'image/*,.pdf,.xlsx,.xls,.csv'; f.hidden = true; document.body.appendChild(f); }
  f.value = ''; f.onchange = () => { const x = f.files && f.files[0]; if (!x) return; if (x.size > 25 * 1048576) { toast('حجم الملف أكبر من 25 ميغابايت'); return; } INB_FILE = x; inbReview(INB_DRAFT || []); }; f.click();
}
/* رفع الفاتورة إلى أرشيف المستندات (R2) وتسجيلها في documents؛ الملف المكرر يُرفض */
async function inbUpDoc(file, owner, supplier, kind, extra) {
  const sha = await inbSha(file);
  const dup = await cloud.http('/rest/v1/documents?select=id,file_name,created_at,archived_at&sha256=eq.' + sha + '&limit=1');
  if (Array.isArray(dup) && dup[0] && dup[0].archived_at) await inpDrop(dup[0].id); /* نسخته في «المحذوفة»: يحل الجديد محلها */
  else if (Array.isArray(dup) && dup[0]) throw new Error('هذا الملف مرفوع سابقًا (' + (dup[0].file_name || '') + ' بتاريخ ' + inbDate(dup[0].created_at) + ')');
  const d = new Date(), ext = ((file.name.match(/\.([A-Za-z0-9]{1,8})$/) || [])[0] || '').toLowerCase();
  const key = owner + '/' + d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext;
  const ct = file.type || 'application/octet-stream', sg = await vFn({ action: 'sign-put', bucket: 'docs', key, contentType: ct });
  const pr = await fetch(sg.url, { method: 'PUT', headers: { 'Content-Type': sg.contentType || ct }, body: file }); if (!pr.ok) throw new Error('تعذر رفع الملف (' + pr.status + ')');
  const row = await cloud.http('/rest/v1/documents', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(Object.assign({ owner_id: owner, kind: kind || 'purchase_invoice', store: 'r2', key, file_name: (file.name || 'صورة').slice(0, 200), mime: ct, size: file.size, sha256: sha, party: supplier.slice(0, 120) }, extra || {})) });
  const id = Array.isArray(row) ? row[0] && row[0].id : row && row.id; if (!id) { try { await vFn({ action: 'delete', bucket: 'docs', key }); } catch (_) { } throw new Error('تعذر تسجيل الفاتورة'); }
  return id;
}
/* فشل تسجيل الطلب بعد رفع الفاتورة: نحذفها كي لا تُحسب مكررة عند إعادة المحاولة */
async function inbDropDoc(id) {
  try { const r = await cloud.http('/rest/v1/documents?select=key&id=eq.' + id + '&limit=1'); const x = Array.isArray(r) ? r[0] : null; await cloud.http('/rest/v1/documents?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); if (x) await vFn({ action: 'delete', bucket: 'docs', key: x.key }); } catch (_) { }
}
async function inbView(id) {
  /* عرض المستند داخل البرنامج: صورة أو PDF في نافذة حوارية دون مغادرة الصفحة */
  let d = document.getElementById('dv-d'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'dv-d'; d.style.width = 'min(900px,calc(100% - 16px))'; document.body.appendChild(d);
  const close = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.addEventListener('click', e => { if (e.target.closest('[data-dv=x]')) close(); });
  d.innerHTML = '<div class="h"><b>المستند</b><button class="btn sm" type="button" data-dv="x">إغلاق</button></div><div class="b" style="padding:14px 18px">' + SKL(3) + '</div>'; d.showModal();
  try {
    const r = await cloud.http('/rest/v1/documents?select=key,file_name,mime&id=eq.' + id + '&limit=1'); const x = Array.isArray(r) ? r[0] : null; if (!x) throw new Error('none');
    const g = await vFn({ action: 'sign-get', bucket: 'docs', key: x.key }), nm = x.file_name || 'المستند', mt = String(x.mime || '').toLowerCase();
    const body = /^image\//.test(mt) ? `<div style="text-align:center"><img src="${esc(g.url)}" alt="" style="max-width:100%;max-height:74vh;border-radius:10px" data-dv-img></div>` :
      mt === 'application/pdf' || /\.pdf$/i.test(nm) ? `<iframe src="${esc(g.url)}" title="${esc(nm)}" style="width:100%;height:74vh;border:0;border-radius:10px;background:#fff"></iframe>` :
      '<p class="note">هذا النوع من الملفات لا يُعرض داخل البرنامج.</p>';
    d.innerHTML = `<div class="h"><b dir="auto" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:70%">${esc(nm)}</b><button class="btn sm" type="button" data-dv="x">إغلاق</button></div><div class="b" style="padding:14px 18px">${body}</div>`;
    const im = d.querySelector('[data-dv-img]'); if (im) im.onerror = () => { im.replaceWith(Object.assign(document.createElement('p'), { className: 'note', textContent: 'تعذر عرض الصورة.' })); };
  } catch (e) { const b = d.querySelector('.b'); if (b) b.innerHTML = '<p class="note">تعذر فتح المستند.</p>'; }
}
async function inbSave() {
  if (inbBusy) return; const d = inbDlg(), s = (d.querySelector('#inb-s').value || '').trim();
  if (!s) { toast('اكتب اسم المورد أولًا'); d.querySelector('#inb-s').focus(); return; }
  const its = (INB_DRAFT || []).filter(x => x && x.no && x.qty > 0); if (!its.length) { toast('لا توجد أصناف للتسجيل'); return; }
  inbBusy = true; toast('جارٍ التسجيل…'); let docId = null;
  try {
    const owner = await caOwner();
    if (INB_FILE) docId = await inbUpDoc(INB_FILE, owner, s);
    const o = await cloud.http('/rest/v1/inbound_orders', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ owner_id: owner, supplier: s.slice(0, 120), doc_id: docId || null }) });
    const id = Array.isArray(o) ? o[0] && o[0].id : o && o.id; if (!id) throw new Error('لم يُسجَّل الطلب');
    try { await cloud.http('/rest/v1/inbound_items', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(its.map(x => ({ owner_id: owner, order_id: id, item_no: x.no, item_name: inbName(x.no) || null, qty: x.qty }))) }); }
    catch (e) { await cloud.http('/rest/v1/inbound_orders?id=eq.' + id, { method: 'DELETE' }).catch(() => { }); throw e; }
    INB_DRAFT = null; INB_FILE = null; INB_SRC = null; toast('سُجّل الطلب: ' + its.length + ' صنف من ' + s); await inbLoad(true); inbDraw();
  } catch (e) { if (docId) await inbDropDoc(docId); toast('تعذر التسجيل: ' + ((e && e.message) || '')); }
  inbBusy = false;
}
async function inbClick(e) {
  const t = e.target.closest('[data-inb]'); if (!t) return; const a = t.dataset.inb, id = t.dataset.id;
  if (a === 'x') return inbClose();
  if (a === 'up') return inbPick();
  if (a === 'man') { INB_DRAFT = []; INB_FILE = null; INB_SRC = null; INB_SUP = ''; return inbReview([]); }
  if (a === 'add') return inbAdd();
  if (a === 'pick') return inbTake(t.dataset.f, +t.dataset.i);
  if (a === 'back') { INB_DRAFT = null; INB_FILE = null; INB_SRC = null; return inbDraw(); }
  if (a === 'inv') return inbPickInv();
  if (a === 'same') { INB_FILE = INB_SRC; inbReview(INB_DRAFT || []); return; }
  if (a === 'view') return inbView(t.dataset.doc);
  if (a === 'del') { const i = +t.dataset.i; INB_DRAFT.splice(i, 1); inbReview(INB_DRAFT); return; }
  if (a === 'save') return inbSave();
  if (a === 'recv') { try { await cloud.http('/rest/v1/inbound_orders?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'received', received_at: new Date().toISOString() }) }); toast('سُجّل الاستلام. ستظهر الكمية في المخزون من أساس بعد إدخالها هناك'); await inbLoad(true); inbDraw(); } catch (er) { toast('تعذر التسجيل: ' + ((er && er.message) || '')); } return; }
  if (a === 'cancel') { const r = INB.rows.find(x => x.id === id); const reason = await rsnAsk('إلغاء طلب ' + (r ? r.supplier : ''), 'يُسحب الطلب من «في الطريق». اختر سبب الإلغاء.', RSN_INB, 'إلغاء الطلب'); if (!reason) return; try { await cloud.http('/rest/v1/inbound_orders?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'canceled', cancel_reason: reason }) }); toast('أُلغي الطلب'); await inbLoad(true); inbDraw(); } catch (er) { toast('تعذر الإلغاء: ' + ((er && er.message) || '')); } return; }
}
document.addEventListener('input', e => { const t = e.target; if (t && inbSug[t.id]) { if (t.id === 'inb-s') { INB_SUP = t.value; inbSupPicked = false; inbSupAsk(t.value); } inbSugDraw(t.id, t.value); return; } if (t && t.dataset && t.dataset.inbQ != null && INB_DRAFT && INB_DRAFT[+t.dataset.inbQ]) INB_DRAFT[+t.dataset.inbQ].qty = Math.max(1, Math.round(+t.value || 1)); });
