'use strict';
/* عنوان النشر الفعلي (يُطلب فيه الدخول ويُفعَّل عامل الخدمة). عنوان pages.dev يخص نسخة العملاء وحدها */
const HOSTED = (window.__BW ? /\.(github\.io|pages\.dev)$/ : /\.github\.io$/).test(location.hostname);
/* دخل هذا الجهازَ حساب شركة مختلفة (يطلبه cloud.guard): قبل قراءة أي شيء تُزال بيانات الشركة السابقة المحفوظة في السحابة،
   وما لا يوجد إلا على الجهاز يُحفظ جانباً باسم شركته ويعود برجوعها */
(() => { try {
  const sw = JSON.parse(localStorage.getItem('usool-switch') || 'null'); if (!sw) return;
  ['usool-simple-v1', 'usool-names-v1', 'usool-cmps-v1', 'usool-synced-v1', 'usool.me'].forEach(k => localStorage.removeItem(k));
  ['usool-quote-v1', 'usool-cc', 'usool-vextra', 'usool-vhide', 'usool-cu-tp'].forEach(k => {
    const v = localStorage.getItem(k), r = localStorage.getItem(k + '@' + sw.to);
    localStorage.removeItem(k); if (v != null) localStorage.setItem(k + '@' + sw.from, v);
    if (r != null) { localStorage.removeItem(k + '@' + sw.to); localStorage.setItem(k, r); }
  });
  localStorage.removeItem('usool-switch');
} catch (e) { } })();
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const KEY = 'usool-simple-v1';
const NAMES_KEY = 'usool-names-v1';
const SEED_NAMES = {"الرقم|السعر|الصنف|رمز الصنف|كميه الطلب#hamaza alaseer": "اليت جروب", "اسم الصنف|السعر|رقم الصنف كميه الطلب#dell": "الثريا التجارية", "اسم الصنف|السعر الطلب|رقم الصنف|نوعه#user": "التوافق الماسية"};
const names = { get() { try { return JSON.parse(localStorage.getItem(NAMES_KEY) || '{}') || {}; } catch (e) { return {}; } }, set(sig, n) { if (!sig) return; try { const o = names.get(); o[sig] = n; localStorage.setItem(NAMES_KEY, JSON.stringify(o)); } catch (e) { } } };
const knownName = sig => sig ? (names.get()[sig] || SEED_NAMES[sig] || '') : '';
function headerSig(rows, hdr) { return hdr >= 0 && rows[hdr] ? 'x:' + rows[hdr].map(c => normAr(String(c ?? ''))).filter(Boolean).sort().join('|') : ''; }
const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) { if (!store.warned) { store.warned = 1; setTimeout(() => { try { toast('مساحة التخزين المحلية في المتصفح ممتلئة، لن تُحفظ التعديلات الجديدة على هذا الجهاز. احذف عروضًا قديمة غير لازمة.'); } catch (e2) { } store.warned = 0; }, 400); } } } };

