'use strict';
/* ---------- الحالة ---------- */
let saved = [], files = [], filesN = [], filesT = [], filesM = [], filesA = [], ctxPage = 'nissan';
try { saved = JSON.parse(store.get() || '[]'); if (!Array.isArray(saved)) saved = []; } catch (e) { saved = []; }
const PAL = (() => { const base = ['#4da3ff', '#ffb020', '#b06bff', '#1fd1b2', '#ff4f86', '#a3e635', '#ff6a3d', '#d4d8de', '#22c55e', '#e879f9', '#c9a36b', '#00cfff', '#ef4444', '#facc15'], a = base.slice(); for (let k = 0; k < 46; k++) a.push(`hsl(${Math.round((k * 137.508 + 20) % 360)} ${72 - (k % 3) * 8}% ${56 + (k % 4) * 5}%)`); return a; })();
const colorOf = f => ctxPage === 'all' ? PAL[Math.max(0, files.indexOf(f)) % PAL.length] : PAL[(f.ci || 0) % PAL.length]; /* في «الكل» لون كل عرض بحسب ترتيبه فلا يتكرر لونان */
/* نوع العرض: نيسان أو تويوتا. العروض القديمة بلا نوع تُصنَّف من كلمات أوصافها */
const TOY_W = /(تويوتا|هايلكس|كورولا|كرولا|كامري|لاندكروزر|لاند كروزر|بريوس|يارس|افالون|فورتشنر|سيكويا|تاكوما|راف|انوفا|كوستر|هايس|كراون|اف جي|toyota|hilux|corolla|camry|yaris|prado|prius|fortuner)/i, NIS_W = /(نيسان|باترول|صني|التيما|ماكسيما|سنترا|داتسون|ددسن|نافارا|باثفندر|اكستيرا|اورفان|تيدا|قاشقاي|ستيما|nissan|patrol|sunny|altima|maxima|sentra|navara|datsun)/i;
function guessKind(f) {
  let t = 0, n = 0; (f.rows || []).slice(0, 4000).forEach(r => { const x = normAr((r || []).join(' ')); if (TOY_W.test(x)) t++; if (NIS_W.test(x)) n++; });
  return t > n ? 'toyota' : 'nissan';
}
saved.forEach(f => { if (!f.mine && f.kind !== 'nissan' && f.kind !== 'toyota') f.kind = guessKind(f); });
const sync = () => {
  /* لون مختلف لكل شركة داخل المقارنة: لا يحجز اللون إلا الملفات الفعّالة. ولكل قسم مقارنته الخاصة */
  const act = f => f.active !== false;
  filesN = saved.filter(f => act(f) && !f.mine && f.kind !== 'toyota'); filesT = saved.filter(f => act(f) && !f.mine && f.kind === 'toyota'); filesM = []; filesA = saved.filter(f => act(f) && !f.mine); let ch = false;
  [filesN, filesT, filesM].forEach(list => {
    const used = new Set();
    list.forEach(f => { if (f.ci !== undefined && !used.has(f.ci)) used.add(f.ci); else f.ci = -1; });
    list.forEach(f => { if (f.ci === -1) { let i = 0; while (used.has(i) && i < PAL.length) i++; if (i >= PAL.length) i = list.indexOf(f) % PAL.length; f.ci = i; used.add(i); ch = true; } });
  });
  /* ترتيب ثابت للعروض على كل الأجهزة: دمج الأصناف يتأثر بترتيب العروض، فاختلاف الترتيب بين جهازين كان يعطي أعدادًا مختلفة */
  const ord = (a, b) => (a.date || 0) - (b.date || 0) || String(a.id).localeCompare(String(b.id));
  filesN.sort(ord); filesT.sort(ord); filesM.sort(ord); filesA.sort(ord);
  files = ctxPage === 'mine' ? filesM : ctxPage === 'toyota' ? filesT : ctxPage === 'all' ? filesA : filesN;

  if (ch) { try { store.set(JSON.stringify(saved)); } catch (e) { } }
};
sync();
const uiN = { q: '', sort: 'name', single: true, open: new Set() }, uiT = { q: '', sort: 'name', single: true, open: new Set() }, uiM = { q: '', sort: 'name', single: true, open: new Set() }, uiA = { q: '', sort: 'name', single: true, open: new Set() };
let ui = uiN;
let cloudTouch = () => { };
const save = () => { store.set(JSON.stringify(saved)); cloudTouch(); };

