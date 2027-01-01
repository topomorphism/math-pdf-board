"""由 site/ 產生試用版 preview/：不用金鑰、不連 GitHub，只存在這台裝置。正式版不受影響。"""
import shutil,re,os
shutil.rmtree('preview',ignore_errors=True); shutil.copytree('site','preview')
for f in ['preview/.nojekyll','preview/sw.js','preview/manifest.webmanifest']: os.remove(f)
for d,_,F in os.walk('preview'):
    for f in F:
        if f.startswith('LICENSE'): os.rename(f'{d}/{f}',f'{d}/{f}.txt')
p='preview/index.html'; s=open(p,encoding='utf8').read()
s=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n','',s).replace('<link rel="manifest" href="manifest.webmanifest">','')
s=s.replace('<title>PDF 畫圖頁</title>','<title>PDF 畫圖頁（試用）</title>\n<meta name="claude:search" content="PDF 畫圖頁的試用版：打開 PDF，在上面手寫和畫數學圖形，可以翻頁、放大、用半邊白板、插入空白頁，並替每個班級各存一份筆跡。白底藍色的上課工具畫面。又稱 PDF 手寫、PDF 註記、PDF annotator。">')
s=s.replace('<script src="store.js">','<script src="preview.js"></script>\n<script src="store.js">')
open(p,'w',encoding='utf8').write(s)
p='preview/app.js'; s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r("if (!PB.conf) { if (!document","if (false) { if (!document"); r("  if (!PB.conf) return;\n",""); r("opening || P || !PB.conf","opening || P")
r("const setup = () => !PB.conf ? form() : dlg(","const setup = () => toast('試用版不能連到 GitHub，內容只存在這台裝置') || dlg0(")
r("const form = page =>","const dlg0 = () => {}; const form = page =>")
r("if (!PB.conf || PB.state.k === 'bad') return setup();","return setup();")
r("h('main', null, ","h('main', null, h('div', { cls: 'note' }, h('span', null, '這是試用版。PDF 和筆跡只存在這台裝置，不會上傳，也不會帶到正式版。'), btn('加入範例 PDF', async () => { await PB.add(await window.samplePdf(), mkPath('115-1', '範例')); await PB.kv.set('view', { term: '115-1', v: 'd:範例' }); home(); })),\n      ")
r("if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});\n","")
open(p,'w',encoding='utf8').write(s)
open('preview/preview.js','w',encoding='utf8').write(r'''/* 試用版：現場做一份範例 PDF（每頁是一張圖） */
window.samplePdf = async () => {
  await document.fonts.ready; const L = [
    ['範例講義　二次函數', ['1. 設 f(x) = x² − 4x + 1，求 f(x) 的最小值。', '2. 在坐標平面上畫出 y = f(x) 的圖形。', '3. 若 0 ≤ x ≤ 5，求 f(x) 的最大值。']],
    ['範例講義　平面向量', ['1. 已知 |a| = 3，|b| = 4，夾角 60°，求 a·b。', '2. 求 a 在 b 上的正射影長。', '3. 畫圖說明 a + b 與 a − b。']],
    ['範例講義　空間圖形', ['1. 正立方體的邊長為 2，求體對角線長。', '2. 求過三個頂點的截面面積。']]];
  const enc = new TextEncoder(), P = []; let n = 0; const off = [], put = b => { P.push(b); n += b.length; }, t = s => put(enc.encode(s)), obj = (i, s) => { off[i] = n; t(`${i} 0 obj\n${s}`); };
  t('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, `<</Type/Pages/Count ${L.length}/Kids[${L.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
  for (let i = 0; i < L.length; i++) {
    const c = document.createElement('canvas'); c.width = 1654; c.height = 2339; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1654, 2339); g.fillStyle = '#16181d'; g.font = '700 60px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; g.fillText(L[i][0], 130, 210); g.fillRect(130, 245, 1394, 4); g.font = '40px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; L[i][1].forEach((s, j) => g.fillText(s, 130, 360 + j * 620));
    const im = new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9))).arrayBuffer()), k = 3 + i * 3, d = 'q 595 0 0 842 0 0 cm /I Do Q';
    obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${k + 1} 0 R/Resources<</XObject<</I ${k + 2} 0 R>>>>>>\nendobj\n`); obj(k + 1, `<</Length ${d.length}>>\nstream\n${d}\nendstream\nendobj\n`); obj(k + 2, `<</Type/XObject/Subtype/Image/Width 1654/Height 2339/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${im.length}>>\nstream\n`); put(im); t('\nendstream\nendobj\n');
  }
  const x = n; t(`xref\n0 ${off.length}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new File(P, '範例講義.pdf', { type: 'application/pdf' });
};
''')
# PDF 元件的字型、對照表合成一個檔，由主畫面提供給 pdf.js
import base64,json,glob
keep=('UniCNS-UCS2','UniCNS-UTF16','Adobe-CNS1','ETen-B5','ETenms-B5','B5pc','HKscs','UniGB-UCS2','UniGB-UTF16','UniJIS-UCS2-H','UniJIS-UTF16')
V='preview/vendor/pdfjs/'; A={}; lic=''
for f in sorted(glob.glob(V+'*/*')):
    n=os.path.basename(f); k=f[len(V):]
    if 'LICENSE' in n: lic+=f'===== {k} =====\n'+open(f,encoding='utf8',errors='replace').read()+'\n'; continue
    if 'quickjs' in n or ('/cmaps/' in f and not n.startswith(keep)): continue
    A[k]=base64.b64encode(open(f,'rb').read()).decode()
open('preview/pdf-assets.json','w').write(json.dumps(A,indent=0))
open('preview/LICENSE-pdfjs.txt','w',encoding='utf8').write(open(V+'LICENSE.txt',encoding='utf8').read()+'\n'+lic)
shutil.copy(V+'pdf.min.mjs','preview/pdf.min.js'); shutil.copy(V+'pdf.worker.min.mjs','preview/pdf.worker.min.js'); shutil.copy('preview/icons/icon.svg','preview/icon.svg'); shutil.rmtree('preview/vendor'); shutil.rmtree('preview/icons')
p='preview/app.js'; s=open(p,encoding='utf8').read()
r("import('./vendor/pdfjs/pdf.min.mjs')","import('./pdf.min.js')"); r("vendor/pdfjs/pdf.worker.min.mjs","pdf.worker.min.js"); r("isEvalSupported: false }","isEvalSupported: false, useWorkerFetch: false }")
open(p,'w',encoding='utf8').write(s)
p='preview/index.html'; s=open(p,encoding='utf8').read().replace('icons/icon.svg','icon.svg'); open(p,'w',encoding='utf8').write(s)
open('preview/preview.js','a',encoding='utf8').write(r'''/* pdf.js 要的字型和對照表都從 pdf-assets.json 拿 */
{ const f0 = window.fetch.bind(window); let A = null; window.fetch = async (u, o) => { const m = /vendor\/pdfjs\/(.+)$/.exec(String(u && u.url || u)); if (!m) return f0(u, o); A = A || f0('pdf-assets.json').then(r => r.json()); const b = (await A)[m[1]]; return b ? new Response(Uint8Array.from(atob(b), c => c.charCodeAt(0))) : new Response('', { status: 404 }); }; }
''')
