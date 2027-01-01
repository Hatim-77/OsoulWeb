'use strict';
/* استكمال ما ينقصه رقم أو اسم من أصناف العرض: بالمطابقة نفسها ونافذة المراجعة نفسها (qwMatch وqwRow أدناه)، والقرار لصاحب العرض */
/* الصنف الذي له رقم بلا اسم */
const qcNeedName = i => { const n = String(i.no || '').trim(), d = String(i.desc || '').replace(/ساكا|ياباني/g, '').trim(); return !!n && (!d || d.toUpperCase().replace(/[^A-Z0-9]/g, '') === n.toUpperCase().replace(/[^A-Z0-9]/g, '')); };
const qcNeedNo = i => !String(i.no || '').trim() && !!String(i.desc || '').trim();
/* المكرر من قراءة سابقة: صف كُتب برقمه فقط بلا اسم ولا سعر، وبين الصفوف M الصنف نفسه مطابقًا من قاعدتنا بالجودة نفسها والكمية نفسها.
   كل مطابق يقابله صف واحد، وما اختلفت كميته أو جودته يبقى للموظف. يعيد الصفوف التي تُزال */
function qRawDup(M) {
  const qn = qCustMode() || qListQty(), out = new Set(), raw = Q.items.filter(i => i.on && qcNeedName(i) && !(+i.price > 0)).map(i => ({ i, n: mtNo(i.no), q: mtQual(i.no, i.brand || '') }));
  /* الرقم كما كُتب، أو بلا حرف الماركة، ثم لاحقة الجودة وحدها */
  const same = (n, o) => [n, n.replace(/^[A-Z]+(?=\d)/, '')].some(x => { const at = x.length >= 10 ? o.indexOf(x) : -1; return at >= 0 && at <= 2 && /^[A-Z]*$/.test(o.slice(0, at)) && /^([A-Z]{2,})?$/.test(o.slice(at + x.length)); });
  if (raw.length) M.filter(m => m.on && m.no && !qcNeedName(m)).forEach(m => {
    const o = mtNo(m.no), k = mtQual(m.no, m.desc + ' ' + (m.brand || '')), L = raw.filter(r => !out.has(r.i) && (!r.q || r.q === k) && (!qn || (+r.i.qty || 1) === (+m.qty || 1)) && same(r.n, o)), r = L.find(x => x.q) || L[0];
    if (r) out.add(r.i);
  });
  return out;
}
const qGone = n => n ? 'أُزيلت الأصناف المكررة المكتوبة برقمها فقط (' + n + ')' : '';
/* إضافة صفوف إلى العرض: بتسلسل إدخالها بعد الموجود، ويُزال ما كررته من المكتوب برقمه فقط، ويُضم المكرر حرفيًا */
/* الورقة نفسها مرتين: تُقارن أسطرها كلها (الرقم أو الاسم مع الكمية) بما رُفع إلى هذا العرض، لا سطرًا سطرًا، فالورقة الأخرى لا يسقط منها شيء */
const qSheetKeys = L => L.map(l => (mtNo(l.no) || normAr(l.desc || '')) + '|' + (+l.qty || 1));
const qSheetLike = (a, b) => { const left = b.slice(); const n = a.filter(k => { const i = left.indexOf(k); if (i < 0) return false; left.splice(i, 1); return true; }).length; return n >= Math.max(a.length, b.length) * .7; };
/* الورقة المحسوبة سابقة ما دام أكثر أصنافها باقيًا في العرض */
function qSheetSeen(keys) {
  const has = new Set(Q.items.map(i => mtNo(i.no) || normAr(i.desc || '')));
  return (Q.sheets || []).some(s => qSheetLike(keys, s) && s.filter(k => has.has(k.split('|')[0])).length >= s.length * .5);
}
const qAskAgain = () => new Promise(res => {
  const d = qwDlg('هذه الورقة أُضيفت من قبل', ''); d.querySelector('#qw-ok').textContent = 'أضفها مرة ثانية'; d.querySelector('#qw-no').textContent = 'لا تضفها';
  let yes = false; d.addEventListener('click', e => { if (e.target.closest('#qw-ok')) { yes = true; d.close(); } else if (e.target.closest('#qw-no')) d.close(); });
  d.addEventListener('close', () => res(yes)); d.showModal();
});
function qPut(rows) {
  qTagSet(''); /* المضاف حديثًا يجب أن يظهر */
  const old = qRawDup(rows); qSortItems('in-asc'); Q.items = Q.items.filter(i => !old.has(i)).concat(rows); return { gone: old.size, dup: qMergeDup() };
}
/* الاسم الذي هو الرقم وجودته: «ياباني» وُضع لأن الجودة لم تُكتب، فلا يُعامل كجودة مطلوبة */
const qcFor = i => qwMatch({ i, no: String(i.no || '').trim(), desc: qcNeedName(i) ? i.no : i.desc || i.no, brand: i.brand || (qcNeedName(i) && /ساكا/.test(i.desc) ? 'ساكا' : ''), qty: 1, parts: [] });
const qcKey = i => (qcNeedNo(i) ? 'd:' + i.desc : 'n:' + i.no) + '|' + (i.brand || '');
/* تنبيه تلقائي: الأصناف التي بلا رقم ولها اقتراح في القاعدة. يُحسب على دفعات صغيرة ويُخزَّن لكل وصف فلا يثقل الصفحة */
const qcCache = new Map(); let qcT = 0;
function qcSchedule() { clearTimeout(qcT); qcT = setTimeout(qcScan, 350); }
function qcScan() {
  const el = document.getElementById('q-numnote'); if (!el || page !== 'quote') return;
  const todo = Q.items.filter(i => qcNeedNo(i) || qcNeedName(i)), pend = todo.filter(i => !qcCache.has(qcKey(i)));
  if (pend.length) { pend.slice(0, 25).forEach(i => { qcCache.set(qcKey(i), qcFor(i).found.length ? 1 : 0); }); if (qcCache.size > 3000) qcCache.clear(); qcT = setTimeout(qcScan, 20); if (pend.length > 25) return; }
  const nNo = todo.filter(qcNeedNo), nNm = todo.filter(qcNeedName), fNo = nNo.filter(i => qcCache.get(qcKey(i)) > 0).length, fNm = nNm.filter(i => qcCache.get(qcKey(i)) > 0).length;
  el.hidden = !(fNo + fNm);
  if (fNo + fNm) el.innerHTML = `<span>${nNo.length ? `<b>${nNo.length}</b> صنف بلا رقم صنف (اقتراح لـ <b>${fNo}</b>)` : ''}${nNo.length && nNm.length ? ' و' : ''}${nNm.length ? `<b>${nNm.length}</b> صنف بلا اسم (اقتراح لـ <b>${fNm}</b>)` : ''}، من قاعدة القطع.</span><button class="btn sm primary" type="button" data-qact="numfill">مراجعة الاقتراحات</button>`;
}
function qcOpen() {
  /* ما له صنف مطابق في العرض نفسه يُزال، ويُراجع الباقي */
  const old = qRawDup(Q.items), gone = qGone(old.size); if (gone) { qSnap(); Q.items = Q.items.filter(i => !old.has(i)); render(); toast(gone + '. للتراجع اضغط «تراجع»'); }
  const todo = Q.items.filter(i => qcNeedNo(i) || qcNeedName(i));
  if (!todo.length) { if (!gone) toast('كل الأصناف لها أرقام وأسماء'); return; }
  const lines = todo.map(qcFor), left = lines.filter(l => !l.found.length).length;
  if (left === lines.length) { toast((gone ? gone + '. ' : '') + 'لا يوجد صنف مناسب في القاعدة أو المخزون'); return; }
  const d = qwDlg('استكمال الأصناف', qwRows(lines, true) + (left ? `<p class="note">بلا اقتراح: ${left}</p>` : ''));
  /* زر «تم» يعمل متى اختير صنف، ويذكر العدد */
  const sync = () => { qwRead(d, lines); const n = lines.filter(l => l.pick).length, b = d.querySelector('#qw-ok'); b.disabled = !n; b.textContent = n ? 'تم (' + n + ')' : 'تم'; };
  const was = new Map(lines.map(l => [l, l.pick]));
  d.addEventListener('change', sync); sync();
  d.addEventListener('click', e => {
    if (e.target.closest('#qw-no')) return d.close(); if (!e.target.closest('#qw-ok')) return;
    const picks = lines.filter(l => l.pick), kept = new Set(picks.filter(l => l.pick === was.get(l))); qSnap();
    picks.forEach(l => { const { i, pick: it } = l; if (qcNeedName(i)) i.desc = it.desc; i.no = it.no; if (!(+i.price > 0) && it.price > 0) i.price = it.price; if (kept.has(l)) i.mn = mtNo(it.no); /* اقتراح البرنامج كما هو لا يُتعلَّم منه */ });
    qMergeDup(); qwLearn(); d.close(); render(); toast((gone ? gone + '. ' : '') + 'أُكمل ' + picks.length + ' صنف. للتراجع اضغط «تراجع»');
  });
  d.showModal();
}
document.addEventListener('input', e => { const t = e.target; if (t.dataset && (t.dataset.qi === 'no' || t.dataset.qi === 'desc')) qdbShow(t); });
document.addEventListener('keydown', e => {
  if (!qdbEl || qdbEl.hidden || e.target !== qdbInp) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); qdbMove(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); qdbMove(-1); }
  else if (e.key === 'Enter' || e.key === 'Tab' && !e.shiftKey && qdbRes.length) { if (e.key === 'Enter') { e.preventDefault(); qdbPick(qdbSel); } }
  else if (e.key === 'Escape') qdbHide();
});
/* كل مسار يضيف أصنافًا أو يرتبها أو يصفيها يفتح القائمة المطوية حتى يظهر أثره */
function qUnfold() {
  if (!Q.fold) return; Q.fold = false; const l = $('#q-list'); if (l) l.hidden = false; const fb = document.querySelector('[data-qact=fold]'); if (fb) { fb.classList.remove('shut'); fb.setAttribute('aria-expanded', 'true'); fb.title = 'طي القائمة'; } qGrowAll();
}
function qAddEnd() { /* صف جديد في آخر القائمة والمؤشر في رقمه */
  qUnfold(); Q.q = ''; qTagSet(''); const si = $('#q-search'); if (si) si.value = ''; if (!Q.no) Q.no = qNewNo(); Q.items.push({ id: uid(), on: true, no: '', desc: '', brand: '', qty: 1, price: 0 });
  $('#q-rows').innerHTML = qRows(); qMore(Q.items.length); qGrowAll(); qRefresh(); const ins = document.querySelectorAll('#q-rows tr input[data-qi="no"]'); const f = ins[ins.length - 1]; if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); }
}
/* نافذة «كتابة الأصناف»: يلصق الموظف رسالة العميل أو يكتب الأصناف، ويطابقها البرنامج سطرًا سطرًا (06-match.js) مع قاعدة القطع والمخزون.
   ومنها مراجعة المطابقة لما يقرؤه «بصير» من طلب العميل: المؤكد يُعبّأ، وما يحتمل أكثر من صنف يُختار، وما لا يُعرف ينزل كما كُتب. النص يبقى إن أُغلقت النافذة */
let QW = '';
const QW_HI = /^(السلام|وعليكم|مرحبا|هلا|اهلا|صباح|مساء|شكرا|تحياتي|الله يعطيك|لو سمحت)/;
function qwLine(line) {
  let t = line.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\s*(?:\d{1,2}\s*[-.)](?!\d)|[-•*▪])\s*/, '').trim();
  if (!t || (QW_HI.test(normAr(t)) && !/\d/.test(t))) return null;
  let qty = 1; const num = (t.match(/[A-Z]{0,5}\d{5}[-\s]?[A-Z0-9]{5}[A-Z\/]*/i) || t.match(/[A-Z]{0,5}\d{5}-[A-Z0-9]{1,5}[A-Z\/]*/i) ||
    /* أرقام بحرف وأربعة أرقام (E4302-3BB1A)، ولو كُتبت بلا الحرف؛ بلا الحرف تلزم الشرطة وحرف في آخرها حتى لا تُلتقط أرقام الجوال والسنوات */
    t.match(/(?<![A-Z0-9])[A-Z]{1,5}\d{4}-[A-Z0-9]{5}[A-Z\/]*|(?<![A-Z0-9-])\d{4}-\d[A-Z][A-Z0-9]\d[A-Z][A-Z\/]*/i) || [])[0] || ''; if (num) t = t.replace(num, ' ');
  for (const re of [/(?:عدد|الكمية|الكميه|[x×*])\s*(\d{1,3})(?!\d)/i, /(?<!\d)(\d{1,3})\s*(?:حبات|حبة|حبه|طقم|[x×*])/i, /(?:^|\s)()(حبتين|حبتان)(?=\s|$)/, /(?:^|[\s:=-])(\d{1,3})\s*$/, /^(\d{1,3})\s+(?!\d)/]) {
    const m = t.match(re); if (!m) continue; qty = m[2] ? 2 : +m[1] || 1; t = t.replace(m[0], ' '); break;
  }
  const desc = t.replace(/\s+/g, ' ').replace(/^[\s:=،,-]+|[\s:=،,-]+$/g, '');
  if (!num && !desc) return null;
  return qwMatch({ qty, no: num, desc: desc || num });
}
/* سطر الطلب مع مطابقاته: بالرقم إن كُتب، وإلا بالوصف والجودة المكتوبة */
function qwMatch(l) {
  l.mark = l.brand || ''; /* علامة الجودة كما قُرئت، تظهر في المراجعة */
  const w = mtWant(l), full = mtNo(l.no).replace(/^[A-Z]+(?=\d)/, '').length >= 10; l.qual = w.q; l.soft = !!w.soft; l.asked = w.odd || '';
  let m = l.no ? mtByNo(l.no, w) : []; const byNo = m.length > 0;
  /* رقم كامل ليس عندنا يبقى كما كُتب ولا يُستبدل بصنف يشبهه في الاسم */
  if (!byNo && !full && l.desc && l.desc !== l.no) m = mtFind(l.desc + ' ' + (l.asked ? '' : l.brand || ''), 8, w);
  l.near = false; if (!m.length && full) { m = mtNear(l.no, w, l.desc); l.near = m.length > 0; }
  l.found = m.map(x => x.it); l.pick = m.length && m[0].sure && (byNo || !l.no) ? m[0].it : null; l.exact = byNo && !!l.pick && !l.asked; if (l.asked && l.pick) l.look = true;
  /* الرقم كامل وليس عندنا منه إلا جودة واحدة، والجودة غير مكتوبة: يُختار ويبقى معلّمًا للمراجعة */
  if (!l.pick && byNo && full && w.soft && m.every(x => x.base === m[0].base && mtQual(x.it.no, x.it.desc) === mtQual(m[0].it.no, m[0].it.desc))) { l.pick = m[0].it; l.look = true; } return l;
}
/* المكرر حرفيًا في المرفق (الرقم نفسه والجودة نفسها والسعر نفسه) يصير سطرًا واحدًا بمجموع كمياته. كل جودة لحالها، وما لا رقم له لا يُجمع */
const qwSk = l => (l.qual === undefined ? mtQual(l.no, l.desc + ' ' + (l.brand || '')) : l.qual) === 'ساكا';
function qwMerge(lines) {
  const by = new Map(), out = [];
  for (const l of lines) {
    const n = mtNo(l.pick ? l.pick.no : l.no), q = l.qual === undefined ? mtQual(l.no, l.desc + ' ' + (l.brand || '')) : l.qual, k = n + '|' + q + '|' + (l.asked || '').toLowerCase(), o = n && (by.get(k) || []).find(x => !(x.price > 0 && l.price > 0 && x.price !== l.price));
    if (!o) { const c = { ...l, parts: l.parts || [l.qty] }; out.push(c); if (n) by.set(k, (by.get(k) || []).concat(c)); continue; }
    o.parts = o.parts.concat(l.parts || [l.qty]); o.qty += l.qty; if (!(o.price > 0)) o.price = l.price;
  }
  return out;
}
/* المكرر في قائمة العرض نفسها (رُفع مرة أخرى أو أُضيف من عرض آخر): الرقم نفسه بالجودة نفسها والسعر نفسه يصير صفًا واحدًا، فتصل الورقة وأساس متطابقتين.
   ns: طلبه العميل بلا «ساكا» والصنف ساكا، فلا يُجمع مع المطلوب ساكا. يعيد عدد الصفوف التي ضُمّت */
