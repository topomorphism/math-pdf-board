/* 畫面：首頁、連線設定、上課畫面 */
(() => {
'use strict';
const h = (t, a, ...k) => { const e = document.createElement(t); Object.entries(a || {}).forEach(([n, v]) => { if (v == null || v === false) return; if (n === 'cls') e.className = v; else if (n === 'on') Object.entries(v).forEach(([x, f]) => e.addEventListener(x, f)); else e.setAttribute(n, v === true ? '' : v); }); e.append(...k.flat(9).filter(x => x != null && x !== false)); return e; };
const $ = s => document.querySelector(s), base = p => p.split('/').pop().replace(/\.pdf$/i, ''), TERM = /^\d{2,3}-[12]$/, T0 = '115-1';
/* 檔案放在 pdf/學期/資料夾/檔名.pdf；以前上傳、沒有學期的算 115-1 */
const where = p => { const a = p.split('/').slice(1, -1), term = TERM.test(a[0] || '') ? a.shift() : T0; return { term, dir: a.join('/') }; }, mkPath = (term, dir) => n => `pdf/${term}/${dir ? dir + '/' : ''}${n}.pdf`, byName = (a, b) => a.localeCompare(b, 'zh-Hant', { numeric: true });
const mb = n => n < 1e5 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB', when = t => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
let P = null; // 上課畫面
let tT = 0; const toast = window.toast = m => { document.querySelectorAll('.toast').forEach(e => e.remove()); const e = h('div', { cls: 'toast', role: 'status' }, m); (P ? P.el : document.body).append(e); clearTimeout(tT); tT = setTimeout(() => e.remove(), 3200); };
const PREP = 'prep';
/* ---------- 對話框 ---------- */
function dlg(build) { return new Promise(ok => { const d = h('dialog'); let v = null; const done = x => { v = x; d.close(); }; d.append(...[build(done, d)].flat()); d.addEventListener('close', () => { d.remove(); ok(v); }); (P ? P.el : document.body).append(d); d.showModal(); }); }
const btn = (t, f, c = '') => h('button', { type: 'button', cls: 'btn ' + c, on: { click: f } }, t);
const sure = (t, m, yes, bad) => dlg(done => h('div', { cls: 'col' }, h('h2', null, t), h('p', null, m), h('div', { cls: 'row end' }, btn('取消', () => done(false)), btn(yes, () => done(true), bad ? 'bad' : 'pri'))));
const nameOf = c => c === PREP ? '備課' : ((CL.find(x => x.id === c) || {}).name || '這一班');
PB.onConflict(async o => { const first = await firstOf(o.doc); return dlg((done, d) => { d.addEventListener('cancel', e => e.preventDefault()); const pg = o.pages.slice().sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(k => labOf(k, first)).join('、'); return h('div', { cls: 'col' }, h('h2', null, '筆跡有兩個版本'), h('p', null, `「${nameOf(o.cls)}」第 ${pg} 頁，平板和線上都改過。要用哪一份？`), h('p', { cls: 'sub' }, `平板：${when(o.local)}　線上：${when(o.remote)}。沒選的那一份會留在平板備份。`), h('div', { cls: 'row end' }, btn('用線上的', () => done(true)), btn('用平板的', () => done(false), 'pri'))); }); });
let CL = [];
const loadCL = async () => { CL = (await PB.classes()).list.slice().sort((a, b) => byName(a.name, b.name)); }, inTerm = (c, t) => !c.terms || c.terms.includes(t), newCls = (name, t) => ({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, terms: [t] });

/* ---------- 狀態 ---------- */
const ST = { off: ['', '只存在平板'], load: ['', '連線中'], ok: ['ok', '已存到線上'], wait: ['wait', '還沒上傳'], up: ['wait', '上傳中'], bad: ['bad', '儲存失敗'] };
const paintSt = () => { const s = PB.state, [c, t] = ST[s.k]; document.querySelectorAll('.st').forEach(e => { e.className = 'st ' + c; e.textContent = s.m || t; }); };
const stBtn = () => h('button', { type: 'button', cls: 'st', 'aria-live': 'polite', title: '點一下立刻儲存', on: { click: async () => { if (!PB.conf || PB.state.k === 'bad') return setup(); if (P) window.DRAW.flush(); await new Promise(r => setTimeout(r, 150)); await PB.flush(); toast(PB.state.k === 'ok' ? '已存到線上' : PB.state.m || '還沒上傳'); } } });

/* ---------- 連線設定 ---------- */
const setup = () => !PB.conf ? form() : dlg(done => h('div', { cls: 'col' }, h('h2', null, '線上儲存'), h('p', null, '已連到私人專案 ', h('b', null, PB.conf.repo)), h('p', { cls: 'sub' }, '中斷連線後，這個網頁會鎖住，要重新輸入金鑰才能用。平板上的 PDF 和筆跡會留著，重新連線就看得到。'), h('div', { cls: 'row end' }, btn('中斷連線', async () => { await PB.disconnect(); done(); location.reload(); }), btn('換金鑰', () => { done(); form(); }), btn('關閉', () => done(), 'pri'))));
const form = page => { const make = done => {
  const repo = h('input', { name: 'repo', value: PB.conf ? PB.conf.repo : '', placeholder: '帳號/專案名稱', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', required: true }), key = h('input', { name: 'key', type: 'password', autocomplete: 'off', required: true, placeholder: 'github_pat_…' }), err = h('p', { cls: 'err', role: 'alert' }), go = h('button', { cls: 'btn pri', type: 'submit' }, '連線');
  return h('form', { on: { submit: async e => { e.preventDefault(); err.textContent = ''; go.disabled = true; go.textContent = '連線中'; try { await PB.connect(repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''), key.value.trim()); done(true); await PB.refresh(); await loadCL(); $('#home').replaceChildren(); home(); toast('連線成功'); } catch (x) { err.textContent = x.message; go.disabled = false; go.textContent = '連線'; } } } },
    h('h2', null, page ? '數學講堂' : '連到私人專案'), h('p', { cls: 'sub' }, (page ? '請輸入金鑰。' : '') + '金鑰只存在這台裝置，不會寫進網頁。不要在公用電腦輸入。'), h('label', null, '私人專案（帳號/專案名稱）', repo), h('label', null, '金鑰', key), err, h('div', { cls: 'row end' }, !page && btn('取消', () => done()), go));
}; return page === true ? make(() => {}) : dlg(make); };

/* ---------- 首頁 ---------- */
let homeN = 0; async function home() { const no = ++homeN;
  if (P) return; if (!PB.conf) { if (!document.querySelector('#home form')) { $('#home').replaceChildren(h('main', { cls: 'lock' }, form(true))); document.querySelector('#home input').focus(); } return; } // 沒有金鑰：只有輸入畫面
  const F = await PB.files(); await loadCL(); await adopt(F); const L = await PB.libGet(), V = { term: T0, v: 'all', ...((await PB.kv.get('view')) || {}) }, TM = termsOf(F, L); if (!TM.includes(V.term)) V.term = TM[0];
  const all = F.filter(f => where(f.path).term === V.term), dirs = dirsOf(F, L, V.term), cls = CL.filter(c => inTerm(c, V.term)), c = V.v.startsWith('c:') && cls.find(x => 'c:' + x.id === V.v), d = V.v.startsWith('d:') && dirs.includes(V.v.slice(2)) ? V.v.slice(2) : null, as = f => L['as|' + f.sha] || [];
  const show = c ? all.filter(f => as(f).includes(c.id)) : d != null ? all.filter(f => where(f.path).dir === d) : all, lb = {}, prog = f => c && L[`pg|${f.sha}|${c.id}`]; for (const f of show) if (prog(f)) lb[f.sha] = labOf(prog(f).k, await firstOf(f.sha));
  const cont = c && show.filter(prog).sort((a, b) => prog(b).t - prog(a).t)[0], cv = await covers(show); if (P || no !== homeN) return;
  const to = o => async () => { await PB.kv.set('view', { ...V, ...o }); home(); }, nav = (v, t, n, ic) => h('button', { type: 'button', cls: 'nv', 'aria-current': (c ? 'c:' + c.id : d != null ? 'd:' + d : 'all') === v ? 'page' : null, on: { click: to({ v }) } }, ic && icon(ic), h('span', null, t), n != null && h('small', null, n)), cnt = id => all.filter(f => as(f).includes(id)).length;
  const card = f => { const w = where(f.path), who = cls.filter(x => as(f).includes(x.id)).map(x => x.name).join('、'), sub = c ? (lb[f.sha] ? `上到第 ${lb[f.sha]} 頁` : '還沒上') : who || '還沒指定班級', st = !PB.conf ? '' : f.up ? '還沒上傳' : f.here ? '' : '要下載'; return h('div', { cls: 'fw' }, h('button', { type: 'button', cls: 'file', on: { click: () => start(f, c ? c.id : PREP) } }, h('span', { cls: 'cv', 'data-cv': f.sha }, cv[f.sha] ? h('img', { src: cv[f.sha], alt: '' }) : h('i', null, base(f.path).slice(0, 1))), h('b', null, base(f.path)), h('span', { cls: 'dr' }, w.dir || '—'), h('span', { cls: 'sub' }, [sub, st].filter(Boolean).join('・'))), h('button', { type: 'button', cls: 'dots', 'aria-label': `「${base(f.path)}」改名、搬移、指定班級、刪除`, on: { click: () => editPdf(f) } }, '⋯')); };
  const look = (await PB.kv.get('look')) || 'cover'; if (P || no !== homeN) return; const sw = h('div', { cls: 'sw', role: 'group', 'aria-label': '顯示方式' }, [['cover', '封面'], ['list', '清單']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(look === k), on: { click: async () => { await PB.kv.set('look', k); home(); } } }, t)));
  const csz = (await PB.kv.get('csz')) || 'm'; if (P || no !== homeN) return; const szs = h('div', { cls: 'sw', role: 'group', 'aria-label': '縮圖大小' }, [['l', '大'], ['m', '中'], ['s', '小']].map(([k, t]) => h('button', { type: 'button', 'aria-label': '縮圖' + t, 'aria-pressed': String(csz === k), on: { click: async () => { await PB.kv.set('csz', k); home(); } } }, t)));
  const title = c ? c.name : d != null ? d : '全部檔案', acts = c ? [btn('挑選講義', () => pick(c, all, L))] : d != null ? [btn('改名', () => dirName(V.term, d)), btn('刪除', () => dirDel(V.term, d, show.length))] : [];
  const empty = c ? [h('b', null, `${c.name} 還沒有講義`), h('p', { cls: 'sub' }, all.length ? '從這學期的檔案挑，或加入新的 PDF。' : '加入 PDF，就會放進這一班。'), all.length ? btn('挑選講義', () => pick(c, all, L), 'pri') : btn('加入 PDF', addPdf, 'pri')] : [h('b', null, d != null ? '這個資料夾是空的' : `${V.term} 還沒有 PDF`), h('p', { cls: 'sub' }, d != null ? '加入 PDF，或從其他檔案的「⋯」搬進來。' : '加入一份 PDF，就能開始寫字和畫圖。'), btn('加入 PDF', addPdf, 'pri')];
  const y = scrollY; $('#home').replaceChildren(
    h('header', { cls: 'top' }, h('div', { cls: 'wrap' }, h('h1', null, '數學講堂'), h('div', { cls: 'terms', role: 'group', 'aria-label': '學期' }, TM.map(t => h('button', { type: 'button', 'aria-pressed': String(t === V.term), on: { click: to({ term: t, v: 'all' }) } }, t)), h('button', { type: 'button', 'aria-label': '新增學期', title: '新增學期', on: { click: () => newTerm(TM) } }, '＋')), h('span', { cls: 'sp' }), stBtn(), btn('線上儲存', setup, 'ghost'), btn('加入 PDF', addPdf))),
    h('div', { cls: 'wrap lay' }, h('nav', { cls: 'side', 'aria-label': '班級和資料夾' }, h('div', { cls: 'sh' }, h('span', null, '班級'), h('button', { type: 'button', cls: 'lk', on: { click: () => manage(V.term) } }, cls.length ? '管理' : '＋ 新增')), h('div', { cls: 'nl' }, cls.map(x => nav('c:' + x.id, x.name, cnt(x.id)))), h('div', { cls: 'sh' }, h('span', null, '檔案'), h('button', { type: 'button', cls: 'lk', on: { click: () => dirManage(V.term) } }, dirs.length ? '管理' : '＋ 新增')), h('div', { cls: 'nl' }, nav('all', '全部檔案', all.length, 'all'), dirs.map(x => nav('d:' + x, x, all.filter(f => where(f.path).dir === x).length, 'dir')))),
      h('main', null, h('div', { cls: 'mh' }, h('h2', null, title), acts, show.length > 0 && h('div', { cls: 'vw' }, look === 'cover' && h('span', { cls: 'vl' }, '縮圖'), look === 'cover' && szs, sw)), cont && h('button', { type: 'button', cls: 'cont', on: { click: () => start(cont, c.id) } }, icon('play'), h('span', null, h('small', null, '繼續上次'), h('b', null, `${base(cont.path)}　第 ${lb[cont.sha]} 頁`)), h('span', { cls: 'op' }, '打開')), show.length ? [look === 'list' && h('div', { cls: 'lh', 'aria-hidden': 'true' }, h('span', null, '講義'), h('span', { cls: 'dr' }, '資料夾'), h('span', null, c ? '進度' : '班級')), h('div', { cls: 'files' + (look === 'list' ? ' ls' : ' c' + csz) }, show.map(card))] : h('div', { cls: 'empty' }, empty))));
  paintSt(); scrollTo(0, y); makeCovers(show);
}
/* 以前寫過筆跡、還沒指定班級的 PDF：自動算成那幾班在用 */
async function adopt(F) { const L = await PB.libAll(), I = PB.inkOf(), o = {}; F.forEach(f => { const e = L['as|' + f.sha]; if (e && e.v.length) return; const seen = Object.keys(L).filter(k => k.startsWith(`pg|${f.sha}|`) && L[k].v && (!e || L[k].v.t > e.t)).map(k => k.split('|')[2]), a = [...new Set([...(e ? [] : I[f.sha] || []), ...seen])].filter(id => CL.some(c => c.id === id)); if (a.length) o['as|' + f.sha] = a; }); if (Object.keys(o).length) await PB.libSet(o); }
const ICON = { all: 'M5 4h9l5 5v11H5zM14 4v5h5', dir: 'M3 6h6l2 2h10v11H3z', play: 'M8 5l11 7-11 7z' };
function icon(k) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); s.append(p); return s; }
const termsOf = (F, L) => [...new Set([T0, '115-2', ...F.map(f => where(f.path).term), ...Object.keys(L).filter(k => k.startsWith('term|') && L[k]).map(k => k.slice(5))])].sort(byName);
const dirsOf = (F, L, t) => [...new Set([...F.map(f => where(f.path)).filter(w => w.term === t && w.dir).map(w => w.dir), ...Object.keys(L).filter(k => k.startsWith(`dir|${t}|`) && L[k]).map(k => k.slice(5 + t.length))])].sort(byName);
/* 封面：PDF 第一頁，做好存在平板 */
const CV = new Map(); async function covers(F) { const o = {}; for (const f of F) { if (!CV.has(f.sha)) { const b = await PB.kv.get('cv|' + f.sha); if (b) CV.set(f.sha, URL.createObjectURL(b)); } o[f.sha] = CV.get(f.sha); } return o; }
async function saveCover(sha, doc) { if (CV.has(sha)) return; const pg = await doc.getPage(1), a = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 420 / a.width }), c = document.createElement('canvas'); c.width = 420; c.height = Math.min(Math.round(v.height), 600); await pg.render({ canvas: c, viewport: v }).promise; const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8)); if (!b) return; await PB.kv.set('cv|' + sha, b); CV.set(sha, URL.createObjectURL(b)); }
let cvBusy = false, cvNext = null; async function makeCovers(F) { if (cvBusy) { cvNext = F; return; } cvBusy = true; try { for (const f of F) { if (P || opening) return; if (CV.has(f.sha) || !f.here) continue; const b = await PB.peek(f.sha); if (!b) continue; let d; try { d = await openDoc(b); await saveCover(f.sha, d); } catch (e) { CV.set(f.sha, ''); } finally { if (d && d.destroy) d.destroy(); } document.querySelectorAll(`[data-cv="${f.sha}"]`).forEach(e => { if (CV.get(f.sha)) e.replaceChildren(h('img', { src: CV.get(f.sha), alt: '' })); }); } } finally { cvBusy = false; const n = cvNext; cvNext = null; if (n) makeCovers(n); } }
/* 取消某班後，那班寫過筆跡的話，問要留著還是清空。清空後再加回來，會重新帶入備課 */
async function dropCls(list) { // list：[{ sha, name, cls }]
  const W = []; for (const o of list) { try { await PB.pull(o.sha, o.cls, 6000); } catch (e) {} const A = await PB.ink.all(o.sha, o.cls), n = Object.values(A).filter(v => PB.has(v.d)).length; if (n) W.push({ ...o, n }); } if (!W.length) return 0;
  const v = await dlg(done => { const box = h('div', { cls: 'cks one' }, W.map((o, i) => h('label', { cls: 'ck' }, h('input', { type: 'checkbox', value: i }), h('span', null, `清空「${nameOf(o.cls)}」的筆跡`, h('small', null, `${o.name}，${o.n} 頁有筆跡`))))); return h('div', { cls: 'col' }, h('h2', null, '筆跡要清空嗎？'), h('p', null, '已經從班級取消。寫過的筆跡預設會留著，要清空的請勾選。'), box, h('p', { cls: 'sub' }, '清空後不能復原。備課和其他班不受影響。'), h('div', { cls: 'row end' }, btn('全部留著', () => done([])), btn('清空勾選的', () => { const a = [...box.querySelectorAll('input:checked')].map(i => W[i.value]); if (!a.length) { toast('請先勾選要清空的班級'); return; } done(a); }, 'bad'))); }) || [];
  for (const o of v) { const t = Date.now(), A = await PB.ink.all(o.sha, o.cls), q = await PB.rec(o.sha, o.cls); await PB.ink.put(o.sha, o.cls, Object.fromEntries(Object.keys(A).map(k => [k, { t, d: {} }]))); q.blanks = {}; q.bt = t; q.init = false; await PB.setRec(o.sha, o.cls, q); await PB.mark(o.sha, o.cls); await PB.libSet({ [`pg|${o.sha}|${o.cls}`]: null }); }
  if (v.length) toast(`已清空 ${v.map(o => nameOf(o.cls)).join('、')} 的筆跡`); return v.length;
}
/* ---------- 整理檔案的對話框 ---------- */
const opt = (v, t, on) => h('option', { value: v, selected: on }, t);
function dirPick(dirs, now) { const n = h('input', { placeholder: '新資料夾的名稱', maxlength: 40, hidden: true, 'aria-label': '新資料夾的名稱' }), s = h('select', { name: 'dir', on: { change: () => { n.hidden = s.value !== '+'; if (!n.hidden) n.focus(); } } }); s.append(opt('', '不放資料夾', !now), ...dirs.map(x => opt('/' + x, x, x === now)), opt('+', '＋ 新資料夾')); return { s, n, get v() { return s.value === '+' ? PB.clean(n.value) : s.value.slice(1); } }; }
function clsPick(term, on) { const box = h('div', { cls: 'cks' }), n = h('input', { name: 'newcls', placeholder: '新增班級，例如：301', maxlength: 20, 'aria-label': '新增班級' }); const draw = t => box.replaceChildren(...CL.filter(c => inTerm(c, t)).map(c => h('label', { cls: 'ck' }, h('input', { type: 'checkbox', value: c.id, checked: on.includes(c.id) }), h('span', null, c.name)))); draw(term); return { box, n, draw, async get(t) { const v = [...box.querySelectorAll('input:checked')].map(i => i.value), nm = n.value.trim(); if (nm) { let c = CL.find(x => x.name === nm && inTerm(x, t)); if (!c) { c = newCls(nm, t); await PB.setClasses([...(await PB.classes()).list, c]); await loadCL(); } v.push(c.id); } return [...new Set(v)]; } }; }
const ask = (t, label, val, ok, hint) => dlg(done => { const i = h('input', { name: 'name', value: val || '', maxlength: 60, required: true, placeholder: hint || '' }), err = h('p', { cls: 'err', role: 'alert' }); return h('form', { on: { submit: async e => { e.preventDefault(); const m = await ok(i.value.trim()); if (m) err.textContent = m; else done(true); } } }, h('h2', null, t), h('label', null, label, i), err, h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { type: 'submit', cls: 'btn pri' }, '儲存'))); });
const newTerm = TM => ask('新增學期', '學期', '', async v => { if (!TERM.test(v)) return '請照「116-1」這樣輸入。'; if (TM.includes(v)) return '這個學期已經有了。'; await PB.libSet({ ['term|' + v]: true }); await PB.kv.set('view', { term: v, v: 'all' }); home(); }, '例如：116-1');
const dirName = (term, old) => ask(old == null ? '新增資料夾' : '資料夾改名', '資料夾名稱', old, async v => { v = PB.clean(v); if (!v) return '請輸入名稱。'; if (v === old) return; const F = await PB.files(), L = await PB.libGet(); if (dirsOf(F, L, term).includes(v)) return '已經有同名的資料夾。';
  if (old != null) { const M = F.filter(f => { const w = where(f.path); return w.term === term && w.dir === old; }).map(f => ({ from: f.path, to: mkPath(term, v)(base(f.path)), sha: f.sha })); if (M.length) await PB.moves(M); } await PB.libSet({ [`dir|${term}|${v}`]: true, ...(old != null ? { [`dir|${term}|${old}`]: false } : {}) }); await PB.kv.set('view', { term, v: 'd:' + v }); home(); }, '例如：空間向量');
