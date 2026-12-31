'use strict';
/* ---------- المزامنة بين الأجهزة (Supabase) ---------- */
/* بعد إنشاء مشروع Supabase ضع هنا عنوانه والمفتاح العام (anon). اتركهما فارغين ليعمل الموقع على هذا الجهاز فقط. */
const CLOUD = Object.assign({ url: 'https://vfolxamiflablfoekbhd.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmb2x4YW1pZmxhYmxmb2VrYmhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjY3NjEsImV4cCI6MjExMTAwMjc2MX0.ffmy79luRsRHI32HqvNEtDWKG0WMv4YJoa9f8yPBG5s' }, window.USOOL_CLOUD || {});
const HIDE_ACC = ['hatimwork4@gmail.com'];
const IMP_KEY = 'usool-imp-v1', SESS_KEY = window.__CPK || 'usool-sess-v1', SYNCED_KEY = 'usool-synced-v1';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
/* الجوال كاسم دخول: يُحوَّل داخليًا إلى بريد غير ظاهر للمستخدم */
const PH_DOM = '@osoul.app';
const idToEmail = v => { v = String(v || '').trim(); if (v.includes('@')) return v.toLowerCase(); let d = v.replace(/[^0-9]/g, ''); if (d.startsWith('00')) d = d.slice(2); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return d ? d + PH_DOM : ''; };
const idShow = e => { e = String(e || ''); if (e.toLowerCase().endsWith(PH_DOM)) { const d = e.slice(0, -PH_DOM.length); return /^9665\d{8}$/.test(d) ? '0' + d.slice(3) : d; } return e; };
/* التسعير التلقائي بنسبة الربح: معطّل مؤقتًا. غيّر القيمة إلى true لإعادته كما كان */
const PRICING_ON = false;
/* هوية الشركة (تعدد الشركات): الافتراضي هو أصول القطع كما هي، وتُستبدل بهوية الشركة المقروءة من الخادم إن وُجدت */
const CO_KEY = 'usool.co';
const CO_DEF = { slug: '', name: 'أصول القطع', pub: 'شركة أصول القطع', business: 'تجارة قطع غيار نيسان وتويوتا بالجملة', currency: 'ريال', logo: '', accent: '#ec4a40', accentL: '#c52b22', fill: '#d6382f', brands: null, quote: {}, features: { portal: true, stock: true, reports: true, vault: true } };
const coHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
/* أقسام الشركة المتاحة حسب باقتها: ما لم يُغلق صراحةً فهو مفتوح */
const CO_OPTIN = ['gov', 'acc', 'basir']; /* أقسام خاصة بأصول القطع: تُغلق على غيرها ما لم تُفعَّل صراحةً */
const coFeat = k => CO_OPTIN.includes(k) ? (CO.slug === 'osoul' || coIsDef(CO) || !!(CO.features && (CO.features[k] === true || k === 'basir' && CO.features.acc === true))) : (!CO.features || CO.features[k] !== false);
/* «بصير» في قراءة صور العروض: مغلق على شركات العملاء حتى يُفعَّل لها */
const bsrOn = () => coFeat('basir'), BSR_OFF = 'قراءة الصور غير متاحة. ارفع ملف Excel أو PDF نصيًا.';
const coIsDef = o => !o.logo && o.pub === CO_DEF.pub;
/* تشخيص: إظهار أي خطأ برمجي للعميل في رسالة قصيرة */
if (window.__CPM) { let _en = 0; const _sh = m => { if (_en++ > 3) return; try { toast('تعذر تنفيذ الأمر: ' + String(m || '').slice(0, 90)); } catch (_) { } }; window.addEventListener('error', e => _sh(e.message)); window.addEventListener('unhandledrejection', e => _sh(e.reason && (e.reason.message || e.reason))); }
const coPN = () => (window.__CPM && coIsDef(CO)) ? 'متجر أصول القطع' : CO.pub; /* اسم بوابة العميل: «متجر أصول القطع» لعملاء أصول، واسم الشركة نفسه لبقية الشركات */
let CO = (() => { try { const o = JSON.parse(localStorage.getItem(CO_KEY) || 'null'); if (o && o.pub) return Object.assign({}, CO_DEF, o); } catch (e) { } return Object.assign({}, CO_DEF); })();
const CO_BRAND0 = {};
function coFromRow(r) {
  const o = { slug: r.slug || '', name: r.name || r.public_name || CO_DEF.name, pub: r.public_name || r.name || CO_DEF.pub, logo: (typeof r.logo === 'string' && r.logo.startsWith('data:image/')) ? r.logo : '',
    accent: coHex(r.accent) ? r.accent : CO_DEF.accent, accentL: coHex(r.accent_light) ? r.accent_light : CO_DEF.accentL, fill: coHex(r.accent_fill) ? r.accent_fill : CO_DEF.fill,
    quote: (r.quote && typeof r.quote === 'object' && !Array.isArray(r.quote)) ? r.quote : {}, brands: Array.isArray(r.brands) && r.brands.length ? r.brands : null, features: Object.assign({}, CO_DEF.features, (r.features && typeof r.features === 'object') ? r.features : {}) };
  return o;
}
function coLogoSvg() {
  const n = esc(CO.pub);
  const inner = CO.logo ? `<image href="${esc(CO.logo)}" x="62" y="0" width="262" height="84" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="193" y="52" text-anchor="middle" font-family="Cairo,'Segoe UI',Tahoma,sans-serif" font-weight="900" font-size="30" fill="currentColor" textLength="${Math.min(250, 14 * CO.pub.length + 20)}" lengthAdjust="spacingAndGlyphs">${n}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="62 0 262 84" direction="ltr" class="logo" role="img" aria-label="${n}">${inner}</svg>`;
}
function coApply() {
  try {
    let st = document.getElementById('co-style'); const dflt = coIsDef(CO) && CO.accent === CO_DEF.accent && CO.accentL === CO_DEF.accentL && CO.fill === CO_DEF.fill;
    if (dflt) { if (st) st.remove(); } else { if (!st) { st = document.createElement('style'); st.id = 'co-style'; document.head.appendChild(st); } st.textContent = `:root{--accent:${CO.accent};--accent-fill:${CO.fill}}html[data-theme="light"]{--accent:${CO.accentL};--accent-fill:${CO.fill}}`; }
    document.title = coPN(); const am = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (am) am.content = coPN();
    const b = document.querySelector('.side .brand'); if (b) { if (CO_BRAND0.b === undefined) CO_BRAND0.b = b.innerHTML; b.innerHTML = coIsDef(CO) ? CO_BRAND0.b : coLogoSvg(); }
    const il = document.querySelector('#intro .il'); if (il) { if (CO_BRAND0.i === undefined) CO_BRAND0.i = il.innerHTML; const ih = coIsDef(CO) ? CO_BRAND0.i : (CO.logo ? `<div class="ilg">${coLogoSvg()}</div>` : '') + `<div><div class="i1">${esc(CO.pub)}</div></div>`; if (il.innerHTML !== ih) il.innerHTML = ih; /* لا يُعاد رسمه إن لم يتغير، وإلا تتكرر حركة الافتتاح */ }
    const ia = document.getElementById('intro'); if (ia) ia.setAttribute('aria-label', coPN());
    if (window.__CPM && coIsDef(CO)) document.querySelectorAll('#intro .i1').forEach(x => { if (x.textContent.trim() === 'شركة أصول القطع') x.textContent = 'متجر أصول القطع'; });
  } catch (e) { }
}
function coSet(row) { CO = coFromRow(row); try { localStorage.setItem(CO_KEY, JSON.stringify(CO)); } catch (e) { } coApply(); }
let coAt = 0;
async function coLoad(force) {
  if (!cloud.on || !cloud.sess || (!force && Date.now() - coAt < 60000)) return; coAt = Date.now();
  try { const r = await cloud.http('/rest/v1/rpc/my_company', { method: 'POST', body: '{}' }); const row = Array.isArray(r) ? r[0] : r; if (row && (row.public_name || row.name)) { const before = JSON.stringify(CO); coSet(row); if (JSON.stringify(CO) !== before && typeof render === 'function' && !(cloud.sess && cloud.sess.kind === 'customer')) { try { render(); } catch (e) { } } } } catch (e) { /* قبل تشغيل company.sql تبقى الهوية الحالية */ }
}
async function coLoadPublic() {
  if (!cloud.on) return; let slug = ''; try { slug = (new URLSearchParams(location.search).get('c') || '').toLowerCase(); } catch (e) { }
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(slug)) return;
  try { const r = await cloud.http('/rest/v1/rpc/company_public', { method: 'POST', body: JSON.stringify({ p_slug: slug }) }, false); const row = Array.isArray(r) ? r[0] : r; if (row && row.public_name) { row.slug = slug; coSet(row); } } catch (e) { }
}
const cloud = {
  on: !!(CLOUD.url && CLOUD.key), sess: null, state: 'idle', last: new Map(), timer: null, busy: false, again: false, namesStr: '',
  init() { try { this.sess = JSON.parse(lsGet(SESS_KEY) || 'null'); } catch (e) { this.sess = null; }
    try { const a = JSON.parse(lsGet(SYNCED_KEY) || '[]'); if (Array.isArray(a)) a.forEach(id => this.last.set(id, null)); else Object.keys(a || {}).forEach(id => this.last.set(id, a[id] || null)); } catch (e) { } },
  persist() { lsSet(SYNCED_KEY, JSON.stringify(Object.fromEntries(this.last))); },
  async http(path, opt = {}, auth = true) {
    const h = { apikey: CLOUD.key, 'Content-Type': 'application/json', ...(opt.headers || {}) };
    if (auth) { await this.fresh(); if (!this.sess) throw new Error('auth'); h.Authorization = 'Bearer ' + this.sess.access_token; }
    /* مهلة للطلب: بدونها يعلق الاتصال الضعيف إلى الأبد ويبقى القفل busy فتتوقف المزامنة كلها */
    const big = opt.body && typeof opt.body !== 'string', ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tk = ac && setTimeout(() => ac.abort(), big ? 180000 : /^\/functions\/v1\/(asas|acct)-/.test(path) ? 150000 : 15000); /* النظام المحاسبي: قراءة حساب كبير تتجاوز المهلة العادية */
    let r, txt; try { r = await fetch(CLOUD.url + path, { ...opt, headers: h, ...(ac && !opt.signal ? { signal: ac.signal } : {}) }); txt = await r.text(); }
    catch (e) { if (e && e.name === 'AbortError') { const t = new Error('انتهت مهلة الاتصال'); t.status = 0; throw t; } throw e; }
    finally { clearTimeout(tk); } let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (!r.ok) { let m = (j && (j.msg || j.error_description || j.message || j.error)) || ('http ' + r.status); if (/un-granted-permission/.test(String(m))) m = 'مستخدم النظام المحاسبي لا يملك صلاحية هذه البيانات.'; const e = new Error(m); e.status = r.status; e.data = j; throw e; }
    return j;
  },
  setSess(j) { this.sess = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), email: (j.user && j.user.email) || (this.sess && this.sess.email) || '', name: (j.user && j.user.user_metadata && j.user.user_metadata.name) || (this.sess && this.sess.name) || '', mc: (j.user && j.user.user_metadata) ? !!j.user.user_metadata.must_change : !!(this.sess && this.sess.mc), kind: (j.user && j.user.user_metadata && j.user.user_metadata.kind) || (this.sess && this.sess.kind) || '' }; lsSet(SESS_KEY, JSON.stringify(this.sess)); },
  fresh() {
    if (!this.sess || this.sess.expires_at - 60 > Date.now() / 1000) return Promise.resolve();
    /* تجديد واحد في وقت واحد: تجديدان متزامنان بنفس الرمز قد يُبطلان الجلسة فيُخرجان المستخدم */
    return this._fp || (this._fp = this._fresh().finally(() => { this._fp = null; }));
  },
  async _fresh() {
    try { this.setSess(await this.http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: this.sess.refresh_token }) }, false)); }
    catch (e) { if (e.status === 400 || e.status === 401) { this.sess = null; lsSet(SESS_KEY, 'null'); this.state = 'expired'; renderAcct(); } throw e; }
  },
  async login(email, pw, create, name) {
    const raw = String(email || '').trim();
    if (!create && raw && !raw.includes('@')) {
      /* رقم الجوال: يتحقق الخادم من الرقم ويدخل بالبريد المسجّل له. وإن لم تُنشر الدالة بعد نعود للطريقة القديمة */
      try {
        const j = await this.http('/functions/v1/phone-auth', { method: 'POST', headers: { Authorization: 'Bearer ' + CLOUD.key }, body: JSON.stringify({ action: 'login', phone: raw, password: pw }) }, false);
        if (j && j.access_token) { this.setSess(j); this.last = new Map(); this.persist(); return 'ok'; }
      } catch (e) { if (e.status === 400 || e.status === 401 || e.status === 429) throw e; }
    }
    email = idToEmail(email);
    const j = await this.http(create ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify(create ? { email, password: pw, data: { name: name || '' } } : { email, password: pw }) }, false);
    if (!j || !j.access_token) return 'confirm';
    this.setSess(j); this.last = new Map(); this.persist(); return 'ok';
  },
  logout() { this.sess = null; lsSet(SESS_KEY, 'null'); this.state = 'idle'; this.last = new Map(); this.persist(); renderAcct(); },
  touch() { if (!this.on || !this.sess) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), 1200); },
  async run() {
    if (!this.on || !this.sess || this.sess.kind === 'customer') return; if (this.busy) { this.again = true; return; }
    this.busy = true; this.state = 'wait'; renderAcct();
    try { if (await this.guard()) return; /* تُعاد تحميل الصفحة، فيبقى القفل */ const ch = await this.pull(); await this.push(); this.state = 'ok'; this.rt = 0; if (typeof qFixPending === 'function') qFixPending(); if (ch) { sync(); store.set(JSON.stringify(saved)); if (typeof qRenum === 'function') qRenum(); const a = document.activeElement; if (!(a && a.closest && a.closest(page === 'quote' ? '.file,input,textarea,select' : '.file')) && !document.querySelector('dialog[open]')) render(); } }
    catch (e) { this.state = this.sess ? 'bad' : 'expired'; this.err = String((e && e.message) || e).slice(0, 160) + (e && e.status ? ' (' + e.status + ')' : '');  /* الطلب المعلّق لا يصل الخادم أحيانًا: نعيد المحاولة بعد ثوانٍ (حتى مرتين) بدل انتظار الدورة التالية بعد دقيقة */ if (this.sess && (!e || !e.status || e.status >= 500) && (this.rt = (this.rt || 0) + 1) <= 2) { clearTimeout(this.rtT); this.rtT = setTimeout(() => this.run(), 3000); } }
    this.busy = false; renderAcct(); meLoad(); if (this.again) { this.again = false; this.touch(); }
  },
  /* قبل أي مزامنة: لمن البيانات المحفوظة على هذا الجهاز؟ لا تُرفع بيانات شركة إلى حساب شركة أخرى */
  async guard() {
    const tk = this.sess.access_token;
    if (!this._own || this._own.tk !== tk) { const id = await this.http('/rest/v1/rpc/data_owner', { method: 'POST', body: '{}' }); if (typeof id !== 'string' || !id) throw new Error('تعذر التحقق من الحساب'); this._own = { tk, id }; }
    const cur = this._own.id, prev = lsGet('usool-owner');
    if (prev === cur) return false;
    if (prev) lsSet('usool-switch', JSON.stringify({ from: prev, to: cur })); else lsSet('usool-first', cur);
    lsSet('usool-owner', cur);
    if (!prev) return false;
    try { sessionStorage.setItem('usool-nointro', '1'); } catch (e) { }
    location.reload(); return true;
  },
  /* رفع ما لم يُرفع قبل تسجيل الخروج (بمهلة) */
  async flush() { const end = Date.now() + 8000; this.run(); while (this.busy && Date.now() < end) await new Promise(r => setTimeout(r, 100)); },
  strOf(f) { const { rows, ci, ...r } = f; /* ci لون العرض ويُحسب محليًا، فلا يُعدّ تعديلًا */ r.upd = 0; r._n = rows ? rows.length : 0; return JSON.stringify(r); },
  async pull() {
    /* نجلب أولًا رقم التحديث فقط، ثم نحمّل العروض التي تغيّرت وحدها: أسرع كثيرًا مع كثرة العروض */
    let meta;
    if (this.fastUpd !== false) { try { meta = await this.http('/rest/v1/offers?select=id,upd'); this.fastUpd = true; } catch (e) { if (e && (e.status === 400 || e.status === 404 || /column|upd/i.test(String(e.message)))) this.fastUpd = false; else throw e; } }
    if (!meta) meta = await this.http('/rest/v1/offers?select=id,upd:data->>upd') || []; let ch = false; const seen = new Set(), need = [];
    for (const m of meta) { seen.add(m.id); if (m.id === '__names__' || m.id === '__cmps__') { need.push(m.id); continue; }
      const i = saved.findIndex(x => x.id === m.id);
      if (i < 0 ? !this.last.has(m.id) : ((+m.upd || 0) > (saved[i].upd || 0) || !this.last.get(m.id))) need.push(m.id); }
    const rows = []; for (let k = 0; k < need.length; k += 25) rows.push(...(await this.http('/rest/v1/offers?select=id,data&id=in.(' + need.slice(k, k + 25).map(x => '"' + String(x).replace(/"/g, '') + '"').join(',') + ')') || []));
    for (const r of rows) {
      if (r.id === '__cmps__') { seen.add(r.id); const rl = r.data && r.data.list; if (Array.isArray(rl)) { const mp = new Map(cmps.map(c => [c.id, c])); let cc = false; rl.forEach(x => { if (!x || !x.id) return; const l = mp.get(x.id); if (!l || (x.upd || 0) > (l.upd || 0)) { mp.set(x.id, x); cc = true; } }); if (cc) { cmps = [...mp.values()]; try { localStorage.setItem(CMPS_KEY, JSON.stringify(cmps)); } catch (e) { } ch = true; } this.cmpsStr = JSON.stringify(cmps); } continue; }
      if (r.id === '__names__') { const cur = names.get(), m = Object.assign({}, r.data || {}, cur); if (JSON.stringify(m) !== JSON.stringify(cur)) { lsSet(NAMES_KEY, JSON.stringify(m)); } this.namesStr = JSON.stringify(m); seen.add(r.id); continue; }
      const f = r.data; if (!f || !f.id) continue; seen.add(f.id);
      const i = saved.findIndex(x => x.id === f.id);
      if (i < 0) { if (!this.last.has(f.id)) { saved.push(f); ch = true; this.last.set(f.id, this.strOf(f)); } /* وإلا حُذف هنا وسيُحذف من السحابة */ }
      else if ((f.upd || 0) > (saved[i].upd || 0)) { saved[i] = f; ch = true; this.last.set(f.id, this.strOf(f)); }
      else if (!this.last.get(f.id)) this.last.set(f.id, (f.upd || 0) === (saved[i].upd || 0) ? this.strOf(f) : null);
    }
    /* عرض كان متزامناً ولم يعد في السحابة: حُذف من جهاز آخر */
    for (const id of [...this.last.keys()]) if (id !== '__names__' && !seen.has(id)) { const i = saved.findIndex(x => x.id === id); if (i >= 0) { saved.splice(i, 1); ch = true; } this.last.delete(id); }
    this.persist(); return ch;
  },
  async push() {
    const up = (id, data) => this.http('/rest/v1/offers?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ id, data }]) });
    /* العروض المتغيرة تُرفع دفعات في طلب واحد بدل طلب لكل عرض: أسرع بكثير عند تعديل عدة عروض معًا */
    let dirty = false; const chg = []; for (const f of saved) { const str = this.strOf(f); if (this.last.get(f.id) !== str) chg.push([f, str]); }
    for (let k = 0; k < chg.length; k += 6) { const part = chg.slice(k, k + 6), now = Date.now(); part.forEach(([f]) => { f.upd = now; });
      await this.http('/rest/v1/offers?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(part.map(([f]) => ({ id: f.id, data: f }))) });
      part.forEach(([f, str]) => this.last.set(f.id, str)); dirty = true; }
    const ids = new Set(saved.map(f => f.id)); const gone = [...this.last.keys()].filter(id => id !== '__names__' && !ids.has(id));
    if (gone.length) { await this.http('/rest/v1/offers?id=in.(' + gone.map(encodeURIComponent).join(',') + ')', { method: 'DELETE' }); gone.forEach(id => this.last.delete(id)); dirty = true; }
    const ns = JSON.stringify(names.get()); if (ns !== '{}' && ns !== this.namesStr) { await up('__names__', names.get()); this.namesStr = ns; }
    const cs = JSON.stringify(cmps); if (cmps.length && cs !== this.cmpsStr) { await up('__cmps__', { list: cmps }); this.cmpsStr = cs; }
    if (dirty) { store.set(JSON.stringify(saved)); this.persist(); }
  }
};
/* استعادة كلمة المرور: يصل المستخدم من رابط البريد وفي عنوانه رمز مؤقت */
let recov = null, recovErr = '';
(() => { const h = location.hash; if (!/access_token|error/.test(h)) return;
  const p = new URLSearchParams(h.slice(1));
  if (p.get('type') === 'recovery' && p.get('access_token')) recov = { access_token: p.get('access_token'), refresh_token: p.get('refresh_token') || '', expires_in: +p.get('expires_in') || 3600 };
  else if (p.get('error')) recovErr = 'انتهت صلاحية رابط الاستعادة أو استُخدم من قبل. اطلب رابطًا جديدًا.';
  else return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } })();
cloud.init(); cloudTouch = () => cloud.touch();
/* رابط الاستعادة: نُنهي أي جلسة محفوظة على الجهاز حتى لا يظهر التطبيق بحساب آخر خلف نافذة تعيين كلمة المرور */
if (recov && cloud.sess) { try { localStorage.removeItem(IMP_KEY); } catch (_) { } cloud.logout(); }
/* الدخول إلزامي: لا يظهر التطبيق قبل تسجيل الدخول */
/* القفل يعمل في الموقع المنشور على GitHub فقط، أما المعاينات (مثل الأرتيفاكت) فلا تصل إلى قاعدة البيانات فلا تُقفل */
const GATED = HOSTED;
const needLogin = () => GATED && cloud.on && !cloud.sess;
let introOn = !!document.getElementById('intro');
try { if (sessionStorage.getItem('usool-nointro') === '1') { sessionStorage.removeItem('usool-nointro'); const _n = document.getElementById('intro'); if (_n) _n.remove(); introOn = false; document.documentElement.classList.remove('cpi'); } } catch (e) { } /* بعد التبديل بين حسابك وحساب موظف لا تُعرض المقدمة */
if (recov || recovErr) { const _i = document.getElementById('intro'); if (_i) _i.remove(); introOn = false; document.documentElement.classList.add('recovmode'); }
function endIntro() {
  const el = document.getElementById('intro'); if (!el || !introOn) return;
  introOn = false; el.classList.add('out'); gate(); setTimeout(() => el.remove(), 650);
}
(() => { const el = document.getElementById('intro'); if (!el) return; el.addEventListener('click', endIntro); window.__itm = setTimeout(endIntro, 3200); })();
function gate() {
  if (introOn) return;
  if (recov) { const r = $('#reset'); if (r) { r.classList.add('gate', 'rpage'); document.documentElement.classList.add('recovmode'); if (!r.open) r.showModal(); } return; }
  if (recovErr) { const r = $('#reset'); if (r) { r.classList.add('gate', 'rpage'); document.documentElement.classList.add('recovmode'); r.querySelector('.h b').textContent = 'تعذّر فتح الرابط'; r.querySelector('.b').innerHTML = '<p class="rp-ok">' + esc(recovErr) + '</p>'; r.querySelector('.f').innerHTML = '<button class="btn primary" id="rs-back" type="button">العودة إلى تسجيل الدخول</button>'; r.querySelector('#rs-back').onclick = () => { location.href = location.pathname + (HOSTED ? '' : '#order'); location.reload(); }; if (!r.open) r.showModal(); } return; }
  const d = $('#login'); if (!d) return;
  if (recovErr && !d.open) { const m = recovErr; recovErr = ''; lgMode(false); d.showModal(); $('#lg-err').textContent = m; return; }
  if (needLogin()) { d.classList.add('gate'); $('#lg-x').hidden = true; if (!d.open) { lgMode(lgNew); d.showModal(); } }
  else { d.classList.remove('gate'); $('#lg-x').hidden = false; }
}
/* حالة المزامنة داخل الإعدادات: أخضر متزامن، برتقالي جارية، أحمر تعذرت */
function syncSt() {
  const st = document.getElementById('set-st'); if (!st) return;
  const k = cloud.state === 'ok' ? 'ok' : cloud.state === 'bad' ? 'bad' : 'wait';
  st.className = 'st ' + k; st.innerHTML = '<i class="sd"></i>' + { ok: 'متزامن', bad: 'تعذرت المزامنة، سأعيد المحاولة', wait: 'جارٍ المزامنة…' }[k];
}
function renderAcct() {
  gate(); syncSt();
  const el = $('#acct'); if (!el) return; el.hidden = !cloud.on; if (!cloud.on) return;
  if (!cloud.sess) { el.classList.remove('mini'); el.removeAttribute('data-gear'); el.removeAttribute('data-acct'); el.title = ''; el.innerHTML = `<span>${cloud.state === 'expired' ? 'انتهت الجلسة، سجّل الدخول من جديد.' : 'لتظهر عروضك على كل أجهزتك'}</span><button class="btn primary" id="acct-in">تسجيل الدخول للمزامنة</button>`; return; }
  const nm = String(cloud.sess.name || '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\s]+/g, ' ').trim() || (HIDE_ACC.includes(String(cloud.sess.email || '').toLowerCase()) ? 'الحساب الرئيسي' : idShow(cloud.sess.email)) || 'الحساب';
  el.hidden = false; el.classList.add('mini'); el.setAttribute('data-acct', '1'); el.removeAttribute('data-gear'); el.title = 'الحساب: ' + nm; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', el.title);
  el.innerHTML = `<span class="nm">${esc(nm)}</span>${cloud.state === 'bad' ? '<i class="dot bad" title="تعذرت المزامنة"></i>' : ''}`;
}
const lgMsg = m => (/invalid login|invalid_credentials/i.test(m) ? 'رقم الجوال أو البريد أو كلمة المرور غير صحيحة.' : /already|registered/i.test(m) ? 'هذا البريد مسجّل من قبل، اضغط «دخول».' : /password.*(least|short|weak)|weak/i.test(m) ? 'كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.' : /valid email|invalid.*email/i.test(m) ? 'البريد الإلكتروني غير صحيح.' : /failed to fetch|network/i.test(m) ? 'تعذر الاتصال بالخادم. تأكد من الإنترنت.' : /confirm/i.test(m) ? 'أكّد بريدك الإلكتروني من الرسالة المرسلة إليك ثم سجّل الدخول.' : 'تعذر تسجيل الدخول: ' + m);
let lgNew = false;
function lgMode(n) {
  lgNew = n; $('#lg-m-in').classList.toggle('on', !n); $('#lg-m-new').classList.toggle('on', n);
  $('#lg-nm-w').hidden = $('#lg-c-w').hidden = !n; $('#lg-fg').hidden = n; $('#lg-t').textContent = n ? 'إنشاء حساب جديد' : 'تسجيل الدخول';
  $('#lg-go').textContent = n ? 'إنشاء الحساب' : 'دخول'; $('#lg-p').autocomplete = n ? 'new-password' : 'current-password'; $('#lg-err').textContent = '';
  $('#lg-h').textContent = n ? 'سيُنشأ حساب جديد بهذا البريد. اكتب كلمة المرور مرتين للتأكد منها.' : needLogin() ? `سجّل الدخول للمتابعة إلى «${CO.pub}».` : 'سجّل الدخول بالحساب نفسه على كل أجهزتك لتظهر عروضك المحفوظة في كل مكان.';
}
async function doLogin() {
  const e = $('#lg-e').value.trim(), p = $('#lg-p').value, er = $('#lg-err'); er.textContent = '';
  if (!e || !p) { er.textContent = 'أدخل رقم الجوال أو البريد الإلكتروني وكلمة المرور.'; return; }
  if (lgNew) {
    if (p.length < 6) { er.textContent = 'كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.'; return; }
    if (p !== $('#lg-c').value) { er.textContent = 'كلمتا المرور غير متطابقتين.'; return; }
  }
  $('#lg-go').disabled = true;
  try { const r = await cloud.login(e, p, lgNew, $('#lg-n').value.trim()); if (r === 'confirm') { er.textContent = 'تم إنشاء الحساب. أكّد بريدك الإلكتروني من الرسالة المرسلة إليك ثم سجّل الدخول.'; lgMode(false); }
    else { $('#lg-p').value = $('#lg-c').value = ''; cloud.state = 'wait'; $('#login').close(); renderAcct(); cloud.run(); toast(lgNew ? 'تم إنشاء الحساب وتسجيل الدخول' : 'تم تسجيل الدخول'); } }
  catch (x) { er.textContent = lgMsg(String(x.message || x)); }
  $('#lg-go').disabled = false;
}
$('#lg-x').addEventListener('click', () => $('#login').close());
$('#login').addEventListener('cancel', e => { if (needLogin()) e.preventDefault(); });
$('#login').addEventListener('close', () => { if (needLogin()) setTimeout(gate, 0); });
$('#lg-m-in').addEventListener('click', () => lgMode(false));
$('#lg-m-new').addEventListener('click', () => lgMode(true));
$('#lg-go').addEventListener('click', doLogin);
let fgTimer = null;
function fgCool(sec) {
  const fg = $('#lg-fg'); if (!fg) return; clearInterval(fgTimer);
  const end = Date.now() + sec * 1000; try { localStorage.setItem('usool-fg-end', String(end)); } catch (_) {}
  const tick = () => { const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) { clearInterval(fgTimer); fg.disabled = false; fg.textContent = 'نسيت كلمة المرور؟'; try { localStorage.removeItem('usool-fg-end'); } catch (_) {} return; }
    fg.disabled = true; fg.textContent = 'يمكنك إعادة الإرسال بعد ' + left + ' ثانية'; };
  tick(); fgTimer = setInterval(tick, 500);
}
try { const t = +localStorage.getItem('usool-fg-end'); if (t > Date.now()) fgCool(Math.ceil((t - Date.now()) / 1000)); } catch (_) {}
$('#lg-fg').addEventListener('click', async () => {
  const e = $('#lg-e').value.trim(), er = $('#lg-err'); er.textContent = '';
  if (!e) { er.textContent = 'اكتب رقم الجوال أو بريدك أولًا ثم اضغط «نسيت كلمة المرور».'; $('#lg-e').focus(); return; }
  const fg = $('#lg-fg'), fgT = fg.textContent; fg.disabled = true; fg.classList.add('busy'); fg.innerHTML = '<span class="sp"></span>جارٍ إرسال الرابط…';
  let cool = false;
  const fgDone = () => { fg.disabled = false; fg.classList.remove('busy'); fg.textContent = fgT; if (document.activeElement === fg) fg.blur(); };
  try {
    if (!e.includes('@')) {
      try { await cloud.http('/functions/v1/phone-auth', { method: 'POST', headers: { Authorization: 'Bearer ' + CLOUD.key }, body: JSON.stringify({ action: 'recover', phone: e, redirect: location.origin + location.pathname }) }, false); }
      catch (x) { if (x.status === 404 || !x.status) { er.textContent = 'اطلب من مسؤول الحساب تعيين كلمة مرور جديدة لك.'; fgDone(); return; } throw x; }
    } else await cloud.http('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: JSON.stringify({ email: e }) }, false);
    $('#lg-h').textContent = e.includes('@') ? 'إن كان هذا البريد مسجّلًا فقد أُرسل إليه رابط لتعيين كلمة مرور جديدة. افتح الرسالة واضغط الرابط (وتحقق من البريد غير الهام).' : 'إن كان لهذا الرقم بريد مسجّل فقد أُرسل إليه رابط لتعيين كلمة مرور جديدة. افتح الرسالة واضغط الرابط (وتحقق من البريد غير الهام). وإن لم يصلك شيء فاطلب من مسؤول الحساب تعيين كلمة مرور جديدة.'; cool = true; }
  catch (x) { const rl = /rate|seconds|many/i.test(String(x.message)) || x.status === 429; if (rl) cool = true; er.textContent = rl ? 'طُلب رابط قبل قليل. انتظر دقيقة ثم أعد المحاولة.' : 'تعذر إرسال الرابط. تحقق من البريد والاتصال ثم أعد المحاولة.'; }
  fgDone(); if (cool) fgCool(60);
});
async function doReset() {
  const p = $('#rs-p').value, er = $('#rs-err'); er.textContent = ''; if (!recov) return;
  if (p.length < 6) { er.textContent = 'كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.'; return; }
  if (p !== $('#rs-c').value) { er.textContent = 'كلمتا المرور غير متطابقتين.'; return; }
  $('#rs-go').disabled = true;
  try {
    const r = await fetch(CLOUD.url + '/auth/v1/user', { method: 'PUT', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json', Authorization: 'Bearer ' + recov.access_token }, body: JSON.stringify({ password: p, data: { must_change: false } }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const m = String((j && (j.msg || j.message || j.error_description)) || ''); throw new Error(/different/i.test(m) ? 'كلمة المرور الجديدة يجب أن تختلف عن القديمة.' : /expired|invalid|jwt/i.test(m) ? 'انتهت صلاحية الرابط. اطلب رابطًا جديدًا من شاشة الدخول.' : 'تعذر حفظ كلمة المرور، أعد المحاولة.'); }
    /* الرابط لإعادة تعيين كلمة المرور فقط: لا نفتح جلسة دخول، بل ننهي جلسة الرابط ونطلب الدخول بالكلمة الجديدة */
    const tk = recov.access_token; recov = null;
    try { await fetch(CLOUD.url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + tk } }); } catch (_) { }
    let cust = false; try { const pl = JSON.parse(decodeURIComponent(escape(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); cust = !!(pl.user_metadata && pl.user_metadata.kind === 'customer'); } catch (_) { }
    const rd = $('#reset'); rd.querySelector('.h b').textContent = 'تم حفظ كلمة المرور';
    rd.querySelector('.b').innerHTML = '<p class="rp-ok">تم تعيين كلمة المرور الجديدة بنجاح.<br>سجّل دخولك الآن بها.</p>';
    const gb = rd.querySelector('.f'); gb.innerHTML = '<button class="btn primary" id="rs-back" type="button">الذهاب إلى تسجيل الدخول</button>';
    gb.querySelector('#rs-back').onclick = () => { location.href = location.pathname + (cust ? '#order' : ''); location.reload(); };

  } catch (x) { er.textContent = String(x.message || x); }
  { const g = $('#rs-go'); if (g) g.disabled = false; }
}
$('#rs-go').addEventListener('click', doReset);
$('#reset').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doReset(); } });
$('#reset').addEventListener('cancel', e => { if (recov) e.preventDefault(); });
$('#reset').addEventListener('close', () => { if (recov) setTimeout(gate, 0); });
$('#login').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } });
gate();
document.addEventListener('visibilitychange', () => { if (!document.hidden) cloud.run(); });
/* قفل تمرير الصفحة خلف النوافذ مع حفظ مكانك فيها: عند الإغلاق تعود الصفحة إلى الموضع نفسه */
(() => {
  let n = 0, y = 0; const B = document.body;
  const unlock = () => { if (!n || --n) return; B.style.position = B.style.top = B.style.left = B.style.right = B.style.width = ''; window.scrollTo(0, y); };
  const lock = () => { if (n++) return; y = window.scrollY; B.style.position = 'fixed'; B.style.top = (-y) + 'px'; B.style.left = '0'; B.style.right = '0'; B.style.width = '100%'; };
  const o = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () { const was = this.open; o.apply(this, arguments); if (!was && this.open) { lock(); this.addEventListener('close', unlock, { once: true }); } };
})();
/* المزامنة تتكيّف مع نشاط المستخدم: سريعة أثناء العمل، وأبطأ عند الخمول، لتقليل استهلاك الإنترنت وحدّ Supabase */
let lastAct = Date.now();
const idleMs = () => Date.now() - lastAct;
['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, () => { const was = idleMs(); lastAct = Date.now(); if (was > 120000 && !document.hidden) { cloud.run(); if (typeof vSyncQuiet === 'function') vSyncQuiet(); } }, { passive: true, capture: true }));
/* مزامنة فور فتح التطبيق: السجلات أثبتت أن أول طلب كان يصل الخادم بعد 60 ثانية بالضبط (دورة التكرار) فتبقى الحالة «جارٍ المزامنة» نحو دقيقة. نحاول كل ثانية حتى تبدأ أول مزامنة فعليًا (حتى 20 ثانية) ولا نعتمد على مسار واحد */
(() => { let n = 0; const iv = setInterval(() => { if (++n > 20 || cloud.state !== 'idle') { clearInterval(iv); return; } if (!document.hidden) cloud.run(); }, 1000); })();
(function offersLoop() { setTimeout(() => { if (!document.hidden) cloud.run(); offersLoop(); }, (window.RT && RT.ok) ? 180000 : idleMs() < 300000 ? 60000 : 180000); })();

