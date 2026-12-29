/* ---------- شريطا التمرير الجانبيان: واحد للصفحة وواحد للجدول المفتوح أمامك، يصغران عند ابتعاد المؤشر ---------- */
{
  const pg = () => document.scrollingElement || document.documentElement;
  const rngOf = t => t === pg() ? t.scrollHeight - innerHeight : t.scrollHeight - t.clientHeight;
  const posOf = t => t === pg() ? (window.scrollY || t.scrollTop) : t.scrollTop;
  const put = (t, v) => { if (t === pg()) window.scrollTo({ top: v, behavior: 'instant' }); else t.scrollTop = v; };
  let lastT = null;
  const vis = w => { const b = w.getBoundingClientRect(); return Math.min(b.bottom, innerHeight) - Math.max(b.top, 0); };
  const pickTable = () => { if (lastT && document.body.contains(lastT) && lastT.scrollHeight - lastT.clientHeight >= 60 && vis(lastT) > 70) return lastT; let best = null, bv = 100; document.querySelectorAll('.tw').forEach(w => { if (w.scrollHeight - w.clientHeight < 60) return; const v = vis(w); if (v > bv) { bv = v; best = w; } }); return (lastT = best); };
  /* على الكمبيوتر شريط واحد في كل مرة: إذا ظهر جدول له شريطه فهو وحده، وإلا تراكب الشريطان في الهامش الضيق. pickTable لا يختار إلا جدولًا ظاهرًا منه ما يكفي لشريطه */
  const tableRailOn = () => innerWidth > 760 && !!pickTable();
  const mk = (id, left, title, pickT, min, fit) => {
    const r = document.createElement('div'); r.className = 'srail'; r.id = id; r.style.left = left; r.title = title; r.hidden = true; r.setAttribute('aria-hidden', 'true'); r.innerHTML = '<span class="st"></span>'; document.body.appendChild(r);
    const th = r.firstChild; let tg = null, drag = false, tm = 0, goal = null, step = 0, lim = Infinity, grab = 0;
    const upd = () => {
      if (!drag && goal === null) tg = pickT(); const rg = tg ? rngOf(tg) : 0, off = !tg || (id === 'srail-t' && innerWidth <= 760) || rg < (typeof min === 'function' ? min() : min) || (id === 'srail-p' && !drag && tableRailOn()) || !!document.querySelector('dialog[open]') || !!document.getElementById('cp-ov');
      if (!off && fit) { const b = tg.getBoundingClientRect(), t0 = Math.max(b.top, 8) + 6, b0 = Math.min(b.bottom, innerHeight - (innerWidth <= 760 ? 125 : 20)) - 6; if (b0 - t0 < 60) { r.hidden = true; return; } r.style.top = t0 + 'px'; r.style.bottom = 'auto'; r.style.height = (b0 - t0) + 'px'; r.style.left = Math.max(b.left - 20, 6) + 'px'; /* بجانب حافة الجدول من الخارج، فلا يغطي العمود الأخير */ }
      if (!off && id === 'srail-p' && innerWidth > 760) { /* شريط الصفحة يبدأ تحت الشريط العلوي (خط القسم) لا من أعلى الشاشة */
        const sd = document.querySelector('html.nx .side'), sb = sd ? sd.getBoundingClientRect() : null;
        r.style.top = (sb && sb.width > innerWidth * 0.6 && sb.bottom > 0 ? Math.round(sb.bottom) + 8 : 10) + 'px'; }
      if (r.hidden !== off) r.hidden = off; if (off) return;
      th.style.transform = 'translateY(' + Math.max(0, Math.min(1, (goal === null ? posOf(tg) : goal) / rg)) * (r.clientHeight - th.offsetHeight) + 'px)';
    };
    /* السحب: المقبض يتبع الإصبع فورًا، والصفحة تلحقه مرة في كل إطار. وفي اللمس تُحدّ الخطوة بأقل من نصف الشاشة، فقفزة أكبر منها تسبق رسم الآيفون للمحتوى فيظهر فارغًا */
    const run = () => { step = 0; if (goal === null || !tg) return; const p = posOf(tg), d = goal - p; put(tg, Math.abs(d) <= lim ? goal : p + Math.sign(d) * lim); const n = posOf(tg); if (Math.abs(goal - n) > 1 && n !== p) step = requestAnimationFrame(run); else if (!drag) goal = null; };
    const mv = e => { const b = r.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientY - b.top - grab) / (b.height - th.offsetHeight))); goal = k * rngOf(tg); if (!step) step = requestAnimationFrame(run); upd(); };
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
  const ups = [mk('srail-p', '0px', 'الصفحة', pg, () => isPortal(page) ? 100 : 500), mk('srail-t', '28px', 'الأصناف', pickTable, 60, true), mk('srail-c', '0px', 'الصفحة', () => document.body.classList.contains('cpmode') ? document.getElementById('cp') : null, 300)];
  let raf = 0; const all = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; ups.forEach(f => f()); }); };
  window.addEventListener('scroll', all, { passive: true, capture: true }); window.addEventListener('resize', all); tickV(all, 700); all();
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