/* ---------- العروض السابقة ---------- */
let armed = null, armT, page = ['history', 'mine', 'toyota', 'all', 'quote', 'vault', 'stock', 'customers', 'catalog', 'orders', 'rep-sales', 'rep-items', 'rep-custs', 'dash', 'returns', 'chats', 'pstats'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'nissan'; /* صفحتا أساس لا تُفتحان من الرابط عند التشغيل، لأن الصلاحيات لم تُحمَّل بعد؛ تُفتحان من القائمة */
let lastCmp = 'nissan';
/* مشروع بوابة العملاء منفصل عن بقية البرنامج: زر واحد يدخل إليه، وله قائمته الخاصة وزر للرجوع */
const PORTAL_PAGES = ['customers', 'catalog', 'orders', 'rep-sales', 'rep-items', 'rep-custs', 'dash', 'returns', 'chats', 'pstats', 'asas-stock', 'asas-recv', 'asas-rcpt', 'asas-fin', 'asas-stmt', 'asas-buy', 'inputs', 'purch'], isPortal = p => PORTAL_PAGES.includes(p), ASAS_PAGES = ['asas-stock', 'asas-buy', 'asas-recv', 'asas-rcpt', 'asas-stmt', 'asas-fin', 'inputs', 'purch'], isAsasP = p => ASAS_PAGES.includes(p); /* أقسام أساس مجموعة مستقلة لها زرها وصلاحياتها (a_*)، ولا تحتاج «بوابة الطلبات» */
/* البوابة تجريبية: تظهر لصاحب الحساب الرئيسي وحده ولا تظهر لحسابات الشركة */
/* الحسابات الرئيسية (مدير): ترى البوابة كاملة */
const superOk = () => !!(cloud.sess && typeof ME !== 'undefined' && ME.role === 'admin');
/* موظف فُعّلت له «بوابة الطلبات» من صلاحياته: يرى قسم الطلبات الواردة فقط */
const portalOk = () => coFeat('portal') && ((superOk() && !(ME.perms && ME.perms.orders === false)) || !!(cloud.sess && typeof ME !== 'undefined' && ME.role !== 'admin' && ME.perms && ME.perms.orders === true && PG_ORDER.some(pgOk)));
const portalTabsAll = () => `<button data-page="${lastCmp}" class="portal-back"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>العودة إلى الصفحة الرئيسية</button><div class="portal-h">بوابة الطلب الإلكتروني</div><button type="button" data-pvw="1"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>معاينة واجهة العميل</button><button data-page="customers" class="${page === 'customers' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>العملاء</button><button data-page="dash" class="${page === 'dash' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M3 3v18h18M7 14l4-4 3 3 5-6"/></svg>لوحة المتابعة</button><button data-page="orders" class="${page === 'orders' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M6 3h12l2 5v13H4V8zM4 8h16M9 12h6"/></svg>الطلبات الواردة${ordBadgeHtml()}</button><button data-page="chats" class="${page === 'chats' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>التواصل مع العميل${scBadgeHtml()}</button><button data-page="returns" class="${page === 'returns' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>المرتجعات${retBadgeHtml()}</button><button data-page="pstats" class="${page === 'pstats' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>إحصائيات الاستخدام</button><button data-page="catalog" class="${page === 'catalog' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>الكتالوج</button><div class="portal-h">الإحصاءات</div><button data-page="rep-sales" class="${page === 'rep-sales' ? 'on' : ''}"><svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/></svg>المبيعات</button><button data-page="rep-items" class="${page === 'rep-items' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>الأصناف</button><button data-page="rep-custs" class="${page === 'rep-custs' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9"/></svg>أداء العملاء</button>`;
const asasNav = () => `<button data-page="${lastCmp}" class="portal-back"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>العودة إلى الصفحة الرئيسية</button>${asasTabs()}`;
const portalTabs = () => {
  if (isAsasP(page)) return asasNav();
  if (superOk()) return portalTabsAll();
  const t = document.createElement('div'); t.innerHTML = portalTabsAll();
  t.querySelectorAll('[data-pvw]').forEach(b => b.remove()); t.querySelectorAll('button[data-page]:not(.portal-back)').forEach(b => { if (!pgOk(b.dataset.page)) b.remove(); });
  t.querySelectorAll('.portal-h').forEach((h, i) => { const n = h.nextElementSibling; if (i && (!n || n.classList.contains('portal-h'))) h.remove(); });
  return t.innerHTML;
};
const isCmp = p => p === 'nissan' || p === 'toyota' || p === 'all', KIND_AR = { nissan: 'نيسان', toyota: 'تويوتا', all: 'نيسان وتويوتا' };
function fmtWhen(ts) { if (!ts) return 'تاريخ غير معروف'; const d = new Date(ts), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`; }
let armedAll = null, armedAllT;
const delAllBtn = (kind, n) => n ? `<div style="margin:16px 0 14px"><button type="button" class="btn sm${armedAll === kind ? ' primary' : ''}" data-purgeall="${kind}">${armedAll === kind ? 'اضغط مرة أخرى للتأكيد: حذف نهائي' : 'حذف الكل (' + n + ')'}</button></div>` : '';
/* إضافة عرض محفوظ إلى المقارنة من داخل صفحة المقارنة */
function hpOpen() {
  let d = document.getElementById('hp-d');
  if (!d) { d = document.createElement('dialog'); d.id = 'hp-d'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.dataset.hpx) d.close(); }); }
  const list = saved.filter(f => !f.mine && f.active === false && (page === 'all' || (page === 'toyota' ? f.kind === 'toyota' : f.kind !== 'toyota'))).sort((a, b) => (b.date || 0) - (a.date || 0));
  d.innerHTML = `<div class="h"><b>إضافة من العروض السابقة</b><button type="button" class="btn sm" data-hpx="1">إغلاق</button></div><div class="b" style="max-height:60vh;overflow:auto;padding:12px 18px">${list.length ? list.map(f => `<div class="hprow"><div><div class="h-n">${esc(f.name)}</div><div class="h-m">${fmtWhen(f.date)} · ${itemsOf(f).length} صنف</div></div><button type="button" class="btn sm primary" data-hpadd="${f.id}">إضافة</button></div>`).join('') : '<p class="note">لا توجد عروض سابقة خارج المقارنة لهذا القسم.</p>'}</div>`;
  if (!d.open) d.showModal();
}
/* ===== المقارنات: كل مقارنة تضم عروض الموردين وتفاصيلها، وتُحفظ في «المقارنات السابقة» عند بدء مقارنة جديدة ===== */
const CMPS_KEY = 'usool-cmps-v1';
let cmps = []; try { cmps = JSON.parse(localStorage.getItem(CMPS_KEY) || '[]'); if (!Array.isArray(cmps)) cmps = []; } catch (e) { cmps = []; }
const cmpLive = () => cmps.filter(c => !c.del).sort((a, b) => (b.date || 0) - (a.date || 0));
const cmpPut = () => { const lim = Date.now() - 30 * 864e5; cmps = cmps.filter(c => !c.del || (c.upd || 0) > lim); try { localStorage.setItem(CMPS_KEY, JSON.stringify(cmps)); } catch (e) { } cloudTouch(); };
/* ترقيم المقارنات: رقم تسلسلي لا يتكرر، ويُعطى لما سبق حفظه بترتيب تاريخه */
const cmpNext = () => cmps.reduce((m, c) => Math.max(m, c.no || 0), 0) + 1;
(() => { let ch = false; cmps.filter(c => !c.no).sort((a, b) => (a.date || 0) - (b.date || 0)).forEach(c => { c.no = cmpNext(); ch = true; }); cmps.forEach(c => { const m = /^(مقارنة(?: خاصة)?)(?: — | )(نيسان وتويوتا|نيسان|تويوتا|الكل)(?: — | — )\d{2}\/\d{2}\/\d{4} · \d{2}:\d{2}$/.exec(c.name || ''); if (m) { c.name = m[1] + ' رقم ' + c.no + ' — ' + m[2]; ch = true; } }); if (ch) try { localStorage.setItem(CMPS_KEY, JSON.stringify(cmps)); } catch (e) { } })();
const cmpSame = (a, b) => a.length === b.length && a.every(x => b.includes(x));
/* المقارنة المحفوظة المفتوحة الآن (بالعروض نفسها تمامًا)، ليظهر رقمها أعلى الصفحة */
const cmpNow = () => { if (!files.length) return null; const has = l => { const ids = l.map(f => f.id); return cmpLive().find(c => !c.priv && cmpSame(c.ids || [], ids)); }; return has(files) || has(filesA) || null; };
const cmpMember = () => new Set(cmpLive().flatMap(c => c.ids || []));
/* يحفظ العروض الفعّالة الآن كمقارنة (دون تكرار إن وُجدت مقارنة بالعروض نفسها) */
function cmpSnap(list) {
  if (!list.length) return null; const ids = list.map(f => f.id), old = cmpLive().find(c => cmpSame(c.ids || [], ids)); if (old) { old.date = Date.now(); old.upd = Date.now(); cmpPut(); return old; }
  const k = list.every(f => f.kind === 'toyota') ? 'toyota' : list.every(f => f.kind !== 'toyota') ? 'nissan' : 'all';
  const n = cmpNext(), c = { id: uid(), no: n, by: cmpBy(), name: 'مقارنة رقم ' + n + ' — ' + KIND_AR[k], date: Date.now(), ids, kind: k, note: '', upd: Date.now() }; cmps.push(c); cmpPut(); return c;
}
/* من أنشأ المقارنة: اسم صاحب الحساب الحالي، ليعرف كل موظف مقارناته */
function cmpBy() { const s = typeof cloud !== 'undefined' && cloud.sess; return s ? String(s.name || String(s.email || '').split('@')[0]).slice(0, 60) : ''; }
function cmpDelete(c) {
  c.del = true; c.upd = Date.now(); const keep = new Set([...cmpMember(), ...saved.filter(f => f.active !== false).map(f => f.id), ...cmpLive().filter(x => x.priv).flatMap(x => x.fids || [])]);
  saved = saved.filter(f => !(c.ids || []).includes(f.id) || keep.has(f.id) || f.mine); cmpPut(); sync(); save();
}
function cmpRestore(c) {
  if (c.priv) { window.ccOpenWith(c); return; }
  const ids = (c.ids || []).filter(i => saved.some(f => f.id === i)); if (!ids.length) { toast('عروض هذه المقارنة لم تعد موجودة'); return; }
  const cur = saved.filter(f => !f.mine && f.active !== false); if (cur.length && !cmpSame(cur.map(f => f.id), ids)) cmpSnap(cur);
  cur.forEach(f => { f.active = false; }); saved.filter(f => ids.includes(f.id)).forEach(f => { f.active = true; });
  sync(); save(); page = c.kind === 'toyota' ? 'toyota' : c.kind === 'all' ? 'all' : 'nissan'; lastCmp = page; try { location.hash = page; } catch (e) { } render(); window.scrollTo(0, 0); toast('فُتحت المقارنة رقم ' + (c.no || ''));
}
let HF = 'all';
/* قسم المقارنة: عامة أو خاصة، أو ماركتها (ما يضم الماركتين معًا يظهر في «الكل» والعامة والخاصة) */
const hfOk = (c, f) => f === 'all' ? true : f === 'priv' ? !!c.priv : f === 'gen' ? !c.priv : (c.kind === 'toyota' ? 'toyota' : c.kind === 'all' ? 'all' : 'nissan') === f;
function viewHistory() {
  const all = cmpLive(), list = all.filter(c => hfOk(c, HF));
  const flt = all.length ? `<div class="cp-vw stk-bf" role="group" aria-label="تصفية المقارنات">${[['all', 'الكل'], ['gen', 'مقارنة عامة'], ['priv', 'مقارنة خاصة'], ['nissan', KIND_AR.nissan], ['toyota', KIND_AR.toyota]].map(x => `<button type="button" data-cmpa="flt" data-v="${x[0]}" class="${HF === x[0] ? 'on' : ''}">${x[1]} (${all.filter(c => hfOk(c, x[0])).length})</button>`).join('')}${sortBtn('history')}</div>` : '';
  /* هيكل واحد لكل البطاقات (عامة وخاصة): كل سطر بارتفاع ثابت، فتتساوى أحجامها مهما اختلف المحتوى */
  const card = c => {
    const fs = c.priv ? [] : (c.ids || []).map(i => saved.find(f => f.id === i)).filter(Boolean), n = c.priv ? (c.items || []).length : fs.reduce((t, f) => t + itemsOf(f).length, 0);
    const names = (c.priv ? (c.items || []).slice(0, 12).map(x => x.desc || x.no) : fs.map(f => f.name)).filter(Boolean).join('، '), k = c.kind === 'toyota' ? 'toyota' : c.kind === 'all' ? 'all' : 'nissan', id = `data-id="${c.id}"`;
    return `<div class="h-it cmp${c.priv ? ' priv' : ''}"><div class="h-ch"><span class="chip cno">${c.no || ''}</span>${c.priv ? '<span class="chip cpv">خاصة</span>' : ''}<span class="chip">${KIND_AR[k]}</span>${c.note ? `<span class="chip" title="${esc(c.note)}">ملاحظة</span>` : ''}</div>`
      + `<input class="nm" type="text" value="${esc(c.name)}" title="${esc(c.name)}" data-cname="${c.id}" maxlength="80" aria-label="اسم المقارنة"><div class="h-m">${fmtWhen(c.date).split(' · ')[0]}${c.priv ? '' : ` · ${fs.length} عرض`} · ${n} صنف</div><div class="h-m h-nm" title="${esc(names)}">${esc(names) || '—'}</div>`
      + `<div class="h-m h-nm" title="${esc(c.by || '')}">أنشأها: <b>${esc(c.by || '—')}</b></div>`
      + `<div class="h-a"><button class="btn sm" data-cmpa="open" ${id}>التفاصيل</button><button class="btn sm" data-cmpa="restore" ${id}>فتح</button><button class="btn sm link" data-cmpa="del" ${id}>حذف</button></div></div>`;
  };
  const nIt = c => c.priv ? (c.items || []).length : (c.ids || []).reduce((t, i) => { const f = saved.find(x => x.id === i); return t + (f ? itemsOf(f).length : 0); }, 0);
  const shown = sortApply('history', list, sOpts(c => c.date || 0, sNum('no', 'رقم المقارنة', c => c.no), sName('by', 'اسم الموظف', c => c.by), sNum('n', 'عدد الأصناف', nIt)), () => { const h = document.getElementById('hist'); if (h && page === 'history') h.innerHTML = viewHistory(); });
  return `<h2>المقارنات السابقة</h2>${flt}${list.length ? '<div class="hgrid">' + shown.map(card).join('') + '</div>' : all.length ? '<p class="note">لا توجد مقارنات من هذا النوع.</p>' : '<p class="note">لا توجد مقارنات محفوظة بعد.</p>'}`;
}
/* خلاصة مقارنة محفوظة: تُحسب من عروضها نفسها بالطريقة ذاتها التي تُحسب بها المقارنة الحالية */
function cmpSavedStats(c) {
  const fs = (c.ids || []).map(i => saved.find(f => f.id === i)).filter(Boolean); if (!fs.length) return null;
  const pf = files, pc = ctxPage; let all; files = fs; ctxPage = c.kind === 'toyota' ? 'toyota' : c.kind === 'all' ? 'all' : 'nissan';
  try { all = build(); } finally { files = pf; ctxPage = pc; }
  const cmp = all.filter(g => g.count >= 2), com = fs.length > 1 ? all.filter(g => fs.every(f => g.cells[f.id])) : [], wins = {}, tot = {};
  cmp.forEach(g => g.best.forEach(id => { wins[id] = (wins[id] || 0) + 1; })); fs.forEach(f => { tot[f.id] = com.reduce((a, g) => a + g.cells[f.id].price, 0); });
  const mt = com.length ? Math.min(...fs.map(f => tot[f.id])) : 0, top = fs.slice().sort((a, b) => (wins[b.id] || 0) - (wins[a.id] || 0))[0];
  return { fs, all: all.length, cmp: cmp.length, com: com.length, wins, tot, mt, top, avg: cmp.length ? cmp.reduce((a, g) => a + g.pct, 0) / cmp.length : 0 };
}
function cmpSummary(c, st) {
  if (!st) return ''; const one = st.fs.length < 2;
  const kv = (l, v) => `<div class="hprow"><div class="h-m" style="font-size:14px">${l}</div><b>${v}</b></div>`;
  return `<div style="margin:0 0 12px;border:1px solid var(--line);border-radius:12px;padding:6px 14px;background:var(--panel2)">${kv('عدد الأصناف في المقارنة', st.all)}${one ? '' : kv('أصناف عند أكثر من شركة', st.cmp)}${one || !st.cmp ? '' : kv('الأرخص في أكثر الأصناف', esc(st.top.name) + ' — ' + (st.wins[st.top.id] || 0) + ' صنف')}${one || !st.cmp ? '' : kv('متوسط الفرق بين الأرخص والأغلى', st.avg.toFixed(0) + '%')}</div>`;
}
function cmpDetail(c) {
  let d = document.getElementById('cmp-d'); if (!d) { d = document.createElement('dialog'); d.id = 'cmp-d'; d.style.width = 'min(560px,calc(100% - 24px))'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target.dataset.cnok) { d.close(); toast('حُفظت الملاحظة', 'ok'); } else if (e.target === d || e.target.dataset.cmpx) d.close(); }); d.addEventListener('close', () => { if (page === 'history' && !d.querySelector('[data-cnok]').disabled) render(); /* لتظهر علامة «ملاحظة» على البطاقة */ }); d.addEventListener('input', e => { const n = e.target.closest('[data-cnote]'); if (n) { n.style.height = 'auto'; n.style.height = n.scrollHeight + 'px'; } const k = n && cmps.find(x => x.id === n.dataset.cnote); if (k) { k.note = n.value.slice(0, 500); k.upd = Date.now(); cmpPut(); d.querySelector('[data-cnok]').disabled = false; } }); }
  const st = c.priv ? window.ccStats(c) : cmpSavedStats(c), fs = c.priv ? (st ? st.fs.map(f => ({ i: f.id, f })) : []) : (c.ids || []).map(i => ({ i, f: saved.find(f => f.id === i) })), pv = c.priv ? (c.items || []).map(x => `<div class="hprow"><div><div class="h-n">${esc(x.desc)}</div>${x.no ? `<div class="h-m" dir="ltr">${esc(x.no)}</div>` : ''}</div></div>`).join('') : '';
  d.innerHTML = `<div class="h"><b>${esc(c.name)}</b><button type="button" class="btn sm" data-cmpx="1">إغلاق</button></div><div class="b" style="max-height:62vh;overflow:auto;padding:12px 18px"><p class="mut" style="margin:0 0 10px">${fmtWhen(c.date)} · ${c.by ? 'أنشأها ' + esc(c.by) + ' · ' : ''}${c.priv ? 'مقارنة خاصة · ' : ''}${KIND_AR[c.kind === 'toyota' ? 'toyota' : c.kind === 'all' ? 'all' : 'nissan']}</p>${cmpSummary(c, st)}${st && st.now ? '<p class="mut" style="margin:0 0 6px">حسب العروض الفعّالة حاليًا</p>' : ''}${fs.map(x => { const sx = x.f ? st : null; return x.f ? `<div class="hprow"><div><div class="h-n">${esc(x.f.name)}</div><div class="h-m">${fmtWhen(x.f.date)} · ${itemsOf(x.f).length} صنف · ${KIND_AR[x.f.kind === 'toyota' ? 'toyota' : 'nissan']}</div>${sx && sx.fs.length > 1 ? `<div class="h-m">الأرخص في ${sx.wins[x.f.id] || 0} صنف${sx.com ? ' · مجموع الأصناف المشتركة (' + sx.com + '): ' + nf.format(sx.tot[x.f.id]) + (sx.tot[x.f.id] === sx.mt ? ' — الأرخص مجموعًا' : '') : ''}</div>` : ''}</div><button class="btn sm" data-open="${x.f.id}">فتح العرض</button></div>` : '<div class="hprow"><div class="mut">عرض لم يعد موجودًا</div></div>'; }).join('')}${pv ? '<h3 style="margin:14px 0 4px;font-size:15px">الأصناف</h3>' + pv : ''}<label class="cu-f" style="margin-top:12px"><span>ملاحظات المقارنة</span><textarea data-cnote="${c.id}" rows="1" maxlength="500" style="width:100%;min-height:42px;resize:none;overflow:hidden;box-sizing:border-box">${esc(c.note || '')}</textarea></label><button type="button" class="btn primary" data-cnok="1" style="margin-top:10px" disabled>تم</button></div>`;
  if (!d.open) d.showModal(); const ta = d.querySelector('[data-cnote]'); if (ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
}
document.addEventListener('input', e => { const n = e.target.closest && e.target.closest('[data-cname]'); if (!n) return; const c = cmps.find(x => x.id === n.dataset.cname); if (c) { c.name = n.value.slice(0, 80) || c.name; c.upd = Date.now(); cmpPut(); } });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-cmpa]'); if (!b) return; const a = b.dataset.cmpa, c = cmps.find(x => x.id === b.dataset.id);
  if (a === 'flt') { HF = b.dataset.v; if (page === 'history') { const h = document.getElementById('hist'); if (h) h.innerHTML = viewHistory(); } return; }
  if (a === 'open' && c) cmpDetail(c); else if (a === 'restore' && c) cmpRestore(c);
    else if (a === 'del' && c) { if (!await uiConfirm('حذف المقارنة', 'ستُحذف المقارنة «' + c.name + '»' + (c.priv ? '.' : ' مع عروضها المحفوظة، إلا ما كان منها في مقارنة أخرى أو في المقارنة الحالية.') + ' هل تريد المتابعة؟', 'حذف المقارنة')) return; cmpDelete(c); render(); toast('حُذفت المقارنة'); }
});
let mineF = 'all'; const mkCache = new Map();
/* شركة العرض: من اختيار صفحة «عرض سعر» إن وُجد، وإلا تُقدَّر من كلمات الأصناف (لا تُحفظ في العرض) */
function mineK(f) {
  if (QKIND[f.qk]) return f.qk;
  const key = f.id + ':' + (f.rows ? f.rows.length : 0); if (mkCache.has(key)) return mkCache.get(key);
  let t = 0, n = 0; (f.rows || []).slice(0, 4000).forEach(r => { const x = normAr((r || []).join(' ')); if (TOY_W.test(x)) t++; if (NIS_W.test(x)) n++; });
  const k = t && n && Math.min(t, n) / Math.max(t, n) > 0.2 ? 'mixed' : t > n ? 'toyota' : 'nissan'; mkCache.set(key, k); return k;
}
const MSEL = new Set(), mineBoxes = () => [...document.querySelectorAll('input[data-msel]')].filter(c => !c.closest('.h-it').hidden), /* المحدد يبقى محسوبًا ولو أخفاه البحث أو القسم، ليُجمع العرض تلو العرض. الظاهر أولًا بترتيب الشاشة ثم المخفي بالأحدث */
  mineSel = () => { const dom = [...document.querySelectorAll('input[data-msel]')].map(c => c.dataset.msel), at = f => { const k = dom.indexOf(f.id); return k < 0 ? dom.length : k; }; return saved.filter(f => f.mine && MSEL.has(f.id)).sort((a, b) => at(a) - at(b) || (b.date || 0) - (a.date || 0)).map(f => f.id); };
/* البحث برقم العرض في «عروضي»: يقبل 99 أو Q-0099 أو الأرقام العربية، ويخفي البطاقات غير المطابقة دون إعادة رسم فلا يفقد الحقل مؤشره */
let MQ = '';
const mineHit = f => { const d = normAr(MQ).replace(/\D/g, ''); if (!d) return !MQ.trim(); const n = qMineNo(f); return !!n && String(n).startsWith(String(+d)); };
document.addEventListener('input', e => {
  if (e.target.id !== 'mine-q') return; MQ = e.target.value; let shown = 0;
  /* البحث بالرقم يشمل كل العروض لا القسم المختار وحده */
  if (mineF !== 'all' && MQ.trim()) { mineF = 'all'; render(); const el = document.getElementById('mine-q'); if (el) { el.focus(); el.setSelectionRange(MQ.length, MQ.length); } return; }
  document.querySelectorAll('.h-it[data-mid]').forEach(c => { const f = saved.find(x => x.id === c.dataset.mid); c.hidden = !f || !mineHit(f); if (!c.hidden) shown++; });
  document.getElementById('mine-none').hidden = !!shown; const bar = document.querySelector('.mzbar'); if (bar) bar.hidden = !shown && !mineSel().length; mineSelSync();
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.id !== 'mine-q') return; e.preventDefault(); const L = document.querySelectorAll('.h-it[data-mid]:not([hidden])'); const d = +normAr(MQ).replace(/\D/g, ''), ex = d ? [...L].filter(c => { const f = saved.find(x => x.id === c.dataset.mid); return f && qMineNo(f) === d; }) : [], go = ex.length === 1 ? ex[0] : L.length === 1 ? L[0] : null; if (MQ.trim() && go) go.querySelector('button[data-open]').click(); else e.target.blur(); });
function mineSelSync() {
  const n = mineSel().length, all = document.getElementById('msel-all'), shown = mineBoxes(); if (all) all.checked = !!shown.length && shown.every(c => c.checked);
  document.querySelectorAll('[data-mmerge]').forEach(b => { b.disabled = n < 2; b.querySelector('span').textContent = n > 1 ? ' (' + n + ')' : ''; });
  document.querySelectorAll('[data-mclear]').forEach(b => { b.hidden = !n; });
  document.querySelectorAll('[data-mzip]').forEach(b => { b.disabled = !n; b.querySelector('span').textContent = n ? ' (' + n + ')' : ''; });
}
function viewMine() {
  saved.forEach(f => { if (f.mine && f.na) f.name = String(f.name || '').replace(/^عرض سعر( شهر \S+)? - وصل حديثًا/, 'عرض وصل حديثًا'); }); /* المحفوظة قبل اختصار الاسم */
  const all = saved.filter(f => f.mine).sort((a, b) => (b.date || 0) - (a.date || 0)), cnt = { nissan: 0, toyota: 0, mixed: 0 }; all.forEach(f => { cnt[mineK(f)]++; });
  const list = sortApply('mine', all.filter(f => mineF === 'all' || (mineF === 'na' ? !!f.na : mineK(f) === mineF)), sOpts(f => f.date || 0, sNum('no', 'رقم العرض', qMineNo), sNum('n', 'عدد الأصناف', f => itemsOf(f).length)), () => render());
  const fil = all.length ? `<div class="vfold" id="mine-fil">` + [['all', 'الكل', all.length], ['nissan', 'نيسان', cnt.nissan], ['toyota', 'تويوتا', cnt.toyota], ['mixed', 'نيسان وتويوتا معًا', cnt.mixed], ['na', 'وصل حديثًا', all.filter(f => f.na).length]].map(([k, l, n]) => `<button type="button" class="vf${mineF === k ? ' on' : ''}" data-mf="${k}">${l}<span class="n">${n}</span></button>`).join('') + sortBtn('mine') + '</div>' : '';
  return `<h2>عروضي</h2><p class="sub">عروض الأسعار العامة التي أنشأتها.</p>
  ${delAllBtn('mine', all.length)}${fil}
  ${list.length ? `<input type="search" id="mine-q" class="mineq" inputmode="numeric" autocomplete="off" placeholder="ابحث برقم العرض" aria-label="ابحث برقم العرض" value="${esc(MQ)}"><p class="mut" id="mine-none"${list.some(mineHit) ? ' hidden' : ''}>لا يوجد عرض بهذا الرقم.</p>` : ''}
  ${list.length || all.some(f => MSEL.has(f.id)) ? `<div class="mzbar"${list.some(mineHit) || all.some(f => MSEL.has(f.id)) ? '' : ' hidden'}><label><input type="checkbox" id="msel-all"${list.filter(mineHit).every(f => MSEL.has(f.id)) && list.some(mineHit) ? ' checked' : ''}> تحديد الكل</label>${['pdf', 'xlsx'].map(t => { const n = all.filter(f => MSEL.has(f.id)).length; return `<button type="button" class="btn sm" data-mzip="${t}"${n ? '' : ' disabled'}>تنزيل ${t === 'pdf' ? 'PDF' : 'Excel'}<span>${n ? ' (' + n + ')' : ''}</span></button>`; }).join('')}<button type="button" class="btn sm link" data-mclear="1"${all.some(f => MSEL.has(f.id)) ? '' : ' hidden'}>إلغاء التحديد</button><button type="button" class="btn sm" data-mmerge="1"${all.filter(f => MSEL.has(f.id)).length > 1 ? '' : ' disabled'}>دمج في عرض واحد<span>${all.filter(f => MSEL.has(f.id)).length > 1 ? ' (' + all.filter(f => MSEL.has(f.id)).length + ')' : ''}</span></button></div>` : ''}
  ${list.length ? '<div class="hgrid">' + list.map(f => `<div class="h-it" data-mid="${f.id}"${mineHit(f) ? '' : ' hidden'}><label class="mzck"><input type="checkbox" data-msel="${f.id}"${MSEL.has(f.id) ? ' checked' : ''}> تحديد</label><input class="nm" type="text" value="${esc(f.name)}" data-name="${f.id}" aria-label="اسم العرض"><div class="h-m">${fmtWhen(f.date)} · ${itemsOf(f).length} صنف</div><span class="chip">${QKIND[mineK(f)]}</span> ${f.cu && f.cu.name ? `<span class="chip">${esc(f.cu.name)}</span> ` : ''}${f.na ? '<span class="chip">وصل حديثًا</span> ' : ''}<div class="h-a"><button class="btn sm" data-open="${f.id}">فتح العرض</button><button class="btn sm" data-mdl="${f.id}">تنزيل</button><button class="btn sm link" data-purge="${f.id}">${armed === f.id ? 'تأكيد' : 'حذف'}</button></div></div>`).join('') + '</div>' : `<p class="note">${all.length ? 'لا توجد عروض في قسم «' + QKIND[mineF] + '» بعد.' : 'لا توجد عروض بعد. أضف أول عرض لشركتك.'}</p>`}`;
}
/* التحميل: شعار OS باهت ونابض بدل الهياكل الرمادية */
const OSM = '<svg viewBox="18 38 124 84" aria-hidden="true"><circle class="lo" cx="60" cy="80" r="24" fill="none" stroke="currentColor" stroke-width="11" pathLength="1"/><path class="ls" d="M123 64 C123 48 92 48 92 64 C92 80 124 77 124 95 C124 112 91 112 89 94" fill="none" stroke="#d63a33" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>';
const SKL = () => '<div class="ldr" role="status" aria-busy="true" aria-label="جارٍ التحميل">' + OSM + '</div>';
const EMP_IC = { box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>', list: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>', find: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5M8.5 11h5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>' };
const EMP = (ic, t) => `<div class="emp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMP_IC[ic] || EMP_IC.box}</svg><p>${t}</p></div>`;
const TOAST_IC = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', er: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>' };
let toastT; const toast = (m, k, act) => { const t = $('#toast'); const kind = k || (/^(تعذر|تعذّر|فشل|خطأ|لا يمكن|لم )/.test(String(m)) ? 'er' : /^(تم|حُفظ|حفظ|أُرسل|نجح|جرى)/.test(String(m)) ? 'ok' : ''); t.innerHTML = `<span class="${kind}">${kind ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${TOAST_IC[kind]}</svg>` : ''}${esc(m)}${act ? `<button type="button" class="tact">${esc(act.label)}</button>` : ''}</span>`; if (act) { const b = t.querySelector('.tact'); if (b) b.onclick = () => { clearTimeout(toastT); t.innerHTML = ''; try { t.hidePopover && t.hidePopover(); } catch (x) { } act.fn(); }; } try { if (t.hidePopover) { try { t.hidePopover(); } catch (x) { } t.showPopover(); } } catch (x) { } clearTimeout(toastT); toastT = setTimeout(() => { t.innerHTML = ''; try { t.hidePopover && t.hidePopover(); } catch (x) { } }, act ? 7000 : Math.min(9000, 2600 + String(m).length * 45)); };

/* ---------- جمع الأصناف المتطابقة من كل الملفات ---------- */
/* بلد الصنع: ياباني/ماليزي/صيني... يُقرأ من الوصف أو عمود الماركة. القطعة اليابانية غير الماليزية فلا تُدمجان */
const ORIGINS = [['ياباني', /(يابان|japan|\bjpn\b)/], ['ماليزي', /(ماليز|malay)/], ['صيني', /(صين|china|chinese)/], ['كوري', /(كوري|korea)/], ['تايواني', /(تايوان|taiwan)/], ['هندي', /(هندي|هند\b|india)/], ['تايلندي', /(تايلند|thai)/], ['تركي', /(تركي|turk)/], ['اصلي', /(اصلي|اورجنال|original|genuine|oem|وكاله)/]];
/* «ساكا ياباني» غير «ياباني»: صنف ساكا (علامتنا) له سعر وجودة مختلفان فلا يُدمج مع الياباني العادي. ويُقرأ من الوصف أو الماركة أو لاحقة الرقم (SACAA / JAPAN / TW ...) */
const NOSUF = { JAPAN: 'ياباني', JAPN: 'ياباني', JP: 'ياباني', TW: 'تايواني', TIW: 'تايواني', MALEZE: 'ماليزي', CH: 'صيني', THAILAND: 'تايلندي', THELEND: 'تايلندي', THLEND: 'تايلندي', ATHLEND: 'تايلندي' };
const SFX_RE = /(SACAA|SACA|JAPAN|JAPN|JP|TW|TIW|CASP|MALEZE|CH|NEW|JORDAN|OEM|THAILAND|ATHLEND|THELEND|THLEND|TYC|KYB|YMC|FUJI)$/;
/* مفتاح ترتيب رقم القطعة: نتجاوز الحرف الأول إن كان حرفًا، ثم نأخذ ٨ خانات فقط (بلا شرطات)، فتتجاور القطع التي تختلف في آخر رمز */
/* طول مفتاح رقم القطعة: ٧ خانات في نيسان (إلا بدايات الاستثناءات في NIS_SPLIT فتُقرأ حتى ٩)، و١٠ كاملة في تويوتا */
/* تويوتا: الرقم كاملًا (10 خانات: 5-5)، فالرقمان المختلفان في آخر خانة قطعتان مختلفتان */
const keyLen = () => ctxPage === 'toyota' ? 10 : 7;
/* حالات تعلّمناها: بعض بدايات أرقام نيسان (٧ خانات) تضم قطعًا مختلفة تتميّز بالخانتين ٨ و٩ (مثل 11925-EA00A بكرة نافارا و11925-EA20A بكرة باتفندر)، فيُقرأ رقمها حتى الخانة ٩. أضف بداية جديدة هنا كلما اكتُشفت حالة */
const NIS_SPLIT = new Set(['11925EA']);
const kLenFor = k => ctxPage === 'toyota' ? 10 : (NIS_SPLIT.has(String(k).slice(0, 7)) ? 9 : 7);
const kOf = r => r.slice(0, kLenFor(r));
const partKey = no => { const KL = keyLen(), r = oemRaw(no); if (r) return kOf(r); let t = String(no || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (/^J/.test(t) && t.length >= KL + 1) t = t.slice(1); return t.slice(0, kLenFor(t)); };
const originOf = it => {
  const t = normAr((it.brand || '') + ' ' + (it.desc || '')), n = String(it.no || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), sm = n.match(SFX_RE), sx = sm ? sm[1] : ''; let o = '';
  for (const [k, re] of ORIGINS) if (re.test(t)) { o = k; break; }
  if (!o && NOSUF[sx]) o = NOSUF[sx];
  const sk = /(ساكا|sacaa|saka)/.test(t) || /^SAC/.test(sx), extra = sx && !/^SAC/.test(sx) ? (!NOSUF[sx] ? ' #' + sx : (sk && NOSUF[sx] === 'ياباني' ? ' #JAPAN' : '')) : '';
  return (sk ? 'ساكا ' : '') + o + extra;
};
/* الرقم أولاً: رقمان مختلفان يعنيان قطعتين مختلفتين مهما تشابه الاسم. رقم الصنف يطابق الآخر إن كان أحدهما بداية الآخر (لاحقة الشركة) */
const numSame = (a, b) => { const x = oemRaw(a), y = oemRaw(b); if (x && y) { const L = ctxPage === 'toyota' ? 10 : (NIS_SPLIT.has(x.slice(0, 7)) ? 9 : 8); return x.slice(0, L) === y.slice(0, L); } const u = normNo(a), v = normNo(b), m = Math.min(u.length, v.length); return m >= 6 && (u.startsWith(v) || v.startsWith(u)); };
const hasNum = v => { const n = normNo(v); return n.length >= 5 && /\d/.test(n); };
/* حساب الدمج ثقيل: يُحفظ ناتجه ما دامت الملفات كما هي، فلا يُعاد مع كل بحث أو فتح قسم */
const rowsId = new WeakMap(); let rowsSeq = 0, buildC = { key: '', val: null };
function build() {
  const key = ctxPage + '|' + files.map(f => { let r = rowsId.get(f.rows); if (!r) { r = ++rowsSeq; rowsId.set(f.rows, r); } return [f.id, r, f.rows.length, f.edited || 0, f.hdr, JSON.stringify(f.map), f.kind || ''].join(':'); }).join('|');
  if (buildC.key === key && buildC.val) return buildC.val;
  let val;
  if (ctxPage === 'all') { /* «الكل»: تُحسب المقارنة مرة بقاعدة نيسان ومرة بقاعدة تويوتا، ويُبقى كل صنف في القاعدة التي تناسب نوعه */
    const pc = ctxPage, fk = new Map(files.map(f => [f.id, f.kind === 'toyota' ? 'toyota' : 'nissan'])); val = [];
    try { for (const k of ['nissan', 'toyota']) { ctxPage = k; build0().forEach(g => { let t = 0, n = 0; const x = normAr(g.desc + ' ' + [...(g.nos || [])].join(' ')); if (TOY_W.test(x)) t++; if (NIS_W.test(x)) n++; if (t === n) Object.keys(g.cells).forEach(id => { if (fk.get(id) === 'toyota') t++; else n++; }); if ((t > n ? 'toyota' : 'nissan') === k) val.push(g); }); } } finally { ctxPage = pc; }
  } else val = build0();
  buildC = { key, val }; return val;
}
function build0() {
  const groups = [], byNo = new Map(), inv = new Map();
  const reg = g => g.t.forEach(w => { if (!inv.has(w)) inv.set(w, []); inv.get(w).push(g); });
  files.forEach(f => itemsOf(f).forEach(it => {
    const ok = oemRaw(it.no), og = originOf(it);
    /* مفتاح الدمج: ٨ خانات بعد حرف الشركة (J) في رقم القطعة، فتُطابَق أرقام قاعدتنا مع أرقام الموردين وإن اختلفت في آخر رمز */
    /* مفاتيح الدمج: ٨ خانات من رقم الوكالة، ومفتاح ثانٍ بعد حذف حرف J الأول (ترقيم قاعدتنا) لأن بعض الأرقام نفسها تبدأ بحرف مثل E4303-4CE1C فيصير رقمنا JE4303-4CE1C */
    const tn = String(it.no || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), ks = [];
    const KL = keyLen();
    if (ok) ks.push(kOf(ok));
    if (/^J/.test(tn) && tn.length >= KL + 1) { const k2 = tn.slice(1, 1 + kLenFor(tn.slice(1))); if (/\d/.test(k2) && !ks.includes(k2)) ks.push(k2); }
    /* رقم ضعيف (قصير أو أرقام فقط، مثل سعر قُرئ خطأً) لا يصلح لدمج صنفين */
    if (!ks.length) { const w = codeKey(it.no); if (w.length >= 5 && /\d/.test(w) && /[A-Z]/.test(w)) ks.push(w); }
    const n = ks[0] || '';
    let g = null;
    /* الرقم هو المرجع: نفس رقم الوكالة = نفس الصنف مهما اختلف الاسم، بشرط ألا يتعارض نوعان مكتوبان صراحةً (ساكا / ياباني / ماليزي...). وغياب النوع في أحد العرضين لا يمنع الدمج.
       والاسم لا يُستعمل للدمج إلا للأصناف التي ليس لها رقم صالح */
    const L0 = [...new Set(ks.flatMap(k => byNo.get(k) || []))];
    if (L0.length) {
      /* الرقم هو المرجع: صنف ساكا يُدمج مع نظيره بنفس الرقم حتى لو اختلف النوع المكتوب (ياباني / ماليزي...) */
      const L = L0, sk = v => /^ساكا/.test(v || '');
      /* رقمان مختلفان، أو الرقم نفسه بسعرين مختلفين، في العرض نفسه: لا يُدمجان ولا يُحذف أحدهما. نختار صنفًا ليس لهذا العرض فيه رقم آخر، ويُفضَّل الأقرب رقمًا */
      const cp = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }, nn = normNo(it.no);
      let bs0 = -1;
      for (const x of L) {
        const exact = ok ? x.keys.has(ok) : [...(x.nos || [])].some(m => normNo(m) === nn);
        if (x.cells[f.id] && !(exact && x.cells[f.id].price === it.price)) continue; /* نفس الرقم بسعر مختلف في العرض نفسه يبقى صفًا مستقلًا، ولا يُدمج إلا المكرر بنفس السعر */
        const sc = exact ? 100 : (ok ? Math.max(0, ...[...x.keys].map(k => cp(k, ok))) : 0);
        if (sc > bs0) { bs0 = sc; g = x; }
      }
      if (g && !g.og && og) g.og = og; /* الرقم وحده يحدد القطعة: لا يمنع الدمجَ اختلافُ النوع المكتوب في الوصف (ياباني / ماليزي / ساكا) */
    }
    if (!g && !n) {
      const t = toks(it.desc);
      if (t.size >= 2) {
        const cnt = new Map(); t.forEach(w => (inv.get(w) || []).forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1)));
        const ds = sideOf(it.desc), hd = headOf(it.desc), nm = [...t].filter(w => /\d/.test(w)).sort().join(','); let bs = 0;
        cnt.forEach((inter, x) => {
          if (inter < 2 || x.cells[f.id] || x.og !== og || (hasNum(it.no) && x.nums.length && !x.nums.some(m => numSame(m, it.no))) || x.head !== hd || (ds && x.side && ds !== x.side)) return;
          /* أصناف برقمي وكالة مختلفين، أو بسنوات/موديلات مختلفة، هي قطع مختلفة فلا تُدمج بالتشابه */
          if (ok && x.keys && x.keys.size && !x.keys.has(ok)) return;
          if (nm && x.nm && nm !== x.nm) return;
          const s = Math.max(inter / (t.size + x.t.size - inter), inter / Math.min(t.size, x.t.size) * 0.8);
          if (s > bs) { bs = s; g = x; }
        });
        if (bs < 0.7) g = null;
      }
    }
    if (!g) { g = { desc: it.desc, no: it.no, t: toks(it.desc), side: sideOf(it.desc), head: headOf(it.desc), cells: {}, og, nums: [], keys: new Set(), nm: [...toks(it.desc)].filter(w => /\d/.test(w)).sort().join(',') }; groups.push(g); reg(g); }
    ks.forEach(k => { if (!byNo.has(k)) byNo.set(k, []); if (!byNo.get(k).includes(g)) byNo.get(k).push(g); });
    if (it.no && (!g.no || f.mine)) g.no = it.no;
    if (ok) g.keys.add(ok);
    if (hasNum(it.no) && !g.nums.some(m => numSame(m, it.no))) g.nums.push(it.no);
    if (it.no) { (g.nos = g.nos || new Set()).add(it.no); if (!g.oem) g.oem = oemNo(it.no); }
    (g.dl = g.dl || []).push(it.desc);
    const c = g.cells[f.id]; if (!c || it.price < c.price) g.cells[f.id] = { price: it.price, brand: it.brand, i: it.i, no: it.no, og: og.replace(/\s*#.*$/, '') };
  }));
  return groups.map(g => {
    const list = Object.entries(g.cells), prices = list.map(([, c]) => c.price);
    if (g.oem) g.no = g.oem;
    /* القسم يُحدَّد بأغلبية أسماء الصنف في كل العروض، لا باسم أول عرض فقط، فلا يختلف باختلاف ترتيب العروض */
    { const vote = {}; (g.dl || [g.desc]).forEach(d => { const k = catOf(d); if (k !== 'أخرى') vote[k] = (vote[k] || 0) + 1; }); const ks2 = Object.keys(vote).sort((a, b) => vote[b] - vote[a] || (!!CAT_NAME[b] - !!CAT_NAME[a]) || a.localeCompare(b)); g.cat = ks2[0] || catOf(g.desc); }
    { const ogt = g.og.replace(/\s*#.*$/, ''); if (ogt && !normAr(g.desc).includes(normAr(ogt).slice(0, 4))) g.desc += ' ' + ogt; }
    g.count = list.length; g.min = Math.min(...prices); g.max = Math.max(...prices);
    g.diff = g.max - g.min; g.pct = g.min ? g.diff / g.min * 100 : 0;
    g.best = list.filter(([, c]) => c.price === g.min).map(([id]) => id);
    return g;
  });
}

/* ---------- العرض ---------- */
const fileHead = f => `${f.name}`;
function viewFiles() {
  /* كل عروض هذا القسم تظهر هنا: الفعّالة في المقارنة، وغيرها بلون باهت وعلامة «خارج المقارنة» ليعود إليها بضغطة */
  /* الملفات التي خرجت من المقارنة (بعد الحفظ أو الإزالة) لا تُعرض هنا؛ تُستعاد من «إضافة من العروض السابقة» */
  const rmAll = '';
  return rmAll + `<div class="files">${files.map((f, i) => {
    const on = f.active !== false, n = itemsOf(f).length, bad = f.map.price < 0 || (f.map.desc < 0 && f.map.no < 0);
    const cols = Math.max(0, ...f.rows.slice(0, 30).map(r => r.length)), hr = f.hdr >= 0 ? f.rows[f.hdr] || [] : [];
    const opt = sel => `<option value="-1">— لا يوجد —</option>` + Array.from({ length: cols }, (_, c) => `<option value="${c}" ${sel === c ? 'selected' : ''}>${c + 1}${String(hr[c] ?? '').trim() ? ' · ' + esc(String(hr[c]).slice(0, 22)) : ''}</option>`).join('');
    return `<div class="file${on ? '' : ' off'}" style="--c:${on ? colorOf(f) : '#6b7075'}"><div class="fh"><span class="no">${on ? i + 1 : '–'}</span><input class="nm" type="text" value="${esc(f.name)}" data-name="${f.id}" aria-label="اسم الشركة"><button class="btn sm op" data-open="${f.id}">فتح العرض</button>${on ? `<button class="btn sm rm" data-del="${f.id}" title="إزالة من المقارنة" aria-label="إزالة من المقارنة">إزالة من المقارنة</button>` : `<button class="btn sm rm" data-toggle="${f.id}">إضافة للمقارنة</button>`}<button class="btn sm link" data-purge="${f.id}" title="حذف العرض نهائيًا">${armed === f.id ? 'تأكيد' : 'حذف'}</button></div>
    <div class="fm"><span class="cnt"><b>${n}</b> صنف</span> ${on ? '<span class="chip lo">في المقارنة</span>' : '<span class="chip">خارج المقارنة</span>'}${bad ? '<span class="warn">لم أتعرف على الأعمدة، اخترها من «تصحيح الأعمدة»</span>' : ''}</div>
    ${bad ? `<details open><summary>تصحيح الأعمدة</summary><div class="cols">${[['price', 'السعر'], ['desc', 'اسم الصنف'], ['no', 'رقم الصنف'], ['brand', 'الماركة']].map(([k, t]) => `<div><label>${t}</label><select data-col="${f.id}:${k}">${opt(f.map[k])}</select></div>`).join('')}
    <div><label>صف العناوين</label><select data-hdr="${f.id}"><option value="-1" ${f.hdr < 0 ? 'selected' : ''}>بلا عناوين</option>${Array.from({ length: Math.min(10, f.rows.length) }, (_, r) => `<option value="${r}" ${f.hdr === r ? 'selected' : ''}>الصف ${r + 1}</option>`).join('')}</select></div></div></details>` : ''}</div>`;
  }).join('')}</div>`;
}
function resultsData() {
  const q = normAr(ui.q), all = build(), multi = files.length > 1 && !ui.single;
  const rf = null;
  let rows = all.filter(g => (!multi || (g.count >= 2 && (!rf || g.cells[rf.id]))) && (!q || qHas(g.desc + ' ' + g.no + ' ' + [...(g.nos || [])].join(' '), q)));
  rows.sort({ diff: (a, b) => (b.count > 1) - (a.count > 1) || b.pct - a.pct || b.diff - a.diff, name: (a, b) => { const x = partKey(a.no), y = partKey(b.no); if (!x !== !y) return x ? -1 : 1; const dx = /^\d/.test(x), dy = /^\d/.test(y); if (dx !== dy) return dx ? -1 : 1; return x.localeCompare(y, 'en') || a.desc.localeCompare(b.desc, 'ar'); }, amount: (a, b) => b.diff - a.diff }[ui.sort]);
  return { all, rows, multi };
}
function groupCats(rows) {
  const cnt = {}; rows.forEach(g => { const k = g.cat || catOf(g.desc); cnt[k] = (cnt[k] || 0) + 1; });
  const cats = new Map(); rows.forEach(g => { let k = g.cat || catOf(g.desc); if (cnt[k] < 3 && !CAT_NAME[k]) k = 'أخرى'; if (!cats.has(k)) cats.set(k, []); cats.get(k).push(g); });
  return [...cats.entries()].sort((a, b) => (a[0] === 'أخرى') - (b[0] === 'أخرى') || dlName(a[0]).localeCompare(dlName(b[0]), 'ar'));
}
/* المساعد (إحصائي، بلا نموذج ذكاء): يلتقط الأسعار المشكوك فيها ويحسب فرص التوفير، ويشرح سبب كل ملاحظة */
function adviceData(cmp) {
  const med = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const sus = [];
  let save = 0, n = 0;
  cmp.forEach(g => {
    const list = Object.entries(g.cells).filter(([, c]) => c.price > 0); if (list.length < 2) return;
    const pr = list.map(([, c]) => c.price), md = med(pr);
    let flagged = false;
    list.forEach(([id, c]) => {
      const r = c.price / md, hi = list.length >= 3 ? 3 : 4, lo = list.length >= 3 ? 1 / 3 : 1 / 4;
      if (r >= hi || r <= lo) { sus.push({ g, id, c, md, r }); flagged = true; }
    });
    if (!flagged) { const avg = pr.reduce((a, b) => a + b, 0) / pr.length; save += avg - Math.min(...pr); n++; }
  });
  sus.sort((a, b) => Math.abs(Math.log(b.r)) - Math.abs(Math.log(a.r)));
  return { sus, save, n };
}
/* قسم ملاحظات يُفتح ويُطوى بسهم، والعدد ظاهر وهو مطوي. ADV_OPEN يبقيه على حاله عند إعادة رسم الصفحة */
const ADV_OPEN = new Set();
function advBox(key, title, src, label, note, n, list) {
  return `<details class="adv" data-adv="${key}"${ADV_OPEN.has(key) ? ' open' : ''}><summary class="advh"><b>${title}</b><span class="advn${n ? ' w' : ''}" aria-label="${label}: ${n}">${n}</span><svg class="adva" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
    <p class="advs">${src}</p><div class="advg"><div class="advc ${n ? 'w' : ''}"><div class="l">${label}</div><div class="v">${n}</div><div class="s">${note}</div></div></div>
    ${list ? `<ul class="advl">${list}</ul>${n > 5 ? `<div class="s">وهناك ${n - 5} أخرى.</div>` : ''}` : ''}</details>`;
}
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.adv; if (k) ADV_OPEN[e.target.open ? 'add' : 'delete'](k); }, true);
function adviceHtml(cmp, d) {
  if (!cmp.length) return '';
  const { sus } = d || adviceData(cmp);
  const top = sus.slice(0, 5).map(x => { const f = files.find(y => y.id === x.id); return `<li><button type="button" class="advb" data-vsn="${esc(String(x.c.no || x.g.desc).slice(0, 40))}"><b>${esc(x.g.desc.slice(0, 60))}</b><span>${esc(f ? f.name : '')}: ${nf.format(x.c.price)} ر.س، وبقية الأسعار حول ${nf.format(Math.round(x.md))} (${x.r >= 1 ? 'أعلى' : 'أدنى'} بنحو ${x.r >= 1 ? x.r.toFixed(1) : (1 / x.r).toFixed(1)} أضعاف)</span></button></li>`; }).join('');
  return advBox('sus', 'ملاحظات المساعد', 'حسابات إحصائية على أسعار الملفات', 'أسعار مشكوك فيها', sus.length ? 'سعر بعيد جدًا عن بقية الموردين، قد يكون خطأ قراءة. الأصناف المشكوك فيها لا تدخل في حساب التوفير.' : 'لا توجد أسعار شاذة بين الأصناف المشتركة.', sus.length, top);
}
/* لحظة الصفحة: فرصة التوفير بخط كبير، وتوزيع الأرخص بين الموردين بشريط بلون كل شركة */
function momentHtml(adv, wins) {
  const rows = files.map(f => ({ f, n: wins[f.id] || 0 })).sort((a, b) => b.n - a.n), tot = rows.reduce((a, r) => a + r.n, 0);
  return `<div class="moment"><div><div class="l">فرصة التوفير عند الشراء من الأرخص</div><div class="big">${nf.format(Math.round(adv.save))}<small>ر.س</small></div><div class="s">لو اشتريت وحدة من كل صنف من الأرخص بدل متوسط الموردين (${adv.n} صنف)</div></div>
    <div><div class="l">أين الأرخص (عدد الأصناف)</div><div class="share">${rows.filter(r => r.n).map(r => `<i style="width:${(r.n / tot * 100).toFixed(2)}%;background:${colorOf(r.f)}"></i>`).join('')}</div>${rows.map(r => `<div class="sl"><span class="bn" style="--c:${colorOf(r.f)}"><span class="dot"></span>${esc(r.f.name)}</span><b>${r.n} صنف</b></div>`).join('')}</div></div>`;
}
function cmpStats(all) {
  const cmp = all.filter(g => g.count >= 2);
  const wins = {}; cmp.forEach(g => g.best.forEach(id => { wins[id] = (wins[id] || 0) + 1; }));
  const top = Object.entries(wins).sort((a, b) => b[1] - a[1])[0], tf = top && files.find(f => f.id === top[0]);
  const avg = cmp.length ? cmp.reduce((a, g) => a + g.pct, 0) / cmp.length : 0;
  return { cmp, wins, top, tf, avg };
}
function viewResults() {
  if (!files.length) return '';
  const { all, rows, multi } = resultsData();
  const { cmp, wins, top, tf, avg } = cmpStats(all);
  const adv = adviceData(cmp);
  const tiles = files.length > 1 ? momentHtml(adv, wins) + `<div class="tiles strip">
    <div class="tile"><div class="l">أصناف موجودة عند أكثر من شركة</div><div class="v">${cmp.length}</div><div class="s">من ${all.length} صنف في كل الملفات</div></div>
    <div class="tile"><div class="l">الأرخص في أكثر الأصناف</div><div class="v" style="font-size:20px">${tf ? `<span class="bn" style="--c:${colorOf(tf)}"><span class="dot"></span>${esc(tf.name)}</span>` : '—'}</div><div class="s">${top ? top[1] + ' صنف' : ''}</div></div>
    <div class="tile"><div class="l">متوسط الفرق بين أرخص وأغلى سعر</div><div class="v">${avg.toFixed(0)}%</div><div class="s">نسبة الزيادة عن الأرخص</div></div></div>` + adviceHtml(cmp, adv) + pwAdviceHtml(cmp) : '';
  const head = files.map(f => `<th class="co" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(fileHead(f))}</th>`).join('');
  /* الأصفر لمنشأ غير الياباني (ماليزي، تايواني، صيني...)؛ الياباني وساكا والأصلي كما هي */
  const ogDiff = (g, c) => !!c.og && !/ياباني|ساكا|اصلي/.test(c.og);
  const rowHtml = (g, ix) => {
    const cells = files.map(f => {
      const c = g.cells[f.id]; if (!c) return '<td class="p"><span class="mut">—</span></td>';
      const best = c.price === g.min && g.count > 1;
      return `<td class="p has ${best ? 'best' : ''}" data-src="${f.id}:${c.i}" style="--c:${colorOf(f)}"><b>${nf.format(c.price)}</b>${pwMark(g, f.id, c)}${best ? '<span class="mk sq" title="الأرخص" aria-label="الأرخص"></span>' : ''}${!best && g.count > 1 && c.price === g.max ? '<span class="mk tri" title="الأغلى" aria-label="الأغلى"></span>' : ''}${!best && g.count > 1 ? `<span class="u">+${((c.price - g.min) / g.min * 100).toFixed(0)}%</span>` : ''}<div class="b">${esc(c.brand || '')}</div>${c.no ? `<div class="b pn" title="رقم الصنف في هذا العرض">${esc(c.no)}</div>` : ''}${c.og && normAr(c.og) !== normAr(c.brand || '') ? `<div class="og${ogDiff(g, c) ? ' w' : ''}">${esc(c.og)}</div>` : ''}</td>`;
    }).join('');
    const cls = g.pct >= 30 ? 'hi' : (g.pct >= 10 ? 'mid' : 'lo');
    const names = g.best.map(id => files.find(f => f.id === id)).filter(Boolean).map(f => `<span class="bn" style="--c:${colorOf(f)}"><span class="dot"></span>${esc(f.name)}</span>`).join('');
    return `<tr><td><div title="${esc(g.desc)}"><span class="sn">${ix + 1}</span>${esc(g.desc)}</div>${g.no ? `<div class="no"${g.nos && g.nos.size > 1 ? ` title="${esc([...g.nos].join(' | '))}"` : ''}>${esc(g.no)}</div>` : ''}${stkBadge(g.no)}${pwAlt(g)}</td>${sellCells(g.no)}${cells}${files.length > 1 ? `<td class="diff">${g.count > 1 ? `<b>${nf.format(g.diff)}</b> <span class="chip ${cls}">${g.pct.toFixed(0)}%</span>` : '<span class="mut">—</span>'}</td><td>${g.count > 1 ? names : '<span class="mut">—</span>'}</td>` : ''}</tr>`;
  };
  const thead = `<thead><tr><th>الصنف</th>${sellHead()}${head}${files.length > 1 ? '<th>الفرق</th><th>الأرخص عند</th>' : ''}</tr></thead>`;
  /* تجميع الأصناف في أقسام: قسم لكل نوع، مغلق افتراضياً */
  const FLAT = 'قائمة المقارنة (كل الأصناف)', order = ui.flat ? (rows.length ? [[FLAT, groupCats(rows).flatMap(([, l]) => l)]] : []) : groupCats(rows);
  const searching = !!ui.q.trim();
  /* الأقسام الكبيرة: أول دفعة تظهر فورًا ثم يُكمَّل الباقي على دفعات صغيرة، فلا يتجمّد المتصفح عند فتح قسم فيه آلاف الأصناف */
  const FIRST_N = 150; REST.tok = (REST.tok || 0) + 1; REST.map = new Map(); REST.row = rowHtml;
  order.forEach(([k, list]) => { if (list.length > FIRST_N && (searching || ui.open.has(k))) REST.map.set(k, list); });
  if (REST.map.size) setTimeout(fillRest, 0, REST.tok);
  const catHtml = order.map(([k, list]) => {
    const open = searching || ui.open.has(k), common = list.filter(g => g.count > 1).length;
    return `<div class="cat ${open ? 'open' : ''}"><button class="ch" data-cat="${esc(k)}" aria-expanded="${open}"><span class="ct">${esc(CAT_NAME[k] || (k === 'أخرى' ? 'أصناف أخرى' : k))}</span><span class="cm">${list.length} صنف</span><span class="cg"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button>${open ? `<div class="tw"><table class="${files.length >= 5 ? 'dense' : ''}">${thead}<tbody${list.length > FIRST_N ? ` data-rest="${esc(k)}"` : ''}>${(list.length > FIRST_N ? list.slice(0, FIRST_N) : list).map(rowHtml).join('')}</tbody></table></div>` : ''}</div>`;
  }).join('');
  return `${tiles}
  <div class="tool"><div class="grow"><input id="q" type="search" placeholder="ابحث باسم الصنف أو رقمه" value="${esc(ui.q)}" aria-label="بحث"></div>
    <label class="chk"><input type="checkbox" id="flat" ${ui.flat ? 'checked' : ''}> عرض الأصناف معًا بدون تقسيم الفئات (مقصات، أقمشة...)</label>
    ${files.length > 1 ? `<label class="chk"><input type="checkbox" id="single" ${ui.single ? 'checked' : ''}> إظهار الأصناف الموجودة عند شركة واحدة</label>` : ''}
    ${order.length > 1 && !searching ? `<button class="btn" id="catall">${ui.open.size >= order.length ? 'إغلاق كل الأقسام' : 'فتح كل الأقسام'}</button>` : ''}
    <button class="btn" id="dlbtn">تنزيل ▾</button></div>
  ${rows.length ? `<div class="cats">${catHtml}</div>
  <p class="note">لكل شركة لون ثابت، المربع الأخضر بجانب السعر يدل على الأرخص، والمثلث الأحمر على الأغلى، والنسبة بجانب بقية الأسعار هي زيادتها عن الأرخص. اضغط على اسم القسم لفتح جدوله. يُعرض ${rows.length} صنف.</p>` : `<div class="drop mini"><p>${files.length > 1 ? 'لا توجد أصناف مشتركة بين الملفات بهذا البحث. جرّب «إظهار الأصناف الموجودة عند شركة واحدة».' : 'لا توجد أصناف مطابقة.'}</p></div>`}`;
}
const cmpSub = n => !n ? 'لم تُضف ملفات بعد' : n === 1 ? 'ملف واحد' : n === 2 ? 'ملفان' : n <= 10 ? n + ' ملفات' : n + ' ملفًا';
function render() {
  if (typeof V !== 'undefined' && page !== 'vault') V.sel = null; /* تحديد الملفات ينتهي بمغادرة الصفحة */
  if (typeof guardPage === 'function' && guardPage()) { /* انتقل إلى قسم مسموح */ }
  if (isCmp(page)) lastCmp = page;
  ctxPage = page; ui = page === 'mine' ? uiM : page === 'toyota' ? uiT : page === 'all' ? uiA : uiN; files = page === 'mine' ? filesM : page === 'toyota' ? filesT : page === 'all' ? filesA : filesN;
  const a = document.activeElement, keep = a && a.id === 'q' ? [a.selectionStart, a.selectionEnd] : null;
  const dz = !isCmp(page) ? '' : !files.length
    ? `<div class="drop" id="drop"><h2>ارفع ملفات عروض ${KIND_AR[page]}</h2><p>مقارنة أسعار الشركات الموردة صنفًا بصنف، من ملفات PDF أو Excel أو CSV أو صور.</p>${upBtn('id="pick"', 'رفع العروض')} <button class="btn" id="frombtn">إضافة من العروض السابقة</button></div>`
    : `<div class="drop mini" id="drop"><p>أضف ملفاً آخر لإضافة شركة لمقارنة ${KIND_AR[page]}.</p><div>${upBtn('id="pick"', 'إضافة عروض')} <button class="btn" id="frombtn">إضافة من العروض السابقة</button> </div></div>`;
  /* زرّا الإنشاء ببطاقتين على نمط «عرض عام / إنشاء عرض لعميل»؛ وبعد رفع العروض يصير الثاني «حفظ المقارنة» */
  const cmpNewSw = has => `<div class="qmode cmpnew" role="group" aria-label="المقارنات">${[['data-cc="open"', 'مقارنة خاصة', '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>', 0], ['id="clear"', has ? 'حفظ المقارنة' : 'إنشاء مقارنة', has ? '<path d="M5 3h11l3 3v15H5zM8 3v6h7M8 21v-7h8v7"/>' : '<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>', 1]].map(([attr, l, ic, main]) => `<button type="button" ${attr} class="${main ? 'on' : ''}"><span class="qm-i"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg></span><b>${l}</b>${main && has ? '' : `<span class="qm-p" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>`}</button>`).join('')}</div>`;
  const cn = isCmp(page) ? cmpNow() : null;
  $('#app').innerHTML = !isCmp(page) ? '' : `<div class="ph"><div><h1>مقارنة ${KIND_AR[page]}${cn && cn.no ? ` <span class="chip cno">${cn.no}</span>` : ''}</h1><p>${cmpSub(files.length)}</p></div></div><div class="krow"><div class="kseg" role="tablist">${['nissan', 'toyota', 'all'].map(k => `<button data-page="${k}" role="tab" aria-selected="${page === k}" class="${page === k ? 'on' : ''}">${k === 'all' ? 'الكل' : KIND_AR[k]}<span class="n">${(k === 'nissan' ? filesN : k === 'toyota' ? filesT : filesA).length}</span></button>`).join('')}</div>${cmpNewSw(files.length)}</div>` + (typeof obCard === 'function' ? obCard() : '') + dz + viewFiles() + `<div id="res">${viewResults()}</div>`;
  { const ps = document.getElementById('portslot'); if (ps) ps.innerHTML = !isPortal(page) ? (portalOk() ? `<button data-page="${superOk() ? 'customers' : (PG_ORDER.find(pgOk) || 'orders')}" class="portalb"><svg viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/></svg>بوابة الطلب الإلكتروني${portBadgeHtml()}</button>` : '') + (asasOps() ? `<button data-page="${asasOps()}" class="portalb asasb"><svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>مركز العمليات</button>` : '') : ''; }
  $('#tabs').innerHTML = isPortal(page) ? portalTabs() : `<button data-page="${lastCmp}" class="${isCmp(page) ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>المقارنة<span class="n">${filesN.length + filesT.length}</span></button><button data-page="history" class="${page === 'history' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/></svg>المقارنات السابقة<span class="n">${cmpLive().length}</span></button><button data-page="mine" class="${page === 'mine' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>عروضي<span class="n">${saved.filter(f => f.mine).length}</span></button><button data-page="quote" class="${page === 'quote' || (asasExec() && qvOn(page)) ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/></svg>${asasExec() ? 'عروض الأسعار والحجوزات' : 'عرض سعر'}</button><button data-page="vault" class="${page === 'vault' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>الملفات</button><button data-page="stock" class="${page === 'stock' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/></svg>المخزون</button>`;
  if (typeof applyPerms === 'function') applyPerms();
  if (page !== 'stock' && typeof stkOn === 'function' && stkOn() && !STK.loaded && !STK.loading) stkLoad();
  $('#app').hidden = !isCmp(page); $('#hist').hidden = isCmp(page);
  if (isCmp(page)) $('#hist').innerHTML = '';
  else if (page === 'history') $('#hist').innerHTML = viewHistory(); else if (page === 'mine') $('#hist').innerHTML = viewMine(); else if (page === 'quote') { $('#hist').innerHTML = viewQuote(); qGrowAll(); qRefresh(); } else if (page === 'vault') { $('#hist').innerHTML = viewVault(); vInit(); } else if (page === 'stock') { if (asStockOk()) { $('#hist').innerHTML = viewAsasStock(); asFill(); } else { $('#hist').innerHTML = viewStock(); stkFill(); } } else if (page === 'customers') { $('#hist').innerHTML = viewCustomers(); cuLoad(); } else if (page === 'catalog') { $('#hist').innerHTML = viewCatalog(); caLoad(); } else if (page === 'orders') { $('#hist').innerHTML = viewOrders(); orLoad(); } else if (RP_PG.includes(page)) { $('#hist').innerHTML = viewReports(); rpLoad(); } else if (page === 'dash') { $('#hist').innerHTML = viewDash(); dbLoad(); } else if (page === 'chats') { $('#hist').innerHTML = viewChats(); scLoad(); } else if (page === 'returns') { $('#hist').innerHTML = viewReturns(); rnLoad(); } else if (page === 'pstats') { $('#hist').innerHTML = viewPStats(); psLoad(); } else if (page === 'asas-stock') { $('#hist').innerHTML = viewAsasStock(); asFill(); } else if (page === 'asas-recv') { $('#hist').innerHTML = viewAsasRecv(); rcFill(); } else if (page === 'asas-rcpt') { $('#hist').innerHTML = viewAsasRcpt(); } else if (page === 'asas-fin') { $('#hist').innerHTML = viewAsasRcpt('fol'); } else if (page === 'asas-stmt') { $('#hist').innerHTML = viewAsasStmt(); } else if (page === 'asas-book') { $('#hist').innerHTML = viewAsasBook(); bkFill(); } else if (page === 'asas-offer') { $('#hist').innerHTML = viewAsasOffer(); ofFill(); } else if (page === 'asas-arch') { $('#hist').innerHTML = viewAsasArch(); arFill(); } else if (page === 'asas-buy') { $('#hist').innerHTML = viewAsasBuy(); byFill(); } else if (page === 'inputs') { $('#hist').innerHTML = viewInputs(); } else if (page === 'purch') { $('#hist').innerHTML = viewPurch(); }
  renderAcct();
  if (keep) { const q = $('#q'); if (q) { q.focus(); try { q.setSelectionRange(...keep); } catch (e) { } } }
}
const REST = { tok: 0, map: new Map(), row: null };
function fillRest(tok) {
  if (tok !== REST.tok) return;
  let more = false;
  /* تُضاف الصفوف القريبة مما يظهر على الشاشة فقط، والباقي عند النزول إليه: إضافة آلاف الصفوف دفعة بعد دفعة تُبطئ التمرير */
  document.querySelectorAll('#res tbody[data-rest]').forEach(tb => {
    const list = REST.map.get(tb.dataset.rest); if (!list || tb.getBoundingClientRect().bottom > innerHeight * 4) return;
    const from = tb.rows.length; if (from >= list.length) { tb.removeAttribute('data-rest'); return; }
    tb.insertAdjacentHTML('beforeend', list.slice(from, from + 120).map((g, k) => REST.row(g, from + k)).join(''));
    if (from + 120 >= list.length) tb.removeAttribute('data-rest'); else more = true;
  });
  if (more) setTimeout(fillRest, 16, tok);
}
let restT = 0;
document.addEventListener('scroll', () => { if (!restT && REST.map.size) restT = setTimeout(() => { restT = 0; fillRest(REST.tok); }, 60); }, { passive: true, capture: true });
function refreshResults() { const r = $('#res'); if (r) r.innerHTML = viewResults(); const q = $('#q'); }

/* ---------- إضافة الملفات ---------- */
async function fileToRows(file) {
  const nm = file.name || 'شركة';
  try {
    const buf = await file.arrayBuffer(); let rows, extra = [], head = [];
    if (/\.pdf$/i.test(nm)) {
      try { rows = await pdfToRows(buf); head = rows.head || []; extra = rows.meta || []; } catch (e) { toast(e.message === 'nopdf' ? 'تعذر تحميل قارئ PDF. تأكد من الاتصال بالإنترنت.' : 'تعذرت قراءة ملف PDF: ' + nm); return null; }
      if (!rows.length) { file.scan = true; toast('لم أجد أسعاراً نصية في ' + nm + '. الملف على الأرجح صورة ممسوحة ضوئياً ولا يمكن قراءته هنا.'); return null; }
    } else if (/\.(xlsx|xls|xlsm)$/i.test(nm)) {
      if (typeof XLSX === 'undefined') { toast('تعذر تحميل مكتبة Excel. احفظ الملف بصيغة CSV وارفعه.'); return null; }
      const wb = XLSX.read(buf, { type: 'array' }); let best = [], bn = -1;
      /* السطر المدمج بعرض الجدول عنوان أو قسم أو إجمالي، وليس صنفًا */
      wb.SheetNames.forEach(sn => { const ws = wb.Sheets[sn], rg = XLSX.utils.decode_range(ws['!ref'] || 'A1'), wide = new Set((ws['!merges'] || []).filter(m => m.s.c === rg.s.c && (m.e.c >= rg.e.c || (m.e.c === rg.e.c - 1 && m.e.c - m.s.c >= 3))).map(m => m.s.r - rg.s.r));
        const r = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }).filter((r, i) => !wide.has(i) && r.some(x => String(x ?? '').trim() !== '')); if (r.length > bn) { bn = r.length; best = r; } });
      rows = best; extra = [wb.Props && wb.Props.Company, wb.Props && wb.Props.Title, ...wb.SheetNames];
    } else {
      let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('windows-1256').decode(buf); }
      rows = parseText(text);
    }
    return { rows, extra, head };
  } catch (e) { toast('تعذرت قراءة الملف: ' + nm); return null; }
}
async function addFile(file, mine) {
  const nm = file.name || 'شركة', base = nm.replace(/\.[^.]+$/, ''), img = /^image\//.test(file.type || '') || /\.(jpe?g|png|webp|heic)$/i.test(nm);
  if (img && !mine) return aiRead(file);
  const r = await fileToRows(file); if (!r) { if (file.scan && !mine) await aiRead(file); return; }
  const { rows, extra, head } = r;
  const id = addRows(rows, mine ? (base || 'عرضي') : (guessCompany(rows, extra, head) || 'شركة ' + (saved.length + 1)), rows.sig, mine);
  if (id) { const inp = document.querySelector('input[data-name="' + id + '"]'); if (inp) { inp.focus(); inp.select(); } if (!mine) kindCheck(id, base); }
}
/* تنبيه إذا كان العرض المرفوع لنوع غير نوع المقارنة المفتوحة */
function kindOfItems(its) { let t = 0, n = 0; its.forEach(i => { const x = normAr(String(i.desc || '')); if (TOY_W.test(x)) t++; if (NIS_W.test(x)) n++; });
  if (t + n < 3) return ''; return Math.min(t, n) / Math.max(t, n) < 0.15 ? (t > n ? 'toyota' : 'nissan') : 'mixed'; }
let kwId = null;
function kindCheck(id, base) {
  const f = saved.find(x => x.id === id); if (!f || f.mine || !f.kind || page === 'all') return;
  let d = ''; try { d = kindOfItems(itemsOf(f)); } catch (e) { return; }
  if (!d || d === f.kind) return;
  kwId = id; const nm = f.name || base || 'العرض', mv = $('#kw-mv');
  if (d === 'mixed') { $('#kw-t').textContent = 'العرض «' + nm + '» يبدو مختلطًا بين نيسان وتويوتا، وقد رُفع في مقارنة ' + KIND_AR[f.kind] + '. قد تظهر أصناف لا تخص هذه المقارنة.'; mv.hidden = true; }
  else { $('#kw-t').textContent = 'العرض «' + nm + '» يبدو أنه عرض ' + KIND_AR[d] + '، لكنك رفعته في مقارنة ' + KIND_AR[f.kind] + '. هل تريد نقله إلى مقارنة ' + KIND_AR[d] + '؟'; mv.hidden = false; mv.textContent = 'نقله إلى مقارنة ' + KIND_AR[d]; mv.dataset.k = d; }
  const dg = $('#kw'); if (!dg.open) dg.showModal();
}
$('#lo-no').addEventListener('click', () => $('#lo').close());
$('#lo-go').addEventListener('click', async () => { $('#lo').close(); try { await cloud.flush(); } catch (e) { } cloud.logout(); });
$('#kw-ok').addEventListener('click', () => $('#kw').close());
$('#kw-x').addEventListener('click', () => { const i = saved.findIndex(x => x.id === kwId); $('#kw').close(); if (i >= 0) { saved.splice(i, 1); sync(); save(); render(); toast('أُلغي رفع العرض'); } });
$('#kw-mv').addEventListener('click', e => { const f = saved.find(x => x.id === kwId), k = e.currentTarget.dataset.k; $('#kw').close();
  if (f && k) { f.kind = k; page = k; try { location.hash = k; } catch (x) { } sync(); save(); render(); toast('نُقل العرض إلى مقارنة ' + KIND_AR[k]); } });
function addRows(rows, name, sig, mine) {
  rows = rows.filter(r => r.some(x => String(x ?? '').trim() !== '')).slice(0, 20000).map(r => r.map(x => typeof x === 'number' ? x : String(x ?? '')));
  if (!rows.length) { toast('لم أجد بيانات في الملف'); return; }
  const g = guessMap(rows), id = uid(); sig = sig || headerSig(rows, g.hdr); const nm = mine ? name : (knownName(sig) || name);
  saved.push({ id, name: nm, sig, rows, hdr: g.hdr, map: g.map, date: Date.now(), active: true, ...(mine ? { mine: true } : { kind: page === 'all' ? guessKind({ rows }) : page === 'toyota' ? 'toyota' : 'nissan' }) }); sync(); save(); render(); return id;
}
const GEN = /^(microsoft|untitled|document|word|pdf|هاتف|جوال|العنوان|الرياض|جدة|الدمام|المملكة|ص\.?\s?ب|سجل|ضريب|فاتورة|الرقم|sheet|ورقة|صفحة|page|عرض|قائمة|كشف|تسعير|اسعار|أسعار|السعر|الصنف|البيان|اسم|رقم|الماركة|الماركه|الكمية|المجموع|تاريخ|شهر|نيسان|تويوتا|nissan|toyota|جدول|ملاحظ)/i;
const KEYWORD = /(شركة|مؤسسة|معرض|مصنع|مستودع)\s+/;
function cleanCo(t) {
  t = String(t ?? '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(عرض|قائمة|كشف)\s+(ال)?(أسعار|اسعار|سعر)\s*(لدى|من|ل)?\s*/, '');
  const m = t.match(KEYWORD); if (m) t = t.slice(m.index);
  t = t.split(/[-–—|:،,/\\(\d٠-٩]/)[0].trim();
  return t.length >= 3 && t.length <= 45 && !GEN.test(t) ? t : '';
}
function guessCompany(rows, extra, head) {
  for (const e of (extra || [])) { const t = cleanCo(e); if (t) return t; }
  head = head || [];
  for (const l of head) for (const c of l) { if (KEYWORD.test(c)) { const t = cleanCo(c); if (t) return t; } }
  for (const l of head.slice(0, 4)) for (const c of l) { const t = cleanCo(c); if (t) return t; }
  const top = rows.slice(0, 12);
  for (const r of top) for (const c of r) { const raw = String(c ?? ''); if (KEYWORD.test(raw)) { const t = cleanCo(raw); if (t) return t; } }
  for (const r of top.slice(0, 6)) {
    const cells = r.map(c => String(c ?? '').trim()).filter(Boolean);
    if (cells.length === 1) { const t = cleanCo(cells[0]); if (t) return t; }
  }
  return '';
}
/* ---------- قارئ العروض الذكي: صورة أو PDF ممسوح ضوئياً يتحول إلى عرض (الدالة offers-ai على Supabase) ---------- */
let aiBusy = false;
async function aiRead(file) {
  if (!bsrOn()) { toast(BSR_OFF); return; }
  const isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name || '');
  if (aiBusy) return; aiBusy = true; aiBtn(true);
  try {
    toast('بصير يقرأ الملف، قد يستغرق دقيقة...');
    let body;
    if (isPdf) { if (file.size > 4.4e6) throw { status: 413 }; body = { pdf: await cpB64(file) }; }
    else {
      body = { image: await aiImgB64(file) };
    }
    const ac = new AbortController(), tk = setTimeout(() => ac.abort(), 170000); let r; try { r = await cloud.http('/functions/v1/offers-ai', { method: 'POST', body: JSON.stringify(body), signal: ac.signal }); } finally { clearTimeout(tk); }
    const its = r && Array.isArray(r.items) ? r.items : [];
    if (!its.length) { toast('لم أجد أصنافاً بأسعار في هذا الملف. جرّب صورة أوضح.'); return; }
    const rows = [['الصنف', 'رقم الصنف', 'السعر', 'الماركة'], ...its.map(x => [x.desc || '', x.no || '', x.price, x.brand || ''])];
    const base = String(file.name || '').replace(/\.[^.]+$/, '');
    const id = addRows(rows, base || 'شركة ' + (saved.length + 1), null, false);
    if (id) { const inp = document.querySelector('input[data-name="' + id + '"]'); if (inp) { inp.focus(); inp.select(); } kindCheck(id, base); toast('قرأ بصير ' + its.length + ' صنفاً. راجعها بفتح العرض قبل الاعتماد عليها.', 'ok'); }
  } catch (e) {
    const st = e && e.status, code = e && e.data && e.data.code;
    toast(st === 429 ? 'تعذرت القراءة الآن. حاول لاحقًا.' : st === 404 ? 'خدمة بصير غير مفعّلة بعد.' : st === 413 ? 'الملف كبير جدًا، جرّب صورة أصغر.' : st === 403 ? 'هذه الخدمة للموظفين فقط.' : code === 'credits' ? 'تعذرت القراءة: رصيد OpenRouter غير كافٍ.' : 'تعذرت قراءة الملف. حاول مرة أخرى بصورة أوضح.');
  } finally { aiBusy = false; aiBtn(false); }
}
/* زر الرفع في المقارنة وعرض السعر: يتعطّل ويقول إن «بصير» يقرأ حتى تنتهي القراءة */
const aiBtn = on => { const p = document.querySelector('#pick,[data-qact=pick]'), b = p && p.querySelector('b'); if (!b) return; p.disabled = on; const i = p.querySelector('.bsr'); if (i) i.dataset.s = on ? 'read' : 'idle'; if (on) { b.dataset.t = b.dataset.t || b.textContent; b.textContent = 'بصير يقرأ…'; } else if (b.dataset.t) { b.textContent = b.dataset.t; delete b.dataset.t; } };
/* زر الرفع الموحّد (المقارنة وعرض السعر): الجداول وPDF النصي يقرؤها البرنامج، و«بصير» للصورة والملف الممسوح فقط */
const upBtn = (attrs, label) => `<button type="button" class="btn bsr-btn bsr-up" ${attrs}><svg class="up" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 17v3h16v-3"/></svg><b>${label}</b>${bsrOn() ? `<span>${bsrIco('idle')}بصير</span>` : ''}</button>`;
async function addFiles(list, mine) { for (const f of list) await addFile(f, mine); }

/* ---------- فتح عرض شركة وحدها ---------- */
let openId = null, focusI = null;
function fillOffer() {
  const f = saved.find(x => x.id === openId); if (!f) return;
  const q = normAr($('#of-q').value), all = itemsOf(f), list = q ? all.filter(it => qHas(it.desc + ' ' + it.no + ' ' + (it.brand || ''), q)) : all, fp = focusI == null ? -1 : list.findIndex(it => it.i === focusI), LIM = Math.max(5000, fp + 40);
  $('#of-b').innerHTML = list.slice(0, LIM).map((it, ix) => `<tr${it.i === focusI ? ' class="hl"' : ''}><td><span class="sn">${ix + 1}</span><span class="no">${esc(it.no || '')}</span></td><td>${esc(it.desc)}<span class="ofn"><span class="sn">${ix + 1}</span><bdi dir="ltr">${esc(it.no || '')}</bdi></span></td><td>${esc(it.brand || '')}</td><td class="p edp" data-ed="${it.i}" title="انقر لتعديل السعر"><b>${nf.format(it.price)}</b></td></tr>`).join('') || '<tr><td colspan="4"><span class="mut">لا توجد أصناف مطابقة</span></td></tr>';
  $('#of-c').textContent = list.length > LIM ? `يُعرض أول ${LIM} من ${list.length} صنف. استخدم البحث لتضييق النتائج.` : `${list.length} من ${all.length} صنف`;
}
function openOffer(id, row) { const f = saved.find(x => x.id === id); if (!f) return; openId = id; focusI = row == null ? null : row; $('#of-t').textContent = f.name; $('#of-q').value = ''; fillOffer(); $('#offer').showModal(); $('#of-b').parentElement.parentElement.scrollTop = 0; if (focusI != null) { const h = $('#of-b tr.hl'); if (h) h.scrollIntoView({ block: 'center' }); } }
$('#of-x').addEventListener('click', () => $('#offer').close());
/* تعديل سعر صنف داخل العرض: نقرة على السعر، Enter للحفظ، Esc للإلغاء؛ تُحدَّث المقارنة عند الإغلاق */
let offDirty = false;
$('#of-b').addEventListener('click', e => {
  const td = e.target.closest('td.edp'); if (!td || td.querySelector('input')) return;
  const f = saved.find(x => x.id === openId); if (!f) return; const i = +td.dataset.ed, rows = repaired(f), cur = toNum(rows[i] && rows[i][f.map.price]);
  td.innerHTML = '<input class="edpi" type="text" inputmode="decimal" dir="ltr" aria-label="السعر الجديد" value="' + (cur > 0 ? cur : '') + '">';
  const inp = td.firstChild; inp.focus(); inp.select(); let done = false;
  const fin = ok => {
    if (done) return; done = true;
    if (ok) {
      const v = toNum(inp.value);
      if (!(v > 0)) { toast('أدخل سعرًا صحيحًا أكبر من صفر'); }
      else if (v !== cur) { if (rows !== f.rows) f.rows = rows; f.rows[i] = f.rows[i].slice(); f.rows[i][f.map.price] = v; f.edited = Date.now(); save(); offDirty = true; toast('تم تعديل السعر'); }
    }
    const it = itemsOf(f).find(x => x.i === i); td.innerHTML = '<b>' + nf.format(it ? it.price : cur) + '</b>';
  };
  inp.addEventListener('keydown', k => { if (k.key === 'Enter') { k.preventDefault(); fin(true); } else if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); fin(false); } });
  inp.addEventListener('blur', () => fin(true));
});
$('#offer').addEventListener('close', () => { if (offDirty) { offDirty = false; sync(); render(); } });
$('#offer').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#of-q').addEventListener('input', () => { focusI = null; fillOffer(); });

