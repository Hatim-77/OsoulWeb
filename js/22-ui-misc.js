/* ---------- شريطا التمرير الجانبيان: واحد للصفحة وواحد للجدول المفتوح أمامك، يصغران عند ابتعاد المؤشر ---------- */
{
  const pg = () => document.scrollingElement || document.documentElement;
  const rngOf = t => t === pg() ? t.scrollHeight - innerHeight : t.scrollHeight - t.clientHeight;
  const posOf = t => t === pg() ? (window.scrollY || t.scrollTop) : t.scrollTop;
  const put = (t, v) => { if (t === pg()) window.scrollTo({ top: v, behavior: 'instant' }); else t.scrollTop = v; };
  let lastT = null;
  const vis = w => { const b = w.getBoundingClientRect(); return Math.min(b.bottom, innerHeight) - Math.max(b.top, 0); };
  const pickTable = () => { if (lastT && document.body.contains(lastT) && lastT.scrollHeight - lastT.clientHeight >= 60 && vis(lastT) > 70) return lastT; let best = null, bv = 100; document.querySelectorAll('.tw').forEach(w => { if (w.scrollHeight - w.clientHeight < 60) return; const v = vis(w); if (v > bv) { bv = v; best = w; } }); return (lastT = best); };
  const mk = (id, left, title, pickT, min, fit) => {
    const r = document.createElement('div'); r.className = 'srail'; r.id = id; r.style.left = left; r.title = title; r.hidden = true; r.setAttribute('aria-hidden', 'true'); r.innerHTML = '<span class="st"></span>'; document.body.appendChild(r);
    const th = r.firstChild; let tg = null, drag = false, tm = 0;
    const upd = () => {
      if (!drag) tg = pickT(); const rg = tg ? rngOf(tg) : 0, off = !tg || rg < (typeof min === 'function' ? min() : min) || !!document.querySelector('dialog[open]') || !!document.getElementById('cp-ov');
      if (!off && fit) { const b = tg.getBoundingClientRect(), t0 = Math.max(b.top, 8) + 6, b0 = Math.min(b.bottom, innerHeight - (innerWidth <= 760 ? 125 : 20)) - 6; if (b0 - t0 < 60) { r.hidden = true; return; } r.style.top = t0 + 'px'; r.style.bottom = 'auto'; r.style.height = (b0 - t0) + 'px'; r.style.left = Math.max(b.left + 4, 30) + 'px'; }
      if (!off && id === 'srail-p' && innerWidth > 760) { /* شريط الصفحة يبدأ تحت الشريط العلوي (خط القسم) لا من أعلى الشاشة */
        const sd = document.querySelector('html.nx .side'), sb = sd ? sd.getBoundingClientRect() : null;
        r.style.top = (sb && sb.width > innerWidth * 0.6 && sb.bottom > 0 ? Math.round(sb.bottom) + 8 : 10) + 'px'; }
      if (r.hidden !== off) r.hidden = off; if (off) return;
      th.style.transform = 'translateY(' + Math.max(0, Math.min(1, posOf(tg) / rg)) * (r.clientHeight - th.offsetHeight) + 'px)';
    };
    const mv = e => { const b = r.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientY - b.top - th.offsetHeight / 2) / (b.height - th.offsetHeight))); put(tg, k * rngOf(tg)); upd(); };
    r.addEventListener('pointerdown', e => { tg = pickT(); if (!tg) return; drag = true; clearTimeout(tm); try { r.setPointerCapture(e.pointerId); } catch (_) { } r.classList.add('on'); mv(e); e.preventDefault(); });
    r.addEventListener('pointermove', e => { if (drag) mv(e); });
    const end = () => { drag = false; clearTimeout(tm); tm = setTimeout(() => r.classList.remove('on'), 1200); };
    r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
    return upd;
  };
  const ups = [mk('srail-p', '0px', 'الصفحة', pg, () => isPortal(page) ? 100 : 500), mk('srail-t', '28px', 'الأصناف', pickTable, 60, true), mk('srail-c', '0px', 'الصفحة', () => document.body.classList.contains('cpmode') ? document.getElementById('cp') : null, 300)];
  let raf = 0; const all = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; ups.forEach(f => f()); }); };
  window.addEventListener('scroll', all, { passive: true, capture: true }); window.addEventListener('resize', all); tickV(all, 700); all();
}