/* 資料夾管理：和班級的「管理」同一種做法，一次改好幾個 */
async function dirManage(term) {
  const F = await PB.files(), D = dirsOf(F, await PB.libGet(), term), num = d => F.filter(f => { const w = where(f.path); return w.term === term && w.dir === d; }), off = new Set();
  const A = await dlg(done => { const box = h('div', { cls: 'col' }), err = h('p', { cls: 'err', role: 'alert' }), row = old => { const i = h('input', { value: old || '', maxlength: 40, 'aria-label': '資料夾名稱', placeholder: '例如：空間向量' }); i.old = old; const e = h('div', { cls: 'crow' }, i, btn('移除', () => { const n = old ? num(old).length : 0; if (n) { err.textContent = `「${old}」裡還有 ${n} 份 PDF，請先搬走或刪除。`; return; } if (old) off.add(old); err.textContent = ''; e.remove(); })); return e; };
    box.append(...(D.length ? D : ['']).map(row)); return h('form', { on: { submit: e => { e.preventDefault(); const L = [...box.querySelectorAll('input')].map(i => ({ old: i.old, name: PB.clean(i.value) })); if (L.some(x => x.old && !x.name)) { err.textContent = '名稱不能空白。'; return; } const N = L.filter(x => x.name); if (new Set(N.map(x => x.name)).size < N.length) { err.textContent = '有兩個資料夾同名。'; return; } const c = N.find(x => x.old !== x.name && D.includes(x.name) && !off.has(x.name)); if (c) { err.textContent = `「${c.name}」還在使用，請換一個名稱，或分兩次改。`; return; } done(N); } } }, h('h2', null, `${term} 的資料夾`), h('p', { cls: 'sub' }, '改名後，裡面的 PDF 和筆跡都會留著。'), box, err, h('div', { cls: 'row' }, btn('＋ 再加一個', () => { const e = row(''); box.append(e); e.firstChild.focus(); })), h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { cls: 'btn pri', type: 'submit' }, '儲存'))); });
  if (!A) return; const o = {}, M = []; off.forEach(d => { o[`dir|${term}|${d}`] = false; }); A.forEach(x => { o[`dir|${term}|${x.name}`] = true; if (x.old && x.old !== x.name) { o[`dir|${term}|${x.old}`] = false; num(x.old).forEach(f => M.push({ from: f.path, to: mkPath(term, x.name)(base(f.path)), sha: f.sha })); } });
  if (M.length) await PB.moves(M); await PB.libSet(o); const V = await PB.kv.get('view'), x = V && A.find(a => a.old && V.v === 'd:' + a.old); if (x) await PB.kv.set('view', { ...V, v: 'd:' + x.name }); home();
}
async function dirDel(term, d, n) { if (n) { toast('資料夾裡還有 PDF，請先搬走或刪除'); return; } if (!await sure('刪除資料夾？', `「${d}」是空的，刪除後不會影響任何 PDF。`, '刪除', 1)) return; await PB.libSet({ [`dir|${term}|${d}`]: false }); await PB.kv.set('view', { term, v: 'all' }); home(); }
const editPdf = async f => { const F = await PB.files(), L = await PB.libGet(), w = where(f.path), TM = termsOf(F, L); await dlg(done => {
  const nm = h('input', { name: 'name', value: base(f.path), maxlength: 80, required: true }), tm = h('select', { name: 'term', on: { change: () => { const q = dirPick(dirsOf(F, L, tm.value), ''); dw.replaceChildren('資料夾', q.s, q.n); dp = q; cp.draw(tm.value); } } }, TM.map(t => opt(t, t, t === w.term))), cp = clsPick(w.term, L['as|' + f.sha] || []); let dp = dirPick(dirsOf(F, L, w.term), w.dir); const dw = h('label', null, '資料夾', dp.s, dp.n);
  return h('form', { on: { submit: async e => { e.preventDefault(); const n = PB.clean(nm.value); if (!n) return; const t = tm.value, d = dp.v, was = L['as|' + f.sha] || [], now = await cp.get(t), off = was.filter(x => !now.includes(x) && CL.some(c => c.id === x && (t !== w.term || inTerm(c, t)))), o = { ['as|' + f.sha]: now }; if (d) o[`dir|${t}|${d}`] = true; if (n !== base(f.path) || t !== w.term || d !== w.dir) { const to = await PB.free(mkPath(t, d), n, null, f.path); await PB.moves([{ from: f.path, to, sha: f.sha }]); const N = (await PB.kv.get('names')) || {}; N[f.sha] = base(to); await PB.kv.set('names', N); } await PB.libSet(o); done(true); await home(); if (await dropCls(off.map(cls => ({ sha: f.sha, name: n, cls })))) home(); } } },
    h('h2', null, '整理這份 PDF'), h('label', null, '名稱', nm), h('div', { cls: 'two' }, h('label', null, '學期', tm), dw), h('div', { cls: 'lab' }, '用在哪些班（可以選很多班）'), cp.box, cp.n, h('p', { cls: 'sub' }, '改名或搬移，筆跡都會留著。'), h('div', { cls: 'row' }, btn('刪除 PDF', async () => { if (!await sure('刪除這份 PDF？', `「${base(f.path)}」會從平板和線上刪掉。筆跡先留著，以後重新加入同一份 PDF 就會回來。`, '刪除', 1)) return; await PB.remove(f); done(true); home(); toast('已刪除'); }, 'bad'), h('span', { cls: 'sp' }), btn('取消', () => done()), h('button', { type: 'submit', cls: 'btn pri' }, '儲存'))); }); };