/* ---------- تطبيع النصوص وقراءة الأرقام ---------- */
const MARKS = /[ً-ٰٟـ]/g;
/* دوال نقية تُستدعى ملايين المرات في الدمج: نحفظ ناتج كل نص مرة واحدة */
const tickV = (f, n) => setInterval(() => { if (!document.hidden) f(); }, n);
const memoS = fn => { const c = new Map(); return v => { const k = String(v ?? ''); let r = c.get(k); if (r === undefined) { r = fn(v); if (c.size > 80000) c.clear(); c.set(k, r); } return r; }; };
const normAr = memoS(s => String(s ?? '').normalize('NFKC').toLowerCase().replace(MARKS, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/لديتر/g, 'رديتر').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim());
/* البحث بالكلمات في كل الأقسام: يكفي أن تظهر كل كلمة يكتبها المستخدم في النص، بأي ترتيب أو تباعد، مع تسامح في الهمزات والتاء المربوطة والأرقام */
/* «ال» التعريف لا تمنع المطابقة، ورقم الصنف يُطابَق ولو كُتب بلا شرطة أو مسافة */
let _qhQ = null, _qhW = [];
const qHas = (hay, q) => { if (_qhQ !== q) { _qhQ = q; _qhW = normAr(q).split(' ').filter(Boolean).map(w => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w)); } if (!_qhW.length) return true; const h = normAr(hay); let c = null; return _qhW.every(w => h.includes(w) || (/\d/.test(w) && (c === null ? (c = h.replace(/ /g, '')) : c).includes(w))); };
/* يستخرج رقم الوكالة (5 خانات - 5 خانات) ولو سبقه اسم ماركة (CTR 48069-06100) أو لحقته رموز أو رقم زائد */
const oemRaw = memoS(v => {
  const t = String(v ?? '').toUpperCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/(?<=[A-Z0-9])[.\/](?=[A-Z0-9])/g, '-');
  for (const x of [t, t.replace(/^[\s\u200E\u200F]*[A-Z]{1,5}[-\s_:\/]*(?=\d)/, '')]) {
    const m = x.match(/(?<![A-Z0-9])([A-Z0-9]{5})[-\s_]?([A-Z0-9]{5})/);
    if (m && /\d.*\d.*\d/.test(m[1]) && /\d/.test(m[2])) return m[1] + m[2];
  }
  return '';
});
const codeKey = s => oemRaw(s) || normNo(s);
const headOf = d => (normAr(d).split(/\s+/)[0] || '').replace(/^ال/, '');
const CAT_MAP = { 'مقصات': 'مقص', 'فلترهواء': 'فلتر', 'فحمه': 'فحمات', 'قماش': 'فحمات', 'قماشه': 'فحمات', 'قماشات': 'فحمات', 'اقمشه': 'فحمات', 'اقمشات': 'فحمات', 'جلدهعكس': 'جلده', 'تماتيك': 'اتماتيك', 'رومان': 'رمان', 'روماني': 'رمان', 'رومانه': 'رمان', 'رومانات': 'رمان', 'رماني': 'رمان', 'رمانه': 'رمان', 'رمانات': 'رمان', 'باكم': 'باكم', 'باكمات': 'باكم', 'باكما': 'باكم', 'مساعدات': 'مساعد', 'لي': 'ليه', 'ليات': 'ليه', 'ليي': 'ليه', 'مكينات': 'مجموعه', 'لديتر': 'رديتر', 'لديترات': 'رديتر', 'خراطيش': 'خرطوش', 'خرطوشه': 'خرطوش', 'رديترات': 'رديتر', 'راديتر': 'رديتر', 'رادياتير': 'رديتر', 'ردياتير': 'رديتر', 'رادياتر': 'رديتر' };
const CAT_NAME = { 'مجموعه': 'مجموعة قزاز', 'باكم': 'الباكمات', 'رمان': 'الرمانات', 'مقص': 'المقصات', 'مساعد': 'المساعدات', 'عكس': 'العكوس', 'علبه': 'علب الفريون', 'علبه كلتش': 'علب الكلتش', 'علبه دركسون': 'علب الدركسون', 'فرامل': 'الفرامل', 'كلتش': 'الكلتش', 'فلنجه': 'الفلنجات', 'كرسي': 'الكراسي', 'طرمبه': 'الطرمبات', 'هوب': 'الهوبات', 'ذراع': 'الأذرع', 'دينمو': 'الدينمو', 'فحمات': 'الأقمشة', 'جلبه': 'الجلب', 'سلف': 'السلف', 'فلتر': 'الفلاتر', 'مسمار': 'المسامير', 'حساس': 'الحساسات', 'شريحه': 'الشرائح', 'كويل': 'الكويلات', 'جلده': 'الجلد', 'رديتر': 'الرديترات', 'خرطوش': 'الخراطيش', 'ليه': 'الليات', 'مكينه': 'المكينة', 'شداد': 'الشدادات', 'بكره': 'البكرات', 'صحن': 'الصحون', 'كمبروسر': 'الكمبروسرات', 'سلندر': 'السلندرات', 'دسك': 'الدسكات', 'سير': 'السيور', 'مروحه': 'المراوح', 'اتماتيك': 'الاتماتيك', 'شيال': 'الشيالات' };
const EN_CAT = { arm: 'مقص', arms: 'مقص', shock: 'مساعد', absorber: 'مساعد', strut: 'مساعد', filter: 'فلتر', pump: 'طرمبه', pad: 'فحمات', pads: 'فحمات', disc: 'دسك', rotor: 'دسك', belt: 'سير', radiator: 'رديتر', starter: 'سلف', alternator: 'دينمو', coil: 'كويل', sensor: 'حساس', fan: 'مروحه', compressor: 'كمبروسر', tensioner: 'شداد', pulley: 'بكره', bush: 'جلبه', bushing: 'جلبه', cylinder: 'سلندر', clutch: 'دسك', screw: 'مسمار', bolt: 'مسمار', gasket: 'جلده', seal: 'جلده' };
const ORIG_W = /^(ساكا|ساكه|sacaa|saka|ياباني|يابانى|ياباني|يابان|ماليزي|ماليزيا|تايواني|تايوان|صيني|صين|كوري|كوريا|تايلندي|اصلي|اصليه|تجاري|تجاريه|وكاله|اورجنال|اورجينال|جنيون|نوعيه|درجه|اولي|ثاني|ترو|حديث|جديد|اصل|اقتصادي|ممتاز|وارد|اوروبي|المانيا|المانى|الماني|امريكي|هندي|ترکي|تركي)$/;
/* مطابقة تقريبية للكلمات: تتجاوز تكرار الحرف والهمزات وحرفًا ناقصًا أو زائدًا أو مبدلًا (كلمات من 4 أحرف فأكثر) */
const fzFold = w => normAr(w).replace(/^ال/, '').replace(/[ءئؤ]/g, '').replace(/(.)\1+/g, '$1');
const fzEd1 = (a, b) => { if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); };
let FZ_K = null;
const fzKey = w => {
  const f = fzFold(w); if (f.length < 4) return null;
  if (!FZ_K || FZ_K.n !== Object.keys(CAT_NAME).length + Object.keys(CAT_MAP).length) { const m = new Map(); Object.keys(CAT_NAME).forEach(k => { if (!/\s/.test(k)) m.set(fzFold(k), k); }); Object.keys(CAT_MAP).forEach(k => { m.set(fzFold(k), CAT_MAP[k]); }); FZ_K = { n: Object.keys(CAT_NAME).length + Object.keys(CAT_MAP).length, m }; }
  if (FZ_K.m.has(f)) return FZ_K.m.get(f);
  for (const [k, v] of FZ_K.m) if (k.length >= 4 && fzEd1(f, k)) return v;
  return null;
};
const catBase = d => {
  const toks = String(d ?? '').split(/[^\w\u0600-\u06FF]+/).filter(Boolean), h = headOf(d);
  /* «مكينة قزاز/زجاج» هي مكينة رفع الزجاج فتدخل قسم مجموعة قزاز؛ وأي مكينة أخرى (محرك وما يتعلق به) قسمها «المكينة» */
  { const ns = toks.map(x => fzFold(x)); if (ns.some(w => /^(مكينه|مكينات|مكبنه|ماكينه|مكنه)$/.test(w)) && ns.some(w => /^(قزاز|زجاج|شباك|شبابيك)$/.test(w))) return 'مجموعه'; }
  if (CAT_MAP[h] || CAT_NAME[h]) return CAT_MAP[h] || h;
  { const pk = Object.keys(CAT_NAME).find(k => k.length >= 3 && h.startsWith(k)); if (pk) return pk; }
  /* أي كلمة في الوصف تدل على نوع معروف (عربي أو إنجليزي) */
  for (const w of toks) { const n = normAr(w).replace(/^ال/, ''); if (CAT_MAP[n]) return CAT_MAP[n]; if (CAT_NAME[n]) return n; const e = EN_CAT[n]; if (e) return e; }
  /* الكلمة الأولى (نوع الصنف) إن كانت مكتوبة بخطأ تُصحَّح قبل بقية الكلمات */
  { const fk = ORIG_W.test(h) ? null : fzKey(h); if (fk) return fk; }
  /* أخطاء الكتابة: كلمة تبعد حرفاً واحداً عن اسم قسم معروف (علية ← علبه)، وكلمات الكلتش بأشكالها تُنسب إلى العلب */
  const ed1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1); return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); };
  const nt = toks.map(x => normAr(x).replace(/^ال/, ''));
  for (const w of toks) { if (ORIG_W.test(normAr(w))) continue; const k = fzKey(w); if (k) return k; }
  if (nt.some(w => /^(كلتش|كلتج|كلج|كلتس|كلاتش|كليتش|كلتشات|clutch)$/.test(w))) return 'علبه';
  /* وإلا فأول كلمة حروف فقط (ليست رقماً ولا كوداً) هي اسم القسم كما في العرض */
  /* كلمات المنشأ والجودة والماركة ليست أقسامًا (ساكا، ياباني، ماليزي...) */
  const ws = toks.map(x => normAr(x).replace(/^ال/, '')).filter(x => x.length >= 3 && !/\d/.test(x) && !ORIG_W.test(x)), w = ws.find(x => /[\u0621-\u064A]/.test(x)) || ws[0]; /* العربية قبل اللاتينية */
  return w || 'أخرى';
};
/* العلب أنواع: علب الكلتش وعلب الدركسون وعلب الفرامل، لكل نوع قسمه (بدل قسم واحد للعلب) */
const BOX_KIND = [[/^(كلتش|كلتج|كلج|كلتس|كلاتش|كليتش|كلتشات|clutch)$/, 'علبه كلتش'], [/^(دركسون|دريكسون|دركسن|دريكسن|دركسيون|دريكسيون|دركسونات|دركشن)$/, 'علبه دركسون']];
/* قسم الفرامل: علب الفرامل وباكماتها. قسم الكلتش: الدسك (الدزق) والصحون والفحمات والباكم. قسم علب الكلتش: علب الكلتش وإصلاحها معًا */
const CLU_RE = /^(كلتش|كلتج|كلج|كلتس|كلاتش|كليتش|كلتشات|clutch)$/, BRK_RE = /^(فرامل|فرمله|فرملات)$/;
const catOf = d => {
  d = String(d ?? '').replace(/([A-Za-z]{2,})(?=[\u0621-\u064A])/g, '$1 '); /* حروف لاتينية ملتصقة بالكلمة العربية */
  const ws = normAr(String(d ?? '')).split(/\s+/).map(x => x.replace(/^ال/, '')).filter(Boolean), has = re => ws.some(w => re.test(w)), boxHead = /^(علبه|علب|اصلاح|اصلاحات)$/.test(ws[0] || '');
  if (has(CLU_RE) && !has(/^(مروحه|مراوح)$/)) {
    if (boxHead) return 'علبه كلتش';
    if (has(/^(صحن|صحون|دسك|دسكات|دزق|دزك|فحمات|فحمه|قماش|قماشه|اقمشه|اقمشات|باكم|باكمات|باكما|بطانه)$/)) return 'كلتش';
  }
  if (!has(BRK_RE) && !has(CLU_RE) && has(/^(دزق|دزك)$/) && has(/^(صحن|صحون)$/)) return 'كلتش';
  if (has(BRK_RE) && (boxHead || has(/^(باكم|باكمات|باكما)$/))) return 'فرامل';
  if (boxHead && has(/^(دركسون|دريكسون|دركسن|دريكسن|دركسيون|دريكسيون|دركسونات|دركشن)$/)) return 'علبه دركسون';
  return catOf0(d);
};
const catOf0 = d => {
  let k = catBase(d); if (k === 'علب') k = 'علبه'; if (k !== 'علبه') return k;
  const ws = normAr(String(d ?? '')).split(/\s+/).map(x => x.replace(/^ال/, ''));
  for (const w of ws) { const t = BOX_KIND.find(([re]) => re.test(w)); if (t) return t[1]; }
  /* نوع آخر: الكلمة التي تلي «علبة» تسمّي قسمها (علبة جير ← علب الجير) */
  const i = ws.findIndex(w => w === 'علبه' || w === 'علب'), w = ws[i + 1];
  if (i >= 0 && w && /^[\u0621-\u064A]{3,}$/.test(w) && !BOX_SKIP.test(w) && !ORIGINS.some(([, re]) => re.test(w))) { const key = 'علبه ' + w; if (!CAT_NAME[key]) CAT_NAME[key] = 'علب ' + (w === 'جير' || w === 'قير' ? 'الجير' : w); return key; }
  return k;
};
const BOX_SKIP = /^(صني|نيسان|تويوتا|كورولا|كامري|يمين|يسار|امام|اماميه|خلف|خلفيه|فوق|تحت|داخل|خارج|اصلي|جديد|قديم|ياباني|ماليزي|صيني|كوري|تايواني|هندي|تايلندي|تركي|مع|بدون|من|في|على|الي|الى|ولا)$/;
/* رقم الوكالة (تويوتا/نيسان): 5 خانات - 5 خانات، ويُهمل ما بعده من رموز الشركة مثل SSS أو YMC */
const oemNo = v => { const k = oemRaw(v); return k ? k.slice(0, 5) + '-' + k.slice(5) : ''; };
const normNo = memoS(s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
const toks = s => new Set(normAr(s).split(' ').filter(w => w.length > 1));
const sideOf = s => { const n = normAr(s); return n.includes('يمين') ? 'يمين' : (n.includes('يسار') ? 'يسار' : ''); };
function toNum(v) {
  if (typeof v === 'number') return v;
  let t = String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/ر\.?\s?س|ريال|﷼|sar|sr|\$/gi, '');
  /* السعر رقم فقط: نص فيه حروف أو شرطة مائلة (سنوات مثل 2019/2008 داخل الاسم) ليس سعرًا، فلا تُلصق أرقامه ببعضها */
  if (/[^\d.,٬\s\-]/.test(t)) return NaN;
  const s = t.replace(/[٬,\s]/g, '').replace(/[^\d.\-]/g, '');
  const n = parseFloat(s); return isNaN(n) ? NaN : n;
}

