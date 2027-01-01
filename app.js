/* 畫面：首頁、連線設定、上課畫面 */
(() => {
'use strict';
const h = (t, a, ...k) => { const e = document.createElement(t); Object.entries(a || {}).forEach(([n, v]) => { if (v == null || v === false) return; if (n === 'cls') e.className = v; else if (n === 'on') Object.entries(v).forEach(([x, f]) => e.addEventListener(x, f)); else e.setAttribute(n, v === true ? '' : v); }); e.append(...k.flat(9).filter(x => x != null && x !== false)); return e; };
const $ = s => document.querySelector(s), base = p => p.split('/').pop().replace(/\.pdf$/i, ''), dirOf = p => p.split('/').slice(1, -1).join('／');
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
const loadCL = async () => { CL = (await PB.classes()).list; };

/* ---------- 狀態 ---------- */
const ST = { off: ['', '只存在平板'], load: ['', '連線中'], ok: ['ok', '已存到線上'], wait: ['wait', '還沒上傳'], up: ['wait', '上傳中'], bad: ['bad', '儲存失敗'] };
const paintSt = () => { const s = PB.state, [c, t] = ST[s.k]; document.querySelectorAll('.st').forEach(e => { e.className = 'st ' + c; e.textContent = s.m || t; }); };
const stBtn = () => h('button', { type: 'button', cls: 'st', 'aria-live': 'polite', title: '點一下立刻儲存', on: { click: async () => { if (!PB.conf || PB.state.k === 'bad') return setup(); if (P) window.DRAW.flush(); await new Promise(r => setTimeout(r, 150)); await PB.flush(); toast(PB.state.k === 'ok' ? '已存到線上' : PB.state.m || '還沒上傳'); } } });

/* ---------- 連線設定 ---------- */
const setup = () => !PB.conf ? form() : dlg(done => h('div', { cls: 'col' }, h('h2', null, '線上儲存'), h('p', null, '已連到私人專案 ', h('b', null, PB.conf.repo)), h('p', { cls: 'sub' }, '中斷連線後，這個網頁會鎖住，要重新輸入金鑰才能用。平板上的 PDF 和筆跡會留著，重新連線就看得到。'), h('div', { cls: 'row end' }, btn('中斷連線', async () => { await PB.disconnect(); done(); location.reload(); }), btn('換金鑰', () => { done(); form(); }), btn('關閉', () => done(), 'pri'))));
const form = page => { const make = done => {
  const repo = h('input', { name: 'repo', value: PB.conf ? PB.conf.repo : '', placeholder: '帳號/專案名稱', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', required: true }), key = h('input', { name: 'key', type: 'password', autocomplete: 'off', required: true, placeholder: 'github_pat_…' }), err = h('p', { cls: 'err', role: 'alert' }), go = h('button', { cls: 'btn pri', type: 'submit' }, '連線');
  return h('form', { on: { submit: async e => { e.preventDefault(); err.textContent = ''; go.disabled = true; go.textContent = '連線中'; try { await PB.connect(repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''), key.value.trim()); done(true); await PB.refresh(); await loadCL(); $('#home').replaceChildren(); home(); toast('連線成功'); } catch (x) { err.textContent = x.message; go.disabled = false; go.textContent = '連線'; } } } },
    h('h2', null, page ? '請輸入金鑰' : '連到私人專案'), h('p', { cls: 'sub' }, '金鑰只存在這台裝置，不會寫進網頁。不要在公用電腦輸入。'), h('label', null, '私人專案（帳號/專案名稱）', repo), h('label', null, '金鑰', key), err, h('div', { cls: 'row end' }, !page && btn('取消', () => done()), go));
}; return page === true ? make(() => {}) : dlg(make); };

/* ---------- 首頁 ---------- */
let homeN = 0; async function home() { const no = ++homeN;
  if (P) return; if (!PB.conf) { if (!document.querySelector('#home form')) { $('#home').replaceChildren(h('main', { cls: 'lock' }, form(true))); document.querySelector('#home input').focus(); } return; } // 沒有金鑰：只有輸入畫面
  const F = await PB.files(), rc = ((await PB.kv.get('recent')) || []).map(p => F.find(f => f.path === p)).filter(Boolean).slice(0, 6), dirs = [...new Set(F.map(f => dirOf(f.path)))].sort((a, b) => (a === '') - (b === '') || a.localeCompare(b, 'zh-Hant', { numeric: true }));
  if (P || no !== homeN) return; const card = f => h('div', { cls: 'fw' }, h('button', { type: 'button', cls: 'file', on: { click: () => start(f) } }, h('b', null, base(f.path)), h('span', { cls: 'sub' }, [dirOf(f.path), mb(f.size), f.up ? '還沒上傳' : f.here ? '平板裡有' : '點一下就下載'].filter(Boolean).join('・'))), f.up && btn('移除', async () => { if (await sure('移除這份 PDF？', `「${base(f.path)}」還沒上傳，移除後要重新加入。`, '移除', 1)) { await PB.removeUp(f.path); home(); } }, 'rm'));
  $('#home').replaceChildren(
    h('header', { cls: 'top' }, h('div', { cls: 'wrap' }, h('h1', null, 'PDF 畫圖頁'), stBtn(), btn('線上儲存', setup, 'ghost'), btn('加入 PDF', addPdf))),
    h('main', { cls: 'wrap' }, !F.length && h('div', { cls: 'empty' }, h('b', null, '還沒有 PDF'), h('p', { cls: 'sub' }, '加入一份 PDF，就能開始寫字和畫圖。'), btn('加入 PDF', addPdf, 'pri')),
      rc.length > 0 && [h('h2', null, '最近開啟'), h('div', { cls: 'files' }, rc.map(card))], dirs.map(d => [h('h2', null, d || (dirs.length > 1 ? '沒有分類' : '全部 PDF')), h('div', { cls: 'files' }, F.filter(f => dirOf(f.path) === d).map(card))])));
  paintSt();
}
async function addPdf() {
  if (!PB.conf) return;
  const F = await PB.files(), dirs = [...new Set(F.map(f => dirOf(f.path)).filter(Boolean))], last = (await PB.kv.get('dir')) || '';
  await dlg(done => { const f = h('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, required: true }), d = h('input', { list: 'dirs', value: last, placeholder: '例如：高三複習', maxlength: 40 }), err = h('p', { cls: 'err', role: 'alert' }), go = h('button', { cls: 'btn pri', type: 'submit' }, '加入');
    return h('form', { on: { submit: async e => { e.preventDefault(); err.textContent = ''; go.disabled = true; try { for (const x of f.files) await PB.add(x, d.value); await PB.kv.set('dir', d.value.trim()); done(true); home(); } catch (x) { err.textContent = x.message; go.disabled = false; home(); } } } }, h('h2', null, '加入 PDF'), h('label', null, 'PDF 檔案（可以選很多份）', f), h('label', null, '資料夾（可以不填）', d), h('datalist', { id: 'dirs' }, dirs.map(x => h('option', { value: x }))), err, h('div', { cls: 'row end' }, btn('取消', () => done()), go)); });
}

/* ---------- PDF ---------- */
let LIB = null; const lib = () => LIB || (LIB = import('./vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href; return m; }).catch(e => { LIB = null; throw e; }));
const drawReady = () => window.DRAW ? Promise.resolve() : new Promise((ok, no) => { addEventListener('qdraw', ok, { once: true }); setTimeout(() => window.DRAW ? ok() : no(new Error('畫圖工具沒有載入，請重新整理。')), 30000); });
let opening = false;
async function start(f) {
  if (opening || P || !PB.conf) return; opening = true; toast('開啟中…'); document.querySelector('.toast').classList.add('op'); const full = () => document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); full();
  try {
    const blob = await PB.load(f), m = await lib(), v = new URL('vendor/pdfjs/', location.href).href; await drawReady();
    let doc; try { doc = await m.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: v + 'cmaps/', cMapPacked: true, standardFontDataUrl: v + 'standard_fonts/', wasmUrl: v + 'wasm/', iccUrl: v + 'iccs/', isEvalSupported: false }).promise; } catch (e) { throw new Error(e.name === 'PasswordException' ? '這份 PDF 有密碼，打不開。請先存成沒有密碼的檔案。' : '這份 PDF 打不開，檔案可能壞了。'); }
    const size = []; for (let i = 1; i <= doc.numPages; i++) { const q = (await doc.getPage(i)).getViewport({ scale: 1 }); size.push([q.width, q.height]); }
    const names = (await PB.kv.get('names')) || {}; names[f.sha] = base(f.path); await PB.kv.set('names', names); await PB.kv.set('recent', [f.path, ...((await PB.kv.get('recent')) || []).filter(p => p !== f.path)].slice(0, 12));
    if (PB.conf) await PB.refresh(4000); await loadCL();
    const last = (await PB.kv.get('last|' + f.sha)) || {}, cls = last.cls === PREP || CL.some(c => c.id === last.cls) ? last.cls : PREP;
    P = { f, doc, size, id: f.sha, cls: null, pages: [], i: 0, view: null, cache: new Map(), busy: false }; build(); if (!await PB.kv.get('pn|' + f.sha)) await autoFirst(); P.first = await firstOf(f.sha); await toClass(cls, last.pg);
  } catch (e) { if (P) close(); toast(e.message || '打不開'); if (!P && document.fullscreenElement) document.exitFullscreen().catch(() => {}); console.error(e); } finally { opening = false; }
}
const B = (t, label, f, a) => h('button', { type: 'button', cls: 'pj-btn', 'aria-label': label, title: label, ...a, on: { click: f } }, t);
function build() {
  const b = P.b = {}, el = P.el = h('div', { cls: 'pj', tabindex: '-1' });
  P.pg = h('div', { cls: 'pg pj-fig', 'data-a': 'pg' }); P.content = h('div', { cls: 'pj-content' }, P.pg); P.stage = h('div', { cls: 'pj-stage' }, P.content); P.scroll = h('div', { cls: 'pj-scroll' }, P.stage);
  P.tabs = h('div', { cls: 'pj-cls', role: 'group', 'aria-label': '班級' });
  b.fitP = B('整頁', '整頁放進畫面', () => setView('page')); b.fitW = B('滿寬', '頁面和畫面一樣寬', () => setView('width')); b.minus = B('−', '縮小', () => zoom(1 / 1.2)); b.plus = B('＋', '放大', () => zoom(1.2));
  b.full = B('全螢幕', '進入全螢幕', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})); b.more = B('更多', '空白頁和班級的其他功能', menu, { 'aria-expanded': 'false' }); b.blank = B('＋空白頁', '在這一頁後面插入空白頁', addBlank);
  el.append(h('div', { cls: 'pj-top' }, B('離開', '回到檔案清單', close), h('span', { cls: 'pj-name', title: base(P.f.path) }, base(P.f.path)), P.tabs, h('div', { cls: 'pj-g' }, b.fitP, b.fitW, b.minus, b.plus), h('div', { cls: 'pj-g' }, b.blank, b.full, b.more), stBtn()), P.scroll);
  b.prev = B('←', '上一頁', () => go(P.i - 1)); b.prev.classList.add('pj-ar'); b.next = B('→', '下一頁', () => go(P.i + 1)); b.next.classList.add('pj-ar'); b.count = B('', '所有頁面', list, { 'aria-expanded': 'false' }); b.count.classList.add('pj-count');
  P.bar = h('div', { cls: 'pj-bar' }, h('div', { cls: 'pj-g' }, b.prev, b.count, b.next), h('span', { cls: 'pj-exit' })); el.append(P.bar); $('#home').inert = true; document.body.style.overflow = 'hidden'; document.body.append(el);
  P.fs = () => { b.full.hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen; }; document.addEventListener('fullscreenchange', P.fs); P.fs();
  window.DRAW.mount({ el, bar: P.bar, scroll: P.scroll, stage: P.stage, content: P.content, name: () => `${base(P.f.path)} ${P.pages[P.i] ? lab(P.pages[P.i]) : ''}`, resize: soon, body: () => '', zf: rem => P && P.w ? P.w / (P.pu * rem / 100) : 1, clip });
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
function fitSize() { const W = P.scroll.clientWidth, V = P.scroll.clientHeight, [w, v] = dim(P.pages[P.i]); return { W, V, w, v, page: Math.max(60, Math.min(W, V * w / v)), width: W }; }
function applySize() {
  if (!P || !P.pages.length) return; const s = fitSize(); if (!s.W) return; const v = P.view || (s.w >= s.v ? 'page' : 'width'); P.w = Math.round(v === 'page' ? s.page : v === 'width' ? s.width : Math.max(s.page * 0.4, Math.min(s.width * 5, s.page * v))); P.pg.style.width = P.w + 'px'; P.pg.style.height = Math.round(P.w * s.v / s.w) + 'px';
  P.b.fitP.setAttribute('aria-pressed', String(v === 'page')); P.b.fitW.setAttribute('aria-pressed', String(v === 'width'));
}
function soon() { if (!P || P.raf) return; P.raf = requestAnimationFrame(() => { if (!P) return; P.raf = 0; const w = P.w; applySize(); if (P.w !== w) { window.DRAW.rezoom(); sharp(); } window.DRAW.relayout(); }); }
function resize(fx, fy, cx, cy) { // 放大縮小後，(fx, fy) 這個頁面位置留在畫面的 (cx, cy)
  const w = P.w; applySize(); const r = P.pg.getBoundingClientRect(), s = P.scroll; s.scrollLeft += r.left + fx * r.width - cx; s.scrollTop += r.top + fy * r.height - cy; if (P.w !== w) sharp(); window.DRAW.rezoom();
}
const mid = () => { const r = P.scroll.getBoundingClientRect(), g = P.pg.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [(x - g.left) / g.width, (y - g.top) / g.height, x, y]; };
function setView(v) { const m = mid(); P.view = v; P.views = { ...P.views, [isBlank(P.pages[P.i]) ? 'b' : 'p']: v }; resize(...m); if (v !== 'page') return; P.scroll.scrollTop = P.scroll.scrollLeft = 0; window.DRAW.relayout(); }
function zoom(k) { setView(P.w * k / fitSize().page); }
function pinch() { // 兩指放大縮小；只有平移時交給畫圖程式捲動
  let S = null; const el = P.scroll.parentElement, d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), c = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2], pure = t => [...t].every(x => x.touchType !== 'stylus');
  el.addEventListener('touchstart', e => { if (e.touches.length !== 2 || !pure(e.touches)) { S = null; return; } const r = P.scroll.getBoundingClientRect(), m = c(e.touches); if (m[0] > r.right || (window.DRAW.board && !window.DRAW.half) || e.target.closest('.tvo, .tvd, .tvm')) return; const g = P.pg.getBoundingClientRect(); S = { d: d(e.touches), w: P.w, f: [(m[0] - g.left) / g.width, (m[1] - g.top) / g.height], on: false }; }, { passive: true });
  el.addEventListener('touchmove', e => { if (!S || e.touches.length !== 2) return; const k = d(e.touches) / S.d; if (!S.on && Math.abs(k - 1) < 0.08) return; if (!S.on) { S.on = true; S.d = d(e.touches); return; } if (e.cancelable) e.preventDefault(); const m = c(e.touches); P.view = S.w * (d(e.touches) / S.d) / fitSize().page; if (S.raf) return; S.raf = requestAnimationFrame(() => { if (!P || !S) return; S.raf = 0; resize(...S.f, ...m); }); }, { passive: false });
  const end = () => { if (S && S.on) P.views = { ...P.views, [isBlank(P.pages[P.i]) ? 'b' : 'p']: P.view }; S = null; }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('wheel', e => { if (!e.ctrlKey || (window.DRAW.board && !window.DRAW.half)) return; e.preventDefault(); const g = P.pg.getBoundingClientRect(); P.view = P.w * Math.exp(-e.deltaY / 300) / fitSize().page; resize((e.clientX - g.left) / g.width, (e.clientY - g.top) / g.height, e.clientX, e.clientY); }, { passive: false });
}
/* 頁面影像：先用手上的，再畫清楚的；前後頁先準備好 */
async function raster(k, w) { const pg = await P.doc.getPage(orig(k)), [a, b] = dim(k), px = Math.min(w * Math.min(2, devicePixelRatio || 1), Math.sqrt(1.1e7 * a / b), 8000), v = pg.getViewport({ scale: px / a }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvas: c, viewport: v }).promise; return c; }
async function picture(k, w) { const p = P, o = p.cache.get(k); if (o && o.w >= w * 0.98 && o.w <= w * 2.2) { p.cache.delete(k); p.cache.set(k, o); return o.c; } const c = await raster(k, w); if (P !== p) return c; p.cache.delete(k); p.cache.set(k, { w, c }); while (p.cache.size > 5) p.cache.delete(p.cache.keys().next().value); return c; }
let job = Promise.resolve();
function show() {
  const p = P, k = p.pages[p.i]; if (isBlank(k)) { p.pg.replaceChildren(); ahead(); return; } const o = p.cache.get(k); p.pg.replaceChildren(o ? o.c : h('div', { cls: 'msg' }, '載入中…'));
  job = job.catch(() => {}).then(async () => { if (P !== p || p.pages[p.i] !== k) return; try { const c = await picture(k, p.w); if (P === p && p.pages[p.i] === k && p.pg.firstChild !== c) p.pg.replaceChildren(c); } catch (e) { if (P === p && p.pages[p.i] === k) p.pg.replaceChildren(h('div', { cls: 'msg' }, '這一頁顯示不出來')); console.error(e); } ahead(); });
}
function ahead() { const p = P; if (!p) return; [p.i + 1, p.i - 1].forEach(j => { const k = p.pages[j], i = p.i; if (k && !isBlank(k)) job = job.catch(() => {}).then(() => { if (P === p && p.i === i && !p.cache.has(k)) return picture(k, p.w); }).catch(() => {}); }); }
function sharp() { clearTimeout(P.rt); P.rt = setTimeout(() => { if (P) show(); }, 220); }
function clip(cr, box) { // 剪貼功能：把 PDF 上框到的範圍變成圖片
  const c = P.pg.querySelector('canvas'), r = P.pg.getBoundingClientRect(), L = Math.max(cr.left, r.left), R = Math.min(cr.right, r.right), T = Math.max(cr.top, r.top), D = Math.min(cr.bottom, r.bottom); if (R - L < 2 || D - T < 2) return ''; const k = c ? c.width / r.width : 1, g = document.createElement('canvas'), s = Math.min(1, 1600 / Math.max((R - L) * k, (D - T) * k)); g.width = Math.max(1, Math.round((R - L) * k * s)); g.height = Math.max(1, Math.round((D - T) * k * s));
  const x = g.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, g.width, g.height); if (c) x.drawImage(c, (L - r.left) * k, (T - r.top) * k, (R - L) * k, (D - T) * k, 0, 0, g.width, g.height); const [a, b, w, v] = box({ left: L, top: T, right: R, bottom: D }).map(n => (n / 100).toFixed(4)); let u = g.toDataURL('image/webp', 0.85); if (!u.startsWith('data:image/webp')) u = g.toDataURL('image/jpeg', 0.88);
  return `<img alt="" src="${u}" style="position:absolute;left:${a}rem;top:${b}rem;width:${w}rem;height:${v}rem;max-width:none">`;
}
function go(i, stay) {
  if (!P || i < 0 || i >= P.pages.length) return; pop(); P.i = i; const k = P.pages[i]; P.pu = puOf(dim(k)); if (!stay || !P.view) P.view = (P.views || {})[isBlank(k) ? 'b' : 'p'] || null; applySize(); show(); window.DRAW.load(PB.ink.id(P.id, P.cls, k)); if (!stay) P.scroll.scrollTop = P.scroll.scrollLeft = 0; window.DRAW.rezoom(); window.DRAW.relayout(); bar(); PB.kv.set('last|' + P.id, { cls: P.cls, pg: k });
}
function bar() { const b = P.b, k = P.pages[P.i]; b.count.textContent = `${lab(k)}／${lab(String(P.size.length))}`; b.prev.disabled = !P.i; b.next.disabled = P.i === P.pages.length - 1; }
const settle = async () => { window.DRAW.flush(); await new Promise(r => setTimeout(r, 60)); };
/* ---------- 班級 ---------- */
function tabs() { P.tabs.replaceChildren(...[{ id: PREP, name: '備課' }, ...CL].map(c => B(c.name, `切換到「${c.name}」`, () => toClass(c.id), { 'aria-pressed': String(c.id === P.cls) })), B(CL.length ? '＋' : '＋ 班級', '新增或修改班級', manage)); const a = P.tabs.querySelector('[aria-pressed=true]'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
async function copyPrep(cls, all) { // 把備課的筆跡和空白頁帶進這一班
  const A = await PB.ink.all(P.id, PREP), q = await PB.rec(P.id, PREP), r = await PB.rec(P.id, cls), t = Date.now(), M = {}; if (all) Object.keys(await PB.ink.all(P.id, cls)).forEach(k => { M[k] = { t, d: {} }; }); let n = 0; Object.entries(A).forEach(([k, v]) => { if (PB.has(v.d)) { n++; M[k] = { t, d: JSON.parse(JSON.stringify(v.d)) }; } });
  if (!all && !n && !Object.values(q.blanks).some(Boolean)) return 0; await PB.ink.put(P.id, cls, M); r.blanks = { ...q.blanks }; r.bt = t; r.init = true; await PB.setRec(P.id, cls, r); await PB.mark(P.id, cls); return n;
}
async function toClass(cls, pg) {
  if (P.busy) return; P.busy = true; const p = P; try {
    if (P.cls) { await settle(); if (P.cls !== cls) PB.flush(); } try { await PB.pull(P.id, cls, 6000); if (cls !== PREP) await PB.pull(P.id, PREP, 6000); } catch (e) {} if (P !== p) return;
    let r = await PB.rec(P.id, cls); if (cls !== PREP && !r.init) { const n = await copyPrep(cls); r = await PB.rec(P.id, cls); if (n) toast('已帶入備課的筆跡'); }
    const k = pg || P.pages[P.i] || '1'; P.cls = cls; P.first = await firstOf(P.id); P.pages = pagesOf(r); let i = P.pages.indexOf(k); if (i < 0) i = Math.max(0, P.pages.indexOf(String(parseInt(k, 10)))); tabs(); go(i, pg === undefined); document.querySelectorAll('.toast.op').forEach(e => e.remove());
  } finally { p.busy = false; }
}
async function manage() {
  const gone = []; const L = await dlg(done => { const box = h('div', { cls: 'col' }), row = c => { const i = h('input', { value: c.name, maxlength: 20, 'aria-label': '班級名稱', placeholder: '例如：301' }); i.dataset.id = c.id; const e = h('div', { cls: 'crow' }, i, btn('刪除', async () => { if (!c.name || await sure('刪除這一班？', `「${c.name}」會從清單拿掉，寫過的筆跡不再顯示。`, '刪除', 1)) { gone.push(c.id); e.remove(); } })); return e; }, nid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    box.append(...(CL.length ? CL : [{ id: nid(), name: '' }]).map(row)); return h('form', { on: { submit: e => { e.preventDefault(); done([...box.querySelectorAll('input')].map(i => ({ id: i.dataset.id, name: i.value.trim() })).filter(c => c.name)); } } }, h('h2', null, '班級'), h('p', { cls: 'sub' }, '名稱只存在平板和私人專案，不會公開。'), box, h('div', { cls: 'row' }, btn('＋ 再加一班', () => { const e = row({ id: nid(), name: '' }); box.append(e); e.firstChild.focus(); })), h('div', { cls: 'row end' }, btn('取消', () => done()), h('button', { cls: 'btn pri', type: 'submit' }, '儲存'))); });
  if (!L || !P) return; await PB.setClasses(L, gone); await loadCL(); if (P.cls !== PREP && !CL.some(c => c.id === P.cls)) toClass(PREP); else tabs();
}
/* ---------- 空白頁、更多 ---------- */
async function addBlank() { if (P.busy) return; const k = P.pages[P.i], n = orig(k), at = isBlank(k) ? +k.split('-')[1] : 0; await shiftBlank(n, at + 1, 1); go(P.pages.indexOf(`${n}-${at + 1}`)); toast(`已插入第 ${lab(`${n}-${at + 1}`)} 頁`); }
async function shiftBlank(n, at, by) { // 從第 at 張空白頁起，往後或往前挪一張
  P.busy = true; try { await settle(); const r = await PB.rec(P.id, P.cls), A = await PB.ink.all(P.id, P.cls), N = r.blanks[n] || 0, M = {}, t = Date.now(), g = j => (A[`${n}-${j}`] || {}).d || {}; for (let j = at; j <= Math.max(N, N + by); j++) { const src = by > 0 ? (j === at ? {} : g(j - 1)) : (j + 1 <= N ? g(j + 1) : {}); if (PB.has(src) || PB.has(g(j))) M[`${n}-${j}`] = { t, d: src }; }
    await PB.ink.put(P.id, P.cls, M); r.blanks = { ...r.blanks, [n]: N + by }; r.bt = t; r.init = true; await PB.setRec(P.id, P.cls, r); await PB.mark(P.id, P.cls); P.pages = pagesOf(r); } finally { P.busy = false; }
}
function pop(el, by) { if (!P) return; if (P.pop) { P.pop.remove(); P.popBy.setAttribute('aria-expanded', 'false'); P.pop = null; } if (el) { P.pop = el; P.popBy = by; by.setAttribute('aria-expanded', 'true'); P.el.append(el); } }
function menu() {
  if (P.pop) return pop(); const k = P.pages[P.i], me = nameOf(P.cls), it = (t, f, off) => h('button', { type: 'button', cls: 'pj-btn', disabled: off, on: { click: () => { pop(); f(); } } }, t);
  pop(h('div', { cls: 'pj-menu' }, it('刪除這張空白頁', async () => { if (!await sure('刪除這張空白頁？', `「${me}」第 ${lab(k)} 頁和上面的筆跡都會刪掉。`, '刪除', 1)) return; const [n, j] = k.split('-').map(Number); await shiftBlank(n, j, -1); go(Math.max(0, P.pages.indexOf(j > 1 ? `${n}-${j - 1}` : String(n)))); }, !isBlank(k)),
    it('重新帶入備課', async () => { if (!await sure('重新帶入備課？', `「${me}」在這份 PDF 的筆跡，全部換成備課的內容。`, '重新帶入', 1)) return; await settle(); await copyPrep(P.cls, true); reload(); toast('已換成備課的筆跡'); }, P.cls === PREP),
    it(`清除「${me}」的筆跡`, async () => { if (!await sure(`清除「${me}」的筆跡？`, '這份 PDF 每一頁的筆跡、白板和空白頁都會清掉。其他班不受影響。', '全部清除', 1)) return; await settle(); const t = Date.now(), r = await PB.rec(P.id, P.cls); await PB.ink.put(P.id, P.cls, Object.fromEntries(Object.keys(await PB.ink.all(P.id, P.cls)).map(q => [q, { t, d: {} }]))); r.blanks = {}; r.bt = t; r.init = true; await PB.setRec(P.id, P.cls, r); await PB.mark(P.id, P.cls); reload(); toast('已清除'); })), P.b.more);
}
async function reload() { const p = P, r = await PB.rec(P.id, P.cls), k = P.pages[P.i]; if (P !== p) return; P.pages = pagesOf(r); P.first = await firstOf(P.id); let i = P.pages.indexOf(k); if (i < 0) i = P.pages.indexOf(String(orig(k))); go(i, true); }
async function list() {
  if (P.pop) return pop(); const p = P; await settle(); const A = await PB.ink.all(P.id, P.cls); if (P !== p) return; const el = h('div', { cls: 'pj-list', role: 'group', 'aria-label': '所有頁面' }, firstRow()), io = new IntersectionObserver(E => E.forEach(async e => { if (!e.isIntersecting) return; io.unobserve(e.target); const k = e.target.dataset.k; try { const c = await raster(k, 110); if (e.target.isConnected) e.target.querySelector('i').replaceWith(c); } catch (x) {} }), { root: el });
  P.pages.forEach((k, i) => { const t = h('button', { type: 'button', cls: 'th', 'aria-label': `第 ${lab(k)} 頁`, 'aria-current': i === P.i ? 'true' : null, 'data-k': k, on: { click: () => go(i) } }, h('i'), h('span', null, lab(k), A[k] && PB.has(A[k].d) ? h('span', { cls: 'ink' }, ' 有筆跡') : null)); el.append(t); if (!isBlank(k)) io.observe(t); }); pop(el, P.b.count); const c = el.querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'center' });
}
function onKey(e) {
  if (!P || document.querySelector('dialog[open]')) return; if (P.pop) { if (e.key === 'Escape') { e.preventDefault(); pop(); } return; } const r = window.DRAW.key(e); if (r === null) return; if (r) { e.preventDefault(); e.stopPropagation(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,select'))) return; const f = { ArrowLeft: () => go(P.i - 1), PageUp: () => go(P.i - 1), ArrowRight: () => go(P.i + 1), PageDown: () => go(P.i + 1), ArrowUp: () => P.scroll.scrollBy(0, -120), ArrowDown: () => P.scroll.scrollBy(0, 120) }[e.key]; if (f) { e.preventDefault(); f(); }
}
/* ---------- 事件 ---------- */
addEventListener('inksaved', async e => { const [doc, cls] = String(e.detail).split('|'); if (!cls) return; const r = await PB.rec(doc, cls); if (!r.init) { r.init = true; await PB.setRec(doc, cls, r); } PB.mark(doc, cls); });
addEventListener('pb-pulled', e => { if (P && e.detail.doc === P.id && e.detail.cls === P.cls) reload(); });
addEventListener('pb-files', () => { if (!P) home(); }); addEventListener('pb-classes', async () => { await loadCL(); if (P && P.cls) tabs(); });
PB.on(paintSt);
PB.ready.then(async () => { await loadCL(); await home(); if (PB.conf) { await PB.refresh(); await loadCL(); home(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.PBT = { get P() { return P; }, go, toClass, close, setView, zoom }; // 測試用
})();