const pick = (c, all, L) => dlg(done => { const box = h('div', { cls: 'cks one' }, all.map(f => h('label', { cls: 'ck' }, h('input', { type: 'checkbox', value: f.sha, checked: (L['as|' + f.sha] || []).includes(c.id) }), h('span', null, base(f.path), h('small', null, where(f.path).dir))))); return h('form', { on: { submit: async e => { e.preventDefault(); const M = await PB.libGet(), o = {}, off = []; box.querySelectorAll('input').forEach(i => { const a = (M['as|' + i.value] || []).filter(x => x !== c.id); if (!i.checked && (M['as|' + i.value] || []).includes(c.id)) off.push({ sha: i.value, name: base(all.find(f => f.sha === i.value).path), cls: c.id }); o['as|' + i.value] = i.checked ? [...a, c.id] : a; }); await PB.libSet(o); done(true); await home(); if (await dropCls(off)) home(); } } }, h('h2', null, `${c.name} 用哪些講義`), box, h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { type: 'submit', cls: 'btn pri' }, '儲存'))); });
async function addPdf() {
  if (!PB.conf) return;
  const F = await PB.files(), L = await PB.libGet(), V = { term: T0, v: 'all', ...((await PB.kv.get('view')) || {}) }, t = V.term;
  await dlg(done => { const f = h('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, required: true }), dp = dirPick(dirsOf(F, L, t), V.v.startsWith('d:') ? V.v.slice(2) : ''), cp = clsPick(t, V.v.startsWith('c:') ? [V.v.slice(2)] : []), err = h('p', { cls: 'err', role: 'alert' }), go = h('button', { cls: 'btn pri', type: 'submit' }, '加入');
    return h('form', { on: { submit: async e => { e.preventDefault(); err.textContent = ''; go.disabled = true; try { const d = dp.v, as = await cp.get(t), o = {}; if (d) o[`dir|${t}|${d}`] = true; for (const x of f.files) { const q = await PB.add(x, mkPath(t, d)), M = await PB.libGet(); if (as.length) await PB.libSet({ ['as|' + q.sha]: [...new Set([...(M['as|' + q.sha] || []), ...as])] }); } if (d) await PB.libSet(o); done(true); home(); } catch (x) { err.textContent = x.message; go.disabled = false; home(); } } } }, h('h2', null, `加入 PDF 到 ${t}`), h('label', null, 'PDF 檔案（可以選很多份）', f), h('label', null, '資料夾', dp.s, dp.n), h('div', { cls: 'lab' }, '用在哪些班（可以先不選）'), cp.box, cp.n, err, h('div', { cls: 'row end' }, btn('取消', () => done()), go)); });
}
/* 班級：每學期各有名單；可以把別學期的班級沿用過來，筆跡也會一起 */
async function manage(term) {
  await loadCL(); const F = await PB.files(), TM = termsOf(F, await PB.libGet()), off = new Set();
  const A = await dlg(done => { const box = h('div', { cls: 'col' }), row = c => { const i = h('input', { value: c.name, maxlength: 20, 'aria-label': '班級名稱', placeholder: '例如：301' }); i.cls = c; const e = h('div', { cls: 'crow' }, i, btn('移除', async () => { if (!c.name || await sure('移除這一班？', `「${c.name}」會從 ${term} 的名單拿掉。`, '移除', 1)) { off.add(c.id); e.remove(); } })); return e; }, mine = CL.filter(c => inTerm(c, term)), other = CL.filter(c => !inTerm(c, term));
    box.append(...(mine.length || other.length ? mine : [newCls('', term)]).map(row)); return h('form', { on: { submit: e => { e.preventDefault(); done([...box.querySelectorAll('input')].map(i => ({ ...i.cls, name: i.value.trim() })).filter(c => c.name)); } } }, h('h2', null, `${term} 的班級`), h('p', { cls: 'sub' }, '名稱只存在平板和私人專案，不會公開。'), box, h('div', { cls: 'row' }, btn('＋ 再加一班', () => { const e = row(newCls('', term)); box.append(e); e.firstChild.focus(); }), other.map(c => { const b = btn('沿用 ' + c.name, () => { box.append(row({ ...c, terms: [...c.terms, term] })); b.remove(); }); return b; })), h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { cls: 'btn pri', type: 'submit' }, '儲存'))); });
  if (!A) return; const gone = [], M = new Map((await PB.classes()).list.map(c => [c.id, c])); A.forEach(c => M.set(c.id, c)); off.forEach(id => { const c = M.get(id); if (!c || A.some(x => x.id === id)) return; const t = (c.terms || TM).filter(x => x !== term); if (t.length) M.set(id, { ...c, terms: t }); else { M.delete(id); gone.push(id); } });
  await PB.setClasses([...M.values()], gone); await loadCL(); home();
}

