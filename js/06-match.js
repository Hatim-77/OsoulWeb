'use strict';
/* ===== مطابقة أصناف طلب العميل بقاعدة القطع والمخزون =====
   العميل يكتب «قماش قدام كامري 2015» والقاعدة فيها «قماش امامي كامري 2017/2012 ساكا ياباني»: تُوحَّد الأسماء المختلفة للكلمة الواحدة،
   ويُفهم الموديل ونطاق سنواته والجهة والجودة كلٌّ على حدة. ما يخالف الجهة أو الموديل أو السنة لا يُقترح على أنه المطلوب */
const MT_SYN = (() => {
  const m = new Map(), add = s => s.trim().split('\n').forEach(l => { const [k, v] = l.split(':'); (v || '').split(' ').filter(Boolean).forEach(x => m.set(x, k.trim())); });
  add(`صني:سني سوني sunny صنى
التيما:التيماء تيما تيماء التيمه altima
مكسيما:ماكسيما مكسيماء ماكسيماء maxima
باثفندر:باتفندر باثقندر باتفايندر باثفايندر بثفندر pathfinder
اورفان:يورفان ارفان urvan
نافارا:نفارا نيفارا نيفاراء نافاراء نافار نفاره navara
تيدا:تيداء tiida
سنترا:سنتراء sentra
ارمادا:ارماداء armada
باترول:بترول patrol بترل
اكستريل:اكستريال xtrail
سيدرك:سدرك
سيفيليان:سفليان سيفليان civilian
قشقاي:قاشقاي qashqai
كورولا:كرولا كورلا كرولاء كورولاء corolla
كامري:كمري camry كامرى
هايلكس:هايلوكس هيلكس hilux
فورتشنر:فورشنر فورتنر فورتشينر fortuner
انوفا:انوفاء innova
افالون:افلون avalon
رافور:rav4 راف4
لاندكروزر:لندكروزر landcruiser
برادو:prado
يارس:ياريس yaris
هايس:هاي١ hiace
داتسون:ددسن دتسون datsun
كيكس:kicks
جوك:juke
ونيت:وانيت
قماش:فحمات تيل اقمشه قماشات pads
هوب:هوبات دسك ديسك دسكات ديسكات
مساعد:مساعدات مساعدين
مقص:مقصات
كرسي:كراسي
اسطب:اسطبات سطب سطبات اصطب اسطوب
رديتر:راديتر ردياتير لديتر راديتير رادياتير ردايتر
طرمبه:طرمبات طلمبه ترمبه طرنبه مضخه
شمعه:شمعات
بواجي:بوجي بوجيات بوجيهات
سير:سيور
مرايه:مرايا مرايات مراه مرايتين
فلتر:فلاتر فلترات سيفون
كويل:كويلات كوايل كويله
جلده:جلد جلود جلدات
علبه:علب
كفر:كفرات
صدام:صدامات
رمان:رمانات رمانه رمانبلي
ماء:ماي مويه موية مويا water
دركسون:دركسيون دريكسون steering
دينمو:دينامو دنمو
فرامل:بريك فرمل brake
مسمار:مسامير
عكس:عكوس
ذراع:اذرعه ذرعان اذرع
زجاج:قزاز جزاز
كمبروسر:كمبرسر كمبريسر كمبروسور كمبرسور compressor
قير:جير جيربكس
جربكس:قيربكس
مكينه:ماكينه محرك engine
تماتيك:اوتوماتيك اتماتيك اوتماتيك
شكمان:اقزوز اكزوز exhaust
امامي:امام قدام قدامي اماميه الامامي front fr
خلفي:خلف ورا وراء خلفيه الخلفي rear rr
يمين:يمن ايمن rh يمنى
يسار:ايسر lh يسرى شمال
فوق:علوي اعلى upper علويه
تحت:سفلي اسفل lower سفليه
داخلي:داخل inner
خارجي:خارج outer
ساكا:sacaa saca ساكه
ياباني:japan يابان يابني اليابان
تايوان:تايواني تايوانيه taiwan تايون
تايلندي:تايلاندي تايلند
ماليزي:ماليزيا
اصلي:الاصلي وكاله اصليه genuine`);
  return m;
})();
const MT_MODEL = new Set('صني التيما مكسيما باثفندر اورفان نافارا تيدا سنترا ارمادا باترول اكستريل اكستيرا سيدرك سيفيليان قشقاي كورولا كامري هايلكس فورتشنر انوفا افالون رافور لاندكروزر برادو يارس هايس داتسون كيكس جوك ونيت مورانو لوريل كوستر كراون ايكو سيكويا هايلاندر رش افانزا كرسيدا اوريون لكزس شاص بريفيا بلوبيرد انفنتي افجي سكايلاين 350z ددسن زد'.split(' '));
const MT_SIDE = { 'امامي': 'خلفي', 'خلفي': 'امامي', 'يمين': 'يسار', 'يسار': 'يمين', 'فوق': 'تحت', 'تحت': 'فوق', 'داخلي': 'خارجي', 'خارجي': 'داخلي' };
const MT_QUAL = new Set('ساكا ياباني تايوان تايلندي ماليزي صيني كوري اردني اصلي تجاري'.split(' '));
const MT_STOP = new Set('عدد حبه حبات حبتين قطعه قطع موديل سياره سيارات حق حقت من في مع على و او ال ابغى ابغا ابغي ابي اريد نبي عندكم ممكن كم سعر لو سمحت الله يعطيك العافيه نيسان تويوتا سنه مقاس جديد بدون نفس كامل اللي الي لل'.split(' '));
/* عبارات من كلمتين لموديل أو قطعة واحدة */
const MT_PHR = [[/راف\s*(?:فور|4)/g, ' رافور '], [/لاند\s*كروزر/g, ' لاندكروزر '], [/اكس\s*(?:تريل|تريال)/g, ' اكستريل '], [/اكس\s*تيرا/g, ' اكستيرا '], [/اف\s*جي/g, ' افجي '], [/سكاي\s*لاين/g, ' سكايلاين '], [/رمان\s*بلي/g, ' رمان '], [/abs/g, ' abs ']];
const mtYear = y => { const n = +y; return y.length === 4 ? (n >= 1970 && n <= 2035 ? n : 0) : n >= 60 ? 1900 + n : n <= 35 ? 2000 + n : 0; };
const mtW = w => { let k = MT_SYN.get(w) || w; if (k === w && w.length > 4 && w.startsWith('ال')) { const x = w.slice(2); k = MT_SYN.get(x) || x; if (k === x && w === 'التيما') k = w; } return k; };
/* تحليل الوصف: الموديلات ولكلٍّ نطاقات سنواته، والجهات، والجودة، وكلمات القطعة (أولاها اسمها) */
function mtParse(text, ask) {
  let s = String(text || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)\s*[-–\\]\s*(?=\d)/g, '$1/').replace(/\s*\/\s*(?=\d)/g, '/');
  s = s.replace(/(\d{2,4})\/(\d{2,4})/g, ' \u0001$1_$2 ').replace(/([\p{L}])(\d)/gu, '$1 $2').replace(/(\d)([\p{L}])/gu, '$1 $2');
  s = s.replace(/(يمين|يسار|ساكا|ياباني)(?=\p{L}{3})/gu, '$1 ').replace(/(\p{L}{3})(ساكا|ياباني|يسار|يمين)(?!\p{L})/gu, '$1 $2'); /* كلمات ملتصقة في القاعدة */
  s = s.split(/(\u0001\d+_\d+)/).map(x => x[0] === '\u0001' ? x : normAr(x)).join(' '); MT_PHR.forEach(([re, v]) => { s = s.replace(re, v); });
  const o = { models: [], loose: [], side: new Set(), qual: new Set(), words: [] }; let cur = null, pend = [];
  for (const t of s.split(/\s+/).filter(Boolean)) {
    let r = null; const pr = t.match(/^\u0001(\d+)_(\d+)$/);
    if (pr) { const a = mtYear(pr[1]), b = mtYear(pr[2]); if (a && b) r = [Math.min(a, b), Math.max(a, b)]; else continue; }
    else if (/^\d+$/.test(t)) { const y = t.length === 4 || t.length === 2 && (+t >= 80 || t[0] === '0' || ask && cur && +t >= 10) ? mtYear(t) : 0; if (y) r = [y, y]; else continue; }
    if (r) { if (cur) { pend.forEach(m => m.yrs.push(r)); if (!pend.includes(cur)) cur.yrs.push(r); pend.forEach(m => { m.done = true; }); } else o.loose.push(r); continue; }
    const w = mtW(t); if (MT_STOP.has(w) || w.length < 2) continue;
    if (MT_MODEL.has(w)) { cur = o.models.find(m => m.n === w) || { n: w, yrs: [] }; if (!o.models.includes(cur)) o.models.push(cur); pend = pend.filter(m => !m.done); pend.push(cur); continue; }
    if (MT_SIDE[w]) o.side.add(w); else if (MT_QUAL.has(w)) o.qual.add(w); else if (!o.words.includes(w)) o.words.push(w);
  }
  return o;
}
/* جودة الصنف كما كُتبت (originOf: من النص أو لاحقة الرقم). «ساكا ياباني» ساكا. فارغة إن لم تُكتب */
const mtNo = no => String(no || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const mtQual = (no, text) => { const o = originOf({ no, desc: text }).trim(); return o.startsWith('ساكا') ? 'ساكا' : o; };
/* علامة الجودة المختصرة كما تُكتب بخط اليد بجانب الصنف: SA وSAC وSACAA ساكا، وJP ياباني. وقد يُقرأ من SACAA آخرها فقط (caa) */
const MT_MARK = [['ساكا', /(^|[^\p{L}\d])(?:s\W?a\W?(?:c[acoeu]{0,4})?|a?caa+)(?=$|[^\p{L}\d])/iu], ['ياباني', /(^|[^\p{L}\d])jpn?(?=$|[^\p{L}\d])/iu]];
const MT_NOSA = /[\s_-]*(?:SA(?:C|CC|CA|CAA+)?|(?<=[\s_-])A?CAA+)\s*$/i;
/* علامة لا يعرفها البرنامج (مثل sasa التي تقلّد ساكا): لا تُهمل ولا تُعامل كأن الجودة غير مكتوبة؛ يُقدَّم ساكا ويُسأل الموظف.
   أسماء التقليد المعروفة تُلتقط من الاسم أيضًا (الرسالة المكتوبة لا عمود جودة فيها)، وأسماء السيارات والجهات ليست علامة */
/* علامات تقلّد ساكا أو تأتي بديلًا عنها: يُقدَّم ساكا ويظهر للموظف ما طلبه العميل. القائمة محددة، وما سواها يُقرأ كالمعتاد */
const MT_FAKE = /(^|[^\p{L}])(sasa+|ساسا|gmb)(?=$|[^\p{L}])/iu;
function mtOdd(l) {
  for (const f of ['no', 'desc', 'brand']) {
    const m = String(l[f] || '').match(f === 'no' ? /([\s_-]*)(sasa+|ساسا)\s*$/i : MT_FAKE); if (!m) continue;
    const rest = f === 'no' ? l.no.slice(0, m.index) : l[f].replace(MT_FAKE, '$1').replace(/\s+/g, ' ').trim();
    if (f === 'no') { if (l.desc === l.no) l.desc = rest; l.no = rest; } else if (f === 'desc') l.desc = rest || l.no; else l.brand = m[2];
    if (!l.brand) l.brand = m[2]; return m[2];
  }
  return '';
}
/* علامات بلدان يكتبها العميل: MAL ماليزي، وT تايواني، وQ تايلندي (الحرف في خانة العلامة وحدها، فهو في الاسم قد يكون طراز سيارة)، وتجاري هو الصيني */
const MT_KIND = [['ماليزي', /(^|[^\p{L}\d])mal(?:ay|aysia|eze)?(?=$|[^\p{L}\d])/iu, ['desc', 'brand']], ['تايواني', /^()\s*t\s*$/i, ['brand']], ['تايلندي', /^()\s*q\s*$/i, ['brand']], ['تجاري', /(^|[^\p{L}])(?:ال)?(?:تجاري|صيني|china)(?=$|[^\p{L}])/iu, ['desc', 'brand']]];
/* الجودة المطلوبة في سطر طلب: q الجودة، وsoft أنها لم تُكتب فتُعامل كياباني بلا ساكا. وتُزال العلامة من الرقم والاسم */
function mtWant(l) {
  let q = '';
  /* الملتصقة بالرقم (…G01SASA) تُفصل قبل أن تُقرأ آخرها SA */
  const glued = /sasa+\s*$|ساسا\s*$/i.test(l.no || '') ? mtOdd(l) : '';
  if (MT_NOSA.test(l.no) && mtNo(String(l.no).replace(MT_NOSA, '')).replace(/^[A-Z]+(?=\d)/, '').length >= 10) { if (l.desc === l.no) l.desc = l.no.replace(MT_NOSA, ''); l.no = l.no.replace(MT_NOSA, ''); q = 'ساكا'; }
  /* بخط اليد فوق رقم التسلسل المطبوع تُقرأ العلامة مخلوطة به (S1acaa) أو بحرف مشابه (sicaa) */
  if (/^(?:s[acoeuil]{1,6}|a?c+aa+|ac+a)$/i.test(String(l.brand || '').replace(/[\d\W_]/g, '')) && !/\p{Script=Arabic}/u.test(l.brand)) l.brand = 'SACAA';
  for (const [k, re] of MT_MARK) for (const f of ['desc', 'brand']) if (re.test(l[f] || '')) { q = q || k; l[f] = l[f].replace(re, '$1').trim(); }
  for (const [k, re, at] of MT_KIND) for (const f of at) if (!q && re.test(l[f] || '')) { q = k; l[f] = String(l[f]).replace(re, '$1').trim(); }
  if (!l.desc) l.desc = l.no;
  const odd = glued || (!q && mtOdd(l)); if (odd) return { q: 'ساكا', odd };
  q = q || mtQual(l.no, l.desc + ' ' + (l.brand || '')); return q ? { q } : { q: 'ياباني', soft: true };
}
/* 2 الجودة نفسها، 1 صنف بلا جودة مكتوبة وطلب بلا جودة، 0 غير ذلك */
const mtIs = (q, it, k) => q === k || k === 'تجاري' && (q === 'صيني' || /تجاري/.test(it.desc || ''));
const mtQOk = (it, w) => { const q = mtQual(it.no, it.desc); return mtIs(q, it, w.q) ? 2 : w.soft && !q ? 1 : 0; };
/* تطابق كلمتين مع احتمال خطأ حرف واحد في القراءة للكلمات الطويلة */
function mtEq(a, b) {
  if (a === b) return true; const x = a.length, y = b.length; if (Math.min(x, y) < 4 || Math.abs(x - y) > 1) return false;
  let i = 0; while (i < x && i < y && a[i] === b[i]) i++; if (!i) return false;
  return x === y ? a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) : x > y ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
const MT_MAX = 260; /* ما زادت فروقه عن هذا لا يُقترح: موديل أو سنة أخرى أو قطعة غيرها */
const mtOver = (A, B) => A.some(a => B.some(b => a[0] <= b[1] && b[0] <= a[1]));
/* الرقم الأساسي بلا حرف الماركة ولاحقة الجودة: الصنف الواحد بجوداته رقم واحد */
const MT_SUFX = /(SACAA|SACCA|SACA|JAPAN|JAPN|JPN|OEM|THAILAND|THLEND|TAIWAN|MALEZE|MALAYSIA|CHINA|KOREA|JORDAN|CASP|NEW|TW|CH|T)$/;
const mtBase = it => it.base || (it.base = it.ns.replace(MT_SUFX, '').slice(0, 10));
const mtAll = () => stkOn() ? qdbInit().concat(qdbStock().more) : qdbInit();
/* النتائج مرتبة: miss كلمات طلبها العميل ولم توجد، sure أي أنها الوحيدة المطابقة لكل ما كُتب (وإن تعددت جوداتها) */
function mtFind(desc, max = 8, want = null) {
  const q = mtParse(desc, true); if (!q.words.length) return [];
  const wq = want || (x => x && { q: x })(mtQual('', desc)), st = stkOn() ? qdbStock() : null, yq = q.models.flatMap(m => m.yrs).concat(q.loose), out = [];
  for (const it of mtAll()) {
    const d = it.mt || (it.mt = mtParse(it.desc)); if (!d.words.length) continue;
    const hit = q.words.filter(w => d.words.some(x => mtEq(w, x))); if (!hit.length) continue;
    const mm = q.models.length ? d.models.filter(m => q.models.some(x => x.n === m.n)) : d.models; if (q.models.length && d.models.length && !mm.length) continue;
    if ([...q.side].some(s => d.side.has(MT_SIDE[s]) && !d.side.has(s))) continue;
    const miss = q.words.filter(w => !hit.includes(w)), extra = d.words.filter(x => !q.words.some(w => mtEq(w, x)));
    const noSd = [...q.side].filter(s => !d.side.has(s)); if (q.models.length && !d.models.length) miss.push(q.models[0].n);
    const head = mtEq(q.words[0], d.words[0]), yd = (q.models.length ? mm : d.models).flatMap(m => m.yrs).concat(d.loose), yBad = yq.length && yd.length && !mtOver(yq, yd), yNo = yq.length && !yd.length;
    if (!head && miss.length) continue;
    const qBad = wq && !mtQOk(it, wq) ? 1 : 0, s = st && st.by.get(it.nn), more = [...d.side].filter(x => !q.side.has(x)).length;
    const fit = miss.length * 120 + noSd.length * 60 + (head ? 0 : 200) + (yBad ? 400 : yNo ? 60 : 0) + qBad * 60 + extra.length * 25 + more * 15;
    if (fit > MT_MAX) continue; miss.push(...noSd);
    out.push({ it: s ? { ...it, price: it.price || s.price, qty: s.qty } : it, base: mtBase(it), miss, extra, qBad, yBad: !!yBad, yNo: !!yNo, yq, yd, head, fit, sc: fit + (s ? s.qty > 0 ? 0 : 20 : st ? 45 : 0) + (it.price > 0 || s && s.price > 0 ? 0 : 30) });
  }
  out.sort((a, b) => a.sc - b.sc); const top = out[0]; if (!top) return [];
  const good = m => m.head && !m.miss.length && !m.yBad && !m.qBad, near = out.filter(m => good(m) && m.fit <= top.fit + 49); top.sure = good(top) && !top.yNo && near.every(m => m.base === top.base);
  return out.slice(0, max);
}
/* بالرقم: مع لاحقته مطابق تمامًا، وبدونها كل جوداته، ثم ما يختلف بحروف تلتبس في القراءة (O/0 وI/1 وS/5 وB/8 وZ/2) */
const mtFold = s => s.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2');
/* خط اليد يخلط أرقامًا متشابهة (1 و7…). رقم كامل ليس عندنا: تُعرض الأرقام المختلفة عنه في خانة واحدة متشابهة، ولا يُبدَّل المكتوب إلا باختيار الموظف */
const MT_ALIKE = new Set(['17', '06', '08', '38', '56', '49']);
function mtNear(no, want, text, max = 4) {
  const b = mtNo(no).replace(/^[A-Z]+(?=\d)/, '').slice(0, 10); if (b.length < 10) return [];
  const near = x => { if (x.length !== b.length) return false; let at = -1; for (let k = 0; k < b.length; k++) if (x[k] !== b[k]) { if (at >= 0) return false; at = k; } return at >= 0 && MT_ALIKE.has([x[at], b[at]].sort().join('')); };
  const st = stkOn() ? qdbStock() : null, all = mtAll();
  /* الرقم نفسه عندنا بجودة أخرى: ليس خطأ قراءة، فلا يُقترح غيره */
  if (all.some(i => mtBase(i) === b)) return [];
  /* لا يُقترح ما يعاكس الجهة المكتوبة (أمامي لطلب خلفي، يمين ليسار) */
  const side = mtParse(text || '').side, against = i => { const s = mtParse(i.desc).side; return [...side].some(w => s.has(MT_SIDE[w]) && !s.has(w)); };
  return all.filter(i => near(mtBase(i)) && !against(i)).map(it => { const s = st && st.by.get(it.nn); return { it: s ? { ...it, price: it.price || s.price, qty: s.qty } : it, base: mtBase(it) }; }).sort((a, c) => want ? mtQOk(c.it, want) - mtQOk(a.it, want) : 0).slice(0, max);
}
function mtByNo(no, want = null, max = 8) {
  const u = String(no || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), b = u.replace(/^[A-Z]+(?=\d)/, ''); if (b.length < 5) return [];
  const all = mtAll(), st = stkOn() ? qdbStock() : null, ex = u !== b || b.length > 10 ? all.filter(i => i.nn === u || b.length > 10 && i.ns === b) : [], /* كُتب رمز الصنف كاملًا */ 
    f = mtFold(b), l = ex.length ? ex : (x => x.length ? x : all.filter(i => mtFold(i.ns).startsWith(f)))(all.filter(i => i.ns.startsWith(b)));
  const r = l.map(it => { const s = st && st.by.get(it.nn); return { it: s ? { ...it, price: it.price || s.price, qty: s.qty } : it, base: mtBase(it), sc: (s ? s.qty > 0 ? 0 : 20 : st ? 45 : 0) + (it.price > 0 || s && s.price > 0 ? 0 : 30) }; }).sort((a, c) => a.sc - c.sc);
  /* الجودة المكتوبة لا تُبدَّل بغيرها: إن لم تكن عندنا فالاختيار للموظف */
  if (want) r.sort((a, c) => mtQOk(c.it, want) - mtQOk(a.it, want));
  if (r[0]) r[0].sure = b.length >= 10 && r.every(m => m.base === r[0].base) && (!want || mtQOk(r[0].it, want) || !!want.soft && ex.length > 0); return r.slice(0, max);
}