/* ---------- قراءة الملفات ---------- */
function splitLine(line, d) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true; else if (ch === d) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out.map(x => x.trim());
}
function parseText(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return [];
  let best = null, bc = 0;
  ['\t', ';', ',', '|'].forEach(d => { const c = lines.slice(0, 8).reduce((a, l) => a + splitLine(l, d).length - 1, 0); if (c > bc) { bc = c; best = d; } });
  if (best) return lines.map(l => splitLine(l, best));
  return lines.map(l => { const m = l.match(/^(.*?)[\s:：\-–=]+([\d٠-٩][\d٠-٩.,٫٬]*)\s*(?:ر\.?س|ريال|sar|sr)?\s*$/i); return m ? [m[1].trim(), m[2]] : [l.trim(), '']; });
}
const PAT = {
  no: /رقم|كود|code|part|oem|ref|مرجع/, price: /سعر|price|cost|تكلفه|مبلغ|amount|unit|جمله/,
  brand: /ماركه|علامه|صنع|brand|make|مصنع|منشا|origin/, desc: /وصف|اسم|بيان|صنف|description|item|name|قطعه|قطع|material|product/
};
const blankMap = () => ({ no: -1, desc: -1, brand: -1, price: -1 });
/* تصحيح أدوار الأعمدة من محتواها: عمود الاسم هو الذي أغلب خلاياه حروف عربية، وعمود الرقم هو الذي أغلبه أكواد (أرقام/حروف لاتينية بلا عربية) */
function fixMap(rows, res) {
  const m = res.map, st = res.hdr + 1, smp = rows.slice(st, st + 80), n = Math.max(0, ...smp.map(r => r.length));
  if (!smp.length) return res;
  const info = c => { const v = smp.map(r => cleanTxt(r[c])).filter(Boolean), L = v.length || 1; return { v: v.length, ar: v.filter(x => /[\u0600-\u06FF]{2,}/.test(x)).length / L, code: v.filter(x => !/[\u0600-\u06FF]/.test(x) && /\d/.test(x) && x.length >= 4 && !/^\d{1,3}([.,]\d+)?$/.test(x)).length / L, len: v.reduce((a, x) => a + x.length, 0) / L }; };
  const I = Array.from({ length: n }, (_, c) => info(c)), skip = new Set([m.price, m.brand].filter(c => c >= 0));
  let nameCol = -1, best = 0.5; for (let c = 0; c < n; c++) if (!skip.has(c) && I[c].v && I[c].ar >= best && (nameCol < 0 || I[c].ar > I[nameCol].ar || (I[c].ar === I[nameCol].ar && I[c].len > I[nameCol].len))) { nameCol = c; best = Math.min(best, I[c].ar); }
  const dI = m.desc >= 0 ? I[m.desc] : null;
  if (nameCol >= 0 && nameCol !== m.desc && (!dI || dI.ar < 0.3)) { const old = m.desc; m.desc = nameCol; if (m.no === nameCol || m.no < 0) m.no = old >= 0 && I[old].code >= 0.4 ? old : m.no === nameCol ? -1 : m.no; }
  if (m.desc < 0 && nameCol >= 0) m.desc = nameCol;
  if (m.no < 0 || I[m.no].code < 0.4) { let cc = -1; for (let c = 0; c < n; c++) if (c !== m.desc && !skip.has(c) && I[c].code >= 0.5 && (cc < 0 || I[c].code > I[cc].code)) cc = c; if (cc >= 0 && (m.no < 0 || I[m.no].ar < 0.3)) m.no = cc; }
  return res;
}
function guessMap(rows) { return fixMap(rows, guessMap0(rows)); }
function guessMap0(rows) {
  for (let r = 0; r < Math.min(10, rows.length); r++) {
    const map = blankMap(), used = new Set();
    rows[r].forEach((h, c) => { const t = normAr(h); if (!t) return; for (const k of ['no', 'price', 'brand', 'desc']) { if (map[k] < 0 && PAT[k].test(t) && !used.has(c)) { map[k] = c; used.add(c); break; } } });
    if (map.price >= 0 && (map.desc >= 0 || map.no >= 0)) return { hdr: r, map };
    /* ملف بلا عمود سعر (أسعاره مُزالة): رأسه معروف كله، فلا تُؤخذ الكمية على أنها سعر */
    if (map.price < 0 && map.no >= 0 && map.desc >= 0 && rows[r].every((h, c) => !normAr(h) || used.has(c) || /كمي|عدد|qty|quantity/i.test(normAr(h)))) return { hdr: r, map };
  }
  const sample = rows.slice(0, 25), n = Math.max(0, ...sample.map(r => r.length)), map = blankMap();
  const stat = c => { const v = sample.map(r => r[c]).filter(x => String(x ?? '').trim() !== ''); return { num: v.filter(x => !isNaN(toNum(x)) && /\d/.test(String(x))).length / (v.length || 1), len: v.reduce((a, x) => a + String(x).length, 0) / (v.length || 1) }; };
  for (let c = n - 1; c >= 0; c--) if (stat(c).num >= 0.7) { map.price = c; break; }
  let bl = 0; for (let c = 0; c < n; c++) { if (c === map.price) continue; const s = stat(c); if (s.num < 0.5 && s.len > bl) { bl = s.len; map.desc = c; } }
  return { hdr: -1, map };
}
/* توحيد شكل الحروف: أشكال العرض العربية (ﻓ ﻻ) تتحول لحروفها العادية، وتُحذف علامات الاتجاه الخفية والتطويل */
const cleanTxt = v => String(v ?? '').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u0640]/g, '').replace(/\s+/g, ' ').trim();
/* إصلاح العروض المحفوظة بقراءة قديمة خاطئة: السعر في عمود الرقم، والتسلسل في عمود السعر، والرقم ملتصق بالوصف */
const fixCache = new WeakMap();
function repaired(f) {
  if (fixCache.has(f.rows)) return fixCache.get(f.rows);
  const rs = f.rows.slice(f.hdr + 1, f.hdr + 13), CODE = /^([A-Za-z]{0,3}\d[A-Za-z0-9]*-[A-Za-z0-9]+)\s+(\S.*)$/;
  const bad = rs.length >= 3 && rs.filter(r => /^\d+(\.\d+)?$/.test(String(r[0]).trim()) && /^\d{1,5}$/.test(String(r[3]).trim()) && CODE.test(String(r[1]).trim())).length >= rs.length * 0.8;
  const out = bad ? f.rows.map((r, i) => { if (i <= f.hdr) return r; const m = String(r[1]).trim().match(CODE); return m ? [m[1], m[2], r[2], r[0]] : r; }) : f.rows;
  fixCache.set(f.rows, out); return out;
}
/* رقم القطعة الملتصق بالاسم في ملف المورد («D4060-9HM0B-VLIDNقماش خلفي»): يُفصل ويُعاد إلى خانة الرقم إن كانت فارغة، فيدخل الصنف قسمه ويطابق رقمه */
const GLUE_NO = '(?=[A-Z0-9]*\\d)[A-Z0-9]{5,7}-[A-Z0-9]{5}[A-Z0-9]*(?:-[A-Z0-9]{1,8})?', GLUE_A = new RegExp('^(' + GLUE_NO + ')[\\s\\-:/]*(?=[\\u0621-\\u064A])', 'i'), GLUE_B = new RegExp('([\\u0621-\\u064A)])[\\s\\-:/]*(' + GLUE_NO + ')$', 'i');
function splitNo(no, desc) {
  const a = desc.match(GLUE_A), b = a ? null : desc.match(GLUE_B); if (!a && !b) return [no, desc];
  return [no || (a ? a[1] : b[2]).toUpperCase(), a ? desc.slice(a[0].length) : desc.slice(0, b.index) + b[1]];
}
/* ليست أصنافًا: أسماء الأقسام وسطور المجموع والضريبة وتذييل الشركة، حتى لو حُفظت في ملف كأنها أصناف. ما فيه رقم صنف لا يُمس */
function notItem(no, desc, price) {
  if (/\d/.test(no || '')) return false;
  const bare = s => normAr(String(s || '').replace(/(ياباني|ساكا)\s*$/, '')).trim(), L = [bare(desc), bare(no)].filter(Boolean);
  const addr = bare(typeof qcoGet === 'function' ? qcoGet().addr : '');
  if (L.some(x => /^(ال)?(مجموع|اجمالي)( (قبل|بعد|شامل|مع)( ال)?ضريبه| ال(كلي|نهائي))?$|^(ال)?ضريبه( القيمه المضافه)?( ?\d+ ?%)?$/.test(x) || (addr && x === addr))) return true;
  if (price > 0) return false;
  const part = ['الدينمو', 'الكلتش', 'المكينة', 'السلف', 'الفرامل', 'الجلب', 'الفحمات', 'مجموعة قزاز']; /* عناوين تصلح أن تكون اسم قطعة طلبها العميل: لا تُحذف أبدًا */
  const secs = new Set([...Object.values(CAT_NAME), 'أصناف أخرى', 'علب الفرامل'].filter(x => !part.includes(x)).map(normAr));
  return L.some(x => secs.has(x));
}
function itemsOf(f, np) {
  const m = f.map, out = [], rows = repaired(f);
  for (let i = f.hdr + 1; i < rows.length; i++) {
    const r = rows[i], g = k => m[k] >= 0 ? (r[m[k]] ?? '') : '';
    const price = toNum(g('price')), [no, desc] = splitNo(cleanTxt(g('no')), cleanTxt(g('desc')));
    if (!(no || desc) || (!(price > 0) && !np) || notItem(no, desc, price)) continue;
    if (np && !(price > 0)) { const hw = /^(رقم|رقم القطع[ةه]|رقم الصنف|الصنف|الاصناف|الوصف|البيان|اسم الصنف|الاسم|part\s*no\.?|description|item)$/i, a1 = normAr(no), b1 = normAr(desc); if ((!a1 || hw.test(a1)) && (!b1 || hw.test(b1))) continue; }
    out.push({ no, desc: desc || no, brand: cleanTxt(g('brand')), price: price > 0 ? price : 0, i });
  }
  return out;
}