/* ---------- PDF ---------- */
let LIB = null; const lib = () => LIB || (LIB = import('./vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href; return m; }).catch(e => { LIB = null; throw e; }));
const drawReady = () => window.DRAW ? Promise.resolve() : new Promise((ok, no) => { addEventListener('qdraw', ok, { once: true }); setTimeout(() => window.DRAW ? ok() : no(new Error('畫圖工具沒有載入，請重新整理。')), 30000); });
let opening = false;
const openDoc = async blob => { const m = await lib(), v = new URL('vendor/pdfjs/', location.href).href; return m.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: v + 'cmaps/', cMapPacked: true, standardFontDataUrl: v + 'standard_fonts/', wasmUrl: v + 'wasm/', iccUrl: v + 'iccs/', isEvalSupported: false }).promise; };
async function start(f, want) {
  if (opening || P || !PB.conf) return; opening = true; toast('開啟中…'); document.querySelector('.toast').classList.add('op'); const full = () => document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); full();
  try {
    const blob = await PB.load(f); await drawReady();
    let doc; try { doc = await openDoc(blob); } catch (e) { throw new Error(e.name === 'PasswordException' ? '這份 PDF 有密碼，打不開。請先存成沒有密碼的檔案。' : '這份 PDF 打不開，檔案可能壞了。'); }
    const size = []; for (let i = 1; i <= doc.numPages; i++) { const q = (await doc.getPage(i)).getViewport({ scale: 1 }); size.push([q.width, q.height]); }
    const names = (await PB.kv.get('names')) || {}; names[f.sha] = base(f.path); await PB.kv.set('names', names);
    if (PB.conf) await PB.refresh(4000); await loadCL();
    const old = (await PB.kv.get('last|' + f.sha)) || {}, cls = CL.some(c => c.id === want) ? want : PREP, L = await PB.libGet(), pr = L[`pg|${f.sha}|${cls}`]; saveCover(f.sha, doc).catch(() => {});
    P = { f, as: L['as|' + f.sha] || [], term: where(f.path).term, doc, size, id: f.sha, cls: null, pages: [], i: 0, view: null, cache: new Map(), busy: false, flow: (await PB.kv.get('flow')) === 'scroll' }; build(); if (!await PB.kv.get('pn|' + f.sha)) await autoFirst(); P.first = await firstOf(f.sha); await toClass(cls, pr ? pr.k : old.cls === cls ? old.pg : undefined);
  } catch (e) { if (P) close(); toast(e.message || '打不開'); if (!P && document.fullscreenElement) document.exitFullscreen().catch(() => {}); console.error(e); } finally { opening = false; }
}
const B = (t, label, f, a) => h('button', { type: 'button', cls: 'pj-btn', 'aria-label': label, title: label, ...a, on: { click: f } }, t);
function build() {
  const b = P.b = {}, el = P.el = h('div', { cls: 'pj', tabindex: '-1' });
  P.pg = h('div', { cls: 'pg pj-fig', 'data-a': 'pg' }); P.slots = []; P.ink = {}; P.content = h('div', { cls: 'pj-content' }, P.pg); P.stage = h('div', { cls: 'pj-stage' }, P.content); P.scroll = h('div', { cls: 'pj-scroll' }, P.stage);
  P.tabs = h('div', { cls: 'pj-cls', role: 'group', 'aria-label': '班級' });
  b.fitP = B('整頁', '整頁放進畫面', () => setView('page')); b.fitW = B('滿寬', '頁面和畫面一樣寬', () => setView('width')); b.minus = B('−', '縮小', () => zoom(1 / 1.2)); b.plus = B('＋', '放大', () => zoom(1.2));
  b.one = B('翻頁', '左右翻頁：一次一頁，左右滑動換頁', () => setFlow(false)); b.flow = B('連頁', '上下連頁：所有頁面接在一起，上下捲動', () => setFlow(true));
  b.full = B('全螢幕', '進入全螢幕', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})); b.more = B('更多', '空白頁和班級的其他功能', menu, { 'aria-expanded': 'false' }); b.blank = B('＋空白頁', '在這一頁後面插入空白頁', addBlank);
  el.append(h('div', { cls: 'pj-top' }, B('離開', '回到檔案清單', close), h('span', { cls: 'pj-name', title: base(P.f.path) }, base(P.f.path)), P.tabs, h('div', { cls: 'pj-g pj-sg', role: 'group', 'aria-label': '翻頁方式' }, b.one, b.flow), h('div', { cls: 'pj-g' }, b.fitP, b.fitW, b.minus, b.plus), h('div', { cls: 'pj-g' }, b.blank, b.full, b.more), stBtn()), P.scroll);
  b.prev = B('←', '上一頁', () => go(P.i - 1)); b.prev.classList.add('pj-ar'); b.next = B('→', '下一頁', () => go(P.i + 1)); b.next.classList.add('pj-ar'); b.count = B('', '所有頁面', list, { 'aria-expanded': 'false' }); b.count.classList.add('pj-count');
  P.bar = h('div', { cls: 'pj-bar' }, h('div', { cls: 'pj-g' }, b.prev, b.count, b.next), h('span', { cls: 'pj-exit' })); el.append(P.bar); $('#home').inert = true; document.body.style.overflow = 'hidden'; document.body.append(el);
  P.fs = () => { b.full.hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen; }; document.addEventListener('fullscreenchange', P.fs); P.fs();
  window.DRAW.mount({ el, bar: P.bar, scroll: P.scroll, stage: P.stage, content: P.content, name: () => `${base(P.f.path)} ${P.pages[P.i] ? lab(P.pages[P.i]) : ''}`, resize: soon, body: () => '', zf: rem => P && P.w ? P.w / (P.pu * rem / 100) : 1, clip });
  flowOn(); swipe();
  P.ro = new ResizeObserver(soon); P.ro.observe(P.scroll); window.addEventListener('keydown', onKey, true); pinch(); el.addEventListener('pointerdown', e => { if (P.pop && !P.pop.contains(e.target) && !P.popBy.contains(e.target)) { pop(); if (e.target.id === 'ink') { e.preventDefault(); e.stopPropagation(); } } }, true); paintSt(); el.focus();
}
function close() {
  if (!P) return; const p = P; pop(); window.DRAW.unmount(); p.ro.disconnect(); document.removeEventListener('fullscreenchange', p.fs); window.removeEventListener('keydown', onKey, true); clearTimeout(p.rt); p.el.remove(); p.doc.destroy && p.doc.destroy(); P = null;
  $('#home').inert = false; document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setTimeout(() => PB.flush(), 300); home();
}
/* ---------- 頁碼 ----------
   顯示的頁碼 ＝ PDF 第幾張 ＋ 第一頁的頁碼 − 1。只改顯示；筆跡仍以 PDF 第幾張存，改頁碼不會跑掉。排在第 1 頁之前的寫「前1、前2」 */
