/* 儲存：平板（IndexedDB）＋ 私人 GitHub 專案。window.PB */
(() => {
'use strict';
const API = 'https://api.github.com', enc = p => p.split('/').map(encodeURIComponent).join('/');
/* ---------- 平板 ---------- */
const open = (name, stores) => new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => stores.forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const main = open('pb-main', ['kv', 'pdf']), inkdb = open('pb-ink', ['ink']);
const run = (db, store, mode, f) => db.then(d => new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || new Error('idb')); }));
const kv = { get: k => run(main, 'kv', 'readonly', s => s.get(k)), set: (k, v) => run(main, 'kv', 'readwrite', s => s.put(v, k)), del: k => run(main, 'kv', 'readwrite', s => s.delete(k)),
  upd: (k, f) => run(main, 'kv', 'readwrite', s => { const q = s.get(k); q.onsuccess = () => s.put(f(q.result), k); }) }; // 讀和寫在同一次完成，兩件事同時做也不會互相蓋掉
const pdf = { get: k => run(main, 'pdf', 'readonly', s => s.get(k)), set: (k, v) => run(main, 'pdf', 'readwrite', s => s.put(v, k)), del: k => run(main, 'pdf', 'readwrite', s => s.delete(k)), keys: () => run(main, 'pdf', 'readonly', s => s.getAllKeys()) };
const range = p => IDBKeyRange.bound(p, p + '\uffff');
const ink = {
  id: (doc, cls, pg) => `${doc}|${cls}|${pg}`,
  all: async (doc, cls) => { const p = `${doc}|${cls}|`, L = await run(inkdb, 'ink', 'readonly', s => s.getAll(range(p))); return Object.fromEntries(L.map(v => [v.id.slice(p.length), { t: v.t, d: v.d }])); },
  put: (doc, cls, M) => run(inkdb, 'ink', 'readwrite', s => { Object.entries(M).forEach(([pg, v]) => { const id = ink.id(doc, cls, pg); s.put({ id, t: v.t, d: v.d }, id); }); })
};
const has = d => !!d && Object.values(d).some(L => L && L.length);
/* 每份 PDF、每班一筆：blanks 每頁後面插了幾張空白頁；base 是上次和線上一致時的狀態 */
const rkey = (doc, cls) => `r|${doc}|${cls}`;
const rec0 = () => ({ blanks: {}, bt: 0, init: false, base: { sha: '', bt: 0, p: {} } }), rec = async (doc, cls) => (await kv.get(rkey(doc, cls))) || rec0();
const updRec = (doc, cls, f) => kv.upd(rkey(doc, cls), v => { const q = v || rec0(); f(q); return q; }), setRec = (doc, cls, r) => updRec(doc, cls, q => { const base = q.base; Object.assign(q, r, { base }); }); // 畫面只改空白頁和頁碼；base 只有同步時會改

