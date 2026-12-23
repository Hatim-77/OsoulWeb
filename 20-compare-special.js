/* يوسّط حرفي OS داخل الدائرة بقياس الحروف الفعلية بعد تحميل الخط */
(function(){
  function fit(){
    try{
      var t=document.getElementById('os-mark'); if(!t) return;
      var c=document.createElement('canvas').getContext('2d');
      c.font='900 100px '+getComputedStyle(t).fontFamily;
      var m=c.measureText('OS'), a=m.actualBoundingBoxAscent, d=m.actualBoundingBoxDescent;
      if(!(a>0)) return;
      var size=100*31/(a+d);              // ارتفاع الحروف 25 وحدة
      t.setAttribute('font-size',size.toFixed(2));
      t.setAttribute('y',(41+(a-d)/2*size/100).toFixed(2)); // مركز الحروف عند مركز الدائرة
    }catch(e){}
  }
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(fit);}
  fit();
})();

/* تسجيل خدمة العمل دون اتصال (تعمل على GitHub Pages فقط) */
try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && /github\.io$/.test(location.hostname)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { })); } catch (e) { }

/* النظام المحاسبي: زر يفتح رابط النظام السحابي. الرابط ثابت ولا يمكن تغييره من الواجهة */
(() => {
  const URL_ACC = 'https://uat-erp-app.asaspc.net/login';
  document.addEventListener('click', e => { const b = e.target.closest('[data-acc]'); if (!b) return; e.preventDefault(); const a = document.createElement('a'); a.href = URL_ACC; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.appendChild(a); a.click(); a.remove(); });
})();

/* عين إظهار كلمة المرور: العين المفتوحة تعني أن الكلمة ظاهرة، والمشطوبة تعني أنها مخفية */
(() => {
  const OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const SHUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A16.5 16.5 0 0 0 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  const addEyes = (root) => (root || document).querySelectorAll('input[type="password"]').forEach(inp => {
    if (inp.parentElement.classList.contains('pw')) return;
    const w = document.createElement('div'); w.className = 'pw'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pwe'; b.tabIndex = -1; b.setAttribute('aria-label', 'إظهار كلمة المرور'); b.innerHTML = SHUT; w.appendChild(b);
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = show ? OPEN : SHUT; b.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); });
  });
  addEyes();
  /* الخانات التي تُرسم لاحقًا (مثل دخول بوابة العميل) تأخذ العين تلقائيًا */
  try { let pend = false; new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; addEyes(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (_) { }
  /* عند إغلاق النافذة تعود الخانات مخفية */
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => d.querySelectorAll('.pw').forEach(w => { const i = w.querySelector('input'), b = w.querySelector('.pwe'); if (i.type !== 'password') { i.type = 'password'; b.innerHTML = SHUT; } })));
})();


/* طيّ الشريط الجانبي (الشاشات العريضة): يُحفظ اختيارك على هذا الجهاز */
(() => {
  const K = 'usool-side-c'; let on = false; try { on = localStorage.getItem(K) === '1'; } catch (_) { }
  const set = v => { on = v; document.body.classList.toggle('side-c', v); try { localStorage.setItem(K, v ? '1' : '0'); } catch (_) { } };
  document.body.classList.toggle('side-c', on);
  const t = document.getElementById('side-tg'), o = document.getElementById('side-open');
  if (t) t.addEventListener('click', () => set(true)); if (o) o.addEventListener('click', () => set(false));
})();
/* قفل المحور: السحب العمودي لا يحرّك الجدول يمينًا ويسارًا */
{ let tw = null, x0 = 0, sx = 0, sy = 0, lock = false;
  document.addEventListener('touchstart', e => { tw = e.target.closest && e.target.closest('.tw'); if (!tw) return; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; x0 = tw.scrollLeft; lock = false; }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => { if (!tw || lock) return; const t = e.touches[0], dx = Math.abs(t.clientX - sx), dy = Math.abs(t.clientY - sy); if (dy > 6 && dy > dx * 1.2) lock = true; }, { passive: true, capture: true });
  document.addEventListener('touchend', () => { setTimeout(() => { tw = null; lock = false; }, 350); }, { passive: true, capture: true });
  /* في iOS تغيير موضع التمرير أثناء اللمس يجعل العمود الثابت يختفي ثم يعود، فنترك التمرير الأصلي للنظام هناك */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!IOS) document.addEventListener('scroll', e => { if (tw && lock && e.target === tw && tw.scrollLeft !== x0) tw.scrollLeft = x0; }, { passive: true, capture: true }); }