/* ---------- PDF: استخراج النص وبناء جدول ---------- */
function linesFromItems(items) {
  const its = items.filter(i => String(i.str).trim() !== '').map(i => ({ s: String(i.str), x: i.transform[4], y: i.transform[5], w: i.width || 0, fs: Math.abs(i.transform[0]) || Math.abs(i.transform[3]) || 10 }));
  its.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = []; let cur = null;
  its.forEach(i => { if (!cur || Math.abs(cur.y - i.y) > 3) { cur = { y: i.y, items: [] }; lines.push(cur); } cur.items.push(i); });
  return lines.map(l => {
    l.items.sort((a, b) => a.x - b.x);
    const cells = []; let grp = [], end = null;
    const flush = () => { if (!grp.length) return; const ar = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(grp.map(g => g.s).join('')), seq = ar ? grp.slice().reverse() : grp;
      /* حروف مفردة متلاصقة (ملف PDF بحرف في كل عنصر) تُوصل بلا مسافات، والفراغ الحقيقي بين الكلمات يبقى مسافة */
      const arI = grp.filter(g => /[؀-ۿﭐ-﷿ﹰ-﻿]/.test(g.s)), gm = ar && arI.length > 3 && arI.filter(g => g.s.trim().length === 1).length >= 0.6 * arI.length;
      let txt = ''; seq.forEach((g, k) => { const prev = seq[k - 1]; let sp = ' '; if (prev) { const L = ar ? g : prev, R = ar ? prev : g, gap = R.x - (L.x + L.w); sp = gap <= 0.18 * Math.max(L.fs || 10, R.fs || 10) ? '' : ' '; } txt += (k ? sp : '') + (gm && /^[؀-ۿﭐ-﷿ﹰ-﻿]{2,3}$/.test(g.s.trim()) ? [...g.s.trim()].reverse().join('') : g.s.trim()); });
      cells.push({ t: txt.replace(/\s+/g, ' ').trim(), c: (grp[0].x + Math.max(...grp.map(g => g.x + g.w))) / 2 }); grp = []; };
    l.items.forEach(i => { if (end !== null && i.x - end > 7) flush(); grp.push(i); end = i.x + i.w; });
    flush(); return cells.filter(c => c.t);
  });
}
const NUMCELL = /^[\d٠-٩][\d٠-٩.,٫٬\s]*(?:ر\.?س|ريال|sar|sr)?$/i;
const CODECELL = /^(?:[A-Za-z]{2,5}\s)?[A-Za-z0-9][A-Za-z0-9\-_\/\.]{3,}(?:\s[A-Za-z0-9]{1,8})?$/;
/* جدول فيه كمية وسعر ومجموع (ورقة عرضنا أو عرض مورد بكميات): تُعرف الثلاثة بأن الكمية × السعر = المجموع في أغلب الأسطر، فلا يُقرأ المجموع سعرًا ولا تضيع الكمية */
function qtyLines(lines, qx) {
  const hit = new Map(); let cand = 0, many = false;
  const rtl = lines.filter(l => l.some(c => /[\u0600-\u06FF]/.test(c.t))).length > lines.length / 2;
  for (const l of lines) {
    const ns = l.filter(c => NUMCELL.test(c.t.trim())).map(c => ({ cell: c, v: toNum(c.t) })).filter(x => x.v > 0);
    if (ns.length < 2 || !l.some(c => /\d/.test(c.t) && /[A-Za-z]|\d-/.test(c.t))) continue;
    cand++;
    let f = null;
    for (const t of ns) for (const a of ns) for (const b of ns) if (!f && t !== a && t !== b && a !== b && Math.abs(a.v * b.v - t.v) < 0.011 && t.v >= a.v && t.v >= b.v) f = [a, b, t];
    if (!f) continue;
    let [a, b, t] = f;
    /* أيهما الكمية: الأقرب لعنوانها، وإلا فالعدد الصحيح، وإلا فترتيب العمود (في الجدول العربي الكمية يمين السعر) */
    const swap = qx !== null ? Math.abs(b.cell.c - qx) < Math.abs(a.cell.c - qx) : Number.isInteger(a.v) !== Number.isInteger(b.v) ? Number.isInteger(b.v) : (b.cell.c > a.cell.c) === rtl;
    if (swap) [a, b] = [b, a];
    if (a.v > 1 && b.v > 1) many = true;
    hit.set(l, { q: a.cell, p: b.cell, t: t.cell, n: a.v });
  }
  if (!(many && hit.size >= 2 && hit.size >= cand * 0.8)) return null;
  const mid = k => { const v = [...hit.values()].map(x => x[k].c).sort((a, b) => a - b); return v[v.length >> 1]; };
  hit.qx = mid('q'); hit.tx = mid('t'); return hit; /* موضع عمودي الكمية والمجموع لبقية الأسطر */
}
function rowsFromCells(lines) {
  const out = [['رقم القطعة', 'الوصف', 'الماركة', 'السعر']];
  let hx = null, hsig = '', hasBrand = false;
  /* عنوان عمود السعر خلية قصيرة (السعر / Price)؛ وعنوان الصفحة «عرض سعر شهر ...» ليس عنوان عمود */
  const isPH = t => { const n = normAr(t); return PAT.price.test(n) && !NUMCELL.test(t) && n.length <= 16 && !/^عرض|quotation|^شهر/.test(n); };
  for (const l of lines) { const h = l.find(c => isPH(c.t)); if (h) { hx = h.c; hsig = l.map(c => normAr(c.t)).filter(Boolean).sort().join('|'); hasBrand = l.some(c => PAT.brand.test(normAr(c.t))); break; } }
  const qh = lines.flat().find(c => /^(ال)?(كميه|عدد)( |$)|^(qty|quantity)$/.test(normAr(c.t).trim()));
  const tri = qtyLines(lines, qh ? qh.c : null); if (tri) out[0].push('الكمية');
  lines.forEach(line => {
    let q = tri && tri.get(line), qty = q ? q.n : 1, drop = q ? [q.q, q.t] : [];
    if (tri && !q) {
      /* سطر خارج القاعدة (خصم، بلا سعر، بلا رقم) يبقى صنفًا بكميته؛ وسطور المجموع والضريبة والتذييل تُترك */
      if (/مجموع|اجمالي|ضريب|total|vat|هاتف|جوال/i.test(normAr(line.map(c => c.t).join(' ')))) return;
      const at = x => line.filter(c => NUMCELL.test(c.t.trim()) && Math.abs(c.c - x) <= 25).sort((a, b) => Math.abs(a.c - x) - Math.abs(b.c - x))[0];
      const qc = at(tri.qx), tc = at(tri.tx); if (qc && toNum(qc.t) > 0) { qty = toNum(qc.t); drop.push(qc); } if (tc && tc !== qc) drop.push(tc);
    }
    let cells = line.filter(c => !drop.includes(c)).map(c => ({ t: c.t.trim(), c: c.c, p: !!q && c === q.p })).filter(c => c.t); if (cells.length < 2) return;
    let nums = cells.map((c, i) => [c, i]).filter(([c]) => NUMCELL.test(c.t));
    let pick = nums.length ? nums[nums.length - 1] : null;
    if (q) pick = [cells.find(c => c.p), cells.findIndex(c => c.p)];
    else if (hx !== null) {
      const near = nums.map(n => [n, Math.abs(n[0].c - hx)]).sort((a, b) => a[1] - b[1])[0];
      if (near && near[1] <= 60) pick = near[0];
      else {
        /* السعر ملتصق بكلمة مجاورة (مثل «8 ياباني» أو «... ياباني 85») في خلية عند عمود السعر */
        pick = null;
        const ok = v => v.length <= 4 && !/^(19|20)\d\d$/.test(v);
        const cand = cells.map((c, i) => [c, i]).filter(([c]) => c.c < hx + 110 && !NUMCELL.test(c.t)).sort((a, b) => Math.abs(a[0].c - hx) - Math.abs(b[0].c - hx))[0];
        if (cand) {
          const m = cand[0].t.match(/^(\d+(?:\.\d+)?)\s+(\D.*)$/) || cand[0].t.match(/^(.*\D)\s+(\d+(?:\.\d+)?)$/);
          if (m) { const isFirst = /^\d/.test(cand[0].t), num = isFirst ? m[1] : m[2], rest = isFirst ? m[2] : m[1];
            if (ok(num)) { cells = cells.slice(); cells[cand[1]] = { t: rest.trim(), c: cand[0].c }; cells.push({ t: num, c: hx }); pick = [cells[cells.length - 1], cells.length - 1]; } }
        }
        if (!pick && !(tri && cells.some(c => CODECELL.test(c.t) && /\d/.test(c.t)))) return;
      }
    }
    if (!pick && !tri) return;
    nums = cells.map((c, i) => [c, i]).filter(([c]) => NUMCELL.test(c.t));
    const price = pick ? pick[0].t : '', lastI = cells.length - 1;
    let rc = cells.filter((c, i) => (!pick || i !== pick[1]) && !(/^\d{1,2}$/.test(c.t) || (/^\d{1,5}$/.test(c.t) && (i === 0 || i === lastI) && nums.length > 1)));
    let no = ''; const ni = rc.findIndex(c => CODECELL.test(c.t) && /\d/.test(c.t)); if (ni >= 0) { no = rc[ni].t; rc.splice(ni, 1); const pm = no.match(/^[A-Za-z]{2,5}\s+(\S*\d\S*-\S+)$/); if (pm && pm[1].length >= 6) no = pm[1]; }
    if (!no && rc.length) {
      const li = rc.reduce((m, c, i) => c.t.length > rc[m].t.length ? i : m, 0), m = rc[li].t.match(/^([A-Za-z0-9]*\d[A-Za-z0-9]*(?:[-\/_.][A-Za-z0-9]+)+)\s+(\S.*)$/);
      if (m && m[1].length >= 6) { no = m[1]; rc[li] = { t: m[2], c: rc[li].c }; }
      else { const e = rc[li].t.match(/^(.*\S)\s+((?:[A-Za-z]{2,5}\s)?[A-Za-z0-9]*\d[A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)$/); if (e && e[2].length >= 6) { no = e[2]; rc[li] = { t: e[1], c: rc[li].c }; } }
    }
    if (!rc.length && !no) return;
    let brand = '';
    if (rc.length >= 2) {
      const short = c => c.t.length <= 12 && (/^[؀-ۿ\s]+$/.test(c.t) || /^[A-Za-z][A-Za-z\s.&]{1,11}$/.test(c.t) || (hasBrand && /^\d{1,4}$/.test(c.t)));
      const bi = rc.findIndex(short); if (bi >= 0) { brand = rc[bi].t; rc.splice(bi, 1); }
    }
    if (rc.length > 1) rc.sort((a, b) => b.c - a.c);
    const desc = rc.map(c => c.t).join(' ') || no;
    out.push(tri ? [no, desc, brand, price, qty] : [no, desc, brand, price]);
  });
  if (out.length < 2) return rowsNoPrice(lines);
  out.sig = hsig; return out;
}
/* ملف بلا أسعار: تُقرأ الأرقام والأسماء فقط ويُترك السعر فارغًا */
function rowsNoPrice(lines) {
  const out = [['رقم القطعة', 'الوصف', 'الماركة', 'السعر']];
  lines.forEach(line => {
    let rc = line.map(c => ({ t: String(c.t || '').trim(), c: c.c })).filter(c => c.t); if (!rc.length) return;
    let no = ''; const ni = rc.findIndex(c => CODECELL.test(c.t) && /\d/.test(c.t) && /[-\/]|^[A-Za-z]/.test(c.t)); if (ni >= 0) { no = rc[ni].t; rc.splice(ni, 1); }
    rc = rc.filter(c => !/^\d{1,3}$/.test(c.t)); if (rc.length > 1) rc.sort((a, b) => b.c - a.c);
    const desc = rc.map(c => c.t).join(' ').trim();
    if (!no && (line.length < 2 || desc.length < 8 || !/[؀-ۿ]{3,}/.test(desc))) return;
    out.push([no, desc || no, '', '']);
  });
  if (out.length < 2) return [];
  out.sig = ''; out.noprice = true; return out;
}
async function pdfToRows(buf) {
  if (typeof pdfjsLib === 'undefined') throw new Error('nopdf');
  
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise, lines = []; let head = [], meta = [];
  try { const m = await doc.getMetadata(); meta = [m.info && m.info.Title, m.info && m.info.Author, m.info && m.info.Subject]; } catch (e) { }
  for (let p = 1; p <= Math.min(doc.numPages, 200); p++) {
    const tc = await (await doc.getPage(p)).getTextContent(), ls = linesFromItems(tc.items);
    if (p === 1) { head = ls.slice(0, 14).map(l => l.map(c => String(c.t || '').trim()).filter(Boolean)); const tail = ls.slice(-3).map(l => l.map(c => String(c.t || '').trim()).filter(Boolean)); head.push(...tail); }
    lines.push(...ls);
  }
  const rows = rowsFromCells(lines); rows.head = head; rows.meta = meta; rows.sig = (rows.sig || '') + '#' + normAr(String(meta[1] || '')); return rows;
}

/* الأرقام العربية تتحول إلى إنجليزية وقت الكتابة واللصق في كل الخانات (عدا كلمة المرور). خانة type=number ترفض العربية فتُعترض قبل دخولها */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const AR = /[٠-٩۰-۹٫]/, en = s => s.replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15).replace(/٫/g, '.');
  window.addEventListener('beforeinput', e => {
    const t = e.target, d = e.data || (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '';
    if (t.type !== 'number' || !AR.test(d)) return;
    e.preventDefault(); const v = en(d).trim(); if (!document.execCommand('insertText', false, v)) { t.value += v; t.dispatchEvent(new Event('input', { bubbles: true })); }
  }, true);
  window.addEventListener('input', e => {
    const t = e.target; if (!/^(text|search|tel|textarea)$/.test(t.type) || !AR.test(t.value)) return;
    const a = t.selectionStart, b = t.selectionEnd; t.value = en(t.value); if (a != null) t.setSelectionRange(a, b);
  }, true);
}

