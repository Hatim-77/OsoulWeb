/* ---------- محادثة الطلب: العميل ⇄ الشركة (يلزم order-chat.sql) ---------- */
const chBox = (id, who) => `<div class="chat" data-who="${who}"><b>${who === 'c' ? 'المحادثة مع الشركة' : 'المحادثة مع العميل'}</b>${who === 's' ? `<div class="chsum" id="chsum-${id}" hidden></div>` : ''}<div class="chm" id="chm-${id}">${SKL(2)}</div>${who === 's' ? `<div class="chty" id="chty-${id}" hidden></div>` : ''}<p class="chn chcl" id="chcl-${id}" hidden>${who === 'c' ? 'انتهت هذه المحادثة وحُفظت. يمكنك فتح محادثة جديدة متى شئت.' : 'انتهت هذه المحادثة وحُفظت. إرسال رسالة جديدة يبدأ محادثة جديدة.'}</p>${who === 'c' ? '<div class="cp-wz" id="cp-wz-' + id + '" hidden></div>' : ''}<div class="chf"><button type="button" class="cha-b" data-cha="${id}" data-who="${who}" title="إرفاق ملف" aria-label="إرفاق ملف"><svg viewBox="0 0 24 24"><path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/></svg></button>${who === 's' ? `<button type="button" class="cha-b" data-chq="${id}" title="ردود جاهزة" aria-label="ردود جاهزة"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5"/></svg></button>` : ''}<textarea rows="1" maxlength="2000" data-chi="${id}" data-who="${who}" placeholder="اكتب رسالتك…" aria-label="رسالة"></textarea><button type="button" class="btn primary sm cp-btn" data-chs="${id}" data-who="${who}">إرسال</button></div>${who === 's' ? `<div class="che" id="che-${id}"><button type="button" class="cp-btn sm ghost" data-che="${id}" data-who="${who}">إنهاء المحادثة وحفظها</button> <button type="button" class="cp-btn sm ghost" data-chl="${id}">قفل الكتابة</button></div>` : ''}<div class="chh" id="chh-${id}" hidden></div></div>`;
const chTkH = (m, c) => `<div class="chtk" data-tkh="${m.ticket_no}">تذكرة #${m.ticket_no}${c ? '<span>شكوى</span>' : ''}</div>`;
/* الرد الآلي الأخير: بعده تُقفل المحادثة أمام العميل حتى يرد موظف */
const CH_FIN = /^(وصلتنا رسالتك|نأسف لما حدث)/;
const chBub = (m, who) => m.kind === 'end' ? `<div data-mid="${m.id || ''}" data-tk="${m.ticket_no || ''}" class="chsys">${esc(m.body || 'أُنهيت المحادثة')}<small>${fmtWhen(new Date(m.created_at).getTime())}</small></div>` : `<div data-mid="${m.id || ''}" data-tk="${m.ticket_no || ''}" class="chb${m.sender === 'bot' && CH_FIN.test(m.body || '') ? ' fin' : ''} ${m.sender === 'bot' ? (who === 'c' ? 'ot' : 'me') + ' bt' : (m.sender === 'customer') === (who === 'c') ? 'me' : 'ot'}">${m.sender === 'bot' ? '<em class="chbt">رد آلي</em>' : ''}${m.body ? esc(m.body) : ''}${m.att_path ? `<button type="button" class="cha-f" data-chf="${esc(m.att_path)}" data-nm="${esc(m.att_name || 'مرفق')}"><svg viewBox="0 0 24 24"><path d="M7 3h8l4 4v14H7zM15 3v4h4"/></svg><span>${esc(m.att_name || 'مرفق')}</span></button>` : ''}<small>${fmtWhen(new Date(m.created_at).getTime())}</small></div>`;
async function chLoad(id, who, quiet) {
  const box = document.getElementById('chm-' + id); if (!box) return;
  try {
    const L = await cloud.http('/rest/v1/order_messages?select=id,sender,body,created_at,att_path,att_name,kind,ticket_no,topic,order_id&customer_id=eq.' + id + '&order=created_at.asc&limit=600') || [];
    const b2 = document.getElementById('chm-' + id); if (!b2) return;
    const old = b2.scrollHeight - b2.scrollTop - b2.clientHeight < 60;
    const T = chTickets(L), lt = T[T.length - 1], closed = !!(lt && lt.m[lt.m.length - 1].kind === 'end'), cur = !lt ? [] : closed ? (who === 'c' ? [] : [lt.m[lt.m.length - 1]]) : (who === 'c' && CP.fo && lt.no === CP.fo ? [] : lt.m);
    const cT = new Set(L.filter(m => m.topic === 'complaint').map(m => m.ticket_no)); let ptk = null;
    b2.innerHTML = cur.length ? cur.map(m => { let h = ''; if (!closed && m.ticket_no && m.ticket_no !== ptk) { ptk = m.ticket_no; h = chTkH(m, cT.has(m.ticket_no)); } return h + chBub(m, who); }).join('') : (who === 'c' && (closed || (CP.fo && lt && lt.no === CP.fo)) ? '<p class="chn">محادثة جديدة</p>' : '<p class="chn">لا توجد رسائل بعد. اكتب رسالتك وسيصل الرد هنا فور وصوله.</p>');
    CH_H[id] = who === 'c' ? [] : closed ? T : T.slice(0, -1); chHistDraw(id, who);
    if (!quiet || old) b2.scrollTop = b2.scrollHeight;
    chState(id, who); CH_L[id] = closed ? [] : L.slice(); chSumDraw(id, who);
    if (who === 'c' && closed && quiet && !CP.wz && !CP.rp && CP.tab === 'chat' && CP.cs === 'chat') { CP.cs = 'prev'; CP.lock = false; toast('انتهت المحادثة وحُفظت في «المحادثات السابقة».'); cpChatView(); return; }
    if (who === 'c' && (!L.length || closed) && !quiet && !CP.wz && !CP.rp) cpWizStart(id);
    if (L.some(m => m.sender === (who === 'c' ? 'staff' : 'customer'))) chRead(id, who);
  } catch (e) {
    box.innerHTML = who === 'c' ? '<p class="chn">المحادثة غير متاحة الآن.</p>' : '<p class="chn">المحادثة غير مفعّلة بعد: شغّل ملف order-chat.sql في Supabase.</p>';
    const f = box.parentElement && box.parentElement.querySelector('.chf'); if (f) f.hidden = true;
  }
}
/* ملخص التذكرة للموظف: يُستخرج من أسئلة المساعد وأجوبة العميل لآخر تذكرة، ليعرف حاجته دون قراءة المحادثة كلها */
const CH_L = {}, CH_H = {};
/* تقسيم الرسائل إلى تذاكر (محادثات) متتالية */
function chTickets(L) { const T = []; L.forEach(m => { let t = T[T.length - 1]; if (!t || t.no !== m.ticket_no) { t = { no: m.ticket_no, m: [] }; T.push(t); } t.m.push(m); }); return T; }
/* المحادثات السابقة (المنتهية والمحفوظة): قائمة تُفتح عند الطلب، وكل تذكرة تُقرأ دون تعديل */
function chHistDraw(id, who) {
  const el = document.getElementById('chh-' + id); if (!el) return; const H = CH_H[id] || [], open = !!el.querySelector('.chh-l:not([hidden])');
  el.hidden = !H.length; if (!H.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<button type="button" class="chh-b" data-chh="${id}" aria-expanded="${open}">المحادثات السابقة (${H.length})</button><div class="chh-l"${open ? '' : ' hidden'}>${H.slice().reverse().map(t => { const i = chTkInfo(t); return `<div class="chh-r"><button type="button" class="chh-t" data-chht="${id}:${t.no}"><b>محادثة #${t.no}</b>${i.seq ? '<span>طلب #' + i.seq + '</span>' : ''}<span>${fmtWhen(new Date(i.at).getTime())}</span>${i.canc ? '<em class="tk-x">' + (i.cmp ? 'شكوى' : 'استفسار') + ' ملغاة</em>' : i.cmp ? '<em class="tk-c">شكوى مكتملة</em>' : '<em class="tk-i">استفسار مكتمل</em>'}</button><div class="chh-m" hidden></div></div>`; }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-chh]'); if (b) { const l = b.parentElement.querySelector('.chh-l'); l.hidden = !l.hidden; b.setAttribute('aria-expanded', String(!l.hidden)); return; }
  const x = e.target.closest('[data-chhx]'); if (x) { const [id, no] = x.dataset.chhx.split(':'), w = x.nextElementSibling, ch = x.closest('.chat'), who = ch ? ch.dataset.who : 'c'; if (!w.hidden) { w.hidden = true; x.textContent = 'عرض الرسائل'; return; } const T = (CH_H[id] || []).find(y => String(y.no) === no); w.innerHTML = T ? T.m.map(y => chBub(y, who)).join('') : ''; w.hidden = false; x.textContent = 'إخفاء الرسائل'; return; }
  const t = e.target.closest('[data-chht]'); if (!t) return; const [id, no] = t.dataset.chht.split(':'), m = t.nextElementSibling;
  if (!m.hidden) { m.hidden = true; return; } const T = (CH_H[id] || []).find(y => String(y.no) === no); m.innerHTML = T ? chTkSum(chTkInfo(T)) + `<button type="button" class="cp-btn sm ghost" data-chhx="${id}:${no}">عرض الرسائل</button><div class="chh-x" hidden></div>` : ''; m.hidden = false;
});
function chFields(T) {
  const F = {}; let done = false, extra = 0, files = 0, last = '', first = '';
  for (let i = 0; i < T.length; i++) {
    const m = T[i]; if (m.kind === 'end') continue;
    if (m.sender === 'bot') {
      if (/^وصلتنا رسالتك|^نأسف لما حدث/.test(m.body)) { done = true; continue; }
      const a = T[i + 1]; if (!a || a.sender !== 'customer') continue; const q = m.body, v = a.body;
      if (/^أهلًا بك/.test(q)) F.r = v; else if (q === CP_WQ.complaint) { F.r = 'شكوى'; F.s = v; } else if (Object.values(CP_WQ).includes(q)) F.s = v;
      else if (/على أي طلب|تتعلق الشكوى بطلب/.test(q)) { if (v !== CP_WNOORD) F.o = v; } else if (/بصنف معيّن/.test(q)) { if (v !== CP_WNO) F.i = v; }
      else if (/الحل الذي تفضّله/.test(q)) F.h = v; else if (/تفاصيل أخرى/.test(q)) F.c = v; else if (/صورة أو مرفق/.test(q)) F.a = v; else F.d = v; i++;
    } else if (m.sender === 'customer') { if (!first && m.body) first = m.body; if (done) { extra++; if (m.body) last = m.body; } if (m.att_path) files++; }
  }
  return { F, done, extra, files, last, first };
}
function chSummary(L) {
  if (!L || !L.length) return ''; const tk = [...L].reverse().find(m => m.ticket_no); const T = tk ? L.filter(m => m.ticket_no === tk.ticket_no) : L; if (!T.some(m => m.sender === 'bot')) return '';
  const { F, extra, files, last } = chFields(T), row = (l, v) => v ? `<div><span>${l}</span><b>${esc(v)}</b></div>` : '';
  return `<div class="chsum-h">ملخص التذكرة${tk ? ' #' + tk.ticket_no : ''}</div>` + row('الموضوع', F.r) + row('التفصيل', F.s) + row('الطلب', F.o) + row('الصنف', F.i) + row('الحل المطلوب', F.h) + row('الوصف', F.d) + row('المرفقات', files ? 'أُرفق ' + files : (F.a && F.a !== 'لا يوجد' ? F.a : '')) + (extra ? row('رسائل بعد الحوار', String(extra)) + row('آخر رسالة', last) : '');
}
/* معلومات تذكرة (محادثة) للعرض: النوع، رقم الطلب، الحالة، الملخص */
const chOrdSeq = id => { if (!id) return null; const o = (typeof CP !== 'undefined' && CP && CP.orders || []).find(x => x.id === id) || (orS().rows || []).find(x => x.id === id); return o ? o.seq : null; };
function chTkInfo(t) {
  const M = t.m, lst = M[M.length - 1], closed = lst.kind === 'end', cmp = M.some(m => m.topic === 'complaint'), oid = (M.find(m => m.order_id) || {}).order_id || null, rep = M.some(m => m.sender === 'staff' && m.kind !== 'end'), fx = chFields(M);
  let seq = chOrdSeq(oid); if (fx.F.o) { const ks = [...fx.F.o.matchAll(/#(\d+)/g)].map(k => k[1]); if (ks.length > 1) seq = ks.join('، #'); else if (!seq && ks.length) seq = +ks[0]; }
  const canc = closed && /^ألغى العميل/.test(lst.body || ''), st = cmp ? (canc ? ['أُلغيت الشكوى', 3] : closed ? ['تمت معالجة الشكوى', 3] : rep ? ['قيد المعالجة', 2] : ['تم استلام الشكوى', 1]) : (closed ? [canc ? 'أُلغي الاستفسار' : 'انتهى الاستفسار', 3] : rep ? ['تم الرد عليك', 2] : ['تم استلام الاستفسار', 1]);
  return { no: t.no, m: M, closed, cmp, seq, st, fx, rep, canc, at: M[0].created_at };
}
function chTkSum(i) {
  const { F, files } = i.fx, row = (l, v) => v ? `<div><span>${l}</span><b>${esc(v)}</b></div>` : '';
  const att = files ? 'أُرفق ' + files : (F.a && F.a !== 'لا يوجد' ? F.a : '');
  const body = row('النوع', i.cmp ? 'شكوى' : (F.r || 'استفسار')) + row('التفصيل', F.s) + row('الطلب', i.seq ? 'طلب #' + i.seq : '') + row('الصنف', F.i) + row('الحل المطلوب', F.h) + row('الوصف', F.d || (!F.r ? i.fx.first : '')) + row('المرفقات', att) + row('الحالة', i.st[0]);
  return `<div class="chks">${body}</div>`;
}
/* ---------- ردود جاهزة للموظفين: تُدرج في خانة الكتابة ويعدّلها الموظف قبل الإرسال، وتُحفظ للشركة كلها ---------- */
const TPL = { rows: null, q: '', mode: 'pick', edit: null, to: null };
const TPL_DEF = [
  ['ترحيب', 'أهلًا وسهلًا بك في شركة أصول القطع. كيف يمكننا خدمتك؟'],
  ['استلام الطلب', 'تم استلام طلبك وهو قيد المراجعة الآن، وسنوافيك بالتفاصيل في أقرب وقت.'],
  ['القطعة متوفرة', 'القطعة متوفرة لدينا، وسنرسل لك عرض السعر خلال وقت قصير.'],
  ['القطعة غير متوفرة', 'نعتذر، هذه القطعة غير متوفرة حاليًا. هل يناسبك بديل مطابق لها؟'],
  ['الطلب جاهز', 'تم تجهيز طلبك وهو جاهز. تواصل معنا لتأكيد موعد التسليم.'],
  ['الطلب في الطريق', 'تم شحن طلبك وهو في الطريق إليك الآن.'],
  ['طلب بيانات للشكوى', 'نعتذر عن هذا الأمر. يرجى إرسال رقم الطلب وصورة للقطعة لنتابع الشكوى فورًا.'],
  ['ختام', 'شكرًا لتواصلك مع شركة أصول القطع، ونحن في خدمتك دائمًا.']
];
async function tplLoad(force) {
  if (TPL.rows && !force) return TPL.rows;
  TPL.rows = await cloud.http('/rest/v1/chat_templates?select=id,title,body,sort&order=sort.asc,created_at.asc&limit=100') || [];
  return TPL.rows;
}
function tplDlg() {
  let d = document.getElementById('tpl-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'tpl-d'; document.body.appendChild(d); d.addEventListener('click', tplClick); d.addEventListener('input', e => { if (e.target.id === 'tpl-q') { TPL.q = e.target.value; tplList(); } }); }
  return d;
}
function tplList() {
  const el = document.getElementById('tpl-l'); if (!el) return; const q = normAr(TPL.q || ''), rows = (TPL.rows || []).filter(r => !q || qHas(r.title + ' ' + r.body, q));
  el.innerHTML = rows.length ? rows.map(r => TPL.mode === 'pick'
    ? `<button type="button" class="tpl-i" data-tpu="${r.id}"><b>${esc(r.title)}</b><span>${esc(r.body)}</span></button>`
    : `<div class="tpl-i tpl-m"><div><b>${esc(r.title)}</b><span>${esc(r.body)}</span></div><div class="tpl-a"><button type="button" class="btn sm" data-tpe="${r.id}">تعديل</button><button type="button" class="btn sm" data-tpx="${r.id}">حذف</button></div></div>`).join('')
    : `<p class="tpl-e">${TPL.rows && TPL.rows.length ? 'لا توجد ردود مطابقة.' : 'لا توجد ردود جاهزة بعد.'}</p>`;
}
function tplDraw() {
  const d = tplDlg(), pick = TPL.mode === 'pick', ed = TPL.edit, e0 = ed && ed !== 'new' ? (TPL.rows || []).find(r => r.id === ed) : null;
  if (ed) d.innerHTML = `<div class="h"><b>${e0 ? 'تعديل الرد' : 'رد جاهز جديد'}</b><button class="btn sm" type="button" data-tpb="1">رجوع</button></div><div class="b"><label class="tpl-f">العنوان (يظهر في القائمة)<input id="tpl-t" type="text" maxlength="60" value="${esc(e0 ? e0.title : '')}" placeholder="مثال: القطعة متوفرة"></label><label class="tpl-f">نص الرد<textarea id="tpl-b" maxlength="1000" placeholder="اكتب الرد كما سيصل إلى العميل">${esc(e0 ? e0.body : '')}</textarea></label><p class="cp-er" id="tpl-er" hidden></p></div><div class="f"><button class="btn primary" type="button" data-tps="1">حفظ</button><button class="btn" type="button" data-tpb="1">إلغاء</button></div>`;
  else d.innerHTML = `<div class="h"><b>${pick ? 'الردود الجاهزة' : 'إدارة الردود الجاهزة'}</b><button class="btn sm" type="button" data-tpc="1">إغلاق</button></div><div class="b">${(TPL.rows || []).length > 5 ? '<input id="tpl-q" type="search" placeholder="ابحث في الردود" style="margin-bottom:10px">' : ''}<div id="tpl-l" class="tpl-l"></div>${!(TPL.rows || []).length ? '<p style="margin:12px 0 0"><button type="button" class="btn" data-tpd="1">إضافة الردود المقترحة</button></p>' : ''}</div><div class="f">${pick ? '<button class="btn" type="button" data-tpg="1">إدارة الردود</button>' : '<button class="btn primary" type="button" data-tpn="1">رد جديد</button><button class="btn" type="button" data-tpp="1">رجوع للقائمة</button>'}</div>`;
  if (!ed) { TPL.q = ''; tplList(); }
}
async function tplOpen(cid) {
  TPL.to = cid; TPL.mode = 'pick'; TPL.edit = null; TPL.q = ''; const d = tplDlg();
  d.innerHTML = '<div class="h"><b>الردود الجاهزة</b><button class="btn sm" type="button" data-tpc="1">إغلاق</button></div><div class="b">' + SKL(3) + '</div>'; if (!d.open) d.showModal();
  try { await tplLoad(true); } catch (e) { d.querySelector('.b').innerHTML = '<p class="cp-er">تعذر تحميل الردود. أعد المحاولة.</p>'; return; }
  if (!(TPL.rows || []).length) TPL.mode = 'pick'; tplDraw();
}
async function tplClick(e) {
  const t = e.target.closest('button'); if (!t) return; const d = document.getElementById('tpl-d'), D = t.dataset;
  if (D.tpc) return d.close();
  if (D.tpu) { const r = (TPL.rows || []).find(x => x.id === D.tpu), ta = document.querySelector('textarea[data-chi="' + TPL.to + '"]'); if (!r) return; d.close(); if (ta) { ta.value = ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' + r.body : r.body; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) { } } return; }
  if (D.tpg) { TPL.mode = 'manage'; return tplDraw(); }
  if (D.tpp) { TPL.mode = 'pick'; return tplDraw(); }
  if (D.tpn) { TPL.edit = 'new'; return tplDraw(); }
  if (D.tpe) { TPL.edit = D.tpe; return tplDraw(); }
  if (D.tpb) { TPL.edit = null; return tplDraw(); }
  if (D.tpd) {
    t.disabled = true;
    try { await cloud.http('/rest/v1/chat_templates', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(TPL_DEF.map((x, i) => ({ title: x[0], body: x[1], sort: i + 1 }))) }); await tplLoad(true); tplDraw(); toast('أُضيفت الردود المقترحة', 'ok'); }
    catch (er) { t.disabled = false; toast('تعذرت الإضافة. أعد المحاولة.'); }
    return;
  }
  if (D.tpx) {
    const r = (TPL.rows || []).find(x => x.id === D.tpx); if (!r) return;
    if (!await uiConfirm('حذف الرد', 'سيُحذف الرد «' + r.title + '» لجميع الموظفين. هل تريد حذفه؟', 'حذف الرد')) return;
    try { await cloud.http('/rest/v1/chat_templates?id=eq.' + r.id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); TPL.rows = TPL.rows.filter(x => x.id !== r.id); tplDraw(); toast('حُذف الرد'); } catch (er) { toast('تعذر الحذف. أعد المحاولة.'); }
    return;
  }
  if (D.tps) {
    const ti = d.querySelector('#tpl-t'), bo = d.querySelector('#tpl-b'), er = d.querySelector('#tpl-er'), title = ti.value.trim(), body = bo.value.trim();
    if (!title || !body) { er.textContent = 'اكتب العنوان ونص الرد.'; er.hidden = false; return; }
    t.disabled = true; er.hidden = true;
    try {
      if (TPL.edit === 'new') await cloud.http('/rest/v1/chat_templates', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ title, body, sort: (TPL.rows || []).reduce((a, x) => Math.max(a, x.sort || 0), 0) + 1 }) });
      else await cloud.http('/rest/v1/chat_templates?id=eq.' + TPL.edit, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ title, body }) });
      await tplLoad(true); TPL.edit = null; tplDraw(); toast('حُفظ الرد', 'ok');
    } catch (er2) { t.disabled = false; er.textContent = 'تعذر الحفظ. أعد المحاولة.'; er.hidden = false; }
  }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-chq]'); if (b) tplOpen(b.dataset.chq); });
