/* ---------- أشرطة التمرير الجانبية: واحد للصفحة ثابت في الهامش، وواحد بجانب كل جدول ظاهر يتمرر من داخله ---------- */
{
  const pg = () => document.scrollingElement || document.documentElement;
  const rngOf = t => t === pg() ? t.scrollHeight - innerHeight : t.scrollHeight - t.clientHeight;
  const posOf = t => t === pg() ? (window.scrollY || t.scrollTop) : t.scrollTop;
  const put = (t, v) => { if (t === pg()) window.scrollTo({ top: v, behavior: 'instant' }); else t.scrollTop = v; };
  const wide = () => innerWidth > 760;
  /* أسفل الشريط العلوي: لا يركب عليه أي شريط */
  const topOf = () => { const d = document.querySelector('html.nx .side'), b = d && d.getBoundingClientRect(); return b && b.width > innerWidth * 0.6 && b.bottom > 0 ? Math.round(b.bottom) + 8 : 10; };
  /* الجزء الظاهر من الجدول بين الشريط العلوي وأسفل الشاشة */
  const span = w => { const b = w.getBoundingClientRect(), t = Math.max(b.top + 6, topOf()); return { t, h: Math.min(b.bottom - 6, innerHeight - 16) - t, x: b.left }; };
  /* كل الجداول التي تتمرر من داخلها، تُجمع كل فترة لا مع كل حركة تمرير، ثم يؤخذ الظاهر منها في كل إطار */
  const tables = () => wide() ? [...document.querySelectorAll('.tw')].filter(w => w.offsetParent && w.scrollHeight - w.clientHeight >= 60 && !w.closest('dialog') && /auto|scroll/.test(getComputedStyle(w).overflowY)) : [];
  /* ما يلزم كل الأشرطة في الإطار الواحد يُقرأ مرة */
  const look = () => ({ off: !!document.querySelector('dialog[open]') || !!document.getElementById('cp-ov'), top: wide() ? topOf() : 10 });
  const mk = (id, left, title, pickT, min, fit) => {
    const r = document.createElement('div'); r.className = 'srail' + (fit ? ' tb' : ''); if (id) r.id = id; r.style.left = left; r.title = title; r.hidden = true; r.setAttribute('aria-hidden', 'true'); r.innerHTML = '<span class="st"></span>'; document.body.appendChild(r);
    const th = r.firstChild; let tg = null, drag = false, tm = 0, goal = null, step = 0, lim = Infinity, grab = 0;
    /* القراءة أولًا، وما يُكتب يعود دالة تُنفَّذ بعد أن تقرأ كل الأشرطة، فلا يعيد المتصفح حساب الصفحة بين شريط وآخر */
    const upd = L => {
      if (!drag && goal === null) tg = pickT(); const rg = tg ? rngOf(tg) : 0, off = !tg || L.off || rg < (typeof min === 'function' ? min() : min);
      if (off) return r.hidden ? null : () => { r.hidden = true; };
      const v = fit ? span(tg) : null, top = v ? v.t : id === 'srail-p' && wide() ? L.top : null, H = v ? Math.max(0, v.h) : r.clientHeight;
      /* طول المقبض بقدر الظاهر من المحتوى */
      const h = wide() ? Math.round(Math.max(44, Math.min(H * .8, H * (1 - rg / (rg + (fit ? tg.clientHeight : innerHeight)))))) : th.offsetHeight, y = Math.max(0, Math.min(1, (goal === null ? posOf(tg) : goal) / rg)) * (H - h);
      return () => {
        const again = r.hidden || (!v && top !== null && r.style.top !== top + 'px'); r.hidden = false;
        if (top !== null) r.style.top = top + 'px'; if (v) { r.style.height = H + 'px'; r.style.bottom = 'auto'; r.style.left = Math.max(v.x - 21, 20) + 'px'; }
        th.style.height = wide() ? h + 'px' : ''; th.style.transform = 'translateY(' + y + 'px)'; if (again) all();
      };
    };
    /* السحب: المقبض يتبع الإصبع فورًا، والصفحة تلحقه مرة في كل إطار. وفي اللمس تُحدّ الخطوة بأقل من نصف الشاشة، فقفزة أكبر منها تسبق رسم الآيفون للمحتوى فيظهر فارغًا */
    const run = () => { step = 0; if (goal === null || !tg) return; const p = posOf(tg), d = goal - p; put(tg, Math.abs(d) <= lim ? goal : p + Math.sign(d) * lim); const n = posOf(tg); if (Math.abs(goal - n) > 1 && n !== p) step = requestAnimationFrame(run); else if (!drag) goal = null; };
    const mv = e => { const b = r.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientY - b.top - grab) / (b.height - th.offsetHeight))); goal = k * rngOf(tg); if (!step) step = requestAnimationFrame(run); const w = upd(look()); if (w) w(); };
    r.addEventListener('pointerdown', e => {
      tg = pickT(); if (!tg) return; drag = true; clearTimeout(tm); lim = e.pointerType === 'mouse' ? Infinity : innerHeight * 0.4; const h = th.getBoundingClientRect(), y = e.clientY - h.top; grab = y >= 0 && y <= h.height ? y : th.offsetHeight / 2; /* الإمساك بالمقبض لا يحرّك الصفحة */
      try { r.setPointerCapture(e.pointerId); } catch (_) { } r.classList.add('on'); mv(e); e.preventDefault(); });
    r.addEventListener('pointermove', e => { if (drag) mv(e); });
    /* التوسّع بمرور المؤشر للفأرة وحدها: على الجوال كان المقبض يبقى متسعًا بعد اللمس */
    r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tm); r.classList.add('on'); } }); r.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag) r.classList.remove('on'); });
    const end = () => { drag = false; if (!step) goal = null; clearTimeout(tm); tm = setTimeout(() => r.classList.remove('on'), 1200); };
    r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
    document.addEventListener('touchstart', e => { if (!drag && goal !== null && !r.contains(e.target)) { cancelAnimationFrame(step); step = 0; goal = null; } }, { passive: true });
    return upd;
  };
  let raf = 0, had = null, seen = [], tbs = [];
  const ups = [mk('srail-p', '0px', 'الصفحة', pg, () => isPortal(page) ? 100 : seen.length === 1 ? Math.max(500, innerHeight) : 500 /* صفحة أساسها جدول واحد يكفيها شريطه */), mk('srail-c', '0px', 'الصفحة', () => document.body.classList.contains('cpmode') ? document.getElementById('cp') : null, 300)];
  const all = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!had || had.some(w => !w.isConnected)) had = tables(); seen = had.filter(w => span(w).h >= 80); while (tbs.length < seen.length) { const i = tbs.length; tbs.push(mk('', '0px', 'الأصناف', () => seen[i], 60, true)); } const L = look(); ups.concat(tbs).map(f => f(L)).forEach(f => f && f()); }); };
  const anew = () => { had = null; all(); };
  window.addEventListener('scroll', all, { passive: true, capture: true }); window.addEventListener('resize', anew); tickV(anew, 700); anew();
}