const labOf = (k, first) => { const [n, j] = k.split('-').map(Number), v = n + first - 1; return (v >= 1 ? v : '前' + n) + (j ? '-' + j : ''); }, lab = k => labOf(k, P.first || 1);
const firstOf = async doc => { const r = await PB.rec(doc, PREP); if (Number.isInteger(r.first)) return r.first; const a = await PB.kv.get('pn|' + doc); return a && Number.isInteger(a.first) ? a.first : 1; };
async function findFirst(doc) { // 前五頁的頁首、頁尾裡，找每頁加 1 的數字；回傳第一頁的頁碼，找不到回傳 null
  const V = new Map(), N = Math.min(5, doc.numPages); for (let i = 1; i <= N; i++) {
    const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1 }), L = []; let T; try { T = await pg.getTextContent(); } catch (e) { continue; }
    T.items.forEach(t => { if (!t.str || !t.str.trim()) return; const [x, y] = vp.convertToViewportPoint(t.transform[4], t.transform[5]), h = Math.hypot(t.transform[2], t.transform[3]) || t.height || 10; if (y / vp.height > 0.13 && y / vp.height < 0.86) return; L.push({ x, y, h, w: t.width || 0, s: t.str }); });
    L.sort((a, b) => a.x - b.x); const R = []; L.forEach(t => { const m = R.find(q => Math.abs(q.y - t.y) < Math.max(3, q.h * 0.4) && t.x - q.e < q.h * 1.2); if (m) { m.s += (t.x - m.e > m.h * 0.25 ? ' ' : '') + t.s; m.e = Math.max(m.e, t.x + t.w); } else R.push({ x: t.x, y: t.y, h: t.h, e: t.x + t.w, s: t.s }); }); // 同一排、靠在一起的字接起來
    const seen = new Set(); R.forEach(q => { const z = q.s.normalize('NFKC').trim(), only = /^[^\p{L}\p{N}]{0,4}(?:第|p|page|頁)?\s*[.:]?\s*(\d{1,4})\s*(?:頁)?(?:\s*[\/／]\s*(?:共\s*)?\d{1,4}\s*頁?)?[^\p{L}\p{N}]{0,4}$/iu.exec(z);
      const put = (n, own) => { const f = n - i + 1, top = q.y < vp.height / 2, k = f + (top ? 't' : 'b') + Math.round(q.y / vp.height * 40); if (n > 3000 || seen.has(k + own)) return; seen.add(k + own); const o = V.get(f) || { f, own: new Map(), any: new Map() }; V.set(f, o); const M = own ? o.own : o.any, y = Math.round(q.y / vp.height * 100); [...M.keys()].some(a => Math.abs(a - y) <= 2 && M.get(a).add(i)) || M.set(y, new Set([i])); };
      if (only && !/^\d+[.)、]$/.test(z)) put(+only[1], true); const said = /(?:第\s*(\d{1,4})\s*頁|(?:page|p\.)\s*(\d{1,4})(?!\d))/i.exec(z); if (said && !only) put(+(said[1] || said[2]), true); (z.match(/(?<![\w.])\d{1,4}(?![\w.)、])/g) || []).forEach(n => put(+n, false)); });
  }
  let best = null; V.forEach(o => { const a = Math.max(0, ...[...o.own.values()].map(q => q.size)), b = Math.max(0, ...[...o.any.values()].map(q => q.size)), edge = Math.max(0, ...[...o.own.keys(), ...o.any.keys()].map(y => Math.abs(y - 50))) / 100, v = (a >= 2 || (N === 1 && a === 1) ? a * 100 : b >= 3 ? b * 10 : 0); if (v) o.v = v + edge; else return; const q = o.v; if (!best || q > best.v) best = { v: q, f: o.f }; }); return best ? best.f : null; // 獨立的數字要兩頁吻合；夾在文字裡的要三頁
}
async function autoFirst(say) { const p = P, f = await findFirst(p.doc).catch(() => null); await PB.kv.set('pn|' + p.id, { first: f, t: Date.now() }); if (say) await saveFirst(null); if (P !== p) return; p.first = await firstOf(p.id); if (say) toast(f == null ? '前五頁找不到頁碼，從 1 開始' : `第一頁是 ${f >= 1 ? '第 ' + f + ' 頁' : '封面，第 1 頁在 PDF 第 ' + (2 - f) + ' 張'}`); }
async function saveFirst(n) { const r = await PB.rec(P.id, PREP); if ((r.first ?? null) === n) return; r.first = n; r.bt = Date.now(); await PB.setRec(P.id, PREP, r); await PB.mark(P.id, PREP); }
async function setFirst(n) { await saveFirst(n); if (!P) return; P.first = n; bar(); }
function firstRow() { // 頁面清單最上面的設定
  const i = h('input', { type: 'number', inputmode: 'numeric', min: -999, max: 3000, step: 1, value: P.first, id: 'pn-first' }), again = () => { pop(); list(); };
  return h('form', { cls: 'pnset', on: { submit: async e => { e.preventDefault(); const n = parseInt(i.value, 10); if (!Number.isInteger(n) || n < -999 || n > 3000) { toast('請輸入數字'); return; } await setFirst(n); again(); } } }, h('label', { for: 'pn-first' }, '第一頁的頁碼'), i, h('button', { type: 'submit', cls: 'pj-btn' }, '套用'),
    h('button', { type: 'button', cls: 'pj-btn', on: { click: async () => { await setFirst(2 - orig(P.pages[P.i])); again(); } } }, '這一頁當第 1 頁'), h('button', { type: 'button', cls: 'pj-btn', on: { click: async () => { await autoFirst(true); if (!P) return; bar(); again(); } } }, '重新辨認'));
}
/* ---------- 頁面 ---------- */
const orig = k => +k.split('-')[0], isBlank = k => k.includes('-');
function pagesOf(r) { const L = []; P.size.forEach((_, i) => { L.push(String(i + 1)); for (let j = 1; j <= (r.blanks[i + 1] || 0); j++) L.push(`${i + 1}-${j}`); }); return L; }
const dim = k => isBlank(k) ? [1600, 1000] : P.size[orig(k) - 1];
/* pu：這一頁的寬度固定是幾個單位。取「整頁」和「滿寬」兩種看法的中間，兩邊的線條粗細才都合適 */
const puOf = ([w, v]) => Math.round(Math.sqrt(4600 * Math.min(4600, 2600 * w / v)));
function fitSize() { const W = P.scroll.clientWidth, V = P.scroll.clientHeight, [w, v] = P.flow ? P.size[0] : dim(P.pages[P.i]); return { W, V, w, v, page: Math.max(60, Math.min(W, V * w / v)), width: W }; }
function applySize() {
  if (!P || !P.pages.length) return; const s = fitSize(); if (!s.W) return; const v = P.view || (!P.flow && s.w >= s.v ? 'page' : 'width'); P.w = Math.round(v === 'page' ? s.page : v === 'width' ? s.width : Math.max(s.page * 0.4, Math.min(s.width * 5, s.page * v))); if (P.flow) { P.content.style.setProperty('--pw', P.w + 'px'); P.slots.forEach(e => { e.style.height = Math.round(P.w * e._r) + 'px'; }); } else { P.pg.style.width = P.w + 'px'; P.pg.style.height = Math.round(P.w * s.v / s.w) + 'px'; }
  P.b.fitP.setAttribute('aria-pressed', String(v === 'page')); P.b.fitW.setAttribute('aria-pressed', String(v === 'width'));
}
function soon() { if (!P || P.raf) return; P.raf = requestAnimationFrame(() => { if (!P) return; P.raf = 0; const w = P.w, e = P.flow && P.slots[P.i], r0 = e && e.getBoundingClientRect(), t0 = e && P.scroll.getBoundingClientRect().top, f = e && r0.height ? (t0 - r0.top) / r0.height : 0; applySize(); if (e && P.w !== w) { const r = e.getBoundingClientRect(); P.scroll.scrollTop += r.top + f * r.height - t0; } if (P.w !== w) { window.DRAW.rezoom(); sharp(); } window.DRAW.relayout(); }); }
function resize(fx, fy, cx, cy) { // 放大縮小後，(fx, fy) 這個頁面位置留在畫面的 (cx, cy)
  const w = P.w; applySize(); const r = P.pg.getBoundingClientRect(), s = P.scroll; s.scrollLeft += r.left + fx * r.width - cx; s.scrollTop += r.top + fy * r.height - cy; if (P.w !== w) sharp(); window.DRAW.rezoom();
}
const mid = () => { const r = P.scroll.getBoundingClientRect(), g = P.pg.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [(x - g.left) / g.width, (y - g.top) / g.height, x, y]; };
const vkey = () => P.flow ? 'f' : isBlank(P.pages[P.i]) ? 'b' : 'p';
function setView(v) { const m = mid(); P.view = v; P.views = { ...P.views, [vkey()]: v }; resize(...m); if (v !== 'page') return; if (P.flow) return toSlot(P.i); P.scroll.scrollTop = P.scroll.scrollLeft = 0; window.DRAW.relayout(); }
function zoom(k) { setView(P.w * k / fitSize().page); }
function pinch() { // 兩指放大縮小；只有平移時交給畫圖程式捲動
  let S = null; const el = P.scroll.parentElement, d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), c = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2], pure = t => [...t].every(x => x.touchType !== 'stylus');
  el.addEventListener('touchstart', e => { if (e.touches.length !== 2 || !pure(e.touches)) { S = null; return; } const r = P.scroll.getBoundingClientRect(), m = c(e.touches); if (m[0] > r.right || (window.DRAW.board && !window.DRAW.half) || e.target.closest('.tvo, .tvd, .tvm')) return; const g = P.pg.getBoundingClientRect(); S = { d: d(e.touches), w: P.w, f: [(m[0] - g.left) / g.width, (m[1] - g.top) / g.height], on: false }; }, { passive: true });
  el.addEventListener('touchmove', e => { if (!S || e.touches.length !== 2) return; const k = d(e.touches) / S.d; if (!S.on && Math.abs(k - 1) < 0.08) return; if (!S.on) { S.on = true; S.d = d(e.touches); return; } if (e.cancelable) e.preventDefault(); const m = c(e.touches); P.view = S.w * (d(e.touches) / S.d) / fitSize().page; if (S.raf) return; S.raf = requestAnimationFrame(() => { if (!P || !S) return; S.raf = 0; resize(...S.f, ...m); }); }, { passive: false });
  const end = () => { if (S && S.on) P.views = { ...P.views, [vkey()]: P.view }; S = null; }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('wheel', e => { if (!e.ctrlKey || (window.DRAW.board && !window.DRAW.half)) return; e.preventDefault(); const g = P.pg.getBoundingClientRect(); P.view = P.w * Math.exp(-e.deltaY / 300) / fitSize().page; resize((e.clientX - g.left) / g.width, (e.clientY - g.top) / g.height, e.clientX, e.clientY); }, { passive: false });
}
/* 頁面影像：先用手上的，再畫清楚的；前後頁先準備好 */
async function raster(k, w) { const pg = await P.doc.getPage(orig(k)), [a, b] = dim(k), px = Math.min(w * Math.min(2, devicePixelRatio || 1), Math.sqrt(1.1e7 * a / b), 8000), v = pg.getViewport({ scale: px / a }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvas: c, viewport: v }).promise; return c; }
async function picture(k, w) { const p = P, o = p.cache.get(k); if (o && o.w >= w * 0.98 && o.w <= w * 2.2) { p.cache.delete(k); p.cache.set(k, o); return o.c; } const c = await raster(k, w); if (P !== p) return c; p.cache.delete(k); p.cache.set(k, { w, c }); while (p.cache.size > 5) p.cache.delete(p.cache.keys().next().value); return c; }
let job = Promise.resolve();
function show() {
  if (P.flow) return paintFlow(); const p = P, k = p.pages[p.i]; if (isBlank(k)) { p.pg.replaceChildren(); ahead(); return; } const o = p.cache.get(k); p.pg.replaceChildren(o ? o.c : h('div', { cls: 'msg' }, '載入中…'));
  job = job.catch(() => {}).then(async () => { if (P !== p || p.pages[p.i] !== k) return; try { const c = await picture(k, p.w); if (P === p && p.pages[p.i] === k && p.pg.firstChild !== c) p.pg.replaceChildren(c); } catch (e) { if (P === p && p.pages[p.i] === k) p.pg.replaceChildren(h('div', { cls: 'msg' }, '這一頁顯示不出來')); console.error(e); } ahead(); });
}
function ahead() { const p = P; if (!p) return; [p.i + 1, p.i - 1].forEach(j => { const k = p.pages[j], i = p.i; if (k && !isBlank(k)) job = job.catch(() => {}).then(() => { if (P === p && p.i === i && !p.cache.has(k)) return picture(k, p.w); }).catch(() => {}); }); }
function sharp() { clearTimeout(P.rt); P.rt = setTimeout(() => { if (P) show(); }, 220); }
function clip(cr, box) { // 剪貼功能：把 PDF 上框到的範圍變成圖片
  if (P.flow) { const S = P.slots.map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => Math.min(r.right, cr.right) - Math.max(r.left, cr.left) > 2 && Math.min(r.bottom, cr.bottom) - Math.max(r.top, cr.top) > 2); return S.map(([e, r]) => clipOne(e, r, cr, box)).join(''); } return clipOne(P.pg, P.pg.getBoundingClientRect(), cr, box);
}
function clipOne(el, r, cr, box) {
  const c = [...el.children].find(x => x.tagName === 'CANVAS'), L = Math.max(cr.left, r.left), R = Math.min(cr.right, r.right), T = Math.max(cr.top, r.top), D = Math.min(cr.bottom, r.bottom); if (R - L < 2 || D - T < 2) return ''; const k = c ? c.width / r.width : 1, g = document.createElement('canvas'), s = Math.min(1, 1600 / Math.max((R - L) * k, (D - T) * k)); g.width = Math.max(1, Math.round((R - L) * k * s)); g.height = Math.max(1, Math.round((D - T) * k * s));
  const x = g.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, g.width, g.height); if (c) x.drawImage(c, (L - r.left) * k, (T - r.top) * k, (R - L) * k, (D - T) * k, 0, 0, g.width, g.height); const [a, b, w, v] = box({ left: L, top: T, right: R, bottom: D }).map(n => (n / 100).toFixed(4)); let u = g.toDataURL('image/webp', 0.85); if (!u.startsWith('data:image/webp')) u = g.toDataURL('image/jpeg', 0.88);
  return `<img alt="" src="${u}" style="position:absolute;left:${a}rem;top:${b}rem;width:${w}rem;height:${v}rem;max-width:none">`;
}
function go(i, stay) {
  if (!P || i < 0 || i >= P.pages.length) return; pop(); if (P.flow) return goFlow(i, stay); P.i = i; const k = P.pages[i]; P.pu = puOf(dim(k)); if (!stay || !P.view) P.view = (P.views || {})[isBlank(k) ? 'b' : 'p'] || null; applySize(); show(); window.DRAW.load(PB.ink.id(P.id, P.cls, k)); if (!stay) P.scroll.scrollTop = P.scroll.scrollLeft = 0; window.DRAW.rezoom(); window.DRAW.relayout(); bar(); PB.libSet({ [`pg|${P.id}|${P.cls}`]: { k, t: Date.now() } }, true);
}
function bar() { const b = P.b; b.one.setAttribute('aria-pressed', String(!P.flow)); b.flow.setAttribute('aria-pressed', String(P.flow)); b.prev.textContent = P.flow ? '↑' : '←'; b.next.textContent = P.flow ? '↓' : '→'; const k = P.pages[P.i]; b.count.textContent = `${lab(k)}／${lab(String(P.size.length))}`; b.prev.disabled = !P.i; b.next.disabled = P.i === P.pages.length - 1; }
const settle = async () => { window.DRAW.flush(); await new Promise(r => setTimeout(r, 60)); };
/* ---------- 上下連頁 ----------
   每一頁一個位置（P.slots），看得到的才畫。畫圖程式一次只管一頁（P.a，也就是 P.pg）：在別頁下筆時馬上換過去，其他頁的筆跡先畫成圖片（.ov）。
   P.i 是畫面中間那一頁，用來顯示頁碼；正在寫的那一頁捲出畫面才換頁，所以復原仍是剛寫的那一頁 */
