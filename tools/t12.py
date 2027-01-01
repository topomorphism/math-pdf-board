exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
cur=lambda p:p.evaluate('(()=>{const I=DRAW._.ISET;return [DRAW._.T.tool,I.pk,I.pnc]})()') if p.evaluate('!!DRAW._.ISET') else None
last=lambda p:p.evaluate('(()=>{const o=DRAW._.INK.d.q.at(-1);return [o.k,o.c,o.sw]})()')
with sync_playwright() as pw:
    b,c=boot(pw,has_touch=True); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/zh.pdf']); opn(p,'zh'); B=p.locator('.pens button'); ck('六支筆',B.count()==6 and [x.get_attribute('aria-label') for x in B.all()]==['黑筆','紅筆','藍筆','綠筆','橙筆','螢光筆'],[x.get_attribute('aria-label') for x in B.all()])
    bx=p.locator('.pens').bounding_box(); ot=p.locator('.tvf button[data-t=undo]').bounding_box(); print('筆區',bx,'其他鈕',ot,'下方列',p.locator('.pj-bar').bounding_box()['height'])
    D=p.evaluate('DRAW._.PAL?DRAW._.PAL.c.D:null'); print(D); cols=[]
    for i in range(6): B.nth(i).click(); p.wait_for_timeout(500); pen(p,[(300,200+i*50),(700,200+i*50)]); l=last(p); cols.append(tuple(l[:2])); ck('第 %d 支'%(i+1),l[0]==('h' if i==5 else 'p') and len(set(cols))==i+1,l)
    p.screenshot(path='test/out/pens.png'); ck('點一下不開選項',p.locator('.tvo:visible').count()==0,p.locator('.tvo:visible').count())
    B.nth(3).dblclick(); p.wait_for_timeout(400); ck('點兩下開選項',p.locator('.tvo:visible').count()>=1); p.locator('.pj').screenshot(path='test/out/pens2.png'); B.nth(3).click(); p.wait_for_timeout(600)
    B.nth(5).click(); p.wait_for_timeout(600); B.nth(5).dblclick(); p.wait_for_timeout(400); ck('螢光筆點兩下開選項',p.locator('.tvo:visible').count()>=1); p.screenshot(path='test/out/pens3.png'); B.nth(5).click(); p.wait_for_timeout(600)
    p.click('.tvf [data-k=hand]'); p.click('.tvf [data-t=board]'); p.wait_for_timeout(500); ck('開白板不會把螢光筆變成筆',B.nth(5).get_attribute('aria-label')=='螢光筆' and B.nth(5).get_attribute('aria-pressed')=='true'); p.click('.tvf [data-t=board]'); p.wait_for_timeout(300)
    B.nth(1).tap(); p.wait_for_timeout(500); pen(p,[(300,520),(700,520)]); ck('觸控點選',tuple(last(p)[:2])==cols[1],last(p)); p.set_viewport_size({'width':800,'height':1200}); p.wait_for_timeout(500); p.screenshot(path='test/out/pens4.png'); b.close()
print(ERR[:3],sum(R),'/',len(R))
