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
open(sys.argv[2], 'w', encoding='utf8').write(s); print('ok', len(s))
