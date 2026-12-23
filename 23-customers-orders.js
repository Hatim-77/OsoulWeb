/* ---------- قسم العملاء (للمديرين): بيانات العملاء وفئاتهم وحسابات الدخول ---------- */
var CU = null;
function cuS() { return CU || (CU = { rows: [], loaded: false, loading: false, q: '', tier: '', err: '', busy: false }); }
const cuShow = p => '0' + String(p || '').slice(3);
const cuNormPhone = v => { let d = String(v || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^0-9]/g, ''); if (d.startsWith('00')) d = d.slice(2); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return /^9665\d{8}$/.test(d) ? d : ''; };
function viewCustomers() {
  const head = '<h2>العملاء</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض العملاء.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div id="cu-body">'+SKL(5)+'</div>';
}
async function cuLoad(force) {
  const s = cuS(); if (s.loading || (s.loaded && !force)) { cuDraw(); return; }
  s.loading = true; s.err = '';
  try { s.rows = await cloud.http('/rest/v1/customers?select=id,owner_id,name,phone,company,city,notes,active,show_prices,tier,user_id,ref,email&order=name.asc&limit=2000') || []; s.loaded = true; }
  catch (e) {
    /* قبل تشغيل ملف customer-email.sql لا يوجد عمود البريد بعد: نحمّل بدونه */
    try { s.rows = await cloud.http('/rest/v1/customers?select=id,owner_id,name,phone,company,city,notes,active,show_prices,tier,user_id,ref&order=name.asc&limit=2000') || []; s.loaded = true; }
    catch (e2) { s.err = String((e2 && e2.message) || e2); }
  }
  s.loading = false; cuDraw();
}
function cuFiltered() {
  const s = cuS(), q = normAr(s.q);
  const L = s.rows.filter(r => (!s.tier || r.tier === s.tier) && (!q || qHas([r.name, r.company, r.city, r.ref, r.phone, cuShow(r.phone), r.email].join(' '), q)));
  const nm = r => String(r.company || r.name || ''), ab = (x, y) => nm(x).localeCompare(nm(y), 'ar'), ct = r => String(r.city || '').trim(), sort = s.sort || 'name';
  if (sort === 'city') { const m = {}; s.rows.forEach(r => { m[ct(r)] = (m[ct(r)] || 0) + 1; }); L.sort((x, y) => (!ct(x) - !ct(y)) || (m[ct(y)] - m[ct(x)]) || ct(x).localeCompare(ct(y), 'ar') || ab(x, y)); }
  else if (sort === 'tier') L.sort((x, y) => String(x.tier).localeCompare(String(y.tier)) || ab(x, y));
  else if (sort === 'acc') L.sort((x, y) => (!!x.user_id - !!y.user_id) || ab(x, y));
  else L.sort(ab);
  return L;
}
function cuDraw() {
  const b = document.getElementById('cu-body'); if (!b || page !== 'customers') return;
  const s = cuS();
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل العملاء: ' + esc(s.err.slice(0, 140)) + '</p><p class="note">تأكد من تشغيل ملفات قاعدة البيانات (portal-schema وportal-tiers وportal-super) في Supabase.</p><button class="btn" data-cu="reload">إعادة المحاولة</button>'; return; }
  if (!s.loaded) { b.innerHTML = ''+SKL(5)+''; return; }
  const n = s.rows.length, withAcc = s.rows.filter(r => r.user_id).length, noAcc = s.rows.filter(r => !r.user_id && r.active).length, cnt = t => s.rows.filter(r => r.tier === t).length;
  b.innerHTML = `<div class="tiles"><div class="tile"><div class="l">إجمالي العملاء</div><div class="v">${n}</div></div><div class="tile"><div class="l">لهم حساب دخول</div><div class="v">${withAcc}</div><div class="s">بلا حساب: ${noAcc}</div></div><div class="tile"><div class="l">الفئات</div><div class="v" style="font-size:20px">A ${cnt('A')} · B ${cnt('B')} · C ${cnt('C')}</div></div></div>
  <div class="tool"><div class="grow"><input id="cu-q" type="search" placeholder="ابحث بالاسم أو الجوال أو الشركة" aria-label="بحث في العملاء" value="${esc(s.q)}"></div>
    <select id="cu-tf" aria-label="تصفية بالفئة"><option value="">كل الفئات</option>${['A', 'B', 'C'].map(t => `<option value="${t}" ${s.tier === t ? 'selected' : ''}>الفئة ${t}</option>`).join('')}</select>
    ${soBtn('cu-so', [['name', 'ترتيب أبجدي'], ['city', 'المدينة (الأكثر عملاء أولًا)'], ['tier', 'الفئة'], ['acc', 'بلا حساب أولًا']], s.sort || 'name')}
    <button class="btn" data-cu="new">عميل جديد</button>${noAcc ? `<button class="btn primary" data-cu="prov">تفعيل حسابات الدخول (${noAcc})</button>` : ''}</div>
  <div id="cu-list"></div>`;
  cuList();
}
function cuList() {
  const el = document.getElementById('cu-list'); if (!el) return;
  const rows = cuFiltered();
  el.innerHTML = rows.length ? `<div class="tw"><table class="cu-t"><thead><tr><th>العميل</th><th>الجوال</th><th>البريد الإلكتروني</th><th>الفئة</th><th>إظهار الأسعار</th><th>حساب الدخول</th><th></th></tr></thead><tbody>${rows.map(r => `<tr class="${r.active ? '' : 'cu-off'}"><td><div class="cu-n">${esc(r.company || r.name)}</div>${r.city ? `<div class="no">${esc(r.city)}</div>` : ''}</td><td data-l="الجوال" dir="ltr" style="text-align:right">${esc(cuShow(r.phone))}</td><td data-l="البريد" dir="ltr" style="text-align:right">${r.email ? esc(r.email) : '<span class="mut">—</span>'}</td><td data-l="الفئة"><select class="cu-sel" data-cut="${r.id}" aria-label="الفئة">${['A', 'B', 'C'].map(t => `<option ${r.tier === t ? 'selected' : ''}>${t}</option>`).join('')}</select></td><td data-l="إظهار الأسعار"><label class="chk sw"><input type="checkbox" data-cup="${r.id}" ${r.show_prices ? 'checked' : ''}> ${r.show_prices ? 'ظاهرة' : 'مخفية'}</label></td><td data-l="حساب الدخول">${r.user_id ? '<span class="chip">مفعّل</span>' : '<span class="mut">بلا حساب</span>'}${r.active ? '' : ' <span class="chip">موقوف</span>'}</td><td class="cu-act"><button class="btn sm" data-cu="edit" data-id="${r.id}">تعديل</button>${r.user_id ? `<button class="btn sm" data-cu="pw" data-id="${r.id}">كلمة مرور</button>` : r.active ? `<button class="btn sm" data-cu="act1" data-id="${r.id}">تفعيل الدخول</button>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="note">${rows.length} من ${cuS().rows.length} عميل${rows.length < cuS().rows.length ? ' (النتائج مصفّاة' + (cuS().tier ? ' بالفئة ' + cuS().tier : '') + (cuS().q ? ' وبالبحث' : '') + ') <button class="btn sm" type="button" data-cu="clr">إظهار الكل</button>' : ''}. الفئة تحدد السعر الذي يراه العميل، ولا تظهر له أبدًا.</p>` : '<p class="note">لا يوجد عملاء مطابقون.</p>';
}
function cuDlg(title, html) {
  let d = document.getElementById('cu-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'cu-d'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cux]')) { if (!cuS().busy) d.close(); } }); }
  d.innerHTML = `<div class="h"><b>${esc(title)}</b><button class="btn sm" type="button" data-cux="1">إغلاق</button></div><div class="b" style="padding:14px 18px">${html}</div>`;
  if (!d.open) d.showModal(); return d;
}
const cuField = (id, label, val, ph, extra) => `<label class="cu-f"><span>${label}</span><input id="${id}" type="text" value="${esc(val || '')}" placeholder="${esc(ph || '')}" autocomplete="off" ${extra || ''}></label>`;
function cuEdit(id) {
  const r = id ? cuS().rows.find(x => x.id === id) : null; if (id && !r) return;
  const d = cuDlg(r ? 'تعديل عميل' : 'عميل جديد', `${cuField('cu-fn', 'اسم الشركة', r && (r.company || r.name), '', 'maxlength="120"')}${cuField('cu-fp', 'رقم الجوال', r ? cuShow(r.phone) : '', '05xxxxxxxx', 'inputmode="tel" dir="ltr"')}${r && r.email ? `<div class="cu-f"><span>البريد الإلكتروني (يسجّله العميل بنفسه)</span><b dir="ltr" style="text-align:start">${esc(r.email)}</b></div>` : ''}${cuField('cu-fy', 'المدينة', r && r.city)}${cuField('cu-fo', 'ملاحظات', r && r.notes)}
    <label class="cu-f"><span>الفئة</span><select id="cu-ft">${['A', 'B', 'C'].map(t => `<option ${(r ? r.tier : 'C') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="chk sw"><input type="checkbox" id="cu-fs" ${r && r.show_prices ? 'checked' : ''}> إظهار الأسعار لهذا العميل</label>
    ${r ? `<label class="chk"><input type="checkbox" id="cu-fa" ${r.active ? 'checked' : ''}> الحساب فعّال (إلغاء التفعيل يوقفه عن الدخول والطلب)</label>` : ''}
    <p class="note" id="cu-er" style="color:var(--bad)" hidden></p><div style="margin-top:12px"><button class="btn primary" data-cu="save" data-id="${id || ''}">حفظ</button>${r ? ` <button class="btn sm" type="button" data-cu="del" data-id="${id}" style="color:var(--bad);margin-inline-start:8px">حذف العميل</button>` : ''}</div>`);
  setTimeout(() => { const f = d.querySelector('#cu-fn'); if (f) f.focus(); }, 30);
}
async function cuSave(id) {
  const d = document.getElementById('cu-d'), er = d.querySelector('#cu-er'), v = k => d.querySelector(k).value.trim();
  const fail = m => { er.textContent = m; er.hidden = false; };
  const name = v('#cu-fn'), phone = cuNormPhone(v('#cu-fp'));
  if (!name) return fail('اكتب اسم الشركة.');
  if (!phone) return fail('رقم الجوال غير صحيح. الصيغة: 05xxxxxxxx');
  const body = { name, phone, company: null, city: v('#cu-fy') || null, notes: v('#cu-fo') || null, tier: v('#cu-ft'), show_prices: d.querySelector('#cu-fs').checked };
  const fa = d.querySelector('#cu-fa'); if (fa) body.active = fa.checked;
  const s = cuS(); s.busy = true;
  try {
    if (id) await cloud.http('/rest/v1/customers?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
    else { body.owner_id = (s.rows[0] && s.rows[0].owner_id) || uidOf(); await cloud.http('/rest/v1/customers', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) }); }
    s.busy = false; d.close(); toast(id ? 'حُفظ التعديل' : 'أُضيف العميل'); cuLoad(true);
  } catch (e) { s.busy = false; fail(/duplicate|unique|23505|409/i.test(String(e.message) + (e.status || '')) ? 'هذا الرقم مسجّل لعميل آخر.' : 'تعذر الحفظ: ' + String(e.message || e).slice(0, 100)); }
}
const cuGenPw = () => { const c = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRTUVWXYZ23456789'; let o = ''; const a = new Uint32Array(8); crypto.getRandomValues(a); a.forEach(x => { o += c[x % c.length]; }); return o; };
function cuProvDlg(one) {
  const s = cuS(); s.one = one || '';
  const todo = s.rows.filter(r => !r.user_id && r.active && (!s.one || r.id === s.one));
  const d = cuDlg(s.one ? 'تفعيل حساب دخول لعميل واحد' : 'تفعيل حسابات الدخول', `<p class="note" style="margin-top:0">${s.one ? 'سيُنشأ حساب دخول للعميل «' + esc((todo[0] && todo[0].name) || '') + '» وحده، ولا يتأثر بقية العملاء. يدخل' : 'سيُنشأ حساب دخول لـ ' + todo.length + ' عميلًا، يدخل'} كلٌّ منهم برقم جواله وكلمة المرور المؤقتة أدناه، ثم يُلزَم بتغييرها عند أول دخول.</p>
    <label class="cu-f"><span>كلمة المرور المؤقتة (8 أحرف على الأقل)</span><input id="cu-pw" type="text" dir="ltr" autocomplete="off" value="${cuGenPw()}"></label>
    <p class="note">احتفظ بها لإرسالها للعملاء. لا تظهر بعد الإغلاق.</p><p class="note" id="cu-pr"></p><div style="margin-top:12px"><button class="btn primary" data-cu="provgo">ابدأ التفعيل</button></div>`);
}
async function cuProvGo() {
  const d = document.getElementById('cu-d'), pw = d.querySelector('#cu-pw').value.trim(), pr = d.querySelector('#cu-pr'), s = cuS();
  if (pw.length < 8) { pr.textContent = 'كلمة المرور 8 أحرف على الأقل.'; pr.style.color = 'var(--bad)'; return; }
  const ids = s.rows.filter(r => !r.user_id && r.active && (!s.one || r.id === s.one)).map(r => r.id); if (!ids.length) { d.close(); return; }
  const go = d.querySelector('[data-cu=provgo]'); go.disabled = true; s.busy = true; pr.style.color = ''; let done = 0; const failed = [];
  try {
    for (let i = 0; i < ids.length; i += 25) {
      const r = await cloud.http('/functions/v1/customer-admin', { method: 'POST', body: JSON.stringify({ action: 'provision', password: pw, ids: ids.slice(i, i + 25), limit: 25 }) });
      done += (r && r.done) || 0; (r && r.failed || []).forEach(f => failed.push(f));
      pr.textContent = `تم ${done} من ${ids.length}…`;
    }
    { const bad = new Set(failed.map(f => String(f.phone))); cuTpSet(ids.filter(i => { const r = s.rows.find(x => x.id === i); return r && !bad.has(String(r.phone)); }), pw); }
    pr.innerHTML = `اكتمل: فُعّل ${done} من ${ids.length}.` + (failed.length ? '<br>تعذر: ' + failed.slice(0, 8).map(f => esc(cuShow(f.phone)) + ' (' + esc(f.error) + ')').join('، ') : '');
  } catch (e) { pr.style.color = 'var(--bad)'; pr.textContent = /404|not found|Failed to fetch/i.test(String(e.message)) ? 'الدالة customer-admin غير منشورة في Supabase.' : 'توقف التفعيل: ' + String(e.message || e).slice(0, 120) + ` (فُعّل ${done})`; }
  s.busy = false; go.disabled = false; go.textContent = 'إعادة المحاولة للمتبقين'; cuLoad(true);
}
function cuPwDlg(id) {
  const r = cuS().rows.find(x => x.id === id); if (!r) return; const sv = cuTpGet(id);
  const d = cuDlg('كلمة مرور مؤقتة: ' + r.name, (sv ? `<div class="cu-saved" style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:12px"><div class="note" style="margin:0 0 6px">آخر كلمة مؤقتة عُيّنت لهذا العميل (محفوظة على هذا الجهاز، وصالحة إن لم يغيّرها العميل بعد):</div><input id="cu-pwr" type="text" dir="ltr" readonly value="${esc(sv.pw)}" onfocus="this.select()" style="width:100%;margin-bottom:8px"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm primary" type="button" data-cucp="pw">نسخ كلمة المرور</button><button class="btn sm" type="button" data-cucp="all">نسخ بيانات الدخول كاملة</button></div></div>` : '') + `<p class="note" style="margin-top:0">تُستبدل كلمة مرور هذا العميل بالتالية، ويُلزَم بتغييرها عند دخوله.</p><label class="cu-f"><span>كلمة المرور المؤقتة</span><input id="cu-pw" type="text" dir="ltr" autocomplete="off" value="${cuGenPw()}"></label><p class="note" id="cu-pr"></p>
    <div style="margin-top:12px"><button class="btn primary" data-cu="pwgo" data-id="${id}">تعيين</button> <button class="btn" data-cu="unlink" data-id="${id}">إلغاء حساب الدخول</button></div>`);
  if (sv) d.dataset.cp = JSON.stringify({ pw: sv.pw, all: cuCredText(r, sv.pw) }); else delete d.dataset.cp;
}
/* بعد تعيين كلمة المرور تبقى ظاهرة في النافذة ويمكن نسخها لإرسالها للعميل */
const cuTpGet = id => { try { return (JSON.parse(localStorage.getItem('usool-cu-tp') || '{}'))[id] || null; } catch (_) { return null; } };
const cuTpSet = (ids, pw) => { try { const m = JSON.parse(localStorage.getItem('usool-cu-tp') || '{}'); ids.forEach(i => { if (pw) m[i] = { pw, at: Date.now() }; else delete m[i]; }); localStorage.setItem('usool-cu-tp', JSON.stringify(m)); } catch (_) { } };
function cuCredText(r, pw) { return 'شركة أصول القطع\nاسم الدخول (رقم الجوال): ' + (r.phone ? cuShow(r.phone) : '') + '\nكلمة المرور المؤقتة: ' + pw + '\nيُطلب منك تغييرها عند أول دخول.'; }
function cuCredShow(r, pw) {
  const d = cuDlg('تمت إعادة التعيين: ' + (r.company || r.name || ''), `<p class="note" style="margin-top:0">عُيّنت كلمة المرور المؤقتة. انسخها وأرسلها للعميل. تبقى محفوظة على هذا الجهاز وتظهر لك عند فتح «كلمة مرور» لهذا العميل، ويُلزَم بتغييرها عند أول دخول.</p>
    <label class="cu-f"><span>رقم الجوال (اسم الدخول)</span><input type="text" dir="ltr" readonly value="${esc(r.phone ? cuShow(r.phone) : '')}"></label>
    <label class="cu-f"><span>كلمة المرور المؤقتة</span><input id="cu-pwr" type="text" dir="ltr" readonly value="${esc(pw)}" onfocus="this.select()"></label>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" type="button" data-cucp="pw">نسخ كلمة المرور</button><button class="btn" type="button" data-cucp="all">نسخ بيانات الدخول كاملة</button></div>`);
  d.dataset.cp = JSON.stringify({ pw, all: cuCredText(r, pw) });
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-cucp]'); if (!b) return; const d = document.getElementById('cu-d'); if (!d || !d.dataset.cp) return;
  const t = JSON.parse(d.dataset.cp)[b.dataset.cucp] || '';
  try { await navigator.clipboard.writeText(t); } catch (_) { const i = d.querySelector('#cu-pwr'); if (i) { i.select(); try { document.execCommand('copy'); } catch (__) { } } }
  const o = b.textContent; b.textContent = 'تم النسخ ✓'; setTimeout(() => { b.textContent = o; }, 1600);
});
async function cuAcct(id, act) {
  const d = document.getElementById('cu-d'), pr = d.querySelector('#cu-pr'), pw = d.querySelector('#cu-pw').value.trim();
  if (act === 'setpw' && pw.length < 8) { pr.style.color = 'var(--bad)'; pr.textContent = 'كلمة المرور 8 أحرف على الأقل.'; return; }
  const s = cuS(); s.busy = true;
  try { await cloud.http('/functions/v1/customer-admin', { method: 'POST', body: JSON.stringify({ action: act, id, password: pw }) }); s.busy = false; cuTpSet([id], act === 'setpw' ? pw : ''); cuLoad(true); if (act === 'setpw') { const r = s.rows.find(x => x.id === id) || {}; cuCredShow(r, pw); } else { d.close(); toast('أُلغي حساب الدخول'); } }
  catch (e) { s.busy = false; pr.style.color = 'var(--bad)'; pr.textContent = 'تعذر التنفيذ: ' + String(e.message || e).slice(0, 120); }
}
/* نوافذ التأكيد والإدخال داخل البرنامج (بدل نوافذ المتصفح) */
function uiAsk(title, msg, o) {
  o = o || {}; return new Promise(res => {
    let d = document.getElementById('ui-d'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'ui-d'; d.style.width = 'min(440px,calc(100% - 24px))';
    d.innerHTML = `<div class="h"><b>${esc(title)}</b></div><div class="b" style="padding:14px 18px"><p class="note" style="margin-top:0;color:var(--ink)">${esc(msg)}</p>${o.input ? `<label class="cu-f"><input id="ui-i" type="text" value="${esc(o.value || '')}" ${o.ltr ? 'dir="ltr" style="text-align:left"' : ''} autocomplete="off"></label>` : ''}<div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-start"><button class="btn primary" type="button" data-ui="ok">${esc(o.ok || 'موافق')}</button><button class="btn" type="button" data-ui="no">إلغاء</button></div></div>`;
    document.body.appendChild(d); let done = false;
    const fin = v => { if (done) return; done = true; d.close(); d.remove(); res(v); };
    d.addEventListener('click', e => { const a = e.target.closest('[data-ui]'); if (a) fin(a.dataset.ui === 'ok' ? (o.input ? d.querySelector('#ui-i').value : true) : (o.input ? null : false)); });
    d.addEventListener('cancel', e => { e.preventDefault(); fin(o.input ? null : false); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && o.input) { e.preventDefault(); fin(d.querySelector('#ui-i').value); } });
    d.showModal(); const i = d.querySelector('#ui-i'); if (i) { i.focus(); i.select(); }
  });
}
const uiConfirm = (title, msg, ok, bad) => uiAsk(title, msg, { ok, bad });
/* الطلب المختلط (نيسان وتويوتا) يبقى طلبًا واحدًا، وتُعرض أصنافه في قسمين: قسم لكل ماركة بعنوان خاص */
function brRows(rows, rowFn, headFn) {
  const n = rows.filter(x => x.brand === 'n'), t = rows.filter(x => x.brand === 't'), o = rows.filter(x => x.brand !== 'n' && x.brand !== 't');
  if (!n.length || !t.length) return rows.map(rowFn).join('');
  return [['n', n], ['t', t]].map(([b, L]) => headFn(b, L) + L.map(rowFn).join('')).join('') + o.map(rowFn).join('');
}
/* أسباب الإلغاء: لا يُلغى طلب ولا استفسار ولا شكوى إلا بسبب، يُختار من المقترحات أو يُكتب */
const RSN = {
  orderC: ['غيّرت رأيي', 'طلبت الصنف بالخطأ', 'وجدت سعرًا أفضل', 'تأخّر الرد على الطلب', 'سأعيد إرسال الطلب بعد تعديله'],
  orderS: ['الصنف غير متوفر', 'الكمية المطلوبة غير متوفرة', 'بطلب من العميل', 'طلب مكرر', 'تعذّر التواصل مع العميل', 'تغيّر السعر ولم يوافق العميل', 'الحساب موقوف أو عليه مستحقات'],
  inq: ['وجدت الجواب بنفسي', 'أرسلته بالخطأ', 'تواصلت مع الشركة بطريقة أخرى', 'لم أعد بحاجة إلى الاستفسار'],
  cmp: ['حُلّت المشكلة', 'قدّمتها بالخطأ', 'تواصلت مع أحد موظفي الشركة', 'لم تعد الشكوى قائمة']
};
function rsnAsk(title, msg, list, ok) {
  return new Promise(res => {
    let d = document.getElementById('rs-d'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'rs-d'; d.style.width = 'min(460px,calc(100% - 24px))';
    const OT = 'سبب آخر';
    d.innerHTML = `<div class="h"><b>${esc(title)}</b></div><div class="b" style="padding:14px 18px"><p class="note" style="margin-top:0;color:var(--ink)">${esc(msg)}</p><div class="rt-sugs" role="radiogroup" aria-label="سبب الإلغاء">${list.concat([OT]).map((t, i) => `<button type="button" class="rt-sug" role="radio" aria-checked="false" data-rs="${i}">${esc(t)}</button>`).join('')}</div><label class="cu-f" id="rs-ow" hidden style="margin-top:10px"><span>اكتب السبب</span><input id="rs-o" type="text" maxlength="200" autocomplete="off"></label><p class="note" id="rs-e" style="color:var(--bad)" hidden>اختر سببًا أو اكتبه قبل المتابعة.</p><div style="margin-top:14px;display:flex;gap:8px"><button class="btn primary" type="button" data-rsok style="background:var(--accent-fill);border-color:var(--accent-fill);color:#fff">${esc(ok || 'تأكيد الإلغاء')}</button><button class="btn" type="button" data-rsno>رجوع</button></div></div>`;
    document.body.appendChild(d); let done = false, pick = -1;
    const fin = v => { if (done) return; done = true; d.close(); d.remove(); res(v); };
    d.addEventListener('click', e => {
      const c = e.target.closest('[data-rs]');
      if (c) { pick = +c.dataset.rs; d.querySelectorAll('[data-rs]').forEach(x => { const on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-checked', on ? 'true' : 'false'); }); const o = pick === list.length; d.querySelector('#rs-ow').hidden = !o; d.querySelector('#rs-e').hidden = true; if (o) d.querySelector('#rs-o').focus(); return; }
      if (e.target.closest('[data-rsno]')) return fin(null);
      if (e.target.closest('[data-rsok]')) { const v = pick < 0 ? '' : pick === list.length ? d.querySelector('#rs-o').value.trim() : list[pick]; if (!v) { d.querySelector('#rs-e').hidden = false; return; } fin(v.slice(0, 200)); }
    });
    d.addEventListener('cancel', e => { e.preventDefault(); fin(null); });
    d.showModal();
  });
}
/* حذف عميل: يُمنع إن كانت له طلبات أو مرتجعات (للإبقاء على السجل)، ويُنصح بإيقافه بدلًا من ذلك */
async function cuDel(id, btn) {
  const s = cuS(), r = s.rows.find(x => x.id === id), d = document.getElementById('cu-d'), er = d && d.querySelector('#cu-er'); if (!r || s.busy) return;
  const fail = m => { if (er) { er.textContent = m; er.hidden = false; } else toast(m); };
  if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'تأكيد الحذف النهائي'; btn.style.fontWeight = '700'; if (er) { er.textContent = 'سيُحذف العميل «' + (r.company || r.name) + '»' + (r.user_id ? ' مع حساب دخوله' : '') + ' نهائيًا ولا يمكن التراجع. اضغط الزر مرة أخرى للتأكيد.'; er.hidden = false; } return; }
  s.busy = true;
  try {
    const o = await cloud.http('/rest/v1/orders?select=id&customer_id=eq.' + id + '&limit=1') || [], q = await cloud.http('/rest/v1/returns?select=id&customer_id=eq.' + id + '&limit=1') || [];
    if (o.length || q.length) { s.busy = false; btn.dataset.sure = ''; btn.textContent = 'حذف العميل'; return fail('لا يمكن حذف عميل له طلبات أو مرتجعات سابقة حفاظًا على السجل. ألغِ تفعيل «الحساب فعّال» ثم احفظ لإيقافه عن الدخول والطلب.'); }
    if (r.user_id) await cloud.http('/functions/v1/customer-admin', { method: 'POST', body: JSON.stringify({ action: 'unlink', id, password: '' }) });
    await cloud.http('/rest/v1/customers?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    s.rows = s.rows.filter(x => x.id !== id); s.busy = false; if (d) d.close(); toast('حُذف العميل'); cuDraw();
  } catch (e) { s.busy = false; btn.dataset.sure = ''; btn.textContent = 'حذف العميل'; fail('تعذر الحذف: ' + String(e.message || e).slice(0, 120)); }
}
async function cuPatch(id, patch, undo) {
  try { await cloud.http('/rest/v1/customers?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(patch) }); const r = cuS().rows.find(x => x.id === id); if (r) Object.assign(r, patch); toast('حُفظ'); }
  catch (e) { toast('تعذر الحفظ'); if (undo) undo(); }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cu]'); if (!t) return; const a = t.dataset.cu, id = t.dataset.id;
  if (a === 'clr') { const c = cuS(); c.tier = ''; c.q = ''; cuDraw(); } else if (a === 'new') cuEdit(''); else if (a === 'edit') cuEdit(id); else if (a === 'del') cuDel(id, t); else if (a === 'save') cuSave(id); else if (a === 'prov') cuProvDlg(); else if (a === 'act1') cuProvDlg(id); else if (a === 'provgo') cuProvGo();
  else if (a === 'pw') cuPwDlg(id); else if (a === 'pwgo') cuAcct(id, 'setpw'); else if (a === 'unlink') cuAcct(id, 'unlink'); else if (a === 'reload') cuLoad(true);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cu-tf') { cuS().tier = t.value; cuList(); return; } if (t.id === 'cu-so') { cuS().sort = t.value; cuList(); return; }
  if (t.dataset && t.dataset.cut) { const r = cuS().rows.find(x => x.id === t.dataset.cut), old = r && r.tier; cuPatch(t.dataset.cut, { tier: t.value }, () => { t.value = old; }); return; }
  if (t.dataset && t.dataset.cup) { const lab = t.closest('label'); cuPatch(t.dataset.cup, { show_prices: t.checked }, () => { t.checked = !t.checked; }).then(() => { if (lab) lab.lastChild.textContent = t.checked ? ' ظاهرة' : ' مخفية'; }); }
});
document.addEventListener('input', e => { if (e.target.id === 'cu-q') { clearTimeout(cuS().qt); const v = e.target.value; cuS().qt = setTimeout(() => { cuS().q = v; cuList(); }, 150); } });

/* ---------- الطلبات الواردة (بوابة الطلب الإلكتروني): قائمة الطلبات، بنودها، الحالة، التسعير ---------- */
var OR = null;
/* أيقونات صغيرة لحالات الطلب */
function stIc(st) {
  const P = { new: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', processing: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', ready: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', shipping: '<path d="M3 6h11v9H3zM14 9h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', done: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', canceled: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>', review: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', accepted: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', rejected: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>' }[st];
  return P ? `<svg class="st-ic" viewBox="0 0 24 24" aria-hidden="true">${P}</svg>` : '';
}
const OR_ST = { new: 'جديد', processing: 'قيد التجهيز', ready: 'جاهز', shipping: 'في الطريق للعميل', done: 'مكتمل', canceled: 'ملغى' }, OR_SRC = { portal: 'من البوابة', manual: 'يدوي' };
function orS() { return OR || (OR = { rows: [], loaded: false, loading: false, st: '', q: '', err: '', busy: false, cur: null, items: [] }); }
function viewOrders() {
  const head = '<h2>الطلبات الواردة</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض الطلبات.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div class="or-push" id="or-push"></div><div id="or-body">'+SKL(5)+'</div>';
}
/* إشعارات الجوال (Web Push): يصل التنبيه حتى والتطبيق مغلق. يلزم تشغيل push.sql ونشر الدالة order-notify بمفاتيح VAPID */
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const pushB64 = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushState() {
  if (!pushOk()) return pushIos() && !pushStandalone() ? 'ios' : 'none';
  if (Notification.permission === 'denied') return 'denied';
  try { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return 'none'; return (await reg.pushManager.getSubscription()) ? 'on' : 'off'; } catch (_) { return 'off'; }
}
async function pushEnable(tbl) {
  const kr = await fetch(CLOUD.url + '/functions/v1/order-notify', { headers: { apikey: CLOUD.key } }).then(r => r.json()).catch(() => null);
  if (!kr || !kr.key) throw new Error('nokey');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied');
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushB64(kr.key) });
  const j = sub.toJSON();
  await cloud.http('/rest/v1/' + (tbl || 'push_subs') + '?on_conflict=endpoint', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent.slice(0, 160) }) });
}
async function pushDisable(tbl) {
  const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (!sub) return;
  try { await cloud.http('/rest/v1/' + (tbl || 'push_subs') + '?endpoint=eq.' + encodeURIComponent(sub.endpoint), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); } catch (_) { }
  await sub.unsubscribe();
}
async function orPushDraw() {
  const el = document.getElementById('or-push'); if (!el) return; const st = await pushState();
  const M = { on: ['إشعارات الجوال مفعّلة على هذا الجهاز.', 'push-off', 'إيقاف'], off: ['فعّل الإشعارات ليصلك تنبيه لحظي بكل طلب جديد حتى والتطبيق مغلق.', 'push-on', 'تفعيل إشعارات الجوال'], denied: ['الإشعارات محظورة لهذا الموقع. فعّلها من إعدادات المتصفح أو الجهاز ثم أعد المحاولة.'], ios: ['لاستلام الإشعارات على الآيفون: افتح الموقع في سفاري، ثم اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من أيقونته.'], none: [] }[st] || [];
  el.innerHTML = (M.length ? `<p class="note">${M[0]}${M[1] ? ` <button class="btn sm" type="button" data-or="${M[1]}">${M[2]}</button>` : ''}</p>` : '');
}
async function orPushToggle(on) {
  try { if (on) { await pushEnable(); toast('فُعّلت إشعارات الجوال على هذا الجهاز'); } else { await pushDisable(); toast('أُوقفت إشعارات الجوال على هذا الجهاز'); } }
  catch (e) { const m = String((e && e.message) || ''); toast(m === 'nokey' ? 'تعذر التفعيل: لم تُضبط مفاتيح الإشعارات في الدالة بعد.' : m === 'denied' ? 'لم يُسمح بالإشعارات من المتصفح.' : 'تعذر تفعيل الإشعارات. تأكد من تشغيل push.sql.'); }
  orPushDraw();
}
async function orLoad(force) {
  const s = orS(); if (s.loading || (s.loaded && !force)) { orDraw(); return; }
  s.loading = true; s.err = '';
  try { s.rows = await cloud.http('/rest/v1/orders?select=id,seq,owner_id,status,source,note,created_at,completed_at,cancel_reason,canceled_by,ship_to,customer_id,customers(name,company,city,phone)&order=created_at.desc&limit=500') || []; s.loaded = true; try { const u = await cloud.http('/rest/v1/order_messages?select=customer_id&sender=eq.customer&staff_seen=eq.false&limit=1000') || []; s.unread = new Set(u.map(x => x.customer_id)); } catch (_) { s.unread = new Set(); } }
  catch (e) { s.err = String((e && e.message) || e); }
  s.loading = false; orDraw(); scBadge();
}
const orName = r => (r.customers && (r.customers.company || r.customers.name)) || '—';
function orFiltered() {
  const s = orS(), q = normAr(s.q);
  const L = s.rows.filter(r => (!s.st || r.status === s.st) && (!q || qHas([r.seq, orName(r), r.customers && r.customers.company, r.customers && r.customers.city, r.note].join(' '), q))), t = r => new Date(r.created_at).getTime(), k = s.sort || 'new', ord = Object.keys(OR_ST);
  if (k === 'old') L.sort((x, y) => t(x) - t(y)); else if (k === 'cust') L.sort((x, y) => orName(x).localeCompare(orName(y), 'ar') || t(y) - t(x)); else if (k === 'st') L.sort((x, y) => ord.indexOf(x.status) - ord.indexOf(y.status) || t(y) - t(x)); else L.sort((x, y) => t(y) - t(x));
  return L;
}
function orDraw() {
  { const pe = document.getElementById('or-push'); if (pe && !pe.dataset.d) { pe.dataset.d = '1'; orPushDraw(); } }
  { const q = orS(); if (q.loaded) { ORN.n = q.rows.filter(r => r.status === 'new').length; ordBadge(); } }
  const b = document.getElementById('or-body'); if (!b || page !== 'orders') return;
  const s = orS();
  if (s.err) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل الطلبات: ' + esc(s.err.slice(0, 140)) + '</p><button class="btn" data-or="reload">إعادة المحاولة</button>'; return; }
  if (!s.loaded) { b.innerHTML = ''+SKL(5)+''; return; }
  const cnt = t => s.rows.filter(r => r.status === t).length;
  b.innerHTML = `<div class="tiles">${['new', 'processing', 'ready', 'shipping', 'done'].map(t => `<div class="tile"><div class="l">${OR_ST[t]}</div><div class="v">${cnt(t)}</div></div>`).join('')}</div>
  <div class="tool"><div class="grow"><input id="or-q" type="search" placeholder="ابحث برقم الطلب أو اسم العميل" aria-label="بحث في الطلبات" value="${esc(s.q)}"></div>
    <select id="or-sf" aria-label="تصفية بالحالة"><option value="">كل الحالات</option>${Object.keys(OR_ST).map(t => `<option value="${t}" ${s.st === t ? 'selected' : ''}>${OR_ST[t]}</option>`).join('')}</select>
    ${soBtn('or-so', [['new', 'الأحدث أولًا'], ['old', 'الأقدم أولًا'], ['cust', 'العميل (أبجديًا)'], ['st', 'الحالة']], s.sort || 'new')}
    <button class="btn" data-or="reload">تحديث</button></div><div id="or-list"></div>`;
  orList();
}
function orList() {
  const el = document.getElementById('or-list'); if (!el) return; const rows = orFiltered();
  el.innerHTML = rows.length ? `<div class="tw"><table class="or-t"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>المصدر</th><th>الحالة</th></tr></thead><tbody>${rows.map(r => `<tr class="or-row" data-or="open" data-id="${r.id}"><td><b>#${r.seq}</b>${orS().unread && orS().unread.has(r.customer_id) ? '<span class="chu">رسالة جديدة</span>' : ''}</td><td><div class="cu-n">${esc(orName(r))}</div>${r.customers && (r.customers.company || r.customers.city) ? `<div class="no">${esc([r.customers.company, r.customers.city].filter(Boolean).join(' · '))}</div>` : ''}</td><td>${fmtWhen(new Date(r.created_at).getTime())}</td><td>${OR_SRC[r.source] || ''}</td><td><span class="or-st ${r.status}">${stIc(r.status)}${OR_ST[r.status] || r.status}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="note">' + (orS().rows.length ? 'لا توجد طلبات بهذا البحث.' : 'لا توجد طلبات بعد. تظهر هنا الطلبات التي يرسلها العملاء من البوابة.') + '</p>';
}
function orDlg(title, html) {
  let d = document.getElementById('or-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'or-d'; d.style.maxWidth = '860px'; d.style.width = '96vw'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-orx]')) { if (!orS().busy) d.close(); } }); }
  d.innerHTML = `<div class="h"><b>${title}</b><button class="btn sm" type="button" data-orx="1">إغلاق</button></div><div class="b" style="padding:14px 18px">${html}</div>`;
  if (!d.open) d.showModal(); return d;
}
async function orOpen(id) {
  const s = orS(), r = s.rows.find(x => x.id === id); if (!r) return; s.cur = r; s.items = []; s.docs = [];
  orDlg('طلب #' + r.seq, ''+SKL(5)+'');
  try { s.items = await cloud.http('/rest/v1/order_items?select=id,item_no,descr,brand,qty,unit_price,cost_price&order_id=eq.' + id + '&order=item_no.asc&limit=500') || []; try { s.docs = await cloud.http('/rest/v1/order_docs?select=id,kind,name,path,size,created_at&order_id=eq.' + id + '&order=created_at.desc') || []; s.docsOk = true; } catch (_) { s.docs = []; s.docsOk = false; } orDetail(); }
  catch (e) { orDlg('طلب #' + r.seq, '<p class="note" style="color:var(--bad)">تعذر تحميل البنود: ' + esc(String((e && e.message) || e).slice(0, 140)) + '</p>'); }
}
const VAT = 0.15; /* ضريبة القيمة المضافة؛ الأسعار في البوابة دائمًا قبل الضريبة */
const vatBox = sub => `<div class="cp-vt"><div><span>الإجمالي قبل الضريبة</span><b>${cpPrice(sub)}</b></div><div><span>ضريبة القيمة المضافة (15%)</span><b>${cpPrice(sub * VAT)}</b></div><div class="g"><span>الإجمالي شامل الضريبة</span><b>${cpPrice(sub * (1 + VAT))}</b></div></div>`;
const orTotal = items => items.reduce((a, i) => a + (i.unit_price == null ? 0 : +i.unit_price * i.qty), 0);
function orDetail() {
  const s = orS(), r = s.cur; if (!r) return;
  const c = r.customers || {}, unp = s.items.filter(i => i.unit_price == null).length;
  orDlg('طلب #' + r.seq, `<div class="or-hd"><div><b>${esc(c.company || c.name || '—')}</b>${c.city ? `<div class="no">${esc(c.city)}</div>` : ''}${c.phone ? `<div class="no" dir="ltr">${esc(cuShow(c.phone))}</div>` : ''}<div class="no">${fmtWhen(new Date(r.created_at).getTime())} · ${OR_SRC[r.source] || ''}</div>${r.status === 'canceled' && r.cancel_reason ? `<div class="no" style="color:var(--bad)">سبب الإلغاء (${r.canceled_by === 'customer' ? 'من العميل' : 'من الشركة'}): ${esc(r.cancel_reason)}</div>` : ''}</div>
    <div class="rt-stw"><div class="rt-sth"><b>حالة الطلب</b><span class="note">اضغط على أي حالة لتغييرها، ثم اضغط «حفظ»</span></div><input type="hidden" id="or-st" value="${r.status}"><div id="or-bar">${orBar(r.status)}</div></div></div>
    ${r.ship_to ? (() => { const a = r.ship_to; return `<p class="note">عنوان التوصيل: <b>${esc(a.label || '')}</b> · ${esc([a.city, a.district].filter(Boolean).join('، ') || 'موقع على الخريطة')}${a.details ? ' · ' + esc(a.details) : ''}${a.phone ? ' · <span dir="ltr">' + esc(a.phone) + '</span>' : ''}${a.lat != null ? ` · <a href="https://www.google.com/maps?q=${+a.lat},${+a.lng}" target="_blank" rel="noopener">فتح الموقع في الخريطة</a>` : ''}</p>`; })() : ''}
    ${r.note ? `<p class="note">ملاحظة العميل: ${esc(r.note)}</p>` : ''}
    ${(() => { const nn = s.items.filter(i => i.brand === 'n').length, tt = s.items.filter(i => i.brand === 't').length; if (!nn || !tt) return ''; return `<div class="or-bf" style="display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap">${[['', 'الكل', s.items.length], ['t', 'تويوتا', tt], ['n', 'نيسان', nn]].map(([v, l, c]) => `<button type="button" class="btn sm${v === '' ? ' primary' : ''}" data-or="bf" data-v="${v}">${l} (${c})</button>`).join('')}</div>`; })()}
    <div class="tw"><table><thead><tr><th>الصنف</th><th>نوع القطعة</th><th>الكمية</th><th>سعر الوحدة (قبل الضريبة)</th><th>الإجمالي قبل الضريبة</th></tr></thead><tbody>${brRows(s.items, i => `<tr data-bb="${i.brand}"><td><div>${esc(i.descr)}</div><div class="no" dir="ltr">${esc(i.item_no)}</div>${stkOrderLine(i.item_no, i.qty, r.status)}</td><td>${esc(orKind(i.descr))}</td><td>${i.qty}</td><td><input class="or-pi" type="number" min="0" step="0.01" inputmode="decimal" data-orp="${i.id}" value="${i.unit_price == null ? '' : i.unit_price}" placeholder="—" aria-label="سعر الوحدة"></td><td data-ort="${i.id}">${i.unit_price == null ? '<span class="mut">—</span>' : nf.format(i.unit_price * i.qty)}</td></tr>`, (b, L) => `<tr class="or-gh" data-bb="${b}"><td colspan="5">${b === 'n' ? 'أصناف نيسان' : 'أصناف تويوتا'}<small>${L.length} صنف · الإجمالي قبل الضريبة ${nf.format(orTotal(L))}</small></td></tr>`)}</tbody><tfoot><tr><td colspan="4"><b>الإجمالي قبل الضريبة</b>${unp ? `<div class="no">بنود بلا سعر: ${unp}</div>` : ''}</td><td id="or-tot"><b>${nf.format(orTotal(s.items))}</b></td></tr><tr><td colspan="4">ضريبة القيمة المضافة (15%)</td><td id="or-vat">${nf.format(orTotal(s.items) * VAT)}</td></tr><tr><td colspan="4"><b>الإجمالي شامل الضريبة</b></td><td id="or-grand"><b>${nf.format(orTotal(s.items) * (1 + VAT))}</b></td></tr></tfoot></table></div>
    <div class="or-docs"><button type="button" class="or-dh" data-or="docs-tg" aria-expanded="true"><b>مستندات الطلب (عرض سعر أو فاتورة)</b><span class="ca-ga" aria-hidden="true">›</span></button><div class="or-dbody">${s.docsOk === false ? '<p class="note">ميزة المستندات غير مفعّلة بعد: شغّل ملف order-docs.sql في Supabase.</p>' : `<div class="or-up"><input type="hidden" id="or-dk" value="quote"><span class="cp-vw or-dkv" role="group" aria-label="نوع المستند"><button type="button" class="on" data-or="dk" data-v="quote">عرض سعر</button><button type="button" data-or="dk" data-v="invoice">فاتورة</button></span><button class="btn sm" type="button" data-or="doc-up">رفع ملف</button><span class="no">PDF أو صورة حتى 15 ميجابايت</span></div><div id="or-dl">${orDocsHtml()}</div>`}</div></div>
    
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-or="save">حفظ الحالة والأسعار</button>${PRICING_ON && superOk() && STK.loaded && STK.items.length ? '<button class="btn" data-or="autop" title="يملأ الأسعار الفارغة بسعر السوق وبحد أدنى نسبة ربحك">تسعير تلقائي</button>' : ''}</div><p class="note" id="or-er" style="color:var(--bad)" hidden></p>`);
  
}