/* ---------- السحب الأفقي للجداول باللمس: من أي عمود عدا الأول (الصنف)، ويقف على بداية أقرب عمود ---------- */
{
  let w = null, id = 0, x0 = 0, sl0 = 0, on = false, px = 0, pt = 0, v = 0, anim = 0;
  const stop = () => { cancelAnimationFrame(anim); anim = 0; };
  /* موضع التمرير الذي تبدأ فيه إحدى الأعمدة بعد العمود الثابت، إن كان قريبًا وعرضه يسع الشاشة */
  const snap = to => {
    const b = w.getBoundingClientRect(), hs = [...w.querySelectorAll('thead th')]; if (hs.length < 3) return to;
    const f = getComputedStyle(hs[0]).position === 'sticky' ? hs[0].getBoundingClientRect().width : 0, rtl = getComputedStyle(w).direction === 'rtl', edge = rtl ? b.right - f : b.left + f; let best = to, d = 1e9;
    hs.slice(1).forEach(h => { const r = h.getBoundingClientRect(); if (!r.width || r.width > b.width - f) return; const t = w.scrollLeft + (rtl ? r.right : r.left) - edge, k = Math.abs(t - to); if (k < d && k <= r.width / 2 + 1) { d = k; best = t; } });
    return best;
  };
  const glide = (el, to) => { const a = el.scrollLeft, t0 = performance.now(), go = t => { const k = Math.min(1, (t - t0) / 260); el.scrollLeft = a + (to - a) * (1 - Math.pow(1 - k, 3)); anim = k < 1 ? requestAnimationFrame(go) : 0; }; stop(); anim = requestAnimationFrame(go); };
  document.addEventListener('pointerdown', e => {
    stop(); w = null; if (e.pointerType !== 'touch' || !e.isPrimary) return; const t = e.target.closest && e.target.closest('.tw'); if (!t || t.scrollWidth - t.clientWidth < 2) return;
    const c = e.target.closest('td,th'); if (c && c.cellIndex === 0 && getComputedStyle(c).position === 'sticky') return;
    w = t; id = e.pointerId; on = false; x0 = px = e.clientX; pt = e.timeStamp; sl0 = t.scrollLeft; v = 0;
  }, { passive: true });
  document.addEventListener('pointermove', e => {
    if (!w || e.pointerId !== id) return; const dx = e.clientX - x0; if (!on) { if (Math.abs(dx) < 6) return; on = true; x0 = e.clientX; px = x0; pt = e.timeStamp; return; }
    const dt = e.timeStamp - pt; if (dt > 0) v = v * 0.6 + (e.clientX - px) / dt * 0.4; px = e.clientX; pt = e.timeStamp; w.scrollLeft = sl0 - dx;
  }, { passive: true });
  document.addEventListener('pointerup', e => { if (!w || e.pointerId !== id) return; if (on) glide(w, snap(w.scrollLeft - (e.timeStamp - pt > 80 ? 0 : v * 160))); w = null; }, { passive: true });
  document.addEventListener('pointercancel', e => { if (e.pointerId === id) w = null; }, { passive: true }); /* تولّى المتصفح التمرير العمودي */
}

