(() => {
  const Q = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* الواجهة الجديدة: تظهر لحساب المالك، ولأي حساب موظف منحه المالك صلاحية «الواجهة الجديدة» (perms.nx)؛ وبقية الحسابات ترى الواجهة المعتمدة */
  const mine = () => { try { return (!!window.__BW && !window.__CPM) || HIDE_ACC.includes(String((cloud && cloud.sess && cloud.sess.email) || '').toLowerCase()) || (!!(cloud && cloud.sess) && typeof ME !== 'undefined' && !!ME.perms && ME.perms.nx === true); } catch (_) { return false; } };
  const nxSync = () => { const on = mine(), c = document.documentElement.classList; if (c.contains('nx') !== on) { c.toggle('nx', on); if (!on) { const h = Q('#hub'); if (h) h.hidden = true; document.body.style.overflow = ''; } } };
  nxSync(); window.nxSync = nxSync; tickV(nxSync, 700);
  /* ---- مؤشر التحميل ---- */
  let oslN = 0, oslT = 0;
  window.osBusy = (label) => {
    let el = Q('#osl'); if (!el) { el = document.createElement('div'); el.id = 'osl'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    oslN++; clearTimeout(oslT);
    oslT = setTimeout(() => { if (!oslN || !document.documentElement.classList.contains('nx')) return; el.innerHTML = '<div class="bx"><div class="ldr">' + (typeof OSM === 'string' ? OSM : '') + '</div><b>' + esc(label || 'جارٍ التحميل') + '</b><small>لحظات ونكمل</small><div class="pg"><i></i></div></div>'; el.hidden = false; }, 280);
    let done = false; return () => { if (done) return; done = true; oslN = Math.max(0, oslN - 1); if (!oslN) { clearTimeout(oslT); el.hidden = true; } };
  };
  const wrap = (name, label) => { try { const f = window[name]; if (typeof f !== 'function') return; window[name] = async function () { const end = osBusy(label); try { return await f.apply(this, arguments); } finally { end(); } }; } catch (_) { } };
  wrap('addFiles', 'جارٍ قراءة الملف'); wrap('qImport', 'جارٍ قراءة الملف'); wrap('stkUpload', 'جارٍ رفع الملف'); wrap('vUpload', 'جارٍ رفع الملفات');
  /* ---- الصفحة الرئيسية ---- */
  let PM = false; /* PM: عرض مربعات بوابة الطلب بدل الأقسام الرئيسية */
  const live = () => {
    const out = [];
    if (PM) { document.querySelectorAll('#tabs > button:not(.portal-back)').forEach(b => { if (!b.hidden) out.push(b); }); return out; }
    document.querySelectorAll('#tabs > button').forEach(b => { if (b.hidden || b.offsetParent === null && !b.closest('#tabs')) return; out.push(b); });
    document.querySelectorAll('#portslot .portalb').forEach(b => { if (!b.hidden) out.push(b); });
    ['.sidebot [data-gov]', '.sidebot .accb'].forEach(s => { const b = Q(s); if (b && !b.hidden) out.push(b); });
    return out;
  };
  const labelOf = b => { const c = b.cloneNode(true); c.querySelectorAll('svg,.n,.ordn,i').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const sig = () => live().map(labelOf).join('|') + '#' + (Q('#gear') && !Q('#gear').hidden ? 1 : 0);
  const MOB = () => matchMedia('(max-width:700px)').matches;
  let cur = '';
  function build() {
    const h = Q('#hub'); if (!h) return; const bs = live(); cur = sig(); const vis = !h.hidden; /* إعادة رسم المربعات والمركز ظاهر (رجوع أو تحديث بيانات) تكون فورية بلا دخول متدرّج فلا تفرغ الشاشة */
    const logo = Q('.side .brand'); 
    h.innerHTML = '<div class="hb-top"><div class="lg">' + (logo ? logo.innerHTML : '') + '</div><div class="hb-bt">' + (PM ? '<button type="button" class="hb-x" data-hb="home">العودة إلى الرئيسية</button>' : '') + [['thm-b', 'الوضع'], ['dlb', 'التنزيلات'], ['gear', 'الإعدادات'], ['helpb', 'المساعدة']].map(([id, t]) => { const o = Q('#' + id); if (!o || o.hidden) return ''; const ic = o.querySelector('svg'); return '<button type="button" class="hb-ib" data-hp="' + id + '" title="' + t + '" aria-label="' + t + '">' + (ic ? ic.outerHTML : t) + '</button>'; }).join('') + '</div></div>'
      + (PM ? (isAsasP(page) ? '<div class="hb-h"><h1>مركز <b>العمليات</b></h1><p>اختر ما تريد متابعته.</p></div>' : '<div class="hb-h"><h1>بوابة <b>الطلب الإلكتروني</b></h1><p>اختر ما تريد متابعته.</p></div>') : '<div class="hb-h"><h1>أهلًا بك في <b>' + (coIsDef(CO) && !window.__BW ? 'أصول' : esc(CO.pub)) + '</b></h1><p>اختر القسم الذي تريد العمل فيه.</p></div>') + '<div class="hb-g' + (PM ? ' pm' : '') + '">'
      + bs.map((b, i) => { const n = (b.querySelector('.n') || {}).textContent, ic = b.querySelector('svg'); const alt = false, pvw = b.matches('[data-pvw]'), asx = b.matches('.asasb') || ASAS_PAGES.includes(b.dataset.page), por = !asx && (PM || b.matches('.portalb')) && !pvw, acc = b.matches('.accb'), gov = b.matches('[data-gov]');
        return '<button type="button" class="hb-t' + (alt ? ' alt' : '') + (acc ? ' acc' : '') + (asx ? ' asx' : '') + (gov ? ' gov' : '') + (pvw ? ' pvw' : '') + (por ? ' por' : '') + '" style="--d:' + (120 + i * 55) + 'ms" data-hi="' + i + '"><span class="hb-i">' + (ic ? ic.outerHTML : '') + '</span><span class="hb-n">' + esc(labelOf(b)) + '</span>' + (n !== undefined && n !== '' ? '<span class="hb-c"><i>' + esc(n) + '</i>عنصر</span>' : '') + '</button>'; }).join('') + '</div>';
    h._bs = bs; h.classList.toggle('hb-q', vis);
    if (PM) { const pv = h.querySelector('.hb-t.pvw'); if (pv && pv.parentNode) { pv.parentNode.appendChild(pv); pv.parentNode.querySelectorAll('.hb-t').forEach((t, k) => t.style.setProperty('--d', (120 + k * 55) + 'ms')); } } /* بعد نقل المعاينة للآخر يُعاد ترتيب تأخير الظهور فتدخل آخر بطاقة */ /* المعاينة بطاقة عادية في آخر الشبكة */
    /* الجوال: قائمة صفوف مرتبة في مجموعات (يوميًا / إدارة / أنظمة) بدل شبكة المربعات المستعملة في اللابتوب */
    try {
      const g = h.querySelector('.hb-g'); h.classList.toggle('mob', MOB());
      if (g && MOB() && !PM) {
        const tiles = [...g.querySelectorAll('.hb-t')], nm = t => (t.querySelector('.hb-n') || {}).textContent || '';
        const rank = ['المقارنة', 'عروضي', 'عرض سعر', 'عروض الأسعار والحجوزات', 'العروض السابقة'], mng = ['الملفات', 'المخزون'];
        const sys = t => t.classList.contains('por') || t.classList.contains('asx') || t.classList.contains('gov') || t.classList.contains('acc');
        const sysOrd = t => t.classList.contains('por') ? 0 : t.classList.contains('asx') ? 1 : t.classList.contains('gov') ? 2 : 3;
        const A = tiles.filter(t => !sys(t) && !mng.includes(nm(t).trim())).sort((a, b) => { const x = rank.indexOf(nm(a).trim()), y = rank.indexOf(nm(b).trim()); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); });
        const B = tiles.filter(t => !sys(t) && mng.includes(nm(t).trim())).sort((a, b) => mng.indexOf(nm(a).trim()) - mng.indexOf(nm(b).trim()));
        const C = tiles.filter(sys).sort((a, b) => sysOrd(a) - sysOrd(b));
        g.innerHTML = ''; g.classList.add('mob');
        [['العمل اليومي', A], ['الإدارة', B], ['الأنظمة', C]].forEach(([t, L]) => { if (!L.length) return; const hd = document.createElement('div'); hd.className = 'hb-sec'; hd.dataset.s = t; hd.setAttribute('role', 'button'); hd.tabIndex = 0; const op = !(window.__hbc || (window.__hbc = new Set())).has(t); hd.setAttribute('aria-expanded', op ? 'true' : 'false'); hd.innerHTML = '<span>' + t + '</span><i class="hb-ar" aria-hidden="true">▾</i>'; g.appendChild(hd); L.forEach(x => { x.dataset.s = t; if (!op) x.hidden = true; g.appendChild(x); }); });
      }
    } catch (_) { }
    try { fitLast(); } catch (_) { } /* يُحسب تمدد آخر مربع فور الرسم فلا يظهر صغيرًا ثم يتسع */
  }
  function show(portal) { if (window.__bwTourOn) return; if (!mine()) return; nxSync(); PM = !!portal; let h = Q('#hub'); if (!h) { h = document.createElement('div'); h.id = 'hub'; h.hidden = true; document.body.appendChild(h);
      h.addEventListener('click', ev => { const t = ev.target.closest('[data-hi]'); if (t) { go(h._bs[+t.dataset.hi], t); return; } const hp = ev.target.closest('[data-hp]'); if (hp) { const o = Q('#' + hp.dataset.hp); if (o) { o.click(); setTimeout(() => { const hb = Q('#hub'); if (hb && !hb.hidden && hp.dataset.hp === 'thm-b') { const y = hb.scrollTop; build(); hb.scrollTop = y; } }, 120); } return; } if (ev.target.closest('[data-hb="close"]')) hide(); else if (ev.target.closest('[data-hb="home"]')) { const b = Q('#tabs .portal-back'); if (b) b.click(); else show(false); /* تبقى المربعات ظاهرة أثناء الانتقال فلا تلمع صفحة المقارنة */ } }); }
    build(); h.hidden = false; h.scrollTop = 0; document.body.style.overflow = 'hidden'; try { fitLast(); } catch (_) { } }
  function hide() { const h = Q('#hub'); if (h) h.hidden = true; document.body.style.overflow = ''; }
  window.hubShow = show;
  /* العودة من داخل البوابة: تظهر مربعات الصفحة الرئيسية فورًا، ثم يُرسم الانتقال خلفها فلا تبقى شاشة فارغة ولا تجمّد */
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.portal-back'); if (!b || window.__pbGo) return; ev.stopImmediatePropagation(); ev.preventDefault();
    /* الرئيسية تظهر فورًا، لكن مربعاتها تُرسم من أزرار القسم الذي ما زلنا فيه فتبدو خاطئة: تُخفى الشبكة حتى ينتهي الانتقال ثم تُعاد رسمها من أزرار الرئيسية الصحيحة فور وصولها */
    try { show(false); const g = Q('#hub .hb-g'); if (g) g.style.visibility = 'hidden'; } catch (_) { }
    const fix = () => { const h = Q('#hub'); if (!h || h.hidden) return; if (sig() !== cur) { const y = h.scrollTop; build(); h.scrollTop = y; } };
    requestAnimationFrame(() => setTimeout(() => { window.__pbGo = true; try { b.click(); } finally { window.__pbGo = false; } fix(); setTimeout(fix, 120); setTimeout(fix, 400); setTimeout(() => { const g = Q('#hub .hb-g'); if (g) g.style.visibility = ''; }, 700); }, 30)); }, true);
  /* شريحة القسم الحالي: يهبط عليها المربع بعد الضغط، وتبقى أعلى يمين الصفحة وبالضغط عليها نعود إلى المربعات */
  let CHIP = { key: '', busy: false };
  const chipEl = () => { let c = Q('#nxchip'); if (!c) { c = document.createElement('button'); c.id = 'nxchip'; c.type = 'button'; c.hidden = true; c.setAttribute('aria-label', 'العودة إلى الأقسام');
      c.addEventListener('click', () => { let p = false; try { p = typeof isPortal === 'function' && isPortal(page); } catch (_) { } show(p); }); (Q('.main') || document.body).appendChild(c); } return c; };
  const chipFill = (c, name, icon) => { c.innerHTML = '<span class="ci">' + (icon || '') + '</span><b>' + esc(name) + '</b>'; };
  function chipSync() {
    if (CHIP.busy) return;
    const c = chipEl(), h = Q('#hub'); if (!mine() || (h && !h.hidden) || CHIP.busy) { if (!CHIP.busy) c.hidden = true; return; }
    const on = Q('#tabs > button.on:not(.portal-back)'); if (!on) { return; } const name = labelOf(on), ic = on.querySelector('svg'), key = name;
    if (key !== CHIP.key || c.hidden) { CHIP.key = key; chipFill(c, name, ic ? ic.outerHTML : ''); } c.hidden = false;
  }
  /* عناوين بوابة الطلب: تُعرض متجاورة، وبالضغط على عنوان تظهر أقسامه تحتها في صف ثانٍ */
  let GOPEN = null, GLASTON = null;
  function groupSync(force) {
    if (CHIP.busy && force !== true) return;
    const t = Q('#tabs'); if (!t) return; const hs = [...t.querySelectorAll(':scope > .portal-h')];
    if (!mine() || !hs.length) { if (t.dataset.gset) { delete t.dataset.gset; t.querySelectorAll('[data-g]').forEach(b => b.removeAttribute('data-g')); } GOPEN = null; GLASTON = null; return; }
    let g = -1, onG = null;
    [...t.children].forEach(el => { if (el.classList.contains('portal-h')) { g++; if (el.dataset.gh !== String(g)) el.dataset.gh = g; return; } if (el.classList.contains('portal-back')) return; if (g < 0) return; if (el.dataset.g !== String(g)) el.dataset.g = g; if (el.classList.contains('on')) onG = g; });
    if (onG !== null && onG !== GLASTON) { GLASTON = onG; GOPEN = onG; }
    if (GOPEN === null) GOPEN = 0;
    if (t.dataset.gset !== String(GOPEN)) t.dataset.gset = GOPEN;
  }
  tickV(groupSync, 150);
  /* عند إعادة رسم الأزرار تُجمَّع المجموعات فورًا قبل الرسم، فلا يظهر صف الأزرار كاملًا لحظة الانتقال */
  try { const tb = Q('#tabs'); if (tb) new MutationObserver(() => { try { groupSync(); } catch (_) { } }).observe(tb, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (_) { }
  document.addEventListener('click', ev => { const h = ev.target.closest('#tabs > .portal-h'); if (!h || !mine()) return; ev.stopPropagation(); GOPEN = +h.dataset.gh; groupSync(); }, true);
  /* إن بقي مربع وحيد في آخر صف يتحول إلى مستطيل بعرض الصف */
  function fitLast() { if (CHIP.busy) return; const g = Q('#hub .hb-g'); if (!g) return; const ts = [...g.querySelectorAll('.hb-t:not(.acc)')]; ts.forEach(t => t.classList.remove('hb-last')); if (ts.length < 2) return; const t0 = ts[0].offsetTop; let cols = 0; ts.forEach(t => { if (t.offsetTop === t0) cols++; }); if (cols > 1 && ts.length % cols === 1) ts[ts.length - 1].classList.add('hb-last'); }
  tickV(fitLast, 300); addEventListener('resize', fitLast);
  tickV(chipSync, 350);
  /* الطبقة تبدأ بحجم المربع ثم تكبر، فيبقى ما حولها مكشوفًا: نوقف أي ضغطة من المستخدم ما دام الانتقال قائمًا */
  addEventListener('click', ev => { if (ev.isTrusted && Q('#nxfl')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  function go(btn, tile) {
    /* انتقال قائم: لا يبدأ غيره، والطبقة تحجب اللمس عمّا خلفها */
    if (!btn || Q('#nxfl')) return; const name = labelOf(btn), ic = btn.querySelector('svg'), icon = ic ? ic.outerHTML : '';
    /* الأزرار تُعاد رسمها بعد وصول البيانات، فالزر المحفوظ قد يكون قد انفصل: نبحث عن زر القسم نفسه الحاضر الآن، وإلا ضغطنا زرًا ميتًا وبقينا في المقارنة */
    const open = () => { try { let b = btn; if (!b.isConnected) { const f = live().find(x => labelOf(x) === name); if (f) b = f; } b.click(); } catch (_) { } };
    const h = Q('#hub');
    if (REDUCE || !Element.prototype.animate) { hide(); open(); return; }
    CHIP.busy = true;
    const r = tile.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const hi = tile.querySelector('.hb-i'); const ac = hi ? getComputedStyle(hi).backgroundColor : '#C6453D';
    const fg = hi ? getComputedStyle(hi).color : '#fff';
    const fl = document.createElement('div'); fl.id = 'nxfl';
    fl.style.setProperty('--ac', ac); fl.style.setProperty('--fg', fg);
    fl.innerHTML = '<div class="fx"><span class="fi">' + icon + '</span><b>' + esc(name) + '</b></div>';
    document.body.appendChild(fl);
    /* احتياط: لو تعطلت الحركة لا تبقى الطبقة تحجب الشاشة */
    setTimeout(() => { if (fl.isConnected) { fl.remove(); CHIP.busy = false; } }, 3000);
    const from = 'inset(' + r.top + 'px ' + (W - r.right) + 'px ' + (H - r.bottom) + 'px ' + r.left + 'px round 24px 24px 24px 6px)', to = 'inset(0px 0px 0px 0px round 0px)';
    /* ينفتح القسم من موضع المربع نفسه ليغمر الشاشة: حركة بالقص فقط دون تحريك عناصر ثقيلة */
    const ex = fl.animate([{ clipPath: from }, { clipPath: to }], { duration: 560, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'forwards' });
    const fx = fl.querySelector('.fx');
    fx.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(.7)', offset: .3 }, { opacity: 1, transform: 'scale(1)' }], { duration: 560, easing: 'ease-out', fill: 'forwards' });
    h.animate([{ transform: 'scale(1)', filter: 'none' }, { transform: 'scale(.97)', filter: 'none' }], { duration: 560, easing: 'ease-in', fill: 'forwards' });
    ex.onfinish = () => {
      hide(); open(); h.getAnimations().forEach(a => a.cancel());
      /* عند الدخول إلى بوابة من خارجها فقط (لا عند فتح قسم من مربعات بوابة ظاهرة) تُعرض مربعاتها فورًا تحت الطبقة، فلا تلمع صفحة القسم الافتتاحي (المخزون) لحظة قبل أن يلتقطها فاحص الدخول الدوري */
      try { if (!wasP && typeof isPortal === 'function' && isPortal(page) && Q('#tabs .portal-h')) { show(true); wasP = true; } } catch (_) { }
      /* الطبقة ما زالت تغطي الشاشة: نرتّب مجموعات شريط الأقسام الآن، فلا يقفز الشريط بعد انكشاف الصفحة */
      try { groupSync(true); let gn = 0; const gv = setInterval(() => { try { groupSync(true); } catch (_) { } if (++gn > 14) clearInterval(gv); }, 60); } catch (_) { }
      const root = document.documentElement; root.classList.add('nxin');
      setTimeout(() => {
        fx.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
        const out = fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, delay: 80, easing: 'ease-out', fill: 'forwards' });
        out.onfinish = () => { fl.remove(); CHIP.busy = false; };
        btn.animate([{ boxShadow: '0 0 0 0 rgba(228,101,93,.8)' }, { boxShadow: '0 0 0 12px rgba(228,101,93,0)' }], { duration: 600, delay: 200, easing: 'ease-out' });
        setTimeout(() => root.classList.remove('nxin'), 1100);
      }, 90);
    };
  }
  /* ---- التشغيل: تظهر الرئيسية عند فتح التطبيق، وبالضغط على الشعار في أي وقت ---- */
  document.addEventListener('click', ev => { if (!mine()) return; if (ev.target.closest('.side .brand')) { let p = false; try { p = typeof isPortal === 'function' && isPortal(page) && !!Q('#tabs .portal-h'); } catch (_) { } show(p); } });
  setInterval(() => { const h1 = Q('#hub'); if (h1 && !h1.hidden && !document.documentElement.classList.contains('nx')) { h1.hidden = true; document.body.style.overflow = ''; } }, 300);
  setInterval(() => { const h0 = Q('#hub'); if ((!h0 || h0.hidden) && document.body.style.overflow === 'hidden' && !document.querySelector('.ov.on,dialog[open],[data-lock]')) document.body.style.overflow = ''; }, 500);
  setInterval(() => { const h = Q('#hub'); if (h && !h.hidden && sig() !== cur) { const y = h.scrollTop; build(); h.scrollTop = y; } }, 800);
  /* مربعات البوابة ومركز العمليات تُضاف إلى الشريط الجانبي بعد وصول صلاحيات الحساب: نراقب الشريط فتظهر البطاقات فور إضافتها بدل انتظار الفحص الدوري */
  try { let raf = 0; const sync = () => { raf = 0; const h = Q('#hub'); if (h && !h.hidden && sig() !== cur) { const y = h.scrollTop; build(); h.scrollTop = y; } };
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(sync); });
    ['#tabs', '#portslot', '.sidebot'].forEach(q => { const el = Q(q); if (el) mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] }); }); } catch (_) { }
  /* الدخول إلى بوابة الطلب (من الرئيسية أو الشريط الجانبي) يفتح مربعات البوابة */
  let wasP = false; setInterval(() => { if (!mine()) { wasP = false; return; } let inP = false; try { inP = typeof isPortal === 'function' && isPortal(page); } catch (_) { }
    if (inP && !wasP) { const h = Q('#hub'); if (Q('#tabs .portal-h') && !(Q('#hfx') && !Q('#hfx').hidden && false)) { show(true); } }
    if (inP !== wasP && (!inP || Q('#tabs .portal-h'))) wasP = inP; }, 350);
  /* حارس الشاشة الفارغة: إن بقي الشريط خاليًا (توقف الرسم أثناء التشغيل) يُعاد رسم الصفحة تلقائيًا، وإن فشل ظهر سبب الخلل بدل شاشة فارغة */
  let blk = 0; setInterval(() => { try {
    const h = Q('#hub'); if (mine() && !CHIP.busy && h && !h.hidden && !document.hidden && !h.querySelector('.hb-t')) { if (++blk >= 3) { blk = 0; build(); } return; }
    if (!mine() || CHIP.busy || (h && !h.hidden) || document.hidden || document.querySelector('dialog[open]')) { blk = 0; return; }
    const t = Q('#tabs'); if (t && t.querySelector('button')) { blk = 0; return; }
    if (++blk < 3) return; blk = 0;
    try { render(); } catch (e) { const m = String((e && e.message) || e).slice(0, 160), hs = Q('#hist'); if (hs) { hs.hidden = false; hs.innerHTML = '<div class="drop"><h2>تعذّر عرض الصفحة</h2><p class="note" dir="ltr" style="text-align:center">' + esc(m) + '</p><button class="btn primary" onclick="location.reload()">إعادة التحميل</button></div>'; } }
  } catch (_) { } }, 1500);
  let pq = false; document.addEventListener('click', ev => { pq = !!(ev.isTrusted && ev.target.closest && ev.target.closest('#portslot .portalb')); }, true);
  document.addEventListener('click', ev => { if (!pq || !mine()) return; pq = false; try { if (isPortal(page) && Q('#tabs .portal-h')) { show(true); wasP = true; } } catch (_) { } });
  let tries = 0; const boot = setInterval(() => { tries++; if (tries > 400) { clearInterval(boot); return; } if (!mine()) return;
    if (Q('dialog[open]') || !Q('#tabs > button') || document.documentElement.classList.contains('recovmode')) return;
    if (!live().length) return; clearInterval(boot);
    try { if (typeof cpOn === 'function' && cpOn()) return; } catch (_) { }
    if (/(^|[#&])(nissan|toyota|all|history|mine|quote|vault|stock|orders)/.test(location.hash)) return; show(); }, 100);
})();
