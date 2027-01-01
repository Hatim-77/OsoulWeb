'use strict';
/* ---------- الأحداث ---------- */
/* الضغط على مربع سعر في المقارنة: خيار لعرض الصنف في العرض الأصلي */
let popEl = null;
const closePop = () => { if (popEl) { popEl.remove(); popEl = null; } };
document.addEventListener('click', e => {
  const cell = e.target.closest('td[data-src]');
  if (e.target.closest('#pop')) return;
  const same = popEl && cell && popEl._cell === cell;
  closePop();
  if (!cell || same) return;
  const [fid, row] = cell.dataset.src.split(':'), f = saved.find(x => x.id === fid); if (!f) return;
  popEl = document.createElement('div'); popEl.id = 'pop'; popEl._cell = cell;
  popEl.innerHTML = `<button class="btn sm primary" type="button">عرضه في عرض «${esc(f.name)}» الأصلي</button>`;
  popEl.firstChild.addEventListener('click', () => { closePop(); openOffer(fid, +row); });
  document.body.appendChild(popEl);
  const r = cell.getBoundingClientRect(), w = popEl.offsetWidth;
  popEl.style.top = Math.min(window.innerHeight - 60, r.bottom + 4) + 'px';
  popEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
window.addEventListener('scroll', closePop, true);
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'acct-in') { lgMode(false); $('#login').showModal(); $('#lg-e').focus(); }
  else if (t.id === 'acct-out') { const sd = document.getElementById('set-d'); if (sd && sd.open) sd.close(); $('#lo-t').textContent = 'هل تريد تسجيل الخروج من حسابك؟ ' + (GATED ? 'ستعود إلى شاشة الدخول، وتبقى عروضك محفوظة في حسابك.' : 'ستتوقف مزامنة عروضك حتى تسجّل الدخول من جديد.'); $('#lo').showModal(); }
  else if (t.dataset.mf) { mineF = t.dataset.mf; render(); }
  else if (t.dataset.open) { const f = page === 'mine' && saved.find(x => x.id === t.dataset.open);
    if (f && qOwnNo(f)) { if (!(Q.rid === f.id && Q.no === qOwnNo(f) && Q.items.length && (Q.mode === 'cust') === !!f.cu)) qOpenOwn(f); /* المفتوح أصلًا لا يُعاد تحميله حتى لا تضيع تعديلاته */
      page = 'quote'; try { location.hash = page; } catch (x) { } render(); window.scrollTo(0, 0); }
    else openOffer(t.dataset.open); }
  else if (t.dataset.page) { page = t.dataset.page; try { location.hash = page; } catch (x) { } render(); window.scrollTo(0, 0); }
  else if (t.id === 'pick') { if (aiBusy) toast('جارٍ قراءة ملف، انتظر انتهاءه'); else $('#file-in').click(); }
  else if (t.id === 'pick-mine') $('#file-mine').click();
  else if (t.id === 'frombtn') hpOpen();
  else if (t.dataset.hpadd) { const f = saved.find(x => x.id === t.dataset.hpadd); if (f) { f.active = true; sync(); save(); render(); hpOpen(); toast('أُضيف «' + f.name + '» إلى المقارنة'); } }
  else if (t.id === 'clear') { if (!files.length) { toast('المقارنة الحالية فارغة، ارفع ملفات العروض لبدء مقارنة'); return; } const c = cmpSnap(files.slice()); files.forEach(f => { f.active = false; }); sync(); save(); render(); if (c) toast('حُفظت المقارنة رقم ' + c.no + ' في «المقارنات السابقة» وأُفرغت الصفحة'); }
  else if (t.dataset.kind) { const f = saved.find(x => x.id === t.dataset.kind); if (f) { f.kind = f.kind === 'toyota' ? 'nissan' : 'toyota'; f.ci = undefined; sync(); save(); render(); toast('نُقل العرض إلى ' + KIND_AR[f.kind]); } }
  else if (t.dataset.del || t.dataset.toggle) { const f = saved.find(x => x.id === (t.dataset.del || t.dataset.toggle)); if (f) { const rm = !!t.dataset.del; f.active = rm ? false : f.active === false; sync(); save(); render(); if (rm) toast('أُزيل العرض من المقارنة', '', { label: 'تراجع', fn: () => { f.active = true; sync(); save(); render(); toast('أُعيد العرض إلى المقارنة'); } }); } }
  else if (t.dataset.rmall) { if (!files.length) return;
    if (armedAll === 'cmp') { const ids = new Set(files.map(f => f.id)); saved = saved.filter(y => !ids.has(y.id)); armedAll = null; sync(); save(); render(); toast('حُذفت كل العروض المعروضة في المقارنة'); }
    else { armedAll = 'cmp'; clearTimeout(armedAllT); armedAllT = setTimeout(() => { armedAll = null; render(); }, 4000); render(); } }
  else if (t.dataset.purgeall) { const k = t.dataset.purgeall, mine = k === 'mine', n = saved.filter(f => !!f.mine === mine).length; if (!n) return;
    if (armedAll === k) { saved = saved.filter(f => !!f.mine !== mine); armedAll = null; sync(); save(); render(); toast(mine ? 'حُذفت كل عروضي' : 'حُذفت كل العروض السابقة'); }
    else { armedAll = k; clearTimeout(armedAllT); armedAllT = setTimeout(() => { armedAll = null; render(); }, 4000); render(); } }
  else if (t.dataset.purge1) { const f = saved.find(x => x.id === t.dataset.purge1); saved = saved.filter(x => x.id !== t.dataset.purge1); sync(); save(); render(); toast('حُذف العرض' + (f ? ' «' + f.name + '»' : '') + ' نهائيًا'); }
  else if (t.dataset.purge) { const id = t.dataset.purge; if (armed === id) { saved = saved.filter(f => f.id !== id); armed = null; sync(); save(); render(); } else { armed = id; clearTimeout(armT); armT = setTimeout(() => { armed = null; render(); }, 4000); render(); } }
  else if (t.dataset.cat !== undefined) { const k = t.dataset.cat; ui.open.has(k) ? ui.open.delete(k) : ui.open.add(k); refreshResults(); }
  else if (t.id === 'catall') { const keys = [...document.querySelectorAll('.cat > button.ch')].map(b => b.dataset.cat); if (ui.open.size >= keys.length) ui.open.clear(); else keys.forEach(k => ui.open.add(k)); refreshResults(); }
  else if (t.id === 'xlsx') downloadXlsx();
  else if (t.id === 'dlbtn') dlOpen('c');
  else if (t.id === 'pdf') savePdf();
});
/* الكتابة تُحدّث الاسم في الذاكرة فوراً، أما الحفظ وإعادة رسم الجداول فبعد توقف الكتابة (لتبقى الكتابة سلسة) */
let nameT = null, nameId = null, qT = null;
function flushName() {
  clearTimeout(nameT); nameT = null; if (!nameId) return;
  const f = saved.find(x => x.id === nameId); nameId = null;
  if (f) { if (!f.mine) names.set(f.sig, (f.name || '').trim()); save(); f.mine ? render() : refreshResults(); }
}
/* بحث بالصورة في صفحة المقارنة: تُقرأ الأرقام من عرض مطبوع أو قطعة، ثم يبحث المستخدم عن أي رقم منها */
function vsDlg(html) { let d = document.getElementById('vs-d'); if (!d) { d = document.createElement('dialog'); d.id = 'vs-d'; d.style.maxWidth = '520px'; d.style.width = '94vw'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-vsx]')) d.close(); }); }
  d.innerHTML = `<div class="h"><b>البحث بالصورة</b><button class="btn sm" type="button" data-vsx="1">إغلاق</button></div><div class="b" style="padding:14px 18px">${html}</div>`; if (!d.open) d.showModal(); return d; }