/* ---------- GitHub ---------- */
let conf = null, tree = null; // tree：path -> {sha, size}
class ApiError extends Error { constructor(st, m) { super(m || 'HTTP ' + st); this.status = st; } }
async function gh(path, o = {}) {
  let r; try { r = await fetch(API + path, { method: o.method || 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(o.ms || 30000), headers: { Authorization: 'Bearer ' + (o.key || conf.key), Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: o.body ? JSON.stringify(o.body) : undefined }); }
  catch (e) { throw new ApiError(0, '連不上網路'); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (e) {} throw new ApiError(r.status, m); }
  return o.raw ? r.blob() : r.json();
}
const b64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
async function sha1(blob) { const n = new TextEncoder().encode(`blob ${blob.size}\0`), b = await blob.arrayBuffer(), a = new Uint8Array(n.length + b.byteLength); a.set(n); a.set(new Uint8Array(b), n.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map(x => x.toString(16).padStart(2, '0')).join(''); } // 和 GitHub 的檔案編號相同：同樣內容就是同一份
async function connect(repo, key) {
  let r; try { r = await gh('/repos/' + repo, { key }); } catch (e) { throw new Error(e.status === 401 ? '金鑰不對，或已經到期。' : e.status === 404 || e.status === 403 ? '找不到這個專案，或金鑰沒有開放這個專案。' : e.status === 0 ? '連不上網路，請稍後再試。' : 'GitHub 回覆錯誤：' + e.message); }
  if (!r.private) throw new Error('這個專案是公開的，PDF 和筆跡會被看到。請改用私人專案。');
  if (r.permissions && !r.permissions.push) throw new Error('金鑰只能讀取，不能儲存。請把 Contents 權限改成 Read and write。');
  conf = { repo: r.full_name, key }; await kv.set('conf', conf); tree = null;
}
async function disconnect() { conf = null; fresh.clear(); tree = null; await kv.del('conf'); await kv.del('tree'); }
const fresh = new Map(); // 剛上傳的檔案：讀到的清單可能是上傳前的，一分鐘內以剛上傳的為準
async function loadTree(ms) {
  const t0 = Date.now(); let L = []; try { const r = await gh(`/repos/${conf.repo}/git/trees/HEAD?recursive=1`, { ms }); L = r.tree; } catch (e) { if (e.status !== 409 && e.status !== 404) throw e; } // 409：還是空的專案
  tree = Object.fromEntries(L.filter(x => x.type === 'blob' && /^(pdf\/.+\.pdf|ink\/[^/]+\/[^/]+\.json|classes\.json|lib\.json)$/i.test(x.path)).map(x => [x.path, { sha: x.sha, size: x.size }])); fresh.forEach((v, k) => { if (!v.sha) { if (v.t > t0 || (v.t > t0 - 60000 && tree[k] && tree[k].sha === v.old)) delete tree[k]; else if (v.t <= t0 - 60000) fresh.delete(k); } else if (v.t > t0 - 60000) { if (v.t > t0 || !tree[k]) tree[k] = { sha: v.sha, size: v.size }; } else fresh.delete(k); }); await kv.set('tree', tree); return tree;
}
let Q = Promise.resolve(); // 寫入一次一件，避免互相衝突
const put = (path, blob, sha, msg) => (Q = Q.catch(() => {}).then(async () => { const r = await gh(`/repos/${conf.repo}/contents/${enc(path)}`, { method: 'PUT', ms: 240000, body: { message: msg, content: await b64(blob), ...(sha ? { sha } : {}) } }); fresh.set(path, { sha: r.content.sha, size: blob.size, t: Date.now() }); if (tree) { tree[path] = { sha: r.content.sha, size: blob.size }; kv.set('tree', tree); } return r.content.sha; }));
const blob = (sha, ms) => gh(`/repos/${conf.repo}/git/blobs/${sha}`, { raw: 1, ms: ms || 240000 });
const json = async (sha, ms) => JSON.parse(await (await blob(sha, ms)).text());

/* ---------- 改名、搬移、刪除 ----------
   先記在平板（ops），畫面立刻照新的顯示；有網路時一次送出。筆跡跟著 PDF 內容的編號走，不受影響 */
const sim = (M, ops) => { ops.forEach(o => { const f = M.get(o.from); if (!f || f.sha !== o.sha) return; M.delete(o.from); if (o.to) M.set(o.to, { ...f, path: o.to }); }); return M; };
const moves = list => kv.upd('ops', v => [...(v || []), ...list.map(o => ({ ...o, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }))]).then(() => poke());
const sendOps = () => (Q = Q.catch(() => {}).then(async () => {
  const ops = (await kv.get('ops')) || []; if (!ops.length) return; const R = '/repos/' + conf.repo; if (!conf.branch) { conf.branch = (await gh(R)).default_branch || 'main'; await kv.set('conf', conf); }
  for (let i = 0; ; i++) {
    const ref = `${R}/git/refs/heads/${enc(conf.branch)}`, head = (await gh(`${R}/git/ref/heads/${enc(conf.branch)}`)).object.sha, base = (await gh(`${R}/git/commits/${head}`)).tree.sha, A = new Map((await gh(`${R}/git/trees/${base}?recursive=1`)).tree.filter(x => x.type === 'blob' && x.path.startsWith('pdf/')).map(x => [x.path, { sha: x.sha, size: x.size }])), N = sim(new Map(A), ops), T = [];
    A.forEach((v, k) => { if (!N.has(k)) T.push({ path: k, mode: '100644', type: 'blob', sha: null }); }); N.forEach((v, k) => { if (!A.has(k) || A.get(k).sha !== v.sha) T.push({ path: k, mode: '100644', type: 'blob', sha: v.sha }); });
    if (T.length) { const nt = await gh(`${R}/git/trees`, { method: 'POST', body: { base_tree: base, tree: T } }), c = await gh(`${R}/git/commits`, { method: 'POST', body: { message: '整理 PDF', tree: nt.sha, parents: [head] } }); try { await gh(ref, { method: 'PATCH', body: { sha: c.sha, force: false } }); } catch (e) { if ((e.status === 422 || e.status === 409) && i < 3) continue; throw e; } }
    const t = Date.now(); A.forEach((v, k) => { if (!N.has(k)) { fresh.set(k, { sha: null, old: v.sha, t }); if (tree) delete tree[k]; } }); N.forEach((v, k) => { if (!A.has(k) || A.get(k).sha !== v.sha) { fresh.set(k, { sha: v.sha, size: v.size, t }); if (tree) tree[k] = { sha: v.sha, size: v.size }; } }); await kv.set('tree', tree);
    const done = new Set(ops.map(o => o.id)); await kv.upd('ops', v => (v || []).filter(o => !done.has(o.id))); return;
  }
}));
/* ---------- 整理資料（lib.json）：學期、資料夾、哪份給哪班、各班上到哪一頁。每一項自己記時間，兩台裝置各改各的會合在一起 */
const libAll = async () => (await kv.get('lib')) || {}, libGet = async () => Object.fromEntries(Object.entries(await libAll()).map(([k, e]) => [k, e.v]));
const libSet = async (o, quiet) => { const t = Date.now(); await kv.upd('lib', v => { const M = v || {}; Object.entries(o).forEach(([k, x]) => { if (!M[k] || JSON.stringify(M[k].v) !== JSON.stringify(x)) M[k] = { v: x, t: Math.max(t, M[k] ? M[k].t + 1 : 0), d: 1 }; }); return M; }); if (!quiet) poke(); };
async function libPull(ms) { const f = tree && tree['lib.json']; if (!f || f.sha === await kv.get('libsha')) return; const R = await json(f.sha, ms); await kv.upd('lib', v => { const M = v || {}; Object.entries(R.items || {}).forEach(([k, e]) => { if (!M[k] || e.t > M[k].t) M[k] = { v: e.v, t: e.t }; }); return M; }); await kv.set('libsha', f.sha); }
async function libPush() { for (let i = 0; ; i++) { await libPull(); const M = await libAll(); if (!Object.values(M).some(e => e.d)) return; const body = { v: 1, items: Object.fromEntries(Object.entries(M).map(([k, e]) => [k, { v: e.v, t: e.t }])) };
  try { const sha = await put('lib.json', new Blob([JSON.stringify(body)]), tree['lib.json'] && tree['lib.json'].sha, '整理資料'); await kv.upd('lib', v => { Object.entries(v || {}).forEach(([k, e]) => { if (M[k] && M[k].t === e.t) delete e.d; }); return v || {}; }); await kv.set('libsha', sha); return; } catch (e) { if ((e.status !== 409 && e.status !== 422) || i > 2) throw e; fresh.delete('lib.json'); await loadTree(); } } }

/* ---------- 同步 ---------- */
const todo = async () => dirty.size > 0 || ((await kv.get('up')) || []).length > 0 || ((await kv.get('ops')) || []).length > 0 || Object.values(await libAll()).some(e => e.d) || (C => !!C && C.t !== C.bt)(await kv.get('classes'));
const poke = () => { if (!conf) return; if (!busy) say('wait'); clearTimeout(timer); timer = setTimeout(flush, 1200); };
let dirty = new Set(), timer = 0, busy = null, state = { k: 'off' }, wait = null; const subs = new Set();
const say = (k, m) => { state = { k, m }; subs.forEach(f => f(state)); };
const inkPath = (doc, cls) => `ink/${doc}/${cls}.json`;
const mark = async (doc, cls) => { const k = doc + '|' + cls; if (!dirty.has(k)) { dirty.add(k); await kv.set('dirty', [...dirty]); } if (conf) { if (!busy) say('wait'); clearTimeout(timer); timer = setTimeout(flush, window.PB_MS || 30000); } };
/* 線上比較新的頁拿下來；兩邊都改過的，交給 ask 決定。回傳有沒有換掉平板上的內容 */
async function pull(doc, cls, ms) {
  const f = tree && tree[inkPath(doc, cls)]; if (!conf || !f) return false; const r = await rec(doc, cls); if (r.base.sha === f.sha) return false;
  const R = await json(f.sha, ms), L = await ink.all(doc, cls), get = {}, both = [], P = R.pages || {}, same = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});
  Object.keys(P).forEach(k => { const rt = P[k].t, bt = r.base.p[k] || 0, lt = L[k] ? L[k].t : 0; if (rt === lt || rt <= bt) return; if (lt > bt && !same(P[k].d, L[k].d) && has(L[k].d)) both.push(k); else get[k] = P[k]; });
  let keep = []; if (both.length) { const online = wait ? await wait({ doc, cls, pages: both, local: Math.max(...both.map(k => L[k].t)), remote: Math.max(...both.map(k => P[k].t)) }) : false;
    const lose = {}; both.forEach(k => { lose[k] = online ? L[k] : P[k]; if (online) get[k] = P[k]; else keep.push(k); });
    const B = (await kv.get('bak')) || []; B.push({ doc, cls, t: Date.now(), from: online ? '平板' : '線上', pages: lose }); await kv.set('bak', B); }
  const now = Date.now(); if (keep.length) await ink.put(doc, cls, Object.fromEntries(keep.map(k => [k, { t: now, d: L[k].d }])));
  await ink.put(doc, cls, get); await updRec(doc, cls, q => {
  if ((R.bt || 0) > q.base.bt && (R.bt || 0) > q.bt) { q.blanks = R.blanks || {}; q.bt = R.bt || 0; q.first = R.first ?? null; }
  q.init = q.init || !!R.init || Object.keys(P).length > 0; q.base = { sha: f.sha, bt: R.bt || 0, p: Object.fromEntries(Object.keys(P).map(k => [k, P[k].t])) }; }); return Object.keys(get).length > 0 || (await rec(doc, cls)).bt !== r.bt;
}
async function push(doc, cls, name) {
  for (let i = 0; ; i++) {
    const L = await ink.all(doc, cls), r = await rec(doc, cls), path = inkPath(doc, cls), sha = r.base.sha; if (!sha && tree && tree[path]) { await pull(doc, cls); if (i > 2) throw new ApiError(409); continue; }
    const body = { v: 1, pdf: name || '', init: r.init, bt: r.bt, blanks: r.blanks, first: r.first ?? undefined, pages: L };
    try { const s = await put(path, new Blob([JSON.stringify(body)]), sha, `筆跡：${name || doc.slice(0, 8)}`); await updRec(doc, cls, v => { v.base = { sha: s, bt: r.bt, p: Object.fromEntries(Object.keys(L).map(k => [k, L[k].t])) }; }); const q = await rec(doc, cls); const M = await ink.all(doc, cls); return q.bt === r.bt && Object.keys(M).every(k => M[k].t === q.base.p[k]); }
    catch (e) { if ((e.status !== 409 && e.status !== 422) || i > 2) throw e; fresh.delete(path); await loadTree(); if (await pull(doc, cls)) dispatchEvent(new CustomEvent('pb-pulled', { detail: { doc, cls } })); if (!(tree && tree[path])) { await updRec(doc, cls, q => { q.base = { sha: '', bt: 0, p: {} }; }); } }
  }
}
const explain = e => e.status === 0 ? ['wait', '沒有網路，先存在平板'] : e.status === 401 ? ['bad', '金鑰失效，請重新連線'] : e.status === 403 || e.status === 404 ? ['bad', '金鑰沒有儲存權限'] : ['wait', '還沒上傳'];
function flush() {
  clearTimeout(timer); if (!conf) return Promise.resolve(); if (busy) return busy.then(async () => ((await todo()) && state.k !== 'bad' && !failed ? flush() : null));
  failed = false; busy = (async () => {
    try {
      const up = (await kv.get('up')) || []; if (await todo()) say('up'); if (!tree) await loadTree();
      for (const u of up) { const b = await pdf.get(u.sha); if (b && !Object.entries(tree).some(([p, f]) => p === u.path && f.sha === u.sha)) await put(u.path, b, tree[u.path] && tree[u.path].sha, '加入 PDF：' + u.path.slice(4)); await kv.upd('up', v => (v || []).filter(x => x.path !== u.path)); dispatchEvent(new Event('pb-files')); }
      const C = await kv.get('classes'); if (C && C.t !== C.bt) { // 兩邊的班級合在一起，刪掉的不要跑回來
        const f = tree['classes.json'], R = f && f.sha !== C.sha ? await json(f.sha) : null, t = C.t; if (R) { const [a, b] = R.t > C.t ? [R, C] : [C, R], gone = [...new Set([...(a.gone || []), ...(b.gone || [])])], L = a.list.slice(); b.list.forEach(x => { if (!L.some(y => y.id === x.id)) L.push(x); }); C.gone = gone; C.list = L.filter(x => !gone.includes(x.id)); }
        const sh = await put('classes.json', new Blob([JSON.stringify({ t, list: C.list, gone: C.gone || [] })]), f && f.sha, '班級名稱'), mix = D => D.t === t ? { ...C, bt: t, sha: sh } : { ...D, bt: t, sha: sh }; await kv.upd('classes', mix); dispatchEvent(new Event('pb-classes')); }
      if (((await kv.get('ops')) || []).length) { await sendOps(); dispatchEvent(new Event('pb-files')); } await libPush();
      const names = (await kv.get('names')) || {};
      for (const k of [...dirty]) { const [doc, cls] = k.split('|'); if (await push(doc, cls, names[doc])) { dirty.delete(k); await kv.set('dirty', [...dirty]); } }
      const left = await todo(); say(left ? 'wait' : 'ok'); if (left) timer = setTimeout(flush, window.PB_MS || 30000);
    } catch (e) { failed = true; const [k, m] = explain(e instanceof ApiError ? e : new ApiError(-1)); say(k, m); if (!(e instanceof ApiError)) console.error(e); clearTimeout(timer); timer = setTimeout(flush, window.PB_RETRY || 60000); }
  })().finally(() => { busy = null; }); return busy;
}
let failed = false;
async function classes() { return (await kv.get('classes')) || { t: 0, bt: 0, list: [], sha: '' }; }
async function setClasses(list, gone) { await kv.upd('classes', v => { const C = v || { t: 0, bt: 0, list: [], sha: '' }; return { ...C, list, gone: [...new Set([...(C.gone || []), ...(gone || [])])], t: Math.max(Date.now(), C.t + 1) }; }); if (conf) { say('wait'); clearTimeout(timer); timer = setTimeout(flush, 1500); } }
async function refresh(ms) { // 讀線上清單和班級；讀取途中又新增班級，就保留平板的
  if (!conf) return; try { await loadTree(ms); const f = tree['classes.json'], C = await classes(); if (f && f.sha !== C.sha && C.t === C.bt) { const R = await json(f.sha); await kv.upd('classes', v => !v || (v.t === v.bt && R.t >= v.t) ? { ...R, bt: R.t, sha: f.sha } : v); } await libPull(ms); if ((await todo()) || C.t !== C.bt) flush(); else say('ok'); return true; }
  catch (e) { const [k, m] = explain(e instanceof ApiError ? e : new ApiError(-1)); say(k, m); return false; }
}
async function files() { // 線上的加上還沒上傳的
  const up = (await kv.get('up')) || [], here = new Set(await pdf.keys()), M = new Map(); Object.entries(tree || {}).forEach(([p, f]) => { if (/^pdf\//.test(p)) M.set(p, { path: p, sha: f.sha, size: f.size, here: here.has(f.sha) }); });
  up.forEach(u => M.set(u.path, { ...u, here: true, up: true, raw: u.path })); sim(M, (await kv.get('ops')) || []); return [...M.values()].sort((a, b) => a.path.localeCompare(b.path, 'zh-Hant', { numeric: true }));
}
const clean = s => s.normalize('NFC').replace(/[\\/:*?"<>|#%\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80);
const free = async (mk, name, sha, self) => { const F = await files(), raw = new Set([...Object.keys(tree || {}), ...((await kv.get('up')) || []).map(u => u.path)]); for (let n = 1; ; n++) { const p = mk(name + (n > 1 ? ` (${n})` : '')), f = F.find(x => x.path === p); if (p === self || (f && f.sha === sha) || (!f && !raw.has(p))) return p; } }; // 同名的加上 (2)
async function add(file, mk) {
  if (file.size > 40e6) throw new Error('檔案超過 40 MB，請先壓縮或拆成幾份。'); const head = new TextDecoder('latin1').decode(await file.slice(0, 1024).arrayBuffer()); if (!head.includes('%PDF-')) throw new Error('這不是 PDF 檔。');
  const b = new Blob([await file.arrayBuffer()], { type: 'application/pdf' }), sha = await sha1(b), path = await free(mk, clean(file.name.replace(/\.pdf$/i, '')) || '未命名', sha), old = (await files()).find(f => f.path === path); if (old) return old;
  await pdf.set(sha, b); await kv.upd('up', v => [...(v || []), { path, sha, size: b.size }]); if (conf) flush(); return { path, sha, size: b.size, here: true, up: true };
}
async function remove(f) { await kv.upd('up', v => (v || []).filter(u => u.path !== f.raw)); await moves([{ from: f.path, to: null, sha: f.sha }]); if (!(await files()).some(x => x.sha === f.sha)) await pdf.del(f.sha); } // 筆跡留著，重新加入同一份就會回來
async function load(f) { let b = await pdf.get(f.sha); if (b) return b; if (!conf) throw new Error('這份 PDF 還沒下載到平板。'); try { b = await blob(f.sha); } catch (e) { throw new Error(e.status === 0 ? '沒有網路，這份 PDF 還沒下載到平板。' : 'PDF 下載失敗，請再試一次。'); } b = new Blob([b], { type: 'application/pdf' }); await pdf.set(f.sha, b).catch(() => {}); return b; }
const ready = (async () => { conf = (await kv.get('conf')) || null; tree = conf ? (await kv.get('tree')) || null : null; dirty = new Set((await kv.get('dirty')) || []); state = { k: conf ? 'load' : 'off' }; navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); })();
addEventListener('online', () => { if (conf) refresh(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
window.PB = { ready, kv, ink, rec, setRec, has, connect, disconnect, refresh, files, add, load, classes, setClasses, mark, flush, pull, inkOf: () => { const o = {}; Object.keys(tree || {}).forEach(k => { const m = /^ink\/([^/]+)\/([^/]+)\.json$/.exec(k); if (m && m[2] !== 'prep') (o[m[1]] = o[m[1]] || []).push(m[2]); }); return o; }, free, clean, moves, remove, libAll, libGet, libSet, peek: sha => pdf.get(sha), get conf() { return conf && { repo: conf.repo }; }, get state() { return state; }, on: f => { subs.add(f); f(state); return () => subs.delete(f); }, onConflict: f => { wait = f; }, hasRemote: (d, c) => !!(tree && tree[inkPath(d, c)]) };
})();