/* ---------- الدوائر الحكومية: قائمة مواقع تُفتح داخل التطبيق ---------- */
{ const GOV = [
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
  let d = document.getElementById('gov-d');
  const mk = () => { d = document.createElement('dialog'); d.id = 'gov-d'; document.body.appendChild(d);
    d.addEventListener('click', e => { const t = e.target.closest('[data-gx]'); if (e.target === d) d.close(); else if (t) { const a = t.dataset.gx; if (a === 'close') d.close(); else if (a === 'back') list(); else if (a === 'copy') { const u = t.dataset.u; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('نُسخ الرابط، الصقه في متصفحك'), () => { uiAsk('نسخ الرابط', 'انسخ الرابط من الحقل التالي:', { input: true, value: u, ltr: true, ok: 'تم' }); }); } else if (a === 'try') { const p = d.querySelector('.gpane'); if (p) { p.outerHTML = `<iframe class="gfr" src="${esc(t.dataset.u)}" referrerpolicy="no-referrer" allow="fullscreen" title="${esc(t.dataset.t)}"></iframe><p class="note gn">إن ظهرت الصفحة فارغة فالموقع يمنع العرض هنا، فارجع إلى «القائمة» وافتحه من «فتح الموقع».</p>`; } } else if (a === 'ext') { const W = Math.min(1200, screen.availWidth - 40), H = Math.min(850, screen.availHeight - 60); const w = window.open(t.dataset.u, 'gov_win', `popup=yes,width=${W},height=${H},left=${Math.round((screen.availWidth - W) / 2)},top=${Math.round((screen.availHeight - H) / 2)}`); if (!w) toast('منع المتصفح النافذة المنبثقة، اسمح بها للموقع ثم أعد المحاولة'); else { try { w.opener = null; } catch (x) { } } } else { const g = GOV[+a]; if (g) openWin(g[1]); } } });
    d.addEventListener('input', e => { if (e.target.id === 'gov-q') { const q = normAr(e.target.value); d.querySelectorAll('.gv').forEach(b => { b.hidden = !!q && !qHas(b.textContent, q); }); } }); };
  const list = () => { d.classList.remove('gfull'); d.innerHTML = `<div class="h"><b>الدوائر الحكومية</b><button class="btn sm" data-gx="close" type="button">إغلاق</button></div><div class="b"><input id="gov-q" type="search" placeholder="ابحث عن جهة" aria-label="بحث"><div class="gvl">${GOV.map((g, i) => `<button type="button" class="gv" data-gx="${i}"><span>${esc(g[0])}</span><small>${esc(g[1].replace(/^https?:\/\/(www\.)?/, ''))}</small></button>`).join('')}</div></div>`; };
  const openWin = u => { const W = Math.min(1200, screen.availWidth - 40), H = Math.min(850, screen.availHeight - 60); const w = window.open(u, 'gov_win', `popup=yes,width=${W},height=${H},left=${Math.round((screen.availWidth - W) / 2)},top=${Math.round((screen.availHeight - H) / 2)}`); if (!w) toast('منع المتصفح النافذة المنبثقة، اسمح بها للموقع ثم أعد المحاولة'); else { try { w.opener = null; } catch (x) { } } };
  const view = i => { const g = GOV[i]; d.classList.add('gfull'); d.innerHTML = `<div class="h"><b>${esc(g[0])}</b><span class="gb"><button class="btn sm" data-gx="back" type="button">القائمة</button><button class="btn sm" data-gx="close" type="button">إغلاق</button></span></div><div class="gpane" style="flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center"><b style="font-size:1.1em">${esc(g[0])}</b><span class="mut" dir="ltr">${esc(g[1].replace(/^https?:\/\/(www\.)?/, ''))}</span><p class="note" style="max-width:420px;margin:0">أغلب المواقع الحكومية تمنع عرضها داخل التطبيق لأسباب أمنية، فتظهر الصفحة فارغة. افتح الموقع في نافذته، أو جرّب العرض هنا.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn primary" data-gx="ext" data-u="${esc(g[1])}" type="button">فتح الموقع</button><button class="btn" data-gx="try" data-u="${esc(g[1])}" data-t="${esc(g[0])}" type="button">جرّب العرض هنا</button></div></div>`; };
  document.addEventListener('click', e => { if (!e.target.closest('[data-gov]')) return; e.preventDefault(); if (!d) mk(); list(); if (!d.open) d.showModal(); }); }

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