const inks = async cls => Object.fromEntries(Object.entries(await PB.ink.all(P.id, cls)).map(([k, v]) => [k, v.d]));
async function setFlow(on) { if (!P || P.flow === on || P.busy || !P.cls) return; const p = P, k = P.pages[P.i]; await settle(); const A = await inks(P.cls); if (P !== p) return; if (window.DRAW.half || window.DRAW.board) window.DRAW.setBoard(false); window.DRAW.off(); p.ink = A; p.flow = on; PB.kv.set('flow', on ? 'scroll' : 'page'); p.view = null; p.key = ''; if (!on) { drop(p.slots); p.slots = []; p.content.style.removeProperty('--pw'); p.content.classList.remove('fl'); p.pg = h('div', { cls: 'pg pj-fig', 'data-a': 'pg' }); p.content.replaceChildren(p.pg); } go(p.pages.indexOf(k)); }
function drop(L) { L.forEach(e => { [...e.querySelectorAll('canvas')].forEach(c => { c.width = c.height = 0; }); e.replaceChildren(); e._w = 0; e._ov = null; e._s = null; }); }
function laySlots() { // 頁面有變才重排
  const key = P.pages.join(); if (P.key === key) { P.slots.forEach(noOv); return; } drop(P.slots); P.key = key; P.cache.clear(); P.content.classList.add('fl'); P.slots = P.pages.map(k => { const [w, v] = dim(k), e = h('div', { cls: 'pg pj-fig', 'data-k': k }); e._r = v / w; return e; }); P.content.replaceChildren(...P.slots);
}
function noOv(e) { if (!e._ov) return; e._ov.querySelectorAll('canvas').forEach(c => { c.width = c.height = 0; }); e._ov.remove(); e._ov = e._s = null; }
function ov(i) { // 這一頁的筆跡圖片
  const e = P.slots[i], k = P.pages[i], d = P.ink[k]; if (!d || !d.q || !d.q.length) return noOv(e); if (e._ov && e._s === d && e._sw === P.w) return; const [w, v] = dim(k); let S = null; try { S = window.DRAW.snap(d, P.w, puOf([w, v]), v / w); } catch (x) { console.error(x); } noOv(e); if (!S) return; e._ov = h('div', { cls: 'ov', 'aria-hidden': 'true' }, S); e._ov.inert = true; e._s = d; e._sw = P.w; e.append(e._ov);
}
function turn(i) { // 畫圖程式換到第 i 頁，不捲動
  const k = P.pages[i], e = P.slots[i]; if (!e || (P.pg === e && P.akey === `${P.cls}|${k}`)) return; const was = P.slots.indexOf(P.pg), D = window.DRAW;
  if (P.akey && P.akey.startsWith(P.cls + '|')) { const d = D.off(), o = P.akey.slice(P.cls.length + 1); if (d) P.ink[o] = { ...P.ink[o], ...d }; else delete P.ink[o]; } else D.off();
  if (P.pg) delete P.pg.dataset.a; P.pg = e; e.dataset.a = 'pg'; P.pu = puOf(dim(k)); P.a = i; P.akey = `${P.cls}|${k}`; if (was >= 0 && was !== i) ov(was);
  D.load(PB.ink.id(P.id, P.cls, k), true); D.relayout(); const p = P, me = D._.INK; me.ready.then(() => { if (P === p && D._.INK === me && P.pg === e) { noOv(e); ahead1(); } });
}
const ahead1 = () => { if (P && P.flow) later(); };
function toSlot(i) { const r = P.slots[i].getBoundingClientRect(), s = P.scroll.getBoundingClientRect(); P.scroll.scrollTop += r.top - s.top - Math.max(0, (s.height - r.height) / 2); window.DRAW.relayout(); }
function goFlow(i, stay) {
  const k = P.pages[i], old = P.pg && P.pg.isConnected ? P.pg.getBoundingClientRect().top : null, ok = P.pg && P.pg.dataset.k, keep = stay && ok && old !== null; if (P.akey !== `${P.cls}|${ok}` || P.key !== P.pages.join()) { window.DRAW.off(); P.akey = ''; }
  P.view = (P.views || {}).f || null; laySlots(); applySize(); const same = P.akey === `${P.cls}|${k}`; P.i = i; if (!same) turn(i); window.DRAW.rezoom();
  const j = P.pages.indexOf(ok); if (keep && j >= 0) { P.scroll.scrollTop += P.slots[j].getBoundingClientRect().top - old; window.DRAW.relayout(); } else toSlot(i); bar(); seen(); paintFlow();
}
const seen = () => PB.libSet({ [`pg|${P.id}|${P.cls}`]: { k: P.pages[P.i], t: Date.now() } }, true);
function near(y) { let b = 0, m = Infinity; for (let i = 0; i < P.slots.length; i++) { const r = P.slots[i].getBoundingClientRect(), d = Math.max(r.top - y, 0, y - r.bottom); if (d < m) { m = d; b = i; } else if (r.top > y) break; } return b; }
function paintFlow() { // 看得到的和上下半個畫面內的才畫，其他的收掉
  const p = P; if (!p || !p.slots.length || !p.w) return; const s = p.scroll.getBoundingClientRect(), pad = s.height * 0.6, N = [], far = []; p.slots.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.bottom > s.top - pad && r.top < s.bottom + pad) N.push([Math.abs((r.top + r.bottom - s.top - s.bottom) / 2), i]); else if (e._w || e._ov) far.push(e); }); drop(far.filter(e => e !== p.pg)); N.sort((a, b) => a[0] - b[0]);
  N.forEach(([, i]) => { const e = p.slots[i], k = p.pages[i]; if (i !== p.a) ov(i); if (isBlank(k) || (e._w && e._w >= p.w * 0.98 && e._w <= p.w * 2.2) || e._q === p.w) return; e._q = p.w; const w = p.w;
    if (!e._w && !e.querySelector('.msg')) e.prepend(h('div', { cls: 'msg' }, '載入中…'));
    job = job.catch(() => {}).then(async () => { if (P !== p || !p.flow || p.slots[i] !== e) return; const r = e.getBoundingClientRect(), q = p.scroll.getBoundingClientRect(); if (p.w !== w || r.bottom < q.top - q.height || r.top > q.bottom + q.height) { e._q = 0; if (p.w !== w) later(); return; } let c; try { c = await raster(k, w); } catch (x) { console.error(x); c = h('div', { cls: 'msg' }, '這一頁顯示不出來'); } e._q = 0; if (P !== p || !p.flow || p.slots[i] !== e) return; const o = [...e.children].find(x => x.tagName === 'CANVAS' || x.classList.contains('msg')); if (o) o.replaceWith(c); else e.prepend(c); if (o && o.width) o.width = o.height = 0; e._w = w; }); });
}
function later() { if (!P || P.ft) return; P.ft = setTimeout(() => { if (!P) return; P.ft = 0; if (P.flow) paintFlow(); }, 70); }
function flowOn() {
  const p = P; P.scroll.addEventListener('scroll', () => { if (P !== p || !p.flow || !p.slots.length || p.sr) return; p.sr = requestAnimationFrame(() => { p.sr = 0; if (P !== p || !p.flow) return; const s = p.scroll.getBoundingClientRect(), i = near(s.top + s.height / 2); if (i !== p.i) { p.i = i; bar(); } later(); clearTimeout(p.sd); p.sd = setTimeout(rest, 260); }); }, { passive: true });
  const rest = () => { if (P !== p || !p.flow) return; seen(); const s = p.scroll.getBoundingClientRect(), r = p.pg.getBoundingClientRect(); if ((r.bottom < s.top || r.top > s.bottom) && !window.DRAW.hold()) turn(p.i); };
  p.el.addEventListener('pointerdown', e => { if (!p.flow || e.target.id !== 'ink' || !e.isPrimary || p.busy) return; const T = window.DRAW._.T; if (!T || (e.pointerType === 'touch' && T.pen && Date.now() - T.pen < 120000) || window.DRAW.hold(e.clientX, e.clientY)) return; turn(near(e.clientY)); }, true); // 在哪一頁下筆，就寫在哪一頁
  p.el.addEventListener('click', e => { if (p.flow && !window.DRAW.board && e.target.closest('[data-t="clr"],[data-t="board"],[data-clip]')) turn(p.i); }, true); // 清除、白板、剪貼：對畫面中間那一頁
}
function swipe() { // 左右翻頁：手指左右滑動換頁（沒有在用手指寫字的時候）
  let S = null; const el = P.scroll.parentElement; el.addEventListener('touchstart', e => { const T = window.DRAW._.T, t = e.touches[0]; S = P && !P.flow && e.touches.length === 1 && t.touchType !== 'stylus' && T && !window.DRAW.board && (T.tool === 'hand' || (T.pen && Date.now() - T.pen < 120000)) && !e.target.closest('.tvo, .tvd, .tvm, .tvmn') && P.scroll.scrollWidth <= P.scroll.clientWidth + 2 ? { x: t.clientX, y: t.clientY, t: Date.now() } : null; }, { passive: true });
  el.addEventListener('touchmove', e => { if (!S || e.touches.length !== 1) { S = null; return; } const t = e.touches[0]; if (e.cancelable && Math.abs(t.clientX - S.x) > 8 && Math.abs(t.clientX - S.x) > Math.abs(t.clientY - S.y)) e.preventDefault(); }, { passive: false }); // 不讓瀏覽器當成「回上一頁」
  el.addEventListener('touchend', e => { const s = S, t = e.changedTouches[0]; S = null; if (!s || !P || P.flow || P.busy) return; const x = t.clientX - s.x, y = t.clientY - s.y; if (Math.abs(x) < 60 || Math.abs(x) < 1.8 * Math.abs(y) || Date.now() - s.t > 700) return; go(P.i + (x < 0 ? 1 : -1)); }, { passive: true }); el.addEventListener('touchcancel', () => { S = null; });
}
/* ---------- 班級 ---------- */
const clsNow = () => { const on = c => P.as.includes(c.id) || c.id === P.cls; return [...CL.filter(on), ...CL.filter(c => !on(c) && inTerm(c, P.term))]; }; // 已指定的排前面，同學期其他班也點得到
async function assign() { await loadCL(); const v = await dlg(done => { const cp = clsPick(P.term, P.as); return h('form', { on: { submit: async e => { e.preventDefault(); done(await cp.get(P.term)); } } }, h('h2', null, '這份 PDF 用在哪些班'), cp.box, cp.n, h('p', { cls: 'sub' }, '取消勾選後，會問你那一班的筆跡要不要清空。'), h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { type: 'submit', cls: 'btn pri' }, '儲存'))); }); if (!v || !P) return; const off = P.as.filter(x => !v.includes(x)), p = P; await PB.libSet({ ['as|' + P.id]: v }); P.as = v; if (off.includes(P.cls)) await toClass(PREP); else { await settle(); tabs(); } await dropCls(off.map(cls => ({ sha: p.id, name: base(p.f.path), cls }))); }
function tabs() { P.tabs.replaceChildren(...[{ id: PREP, name: '備課' }, ...clsNow()].map(c => B(c.name, `切換到「${c.name}」`, () => { if (c.id !== PREP && !P.as.includes(c.id)) { P.as = [...P.as, c.id]; PB.libSet({ ['as|' + P.id]: P.as }); } toClass(c.id); }, { 'aria-pressed': String(c.id === P.cls), 'data-off': c.id !== PREP && c.id !== P.cls && !P.as.includes(c.id) })), B(clsNow().length ? '＋' : '＋ 班級', '這份 PDF 用在哪些班', assign)); const a = P.tabs.querySelector('[aria-pressed=true]'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
async function copyPrep(cls, all) { // 把備課的筆跡和空白頁帶進這一班
  const A = await PB.ink.all(P.id, PREP), q = await PB.rec(P.id, PREP), r = await PB.rec(P.id, cls), t = Date.now(), M = {}; if (all) Object.keys(await PB.ink.all(P.id, cls)).forEach(k => { M[k] = { t, d: {} }; }); let n = 0; Object.entries(A).forEach(([k, v]) => { if (PB.has(v.d)) { n++; M[k] = { t, d: JSON.parse(JSON.stringify(v.d)) }; } });
  if (!all && !n && !Object.values(q.blanks).some(Boolean)) return 0; await PB.ink.put(P.id, cls, M); r.blanks = { ...q.blanks }; r.bt = t; r.init = true; await PB.setRec(P.id, cls, r); await PB.mark(P.id, cls); return n;
}
async function toClass(cls, pg) {
  if (P.busy) return; P.busy = true; const p = P; try {
    if (P.cls) { await settle(); if (P.cls !== cls) PB.flush(); } try { await PB.pull(P.id, cls, 6000); if (cls !== PREP) await PB.pull(P.id, PREP, 6000); } catch (e) {} if (P !== p) return;
    let r = await PB.rec(P.id, cls); if (cls !== PREP && !r.init) { const n = await copyPrep(cls); r = await PB.rec(P.id, cls); if (n) toast('已帶入備課的筆跡'); }
    const was = P.cls, pr = pg === undefined && was && was !== cls && (await PB.libGet())[`pg|${P.id}|${cls}`], k = pg || (pr && pr.k) || P.pages[P.i] || '1', jump = pr && pr.k !== P.pages[P.i]; const A = await inks(cls); if (P !== p) return; P.cls = cls; P.first = await firstOf(P.id); P.ink = A; P.pages = pagesOf(r); let i = P.pages.indexOf(k); if (i < 0) i = Math.max(0, P.pages.indexOf(String(parseInt(k, 10)))); tabs(); go(i, pg === undefined && !jump); if (jump) toast(`「${nameOf(cls)}」上次在第 ${lab(P.pages[P.i])} 頁`); document.querySelectorAll('.toast.op').forEach(e => e.remove());
  } finally { p.busy = false; }
}
/* ---------- 空白頁、更多 ---------- */
async function addBlank() { if (P.busy) return; const k = P.pages[P.i], n = orig(k), at = isBlank(k) ? +k.split('-')[1] : 0; await shiftBlank(n, at + 1, 1); go(P.pages.indexOf(`${n}-${at + 1}`)); toast(`已插入第 ${lab(`${n}-${at + 1}`)} 頁`); }
async function shiftBlank(n, at, by) { // 從第 at 張空白頁起，往後或往前挪一張
  P.busy = true; try { await settle(); const r = await PB.rec(P.id, P.cls), A = await PB.ink.all(P.id, P.cls), N = r.blanks[n] || 0, M = {}, t = Date.now(), g = j => (A[`${n}-${j}`] || {}).d || {}; for (let j = at; j <= Math.max(N, N + by); j++) { const src = by > 0 ? (j === at ? {} : g(j - 1)) : (j + 1 <= N ? g(j + 1) : {}); if (PB.has(src) || PB.has(g(j))) M[`${n}-${j}`] = { t, d: src }; }
    await PB.ink.put(P.id, P.cls, M); r.blanks = { ...r.blanks, [n]: N + by }; r.bt = t; r.init = true; await PB.setRec(P.id, P.cls, r); await PB.mark(P.id, P.cls); P.ink = await inks(P.cls); P.pages = pagesOf(r); } finally { P.busy = false; }
}
function pop(el, by) { if (!P) return; if (P.pop) { P.pop.remove(); P.popBy.setAttribute('aria-expanded', 'false'); P.pop = null; } if (el) { P.pop = el; P.popBy = by; by.setAttribute('aria-expanded', 'true'); P.el.append(el); } }
function menu() {
  if (P.pop) return pop(); const k = P.pages[P.i], me = nameOf(P.cls), it = (t, f, off) => h('button', { type: 'button', cls: 'pj-btn', disabled: off, on: { click: () => { pop(); f(); } } }, t);
  pop(h('div', { cls: 'pj-menu' }, it('刪除這張空白頁', async () => { if (!await sure('刪除這張空白頁？', `「${me}」第 ${lab(k)} 頁和上面的筆跡都會刪掉。`, '刪除', 1)) return; const [n, j] = k.split('-').map(Number); await shiftBlank(n, j, -1); go(Math.max(0, P.pages.indexOf(j > 1 ? `${n}-${j - 1}` : String(n)))); }, !isBlank(k)),
    it('重新帶入備課', async () => { if (!await sure('重新帶入備課？', `「${me}」在這份 PDF 的筆跡，全部換成備課的內容。`, '重新帶入', 1)) return; await settle(); await copyPrep(P.cls, true); reload(); toast('已換成備課的筆跡'); }, P.cls === PREP),
    it(`清除「${me}」的筆跡`, async () => { if (!await sure(`清除「${me}」的筆跡？`, '這份 PDF 每一頁的筆跡、白板和空白頁都會清掉。其他班不受影響。', '全部清除', 1)) return; await settle(); const t = Date.now(), r = await PB.rec(P.id, P.cls); await PB.ink.put(P.id, P.cls, Object.fromEntries(Object.keys(await PB.ink.all(P.id, P.cls)).map(q => [q, { t, d: {} }]))); r.blanks = {}; r.bt = t; r.init = true; await PB.setRec(P.id, P.cls, r); await PB.mark(P.id, P.cls); reload(); toast('已清除'); })), P.b.more);
}
async function reload() { const p = P, r = await PB.rec(P.id, P.cls), k = P.pages[P.i], A = await inks(P.cls); if (P !== p) return; P.ink = A; P.pages = pagesOf(r); P.first = await firstOf(P.id); let i = P.pages.indexOf(k); if (i < 0) i = P.pages.indexOf(String(orig(k))); go(i, true); }
async function list() {
  if (P.pop) return pop(); const p = P; await settle(); const A = await PB.ink.all(P.id, P.cls); if (P !== p) return; const el = h('div', { cls: 'pj-list', role: 'group', 'aria-label': '所有頁面' }, firstRow()), io = new IntersectionObserver(E => E.forEach(async e => { if (!e.isIntersecting) return; io.unobserve(e.target); const k = e.target.dataset.k; try { const c = await raster(k, 110); if (e.target.isConnected) e.target.querySelector('i').replaceWith(c); } catch (x) {} }), { root: el });
  P.pages.forEach((k, i) => { const t = h('button', { type: 'button', cls: 'th', 'aria-label': `第 ${lab(k)} 頁`, 'aria-current': i === P.i ? 'true' : null, 'data-k': k, on: { click: () => go(i) } }, h('i'), h('span', null, lab(k), A[k] && PB.has(A[k].d) ? h('span', { cls: 'ink' }, ' 有筆跡') : null)); el.append(t); if (!isBlank(k)) io.observe(t); }); pop(el, P.b.count); const c = el.querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'center' });
}
function onKey(e) {
  if (!P || document.querySelector('dialog[open]')) return; if (P.pop) { if (e.key === 'Escape') { e.preventDefault(); pop(); } return; } if (P.flow && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'b' && !(e.target.closest && e.target.closest('input,textarea,select'))) turn(P.i); const r = window.DRAW.key(e); if (r === null) return; if (r) { e.preventDefault(); e.stopPropagation(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,select'))) return; const f = { ArrowLeft: () => go(P.i - 1), PageUp: () => go(P.i - 1), ArrowRight: () => go(P.i + 1), PageDown: () => go(P.i + 1), ArrowUp: () => P.scroll.scrollBy(0, -120), ArrowDown: () => P.scroll.scrollBy(0, 120) }[e.key]; if (f) { e.preventDefault(); f(); }
}
/* ---------- 事件 ---------- */
addEventListener('inksaved', async e => { const [doc, cls] = String(e.detail).split('|'); if (!cls) return; const r = await PB.rec(doc, cls); if (!r.init) { r.init = true; await PB.setRec(doc, cls, r); } PB.mark(doc, cls); });
addEventListener('pb-pulled', e => { if (P && e.detail.doc === P.id && e.detail.cls === P.cls) reload(); });
addEventListener('pb-files', () => { if (!P) home(); }); addEventListener('pb-classes', async () => { await loadCL(); if (P && P.cls) tabs(); });
PB.on(paintSt);
PB.ready.then(async () => { await loadCL(); await home(); if (PB.conf) { await PB.refresh(); await loadCL(); home(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.PBT = { get P() { return P; }, go, toClass, close, setView, zoom, setFlow, turn }; // 測試用
})();