/* ---------- الدوائر الحكومية: قائمة مواقع تُفتح داخل التطبيق ---------- */
{ const GOV0 = [
  ['وزارة التجارة', 'https://mc.gov.sa'],
  ['هيئة الزكاة والضريبة والجمارك', 'https://zatca.gov.sa'],
  ['فسح', 'https://fasah.sa'],
  ['منصة قوى', 'https://qiwa.sa'],
  ['منصة مدد', 'https://mudad.com.sa'],
  ['المؤسسة العامة للتأمينات الاجتماعية', 'https://gosi.gov.sa'],
  ['منصة بلدي', 'https://balady.gov.sa'],
  ['غرفة جدة', 'https://www.jcci.org.sa'],
  ['أبشر', 'https://www.absher.sa'],
  ['مقيم', 'https://muqeem.sa'],
  ['وزارة الموارد البشرية والتنمية الاجتماعية', 'https://hrsd.gov.sa'],
  ['وزارة الاستثمار', 'https://misa.gov.sa'],
  ['الهيئة السعودية للمواصفات والمقاييس والجودة', 'https://saso.gov.sa'],
  ['وزارة الصناعة والثروة المعدنية', 'https://mim.gov.sa'],
  ['وزارة النقل والخدمات اللوجستية', 'https://mot.gov.sa'],
  ['وزارة العدل (ناجز)', 'https://najiz.sa'],
  ['النفاذ الوطني الموحد', 'https://www.iam.gov.sa'],
  ['منصة معروف', 'https://maroof.sa'],
  ['وزارة الداخلية', 'https://moi.gov.sa']
];
  /* القائمة محفوظة لكل شركة في السحابة (null = الأصلية)، ويعدّلها الحساب الرئيسي وحده */
  let GOV = GOV0, gOk = false, gEd = false, gBusy = false, d = document.getElementById('gov-d');
  const host = u => u.replace(/^https?:\/\/(www\.)?/, '');
  const load = async () => { try { const r = await cloud.http('/rest/v1/rpc/company_gov_get', { method: 'POST', body: '{}' }); gOk = !!r; if (r) GOV = Array.isArray(r.list) ? r.list : GOV0; } catch (_) { gOk = false; } };
  const save = async (next, msg) => { if (gBusy) return false; gBusy = true; try { await cloud.http('/rest/v1/rpc/company_save_gov', { method: 'POST', body: JSON.stringify({ p_gov: next }) }); GOV = next || GOV0; list(); toast(msg); return true; } catch (_) { toast('تعذر الحفظ، أعد المحاولة'); return false; } finally { gBusy = false; } };
  const add = async () => { const n = d.querySelector('#gov-n').value.trim(), v = d.querySelector('#gov-u').value.trim(); if (n.length < 2) return toast('اكتب اسم الجهة');
    let u = ''; try { const x = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : 'https://' + v); if (/^https?:$/.test(x.protocol) && /\.[^.]{2,}$/.test(x.hostname)) u = x.href.replace(/\/$/, ''); } catch (_) { }
    if (!u) return toast('الرابط غير صحيح'); if (GOV.some(g => host(g[1]) === host(u))) return toast('هذه الجهة موجودة في القائمة'); await save([...GOV, [n, u]], 'أُضيفت الجهة'); };
  const del = async i => { const g = GOV[i]; if (g && await uiConfirm('حذف جهة', 'تُحذف «' + g[0] + '» من القائمة لكل الموظفين.', 'حذف', true)) await save(GOV.filter(x => x !== g), 'حُذفت الجهة'); };
  const mk = () => { d = document.createElement('dialog'); d.id = 'gov-d'; document.body.appendChild(d);
    d.addEventListener('click', e => { const t = e.target.closest('[data-gx]'); if (e.target === d) d.close(); else if (t) { const a = t.dataset.gx; if (a === 'close') d.close(); else if (a === 'edit') { gEd = !gEd; list(); } else if (a === 'add') add(); else if (a === 'del') del(+t.dataset.i); else if (a === 'reset') uiConfirm('استعادة القائمة الأصلية', 'تُلغى كل إضافاتك وحذوفاتك.', 'استعادة', true).then(y => { if (y) save(null, 'استُعيدت القائمة الأصلية'); }); else { const g = GOV[+a]; if (g) openWin(g[1]); } } });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && /^gov-[nu]$/.test(e.target.id)) { e.preventDefault(); add(); } });
    d.addEventListener('input', e => { if (e.target.id === 'gov-q') { const q = normAr(e.target.value); d.querySelectorAll('.gv').forEach(b => { b.hidden = !!q && !qHas(b.textContent, q); }); } }); };
  const list = () => { const can = gOk && ME && ME.role === 'admin', ed = can && gEd;
    d.innerHTML = `<div class="h"><b>الدوائر الحكومية</b><span class="gb">${can ? `<button class="btn sm" data-gx="edit" type="button">${ed ? 'تم' : 'تعديل'}</button>` : ''}<button class="btn sm" data-gx="close" type="button">إغلاق</button></span></div><div class="b">`
      + (ed ? `<div class="gadd"><input id="gov-n" type="text" maxlength="80" placeholder="اسم الجهة" aria-label="اسم الجهة"><input id="gov-u" type="text" inputmode="url" maxlength="300" dir="ltr" placeholder="example.gov.sa" aria-label="رابط الموقع"><button class="btn primary" data-gx="add" type="button">إضافة</button></div>` : '<input id="gov-q" type="search" placeholder="ابحث عن جهة" aria-label="بحث">')
      + `<div class="gvl">${GOV.map((g, i) => { const t = `<span>${esc(g[0])}</span><small>${esc(host(g[1]))}</small>`; return ed ? `<div class="gv ged"><div>${t}</div><button type="button" class="btn sm" data-gx="del" data-i="${i}" aria-label="حذف ${esc(g[0])}">حذف</button></div>` : `<button type="button" class="gv" data-gx="${i}">${t}</button>`; }).join('') || '<p class="note">لا توجد جهات.</p>'}</div>${ed && GOV !== GOV0 ? '<button class="btn sm" style="margin-top:12px" data-gx="reset" type="button">استعادة القائمة الأصلية</button>' : ''}</div>`; };
  const openWin = u => { const W = Math.min(1200, screen.availWidth - 40), H = Math.min(850, screen.availHeight - 60); const w = window.open(u, 'gov_win', `popup=yes,width=${W},height=${H},left=${Math.round((screen.availWidth - W) / 2)},top=${Math.round((screen.availHeight - H) / 2)}`); if (!w) toast('منع المتصفح النافذة المنبثقة، اسمح بها للموقع ثم أعد المحاولة'); else { try { w.opener = null; } catch (x) { } } };
  document.addEventListener('click', e => { if (!e.target.closest('[data-gov]')) return; e.preventDefault(); if (!d) mk(); gEd = false; if (gOk) list(); else { d.innerHTML = '<div class="h"><b>الدوائر الحكومية</b><button class="btn sm" data-gx="close" type="button">إغلاق</button></div><div class="b"><p class="note">جارٍ التحميل…</p></div>'; load().then(list); } if (!d.open) d.showModal(); }); }