/* ---------- معاينة عرض السعر في نافذة عائمة تبقى مفتوحة أثناء التنقل بين الأقسام ---------- */
let qpvEl = null;
function qpvFit() { if (!qpvEl || qpvEl.hidden || qpvEl.classList.contains('min')) return; const host = qpvEl.querySelector('.qpvb'), el = qpvEl.querySelector('.qpaper'); if (!host || !el) return;
  el.style.cssText = ''; const w = host.clientWidth - 12; if (w > 0) { const sc = Math.min(1, w / 800); el.style.cssText = `min-width:800px;width:800px;max-width:none;margin:0;transform-origin:top right;transform:scale(${sc.toFixed(4)})`; el.style.marginBottom = -(el.offsetHeight * (1 - sc)).toFixed(1) + 'px'; } }
let qpvT = 0;
function qpvSync() { if (!qpvEl || qpvEl.hidden) return; clearTimeout(qpvT); qpvT = setTimeout(qpvDo, 350); }
function qpvDo() { if (!qpvEl || qpvEl.hidden) return; const el = qpvEl.querySelector('.qpaper'); if (!el) return; el.innerHTML = qPaper(); el.classList.toggle('na', !!Q.na); qpvFit(); }
function qpvOpen() {
  if (!qpvEl) { qpvEl = document.createElement('div'); qpvEl.id = 'qpv-f'; document.body.appendChild(qpvEl);
    qpvEl.addEventListener('click', e => { const t = e.target.closest('[data-pf]'); if (!t) return; const a = t.dataset.pf;
      if (a === 'close') { qpvEl.hidden = true; qpvEl.className = ''; }
      else if (a === 'min') { qpvEl.classList.toggle('min'); qpvFit(); }
      else if (a === 'max') { qpvEl.classList.remove('min'); qpvEl.classList.toggle('max'); setTimeout(qpvFit, 30); } });
    window.addEventListener('resize', qpvFit); try { new ResizeObserver(qpvFit).observe(qpvEl); } catch (e) { } }
  qpvEl.hidden = false; qpvEl.className = '';
  qpvEl.innerHTML = '<div class="gh"><b>معاينة عرض السعر</b><span class="gb"><button type="button" data-pf="min" title="تصغير / تكبير">–</button><button type="button" data-pf="max" title="ملء الشاشة">□</button><button type="button" data-pf="close" title="إغلاق">✕</button></span></div><div class="qpvb"><div class="qpaper"></div></div>';
  qpvDo(); setTimeout(qpvFit, 50); }

/* تحريك النافذة العائمة بحرية بسحب شريطها العلوي (فأرة أو لمس) */
{ let drag = null;
  document.addEventListener('pointerdown', e => { const h = e.target.closest && e.target.closest('#qpv-f .gh'); if (!h || e.target.closest('button')) return; const el = h.parentElement; if (el.classList.contains('max')) return;
    const r = el.getBoundingClientRect(); drag = { el, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId }; el.style.inset = 'auto'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; try { h.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
  document.addEventListener('pointermove', e => { if (!drag) return; const el = drag.el, w = el.offsetWidth, h = el.offsetHeight; let x = e.clientX - drag.dx, y = e.clientY - drag.dy;
    x = Math.max(4, Math.min(innerWidth - w - 4, x)); y = Math.max(4, Math.min(innerHeight - h - 4, y)); if (innerWidth - w - 4 < 4) x = 4; if (innerHeight - h - 4 < 4) y = 4; el.style.left = x + 'px'; el.style.top = y + 'px'; });
  const end = () => { drag = null; };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end); }