/* ---------- الترتيب: أيقونة واحدة لكل القوائم. الاختيار لا يُحفظ على الجهاز، والافتراضي «الأحدث» ---------- */
const SORT = {};
const sColl = new Intl.Collator('ar', { numeric: true }), sTxt = (a, b) => (!a) - (!b) || sColl.compare(String(a || ''), String(b || '')); /* مرتّب واحد مخزّن: أسرع بكثير مع آلاف الأصناف */
/* خيارات مبنية على التاريخ: الأحدث ثم الأقدم ثم ما يخص القائمة: [المعرّف، الاسم، المقارنة] */
const sOpts = (date, ...more) => [['new', 'الأحدث', (a, b) => date(b) - date(a)], ['old', 'الأقدم', (a, b) => date(a) - date(b)], ...more];
const sNum = (id, label, get) => [id, label, (a, b) => (+get(b) || 0) - (+get(a) || 0)], sName = (id, label, get) => [id, label, (a, b) => sTxt(get(a), get(b))];
const SORTS = {};
function sortApply(key, list, opts, redraw) { SORTS[key] = { opts, redraw }; const o = sCur(key); queueMicrotask(() => document.querySelectorAll(`[data-srt="${key}"] .srt-t`).forEach(t => { t.textContent = o[1]; })); return list.slice().sort(o[2]); }
const sCur = key => SORTS[key] && (SORTS[key].opts.find(x => x[0] === SORT[key]) || SORTS[key].opts[0]);
const sortBtn = key => `<button type="button" class="btn sm srt" data-srt="${key}" aria-label="ترتيب" title="ترتيب"><span class="srt-t">${(sCur(key) || [0, 'ترتيب'])[1]}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20V4M8 4L4 8M8 4l4 4M16 4v16M16 20l-4-4M16 20l4-4"/></svg></button>`;
/* الترتيب قائمة تنسدل من زره (لا نافذة): تُغلق باختيار، أو بضغطة خارجها، أو Esc، أو التمرير */
let srtPop = null, srtBtn = null;
function srtHide() { if (srtPop) srtPop.remove(); if (srtBtn) srtBtn.setAttribute('aria-expanded', 'false'); srtPop = srtBtn = null; }
function srtShow(b) {
  const key = b.dataset.srt, S = SORTS[key]; if (!S) return; const cur = sCur(key)[0];
  popShow(b, 'ترتيب', S.opts.map(o => `<button type="button" role="menuitemradio" aria-checked="${o[0] === cur}" class="${o[0] === cur ? 'on' : ''}" data-srtv="${o[0]}">${o[1]}</button>`).join(''),
    ev => { const v = ev.target.closest('[data-srtv]'); if (v) { SORT[key] = v.dataset.srtv; srtHide(); S.redraw(); } });
}
/* القائمة المنسدلة من زر: للترتيب ولأي زر له خيارات (data-pop ← POPS) */
const POPS = {};
function popShow(b, label, html, pick) {
  const p = document.createElement('div'); p.className = 'srt-pop'; p.setAttribute('role', 'menu'); p.setAttribute('aria-label', label); p.innerHTML = html; p.onclick = pick;
  (b.closest('dialog') || document.body).appendChild(p); srtPop = p; srtBtn = b; b.setAttribute('aria-expanded', 'true');
  const r = b.getBoundingClientRect(), w = p.offsetWidth, below = innerHeight - r.bottom - 12, above = r.top - 12, up = p.offsetHeight > below && above > below;
  p.style.maxHeight = Math.max(160, up ? above : below) + 'px';
  const x = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)), y = up ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6;
  p.style.left = x + 'px'; p.style.top = y + 'px';
  const at = p.getBoundingClientRect(); p.style.left = (x * 2 - at.left) + 'px'; p.style.top = (y * 2 - at.top) + 'px'; /* تصحيح إن كانت داخل نافذة مُزاحة */
  const on = p.querySelector('.on') || p.querySelector('button'); if (on) on.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-srt],[data-pop]');
  if (b) { const same = srtBtn === b; srtHide(); if (!same) (b.dataset.srt ? srtShow : POPS[b.dataset.pop])(b); return; }
  if (srtPop && !srtPop.contains(e.target)) srtHide();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && srtPop) { e.preventDefault(); const b = srtBtn; srtHide(); b.focus(); } }, true);
window.addEventListener('scroll', e => { if (srtPop && e.target !== srtPop) srtHide(); }, { passive: true, capture: true });
window.addEventListener('resize', srtHide);
