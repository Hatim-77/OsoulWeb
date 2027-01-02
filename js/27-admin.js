/* ---------- الصلاحيات: الحساب الرئيسي يمنح أو يسحب الأقسام عن بقية الحسابات (يتطلب perms.sql في Supabase) ---------- */
const SECS = [['cmp', 'المقارنة'], ['history', 'المقارنات السابقة'], ['mine', 'عروضي'], ['quote', 'عرض سعر'], ['vault', 'الملفات'], ['stock', 'المخزون'], ['stockcost', 'المخزون: رؤية التكلفة'], ['gov', 'الدوائر الحكومية'], ['acc', 'النظام المحاسبي']];
/* صلاحيات تُمنح صراحةً (مطفأة افتراضيًا) */
const SECS_STRICT = [['nx', 'الواجهة الجديدة'], ['orders', 'بوابة الطلبات'], ['p_orders', 'البوابة: الطلبات الواردة'], ['p_chats', 'البوابة: التواصل مع العميل'], ['p_returns', 'البوابة: المرتجعات'], ['p_catalog', 'البوابة: الكتالوج'], ['p_dash', 'البوابة: لوحة المتابعة'], ['p_pstats', 'البوابة: إحصائيات الاستخدام'], ['p_customers', 'البوابة: العملاء'], ['p_reports', 'البوابة: الإحصاءات'], ['a_stock', 'أساس: المخزون'], ['a_buy', 'أساس: قائمة الشراء'], ['a_recv', 'أساس: ذمم العملاء'], ['a_rcpt', 'أساس: سندات القبض'], ['a_inputs', 'أساس: المدخلات'], ['a_purch', 'أساس: المشتريات'], ['a_all', 'أساس: الأقسام الخمسة كلها'], ['a_basir', 'أساس: بصير'], ['a_exec', 'أساس: الاعتماد والتنفيذ'], ['a_lookup', 'أساس: بطاقة العميل والبحث']];
/* صلاحية كل صفحة من البوابة للموظف: «الطلبات الواردة» و«التواصل» مفتوحتان افتراضيًا (كما كان)، وبقية الصفحات تُمنح صراحةً. صاحب الحساب الرئيسي يرى الكل */
const PG_MAP = { orders: 'p_orders', chats: 'p_chats', returns: 'p_returns', catalog: 'p_catalog', dash: 'p_dash', pstats: 'p_pstats', customers: 'p_customers' }, PG_DEF = ['p_orders', 'p_chats'], PG_ORDER = ['orders', 'chats', 'returns', 'dash', 'catalog', 'pstats', 'customers', 'rep-sales'];
const pgOn = (perms, k) => { const v = perms && perms[k]; return v === true || (v === undefined && PG_DEF.includes(k)); };
function pgOk(p) { if (superOk()) return true; const k = ASAS_PG[p] || (/^rep-/.test(p) ? 'p_reports' : PG_MAP[p]); return !!k && pgOn(ME.perms, k) && (k !== 'p_reports' || coFeat('reports')); }
const secsOn = () => SECS.concat(SECS_STRICT).filter(([k]) => /^p_|^a_|^nx$/.test(k) ? false : k === 'orders' ? coFeat('portal') : coFeat(k));
const ME_KEY = 'usool.me';
/* حسابات لا تظهر في واجهة التطبيق (حساب المالك الشخصي) */
/* صلاحيات الحساب المخزّنة تخص صاحبها فقط: لا يرث حسابٌ صلاحيات حساب آخر دخل من نفس الجهاز، فيظهر زر البوابة وأقسامه من أول لحظة */
let ME = (() => { try { let u = ''; try { u = JSON.parse(atob(cloud.sess.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { } const o = JSON.parse(lsGet(ME_KEY) || 'null'); if (o && o.uid && o.uid === u) { delete o.uid; return o; } } catch (e) { } return { role: 'user', perms: {} }; })();
const allowed = k => (k === 'stock' || k === 'vault' || k === 'gov' || k === 'acc' ? coFeat(k) : k === 'orders' ? coFeat('portal') : true) && (!ME.perms || ME.perms[k] !== false); /* الحساب الرئيسي يرى كل شيء ما لم يقيّده المالك صراحةً */
const pageKey = p => (p === 'nissan' || p === 'toyota' || p === 'all') ? 'cmp' : p;
const uidOf = () => { try { return JSON.parse(atob(cloud.sess.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return ''; } };
function applyPerms() {
  document.documentElement.classList.toggle('acc-live', !!(ME.acct && ME.acct.env === 'live')); /* وسوم «تجريبي» للحساب التجريبي وحده */
  const hide = (el, k) => { if (el) el.hidden = !allowed(k); };
  document.querySelectorAll('#tabs [data-page]').forEach(b => hide(b, pageKey(b.dataset.page)));
  document.querySelectorAll('#tabs [data-gov], .sidebot [data-gov]').forEach(b => hide(b, 'gov'));
  document.querySelectorAll('#tabs [data-page="customers"]').forEach(b => { b.hidden = !pgOk('customers'); });
  document.querySelectorAll('#tabs [data-page^="rep-"]').forEach(b => { if (!coFeat('reports')) b.hidden = true; });
  document.querySelectorAll('.accb').forEach(b => hide(b, 'acc'));
  const g = document.getElementById('gear'); if (g) g.hidden = !cloud.sess;
}
function guardPage() { if (isAsasP(page)) { if (asasPg(page)) return false; page = lastCmp || 'nissan'; try { location.hash = page; } catch (e) { } return true; } if (/^rep-/.test(page) && !coFeat('reports')) { page = portalOk() ? 'orders' : (lastCmp || 'nissan'); try { location.hash = page; } catch (e) { } return true; } if (isPortal(page) && !portalOk()) { page = lastCmp || 'nissan'; try { location.hash = page; } catch (e) { } return true; } if (isPortal(page) && !superOk() && !pgOk(page)) { page = PG_ORDER.find(pgOk) || (lastCmp || 'nissan'); try { location.hash = page; } catch (e) { } return true; } if (allowed(pageKey(page))) return false; const nx = [['cmp', lastCmp || 'nissan'], ['history', 'history'], ['mine', 'mine'], ['quote', 'quote'], ['vault', 'vault'], ['stock', 'stock']].find(([k]) => allowed(k)); if (nx) { page = nx[1]; try { location.hash = page; } catch (e) { } return true; } return false; }
let meBusy = false;
let meAt = 0, meFor = '';
let meRetry = 0;
async function meLoad(force) {
  if (meBusy || !cloud.on || !cloud.sess || cloud.sess.kind === 'customer') return;
  { const cur = uidOf(); if (!force && meFor === cur && Date.now() - meAt < 90000) return; }
  meBusy = true; coLoad();
  try { const id = uidOf(); meFor = id; meAt = Date.now(); const r = id ? await cloud.http('/rest/v1/app_users?select=role,perms,owner_id&user_id=eq.' + id) : null; const row = r && r[0];
    const nm = row ? { role: row.role || 'user', perms: row.perms || {}, owner: row.owner_id || '' } : { role: 'user', perms: {} };
    if (row) { const acct = await cloud.http('/rest/v1/rpc/my_acct', { method: 'POST', body: '{}' }); if (acct) nm.acct = acct; }
    if ((nm.acct || {}).id !== (ME.acct || {}).id) { AS.loaded = false; AS.items = []; STK.loaded = false; } /* تغيّر الاتصال المحاسبي: يُعاد جلب المخزون من مصدره */
    if (JSON.stringify(nm) !== JSON.stringify(ME)) { ME = nm; lsSet(ME_KEY, JSON.stringify(Object.assign({ uid: id }, ME))); if (guardPage() || true) render(); } else { try { const k = JSON.parse(lsGet(ME_KEY) || 'null'); if (!k || k.uid !== id) lsSet(ME_KEY, JSON.stringify(Object.assign({ uid: id }, ME))); } catch (e) { } applyPerms(); if (!isPortal(page) && !!portalOk() !== !!document.querySelector('#portslot .portalb')) render(); }
    if (window.nxSync) window.nxSync(); document.documentElement.classList.remove('me-wait');
  } catch (e) { applyPerms(); meAt = 0; clearTimeout(meRetry); meRetry = setTimeout(() => meLoad(true), 4000); /* فشل الطلب: لا نبقى على صلاحيات قديمة، نعيد المحاولة بعد ثوانٍ */ }
  meBusy = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { meLoad(); cloud.run(); } });
/* بطاقات البوابة ومركز العمليات تعتمد على الصلاحيات المحفوظة؛ ورسمها هنا يسبق تحميل بقية الملفات فيتعذّر، فنعيد المحاولة فور اكتمال تحميل الصفحة بدل انتظار الشبكة */
const portSlotFill = () => { try { if (!isPortal(page) && (portalOk() || asasAny()) && !document.querySelector('#portslot .portalb')) render(); } catch (e) { } };
applyPerms(); portSlotFill(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', portSlotFill); meLoad(); coApply(); if (cloud.sess) coLoad(); else coLoadPublic();
/* ---------- هوية الشركة: اسم وشعار وألوان (للحساب الرئيسي) ---------- */
let coDraft = null;
const QF = [['addr', 'العنوان'], ['tel', 'هاتف'], ['mob', 'جوال'], ['wa', 'واتساب'], ['mail', 'البريد الإلكتروني'], ['tax', 'الرقم الضريبي'], ['cr', 'السجل التجاري']];
const qDefVal = k => k === 'addr' ? QCO_D.addr : (() => { const m = { tel: 'tel', mob: 'mob', wa: 'chat', mail: 'mail', tax: 'doc', cr: 'cr' }[k], r = QCO_D.rows.find(x => x[0] === m); return r ? r[2] : ''; })();
function coCard() {
  coDraft = { logo: CO.logo || '' };
  const col = (id, v, t) => `<label class="col"><input type="color" id="${id}" value="${esc(v)}"><span>${t}</span></label>`;
  return `<div class="sup" id="co-card"><div class="un">هوية الشركة</div><div class="ue">يظهر الاسم والشعار والألوان لموظفيك وعملائك في البرنامج وبوابة الطلب وعروض الأسعار.</div>`
    + `<div class="fld"><label for="co-n">اسم الشركة (كما يراه العملاء)</label><input id="co-n" type="text" maxlength="60" value="${esc(CO.pub)}" autocomplete="off"></div>`
    + `<div class="fld"><label>الشعار (صورة بخلفية شفافة يُفضّل)</label><div class="colrow"><span id="co-lp" class="colprev">${coDraft.logo ? `<img alt="" src="${esc(coDraft.logo)}">` : 'بلا شعار'}</span><label class="btn sm" for="co-lf">اختيار صورة</label><input id="co-lf" type="file" accept="image/*" hidden><button class="btn sm link" type="button" id="co-lx">إزالة الشعار</button></div></div>`
    + `<div class="colrow">${col('co-a', CO.accent, 'اللون في الوضع الداكن')}${col('co-al', CO.accentL, 'اللون في الوضع الفاتح')}${col('co-af', CO.fill, 'لون الأزرار')}</div>`
    + `<div class="ue" style="margin-top:10px">بيانات تذييل عرض السعر (اترك الحقل فارغًا ليُحذف):</div><div class="cols">${QF.map(([k, l]) => `<div><label for="co-q-${k}">${l}</label><input id="co-q-${k}" data-q="${k}" type="text" maxlength="120" value="${esc((CO.quote && CO.quote[k]) || (coIsDef(CO) && !(CO.quote && Object.keys(CO.quote).length) ? qDefVal(k) : ''))}" autocomplete="off"${k === 'addr' ? '' : ' dir="ltr"'}></div>`).join('')}</div>`
    + `<div class="colrow"><button class="btn" type="button" id="co-sv">حفظ الهوية</button><span class="note" id="co-st"></span></div></div>`;
}
function coLogoFit(file) {
  return new Promise((ok, no) => { const fr = new FileReader(); fr.onerror = () => no(new Error('read')); fr.onload = () => { const im = new Image(); im.onerror = () => no(new Error('img')); im.onload = () => {
    let w = 420, h = Math.round(im.height * w / (im.width || 1)); if (h > 140) { h = 140; w = Math.round(im.width * h / (im.height || 1)); } if (!w || !h) return no(new Error('img'));
    let u = ''; for (let t = 0; t < 4; t++) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); u = c.toDataURL('image/png'); if (u.length <= 280000) break; w *= .7; h *= .7; }
    if (u.length > 280000 || !u.startsWith('data:image/png')) return no(new Error('big')); ok(u); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
function coBind(d) {
  d.addEventListener('change', async ev => { const f = ev.target.closest('#co-lf'); if (!f || !f.files[0] || !coDraft) return;
    try { coDraft.logo = await coLogoFit(f.files[0]); const p = d.querySelector('#co-lp'); if (p) p.innerHTML = `<img alt="" src="${esc(coDraft.logo)}">`; } catch (e) { toast(e && e.message === 'big' ? 'حجم الشعار كبير، اختر صورة أصغر' : 'تعذر قراءة الصورة'); } f.value = ''; });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('#co-lx') && coDraft) { coDraft.logo = ''; const p = d.querySelector('#co-lp'); if (p) p.textContent = 'بلا شعار'; return; }
    const sv = ev.target.closest('#co-sv'); if (!sv || !coDraft) return; const st = d.querySelector('#co-st'), q = id => d.querySelector(id).value;
    const name = q('#co-n').trim(); if (name.length < 2) { st.textContent = 'اكتب اسم الشركة (حرفان على الأقل).'; return; }
    sv.disabled = true; st.textContent = 'جارٍ الحفظ…';
    try { await cloud.http('/rest/v1/rpc/company_save_branding', { method: 'POST', body: JSON.stringify({ p_public_name: name, p_logo: coDraft.logo || null, p_accent: q('#co-a'), p_accent_light: q('#co-al'), p_accent_fill: q('#co-af') }) });
      const qt = {}; d.querySelectorAll('#co-card [data-q]').forEach(x => { const v = x.value.trim(); if (v) qt[x.dataset.q] = v; });
      await cloud.http('/rest/v1/rpc/company_save_quote', { method: 'POST', body: JSON.stringify({ p_quote: qt }) });
      coSet({ slug: CO.slug, name: CO.name, public_name: name, logo: coDraft.logo, accent: q('#co-a'), accent_light: q('#co-al'), accent_fill: q('#co-af'), brands: CO.brands, features: CO.features, quote: qt }); st.textContent = 'حُفظت الهوية.'; toast('حُفظت هوية الشركة'); }
    catch (e) { st.textContent = e && e.status === 404 ? 'لم يُفعَّل نظام الشركات في قاعدة البيانات بعد (ملف company.sql).' : 'تعذر الحفظ. تأكد من صلاحيتك كحساب رئيسي.'; }
    sv.disabled = false; });
}
/* ---------- بيانات الشركة التي يراها العملاء في بوابة الطلب (للحساب الرئيسي) ---------- */
const CI_F = [['phone', 'الجوال', 1], ['whatsapp', 'واتساب (بصيغة 9665xxxxxxxx)', 1], ['email', 'البريد الإلكتروني', 1], ['address', 'العنوان', 0], ['hours', 'ساعات الدوام', 0]];
function coInfoCard(i) {
  i = i || {};
  return `<div class="sup" id="ci-card"><div class="un">بيانات الشركة للعملاء</div><div class="ue">تظهر لعملائك في «الإعدادات» داخل بوابة الطلب، ويمكنك تعديلها في أي وقت.</div><div class="cols">`
    + CI_F.map(([k, l, ltr]) => `<div><label for="ci-${k}">${l}</label><input id="ci-${k}" data-ci="${k}" type="text" maxlength="200" value="${esc(i[k] || '')}" autocomplete="off"${ltr ? ' dir="ltr"' : ''}></div>`).join('') + `</div>`
    + `<div class="fld"><label for="ci-returns">سياسة الاسترجاع</label><textarea id="ci-returns" data-ci="returns" maxlength="600" rows="2" style="width:100%;box-sizing:border-box">${esc(i.returns || '')}</textarea></div>`
    + `<div class="colrow"><button class="btn" type="button" id="ci-sv">حفظ البيانات</button><span class="note" id="ci-st"></span></div></div>`;
}
document.addEventListener('click', async ev => {
  const sv = ev.target.closest('#ci-sv'); if (!sv) return; const card = sv.closest('#ci-card'), st = card.querySelector('#ci-st'), o = {};
  card.querySelectorAll('[data-ci]').forEach(x => { o[x.dataset.ci] = x.value.trim(); });
  sv.disabled = true; st.textContent = 'جارٍ الحفظ…';
  try { await cloud.http('/rest/v1/rpc/company_save_info', { method: 'POST', body: JSON.stringify({ p_info: o }) }); st.textContent = 'حُفظت البيانات.'; toast('حُفظت بيانات الشركة'); }
  catch (e) { st.textContent = e && e.status === 404 ? 'لم يُشغَّل ملف portal-settings.sql في Supabase بعد.' : 'تعذر الحفظ. تأكد من صلاحيتك كحساب رئيسي.'; }
  sv.disabled = false;
});
/* ---------- قائمة البداية لمدير الشركة الجديدة (تظهر في صفحة المقارنة حتى تكتمل أو تُغلق) ---------- */
const OB_KEY = 'usool.ob.off'; const OB = { staff: null, busy: false };
const obOff = () => { try { return localStorage.getItem(OB_KEY) === '1'; } catch (e) { return false; } };
function obSteps() {
  return [
    { k: 'id', t: 'حدّد هوية شركتك (الاسم والشعار وبيانات عروض الأسعار)', done: !!(CO.logo || (CO.quote && Object.keys(CO.quote).length)), go: 'gear' },
    { k: 'sup', t: 'ارفع ملف عرض من أحد الموردين لتبدأ المقارنة', done: saved.some(f => !f.mine), go: 'pick' },
    { k: 'quo', t: 'أنشئ أول عرض سعر لعميل واحفظه', done: saved.some(f => f.mine), go: 'quote' },
    { k: 'stf', t: 'أضف موظفًا وحدّد الأقسام التي يراها', done: OB.staff === true, go: 'gear' }
  ];
}
function obLoad() {
  if (OB.busy || OB.staff !== null || !cloud.sess || ME.role !== 'admin') return; OB.busy = true;
  cloud.http('/rest/v1/app_users?select=user_id&limit=2').then(r => { OB.staff = Array.isArray(r) && r.length > 1; if (OB.staff && typeof render === 'function' && isCmp(page)) render(); }).catch(() => { OB.staff = false; }).finally(() => { OB.busy = false; });
}
function obCard() {
  if (obOff() || !cloud.sess || ME.role !== 'admin' || coIsDef(CO)) return ''; obLoad();
  const st = obSteps(), n = st.filter(x => x.done).length; if (n === st.length) return '';
  return `<div class="ob" id="ob"><div class="obh"><b>ابدأ خطوة بخطوة (${n} من ${st.length})</b><span><button type="button" class="btn sm link" data-ob="help">مركز المساعدة</button> <button type="button" class="btn sm link" data-ob="off">إخفاء</button></span></div><div class="obb"><i style="width:${Math.round(n / st.length * 100)}%"></i></div>`
    + st.map(x => `<div class="obs${x.done ? ' ok' : ''}"><span class="obc" aria-hidden="true">${x.done ? '✓' : ''}</span><span>${esc(x.t)}</span>${x.done ? '' : `<button type="button" class="btn sm" data-ob="${x.go}">ابدأ</button>`}</div>`).join('') + '</div>';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ob]'); if (!b) return; const k = b.dataset.ob;
  if (k === 'off') { try { localStorage.setItem(OB_KEY, '1'); } catch (x) { } const o = document.getElementById('ob'); if (o) o.remove(); }
  else if (k === 'help') helpOpen();
  else if (k === 'gear') { const g = document.getElementById('gear'); if (g) g.click(); }
  else if (k === 'quote') { page = 'quote'; try { location.hash = 'quote'; } catch (x) { } render(); }
  else if (k === 'pick') { const p = document.querySelector('#drop button.primary, #drop .btn'); if (p) p.click(); } });
/* ---------- مركز المساعدة والأسئلة الشائعة ---------- */
const HELP_CONTACT = { wa: '', mail: '' }; /* بيانات الدعم الفني: اتركها فارغة حتى تُحدَّد، وإذا حُدّدت ظهرت أسفل مركز المساعدة */
const HELP_CATS = [['start', 'البداية'], ['cmp', 'المقارنة'], ['quote', 'عروض الأسعار'], ['stock', 'المخزون'], ['ops', 'مركز العمليات'], ['acct', 'الحسابات والصلاحيات'], ['fix', 'حل المشكلات']];
const HELP = [
  { c: 'start', q: 'ما هو هذا البرنامج وما الذي يقدّمه؟', a: 'يساعدك على مقارنة أسعار الموردين صنفًا بصنف من ملفات عروضهم، وإعداد عروض أسعار لعملائك بسرعة وبشكل منظّم، وحفظها ومتابعتها في مكان واحد.' },
  { c: 'start', q: 'كيف أبدأ العمل لأول مرة؟', a: '١) سجّل الدخول بحسابك.\n٢) ادخل إلى «المقارنة» وارفع ملفات عروض الموردين.\n٣) راجع المقارنة، ثم أنشئ «عرض سعر» من الأصناف التي تريدها.\n٤) احفظ العرض في «عروضي» أو اطبعه أو صدّره.' },
  { c: 'start', q: 'كيف أبدّل بين الوضع الداكن والفاتح؟', a: 'من أسفل الشريط الجانبي توجد أيقونة الوضع (قمر أو شمس). اضغطها للتبديل، ويُحفظ اختيارك على جهازك.' },
  { c: 'cmp', q: 'ما أنواع الملفات التي يمكن رفعها؟', get a() { return (bsrOn() ? 'ملفات PDF وExcel وCSV والصور. «بصير» يقرأ الصور والملفات الممسوحة فقط. ' : 'ملفات Excel وCSV وPDF النصي. ') + 'اسحب الملف وأفلته في الصفحة، أو اضغط زر رفع الملف واختره من جهازك. يمكنك رفع عدة ملفات من موردين مختلفين معًا.'; } },
  { c: 'cmp', q: 'كيف أقارن بين أسعار الموردين؟', a: 'بعد رفع الملفات تُرتَّب الأصناف في جدول واحد، فيظهر سعر كل مورد لنفس الصنف جنبًا إلى جنب لتعرف الأقل سعرًا بنظرة واحدة. استخدم البحث لتصل إلى صنف بعينه برقمه أو وصفه.' },
  { c: 'cmp', q: 'لماذا لم تُقرأ بعض الأصناف من ملفي؟', a: 'يحدث هذا غالبًا عندما يكون الملف صورة ممسوحة ضوئيًا لا نصًّا، أو عندما تكون الأعمدة غير واضحة. جرّب الحصول على نسخة Excel من المورد، أو تأكد أن الملف يحتوي على رقم الصنف والسعر في أعمدة منظّمة. وإن استمرت المشكلة فتواصل مع الدعم وأرفق الملف.' },
  { c: 'cmp', q: 'هل تُحفظ المقارنات؟', a: 'تُحفظ العروض التي تنشئها في «العروض السابقة» و«عروضي» بحسب ما تختاره، لتعود إليها لاحقًا من أي جهاز سجّلت الدخول منه.' },
  { c: 'quote', q: 'كيف أنشئ عرض سعر لعميل؟', a: 'ادخل إلى «عرض سعر»، ثم «رفع الأصناف» (صورة أو PDF أو Excel) أو اكتبها بزر «كتابة الأصناف» ثم «تم». حدّد الأصناف المطلوبة، وأدخل الكمية والسعر، وراجع الإجمالي. وما تؤكده في «مطابقة الطلب» لا يُسأل عنه مرة أخرى.' },
  { c: 'quote', q: 'كيف أطبع عرض السعر أو أصدّره؟', a: 'للطباعة في عرض العميل اضغط «طباعة». وللملف اضغط «تنزيل» ثم اختر: PDF أو Excel لينزل الملف على جهازك ويُسجَّل في «التنزيلات»، أو «طباعة» لنافذة الطباعة.' },
  { c: 'quote', q: 'كيف أرسل عرض السعر عبر واتساب؟', a: 'عرض العميل يُرسل بعد اعتماده من «عروض العملاء»: اضغط أيقونة واتساب بجانب العرض ثم «إرسال للعميل» أو «إدخال رقم». والعرض العام من زر «إدخال رقم» في صفحته. ثم «فتح المحادثة» وأرسل رسالة الرابط.' },
  { c: 'quote', q: 'كيف أحفظ العرض العام؟', a: 'بعد إضافة الأصناف اضغط «حفظ العرض» في أعلى الصفحة، فيُحفظ في «عروضي». وبعد الحفظ يصير الزر «عرض جديد».' },
  { c: 'quote', q: 'كيف أبحث عن عرض برقمه؟', a: 'في «عروضي» اكتب رقم العرض في خانة البحث فيظهر مباشرة. وإذا ظهر عرض واحد فزر Enter يفتحه.' },
  { c: 'quote', q: 'كيف أجمع عدة عروض في عرض واحد؟', a: 'في «عروضي» حدّد العروض ثم «دمج في عرض واحد». تقدر تبحث برقم كل عرض وتحدده، والمحدد يبقى محسوبًا، و«إلغاء التحديد» يمسحه كله. الصنف المكرر بالجودة والسعر نفسهما يصير سطرًا واحدًا وتُجمع كميته، ثم نزّل العرض Excel أو PDF.' },
  { c: 'quote', q: 'كيف أعرض أصناف وسم معيّن فقط؟', a: 'اضغط أيقونة الوسم بجانب زر ترتيب الأصناف واختر الوسم. الفلترة للعرض على الشاشة فقط، والملف المنزَّل فيه كل الأصناف. للرجوع اختر «كل الأصناف».' },
  { c: 'quote', q: 'أين أجد عروضي القديمة؟', a: 'في «عروضي» تجد العروض التي حفظتها، وفي «العروض السابقة» سجل ما رفعته من ملفات. افتح أي عرض لتعدّله أو تعيد تصديره.' },
  { c: 'quote', q: 'هل أستطيع تعديل بيانات الشركة في ترويسة العرض؟', a: 'نعم. من الإعدادات ثم «هوية الشركة» عدّل العنوان والهاتف والجوال والواتساب والبريد والرقم الضريبي والسجل التجاري، فتظهر في تذييل كل عرض جديد.' },
  { c: 'stock', f: 'stock', q: 'كيف أرفع ملف المخزون؟', a: 'ادخل إلى «المخزون» واضغط «تحديث المخزون من ملف»، ثم اختر تقرير المخزون بصيغة Excel أو CSV. يظهر بعدها عدد الأصناف وإجمالي الكمية والأصناف المنخفضة، ويمكنك البحث في الأصناف. رفع الملف متاح للحساب الرئيسي فقط.' },
  { c: 'stock', f: 'stock', q: 'متى أحدّث المخزون؟', a: 'حدّثه كلما تغيّرت كمياتك تغيّرًا ملحوظًا، بالضغط على «تحديث المخزون من ملف» ورفع التقرير الجديد، ويظهر في أعلى الصفحة تاريخ آخر تحديث.' },
  { c: 'quote', pg: 'asas-offer', q: 'كيف أعتمد عرض السعر في أساس؟', a: 'في «إنشاء عرض لعميل» اختر العميل والأصناف، ثم «اعتمد عرض سعر» أو «اعتمد حجز بضاعة». لا يُرسل شيء قبل تأكيدك، ولا يُنشأ العرض نفسه مرتين.' },
  { c: 'quote', pg: 'asas-book', q: 'كيف أحوّل عرض سعر إلى حجز؟', a: 'من «عروض العملاء» اضغط «حوّل إلى حجز» بجانب العرض ثم أكّد. يظهر رقم الحجز بجانب عرضه، ولا يُحجز العرض مرتين.' },
  { c: 'ops', q: 'كيف أنزّل كل ملفاتي مرة واحدة؟', a: 'من «الملفات» افتح زر ⋮ العلوي واختر «تحديد للتنزيل»، ثم «تحديد الكل» أو حدّد ما تريد من ملفات ومجلدات، واضغط «تنزيل». ينزل ملف مضغوط بنفس مجلداتك.' },
  { c: 'ops', pg: 'asas-stock', q: 'كيف أحدّث الأرقام من أساس؟', a: 'تتحدّث الأصناف التي تغيّرت تلقائيًا أثناء فتح الصفحة، ولك أن تضغط «تحديث» بجانب «آخر تحديث».' },
  { c: 'ops', pg: 'asas-stock', q: 'كيف أبحث عن صنف؟', a: 'اكتب أي كلمات من اسمه بأي ترتيب، أو رقم الصنف ولو بلا شرطات.' },
  { c: 'ops', pg: 'inputs', q: 'كيف أدخل سند قبض أو فاتورة مشتريات؟', a: 'في «المدخلات» اضغط «تصوير» أو «إرفاق ملفات» وراجع ما قرأه «بصير»، أو «إدخال يدوي» واكتب البيانات وأرفق الملف، ثم «اعتمد». تُشترط كتابة رقم الفاتورة والرقم الضريبي للمورد في فواتير الشحن والبنزين والمشتريات، وعدد الطرود في الشحن والبوليصة. ومفتاح Enter ينقلك إلى الحقل التالي.' },
  { c: 'ops', pg: 'all', q: 'ماذا تعني العلامات بجانب الأسعار في المقارنة؟', a: 'المربع الأخضر للأرخص، والمثلث الأحمر للأغلى، والنسبة بجانب بقية الأسعار هي زيادتها عن الأرخص.' },
  { c: 'ops', pg: 'inputs', q: 'حذفت مستندًا من أساس، ماذا يحدث؟', a: 'يُنقل المدخل المرتبط به إلى «المحذوفة» تلقائيًا أثناء فتح البرنامج.' },
  { c: 'ops', pg: 'purch', q: 'أين أجد فواتير المشتريات؟', a: 'في «المشتريات»: الفواتير والموردون وتغيّر الأسعار.' },
  { c: 'ops', pg: 'asas-stmt', q: 'كيف أرسل كشف الحساب للعميل؟', a: 'افتح الكشف في «كشف الحساب» ثم اضغط زر الواتساب.' },
  { c: 'acct', q: 'كيف أضيف موظفًا؟', a: 'من الإعدادات (للحساب الرئيسي) استخدم نموذج إضافة حساب، واكتب بيانات الموظف. ثم حدّد الأقسام التي يراها بتفعيل أو إلغاء الخانات تحت اسمه، ومنها أقسام النظام المحاسبي إن كانت مفعّلة لشركتك.' },
  { c: 'acct', q: 'كيف أعدّل اسم موظف أو رقم جواله؟', a: 'في الإعدادات افتح بطاقة الموظف واضغط «تعديل البيانات» ثم «حفظ». للحساب الرئيسي فقط، والرقم الجديد هو رقم دخوله.' },
  { c: 'acct', q: 'كيف أمنع موظفًا من رؤية قسم معيّن؟', a: 'في الإعدادات افتح بطاقة الموظف وألغِ تفعيل القسم. يسري التغيير عند فتح الموظف للتطبيق من جديد.' },
  { c: 'acct', q: 'كيف أغيّر كلمة المرور؟', a: 'من الإعدادات اضغط «تغيير كلمة المرور» واكتب كلمة المرور الجديدة مرتين.' },
  { c: 'fix', q: 'نسيت كلمة المرور، ماذا أفعل؟', a: 'اضغط «نسيت كلمة المرور» في شاشة الدخول واتبع الرابط الذي يصلك على بريدك. وإن كان الحساب لموظف فيمكن للحساب الرئيسي إعادة تعيين كلمة المرور له.' },
  { c: 'fix', q: 'لا يظهر لي أحد الأقسام', a: 'إما أن القسم غير مفعّل في باقة شركتك، أو أن الحساب الرئيسي لم يمنحك صلاحيته. اطلب من مسؤول الحساب في شركتك مراجعة صلاحياتك.' },
  { c: 'fix', q: 'البرنامج لا يعرض آخر التحديثات', a: 'أغلق التطبيق تمامًا ثم افتحه من جديد. وإن لم يتغيّر فحدّث الصفحة بقوة (على الحاسب اضغط Ctrl+Shift+R)، وعلى الجوال أغلق التطبيق من قائمة التطبيقات المفتوحة ثم افتحه.' },
  { c: 'fix', q: 'ظهرت لي رسالة خطأ أو تعذّر تحميل البيانات', a: 'تأكد من اتصالك بالإنترنت وأعد المحاولة. وإن تكرر الخطأ فسجّل خروجك ثم ادخل من جديد، وإذا استمر فتواصل مع الدعم مع ذكر الصفحة التي كنت فيها والخطوات التي نفّذتها.' }
];
let helpCat = '', helpQ = '', helpTab = 'faq', helpVid = null, helpPlay = null;
/* فيديوهات المساعدة: تُدار من بوصلة، وإن لم يُنشر فيديو فلا يظهر شيء */
async function helpLoadVid() { if (helpVid !== null) return; try { const r = await cloud.http('/rest/v1/rpc/help_videos', { method: 'POST', body: '{}' }); helpVid = Array.isArray(r) ? r : []; } catch (e) { helpVid = []; } helpDraw(); }
function helpEmbed(u) {
  try { const x = new URL(u), h = x.hostname.replace(/^www\./, ''); let m;
    if (h === 'youtu.be') return { t: 'f', s: 'https://www.youtube-nocookie.com/embed/' + x.pathname.slice(1) };
    if (/(^|\.)youtube\.com$/.test(h)) { const id = x.searchParams.get('v') || ((m = x.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)) && m[1]); if (id) return { t: 'f', s: 'https://www.youtube-nocookie.com/embed/' + id }; }
    if (h === 'vimeo.com' && (m = x.pathname.match(/^\/(\d+)/))) return { t: 'f', s: 'https://player.vimeo.com/video/' + m[1] };
    if (h === 'drive.google.com' && (m = x.pathname.match(/\/file\/d\/([\w-]+)/))) return { t: 'f', s: 'https://drive.google.com/file/d/' + m[1] + '/preview' };
    if (/\.(mp4|webm|mov)$/i.test(x.pathname)) return { t: 'v', s: u };
  } catch (e) { }
  return null;
}
const helpPlayer = v => { const e = helpEmbed(v.url);
  return `<button type="button" class="btn sm" data-hp="">‹ رجوع إلى الفيديوهات</button><h3 style="margin:12px 0 6px">${esc(v.title)}</h3>`
    + (e ? (e.t === 'v' ? `<video src="${esc(e.s)}" controls playsinline style="width:100%;border-radius:10px;background:#000"></video>` : `<div style="position:relative;padding-top:56.25%"><iframe src="${esc(e.s)}" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:10px" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy" title="${esc(v.title)}"></iframe></div>`) : `<a class="btn primary" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">افتح الفيديو</a>`)
    + (v.descr ? `<p class="note" style="line-height:1.9">${esc(v.descr)}</p>` : ''); };
const helpVisible = () => HELP.filter(x => (!x.f || coFeat(x.f)) && (!x.pg || (window.bwTour && bwTour.has(x.pg))));
function helpDraw() {
  const d = document.getElementById('help-d'); if (!d) return; const q = normAr(helpQ.trim());
  const list = helpVisible().filter(x => (!helpCat || x.c === helpCat) && (!q || qHas(x.q + ' ' + x.a, q)));
  const cats = HELP_CATS.filter(([k]) => helpVisible().some(x => x.c === k));
  if (helpVid === null) helpLoadVid();
  const hasT = !!(window.bwTour && bwTour.help().some(h => h.tour));
  const tabs = (hasT || (helpVid && helpVid.length)) ? `<div class="hlp-c" style="margin-top:0"><button type="button" class="chip${helpTab === 'faq' ? ' on' : ''}" data-ht="faq">الأسئلة الشائعة</button>${hasT ? `<button type="button" class="chip${helpTab === 'tour' ? ' on' : ''}" data-ht="tour">أرني خطوة بخطوة</button>` : ''}${helpVid && helpVid.length ? `<button type="button" class="chip${helpTab === 'vid' ? ' on' : ''}" data-ht="vid">فيديوهات (${helpVid.length})</button>` : ''}</div>` : '';
  if (helpTab === 'tour' && hasT) { const hl = bwTour.help(), gs = []; hl.forEach(h => { if (!gs.includes(h.g)) gs.push(h.g); });
    d.querySelector('.b').innerHTML = tabs + '<p class="note" style="margin:4px 0 10px">اضغط «أرني» ليُظلَّل لك الزر المطلوب في الشاشة ويُشرح خطوة بخطوة.</p>' + gs.map(g => `<div class="lb" style="margin:12px 0 6px;font-weight:800">${esc(g)}</div>` + hl.filter(h => h.g === g).map(h => h.tour ? `<div class="hlp-i" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px"><span>${esc(h.q)}</span><button type="button" class="btn sm primary" data-bt="${h.tour}">أرني</button></div>` : `<details class="hlp-i"><summary>${esc(h.q)}</summary><p>${esc(h.a || '')}</p></details>`).join('')).join('');
    return; }
  if (helpTab === 'vid' && helpVid && helpVid.length) { const pv = helpPlay && helpVid.find(x => x.id === helpPlay);
    d.querySelector('.b').innerHTML = tabs + (pv ? helpPlayer(pv) : helpVid.map(v => `<button type="button" class="hlp-i" data-hv="${v.id}" style="display:block;width:100%;text-align:right;font-family:inherit;color:inherit;cursor:pointer;padding:11px 14px"><b>${esc(v.title)}</b>${v.descr ? `<div class="note" style="margin:4px 0 0">${esc(v.descr)}</div>` : ''}</button>`).join(''));
    return; }
  d.querySelector('.b').innerHTML = tabs + `<input id="help-q" type="search" placeholder="ابحث في المساعدة…" value="${esc(helpQ)}" autocomplete="off">`
    + `<div class="hlp-c"><button type="button" class="chip${helpCat ? '' : ' on'}" data-hc="">الكل</button>${cats.map(([k, n]) => `<button type="button" class="chip${helpCat === k ? ' on' : ''}" data-hc="${k}">${n}</button>`).join('')}</div>`
    + (list.length ? list.map(x => `<details class="hlp-i"><summary>${esc(x.q)}</summary><p>${esc(x.a).replace(/\n/g, '<br>')}</p></details>`).join('') : '<p class="note">لم نجد نتيجة. جرّب كلمات أخرى أو تواصل مع الدعم.</p>')
    + `<div class="hlp-f"><b>لم تجد ما تبحث عنه؟</b><span>تواصل مع الدعم الفني${HELP_CONTACT.wa || HELP_CONTACT.mail ? ':' : ' عبر مسؤول النظام في شركتك.'}</span>${HELP_CONTACT.wa ? `<a class="btn sm" dir="ltr" href="https://wa.me/${esc(String(HELP_CONTACT.wa).replace(/\D/g, ''))}" target="_blank" rel="noopener">واتساب</a>` : ''}${HELP_CONTACT.mail ? `<a class="btn sm" dir="ltr" href="mailto:${esc(HELP_CONTACT.mail)}">${esc(HELP_CONTACT.mail)}</a>` : ''}</div>`;
  const inp = d.querySelector('#help-q'); if (inp && document.activeElement && document.activeElement.id === 'help-q') { /* حافظ على التركيز */ }
}
function helpOpen() {
  let d = document.getElementById('help-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'help-d'; d.innerHTML = '<div class="h" style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-bottom:1px solid var(--line)"><b>مركز المساعدة</b><button class="btn sm" type="button" data-hx="1">إغلاق</button></div><div class="b" style="padding:14px 18px;max-height:72vh;overflow:auto"></div>'; document.body.appendChild(d);
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-hx]')) { d.close(); return; } const c = ev.target.closest('[data-hc]'); if (c) { helpCat = c.dataset.hc; helpDraw(); return; } const t = ev.target.closest('[data-ht]'); if (t) { helpTab = t.dataset.ht; helpPlay = null; helpDraw(); return; } const bt = ev.target.closest('[data-bt]'); if (bt) { const k = bt.dataset.bt; d.close(); setTimeout(() => { try { bwTour.start(k); } catch (e) { } }, 250); return; } const hv = ev.target.closest('[data-hv]'); if (hv) { helpPlay = +hv.dataset.hv; helpDraw(); return; } if (ev.target.closest('[data-hp]')) { helpPlay = null; helpDraw(); } });
    d.addEventListener('input', ev => { if (ev.target.id !== 'help-q') return; helpQ = ev.target.value; const pos = ev.target.selectionStart; helpDraw(); const n = d.querySelector('#help-q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }); }
  helpCat = ''; helpQ = ''; helpTab = 'faq'; helpPlay = null; helpVid = null; helpDraw(); if (!d.open) d.showModal();
  /* تفتح دائمًا من أعلى الصفحة، لا من موضع التمرير السابق */
  const hb = d.querySelector('.b'), top = () => { if (hb) hb.scrollTop = 0; d.scrollTop = 0; }; top(); requestAnimationFrame(top);
}
(function () { const f = document.querySelector('.sidefoot'); if (f && !document.getElementById('helpb')) f.insertAdjacentHTML('afterbegin', '<button type="button" class="gearb ib" id="helpb" title="مركز المساعدة" aria-label="مركز المساعدة"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 015 .9c0 1.7-2.5 2.1-2.5 3.9M12 17h.01"/></svg></button>'); })();
document.addEventListener('click', e => { if (e.target.closest('#helpb')) helpOpen(); });
{ let d = null;
  const load = async () => { const b = d.querySelector('.b'); b.innerHTML = SKL(3);
    try { let rows; try { rows = await cloud.http('/rest/v1/app_users?select=user_id,email,name,role,perms,phone,owner_id&order=created_at.asc'); } catch (e0) { rows = await cloud.http('/rest/v1/app_users?select=user_id,email,name,role,perms,owner_id&order=created_at.asc'); } const me = uidOf();
      if (ME.role !== 'admin') { b.innerHTML = '<p class="note">إدارة الحسابات والصلاحيات للحساب الرئيسي فقط. يمكنك من الأسفل تغيير كلمة المرور.</p>'; return; }
      const owner = HIDE_ACC.includes(String((cloud.sess && cloud.sess.email) || '').toLowerCase()), mine = (rows || []).find(u => u.user_id === me), tn = owner ? 'ca56c1c5-855d-4ed1-9f91-6f2a71ea3a45' /* الحساب الرئيسي لأصول القطع: يرى مالك النظام حسابه وموظفيه فقط دون عملاء بوصلة */ : (mine ? (mine.owner_id || mine.user_id) : null), vis = (rows || []).filter(u => !HIDE_ACC.includes(String(u.email || '').toLowerCase()) && (!tn || (u.owner_id || u.user_id) === tn || (owner && (u.owner_id || u.user_id) === me))), mains = vis.filter(u => u.role === 'admin'), others = vis.filter(u => u.role !== 'admin');
      if (lastCred) { const cu = others.find(u => u.email === lastCred.email); if (cu) empOpen.add(cu.user_id); }
      let ci = {}; try { const r = await cloud.http('/rest/v1/rpc/company_info_get', { method: 'POST', body: '{}' }); ci = (Array.isArray(r) ? r[0] : r) || {}; } catch (_) { }
      b.innerHTML = (coFeat('portal') ? coInfoCard(ci) : '') + (coFeat('acc') ? `<div class="sup adm"><div class="un">قوالب رسائل التحصيل</div><div class="ue">صياغة رسائل الواتساب لكل حالة عميل، بمتغيرات تُستبدل بأرقامه الفعلية.</div><div style="margin-top:8px"><button type="button" class="btn sm" data-rc="tpl">تعديل القوالب</button></div></div>` : '') + addForm + '<p class="note" style="margin-top:0">الحساب الرئيسي يتحكم في صلاحيات بقية الحسابات: فعّل الأقسام المسموح بها لكل حساب، وألغِ التفعيل لسحب الصلاحية. يسري التغيير عند فتح الحساب الآخر للتطبيق من جديد.</p>'
        + mains.map(u => owner ? `<div class="sup adm" data-u="${esc(u.user_id)}" data-main="1"><div class="un">${esc(u.name || 'الحساب الرئيسي')} <span class="chip">حساب رئيسي</span></div><div class="ue">${esc(u.email || '')}</div><div class="ue">الأقسام التي يراها هذا الحساب (من حسابك فقط):</div><div class="pl">${secsOn().map(([k, n]) => `<label><input type="checkbox" data-k="${k}" ${!u.perms || u.perms[k] !== false ? 'checked' : ''}>${n}</label>`).join('')}<label><input type="checkbox" data-k="nx" data-s="1" ${u.perms && u.perms.nx === true ? 'checked' : ''}>الواجهة الجديدة</label></div></div>` : `<div class="sup adm"><div class="un">الحساب الرئيسي</div><div class="ue">${esc(u.email || '')}</div></div>`).join('')
        + (others.length ? others.map(u => `<div class="sup${empOpen.has(u.user_id) ? '' : ' shut'}" data-u="${esc(u.user_id)}" data-e="${esc(u.email || '')}" data-ph="${esc(phOf(u))}"><div class="uh" role="button" tabindex="0" aria-expanded="${empOpen.has(u.user_id)}"><div class="un">${esc(u.name || idShow(u.email))}</div><svg class="ch" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div><div class="ub"><div class="ue" style="margin-top:6px">رقم الجوال: <b dir="ltr">${esc(phOf(u) ? '0' + phOf(u).slice(3) : 'غير مسجّل')}</b></div><div class="ue">البريد للاستعادة: <b dir="ltr">${esc(String(u.email || '').endsWith(PH_DOM) ? 'غير مسجّل' : u.email)}</b></div>${credCard(u.email)}<div class="eprof" hidden><label>الاسم<input type="text" data-en value="${esc(u.name || '')}" maxlength="80"></label><label>رقم الجوال<input type="tel" data-ep dir="ltr" inputmode="numeric" maxlength="14" value="${esc(phOf(u) ? '0' + phOf(u).slice(3) : '')}"></label><button type="button" class="btn sm primary" data-adm="prof">حفظ</button></div><div class="pl">${SECS.filter(([k]) => coFeat(k)).map(([k, n]) => `<label><input type="checkbox" data-k="${k}" ${!u.perms || u.perms[k] !== false ? 'checked' : ''}>${n}</label>`).join('') + SECS_STRICT.filter(([k]) => k === 'orders' || /^p_/.test(k) ? coFeat('portal') && (k !== 'p_reports' || coFeat('reports')) : true).map(([k, n]) => `<label${/^p_/.test(k) ? ' style="margin-inline-start:18px"' : ''}><input type="checkbox" data-k="${k}" data-s="1" ${(/^p_/.test(k) ? pgOn(u.perms, k) : u.perms && u.perms[k] === true) ? 'checked' : ''}>${n}</label>`).join('')}</div><div class="ua"><button type="button" class="btn sm" data-adm="imp">الدخول بحسابه</button><button type="button" class="btn sm" data-adm="edit">تعديل البيانات</button><button type="button" class="btn sm" data-adm="mail">البريد</button><button type="button" class="btn sm" data-adm="pw">كلمة مرور جديدة</button><button type="button" class="btn sm link" data-adm="del">حذف الحساب</button></div></div></div>`).join('') : '<p class="note">لا يوجد موظفون بعد. أضف موظفًا من النموذج أعلاه.</p>');
    } catch (e) { b.innerHTML = '<p class="note" style="color:var(--bad)">تعذر تحميل الحسابات. تأكد من تنفيذ ملف perms.sql في Supabase. (' + esc(String((e && e.message) || e).slice(0, 120)) + ')</p>'; } };
  document.addEventListener('click', e => { if (e.target.closest('[data-gear]')) { if (!d) { d = document.createElement('dialog'); d.id = 'set-d'; d.innerHTML = '<div class="h"><b>الإعدادات</b><button class="btn sm" type="button" data-sx="1">إغلاق</button></div><div class="b"></div><div class="sf"><span class="st" id="set-st"></span><span class="st" id="set-ver" dir="rtl" style="opacity:.7"></span><span><button class="btn sm" type="button" id="pw-open">تغيير كلمة المرور</button> <button class="btn sm link" type="button" id="acct-out">تسجيل الخروج</button></span></div>'; document.body.appendChild(d); { const v = d.querySelector('#set-ver'), n = document.getElementById('appver-n'); if (v && n) v.textContent = 'الإصدار ' + n.textContent; } d.addEventListener('reloadlist', () => load()); themeSet(themeGet());
      d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-sx]')) d.close(); });
      d.addEventListener('change', async ev => { const cb = ev.target.closest('input[data-k]'); if (!cb) return; const card = cb.closest('.sup'), perms = {}; card.querySelectorAll('input[data-k]').forEach(x => { if (x.dataset.s) { if (x.checked) perms[x.dataset.k] = true; else if (PG_DEF.includes(x.dataset.k)) perms[x.dataset.k] = false; } else if (!x.checked) perms[x.dataset.k] = false; });
        try { await cloud.http('/rest/v1/app_users?user_id=eq.' + card.dataset.u, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ perms }) }); toast('حُفظت الصلاحيات'); }
        catch (x) { cb.checked = !cb.checked; toast('تعذر حفظ الصلاحيات'); } }); coBind(d); }
    syncSt();
    if (!d.open) d.showModal(); load(); } });
}

/* ---------- إدارة الموظفين (للحساب الرئيسي) وتغيير كلمة المرور ---------- */
const genPw = () => { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789', a = new Uint32Array(10); crypto.getRandomValues(a); return [...a].map(x => c[x % c.length]).join(''); };
let lastCred = null; const empOpen = new Set();
const phOf = u => u.phone || (String(u.email || '').endsWith(PH_DOM) ? String(u.email).slice(0, -PH_DOM.length) : '');
const credCard = em => lastCred && lastCred.email === em ? `<div class="cred"><button type="button" class="crx" data-adm="dismiss" title="إخفاء" aria-label="إخفاء">×</button><div class="un">${esc(lastCred.title)}</div><div class="ue">كلمة المرور المؤقتة: <b dir="ltr" class="cp">${esc(lastCred.pw)}</b></div><p class="note" style="margin:6px 0">سلّمها للموظف، وسيُطلب منه تغييرها عند أول دخول. بعد «نسخ البيانات» تختفي كلمة المرور من هنا ولا تظهر مرة أخرى.</p><button type="button" class="btn sm" data-adm="copy">نسخ البيانات</button></div>` : '';
const addForm = `<details class="addemp"><summary><span>+ إضافة موظف</span><svg class="ch" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="aef"><label for="ae-n">الاسم</label><input id="ae-n" type="text" style="direction:rtl"><label for="ae-e">رقم الجوال (أكمل بعد 966: مثال 05xxxxxxxx أو 5xxxxxxxx)</label><div class="row" dir="ltr"><span class="pfx">+966</span><input id="ae-e" type="tel" inputmode="numeric" dir="ltr" placeholder="5xxxxxxxx" maxlength="11"></div><label for="ae-m">البريد الإلكتروني (لاستعادة كلمة المرور)</label><input id="ae-m" type="email" dir="ltr" autocomplete="off" placeholder="name@example.com"><label for="ae-p">كلمة المرور المؤقتة (8 أحرف على الأقل)</label><div class="row"><input id="ae-p" type="text" dir="ltr" autocomplete="off"><button type="button" class="btn sm" data-adm="gen">توليد</button></div><button type="button" class="btn primary" data-adm="add" style="margin-top:10px">إنشاء الحساب</button></div></details>`;
document.addEventListener('click', e => { const h = e.target.closest('.sup .uh'); if (!h) return; const c = h.closest('.sup'), id = c.dataset.u, sh = c.classList.toggle('shut'); h.setAttribute('aria-expanded', String(!sh)); if (sh) empOpen.delete(id); else empOpen.add(id); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.sup .uh')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.eprof')) { e.preventDefault(); e.target.closest('.eprof').querySelector('[data-adm=prof]').click(); } });
const saPhone = v => { const d = String(v).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[^0-9]/g, '').replace(/^(966|00966|0)+/, ''); return /^5\d{8}$/.test(d) ? '966' + d : ''; };
const adm = body => cloud.http('/functions/v1/admin-users', { method: 'POST', body: JSON.stringify(body) });
const admErr = e => { const m = String((e && e.message) || e); return /404|not found|Failed to fetch|NetworkError/i.test(m) ? 'الدالة غير منشورة في Supabase بعد. راجع ملف admin-users.ts.' : m.slice(0, 160); };
document.addEventListener('click', async ev => {
  const t = ev.target.closest('[data-adm]'); if (!t) return; const act = t.dataset.adm, dlg = document.getElementById('set-d'); if (!dlg) return;
  const reload = () => dlg.querySelector('.b') && (dlg.querySelector('.b').dispatchEvent(new CustomEvent('reload')));
  if (act === 'dismiss') { lastCred = null; const cb = t.closest('.cred'); if (cb) cb.remove(); return; }
  if (act === 'edit') { const f = t.closest('.sup').querySelector('.eprof'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); return; }
  if (act === 'gen') { dlg.querySelector('#ae-p').value = genPw(); return; }
  if (act === 'copy') { try { await navigator.clipboard.writeText('اسم الدخول: ' + (lastCred.phone ? '0' + lastCred.phone.slice(3) : idShow(lastCred.email)) + '\nكلمة المرور المؤقتة: ' + lastCred.pw); lastCred = null; toast('نُسخت بيانات الدخول'); const cb = t.closest('.cred'); if (cb) cb.remove(); } catch (e) { toast('تعذر النسخ، انسخها يدويًا'); } return; }
  t.disabled = true;
  try {
    if (act === 'add') {
      const name = dlg.querySelector('#ae-n').value.trim(), phone = saPhone(dlg.querySelector('#ae-e').value), email = dlg.querySelector('#ae-m').value.trim().toLowerCase(), pw = dlg.querySelector('#ae-p').value;
      const bad = !phone ? 'رقم الجوال غير صحيح. اكتب 9 أرقام تبدأ بـ 5، مثل 05xxxxxxxx' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'اكتب بريدًا إلكترونيًا صحيحًا لاستعادة كلمة المرور' : pw.length < 8 ? 'كلمة المرور 8 أحرف على الأقل' : '';
      if (bad) { toast(bad); t.disabled = false; return; }
      await adm({ action: 'create', name, phone, email, password: pw }); lastCred = { title: 'تم إنشاء الحساب بنجاح', email, phone, pw }; toast('أُنشئ الحساب');
    } else if (act === 'prof') {
      const card = t.closest('.sup'), name = card.querySelector('[data-en]').value.trim(), phone = saPhone(card.querySelector('[data-ep]').value);
      const bad = !name ? 'اكتب اسم الموظف' : !phone ? 'رقم الجوال غير صحيح' : '';
      if (bad) { toast(bad); t.disabled = false; return; }
      await adm({ action: 'setprofile', id: card.dataset.u, name, phone }); toast('حُفظت البيانات');
    } else if (act === 'imp') {
      const card = t.closest('.sup'), nm = card.querySelector('.un').textContent;
      if (!await uiConfirm('الدخول بحساب موظف', 'الدخول بحساب «' + nm + '»؟ ستتصفح التطبيق بصلاحياته، وتستطيع العودة إلى حسابك من الشريط الأحمر أعلى الصفحة.', 'دخول')) { t.disabled = false; return; }
      const r = await adm({ action: 'impersonate', id: card.dataset.u });
      const j = await cloud.http('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'magiclink', token_hash: r.token_hash }) }, false);
      if (!j || !j.access_token) throw new Error('تعذر الدخول بالحساب');
      const back = cloud.sess; cloud.setSess(j); cloud.sess.mc = false; lsSet(SESS_KEY, JSON.stringify(cloud.sess));
      lsSet(IMP_KEY, JSON.stringify({ back, name: nm })); lsSet(ME_KEY, 'null'); cloud.last = new Map(); cloud.persist(); try { sessionStorage.setItem('usool-nointro', '1'); } catch (e) { } location.reload(); return;
    } else if (act === 'pw') {
      const card = t.closest('.sup'), pw = genPw(); if (!await uiConfirm('كلمة مرور جديدة', 'تعيين كلمة مرور جديدة لهذا الموظف؟ ستتوقف كلمته الحالية.', 'تعيين')) { t.disabled = false; return; }
      await adm({ action: 'setpw', id: card.dataset.u, password: pw }); lastCred = { title: 'تم تعيين كلمة مرور جديدة', email: card.dataset.e, phone: card.dataset.ph || '', pw };
    } else if (act === 'mail') {
      const card = t.closest('.sup'), cur = card.dataset.e.endsWith(PH_DOM) ? '' : card.dataset.e, m = (await uiAsk('بريد الاستعادة', 'البريد الإلكتروني لاستعادة كلمة المرور لهذا الموظف:', { input: true, value: cur, ltr: true, ok: 'حفظ' }) || '').trim().toLowerCase();
      if (!m || m === cur) { t.disabled = false; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { toast('البريد غير صحيح'); t.disabled = false; return; }
      await adm({ action: 'setemail', id: card.dataset.u, email: m }); toast('حُفظ البريد');
    } else if (act === 'del') {
      const card = t.closest('.sup'); if (!await uiConfirm('حذف حساب', 'حذف حساب «' + card.querySelector('.un').textContent + '» نهائيًا؟ لا يمكن التراجع، وتبقى بيانات الشركة كما هي.', 'حذف نهائي', true)) { t.disabled = false; return; }
      await adm({ action: 'delete', id: card.dataset.u }); lastCred = null; toast('حُذف الحساب');
    }
    dlg.dispatchEvent(new CustomEvent('reloadlist'));
  } catch (e) { toast(admErr(e)); }
  t.disabled = false;
});

/* تغيير كلمة المرور: اختياري من الإعدادات، وإلزامي عند أول دخول بكلمة مؤقتة */
function pwOpen(force) {
  let d = document.getElementById('pw-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'pw-d'; document.body.appendChild(d);
    d.innerHTML = '<div class="h"><b id="pw-t">تغيير كلمة المرور</b><button class="btn sm" type="button" id="pw-x">إغلاق</button></div><div class="b"><p class="note" id="pw-h" style="margin-top:0"></p><label for="pw-1">كلمة المرور الجديدة (8 أحرف على الأقل)</label><input id="pw-1" type="password" autocomplete="new-password"><label for="pw-2">تأكيد كلمة المرور</label><input id="pw-2" type="password" autocomplete="new-password"><div id="pw-em-w" hidden><label for="pw-em">بريدك الإلكتروني (لاستعادة كلمة المرور)</label><input id="pw-em" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com"><p class="note" style="margin:4px 0 0">يُستخدم فقط لإرسال رابط إعادة تعيين كلمة المرور إذا نسيتها.</p></div><div class="err" id="pw-e" role="alert"></div></div><div class="f"><button class="btn primary" type="button" id="pw-go">حفظ</button></div>';
    d.addEventListener('cancel', e => { if (d.dataset.force) e.preventDefault(); });
    d.querySelector('#pw-x').addEventListener('click', () => { if (!d.dataset.force) d.close(); });
    d.querySelector('#pw-go').addEventListener('click', async () => {
      const a = d.querySelector('#pw-1').value, c = d.querySelector('#pw-2').value, er = d.querySelector('#pw-e'); er.textContent = '';
      if (a.length < 8) { er.textContent = 'كلمة المرور 8 أحرف على الأقل.'; return; } if (a !== c) { er.textContent = 'كلمتا المرور غير متطابقتين.'; return; }
      const go = d.querySelector('#pw-go'), needEm = !!d.dataset.force && cpOn(), em = needEm ? d.querySelector('#pw-em').value.trim().toLowerCase() : '';
      if (needEm && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { er.textContent = 'اكتب بريدًا إلكترونيًا صحيحًا.'; return; }
      go.disabled = true;
      if (needEm) {
        try { await cloud.http('/functions/v1/phone-auth', { method: 'POST', body: JSON.stringify({ action: 'setemail', email: em }) }); }
        catch (e) { er.textContent = e && e.status === 409 ? 'هذا البريد مستخدم لحساب آخر. اكتب بريدًا غيره.' : e && e.status === 400 ? 'البريد غير صحيح.' : e && e.status === 404 ? 'خدمة حفظ البريد غير مفعّلة بعد. تواصل مع الشركة.' : 'تعذر حفظ البريد. حاول مرة أخرى.'; go.disabled = false; return; }
      }
      try { await cloud.http('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: a, data: { must_change: false } }) }); cloud.sess.mc = false; lsSet(SESS_KEY, JSON.stringify(cloud.sess)); delete d.dataset.force; d.close(); d.querySelector('#pw-1').value = d.querySelector('#pw-2').value = ''; toast('تم تغيير كلمة المرور'); }
      catch (e) { er.textContent = /same|different/i.test(String(e.message)) ? 'اختر كلمة مرور مختلفة عن الحالية.' : 'تعذر التغيير: ' + String(e.message || e).slice(0, 120); }
      go.disabled = false; }); }
  if (force) { d.dataset.force = '1'; d.querySelector('#pw-t').textContent = 'اختر كلمة مرور جديدة'; d.querySelector('#pw-h').textContent = cpOn() ? 'سُجّل دخولك بكلمة مرور مؤقتة. اختر كلمة مرور خاصة بك وأضف بريدك الإلكتروني للمتابعة.' : 'سُجّل دخولك بكلمة مرور مؤقتة. اختر كلمة مرور خاصة بك للمتابعة.'; d.querySelector('#pw-x').hidden = true; }
  else { delete d.dataset.force; d.querySelector('#pw-t').textContent = 'تغيير كلمة المرور'; d.querySelector('#pw-h').textContent = ''; d.querySelector('#pw-x').hidden = false; }
  { const ew = d.querySelector('#pw-em-w'); if (ew) ew.hidden = !(force && cpOn()); }
  const sd = document.getElementById('set-d'); if (sd && sd.open) sd.close();
  if (!d.open) d.showModal();
}
document.addEventListener('click', e => { if (e.target.closest('#pw-open')) pwOpen(false); });
/* الدخول بحساب موظف (للحساب الرئيسي): شريط أحمر ثابت للعودة إلى حساب المالك */
const IMP = (() => { try { return JSON.parse(lsGet(IMP_KEY) || 'null'); } catch (e) { return null; } })();
if (IMP && IMP.back) {
  const bar = document.createElement('div'); bar.id = 'imp-bar'; bar.innerHTML = '<span>تتصفح الآن بحساب «' + esc(IMP.name || 'موظف') + '»</span><button type="button">العودة إلى حسابي</button>';
  document.body.prepend(bar); document.body.classList.add('impon');
  bar.querySelector('button').onclick = () => { cloud.sess = IMP.back; lsSet(SESS_KEY, JSON.stringify(IMP.back)); lsSet(IMP_KEY, 'null'); lsSet(ME_KEY, 'null'); cloud.last = new Map(); cloud.persist(); try { sessionStorage.setItem('usool-nointro', '1'); } catch (e) { } location.reload(); };
}
const mcCheck = () => { if (typeof cloud !== 'undefined' && cloud.sess && cloud.sess.mc && !IMP) { const d = document.getElementById('pw-d'); if (!d || !d.open) pwOpen(true); } };
tickV(mcCheck, 1500);
/* ملء الشاشة على الحاسوب: يختفي شريط المتصفح العلوي ويظهر عند تحريك المؤشر إلى أعلى الشاشة */
(() => { const b = document.getElementById('fs-b'); if (!b) return; const de = document.documentElement, can = !!(de.requestFullscreen && document.fullscreenEnabled), std = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  if (!can || std || !matchMedia('(hover: hover) and (min-width: 761px)').matches) return; b.hidden = false;
  const upd = () => { b.title = document.fullscreenElement ? 'الخروج من ملء الشاشة' : 'ملء الشاشة: يختفي شريط المتصفح ويظهر عند تحريك المؤشر إلى أعلى الشاشة'; b.classList.toggle('on', !!document.fullscreenElement); };
  b.addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else de.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { } });
  document.addEventListener('fullscreenchange', upd); upd(); })();