document.addEventListener('click', e => {
  const b = e.target.closest('#vs-btn,[data-vsn]'); if (!b) return;
  if (b.dataset.vsn !== undefined) { const d = document.getElementById('vs-d'); ui.q = b.dataset.vsn; if (d) d.close(); const q = $('#q'); if (q) q.value = ui.q; refreshResults(); return; }
  visPick(async f => { vsDlg(SKL(2) + '<p class="note">جارٍ قراءة الصورة…</p>');
    try { const it = await visRead(f);
      vsDlg(it.length ? `<p class="note">اضغط الرقم للبحث عنه عند الموردين. راجع الأرقام، فقد تُقرأ الكتابة اليدوية بخطأ في حرف أو رقم.</p><div style="display:flex;flex-direction:column;gap:8px">${it.map(x => `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><b dir="ltr">${esc(x.part)}</b><span class="mut">× ${esc(x.qty || 1)}</span><button class="btn sm" type="button" data-vsn="${esc(x.part)}">بحث</button></div>`).join('')}</div>` : '<p class="note">لم أجد أرقام قطع في الصورة. جرّب صورة أقرب وأوضح.</p>'); }
    catch (er) { vsDlg('<p class="note">' + esc(visErr(er)) + '</p>'); } });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') {
    ui.q = t.value; clearTimeout(qT);
    qT = setTimeout(() => { refreshResults(); const q = $('#q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 180);
  }
  else if (t.dataset.name) { const f = saved.find(x => x.id === t.dataset.name); if (f) { f.name = t.value; nameId = f.id; clearTimeout(nameT); nameT = setTimeout(flushName, 600); } }
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Enter' && t.dataset && t.dataset.name) { e.preventDefault(); flushName(); t.blur(); toast('تم حفظ اسم الشركة'); }
});
document.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.name) flushName(); });
window.addEventListener('pagehide', flushName);
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'file-in') { addFiles([...t.files]); t.value = ''; }
  else if (t.id === 'file-mine') { addFiles([...t.files], true); t.value = ''; }
  else if (t.id === 'sort') { ui.sort = t.value; refreshResults(); }
  else if (t.id === 'single') { ui.single = t.checked; refreshResults(); }
  else if (t.id === 'flat') { ui.flat = t.checked; refreshResults(); }
  else if (t.dataset.col) { const [id, k] = t.dataset.col.split(':'), f = files.find(x => x.id === id); if (f) { f.map[k] = +t.value; save(); render(); } }
  else if (t.dataset.hdr) { const f = files.find(x => x.id === t.dataset.hdr); if (f) { f.hdr = +t.value; save(); render(); } }
});
['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); const d = e.target.closest && e.target.closest('.drop'); if (d && (page === 'quote' || page === 'mine' || isCmp(page))) d.classList.add('over'); })); /* لا يُضاء المربع في صفحة لا تستقبل ملفًا */
['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); document.querySelectorAll('.drop.over').forEach(d => d.classList.remove('over')); if (ev === 'drop' && e.dataTransfer && e.dataTransfer.files.length) dropFiles(e); }));
/* الملف المُفلت يذهب لصفحته: «الملفات» تحفظه كما هو دون قراءة، وعرض السعر والمقارنة تقرآنه، وغيرها تتجاهله */
let dragIn = false; /* سحب بدأ من داخل الصفحة (بطاقة أو صورة معروضة) ليس رفع ملف */
document.addEventListener('dragstart', () => { dragIn = true; });
['dragend', 'pointerdown'].forEach(ev => document.addEventListener(ev, () => { dragIn = false; }));
function dropFiles(e) {
  const f = [...e.dataTransfer.files], own = dragIn; dragIn = false;
  if (own) return;
  if (page === 'quote') qImport(f);
  else if (page === 'vault') { const to = e.target.closest && e.target.closest('[data-f]'); vUpload(f, to ? to.dataset.f : null); } /* المُفلت على مجلد يدخله */
  else if (isCmp(page) || page === 'mine') addFiles(f, page === 'mine');
}

function exportTable() {
  const { rows } = resultsData();
  /* بلا أسماء أصناف: الرقم هو المرجع. الترتيب: القسم ثم رقم الصنف (الأرقام قبل الحروف) */
  const flat = !!ui.flat && !ui.dls, sell = sellOn(), sec = !flat, lead = (sec ? 2 : 1) + (sell ? 2 : 0), head1 = [...Array(lead).fill(''), ...files.map(f => f.name), '', '', ''], head2 = [...(flat ? [] : ['القسم']), 'رقم الصنف', ...(sell ? SELL_COLS : []), ...files.map(() => 'السعر'), 'الفرق', 'نسبة الفرق %', 'الأرخص عند'];
  const aoa = [head1, head2]; aoa.gs = [null, null]; const nk = g => partKey(g.no), pc = new Intl.Collator('en', { numeric: false, sensitivity: 'base' });
  const cmp = (a, b) => { const x = nk(a), y = nk(b); if (!x !== !y) return x ? -1 : 1; const dx = /^\d/.test(x), dy = /^\d/.test(y); if (dx !== dy) return dx ? -1 : 1; return pc.compare(x, y); };
  const put = (k, g) => { aoa.gs.push(g); aoa.push([...(flat ? [] : [dlName(k)]), g.no || '', ...(sell ? sellVals(g.no) : []), ...files.map(f => { const x = g.cells[f.id]; return x ? x.price : ''; }), g.count > 1 ? g.diff : '', g.count > 1 ? +g.pct.toFixed(1) : '', g.count > 1 ? g.best.map(id => (files.find(f => f.id === id) || {}).name || '').join('، ') : '']); };
  if (flat) [...rows].sort(cmp).forEach(g => put('', g)); /* العرض بلا أقسام: قائمة واحدة مرتبة بالرقم وبلا عمود القسم */
  else groupCats(rows).filter(([k]) => !ui.dls || ui.dls.has(k)).sort((a, b) => (a[0] === 'أخرى') - (b[0] === 'أخرى') || dlName(a[0]).localeCompare(dlName(b[0]), 'ar')).forEach(([k, list]) => [...list].sort(cmp).forEach(g => put(k, g)));
  if (sell) head1[lead - 2] = head1[lead - 1] = 'سعر البيع';
  aoa.lead = lead; aoa.sec = sec; aoa.sell = sell; /* lead: الأعمدة قبل الموردين، sec: فيها عمود القسم، sell: فيها عمودا البيع */
  return aoa;
}

/* عجلة الفأرة لا تغيّر كمية ولا سعرًا: الصفحة تتمرر والرقم يبقى. المستمع على الخانة المحددة فقط حتى لا يبطئ التمرير */
function noWheel(e) {
  const t = e.currentTarget; if (e.ctrlKey || t !== document.activeElement) return;
  e.preventDefault();
  let s = t.parentElement;
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && (dy > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 1 : s.scrollTop > 0))) {
    if (s.matches('dialog,.cp-ov')) return; /* داخل نافذة: لا تتحرك الصفحة التي خلفها */
    s = s.parentElement;
  }
  (s || document.scrollingElement).scrollBy(0, dy);
}
document.addEventListener('focusin', e => { if (e.target.matches('input[type=number]')) e.target.addEventListener('wheel', noWheel, { passive: false }); });