/* ---------- معاينة عرض السعر في نافذة عائمة: تبقى مفتوحة أثناء التنقل، وتُحرَّك من شريطها في كل اتجاه، ويُغيَّر حجمها من ركنيها، وتُقرَّب الورقة بإصبعين أو بنقرتين ---------- */
let qpvEl = null, qpvT = 0, qpvZ = 1;
const qpvQ = s => qpvEl.querySelector(s), qpvOn = () => !!qpvEl && !qpvEl.hidden;
/* الورقة بعرض 800 تُصغَّر لعرض النافذة ثم تُضرب في التقريب، وحاويتها بالمقاس الناتج فيصح التمرير في الاتجاهين */
function qpvFit() {
  if (!qpvOn() || qpvEl.classList.contains('min')) return; const el = qpvQ('.qpaper'), w = qpvQ('.qpvb').clientWidth - 12; if (w <= 0) return;
  const sc = Math.min(1, w / 800) * qpvZ, z = qpvQ('.qpvz'); el.style.transform = `scale(${sc.toFixed(4)})`; z.style.width = 800 * sc + 'px'; z.style.height = el.offsetHeight * sc + 'px';
}
/* التقريب مع ثبات الموضع الذي تحت الإصبع أو المؤشر (التمرير الأفقي يُقاس من اليمين) */
function qpvZoom(k, x, y) {
  const b = qpvQ('.qpvb'), r = b.getBoundingClientRect(), z = Math.max(1, Math.min(5, k)), f = z / qpvZ, xr = r.right - 6 - x, yt = y - r.top - 6, X = (xr - b.scrollLeft) * f - xr, Y = (yt + b.scrollTop) * f - yt;
  qpvZ = z; qpvFit(); b.scrollLeft = -X; b.scrollTop = Y;
}
function qpvSync() { if (!qpvOn()) return; clearTimeout(qpvT); qpvT = setTimeout(qpvDo, 350); }
function qpvDo() { if (!qpvOn()) return; const el = qpvQ('.qpaper'); el.innerHTML = qPaper(); el.classList.toggle('na', !!Q.na); qpvFit(); }
/* الموضع حر يمينًا ويسارًا وأسفل، ويبقى من الشريط ما يكفي لإرجاعها وإغلاقها، ولا تدخل تحت شريط الجوال العلوي */
function qpvPos(x, y) {
  const top = (parseFloat(getComputedStyle(qpvEl).getPropertyValue('--sat')) || 0) + 4, w = qpvEl.offsetWidth, keep = Math.min(w, 172), l = Math.max(keep - w, Math.min(innerWidth - keep, x));
  Object.assign(qpvEl.style, { inset: 'auto', left: l + 'px', top: Math.max(top, Math.min(innerHeight - 52, y)) + 'px' });
  qpvEl.style.setProperty('--off', Math.max(0, -l) + 'px'); /* الأزرار تبقى ظاهرة وإن خرج طرف النافذة يسارًا */
}
function qpvSize(w, h) { qpvEl.style.width = Math.max(210, Math.min(innerWidth - 8, w)) + 'px'; qpvEl.style.height = Math.max(150, Math.min(innerHeight - 8, h)) + 'px'; }
function qpvOpen() {
  if (!qpvEl) qpvMake();
  qpvEl.hidden = false; qpvEl.className = ''; qpvEl.style.cssText = ''; qpvZ = 1;
  qpvEl.innerHTML = '<div class="gh"><b>معاينة العرض</b><span class="gb"><button type="button" data-pf="min" title="طيّ النافذة" aria-label="طيّ النافذة">–</button><button type="button" data-pf="max" title="ملء الشاشة" aria-label="ملء الشاشة">□</button><button type="button" data-pf="close" title="إغلاق" aria-label="إغلاق">✕</button></span></div><div class="qpvb"><div class="qpvz"><div class="qpaper"></div></div></div><i class="qpvr" data-rs="r"></i><i class="qpvr" data-rs="l"></i>';
  qpvDo(); setTimeout(qpvFit, 50);
}
function qpvMake() {
  qpvEl = document.createElement('div'); qpvEl.id = 'qpv-f'; document.body.appendChild(qpvEl); let drag = null, pin = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), mid = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  qpvEl.addEventListener('click', e => {
    const t = e.target.closest('[data-pf]'); if (!t) return; const a = t.dataset.pf, c = qpvEl.classList;
    if (a === 'close') { qpvEl.hidden = true; return; }
    if (a === 'min') { c.remove('max'); c.toggle('min'); } else { c.remove('min'); c.toggle('max'); }
    setTimeout(qpvFit, 30);
  });
  /* تحريك من الشريط أو تغيير حجم من الركن، بالفأرة أو اللمس */
  qpvEl.addEventListener('pointerdown', e => {
    const rs = e.target.closest('.qpvr'), h = rs || e.target.closest('.gh'); if (!h || e.target.closest('button') || qpvEl.classList.contains('max')) return;
    const r = qpvEl.getBoundingClientRect(); drag = { rs: rs && rs.dataset.rs, x: e.clientX, y: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height }; qpvPos(r.left, r.top); try { h.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault();
  });
  qpvEl.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.rs) return qpvPos(drag.l + dx, drag.t + dy);
    qpvSize(drag.w + (drag.rs === 'r' ? dx : -dx), drag.h + dy); if (drag.rs === 'l') qpvPos(drag.l + drag.w - qpvEl.offsetWidth, drag.t);
  });
  ['pointerup', 'pointercancel'].forEach(n => qpvEl.addEventListener(n, () => { drag = null; }));
  const inB = e => e.target.closest('.qpvb');
  qpvEl.addEventListener('touchstart', e => { if (e.touches.length === 2 && inB(e)) { pin = { d: dist(e.touches), z: qpvZ }; e.preventDefault(); } }, { passive: false });
  qpvEl.addEventListener('touchmove', e => { if (pin && e.touches.length === 2) { e.preventDefault(); qpvZoom(pin.z * dist(e.touches) / pin.d, ...mid(e.touches)); } }, { passive: false });
  ['touchend', 'touchcancel'].forEach(n => qpvEl.addEventListener(n, e => { if (e.touches.length < 2) pin = null; }));
  qpvEl.addEventListener('dblclick', e => { if (inB(e)) qpvZoom(qpvZ > 1 ? 1 : 2.5, e.clientX, e.clientY); });
  qpvEl.addEventListener('wheel', e => { if (e.ctrlKey && inB(e)) { e.preventDefault(); qpvZoom(qpvZ * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); } }, { passive: false });
  addEventListener('resize', () => { if (!qpvOn()) return; if (qpvEl.style.left) { if (qpvEl.style.width) qpvSize(qpvEl.offsetWidth, qpvEl.offsetHeight); qpvPos(parseFloat(qpvEl.style.left), parseFloat(qpvEl.style.top)); } qpvFit(); });
  try { new ResizeObserver(qpvFit).observe(qpvEl); } catch (e) { }
}


