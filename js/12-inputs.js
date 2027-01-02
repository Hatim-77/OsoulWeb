'use strict';
/* ===== المدخلات: سندات القبض وفواتير الشحن وبوليصة الشحن والبنزين والمشتريات الخدمية. تصوير أو إرفاق أو إدخال يدوي، يقرأه «بصير» ويراجعه الموظف ثم «اعتمد» ===== */
const INP_IT = [
  { k: 'rv', t: 'سندات القبض', kind: 'receipt', party: 'اسم العميل', ph: 'من أساس أو اكتبه' },
  { k: 'sh', t: 'فواتير الشحن', kind: 'shipping_invoice', party: 'شركة الشحن', ph: 'اسم شركة الشحن' },
  { k: 'wb', t: 'بوليصة شحن', kind: 'shipping_waybill', party: 'شركة الشحن', ph: 'اسم شركة الشحن' },
  { k: 'fu', t: 'بنزين', kind: 'expense', party: 'المحطة', ph: 'اسم المحطة (اختياري)' },
  { k: 'pe', t: 'مشتريات خدمية', kind: 'expense', party: 'البيان', ph: 'مثال: ضيافة، مطبوعات، صيانة' },
  { k: 'pi', t: 'فواتير المشتريات', kind: 'expense', party: 'المورد', ph: 'اسم المورد' }
];
/* نسبة ضريبة القيمة المضافة المعتمدة في المدخلات (تُعدَّل هنا لأي دولة أو شركة أخرى) */
const INP_VAT = 0.15;
const inpTaxOf = k => k === 'sh' || k === 'fu' || k === 'pe' || k === 'pi';
/* فاتورة المشتريات (مورد بضاعة): أسطرها أصناف بكميات وأسعار، لا حسابات. أما بقية الفواتير الخاضعة للضريبة فأسطرها حسابات */
const inpGoods = k => k === 'pi', INP_MAXPL = 60;
/* مستند نقل لا مالي: بلا مبلغ ولا حساب (بوليصة الشحن عكس فاتورة الشحن) */
const inpNoAmt = k => k === 'wb';
const inpHasPk = k => k === 'wb' || k === 'sh';
const inpPk = v => String(v || '').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).trim();
const inpPkDraw = k => document.querySelectorAll('#inp-pkl, #inp-pk').forEach(el => { el.hidden = !inpHasPk(k); });
const inpAmtDraw = k => document.querySelectorAll('#inp-al, #inp-a').forEach(el => { el.hidden = inpNoAmt(k); });
const INP = { cust: null, cl: [], rows: [], arc: [], loaded: false, loading: false, err: '', f: 'all', busy: false, file: null, src: '', read: null };
const inpIt = k => INP_IT.find(x => x.k === k) || INP_IT[0];
const inpOf = r => { const d = r.data || {}; if (r.kind === 'expense') return d.item === 'fu' ? 'fu' : d.item === 'pi' ? 'pi' : 'pe'; return r.kind === 'receipt' ? 'rv' : r.kind === 'shipping_invoice' ? 'sh' : 'wb'; };
async function inpLoad(force) {
  if (INP.loading || (INP.loaded && !force)) return; INP.loading = true; INP.err = '';
  const q = '/rest/v1/documents?select=id,kind,file_name,doc_date,party,amount,data,created_at,archived_at&kind=in.(receipt,expense,shipping_invoice,shipping_waybill)';
  try { [INP.rows, INP.arc] = await Promise.all([cloud.http(q + '&archived_at=is.null&order=created_at.desc&limit=300'), cloud.http(q + '&archived_at=not.is.null&order=archived_at.desc&limit=300')]); INP.loaded = true; setTimeout(inpPurge, 0); }
  catch (e) { INP.err = 'تعذر جلب المدخلات: ' + ((e && e.message) || ''); }
  INP.loading = false; if (page === 'inputs') inpRedraw();
  if (INP.loaded) setTimeout(inpSync, 0);
}
function inpRedraw() { const h = $('#hist'); if (h && page === 'inputs') h.innerHTML = viewInputs(); }
const inpMoney = v => (+v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function viewInputs() {
  const head = '<h2>المدخلات</h2>';
  if (!asasPg('inputs')) return head + '<p class="note">هذا القسم لحساب المالك فقط.</p>';
  if (!INP.loaded && !INP.err) { inpLoad(); } else setTimeout(puTick, 0);
  const cnt = k => INP.rows.filter(r => inpOf(r) === k).length;
  const arc = INP.f === 'arc', rows = arc ? INP.arc : INP.rows.filter(r => INP.f === 'all' || inpOf(r) === INP.f);
  const list = INP.err ? `<p class="note">${esc(INP.err)}</p>` : !INP.loaded ? SKL(3) : !rows.length ? `<p class="note">${arc ? 'لا توجد مدخلات محذوفة.' : 'لا توجد مدخلات في هذا البند بعد.'}</p>` :
    `<div class="tw" style="max-height:none;overflow:visible"><table class="cu-t"><thead><tr><th>البند</th><th>التاريخ</th><th>الطرف</th><th>المبلغ</th><th>الملف</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(inpIt(inpOf(r)).t)}</td><td>${esc(r.doc_date || inbDate(r.created_at))}</td><td>${esc(r.party || '—')}${[r.data && r.data.desc, r.data && r.data.note].filter(Boolean).map(x => `<div class="mut">${esc(x)}</div>`).join('')}</td><td dir="ltr" style="text-align:right">${r.amount == null ? '—' : inpMoney(r.amount)}</td><td><button class="btn sm" type="button" data-inp="det" data-doc="${r.id}">التفاصيل</button> ${arc ? `<button class="btn sm" type="button" data-inp="back" data-doc="${r.id}">استرجاع</button><div class="mut">المتبقي ${inpLeft(r)} من ${INP_KEEP} يومًا</div>` : `<button class="btn sm" type="button" data-inp="del" data-doc="${r.id}" style="color:var(--bad)">حذف</button>`}</td></tr>`).join('')}</tbody></table></div>`;
  const ic = { cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-.01"/></svg>', file: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 21h14"/></svg>' };
  return head + `<p class="sub">أضف المدخل بالتصوير أو بإرفاق ملف أو يدويًا.</p>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 16px">
    <button class="btn primary" type="button" data-inp="cam" style="grid-column:1/-1;padding:18px 12px;font-size:1.05em;display:flex;gap:8px;align-items:center;justify-content:center"><span style="width:22px;height:22px;display:inline-flex">${ic.cam}</span>تصوير <small style="opacity:.85;font-weight:400">الأساس والأهم</small></button>
    <button class="btn" type="button" data-inp="file" style="padding:18px 12px;display:flex;gap:8px;align-items:center;justify-content:center"><span style="width:20px;height:20px;display:inline-flex">${ic.file}</span>إرفاق ملفات</button>
    <button class="btn" type="button" data-inp="manual" style="padding:18px 12px">إدخال يدوي</button>
  </div>
  <div class="tabs" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn sm ${INP.f === 'all' ? 'primary' : ''}" type="button" data-inp="f" data-k="all">الكل (${INP.rows.length})</button>${INP_IT.map(x => `<button class="btn sm ${INP.f === x.k ? 'primary' : ''}" type="button" data-inp="f" data-k="${x.k}">${x.t} (${cnt(x.k)})</button>`).join('')}${INP.arc.length || arc ? `<button class="btn sm ${arc ? 'primary' : ''}" type="button" data-inp="f" data-k="arc">المحذوفة (${INP.arc.length})</button>` : ''}</div>${list}`;
}
function inpDlg() { let d = document.getElementById('inp-d'); if (!d) { d = document.createElement('dialog'); d.id = 'inp-d'; d.style.width = 'min(560px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', inpClick); d.addEventListener('cancel', e => { e.preventDefault(); inpClose(); }); } return d; }
function inpClose() { clearInterval(INP.tm); if (INP.url) { URL.revokeObjectURL(INP.url); INP.url = ''; } const d = document.getElementById('inp-d'); if (d) { d.close(); d.remove(); } INP.file = null; INP.read = null; INP.cust = null; INP.cl = []; INP.asas = null; }
const inpB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
/* يصغّر الصورة إلى أقصى بُعد معيّن ويعيدها JPEG بصيغة base64؛ مشترك بين كل قراءات الصور (الإدخال، والمقارنة، وأرقام القطع) */
async function imgJpegB64(file, max, q) {
  const img = await new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; i.src = u; });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q || .85).split(',')[1];
}
const inpImgB64 = file => imgJpegB64(file, 2000);
/* صور العروض والطلبات: الوضوح نفسه بحجم أصغر بنحو الربع، فتُرفع أسرع من الجوال */
const aiImgB64 = file => imgJpegB64(file, 1800, .75);
/* قراءة «بصير»: تحديد البند واستخراج التاريخ والطرف والمبلغ. عند عدم توفر الخدمة يكمل الموظف البيانات يدويًا */
async function inpRead(file) {
  try {
    const nm = (file.name || '').toLowerCase(), pdf = file.type === 'application/pdf' || /\.pdf$/.test(nm);
    if (!pdf && !/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic)$/.test(nm)) return { off: 'الملف ليس صورة أو PDF، فأكمل البيانات يدويًا.' };
    if (pdf && file.size > 5 * 1048576) return { off: 'ملف PDF كبير على القراءة، فأكمل البيانات يدويًا.' };
    await Promise.race([accLoad(), new Promise(z => setTimeout(z, 6000))]);
    const accs = (ACC.rows || []).filter(a => a[3] === 1 && a[4] === 2).map(a => [a[0], a[1], a[2] != null ? accName(a[2]) : '']).slice(0, 400);
    const r = await cloud.http('/functions/v1/doc-vision', { method: 'POST', body: JSON.stringify(Object.assign(pdf ? { pdf: await inpB64(file) } : { image: await inpImgB64(file) }, accs.length ? { accounts: accs } : {})) });
    if (!r || typeof r !== 'object') return { off: 'لم يقرأ «بصير» الملف، فأكمل البيانات يدويًا.' };
    return { item: INP_IT.some(x => x.k === r.item) ? r.item : '', date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : '', party: String(r.party || '').slice(0, 120), amount: +r.amount > 0 ? +r.amount : '', note: String(r.note || '').slice(0, 200), inv: String(r.inv || '').slice(0, 40), parcels: +r.parcels > 0 ? +r.parcels : '', acct: (() => { const a = (ACC.rows || []).find(x => x[0] === +r.acct && x[3] === 1); return a ? accLabel(a) : ''; })(), ai: !!r.acct, pay: r.pay === 'credit' ? 'credit' : r.pay === 'cash' ? 'cash' : '', vn: String(r.vat_no || '').replace(/\D/g, '').slice(0, 15), zero: r.vat_rate === 0, lines: (r.item !== 'pi' && Array.isArray(r.lines) ? r.lines : []).slice(0, INP_MAXLN).map(l => ({ d: String((l && l.desc) || '').slice(0, 120), a: +(l && l.amount) > 0 ? +l.amount : '', ac: (() => { const a = (ACC.rows || []).find(x => x[0] === +(l && l.acct) && x[3] === 1); return a ? accLabel(a) : ''; })() })).filter(l => l.a), goods: (Array.isArray(r.lines) ? r.lines : []).slice(0, INP_MAXPL).map(l => ({ n: String((l && l.no) || '').slice(0, 40), d: String((l && l.desc) || '').slice(0, 120), q: +(l && l.qty) > 0 ? +l.qty : '', p: +(l && l.price) >= 0 && (l && l.price) !== '' && (l && l.price) != null ? +l.price : '' })).filter(l => l.q || l.n || l.d), dbg: r.debug ? String(r.debug.text || '').slice(0, 160) : '' };
  } catch (e) { return { off: e && e.status === 404 ? 'قراءة «بصير» للمستندات غير مفعّلة بعد، فأكمل البيانات يدويًا.' : e && e.status === 429 ? 'وصلت إلى الحد اليومي للقراءة، فأكمل البيانات يدويًا.' : 'تعذرت قراءة «بصير»، فأكمل البيانات يدويًا.' }; }
}
function inpTake(file, src) {
  if (!file) return; if (file.size > 25 * 1048576) { toast('حجم الملف أكبر من 25 ميغابايت'); return; }
  INP.file = file; INP.src = src; INP.read = null; INP.cust = null; INP.cl = []; INP.payMan = '';
  const d = inpDlg(); if (!d.open) d.showModal();
  clearInterval(INP.tm); if (INP.url) URL.revokeObjectURL(INP.url); INP.url = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
  const steps = ['يحدد نوع المستند…', 'يقرأ التاريخ…', 'يقرأ الطرف…', 'يقرأ المبلغ…', 'يراجع القراءة…'];
  d.innerHTML = `<div class="h"><b>«بصير» يقرأ المدخل</b></div><div class="b" style="padding:18px;text-align:center"><style>#inp-sc{position:relative;display:inline-block;max-width:100%;border-radius:12px;overflow:hidden;border:1px solid var(--bsr-line);box-shadow:0 0 0 4px var(--bsr-soft)}#inp-sc img{display:block;height:34vh;width:auto;max-width:100%;object-fit:contain}#inp-sc i{position:absolute;left:0;right:0;height:3px;top:0;background:linear-gradient(90deg,transparent,var(--bsr-gold),transparent);box-shadow:0 0 14px 3px var(--bsr-gold);animation:inpScan 1.8s ease-in-out infinite alternate}@keyframes inpScan{to{top:calc(100% - 3px)}}@media (prefers-reduced-motion:reduce){#inp-sc i{animation:none;top:50%}}</style>
    ${INP.url ? `<div id="inp-sc"><img src="${INP.url}" alt="" onload="(function(m){var f=m.parentNode,r=m.naturalWidth/m.naturalHeight;if(!(r>0))return;var P=function(e,k,v){e.style.setProperty(k,v,'important')};P(f,'display','block');P(f,'margin','0 auto');P(f,'aspect-ratio',String(r));P(f,'width','min(100%,'+(r*46).toFixed(2)+'vh)');P(m,'width','100%');P(m,'height','100%');P(m,'max-width','none');P(m,'object-fit','cover')})(this)"><i></i></div>` : `<div style="font-size:3.4em;line-height:1">${typeof bsrIco === 'function' ? bsrIco('read') : ''}</div>`}
    <p style="margin:14px 0 2px;display:flex;gap:8px;align-items:center;justify-content:center;font-weight:700;color:var(--bsr)">${INP.url && typeof bsrIco === 'function' ? bsrIco('read') : ''}<span id="inp-st">${steps[0]}</span></p><p class="mut" dir="auto" style="margin:0">${esc(file.name || 'صورة')}</p></div>`;
  let si = 0; INP.tm = setInterval(() => { const e = document.getElementById('inp-st'); if (!e) { clearInterval(INP.tm); return; } si = Math.min(si + 1, steps.length - 1); e.textContent = steps[si]; }, 1500);
  inpRead(file).then(async r => { clearInterval(INP.tm); if (INP.file !== file) return; if (!INP.loaded) await Promise.race([inpLoad(), new Promise(z => setTimeout(z, 4000))]); if (INP.file !== file) return; inpApplyLearn(r); INP.read = r; if (r && r.item === 'pi' && typeof puWarm === 'function') puWarm(r); inpForm(); if (r && r.item && ((r.date && +r.amount > 0) || r.inv)) { const x = await inpDupFind(r.item, r.date, r.amount, r.party, r.inv); if (x && INP.file === file) inpDupAsk(x); } });
}
/* يقدّم ما تعلّمه البرنامج من اختيارات الموظف على قراءة «بصير»: عند غياب البند أو تكرار الاختيار مرتين فأكثر لهذا الطرف */
function inpApplyLearn(r) {
  if (!r || r.off || !r.party) return; const l = inpLearn(r.party); if (!l) return;
  const take = !r.item || (r.item !== l.item && l.itemN >= 2 && !(inpHasPk(r.item) && inpHasPk(l.item))); if (take) { r.item = l.item; r.learned = 1; }
  if (r.item === l.item && l.acct && inpTaxOf(r.item) && !inpGoods(r.item) && r.lines && r.lines.length && ACC.rows) { const a = ACC.rows.find(x => x[0] === l.acct.no && x[3] === 1); if (a && (take || !r.lines[0].ac)) { r.lines[0].ac = accLabel(a); r.learned = 1; } }
  if (r.item === l.item && l.acct && inpAccNeeded(r.item) && (take || !r.acct) && ACC.rows) { const a = ACC.rows.find(x => x[0] === l.acct.no && x[3] === 1); if (a) { r.acct = accLabel(a); r.ai = true; r.learned = 1; } }
}
/* إدخال يدوي: شاشة المراجعة فارغة بلا قراءة «بصير»؛ والملف يُرفق من داخلها قبل «اعتمد» */
function inpManual() { inpClose(); Object.assign(INP, { src: 'manual', payMan: '', read: { manual: true } }); Object.assign(RV, { file: undefined, kind: '', acc: '', txt: '' }); if (!INP.loaded) inpLoad(); inpForm(); }
function inpForm() {
  const d = inpDlg(); if (!d.open) d.showModal(); const r = INP.read || {}, it = inpIt(r.item || 'rv');
  const none = !r.manual && !r.off && !r.item && !r.party && !r.amount;
  const msg = r.manual ? '' : r.off ? `<p class="note">${esc(r.off)}</p>` : none ? `<p class="note">لم يتعرف «بصير» على المستند. صوّره مستقيمًا من الأعلى وبلا خلفية، أو اختر البند وأكمل البيانات.${r.dbg ? `<small dir="auto" style="display:block;opacity:.6;margin-top:6px">${esc(r.dbg)}</small>` : ''}</p>` : `<p class="mut" style="display:flex;gap:8px;align-items:center">${typeof bsrIco === 'function' ? bsrIco('done') : ''}هذه قراءة «بصير». راجعها قبل «اعتمد».${r.learned ? ' واستعان بإدخالاتك السابقة لهذا الطرف في البند والحساب.' : ''}</p>`;
  const parties = [...new Set(INP.rows.map(x => x.party).filter(Boolean))].slice(0, 60);
  d.innerHTML = `<div class="h"><b>${r.manual ? 'إدخال يدوي' : 'مراجعة المدخل'}</b><div style="display:flex;gap:8px"><button class="btn sm primary" type="button" data-inp="save">اعتمد</button><button class="btn sm" type="button" data-inp="x">إلغاء</button></div></div>
  <div class="b" style="padding:14px 18px;display:grid;gap:10px">${msg}<p class="mut" id="inp-as" hidden style="margin:0"></p><p class="mut" dir="auto" style="margin:0">${INP.file ? esc(INP.file.name || 'صورة') : 'لم يُرفق ملف'}${INP.file && !r.manual ? '' : ` <button class="btn sm" type="button" data-inp="pick">${INP.file ? 'تغيير الملف' : 'إرفاق الملف'}</button>`}</p>
  <label class="mut" for="inp-k">البند</label><select id="inp-k" data-inp-sel style="width:100%"><option value="" ${r.item ? 'hidden' : 'selected'} disabled>اختر البند</option>${INP_IT.map(x => `<option value="${x.k}" ${x.k === r.item ? 'selected' : ''}>${x.t}</option>`).join('')}</select>
  <label class="mut" for="inp-d2">التاريخ</label><input id="inp-d2" type="date" value="${esc(r.date || '')}" style="width:100%">
  <label class="mut" for="inp-p" id="inp-pl">${esc(it.party)}</label><input type="text" id="inp-p" placeholder="${esc(it.ph)}" value="${esc(r.party || '')}" autocomplete="off" style="width:100%"><div id="inp-cs"></div><p id="inp-cpk" class="mut" style="margin:0"></p>
  <label class="mut" for="inp-pk" id="inp-pkl" ${inpHasPk(it.k) ? '' : 'hidden'}>عدد الطرود</label><input type="text" id="inp-pk" value="${esc(r.parcels || '')}" inputmode="numeric" maxlength="5" dir="ltr" autocomplete="off" ${inpHasPk(it.k) ? '' : 'hidden'} style="width:100%;text-align:right">
  <div id="inp-ln"></div>
  <label class="mut" for="inp-a" id="inp-al">${inpGoods(it.k) ? 'الإجمالي (كما في الفاتورة)' : inpTaxOf(it.k) ? 'الإجمالي (مجموع الأسطر)' : 'المبلغ'}</label><input id="inp-a" type="number" inputmode="decimal" min="0" step="0.01" value="${r.amount || ''}" placeholder="0.00" style="width:100%"><p id="inp-bal" class="mut" role="status" hidden style="margin:0"></p><div id="inp-tx"></div>
  <div id="inp-rb"></div><label class="mut" for="inp-iv" id="inp-ivl">${inpIvl(it.k)}</label><input type="text" id="inp-iv" value="${esc(r.inv || '')}" maxlength="40" dir="ltr" autocomplete="off" style="width:100%;text-align:right">
  <div id="inp-ac-w" data-v="${esc(r.acct || '')}" data-ai="${r.acct && r.ai ? 1 : ''}"></div>
  <label class="mut" for="inp-ds" id="inp-dsl" ${inpByLine(it.k) ? 'hidden' : ''}>البيان</label><input type="text" id="inp-ds" value="${esc(r.note || '')}" maxlength="200" ${inpByLine(it.k) ? 'hidden' : ''} style="width:100%">
  <label class="mut" for="inp-n">ملاحظة (اختياري)</label><input type="text" id="inp-n" value="${esc(r.memo || '')}" maxlength="200" style="width:100%"></div>`;
  if (r.man) d.querySelector('#inp-a').dataset.man = '1';
  inpAmtDraw(it.k); inpLnDraw(r, it.k); inpTaxDraw(r); accLoad().then(() => { inpAccDraw(); inpLnSugg(); }); inpAccDraw(); inpCustDraw(r.item === 'rv' && !INP.cust && r.party);
}
const inpIvl = k => k === 'rv' ? 'رقم السند أو الحوالة (اختياري)' : k === 'wb' ? 'رقم البوليصة (اختياري)' : 'رقم الفاتورة';
/* البيان وصف المستند (يقرؤه «بصير» ويُرسل للنظام المحاسبي)، والملاحظة للموظف وحده. فواتير الأسطر بيانها داخل كل سطر */
const inpByLine = k => inpTaxOf(k) && !inpGoods(k);
function inpDsDraw(k) { const d = inpDlg(); ['#inp-ds', '#inp-dsl'].forEach(s => { const e = d.querySelector(s); if (e) e.hidden = inpByLine(k); }); }
/* البنود التي ينشئها «اعتمد» في النظام المحاسبي أيضًا، ونوع مستند كل منها هناك */
const INP_ACCT = { pi: 'purchase_invoice', rv: 'receipt' }, inpToAsas = k => !!INP_ACCT[k] && typeof asasExec === 'function' && asasExec();
/* ===== سند القبض في النظام المحاسبي: نقدي إلى صندوق أو تحويل إلى بنك. الصناديق والبنوك تُقرأ من أساس ولا تُثبَّت في الكود ===== */
const RV = { refs: null, busy: false, err: '', kind: '', acc: '' };
const rvAccs = k => ((RV.refs && RV.refs.methods) || []).filter(m => (k === 'cash') === (m.kind === 'cash')).flatMap(m => m.accounts.map(a => ({ v: m.id + ':' + a.id, name: a.name, m: m.name })));
const acctCall = b => cloud.http('/functions/v1/acct-write', { method: 'POST', body: JSON.stringify(b) });
async function rvBranch() { if (!INP.br) { const r = await dgCall('asas-read', { action: 'customers', q: '' }); INP.br = String((r && r.branchId) || ''); } return INP.br; }
async function rvLoad() {
  if (RV.refs || RV.busy) return; RV.busy = true; RV.err = '';
  try { RV.refs = await acctCall({ action: 'refs', branchId: await rvBranch() }); } catch (e) { RV.err = (e && e.data && e.data.error) || 'تعذّرت قراءة الصناديق والبنوك من أساس.'; }
  RV.busy = false; if (document.getElementById('inp-rb')) rvDraw();
}
/* الاقتراح: طريقة الدفع من نص السند الذي قرأه «بصير»، والحساب باسم البنك إن ذُكر، وإلا آخر حساب استُعمل للطريقة نفسها */
function rvGuess(r) {
  const t = [r.note, r.pay].join(' '); RV.kind = /تحويل|حوال|على بنك|بنك|مصرف|iban|transfer/i.test(t) && !/شيك/.test(t) ? 'transfer' : /نقد|كاش|cash/i.test(t) ? 'cash' : ''; RV.acc = ''; RV.txt = t;
}
function rvPickAcc() {
  const L = rvAccs(RV.kind); if (L.some(a => a.v === RV.acc)) return; RV.acc = ''; if (!L.length) return;
  const tk = inpTok(RV.txt).filter(w => !/^(بنك|البنك|مصرف|حساب|تحويل|حواله|على|مبلغ|سند|قبض|رقم)$/.test(w)), by = RV.kind === 'transfer' ? L.filter(a => inpTok(a.name).some(w => tk.includes(w))) : [];
  const last = INP.rows.find(x => x.data && x.data.rpay && x.data.rpay.kind === RV.kind && L.some(a => a.v === x.data.rpay.acc));
  RV.acc = by.length === 1 ? by[0].v : last ? last.data.rpay.acc : L.length === 1 ? L[0].v : '';
}
function rvDraw() {
  const w = document.getElementById('inp-rb'), k = (inpDlg().querySelector('#inp-k') || {}).value; if (!w) return;
  if (k !== 'rv' || !inpToAsas('rv')) { w.innerHTML = ''; return; }
  if (RV.file !== INP.file) { RV.file = INP.file; if (INP.src !== 'manual') rvGuess(INP.read || {}); } /* التخمين مرة واحدة لكل ملف، فلا يُمحى اختيار الموظف. اليدوي بلا تخمين */
  if (!RV.refs && !RV.err) rvLoad(); rvPickAcc(); const L = rvAccs(RV.kind);
  w.innerHTML = `<div style="display:grid;gap:10px"><div><label class="mut">طريقة الدفع</label><span style="display:flex;gap:6px">${[['cash', 'نقدي'], ['transfer', 'تحويل']].map(x => `<button type="button" class="btn sm ${x[0] === RV.kind ? 'primary' : ''}" data-inp="rvk" data-v="${x[0]}" aria-pressed="${x[0] === RV.kind}">${x[1]}</button>`).join('')}</span></div>
  ${RV.err ? `<p class="note" style="margin:0">${esc(RV.err)} <button type="button" class="btn sm" data-inp="rvr">إعادة المحاولة</button></p>` : !RV.kind ? '' : !RV.refs ? '<p class="mut" role="status" style="margin:0">جارٍ قراءة الحسابات من أساس…</p>' : L.length ? `<div><label class="mut" for="inp-ra">${RV.kind === 'cash' ? 'الصندوق' : 'البنك'}</label><select id="inp-ra" style="width:100%"><option value="" ${RV.acc ? 'hidden' : 'selected'} disabled>اختر ${RV.kind === 'cash' ? 'الصندوق' : 'البنك'}</option>${L.map(a => `<option value="${a.v}" ${a.v === RV.acc ? 'selected' : ''}>${esc(a.name || a.m)}</option>`).join('')}</select></div>` : `<p class="note" style="margin:0">لا يوجد ${RV.kind === 'cash' ? 'صندوق' : 'حساب بنكي'} مرتبط بالفرع في أساس.</p>`}</div>`;
}
/* ما على العميل في أساس وما يبقى بعد السند، ويتغير مع المبلغ. الزيادة تنبيه لا يمنع. من لا يملك صلاحية الذمم لا يظهر له */
const rvBalOk = () => RC.loaded && RC.upd > (RV.stale || 0) && Date.now() - RC.upd < 60000;
async function rvBalLoad() {
  if (RV.balBusy || !INP.cust || rvBalOk()) return; RV.balBusy = true;
  for (let k = 0; k < 60 && RC.loading; k++) await new Promise(r => setTimeout(r, 250));
  if (!rvBalOk()) await rcLoad(true); RV.balBusy = false; RV.balFail = rvBalOk() ? 0 : Date.now(); rvBal(true);
}
function rvBal(done) {
  const el = document.getElementById('inp-bal'), d = inpDlg(); if (!el) return; const v = id => (d.querySelector(id) || {}).value, set = h => { el.hidden = !h; el.innerHTML = h; };
  if (v('#inp-k') !== 'rv' || !INP.cust || !(asasPg('asas-recv') || asasPg('asas-rcpt'))) return set('');
  /* بعد قراءة فاشلة لا تُعاد مع كل رقم يُكتب، بل بعد نصف دقيقة */
  if (!rvBalOk()) { if (done || Date.now() - (RV.balFail || 0) < 30000) return set(/^هذا القسم/.test(RC.autoErr) ? '' : 'تعذّرت قراءة رصيد العميل من أساس'); rvBalLoad(); return set('جارٍ قراءة رصيد العميل من أساس…'); }
  const c = RC.rows.find(x => String(x.id) === String(INP.cust.id)); if (!c) return set('');
  const n = x => '<b><bdi dir="ltr">' + stkNf(x) + '</bdi></b>', b = Math.round((+c.balance || 0) * 100) / 100, a = Math.round((+v('#inp-a') || 0) * 100) / 100, left = Math.round((b - a) * 100) / 100;
  set((b > 0 ? 'عليه ' + n(b) : b < 0 ? 'له ' + n(-b) : 'لا مستحقات عليه') + (!(a > 0) ? '' : ' · ' + (left > 0 ? 'يبقى ' + n(left) : left === 0 ? '<span class="asb ok">سُدّد كاملًا</span>' : `<span class="asb eq">زيادة <bdi dir="ltr">${stkNf(Math.min(a, -left))}</bdi></span>`)));
}
/* ما ينقص السند قبل الاعتماد (نص قصير)، أو فارغ */
const rvMissing = () => !INP.cust ? 'اختر العميل من قائمة أساس' : !RV.kind ? 'اختر طريقة الدفع' : !RV.acc ? (RV.kind === 'cash' ? 'اختر الصندوق' : 'اختر البنك') : '';
async function rvPush(g, amt) {
  const [mid, aid] = RV.acc.split(':'), T = Math.round(amt * 100) / 100, doc = { type: 'receipt', branchId: await rvBranch(), partyId: +INP.cust.id, partyName: INP.cust.name, paymentMethodId: +mid, paymentAccountId: +aid, amount: T, date: g('#inp-d2'), ref: g('#inp-iv') || undefined, note: g('#inp-ds') || undefined };
  const key = 'rv-' + inpHash([doc.partyId, aid, T, doc.date, doc.ref || '']); if (INP.asas && INP.asas.key === key) return INP.asas.res; /* أُنشئ في أساس وتعذّر الحفظ عندنا: لا إنشاء ثانٍ */
  try {
    puDlg('<div class="b" style="padding:18px"><p class="mut" role="status" style="margin:0">جارٍ إنشاء سند القبض في أساس…</p></div>');
    if (!RC.loaded) await rcLoad(true); const cu = RC.rows.find(c => String(c.id) === String(INP.cust.id)) || { id: INP.cust.id, name: INP.cust.name }, ne = await custAcc(cu);
    if (ne) return puAsasFail('حساب العميل غير معروف في أساس', `<p class="note">${esc(ne)}</p>`); doc.partyAccountId = +cu.acc;
    const r = await acctCall({ action: 'create', confirm: true, expectTotal: T, docKey: key, doc }), x = (r && r.result) || {};
    if (!x.id) return puAsasFail('تعذّر تأكيد الإنشاء في أساس', '<p class="note">لم يصل رقم السند. تحقق من سندات القبض في أساس قبل أي إعادة.</p>');
    const res = { id: x.id, no: x.no, entryNo: x.entryNo, total: x.total ?? T, kind: 'receipt' }; INP.asas = { key, res }; RV.stale = Date.now();
    try { await rvAttach(x.id); } catch (_) { res.noImg = true; }
    const d = document.getElementById('pu-d'); if (d) d.close(); return res;
  } catch (e) {
    const d = (e && e.data) || {}, errs = (d.result && d.result.errors) || [], pv = d.previous && d.previous.result;
    if (e && (e.status === 0 || e.status === 502 || e.name === 'AbortError')) return puAsasFail('انقطع الاتصال', `<p class="note">${esc(d.error || 'قد يكون السند أُنشئ في أساس. تحقق من سندات القبض فيه قبل أي إعادة.')}</p>`);
    if (e && e.status === 409) return puAsasFail('سبق إنشاء هذا السند في أساس', `<p class="note">${esc(d.error || '')}${pv && pv.no ? ' (رقم ' + esc(pv.no) + ')' : ''}</p>`);
    return puAsasFail('رفض أساس السند', errs.length ? `<ul>${errs.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : `<p class="note">${esc(d.error || (e && e.message) || 'تعذّر الإنشاء')}</p>`);
  }
}
const inpHash = a => { const s = JSON.stringify(a); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '-' + s.length.toString(36) + '-' + String(a[4]).replace(/[^A-Za-z0-9]/g, '').slice(0, 20); };
/* صورة السند أو الحوالة إثباتًا داخل السند في أساس */
async function rvAttach(id) {
  const f = INP.file, pdf = f.type === 'application/pdf'; if (!pdf && !/^image\//.test(f.type || '')) return;
  await acctCall({ action: 'attach', confirm: true, id, name: pdf ? f.name || 'receipt.pdf' : 'receipt-' + id + '.jpg', mime: pdf ? f.type : 'image/jpeg', data: pdf ? await inpB64(f) : await inpImgB64(f) });
}
/* السندات التي لم تعد في أساس (يحكم الخادم بقراءة السند نفسه) */
async function rvGone(ids) { const r = await acctCall({ action: 'check', branchId: await rvBranch(), ids: ids.slice(0, 50) }); return new Set(((r && r.checked && r.gone) || []).map(String)); }
/* عميل سند القبض: يُختار من عملاء أساس (قراءة فقط) ويُحفظ رقمه مع المدخل. يبحث تلقائيًا بالاسم الذي قرأه «بصير» */
let _inpCt = 0;
function inpCustDraw(auto) {
  const d = inpDlg(), sg = d.querySelector('#inp-cs'), pk = d.querySelector('#inp-cpk'), p = d.querySelector('#inp-p'), k = (d.querySelector('#inp-k') || {}).value || '';
  if (!sg || !pk || !p) return; clearTimeout(_inpCt); rvBal();
  if (k !== 'rv') { sg.innerHTML = ''; pk.textContent = ''; return; }
  if (INP.cust) { sg.innerHTML = ''; pk.textContent = 'مرتبط بعميل أساس رقمه: ' + (INP.cust.no || INP.cust.id); return; }
  const q = (typeof auto === 'string' ? auto : p.value).trim();
  pk.textContent = q ? 'غير مرتبط بعميل في أساس بعد. اختر العميل من القائمة.' : '';
  if (!q || !asasLook()) { sg.innerHTML = ''; return; }
  sg.innerHTML = '<p class="note" style="margin:0">يجري البحث في أساس…</p>';
  _inpCt = setTimeout(async () => {
    try {
      const r = await dgCall('asas-read', { action: 'customers', q }); if (p.value.trim() !== q.trim() && typeof auto !== 'string') return;
      if (r && r.branchId) INP.br = String(r.branchId); if (INP.cust) return; const l = (r && r.customers) || []; INP.cl = l;
      sg.innerHTML = l.length ? `<div class="rt-sugs" role="listbox" aria-label="العملاء">${l.slice(0, 12).map((c, i) => `<button type="button" class="rt-sug" role="option" data-inp="cpick" data-i="${i}">${esc(c.name)}${c.no ? ' · ' + esc(c.no) : ''}</button>`).join('')}</div>` : '<p class="note" style="margin:0">لا يوجد عميل بهذا الاسم في أساس.</p>';
    } catch (err) { sg.innerHTML = `<p class="note" style="margin:0">${dgErr(err)}</p>`; }
  }, 350);
}
/* الفاتورة بالضريبة: نوعها (نقدي أو آجل) والرقم الضريبي للمورد ونسبة الضريبة، ويُحسب المبلغ قبل الضريبة والضريبة من الإجمالي */
function inpVat(total, rate) { const t = +total || 0, r = +rate || 0; const base = r ? Math.round(t / (1 + INP_VAT) * 100) / 100 : t; return { base, tax: Math.round((t - base) * 100) / 100 }; }
function inpTaxDraw(r) {
  const d = inpDlg(), w = d.querySelector('#inp-tx'); if (!w) return; r = r || INP.read || {};
  const k = (d.querySelector('#inp-k') || {}).value || r.item || ''; const an = d.querySelector('#inp-as'); if (an) { an.hidden = !inpToAsas(k); an.textContent = 'عند «اعتمد» ' + (k === 'rv' ? 'يُنشأ سند القبض' : 'تُنشأ فاتورة الشراء') + ' في أساس أيضًا.'; } rvDraw(); if (!inpTaxOf(k)) { w.innerHTML = ''; return; }
  const pay = INP.payMan || (k === 'sh' ? '' : (INP.read || {}).pay) || 'cash', vn = (d.querySelector('#inp-vn') || {}).value ?? r.vn ?? '';
  const sg = (id, a, v, items) => `<input id="${id}" type="hidden" value="${v}"><span style="display:flex;gap:6px">${items.map(x => `<button type="button" class="btn sm ${x[0] === v ? 'primary' : ''}" data-inp="${a}" data-v="${x[0]}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('')}</span>`;
  w.innerHTML = `<div style="display:grid;gap:10px;margin-top:10px"><div><label class="mut">نوع الفاتورة</label>${sg('inp-pay', 'pay', pay, [['cash', 'نقدي'], ['credit', 'آجل']])}</div>
  <div><label class="mut" for="inp-vn">الرقم الضريبي للمورد</label><input type="text" id="inp-vn" inputmode="numeric" maxlength="15" dir="ltr" autocomplete="off" value="${esc(vn)}" style="width:100%;text-align:right"></div>
  <p id="inp-tt" class="mut" style="margin:0"></p></div>`; inpTaxSum();
}
function inpTaxSum() {
  const d = inpDlg(), t = d.querySelector('#inp-tt'); if (!t) return; const a = +(d.querySelector('#inp-a') || {}).value || 0, v = inpVat(a, 1), f = n => n.toFixed(2);
  t.textContent = a > 0 ? 'قبل الضريبة ' + f(v.base) + ' · الضريبة ' + f(v.tax) + ' · الإجمالي ' + f(a) : 'اكتب الإجمالي شاملًا الضريبة ليُحسب ما قبلها.';
}
/* أسطر الفاتورة: لكل سطر بيان وحساب وإجمالي شامل الضريبة؛ مجموعها هو إجمالي المدخل. الفواتير الخاضعة للضريبة فقط (الشحن والبنزين والمشتريات الخدمية) */
const INP_MAXLN = 12;
function inpLnRead() { return [...inpDlg().querySelectorAll('.inp-lr')].map(r => ({ d: (r.querySelector('.ld') || {}).value || '', a: (r.querySelector('.la') || {}).value || '', ac: (r.querySelector('.lac') || {}).value || '' })); }
function inpLnDraw(r, k) {
  const d = inpDlg(), w = d.querySelector('#inp-ln'); if (!w) return; k = k || (d.querySelector('#inp-k') || {}).value || '';
  const a = d.querySelector('#inp-a'); if (a) a.readOnly = inpTaxOf(k) && !inpGoods(k);
  if (inpGoods(k)) return inpPlDraw(r);
  if (!inpTaxOf(k)) { w.innerHTML = ''; return; }
  let ls = r && Array.isArray(r.lines) && r.lines.length ? r.lines : inpLnRead(); if (!ls.length) ls = [{ d: '', a: r && r.amount ? r.amount : (a && a.value) || '', ac: (r && r.acct) || '' }];
  const st = w.querySelector('.inp-lr') ? '' : (d.querySelector('#inp-ds') || {}).value || (INP.read || {}).note || ''; /* في أول رسم للأسطر فقط */ if (st && !ls.some(l => l.d)) ls[0] = { ...ls[0], d: st.slice(0, 120) };
  w.innerHTML = `<label class="mut">أسطر الفاتورة</label><div style="display:grid;gap:8px;margin-top:4px">${ls.map((l, i) => `<div class="inp-lr" style="border:0.5px solid var(--border);border-radius:10px;padding:8px;display:grid;gap:6px">
    <div style="display:flex;gap:6px"><input type="text" class="ld" placeholder="البيان (اختياري)" value="${esc(l.d || '')}" maxlength="120">${ls.length > 1 ? `<button type="button" class="btn sm" data-inp="ldel" data-i="${i}">حذف السطر</button>` : ''}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px"><input class="lac" type="hidden" id="inp-la-${i}" value="${esc(l.ac || '')}"><button type="button" class="btn" data-inp="lacc" data-i="${i}" style="display:flex;justify-content:space-between;gap:8px;text-align:start;min-width:0"><span class="lat" style="overflow-wrap:anywhere;white-space:normal;min-width:0">${l.ac ? esc(l.ac) : 'اختر الحساب'}</span><span class="mut">▾</span></button><input class="la" type="number" inputmode="decimal" min="0" step="0.01" placeholder="الإجمالي" value="${esc(l.a)}"></div></div>`).join('')}</div>${ls.length < INP_MAXLN ? '<button type="button" class="btn sm" data-inp="ladd" style="margin-top:6px">إضافة سطر</button>' : ''}`;
  inpLnSum(); inpLnSugg();
}
/* أسطر فاتورة المشتريات: رقم الصنف والبيان والكمية والسعر قبل الضريبة. الإجمالي النهائي يُقترح من الأسطر والضريبة ويبقى للموظف تعديله ليطابق الفاتورة المطبوعة */
function inpPlRead() { return [...inpDlg().querySelectorAll('.inp-pr')].map(r => { const g = c => (r.querySelector(c) || {}).value || ''; return { n: g('.pn'), d: g('.pd'), q: g('.pq'), p: g('.pp') }; }); }
function inpPlDraw(r) {
  const d = inpDlg(), w = d.querySelector('#inp-ln'); if (!w) return;
  let ls = r && Array.isArray(r.goods) && r.goods.length ? r.goods : r && Array.isArray(r.lines) && r.lines.length && r.lines[0] && 'q' in r.lines[0] ? r.lines : inpPlRead(); if (!ls.length) ls = [{ n: '', d: '', q: '', p: '' }];
  const inp = (c, ph, v, ex) => `<input type="text" class="${c}" placeholder="${ph}" value="${esc(v)}" ${ex || ''}>`;
  w.innerHTML = `<label class="mut">الأصناف</label><div class="ipl-w">${ls.map((l, i) => `<div class="inp-pr">
    <div class="ipl-a">${inp('pn', 'رقم الصنف', l.n || '', 'maxlength="40" dir="ltr" style="text-align:right"')}${inp('pd', 'البيان', l.d || '', 'maxlength="120"')}${ls.length > 1 ? `<button type="button" class="btn sm" data-inp="ldel" data-i="${i}">حذف</button>` : ''}</div>
    <div class="ipl-b mut ipl-h" aria-hidden="true"><span>الكمية</span><span>السعر</span><span>المجموع</span></div><div class="ipl-b">${inp('pq', 'الكمية', l.q === '' || l.q == null ? '' : l.q, 'type="number" inputmode="decimal" min="0" step="any"')}${inp('pp', 'السعر', l.p === '' || l.p == null ? '' : l.p, 'type="number" inputmode="decimal" min="0" step="0.01"')}<span class="mut pt"></span></div></div>`).join('')}
    ${ls.length < INP_MAXPL ? '<button type="button" class="btn sm" data-inp="ladd">+ إضافة صنف</button>' : ''}<p id="inp-pt" class="mut" style="margin:0"></p></div>`;
  inpPlSum(true);
}
/* مجموع الأصناف قبل الضريبة، والإجمالي المتوقع بعد الضريبة؛ يملأ حقل الإجمالي ما لم يعدّله الموظف بيده */
function inpPlSum(init) {
  const d = inpDlg(), a = d.querySelector('#inp-a'); if (!a) return; let sub = 0;
  d.querySelectorAll('.inp-pr').forEach(r => { const q = +(r.querySelector('.pq') || {}).value || 0, p = +(r.querySelector('.pp') || {}).value || 0, t = Math.round(q * p * 100) / 100; sub += t; const e = r.querySelector('.pt'); if (e) e.textContent = q && p ? t.toFixed(2) : ''; });
  sub = Math.round(sub * 100) / 100; const rate = INP_VAT, tot = Math.round(sub * (1 + rate) * 100) / 100, cur = +a.value || 0, hint = d.querySelector('#inp-pt');
  if (sub > 0 && (!cur || (!a.dataset.man && !init))) a.value = tot;
  if (hint) hint.textContent = sub > 0 && cur && Math.abs(cur - tot) > 0.05 ? 'مجموع الأصناف مع الضريبة ' + tot.toFixed(2) + ' ويختلف عن الإجمالي المكتوب' : '';
  inpTaxSum();
}
function inpLnSum() { const d = inpDlg(), a = d.querySelector('#inp-a'); if (!a || !a.readOnly) return; const t = inpLnRead().reduce((s, l) => s + (+l.a || 0), 0); a.value = t > 0 ? (Math.round(t * 100) / 100) : ''; inpTaxSum(); }
/* يقترح حساب السطر الأول من تعلّم «بصير» إن كان فارغًا */
function inpLnSugg() {
  const d = inpDlg(), r = d.querySelector('.inp-lr'); if (!r || !ACC.rows) return; const c = r.querySelector('.lac'); if (!c || c.value) return;
  const k = (d.querySelector('#inp-k') || {}).value || '', no = accSuggest(k, (d.querySelector('#inp-p') || {}).value || ''), a = no != null ? ACC.rows.find(x => x[0] === no && x[3] === 1) : null;
  if (a) { c.value = accLabel(a); const t = r.querySelector('.lat'); if (t) t.textContent = c.value; }
}
function inpPick(src, then) {
  let f = document.getElementById('inp-f'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'inp-f'; f.accept = 'image/*,.pdf,.xlsx,.xls,.csv'; f.hidden = true; document.body.appendChild(f); }
  f.value = ''; f.onchange = () => { const x = f.files && f.files[0]; if (x) then(x, src); }; f.click();
}
/* فحص التكرار حسب المحتوى: نفس البند والتاريخ والمبلغ ونفس الطرف (أو أحدهما بلا طرف). تصوير الفاتورة مرة ثانية يعطي ملفًا مختلفًا فلا يكفي فحص الملف */
const inpNz = t => String(t || '').replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
const inpIv = t => String(t || '').toUpperCase().replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/(^|\D)0+(?=\d)/g, '$1').replace(/[^A-Z0-9]/g, '');
const inpTok = t => inpNz(t).replace(/[^a-z0-9\u0621-\u064a ]/g, ' ').split(' ').filter(w => w.length >= 3);
/* تشابه الطرف بتساهل: بصير لا يكتب اسم الطرف بالصيغة نفسها كل مرة، فيكفي تطابق كلمة مميزة أو احتواء أحد الاسمين الآخر */
const inpPartyLike = (a, b) => { const x = inpNz(a), y = inpNz(b); if (!x || !y || x === y || x.includes(y) || y.includes(x)) return true; const tb = inpTok(b); return inpTok(a).some(w => tb.includes(w)); };
async function inpDupFind(k, dt, amt, party, inv) {
  const it = inpIt(k); if (!it) return null;
  try {
    const iv = inpIv(inv), raw = String(inv || '').replace(/\D/g, '').replace(/^0+/, '');
    if (iv) { /* رقم الفاتورة نفسه: مكرر مهما اختلف التاريخ أو المبلغ. الأرقام الطويلة (6 فأكثر) لا تحتاج تطابق الطرف، والقصيرة تحتاجه. تُفحص أيضًا المدخلات القديمة التي كُتب رقمها في الملاحظة */
      const rs = await cloud.http('/rest/v1/documents?select=id,kind,doc_date,party,amount,data,created_at&kind=eq.' + it.kind + '&archived_at=is.null&order=created_at.desc&limit=500');
      const h = (Array.isArray(rs) ? rs : []).find(r => { if (inpOf(r) !== k) return false; const d = r.data || {};
        const same = inpIv(d.inv) === iv || (raw.length >= 4 && new RegExp('(^|\\D)0*' + raw + '(\\D|$)').test(String(d.note || '')));
        return same && (iv.replace(/\D/g, '').length >= 6 || inpPartyLike(party, r.party)); });
      if (h) return Object.assign({ byInv: true }, h);
    }
    if (!dt || !(+amt > 0)) return null;
    const rs = await cloud.http('/rest/v1/documents?select=id,kind,doc_date,party,amount,data,created_at&kind=eq.' + it.kind + '&doc_date=eq.' + encodeURIComponent(dt) + '&amount=eq.' + (+amt) + '&archived_at=is.null&limit=30');
    return (Array.isArray(rs) ? rs : []).find(r => inpOf(r) === k && inpPartyLike(party, r.party)) || null;
  } catch (e) { return null; }
}
/* البوليصة بلا رقم ولا مبلغ: التشابه تنبيه لا منع */
async function inpSameWb(dt, party, pk) {
  try { const rs = await cloud.http('/rest/v1/documents?select=party,data&kind=eq.' + inpIt('wb').kind + '&doc_date=eq.' + encodeURIComponent(dt) + '&archived_at=is.null&limit=100'); return (Array.isArray(rs) ? rs : []).some(r => inpOf(r) === 'wb' && +(r.data || {}).parcels === pk && inpPartyLike(party, r.party)); }
  catch (e) { return false; }
}
function inpDupTxt(x) { return (x.byInv ? 'رقم الفاتورة ' + ((x.data && x.data.inv) || '') + ' مسجّل سابقًا' : 'سُجّل هذا المدخل سابقًا') + ' في «' + inpIt(inpOf(x)).t + '»' + (x.party ? ' (' + x.party + ')' : '') + ' بتاريخ ' + (x.doc_date || '') + (x.amount == null ? '' : ' ومبلغ ' + inpMoney(x.amount)) + '. لا يُسمح بتكراره.'; }
function inpDupAsk(x) {
  let d = document.getElementById('inp-dup'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'inp-dup'; d.style.width = 'min(460px,calc(100% - 24px))'; document.body.appendChild(d);
  const close = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.addEventListener('click', e => { const t = e.target.closest('[data-dup]'); if (!t) return; if (t.dataset.dup === 'view') { close(); inpOpenDoc(x.id); } else close(); });
  d.innerHTML = '<div class="h"><b>المدخل مكرر</b></div><div class="b" style="padding:14px 18px"><p class="note" style="margin:0 0 14px">' + esc(inpDupTxt(x)) + '</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn sm" type="button" data-dup="view">عرض المدخل السابق</button><button class="btn sm primary" type="button" data-dup="x">حسنًا</button></div></div>';
  d.showModal();
}
async function inpSave() {
  if (INP.busy) return; const d = inpDlg(), v = id => ((d.querySelector(id) || {}).value || '').trim();
  const k = v('#inp-k'), inv = v('#inp-iv'), amt = inpNoAmt(v('#inp-k')) ? 0 : +v('#inp-a'), dt = v('#inp-d2'), party = v('#inp-p'), note = v('#inp-n'), desc = inpByLine(v('#inp-k')) ? '' : v('#inp-ds'), it = INP_IT.find(x => x.k === k), pk = inpHasPk(k) ? +inpPk(v('#inp-pk')) : 0;
  if (!it) { toast('اختر البند أولًا'); return; }
  if (inpHasPk(k) && !(Number.isInteger(pk) && pk > 0)) { toast('اكتب عدد الطرود'); d.querySelector('#inp-pk').focus(); return; }
  if (!inpNoAmt(k) && !(amt > 0)) { toast('اكتب المبلغ'); (inpTaxOf(k) && !inpGoods(k) ? d.querySelector('.la') : d.querySelector('#inp-a')).focus(); return; }
  if (inpTaxOf(k) && !inv) { toast('اكتب رقم الفاتورة'); d.querySelector('#inp-iv').focus(); return; }
  if (!dt) { toast(k === 'rv' ? 'اختر تاريخ السند' : k === 'wb' ? 'اختر تاريخ البوليصة' : 'اختر تاريخ الفاتورة'); d.querySelector('#inp-d2').focus(); return; }
  if ((k === 'rv' || k === 'sh' || k === 'wb' || k === 'pi') && !party) { toast('اكتب ' + it.party); d.querySelector('#inp-p').focus(); return; }
  let ac = null;
  let lns, gds; if (inpGoods(k)) {
    const L = inpPlRead(); gds = []; for (let i = 0; i < L.length; i++) { const l = L[i], q = +l.q || 0, pr = +l.p || 0; if (!l.n.trim() && !l.d.trim() && !q && !pr) continue; if (!(q > 0)) { toast('اكتب كمية الصنف ' + (i + 1)); d.querySelectorAll('.pq')[i].focus(); return; } if (!(pr >= 0) || l.p === '') { toast('اكتب سعر الصنف ' + (i + 1)); d.querySelectorAll('.pp')[i].focus(); return; } gds.push({ no: l.n.trim() || undefined, desc: l.d.trim() || undefined, qty: q, price: Math.round(pr * 100) / 100 }); }
    if (!gds.length) { toast('أضف صنفًا واحدًا على الأقل'); return; }
  } else if (inpTaxOf(k)) {
    const L = inpLnRead(); lns = []; for (let i = 0; i < L.length; i++) { const l = L[i], a2 = Math.round((+l.a || 0) * 100) / 100, x = accFind(l.ac); if (!(a2 > 0)) { toast(L.length > 1 ? 'اكتب إجمالي السطر ' + (i + 1) : 'اكتب المبلغ'); d.querySelectorAll('.la')[i].focus(); return; } if (!x) { toast(ACC.rows ? 'اختر حساب السطر ' + (i + 1) : 'شجرة الحسابات لم تُحمَّل بعد'); return; } lns.push({ desc: l.d.trim() || undefined, acct: { no: x[0], name: x[1] }, amount: a2 }); }
    ac = [lns[0].acct.no, lns[0].acct.name];
  }
  else if (inpAccNeeded(k)) { ac = accFind(v('#inp-ac')); if (!ac) { toast(ACC.rows ? 'اختر الحساب من القائمة' : 'شجرة الحسابات لم تُحمَّل بعد'); const i = d.querySelector('#inp-ac'); if (i) i.focus(); return; } }
  let tx; if (inpTaxOf(k)) { const vn = v('#inp-vn').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632); if (!/^\d{15}$/.test(vn)) { toast(vn ? 'الرقم الضريبي يتكون من 15 رقمًا' : 'لا تُقبل فاتورة غير ضريبية: اكتب الرقم الضريبي للمورد'); d.querySelector('#inp-vn').focus(); return; } if (INP.read && INP.read.zero && !await uiConfirm('فاتورة بلا ضريبة', 'قرأ «بصير» أن الفاتورة بلا ضريبة. لا تعتمدها إلا إذا كانت الضريبة 15% مكتوبة فيها.', 'الضريبة مكتوبة')) return; const c = inpVat(amt, 1); tx = { pay: v('#inp-pay') === 'credit' ? 'credit' : 'cash', vat: { no: vn, rate: Math.round(INP_VAT * 100), base: c.base, tax: c.tax } }; }
  const an = d.querySelector('#inp-as'); if (an && !an.hidden && !inpToAsas(k)) { toast('تعذّر الاعتماد في أساس: سجّل الدخول من جديد'); return; } /* انقطعت الجلسة أثناء المراجعة: لا نحفظ مدخلًا بلا مستنده */
  if (k === 'rv' && inpToAsas(k)) { const m = rvMissing(); if (m) { toast(m); return; } }
  if (!INP.file) { toast('أرفق صورة المدخل أو ملفه أولًا'); return; }
  INP.busy = true; toast('جارٍ الحفظ…');
  try {
    const dup = await inpDupFind(k, dt, amt, party, inv); if (dup) { INP.busy = false; inpDupAsk(dup); return; }
    if (k === 'wb' && !inv && await inpSameWb(dt, party, pk) && !await uiConfirm('بوليصة مشابهة', 'سُجّلت بوليصة بنفس الشركة والتاريخ وعدد الطرود. هل هي بوليصة أخرى؟', 'نعم، سجّلها')) { INP.busy = false; return; }
    let as = null; if (inpToAsas(k)) { as = await (k === 'rv' ? rvPush : puAsasPush)(v, amt); if (!as) { INP.busy = false; return; } }
    await inbUpDoc(INP.file, await caOwner(), party, it.kind, { doc_date: dt, amount: inpNoAmt(k) ? null : amt, data: { item: k, desc: desc || (lns && lns.length === 1 ? lns[0].desc : '') || undefined, note, inv: inv || undefined, parcels: pk || undefined, acct: ac ? { no: ac[0], name: ac[1] } : undefined, pay: tx && tx.pay, vat: tx && tx.vat, lines: lns && lns.length > 1 ? lns : undefined, items: gds && gds.length ? gds : undefined, cust: k === 'rv' && INP.cust ? { id: INP.cust.id, no: INP.cust.no, name: INP.cust.name } : undefined, src: INP.src, read: !!(INP.read && !INP.read.off && !INP.read.manual), rpay: as && k === 'rv' ? { kind: RV.kind, acc: RV.acc, name: (rvAccs(RV.kind).find(a => a.v === RV.acc) || {}).name } : undefined, asas: as ? { id: as.id, no: as.no, entry: as.entryNo, total: as.total, env: 'test', kind: INP_ACCT[k] } : undefined } });
    toast(as ? (k === 'rv' ? 'أُنشئ سند القبض في أساس رقم ' + as.no + (as.noImg ? '، وتعذّر إرفاق الصورة فيه' : '') : 'سُجّل المدخل وأُنشئت فاتورة أساس رقم ' + as.no) : 'سُجّل المدخل في «' + it.t + '»'); inpClose(); await inpLoad(true);
  } catch (e) { toast('تعذر الحفظ: ' + ((e && e.message) || '')); }
  INP.busy = false;
}
function inpClick(e) {
  const t = e.target.closest('[data-inp]'); if (!t) return; const a = t.dataset.inp;
  if (a === 'x') return inpClose();
  if (a === 'save') return inpSave();
  if (a === 'cpick') { const c = INP.cl[+t.dataset.i]; if (!c) return; INP.cust = { id: c.id, no: c.no || '', name: c.name }; const p = inpDlg().querySelector('#inp-p'); if (p) p.value = c.name; inpCustDraw(); return; }
  if (a === 'rvk') { RV.kind = t.dataset.v; rvDraw(); return; }
  if (a === 'rvr') { RV.err = ''; rvDraw(); return; }
  if (a === 'pay') { INP.payMan = t.dataset.v; const i = inpDlg().querySelector('#inp-pay'); if (i) i.value = t.dataset.v; inpTaxDraw(); if (inpDlg().querySelector('.inp-pr')) inpPlSum(); return; }
  if (a === 'ladd' && inpDlg().querySelector('.inp-pr')) { const ls = inpPlRead(); if (ls.length < INP_MAXPL) ls.push({ n: '', d: '', q: '', p: '' }); inpPlDraw({ goods: ls }); return; }
  if (a === 'ldel' && inpDlg().querySelector('.inp-pr')) { const ls = inpPlRead(); ls.splice(+t.dataset.i, 1); inpPlDraw({ goods: ls }); return; }
  if (a === 'ladd') { const ls = inpLnRead(); if (ls.length < INP_MAXLN) ls.push({ d: '', a: '', ac: '' }); inpLnDraw({ lines: ls }); return; }
  if (a === 'ldel') { const ls = inpLnRead(); ls.splice(+t.dataset.i, 1); inpLnDraw({ lines: ls }); return; }
  if (a === 'lacc') return accOpen('inp-la-' + t.dataset.i);
  if (a === 'acc-pick') return accOpen();
  if (a === 'acc-retry') { accLoad(true).then(inpAccDraw); inpAccDraw(); return; }
  if (a === 'pick') return inpPick('manual', f => { if (f.size > 25 * 1048576) { toast('حجم الملف أكبر من 25 ميغابايت'); return; } INP.file = f; inpKeep(); });
}
function inpKeep() { const d = inpDlg(), g = id => (d.querySelector(id) || {}).value || ''; INP.read = Object.assign({}, INP.read || {}, { item: g('#inp-k'), date: g('#inp-d2'), party: g('#inp-p'), amount: g('#inp-a'), man: !!(d.querySelector('#inp-a') || { dataset: {} }).dataset.man, inv: g('#inp-iv'), parcels: g('#inp-pk'), note: g('#inp-ds'), memo: g('#inp-n'), acct: g('#inp-ac'), pay: (INP.read || {}).pay, vn: g('#inp-vn'), lines: inpLnRead(), goods: inpPlRead() }); inpForm(); }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-inp]'); if (!t || t.closest('#inp-d')) return; const a = t.dataset.inp;
  if (a === 'f') { INP.f = t.dataset.k; inpRedraw(); return; }
  if (a === 'cam') { camOpen(f => inpTake(f, 'camera'), () => { }); return; }
  if (a === 'file') { inpPick('file', inpTake); return; }
  if (a === 'manual') { inpManual(); return; }
  if (a === 'det') { inpDetails(t.dataset.doc); return; }
  if (a === 'del') { inpDelete(t.dataset.doc); return; }
  if (a === 'back') { inpBack(t.dataset.doc); return; }
});
/* حذف مدخل (سند أو فاتورة أو بوليصة…) من برنامجنا فقط، بسبب إلزامي. لا يمسّ أساس. */
const RSN_INP = ['التقطت المستند مرتين', 'قرأه «بصير» بخطأ وأعيد إدخاله', 'مستند غير صحيح', 'أُدخل في أساس مباشرة'];
let inpDelBusy = false;
/* حذف المدخل وملفه من برنامجنا (يستعمله الحذف اليدوي والمزامنة) */
async function inpDrop(id) {
  const k = await cloud.http('/rest/v1/documents?select=key&id=eq.' + encodeURIComponent(id) + '&limit=1'), x = Array.isArray(k) ? k[0] : null;
  await cloud.http('/rest/v1/documents?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  if (x && x.key) { try { await vFn({ action: 'delete', bucket: 'docs', key: x.key }); } catch (_) { } }
  INP.rows = INP.rows.filter(y => String(y.id) !== String(id)); INP.arc = INP.arc.filter(y => String(y.id) !== String(id));
}
/* «المحذوفة»: ما حذفته المزامنة يبقى مع صورته 30 يومًا ويمكن استرجاعه، ثم يُحذف نهائيًا */
const INP_KEEP = 30, inpLeft = r => Math.max(0, Math.ceil(INP_KEEP - (Date.now() - Date.parse(r.archived_at)) / 864e5));
const inpPatch = (id, b) => cloud.http('/rest/v1/documents?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(b) });
async function inpArchive(r) {
  const at = new Date().toISOString(); await inpPatch(r.id, { archived_at: at });
  INP.rows = INP.rows.filter(y => y.id !== r.id); INP.arc = [Object.assign({}, r, { archived_at: at })].concat(INP.arc);
}
/* الاسترجاع يفك ربط المدخل بفاتورته المحذوفة (تبقى في asasGone للسجل) كي لا تحذفه المزامنة من جديد */
async function inpBack(id) {
  const r = INP.arc.find(x => String(x.id) === String(id)); if (!r || INP.busy) return; INP.busy = true;
  try {
    const d = Object.assign({}, r.data); if (d.asas) { d.asasGone = d.asas; delete d.asas; }
    await inpPatch(id, { archived_at: null, data: d });
    INP.arc = INP.arc.filter(x => x !== r); INP.rows = INP.rows.concat(Object.assign({}, r, { archived_at: null, data: d })).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); if (!INP.arc.length) INP.f = 'all'; inpRedraw(); toast('استُرجع المدخل');
  } catch (e) { toast('تعذّر الاسترجاع: ' + ((e && e.message) || '')); }
  INP.busy = false;
}
async function inpPurge() { for (const r of INP.arc.filter(x => Date.now() - Date.parse(x.archived_at) > INP_KEEP * 864e5)) { try { await inpDrop(r.id); } catch (_) { } } }
/* مزامنة الحذف: مدخل حُذفت فاتورته من النظام المحاسبي يُنقل إلى «المحذوفة». قراءة فقط من أساس، ولا نقل إلا إذا أكدت قراءة الفاتورة نفسها أنها غير موجودة (puGone).
   يستدعيها المراقب puTick. المدخل الأحدث من دقيقة لا يُمس، وإذا زاد المحذوف دفعة واحدة على 3 يُسأل الموظف */
const INP_SY = { busy: false, at: 0 }, INP_SYNC = { every: 10000, age: 60000, max: 3 };
async function inpSync() {
  if (INP_SY.busy || INP.busy || inpDelBusy || !INP.loaded || Date.now() - INP_SY.at < INP_SYNC.every ) return;
  const isR = r => r.data.asas.kind === 'receipt', can = r => (isR(r) ? inpToAsas('rv') : asasPg('purch'));
  const L = INP.rows.filter(r => r.data && r.data.asas && r.data.asas.id && can(r) && Date.now() - Date.parse(r.created_at) > INP_SYNC.age); if (!L.length) return;
  INP_SY.busy = true; INP_SY.at = Date.now();
  try {
    const ids = f => L.filter(f).map(r => r.data.asas.id), P = ids(r => !isR(r)), R = ids(isR), none = new Set(), g = P.length ? await puGone(P) : none, h = R.length ? await rvGone(R).catch(() => none) : none;
    const D = L.filter(r => (isR(r) ? h : g).has(String(r.data.asas.id)));
    if (D.length && (D.length <= INP_SYNC.max || await rsnAsk('مستندات حُذفت من أساس', D.length + ' مدخلات لم تعد مستنداتها موجودة في أساس. اختر سبب حذفها من البرنامج.', ['حُذفت من أساس'], 'حذف المدخلات'))) {
      let n = 0; for (const r of D) { try { await inpArchive(r); n++; } catch (_) { } }
      if (n) { if (page === 'inputs') inpRedraw(); toast(n === 1 ? 'نُقل مدخل إلى «المحذوفة» لأن ' + 'مستنده رقم ' + D[0].data.asas.no + ' حُذف من أساس' : 'نُقل ' + n + ' مدخلات إلى «المحذوفة» لأن مستنداتها حُذفت من أساس'); }
    }
  } catch (_) { /* تعذّرت القراءة: لا حذف، وتُعاد المحاولة لاحقًا */ }
  INP_SY.busy = false;
}
async function inpDelete(id) {
  if (inpDelBusy) return; const r = INP.rows.find(x => String(x.id) === String(id)); if (!r) return;
  const as = r.data && r.data.asas && r.data.asas.id ? r.data.asas : null;
  const reason = await rsnAsk('حذف مدخل: ' + inpIt(inpOf(r)).t, as ? 'سيُحذف هذا المدخل وملفه من البرنامج نهائيًا، ويُحذف معه مستنده رقم ' + as.no + ' من أساس: يُلغى ترحيل قيدها ثم يُحذف. لا رجوع عن ذلك. اختر سبب الحذف.' : 'سيُحذف هذا المدخل وملفه من البرنامج نهائيًا، ولا يتأثر أي شيء في أساس. اختر سبب الحذف.', RSN_INP, as ? 'حذف المدخل ومستنده' : 'حذف المدخل');
  if (!reason) return; inpDelBusy = true;
  try {
    if (as) { puDlg('<div class="b" style="padding:18px"><p class="mut" role="status" style="margin:0">جارٍ إلغاء ترحيل القيد والحذف من أساس…</p></div>'); try { await cloud.http('/functions/v1/acct-write', { method: 'POST', body: JSON.stringify({ action: 'delete', type: as.kind || 'purchase_invoice', confirm: true, id: as.id, reason }) }); const pd = document.getElementById('pu-d'); if (pd) pd.close(); } catch (e) { /* رُفض الحذف لأن الفاتورة محذوفة من أساس أصلًا: نكمل حذف المدخل */ let gone = false; if (e && e.status === 422) { try { gone = (await (as.kind === 'receipt' ? rvGone([as.id]) : puGone([as.id], true))).has(String(as.id)); } catch (_) { } } if (!gone) { puAsasDelFail(e); inpDelBusy = false; return; } const pd = document.getElementById('pu-d'); if (pd) pd.close(); } }
    await inpDrop(id); inpRedraw(); toast('حُذف المدخل');
  } catch (e) { toast('تعذّر الحذف: ' + ((e && e.message) || '')); }
  inpDelBusy = false;
}
/* Enter في شاشة المراجعة ينتقل إلى الخانة التالية؛ وبعد الأخيرة يقف على «اعتمد»، إلا ما يُنشأ في النظام المحاسبي فلا يُعتمد إلا بالضغط */
document.addEventListener('keydown', e => {
  const t = e.target, d = t && t.closest && t.closest('#inp-d'); if (!d || e.key !== 'Enter' || e.defaultPrevented || e.repeat || e.isComposing || e.shiftKey || !/^(INPUT|SELECT)$/.test(t.tagName)) return;
  e.preventDefault();
  /* زر الحساب في السطر وخانة التاريخ يدخلان في الترتيب ما داما فارغين */
  const all = [...d.querySelectorAll('input:not([type=hidden]):not([type=file]), select, [data-inp="lacc"]')].filter(x => x.offsetParent !== null && !x.disabled && (!x.readOnly || !x.value) && (x.tagName !== 'BUTTON' || !(x.previousElementSibling || {}).value));
  const n = all.find(x => t.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (n) { n.focus(); if (n.select && n.tagName === 'INPUT') n.select(); return; }
  t.blur(); const ok = d.querySelector('[data-inp="save"]'); if (ok && !inpToAsas((d.querySelector('#inp-k') || {}).value || '')) ok.focus();
});
document.addEventListener('input', e => { const s = e.target; if (s && s.classList && s.classList.contains('la') && s.closest('#inp-d')) { inpLnSum(); return; } if (s && s.classList && (s.classList.contains('pq') || s.classList.contains('pp')) && s.closest('#inp-d')) { inpPlSum(); return; } if (s && s.id === 'inp-a' && s.closest('#inp-d')) { if (inpGoods((document.getElementById('inp-k') || {}).value)) { s.dataset.man = '1'; inpPlSum(); } else { inpTaxSum(); rvBal(); } return; } if (!s || s.id !== 'inp-p' || !s.closest('#inp-d')) return; INP.cust = null; INP.cl = []; inpCustDraw(); });
document.addEventListener('change', e => { const s = e.target; if (s && s.id === 'inp-ra') { RV.acc = s.value; return; } if (s && s.id === 'inp-k') { if (s.value !== 'rv') INP.cust = null; const il = document.getElementById('inp-ivl'); if (il) il.textContent = inpIvl(s.value); inpCustDraw(); inpAmtDraw(s.value); inpPkDraw(s.value); inpDsDraw(s.value); inpTaxDraw({ item: s.value }); { const al = document.getElementById('inp-al'); if (al) al.textContent = inpGoods(s.value) ? 'الإجمالي (كما في الفاتورة)' : inpTaxOf(s.value) ? 'الإجمالي (مجموع الأسطر)' : 'المبلغ'; inpLnDraw(null, s.value); } const it = inpIt(s.value), l = document.getElementById('inp-pl'), p = document.getElementById('inp-p'); if (l) l.textContent = it.party; if (p) p.placeholder = it.ph; const w = document.getElementById('inp-ac-w'); if (w) { w.dataset.v = ''; const i = document.getElementById('inp-ac'); if (i) i.value = ''; inpAccDraw(); } } });
async function inpOpenDoc(id) { return inbView(id); }
/* تفاصيل المدخل: بيانات الفاتورة وأصنافها (أو أسطر حساباتها)، وزر «عرض» في الأعلى يفتح صورة المستند. بلا جداول كي تُقرأ على الجوال كما على الحاسوب */
function inpDetails(id) {
  const r = INP.rows.concat(INP.arc).find(x => String(x.id) === String(id)); if (!r) return;
  const dt = r.data || {}, it = inpIt(inpOf(r)), vt = dt.vat || null, as = dt.asas && dt.asas.id ? dt.asas : null, gd = Array.isArray(dt.items) ? dt.items : [], ln = Array.isArray(dt.lines) ? dt.lines : [];
  const num = v => `<bdi dir="ltr">${inpMoney(v)}</bdi>`, row = (k, v) => v == null || v === '' ? '' : `<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)"><span class="mut" style="flex:none">${k}</span><span dir="auto" style="text-align:end;min-width:0;overflow-wrap:anywhere">${v}</span></div>`;
  const meta = [
    row('البند', esc(it.t)), row('التاريخ', `<bdi dir="ltr">${esc(r.doc_date || inbDate(r.created_at))}</bdi>`), row(it.party, esc(r.party || '')), row(inpOf(r) === 'wb' ? 'رقم البوليصة' : 'رقم الفاتورة', dt.inv ? `<bdi dir="ltr">${esc(dt.inv)}</bdi>` : ''), row('عدد الطرود', dt.parcels ? num(dt.parcels) : ''),
    row('طريقة الدفع', dt.pay === 'credit' ? 'آجل' : dt.pay === 'cash' ? 'نقدي' : ''), row('الحساب', dt.acct ? esc(dt.acct.name || '') : ''),
    row('الرقم الضريبي', vt && vt.no ? `<bdi dir="ltr">${esc(vt.no)}</bdi>` : ''), row('قبل الضريبة', vt && vt.base != null ? num(vt.base) : ''), row('الضريبة' + (vt && vt.rate ? ' (' + vt.rate + '%)' : ''), vt && vt.tax != null ? num(vt.tax) : ''),
    row('الإجمالي', r.amount == null ? '' : `<b>${num(r.amount)}</b>`), row('البيان', dt.desc ? esc(dt.desc) : ''), row('ملاحظة', dt.note ? esc(dt.note) : ''), row('طريقة القبض', dt.rpay ? (dt.rpay.kind === 'cash' ? 'نقدي' : 'تحويل') + (dt.rpay.name ? ' · ' + esc(dt.rpay.name) : '') : ''), row(as && as.kind === 'receipt' ? 'سند أساس' : 'فاتورة أساس', as ? 'رقم ' + esc(as.no) : '')
  ].join('');
  const box = c => `<div style="padding:9px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px">${c}</div>`;
  const goods = gd.length ? `<h3 style="margin:18px 0 8px;font-size:1em">الأصناف (${gd.length})</h3>` + gd.map(l => box(`<div style="display:flex;justify-content:space-between;gap:10px"><b dir="auto" style="min-width:0;overflow-wrap:anywhere">${esc(l.desc || l.no || '—')}</b>${l.desc && l.no ? `<bdi dir="ltr" class="mut" style="flex:none">${esc(l.no)}</bdi>` : ''}</div><div class="mut" style="display:flex;justify-content:space-between;gap:10px;margin-top:4px"><span>${esc(l.qty)} × ${num(l.price)}</span><b style="color:var(--ink)">${num((+l.qty || 0) * (+l.price || 0))}</b></div>`)).join('') : '';
  const lines = !gd.length && ln.length ? `<h3 style="margin:18px 0 8px;font-size:1em">أسطر الفاتورة (${ln.length})</h3>` + ln.map(l => box(`<div style="display:flex;justify-content:space-between;gap:10px"><b dir="auto" style="min-width:0;overflow-wrap:anywhere">${esc(l.desc || (l.acct && l.acct.name) || '—')}</b><b>${num(l.amount)}</b></div>${l.desc && l.acct ? `<div class="mut" style="margin-top:4px">${esc(l.acct.name || '')}</div>` : ''}`)).join('') : '';
  let d = document.getElementById('inp-det'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'inp-det'; d.style.width = 'min(640px,calc(100% - 24px))'; document.body.appendChild(d);
  const close = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.addEventListener('click', e => { const t = e.target.closest('[data-det]'); if (!t) return; if (t.dataset.det === 'x') close(); else inpOpenDoc(id); });
  d.innerHTML = `<div class="h"><b>تفاصيل المدخل</b><div style="display:flex;gap:8px"><button class="btn sm primary" type="button" data-det="view">عرض</button><button class="btn sm" type="button" data-det="x">إغلاق</button></div></div><div class="b" style="padding:12px 18px;max-height:70vh;overflow:auto">${meta}${goods}${lines}</div>`;
  d.showModal();
}
/* شجرة حسابات الشركة من أساس (قراءة فقط): تُحمَّل مرة وتُحفظ نسخة صغيرة في الجهاز 7 أيام. الصف: [الرقم، الاسم، رقم الأب، 1=حساب فعلي، النوع، الطبيعة، المعرّف الداخلي] */
/* ذاكرة التحليل في السحابة (جدول analysis_cache، لصاحب الحساب فقط): لا يُحفظ شيء من التحليل على الجهاز */
const acx = {
  get: async k => { const r = await cloud.http('/rest/v1/analysis_cache?select=v&k=eq.' + encodeURIComponent(k)); return Array.isArray(r) && r[0] ? r[0].v : null; },
  list: async p => { const r = await cloud.http('/rest/v1/analysis_cache?select=k,v&k=like.' + encodeURIComponent(p + '*') + '&limit=5000'); return Array.isArray(r) ? r : []; },
  put: (k, v) => cloud.http('/rest/v1/analysis_cache?on_conflict=user_id,k', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ k, v, updated_at: new Date().toISOString() }]) }).catch(() => { }),
  old: () => cloud.http('/rest/v1/analysis_cache?updated_at=lt.' + encodeURIComponent(new Date(Date.now() - 60 * 864e5).toISOString()), { method: 'DELETE' }).catch(() => { })
};
const ACC = { tg: 'inp-ac', rows: null, loading: null, err: '', col: new Set() };
function accLoad(force) {
  if (ACC.rows && !force) return Promise.resolve(ACC.rows);
  if (ACC.loading) return ACC.loading;
  ACC.err = '';
  ACC.loading = (async () => {
    if (!force) { try { const o = await acx.get('acc:chart'); if (o && Array.isArray(o.rows) && o.rows.length && Date.now() - o.t < 7 * 864e5) { ACC.rows = o.rows; return o.rows; } } catch (e) { } }
    const r = await cloud.http('/functions/v1/asas-read', { method: 'POST', body: JSON.stringify({ action: 'chart', opt: 4, flat: true }) });
    const rows = r && Array.isArray(r.rows) ? r.rows : null; if (!rows || !rows.length) throw new Error((r && r.error) || 'لم تصل شجرة الحسابات');
    ACC.rows = rows; acx.put('acc:chart', { t: Date.now(), rows }); return rows;
  })().catch(e => { ACC.err = (e && e.message) || 'تعذر تحميل شجرة الحسابات'; return null; }).finally(() => { ACC.loading = null; if (document.getElementById('inp-ac-w')) inpAccDraw(); });
  return ACC.loading;
}
const accName = no => { const a = (ACC.rows || []).find(x => x[0] === no); return a ? a[1] : ''; };
const accLabel = a => { const p = a[2] != null ? accName(a[2]) : ''; return a[0] + ' - ' + a[1] + (p ? ' (' + p + ')' : ''); };
/* اقتراح الحساب: آخر مدخل بنفس الطرف، ثم آخر مدخل بنفس البند */
/* تعلّم «بصير» من الموظف: اختيارات الموظف المحفوظة في المدخلات السابقة (البند والحساب لكل طرف) هي تصحيحاته، فنأخذ الأكثر تكرارًا لكل طرف ونقدّمه على قراءة «بصير». لا يُخزَّن شيء جديد */
const inpSame = (a, b) => { const x = inpNz(a), y = inpNz(b); return !!x && !!y && (x === y || (x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x)))); };
function inpLearn(party) {
  if (!party) return null; const m = new Map();
  INP.rows.forEach((r, i) => { if (!r.party || !inpSame(r.party, party)) return; const it = inpOf(r), ac = r.data && r.data.acct && r.data.acct.no != null ? r.data.acct : null, k = it + '|' + (ac ? ac.no : ''); const e = m.get(k) || { item: it, acct: ac, n: 0, first: i }; e.n++; m.set(k, e); });
  let best = null; m.forEach(e => { if (!best || e.n > best.n || (e.n === best.n && e.first < best.first)) best = e; });
  if (!best) return null; const same = [...m.values()].filter(e => e.item === best.item).reduce((t, e) => t + e.n, 0); return { item: best.item, acct: best.acct, n: best.n, itemN: same };
}
function accSuggest(item, party) {
  const l = party ? inpLearn(party) : null; if (l && l.acct && l.item === item) return l.acct.no;
  const rs = INP.rows.filter(r => r.data && r.data.acct && r.data.acct.no && inpOf(r) === item);
  const p = party && rs.find(r => (r.party || '') === party); const x = p || rs[0]; return x ? x.data.acct.no : null;
}
function accFind(txt) {
  const rows = (ACC.rows || []).filter(a => a[3] === 1), t = (txt || '').trim(); if (!t) return null;
  const n0 = t.split(/\s|-/)[0], hit = rows.filter(a => a[1].includes(t));
  return rows.find(a => accLabel(a) === t) || rows.find(a => n0 !== '' && String(a[0]) === n0) || rows.find(a => a[1] === t) || (hit.length === 1 ? hit[0] : null);
}
/* منتقي الحساب بهوية التطبيق: نافذة فيها بحث وقائمة مجمّعة تحت الأب (بدل قائمة المتصفح) */
function accDlg() { let d = document.getElementById('acc-d'); if (!d) { d = document.createElement('dialog'); d.id = 'acc-d'; d.style.width = 'min(560px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('cancel', e => { e.preventDefault(); accClose(); }); d.addEventListener('click', e => { const t = e.target.closest('[data-pk]'); if (!t) return; if (t.dataset.pk === 'x') return accClose(); if (t.dataset.pk === 'grp') { const g = t.dataset.g; if (ACC.col.has(g)) ACC.col.delete(g); else ACC.col.add(g); const lb = document.getElementById('acc-l'), y = lb ? lb.scrollTop : 0; accList((document.getElementById('acc-q') || {}).value || ''); if (lb) lb.scrollTop = y; return; } if (t.dataset.pk === 'pick') { const a = (ACC.rows || []).find(x => x[0] === +t.dataset.no); accClose(); if (a) { const i = document.getElementById(ACC.tg || 'inp-ac'); if (i) { i.value = accLabel(a); if (i.classList.contains('lac')) { const x = i.closest('.inp-lr').querySelector('.lat'); if (x) x.textContent = i.value; } else inpAccDraw(); } } } }); d.addEventListener('input', e => { if (e.target.id === 'acc-q') accList(e.target.value); }); } return d; }
function accClose() { const d = document.getElementById('acc-d'); if (d) { d.close(); d.remove(); } }
function accList(q) {
  const el = document.getElementById('acc-l'); if (!el) return; const t = (q || '').trim();
  const nz = x => String(x || '').replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase(), ws = nz(t).split(/\s+/).filter(Boolean);
  const leaves = (ACC.rows || []).filter(a => a[3] === 1 && (!ws.length || ws.every(w => (a[0] + ' ' + nz(a[1]) + ' ' + (a[2] != null ? nz(accName(a[2])) : '')).includes(w))));
  const sug = accSuggest(((document.getElementById('inp-k') || {}).value) || '', ((document.getElementById('inp-p') || {}).value) || '');
  const groups = new Map(); leaves.forEach(a => { const g = a[2] != null ? accName(a[2]) : 'أخرى'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(a); });
  el.innerHTML = leaves.length ? [...groups].map(([g, l]) => { const cl = !ws.length && ACC.col.has(g); return `<button type="button" class="mut" data-pk="grp" data-g="${esc(g)}" aria-expanded="${cl ? 'false' : 'true'}" style="display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;margin:12px 0 4px;padding:6px 2px;background:none;border:0;font:inherit;font-weight:700;color:inherit;cursor:pointer;text-align:start"><span style="min-width:0;overflow-wrap:anywhere">${esc(g)}</span><span style="flex:0 0 auto;transition:transform .15s;transform:rotate(${cl ? 90 : 0}deg)">▾</span></button><div${cl ? ' hidden' : ''}>${l.map(a => `<button class="btn" type="button" data-pk="pick" data-no="${a[0]}" style="display:flex;width:100%;justify-content:space-between;gap:10px;margin-bottom:6px;text-align:start"><span>${esc(a[1])}</span><span class="mut">${a[0]}${a[0] === sug ? ' · مقترح' : ''}</span></button>`).join('')}</div>`; }).join('') : '<p class="mut">لا توجد حسابات مطابقة</p>';
}
function accOpen(tg) {
  if (!ACC.rows) return; ACC.tg = tg || 'inp-ac'; const d = accDlg(); d.innerHTML = `<div class="h"><b>اختيار الحساب</b><button class="btn sm" type="button" data-pk="x">إغلاق</button></div><div class="b" style="padding:14px 18px"><input id="acc-q" type="search" placeholder="ابحث بالرقم أو الاسم" autocomplete="off" style="width:100%;margin-bottom:6px"><div id="acc-l" style="max-height:55vh;overflow:auto"></div></div>`;
  d.showModal(); accList(''); const q = document.getElementById('acc-q'); if (q) q.focus();
}
function inpAccNeeded(k) { return k !== 'rv' && !inpNoAmt(k); }
function inpAccDraw() {
  const w = document.getElementById('inp-ac-w'); if (!w) return; const d = inpDlg(), k = (d.querySelector('#inp-k') || {}).value || '';
  if (!inpAccNeeded(k) || inpTaxOf(k)) { w.hidden = true; return; } w.hidden = false;
  const cur = (d.querySelector('#inp-ac') || {}).value || w.dataset.v || '';
  if (!ACC.rows) { w.innerHTML = `<label class="mut">الحساب في أساس</label><p class="mut" style="margin:0">${ACC.err ? esc(ACC.err) + ' <button class="btn sm" type="button" data-inp="acc-retry">إعادة المحاولة</button>' : 'جارٍ تحميل شجرة الحسابات…'}</p>`; return; }
  const leaves = ACC.rows.filter(a => a[3] === 1), sug = accSuggest(k, (d.querySelector('#inp-p') || {}).value || ''), sa = sug != null ? leaves.find(a => a[0] === sug) : null;
  const val = cur || (sa ? accLabel(sa) : '');
  w.innerHTML = `<label class="mut" for="inp-acb">الحساب في أساس</label><input id="inp-ac" type="hidden" value="${esc(val)}"><button id="inp-acb" class="btn" type="button" data-inp="acc-pick" style="width:100%;display:flex;justify-content:space-between;gap:10px;text-align:start"><span>${val ? esc(val) : 'اختر الحساب'}</span><span class="mut">▾</span></button>${val && val === w.dataset.v && w.dataset.ai ? '<small class="mut">اقتراح «بصير». راجعه أو غيّره.</small>' : sa && !cur ? '<small class="mut">مقترح من آخر إدخال مشابه</small>' : ''}`;
}

