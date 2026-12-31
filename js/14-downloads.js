'use strict';
/* ===== التنزيلات داخل التطبيق: كل تصدير يُحفظ على الجهاز ويُسجَّل في قائمة التنزيلات (تبقى بين الجلسات في المتصفح)، وما مرّ عليه 30 يومًا يُضغط ويُؤرشف شهريًا لتوفير المساحة ===== */
const DL = { items: [], ready: null, db: null };
const dlSize = b => b < 1024 ? b + ' بايت' : b < 1048576 ? Math.round(b / 1024) + ' ك.ب' : (b / 1048576).toFixed(1) + ' م.ب';
const DL_DAYS = 30;
function dlDb() {
  if (DL.db) return DL.db;
  DL.db = new Promise(res => { try { const r = indexedDB.open('osoul-dl', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
  return DL.db;
}
async function dlPut(x) { const db = await dlDb(); if (!db) return; return new Promise(r => { try { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(x); t.oncomplete = t.onerror = () => r(); } catch (e) { r(); } }); }
async function dlDel(id) { const db = await dlDb(); if (!db) return; return new Promise(r => { try { const t = db.transaction('f', 'readwrite'); t.objectStore('f').delete(id); t.oncomplete = t.onerror = () => r(); } catch (e) { r(); } }); }
async function dlRead() { const db = await dlDb(); if (!db) return []; return new Promise(r => { try { const q = db.transaction('f').objectStore('f').getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); } catch (e) { r([]); } }); }
/* «التنزيلات» لكل شركة وحدها على الجهاز نفسه؛ ما حُفظ قبل هذا الفرز يتبع أول شركة استعملت الجهاز */
const dlOwn = () => lsGet('usool-owner') || '';
async function dlAll() { const own = dlOwn(), first = lsGet('usool-first') || ''; return (await dlRead()).filter(x => !own || (x.own || first) === own); }
/* تطبيق الآيفون المثبّت على الشاشة: التنزيل العادي يفتح الملف فوق البرنامج ثم يعيد تحميله من أوله، فتُستعمل نافذة المشاركة (حفظ في الملفات أو إرسال) */
const dlIosApp = () => navigator.standalone === true && !!navigator.canShare;
function dlShare(x) {
  const f = new File([x.blob], x.name, { type: x.blob.type || 'application/octet-stream' }); if (!navigator.canShare({ files: [f] })) return false;
  navigator.share({ files: [f] }).catch(e => { if (e && e.name === 'NotAllowedError') dlAskShare(x); }); return true;
}
/* تجهيز الملف أطول من مهلة اللمسة التي يشترطها الآيفون: لمسة ثانية تفتح المشاركة */
function dlAskShare(x) {
  let d = document.getElementById('dl-sh'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'dl-sh';
  d.innerHTML = `<div class="h"><b>الملف جاهز</b></div><div class="b" style="display:flex;gap:10px;justify-content:center"><button type="button" class="btn primary" data-sh="go">حفظ أو إرسال</button><button type="button" class="btn" data-sh="no">إغلاق</button></div>`;
  d.addEventListener('click', e => { const b = e.target.closest('[data-sh]'); if (!b) return; if (b.dataset.sh === 'go') dlShare(x); d.close(); });
  d.addEventListener('close', () => d.remove()); document.body.appendChild(d); d.showModal();
}
function dlSaveDevice(x) {
  if (dlIosApp() && dlShare(x)) return;
  const l = document.createElement('a'); l.href = URL.createObjectURL(x.blob); l.download = x.name; l.setAttribute('data-dlx', '1'); document.body.appendChild(l); l.click(); setTimeout(() => { l.remove(); URL.revokeObjectURL(l.href); }, 4000);
}
async function dlInit() {
  if (!DL.ready) DL.ready = (async () => { DL.items = (await dlAll()).sort((a, b) => b.t - a.t); await dlArchive(); dlBadge(); })();
  return DL.ready;
}
async function appDl(blob, name) {
  await dlInit();
  const x = { id: Date.now() * 1000 + Math.floor(Math.random() * 1000), name, blob, size: blob.size, t: Date.now(), isNew: true, own: dlOwn() };
  DL.items.unshift(x); await dlPut(x); dlBadge(true); if (document.getElementById('dl-pop')) dlDraw();
  /* ملفات Excel وPDF: تُحفظ في «التنزيلات» وتُنزَّل على الجهاز مباشرة (باختيار المستخدم)، وزر «حفظ على الجهاز» في الإشعار احتياط إن منع المتصفح التنزيل التلقائي */
  if (/\.(xlsx?|pdf|zip)$/i.test(name)) { toast('الملف جاهز: ' + name, 'ok'); try { dlSaveDevice(x); } catch (e) { } }
  else toast('أُضيف الملف إلى التنزيلات: ' + name);
}
function xlsxToDl(wb, name) { appDl(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); }
/* الأرشفة: ملفات أقدم من 30 يومًا تُجمَّع في ملف مضغوط لكل شهر (أرشيف-سنة-شهر.zip) */
async function dlArchive() {
  if (!window.JSZip) return;
  const lim = Date.now() - DL_DAYS * 864e5, old = DL.items.filter(x => !x.arch && x.t < lim); if (!old.length) return;
  const g = {}; old.forEach(x => { const d = new Date(x.t), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); (g[k] = g[k] || []).push(x); });
  for (const k of Object.keys(g)) {
    try {
      const own = dlOwn(), id = 'a-' + k + (own && own !== lsGet('usool-first') ? '-' + own : ''); let ar = DL.items.find(x => x.id === id), zip = ar ? await JSZip.loadAsync(ar.blob) : new JSZip(), n = ar ? ar.count : 0, orig = ar ? ar.orig : 0;
      for (const x of g[k]) { let nm = x.name; if (zip.file(nm)) nm = nm.replace(/(\.[^.]+)?$/, '-' + x.id + '$1'); zip.file(nm, x.blob); n++; orig += x.size; }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } });
      const na = { id, own, arch: true, name: 'أرشيف-' + k + '.zip', blob, size: blob.size, t: Math.max(...g[k].map(x => x.t)), count: n, orig };
      await dlPut(na); for (const x of g[k]) await dlDel(x.id);
      DL.items = DL.items.filter(x => x.id !== id && !g[k].includes(x)); DL.items.push(na);
    } catch (e) { /* يُعاد المحاولة في المرة القادمة */ }
  }
  DL.items.sort((a, b) => b.t - a.t);
}
function dlBadge(pulse) { const b = document.getElementById('dlb'); if (!b) return; const n = DL.items.filter(x => x.isNew).length, c = b.querySelector('.dlc'); if (c) { c.textContent = n; c.hidden = !n; } if (pulse) { b.classList.remove('pl'); void b.offsetWidth; b.classList.add('pl'); } }
function dlRow(x) {
  const ar = !!x.arch, ic = ar ? 'zip' : /\.xlsx?$/i.test(x.name) ? 'X' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  const sub = ar ? x.count + ' ملفات مؤرشفة · ' + dlSize(x.size) + ' بدل ' + dlSize(x.orig) : dlSize(x.size) + ' · ' + new Date(x.t).toLocaleDateString('en-GB') + ' ' + new Date(x.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<div class="dlr${x.isNew ? ' nw' : ''}"><span class="dli${ar ? ' z' : ic === 'X' ? ' x' : ''}">${ic}</span><div class="dlt"><b>${esc(x.name)}</b><span>${sub}</span></div><button type="button" class="btn sm" data-dl="save" data-id="${x.id}" title="حفظ على الجهاز" aria-label="حفظ على الجهاز"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg></button><button type="button" class="btn link sm" data-dl="del" data-id="${x.id}" aria-label="حذف">✕</button></div>`;
}
function dlDraw() {
  const p = document.getElementById('dl-pop'); if (!p) return;
  const f = DL.items.filter(x => !x.arch), a = DL.items.filter(x => x.arch);
  p.innerHTML = `<div class="dlh"><b>التنزيلات</b>${f.length ? '<button type="button" class="btn link sm" data-dl="clear">مسح الكل</button>' : ''}</div>`
    + (f.length ? f.map(dlRow).join('') : '<p class="mut" style="padding:14px">لا توجد ملفات بعد. تظهر هنا الملفات التي تُصدِّرها.</p>')
    + (a.length ? '<div class="dlh dls"><b>الأرشيف</b><span>تُضغط الملفات الأقدم من 30 يومًا شهريًا</span></div>' + a.map(dlRow).join('') : '');
}
async function dlToggle() {
  let p = document.getElementById('dl-pop'); if (p) { p.remove(); return; }
  await dlInit();
  p = document.createElement('div'); p.id = 'dl-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'التنزيلات'); document.body.appendChild(p); dlDraw();
  const b = document.getElementById('dlb'); if (b) { const r = b.getBoundingClientRect(), w = Math.min(360, innerWidth - 16); p.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; if (r.top > innerHeight / 2) p.style.bottom = (innerHeight - r.top + 8) + 'px'; else p.style.top = (r.bottom + 8) + 'px'; }
  DL.items.forEach(x => { x.isNew = false; }); dlBadge();
}
(function () { const f = document.querySelector('.sidefoot'); if (f && !document.getElementById('dlb')) f.insertAdjacentHTML('afterbegin', '<button type="button" class="gearb ib" id="dlb" data-dl="toggle" title="التنزيلات" aria-label="التنزيلات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19h14"/></svg><span class="dlc" hidden>0</span></button>'); })();
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dl]');
  if (!t) { if (!e.target.closest('#dl-pop,a[data-dlx]')) { const p = document.getElementById('dl-pop'); if (p) p.remove(); } return; }
  const a = t.dataset.dl, id = +t.dataset.id || t.dataset.id;
  if (a === 'toggle') dlToggle();
  else if (a === 'save') { const x = DL.items.find(i => String(i.id) === String(id)); if (x) dlSaveDevice(x); }
  else if (a === 'del') { dlDel(DL.items.find(i => String(i.id) === String(id))?.id); DL.items = DL.items.filter(i => String(i.id) !== String(id)); dlDraw(); }
  else if (a === 'clear') { DL.items.filter(x => !x.arch).forEach(x => dlDel(x.id)); DL.items = DL.items.filter(x => x.arch); dlDraw(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const p = document.getElementById('dl-pop'); if (p) p.remove(); } });
setTimeout(() => { dlInit(); }, 4000);
/* تحميل مكتبتي PDF مسبقًا عند أول دخول إلى «عرض سعر»، فلا ينتظر الزر تنزيلهما */
document.addEventListener('click', function pre(e) { if (e.target.closest('[data-page=quote],[data-hi]')) { setTimeout(() => { try { pdfLibs().catch(() => { }); } catch (x) { } }, 1500); document.removeEventListener('click', pre); } });
