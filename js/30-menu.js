/* ---------- قائمة الأقسام المنزلقة في الجوال ---------- */
(function () {
  const main = document.querySelector('.main'), side = document.querySelector('.side'); if (!main || !side) return;
  const bar = document.createElement('div'); bar.className = 'mbar';
  bar.innerHTML = '<button type="button" class="mbtn" id="mbtn" aria-label="فتح الأقسام" aria-expanded="false" aria-controls="tabs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><span class="mbl">' + (coIsDef(CO) ? OSM : '') + '<b>' + esc(CO.name) + '</b></span><span class="mbp" id="mbp"></span>';
  try { const lg = coIsDef(CO) && document.querySelector('.side .brand svg.logo'); if (lg) { const m = bar.querySelector('.mbl'); m.innerHTML = ''; let h = lg.outerHTML; const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(x => x[1]); ids.forEach(i => { h = h.split('id="' + i + '"').join('id="' + i + '-m"').split('#' + i + ')').join('#' + i + '-m)').split('#' + i + '"').join('#' + i + '-m"'); }); m.innerHTML = h; } } catch (_) { }
  main.insertBefore(bar, main.firstChild);
  const bd = document.createElement('div'); bd.className = 'mbd'; document.body.appendChild(bd);
  const x = document.createElement('button'); x.type = 'button'; x.className = 'mclose'; x.setAttribute('aria-label', 'إغلاق القائمة'); x.textContent = '×'; side.insertBefore(x, side.firstChild);
  const set = on => { document.body.classList.toggle('mnu-open', on); const b = document.getElementById('mbtn'); if (b) { b.setAttribute('aria-expanded', on ? 'true' : 'false'); } };
  bar.querySelector('#mbtn').addEventListener('click', () => set(!document.body.classList.contains('mnu-open')));
  bd.addEventListener('click', () => set(false)); x.addEventListener('click', () => set(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('mnu-open')) set(false); });
  side.addEventListener('click', e => { if (e.target.closest('.tabs button, .portalb, .accb')) setTimeout(() => set(false), 80); });
  window.addEventListener('resize', () => { if (innerWidth > 820) set(false); });
  /* اسم الصفحة الحالية بجانب الشعار */
  const upd = () => { const t = document.querySelector('.tabs button.on, .tabs button[aria-current]'), p = document.getElementById('mbp'); if (p) p.textContent = t ? t.textContent.replace(/\d+\s*$/, '').trim() : ''; };
  new MutationObserver(upd).observe(document.getElementById('tabs'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-current'] }); upd();
})();
/* سهما الشريط العلوي: إذا كبّر المستخدم الشاشة ولم تتسع الأقسام في الصف، يظهر سهم في الطرف الذي خلفه أقسام */
(function () {
  const side = document.querySelector('.side'), tabs = document.getElementById('tabs'); if (!side || !tabs) return;
  const mk = dir => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tabarr ' + (dir < 0 ? 'l' : 'r'); b.hidden = true; b.setAttribute('aria-label', dir < 0 ? 'الأقسام التي على اليسار' : 'الأقسام التي على اليمين'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; b.addEventListener('click', () => tabs.scrollBy({ left: dir * Math.max(120, tabs.clientWidth * .7), behavior: 'smooth' })); side.appendChild(b); return b; };
  const l = mk(-1), r = mk(1);
  let pend = false;
  const draw = () => {
    pend = false; let moreL = false, moreR = false;
    if (tabs.scrollWidth > tabs.clientWidth + 2 && getComputedStyle(tabs).flexDirection === 'row') { const box = tabs.getBoundingClientRect(); [...tabs.children].forEach(c => { const q = c.getBoundingClientRect(); if (!q.width) return; if (q.left < box.left - 2) moreL = true; if (q.right > box.right + 2) moreR = true; }); }
    l.hidden = !moreL; r.hidden = !moreR; if (!moreL && !moreR) return;
    const y = tabs.offsetTop + tabs.offsetHeight / 2 - 18 - (parseFloat(getComputedStyle(tabs).paddingBottom) - parseFloat(getComputedStyle(tabs).paddingTop)) / 2;
    l.style.top = r.style.top = Math.round(y) + 'px'; l.style.left = tabs.offsetLeft + 'px'; r.style.left = tabs.offsetLeft + tabs.offsetWidth - 46 + 'px';
  };
  const upd = () => { if (!pend) { pend = true; requestAnimationFrame(draw); } };
  tabs.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
  tabs.addEventListener('wheel', e => { const max = tabs.scrollWidth - tabs.clientWidth, x = -tabs.scrollLeft, room = e.deltaY > 0 ? x < max - 1 : x > 1; /* لا يُعترض تكبير الشاشة، ولا تمرير الصفحة عند طرف الصف */
    if (!e.ctrlKey && room && max > 2 && getComputedStyle(tabs).flexDirection === 'row' && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); tabs.scrollBy({ left: -e.deltaY }); } }, { passive: false }); /* عجلة الفأرة تمرّر الصف: للأسفل نحو اليسار */
  new MutationObserver(upd).observe(tabs, { childList: true, subtree: true, attributes: true }); if (window.ResizeObserver) new ResizeObserver(upd).observe(tabs); upd();
})();