function qMergeDup() {
  const by = new Map(), was = Q.items.length;
  Q.items = Q.items.filter(i => {
    const n = String(i.no || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!i.on || !n) return true;
    const k = [n, mtQual(i.no, i.desc + ' ' + (i.brand || '')), +i.price || 0, i.ns ? 1 : 0, String(i.ask || '').toLowerCase()].join('|'), o = by.get(k); if (!o) { by.set(k, i); return true; }
    o.qty = (+o.qty || 1) + (+i.qty || 1); return false;
  });
  return was - Q.items.length;
}
/* الإضافة اليدوية: الرقم الموجود في العرض لا يُضاف مرة ثانية. الصف الجديد يُحذف، والصف القائم الذي غُيّر رقمه يعود إلى رقمه، وينتقل المؤشر إلى الصنف الموجود */
function qDupStop(tr, it, no, was) {
  const n = mtNo(no), o = n && Q.items.find(x => x !== it && mtNo(x.no) === n); if (!o) return false;
  if (was) { it.no = was; const e = tr.querySelector('[data-qi="no"]'); if (e) e.value = was; } else { Q.items = Q.items.filter(x => x !== it); tr.remove(); }
  toast('الصنف موجود في العرض'); qRefresh();
  const r = qReveal(o.id); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.remove('dupf'); void r.offsetWidth; r.classList.add('dupf'); setTimeout(() => qTo(r.querySelector('[data-qi="qty"]') || r.querySelector('[data-qi="price"]:not(:disabled)')), 0); }
  return true;
}
document.addEventListener('focusin', e => { const t = e.target; if (t.dataset && t.dataset.qi === 'no') t.dataset.was = t.value.trim(); });
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.qi !== 'no') return; const tr = t.closest('tr'), it = tr && Q.items.find(x => x.id === tr.dataset.id);
  if (it && mtNo(t.value) !== mtNo(t.dataset.was)) qDupStop(tr, it, t.value, t.dataset.was);
  if (it) qwLearn();
});
/* ما ليس عندنا ينزل برقمه كما كُتب ومعه جودته، ولا يُبدَّل برقم آخر */
const qwName = l => l.no && mtNo(l.no) === mtNo(l.desc) && l.qual ? l.desc + ' ' + l.qual : l.desc;
function qwAdd(lines) {
  lines = qwMerge(lines);
  let q0 = 0; const nm = lines.filter(l => !l.pick && l.found && l.found.length).length; qSnap();
  /* ما بقي كما كُتب يحتفظ بجودته المكتوبة، فلا يُحسب بعدها بلا جودة */
  const qb = l => l.asked ? '' : l.brand || (!l.soft && l.qual && !mtQual(l.no, l.desc) ? l.qual : '');
  /* ما طلبه العميل لصنف بقي كما كُتب يظهر في صفه على الشاشة ولا يُطبع، ولا يندمج مع غيره */
  const qAsk = l => { const a = l.asked || (!l.soft && l.qual && !mtQual(l.no, l.desc) ? l.qual : ''); return a ? { ask: a } : {}; };
  const added = [], { gone } = qPut(lines.map(l => { const d = l.pick, price = l.price > 0 ? l.price : d ? d.price : 0; if (!(price > 0)) q0++; return { id: uid(), on: true, mk: l.exact || l.done ? '' : qwCut(qwKey(l)), mn: mtNo(d ? d.no : l.no), no: d ? d.no : l.no, desc: d ? d.desc : qwName(l), brand: d ? '' : qb(l), ...(d ? {} : qAsk(l)), qty: l.qty, price, ...(d && qwSk(d) && !qwSk(l) ? { ns: 1 } : {}) }; }).map(r => (added.push(r.id), r)));
  if (!Q.no) Q.no = qNewNo(); Q.fold = false; Q.q = ''; qTagSet(''); QW = '';
  toast('أُضيف ' + lines.length + ' صنف إلى العرض' + (q0 ? '، منها ' + q0 + ' بلا سعر' : '') + (nm ? '، و' + nm + ' لم يُختر له صنف' : '') + (gone ? '. ' + qGone(gone) : ''), 'ok');
  if (page === 'quote') render();
  /* بعد إغلاق النافذة يرجع المتصفح لأعلى الصفحة، فنذهب إلى أول صنف أُضيف بعده */
  setTimeout(() => { const first = Q.items.find(i => added.includes(i.id)); if (first && page === 'quote') qReveal(first.id); const el = document.querySelector(added.map(id => `#q-list tr[data-id="${id}"]`).join(',') || '#q-list') || $('#q-list'); if (el) el.scrollIntoView({ block: 'center' }); }, 80);
}
/* مراجعة المطابقة: المكتوب في الطلب وأمامه الصنف، وما يحتاج اختيارًا في الأعلى. ما طابق برقمه تمامًا لا يحتاج مراجعة */
const qwOpt = (i, v, on, html) => `<label class="qwo"><input type="radio" name="qw${i}" value="${v}"${on ? ' checked' : ''}><span>${html}</span></label>`;
/* الخيارات كلها ظاهرة: الصنف بجودته ورقمه والمتوفر، وآخرها ما كُتب في الطلب */
const qwRow = (x, i) => {
  const need = x.found.length && (!x.pick || x.look), q = f => mtQual(f.no, f.desc);
  return `<fieldset class="qwc${need && (!x.recall || x.near) || x.asked ? ' ask' : ''}" data-qw="${i}"><legend><bdi>${esc(x.desc)}</bdi>${x.no && x.no !== x.desc ? ' <bdi dir="ltr">' + esc(x.no) + '</bdi>' : ''}${x.mark && !x.asked ? ' <bdi>' + esc(x.mark) + '</bdi>' : ''}${x.qty > 1 ? ' × ' + x.qty : ''}${x.parts.length > 1 ? ' <small dir="ltr">(' + x.parts.join(' + ') + ')</small>' : ''}${x.near ? '<em>الرقم غير موجود، تقصد؟</em>' : ''}${x.asked ? `<em>طلب: <bdi>${esc(x.asked)}</bdi></em>` : x.recall ? `<em>${x.near ? 'رقم مختلف، ' : ''}اختيار سابق</em>` : need && !x.near ? `<em>${x.pick ? 'الجودة غير مكتوبة' : 'اختر الصنف'}</em>` : ''}</legend>${x.found.map((f, j) => qwOpt(i, j, x.pick === f, `${q(f) ? '<b>' + esc(q(f)) + '</b> ' : ''}${esc(f.desc)} <small><bdi dir="ltr">${esc(f.no)}</bdi>${f.qty != null ? ' · المتوفر ' + stkNf(f.qty) : ''}</small>`)).join('')}${qwOpt(i, '', !x.pick, 'كما كُتب')}</fieldset>`;
};
/* all: يُعرض المطابق تمامًا أيضًا */
const qwRows = (lines, all) => lines.map((x, i) => [x, i]).filter(([x]) => x.found.length && (all || !x.exact || x.parts.length > 1)).sort((a, b) => !!(a[0].pick || !a[0].found.length) - !!(b[0].pick || !b[0].found.length)).map(([x, i]) => qwRow(x, i)).join('');
function qwDlg(title, body) {
  let d = $('#qw-d'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'qw-d';
  d.innerHTML = `<div class="h"><b>${title}</b><div style="display:flex;gap:8px"><button class="btn sm primary" type="button" id="qw-ok">تم</button><button class="btn sm" type="button" id="qw-no">رجوع</button></div></div><div class="b">${body}</div>`;
  document.body.appendChild(d); d.addEventListener('close', () => d.remove()); return d;
}
const qwRead = (d, lines) => d.querySelectorAll('[data-qw]').forEach(s => { const x = lines[+s.dataset.qw], v = s.querySelector('input:checked').value; x.pick = v === '' ? null : x.found[+v]; });
/* ذاكرة المطابقة (جدول match_memory، مشتركة بين موظفي الشركة): ما اختاره الموظف لمكتوبٍ ما يأتي محددًا في المرة التالية ويبقى ظاهرًا للمراجعة. آخر اختيار هو المعتمد. بلا الجدول أو الاتصال تعمل المطابقة كالسابق */
const qwKey = l => [mtNo(l.no), normAr(l.desc || ''), normAr(l.mark || ''), normAr(l.asked || ''), l.soft ? '' : l.qual || ''].join('|').replace(/["\\]/g, ' '); /* الجودة المكتوبة جزء من المفتاح: لا يُنقل اختيار جودة إلى أخرى */
const qwCut = k => Array.from(k).slice(0, 300).join('');
async function qwRecall(lines) {
  const want = lines.filter(l => l.found && !l.exact && !l.done); if (!want.length || !cloud.sess) return;
  try {
    const ks = [...new Set(want.map(l => qwCut(qwKey(l))))], hit = new Map();
    const load = async () => { for (let i = 0; i < ks.length; i += 20) (await cloud.http('/rest/v1/match_memory?select=k,part_no&k=in.(' + ks.slice(i, i + 20).map(k => '"' + encodeURIComponent(k) + '"').join(',') + ')') || []).forEach(r => hit.set(r.k, r.part_no)); };
    await Promise.race([load(), new Promise(z => setTimeout(z, 2500))]); /* اتصال بطيء لا يوقف المراجعة */
    want.forEach(l => {
      const v = hit.get(qwCut(qwKey(l))); if (v === undefined) return;
      let it = v ? l.found.find(x => mtNo(x.no) === v) : null, added = false;
      if (v && !it) { const m = mtByNo(v).find(x => mtNo(x.it.no) === v); if (!m) return; /* لم يعد من أصنافنا */ it = m.it; added = true; }
      /* الجودة المكتوبة لا تُبدَّل باختيار سابق */
      if (it && !l.asked && !l.soft && l.qual && !mtQOk(it, { q: l.qual })) return;
      if (added) l.found = [it, ...l.found];
      l.look = true; l.recall = true;
      /* رقم كامل كُتب وليس هذا صنفه: يُعرض مقترحًا معلَّمًا ولا يُحدَّد */
      if (it && (added || l.near) && mtNo(l.no).replace(/^[A-Z]+(?=\d)/, '').length >= 10) { l.near = true; l.pick = null; return; }
      l.pick = it;
    });
  } catch (_) { }
}
/* يُحفظ ما غيّره الموظف فقط، لا ما اختاره البرنامج وضُغط «تم» دون تغيير */
function qwRemember(lines, was) {
  if (!cloud.sess) return;
  const rows = new Map();
  lines.forEach((l, i) => { if (!l.found || !l.found.length || l.exact) return; if (l.pick === was[i]) return; const k = qwCut(qwKey(l)); rows.set(k, { k, part_no: l.pick ? mtNo(l.pick.no) : '', updated_at: new Date().toISOString() }); });
  qwSave([...rows.values()]);
}
function qwSave(rows) {
  if (rows.length && cloud.sess) cloud.http('/rest/v1/match_memory?on_conflict=owner_id,k', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) }).catch(() => { });
}
/* تعلّم من تعديل الموظف في قائمة الأصناف: صنف نزل من طلب ثم بُدّل رقمه بصنف من أصنافنا يُحفظ لمكتوبه. ما طابق برقمه لا يُتعلَّم منه (البديل لمرة واحدة)، والرجوع عن التعديل يمحو ما حُفظ */
let qwLt = 0;
const qwTaught = new Map();
function qwLearn() {
  clearTimeout(qwLt); qwLt = setTimeout(() => {
    const busy = document.activeElement, tr = busy && busy.dataset && busy.dataset.qi === 'no' && busy.closest('tr'), rows = new Map();
    Q.items.forEach(i => {
      const n = mtNo(i.no), was = qwTaught.has(i.id) ? qwTaught.get(i.id) : i.mn; if (!i.mk || !n || n === was || tr && tr.dataset.id === i.id) return;
      const m = mtByNo(n).find(x => mtNo(x.it.no) === n), [, , , asked, q] = i.mk.split('|');
      const ok = m && !(q && !asked && !mtQOk(m.it, { q })); if (!ok && !qwTaught.has(i.id)) return;
      qwTaught.set(i.id, n); rows.set(i.mk, { k: i.mk, part_no: ok ? n : '', updated_at: new Date().toISOString() });
    });
    qwSave([...rows.values()]);
  }, 2000);
}
/* lines جاهزة (قراءة «بصير» أو ملف العميل): تُعرض المراجعة ثم تُضاف. بلا أي مطابقة تُضاف مباشرة */
let qwSeq = 0;
async function qwReview(lines) {
  const seq = ++qwSeq, at = () => page + '|' + qCustMode() + '|' + Q.no, was = at();
  const wait = setTimeout(() => toast('جارٍ المطابقة…'), 400);
  await qwRecall(lines); clearTimeout(wait);
  if (seq !== qwSeq) return; /* طلب أحدث حل محله */
  if (at() !== was) return toast('تغيّر العرض أثناء المطابقة، أعد رفع الطلب');
  lines = qwMerge(lines);
  if (!lines.some(x => x.found.length && (!x.exact || x.parts.length > 1))) return qwAdd(lines); /* لا شيء يُختار: تُضاف مباشرة */
  const d = qwDlg('مطابقة الطلب', qwRows(lines));
  d.addEventListener('click', e => { if (e.target.closest('#qw-no')) return d.close(); if (e.target.closest('#qw-ok')) { const was = lines.map(x => x.pick); qwRead(d, lines); d.close(); qwRemember(lines, was); qwAdd(lines); } });
  d.showModal();
}
function qwOpen() {
  const d = qwDlg('كتابة الأصناف', `<textarea id="qw-t" rows="10" maxlength="6000" placeholder="الصق الرسالة هنا أو اكتب كل صنف في سطر" aria-label="نص الأصناف">${esc(QW)}</textarea>`);
  d.addEventListener('input', e => { if (e.target.id === 'qw-t') QW = e.target.value; });
  d.addEventListener('click', e => {
    if (e.target.closest('#qw-no')) return d.close();
    if (!e.target.closest('#qw-ok')) return;
    const l = QW.split('\n').map(qwLine).filter(Boolean); if (!l.length) return $('#qw-t').focus();
    d.close(); qwReview(l);
  });
  d.showModal(); $('#qw-t').focus();
}
const qTo = e => { if (e) { e.focus(); e.select(); } };
/* Enter في أصناف العرض: الرقم أو الاسم ← الكمية ← السعر ← الصف التالي (أو صف جديد بعد الأخير). يعمل بعد معالج الاقتراحات أعلاه: إن اختير اقتراح فقد تولّى التنقل */
function qNextIn(tr, from) { const o = ['qty', 'price']; return o.slice(o.indexOf(from) + 1).map(k => tr.querySelector(`[data-qi="${k}"]`)).find(x => x && !x.disabled); }
document.addEventListener('keydown', e => {
  const t = e.target, k = t.dataset && t.dataset.qi; if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || !k || k === 'on') return;
  e.preventDefault(); const tr = t.closest('tr'), v = f => tr.querySelector(`[data-qi="${f}"]`).value.trim();
  if (k === 'no' && !v('no') && !v('desc')) return qTo(tr.querySelector('[data-qi="desc"]'));
  const n = qNextIn(tr, k); if (n) return qTo(n);
  if (tr.nextElementSibling && tr.nextElementSibling.matches('.qmore')) qMore();
  const nx = tr.nextElementSibling; if (nx && nx.dataset.id) return qTo(nx.querySelector('[data-qi="no"]'));
  if (Q.q.trim() || !(v('no') || v('desc'))) return t.blur(); /* قائمة مصفّاة أو صف فارغ: لا نضيف صفًا */
  qAddEnd();
});
document.addEventListener('focusout', e => { if (e.target === qdbInp) setTimeout(() => { if (document.activeElement !== qdbInp) qdbHide(); }, 120); });
window.addEventListener('resize', qdbPlace); document.addEventListener('scroll', qdbPlace, true);
const QKIND = { nissan: 'نيسان', toyota: 'تويوتا', mixed: 'نيسان وتويوتا' };
function qDetect() { /* من أرقام الأصناف المحددة ثم أسمائها: صنف واحد من النوع الآخر يجعل العرض مختلطًا */
  const k = new Set(Q.items.filter(i => i.on).map(qMake)); return k.has('nissan') ? (k.has('toyota') ? 'mixed' : 'nissan') : k.has('toyota') ? 'toyota' : '';
}
const qKind = () => Q.kind || qDetect();
/* تنبيه إذا خالف المكتشف من الأصناف النوعَ المختار يدوياً */
function qWarn() {
  if (!Q.kind || Q.kind === 'mixed') return ''; const d = qDetect(); if (!d || d === Q.kind) return '';
  return d === 'mixed' ? 'تنبيه: الأصناف تبدو مختلطة بين نيسان وتويوتا، والنوع المختار ' + QKIND[Q.kind] + '.' : 'تنبيه: معظم الأصناف تبدو ' + QKIND[d] + '، والنوع المختار ' + QKIND[Q.kind] + '.';
}
/* حفظ العرض في «عروضي»: يُحدَّث نفس العرض إن حُفظ من قبل بالرقم نفسه */
/* أصناف عرض محفوظ للتعديل: الكمية من qn (بترتيب الصفوف)، والعروض الأقدم منها بلا كميات فتبدأ بـ 1. وأصناف عروضنا بلا سعر تبقى */
const qCustOf = c => ({ cust: c.name || '', custId: c.id || '', custNo: c.no || '', cash: !!c.cash, cphone: c.phone || '', caddr: c.addr || '', cvat: c.vat || '', asasNo: c.asas || '', bookNo: c.book || '', nq: !!c.nq });
/* «إزالة الكمية» المحفوظة مع العرض. والعروض الأقدم: العام بلا كميات ما لم تُظهر (gq)، وعرض العميل بعلم عميله */
const qSavedNq = f => f.nq !== undefined ? !!f.nq : f.cu ? !!f.cu.nq : !f.gq;
const qItemsOf = f => itemsOf(f, !!f.mine).map(it => ({ id: uid(), on: true, no: it.no, desc: it.desc, brand: it.brand || '', qty: f.qn && +f.qn[it.i] > 0 ? +f.qn[it.i] : 1, price: it.price }));
const qSel = () => Q.items.filter(i => i.on && String(i.desc || i.no || '').trim()), /* العرض المحفوظ يُعرف بمعرّفه (Q.rid) لا برقمه وحده: رقم مطابق حفظه موظف آخر لا يُكتب فوقه */
  qSavedRec = () => saved.find(x => x.mine && x.sig === 'quote:' + Q.no && x.id === Q.rid);
