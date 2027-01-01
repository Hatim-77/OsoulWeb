'use strict';
/* ===== المخزون: يُرفع من ملف Excel (لاحقًا من الـ API) ويُربط بالمقارنة وعرض السعر والطلبات ===== */
const STK = { items: [], map: new Map(), loaded: false, loading: false, q: '', b: '', lim: 200, err: '', upd: null, tried: 0 };
const stkOn = () => !!(cloud.sess && cloud.sess.kind !== 'customer' && typeof allowed === 'function' && allowed('stock'));
const stkNf = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
/* ماركة صنف المخزون: التصنيف إن سمّى الماركة، ثم اسم الموديل في اسم الصنف، ثم حرف Y. الخطأ هنا يدمج قطعتين، لأن نيسان تُطابق بأول ٧ خانات */
function stkBrand(it) {
  const cat = it.cat || '', nm = normAr(it.name || ''), t = TOY_W.test(nm), n = NIS_W.test(nm);
  if (/تويوتا|toyota/i.test(cat)) return 't';
  if (/نيسان|nissan/i.test(cat)) return 'n';
  if (t !== n) return t ? 't' : 'n';
  return /^TOY|^Y/i.test(cat) || /^Y/i.test(it.part_no) ? 't' : 'n';
}
function stkKeyAs(no, br) { const c = ctxPage; ctxPage = br === 't' ? 'toyota' : 'nissan'; try { return partKey(no); } finally { ctxPage = c; } }
function stkIndex() {
  STK.one = new Map(STK.items.map(it => [mtNo(it.part_no), it])); STK.map = new Map(); STK.items.forEach(it => { it.br = stkBrand(it); const k = stkKeyAs(it.part_no, it.br); if (!k) return; if (!STK.map.has(k)) STK.map.set(k, []); STK.map.get(k).push(it); });
  STK.upd = STK.items.reduce((m, i) => i.batch > m ? i.batch : m, '') || null;
}
/* الرقم كاملًا بلا حرف البداية ولا لاحقة الجودة: J48560-3S185SACAA ← 485603S185 */
const stkCore = no => { const n = stkNo(no).replace(/^[A-Z]+(?=\d)/, ''); return (n.length > 10 ? n.replace(MT_SUFX, '') : n).slice(0, 10); };
/* يعيد أصناف المخزون المطابقة لرقم قطعة كاملًا (قد يوجد أكثر من جودة: ياباني، ساكا…). near: بقاعدة المقارنة بين الموردين (نيسان أول 7 خانات)، ولا تصلح للمخزون والأسعار والاعتماد لأنها تجمع قطعًا مختلفة */
function stkOf(no, near) {
  if (!STK.loaded || !no) return [];
  const a = STK.map.get(stkKeyAs(no, 'n')) || [], b = STK.map.get(stkKeyAs(no, 't')) || [];
  const l = [...new Set([...a, ...b])]; if (near) return l; const c = stkCore(no); return l.filter(i => stkCore(i.part_no) === c);
}
/* الصنف نفسه برقمه كاملًا؛ وإن كُتب بلا حرف الماركة أو لاحقة الجودة فالصنف الوحيد الذي يحمله، وإلا null */
function stkOne(no) {
  if (!STK.loaded || !no) return null; const n = mtNo(no), it = STK.one.get(n); if (it || n.length < 10) return it || null;
  const L = stkOf(no).filter(x => /^[A-Z]{0,2}\|([A-Z]{2,})?$/.test(mtNo(x.part_no).replace(n, '|'))); return L.length === 1 ? L[0] : null;
}
/* القريب: يتطابق بقاعدة المقارنة لا بالرقم كاملًا. يُعرض على الموظف ليختار، ولا يُحسب في كمية ولا سعر ولا اعتماد */
const stkNear = no => { const own = new Set(stkOf(no)); return stkOf(no, true).filter(x => !own.has(x)); };
const PRC = { n: 0, t: 0, min: 10, loaded: false };
/* سعر السوق: أقل سعر لنفس القطعة بين عروض الموردين المفعّلة في المقارنة (دون «عروضي») */
let MKT = { sig: '', map: null };
function mktMap() {
  const fs = saved.filter(f => !f.mine && f.active !== false), sig = fs.map(f => f.id + ':' + (f.date || 0) + ':' + (f.rows ? f.rows.length : 0)).join('|');
  if (MKT.map && MKT.sig === sig) return MKT.map;
  const m = new Map(), c = ctxPage;
  try { fs.forEach(f => { ctxPage = f.kind === 'toyota' ? 'toyota' : 'nissan'; let l = []; try { l = itemsOf(f); } catch (_) { } l.forEach(it => { if (!(it.price > 0) || !it.no) return; const k = partKey(it.no); if (!k) return; const e = m.get(k) || { min: Infinity, n: 0 }; e.min = Math.min(e.min, it.price); e.n++; m.set(k, e); }); }); } finally { ctxPage = c; }
  MKT = { sig, map: m }; return m;
}
function mktOf(no) {
  const m = mktMap(), a = m.get(stkKeyAs(no, 'n')), b = m.get(stkKeyAs(no, 't')); return a && b ? (a.min <= b.min ? a : b) : (a || b || null);
}
/* السعر المقترح: سعر السوق بحد أدنى «التكلفة + نسبة الربح». يعيد null إن لم تُعرف التكلفة */
function stkPrice(no, br) {
  const l = stkOf(no).filter(i => i.cost != null && +i.cost > 0); if (!l.length) return null;
  const it = l.find(i => !br || i.br === br) || l[0], b = br || it.br, pct = +PRC[b] || 0, floor = Math.round(+it.cost * (1 + pct / 100) * 100) / 100, mk = mktOf(no), minP = Math.round(+it.cost * (1 + (+PRC.min || 0) / 100) * 100) / 100;
  let price = floor, src = 'margin';
  if (mk) { if (mk.min >= floor) { price = Math.round(mk.min * 100) / 100; src = 'market'; } else src = 'floor'; }
  return { cost: +it.cost, price, floor, minP, market: mk ? mk.min : null, src, pct, br: b, has: pct > 0 };
}
/* خطة التسعير: نسبة الربح هدف للماركة ككل (ربح ÷ تكلفة) لا لكل صنف.
   الصنف الذي له سعر سوق يُسعَّر بسعر السوق (وبحد أدنى التكلفة)، والباقي يوازن حتى يبلغ ربح الماركة هدفها
   (لا أقل من النسبة نفسها ولا أكثر من ضعفها). تعيد خريطة بالفهرس وملخصًا لكل ماركة. */
