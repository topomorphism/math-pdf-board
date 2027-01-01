"""把題庫線上的 draw.js 改成 PDF 畫圖頁用的版本。用法：python3 build_draw.py 來源draw.js site/draw.js
畫圖功能本身不在這裡改；只改「座標跟著 PDF 頁縮放」「儲存位置」「換頁保留白板」這幾個銜接點。每一處都要剛好找到指定次數，否則停止。"""
import sys
s = open(sys.argv[1], encoding='utf8').read()
def r(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit(f'!! 找到 {c} 次（應為 {n}）：{a[:90]}')
    s = s.replace(a, b)
# 1 儲存位置和題庫分開；存好後通知外層
s = s.replace("'qb-ink'", "'pb-ink'").replace("'qb-ink-", "'pb-ink-").replace("'qb-draw-set'", "'pb-draw-set'")
r("inkIdb('put', v.id, v).then(() => {", "inkIdb('put', v.id, v).then(() => { dispatchEvent(new CustomEvent('inksaved', { detail: v.id }));")
# 2 縮放：PDF 頁上的筆跡以「頁寬 = 固定單位數」計，白板維持原本單位。ZF：PDF 頁目前是基準大小的幾倍
r("const VU = () => (H && H.vu) || 4800, narrow = () => VU() < 4800;",
  "const ZF = () => (H && H.zf ? H.zf(H.rem) : 1) || 1, VU0 = () => (H && H.vu) || 4800, ZV = () => (T && T.board ? 1 : ZF()), VU = () => VU0() / ZV(), narrow = () => VU0() < 4800;")
r("Number((VU() / 100).toFixed(3))", "Number((VU() * 0.01).toFixed(3))")
r("(VU() / 100)", "(VU0() / 100)", 4)
r("M = VU() / 100 - 0.3", "M = VU0() / 100 - 0.3", 2)
r("(INK.ms ? msBox() : iBox(INK.sel)).map(v => v / 100)", "(INK.ms ? msBox() : iBox(INK.sel)).map(v => v / 100 * ZV())", 3)
r("rot8H(INK.sel)[0][0] / 100 - b[2]", "rot8H(INK.sel)[0][0] / 100 * ZV() - b[2]")
r("const px2u = () => 100 / H.rem;", "const px2u = () => 100 / (H.rem * ZF());")
# 3 剪貼圖層跟著縮放；從 PDF 頁剪下的是圖片
r("const M = Y._m, seen = new Set(), rm = v => (v / 100).toFixed(4) + 'rem', rem = clipRem();\n  [a, b].forEach((list, li) => list.forEach((o, i) => {",
  "const M = Y._m, seen = new Set(), rem = clipRem();\n  [a, b].forEach((list, li) => list.forEach((o, i) => { const zz = li ? ZF() : ZV(), rm = v => (v * zz / 100).toFixed(4) + 'rem', r1 = v => (v / 100).toFixed(4) + 'rem';")
r("inn.style.width = rm(o.w); inn.style.height = rm(o.h); inn.style.transform = `scale(${f})`;", "inn.style.width = r1(o.w); inn.style.height = r1(o.h); inn.style.transform = `scale(${f * zz})`;")
r("const size = o.obs && o.obs.length ? Math.round(f * rem * 20) : 0", "const size = o.obs && o.obs.length ? Math.round(f * zz * rem * 20) : 0")
r("clipFill(inn, o, f); }", "clipFill(inn, o, f * zz); }")
r("if (slide) o.html = parts.map(e => clipDom(e, cr)).join('');", "if (slide) o.html = H.clip ? H.clip(cr, b => [(b.left - R.left) / u, (b.top - R.top) / u, (b.right - b.left) / u, (b.bottom - b.top) / u]) : parts.map(e => clipDom(e, cr)).join('');")
# 4 筆跡一律以 PDF 頁為準，頁外空白處的也是
r("function ahAt(x, y) { const key = spotAt(x, y),", "function ahAt(x, y) { const key = H.zf ? 'pg' : spotAt(x, y),")
r("s = rectOf(H.stage), L = INK.d.q || [];", "s = rectOf(H.zf ? blockOf('pg') : H.stage), L = INK.d.q || [];")
r("&& !H.pin) { const s = rectOf(H.stage), t =", "&& !H.pin) { const s = rectOf(H.zf ? blockOf('pg') : H.stage), t =")
r("function layout() {\n  if (!H || !T || !INK) return;", "function layout() {\n  if (!H || !T || !INK) return; if (H.zf) { H.tr = null; return; }")
# 5 換頁時白板留著（每頁各有自己的白板）
r("if (INK) { leave(); inkSave(); } T.board = false; T.bp = 1;", "if (INK) { leave(); inkSave(); } if (!H.zf) T.board = false; T.bp = 1;")
r("me.loaded = 1; if (INK !== me) return; reflow();", "me.loaded = 1; if (INK !== me) return; if (H.zf && T.board) { T.hk = null; hostStep(); } reflow();")
# 6 給外層用
r("  pinNeed, get loaded()", "  rezoom() { if (!H || !INK) return; iStale(); IGC = new WeakMap(); reflow(1); inkPaint(); ink0(); nibCur(); if (!T.board && (INK.sel || INK.ms)) tPanel(); },\n  flush() { if (INK) { inkSave(); } }, setBoard(on) { if (T && T.board !== on) tBoard(on); }, get half() { return tHalf(); }, get tool() { return T && T.tool; },\n  pinNeed, get loaded()")
r("由 draw2/build.js 組成 site/draw.js，請勿直接改 site/draw.js", "PDF 畫圖頁：由 build_draw.py 從題庫線上的 draw.js 修補而成，請勿直接改")
# 7 六支筆排成兩排（2027-01-01 使用者指定）：黑、紅、藍、綠、橙，加黃色螢光筆；點兩下開選項照舊
r("ISET.pens = PAL.c.D.slice(0, 3).map((c, j) => ({ ...penOf(), sw: (old[j] || ISET).sw, pm: 'pen', pnc: c, pd: 0 }));",
  "ISET.pens = [...PAL.c.D.slice(0, 5), -1].map((c, j) => ({ ...penOf(), sw: (old[j] || ISET).sw, hsw: (old[5] || ISET).hsw, pm: c < 0 ? 'hi' : 'pen', pnc: Math.max(0, c), hc: 0, pd: 0 }));")
r("TB.map(([k, n]) => k === 'pen' ? ISET.pens.map((q, j) =>", "TB.map(([k, n]) => k === 'pen' ? '<span class=\"pens\" role=\"group\" aria-label=\"筆的顏色\">' + ISET.pens.map((q, j) =>")
r("['黑筆', '紅筆', '藍筆'][PAL.c.D.slice(0, 3).indexOf(q.pnc)] || ICN[q.pnc] + '筆'", "['黑筆', '紅筆', '藍筆', '綠筆', '橙筆'][PAL.c.D.slice(0, 5).indexOf(q.pnc)] || ICN[q.pnc] + '筆'")
r("return b('tool', penIcon(q), /^(pen|hi|las)$/.test(T.tool) && ISET.pk === j, ` data-k=\"pen\" data-pn=\"${j}\" class=\"tic tpi\" title=\"${nm}\" aria-label=\"${nm}\"`); }).join('')",
  "const c = q.pm === 'hi' ? `rgb(${IHC[q.hc]})` : IC[q.pm === 'las' ? q.lc : q.pnc]; return b('tool', `<i class=\"pk6 ${q.pm}6\" style=\"--pc:${c}\"></i>`, /^(pen|hi|las)$/.test(T.tool) && ISET.pk === j, ` data-k=\"pen\" data-pn=\"${j}\" class=\"pn6\" title=\"${nm}，點兩下改顏色粗細\" aria-label=\"${nm}\"`); }).join('') + '</span>'")
r("if (on && T.tool === 'hand') { tTool('pen');", "if (on && T.tool === 'hand') { tTool(ISET.pm);")
r("p: () => toolTap('pen'), h: () => toolTap('hi'),", "p: () => { if (ISET.pm !== 'pen') penPick(0); toolTap('pen'); }, h: () => { const j = ISET.pens.findIndex(q => q.pm === 'hi'); if (ISET.pm !== 'hi' && j >= 0) penPick(j); toolTap('hi'); },")
# 8 畫完停住變整齊後，仍是一般筆跡（2027-01-01 使用者指定）：沒有頂點、橡皮擦擦得掉
r("/* ---------- 開啟、存檔、指標事件 ---------- */", """function tidP(o) { // 整齊的圖 → 筆跡。轉角重複一次、旁邊補點，畫的時候和擦過以後都保持尖角
  const l = (iGeo(o).l || []).find(q => !q.hd && q.p.length >= 4); if (!l) return null; const S = l.p, O = [], n = S.length / 2, r1 = v => Math.round(v * 10) / 10, add = (x, y) => O.push(r1(x), r1(y)), cn = !/^(circ|ell|cv)$/.test(o.k);
  for (let i = 0; i < n; i++) { const x = S[2 * i], y = S[2 * i + 1]; add(x, y); if (cn && i && i < n - 1) add(x, y); if (i === n - 1) break; const u = S[2 * i + 2] - x, v = S[2 * i + 3] - y, d = Math.hypot(u, v); if (cn && d > 12) add(x + u * 3 / d, y + v * 3 / d); const m = Math.floor(d / 40); for (let j = 1; j < m; j++) add(x + u * j / m, y + v * j / m); if (cn && d > 12) add(x + u * (d - 3) / d, y + v * (d - 3) / d); }
  const b = { k: 'p', c: o.c, w: 1, sw: o.sw, p: O }; if (o.d) b.d = o.d; if (cn) b.kz = 1; return b;
}

/* ---------- 開啟、存檔、指標事件 ---------- */""")
r("if (INK.cur && INK.cur.o) iDraw(g, INK.cur.o);", "if (INK.cur && INK.cur.o) iDraw(g, (INK.cur.raw && tidP(INK.cur.o)) || INK.cur.o);")
r("iPush(); iL().pop(); iBind(k.o); iL().push(k.o); iDone(); return; }", "iPush(); iL().pop(); iL().push(tidP(k.o) || k.raw); iDone(); return; }")
r("stroke(l.p, S, l, o.k === 'p' || hi || l.sm);", "stroke(l.p, S, l, (o.k === 'p' && !o.kz) || hi || l.sm);")
r("let S = [eraFlat(o.p)], hit = false;", "let S = [o.kz ? o.p : eraFlat(o.p)], hit = false;")
# 9 粗細（2027-01-01 使用者指定）：筆、螢光筆、橡皮擦的第 10 級＝原本的第 6 級，中間重分 10 級；原本 1～6 級的粗細都還在。圖形的線（SWN）不變
r("HWN = [30, 60, 90, 120, 150, 180, 210, 240, 270, 300], PSN", "HWN = [30, 45, 60, 75, 90, 105, 120, 135, 150, 180], PWN = [4, 6.5, 9, 11, 13, 15.5, 18, 21.5, 25, 32], PSN")
r("function penReset() { const old = ISET.pens || [];", "const nearW = (A, v) => A.reduce((m, q) => (Math.abs(q - v) < Math.abs(m - v) ? q : m), A[0]);\nfunction penReset() { if (!ISET.w5) { ISET.w5 = 1; ISET.sw = PWN[4]; ISET.hsw = ISET.ersw = HWN[4]; (ISET.pens || []).forEach(q => { q.sw = PWN[4]; q.hsw = HWN[4]; }); } if (!ISET.h3) { ISET.h3 = 1; ISET.hsw = HWN[2]; (ISET.pens || []).forEach(q => { q.hsw = HWN[2]; }); } const old = ISET.pens || []; ISET.ersw = nearW(HWN, ISET.ersw);") # w5：預設都是第 5 級，每台裝置只改一次，之後記住使用者調的
r("sw: (old[j] || ISET).sw, hsw: (old[5] || ISET).hsw,", "sw: nearW(PWN, (old[j] || ISET).sw), hsw: nearW(HWN, (old[5] || ISET).hsw),")
r("lv(h ? HWN : SWN, h ? ISET.hsw : ISET.sw)", "lv(h ? HWN : PWN, h ? ISET.hsw : ISET.sw)")
r("const RGA = { sw: SWN,", "const RGA = { sw: PWN,")
r("(k === 'sw' || k === 'hsw'), A = RGA[k], b =", "(k === 'sw' || k === 'hsw'), A = on && k === 'sw' && o.k !== 'p' ? SWN : RGA[k], b =")
r("hc: 0, hsw: 135,", "hc: 0, hsw: 150,")
r("ISET.ersw = HWN[5];", "ISET.ersw = HWN[9];")
r("lvOf(o.k === 'h' ? HWN : SWN, sw)", "lvOf(o.k === 'h' ? HWN : o.k === 'p' ? PWN : SWN, sw)")
r("lvOf(o.k === 'h' ? HWN : SWN, o.sw || ", "lvOf(o.k === 'h' ? HWN : o.k === 'p' ? PWN : SWN, o.sw || ")
r("lvTo(o.k === 'h' ? HWN : SWN, v)", "lvTo(o.k === 'h' ? HWN : o.k === 'p' ? PWN : SWN, v)")
r("const isetSave = () => store.set(", "const isetSave = () => { penKeep(); return store.set(") # 調完粗細馬上離開，也要記到那一支筆
r("store.set('pb-draw-set', ISET);", "store.set('pb-draw-set', ISET); };")
# 10 筆的調色盤和畫圖分開，第 6 色預設黃色（2027-01-02 使用者指定；畫圖維持藍紫色，兩色對調位置）
r("/* 畫圖選單的分類：依內容八類（0＝分隔） */", """{ const V = PAL.c.D[5], Y = IC.indexOf('#ffd60a'), sw = A => A.map(i => (i === V ? Y : i === Y ? V : i));
PAL.pnc = { ...PAL.c, k: 'npal', D: sw(PAL.c.D), M: sw(PAL.c.M) }; if (!ISET.npal) { ISET.npal = sw(ISET.pal); ISET.npalM = sw(ISET.palM || PAL.c.M); isetSave(); } }
/* 畫圖選單的分類：依內容八類（0＝分隔） */""")
# 11 上下連頁（2027-01-02 使用者指定）：在別頁下筆時當場換頁，畫布不重建；其他頁的筆跡畫成圖片
r("c = $('ink'); if (d && typeof d === 'object'", "c = $('ink'), sg = { signal: (c._ab && c._ab.abort(), c._ab = new AbortController()).signal }; if (d && typeof d === 'object'")
r("""    if (k.o) { if (k.o.at) delete k.o.at; iAdd(k.o); }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); return I;""", """    if (k.o) { if (k.o.at) delete k.o.at; iAdd(k.o); }
  };
  c.addEventListener('pointerup', up, sg); c.addEventListener('pointercancel', up, sg); return I;""")
r("""else if (tool === 'draw') { k.s = iSnap(...q); I.sn = !!I.snap && !(T.board && ISET.bg && k.s[0] % 160 === 0 && k.s[1] % 160 === 0); } // sn：從現有的點開始拖，那個點就是圓心
  });""", """else if (tool === 'draw') { k.s = iSnap(...q); I.sn = !!I.snap && !(T.board && ISET.bg && k.s[0] % 160 === 0 && k.s[1] % 160 === 0); } // sn：從現有的點開始拖，那個點就是圓心
  }, sg);""")
r("""    k.l = q; live();
  });
  const up = e => {""", """    k.l = q; live();
  }, sg);
  const up = e => {""")
r("  load(id) { // 換題：存舊的、開新的", """  off() { if (!INK) return null; leave(); reflow(1); inkSave(); return INK.d.q && INK.d.q.length ? JSON.parse(JSON.stringify({ q: INK.d.q }, (k, v) => (k === 'at' ? undefined : v))) : null; }, // 離開這一頁，交出筆跡
  hold(x, y) { // 這時候不能換頁：正在寫、步驟做到一半、按在選取的圖上
    if (!INK || !T) return true; if (INK.cur || INK.pend || INK.step || INK.gp || T.board || T.tool === 'hand') return true; if (x === undefined) return !!(INK.sel || INK.ms || T.pan || clipMode); if (!INK.sel && !INK.ms) return false;
    const r = H.cv.getBoundingClientRect(), k = VU() / r.width, a = (x - r.left) * k, b = (y - r.top) * k, B = INK.ms ? msBox() : iBox(INK.sel); return a > B[0] - 160 && a < B[2] + 160 && b > B[1] - 160 && b < B[3] + 160;
  },
  snap(d, w, pu, asp) { // 沒在寫的頁：筆跡畫成一張圖。w 頁寬 px，pu 頁寬幾個單位，asp 高／寬；位置回傳成頁面的比例
    if (!INK || !T || !d || !d.q || !d.q.length) return null; const K = INK, tb = T.board, L = iOld(JSON.parse(JSON.stringify(d.q))), V = pu * asp; let B = null, k;
    L.forEach(o => { if (o.ah && o.ah.length === 7) shift(o, Math.round(o.ah[1] * pu) - o.ah[3], Math.round(o.ah[2] * V) - o.ah[4]); });
    INK = { ...K, d: { q: L }, cur: null, sel: null, ms: null, prt: null, pend: null, step: null }; T.board = false;
    try {
      L.forEach(o => { if (o.hid) return; const e = o.k === 'p' || o.k === 'h' ? (o.sw || 200) / 2 + 8 : 260, b = o.k === 'line' || o.k === 'ray' ? [0, 0, pu, V] : iBox(o), q = [b[0] - e, b[1] - e, b[2] + e, b[3] + e]; B = B ? [Math.min(B[0], q[0]), Math.min(B[1], q[1]), Math.max(B[2], q[2]), Math.max(B[3], q[3])] : q; });
      if (!B) return null; B = [Math.max(B[0], -pu), Math.max(B[1], -V), Math.min(B[2], 2 * pu), Math.min(B[3], 2 * V)]; const W = B[2] - B[0], Q = B[3] - B[1]; if (!(W > 1 && Q > 1)) return null;
      k = Math.min(w / pu * Math.min(2, window.devicePixelRatio || 1), Math.sqrt(1.1e7 / (W * Q))); const c = document.createElement('canvas'); const X = Math.floor(B[0] * k), Y = Math.floor(B[1] * k); c.width = Math.ceil(W * k) + 1; c.height = Math.ceil(Q * k) + 1; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -X, -Y); g.lineCap = g.lineJoin = 'round'; iAll(g);
      const box = (e, l, t, a, b) => { e.style.cssText += `;position:absolute;left:${l / pu * 100}%;top:${t / V * 100}%;width:${a / pu * 100}%;height:${b / V * 100}%`; return e; }, zz = w / (pu * H.rem / 100), E = L.filter(o => o.k === 'cp' && !o.hid && !clipRas(o)).map(o => { const e = document.createElement('div'), n = document.createElement('div'), f = (o.p[2] - o.p[0]) / o.w; e.className = clipKl(o); n.className = 'clip-in'; n.style.cssText = `width:${o.w / 100}rem;height:${o.h / 100}rem;transform:scale(${f * zz});clip-path:${clipCss(o) || 'none'}`; e.append(n); clipFill(n, o, f * zz); return box(e, o.p[0], o.p[1], o.p[2] - o.p[0], o.p[3] - o.p[1]); });
      return [...E, box(c, X / k, Y / k, c.width / k, c.height / k)];
    } finally { INK = K; T.board = tb; }
  },
  load(id, keep) { // 換題：存舊的、開新的""")
r("H.on = T.tool !== 'hand'; const c = document.createElement('canvas'); c.id = 'ink';", "H.on = T.tool !== 'hand'; if (!(keep && H.cv._tp)) { const c = document.createElement('canvas'); c._tp = 1; c.id = 'ink';")
r("H.cv.replaceWith(c); H.cv = c; touchPan(c); INK = inkOpen(id, {});", "H.cv.replaceWith(c); H.cv = c; touchPan(c); } INK = inkOpen(id, {});")
open(sys.argv[2], 'w', encoding='utf8').write(s); print('ok', len(s))