const tplCss = document.createElement('style'); tplCss.textContent = '#tpl-d{width:min(560px,calc(100% - 24px))}#tpl-d .b{max-height:62vh;overflow:auto}.tpl-l{display:flex;flex-direction:column;gap:8px}.tpl-i{display:flex;flex-direction:column;gap:3px;width:100%;text-align:start;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);font:inherit;cursor:pointer}@media (hover:hover){.tpl-i:hover{border-color:var(--accent,#d63a33)}}.tpl-i b{font-size:14.5px}.tpl-i span{color:var(--ink2);font-size:13.5px;line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.tpl-m{flex-direction:row;align-items:center;justify-content:space-between;gap:10px;cursor:default}@media (hover:hover){.tpl-m:hover{border-color:var(--line)}}.tpl-m>div:first-child{display:flex;flex-direction:column;gap:3px;min-width:0}.tpl-a{display:flex;gap:6px;flex:none}.tpl-e{color:var(--ink2);text-align:center;margin:8px 0}.tpl-f{display:flex;flex-direction:column;gap:6px;margin:0 0 12px;font-size:13.5px;color:var(--ink2)}#tpl-d .tpl-f textarea{min-height:130px;direction:rtl;text-align:start;font-family:inherit;font-size:15px}'; document.head.appendChild(tplCss);
function chSumDraw(id, who) { if (who !== 's') return; const el = document.getElementById('chsum-' + id); if (!el) return; const h = chSummary(CH_L[id]); el.innerHTML = h; el.hidden = !h; }
/* مؤشر كتابة العميل: يرسل العميل مسودته (بحدّ زمني) فيراها الموظف مباشرة ويصله تنبيه عند بدء الكتابة */
function chTyping(id, text) {
  if (!CP || CP.me.preview || (CP.ty && CP.ty.off)) return; const ty = CP.ty = CP.ty || { t: 0 }; clearTimeout(ty.timer);
  const run = () => { ty.t = Date.now(); cloud.http('/rest/v1/rpc/portal_chat_typing', { method: 'POST', body: JSON.stringify({ p_text: text }) }).catch(e => { if (e && e.status === 404) ty.off = true; }); };
  const w = 1500 - (Date.now() - ty.t); if (w <= 0) run(); else ty.timer = setTimeout(run, w);
}
/* نغمة الرسائل: نغمتان صاعدتان خفيفتان (تختلف عن نغمة المرتجعات)، ويمكن كتمها من الإعدادات */
const chSoundOn = () => { try { return localStorage.getItem('osoul-mute') !== '1'; } catch (_) { return true; } };
function msgBeep() {
  if (!chSoundOn()) return;
  try {
    const c = sndCtx(); if (!c) return;
    const out = c.createGain(); out.gain.value = .3; out.connect(c.destination); const t0 = c.currentTime + .02;
    [[659.25, 0, .22], [880, .14, .4]].forEach(([f, t, d]) => { const o = c.createOscillator(), g = c.createGain(), a = t0 + t; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.6, a + .01); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g); g.connect(out); o.start(a); o.stop(a + d + .05); });
  } catch (_) { }
}
const chSoundBtn = cls => `<button type="button" class="${cls}" data-chmute="1">نغمة الرسائل: ${chSoundOn() ? 'مفعّلة' : 'موقوفة'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-chmute]'); if (!b) return; try { localStorage.setItem('osoul-mute', chSoundOn() ? '1' : '0'); } catch (_) { } document.querySelectorAll('[data-chmute]').forEach(x => { x.textContent = 'نغمة الرسائل: ' + (chSoundOn() ? 'مفعّلة' : 'موقوفة'); }); if (chSoundOn()) msgBeep(); });
const CHT = {};
function chTypingLive(d) {
  if (rtWho() !== 's') return; const r = d.record || {}; if (!r.customer_id || !String(r.draft || '').trim()) return;
  const id = r.customer_id, t = CHT[id] = CHT[id] || { last: 0 }, first = Date.now() - t.last > 30000; t.last = Date.now();
  const box = document.getElementById('chm-' + id), vis = !!(box && box.offsetParent), ty = document.getElementById('chty-' + id);
  if (vis && ty) { ty.hidden = false; ty.innerHTML = '<i></i> العميل يكتب الآن: <b>' + esc(String(r.draft).slice(-200)) + '</b>'; clearTimeout(t.h); t.h = setTimeout(() => { const e2 = document.getElementById('chty-' + id); if (e2) e2.hidden = true; }, 6000); }
  const sl = document.querySelector('.sc-li[data-sc="' + id + '"]'); if (sl && !sl.querySelector('.cht')) { sl.insertAdjacentHTML('beforeend', '<span class="chu cht">يكتب…</span>'); clearTimeout(t.l); t.l = setTimeout(() => document.querySelectorAll('.sc-li[data-sc="' + id + '"] .cht').forEach(x => x.remove()), 6000); }
  if (first && !(vis && document.hasFocus())) { const o = scCust(id); toast('العميل ' + (o ? scName(o) : '') + ' يكتب لك الآن', 'ok'); }
}
document.addEventListener('input', e => { const t = e.target; if (!t || !t.matches) return; if (t.matches('textarea[data-chi][data-who="c"]')) chTyping(t.dataset.chi, t.value); else if (t.id === 'cp-wzd' && CP && CP.wz) chTyping(CP.wz.id, t.value); });
/* حالة المحادثة: تُعدّ منتهية إذا كان آخر عنصر فيها علامة إنهاء، وتُفتح من جديد بأي رسالة بعدها */
function chState(id, who) {
  const b = document.getElementById('chm-' + id); if (!b) return; const last = [...b.children].filter(x => x.dataset && x.dataset.mid !== undefined).pop(), has = !!last, closed = !!(last && last.classList.contains('chsys'));
  const box = b.parentElement, cl = box.querySelector('.chcl'), f = box.querySelector('.chf'), e = box.querySelector('.che'), wz = box.querySelector('.cp-wz'), wzOn = wz && !wz.hidden;
  const auto = !!(last && last.classList.contains('fin')), man = who === 'c' && !!(CP && CP.mlock), lk = who === 'c' && !closed && (auto || man); if (who === 'c') CP.lock = lk || man;
  let lb = box.querySelector('.chlk'); if (lk && !lb && f) { f.insertAdjacentHTML('beforebegin', '<div class="chlk"></div>'); lb = box.querySelector('.chlk'); } if (lb) { lb.textContent = man ? `أوقفت ${CO.pub} الكتابة في هذه المحادثة مؤقتًا، وسيتواصل معك أحد موظفينا.` : `وصلت رسالتك إلى ${CO.pub}. سيرد عليك أحد موظفينا قريبًا بإذن الله.`; lb.hidden = !lk || !!wzOn; }
  if (cl) cl.hidden = !closed; if (e) e.hidden = !has || closed;
  if (f) f.hidden = (who === 'c' && (closed || lk || !has)) || !!wzOn;
  if (who === 'c' && closed && !wzOn && cl && !cl.querySelector('button')) cl.insertAdjacentHTML('beforeend', ' <button type="button" class="cp-btn sm" data-cpwz="new">فتح محادثة جديدة</button>');
}
/* إضافة رسالة واحدة إلى المحادثة دون إعادة تحميلها (تُتجاهل إن كانت مضافة من قبل) */
function chAppend(id, who, m) {
  const b = document.getElementById('chm-' + id); if (!b || !m) return false;
  if (m.id && b.querySelector('[data-mid="' + m.id + '"]')) return true;
  /* إنهاء المحادثة، أو رسالة بعد محادثة منتهية: تُعاد المحادثة كاملة لتُعرض الحالة الجديدة */
  if (m.kind === 'end' || b.querySelector('.chsys')) return false;
  const near = b.scrollHeight - b.scrollTop - b.clientHeight < 80 || m.sender === (who === 'c' ? 'customer' : 'staff');
  const n = b.querySelector('.chn'); if (n) n.remove();
  const lastTk = [...b.querySelectorAll('[data-tk]')].pop(); if (m.ticket_no && (!lastTk || lastTk.dataset.tk != m.ticket_no)) b.insertAdjacentHTML('beforeend', chTkH(m, m.topic === 'complaint')); else if (m.topic === 'complaint' && m.ticket_no) { const h = [...b.querySelectorAll('.chtk')].pop(); if (h && h.dataset.tkh == m.ticket_no && !h.querySelector('span')) h.insertAdjacentHTML('beforeend', '<span>شكوى</span>'); }
  b.insertAdjacentHTML('beforeend', chBub(m, who)); if (near) b.scrollTop = b.scrollHeight; chState(id, who); (CH_L[id] = CH_L[id] || []).push(m); chSumDraw(id, who); return true;
}
async function chRead(id, who) {
  try {
    await cloud.http('/rest/v1/rpc/' + (who === 'c' ? 'portal_chat_read' : 'staff_chat_read'), { method: 'POST', body: JSON.stringify(who === 'c' ? {} : { p_customer: id }) });
    /* تُزال شارة «رسالة جديدة» من مكانها فقط، فلا تُعاد رسم القائمة وتُغلق تفاصيل الطلب المفتوحة */
    const dropChip = sel => document.querySelectorAll(sel + ' .chu').forEach(x => x.remove());
    if (who === 'c') { if (CP) { CP.unN = 0; cpBadge(); } if (CP && CP.un) CP.un.delete(id); dropChip('.cp-oh[data-cpo="' + id + '"]'); dropChip('.cp-ct[data-cpchat="' + id + '"]'); }
    else { const q = orS(); if (q.unread) q.unread.delete(id); dropChip('.sc-li[data-sc="' + id + '"]'); scBadge(); }
  } catch (_) { }
}
async function chSend(id, who, btn, att, kind) {
  const ta = document.querySelector('textarea[data-chi="' + id + '"]'); if (!ta) return; const body = kind === 'end' && who === 's' ? 'أنهت الشركة المحادثة' : ta.value.trim(); if (!body && !att) return;
  if (btn) btn.disabled = true;
  try {
    let m; const A = att || {};
    if (who === 'c') { const rid = await cloud.http('/rest/v1/rpc/portal_chat_send', { method: 'POST', body: JSON.stringify({ p_body: body, p_att_path: A.path || null, p_att_name: A.name || null, p_att_size: A.size || null, p_att_mime: A.mime || null }) }); m = { id: rid && rid.id || (typeof rid === 'string' ? rid : ''), ticket_no: rid && rid.ticket_no, sender: 'customer', body, created_at: new Date().toISOString(), att_path: A.path, att_name: A.name, kind: kind === 'end' ? 'end' : 'msg' }; }
    else { const r = orS().cur; const x = await cloud.http('/rest/v1/order_messages?select=id,sender,body,created_at,att_path,att_name,kind,ticket_no,topic', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ customer_id: id, owner_id: r && r.owner_id, sender: 'staff', body, staff_seen: true, customer_seen: false, att_path: A.path || null, att_name: A.name || null, att_size: A.size || null, att_mime: A.mime || null, kind: kind === 'end' ? 'end' : 'msg' }) }); m = (x && x[0]) || { id: '', sender: 'staff', body, created_at: new Date().toISOString(), att_path: A.path, att_name: A.name }; }
    if (kind !== 'end') { ta.value = ''; ta.style.height = ''; ta.focus(); } if (!chAppend(id, who, m)) await chLoad(id, who, true);
  } catch (e) { if (att && att.path) { try { await cloud.http('/storage/v1/object/order-chat', { method: 'DELETE', body: JSON.stringify({ prefixes: [att.path] }) }); } catch (_) { } } { const em = String((e && e.message) || e); if (/closed/.test(em)) { toast('انتهت هذه المحادثة. افتح محادثة جديدة.'); chLoad(id, who, true); } else if (/locked_by_staff/.test(em)) { toast('أوقفت الشركة الكتابة في هذه المحادثة مؤقتًا.'); chLoad(id, who, true); } else if (/awaiting_staff/.test(em)) { toast('وصلت رسالتك، بانتظار رد أحد موظفينا.'); chLoad(id, who, true); } else toast(/slow_down/.test(em) ? 'أرسلت رسائل كثيرة في وقت قصير، انتظر قليلًا ثم أعد المحاولة.' : 'تعذر إرسال الرسالة. تحقق من الاتصال وأعد المحاولة.'); } }
  if (btn) btn.disabled = false;
}
/* إرفاق ملف (صورة أو PDF أو مستند) حتى 15 ميجابايت: يُرفع إلى مجلد خاص ثم تُرسل رسالة تحمل المرفق */
function chAttach(id, who, btn, cam, wiz) {
  let f = document.getElementById('ch-f'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'ch-f'; f.hidden = true; document.body.appendChild(f); }
  f.accept = cam ? 'image/*' : 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt'; if (cam) f.setAttribute('capture', 'environment'); else f.removeAttribute('capture'); f.value = '';
  const run = async x => {
    if (!x) { if (wiz) wiz(null); return; } if (x.size > 15728640) { toast('حجم الملف أكبر من 15 ميجابايت.'); if (wiz) wiz(null); return; }
    if (btn) btn.disabled = true; toast('جارٍ رفع الملف…');
    const safe = x.name.replace(/[^\w.\-]+/g, '_').slice(-60) || 'file', path = id + '/' + Date.now() + '-' + safe;
    try { await cloud.http('/storage/v1/object/order-chat/' + path, { method: 'POST', headers: { 'Content-Type': x.type || 'application/octet-stream', 'x-upsert': 'false' }, body: x }); }
    catch (e) { toast('تعذر رفع الملف.'); if (btn) btn.disabled = false; if (wiz) wiz(null); return; }
    const att = { path, name: x.name.slice(0, 120), size: x.size, mime: x.type || null };
    if (wiz) { wiz(att); if (btn) btn.disabled = false; return; }
    await chSend(id, who, null, att); if (btn) btn.disabled = false;
  };
  if (cam) { camOpen(run, () => { if (wiz) wiz(null); }); return; }
  f.onchange = () => run(f.files && f.files[0]); f.click();
}
document.addEventListener('click', async e => { const q = e.target.closest('[data-che]'); if (q) { if (await uiConfirm('إنهاء المحادثة', 'ستُحفظ المحادثة كاملةً ويمكن للعميل فتح محادثة جديدة بعدها. هل تريد إنهاءها؟', 'إنهاء المحادثة')) chSend(q.dataset.che, q.dataset.who, q, null, 'end'); return; } const a = e.target.closest('[data-cha]'); if (a) { chAttach(a.dataset.cha, a.dataset.who, a); return; } const o = e.target.closest('[data-chf]'); if (o) docView(o.dataset.chf, o.dataset.nm, 'order-chat'); });
document.addEventListener('click', e => { const b = e.target.closest('[data-chs]'); if (b) chSend(b.dataset.chs, b.dataset.who, b); });
document.addEventListener('keydown', e => { const t = e.target; if (t && t.matches && t.matches('textarea[data-chi]') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); chSend(t.dataset.chi, t.dataset.who, document.querySelector('[data-chs="' + t.dataset.chi + '"]')); } });
document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('textarea[data-chi]')) { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; } });
/* قفل المحادثة اليدوي: يصل لحظيًا للعميل (يمنع أو يسمح بالكتابة) وللموظف (يحدّث الزر) */
function chLockLive(d) {
  const r = d.record || {}; if (!r.customer_id) return; const on = d.type !== 'DELETE' && !!r.locked;
  if (rtWho() === 'c') { if (CP) { CP.mlock = on; CP.lock = on || CP.lock && false; } if (document.getElementById('chm-' + r.customer_id)) chState(r.customer_id, 'c'); if (on) toast('أوقفت الشركة الكتابة في المحادثة مؤقتًا.'); }
  else { SC.lk = SC.lk || {}; SC.lk[r.customer_id] = on; chLockBtn(r.customer_id); }
}
function chLockBtn(id) { const b = document.querySelector('[data-chl="' + id + '"]'); if (b) b.textContent = SC.lk && SC.lk[id] ? 'إلغاء قفل الكتابة' : 'قفل الكتابة'; }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-chl]'); if (!b) return; const id = b.dataset.chl, to = !(SC.lk && SC.lk[id]); b.disabled = true;
  try { await cloud.http('/rest/v1/rpc/staff_chat_lock', { method: 'POST', body: JSON.stringify({ p_customer: id, p_locked: to }) }); SC.lk = SC.lk || {}; SC.lk[id] = to; chLockBtn(id); toast(to ? 'قُفلت الكتابة على العميل في هذه المحادثة.' : 'أُلغي قفل الكتابة.'); }
  catch (_) { toast('تعذر تنفيذ ذلك. تأكد من تشغيل ملف order-chat.sql.'); }
  b.disabled = false;
});
/* وصول رسالة جديدة لحظيًا: تُحدَّث المحادثة إن كانت ظاهرة، وإلا يُنبَّه صاحبها وتُعلَّم الطلب برسالة جديدة */
function chLive(d) {
  const r = d.record || {}; if (d.type !== 'INSERT' || !r.customer_id) return; const who = rtWho() === 'c' ? 'c' : 's', mine = r.sender === 'bot' || (who === 'c') === (r.sender === 'customer');
  const cid = r.customer_id, box = document.getElementById('chm-' + cid); if (who === 's' && r.sender === 'customer') { const ty = document.getElementById('chty-' + cid); if (ty) ty.hidden = true; }
  if (who === 'c' && r.sender === 'staff' && CP) CP.lock = false;
  const vis = !!(box && box.offsetParent), focus = document.hasFocus();
  /* للموظف: النغمة والتنبيه عند فتح العميل محادثة جديدة (أول رسالة فيها) فقط، وما بعدها تنبيه صامت */
  const first = who === 's' && r.sender === 'bot' && /^أهلًا بك|^نأسف لما واجهته/.test(r.body || '');
  if (first) { const q = orS(); q.unread = q.unread || new Set(); q.unread.add(cid); const sl = document.querySelector('.sc-li[data-sc="' + cid + '"]'); if (sl && !sl.querySelector('.chu')) sl.insertAdjacentHTML('beforeend', '<span class="chu">جديدة</span>'); scBadge(); if (!(vis && focus)) { msgBeep(); const o = scCust(cid); toast('عميل ' + (o ? scName(o) + ' ' : '') + 'فتح محادثة جديدة', 'ok'); } }
  if (who === 'c' && CP && CP.tab === 'chat' && CP.cs && CP.cs !== 'chat' && document.getElementById('cp-cl')) { cpChatDraw(); if (!mine && r.kind !== 'end') { CP.unN = (CP.unN || 0) + 1; cpBadge(); msgBeep(); toast('رسالة جديدة من الشركة', 'ok'); } return; }
  if (vis) { if (!chAppend(cid, who, r)) chLoad(cid, who, true); if (!mine) { chRead(cid, who); if (!focus && r.kind !== 'end' && who === 'c') msgBeep(); } return; }
  if (mine) return;
  if (who === 'c') { if (CP) { CP.un = CP.un || new Set(); CP.un.add(cid); if (r.kind !== 'end') { CP.unN = (CP.unN || 0) + 1; cpBadge(); } } if (r.kind !== 'end') msgBeep(); toast('رسالة جديدة من الشركة', 'ok'); }
  else { const q = orS(); q.unread = q.unread || new Set(); q.unread.add(cid); { const sl = document.querySelector('.sc-li[data-sc="' + cid + '"]'); if (sl && !sl.querySelector('.chu')) sl.insertAdjacentHTML('beforeend', '<span class="chu">جديدة</span>'); scBadge(); } }
}
const OR_DK = { quote: 'عرض سعر', invoice: 'فاتورة' };
function orDocsHtml() {
  const L = orS().docs || []; if (!L.length) return '<p class="note">لا توجد مستندات مرفوعة لهذا الطلب.</p>';
  return L.map(d => `<div class="or-doc"><span class="or-dk k-${d.kind}">${OR_DK[d.kind] || d.kind}</span><span class="or-dn">${esc(d.name)}</span><span class="no">${fmtWhen(new Date(d.created_at).getTime())}</span><button class="btn sm" type="button" data-or="doc-open" data-p="${esc(d.path)}" data-nm="${esc(d.name)}">فتح</button><button class="btn sm" type="button" data-or="doc-open" data-p="${esc(d.path)}" data-n="${esc(d.name)}">تنزيل</button><button class="btn sm" type="button" data-or="doc-del" data-id="${d.id}">حذف</button></div>`).join('');
}
async function docSignUrl(path, dl, bucket) {
  const r = await cloud.http('/storage/v1/object/sign/' + (bucket || 'order-docs'), { method: 'POST', body: JSON.stringify({ expiresIn: 3600, paths: [path] }) });
  const x = (r || [])[0]; if (!x || !x.signedURL) throw new Error('sign'); return CLOUD.url + '/storage/v1' + x.signedURL + (dl ? (x.signedURL.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(dl) : '');
}
async function orDocOpen(path, dl, nm) {
  if (dl) { try { const a = document.createElement('a'); a.href = await docSignUrl(path, dl); a.download = dl; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { toast('تعذر تنزيل المستند.'); } return; }
  docView(path, nm || '');
}
/* عارض المستندات داخل البرنامج: يُجلب الملف ويُعرض من الذاكرة، فلا يظهر رابط ولا يخرج العميل من البرنامج */
async function docView(path, name, bucket) {
  const old = document.getElementById('doc-v'); if (old) old.remove();
  const host = (typeof cpOn === 'function' && cpOn() && document.getElementById('cp')) || document.body, o = document.createElement('div'); o.id = 'doc-v'; o.className = 'doc-v';
  o.innerHTML = `<div class="doc-h"><b>${esc(name || 'مستند')}</b><span class="doc-a"><button type="button" class="cp-btn sm ghost btn" id="doc-dl" disabled>تنزيل</button><button type="button" class="cp-btn sm ghost btn" id="doc-x">إغلاق</button></span></div><div class="doc-b" id="doc-b">${SKL(2)}</div>`;
  host.appendChild(o); let url = '';
  const close = () => { if (url) URL.revokeObjectURL(url); o.remove(); document.removeEventListener('keydown', esc1); }, esc1 = e => { if (e.key === 'Escape') close(); };
  o.querySelector('#doc-x').onclick = close; document.addEventListener('keydown', esc1);
  const ext = (name.split('.').pop() || path.split('.').pop() || '').toLowerCase(), isPdf = ext === 'pdf', isImg = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext), mt = isPdf ? 'application/pdf' : isImg ? 'image/' + (ext === 'jpg' ? 'jpeg' : ext) : 'application/octet-stream';
  try {
    const r = await fetch(await docSignUrl(path, null, bucket)); if (!r.ok) throw new Error('http'); url = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: mt }));
    const b = o.querySelector('#doc-b'), dl = o.querySelector('#doc-dl'); dl.disabled = false; dl.onclick = () => { const a = document.createElement('a'); a.href = url; a.download = name || 'document'; document.body.appendChild(a); a.click(); a.remove(); };
    b.innerHTML = isPdf ? `<iframe class="doc-f" src="${url}" title="${esc(name)}"></iframe>` : isImg ? `<img class="doc-i" src="${url}" alt="${esc(name)}">` : '<p class="cp-sub" style="padding:20px;text-align:center">لا يمكن عرض هذا النوع داخل البرنامج. استخدم زر التنزيل.</p>';
  } catch (e) { o.querySelector('#doc-b').innerHTML = '<p class="cp-er" style="padding:20px;text-align:center">تعذر فتح المستند. حاول مرة أخرى.</p>'; }
}
function orDocUp() {
  const s = orS(), r = s.cur; if (!r) return; const kind = (document.getElementById('or-dk') || {}).value || 'quote';
  let f = document.getElementById('or-df'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'or-df'; f.hidden = true; document.body.appendChild(f); } f.accept = 'application/pdf,image/*'; f.value = '';
  f.onchange = async () => {
    const x = f.files && f.files[0]; if (!x) return; if (x.size > 15728640) { toast('حجم الملف أكبر من 15 ميجابايت.'); return; }
    const box = document.getElementById('or-dl'); if (box) box.innerHTML = '<p class="note"><span class="cp-spin"></span> جارٍ الرفع…</p>';
    const safe = x.name.replace(/[^\w.\-]+/g, '_').slice(-60) || 'file', path = r.owner_id + '/' + r.id + '/' + Date.now() + '-' + safe;
    try {
      await cloud.http('/storage/v1/object/order-docs/' + path, { method: 'POST', headers: { 'Content-Type': x.type || 'application/octet-stream', 'x-upsert': 'false' }, body: x });
      try { const ins = await cloud.http('/rest/v1/order_docs', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ order_id: r.id, owner_id: r.owner_id, kind, name: x.name.slice(0, 120), path, size: x.size, mime: x.type || null }) }); s.docs = (ins || []).concat(s.docs || []); toast('رُفع المستند'); }
      catch (e2) { try { await cloud.http('/storage/v1/object/order-docs', { method: 'DELETE', body: JSON.stringify({ prefixes: [path] }) }); } catch (_) { } throw e2; }
    } catch (e) { toast('تعذر رفع المستند.'); }
    const b2 = document.getElementById('or-dl'); if (b2) b2.innerHTML = orDocsHtml();
  };
  f.click();
}
async function orDocDel(id) {
  const s = orS(), d = (s.docs || []).find(x => x.id === id); if (!d) return; if (!await uiConfirm('حذف المستند', 'حذف هذا المستند؟', 'حذف', true)) return;
  try { await cloud.http('/rest/v1/order_docs?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); try { await cloud.http('/storage/v1/object/order-docs', { method: 'DELETE', body: JSON.stringify({ prefixes: [d.path] }) }); } catch (_) { } s.docs = s.docs.filter(x => x.id !== id); const b = document.getElementById('or-dl'); if (b) b.innerHTML = orDocsHtml(); }
  catch (e) { toast('تعذر حذف المستند.'); }
}
/* شريط حالة الطلب للموظف: مثل شريط المرتجع، كل حالة زر يغيّرها */
function orBar(cur) {
  const K = ['new', 'processing', 'ready', 'shipping', 'done'], idx = K.indexOf(cur);
  const seg = (k, i, rej) => `<button type="button" class="rt-sg${rej ? ' rej' : ''}${(rej ? cur === 'canceled' : i <= idx) ? ' on' : ''}${cur === k ? ' cur st-' + k : ''}" data-ors="${k}" role="radio" aria-checked="${cur === k}"><i></i><span>${rej ? '✕' : stIc(k)}${OR_ST[k]}</span></button>`;
  return `<div class="rt-trk or-trk" role="radiogroup" aria-label="حالة الطلب">${K.map((k, i) => seg(k, i, false)).join('')}<span class="rt-sep"></span>${seg('canceled', 0, true)}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ors]'); if (!b) return; const d = document.getElementById('or-d'), v = d && d.querySelector('#or-st'); if (!v) return; v.value = b.dataset.ors; d.querySelector('#or-bar').innerHTML = orBar(v.value); });