function stkPlan(lines) {
  const out = new Map(), sum = {}, grp = { n: [], t: [] };
  lines.forEach((l, ix) => { const p = stkPrice(l.no, l.br); if (p) grp[p.br].push({ ix, p, q: Math.max(1, +l.qty || 1) }); });
  ['n', 't'].forEach(br => {
    const g = grp[br]; if (!g.length) return; const pct = +PRC[br] || 0;
    let C = 0, M = 0, R = 0; g.forEach(x => { C += x.p.cost * x.q; if (x.p.market != null) { if (x.p.market >= x.p.minP) { x.price = x.p.market; x.src = 'market'; } else { x.price = x.p.minP; x.src = 'floor'; } M += (x.price - x.p.cost) * x.q; } else R += x.p.cost * x.q; });
    const T = C * pct / 100; let m = pct / 100;
    const lo = Math.max(pct, +PRC.min || 0) / 100; if (R > 0) m = Math.min(Math.max((T - M) / R, lo), Math.max(2 * pct / 100, lo));
    let P = M; g.forEach(x => { if (!x.src) { x.price = Math.max(x.p.cost * (1 + m), x.p.minP); x.src = 'balanced'; P += (x.price - x.p.cost) * x.q; } x.price = Math.round(x.price * 100) / 100; out.set(x.ix, { price: x.price, cost: x.p.cost, src: x.src, market: x.p.market }); });
    sum[br] = { target: pct, got: C ? Math.round(P / C * 1000) / 10 : 0 };
  });
  return { map: out, sum };
}
const stkSumTxt = sm => ['n', 't'].filter(b => sm[b]).map(b => (b === 'n' ? 'نيسان' : 'تويوتا') + ': ربح ' + sm[b].got + '% من هدف ' + sm[b].target + '%').join('، ');
/* سطر المخزون داخل الطلب: المتاح والمتبقي بعد الطلب (للطلبات المفتوحة فقط، لأن المكتملة خُصمت من الملف سابقًا) */
function stkOrderLine(no, qty, status) {
  if (!stkOn() || !STK.loaded || !STK.items.length) return '';
  const l = stkOf(no), q = l.reduce((s, i) => s + (+i.qty || 0), 0), open = status !== 'done' && status !== 'canceled';
  if (!l.length) return '<span class="stkb none">المخزون: غير موجود</span>';
  const rest = q - (+qty || 0);
  return `<span class="stkb ${q <= 0 ? 'none' : rest < 0 ? 'low' : 'ok'}" ${stkTip(no)}>المتوفر ${stkNf(q)}${open ? ' · المتبقي بعد الطلب ' + stkNf(rest) : ''}</span>`;
}
function stkBadge(no) {
  if (!stkOn() || !STK.loaded || !STK.items.length || !no) return '';
  const l = stkOf(no), q = l.reduce((s, i) => s + (+i.qty || 0), 0);
  if (!l.length) { const k = stkNear(no).length; return k ? `<span class="stkb low" ${stkTip(no)}>رقم قريب: ${k}</span>` : '<span class="stkb none" title="لا يوجد هذا الصنف في ملف المخزون">المخزون: غير موجود</span>'; }
  return `<span class="stkb ${q <= 0 ? 'none' : q <= 5 ? 'low' : 'ok'}" ${stkTip(no)}>المخزون: ${stkNf(q)}${l.length > 1 ? ' (' + l.length + ' جودات)' : ''}</span>`;
}
/* تفاصيل الكمية: بطاقة بتصميم البرنامج فيها كل صنف طابق الرقم (رقمه واسمه وكميته)، بالضغط أو بمرور المؤشر */
const stkTip = no => `data-stkno="${esc(no)}" role="button" tabindex="0" aria-haspopup="dialog"`;
let stkPopEl = null, stkPopFor = null, stkPopPin = false, stkPopT = 0;
/* داخل أصناف العرض: كل جودة زر يضعها مكان الصنف في نفس السطر وبنفس الكمية، و«تراجع» يعيد السابق */
const stkNo = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
/* سعر الجودة نفسها: سعر بيعها في النظام المحاسبي أولًا، ثم المعروف لنفس رقمها في قاعدة القطع. صفر = غير معروف */
let stkDb = null; /* فهرس قاعدة القطع برقمها: يُبنى مرة واحدة حتى لا يُبحث فيها خطيًا مع كل صف */
function stkSell(x) { const nn = stkNo(x.part_no), a = qdbStock().by.get(nn); if (a && a.price) return +a.price; const l = qdbInit(); if (!stkDb || stkDb.src !== l) { stkDb = { src: l, map: new Map() }; l.forEach(i => { if (i.price > 0 && !stkDb.map.has(i.nn)) stkDb.map.set(i.nn, +i.price); }); } return stkDb.map.get(nn) || 0; }
/* عمودا سعر البيع في جداول المقارنة (بعد اسم الصنف): SA لساكا ومنه «ساكا ياباني»، ثم بقية الجودات ويُكتب نوع كل منها تحت سعره. لا يظهران إن لم يُحمَّل المخزون */
const SELL_COLS = ['SA', 'أخرى'];
const sellOn = () => stkOn() && STK.loaded && STK.items.length > 0;
const sellHead = () => sellOn() ? `<th class="sell" title="سعر بيع ساكا">${SELL_COLS[0]}</th><th class="sell" title="سعر بيع بقية الجودات">${SELL_COLS[1]}</th>` : '';
/* أسعار البيع لرقم: [ساكا، غيرها]. مصدر واحد للجدول وExcel والطباعة */
function sellOf(no) {
  const g = [[], []];
  stkOf(no, true).forEach(i => {
    const price = stkSell(i); if (!price) return;
    const o = originOf({ desc: i.name || '', no: i.part_no }), k = o.startsWith('ساكا') ? 0 : 1, /* «ساكا ياباني» هو ساكا نفسه */
      og = o.replace(/^ساكا\s*/, '').replace(/#JAPAN|#/g, '').trim(), lbl = k ? og : og.replace('ياباني', '').trim();
    const same = g[k].find(x => x.price === price && x.lbl === lbl); /* نفس الجودة بنفس السعر سطر واحد */
    if (same) same.no += ' · ' + i.part_no; else g[k].push({ price, lbl, no: i.part_no });
  });
  g[1].sort((a, b) => (b.lbl === 'ياباني') - (a.lbl === 'ياباني')); /* الياباني أولًا */
  return g;
}
const sellCells = no => !sellOn() ? '' : sellOf(no).map(l => `<td class="sell">${l.length ? l.map(x => `<div title="${esc(x.no)}"><b>${qNum.format(x.price)}</b>${x.lbl ? `<small>${esc(x.lbl)}</small>` : ''}</div>`).join('') : '<span class="mut">—</span>'}</td>`).join('');
/* السعر ونوعه لملفات الطباعة وPDF */
const sellTxt = l => l.length ? l.map(x => `<div>${qNum.format(x.price)}${x.lbl ? `<small style="display:block">${esc(x.lbl)}</small>` : ''}</div>`).join('') : '—';
/* خانتا Excel: السعر الواحد يبقى رقمًا يُحسب عليه ونوعه في تنسيق الخلية، ونص إن تعددت الأسعار */
const sellVals = no => sellOf(no).map(l => !l.length ? '' : l.length === 1 ? { t: 'n', v: l[0].price, z: '#,##0.00' + (l[0].lbl ? ` "${l[0].lbl.replace(/"/g, '')}"` : '') } : l.map(x => qNum.format(x.price) + (x.lbl ? ' ' + x.lbl : '')).join('\n'));
function stkPopUse(rowId, x) {
  const it = Q.items.find(i => String(i.id) === rowId); if (!it || Q.items.some(i => stkNo(i.no) === stkNo(x.part_no))) return;
  const nn = stkNo(x.part_no), hit = qdbInit().find(d => d.nn === nn);
  qSnap(); Object.assign(it, { no: x.part_no, desc: x.name || (hit && hit.desc) || it.desc, price: stkSell(x), on: true /* لا يبقى سعر الجودة السابقة */ });
  stkPopHide(); $('#q-rows').innerHTML = qRows(); qGrowAll(); qRefresh(); toast('استُبدل الصنف. للتراجع اضغط «تراجع»');
}
function stkPopHide() { clearTimeout(stkPopT); if (stkPopEl) stkPopEl.remove(); stkPopEl = stkPopFor = null; stkPopPin = false; }
function stkPopShow(b) {
  stkPopHide(); let l = stkOf(b.dataset.stkno); const near = !l.length; if (near) l = stkNear(b.dataset.stkno); if (!l.length) return;
  const p = document.createElement('div'); p.className = 'stkpop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'تفاصيل المخزون');
  const tr = b.closest('#q-rows tr[data-id]'), has = tr ? new Set(Q.items.map(i => stkNo(i.no))) : null;
  const pick = tr && l.some(i => !has.has(stkNo(i.part_no))); /* الموجود في العرض بلا كلمة، ومكانها محجوز لتبقى الأعمدة على خط واحد */
  p.innerHTML = l.map((i, k) => { const t = tr ? 'button' : 'div', inQ = has && has.has(stkNo(i.part_no)); return `<${t} class="r"${tr ? ` type="button" data-k="${k}"${inQ ? ' disabled' : ''}` : ''}><div><bdi dir="ltr">${esc(i.part_no)}</bdi>${i.name ? `<small>${esc(i.name.replace(/([\u0621-\u064A])(?=\d)|(\d)(?=[\u0621-\u064A])/g, '$& '))}</small>` : ''}</div>${tr ? `<em>المتوفر<b>${stkNf(i.qty)}</b></em><em>السعر<b>${stkSell(i) ? qNum.format(stkSell(i)) : '—'}</b></em>` : `<b>${stkNf(i.qty)}</b>`}${pick ? `<span>${inQ ? '' : 'اختيار'}</span>` : ''}</${t}>`; }).join('');
  if (near) p.insertAdjacentHTML('afterbegin', '<div class="r"><b style="font-size:13px">ليس الرقم نفسه، تأكد قبل الاختيار</b></div>');
  if (tr) p.addEventListener('click', e => { const r = e.target.closest('[data-k]'); if (r) stkPopUse(tr.dataset.id, l[+r.dataset.k]); });
  p.addEventListener('pointerenter', () => clearTimeout(stkPopT)); p.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !stkPopPin) stkPopLater(); });
  (b.closest('dialog') || document.body).appendChild(p); /* داخل النافذة المفتوحة حتى لا تختفي خلفها */
  const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  const x = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)), y = r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6;
  p.style.left = x + 'px'; p.style.top = y + 'px';
  const at = p.getBoundingClientRect(); p.style.left = (x * 2 - at.left) + 'px'; p.style.top = (y * 2 - at.top) + 'px'; /* تصحيح إن كانت النافذة نفسها مُزاحة */
  stkPopEl = p; stkPopFor = b;
}
const stkAt = e => e.target.closest && e.target.closest('[data-stkno]');
document.addEventListener('click', e => {
  const b = stkAt(e);
  if (!b) { if (stkPopEl && !stkPopEl.contains(e.target)) stkPopHide(); return; }
  e.preventDefault(); e.stopPropagation(); /* لا يفعّل الصف أو الزر الذي يحويه */
  if (stkPopFor === b && stkPopPin) stkPopHide(); else { stkPopShow(b); stkPopPin = true; }
}, true);
const stkPopLater = () => { clearTimeout(stkPopT); stkPopT = setTimeout(stkPopHide, 280); }; /* مهلة قصيرة ليصل المؤشر من الشارة إلى البطاقة */
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = stkAt(e); if (!b) return; clearTimeout(stkPopT); if (b !== stkPopFor && !stkPopPin) stkPopShow(b); });
document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && !stkPopPin && stkPopFor && stkAt(e) === stkPopFor && !stkPopFor.contains(e.relatedTarget)) stkPopLater(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stkPopEl) { e.preventDefault(); stkPopHide(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.stkno) { e.preventDefault(); e.target.click(); } }, true);
window.addEventListener('scroll', e => { if (stkPopEl && e.target !== stkPopEl) stkPopHide(); }, { passive: true, capture: true });
async function stkLoad(force) {
  if (!stkOn() || STK.loading || (STK.loaded && !force)) return;
  if (!force && STK.tried && Date.now() - STK.tried < 30000) return;
  STK.loading = true; STK.tried = Date.now(); STK.err = '';
  try {
    if (asStockOk()) { if (AS.loading) await asWait(); if (!AS.loaded) await asLoad(true); if (!AS.loaded) throw new Error('asas'); stkSyncFromAs(); }
    else { const all = []; for (let off = 0; ; off += 1000) { const r = await cloud.http('/rest/v1/stock_items?select=part_no,name,cat,grp,qty,cost,batch&order=part_no&limit=1000&offset=' + off) || []; all.push(...r); if (r.length < 1000) break; }
    STK.items = all; stkIndex(); STK.loaded = true; }
    try { let r; try { r = await cloud.http('/rest/v1/pricing_rules?select=nissan,toyota,min_pct&limit=1') || []; } catch (_) { r = await cloud.http('/rest/v1/pricing_rules?select=nissan,toyota&limit=1') || []; } if (r[0]) { PRC.n = +r[0].nissan || 0; PRC.t = +r[0].toyota || 0; if (r[0].min_pct != null) PRC.min = +r[0].min_pct; } PRC.loaded = true; } catch (_) { PRC.loaded = false; }
  } catch (e) { STK.err = asStockOk() ? 'تعذر تحميل المخزون من أساس.' : e && (e.status === 404 || /stock_items/i.test(e.message || '')) ? 'نفّذ ملف stock.sql في Supabase أولًا.' : 'تعذر تحميل المخزون.'; STK.loaded = false; }
  STK.loading = false;
  if (page === 'stock') { const h = document.getElementById('hist'); if (h) { if (asStockOk()) { h.innerHTML = viewAsasStock(); asFill(); } else { h.innerHTML = viewStock(); stkFill(); } } } else if (STK.loaded && (isCmp(page) || page === 'quote')) render();
}
function stkParse(buf) {
  const wb = XLSX.read(buf, { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]], rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  const H = { part: ['رقم الصنف', 'رقم القطعة'], name: ['اسم الصنف', 'الاسم'], cat: ['التصنيفات', 'التصنيف'], grp: ['المجموعه', 'المجموعة'], qty: ['آخر المدة', 'الكمية', 'الرصيد'], cost: ['التكلفة', 'سعر التكلفة'] };
  const hi = rows.findIndex(r => r.some(c => H.part.includes(String(c).trim())) && r.some(c => H.qty.includes(String(c).trim())));
  if (hi < 0) throw new Error('لم أجد عمودَي «رقم الصنف» و«آخر المدة» في الملف.');
  const col = {}; for (const k in H) col[k] = rows[hi].findIndex(c => H[k].includes(String(c).trim()));
  const out = new Map();
  rows.slice(hi + 1).forEach(r => {
    const no = String(r[col.part] ?? '').trim(), q = Number(r[col.qty]);
    if (!/^[A-Za-z0-9][A-Za-z0-9\-\/ ._]*$/.test(no) || !/[A-Za-z]/.test(no) || /المجموع/.test(String(r[col.name] ?? '')) || !isFinite(q) || r[col.qty] === '') return;
    const c = col.cost >= 0 && r[col.cost] !== '' ? Number(r[col.cost]) : null;
    out.set(no, { part_no: no, name: String(r[col.name] ?? '').trim() || null, cat: col.cat >= 0 ? String(r[col.cat] ?? '').trim() || null : null, grp: col.grp >= 0 ? String(r[col.grp] ?? '').trim() || null : null, qty: q, cost: isFinite(c) ? c : null });
  });
  return [...out.values()];
}
async function stkUpload(file) {
  if (typeof XLSX === 'undefined') { toast('تعذر تحميل مكتبة Excel.'); return; }
  let rows; try { rows = stkParse(await file.arrayBuffer()); } catch (e) { toast(e.message || 'تعذرت قراءة الملف.'); return; }
  if (!rows.length) { toast('لا توجد أصناف صالحة في الملف.'); return; }
  const tq = rows.reduce((s, r) => s + r.qty, 0);
  if (!await uiConfirm('تحديث المخزون', `سيُستبدل المخزون الحالي (${STK.items.length} صنف) بمحتوى الملف: ${rows.length} صنف، وإجمالي الكمية ${stkNf(tq)}.`, 'تحديث')) return;
  const b = document.getElementById('stk-up'); if (b) { b.disabled = true; b.textContent = 'جارٍ الرفع…'; }
  const stamp = new Date().toISOString();
  try {
    for (let i = 0; i < rows.length; i += 200) await cloud.http('/rest/v1/stock_items?on_conflict=user_id,part_no', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 200).map(r => ({ ...r, batch: stamp }))) });
    await cloud.http('/rest/v1/stock_items?batch=lt.' + encodeURIComponent(stamp), { method: 'DELETE' });
    toast('تم تحديث المخزون: ' + rows.length + ' صنف.'); await stkLoad(true); if (page !== 'stock') render();
  } catch (e) { toast('تعذر رفع المخزون. تأكد من تنفيذ stock.sql وأنك المدير.'); if (b) { b.disabled = false; b.textContent = 'تحديث المخزون من ملف'; } }
}
function stkRows() {
  const q = normAr(STK.q || ''), l = STK.items.filter(i => (!STK.b || i.br === STK.b) && (!q || qHas(i.part_no + ' ' + (i.name || '') + ' ' + (i.grp || ''), q)));
  const cost = superOk();
  return { n: l.length, html: l.slice(0, STK.lim).map(i => `<tr><td data-l="رقم الصنف"><span class="no" dir="ltr">${esc(i.part_no)}</span></td><td data-l="الاسم">${esc(i.name || '')}</td><td data-l="المجموعة">${esc((i.grp || '').split('>').pop() || '—')}</td><td data-l="الكمية"><b class="${i.qty <= 0 ? 'stk0' : i.qty <= 5 ? 'stk1' : ''}">${stkNf(i.qty)}</b></td>${cost ? `<td data-l="التكلفة">${i.cost == null ? '—' : stkNf(i.cost)}</td>` : ''}</tr>`).join(''), more: l.length > STK.lim };
}
function stkFill() {
  const t = document.getElementById('stk-body'); if (!t) return; const r = stkRows();
  t.innerHTML = r.html || `<tr><td colspan="5" class="mut">لا توجد أصناف مطابقة.</td></tr>`;
  const m = document.getElementById('stk-more'); if (m) { m.hidden = !r.more; m.textContent = 'عرض المزيد (' + (r.n - STK.lim) + ')'; }
  const c = document.getElementById('stk-cnt'); if (c) c.textContent = r.n + ' صنف';
}
function viewStock() {
  const head = '<h2>المخزون</h2>';
  if (!cloud.sess) return head + '<p class="sub">سجّل الدخول لعرض المخزون.</p>';
  if (!allowed('stock')) return head + '<p class="note">لا تملك صلاحية هذا القسم.</p>';
  if (STK.err) return head + `<p class="note">${esc(STK.err)}</p><button class="btn" data-stk="reload">إعادة المحاولة</button>`;
  if (!STK.loaded) { stkLoad(); return head + '<p class="sub">جارٍ تحميل المخزون…</p>'; }
  const adm = superOk(), tq = STK.items.reduce((s, i) => s + (+i.qty || 0), 0), tc = STK.items.reduce((s, i) => s + (+i.qty || 0) * (+i.cost || 0), 0), low = STK.items.filter(i => i.qty <= 5).length;
  const up = adm ? `<button class="btn primary" id="stk-up" data-stk="pick">تحديث المخزون من ملف</button><input type="file" id="stk-file" accept=".xlsx,.xls,.xlsm,.csv" hidden>` : '';
  if (!STK.items.length) return head + `<div class="drop mini"><p>${adm ? 'لم يُرفع المخزون بعد. ارفع ملف Excel لتقرير المخزون.' : 'لم يُرفع المخزون بعد.'}</p><div>${up}</div></div>`;
  return head + `<p class="sub">كميات الأصناف المتوفرة. آخر تحديث: ${fmtWhen(STK.upd)}.</p>
  <div class="stk-sum"><div><span>عدد الأصناف</span><b>${STK.items.length}</b></div><div><span>إجمالي الكمية</span><b>${stkNf(tq)}</b></div>${adm ? `<div><span>قيمة المخزون (بالتكلفة)</span><b>${stkNf(tc)}</b></div>` : ''}<div><span>أصناف منخفضة (5 فأقل)</span><b>${low}</b></div></div>
  ${adm && PRICING_ON ? `<div class="stk-pr"><b>نسبة الربح للتسعير التلقائي</b><label><span>نيسان %</span><input id="prc-n" type="number" min="0" max="1000" step="0.5" inputmode="decimal" value="${PRC.n || ''}" placeholder="0"></label><label><span>تويوتا %</span><input id="prc-t" type="number" min="0" max="1000" step="0.5" inputmode="decimal" value="${PRC.t || ''}" placeholder="0"></label><label><span>أدنى ربح للصنف %</span><input id="prc-m" type="number" min="0" max="1000" step="0.5" inputmode="decimal" value="${PRC.min}" placeholder="10"></label><button class="btn primary" data-stk="prc">حفظ النسب</button><p class="mut">النسبة هدف لربح الماركة ككل (الربح ÷ التكلفة) لا لكل صنف، ولا يُسعَّر أي صنف بأقل من «أدنى ربح للصنف» فوق تكلفته. يُسعَّر الصنف الذي له سعر في عروض الموردين بسعر السوق، ويوازن التطبيق بقية الأصناف ليبلغ ربح الماركة نسبتك. يُطبَّق بزر «تسعير تلقائي» في الطلب وعرض السعر على الأصناف بلا سعر فقط.</p></div>` : ''}
  <div class="tool"><div class="grow"><input id="stk-q" type="search" placeholder="ابحث برقم الصنف أو الاسم أو المجموعة" autocomplete="off" value="${esc(STK.q)}" aria-label="بحث في المخزون"></div>${up}</div>
  <div class="cp-vw stk-bf" role="group" aria-label="تصفية حسب الماركة">${[['', 'الكل'], ['n', 'نيسان'], ['t', 'تويوتا']].map(x => `<button type="button" data-stk="b" data-v="${x[0]}" class="${STK.b === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <p class="mut" style="margin:8px 2px" id="stk-cnt"></p>
  <div class="tw"><table class="cu-t"><thead><tr><th>رقم الصنف</th><th>الاسم</th><th>المجموعة</th><th>الكمية</th>${adm ? '<th>التكلفة</th>' : ''}</tr></thead><tbody id="stk-body"></tbody></table></div>
  <button class="btn" id="stk-more" data-stk="more" hidden style="margin-top:10px"></button>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-stk]'); if (!t) return; const a = t.dataset.stk;
  if (a === 'pick') { const f = document.getElementById('stk-file'); if (f) f.click(); }
  else if (a === 'b') { STK.b = t.dataset.v; STK.lim = 200; document.querySelectorAll('[data-stk="b"]').forEach(x => x.classList.toggle('on', x === t)); stkFill(); }
  else if (a === 'more') { STK.lim += 300; stkFill(); }
  else if (a === 'prc') stkSavePrc();
  else if (a === 'reload') { STK.tried = 0; STK.err = ''; $('#hist').innerHTML = viewStock(); }
});
async function stkSavePrc() {
  const n = +(document.getElementById('prc-n').value || 0), t = +(document.getElementById('prc-t').value || 0), m = +(document.getElementById('prc-m').value || 0);
  if (!(n >= 0 && n <= 1000 && t >= 0 && t <= 1000 && m >= 0 && m <= 1000)) { toast('نسبة غير صحيحة.'); return; }
  const post = b => cloud.http('/rest/v1/pricing_rules?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ ...b, updated_at: new Date().toISOString() }]) });
  try { await post({ nissan: n, toyota: t, min_pct: m }); PRC.n = n; PRC.t = t; PRC.min = m; PRC.loaded = true; toast('حُفظت نسب الربح.'); }
  catch (e) { try { await post({ nissan: n, toyota: t }); PRC.n = n; PRC.t = t; PRC.min = m; toast('حُفظت النسب. لحفظ «أدنى ربح للصنف» نفّذ ملف pricing-min.sql في Supabase.'); } catch (_) { toast('تعذر الحفظ. نفّذ ملف pricing.sql في Supabase أولًا.'); } }
}
document.addEventListener('input', e => { if (e.target.id === 'stk-q') { STK.q = e.target.value; STK.lim = 200; stkFill(); } });
document.addEventListener('change', e => { if (e.target.id === 'stk-file' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; stkUpload(f); } });
