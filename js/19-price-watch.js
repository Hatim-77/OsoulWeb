/* مراقب الأسعار: يقارن سعر كل مورد في المقارنة بتاريخ أسعار كل قوائم الموردين المحفوظة (حساب إحصائي محلي، بلا استدعاء ذكاء ولا تخزين على الجهاز).
   يكشف (1) سعرًا يخالف المعتاد لذلك الصنف عند بقية الموردين، (2) تغيّر سعر المورد نفسه عن قائمته السابقة، (3) مورّدًا محفوظًا قائمته أرخص من الموجود في المقارنة */
const PW = { sig: '', idx: new Map(), memo: new Map(), SPREAD: 0.3, OWN: 0.2, MIN_SUP: 3, FRESH: 60 * 864e5, ALT: 0.05 };
const pwMed = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const pwDays = ms => Math.max(0, Math.round((Date.now() - ms) / 864e5));
const pwAgo = n => n === 0 ? 'اليوم' : n === 1 ? 'قبل يوم' : n === 2 ? 'قبل يومين' : n <= 10 ? 'قبل ' + n + ' أيام' : 'قبل ' + n + ' يومًا';
/* فهرس: رقم القطعة ← نقاط السعر (المورد، تاريخ القائمة، السعر) من كل القوائم المحفوظة عدا قوائمي أنا */
function pwBuild() {
  const lists = saved.filter(f => !f.mine && f.rows && f.map), sig = lists.map(f => [f.id, f.rows.length, f.edited || 0, f.date || 0, f.hdr].join(':')).join('|');
  if (sig === PW.sig) return PW.idx;
  const idx = new Map();
  lists.forEach(f => { const at = +f.date || 0, seen = new Set(); try { itemsOf(f).forEach(it => { const k = partKey(it.no); if (!k || !(it.price > 0)) return; const sk = k + '|' + it.price; if (seen.has(sk)) return; seen.add(sk); let a = idx.get(k); if (!a) idx.set(k, a = []); a.push({ fid: f.id, sup: f.name || '', at, price: it.price }); }); } catch (_) { } });
  PW.sig = sig; PW.idx = idx; PW.memo = new Map(); return idx;
}
/* أحدث نقطة لكل مورد (بالاسم)، مع استبعاد قائمة معينة */
function pwLatest(k, exFid) {
  const m = new Map(); (pwBuild().get(k) || []).forEach(p => { if (p.fid === exFid) return; const o = m.get(p.sup); if (!o || p.at > o.at) m.set(p.sup, p); }); return m;
}
/* فحص سعر خلية: يعيد { kind:'hi'|'lo', dev, med, n } أو { own } أو null */
function pwCell(no, fid, price) {
  const k = partKey(no); if (!k || !(price > 0)) return null; const mk = k + '|' + fid + '|' + price; if (PW.memo.has(mk)) return PW.memo.get(mk);
  const f = saved.find(x => x.id === fid), sup = f ? f.name || '' : '', lat = pwLatest(k, fid); let out = null;
  const others = [...lat.values()].filter(p => p.sup !== sup);
  if (others.length >= PW.MIN_SUP) { const md = pwMed(others.map(p => p.price)), dev = price / md - 1; if (dev >= PW.SPREAD) out = { kind: 'hi', dev, med: md, n: others.length }; else if (dev <= -PW.SPREAD) out = { kind: 'lo', dev, med: md, n: others.length }; }
  const mine = lat.get(sup); if (mine && mine.at < (f && +f.date || Infinity) && mine.price > 0) { const ch = price / mine.price - 1; if (Math.abs(ch) >= PW.OWN) out = Object.assign(out || {}, { own: { was: mine.price, ch, days: pwDays(mine.at) } }); }
  PW.memo.set(mk, out); return out;
}
/* شارة داخل خلية السعر */
function pwMark(g, fid, c) {
  const r = pwCell(g.no || c.no, fid, c.price); if (!r) return '';
  const tip = [r.kind ? (r.kind === 'hi' ? 'أعلى' : 'أدنى') + ' من المعتاد عند بقية الموردين بنحو ' + Math.round(Math.abs(r.dev) * 100) + '% (المعتاد ' + nf.format(Math.round(r.med)) + '، من ' + r.n + ' موردين)' : '', r.own ? 'تغيّر عن قائمته السابقة (' + nf.format(r.own.was) + '، ' + pwAgo(r.own.days) + ') بنحو ' + Math.round(Math.abs(r.own.ch) * 100) + '%' : ''].filter(Boolean).join('، ');
  const up = r.kind ? r.kind === 'hi' : r.own.ch > 0, pc = Math.round(Math.abs(r.kind ? r.dev : r.own.ch) * 100);
  return `<span class="pw ${r.kind || 'own'} ${up ? 'up' : 'dn'}" title="${esc(tip)}" aria-label="${esc(tip)}">${up ? '▲' : '▼'} ${pc}%</span>`;
}
/* أرخص مورد محفوظ قائمته حديثة وليس ضمن المقارنة الحالية، إن كان أرخص من أقل سعر فيها بنسبة ملحوظة */
function pwAlt(g) {
  const k = partKey(g.no); if (!k || !(g.min > 0)) return ''; const mk = 'alt|' + k + '|' + g.min + '|' + files.map(f => f.id).join(','); if (PW.memo.has(mk)) return PW.memo.get(mk);
  const cur = new Set(files.map(f => f.name)), now = Date.now(); let best = null;
  pwLatest(k, null).forEach(p => { if (cur.has(p.sup) || now - p.at > PW.FRESH || !(p.price <= g.min * (1 - PW.ALT))) return; if (!best || p.price < best.price) best = p; });
  const h = best ? `<span class="pw alt" title="${esc('قائمة ' + best.sup + ' المحفوظة (' + pwAgo(pwDays(best.at)) + ') أرخص من أقل سعر في المقارنة الحالية بنحو ' + Math.round((1 - best.price / g.min) * 100) + '%، وهي غير مشاركة فيها')}">أرخص عند ${esc(best.sup)}: ${nf.format(best.price)}</span>` : '';
  PW.memo.set(mk, h); return h;
}
/* ملاحظات المساعد: أكثر الأسعار مخالفةً للمعتاد في المقارنة الحالية */
function pwAdviceHtml(cmp) {
  if (!cmp || !cmp.length) return ''; const out = [];
  cmp.forEach(g => Object.entries(g.cells).forEach(([fid, c]) => { const r = pwCell(g.no || c.no, fid, c.price); if (r && r.kind) out.push({ g, fid, c, r }); }));
  out.sort((a, b) => Math.abs(b.r.dev) - Math.abs(a.r.dev));
  const li = out.slice(0, 5).map(x => { const f = files.find(y => y.id === x.fid); return `<li><button type="button" class="advb" data-vsn="${esc(String(x.c.no || x.g.desc).slice(0, 40))}"><b>${esc(x.g.desc.slice(0, 60))}</b><span>${esc(f ? f.name : '')}: ${nf.format(x.c.price)} ر.س، والمعتاد عند ${x.r.n} موردين ${nf.format(Math.round(x.r.med))} (${x.r.dev > 0 ? 'أعلى' : 'أدنى'} بنحو ${Math.round(Math.abs(x.r.dev) * 100)}%)</span></button></li>`; }).join('');
  return `<div class="adv"><div class="advh"><b>أسعار تخالف المعتاد</b><small>مقارنة بتاريخ أسعار كل قوائم الموردين المحفوظة</small></div>
    <div class="advg"><div class="advc ${out.length ? 'w' : ''}"><div class="l">أصناف سعرها بعيد عن المعتاد</div><div class="v">${out.length}</div><div class="s">${out.length ? 'تُعلَّم بشارة ▲ أو ▼ بجانب السعر. تحتاج مراجعة قبل الشراء، فقد تكون خطأ قراءة أو فرصة.' : 'أسعار هذه المقارنة ضمن المعتاد لأصنافها.'}</div></div></div>
    ${li ? `<ul class="advl">${li}</ul>${out.length > 5 ? `<div class="s">وهناك ${out.length - 5} أخرى.</div>` : ''}` : ''}</div>`;
}
