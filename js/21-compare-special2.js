/* ---------- المقارنة الخاصة: أصناف تختارها بنفسك وتقارن أسعارها عند الشركات الفعّالة ---------- */
{
  const CCK = 'usool-cc', MAXN = 400;
  /* لكل قسم عدة مقارنات مسمّاة: { cur: معرّف المقارنة الحالية, lists: [{ id, name, items }] } */
  const freeName = ls => { let i = 1; while (ls.some(l => l.name === 'مقارنة ' + i)) i++; return 'مقارنة ' + i; };
  const normS = o => { if (Array.isArray(o)) o = { lists: [{ id: uid(), name: 'مقارنة 1', items: o }] }; if (!o || !Array.isArray(o.lists) || !o.lists.length) o = { lists: [{ id: uid(), name: 'مقارنة 1', items: [] }] }; o.lists.forEach(l => { if (!l.id) l.id = uid(); if (!Array.isArray(l.items)) l.items = []; if (!l.name) l.name = 'مقارنة'; }); o.lists.forEach((l, i) => { if (/^مقارنة \d+$/.test(l.name) && o.lists.findIndex(x => x.name === l.name) < i) l.name = freeName(o.lists); }); if (!o.lists.some(l => l.id === o.cur)) o.cur = o.lists[0].id; return o; };
  let CC = {}, v0 = {}; try { v0 = JSON.parse(localStorage.getItem(CCK) || 'null') || {}; } catch (_) { }
  CC.nissan = normS(v0.nissan); CC.toyota = normS(v0.toyota); CC.all = normS(v0.all);
  const ccSave = () => { try { localStorage.setItem(CCK, JSON.stringify(CC)); } catch (_) { } };
  /* المقارنة الخاصة تُحفظ في «المقارنات السابقة» بالطريقة نفسها، وتُميَّز بأنها خاصة */
  const ccFiles = k => k === 'toyota' ? filesT : k === 'all' ? filesA : filesN;
  const ccSnap = l => {
    if (!l || !l.items.length) return; const ids = l.items.map(x => x.id), ex = cmpLive().find(c => c.priv && cmpSame((c.items || []).map(x => x.id), ids)); if (ex) return ex.no;
    const n = cmpNext(); cmps.push({ id: uid(), no: n, priv: true, by: cmpBy(), fids: ccFiles(kind).map(f => f.id), name: 'مقارنة خاصة رقم ' + n + ' — ' + KIND_AR[kind], lname: l.name, date: Date.now(), kind, items: l.items.map(x => ({ ...x })), note: '', upd: Date.now() }); cmpPut(); return n;
  };
  window.ccOpenWith = c => {
    const k = ['nissan', 'toyota', 'all'].includes(c.kind) ? c.kind : 'nissan', st = CC[k];
    if (st.lists.length >= 20) { toast('بلغت حد المقارنات الخاصة (20)، احذف إحداها أولًا'); return; }
    const l = { id: uid(), name: String(c.lname || 'مقارنة').slice(0, 40), items: (c.items || []).map(x => ({ ...x, id: uid() })) }; st.lists.push(l); st.cur = l.id; ccSave();
    if (!d) mk(); kind = k; view = 'main'; armed = armD = renaming = false; draw(); if (!d.open) d.showModal();
  };
  let d = null, sugAct = 0, kind = 'nissan', view = 'main', pickF = null, pickIts = [], pickSel = new Set(), sugRes = [], armed = false, armT = 0, armD = false, armDT = 0, renaming = false;
  const HW = /^(ال)?(رقم( القطع[هة]| الصنف)?|وصف|صنف|اصناف|بيان|اسم( الصنف)?|part ?(no\.?|number)|description|item|no\.?)$/i;
  const S = () => CC[kind], cur = () => S().lists.find(l => l.id === S().cur) || S().lists[0], L = () => cur().items;
  /* كل حساب يعتمد على نوع المقارنة (طول مفتاح الرقم وملفات الشركات): نضبطها مؤقتًا ثم نعيدها */
  const withKind = fn => { const pc = ctxPage, pf = files; ctxPage = kind; files = kind === 'toyota' ? filesT : kind === 'all' ? filesA : filesN; try { return fn(); } finally { ctxPage = pc; files = pf; } };
  const keysOf = no => { const KL = keyLen(), r = oemRaw(no), tn = normNo(no), ks = []; if (r) ks.push(kOf(r)); if (/^J/.test(tn) && tn.length >= KL + 1) { const k2 = tn.slice(1, 1 + kLenFor(tn.slice(1))); if (/\d/.test(k2) && !ks.includes(k2)) ks.push(k2); } if (!ks.length) { const w = codeKey(no); if (w.length >= 5 && /\d/.test(w) && /[A-Z]/.test(w)) ks.push(w); } return ks; };
  const ikOf = it => it.k === 'toyota' ? 'toyota' : 'nissan'; /* في «الكل» لكل صنف نوعه الخاص، فيُقرأ رقمه بقاعدة نوعه */
  const sigOf = it => { const pc = ctxPage; if (kind === 'all') ctxPage = ikOf(it); try { return (it.no ? (keysOf(it.no)[0] || normNo(it.no)) : '') || normAr(it.desc || ''); } finally { ctxPage = pc; } };
  const itemKind = (x, dk) => x.k === 't' || x.k === 'toyota' ? 'toyota' : x.k === 'n' || x.k === 'nissan' ? 'nissan' : (() => { const t = normAr(String(x.desc || '')), a = TOY_W.test(t), b = NIS_W.test(t); return a && !b ? 'toyota' : b && !a ? 'nissan' : (dk || 'nissan'); })();
  const addItems = (arr, dk) => withKind(() => {
    const cur = L(), seen = new Set(cur.map(sigOf)); let n = 0, full = false;
    for (const x of arr) {
      const no = String(x.no || '').trim(), desc = String(x.desc || '').trim(); if (!no && !desc) continue;
      if ((!no || HW.test(normAr(no))) && (!desc || HW.test(normAr(desc)))) continue; /* صف العناوين لا يُعدّ صنفًا */
      const it = { id: uid(), no, desc: desc || no, ...(kind === 'all' ? { k: itemKind(x, dk) } : {}) }, sg = sigOf(it); if (!sg || seen.has(sg)) continue;
      if (cur.length >= MAXN) { full = true; break; }
      seen.add(sg); cur.push(it); n++;
    }
    ccSave(); return { n, full };
  });
  const dbFind = q => qdbFind(q, kind === 'all' ? '' : kind === 'toyota' ? 't' : 'n');
  const compute = (items = L(), src) => withKind(() => {
    if (src) files = src; const fl = files.slice(), cache = {}, allOf = ik => { if (!fl.length) return []; const kk = ik || '-'; if (!cache[kk]) { const pc = ctxPage; if (ik) ctxPage = ik; try { cache[kk] = build(); } finally { ctxPage = pc; } } return cache[kk]; };
    const rows = items.map(it => {
      const pc = ctxPage, ik = kind === 'all' ? ikOf(it) : null; if (ik) ctxPage = ik;
      try {
        let g = null; const all = allOf(ik), ks = it.no ? keysOf(it.no) : [];
        if (ks.length) { const cand = all.filter(x => ks.some(k => x.keys.has(k)) || (x.nums || []).some(m => numSame(m, it.no)) || [...(x.nos || [])].some(m => numSame(m, it.no))), full = oemRaw(it.no); g = (full && cand.find(x => x.keys.has(full))) || cand[0] || null; }
        else { const t = toks(it.desc); if (t.size >= 2) { let bs = 0; all.forEach(x => { let n = 0; t.forEach(w => { if (x.t.has(w)) n++; }); const sc = n / (t.size + x.t.size - n); if (sc > bs) { bs = sc; g = x; } }); if (bs < 0.6) g = null; } }
        return { it, g };
      } finally { ctxPage = pc; }
    });
    return { fl, rows };
  });
  /* خلاصة مقارنة خاصة محفوظة بشكل خلاصة المقارنة العامة: من العروض التي حُفظت معها، والمحفوظة قديماً بلا عروض تُحسب من الفعّالة حالياً */
  window.ccStats = c => {
    const k = ['toyota', 'all'].includes(c.kind) ? c.kind : 'nissan', src = c.fids ? c.fids.map(id => saved.find(f => f.id === id)).filter(Boolean) : ccFiles(k).slice();
    if (!src.length) return null; const pk = kind; let r; kind = k; try { r = compute(c.items || [], src); } finally { kind = pk; }
    const got = r.rows.map(x => x.g).filter(Boolean), cmp = got.filter(g => g.count >= 2), com = src.length > 1 ? got.filter(g => src.every(f => g.cells[f.id])) : [], wins = {}, tot = {};
    cmp.forEach(g => g.best.forEach(id => { wins[id] = (wins[id] || 0) + 1; })); src.forEach(f => { tot[f.id] = com.reduce((a, g) => a + g.cells[f.id].price, 0); });
    const mt = com.length ? Math.min(...src.map(f => tot[f.id])) : 0, top = src.slice().sort((a, b) => (wins[b.id] || 0) - (wins[a.id] || 0))[0];
    return { fs: src, all: (c.items || []).length, cmp: cmp.length, com: com.length, wins, tot, mt, top, avg: cmp.length ? cmp.reduce((a, g) => a + g.pct, 0) / cmp.length : 0, now: !c.fids };
  };
  const table = () => {
    const items = L(); if (!items.length) return '<p class="note">لم تُضف أصنافًا بعد.</p>';
    const { fl, rows } = compute();
    if (!fl.length) return `<p class="note">لا توجد عروض فعّالة في مقارنة ${KIND_AR[kind]}، فلا أسعار لعرضها حاليًا. أضف عروضًا إلى المقارنة لتظهر الأسعار.</p><div class="tw"><table><thead><tr><th>الصنف</th><th></th></tr></thead><tbody>${items.map((it, i) => `<tr><td><div title="${esc(it.desc)}"><span class="sn">${i + 1}</span>${esc(it.desc)}</div>${it.no ? `<div class="no">${esc(it.no)}</div>` : ''}</td><td><button type="button" class="ccx" data-cc="rm" data-id="${it.id}" aria-label="حذف الصنف">×</button></td></tr>`).join('')}</tbody></table></div>`;
    const multi = fl.length > 1, head = fl.map(f => `<th class="co" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(f.name)}</th>`).join('');
    const body = rows.map(({ it, g }, i) => {
      const cells = fl.map(f => { const c = g && g.cells[f.id]; if (!c) return '<td class="p"><span class="mut">—</span></td>'; const best = multi && g.count > 1 && c.price === g.min; return `<td class="p has ${best ? 'best' : ''}" style="--c:${colorOf(f)}"><b>${nf.format(c.price)}</b>${best ? '<span class="mk sq" title="الأرخص" aria-label="الأرخص"></span>' : ''}</td>`; }).join('');
      const nm = g && g.best && g.count > 1 ? g.best.map(id => fl.find(f => f.id === id)).filter(Boolean).map(f => `<span class="bn" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(f.name)}</span>`).join('') : '';
      return `<tr><td><div title="${esc(it.desc)}"><span class="sn">${i + 1}</span>${esc(it.desc)}</div>${it.no ? `<div class="no">${esc(it.no)}</div>` : ''}${stkBadge(it.no)}${g ? '' : '<div class="no">غير موجود في عروض الشركات</div>'}</td>${sellCells(it.no)}${cells}${multi ? `<td class="diff">${g && g.count > 1 ? `<b>${nf.format(g.diff)}</b>` : '<span class="mut">—</span>'}</td><td>${nm}</td>` : ''}<td><button type="button" class="ccx" data-cc="rm" data-id="${it.id}" aria-label="حذف الصنف" title="حذف من القائمة">✕</button></td></tr>`;
    }).join('');
    let foot = '';
    if (multi) {
      const com = rows.filter(r => r.g && fl.every(f => r.g.cells[f.id])), tot = fl.map(f => com.reduce((a, r) => a + r.g.cells[f.id].price, 0)), mn = Math.min(...tot);
      if (com.length) foot = `<tfoot><tr><td><b>المجموع</b><div class="no">للأصناف الموجودة عند كل الشركات (${com.length})</div></td>${sellOn() ? '<td></td><td></td>' : ''}${fl.map((f, k) => `<td class="p has ${tot[k] === mn ? 'best' : ''}" style="--c:${colorOf(f)}"><b>${nf.format(tot[k])}</b></td>`).join('')}<td></td><td></td><td></td></tr></tfoot>`;
    }
    return `<div class="tw"><table><thead><tr><th>الصنف</th>${sellHead()}${head}${multi ? '<th>الفرق</th><th>الأرخص عند</th>' : ''}<th></th></tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  };
  const pickItems = () => { const q = normAr(($('#cc-pq') || {}).value || ''), out = []; for (let i = 0; i < pickIts.length && out.length < 150; i++) { const x = pickIts[i]; if (!q || qHas(x.desc + ' ' + x.no, q)) out.push(i); } return out; };
  const pickHtml = () => { const ix = pickItems(); return ix.length ? ix.map(i => `<label><input type="checkbox" data-ccs="${i}" ${pickSel.has(i) ? 'checked' : ''}><span style="flex:1;min-width:0">${esc(pickIts[i].desc)}<span class="no" dir="ltr" style="display:block">${esc(pickIts[i].no)}</span></span></label>`).join('') : '<p class="note" style="padding:10px 12px;margin:0">لا نتائج.</p>'; };
  const tabsHtml = () => { const st = S(); return `<div class="cctabs">${st.lists.map(l => l.id === st.cur && renaming ? `<input id="cc-rn" class="cctab" value="${esc(l.name)}" maxlength="40" aria-label="اسم المقارنة">` : `<button type="button" class="cctab${l.id === st.cur ? ' on' : ''}" data-cc="tab" data-id="${l.id}">${esc(l.name)}<small>${l.items.length}</small></button>`).join('')}${st.lists.length < 20 ? '<button type="button" class="cctab add" data-cc="newl" title="مقارنة جديدة" aria-label="مقارنة جديدة">+</button>' : ''}</div>`; };
  const focusRn = () => { const r = $('#cc-rn'); if (r) { r.focus(); r.select(); } };
  const commitRn = () => { if (!renaming) return; const r = $('#cc-rn'); renaming = false; if (r && r.value.trim()) { cur().name = r.value.trim().slice(0, 40); ccSave(); } const t = $('#cc-tabs'); if (t) t.innerHTML = tabsHtml(); const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); };
  const exportXl = () => {
    const { fl, rows } = compute(); if (!rows.length) { toast('القائمة فارغة'); return; }
    const multi = fl.length > 1, sell = sellOn(), F0 = sell ? 5 : 3, hd = ['#', 'الصنف', 'الرقم', ...(sell ? ['بيع SA', 'بيع ياباني'] : []), ...fl.map(f => f.name), ...(multi ? ['الفرق', 'الأرخص عند'] : [])], aoa = [hd];
    rows.forEach(({ it, g }, i) => aoa.push([i + 1, it.desc, it.no, ...(sell ? sellVals(it.no) : []), ...fl.map(f => { const c = g && g.cells[f.id]; return c ? c.price : ''; }), ...(multi ? [g && g.count > 1 ? g.diff : '', g && g.count > 1 && g.best ? g.best.map(id => (fl.find(f => f.id === id) || {}).name).filter(Boolean).join('، ') : ''] : [])]));
    if (multi) { const com = rows.filter(r => r.g && fl.every(f => r.g.cells[f.id])); if (com.length) aoa.push(['', 'المجموع (أصناف عند كل الشركات: ' + com.length + ')', ...Array(F0 - 2).fill(''), ...fl.map(f => com.reduce((a, r) => a + r.g.cells[f.id].price, 0)), '', '']); }
    const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 5 }, { wch: 44 }, { wch: 18 }, ...(sell ? [{ wch: 14 }, { wch: 14 }] : []), ...fl.map(() => ({ wch: 16 })), ...(multi ? [{ wch: 10 }, { wch: 22 }] : [])];
    for (let r = 1; r < aoa.length; r++) for (let c = F0; c < F0 + fl.length + (multi ? 1 : 0); c++) { const x = ws[XLSX.utils.encode_cell({ r, c })]; if (x && typeof x.v === 'number') x.z = '0.00'; }
    { /* تنسيق بألوان الشركات كما في الشاشة: ترويسة ملونة، خلايا الأسعار بلون خفيف، الأرخص أخضر والأغلى أحمر */
      const FONT = 'Cairo', thin = c => ({ style: 'thin', color: { rgb: c } }), cen = { horizontal: 'center', vertical: 'center', wrapText: true }, cols = fl.map(f => xlHex(colorOf(f))), nc = hd.length, hasTot = multi && aoa.length > rows.length + 1;
      const put = (r, c, sty, z) => { const ref = XLSX.utils.encode_cell({ r, c }); let x = ws[ref]; if (!x) x = ws[ref] = { t: 's', v: '' }; x.s = sty; if (z && typeof x.v === 'number') x.z = z; };
      ws['!rows'] = [{ hpt: 24 }];
      for (let c = 0; c < nc; c++) { const k = c - F0, co = k >= 0 && k < fl.length, hex = co ? cols[k] : '2B3036'; put(0, c, { font: { name: FONT, sz: 11, bold: true, color: { rgb: co ? xlInk(hex) : 'FFFFFF' } }, fill: { fgColor: { rgb: hex } }, alignment: cen, border: { bottom: thin('FFFFFF'), left: thin('FFFFFF') } }); }
      for (let r = 1; r < aoa.length; r++) {
        const isTot = hasTot && r === aoa.length - 1, g = !isTot ? rows[r - 1].g : null, zebra = r % 2 ? 'F7F8FA' : 'FFFFFF';
        for (let c = 0; c < nc; c++) {
          const k = c - F0, co = k >= 0 && k < fl.length, sty = { font: { name: FONT, sz: 10, bold: isTot, color: { rgb: '15181C' } }, alignment: { ...cen, horizontal: c === 1 ? 'right' : 'center' }, border: { bottom: thin('E1E4E8') }, fill: { fgColor: { rgb: co ? xlTint(cols[k], isTot ? .3 : .16) : (isTot ? 'E8EBEE' : zebra) } } };
          if (co && g) { const cell = g.cells[fl[k].id]; if (cell && multi && g.count > 1 && cell.price === g.min) { sty.fill = { fgColor: { rgb: 'C9F2D4' } }; sty.font = { name: FONT, sz: 10.5, bold: true, color: { rgb: '0B6B2A' } }; } else if (cell && multi && g.count > 1 && cell.price === g.max) { sty.fill = { fgColor: { rgb: 'FAD4D4' } }; sty.font = { name: FONT, sz: 10, color: { rgb: '9B1C1C' } }; } }
          if (multi && c === nc - 1 && !isTot) sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '0B6B2A' } };
          const isSell = sell && !isTot && (c === 3 || c === 4); if (isSell) { sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '15181C' } }; sty.fill = { fgColor: { rgb: 'FBF1F0' } }; }
          put(r, c, sty, co || isSell || (multi && c === nc - 2) ? '#,##0.00' : undefined);
        }
      }
      ws['!views'] = [{ rightToLeft: true }]; ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    }
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'المقارنة');
    try { xlsxToDl(wb, ('مقارنة-خاصة-' + KIND_AR[kind] + '-' + cur().name).replace(/[\\/:*?"<>|]/g, '-') + '.xlsx'); } catch (e) { toast('تعذر إنشاء الملف.'); }
  };
  let pdfBusy = false;
  const exportPdf = async () => {
    if (pdfBusy) return; const { fl, rows } = compute(); if (!rows.length) { toast('القائمة فارغة'); return; }
    const multi = fl.length > 1, sell = sellOn(), nS = sell ? 2 : 0, land = fl.length + nS > 4, cols = fl.map(f => xlHex(colorOf(f))), nm = id => (fl.find(f => f.id === id) || {}).name;
    const bg = (h, x) => ` style="background:#${h}!important;${x || ''}"`, base = [...(land ? [3, 20, 13] : sell ? [5, 24, 15] : [5, 30, 16]), ...Array(nS).fill(land ? 7 : 9)], tail = multi ? (land ? [6, 11] : [8, 14]) : [], left = 100 - [...base, ...tail].reduce((a, b) => a + b, 0);
    const cell = (g, f, k) => { const c = g && g.cells[f.id], m = multi && g && g.count > 1; if (!c) return `<td${bg(xlTint(cols[k], .12))}>—</td>`; return m && c.price === g.min ? `<td${bg('C9F2D4', 'color:#0B6B2A!important;font-weight:700')}>${nf.format(c.price)}</td>` : `<td${bg(m && c.price === g.max ? 'FAD4D4' : xlTint(cols[k], .12))}>${nf.format(c.price)}</td>`; };
    const com = multi ? rows.filter(r => r.g && fl.every(f => r.g.cells[f.id])) : [];
    pdfBusy = true; toast('جارٍ تجهيز ملف PDF...');
    try {
      await docTablePdf({
        title: 'مقارنة خاصة — ' + cur().name, meta: 'التاريخ: ' + byDateS() + ' • ' + KIND_AR[kind] + ' • عدد الأصناف: ' + rows.length + ' • الموردون: ' + fl.length, land,
        cols: [...base, ...fl.map(() => left / (fl.length || 1)), ...tail],
        head: `<tr><th>#</th><th>الصنف</th><th>الرقم</th>${sell ? '<th>بيع SA</th><th>بيع ياباني</th>' : ''}${fl.map((f, k) => `<th${bg(cols[k], 'white-space:normal;overflow-wrap:anywhere;color:#' + xlInk(cols[k]) + '!important')}>${esc(f.name)}</th>`).join('')}${multi ? '<th>الفرق</th><th>الأرخص عند</th>' : ''}</tr>`,
        rows: rows.map(({ it, g }, i) => `<tr><td>${i + 1}</td><td class="r">${esc(it.desc)}</td><td class="n" dir="ltr">${esc(it.no)}</td>${sell ? sellVals(it.no).map(v => `<td${bg('FBF1F0', 'font-weight:700;white-space:pre-line')}>${typeof v === 'number' ? qNum.format(v) : esc(v || '—')}</td>`).join('') : ''}${fl.map((f, k) => cell(g, f, k)).join('')}${multi ? `<td>${g && g.count > 1 ? nf.format(g.diff) : ''}</td><td>${g && g.count > 1 && g.best ? esc(g.best.map(nm).filter(Boolean).join('، ')) : ''}</td>` : ''}</tr>`),
        foot: com.length ? `<tr class="tot"><td></td><td class="r" colspan="${2 + nS}">المجموع (أصناف عند كل الشركات: ${com.length})</td>${fl.map(f => `<td>${nf.format(com.reduce((a, r) => a + r.g.cells[f.id].price, 0))}</td>`).join('')}<td></td><td></td></tr>` : ''
      }, ('مقارنة-خاصة-' + KIND_AR[kind] + '-' + cur().name).replace(/[\\/:*?"<>|]/g, '-') + '.pdf');
    } catch (e) { toast('تعذر إنشاء ملف PDF'); } finally { pdfBusy = false; }
  };
  let upBusy = false;
  const barHtml = () => `<button type="button" class="btn" data-cc="offers">إضافة من العروض</button><button type="button" class="btn bsr-btn" data-cc="file" id="cc-up" title="صورة أو PDF أو Excel"${upBusy ? ' disabled' : ''}>${typeof bsrIco === 'function' ? bsrIco('idle') : ''}${upBusy ? 'جارٍ القراءة…' : 'رفع الأصناف'}</button>${L().length ? '<button type="button" class="btn" data-cc="xl">تنزيل Excel</button><button type="button" class="btn" data-cc="pdf">تنزيل PDF</button><button type="button" class="btn primary" data-cc="save">حفظ المقارنة</button>' : ''}<button type="button" class="btn link" data-cc="ren">إعادة تسمية</button>${L().length || (S().lists.length > 1 && !isAuto(cur())) ? `<button type="button" class="btn link" data-cc="dell">${armD ? 'اضغط مرة أخرى للتأكيد' : 'حذف المقارنة'}</button>` : ''}${L().length ? `<button type="button" class="btn link" data-cc="clear">${armed ? 'اضغط مرة أخرى للتأكيد' : 'مسح الأصناف'}</button><span class="cnt" style="margin-inline-start:auto"><b>${L().length}</b> صنف</span>` : ''}`;
  /* «إضافة من العروض»: قائمة العروض، ومع البحث تظهر الأصناف المطابقة من عروض كل الموردين (الأرخص أولًا لكل رقم) */
  let ofQ = '', ofHit = [], ofT = 0; const ofIt = new Map(), ofItems = f => { const h = ofIt.get(f.id); if (h && h.r === f.rows) return h.it; const it = itemsOf(f); ofIt.set(f.id, { r: f.rows, it }); return it; };
  const offsOf = () => saved.filter(f => !f.mine && (kind === 'all' || (kind === 'toyota' ? f.kind === 'toyota' : f.kind !== 'toyota'))).sort((a, b) => (b.date || 0) - (a.date || 0));
  const offHtml = () => {
    const offs = offsOf(), q = normAr(ofQ); ofHit = [];
    if (q.replace(/ /g, '').length < 2) return offs.length ? offs.map(f => `<div class="hprow"><div><div class="h-n">${esc(f.name)}</div><div class="h-m">${fmtWhen(f.date)} · ${ofItems(f).length} صنف</div></div><button type="button" class="btn sm primary" data-cc="offer" data-id="${f.id}">اختيار الأصناف</button></div>`).join('') : '<p class="note">لا توجد عروض في مقارنة ' + KIND_AR[kind] + '.</p>';
    offs.forEach(f => ofItems(f).forEach(x => { if (qHas(x.desc + ' ' + x.no, q)) ofHit.push({ f, x, k: normNo(x.no) || normAr(x.desc) }); }));
    const n = ofHit.length, sup = new Set(ofHit.map(h => h.f.id)).size, pr = h => +h.x.price > 0 ? +h.x.price : Infinity;
    ofHit.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0) || (pr(a) === pr(b) ? 0 : pr(a) - pr(b))); ofHit = ofHit.slice(0, 200);
    const inL = new Set(L().map(x => normNo(x.no) || normAr(x.desc)));
    return n ? `<p class="note" style="margin:0 0 4px">النتائج: ${n} · في ${sup} من أصل ${offs.length} من العروض${n > 200 ? '، يُعرض أول 200' : ''}</p>` + ofHit.map((h, i) => `<div class="hprow"><div style="min-width:0"><div class="h-n">${esc(h.x.desc || h.x.no)}</div>${h.x.no ? `<div class="no" dir="ltr" style="text-align:right">${esc(h.x.no)}</div>` : ''}<div class="h-m">${esc(h.f.name)} · ${fmtWhen(h.f.date).split(' · ')[0]}</div></div><div class="ccpr"><b>${+h.x.price > 0 ? nf.format(h.x.price) : '—'}</b><button type="button" class="btn sm${inL.has(h.k) ? '' : ' primary'}" data-cc="ofadd" data-i="${i}"${inL.has(h.k) ? ' disabled' : ''}>${inL.has(h.k) ? 'مضاف' : 'إضافة'}</button></div></div>`).join('') : '<p class="note">لا يوجد في عروض الموردين.</p>';
  };
  const body = () => {
    if (view === 'offers') {
      return `<div class="ccbar" style="margin-top:0"><button type="button" class="btn sm" data-cc="back">رجوع</button></div><input type="search" id="cc-oq" placeholder="ابحث برقم الصنف أو اسمه في كل العروض" aria-label="بحث في كل العروض" value="${esc(ofQ)}" autocomplete="off"><div id="cc-ol" style="margin-top:10px">${offHtml()}</div>`;
    }
    if (view === 'items') return `<div class="ccbar" style="margin-top:0"><button type="button" class="btn sm" data-cc="offers">رجوع</button><b>${esc(pickF ? pickF.name : '')}</b></div><input type="search" id="cc-pq" placeholder="ابحث في أصناف هذا العرض" autocomplete="off"><div class="ccbar"><button type="button" class="btn sm" data-cc="selall">تحديد الكل</button><button type="button" class="btn sm" data-cc="selnone">إلغاء الكل</button><button type="button" class="btn sm primary" data-cc="addsel" id="cc-addsel">إضافة المحدد (${pickSel.size})</button></div><div class="ccp" id="cc-pl">${pickHtml()}</div>`;
    return `<div id="cc-tabs">${tabsHtml()}</div>
    <input type="search" id="cc-q" placeholder="اكتب أول رقمين من رقم الصنف أو اسمه" autocomplete="off"><div class="ccsug" id="cc-sug"></div>
    <div class="ccbar" id="cc-bar">${barHtml()}</div>
    <input type="file" id="cc-file" hidden multiple accept="image/*,.pdf,.xlsx,.xls,.xlsm,.csv,.txt"><div id="cc-res">${table()}</div>`;
  };
  const draw = () => { d.innerHTML = `<div class="h"><b>مقارنة خاصة</b><div class="cck" role="tablist" aria-label="نوع الأصناف">${['nissan', 'toyota', 'all'].map(k => `<button type="button" role="tab" aria-selected="${k === kind}" class="${k === kind ? 'on' : ''}" data-cc="kind" data-k="${k}">${k === 'all' ? 'الكل' : KIND_AR[k]}<small>${CC[k].lists.reduce((n, l) => n + l.items.length, 0)}</small></button>`).join('')}</div><button type="button" class="btn sm" data-cc="close">إغلاق</button></div><div class="b">${body()}</div>`; };
  /* المقارنة الفارغة بلا اسم خاص تُزال وحدها عند تركها، فلا تحتاج زر حذف */
  const isAuto = l => /^مقارنة \d+$/.test(l.name), ccTidy = () => { const st = S(), k = st.lists.filter(l => l.items.length || !isAuto(l) || l.id === st.cur || upBusy); if (k.length < st.lists.length) { st.lists = k; ccSave(); } };
  const redrawRes = () => { const r = $('#cc-res'); if (r) r.innerHTML = table(); const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); const tb = $('#cc-tabs'); if (tb && !renaming) tb.innerHTML = tabsHtml(); d.querySelectorAll('.cck button').forEach(x => { const sm = x.querySelector('small'); if (sm) sm.textContent = CC[x.dataset.k].lists.reduce((n, l) => n + l.items.length, 0); }); };
  const mk = () => {
    d = document.createElement('dialog'); d.id = 'cc-d'; document.body.appendChild(d);
    d.addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'cc-q') { sugRes = dbFind(t.value); const sg = $('#cc-sug'); sugAct = 0; sg.innerHTML = sugRes.map((x, i) => `<button type="button" class="ccs${i ? '' : ' act'}" data-cc="add" data-i="${i}"><span class="n">${esc(x.no)}</span><span class="d">${esc(x.desc)}</span>${qdbAv(x)}${x.price > 0 ? `<b>${nf.format(x.price)}</b>` : ''}</button>`).join(''); }
      else if (t.id === 'cc-oq') { ofQ = t.value; clearTimeout(ofT); ofT = setTimeout(() => { const o = $('#cc-ol'); if (o) o.innerHTML = offHtml(); }, 150); }
      else if (t.id === 'cc-pq') { $('#cc-pl').innerHTML = pickHtml(); }
    });
    d.addEventListener('keydown', e => {
      /* مربع البحث: الأسهم تنقل بين الاقتراحات وEnter يضيف المحدد (الأول افتراضيًا) */
      if (e.target.id === 'cc-q' && sugRes.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
        e.preventDefault(); const bs = [...d.querySelectorAll('#cc-sug .ccs')];
        if (e.key === 'Enter') { const b = bs[sugAct] || bs[0]; if (b) b.click(); return; }
        sugAct = (sugAct + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('act', i === sugAct)); if (bs[sugAct]) bs[sugAct].scrollIntoView({ block: 'nearest' }); return;
      } if (e.target.id === 'cc-rn' && e.key === 'Enter') { e.preventDefault(); commitRn(); } });
    d.addEventListener('focusout', e => { if (e.target.id === 'cc-rn') commitRn(); });
    d.addEventListener('change', async e => {
      const t = e.target;
      if (t.dataset && t.dataset.ccs !== undefined) { const i = +t.dataset.ccs; if (t.checked) pickSel.add(i); else pickSel.delete(i); const b = $('#cc-addsel'); if (b) b.textContent = `إضافة المحدد (${pickSel.size})`; }
      else if (t.id === 'cc-file') {
        /* رفع واحد لكل الأنواع: الجداول وPDF النصي تُقرأ هنا، والصور وPDF الممسوح (أو غير المفهوم) يقرؤها «بصير» */
        const fs = [...t.files]; t.value = ''; if (!fs.length || upBusy) return; let n = 0, ai = 0, full = false, err = '';
        const bar = () => { const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); }, k0 = kind, c0 = S().cur, put = its => { /* الإضافة للمقارنة التي بدأ منها الرفع ولو انتقل المستخدم إلى غيرها أثناء القراءة */
          const k1 = kind; kind = k0; const st = S(), c1 = st.cur; if (st.lists.some(l => l.id === c0)) { st.cur = c0; const r = addItems(its, kindOfItems(its) === 'toyota' ? 'toyota' : 'nissan'); n += r.n; full = full || r.full; st.cur = c1; ccSave(); } kind = k1; };
        upBusy = true; bar();
        try {
          for (const f of fs) {
            const nm = f.name || '', img = /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic|gif)$/i.test(nm), pdf = /\.pdf$/i.test(nm); let its = [];
            if (!img) {
              const r = await fileToRows(f), rows = r ? r.rows.filter(x => x.some(c => String(c ?? '').trim() !== '')).slice(0, 20000).map(x => x.map(c => typeof c === 'number' ? c : String(c ?? ''))) : [];
              if (rows.length) { const g = guessMap(rows); if (g.map.no >= 0 || g.map.desc >= 0) its = itemsOf({ rows, hdr: g.hdr, map: g.map }, true); }
            }
            if (!its.length && (img || pdf)) {
              if (f.size > 25 * 1048576) { err = 'حجم الملف أكبر من 25 ميغابايت'; continue; }
              toast('«بصير» يقرأ الملف، قد يستغرق دقيقة');
              try { its = (await cpFileLines(f)).slice(0, 300).map(l => ({ no: String(l.part || '').trim(), desc: String(l.hint || '').trim() })).filter(x => x.no); ai += its.length; } catch (er) { err = typeof visErr === 'function' ? visErr(er) : 'تعذرت القراءة'; continue; }
            }
            if (its.length) put(its); else err = err || 'لم أجد أصنافًا في الملف';
          }
        } finally { upBusy = false; bar(); }
        redrawRes(); toast(n ? 'أُضيف ' + n + ' صنف' + (full ? ' (بلغت القائمة حدها ' + MAXN + ' صنف)' : '') + (ai ? '، راجع ما قرأه «بصير»' : '') + (err ? '. ' + err : '') : full ? 'بلغت القائمة حدها' : err || 'الأصناف موجودة في القائمة');
      }
    });
    d.addEventListener('click', e => {
      if (e.target === d) { d.close(); return; }
      const t = e.target.closest('[data-cc]'); if (!t) return; const a = t.dataset.cc;
      if (a === 'close') d.close();
      else if (a === 'add') { const x = sugRes[+t.dataset.i]; if (!x) return; const r = addItems([x]); const q = $('#cc-q'); if (q) { q.value = ''; q.focus(); } $('#cc-sug').innerHTML = ''; sugRes = []; redrawRes(); toast(r.n ? 'أُضيف الصنف' : r.full ? 'بلغت القائمة حدها' : 'الصنف موجود في القائمة'); }
      else if (a === 'rm') { const i = L().findIndex(x => x.id === t.dataset.id); if (i >= 0) { L().splice(i, 1); ccSave(); redrawRes(); } }
      else if (a === 'clear') { if (!armed) { armed = true; clearTimeout(armT); armT = setTimeout(() => { armed = false; if (d.open && view === 'main') draw(); }, 3000); draw(); } else { armed = false; ccSnap(cur()); cur().items = []; ccSave(); draw(); } }
      else if (a === 'kind') { if (t.dataset.k === kind) return; kind = t.dataset.k; view = 'main'; renaming = armed = armD = false; draw(); }
      else if (a === 'tab') { S().cur = t.dataset.id; ccSave(); ccTidy(); renaming = false; armed = armD = false; draw(); }
      else if (a === 'newl') { ccSnap(cur()); const l = { id: uid(), name: freeName(S().lists), items: [] }; S().lists.push(l); S().cur = l.id; ccTidy(); ccSave(); renaming = true; draw(); focusRn(); }
      else if (a === 'ren') { renaming = true; $('#cc-tabs').innerHTML = tabsHtml(); focusRn(); }
      else if (a === 'save') { if (!L().length) return; const n = ccSnap(cur()); const st = S(); st.lists = st.lists.filter(l => l.id !== st.cur); if (!st.lists.length) st.lists.push({ id: uid(), name: 'مقارنة 1', items: [] }); st.cur = st.lists[0].id; ccSave(); draw(); toast('حُفظت المقارنة الخاصة رقم ' + (n || '') + ' في «المقارنات السابقة»'); }
      else if (a === 'dell') { if (!armD) { armD = true; clearTimeout(armDT); armDT = setTimeout(() => { armD = false; const b = $('#cc-bar'); if (d.open && view === 'main' && b) b.innerHTML = barHtml(); }, 3000); const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); } else { armD = false; const st = S(); ccSnap(cur()); st.lists = st.lists.filter(l => l.id !== st.cur); if (!st.lists.length) st.lists.push({ id: uid(), name: 'مقارنة 1', items: [] }); st.cur = st.lists[0].id; ccSave(); draw(); toast('حُذفت المقارنة'); } }
      else if (a === 'xl') exportXl();
      else if (a === 'pdf') exportPdf();
      else if (a === 'file') $('#cc-file').click();
      else if (a === 'offers') { if (view === 'main') ofQ = ''; view = 'offers'; draw(); }
      else if (a === 'ofadd') { const h = ofHit[+t.dataset.i]; if (!h) return; const r = addItems([h.x], h.f.kind); $('#cc-ol').innerHTML = offHtml(); redrawRes(); toast(r.n ? 'أُضيف الصنف' : r.full ? 'بلغت القائمة حدها' : 'الصنف موجود في القائمة'); }
      else if (a === 'back') { view = 'main'; draw(); }
      else if (a === 'offer') { pickF = saved.find(x => x.id === t.dataset.id) || null; if (!pickF) return; pickIts = itemsOf(pickF); pickSel = new Set(); view = 'items'; draw(); }
      else if (a === 'selnone') { pickSel.clear(); $('#cc-pl').innerHTML = pickHtml(); const b = $('#cc-addsel'); if (b) b.textContent = `إضافة المحدد (${pickSel.size})`; }
      else if (a === 'selall') { pickIts.forEach((_, i) => pickSel.add(i)); $('#cc-pl').innerHTML = pickHtml(); const b = $('#cc-addsel'); if (b) b.textContent = `إضافة المحدد (${pickSel.size})`; }
      else if (a === 'addsel') { if (!pickSel.size) { toast('حدّد أصنافًا أولًا'); return; } const r = addItems([...pickSel].sort((x, y) => x - y).map(i => pickIts[i]), pickF && pickF.kind); view = 'main'; draw(); toast(r.n ? 'أُضيف ' + r.n + ' صنف' + (r.full ? ' (بلغت القائمة حدها ' + MAXN + ' صنف)' : '') : 'الأصناف المحددة موجودة في القائمة'); }
    });
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-cc="open"]'); if (!b) return; if (!d) mk(); kind = page === 'toyota' ? 'toyota' : page === 'all' ? 'all' : 'nissan'; view = 'main'; armed = armD = renaming = false; ccTidy(); draw(); if (!d.open) d.showModal(); });
}

