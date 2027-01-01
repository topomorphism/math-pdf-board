exec(open('/home/claude/pdfb/test/tp.py',encoding='utf8').read())
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); p.click('text=加入範例 PDF'); p.wait_for_selector('.file'); p.screenshot(path='test/out/p0.png'); opn(p,'範例'); p.wait_for_timeout(600); tool(p,'pen'); pen(p,[(300,300),(600,340)]); p.screenshot(path='test/out/p1.png'); ck('頁數',p.evaluate('PBT.P.size.length')==3); p.click('.pj .st'); p.wait_for_timeout(300); ck('提示','試用版' in p.inner_text('.toast')); p.click('text=離開'); p.wait_for_timeout(500); add(p,['test/zh.pdf','test/a4.pdf']); opn(p,'a4'); p.wait_for_timeout(600); p.screenshot(path='test/out/p3.png'); ck('a4',True); p.click('text=離開'); p.wait_for_timeout(300); opn(p,'範例'); ck('筆跡還在',p.evaluate('DRAW._.INK.d.q.length')==1); b.close()
print(ERR[:5],sum(R),'/',len(R))
