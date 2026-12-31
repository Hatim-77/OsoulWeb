'use strict';
/* ===== PDF حقيقي داخل التطبيق: يُبنى الملف في المتصفح ويُضاف إلى التنزيلات (الصفحات تُلتقط صورًا بالعربية كما تظهر) ===== */
function pdfLoad(urls) { return new Promise((ok, no) => { const t = i => { if (i >= urls.length) { no(new Error('lib')); return; } const s = document.createElement('script'); s.src = urls[i]; s.onload = () => ok(); s.onerror = () => { s.remove(); t(i + 1); }; document.head.appendChild(s); }; t(0); }); }
async function pdfLibs() {
  if (!window.html2canvas) await pdfLoad(['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js']);
  if (!(window.jspdf && window.jspdf.jsPDF)) await pdfLoad(['https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js']);
  if (!window.html2canvas || !(window.jspdf && window.jspdf.jsPDF)) throw new Error('lib');
}
/* عنصر طويل (جدول) يُقطّع إلى صفحات A4 عند حدود الصفوف حتى لا يُشطر صفّ */
async function appPdfEl(el, name, defer) {
  await pdfLibs(); const sc = 2, cv = await html2canvas(el, { scale: sc, backgroundColor: '#ffffff', useCORS: true, logging: false, onclone: d => pdfCloneClean(d, true) });
  const W = cv.width, H = cv.height, ph = Math.floor(W * 297 / 210), top = el.getBoundingClientRect().top, cuts = [...el.querySelectorAll('tr')].map(r => Math.round((r.getBoundingClientRect().bottom - top) * sc)).sort((a, b) => a - b);
  const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }); let y = 0, first = true;
  while (y < H - 2) {
    let end = Math.min(y + ph, H); if (end < H) { const c = cuts.filter(v => v > y + ph * 0.4 && v <= end); if (c.length) end = c[c.length - 1]; }
    const pc = document.createElement('canvas'); pc.width = W; pc.height = end - y; const cx = pc.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, pc.width, pc.height); cx.drawImage(cv, 0, y, W, end - y, 0, 0, W, end - y);
    if (!first) pdf.addPage(); first = false; pdf.addImage(pc.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, (end - y) * 210 / W); y = end;
  }
  const blob = pdf.output('blob'); if (defer) return { blob, name, cv }; await appDl(blob, name);
}
/* صفحات جاهزة (كل عنصر صفحة A4) */
/* نسخة الصفحة التي يلتقطها html2canvas: خلفية بيضاء بلا تدرّج التطبيق ولا إزاحة، فلا يظهر إطار ملوّن حول ورقة العرض */
function pdfCloneClean(d, keepAll) {
  try {
    const st = d.createElement('style'); st.textContent = 'html,body{background:#fff!important;background-image:none!important;margin:0!important;padding:0!important}html::before,html::after,body::before,body::after{display:none!important}';
    d.head.appendChild(st);
    const h = d.getElementById('qpdf-host');
    if (h && !keepAll) { h.style.left = '0'; h.style.top = '0'; [...d.body.children].forEach(c => { if (c !== h && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') c.style.display = 'none'; }); }
  } catch (e) { }
}
/* html2canvas ينسخ الصفحة كلها لكل ورقة؛ نستثني ما لا علاقة له بالورقة المطلوبة (بقية الأوراق وواجهة التطبيق) فيتناسب الوقت مع الورقة نفسها لا مع عدد الأوراق */
const pdfSkip = node => el => { try { if (el === node || el.contains(node) || node.contains(el)) return false; const p = el.parentElement; return p === document.body || p === node.parentElement; } catch (e) { return false; } };
/* التقاط ورقة A4 واحدة. دقة أقل قليلًا فيسرع الالتقاط والملف أصغر، والنص يبقى واضحًا */
const pdfShot = n => html2canvas(n, { scale: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 1.6 : 1.8, backgroundColor: '#ffffff', useCORS: true, logging: false, scrollX: 0, scrollY: 0, windowWidth: 1400, ignoreElements: pdfSkip(n), onclone: d => pdfCloneClean(d) });
async function appPdfPages(nodes, name, defer, land) {
  /* نصًا أولًا (15-pdf-text.js): أسرع وأصغر. وإن تعذّر فالتصوير أدناه */
  const say = n => { const c = document.getElementById('qpdf-cover'); if (c) c.textContent = 'جارٍ تجهيز ملف PDF... صفحة ' + Math.min(n + 1, nodes.length) + ' من ' + nodes.length; };
  try { const blob = await pdfText(nodes, { land, snap: '.qpg>thead,.qpg>tfoot', tick: say, title: [CO.pub, String(name || '').replace(/\.pdf$/i, '')].filter(Boolean).join(' - ') }); if (defer) return { blob, name }; await appDl(blob, name); return; } catch (e) { console.warn('pdfText', e); }
  const PW = land ? 297 : 210, PH = land ? 210 : 297;
  await pdfLibs(); const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: land ? 'landscape' : 'portrait', compress: true });
  /* على الكمبيوتر تُلتقط ورقتان معًا (الجوال ورقة واحدة حفاظًا على الذاكرة)، وتُضاف إلى الملف بترتيبها */
  const par = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 1 : 2;
  const shot = async n => { const cv = await pdfShot(n); return { u: cv.toDataURL('image/jpeg', 0.88), h: Math.min(PH, cv.height * PW / cv.width) }; };
  for (let i = 0; i < nodes.length; i += par) {
    const cv0 = document.getElementById('qpdf-cover'); if (cv0) cv0.textContent = 'جارٍ تجهيز ملف PDF... صفحة ' + Math.min(i + par, nodes.length) + ' من ' + nodes.length;
    await new Promise(r => setTimeout(r, 0));
    const got = await Promise.all(nodes.slice(i, i + par).map(shot));
    got.forEach((g, k) => { if (i + k) pdf.addPage(); pdf.addImage(g.u, 'JPEG', 0, 0, PW, g.h); });
  }
  const blob = pdf.output('blob'); if (defer) return { blob, name }; await appDl(blob, name);
}
/* ترويسة المستندات البيضاء: اسم الشركة وشعارها */
function docHead() { let logo = ''; try { logo = coIsDef(CO) ? (QD.own || '') : (CO.logo || ''); } catch (e) { } return `<div class="hd"><div><b style="font-size:15px">${esc(byCoName())}</b></div>${logo ? `<img src="${esc(logo)}" alt="">` : ''}</div>`; }
/* داخل الصفحة لا في ملف CSS: نسخة html2canvas قد تُلتقط قبل اكتمال الملفات الخارجية */
const DOC_CSS = `.bys.docpg{position:relative;box-sizing:border-box;max-width:none!important;margin:0;padding:38px 38px 30px;border-radius:0;box-shadow:none;overflow:hidden}
.bys.docpg th,.bys.docpg td{text-align:center;overflow-wrap:anywhere;vertical-align:middle}.bys.docpg td.r{text-align:right}.bys.docpg td{font-size:11.5px;line-height:1.6}
.bys.docpg tr.tot td{background:#E8EBEE!important;font-weight:700}
.bys.docpg .pn{position:absolute;bottom:16px;left:0;right:0;text-align:center;font-size:11px;color:#3A4047;direction:ltr}
.bys.docpg td.n{white-space:nowrap;font-size:11px}`;
/* جدول طويل إلى PDF على أوراق A4: تُقاس الصفوف ثم تُوزّع، وتتكرر رؤوس الأعمدة في كل ورقة. o = {title, meta, cols: عروض %, head, rows: [صفوف tr], foot, land} */
async function docTablePdf(o, name) {
  const w = o.land ? 1123 : 794, h = o.land ? 794 : 1123, host = document.createElement('div'); host.id = 'qpdf-host'; host.style.cssText = 'position:absolute;left:-99999px;top:0;direction:rtl;width:' + w + 'px';
  const table = (rows, foot) => `<table><colgroup>${o.cols.map(c => `<col style="width:${c}%">`).join('')}</colgroup><thead>${o.head}</thead><tbody>${rows.join('')}${foot || ''}</tbody></table>`;
  const page = (rows, foot, i, n) => `<div class="bys docpg" style="width:${w}px;height:${h}px">${i ? '' : docHead() + `<h3>${esc(o.title)}</h3><div class="mt">${esc(o.meta)}</div>`}${table(rows, foot)}${n > 1 ? `<div class="pn">${i + 1} / ${n}</div>` : ''}</div>`;
  const st = document.createElement('style'); st.textContent = DOC_CSS; document.head.appendChild(st); document.body.appendChild(host);
  try {
    host.innerHTML = page(o.rows, o.foot, 0, 1).replace(`height:${h}px`, 'height:auto'); if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0));
    const el = host.firstChild, top = el.getBoundingClientRect().top, first = el.querySelector('tbody').getBoundingClientRect().top - top, thH = el.querySelector('thead').getBoundingClientRect().height, hs = [...el.querySelectorAll('tbody tr')].map(r => r.getBoundingClientRect().height), bot = 56, pgs = [[]];
    let y = first; hs.forEach((x, i) => { if (y + x > h - bot && pgs[pgs.length - 1].length) { pgs.push([]); y = 38 + thH; } y += x; pgs[pgs.length - 1].push(i); });
    host.innerHTML = pgs.map((p, i) => page(p.filter(k => k < o.rows.length).map(k => o.rows[k]), o.foot && p.includes(o.rows.length) ? o.foot : '', i, pgs.length)).join('');
    await new Promise(r => setTimeout(r, 60)); await appPdfPages([...host.children], name, false, o.land);
  } finally { host.remove(); st.remove(); }
}
async function byPdf() {
  const el = document.querySelector('#by-ov .bys'); if (!el) return; toast('جارٍ تجهيز ملف PDF...');
  el.style.cssText = innerWidth < 810 ? 'width:794px;max-width:none' : ''; /* بلا تصغير الشاشة أثناء الالتقاط */
  try { await appPdfEl(el, 'قائمة-الشراء-' + byDateS().replace(/[\/\s]/g, '-') + '.pdf'); } catch (e) { toast('تعذر حفظ PDF في التنزيلات، تُفتح الطباعة فقط.'); } finally { byFit(); }
  byDocPrint();
}
/* أوراق العرض A4 مخفية عن الشاشة تحت غطاء، تُمرَّر إلى fn ثم تُزال. يستعملها PDF وصور واتساب */
async function qWithPages(msg, fn) {
  const pages = qPaginate(qPaper()); if (!pages.length) throw new Error('pages');
  const title = qDocTitle(), st = qPrintStyle(!msg); /* كل ما يقرأ العرض يُؤخذ قبل أول انتظار */
  const host = document.createElement('div'); host.id = 'qpdf-host'; host.className = 'qpaper'; host.style.cssText = 'position:absolute;left:-99999px;top:0;width:' + qPageW() + 'mm;padding:0;background:none;box-shadow:none;max-width:none;--qw:' + qPageW() + 'mm'; host.innerHTML = qDataImgs(pages.join(''));
  document.body.appendChild(host); document.body.classList.add('pq'); if (!msg) document.body.classList.add('povl'); /* povl: الواجهة خلف العمل تبقى كما هي */
  /* غطاء بتصميم البرنامج أثناء التجهيز، حتى لا تظهر الورقة على الشاشة */
  const cov = document.createElement('div'); cov.id = 'qpdf-cover'; cov.hidden = !msg; cov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:' + (msg ? 'grid' : 'none') + ';place-items:center;background:var(--panel,#fff);color:var(--ink,#111);font:700 15px Cairo,Arial,sans-serif;direction:rtl'; cov.textContent = msg; document.body.appendChild(cov);
  try { await Promise.all([...host.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0)); await new Promise(r => setTimeout(r, 120)); const nodes = [...host.querySelectorAll('.qpage')]; if (!nodes.length) throw new Error('pages'); return await fn(nodes, cov, title); }
  finally { host.remove(); st.remove(); cov.remove(); document.body.classList.remove('pq'); if (!msg) document.body.classList.remove('povl'); if (typeof qFit === 'function') qFit(); }
}
const qPdfPages = (nodes, cov, title) => appPdfPages(nodes, title.replace(/[\\/:*?"<>|]/g, '-') + '.pdf', true);
const qPdfFile = (msg = 'جارٍ تجهيز ملف PDF...') => qWithPages(msg, qPdfPages); /* msg فارغة: بلا غطاء، والواجهة تبقى مستعملة */
/* ملف الإرسال عبر واتساب: صورة إن كان العرض ورقة واحدة (تُلصق مباشرة)، وPDF واحد إن زاد، لأن المتصفح لا ينسخ إلا صورة واحدة */
const qSendFile = () => qWithPages('جارٍ تجهيز العرض...', async (nodes, cov, title) => { if (nodes.length > 1) return { ...(await qPdfPages(nodes, cov, title)), pages: nodes.length }; await pdfLibs(); const cv = await pdfShot(nodes[0]); return { img: await new Promise(r => cv.toBlob(r, 'image/png')) }; });
function byDocRows() { const all = byShown(), pick = all.filter(r => BY.sel[r.no]); return pick.length ? pick : all; }
const byDateS = () => new Date().toLocaleDateString('en-GB');
function byCoName() { try { return coIsDef(CO) ? 'شركة أصول القطع  -  OSOUL PARTS CO.' : (CO.pub || ''); } catch (e) { return 'شركة أصول القطع'; } }
/* ذيل القائمة: العنوان وبيانات التواصل في سطرين متوازنين فقط */
function byFoot(C) { const t = [C.addr ? esc(C.addr) : ''].concat((C.rows || []).map(([i, l, v]) => esc(l) + ': ' + esc(v))).filter(Boolean), k = Math.ceil(t.length / 2), j = x => x.join(' &nbsp;•&nbsp; '); return t.length > 1 ? '<span>' + j(t.slice(0, k)) + '</span><br><span>' + j(t.slice(k)) + '</span>' : j(t); }
function byDocHtml(rows) {
  let C = { addr: '', rows: [] }; try { C = qcoGet(); } catch (e) { }
  const ai = rows.some(r => BY.ai[r.no]);
  const th = ['رقم الصنف', 'اسم الصنف', 'الكمية', 'المباع', 'يكفي', 'الحالة', 'المطلوب'].concat(ai ? ['رأي بصير'] : []);
  return `<div class="bys">${docHead()}
  <h3>قائمة الشراء المقترحة</h3><div class="mt">التاريخ: ${byDateS()} &nbsp;•&nbsp; عدد الأصناف: ${rows.length} &nbsp;•&nbsp; سرعة البيع محسوبة من آخر ${BY.span} يومًا</div>
  <table><colgroup>${(ai ? [19, 20, 7, 7, 8, 11, 9, 19] : [20, 33, 9, 9, 9, 11, 9]).map(w => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${th.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => { const a = BY.ai[r.no]; return `<tr><td dir="ltr">${esc(r.no)}</td><td style="text-align:right">${esc(r.name)}</td><td><bdi dir="ltr">${stkNf(r.qty)}</bdi>${r.inb ? ' (+' + stkNf(r.inb) + ' في الطريق)' : ''}</td><td>${stkNf(r.sold)}</td><td>${byCov(r)}</td><td><span class="byb ${r.st}">${BY_ST[r.st]}</span></td><td><b>${byQ(r)}</b></td>${ai ? `<td style="text-align:right">${a ? `<span class="byb ${a.tag}">${BY_AI[a.tag]}</span> <span class="rs">${esc(a.reason)}</span>` : 'لم يُقرأ بعد'}</td>` : ''}</tr>`; }).join('')}</tbody></table>
  <div class="ft">${byFoot(C)}</div></div>`;
}
async function byDoc() {
  if (BY.docBusy) return;
  /* القائمة قُرئت من قبل وتغيّر بعضها أو زاد: يُكمل بصير الناقص قبل الورقة */
  const ask = BY.aiBusy ? BY.aiJob : bsrOn() && Object.keys(BY.ai).length && byDocRows().some(r => !BY.ai[r.no]) ? byAi(true) : null;
  if (ask) { BY.docBusy = true; toast('بصير يكمل قراءة الأصناف المتغيرة'); try { await ask; } finally { BY.docBusy = false; } if (page !== 'asas-buy') return; }
  const rows = byDocRows(); if (!rows.length) { toast('لا توجد أصناف للعرض.'); return; }
  byDocClose(); const o = document.createElement('div'); o.id = 'by-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'قائمة الشراء');
  o.innerHTML = `<div class="by-bar"><button class="btn primary" type="button" data-by="doc-pdf">حفظ PDF</button><button class="btn" type="button" data-by="doc-xlsx">ملف Excel</button><button class="btn link" type="button" data-by="doc-close">إغلاق</button></div>` + byDocHtml(rows);
  document.body.appendChild(o); byFit();
}
/* الشاشة الضيقة: الورقة بمقاس A4 نفسه مصغّرة لعرض الشاشة، فلا تتداخل الأعمدة */
function byFit() {
  const o = document.getElementById('by-ov'), el = o && o.querySelector('.bys'); if (!el) return; el.style.cssText = ''; const w = o.clientWidth - 16; if (w >= 794) return;
  const s = w / 794; el.style.cssText = `width:794px;max-width:none;margin:0;transform-origin:top right;transform:scale(${s})`; el.style.marginBottom = -(el.offsetHeight * (1 - s)) + 'px'; el.style.marginLeft = -(794 - w) + 'px';
}
window.addEventListener('resize', byFit);
document.addEventListener('click', e => { const o = document.getElementById('by-ov'); if (o && e.target === o) byDocClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('by-ov')) byDocClose(); });
function byDocClose() { const o = document.getElementById('by-ov'); if (o) o.remove(); const s = document.getElementById('byp-st'); if (s) s.remove(); document.body.classList.remove('byp'); }
function byDocPrint() {
  if (window.self !== window.top && !HOSTED) { toast('الطباعة لا تعمل داخل هذه النافذة. افتح الموقع من رابطه ثم اضغط طباعة.'); return; }
  const st = document.createElement('style'); st.id = 'byp-st'; st.textContent = '@page{size:A4 portrait;margin:10mm}@media print{body.byp>*:not(#by-ov){display:none!important}body.byp #by-ov{position:static!important;background:none!important;overflow:visible!important;padding:0!important}body.byp .by-bar{display:none!important}body.byp .bys{width:auto!important;transform:none!important;box-shadow:none!important;margin:0!important;max-width:none!important;border-radius:0!important}}';
  document.head.appendChild(st); document.body.classList.add('byp');
  const done = () => { document.body.classList.remove('byp'); st.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  printSoon(150, 'تعذرت الطباعة هنا.', () => done());
}
function byXlsx() {
  if (!window.XLSX) { toast('تعذر تحميل مكتبة Excel. تأكد من الاتصال بالإنترنت.'); return; }
  const rows = byDocRows(); if (!rows.length) return;
  const ai = rows.some(r => BY.ai[r.no]), heads = ['رقم الصنف', 'اسم الصنف', 'الكمية الحالية', 'المباع', 'يكفي', 'الحالة', 'الكمية المطلوبة'].concat(ai ? ['رأي بصير', 'السبب'] : []), nc = heads.length;
  const aoa = [], merges = [], kinds = [], FONT = 'Cairo', thin = c => ({ style: 'thin', color: { rgb: c } });
  const push = (row, kind, h) => { aoa.push(row); kinds.push([kind, h || 0]); };
  const one = (t, kind, h) => { push([t, ...Array(nc - 1).fill('')], kind, h); merges.push({ s: { r: aoa.length - 1, c: 0 }, e: { r: aoa.length - 1, c: nc - 1 } }); };
  let C = { addr: '', rows: [] }; try { C = qcoGet(); } catch (e) { }
  one('', 'logo', 58); one(byCoName(), 'co', 26); one('قائمة الشراء المقترحة', 'title', 24); one('PURCHASE LIST', 'sub', 16);
  one('التاريخ: ' + byDateS() + '      عدد الأصناف: ' + rows.length + '      سرعة البيع من آخر ' + BY.span + ' يومًا', 'meta', 22);
  push(Array(nc).fill(''), 'gap', 6); push(heads, 'hdr', 22); const hdrRow = aoa.length - 1;
  rows.forEach((r, n) => { const a = BY.ai[r.no]; push([r.no, r.name + (r.inb ? ' (في الطريق ' + r.inb + ')' : ''), r.qty, r.sold, byCov(r), BY_ST[r.st], byQ(r)].concat(ai ? [a ? BY_AI[a.tag] : '', a ? a.reason : 'لم يُقرأ بعد'] : []), 'it' + (n % 2), 0); });
  push(Array(nc).fill(''), 'gap', 8);
  if (C.addr) one(C.addr, 'foot', 18); if ((C.rows || []).length) one(C.rows.map(([i, l, v]) => l + ': ' + v).join('   •   '), 'foot', 30);
  const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!merges'] = merges;
  ws['!cols'] = [{ wch: 22 }, { wch: 46 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 16 }, { wch: 14 }].concat(ai ? [{ wch: 14 }, { wch: 46 }] : []);
  ws['!rows'] = kinds.map(([, h]) => (h ? { hpt: h } : {}));
  const ST = {
    logo: { fill: { fgColor: { rgb: 'FFFFFF' } } },
    co: { font: { name: FONT, sz: 15, bold: true, color: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    title: { font: { name: FONT, sz: 14, bold: true, color: { rgb: 'C52B22' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    sub: { font: { name: FONT, sz: 9, color: { rgb: '7A828A' } }, alignment: { horizontal: 'center' } },
    meta: { font: { name: FONT, sz: 10, color: { rgb: '3A4047' } }, fill: { fgColor: { rgb: 'F7F8F9' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: { top: thin('DFE2E6'), bottom: thin('DFE2E6'), left: thin('DFE2E6'), right: thin('DFE2E6') } },
    hdr: { font: { name: FONT, sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '15181C' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    it0: { font: { name: FONT, sz: 10, color: { rgb: '15181C' } }, fill: { fgColor: { rgb: 'FFFFFF' } }, border: { bottom: thin('E6E8EB') }, alignment: { vertical: 'center', wrapText: true } },
    it1: { font: { name: FONT, sz: 10, color: { rgb: '15181C' } }, fill: { fgColor: { rgb: 'E8EBEE' } }, border: { bottom: thin('E6E8EB') }, alignment: { vertical: 'center', wrapText: true } },
    foot: { font: { name: FONT, sz: 9, color: { rgb: '3A4047' } }, fill: { fgColor: { rgb: 'F2F3F5' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } }
  }, STC = { e: 'E5484D', c: 'F76B15', w: 'B98100' };
  kinds.forEach(([k], r) => { const base = ST[k]; if (!base) return;
    for (let c = 0; c < nc; c++) { const ref = XLSX.utils.encode_cell({ r, c }); let cell = ws[ref]; if (!cell) cell = ws[ref] = { t: 's', v: '' };
      const sty = JSON.parse(JSON.stringify(base));
      if (k === 'it0' || k === 'it1') { if (c !== 1 && c !== 8) sty.alignment = { ...sty.alignment, horizontal: 'center' }; if (typeof cell.v === 'number') cell.z = '#,##0'; if (c === 6) sty.font = { ...sty.font, bold: true }; if (c === 5) { const rr = rows[r - hdrRow - 1]; if (rr) sty.font = { ...sty.font, bold: true, color: { rgb: STC[rr.st] } }; } }
      cell.s = sty; } });
  ws['!views'] = [{ rightToLeft: true }]; ws['!freeze'] = { xSplit: 0, ySplit: hdrRow + 1 };
  ws['!pageSetup'] = { orientation: 'portrait', paperSize: 9, fitToWidth: 1, fitToHeight: 0 }; ws['!sheetPr'] = { pageSetUpPr: { fitToPage: true } };
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'قائمة الشراء');
  qXlsxSave(wb, 'قائمة الشراء ' + new Date().toISOString().slice(0, 10) + '.xlsx', ws['!cols'].map(c => Math.round(c.wch * 7 + 5)));
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-by]'); if (!t) return; const a = t.dataset.by, v = t.dataset.v;
  if (a === 'reload') { BY.sold = null; BY.err = ''; BY.force = true; byRedraw(); }
  else if (a === 'days') { BY.days = +v; BY.sold = null; byRedraw(); }
  else if (a === 'cover' || a === 'target') { BY[a] = +v; byRedraw(); }
  else if (a === 'f') { BY.f = v; byRedraw(); }
  else if (a === 'ai') byAi();
  else if (a === 'export') byDoc();
  else if (a === 'doc-pdf') byPdf();
  else if (a === 'doc-print') byDocPrint();
  else if (a === 'doc-xlsx') byXlsx();
  else if (a === 'doc-close') byDocClose();
});
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.dataset) return;
  if (t.id === 'by-q') { BY.q = t.value; byFill(); }
  else if (t.dataset.byk === 'qty') { BY.qty[t.dataset.no] = Math.max(0, Math.round(+t.value || 0)); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.byk === 'sel') { BY.sel[t.dataset.no] = t.checked; }
  else if (t.dataset.byk === 'all') { byShown().forEach(r => { BY.sel[r.no] = t.checked; }); byFill(); }
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-as]'); if (!t) return; const a = t.dataset.as;
  if (a === 'inb') { inbOpen(); return; }
  if (a === 'reload') { if (AS.loaded && !AS.err) { asRefresh(); return; } AS.loaded = false; AS.err = ''; if (page === 'asas-stock' || page === 'stock') $('#hist').innerHTML = viewAsasStock(); }
  else if (a === 'f') { AS.f = t.dataset.v; AS.lim = 200; document.querySelectorAll('[data-as="f"]').forEach(x => x.classList.toggle('on', x === t)); asFill(); }
  else if (a === 'more') { AS.lim += 300; asFill(); }
});
document.addEventListener('input', e => { if (e.target.id === 'as-q') { AS.q = e.target.value; AS.lim = 200; asFill(); } });