/* مسودة محفوظة من قبل هذا التعديل: تُربط بعرضها مرة واحدة عند الفتح */
/* لا تُربط إلا إذا كانت أصنافها هي أصناف العرض المحفوظ (أغلبها)، حتى لا تُربط بعرض موظف آخر بالرقم نفسه */
const qSameRows = (d, f) => { const a = (f.rows || []).slice(1).map(r => String(r[0])), b = (d.items || []).filter(i => i.on).map(i => String(i.no || '')), n = a.filter(x => b.includes(x)).length; return n * 2 >= a.length && n * 2 >= b.length && n > 0; };
[Q, Q.alt].forEach(d => { if (d && d.rid === undefined) d.rid = (saved.find(x => x.mine && x.sig === 'quote:' + d.no && qSameRows(d, x)) || {}).id || ''; });
/* الرقم لا يُحجز إلا عند الحفظ. المسودة تعرض التالي المتوقع، فإذا حفظ موظف آخر بالرقم نفسه (يصل لحظيًا) أخذت الذي بعده وهي قيد التجهيز */
const qNoShow = () => { if (page !== 'quote') return; qChip(); const a = document.activeElement; if (!(a && a.closest && a.closest('input,textarea,select'))) setTimeout(render, 0); else { const f = document.querySelector('[data-qf="no"]'); if (f) f.value = Q.no; } };
function qRenum(tell) {
  if (QSW || qCustMode() || qSavedRec()) return;
  const n = Math.max(0, ...saved.map(qMineNo)) + 1, no = qFmt(n); if (!Q.no || +Q.no.slice(2) >= n) return; /* يطلع فقط ولا ينزل */
  Q.no = no; Q.seq = n; qSave(); qNoShow();
  if (tell) toast('صار رقم العرض ' + no); /* التنبيه عند الحفظ فقط؛ أما المسودة فيتغير رقمها بصمت */
}
/* عند أول حفظ يأخذ العرض رقمه من العدّاد المشترك، فإن سبقه حفظ في اللحظة نفسها أُعيد ترقيمه */
function qRename(id, old, no) {
  const f = saved.find(x => x.id === id); if (!f) return;
  f.sig = 'quote:' + no; f.name = String(f.name || '').replace(old, no);
  [Q, Q.alt, QSW && QSW.q, QSW && QSW.q.alt, ...qUndo, ...qUndoAlt].forEach(d => { if (d && d.rid === id && d.no === old) d.no = no; });
  Q.seq = Math.max(+Q.seq || 0, +no.slice(2)); if (!QSW && !qCustMode() && !qSavedRec() && +Q.no.slice(2) < +no.slice(2)) Q.no = qNewNo(); /* مسودة بدأت بعده تبقى أحدث منه */ qSave(); sync(); save(); toast('العرض المحفوظ ' + old + ' صار رقمه ' + no); qNoShow();
}
/* العرض الجديد يبقى معلّقًا (pn) حتى يأخذ رقمه من العدّاد. المعلّق لا يُطبع ولا يُرسل، ويُعاد طلب رقمه عند عودة الاتصال */
const qMe = () => String((cloud.sess && (cloud.sess.email || cloud.sess.name)) || 'me'), qAsk /* لا يكون فارغًا: الفارغ يعني «مؤكَّد» */ = new Map();
function qClaim(id) {
  if (qAsk.has(id)) return qAsk.get(id);
  const f = saved.find(x => x.id === id); if (!f || !cloud.on || !cloud.sess || cloud.sess.kind === 'customer') return null;
  f.pn = qMe();
  /* رقمه مكرر عند عرض مؤكَّد (حُفظا بلا اتصال): يطلب رقمًا بعد أعلى رقم محفوظ */
  const dup = saved.some(o => o !== f && o.sig === f.sig && (!o.pn || String(o.id) < String(f.id))), min = dup ? Math.max(...saved.map(qMineNo)) + 1 : qMineNo(f);
  const p = cloud.http('/rest/v1/rpc/quote_next_no', { method: 'POST', body: JSON.stringify({ p_min: min }) }).then(r => {
    const g = +r, x = saved.find(y => y.id === id); if (!g || !x) return; delete x.pn;
    if (g !== qMineNo(x)) qRename(id, qFmt(qMineNo(x)), qFmt(g)); else { sync(); save(); }
  }).catch(() => { }).then(() => { qAsk.delete(id); });
  qAsk.set(id, p); return p;
}
/* بعد كل مزامنة ناجحة: عروضي التي بقيت بلا رقم مؤكَّد، واحدًا بعد الآخر */
function qFixPending() {
  if (qAsk.size) return;
  const f = saved.find(x => x.mine && x.pn && x.pn === qMe()); if (!f) return;
  const id = f.id, p = qClaim(id); if (p) p.then(() => { const x = saved.find(y => y.id === id); if (x && !x.pn) qFixPending(); });
}
window.addEventListener('online', () => cloud.run());
/* من ضغط طباعة أو PDF أو واتساب والرقم لم يصل: ننتظره، ولا ننفّذ إن تعذّر أو انتقل لعرض آخر أثناء الانتظار */
let qWaiting = false;
function qAfterNo(fn) {
  if (QSW || qCustMode()) return false;
  const rec = qSavedRec(); if (!rec || !rec.pn) return false;
  if (qWaiting) { toast('جارٍ التجهيز…'); return true; }
  const p = qClaim(rec.id); if (!p) return false;
  qWaiting = true; const rid = Q.rid; toast('جارٍ التجهيز…');
  const at = page;
  p.then(() => { qWaiting = false; if (Q.rid !== rid) return; const f = qSavedRec(); if (f && f.pn) toast(navigator.onLine ? 'لم يصل رقم العرض. أعد المحاولة.' : 'لا يوجد اتصال، فلم يصل رقم العرض.'); else if (page !== at) toast('وصل رقم العرض ' + Q.no); else fn(); });
  return true;
}
/* محتوى العرض كما يُحفظ في «عروضي» */
function qRec(sel) {
  const rows = [['رقم الصنف', 'اسم الصنف', 'السعر'], ...sel.map(i => [i.no || '', String(i.desc || '').trim() || i.no, +i.price || 0])];
  return { rows, qn: [0, ...sel.map(i => Math.max(1, +i.qty || 1))], qk: qKind(), na: !!Q.na, split: !!Q.split, flat: !!Q.flat, nq: !!Q.nq, mo: String(Q.month ?? '') };
}
/* في العرض العام أصناف أو تغييرات لم تُحفظ بعد: زر «عرض جديد» يصير «حفظ العرض» */
/* محتوى العرض بلا تاريخه واسمه: به نعرف هل تغيّر فعلًا */
const qBody = (o, mo) => JSON.stringify([o.rows.slice(1), o.qn || [], o.qk || '', !!o.na, !!o.split, !!o.flat, !!o.nq, o.mo ?? mo]);
function qDirty() {
  if (qCustMode()) return false; const sel = qSel(); if (!sel.length) return false; const f = qSavedRec(); if (!f) return true;
  const r = qRec(sel); return qBody(r, r.mo) !== qBody(f, r.mo);
}
const QSAVE_IC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7"/></svg>';
function qNewBtn() {
  qRenum();
  const b = document.querySelector('[data-qact=new]'); if (!b || b.dataset.armed) return; const d = qDirty();
  b.innerHTML = d ? QSAVE_IC + 'حفظ العرض' : 'عرض جديد'; b.classList.toggle('primary', d); b.classList.toggle('dim', !Q.items.some(i => String(i.desc || i.no || '').trim()) && !qSavedRec()); /* العرض المحفوظ الفارغ يبقى زره متاحًا: به يبدأ رقم جديد */
}
function qKeep(silent) {
  if (qCustMode() && !qSavedRec()) return false; /* عرض العميل لا يُضاف إلى «عروضي»؛ مكانه «عروض العملاء» بعد الاعتماد */
  const sel = qSel(); if (!sel.length) return false;
  qRenum(true); /* الرقم أخذه عرض آخر: يأخذ هذا العرض الرقم التالي قبل الحفظ */
  const r = qRec(sel), g = guessMap(r.rows), cu = qCustMode() ? { name: Q.cust || '', id: Q.custId || '', no: Q.custNo || '', cash: !!Q.cash, phone: Q.cphone || '', addr: Q.caddr || '', vat: Q.cvat || '', asas: Q.asasNo || '', book: Q.bookNo || '', nq: !!Q.nq } : null;
  const v = { ...r, hdr: g.hdr, map: g.map, cu, name: qTitle() + (cu && Q.cust ? ' - ' + Q.cust : '') + ' - ' + Q.no, date: Date.now() }, f = qSavedRec();
  const cuk = c => JSON.stringify(Object.entries(c || {}).sort()); /* السحابة قد تعيد ترتيب الحقول */
  if (f && qBody(r, r.mo) === qBody(f, r.mo) && cuk(cu) === cuk(f.cu)) return true; /* لم يتغير شيء: يبقى وقت العرض واسمه كما هما */
  if (f) Object.assign(f, v); else { Q.rid = uid(); saved.push({ id: Q.rid, sig: 'quote:' + Q.no, active: false, mine: true, ...v }); qUndo.forEach(u => { if (u.no === Q.no) u.rid = Q.rid; }); if (!qCustMode()) qClaim(Q.rid); }
  qSave(); sync(); save(); qChip(); return true;
}
/* عنوان المستند (يصبح اسم ملف الـPDF) */
function qDocTitle() { const d = String(Q.date || '').split('-'), dd = d.length === 3 ? d[2] + '-' + d[1] + '-' + d[0] : new Date().toLocaleDateString('en-GB').replaceAll('/', '-'); return (Q.na && !qForCust() ? 'وصل حديثًا ' + dd : qTitle() + ' ' + (Q.rid && d.length === 3 ? d[0] : new Date().getFullYear())) + (qForCust() ? ' - ' + String(Q.cust).trim() : '') + (qKind() ? ' - ' + QKIND[qKind()] : '') + (qShownNo() ? ' - ' + qShownNo() : ''); }
/* الجوال: الطباعة من داخل التطبيق المثبّت لا تعمل ولا تُنهي وضع الطباعة، فنفتح العرض في صفحة مستقلة جاهزة للحفظ */
const qIsMobile = () => matchMedia('(pointer:coarse)').matches && !matchMedia('(hover:hover)').matches;
/* الطباعة على الجوال من داخل التطبيق نفسه: تُبنى صفحات A4 (الترويسة والتذييل في كل صفحة) داخل الصفحة الحالية ثم تُفتح نافذة الطباعة مباشرة */
const QPAGE_CSS = '.qpage{width:210mm;box-sizing:border-box;padding:12mm 12mm 14mm;background:#fff;position:relative;overflow:hidden}';
/* على الآيفون تُضيف الطباعة هوامش من عندها وتصغّر الصفحة، فنجعل ارتفاع الصفحة أقصر حتى لا يتجاوز ورقة واحدة فتخرج صفحات فارغة */
const qIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const qPageH = () => qIOS() ? 230 : 296, qPageW = () => qIOS() ? 180 : 210; /* على الآيفون: عرض أقل من المساحة المطبوعة فلا يصغّر الصفحة، وهوامش داخلية صغيرة */
/* ورقة أنماط الطباعة المؤقتة (قواعد الطباعة الحالية مع حجم الصفحة)، تُضاف إلى الصفحة ويعيدها ليزيلها المستدعي بعد الطباعة */
/* quiet: قواعد الطباعة تسري على الورقة المخفية وحدها، فلا تتغير الشاشة أثناء التجهيز */
function qPrintStyle(quiet) { const st = document.createElement('style'), r = qPrintRules(); st.textContent = (quiet && window.CSSScopeRule ? '@scope (#qpdf-host){' + r.map(x => x.replace(/^:root(?=\s*\{)/, ':scope')).join('\n') + '}' : r.join('\n')) + QPAGE_CSS; document.head.appendChild(st); return st; }
/* طباعة بعد مهلة قصيرة (تتيح اكتمال الرسم)، وعند تعذّرها تظهر رسالة ويُنفَّذ الإغلاق */
const printSoon = (ms, msg, fail) => setTimeout(() => { try { window.print(); } catch (e) { toast(msg); fail(); } }, ms);
function qPrintRules() { const pr = []; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.type === 4 && /print/.test(r.media.mediaText)) for (const x of r.cssRules) if (x.type === 1 && !/^body\.pq \.qpaper$/.test(x.selectorText) && !/povl|qpp/.test(x.selectorText)) pr.push(x.cssText); } catch (e) { } } return pr; }
function qPaginate(html) {
  const st = qPrintStyle();
  const pv = document.getElementById('qpaper'), pvh = pv ? pv.hidden : false; if (pv) pv.hidden = true;
  document.body.classList.add('pq');
  const tmp = document.createElement('div'); tmp.className = 'qpaper'; tmp.style.cssText = 'position:absolute;left:-99999px;top:0;width:' + qPageW() + 'mm;padding:0;background:none;box-shadow:none;max-width:none'; document.body.appendChild(tmp);
  try {
    const src = document.createElement('div'); src.innerHTML = html; const qpg = src.querySelector('.qpg'); if (!qpg) return [];
    const probe = document.createElement('div'); probe.style.cssText = 'width:100mm;height:1px'; tmp.appendChild(probe); const mm = probe.offsetWidth / 100; tmp.removeChild(probe);
    const isHead = r => r.classList.contains('qg') || r.classList.contains('qb'), H = qPageH(), LIM = (H - 9) * mm, rows = [...qpg.querySelector('.qtb tbody').children], pages = [];
    const W = qPageW(), mk = (list, last, first) => { /* مربع بيانات العرض في الصفحة الأولى فقط */ const pg = document.createElement('div'); pg.className = 'qpage'; if (qIOS()) pg.style.cssText = 'width:' + W + 'mm;padding:2mm 3mm 3mm'; const c = qpg.cloneNode(true), tb = c.querySelector('.qtb tbody'); tb.innerHTML = ''; list.forEach(r => tb.appendChild(r.cloneNode(true))); if (!last) c.querySelectorAll('.qtot').forEach(x => x.remove()); if (!first) c.querySelectorAll('.qmeta').forEach(x => x.remove()); pg.appendChild(c); return pg; };
    const HS = (() => { const mp = mk([], false); tmp.appendChild(mp); const mtb = mp.querySelector('.qtb tbody'), base = mp.offsetHeight, cl = rows.map(r => mtb.appendChild(r.cloneNode(true))), h = cl.map(r => r.offsetHeight); tmp.removeChild(mp); return { base, h }; })();
    let i = 0;
    while (i < rows.length) {
      const pg = mk([], false, !i), tb = pg.querySelector('.qtb tbody'), list = []; tmp.appendChild(pg);
      /* التقدير من ارتفاعات الصفوف المقيسة مرة واحدة، ثم تحقق فعلي من الصفحة بعدد قليل من القياسات بدل قياس بعد كل صف */
      let acc = HS.base, j = i; while (j < rows.length && (j === i || acc + HS.h[j] <= LIM)) { acc += HS.h[j]; j++; }
      const els = []; for (let k = i; k < j; k++) { const r = rows[k].cloneNode(true); tb.appendChild(r); els.push(r); list.push(rows[k]); }
      while (list.length > 1 && pg.offsetHeight > LIM) { tb.removeChild(els.pop()); list.pop(); }
      j = i + list.length;
      while (j < rows.length) { const r = rows[j].cloneNode(true); tb.appendChild(r); if (pg.offsetHeight > LIM) { tb.removeChild(r); break; } list.push(rows[j]); j++; }
      i = j;
      while (list.length > 1 && isHead(list[list.length - 1])) { list.pop(); i--; }
      tmp.removeChild(pg); pages.push(list);
    }
    if (!pages.length) pages.push([]);
    for (let g = 0; g < 50; g++) {
      const li = pages.length - 1, lp = mk(pages[li], true, !li); tmp.appendChild(lp); const ov = lp.offsetHeight > LIM; tmp.removeChild(lp);
      if (!ov || pages[li].length < 2) break;
      const mv = [pages[li].pop()]; while (pages[li].length > 1 && isHead(pages[li][pages[li].length - 1])) mv.unshift(pages[li].pop()); pages.push(mv);
    }
    return pages.map((l, k) => {
      const last = k === pages.length - 1, pg = mk(l, last, !k);
      if (!last) { /* توزيع المتبقي من ارتفاع الصفحة على صفوف الأصناف لتمتلئ الصفحة حتى نهايتها بلا فراغ قبل الشريط السفلي */
        tmp.appendChild(pg); const extra = LIM - pg.offsetHeight, trs = [...pg.querySelectorAll('.qtb tbody tr')].filter(r => !isHead(r));
        if (extra > 0 && trs.length) { const per = Math.min(extra / trs.length, 16), hs = trs.map(r => r.offsetHeight); trs.forEach((r, j) => { r.style.height = (hs[j] + per).toFixed(1) + 'px'; }); }
        tmp.removeChild(pg);
      } pg.className = 'qpage fin'; if (qIOS()) pg.style.width = W + 'mm'; const n = document.createElement('div'); n.className = 'pn'; n.textContent = 'صفحة ' + (k + 1) + ' من ' + pages.length; pg.appendChild(n); return pg.outerHTML; });
  } finally { tmp.remove(); document.body.classList.remove('pq'); st.remove(); if (pv) pv.hidden = pvh; }
}
let qPrintOff = null, QTITLE = null; /* عنوان الصفحة قبل الطباعة: يُستعاد بعدها */
function qPrintClose() {
  window.removeEventListener('afterprint', qPrintClose); if (qPrintOff) { qPrintOff(); qPrintOff = null; }
  const o = document.getElementById('povl'); if (o) o.remove(); const t = document.getElementById('povl-st'); if (t) t.remove();
  document.body.classList.remove('pq', 'povl'); if (QTITLE !== null) { document.title = QTITLE; QTITLE = null; } if (typeof qFit === 'function' && !QSW) qFit();
  if (QSW && QSW.pr && document.getElementById('povl') === null) { QSW.pr = 0; qSwapEnd(); }
}
/* الطباعة من نسخة مخفية عن الشاشة، فلا تظهر الورقة للحظة قبل نافذة الطباعة */
function qPrintHere() {
  qPrintClose();
  setTimeout(() => {
    let pages; try { pages = qPaginate(qPaper()); } catch (e) { pages = []; }
    if (!pages.length) { if (QSW) { QSW.pr = 0; qSwapEnd(); } if (!qOpenPrintTab()) toast('تعذر تجهيز الطباعة'); return; }
    const st = document.createElement('style'); st.id = 'povl-st'; st.textContent = '@page{size:A4 portrait;margin:0}'; document.head.appendChild(st);
    const o = document.createElement('div'); o.id = 'povl';
    o.innerHTML = '<div id="qpp" class="qpaper" style="--qw:' + qPageW() + 'mm">' + pages.join('') + '</div>';
    document.body.appendChild(o); document.body.classList.add('pq', 'povl');
    /* اسم الملف عند «حفظ كـ PDF» يؤخذ من عنوان الصفحة: اسم العرض ورقمه */
    if (QTITLE === null) QTITLE = document.title; try { document.title = qDocTitle(); } catch (e) { }
    /* الصفحات مخفية على الشاشة وتظهر في الطباعة فقط. وتُزال عند انتهاء الطباعة، أو عند أول لمسة بعد إغلاق نافذة الطباعة (الآيفون لا يُبلغ الصفحة بانتهائها) */
    const evs = ['pointerdown', 'touchstart', 'keydown'], fire = () => qPrintClose();
    const arm = setTimeout(() => evs.forEach(ev => document.addEventListener(ev, fire, true)), 1500);
    qPrintOff = () => { clearTimeout(arm); evs.forEach(ev => document.removeEventListener(ev, fire, true)); };
    window.addEventListener('afterprint', qPrintClose);
    printSoon(250, 'تعذرت الطباعة من هنا', () => qPrintClose());
  }, 60);
}
function qPrintBoot() {
  var host = document.getElementById('qpaper'), isHead = function (r) { return r.classList.contains('qg') || r.classList.contains('qb'); };
  function fit() { host.style.cssText = ''; var w = document.documentElement.clientWidth - 20, W = 794; if (w < W) { var k = w / W; host.style.cssText = 'transform-origin:top right;transform:scale(' + k + ')'; host.style.marginBottom = -(host.offsetHeight * (1 - k)) + 'px'; } }
  function build() {
    var t = document.getElementById('qt'), src = document.createElement('div'); src.appendChild(t.content.cloneNode(true));
    var qpg = src.querySelector('.qpg'); if (!qpg) return;
    var tmp = document.createElement('div'); tmp.className = 'qpaper'; tmp.style.cssText = 'position:absolute;left:-99999px;top:0;width:210mm;padding:0;background:none;box-shadow:none;max-width:none'; document.body.appendChild(tmp);
    var probe = document.createElement('div'); probe.style.cssText = 'width:100mm;height:1px'; tmp.appendChild(probe); var mm = probe.offsetWidth / 100; tmp.removeChild(probe);
    var LIM = (296 - 6) * mm, rows = [].slice.call(qpg.querySelector('.qtb tbody').children), pages = [], i = 0;
    function mk(list, last, first) {
      var pg = document.createElement('div'); pg.className = 'qpage'; var c = qpg.cloneNode(true), tb = c.querySelector('.qtb tbody'); tb.innerHTML = '';
      list.forEach(function (r) { tb.appendChild(r.cloneNode(true)); }); if (!last) [].forEach.call(c.querySelectorAll('.qtot'), function (x) { x.parentNode.removeChild(x); }); if (!first) [].forEach.call(c.querySelectorAll('.qmeta'), function (x) { x.parentNode.removeChild(x); }); pg.appendChild(c); return pg;
    }
    while (i < rows.length) {
      var pg = mk([], false, !i), tb = pg.querySelector('.qtb tbody'), list = []; tmp.appendChild(pg);
      while (i < rows.length) { var r = rows[i].cloneNode(true); tb.appendChild(r); if (pg.offsetHeight > LIM && list.length) { tb.removeChild(r); break; } list.push(rows[i]); i++; }
      while (list.length > 1 && isHead(list[list.length - 1])) { list.pop(); i--; }
      tmp.removeChild(pg); pages.push(list);
    }
    if (!pages.length) pages.push([]);
    for (var g = 0; g < 50; g++) {
      var li = pages.length - 1, lp = mk(pages[li], true, !li); tmp.appendChild(lp); var ov = lp.offsetHeight > LIM; tmp.removeChild(lp);
      if (!ov || pages[li].length < 2) break;
      var mv = [pages[li].pop()]; while (pages[li].length > 1 && isHead(pages[li][pages[li].length - 1])) mv.unshift(pages[li].pop()); pages.push(mv);
    }
    host.innerHTML = '';
    pages.forEach(function (l, k) {
      var pg = mk(l, k === pages.length - 1, !k); pg.className = 'qpage fin'; var n = document.createElement('div'); n.className = 'pn'; n.textContent = 'صفحة ' + (k + 1) + ' من ' + pages.length; pg.appendChild(n); host.appendChild(pg);
    });
    document.body.removeChild(tmp); fit();
  }
  var done = false, go = function () { if (done) return; done = true; build(); };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { setTimeout(go, 50); }); setTimeout(go, 2500); } else go();
  addEventListener('load', fit); addEventListener('resize', fit); addEventListener('beforeprint', function () { host.style.cssText = ''; }); addEventListener('afterprint', fit);
}
function qDataImgs(h) { h = h.split(QBRAND).join(QD.brand).split(QOWN).join(QD.own); for (const k of Object.keys(QD.fixed)) h = h.split(QFIXED[k]).join(QD.fixed[k]); return h; }
function qOpenPrintTab() {
  const w = window.open('', '_blank'); if (!w) return false;
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'), fonts = [...document.querySelectorAll('link[href*="fonts.googleapis"]')].map(l => l.outerHTML).join('');
  const title = qDocTitle().replace(/</g, '&lt;'), pr = [];
  /* قواعد الطباعة الخاصة بالورقة تُطبَّق أيضاً على الشاشة في هذه الصفحة، ليكون قياس ارتفاع الصفوف مطابقاً للطباعة */
  for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.type === 4 && /print/.test(r.media.mediaText)) for (const x of r.cssRules) if (x.type === 1 && !/^body\.pq \.qpaper$/.test(x.selectorText)) pr.push(x.cssText); } catch (e) { } }
  w.document.open();
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>${fonts}<style>${css}</style><style>${pr.join('\n')}</style><style>
@media screen{html,body{background:#e9ebee!important;margin:0!important;padding:0!important;display:block!important;overflow-x:hidden}body{padding:10px!important}.pbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff;color:#15181c;border-radius:10px;padding:10px;margin-bottom:10px;font-family:Cairo,Tahoma,sans-serif;font-size:14px;line-height:1.7}.pbar button{flex:none;border:0;border-radius:10px;background:#c52b22;color:#fff;font:inherit;font-weight:700;padding:10px 18px}.pbar span{flex:1;min-width:200px;color:#555}}
#qpaper{page:auto!important;padding:0!important;background:none!important;box-shadow:none!important;max-width:none!important;width:210mm;margin:0}
.qpage{width:210mm;box-sizing:border-box;padding:12mm 12mm 14mm;background:#fff;position:relative;overflow:hidden}
.qpage.fin{height:296mm;page-break-after:always;break-after:page}.qpage.fin:last-child{page-break-after:auto;break-after:auto}
.qpage.fin .qpg{height:100%}.qpage.fin .qpg>thead>tr,.qpage.fin .qpg>tfoot>tr{height:1px}.qpage.fin .qpg>tbody>tr{height:100%}.qpage .qpg>tbody>tr>td{vertical-align:top}
.qpage .pn{position:absolute;bottom:5mm;left:0;right:0;text-align:center;font:600 10px Cairo,Arial,sans-serif;color:#555;direction:rtl}
@media screen{.qpage{margin-bottom:12px;box-shadow:0 4px 18px rgba(0,0,0,.25)}}
@media print{@page{size:A4 portrait;margin:0}.qpage{margin:0!important;box-shadow:none!important}.pbar{display:none!important}}</style></head><body class="pq"><div class="pbar"><button type="button" onclick="window.print()">طباعة / حفظ PDF</button><span>على الآيفون: اضغط زر المشاركة في المتصفح ثم «طباعة»، وبعدها زر المشاركة في المعاينة واختر «حفظ في الملفات». وعلى أندرويد اختر «حفظ بصيغة PDF» من نافذة الطباعة.</span></div><template id="qt">${qDataImgs(qPaper())}</template><div id="qpaper" class="qpaper"></div></body></html>`);
  w.document.close();
  try { const s = w.document.createElement('script'); s.textContent = '(' + qPrintBoot.toString() + ')()'; w.document.body.appendChild(s); } catch (e) { }
  return true;
}
/* PDF العرض: ملف ينزل على الجهاز ويُسجَّل في «التنزيلات». والطباعة منفصلة ولا تُسجَّل، لأن المتصفح لا يخبر أأُلغيت نافذتها أم اكتملت */
async function qPdf() {
  if (!qTotals().sel.length) { toast('أضف صنفاً واحداً على الأقل إلى العرض'); return; }
  if (!QSW) qKeep(true); if (qAfterNo(qPdf)) return;
  try { const r = await qPdfFile(); await appDl(r.blob, r.name); } catch (e) { toast('تعذر تجهيز ملف PDF. تأكد من الاتصال بالإنترنت.'); }
}
function qPrint() {
  if (window.self !== window.top && !HOSTED) { toast('الطباعة لا تعمل داخل هذه النافذة.'); return; }
  if (!qTotals().sel.length) { toast('أضف صنفاً واحداً على الأقل إلى العرض'); return; }
  if (!QSW) qKeep(true); if (qAfterNo(qPrint)) return; qPrintHere();
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.qf) { const k = t.dataset.qf; Q[k] = t.type === 'checkbox' ? t.checked : (t.type === 'number' ? (t.value === '' ? 0 : +t.value) : t.value); t.type === 'checkbox' ? qRefresh() : qRefreshSoon(); }
  else if (t.dataset.qco) { Q.co[t.dataset.qco] = t.value; qRefreshSoon(); }
  else if (t.dataset.qi) {
    const tr = t.closest('tr'), it = Q.items.find(x => x.id === tr.dataset.id); if (!it) return; const k = t.dataset.qi;
    it[k] = k === 'on' ? t.checked : (k === 'qty' || k === 'price') ? (t.value === '' ? 0 : +t.value) : t.value;
    if (t.tagName === 'TEXTAREA') qGrow(t);
    k === 'on' ? qRefresh() : qRefreshSoon();
  } else if (t.id === 'q-search') { Q.q = t.value; if (Q.q.trim() && Q.fold) { Q.fold = false; const l = $('#q-list'); if (l) l.hidden = false; const fb = document.querySelector('[data-qact=fold]'); if (fb) { fb.classList.remove('shut'); fb.setAttribute('aria-expanded', 'true'); fb.title = 'طي القائمة'; } } $('#q-rows').innerHTML = qRows(); qGrowAll(); }
});
/* عرض سبق حفظه من صفحة عرض السعر: يُفتح للتعديل بالرقم نفسه في وضعه (عام أو عميل)، وما كان قيد العمل في ذلك الوضع يُحفظ قبله */
const qOwnNo = f => /^quote:/.test(f.sig || '') ? f.sig.slice(6) : '';
/* «تراجع» يعيد المسودة ببيانات عميلها وإعداداتها */
function qSnapAll() { qSnap(); const u = qUndo[qUndo.length - 1]; u.meta = {}; ['cust', 'custId', 'custNo', 'cash', 'cphone', 'caddr', 'cvat', 'asasNo', 'bookNo', 'nq', 'kind', 'na', 'split', 'flat', 'disc', 'month'].forEach(k => { u.meta[k] = Q[k]; }); }
function qOpenOwn(f) {
  const own = qOwnNo(f);
  qSwitch(f.cu ? 'cust' : 'gen');
  if (Q.rid !== f.id) qKeep(true);
  qSnapAll();
  Q.items = qItemsOf(f); qFixNames();
  Q.no = own; Q.rid = f.id; Q.kind = f.qk || ''; if (f.cu) Object.assign(Q, qCustOf(f.cu)); Q.na = !!f.na; Q.split = !!f.split; Q.flat = !!f.flat; Q.nq = qSavedNq(f); if (f.mo !== undefined) Q.month = f.mo; Q.q = ''; qSave(); toast('فُتح العرض ' + own + ' للتعديل بالرقم نفسه');
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'q-mine' && t.value) { const f = saved.find(x => x.id === t.value); if (f) {
    Q.fold = false; if (qOwnNo(f)) { qOpenOwn(f); render(); }
    else { qSnap(); const { gone } = qPut(qItemsOf(f)); if (!Q.no) Q.no = qNewNo(); toast('أُضيفت أصناف ' + f.name + '. ' + (gone ? qGone(gone) + '. ' : '') + 'للتراجع اضغط «تراجع»'); render(); }
  } }
  else if (t.id === 'file-quote') { qImport([...t.files]); t.value = ''; }
});
document.addEventListener('click', e => document.querySelectorAll('.qsw .qmenu:not([hidden])').forEach(m => { if (!m.parentElement.contains(e.target)) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } }));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-qact]'); if (!b) return; const a = b.dataset.qact;
  /* الآيفون قد يتجاهل أول فتح بعد إغلاق قائمة الملفات دون اختيار: نفتح حقلًا جديدًا في كل مرة (الاستقبال على مستوى الصفحة فلا يتأثر) */
  if (a === 'pick') { const old = $('#file-quote'), inp = old.cloneNode(); old.replaceWith(inp); inp.click(); }
  else if (a === 'pdf') qPdf();
  else if (a === 'xlsx') qXlsx();
  else if (a === 'dl') dlOpen('q');
  else if (a === 'print') qPrint();
  else if (a === 'wa' || a === 'wan') qWaOpen(a === 'wan');
  else if (a === 'qmode') { const v = b.dataset.v === 'cust' ? 'cust' : 'gen'; if ((Q.mode === 'cust' ? 'cust' : 'gen') === v) return; qSwitch(v); qSave(); render(); }
  else if (a === 'apv') apvOpen(false);
  else if (a === 'apvb') apvOpen(true);
  else if (a === 'dlreset') { DLS = null; qRefresh(); }
  else if (a === 'pvfloat') qpvOpen();
  else if (a === 'pfold') { return; Q.pfold = !Q.pfold; const l = $('#qpaper'); if (l) { l.hidden = Q.pfold; if (!Q.pfold) qFit(); } b.classList.toggle('shut', Q.pfold); b.setAttribute('aria-expanded', Q.pfold ? 'false' : 'true'); b.title = Q.pfold ? 'فتح المعاينة' : 'طي المعاينة'; qSave(); }
  else if (a === 'sort') { const m = $('#q-smenu'); if (m) { m.hidden = !m.hidden; b.setAttribute('aria-expanded', m.hidden ? 'false' : 'true'); m.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === Q.sortKey)); } }
  else if (a === 'tags') { const m = $('#q-tmenu'); if (m) { if (m.hidden) m.innerHTML = qTagMenu(); m.hidden = !m.hidden; b.setAttribute('aria-expanded', m.hidden ? 'false' : 'true'); } }
  else if (a === 'tagf') { qUnfold(); const m = $('#q-tmenu'); if (m) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } qTagSet(b.dataset.k); $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); }
  else if (a === 'sortby') {
    const m = $('#q-smenu'); if (m) m.hidden = true; const sb = document.querySelector('.qsort'); if (sb) sb.setAttribute('aria-expanded', 'false');
    if (Q.items.length < 2) { toast('لا توجد أصناف كافية للترتيب'); return; }
    const k = b.dataset.k; qSnap(); qSortItems(k);
    qUnfold(); $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); qSave(); toast('رُتّبت الأصناف: ' + b.textContent + '. للتراجع اضغط «تراجع».');
  }
  else if (a === 'fold') { Q.fold = !Q.fold; const l = $('#q-list'); if (l) l.hidden = Q.fold; b.classList.toggle('shut', Q.fold); b.setAttribute('aria-expanded', Q.fold ? 'false' : 'true'); b.title = Q.fold ? 'فتح القائمة' : 'طي القائمة'; if (!Q.fold) qGrowAll(); qSave(); }
  else if (a === 'addend') qAddEnd();
  else if (a === 'write') qwOpen();
  else if (a === 'autop') {
    const todo = Q.items.filter(i => !(+i.price > 0)); if (!todo.length) { toast('لا توجد أصناف بلا سعر.'); return; }
    qSnap(); const pl = stkPlan(todo.map(i => ({ no: i.no, br: i.brand === 'n' || i.brand === 't' ? i.brand : '', qty: i.qty }))); let n = 0;
    todo.forEach((i, ix) => { const r = pl.map.get(ix); if (r) { i.price = r.price; n++; } });
    $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); qSave();
    toast(!n ? 'تعذر التسعير: لا توجد تكلفة لهذه الأصناف في المخزون.' : 'سُعّر ' + n + ' صنف. ' + stkSumTxt(pl.sum) + (todo.length - n ? '. تعذر ' + (todo.length - n) + ' لعدم وجود تكلفتها' : '') + '. للتراجع اضغط «تراجع».');
  }
  else if (a === 'all' || a === 'none') { qShown().forEach(i => { i.on = a === 'all'; }); /* المعروض فقط: ما طابق البحث والوسم */ $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); }
  else if (a === 'numfill') qcOpen();
  else if (a === 'noqty') { const off = qNoQtyFlip(); qSave(); if (Q.gen) render(); else qRefresh(); toast(off ? 'أُزيلت الكمية من العرض' : 'تظهر الكمية في العرض'); }
  else if (a === 'zero') { Q.np = !Q.np; qSave(); qNpApply(); toast(Q.np ? 'أُزيلت الأسعار من العرض' : 'عادت الأسعار إلى العرض'); }
  else if (a === 'clear') { if (!Q.items.length) { toast('لا توجد أصناف لحذفها'); return; } if (b.dataset.armed) { qSnap(); const old = !!qSavedRec() /* عرض محفوظ قيد التعديل: لا يتغير رقمه إلا بزر «عرض جديد» */, ok = qKeep(true), no = Q.no; Q.items = []; Q.q = ''; if (!old) { qCustClear(); if (ok) { Q.no = qNewNo(); Q.rid = ''; Q.date = qToday(); } } render(); toast(old ? 'حُذفت كل الأصناف، ورقم العرض ' + no + ' باقٍ' : ok ? 'حُذفت كل الأصناف وحُفظ العرض ' + no + ' في عروضي، ورقم العرض الجديد ' + Q.no : 'حُذفت كل الأصناف'); } else { b.dataset.armed = '1'; b.textContent = 'اضغط مرة أخرى لحذف ' + Q.items.length + ' صنف'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'حذف كل الأصناف'; }, 3000); } }
  else if (a === 'del') {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'تأكيد؟'; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; b.textContent = 'حذف'; } }, 3000); return; }
    const id = b.closest('tr').dataset.id; qSnap(); Q.items = Q.items.filter(x => x.id !== id); $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); toast('حُذف الصنف. يمكنك التراجع بزر «تراجع»');
  }
  else if (a === 'undo') { const u = qUndo.pop(); if (!u) { toast('لا يوجد ما يُتراجع عنه'); return; } Q.items = u.items; Q.no = u.no; Q.rid = u.rid; Q.date = u.date; Q.sortKey = u.sk; Q.sheets = u.sh; if (u.meta) Object.assign(Q, u.meta); Q.q = ''; qwLearn(); render(); toast('تم التراجع عن آخر إضافة أو حذف'); }
  else if (a === 'new' && !b.dataset.armed && qDirty()) { if (qKeep()) toast('حُفظ العرض ' + Q.no + ' في عروضي', 'ok'); render(); }
  else if (a === 'new') { if (!Q.items.some(i => String(i.desc).trim()) && !qSavedRec()) { toast('أضف أصنافًا إلى العرض الحالي أولًا، ثم ابدأ عرضًا جديدًا'); return; } if (b.dataset.armed) { const ok = qKeep(true), old = Q.no; Q.items = []; Q.date = qToday(); Q.no = qNewNo(); Q.rid = ''; Q.q = ''; Q.fold = false; qMonthSync(true); qCustClear(); render(); toast(ok ? 'بدأ عرض جديد وحُفظ العرض السابق ' + old + ' في عروضي' : 'بدأ عرض جديد'); } else { b.dataset.armed = '1'; b.textContent = 'اضغط مرة أخرى للتأكيد'; setTimeout(() => { b.dataset.armed = ''; qNewBtn(); }, 3000); } }
});

let printing = false;
/* طباعة المقارنة: ورقة A4 أفقية مصمَّمة للطباعة (ترويسة، ملخص، ألوان الموردين، جدول لكل قسم برأس يتكرر في كل صفحة) بدل لقطة من شاشة التطبيق */
function cmpPrintHtml(sel) {
  if (!files.length) return '';
  ui.dls = sel || null; let aoa; try { aoa = exportTable(); } finally { ui.dls = null; }
  const { all } = resultsData(), { cmp, wins, tf, top, avg } = cmpStats(all), sl = aoa.sell, many = files.length > 1, sells = no => sl ? sellOf(no).map(l => `<td class="cpp cpsl">${sellTxt(l)}</td>`).join('') : '';
  const th = (sl ? SELL_COLS.map(x => `<th>بيع ${x}</th>`).join('') : '') + files.map(f => `<th class="cpv" style="--c:${colorOf(f)}">${esc(fileHead(f))}</th>`).join('') + (many ? '<th>الفرق</th><th>الأرخص عند</th>' : '');
  const row = (g, ix) => `<tr><td class="cpn">${ix}</td><td class="cpd">${esc(g.desc)}${g.no ? `<small>${esc(g.no)}</small>` : ''}</td>${sells(g.no)}${files.map(f => { const c = g.cells[f.id]; if (!c) return '<td class="cpp">—</td>'; const best = many && g.count > 1 && c.price === g.min; return `<td class="cpp${best ? ' cpb' : ''}" style="--c:${colorOf(f)}">${nf.format(c.price)}</td>`; }).join('')}${many ? `<td class="cpf">${g.count > 1 ? nf.format(g.diff) + `<small>${g.pct.toFixed(0)}%</small>` : '—'}</td><td class="cpw">${g.count > 1 ? g.best.map(id => { const f = files.find(x => x.id === id); return f ? `<i style="--c:${colorOf(f)}"></i>${esc(f.name)}` : ''; }).join(' ') : ''}</td>` : ''}</tr>`;
  const secs = []; for (let i = 2; i < aoa.length; i++) { const k = aoa.sec ? aoa[i][0] : '', g = aoa.gs[i], last = secs[secs.length - 1]; if (last && last.k === k) last.l.push(g); else secs.push({ k, l: [g] }); }
  const body = secs.map(s => `<section class="cps">${s.k ? `<h3>${esc(s.k)}<span>${s.l.length} صنف</span></h3>` : ''}<table class="cpt"><thead><tr><th class="cpn">#</th><th class="cpd">الصنف</th>${th}</tr></thead><tbody>${s.l.map((g, i) => row(g, i + 1)).join('')}</tbody></table></section>`).join('');
  const lg = files.map(f => `<span class="cpl" style="--c:${colorOf(f)}"><i></i>${esc(f.name)}<b>${(wins[f.id] || 0)}</b></span>`).join('');
  const logo = (document.querySelector('.side .brand') || {}).innerHTML || '';
  return `<header class="cph"><div class="cplg">${logo}</div><div class="cpt1"><h1>مقارنة أسعار ${esc(KIND_AR[page] || '')}</h1><p>${qDate(qToday())} · ${files.length} ${files.length > 10 ? 'ملفًا' : 'ملفات'} · ${aoa.length - 2} صنف</p></div></header>
  ${many ? `<div class="cpk"><div><span>أصناف عند أكثر من شركة</span><b>${cmp.length}</b><small>من ${all.length} صنف</small></div><div><span>الأرخص في أكثر الأصناف</span><b>${tf ? esc(tf.name) : '—'}</b><small>${top ? top[1] + ' صنف' : ''}</small></div><div><span>متوسط الفرق بين أرخص وأغلى سعر</span><b>${avg.toFixed(0)}%</b><small>زيادة عن الأرخص</small></div></div>` : ''}
  <div class="cpg"><span class="cpgt">الموردون${many ? ' وعدد الأصناف الأرخص عندهم' : ''}</span>${lg}</div>${body}
  <p class="cpfn">المربع الملون في الخلية يدل على الأرخص، والفرق هو الزيادة بين أغلى سعر وأرخص سعر للصنف نفسه. الأسعار بالريال السعودي.</p>`;
}
function savePdf(sel) {
  if (window.self !== window.top && !HOSTED) { toast('الطباعة لا تعمل داخل هذه النافذة. افتح الموقع من رابط GitHub ثم اضغط حفظ PDF.'); return; }
  if (printing) return;
  const html = cmpPrintHtml(sel); if (!html) { toast('أضف ملفاً واحداً على الأقل'); return; }
  printing = true; setTimeout(() => { printing = false; }, 8000);
  let el = document.getElementById('cprint'); if (!el) { el = document.createElement('div'); el.id = 'cprint'; document.body.appendChild(el); }
  el.innerHTML = html; document.body.classList.add('cprn');
  const title = document.title; document.title = 'مقارنة الأسعار' + (sel && sel.size === 1 ? ' - ' + dlName([...sel][0]) : '') + ' - ' + new Date().toLocaleDateString('en-CA');
  const done = () => { printing = false; document.title = title; document.body.classList.remove('cprn'); el.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  printSoon(250, 'تعذرت الطباعة هنا. افتح الموقع من رابط GitHub.', () => done());
}
/* ألوان Excel: تحويل لون الشركة (hex أو hsl) إلى RRGGBB، وتفتيحه، واختيار لون النص المناسب */
const xlHex = col => {
  col = String(col || ''); let m = col.match(/^#([0-9a-f]{6})$/i); if (m) return m[1].toUpperCase();
  m = col.match(/hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i); if (!m) return '4DA3FF';
  const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100, q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [h + 1 / 3, h, h - 1 / 3].map(t => Math.round(f(t) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
};
const xlTint = (hex, a) => [0, 2, 4].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * a).toString(16).padStart(2, '0')).join('').toUpperCase();
const xlInk = hex => { const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)); return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? '15181C' : 'FFFFFF'; };
function downloadXlsx() {
  if (!window.XLSX) { toast('تعذر تحميل مكتبة Excel. تأكد من الاتصال بالإنترنت.'); return; }
  const aoa = exportTable(), ws = XLSX.utils.aoa_to_sheet(aoa), n = files.length, L0 = aoa.lead, lastC = L0 + n + 2, FONT = 'Cairo', thin = c => ({ style: 'thin', color: { rgb: c } });
  const w = aoa.sec ? [{ wch: 18 }, { wch: 22 }] : [{ wch: 24 }], isSell = c => aoa.sell && c >= L0 - 2 && c < L0; if (aoa.sell) w.push({ wch: 14 }, { wch: 14 }); for (let i = 0; i < n; i++) w.push({ wch: 15 }); w.push({ wch: 10 }, { wch: 12 }, { wch: 26 });
  ws['!cols'] = w; ws['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 1, c: 0 }, { r: aoa.length - 1, c: lastC }) }; ws['!freeze'] = { xSplit: 0, ySplit: 2 };
    ws['!rows'] = [{ hpt: 24 }, { hpt: 20 }];
  const put = (r, c, sty, z) => { const ref = XLSX.utils.encode_cell({ r, c }); let x = ws[ref]; if (!x) x = ws[ref] = { t: 's', v: '' }; x.s = sty; if (z && typeof x.v === 'number') x.z = z; };
  const cen = { horizontal: 'center', vertical: 'center', wrapText: true }, bd = { bottom: thin('E1E4E8') };
  const base = { font: { name: FONT, sz: 10, color: { rgb: '15181C' } }, alignment: cen, border: bd };
  const cols = files.map(f => xlHex(colorOf(f)));
  for (let c = 0; c <= lastC; c++) { /* صف أسماء الشركات: اسم الشركة فوق عمود السعر */
    const k = c >= L0 && c < L0 + n ? c - L0 : -1, hex = k >= 0 ? cols[k] : '2B3036';
    put(0, c, { font: { name: FONT, sz: 12, bold: true, color: { rgb: k >= 0 ? xlInk(hex) : 'FFFFFF' } }, fill: { fgColor: { rgb: hex } }, alignment: cen, border: { bottom: thin('FFFFFF')} });
    const h2 = k >= 0 ? xlTint(hex, .35) : 'E8EBEE';
    put(1, c, { font: { name: FONT, sz: 10, bold: true, color: { rgb: '15181C' } }, fill: { fgColor: { rgb: h2 } }, alignment: cen, border: { bottom: thin('9AA1A9') } });
  }
  for (let r = 2; r < aoa.length; r++) {
    const g = aoa.gs[r], zebra = r % 2 ? 'F7F8FA' : 'FFFFFF';
    for (let c = 0; c <= lastC; c++) {
      const k = c >= L0 && c < L0 + n ? c - L0 : -1, isPrice = k >= 0, sty = JSON.parse(JSON.stringify(base));
      sty.fill = { fgColor: { rgb: k >= 0 ? xlTint(cols[k], isPrice ? .16 : .08) : zebra } };
      if (isPrice && g) {
        const cell = g.cells[files[k].id];
        if (cell && g.count > 1 && cell.price === g.min) { sty.fill = { fgColor: { rgb: 'C9F2D4' } }; sty.font = { name: FONT, sz: 10.5, bold: true, color: { rgb: '0B6B2A' } }; } /* الأرخص */
        else if (cell && g.count > 1 && cell.price === g.max) { sty.fill = { fgColor: { rgb: 'FAD4D4' } }; sty.font = { name: FONT, sz: 10, color: { rgb: '9B1C1C' } }; } /* الأغلى */
        else if (cell) sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '15181C' } };
      }
      if (c === lastC) sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '0B6B2A' } };
      if (c < L0) sty.alignment = { ...cen, horizontal: c === 0 && aoa.sec ? 'right' : 'center' };
      if (isSell(c)) { sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '15181C' } }; sty.fill = { fgColor: { rgb: 'FBF1F0' } }; }
      put(r, c, sty, isPrice || c === lastC - 2 ? '#,##0.00' : (c === lastC - 1 ? '0.0' : undefined));
    }
  }
  ws['!views'] = [{ rightToLeft: true }];
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'المقارنة');
  try { xlsxToDl(wb, 'مقارنة-الأسعار' + (ui.dls && ui.dls.size === 1 ? '-' + dlName([...ui.dls][0]) : '') + '.xlsx'); } catch (e) { toast('تعذر التنزيل هنا. جرّب مرة أخرى من رابط GitHub.'); }
}
/* نافذة تنزيل أقسام محددة (المقارنة وعرض السعر) */
function dlOpen(kind) {
  let d = document.getElementById('dl-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'dl-d'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
  let keys;
  if (kind === 'q') { const c = qCatKeys(), m = new Map(); c.sel.forEach(i => { const k = c.key(i); m.set(k, (m.get(k) || 0) + 1); }); keys = [...m.entries()]; }
  else keys = groupCats(resultsData().rows).map(([k, l]) => [k, l.length]);
  keys.sort((a, b) => (a[0] === 'أخرى') - (b[0] === 'أخرى') || dlName(a[0]).localeCompare(dlName(b[0]), 'ar'));
  if (!keys.length) { toast('لا توجد أصناف للتنزيل'); return; }
  const pre = kind === 'q' && DLS ? DLS : null, flat = kind === 'c' && !!ui.flat;
  d.dataset.kind = kind; d.dataset.flat = flat ? '1' : '';
  d.innerHTML = `<div class="h"><b>تنزيل</b><button type="button" class="btn sm" data-dlx="1">إغلاق</button></div><div class="b">
    ${flat ? '<p class="note" style="margin:0">العرض الحالي بلا تقسيم للفئات، فيُنزَّل الملف قائمة واحدة بلا أقسام. اضغط Excel أو PDF.</p>' : `<p class="note" style="margin:0 0 10px">اختر الأقسام.</p>
    <div style="margin-bottom:10px"><button type="button" class="btn link sm" data-dlall="1">تحديد الكل</button> <button type="button" class="btn link sm" data-dlall="0">إلغاء التحديد</button></div>
    <div class="dlk">${keys.map(([k, n]) => `<label class="chk"><input type="checkbox" data-dlk="${esc(k)}" ${!pre || pre.has(k) ? 'checked' : ''}> ${esc(dlName(k))} <span class="mut">(${n})</span></label>`).join('')}</div>`}
  </div>
    <div class="f dla">${kind === 'q' ? '<button type="button" class="btn xls" data-dlgo="qxlsx">Excel</button><button type="button" class="btn pdf" data-dlgo="qpdf">PDF</button><button type="button" class="btn" data-dlgo="qprint">طباعة</button>' : '<button type="button" class="btn xls" data-dlgo="xlsx">Excel</button><button type="button" class="btn pdf" data-dlgo="pdf">PDF</button>'}</div>`;
  d.showModal();
}
/* تنزيل عرض محفوظ في «عروضي» دون فتحه: يُحمَّل مؤقتًا في نموذج عرض السعر، ثم يعود العرض الجاري كما كان بعد انتهاء التنزيل أو إغلاق النافذة */
let QSW = null;
function qSwapEnd() { if (!QSW) return; const b = QSW; QSW = null; Object.keys(Q).forEach(k => delete Q[k]); Object.assign(Q, b.q); DLS = b.dls; }
/* يُحمَّل العرض المحفوظ مؤقتًا في نموذج عرض السعر، وqSwapEnd تُعيد العرض الجاري */
function qSwapIn(f, items) {
  qSwapEnd(); QSW = { q: JSON.parse(JSON.stringify(Q)), dls: DLS, busy: false }; DLS = null;
  const own = /^quote:/.test(f.sig || '') ? f.sig.slice(6) : '', dt = new Date(f.date || Date.now()), p2 = n => String(n).padStart(2, '0');
  Object.assign(Q, { items, no: own, rid: f.id, np: false, month: f.mo !== undefined ? f.mo : Q.month, kind: f.qk || '', na: !!f.na, split: !!f.split, flat: !!f.flat, ...qCustOf(f.cu || {}), nq: qSavedNq(f), mode: f.cu ? 'cust' : 'gen', gen: !f.cu, q: '', date: dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()) });
  qSortItems(QSW.q.sortKey || 'in-asc');
}
function mineDl(id) {
  if (QSW && QSW.busy) return toast('انتظر حتى يكتمل التنزيل');
  const f = saved.find(x => x.id === id); if (!f) return;
  const items = qItemsOf(f);
  if (!items.length) { toast('لا توجد أصناف في هذا العرض'); return; }
  if (f.pn) { if (f.pn === qMe()) qClaim(f.id); toast('لم يصل رقم هذا العرض بعد. تأكد من الاتصال وأعد المحاولة.'); return; }
  qSwapIn(f, items);
  dlOpen('q'); const d = document.getElementById('dl-d');
  if (d && d.open) d.addEventListener('close', () => { if (QSW && !QSW.busy) qSwapEnd(); }, { once: true }); else qSwapEnd();
}
/* تنزيل عدة عروض من «عروضي» دفعة واحدة: عرض واحد ينزل ملفًا، وأكثر من واحد في ملف مضغوط */
async function mineZip(ids, type) {
  if (QSW && QSW.busy) return toast('انتظر حتى يكتمل التنزيل');
  if (ids.length > 1 && !window.JSZip) { toast('تعذر تجهيز الملف المضغوط، أعد المحاولة'); return; }
  const d = document.createElement('dialog'), files = [], used = new Set(), done_ids = []; let stop = false, skip = 0;
  d.id = 'mz-d'; d.innerHTML = '<div class="b"><b id="mz-t" role="status"></b><button type="button" class="btn" id="mz-x">إيقاف</button></div>';
  let done = false; d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => { if (!done) d.showModal(); }); document.body.appendChild(d); d.showModal(); d.querySelector('#mz-x').onclick = e => { stop = true; e.target.disabled = true; e.target.textContent = 'جارٍ الإيقاف'; };
  const keep = (blob, name) => { let nm = name, n = 1; while (used.has(nm)) nm = name.replace(/(\.[^.]+)$/, ' (' + (++n) + ')$1'); used.add(nm); files.push([nm, blob]); };
  try {
    for (let i = 0; i < ids.length && !stop; i++) {
      d.querySelector('#mz-t').textContent = 'جارٍ تجهيز ' + (i + 1) + ' من ' + ids.length;
      const f = saved.find(x => x.id === ids[i]), items = f ? qItemsOf(f) : [];
      /* بلا أصناف أو بلا رقم بعد: لا يُصدَّر */
      if (!items.length || f.pn) { if (f && f.pn === qMe()) qClaim(f.id); skip++; continue; }
      qSwapIn(f, items); QSW.busy = true;
      const had = files.length;
      try { if (type === 'pdf') { const r = await qPdfFile(''); keep(r.blob, r.name); } else await qXlsx(keep); if (files.length > had) done_ids.push(ids[i]); else skip++; }
      catch (e) { skip++; } finally { qSwapEnd(); }
    }
    if (stop) return;
    if (!files.length) { toast('تعذر تجهيز الملفات. تأكد من الاتصال وأعد المحاولة.'); return; }
    if (files.length === 1 && ids.length === 1) await appDl(files[0][1], files[0][0]);
    else {
      d.querySelector('#mz-t').textContent = 'جارٍ ضغط الملفات';
      const zip = new JSZip(); files.forEach(([n, b]) => zip.file(n, b));
      await appDl(await zip.generateAsync({ type: 'blob' }), 'عروض-الأسعار-' + qToday() + '.zip');
    }
    done_ids.forEach(id => MSEL.delete(id)); if (page === 'mine') render(); /* ما لم يُنزَّل يبقى محدَّدًا */
    if (skip) toast('لم يُنزَّل ' + skip + ' من العروض', 'er');
  } catch (e) { toast('تعذر تجهيز الملف المضغوط'); } finally { done = true; d.close(); d.remove(); }
}
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.msel) { t.checked ? MSEL.add(t.dataset.msel) : MSEL.delete(t.dataset.msel); mineSelSync(); }
  else if (t.id === 'msel-all') { mineBoxes().forEach(c => { c.checked = t.checked; t.checked ? MSEL.add(c.dataset.msel) : MSEL.delete(c.dataset.msel); }); mineSelSync(); }
});
/* دمج العروض المحددة في عرض عام جديد: الصنف نفسه بالجودة والسعر نفسهما صف واحد وتُجمع كميته. العروض الأصلية تبقى كما هي، والمسودة الجارية تُحفظ قبلها */
function mineMerge(ids) {
  if (QSW && QSW.busy) return toast('انتظر حتى يكتمل التنزيل');
  const L = ids.map(id => saved.find(x => x.id === id)).filter(Boolean); if (!L.some(f => qItemsOf(f).length)) return toast('لا توجد أصناف في العروض المحددة');
  qSwapEnd(); qSwitch('gen'); if (qDirty()) qKeep(true); /* تعديلات المسودة تُحفظ قبل قراءة العروض المحددة */
  const items = L.flatMap(qItemsOf); qSnapAll(); DLS = null;
  Object.assign(Q, { items: [], sheets: [], no: '', rid: '', date: qToday(), np: false, nq: L.every(f => qSavedNq(f)), na: false, split: false, flat: false, disc: 0, kind: '', q: '' }); qMonthSync(true); qCustClear();
  const { dup } = qPut(items); Q.fold = false; Q.no = qNewNo(); qSave(); MSEL.clear();
  page = 'quote'; try { location.hash = page; } catch (x) { } render(); window.scrollTo(0, 0);
  toast('دُمج ' + L.length + ' عرض: ' + Q.items.length + ' صنف' + (dup ? '، وجُمعت كمية ' + dup : ''), 'ok');
}
document.addEventListener('click', e => { if (e.target.closest('[data-mmerge]')) mineMerge(mineSel()); });
document.addEventListener('click', e => { if (e.target.closest('[data-mclear]')) { MSEL.clear(); render(); } });
document.addEventListener('keydown', e => { const m = e.key === 'Escape' && document.getElementById('q-tmenu'); if (m && !m.hidden) { m.hidden = true; const b = document.querySelector('.qtagf'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } }); /* Esc يقفل قائمة الوسوم */
document.addEventListener('click', e => { const b = e.target.closest('[data-mzip]'); if (b) { const ids = mineSel(); if (ids.length) mineZip(ids, b.dataset.mzip); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-mdl]'); if (b) mineDl(b.dataset.mdl); });
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; const d = document.getElementById('dl-d'); if (!d || !d.contains(t)) return;
  if (t.dataset.dlx) d.close();
  else if (t.dataset.dlall !== undefined) d.querySelectorAll('input[data-dlk]').forEach(c => { c.checked = t.dataset.dlall === '1'; });
  else if (t.dataset.dlgo) {
    const all = [...d.querySelectorAll('input[data-dlk]')], sel = new Set(all.filter(c => c.checked).map(c => c.dataset.dlk));
    const flatMode = d.dataset.flat === '1';
    if (!flatMode && !sel.size) { toast('اختر قسمًا واحدًا على الأقل'); return; }
    const whole = flatMode || sel.size === all.length, go = t.dataset.dlgo; d.close();
    if (go === 'xlsx') { ui.dls = whole ? null : sel; try { downloadXlsx(); } finally { ui.dls = null; } }
    else if (go === 'pdf') savePdf(whole ? null : sel);
    else if (go === 'qxlsx') { DLS = whole ? null : sel; if (QSW) QSW.busy = true; else qRefresh(); Promise.resolve(qXlsx()).catch(() => { }).then(qSwapEnd); }
    else if (go === 'qpdf' || go === 'qprint') {
      DLS = whole ? null : sel; const pr = go === 'qprint';
      if (QSW) { QSW.busy = true; if (pr) { qPrint(); QSW.pr = 1; /* يُستعاد العرض الجاري عند انتهاء الطباعة */ } else qPdf().then(qSwapEnd); }
      else { qRefresh(); setTimeout(pr ? qPrint : qPdf, 50); }
    }
  }
});
/* تنزيل عرض السعر الحالي بصيغة Excel (الأقسام المختارة فقط إن حُدّدت) */
/* رأس ورقة العرض (الشعارات واسم الشركة) صورة واحدة مطابقة لنسخة PDF تُوضع أعلى ملف Excel؛ وإن تعذّر الالتقاط تُستعمل الشعارات منفصلة */
async function qHdrImg() {
  let st, host;
  try {
    await pdfLibs(); st = qPrintStyle(true); host = document.createElement('div'); host.id = 'qpdf-host'; /* تنسيق الطباعة محصور في المضيف المخفي: لا تتغير الشاشة أثناء التجهيز */ host.className = 'qpaper'; host.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + qPageW() + 'mm;padding:0;background:#fff;box-shadow:none;max-width:none';
    host.innerHTML = qDataImgs(qPaper()); document.body.appendChild(host);
    const el = host.querySelector('.qh'); if (!el) return null;
    await Promise.all([...el.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0));
    const cv = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, onclone: d => { d.body.classList.add('pq'); pdfCloneClean(d, true); } }); /* صنف الطباعة على النسخة المصوَّرة وحدها */
    return { url: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
  } catch (e) { return null; }
  finally { if (host) host.remove(); if (st) st.remove(); }
}
async function qXlsx(out) {
  const noQ = qNoQty(), np = !!Q.np; /* السعر المُزال من الورقة لا يُكتب في الملف أيضًا */
  /* أعمدة ما بعد الاسم: الكمية ثم السعر ثم المجموع، بحسب ما أُزيل */
  const vc = (q, p, t) => [...(noQ ? [] : [q]), ...(np ? [] : [p, ...(noQ ? [] : t)])]; /* بلا كمية: لا عمود مجموع، فالسعر يكفي */
  if (!window.XLSX) { toast('تعذر تحميل مكتبة Excel. تأكد من الاتصال بالإنترنت.'); return; }
  const { sel } = qTotals(); if (!sel.length) { toast('أضف صنفاً واحداً على الأقل إلى العرض'); return; }
  if (!QSW) qKeep(true); if (qAfterNo(qXlsx)) return;
  if (!out && sel.length > 150) { toast('جارٍ تجهيز ملف Excel…'); await new Promise(r => setTimeout(r, 60)); } /* العرض الكبير يأخذ ثوانيَ: تظهر الرسالة قبل أن ينشغل الجهاز */
  /* تصميم الملف كورقة العرض: عنوان أحمر، شريط بيانات رمادي، رأس جدول أسود، شريط نيسان (أسود) وتويوتا (أحمر)، أقسام وردية، وصفوف متبادلة اللون */
  const hasBrand = false /* عمود الماركة ملغى من عرض السعر */, nc = 2 + (hasBrand ? 1 : 0) + vc(1, 1, QV_COLS).length, aoa = [], merges = [], kinds = [];
  const COLW = [24, 60, ...(hasBrand ? [16] : []), ...vc(10, 13, [14])], totPx = COLW.reduce((a, c) => a + Math.round(c * 7 + 5), 0);
  const HD = await qHdrImg(), hdH = HD ? Math.round((totPx - 20) * HD.h / HD.w) : 0;
  const FONT = 'Cairo', thin = c => ({ style: 'thin', color: { rgb: c } });
  const push = (row, kind, h) => { aoa.push(row); kinds.push([kind, h || 0]); };
  const one = (t, kind, h) => { push([t, ...Array(nc - 1).fill('')], kind, h); merges.push({ s: { r: aoa.length - 1, c: 0 }, e: { r: aoa.length - 1, c: nc - 1 } }); };
  one('', 'logo', HD ? Math.round(hdH * 0.75) + 8 : 58);
  if (!HD) one(coIsDef(CO) ? 'شركة أصول القطع  -  OSOUL PARTS CO.' : CO.pub, 'co', 26);
  one(Q.na && !qForCust() ? '★  وصل حديثًا  ★' : qTitle(), 'title', 24);
  if (!Q.na) one('PRICE QUOTATION', 'sub', 16);
  if (qKind()) one(QKIND[qKind()] + '  -  ' + ({ nissan: 'NISSAN', toyota: 'TOYOTA', mixed: 'NISSAN & TOYOTA' }[qKind()]), 'kd', 20);
  one((qShownNo() ? qNoLbl() + ': ' + qShownNo() + '      ' : '') + 'التاريخ: ' + qDate(Q.date) + (+Q.valid > 0 ? '      صالح حتى: ' + qDate(qEnd()) : ''), 'meta', 22);
  push(Array(nc).fill(''), 'gap', 6);
  push(['رقم الصنف', 'اسم الصنف', ...(hasBrand ? ['الماركة'] : []), ...vc('الكمية', 'السعر', QV_COLS)], 'hdr', 22);
  const hdrRow = aoa.length - 1;
  qSections(sel).forEach(sc => {
    if (sc.banner) one(sc.banner[0] + '   ' + sc.banner[1], 'b-' + sc.kind, 22);
    sc.cats.forEach(([nm, list]) => {
      if (nm) one(nm, 'cat', 18);
      list.forEach((i, n) => { const q = +i.qty || 0, pr = +i.price || 0; push([i.no || '', i.desc, ...(hasBrand ? [i.brand || ''] : []), ...vc(q, pr || '', [(qAmt(i) || [''])[0]])], 'it' + (n % 2), 0); });
    });
  });
  { const m = qSum(sel); if (m) { push(Array(nc).fill(''), 'gap', 6); m.forEach(([l, v], k) => { push([l, ...Array(nc - 2).fill(''), v], k === 2 ? 'totg' : 'tot', 20); merges.push({ s: { r: aoa.length - 1, c: 0 }, e: { r: aoa.length - 1, c: nc - 2 } }); }); } }
  push(Array(nc).fill(''), 'gap', 8);
  { const C = qcoGet(); if (C.addr) one(C.addr, 'foot', 18); if (C.rows.length) one(C.rows.map(([i, l, v]) => l + ': ' + v).join('   •   '), 'foot', 30); }
  const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!merges'] = merges;
  ws['!cols'] = COLW.map(wch => ({ wch }));
  ws['!rows'] = kinds.map(([, h]) => (h ? { hpt: h } : {}));
  const numFrom = 2 + (hasBrand ? 1 : 0);
  const ST = {
    logo: { fill: { fgColor: { rgb: 'FFFFFF' } } },
    co: { font: { name: FONT, sz: 15, bold: true, color: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    title: { font: { name: FONT, sz: 14, bold: true, color: { rgb: 'C52B22' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    sub: { font: { name: FONT, sz: 9, color: { rgb: '7A828A' } }, alignment: { horizontal: 'center' } },
    kd: { font: { name: FONT, sz: 11, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    meta: { font: { name: FONT, sz: 10, color: { rgb: '3A4047' } }, fill: { fgColor: { rgb: 'F7F8F9' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: { top: thin('DFE2E6'), bottom: thin('DFE2E6'), left: thin('DFE2E6'), right: thin('DFE2E6') } },
    hdr: { font: { name: FONT, sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    'b-nissan': { font: { name: FONT, sz: 12, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    'b-toyota': { font: { name: FONT, sz: 12, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'A8221A' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    cat: { font: { name: FONT, sz: 10.5, bold: true, color: { rgb: 'A8221A' } }, fill: { fgColor: { rgb: 'F8DEDB' } }, alignment: { horizontal: 'right', vertical: 'center' }, border: { right: { style: 'thick', color: { rgb: 'C52B22' } }, bottom: thin('ECB9B4') } },
    it0: { font: { name: FONT, sz: 10, color: { rgb: '15181C' } }, fill: { fgColor: { rgb: 'FFFFFF' } }, border: { bottom: thin('E6E8EB') }, alignment: { vertical: 'center', wrapText: true } },
    it1: { font: { name: FONT, sz: 10, color: { rgb: '15181C' } }, fill: { fgColor: { rgb: 'E8EBEE' } }, border: { bottom: thin('E6E8EB') }, alignment: { vertical: 'center', wrapText: true } },
    tot: { font: { name: FONT, sz: 10.5, bold: true, color: { rgb: '15181C' } }, border: { bottom: thin('E6E8EB') }, alignment: { horizontal: 'left', vertical: 'center' } },
    totg: { font: { name: FONT, sz: 11.5, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C52B22' } }, alignment: { horizontal: 'left', vertical: 'center' } },
    foot: { font: { name: FONT, sz: 9, color: { rgb: '3A4047' } }, fill: { fgColor: { rgb: 'F2F3F5' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } }
  };
  kinds.forEach(([k], r) => { const base = ST[k]; if (!base) return;
    for (let c = 0; c < nc; c++) { const ref = XLSX.utils.encode_cell({ r, c }); let cell = ws[ref]; if (!cell) cell = ws[ref] = { t: 's', v: '' };
      const sty = JSON.parse(JSON.stringify(base));
      if (k === 'it0' || k === 'it1') { if (c >= numFrom || c === 0 && false) sty.alignment = { ...sty.alignment, horizontal: 'center' }; if (c === 0) sty.alignment = { ...sty.alignment, horizontal: 'center' }; if (c >= numFrom && typeof cell.v === 'number') { cell.z = !noQ && c === numFrom ? '0' : '#,##0.00'; if (!np && c === nc - 1) sty.font = { ...sty.font, bold: true }; } }
      if (k.startsWith('tot') && c === nc - 1) { cell.z = '#,##0.00'; sty.alignment = { ...sty.alignment, horizontal: 'center' }; }
      cell.s = sty; } });
  ws['!views'] = [{ rightToLeft: true }]; ws['!freeze'] = { xSplit: 0, ySplit: hdrRow + 1 };
  ws['!pageSetup'] = { orientation: 'portrait', paperSize: 9, fitToWidth: 1, fitToHeight: 0 }; ws['!sheetPr'] = { pageSetUpPr: { fitToPage: true } };
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'عرض السعر');
  const nm = String(qDocTitle()).replace(/[\\/:*?"<>|]/g, '-') + (DLS && DLS.size === 1 ? ' - ' + dlName([...DLS][0]) : '');
  const cw = ws['!cols'].map(c => Math.round(c.wch * 7 + 5));
  await qXlsxSave(wb, nm + '.xlsx', cw, HD, hdH, hdrRow + 1, out);
}
/* الشعارات: مكتبة Excel لا تدعم الصور، فتُضاف إلى الملف الناتج (ملف مضغوط) بعد إنشائه */
async function qXlsxSave(wb, fname, cw, HD, hdH, frz, out) {
  const save = blob => (out || appDl)(blob, fname);
  let buf; try { buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); } catch (e) { toast('تعذر إنشاء الملف.'); return; }
  const plain = () => save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (!window.JSZip) { plain(); return; }
  try {
    const u8 = d => { const b = atob(d.split(',')[1]), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; };
    const dim = a => ({ w: (a[16] << 24 | a[17] << 16 | a[18] << 8 | a[19]) >>> 0, h: (a[20] << 24 | a[21] << 16 | a[22] << 8 | a[23]) >>> 0 });
    const E = 9525, total = cw.reduce((x, y) => x + y, 0); let imgs; const pos = [];
    if (HD) { imgs = [{ a: u8(HD.url), w: total - 20, h: hdH }]; pos[0] = 10; }
    else {
      const H = 52, GAP = 12;
      imgs = (coIsDef(CO) ? [QD.own, QD.fixed.nissan, QD.fixed.toyota, QD.brand] : [CO.logo && CO.logo.startsWith('data:image/png') ? CO.logo : null, QD.fixed.nissan, QD.fixed.toyota].filter(Boolean)).map(d => { const a = u8(d), m = dim(a); return { a, w: Math.round(H * m.w / m.h), h: H }; });
      /* الشعار الرئيسي على اليمين (بداية الورقة RTL) وبقية الشعارات على اليسار */
      pos[0] = 10; let xr = total - 10; for (let k = imgs.length - 1; k >= 1; k--) { xr -= imgs[k].w; pos[k] = xr; xr -= GAP; }
    }
    const place = px => { let c = 0, o = px; while (c < cw.length - 1 && o >= cw[c]) { o -= cw[c]; c++; } return [c, Math.max(0, Math.min(o, cw[c] - 1))]; };
    const zip = await JSZip.loadAsync(buf);
    let anchors = '', rels = '';
    imgs.forEach((im, k) => {
      const [c, o] = place(pos[k]); zip.file('xl/media/logo' + (k + 1) + '.png', im.a);
      rels += `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo${k + 1}.png"/>`;
      anchors += `<xdr:oneCellAnchor><xdr:from><xdr:col>${c}</xdr:col><xdr:colOff>${o * E}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${4 * E}</xdr:rowOff></xdr:from><xdr:ext cx="${im.w * E}" cy="${im.h * E}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k + 2}" name="Logo ${k + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId${k + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${im.w * E}" cy="${im.h * E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`;
    });
    zip.file('xl/drawings/drawing1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' + anchors + '</xdr:wsDr>');
    zip.file('xl/drawings/_rels/drawing1.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + '</Relationships>');
    zip.file('xl/worksheets/_rels/sheet1.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>');
    let sh = await zip.file('xl/worksheets/sheet1.xml').async('string');
    if (!/xmlns:r=/.test(sh)) sh = sh.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ');
    sh = sh.replace('</worksheet>', '<drawing r:id="rId1"/></worksheet>');
    /* تثبيت الصفوف العليا (الشعارات وبيانات العرض وعناوين الأعمدة: رقم الصنف، الوصف، السعر) عند النزول في القائمة */
    if (frz > 0 && !/<pane /.test(sh)) {
      const pane = `<pane ySplit="${frz}" topLeftCell="A${frz + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${frz + 1}" sqref="A${frz + 1}"/>`;
      sh = /<sheetView\b[^>]*\/>/.test(sh) ? sh.replace(/<sheetView\b([^>]*)\/>/, (m, at) => '<sheetView' + at + '>' + pane + '</sheetView>') : sh.replace(/(<sheetView\b[^>]*>)/, '$1' + pane);
    }
    zip.file('xl/worksheets/sheet1.xml', sh);
    let ct = await zip.file('[Content_Types].xml').async('string');
    if (!/Extension="png"/.test(ct)) ct = ct.replace('<Override', '<Default Extension="png" ContentType="image/png"/><Override');
    ct = ct.replace('</Types>', '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>');
    zip.file('[Content_Types].xml', ct);
    save(await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { plain(); }
}
/* ارتفاع الشريط العلوي الثابت (يتغيّر بالمقاس والواجهة)، لتثبت تحته عناوين جدول العرض */
addEventListener('load', () => {
  const bars = [...document.querySelectorAll('.side, .mbar')];
  const set = () => { const b = bars.find(e => e.offsetWidth >= innerWidth * .9 && /sticky|fixed/.test(getComputedStyle(e).position)); document.documentElement.style.setProperty('--topbar', (b ? b.offsetHeight : 0) + 'px'); };
  const o = new ResizeObserver(set); bars.forEach(e => o.observe(e)); addEventListener('resize', set); set();
});
