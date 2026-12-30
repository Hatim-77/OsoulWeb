'use strict';
/* ===== كتابة أوراق A4 في ملف PDF نصًا حقيقيًا بدل تصويرها =====
   المتصفح يرتّب الورقة، ونقرأ منه موضع كل كلمة وخلية ونكتبها في الملف مباشرة: أسرع كثيرًا، والملف أصغر، والخط واضح مهما كُبّر.
   ما فيه رسوم (الترويسة والذيل والشعارات) يُصوَّر مرة واحدة لكل شكل ويُعاد استعماله في كل الأوراق. وإن تعذّر شيء يعود البرنامج إلى التصوير (appPdfPages) */
const PT = { snap: new Map(), run: /[\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC][\u0621-\u065F\u0670\u067E\u0686\u0698\u06A9\u06AF\u06CC]*|[A-Za-z]+|\d+(?:[.,:\/]\d+)*|[^\s]/g, code: /[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+|[A-Za-z]+\d[A-Za-z0-9]*/y };
/* أشكال الحرف العربي: [منفصل، نهائي، ابتدائي، وسطي]؛ وما له شكلان لا يتصل بما بعده */
const PT_FORM = (() => {
  const m = {}, put = (ch, c, n) => { m[ch] = Array.from({ length: n }, (_, i) => String.fromCharCode(c + i)); }; let c = 0xFE80;
  for (const [ch, n] of 'ء1آ2أ2ؤ2إ2ئ4ا2ب4ة2ت4ث4ج4ح4خ4د2ذ2ر2ز2س4ش4ص4ض4ط4ظ4ع4غ4ف4ق4ك4ل4م4ن4ه4و2ى2ي4'.match(/../g)) { put(ch, c, +n); c += +n; }
  put('پ', 0xFB56, 4); put('چ', 0xFB7A, 4); put('ژ', 0xFB8A, 2); put('ک', 0xFB8E, 4); put('گ', 0xFB92, 4); put('ی', 0xFBFC, 4); return m;
})();
const PT_LA = { 'آ': 0xFEF5, 'أ': 0xFEF7, 'إ': 0xFEF9, 'ا': 0xFEFB };
/* كلمة عربية بأشكالها المتصلة ومقلوبة لترتيب الكتابة في الملف. null إن كان فيها ما لا نعرفه (تشكيل مثلًا) */
function ptShape(w) {
  const ch = [...w]; if (ch.some(x => !PT_FORM[x])) return null; let out = '', prev = false;
  for (let i = 0; i < ch.length; i++) {
    const f = PT_FORM[ch[i]], nx = ch[i + 1];
    if (ch[i] === 'ل' && PT_LA[nx]) { out += String.fromCharCode(PT_LA[nx] + (prev ? 1 : 0)); prev = false; i++; continue; }
    const jn = f.length === 4 && nx && PT_FORM[nx].length > 1; out += f.length === 1 ? f[0] : f[(prev ? 1 : 0) + (jn ? 2 : 0)]; prev = !!jn;
  }
  const L = window.PDF_FONT.lig; let r = '';
  for (let i = 0; i < out.length;) { let k = Math.min(4, out.length - i); while (k > 1 && !L[out.substr(i, k)]) k--; r += k > 1 ? L[out.substr(i, k)] : out[i]; i += k; }
  return [...r].reverse().join('');
}
async function ptLibs() {
  if (!window.PDF_FONT) await pdfLoad(['js/15-pdf-font.js']); await pdfLibs(); if (document.fonts && document.fonts.ready) await document.fonts.ready;
}
/* النص مرتب للعرض مسبقًا، فلا تعيد المكتبة ترتيبه */
const PT_VIS = { isInputVisual: true, isOutputVisual: true };
const ptRgb = c => { const m = String(c).match(/[\d.]+/g); return m && !(m.length > 3 && +m[3] === 0) ? m.slice(0, 3).map(Number) : null; };
/* عنصر لا يُكتب نصًا: رسم أو تدرّج أو ظل */
const ptArt = (el, cs) => /^(svg|img|canvas)$/i.test(el.tagName) || cs.backgroundImage !== 'none';
async function ptSnap(el, page) {
  const r = el.getBoundingClientRect(), k = Math.round(r.width) + 'x' + Math.round(r.height) + el.outerHTML; let s = PT.snap.get(k);
  if (!s) {
    const cv = await html2canvas(el, { scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false, scrollX: 0, scrollY: 0, windowWidth: 1400, ignoreElements: pdfSkip(page), onclone: d => pdfCloneClean(d) });
    s = { u: cv.toDataURL('image/jpeg', .9), a: 's' + PT.snap.size + Date.now() }; if (PT.snap.size > 30) PT.snap.clear(); PT.snap.set(k, s);
  }
  return s;
}
/* title: عنوان الملف. nodes: أوراق A4 معروضة. snap: ما يُصوَّر كاملًا (ترويسة وذيل). tick: للتقدّم ولترك الواجهة تستجيب */
async function pdfText(nodes, { land = false, snap = '', tick = null, title = '' } = {}) {
  await ptLibs(); const F = window.PDF_FONT, doc = new window.jspdf.jsPDF({ unit: 'px', hotfixes: ['px_scaling'], format: 'a4', orientation: land ? 'landscape' : 'portrait', compress: true, putOnlyUsedFonts: true }); if (title) doc.setProperties({ title }); /* ما يعرضه قارئ PDF اسمًا للملف */
  /* المكتبة تعيد تشكيل العربية بنفسها فتُفسد ما شكّلناه (صالح ← صلاح): يُوقف ذلك لهذا الملف */
  { const ev = doc.internal.events, tp = ev.getTopics().preProcessText || {}; Object.keys(tp).forEach(k => ev.unsubscribe(k)); }
  for (const s of ['ar', 'la']) for (const w of ['4', '7', '8']) { doc.addFileToVFS(s + w + '.ttf', F[s + w]); doc.addFont(s + w + '.ttf', s + w, 'normal'); }
  const cx = document.createElement('canvas').getContext('2d'), asc = new Map(), wid = new Map(), rg = document.createRange(), pw = doc.internal.pageSize.getWidth();
  for (let n = 0; n < nodes.length; n++) {
    if (n) doc.addPage(); if (tick && n % 4 === 0) { tick(n); await new Promise(r => setTimeout(r)); }
    const pg = nodes[n], o = pg.getBoundingClientRect(), Z = pw / o.width, X = x => (x - o.left) * Z, Y = y => (y - o.top) * Z, shots = [];
    const fill = c => doc.setFillColor(c[0], c[1], c[2]), words = [];
    const walk = el => {
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = el.getBoundingClientRect();
      if (el !== pg && ((snap && el.matches(snap)) || ptArt(el, cs))) { if (r.width > 0 && r.height > 0) shots.push([el, r]); return; }
      const bg = el !== pg && ptRgb(cs.backgroundColor), B = ['Top', 'Right', 'Bottom', 'Left'].map(s => cs['border' + s + 'Style'] !== 'none' && parseFloat(cs['border' + s + 'Width']) || 0), rd = cs.borderRadius.includes('%') ? Math.min(r.width, r.height) / 2 : parseFloat(cs.borderTopLeftRadius) || 0;
      if (r.width > 0 && r.height > 0) {
        if (rd > 0 && (bg || B[0])) { if (bg) fill(bg); if (B[0]) { const c = ptRgb(cs.borderTopColor) || [0, 0, 0]; doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(B[0] * Z); } doc.roundedRect(X(r.left) + B[0] * Z / 2, Y(r.top) + B[0] * Z / 2, (r.width - B[0]) * Z, (r.height - B[0]) * Z, rd * Z, rd * Z, bg && B[0] ? 'FD' : bg ? 'F' : 'S'); }
        else {
          /* زيادة طفيفة في العرض تمنع خطًا أبيض بين الخلايا المتجاورة */
          if (bg && !(bg[0] === 255 && bg[1] === 255 && bg[2] === 255 && el.tagName === 'TABLE')) { fill(bg); doc.rect(X(r.left), Y(r.top), r.width * Z + (/^T[DH]$/.test(el.tagName) ? .4 : 0), r.height * Z, 'F'); }
          B.forEach((b, i) => { const c = b && ptRgb(cs['border' + ['Top', 'Right', 'Bottom', 'Left'][i] + 'Color']); if (!c) return; fill(c); i % 2 ? doc.rect(X(i === 1 ? r.right - b : r.left), Y(r.top), b * Z, r.height * Z, 'F') : doc.rect(X(r.left), Y(i ? r.bottom - b : r.top), r.width * Z, b * Z, 'F'); });
        }
      }
      for (const c of el.childNodes) { if (c.nodeType === 1) walk(c); else if (c.nodeType === 3 && c.data.trim()) text(c, cs); }
    };
    const text = (t, cs) => {
      const fs = parseFloat(cs.fontSize), w = +cs.fontWeight >= 800 ? '8' : +cs.fontWeight >= 600 ? '7' : '4', col = ptRgb(cs.color) || [0, 0, 0], css = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, rtl = cs.direction === 'rtl';
      if (!asc.has(css)) { cx.font = css; const m = cx.measureText('اA'); asc.set(css, [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]); } const [A, D] = asc.get(css);
      PT.run.lastIndex = 0; let m;
      while ((m = PT.run.exec(t.data))) {
        /* رقم الصنف يُكتب قطعة واحدة لتتساوى مسافاته، ما دام في سطر واحد وأوله يسار آخره */
        PT.code.lastIndex = m.index; const cd = PT.code.exec(t.data); let len = m[0].length;
        if (cd && cd[0].length > len) { const at = i => { rg.setStart(t, m.index + i); rg.setEnd(t, m.index + i + 1); return rg.getBoundingClientRect(); }, a = at(0), z = at(cd[0].length - 1); if (Math.abs(a.top - z.top) < 2 && a.left < z.left) { len = cd[0].length; PT.run.lastIndex = m.index + len; } }
        rg.setStart(t, m.index); rg.setEnd(t, m.index + len); const r = rg.getBoundingClientRect(); if (!r.width) continue;
        const s = t.data.substr(m.index, len), ar = /[\u0621-\u06FF]/.test(s); let v = ar ? ptShape(s) : s; if (!ar && /[^\x20-\x7E«»·×–—•…°’]/.test(s)) v = null;
        if (rtl && s.length === 1 && '()[]«»<>'.includes(s)) v = { '(': ')', ')': '(', '[': ']', ']': '[', '«': '»', '»': '«', '<': '>', '>': '<' }[s];
        words.push({ s, v, f: (ar ? 'ar' : 'la') + w, fs, col, css, x: r.left, y: r.top + (r.height - A - D) / 2 + A, w: r.width, h: r.height, t: r.top });
      }
    };
    walk(pg);
    for (const [el, r] of shots) { const s = await ptSnap(el, pg); doc.addImage(s.u, 'JPEG', X(r.left), Y(r.top), r.width * Z, r.height * Z, s.a, 'FAST'); }
    let f = '', z = 0, c = '';
    for (const q of words) {
      if (!q.v) { /* كلمة بتشكيل أو رمز خارج الخط: تُرسم وحدها */
        const cv = document.createElement('canvas'), S = 4; cv.width = Math.ceil((q.w + 4) * S); cv.height = Math.ceil(q.h * S); const g = cv.getContext('2d'); g.scale(S, S); g.font = q.css; g.direction = 'rtl'; g.textAlign = 'left'; g.fillStyle = `rgb(${q.col})`; g.fillText(q.s, 2, q.y - q.t);
        doc.addImage(cv.toDataURL('image/png'), 'PNG', X(q.x - 2), Y(q.t), (q.w + 4) * Z, q.h * Z, undefined, 'FAST'); continue;
      }
      if (q.f !== f) doc.setFont(f = q.f, 'normal'); if (q.fs !== z) doc.setFontSize((z = q.fs) * Z * .75); const k = q.col.join(); if (k !== c) { doc.setTextColor(...q.col); c = k; }
      const wk = q.f + q.v; let u = wid.get(wk); if (u === undefined) wid.set(wk, u = doc.getStringUnitWidth(q.v)); const hs = u ? q.w / (u * q.fs) : 1;
      doc.text(q.v, X(q.x), Y(q.y), { ...PT_VIS, ...(Math.abs(hs - 1) > .015 && hs > .7 && hs < 1.4 ? { horizontalScale: hs } : {}) });
    }
  }
  return doc.output('blob');
}