/* ---------- Enter يُتمّ الخانة في كل البرنامج ----------
   في نافذة أو نموذج حفظ: يضغط زر «تم/حفظ» الخاص به. وفي غيرهما: تُعتمد القيمة ويخرج المؤشر من الخانة.
   أزرار الاعتماد في النظام المحاسبي والإلغاء والحذف ليست في القائمة عمدًا: لا تُنفَّذ إلا بالضغط عليها */
{
  const DONE = '#qw-ok,[data-cnok],[data-stk="prc"],[data-cu="save"],[data-cu="pwgo"],[data-rt="save"],[data-ca="save"],#pw-go,[data-adm="add"],[data-tps],[data-qwa="go"],[data-cc="save"],[data-cc="addsel"],[data-gx="add"],[data-rx="add"]';
  const seen = b => b.offsetParent !== null && !b.disabled;
  /* أقرب نموذج للخانة فيه زر إتمام واحد؛ وإن تعددت الأزرار فلا يُخمَّن */
  const doneBtn = t => { for (let e = t.parentElement; e && e !== document.body; e = e.parentElement) { const l = [...e.querySelectorAll(DONE)]; if (l.length) return l.length === 1 && seen(l[0]) ? l[0] : null; if (e.matches('dialog,.main')) return null; } return null; };
  addEventListener('keydown', e => {
    const t = e.target; if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const note = t.matches && t.matches('textarea[data-cnote]'); if (!note && (t.tagName !== 'INPUT' || t.form || /^(checkbox|radio|button|submit|file|range|color)$/.test(t.type))) return;
    e.preventDefault(); const b = t.type === 'search' ? null : doneBtn(t); t.blur(); /* الخروج يُطلق change فتُحفظ القيمة قبل الزر */ if (b) b.click();
  });
  /* الأرقام العربية في الخانات الرقمية تُكتب إنجليزية، فلا يرفضها المتصفح ولا تضيع القيمة */
  addEventListener('keydown', e => {
    const t = e.target, d = '٠١٢٣٤٥٦٧٨٩'.indexOf(e.key); if (e.key.length !== 1 || d < 0 || t.tagName !== 'INPUT' || t.type !== 'number' || t.disabled || t.readOnly || e.defaultPrevented) return;
    e.preventDefault(); document.execCommand('insertText', false, String(d));
  });
}