function orAutoPrice() {
  const s = orS(), d = document.getElementById('or-d'); if (!d) return;
  const todo = s.items.filter(i => { const inp = d.querySelector('[data-orp="' + i.id + '"]'); return inp && inp.value.trim() === ''; });
  if (!todo.length) { toast('لا توجد أسعار فارغة لتسعيرها.'); return; }
  const pl = stkPlan(todo.map(i => ({ no: i.item_no, br: i.brand, qty: i.qty }))); let n = 0;
  todo.forEach((i, ix) => { const r = pl.map.get(ix); if (!r) return; const inp = d.querySelector('[data-orp="' + i.id + '"]'); i._auto = r.price; i._src = r.src; inp.value = r.price; inp.dispatchEvent(new Event('input', { bubbles: true })); n++; });
  const miss = todo.length - n, np = !(+PRC.n > 0) && !(+PRC.t > 0);
  toast(!n ? 'تعذر التسعير: لا توجد تكلفة لهذه الأصناف في المخزون.' : 'سُعّر ' + n + ' صنف. ' + stkSumTxt(pl.sum) + (miss ? '. تعذر ' + miss + ' لعدم وجود تكلفتها' : '') + (np ? '. لم تُحدَّد نسب الربح بعد' : '') + '. راجعها ثم احفظ.');
}
async function orSave() {
  const s = orS(), r = s.cur, d = document.getElementById('or-d'); if (!r || !d || s.busy) return;
  const er = d.querySelector('#or-er'), st = d.querySelector('#or-st').value; s.busy = true; er.hidden = true;
  { const bad = s.items.filter(i => { const inp = d.querySelector('[data-orp="' + i.id + '"]'); if (!inp || inp.value.trim() === '') return false; const sp = stkPrice(i.item_no, i.brand), c = i.cost_price != null ? +i.cost_price : sp ? sp.cost : null; return c != null && +inp.value <= c; });
    if (bad.length && !await uiConfirm('سعر لا يزيد على التكلفة', bad.length + ' صنف سعره يساوي التكلفة أو أقل منها (مثل ' + bad[0].item_no + '). متابعة الحفظ؟', 'حفظ رغم ذلك', true)) { s.busy = false; return; } }
  let crs = null; if (st === 'canceled' && r.status !== 'canceled') { crs = await rsnAsk('إلغاء الطلب #' + r.seq, 'يصل سبب الإلغاء إلى العميل. اختر السبب:', RSN.orderS); if (!crs) { s.busy = false; return; } }
  try {
    for (const i of s.items) {
      const inp = d.querySelector('[data-orp="' + i.id + '"]'); if (!inp) continue; const v = inp.value.trim() === '' ? null : Math.round(+inp.value * 100) / 100;
      if (v !== null && !(v >= 0)) throw new Error('سعر غير صحيح');
      const sp = stkPrice(i.item_no, i.brand), body = {}, ext = {};
      if ((i.unit_price == null ? null : +i.unit_price) !== v) { body.unit_price = v; if (v !== null) { ext.price_src = i._auto === v && i._src ? i._src : 'manual'; ext.market_price = sp && sp.market != null ? Math.round(sp.market * 100) / 100 : null; } }
      if (sp && i.cost_price == null && v !== null) body.cost_price = sp.cost; /* تُسجَّل التكلفة مع السعر ليحسب التطبيق الأرباح */
      if (Object.keys(body).length) {
        const put = async b => cloud.http('/rest/v1/order_items?id=eq.' + i.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(b) });
        if (Object.keys(ext).length && !s.noBasis) { try { await put({ ...body, ...ext }); } catch (e) { s.noBasis = true; await put(body); } } else await put(body);
        if ('unit_price' in body) i.unit_price = v; if ('cost_price' in body) i.cost_price = body.cost_price;
      }
    }
    if (st !== r.status) { await cloud.http('/rest/v1/orders?id=eq.' + r.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(crs ? { status: st, cancel_reason: crs, canceled_by: 'staff' } : { status: st }) }); r.status = st; if (crs) { r.cancel_reason = crs; r.canceled_by = 'staff'; } if (st === 'done') r.completed_at = new Date().toISOString(); else r.completed_at = null; }
    s.busy = false; d.close(); toast('حُفظ الطلب'); orList(); orDraw();
  } catch (e) { s.busy = false; er.textContent = 'تعذر الحفظ: ' + String((e && e.message) || e).slice(0, 120); er.hidden = false; }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-or]'); if (!t) return; const a = t.dataset.or;
  if (a === 'bf') { const d = t.closest('dialog') || document, v = t.dataset.v || ''; d.querySelectorAll('tr[data-bb]').forEach(tr => { tr.hidden = !!v && tr.dataset.bb !== v; }); d.querySelectorAll('.or-bf .btn').forEach(b => b.classList.toggle('primary', (b.dataset.v || '') === v)); }
  else if (a === 'docs-tg') { const w = t.closest('.or-docs'); w.classList.toggle('shut'); t.setAttribute('aria-expanded', !w.classList.contains('shut')); } else if (a === 'dk') { const h = document.getElementById('or-dk'); if (h) h.value = t.dataset.v; t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); } else if (a === 'beep') ordBeep(); else if (a === 'push-on') orPushToggle(true); else if (a === 'push-off') orPushToggle(false); else if (a === 'open') orOpen(t.dataset.id); else if (a === 'doc-up') orDocUp(); else if (a === 'doc-open') orDocOpen(t.dataset.p, t.dataset.n, t.dataset.nm); else if (a === 'doc-del') orDocDel(t.dataset.id); else if (a === 'autop') orAutoPrice(); else if (a === 'save') orSave(); else if (a === 'reload') orLoad(true);
});
document.addEventListener('change', e => { if (e.target.id === 'or-sf') { orS().st = e.target.value; orList(); } else if (e.target.id === 'or-so') { orS().sort = e.target.value; orList(); } });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'or-q') { clearTimeout(orS().qt); const v = t.value; orS().qt = setTimeout(() => { orS().q = v; orList(); }, 150); }
  else if (t.dataset && t.dataset.orp !== undefined) { const s = orS(), i = s.items.find(x => x.id === t.dataset.orp); if (!i) return; const v = t.value.trim() === '' ? null : +t.value, tot = document.querySelector('[data-ort="' + i.id + '"]'); if (tot) tot.innerHTML = v == null ? '<span class="mut">—</span>' : nf.format(v * i.qty); const sum = s.items.reduce((a, x) => { const inp = document.querySelector('[data-orp="' + x.id + '"]'); const pv = inp && inp.value.trim() !== '' ? +inp.value : 0; return a + pv * x.qty; }, 0), el = document.getElementById('or-tot'); if (el) el.innerHTML = '<b>' + nf.format(sum) + '</b>'; const ev = document.getElementById('or-vat'), eg = document.getElementById('or-grand'); if (ev) ev.textContent = nf.format(sum * VAT); if (eg) eg.innerHTML = '<b>' + nf.format(sum * (1 + VAT)) + '</b>'; }
});

