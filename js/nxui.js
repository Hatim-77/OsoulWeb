/* ===== عناصر الإدخال بهوية التطبيق: تُحوَّل تلقائيًا كل خانة تاريخ وقائمة منسدلة ولون واقتراحات كتابة ===== */
(function () {
  if (window.__nxui) return; window.__nxui = 1;
  const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const WD = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const p2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => y + '-' + p2(m + 1) + '-' + p2(d);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fire = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const titleOf = el => el.getAttribute('aria-label') || (el.id && (document.querySelector('label[for="' + el.id + '"]') || {}).textContent) || ((el.closest('label') || {}).querySelector && (el.closest('label').querySelector('span') || {}).textContent) || '';
  function dlg(html, onClick) {
    const d = document.createElement('dialog'); d.className = 'nxp'; d.innerHTML = html; document.body.appendChild(d);
    const end = () => { try { d.close(); } catch (_) { } d.remove(); };
    d.addEventListener('cancel', e => { e.preventDefault(); end(); });
    d.addEventListener('click', e => { if (e.target === d) return end(); const t = e.target.closest('[data-nx]'); if (t) { e.stopPropagation(); onClick(t, end, d); } });
    d.showModal(); return { d, end };
  }
  /* ---- التاريخ ---- */
  function openDate(inp) {
    const cur = /^\d{4}-\d\d-\d\d$/.test(inp.value) ? new Date(inp.value + 'T00:00:00') : new Date(), now = new Date(), tod = iso(now.getFullYear(), now.getMonth(), now.getDate());
    let y = cur.getFullYear(), m = cur.getMonth(), mode = 'd'; const min = inp.min || '', max = inp.max || '';
    const ok = v => (!min || v >= min) && (!max || v <= max);
    const draw = () => {
      const first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(); let b = '';
      if (mode === 'd') {
        b = '<div class="nxw">' + WD.map(w => '<span>' + w + '</span>').join('') + '</div><div class="nxd">' + '<i></i>'.repeat(first) + Array.from({ length: n }, (_, i) => { const v = iso(y, m, i + 1); return '<button type="button" data-nx="day" data-v="' + v + '"' + (v === inp.value ? ' class="on"' : v === tod ? ' class="td"' : '') + (ok(v) ? '' : ' disabled') + '>' + (i + 1) + '</button>'; }).join('') + '</div>';
      } else b = '<div class="nxm">' + MON.map((t, i) => '<button type="button" data-nx="mon" data-i="' + i + '"' + (i === m ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>';
      h.d.querySelector('.nxb').innerHTML = b;
      h.d.querySelector('.nxt').textContent = mode === 'd' ? MON[m] + ' ' + y : y;
    };
    const step = k => { if (mode === 'd') { m += k; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } } else y += k; draw(); };
    const h = dlg('<div class="nxh"><button type="button" class="nxa" data-nx="prev" aria-label="السابق">›</button><button type="button" class="nxt" data-nx="mode"></button><button type="button" class="nxa" data-nx="next" aria-label="التالي">‹</button></div><div class="nxb"></div><div class="nxf"><button type="button" class="btn" data-nx="today">اليوم</button>' + (inp.required ? '' : '<button type="button" class="btn" data-nx="clear">مسح</button>') + '<button type="button" class="btn" data-nx="x">إغلاق</button></div>', (t, end) => {
      const a = t.dataset.nx;
      if (a === 'x') return end(); if (a === 'prev') return step(-1); if (a === 'next') return step(1);
      if (a === 'mode') { mode = mode === 'd' ? 'm' : 'd'; return draw(); }
      if (a === 'mon') { m = +t.dataset.i; mode = 'd'; return draw(); }
      const set = v => { inp.value = v; fire(inp); end(); };
      if (a === 'day') set(t.dataset.v); else if (a === 'today') { if (ok(tod)) set(tod); } else if (a === 'clear') set('');
    });
    draw();
  }
  function fixDate(i) {
    if (i.dataset.nxd) return; i.dataset.nxd = '1'; const v = i.value; i.type = 'text'; i.value = v; i.readOnly = true;
    i.setAttribute('inputmode', 'none'); i.setAttribute('autocomplete', 'off'); i.classList.add('nx-dt'); if (!i.placeholder) i.placeholder = 'اختر التاريخ';
  }
  /* ---- اللون ---- */
  const PAL = ['#C52B22', '#D6382F', '#EC4A40', '#E8833A', '#D2A347', '#E6C84A', '#5FA05B', '#2E8B6F', '#3E8E96', '#3A6FBF', '#4DA3FF', '#7468B0', '#8E5BB5', '#C45A93', '#6E6866', '#8A8F95', '#15181C', '#FFFFFF'];
  function openColor(inp) {
    let v = (inp.value || '#000000').toUpperCase();
    const h = dlg('<div class="nxh"><b>' + esc(titleOf(inp) || 'اختيار اللون') + '</b></div><div class="nxb"><div class="nxc">' + PAL.map(c => '<button type="button" data-nx="sw" data-c="' + c + '" style="background:' + c + ';border-color:' + (c === v ? 'var(--ink)' : 'var(--line)') + '" aria-label="' + c + '"></button>').join('') + '</div><div class="nxx"><i></i><input type="text" maxlength="7" dir="ltr" autocomplete="off" value="' + v + '"></div></div><div class="nxf"><button type="button" class="btn" data-nx="x">إغلاق</button><button type="button" class="btn primary" data-nx="ok">تم</button></div>', (t, end) => {
      const a = t.dataset.nx; if (a === 'x') return end();
      if (a === 'sw') { v = t.dataset.c; hx.value = v; pv(); return; }
      if (a === 'ok') { if (/^#[0-9A-F]{6}$/.test(v)) { inp.value = v.toLowerCase(); fire(inp); } end(); }
    });
    const hx = h.d.querySelector('.nxx input'), sw = h.d.querySelector('.nxx i'), pv = () => { if (/^#[0-9A-F]{6}$/.test(v)) sw.style.background = v; };
    hx.addEventListener('input', () => { let x = hx.value.trim().toUpperCase(); if (x && x[0] !== '#') x = '#' + x; v = x; pv(); }); pv();
  }
  /* ---- اقتراحات الكتابة (بدل datalist) ---- */
  function fixList(i) {
    const id = i.getAttribute('list'); if (!id || i.dataset.nxl) return; i.dataset.nxl = id; i.removeAttribute('list');
    const show = () => {
      let b = i.nextElementSibling; if (b && !b.classList.contains('nx-sg')) b = null;
      const l = document.getElementById(id), w = i.value.trim().toLowerCase(), v = l ? [...l.options].map(o => o.value).filter(x => x && x.toLowerCase().includes(w) && x.toLowerCase() !== w).slice(0, 30) : [];
      if (!v.length) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('div'); b.className = 'nx-sg'; i.after(b); }
      b.innerHTML = v.map(x => '<button type="button" tabindex="-1">' + esc(x) + '</button>').join('');
      b.onmousedown = b.ontouchstart = e => { const t = e.target.closest('button'); if (!t) return; e.preventDefault(); i.value = t.textContent; b.remove(); fire(i); };
    };
    i.addEventListener('focus', show); i.addEventListener('input', show); i.addEventListener('blur', () => setTimeout(() => { const b = i.nextElementSibling; if (b && b.classList.contains('nx-sg')) b.remove(); }, 200));
  }
  /* ---- التقاط النقر ---- */
  const inR = (e, r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('dialog.nxp')) return;
    const c = e.target.closest && e.target.closest('input[type=color]'); if (c && !c.disabled) { e.preventDefault(); return openColor(c); }
    const d = e.target.closest && e.target.closest('input.nx-dt'); if (d && !d.disabled) { e.preventDefault(); return openDate(d); }
    const t = e.target, S = [...document.querySelectorAll('select:not([data-native]):not([multiple]):not([disabled])')].filter(s => { if (s.size > 1) return false; const r = s.getBoundingClientRect(); return r.width > 0 && r.height > 0 && inR(e, r) && (t === s || t.contains(s) || s.parentElement === t || s.parentElement.contains(t)); });
    if (S.length && window.__sxToggle) { e.preventDefault(); e.stopPropagation(); window.__sxToggle(S[S.length - 1]); }
  }, true);
  document.addEventListener('keydown', e => { const d = e.target.classList && e.target.classList.contains('nx-dt') ? e.target : null; if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDate(d); } });
  /* ---- تحويل العناصر القائمة والتي تُضاف لاحقًا ---- */
  const scan = () => { document.querySelectorAll('input[type=date]').forEach(fixDate); document.querySelectorAll('input[list]').forEach(fixList); };
  let q = 0; const sched = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; scan(); }); };
  new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true }); scan();
})();