/* المظهر: داكن أو فاتح، محفوظ على الجهاز لكل مستخدم */
const THM_ICON = { dark: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>', light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' };
const themeGet = () => { try { return localStorage.getItem('osoul_theme') === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } };
function themeSet(t) {
  t = t === 'light' ? 'light' : 'dark'; try { localStorage.setItem('osoul_theme', t); } catch (e) { }
  if (t === 'light') document.documentElement.setAttribute('data-theme', 'light'); else document.documentElement.removeAttribute('data-theme');
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'light' ? '#ffffff' : '#0e0f10';
  document.querySelectorAll('#thm-i').forEach(i => { i.innerHTML = THM_ICON[t === 'light' ? 'light' : 'dark']; });
  document.querySelectorAll('[data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === t));
}
document.addEventListener('click', e => { const b = e.target.closest('#thm-b,[data-th]'); if (!b) return; themeSet(b.dataset.th || (themeGet() === 'light' ? 'dark' : 'light')); });
themeSet(themeGet());

/* منع ارتداد الصفحة عند السحب للأسفل من أعلاها أو للأعلى من أسفلها (آيفون) */
(function () { let y0 = 0;
  const sc = (el, dy) => { for (; el && el !== document.documentElement; el = el.parentElement) { const st = getComputedStyle(el); if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) { if (dy > 0 && el.scrollTop > 0) return true; if (dy < 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true; } } return false; };
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) return; const dy = e.touches[0].clientY - y0, de = document.scrollingElement || document.documentElement, top = de.scrollTop <= 0, bot = de.scrollTop + innerHeight >= de.scrollHeight - 1;
    if (!e.cancelable) return; if (document.body.classList.contains('mnu-open')) { if (!sc(e.target, dy)) e.preventDefault(); return; } /* القائمة مفتوحة: السحب لا يحرّك الصفحة الخلفية، ويتحرك داخل القائمة فقط إن كانت أطول من الشاشة */
    if (sc(e.target, dy)) return; if ((dy > 0 && top) || (dy < 0 && bot)) e.preventDefault(); }, { passive: false });
})();

/* منع المتصفح من تعبئة البريد المحفوظ في خانات البحث والإدخال العامة */
(function () { const fix = r => (r.querySelectorAll ? r : document).querySelectorAll('input[type=search],input[type=text],input:not([type]),input[type=number],textarea').forEach(el => { if (el.closest('#login,#reset,#lo') || el.dataset.af) return; el.dataset.af = '1'; if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', 'off'); el.setAttribute('data-lpignore', 'true'); el.setAttribute('data-1p-ignore', ''); });
  fix(document); new MutationObserver(m => { m.forEach(x => x.addedNodes.forEach(n => { if (n.nodeType === 1) { const t = n.matches && n.matches('input,textarea') ? n.parentNode : n; if (t) fix(t); } })); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('input', e => { const el = e.target; if (el.id === 'q-search' && (e.inputType === 'insertReplacementText' || !e.inputType) && /@/.test(el.value)) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); } }, true); })();

/* أسماء الأعمدة على الجوال: كل جدول .cu-t يتحول هناك إلى بطاقات، فتُنسخ عناوين أعمدته إلى كل خلية (data-l) تلقائيًا في كل صفحة */
(function () { let pend = false;
  const lab = () => { pend = false; document.querySelectorAll('table.cu-t').forEach(t => { const h = t.tHead && t.tHead.rows[0]; if (!h) return; const L = [...h.cells].map(c => (c.textContent || '').trim()); t.querySelectorAll('tbody tr:not([data-lb])').forEach(r => { if (!r.cells.length) return; r.dataset.lb = '1'; [...r.cells].forEach((c, i) => { if (i && !c.dataset.l && c.colSpan === 1 && L[i]) c.dataset.l = L[i]; }); }); }); };
  new MutationObserver(() => { if (!pend) { pend = true; requestAnimationFrame(lab); } }).observe(document.body, { childList: true, subtree: true }); lab(); })();