/* ---------- الإحصاءات (بوابة الطلب الإلكتروني): المبيعات والأصناف والعملاء من الطلبات المسعّرة ---------- */
var RP = null;
const RP_PG = ['rep-sales', 'rep-items', 'rep-custs'], RP_TT = { 'rep-costs': 'التكاليف', 'rep-profit': 'الأرباح والتسعير', 'rep-sales': 'إحصاءات المبيعات', 'rep-items': 'إحصاءات الأصناف', 'rep-custs': 'إحصاءات العملاء' };
const RP_PER = [['today', 'اليوم'], ['7', 'آخر ٧ أيام'], ['30', 'آخر ٣٠ يومًا'], ['month', 'هذا الشهر'], ['pmonth', 'الشهر الماضي'], ['year', 'هذه السنة'], ['custom', 'فترة مخصصة']];
function rpS() { return RP || (RP = { rows: [], loaded: false, loading: false, err: '', key: '', per: 'month', from: '', to: '', st: 'live', q: '', sort: 'sales' }); }
const rpM = v => nf.format(Math.round(v * 100) / 100) + ' ر.س';
function rpRange(s) {
  const n = new Date(), d0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), D = 864e5; let a, b = new Date(d0.getTime() + D);
  if (s.per === 'today') a = d0; else if (s.per === '7') a = new Date(d0.getTime() - 6 * D); else if (s.per === '30') a = new Date(d0.getTime() - 29 * D);
  else if (s.per === 'month') a = new Date(n.getFullYear(), n.getMonth(), 1); else if (s.per === 'pmonth') { a = new Date(n.getFullYear(), n.getMonth() - 1, 1); b = new Date(n.getFullYear(), n.getMonth(), 1); }
  else if (s.per === 'year') a = new Date(n.getFullYear(), 0, 1);
  else { a = s.from ? new Date(s.from + 'T00:00:00') : d0; if (s.to) b = new Date(new Date(s.to + 'T00:00:00').getTime() + D); }
  return [a, b];
}
function viewReports() {
  const head = '<h2>' + RP_TT[page] + '</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض الإحصاءات.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div id="rp-body">'+SKL(5)+'</div>';
}
async function rpLoad(force, quiet) {
  const s = rpS(), [a, b] = rpRange(s), key = a.toISOString() + '|' + b.toISOString();
  if (s.loading) return; if (s.loaded && s.key === key && !force) { rpDraw(); return; }
  s.loading = true; s.err = ''; if (!quiet) { s.loaded = false; rpDraw(); }
  try {
    let all = [], off = 0;
    for (; ;) {
      const q1 = k => '/rest/v1/order_items?select=item_no,descr,brand,qty,unit_price,cost_price' + k + ',orders!inner(id,seq,status,created_at,customer_id,customers(name,company,city))&orders.created_at=gte.' + encodeURIComponent(a.toISOString()) + '&orders.created_at=lt.' + encodeURIComponent(b.toISOString()) + '&order=id.asc&limit=1000&offset=' + off;
      let part; if (s.noBasis) part = await cloud.http(q1('')) || []; else { try { part = await cloud.http(q1(',price_src,market_price')) || []; } catch (e) { s.noBasis = true; part = await cloud.http(q1('')) || []; } }
      all = all.concat(part); if (part.length < 1000 || all.length >= 20000) break; off += 1000;
    }
    s.rows = all; s.key = key; s.loaded = true;
    try { s.ret = await cloud.http('/rest/v1/return_items?select=accepted_qty,unit_price,returns!inner(status,created_at)&returns.status=in.(accepted,done)&returns.created_at=gte.' + encodeURIComponent(a.toISOString()) + '&returns.created_at=lt.' + encodeURIComponent(b.toISOString()) + '&limit=3000') || []; } catch (e) { s.ret = null; }
    try { const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); s.exp = await cloud.http('/rest/v1/expenses?select=id,spent_on,kind,amount,note&spent_on=gte.' + ymd(a) + '&spent_on=lt.' + ymd(b) + '&order=spent_on.desc,id.desc&limit=1000') || []; s.noExp = false; } catch (e) { s.exp = []; s.noExp = true; }
  } catch (e) { s.err = String((e && e.message) || e); }
  s.loading = false; rpDraw();
}
const rpLine = i => { const q = +i.qty || 0, u = i.unit_price == null ? null : +i.unit_price, c = i.cost_price == null ? null : +i.cost_price; return { q, sales: u == null ? 0 : q * u, cost: c == null ? 0 : q * c, profit: u != null && c != null ? q * (u - c) : 0, priced: u != null }; };
function rpRows() { const s = rpS(); return s.rows.filter(r => r.orders && (s.st === 'done' ? r.orders.status === 'done' : s.st === 'canceled' ? r.orders.status === 'canceled' : r.orders.status !== 'canceled')); }
function rpGroup(rows, keyf, init) {
  const m = new Map();
  rows.forEach(r => { const k = keyf(r), L = rpLine(r); let g = m.get(k); if (!g) { g = Object.assign({ k, sales: 0, cost: 0, profit: 0, qty: 0, unp: 0, ords: new Set(), last: 0 }, init ? init(r) : {}); m.set(k, g); } g.sales += L.sales; g.cost += L.cost; g.profit += L.profit; g.qty += L.q; if (!L.priced) g.unp++; g.ords.add(r.orders.id); const t = new Date(r.orders.created_at).getTime(); if (t > g.last) g.last = t; });
  return [...m.values()];
}
function rpDraw() {
  const b = document.getElementById('rp-body'); if (!b || !RP_PG.includes(page)) return; const s = rpS();
  const bar = `<div class="tool"><select id="rp-per" aria-label="الفترة">${RP_PER.map(([k, t]) => `<option value="${k}" ${s.per === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
    ${s.per === 'custom' ? `<label class="cu-f" style="margin:0"><span style="display:inline;margin-inline-end:6px">من</span><input id="rp-from" type="date" value="${esc(s.from)}"></label><label class="cu-f" style="margin:0"><span style="display:inline;margin-inline-end:6px">إلى</span><input id="rp-to" type="date" value="${esc(s.to)}"></label>` : ''}
    <select id="rp-st" aria-label="الطلبات المحتسبة"><option value="live" ${s.st === 'live' ? 'selected' : ''}>الكل</option><option value="done" ${s.st === 'done' ? 'selected' : ''}>المكتملة</option><option value="canceled" ${s.st === 'canceled' ? 'selected' : ''}>الملغاة</option></select>
    <button class="btn" data-rp="reload">تحديث</button></div>`;
  if (s.err) { b.innerHTML = bar + '<p class="note" style="color:var(--bad)">تعذر تحميل الإحصاءات: ' + esc(s.err.slice(0, 140)) + '</p>'; return; }
  if (!s.loaded) { b.innerHTML = bar + ''+SKL(5)+''; return; }
  const rows = rpRows(); let body = '';
  if (!rows.length) body = EMP('chart', s.st === 'canceled' ? 'لا توجد طلبات ملغاة في هذه الفترة.' : 'لا توجد طلبات في هذه الفترة.');
  else if (page === 'rep-sales') body = rpSales(rows); else if (page === 'rep-items') body = rpItems(rows); else if (page === 'rep-profit') body = rpProfit(rows); else if (page === 'rep-costs') body = rpCosts(); else body = rpCusts(rows);
  const unp = rows.filter(r => !rpLine(r).priced).length;
  b.innerHTML = bar + body + (unp ? `<p class="note">${unp} سطرًا بلا سعر لم يدخل في المبيعات. سعّرها من «الطلبات الواردة».</p>` : '');
  if (page !== 'rep-sales' && page !== 'rep-profit' && page !== 'rep-costs') { const q = document.getElementById('rp-q'); if (q && s.keepFocus) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); s.keepFocus = false; } }
}
function rpTiles(g, n) {
  const pct = g.sales ? Math.round(g.profit / g.sales * 1000) / 10 : 0;
  return `<div class="tiles"><div class="tile"><div class="l">عدد الطلبات</div><div class="v">${n}</div></div><div class="tile"><div class="l">إجمالي المبيعات</div><div class="v">${rpM(g.sales)}</div></div><div class="tile"><div class="l">الربح</div><div class="v">${g.cost ? rpM(g.profit) : '—'}</div>${g.cost ? `<div class="no">${pct}% من المبيعات</div>` : ''}</div><div class="tile"><div class="l">متوسط الطلب</div><div class="v">${n ? rpM(g.sales / n) : '—'}</div></div></div>`;
}
function rpChart(rows, rng) {
  const [a, b] = rng || rpRange(rpS()), days = Math.max(1, Math.round((b - a) / 864e5)), byM = days > 62, p = n => String(n).padStart(2, '0');
  const key = t => { const d = new Date(t); return byM ? d.getFullYear() + '-' + p(d.getMonth() + 1) : d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const m = new Map(); rows.forEach(r => { const k = key(r.orders.created_at); m.set(k, (m.get(k) || 0) + rpLine(r).sales); });
  const keys = []; if (byM) { for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d < b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) keys.push(key(d)); } else { for (let d = new Date(a); d < b; d = new Date(d.getTime() + 864e5)) keys.push(key(d)); }
  const vals = keys.map(k => m.get(k) || 0), mx = Math.max(...vals, 1), W = 640, H = 190, L = 8, B = 26, T = 14, n = keys.length, bw = Math.max(3, Math.min(34, (W - L * 2) / n * .62)), step = (W - L * 2) / n;
  const bars = vals.map((v, i) => { const h = v / mx * (H - B - T), x = L + step * i + (step - bw) / 2, y = H - B - h; return `<g><title>${keys[i]}: ${rpM(v)}</title><rect x="${W - x - bw}" y="${y}" width="${bw}" height="${Math.max(h, v ? 2 : 0)}" rx="3" fill="var(--accent-fill,#d6382f)" opacity="${v ? 1 : .0}"/></g>`; }).join('');
  const lab = keys.map((k, i) => (i % Math.ceil(n / 8) === 0) ? `<text x="${W - (L + step * i + step / 2)}" y="${H - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)">${byM ? k : k.slice(5)}</text>` : '').join('');
  return `<div class="rp-ch"><div class="no" style="margin-bottom:4px">المبيعات ${byM ? 'بالشهر' : 'باليوم'} (أعلى قيمة ${rpM(mx)})</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="مخطط المبيعات"><line x1="${L}" x2="${W - L}" y1="${H - B}" y2="${H - B}" stroke="var(--line)"/>${bars}${lab}</svg></div>`;
}
function rpSales(rows) {
  const ords = rpGroup(rows, r => r.orders.id, r => ({ o: r.orders })).sort((x, y) => new Date(y.o.created_at) - new Date(x.o.created_at)), tot = rpGroup(rows, () => 1)[0];
  const sx = rpS(), rv = sx.ret ? sx.ret.reduce((a, x) => a + (+x.accepted_qty || 0) * (+x.unit_price || 0), 0) : 0;
  return rpTiles(tot, ords.length) + (sx.ret && sx.st !== 'canceled' ? `<div class="tiles"><div class="tile"><div class="l">المرتجعات المقبولة</div><div class="v">${rpM(rv)}</div></div><div class="tile"><div class="l">صافي المبيعات</div><div class="v">${rpM(tot.sales - rv)}</div><div class="no">الربح أعلاه قبل خصم المرتجعات</div></div></div>` : '') + rpChart(rows) + `<div class="tw"><table class="or-t"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>الحالة</th><th>الإجمالي</th><th>الربح</th></tr></thead><tbody>${ords.map(g => { const c = g.o.customers || {}; return `<tr><td><b>#${g.o.seq}</b></td><td>${esc(c.company || c.name || '—')}</td><td>${fmtWhen(new Date(g.o.created_at).getTime())}</td><td><span class="or-st ${g.o.status}">${stIc(g.o.status)}${OR_ST[g.o.status] || ''}</span></td><td>${g.unp ? `<span class="mut">${rpM(g.sales)} *</span>` : rpM(g.sales)}</td><td>${g.cost ? rpM(g.profit) : '<span class="mut">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
const PF_SRC = { market: 'سعر السوق', balanced: 'موازنة للهدف', floor: 'الحد الأدنى للربح', manual: 'يدوي', none: 'غير مسجَّل' };
function pfWhy(r) {
  const mk = r.market_price != null ? +r.market_price : null, tg = r.brand === 't' ? PRC.t : PRC.n, src = r.price_src || 'none';
  if (src === 'market') return 'سُعّر بأقل سعر لدى الموردين وقتها (' + nf.format(mk) + ') ' + (r.cost_price != null ? 'وبحد أدنى التكلفة.' : '');
  if (src === 'floor') return 'سعر السوق' + (mk != null ? ' (' + nf.format(mk) + ')' : '') + ' أقل من الحد الأدنى للربح، فسُعّر بالحد الأدنى حتى لا يقترب من التكلفة.';
  if (src === 'balanced') return 'لا يوجد سعر سوق له، فوُزّع ربح الماركة ليبلغ هدفها (' + tg + '%).';
  if (src === 'manual') return 'سعر كتبته يدويًا' + (mk != null ? '، وسعر السوق وقتها ' + nf.format(mk) : '') + '.';
  return 'سُعّر قبل تسجيل أساس التسعير.';
}
function rpProfit(rows) {
  const s = rpS(), q = normAr(s.q || ''), pb = s.pb || '', ps = s.ps || '';
  const Ls = rows.map(r => ({ r, L: rpLine(r), src: r.price_src || 'none' })).filter(x => x.L.priced);
  const sum = l => l.reduce((a, x) => ({ sales: a.sales + x.L.sales, cost: a.cost + x.L.cost, profit: a.profit + x.L.profit, n: a.n + 1 }), { sales: 0, cost: 0, profit: 0, n: 0 });
  const brandTile = (b, t) => { const g = sum(Ls.filter(x => x.r.brand === b && x.L.cost > 0)), tg = +PRC[b] || 0, got = g.cost ? Math.round(g.profit / g.cost * 1000) / 10 : null; return `<div class="tile"><div class="l">${t}: ربح الماركة</div><div class="v">${got == null ? '—' : got + '%'}</div><div class="no">الهدف ${tg}%${got != null && tg ? ' · ' + (got >= tg ? 'تحقق' : 'ناقص ' + Math.round((tg - got) * 10) / 10 + '%') : ''}</div><div class="no">الربح ${g.cost ? rpM(g.profit) : '—'} على تكلفة ${rpM(g.cost)}</div></div>`; };
  const bt = Object.keys(PF_SRC).map(k => { const l = Ls.filter(x => x.src === k && x.L.cost > 0); if (!l.length) return ''; const g = sum(l); return `<div class="tile"><div class="l">${PF_SRC[k]}</div><div class="v">${l.length}</div><div class="no">ربحها ${rpM(g.profit)}</div></div>`; }).join('');
  let l = Ls.filter(x => (!pb || x.r.brand === pb) && (!ps || x.src === ps) && (!q || qHas(x.r.item_no + ' ' + x.r.descr, q)));
  l.sort((x, y) => s.sort === 'low' ? x.L.profit - y.L.profit : s.sort === 'new' ? new Date(y.r.orders.created_at) - new Date(x.r.orders.created_at) : y.L.profit - x.L.profit);
  const chip = (k, v, t, cur) => `<button type="button" data-rp="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}">${t}</button>`;
  const noCost = Ls.filter(x => !(x.L.cost > 0)).length;
  const gp = sum(Ls.filter(x => x.L.cost > 0)).profit, ex = (s.exp || []).reduce((a, e) => a + (+e.amount || 0), 0), net = gp - ex;
  const costTiles = s.noExp ? '<p class="note">لحساب صافي الربح بعد التكاليف شغّل ملف expenses.sql في Supabase ثم سجّل التكاليف من قسم «التكاليف».</p>' : `<div class="tiles"><div class="tile"><div class="l">إجمالي الربح</div><div class="v">${rpM(gp)}</div></div><div class="tile"><div class="l">التكاليف</div><div class="v">${rpM(ex)}</div><div class="no">${gp > 0 ? 'تعادل ' + Math.round(ex / gp * 1000) / 10 + '% من الربح' : ''}</div></div><div class="tile"><div class="l">صافي الربح</div><div class="v ${net < 0 ? 'stk0' : ''}">${rpM(net)}</div><div class="no">بعد خصم التكاليف</div></div></div>`;
  return costTiles + (s.noBasis ? '<p class="note">لتسجيل أساس التسعير لكل صنف شغّل ملف pricing-basis.sql في Supabase، وبعدها تظهر الأسباب للطلبات الجديدة.</p>' : '') +
    `<div class="tiles">${brandTile('n', 'نيسان')}${brandTile('t', 'تويوتا')}</div>` + (bt ? `<div class="no" style="margin:10px 2px 4px">أساس التسعير (عدد الأصناف)</div><div class="tiles">${bt}</div>` : '') +
    `<div class="tool"><div class="grow"><input id="rp-q" type="search" placeholder="ابحث برقم الصنف أو وصفه" value="${esc(s.q || '')}"></div></div>
    <div class="cp-vw stk-bf" role="group" aria-label="الماركة">${chip('pb', '', 'كل الماركات', pb)}${chip('pb', 'n', 'نيسان', pb)}${chip('pb', 't', 'تويوتا', pb)}</div>
    <div class="cp-vw stk-bf" role="group" aria-label="أساس التسعير">${chip('ps', '', 'كل الأسس', ps)}${Object.keys(PF_SRC).map(k => chip('ps', k, PF_SRC[k], ps)).join('')}</div>
    <div class="cp-vw stk-bf" role="group" aria-label="الترتيب">${chip('pso', 'high', 'الأعلى ربحًا', ['low', 'new'].includes(s.sort) ? '' : 'high')}${chip('pso', 'low', 'الأقل ربحًا', s.sort)}${chip('pso', 'new', 'الأحدث', s.sort)}</div>
    <p class="mut" style="margin:8px 2px">${l.length} صنف${noCost ? ' · ' + noCost + ' بلا تكلفة مسجَّلة (لا تدخل في الأرباح)' : ''}. الربح = سعر البيع − التكلفة، والنسبة = الربح ÷ التكلفة.</p>` +
    (l.length ? `<div class="tw"><table class="cu-t"><thead><tr><th>الصنف</th><th>الكمية</th><th>التكلفة</th><th>سعر البيع</th><th>الربح</th><th>أساس التسعير</th></tr></thead><tbody>${l.slice(0, 300).map(x => { const r = x.r, L = x.L, c = +r.cost_price, u = +r.unit_price, pc = c > 0 ? Math.round((u - c) / c * 1000) / 10 : null; return `<tr><td data-l="الصنف"><div>${esc(r.descr)}</div><div class="no" dir="ltr">${esc(r.item_no)}</div><div class="no">طلب #${r.orders.seq} · ${r.brand === 't' ? 'تويوتا' : 'نيسان'}</div></td><td data-l="الكمية">${L.q}</td><td data-l="التكلفة">${r.cost_price == null ? '—' : nf.format(c)}</td><td data-l="سعر البيع">${nf.format(u)}</td><td data-l="الربح">${L.cost > 0 ? `<b class="${L.profit < 0 ? 'stk0' : ''}">${rpM(L.profit)}</b><div class="no">${pc}%</div>` : '—'}</td><td data-l="أساس التسعير"><b>${PF_SRC[x.src]}</b><div class="no">${esc(pfWhy(r))}</div></td></tr>`; }).join('')}</tbody></table></div>${l.length > 300 ? '<p class="mut">يظهر أول 300 صنف. ضيّق التصفية لرؤية الباقي.</p>' : ''}` : EMP('chart', 'لا توجد أصناف مسعّرة مطابقة.'));
}
document.addEventListener('click', e => { const t = e.target.closest('[data-rp]'); if (!t || page !== 'rep-profit') return; const s = rpS(), a = t.dataset.rp; if (a === 'pb') s.pb = t.dataset.v; else if (a === 'ps') s.ps = t.dataset.v; else if (a === 'pso') s.sort = t.dataset.v; else return; rpDraw(); });
const EX_KINDS = ['رواتب', 'إيجار', 'شحن', 'تشغيل', 'أخرى'];
function rpCosts() {
  const s = rpS(); if (s.noExp) return '<p class="note">شغّل ملف expenses.sql في Supabase لتفعيل قسم التكاليف.</p>';
  const L = s.exp || [], tot = L.reduce((a, e) => a + (+e.amount || 0), 0), by = {}; L.forEach(e => by[e.kind] = (by[e.kind] || 0) + (+e.amount || 0));
  s.xk = s.xk || EX_KINDS[0];
  const today = new Date(), td = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  return `<p class="mut" style="margin:0 0 10px">التكاليف التشغيلية تُخصم من إجمالي الربح لحساب صافي الربح في «الأرباح والتسعير».</p>
  <div class="stk-pr"><b>إضافة تكلفة</b><div class="cp-vw stk-bf" role="radiogroup" aria-label="نوع التكلفة" style="flex:1 0 100%;margin:0">${EX_KINDS.map(k => `<button type="button" data-rx="k" data-v="${k}" class="${s.xk === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    <label><span>المبلغ</span><input id="ex-a" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0"></label><label><span>التاريخ</span><input id="ex-d" type="date" value="${td}"></label><label style="flex:1 1 180px"><span>ملاحظة (اختياري)</span><input id="ex-n" type="text" maxlength="120" style="width:100%"></label><button class="btn primary" data-rx="add">إضافة</button></div>
  <div class="tiles"><div class="tile"><div class="l">إجمالي التكاليف في الفترة</div><div class="v">${rpM(tot)}</div></div>${Object.keys(by).map(k => `<div class="tile"><div class="l">${esc(k)}</div><div class="v">${rpM(by[k])}</div></div>`).join('')}</div>` +
    (L.length ? `<div class="tw"><table class="cu-t"><thead><tr><th>التاريخ</th><th>النوع</th><th>المبلغ</th><th>ملاحظة</th><th></th></tr></thead><tbody>${L.map(e => `<tr><td data-l="التاريخ">${esc(e.spent_on)}</td><td data-l="النوع">${esc(e.kind)}</td><td data-l="المبلغ"><b>${rpM(+e.amount)}</b></td><td data-l="ملاحظة">${esc(e.note || '—')}</td><td><button type="button" class="btn sm" data-rx="del" data-id="${e.id}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : EMP('chart', 'لا توجد تكاليف مسجّلة في هذه الفترة.'));
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-rx]'); if (!t || page !== 'rep-costs') return; const s = rpS(), a = t.dataset.rx;
  if (a === 'k') { s.xk = t.dataset.v; document.querySelectorAll('[data-rx="k"]').forEach(x => x.classList.toggle('on', x === t)); return; }
  if (a === 'add') {
    const amt = +document.getElementById('ex-a').value, d = document.getElementById('ex-d').value, n = document.getElementById('ex-n').value.trim();
    if (!(amt > 0) || !d) { toast('اكتب المبلغ والتاريخ.'); return; }
    try { await cloud.http('/rest/v1/expenses', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ kind: s.xk, amount: amt, spent_on: d, note: n || null }]) }); toast('أُضيفت التكلفة.'); rpLoad(true, true); }
    catch (er) { toast('تعذرت الإضافة. تأكد من تنفيذ expenses.sql.'); }
  } else if (a === 'del') {
    if (!await uiConfirm('حذف تكلفة', 'سيُحذف هذا السجل ويتغير صافي الربح. متابعة؟', 'حذف', true)) return;
    try { await cloud.http('/rest/v1/expenses?id=eq.' + encodeURIComponent(t.dataset.id), { method: 'DELETE' }); rpLoad(true, true); } catch (er) { toast('تعذر الحذف.'); }
  }
});
function rpSortSel(s, opts) { return soBtn('rp-sort', opts, s.sort); }
function rpItems(rows) {
  const s = rpS(), q = normAr(s.q);
  let g = rpGroup(rows, r => r.brand + '|' + r.item_no, r => ({ no: r.item_no, d: r.descr, br: r.brand })).filter(x => !q || qHas(x.no + ' ' + x.d, q));
  g.sort((x, y) => s.sort === 'qty' ? y.qty - x.qty : s.sort === 'profit' ? y.profit - x.profit : y.sales - x.sales); const mx = Math.max(...g.map(x => x.sales), 1);
  return `<div class="tool"><div class="grow"><input id="rp-q" type="search" placeholder="ابحث برقم الصنف أو وصفه" value="${esc(s.q)}"></div>${rpSortSel(s, [['sales', 'الأعلى مبيعًا'], ['qty', 'الأكثر كمية'], ['profit', 'الأعلى ربحًا']])}</div>` +
    (g.length ? `<div class="tw"><table class="or-t"><thead><tr><th>الصنف</th><th>الماركة</th><th>الكمية</th><th>المبيعات</th><th>الربح</th><th>الطلبات</th></tr></thead><tbody>${g.map(x => `<tr><td><div>${esc(x.d)}</div><div class="no" dir="ltr">${esc(x.no)}</div><div class="rp-bar"><i style="width:${Math.round(x.sales / mx * 100)}%"></i></div></td><td>${x.br === 't' ? 'تويوتا' : 'نيسان'}</td><td>${x.qty}</td><td>${rpM(x.sales)}</td><td>${x.cost ? rpM(x.profit) : '<span class="mut">—</span>'}</td><td>${x.ords.size}</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">لا أصناف مطابقة.</p>');
}
function rpCusts(rows) {
  const s = rpS(), q = normAr(s.q);
  let g = rpGroup(rows, r => r.orders.customer_id, r => ({ c: r.orders.customers || {} })).filter(x => !q || qHas([x.c.name, x.c.company, x.c.city].join(' '), q));
  g.sort((x, y) => s.sort === 'orders' ? y.ords.size - x.ords.size : s.sort === 'last' ? y.last - x.last : s.sort === 'profit' ? y.profit - x.profit : y.sales - x.sales); const mx = Math.max(...g.map(x => x.sales), 1);
  return `<div class="tool"><div class="grow"><input id="rp-q" type="search" placeholder="ابحث باسم العميل" value="${esc(s.q)}"></div>${rpSortSel(s, [['sales', 'الأعلى مبيعًا'], ['orders', 'الأكثر طلبات'], ['profit', 'الأعلى ربحًا'], ['last', 'الأحدث طلبًا']])}</div>` +
    (g.length ? `<div class="tw"><table class="or-t"><thead><tr><th>العميل</th><th>الطلبات</th><th>المبيعات</th><th>الربح</th><th>متوسط الطلب</th><th>آخر طلب</th></tr></thead><tbody>${g.map(x => `<tr><td><div class="cu-n">${esc(x.c.company || x.c.name || '—')}</div>${x.c.city ? `<div class="no">${esc(x.c.city)}</div>` : ''}<div class="rp-bar"><i style="width:${Math.round(x.sales / mx * 100)}%"></i></div></td><td>${x.ords.size}</td><td>${rpM(x.sales)}</td><td>${x.cost ? rpM(x.profit) : '<span class="mut">—</span>'}</td><td>${rpM(x.sales / x.ords.size)}</td><td>${fmtWhen(x.last)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">لا عملاء مطابقون.</p>');
}
document.addEventListener('click', e => { const t = e.target.closest('[data-rp]'); if (t && t.dataset.rp === 'reload') rpLoad(true); });
document.addEventListener('change', e => {
  const i = e.target.id, s = rpS();
  if (i === 'rp-per') { s.per = e.target.value; if (s.per !== 'custom') rpLoad(); else rpDraw(); } else if (i === 'rp-from' || i === 'rp-to') { s[i === 'rp-from' ? 'from' : 'to'] = e.target.value; rpLoad(); }
  else if (i === 'rp-st') { s.st = e.target.value; rpDraw(); } else if (i === 'rp-sort') { s.sort = e.target.value; rpDraw(); }
});
document.addEventListener('input', e => { if (e.target.id === 'rp-q') { const s = rpS(); clearTimeout(s.qt); const v = e.target.value; s.qt = setTimeout(() => { s.q = v; s.keepFocus = true; rpDraw(); }, 180); } });
/* ---------- لوحة المتابعة: نظرة سريعة على الطلبات والمبيعات خلال آخر ٣٠ يومًا ---------- */
var DB = null;
function dbS() { return DB || (DB = { ords: [], rows: [], loaded: false, loading: false, err: '' }); }
function viewDash() {
  const head = '<h2>لوحة المتابعة</h2>';
  if (!cloud.on || !cloud.sess) return head + '<p class="note">سجّل الدخول بحساب المدير لعرض لوحة المتابعة.</p>';
  if (ME.role !== 'admin') return head + '<p class="note">هذا القسم للمديرين فقط.</p>';
  return head + '<div id="db-body">' + SKL(5) + '</div>';
}
async function dbLoad(force, quiet) {
  const s = dbS(); if (s.loading) return; if (s.loaded && !force) { dbDraw(); return; }
  s.loading = true; s.err = ''; if (!quiet) { s.loaded = false; dbDraw(); }
  const n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 29);
  try {
    s.ords = await cloud.http('/rest/v1/orders?select=id,seq,status,created_at,customers(name,company)&order=created_at.desc&limit=1000') || [];
    let all = [], off = 0;
    for (; ;) {
      const part = await cloud.http('/rest/v1/order_items?select=item_no,descr,brand,qty,unit_price,cost_price,orders!inner(id,seq,status,created_at,customer_id,customers(name,company,city))&orders.created_at=gte.' + encodeURIComponent(a.toISOString()) + '&order=id.asc&limit=1000&offset=' + off) || [];
      all = all.concat(part); if (part.length < 1000 || all.length >= 20000) break; off += 1000;
    }
    s.rows = all; s.from = a; s.loaded = true;
    try { s.ret = await cloud.http('/rest/v1/return_items?select=accepted_qty,unit_price,returns!inner(status,created_at)&returns.status=in.(accepted,done)&returns.created_at=gte.' + encodeURIComponent(a.toISOString()) + '&limit=3000') || []; s.rpend = (await cloud.http('/rest/v1/returns?select=id&status=in.(new,review)&limit=1000') || []).length; } catch (e) { s.ret = null; s.rpend = null; }
  } catch (e) { s.err = String((e && e.message) || e); }
  s.loading = false; dbDraw();
}
function dbDraw() {
  const b = document.getElementById('db-body'); if (!b || page !== 'dash') return; const s = dbS();
  const bar = '<div class="tool"><button class="btn" data-db="reload">تحديث</button></div>';
  if (s.err) { b.innerHTML = bar + '<p class="note" style="color:var(--bad)">تعذر تحميل اللوحة: ' + esc(s.err.slice(0, 140)) + '</p>'; return; }
  if (!s.loaded) { b.innerHTML = bar + SKL(5); return; }
  const n = new Date(), d0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), cnt = t => s.ords.filter(o => o.status === t).length;
  const today = s.ords.filter(o => new Date(o.created_at) >= d0 && o.status !== 'canceled').length;
  const rows = s.rows.filter(r => r.orders && r.orders.status !== 'canceled'), tot = rpGroup(rows, () => 1)[0] || { sales: 0, profit: 0, cost: 0 };
  const nOrd = new Set(rows.map(r => r.orders.id)).size, unp = new Set(rows.filter(r => !rpLine(r).priced).map(r => r.orders.id)).size;
  const tile = (l, v, x, c) => `<div class="tile"><div class="l">${l}</div><div class="v${c ? ' ' + c : ''}">${v}</div>${x ? `<div class="no">${x}</div>` : ''}</div>`;
  const tiles = `<div class="tiles">${tile('طلبات جديدة', cnt('new'), 'بانتظار المراجعة والتسعير')}${tile('قيد التجهيز', cnt('processing'))}${tile('جاهزة للتسليم', cnt('ready'))}${tile('طلبات اليوم', today)}</div>
    <div class="tiles">${tile('طلبات ٣٠ يومًا', nOrd)}${tile('مبيعات ٣٠ يومًا', rpM(tot.sales), unp ? unp + ' طلبًا غير مسعّر' : '')}${tile('الربح', tot.cost ? rpM(tot.profit) : '—', '', tot.cost ? (tot.profit < 0 ? 'neg' : 'pos') : '')}${tile('متوسط الطلب', nOrd ? rpM(tot.sales / nOrd) : '—')}</div>`;
  const rv = s.ret ? s.ret.reduce((a, x) => a + (+x.accepted_qty || 0) * (+x.unit_price || 0), 0) : 0;
  const tiles2 = s.ret ? `<div class="tiles">${tile('مرتجعات بانتظار المراجعة', s.rpend || 0)}${tile('قيمة المرتجعات ٣٠ يومًا', rpM(rv))}${tile('صافي المبيعات ٣٠ يومًا', rpM(tot.sales - rv), 'بعد خصم المرتجعات المقبولة')}</div>` : '';
  const items = rpGroup(rows, r => r.brand + '|' + r.item_no, r => ({ no: r.item_no, d: r.descr })).sort((x, y) => y.qty - x.qty).slice(0, 5);
  const cus = rpGroup(rows, r => r.orders.customer_id, r => ({ c: r.orders.customers || {} })).sort((x, y) => y.ords.size - x.ords.size || y.sales - x.sales).slice(0, 5);
  const recent = s.ords.slice(0, 8);
  const lst = (t, h) => `<div class="rp-ch"><div class="no" style="margin-bottom:6px"><b>${t}</b></div>${h || '<p class="note" style="margin:0">لا توجد بيانات.</p>'}</div>`;
  const li = (a, c) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--line)"><span>${a}</span><span class="no" style="white-space:nowrap">${c}</span></div>`;
  b.innerHTML = bar + tiles + tiles2 + (rows.length ? rpChart(rows, [s.from, new Date(d0.getTime() + 864e5)]) : '') +
    lst('أكثر الأصناف طلبًا', items.map(x => li('<div>' + esc(x.d || '') + '</div><div class="no" dir="ltr">' + esc(x.no) + '</div>', 'الكمية ' + nf.format(x.qty))).join('')) +
    lst('أكثر العملاء طلبًا', cus.map(x => li(esc(x.c.company || x.c.name || '—'), nf.format(x.ords.size) + ' طلب')).join('')) +
    lst('آخر الطلبات', recent.map(o => `<a href="#orders" data-page="orders" style="color:inherit;text-decoration:none;display:block">${li('<b>#' + o.seq + '</b> ' + esc((o.customers && (o.customers.company || o.customers.name)) || '—'), OR_ST[o.status] || o.status)}</a>`).join(''));
}
document.addEventListener('click', e => { const t = e.target.closest('[data-db]'); if (t && t.dataset.db === 'reload') dbLoad(true); });
const soBtn = (id, opts, cur) => `<label class="btn cu-sob" title="الترتيب"><span class="srt-t">${(opts.find(o => o[0] === cur) || opts[0])[1]}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg><select id="${id}" aria-label="الترتيب">${opts.map(([k, t]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const cuSoCss = document.createElement('style'); cuSoCss.textContent = '.cu-sob{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:42px;padding:0 10px;white-space:nowrap;cursor:pointer}.cu-sob select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}'; document.head.appendChild(cuSoCss);
document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('.cu-sob select'); if (s) s.parentNode.querySelector('.srt-t').textContent = s.options[s.selectedIndex].text; }, true);
/* ---------- قوائم الاختيار بشكل البرنامج بدل قائمة النظام: تُفتح عند الضغط على أي مربع اختيار وتُحدّث قيمته وتُطلق حدث التغيير المعتاد ---------- */
{
  const st = document.createElement('style');
  st.textContent = '.sx-pop{position:fixed;z-index:2147483000;background:#1c1c20;color:#eee;border:1px solid var(--line,#333);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.45);padding:5px;overflow-y:auto;overscroll-behavior:contain;animation:sxin .12s ease backwards}.sx-pop button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:start;background:none;border:0;border-radius:8px;padding:9px 12px;font:inherit;font-size:14px;color:inherit;cursor:pointer;min-height:38px}.sx-pop button:focus-visible{background:var(--panel,#26262b);outline:0}@media (hover:hover){.sx-pop button:hover{background:var(--panel,#26262b)}}.sx-pop button.on{color:var(--accent,#e5483f);font-weight:700}.sx-pop button.on::after{content:"✓";font-size:13px}.sx-pop button:disabled{opacity:.4;cursor:default}@keyframes sxin{from{opacity:0;transform:translateY(-4px)}}html[data-theme="light"] .sx-pop{background:#fff;color:#15181c;border-color:#d9dce0}html[data-theme="light"] .sx-pop button:focus-visible{background:#f1f3f5}@media (hover:hover){html[data-theme="light"] .sx-pop button:hover{background:#f1f3f5}}';
  document.head.appendChild(st);
  /* الآيفون يفتح قائمته بمجرد نقل التركيز إلى مربع الاختيار، فتظهر بعد قائمتنا. على شاشات اللمس لا يُنقل التركيز إليه */
  if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const f0 = HTMLSelectElement.prototype.focus; HTMLSelectElement.prototype.focus = function (o) { if (!ok(this)) f0.call(this, o); };
    document.addEventListener('focusin', e => { if (ok(e.target)) e.target.blur(); }, true); }
  let pop = null, cur = null;
  const close = () => { if (pop) pop.remove(); pop = null; cur = null; };
  const ok = el => el && el.tagName === 'SELECT' && !el.multiple && !(el.size > 1) && !el.disabled && !el.hasAttribute('data-native');
  /* تحديد موضع القائمة تحت مربع الاختيار (أو فوقه إن ضاق المكان)، ويُعاد عند تمرير الصفحة بدل إغلاقها */
  function pos(first) {
    if (!pop || !cur) return; const sel = cur;
    const r = sel.getBoundingClientRect(), w = Math.min(Math.max(r.width, 170), innerWidth - 16), below = innerHeight - r.bottom - 10, above = r.top - 10;
    const h = Math.min(pop.scrollHeight + 2, 320), up = below < Math.min(h, 200) && above > below, mh = Math.max(120, Math.min(320, up ? above : below));
    pop.style.width = w + 'px'; pop.style.maxHeight = mh + 'px';
    let l = r.right - w; l = Math.max(8, Math.min(l, innerWidth - w - 8)); pop.style.left = l + 'px';
    const ph = Math.min(pop.scrollHeight + 2, mh);
    pop.style.top = (up ? Math.max(8, r.top - ph - 4) : r.bottom + 4) + 'px';
  }
  function openSel(sel) {
    close(); cur = sel;
    const host = sel.closest('dialog') || sel.closest('#cp') || document.body;
    pop = document.createElement('div'); pop.className = 'sx-pop'; pop.setAttribute('role', 'listbox'); pop.dir = 'rtl';
    pop.innerHTML = [...sel.options].map((o, i) => o.hidden ? '' : `<button type="button" role="option" data-i="${i}" class="${i === sel.selectedIndex ? 'on' : ''}" ${o.disabled ? 'disabled' : ''}>${esc(o.textContent)}</button>`).join('');
    host.appendChild(pop);
    pos(true);
    pop.addEventListener('touchmove', e => { if (pop && pop.scrollHeight <= pop.clientHeight + 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    const on = pop.querySelector('.on'); if (on) pop.scrollTop = Math.max(0, on.offsetTop - 60);
    const f0 = on || pop.querySelector('button:not(:disabled)'); if (f0) f0.focus({ preventScroll: true });
  }
  window.__sxToggle = s => { if (pop && cur === s) close(); else openSel(s); };
  const pick = i => { const s = cur; if (!s) return; close(); const o = s.options[i]; if (!o || o.disabled) return; const ch = s.selectedIndex !== +i; s.selectedIndex = +i; if (ch) { s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } try { s.focus({ preventScroll: true }); } catch (_) { } };
  document.addEventListener('mousedown', e => { if (ok(e.target)) { e.preventDefault(); } else if (pop && !pop.contains(e.target)) { const q = cur && cur.getBoundingClientRect(); if (!(q && e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom)) close(); } }, true);
  document.addEventListener('click', e => {
    const t = e.target; if (ok(t)) { e.preventDefault(); e.stopPropagation(); if (pop && cur === t) close(); else openSel(t); return; }
    const b = pop && t.closest && t.closest('.sx-pop button'); if (b) { e.preventDefault(); pick(b.dataset.i); return; }
    /* لمس عنوان المربع يفتح قائمتنا أيضًا */
    const lb = t.closest && !t.closest('button,a,input') && t.closest('label'); if (lb && ok(lb.control)) { e.preventDefault(); e.stopImmediatePropagation(); window.__sxToggle(lb.control); }
  }, true);
  let sx0 = null;
  document.addEventListener('touchstart', e => { if (ok(e.target) && e.cancelable) { e.preventDefault(); const q = e.touches[0]; sx0 = q ? [q.clientX, q.clientY] : null; } }, { capture: true, passive: false });
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && ok(e.target) && e.cancelable) e.preventDefault(); }, true);
  document.addEventListener('touchend', e => { if (ok(e.target) && e.cancelable) { const q = e.changedTouches[0]; if (sx0 && q && Math.hypot(q.clientX - sx0[0], q.clientY - sx0[1]) > 12) return; e.preventDefault(); if (pop && cur === e.target) close(); else openSel(e.target); } }, { capture: true, passive: false });
  document.addEventListener('keydown', e => {
    if (pop) {
      const bs = [...pop.querySelectorAll('button:not(:disabled)')], i = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const s = cur; close(); if (s) s.focus(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (bs[i + 1] || bs[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); (bs[i - 1] || bs[bs.length - 1]).focus(); } else if (e.key === 'Tab') close();
    } else if (ok(e.target) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSel(e.target); }
  }, true);
  window.addEventListener('resize', () => { if (pop) pos(); }); window.addEventListener('scroll', e => { if (!pop || pop.contains(e.target)) return; const r = cur.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) close(); else pos(); }, true);
}
/* ---------- المرتجعات (جانب الشركة): مراجعة طلبات الإرجاع وقبولها أو رفضها ---------- */
var RN = null;
const RN_ST = { new: 'جديد', review: 'قيد المراجعة', accepted: 'مقبول', rejected: 'مرفوض', done: 'مكتمل' }, RN_RSN = { wrong: 'خطأ في الصنف', defect: 'معيب', extra: 'زيادة عن الحاجة', other: 'سبب آخر' };
function rnS() { return RN || (RN = { rows: [], loaded: false, loading: false, err: '', st: '', q: '', sort: 'new', cur: null, items: [], busy: false, view: 'ret', its: null, itsErr: '' }); }
