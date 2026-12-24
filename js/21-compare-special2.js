/* ---------- المقارنة الخاصة: أصناف تختارها بنفسك وتقارن أسعارها عند الشركات الفعّالة ---------- */
{
  const CCK = 'usool-cc', MAXN = 400;
  /* لكل قسم عدة مقارنات مسمّاة: { cur: معرّف المقارنة الحالية, lists: [{ id, name, items }] } */
  const normS = o => { if (Array.isArray(o)) o = { lists: [{ id: uid(), name: 'مقارنة 1', items: o }] }; if (!o || !Array.isArray(o.lists) || !o.lists.length) o = { lists: [{ id: uid(), name: 'مقارنة 1', items: [] }] }; o.lists.forEach(l => { if (!l.id) l.id = uid(); if (!Array.isArray(l.items)) l.items = []; if (!l.name) l.name = 'مقارنة'; }); if (!o.lists.some(l => l.id === o.cur)) o.cur = o.lists[0].id; return o; };
  let CC = {}, v0 = {}; try { v0 = JSON.parse(localStorage.getItem(CCK) || 'null') || {}; } catch (_) { }
  CC.nissan = normS(v0.nissan); CC.toyota = normS(v0.toyota); CC.all = normS(v0.all);
  const ccSave = () => { try { localStorage.setItem(CCK, JSON.stringify(CC)); } catch (_) { } };
  /* المقارنة الخاصة تُحفظ في «المقارنات السابقة» بالطريقة نفسها، وتُميَّز بأنها خاصة */
  const ccSnap = l => {
    if (!l || !l.items.length) return; const ids = l.items.map(x => x.id), ex = cmpLive().find(c => c.priv && cmpSame((c.items || []).map(x => x.id), ids)); if (ex) return ex.no;
    const n = cmpNext(); cmps.push({ id: uid(), no: n, priv: true, name: 'مقارنة خاصة رقم ' + n + ' — ' + KIND_AR[kind], lname: l.name, date: Date.now(), kind, items: l.items.map(x => ({ ...x })), note: '', upd: Date.now() }); cmpPut(); return n;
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
  const dbFind = q => {
    const tk = normAr(q).split(' ').filter(Boolean); if (!tk.length || tk.join('').length < 2) return [];
    const T = tk.map(t => ({ t, u: t.toUpperCase().replace(/[^A-Z0-9]/g, '') })), out = [], kk = kind === 'toyota' ? 't' : 'n';
    for (const it of qdbInit()) {
      if (kind !== 'all' && it.k !== kk) continue; let sc = 0, ok = true;
      for (const { t, u } of T) { const inD = it.nd.includes(t), pre = u && (it.ns.startsWith(u) || it.nn.startsWith(u)), inN = u && it.nn.includes(u); if (!inD && !inN) { ok = false; break; } sc += pre ? 0 : inD ? 1 : 2; }
      if (ok) { out.push([sc * 1000 + Math.min(it.desc.length, 299), it]); if (out.length > 4000) break; }
    }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1]);
  };
  const compute = () => withKind(() => {
    const fl = files.slice(), cache = {}, allOf = ik => { if (!fl.length) return []; const kk = ik || '-'; if (!cache[kk]) { const pc = ctxPage; if (ik) ctxPage = ik; try { cache[kk] = build(); } finally { ctxPage = pc; } } return cache[kk]; };
    const rows = L().map(it => {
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
  const table = () => {
    const items = L(); if (!items.length) return '<p class="note">لم تُضف أصنافًا بعد.</p>';
    const { fl, rows } = compute();
    if (!fl.length) return `<p class="note">لا توجد عروض فعّالة في مقارنة ${KIND_AR[kind]}، فلا أسعار لعرضها حاليًا. أضف عروضًا إلى المقارنة لتظهر الأسعار.</p><div class="tw"><table><thead><tr><th>الصنف</th><th></th></tr></thead><tbody>${items.map((it, i) => `<tr><td><div title="${esc(it.desc)}"><span class="sn">${i + 1}</span>${esc(it.desc)}</div>${it.no ? `<div class="no">${esc(it.no)}</div>` : ''}</td><td><button type="button" class="ccx" data-cc="rm" data-id="${it.id}" aria-label="حذف الصنف">×</button></td></tr>`).join('')}</tbody></table></div>`;
    const multi = fl.length > 1, head = fl.map(f => `<th class="co" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(f.name)}</th>`).join('');
    const body = rows.map(({ it, g }, i) => {
      const cells = fl.map(f => { const c = g && g.cells[f.id]; if (!c) return '<td class="p"><span class="mut">—</span></td>'; const best = multi && g.count > 1 && c.price === g.min; return `<td class="p has ${best ? 'best' : ''}" style="--c:${colorOf(f)}"><b>${nf.format(c.price)}</b>${best ? '<span class="mk sq" title="الأرخص" aria-label="الأرخص"></span>' : ''}</td>`; }).join('');
      const nm = g && g.best && g.count > 1 ? g.best.map(id => fl.find(f => f.id === id)).filter(Boolean).map(f => `<span class="bn" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(f.name)}</span>`).join('') : '';
      return `<tr><td><div title="${esc(it.desc)}"><span class="sn">${i + 1}</span>${esc(it.desc)}</div>${it.no ? `<div class="no">${esc(it.no)}</div>` : ''}${stkBadge(it.no)}${g ? '' : '<div class="no">غير موجود في عروض الشركات</div>'}</td>${cells}${multi ? `<td class="diff">${g && g.count > 1 ? `<b>${nf.format(g.diff)}</b>` : '<span class="mut">—</span>'}</td><td>${nm}</td>` : ''}<td><button type="button" class="ccx" data-cc="rm" data-id="${it.id}" aria-label="حذف الصنف" title="حذف من القائمة">✕</button></td></tr>`;
    }).join('');
    let foot = '';
    if (multi) {
      const com = rows.filter(r => r.g && fl.every(f => r.g.cells[f.id])), tot = fl.map(f => com.reduce((a, r) => a + r.g.cells[f.id].price, 0)), mn = Math.min(...tot);
      if (com.length) foot = `<tfoot><tr><td><b>المجموع</b><div class="no">للأصناف الموجودة عند كل الشركات (${com.length})</div></td>${fl.map((f, k) => `<td class="p has ${tot[k] === mn ? 'best' : ''}" style="--c:${colorOf(f)}"><b>${nf.format(tot[k])}</b></td>`).join('')}<td></td><td></td><td></td></tr></tfoot>`;
    }
    return `<div class="tw"><table><thead><tr><th>الصنف</th>${head}${multi ? '<th>الفرق</th><th>الأرخص عند</th>' : ''}<th></th></tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  };
  const pickItems = () => { const q = normAr(($('#cc-pq') || {}).value || ''), out = []; for (let i = 0; i < pickIts.length && out.length < 150; i++) { const x = pickIts[i]; if (!q || qHas(x.desc + ' ' + x.no, q)) out.push(i); } return out; };
  const pickHtml = () => { const ix = pickItems(); return ix.length ? ix.map(i => `<label><input type="checkbox" data-ccs="${i}" ${pickSel.has(i) ? 'checked' : ''}><span style="flex:1;min-width:0">${esc(pickIts[i].desc)}<span class="no" dir="ltr" style="display:block">${esc(pickIts[i].no)}</span></span></label>`).join('') : '<p class="note" style="padding:10px 12px;margin:0">لا نتائج.</p>'; };
  const tabsHtml = () => { const st = S(); return `<div class="cctabs">${st.lists.map(l => l.id === st.cur && renaming ? `<input id="cc-rn" class="cctab" value="${esc(l.name)}" maxlength="40" aria-label="اسم المقارنة">` : `<button type="button" class="cctab${l.id === st.cur ? ' on' : ''}" data-cc="tab" data-id="${l.id}">${esc(l.name)}<small>${l.items.length}</small></button>`).join('')}${st.lists.length < 20 ? '<button type="button" class="cctab add" data-cc="newl" title="مقارنة جديدة" aria-label="مقارنة جديدة">+</button>' : ''}</div>`; };
  const focusRn = () => { const r = $('#cc-rn'); if (r) { r.focus(); r.select(); } };
  const commitRn = () => { if (!renaming) return; const r = $('#cc-rn'); renaming = false; if (r && r.value.trim()) { cur().name = r.value.trim().slice(0, 40); ccSave(); } const t = $('#cc-tabs'); if (t) t.innerHTML = tabsHtml(); };
  const exportXl = () => {
    const { fl, rows } = compute(); if (!rows.length) { toast('القائمة فارغة'); return; }
    const multi = fl.length > 1, hd = ['#', 'الصنف', 'الرقم', ...fl.map(f => f.name), ...(multi ? ['الفرق', 'الأرخص عند'] : [])], aoa = [hd];
    rows.forEach(({ it, g }, i) => aoa.push([i + 1, it.desc, it.no, ...fl.map(f => { const c = g && g.cells[f.id]; return c ? c.price : ''; }), ...(multi ? [g && g.count > 1 ? g.diff : '', g && g.count > 1 && g.best ? g.best.map(id => (fl.find(f => f.id === id) || {}).name).filter(Boolean).join('، ') : ''] : [])]));
    if (multi) { const com = rows.filter(r => r.g && fl.every(f => r.g.cells[f.id])); if (com.length) aoa.push(['', 'المجموع (أصناف عند كل الشركات: ' + com.length + ')', '', ...fl.map(f => com.reduce((a, r) => a + r.g.cells[f.id].price, 0)), '', '']); }
    const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 5 }, { wch: 44 }, { wch: 18 }, ...fl.map(() => ({ wch: 16 })), ...(multi ? [{ wch: 10 }, { wch: 22 }] : [])];
    for (let r = 1; r < aoa.length; r++) for (let c = 3; c < 3 + fl.length + (multi ? 1 : 0); c++) { const x = ws[XLSX.utils.encode_cell({ r, c })]; if (x && typeof x.v === 'number') x.z = '0.00'; }
    { /* تنسيق بألوان الشركات كما في الشاشة: ترويسة ملونة، خلايا الأسعار بلون خفيف، الأرخص أخضر والأغلى أحمر */
      const FONT = 'Cairo', thin = c => ({ style: 'thin', color: { rgb: c } }), cen = { horizontal: 'center', vertical: 'center', wrapText: true }, cols = fl.map(f => xlHex(colorOf(f))), nc = hd.length, hasTot = multi && aoa.length > rows.length + 1;
      const put = (r, c, sty, z) => { const ref = XLSX.utils.encode_cell({ r, c }); let x = ws[ref]; if (!x) x = ws[ref] = { t: 's', v: '' }; x.s = sty; if (z && typeof x.v === 'number') x.z = z; };
      ws['!rows'] = [{ hpt: 24 }];
      for (let c = 0; c < nc; c++) { const k = c - 3, co = k >= 0 && k < fl.length, hex = co ? cols[k] : '2B3036'; put(0, c, { font: { name: FONT, sz: 11, bold: true, color: { rgb: co ? xlInk(hex) : 'FFFFFF' } }, fill: { fgColor: { rgb: hex } }, alignment: cen, border: { bottom: thin('FFFFFF'), left: thin('FFFFFF') } }); }
      for (let r = 1; r < aoa.length; r++) {
        const isTot = hasTot && r === aoa.length - 1, g = !isTot ? rows[r - 1].g : null, zebra = r % 2 ? 'F7F8FA' : 'FFFFFF';
        for (let c = 0; c < nc; c++) {
          const k = c - 3, co = k >= 0 && k < fl.length, sty = { font: { name: FONT, sz: 10, bold: isTot, color: { rgb: '15181C' } }, alignment: { ...cen, horizontal: c === 1 ? 'right' : 'center' }, border: { bottom: thin('E1E4E8') }, fill: { fgColor: { rgb: co ? xlTint(cols[k], isTot ? .3 : .16) : (isTot ? 'E8EBEE' : zebra) } } };
          if (co && g) { const cell = g.cells[fl[k].id]; if (cell && multi && g.count > 1 && cell.price === g.min) { sty.fill = { fgColor: { rgb: 'C9F2D4' } }; sty.font = { name: FONT, sz: 10.5, bold: true, color: { rgb: '0B6B2A' } }; } else if (cell && multi && g.count > 1 && cell.price === g.max) { sty.fill = { fgColor: { rgb: 'FAD4D4' } }; sty.font = { name: FONT, sz: 10, color: { rgb: '9B1C1C' } }; } }
          if (multi && c === nc - 1 && !isTot) sty.font = { name: FONT, sz: 10, bold: true, color: { rgb: '0B6B2A' } };
          put(r, c, sty, co || (multi && c === nc - 2) ? '#,##0.00' : undefined);
        }
      }
      ws['!views'] = [{ rightToLeft: true }]; ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    }
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'المقارنة');
    try { xlsxToDl(wb, ('مقارنة-خاصة-' + KIND_AR[kind] + '-' + cur().name).replace(/[\\/:*?"<>|]/g, '-') + '.xlsx'); } catch (e) { toast('تعذر إنشاء الملف.'); }
  };
  const barHtml = () => `<button type="button" class="btn" data-cc="offers">إضافة من العروض</button><button type="button" class="btn" data-cc="file">رفع ملف</button><button type="button" class="btn bsr-btn" data-cc="vis" id="cc-visb">${typeof bsrIco === 'function' ? bsrIco('idle') : ''}قراءة بصير</button>${L().length ? '<button type="button" class="btn" data-cc="xl">تنزيل Excel</button><button type="button" class="btn primary" data-cc="save">حفظ المقارنة</button>' : ''}<button type="button" class="btn link" data-cc="ren">إعادة تسمية</button><button type="button" class="btn link" data-cc="dell">${armD ? 'اضغط مرة أخرى للتأكيد' : 'حذف المقارنة'}</button>${L().length ? `<button type="button" class="btn link" data-cc="clear">${armed ? 'اضغط مرة أخرى للتأكيد' : 'مسح الأصناف'}</button><span class="cnt" style="margin-inline-start:auto"><b>${L().length}</b> صنف</span>` : ''}`;
  const body = () => {
    if (view === 'offers') {
      const offs = saved.filter(f => !f.mine && (kind === 'all' || (kind === 'toyota' ? f.kind === 'toyota' : f.kind !== 'toyota'))).sort((a, b) => (b.date || 0) - (a.date || 0));
      return `<button type="button" class="btn sm" data-cc="back">رجوع</button><div style="margin-top:10px">${offs.length ? offs.map(f => `<div class="hprow"><div><div class="h-n">${esc(f.name)}</div><div class="h-m">${fmtWhen(f.date)} · ${itemsOf(f).length} صنف</div></div><button type="button" class="btn sm primary" data-cc="offer" data-id="${f.id}">اختيار الأصناف</button></div>`).join('') : '<p class="note">لا توجد عروض في مقارنة ' + KIND_AR[kind] + '.</p>'}</div>`;
    }
    if (view === 'items') return `<div class="ccbar" style="margin-top:0"><button type="button" class="btn sm" data-cc="offers">رجوع</button><b>${esc(pickF ? pickF.name : '')}</b></div><input type="search" id="cc-pq" placeholder="ابحث في أصناف هذا العرض" autocomplete="off"><div class="ccbar"><button type="button" class="btn sm" data-cc="selall">تحديد الكل</button><button type="button" class="btn sm" data-cc="selnone">إلغاء الكل</button><button type="button" class="btn sm primary" data-cc="addsel" id="cc-addsel">إضافة المحدد (${pickSel.size})</button></div><div class="ccp" id="cc-pl">${pickHtml()}</div>`;
    return `<div id="cc-tabs">${tabsHtml()}</div><p class="note" style="margin:0 0 8px">أصناف تختارها بنفسك، وتُقارن أسعارها عند شركات ${KIND_AR[kind]} الفعّالة في المقارنة.</p>
    <input type="search" id="cc-q" placeholder="اكتب أول رقمين من رقم الصنف أو اسمه" autocomplete="off"><div class="ccsug" id="cc-sug"></div>
    <div class="ccbar" id="cc-bar">${barHtml()}</div>
    <input type="file" id="cc-file" hidden multiple accept=".pdf,.xlsx,.xls,.xlsm,.csv,.txt"><input type="file" id="cc-vis" hidden accept="image/*,.pdf"><div id="cc-res">${table()}</div>`;
  };
  const draw = () => { d.innerHTML = `<div class="h"><b>مقارنة خاصة</b><div class="cck" role="tablist" aria-label="نوع الأصناف">${['nissan', 'toyota', 'all'].map(k => `<button type="button" role="tab" aria-selected="${k === kind}" class="${k === kind ? 'on' : ''}" data-cc="kind" data-k="${k}">${k === 'all' ? 'الكل' : KIND_AR[k]}<small>${CC[k].lists.reduce((n, l) => n + l.items.length, 0)}</small></button>`).join('')}</div><button type="button" class="btn sm" data-cc="close">إغلاق</button></div><div class="b">${body()}</div>`; };
  const redrawRes = () => { const r = $('#cc-res'); if (r) r.innerHTML = table(); const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); const tb = $('#cc-tabs'); if (tb && !renaming) tb.innerHTML = tabsHtml(); d.querySelectorAll('.cck button').forEach(x => { const sm = x.querySelector('small'); if (sm) sm.textContent = CC[x.dataset.k].lists.reduce((n, l) => n + l.items.length, 0); }); };
  const mk = () => {
    d = document.createElement('dialog'); d.id = 'cc-d'; document.body.appendChild(d);
    d.addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'cc-q') { sugRes = dbFind(t.value); const sg = $('#cc-sug'); sugAct = 0; sg.innerHTML = sugRes.map((x, i) => `<button type="button" class="ccs${i ? '' : ' act'}" data-cc="add" data-i="${i}"><span class="n">${esc(x.no)}</span><span class="d">${esc(x.desc)}</span>${x.price > 0 ? `<b>${nf.format(x.price)}</b>` : ''}</button>`).join(''); }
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
      else if (t.id === 'cc-vis') {
        /* «قراءة بصير»: تصوير ورقة أصناف أو اختيار صورة/PDF، فيستخرج بصير أرقام القطع وأسماءها وتُضاف إلى القائمة لتراجعها وتحذف ما لا تريده */
        const f = t.files && t.files[0]; t.value = ''; if (!f) return; if (f.size > 25 * 1048576) { toast('حجم الملف أكبر من 25 ميغابايت'); return; }
        const vb = $('#cc-visb'); if (vb) { vb.disabled = true; vb.dataset.t = vb.innerHTML; vb.textContent = 'بصير يقرأ…'; } toast('«بصير» يقرأ الملف، قد يستغرق دقيقة');
        try {
          const lines = await cpFileLines(f), items = lines.slice(0, 300).map(l => ({ no: String(l.part || '').trim(), desc: String(l.hint || '').trim() })).filter(x => x.no);
          if (!items.length) { toast('لم يجد «بصير» أرقام قطع في الملف. صوّره مستقيمًا وواضحًا.'); }
          else { const res = addItems(items, kindOfItems(items) === 'toyota' ? 'toyota' : 'nissan'); redrawRes(); toast(res.n ? 'قرأ «بصير» ' + items.length + ' من الأصناف، وأُضيف منها ' + res.n + (res.full ? ' (بلغت القائمة حدها ' + MAXN + ')' : '') + '. راجعها واحذف ما لا تريد' : res.full ? 'بلغت القائمة حدها' : 'الأصناف المقروءة موجودة في القائمة'); }
        } catch (er) { toast(er && er.xls ? 'صيغة xls القديمة غير مدعومة. استخدم xlsx أو PDF أو صورة.' : typeof visErr === 'function' ? visErr(er) : 'تعذرت القراءة'); }
        const vb2 = $('#cc-visb'); if (vb2) { vb2.disabled = false; if (vb2.dataset.t) vb2.innerHTML = vb2.dataset.t; }
      }
      else if (t.id === 'cc-file') {
        const fs = [...t.files]; t.value = ''; let n = 0, full = false, bad = false;
        for (const f of fs) {
          const r = await fileToRows(f); if (!r) continue;
          const rows = r.rows.filter(x => x.some(c => String(c ?? '').trim() !== '')).slice(0, 20000).map(x => x.map(c => typeof c === 'number' ? c : String(c ?? '')));
          if (!rows.length) continue; const g = guessMap(rows), tmp = { rows, hdr: g.hdr, map: g.map };
          if (tmp.map.no < 0 && tmp.map.desc < 0) { bad = true; continue; }
          const res = addItems(itemsOf(tmp, true), kindOfItems(itemsOf(tmp, true)) === 'toyota' ? 'toyota' : 'nissan'); n += res.n; full = full || res.full;
        }
        redrawRes(); toast(n ? 'أُضيف ' + n + ' صنف' + (full ? ' (بلغت القائمة حدها ' + MAXN + ' صنف)' : '') : bad ? 'لم أتعرف على أعمدة الملف' : 'لم أجد أصنافًا جديدة في الملف');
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
      else if (a === 'tab') { S().cur = t.dataset.id; ccSave(); renaming = false; armed = armD = false; draw(); }
      else if (a === 'newl') { ccSnap(cur()); const l = { id: uid(), name: 'مقارنة ' + (S().lists.length + 1), items: [] }; S().lists.push(l); S().cur = l.id; ccSave(); renaming = true; draw(); focusRn(); }
      else if (a === 'ren') { renaming = true; $('#cc-tabs').innerHTML = tabsHtml(); focusRn(); }
      else if (a === 'save') { if (!L().length) return; const n = ccSnap(cur()); const st = S(); st.lists = st.lists.filter(l => l.id !== st.cur); if (!st.lists.length) st.lists.push({ id: uid(), name: 'مقارنة 1', items: [] }); st.cur = st.lists[0].id; ccSave(); draw(); toast('حُفظت المقارنة الخاصة رقم ' + (n || '') + ' في «المقارنات السابقة»'); }
      else if (a === 'dell') { if (!armD) { armD = true; clearTimeout(armDT); armDT = setTimeout(() => { armD = false; const b = $('#cc-bar'); if (d.open && view === 'main' && b) b.innerHTML = barHtml(); }, 3000); const b = $('#cc-bar'); if (b) b.innerHTML = barHtml(); } else { armD = false; const st = S(); ccSnap(cur()); st.lists = st.lists.filter(l => l.id !== st.cur); if (!st.lists.length) st.lists.push({ id: uid(), name: 'مقارنة 1', items: [] }); st.cur = st.lists[0].id; ccSave(); draw(); toast('حُذفت المقارنة'); } }
      else if (a === 'xl') exportXl();
      else if (a === 'file') $('#cc-file').click();
      else if (a === 'vis') $('#cc-vis').click();
      else if (a === 'offers') { view = 'offers'; draw(); }
      else if (a === 'back') { view = 'main'; draw(); }
      else if (a === 'offer') { pickF = saved.find(x => x.id === t.dataset.id) || null; if (!pickF) return; pickIts = itemsOf(pickF); pickSel = new Set(); view = 'items'; draw(); }
      else if (a === 'selnone') { pickSel.clear(); $('#cc-pl').innerHTML = pickHtml(); const b = $('#cc-addsel'); if (b) b.textContent = `إضافة المحدد (${pickSel.size})`; }
      else if (a === 'selall') { pickIts.forEach((_, i) => pickSel.add(i)); $('#cc-pl').innerHTML = pickHtml(); const b = $('#cc-addsel'); if (b) b.textContent = `إضافة المحدد (${pickSel.size})`; }
      else if (a === 'addsel') { if (!pickSel.size) { toast('حدّد أصنافًا أولًا'); return; } const r = addItems([...pickSel].sort((x, y) => x - y).map(i => pickIts[i]), pickF && pickF.kind); view = 'main'; draw(); toast(r.n ? 'أُضيف ' + r.n + ' صنف' + (r.full ? ' (بلغت القائمة حدها ' + MAXN + ' صنف)' : '') : 'الأصناف المحددة موجودة في القائمة'); }
    });
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-cc="open"]'); if (!b) return; if (!d) mk(); kind = page === 'toyota' ? 'toyota' : page === 'all' ? 'all' : 'nissan'; view = 'main'; armed = armD = renaming = false; draw(); if (!d.open) d.showModal(); });
}

