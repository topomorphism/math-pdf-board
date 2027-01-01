exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
S='''(()=>{const P=PBT.P,D=DRAW._;return {flow:P.flow,i:P.i,a:P.a,n:P.slots.length,drawn:P.slots.filter(e=>e._w).length,ov:P.slots.map((e,i)=>e._ov?i:-1).filter(i=>i>=0),q:(D.INK.d.q||[]).length,id:D.INK.id.split('|').pop(),ink:Object.keys(P.ink).filter(k=>P.ink[k].q&&P.ink[k].q.length),top:P.scroll.scrollTop,cnt:P.b.count.textContent}})()'''
s=lambda p:p.evaluate(S)
R1=lambda p,i:p.evaluate('i=>{const r=PBT.P.slots[i].getBoundingClientRect();return [r.left,r.top,r.width,r.height]}',i)
with sync_playwright() as pw:
    b,c=boot(pw,has_touch=True); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/n_foot.pdf']); opn(p,'n_foot'); p.wait_for_timeout(600)
    print('上條',p.locator('.pj-top').bounding_box()['height'],'下條',p.locator('.pj-bar').bounding_box()['height'])
    B=p.locator('.pens button'); ck('預設翻頁',not s(p)['flow'] and p.locator('.pj-sg [aria-pressed=true]').inner_text()=='翻頁'); B.nth(1).click(); p.wait_for_timeout(500); pen(p,[(300,300),(600,300)]); p.wait_for_timeout(300)
    p.click('.pj-sg button:has-text("連頁")'); p.wait_for_timeout(1500); v=s(p); ck('切到連頁，還在第一頁，筆跡在',v['flow'] and v['i']==0 and v['q']==1 and v['n']>=3,v); p.screenshot(path='test/out/f1.png')
    r=R1(p,0); p.evaluate('y=>PBT.P.scroll.scrollTop=y',r[3]-350); p.wait_for_timeout(900); v=s(p); print(v); p.screenshot(path='test/out/f2.png')
    r0=R1(p,0); r1=R1(p,1); print(r0,r1); y=r1[1]+120
    pen(p,[(400,y),(700,y)]); p.wait_for_timeout(500); v=s(p); ck('在第 2 頁下筆，就寫在第 2 頁',v['id']=='2' and v['q']==1 and 0 in v['ov'],v); p.screenshot(path='test/out/f3.png')
    y0=r0[1]+r0[3]-60; pen(p,[(400,y0),(700,y0)]); p.wait_for_timeout(500); v=s(p); ck('再寫回第 1 頁，兩筆都在',v['id']=='1' and v['q']==2 and 1 in v['ov'],v); p.screenshot(path='test/out/f4.png')
    a=p.evaluate('DRAW._.INK.d.q.map(o=>[o.ah[1],o.ah[2]])'); p.click('.tvf [data-t=undo]'); p.wait_for_timeout(200); ck('復原剛寫的',s(p)['q']==1)
    p.click('[aria-label="滿寬"],[aria-label="頁面和畫面一樣寬"]'); p.click('[aria-label="縮小"]'); p.click('[aria-label="縮小"]'); p.wait_for_timeout(1200); v=s(p); p.screenshot(path='test/out/f5.png'); ck('縮小後看得到兩頁',v['drawn']>=2,v)
    p.mouse.move(600,400)
    for _ in range(40): p.mouse.wheel(0,700); p.wait_for_timeout(50)
    p.wait_for_timeout(1200); v=s(p); ck('捲到最後',v['i']==v['n']-1 and v['id']==str(v['n']),v); ck('遠的頁收掉',v['drawn']<=4,v['drawn']); p.screenshot(path='test/out/f6.png')
    p.click('.pj-ar[aria-label="上一頁"]'); p.wait_for_timeout(700); ck('上一頁',s(p)['i']==v['n']-2,s(p))
    p.evaluate('PBT.go(0)'); p.wait_for_timeout(600); p.click('button:has-text("＋空白頁")'); p.wait_for_timeout(1000); v=s(p); ck('插入空白頁',v['i']==1 and v['id']=='1-1',v); pen(p,[(500,300),(650,300)]); p.wait_for_timeout(400); p.screenshot(path='test/out/f7.png')
    p.click('.pj-top button:has-text("離開")'); p.wait_for_timeout(900); opn(p,'n_foot'); p.wait_for_timeout(1500); v=s(p); ck('重開記得連頁和位置，筆跡都在',v['flow'] and v['id']=='1-1' and v['q']==1 and {'1','1-1','2'}<=set(v['ink']),v)
    p.click('.pj-sg button:has-text("翻頁")'); p.wait_for_timeout(900); v=s(p); ck('切回翻頁，筆跡在',not v['flow'] and v['q']==1 and v['id']=='1-1',v); p.evaluate('PBT.go(0)'); p.wait_for_timeout(500); ck('第 1 頁的筆跡在',s(p)['q']==1,s(p)); p.evaluate('PBT.go(2)'); p.wait_for_timeout(500); ck('第 2 頁的筆跡在',s(p)['q']==1,s(p)); p.screenshot(path='test/out/f8.png')
    # 手指左右滑
    p.click('.tvf [data-k=hand]'); i0=s(p)['i']; cd=c.new_cdp_session(p)
    def sw(x0,x1):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':400}]})
        for j in range(1,7): cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*j/6,'y':402}]})
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(500)
    sw(800,500); i1=s(p)['i']; sw(500,800); ck('左滑下一頁、右滑上一頁',i1==i0+1 and s(p)['i']==i0,(i0,i1,s(p)['i']))
    # 連頁時用手指在別頁寫
    p.click('.pj-sg button:has-text("連頁")'); p.wait_for_timeout(900); p.evaluate('PBT.go(0)'); B.nth(2).click(); p.wait_for_timeout(500); r=R1(p,0); p.evaluate('y=>PBT.P.scroll.scrollTop=y',r[3]-300); p.wait_for_timeout(700); t=R1(p,1)[1]+100
    n=p.evaluate('(DRAW._.INK.id)'); cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':400,'y':t}]}); [cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':400+j*30,'y':t}]}) for j in range(1,8)]; cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(500); v=s(p); ck('手指跨頁下筆不斷',v['id']=='1-1' and v['q']==2 and p.evaluate('DRAW._.INK.d.q.at(-1).p.length')>=12,(n,v,p.evaluate('DRAW._.INK.d.q.at(-1).p.length')))
    # 換班級、剪貼、半邊白板、兩指
    p.evaluate('PBT.go(0)'); p.wait_for_timeout(500); k0=s(p); r=R1(p,0); p.evaluate('y=>PBT.P.scroll.scrollTop=y',300); p.wait_for_timeout(500); top=s(p)['top']
    p.click('.tvf [data-clip]'); p.wait_for_timeout(300); p.mouse.move(280,120); p.mouse.down(); p.mouse.move(700,420,steps=6); p.mouse.up(); p.wait_for_timeout(700); ck('連頁時剪貼',p.evaluate("DRAW._.INK.d.q.some(o=>o.k==='cp'&&/<img/.test(o.html||''))")); p.screenshot(path='test/out/f9.png')
    p.evaluate('PBT.go(2)'); p.wait_for_timeout(900); p.evaluate('PBT.go(1)'); p.wait_for_timeout(500); p.evaluate('PBT.P.scroll.scrollTop-=500'); p.wait_for_timeout(700); p.wait_for_timeout(700); ck('剪貼的圖在別頁也看得到',p.locator('.fl .ov .clip-it img').count()>=1,s(p)); p.screenshot(path='test/out/f10.png')
    p.evaluate('PBT.go(0)'); p.wait_for_timeout(500); p.click('.tvf [data-t=board]'); p.wait_for_timeout(600); p.screenshot(path='test/out/f11.png'); p.click('.tvf [data-t=board]'); p.wait_for_timeout(400)
    b4=p.evaluate('PBT.P.w'); cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':500,'y':400,'id':1},{'x':700,'y':400,'id':2}]}); [cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':500-j*10,'y':400,'id':1},{'x':700+j*10,'y':400,'id':2}]}) for j in range(1,11)]; cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(700); ck('兩指放大',p.evaluate('PBT.P.w')>b4*1.3,(b4,p.evaluate('PBT.P.w'))); ck('放大後筆跡還在',p.evaluate('PBT.P.ink["2"].q.length')==1)
    p.click('.pj-top button:has-text("離開")'); p.wait_for_timeout(900)
    # 兩班各自的筆跡；換班留在原位；轉直拿位置不跑
    p.click('.sh:has-text("班級") .lk'); p.fill('dialog input','301'); p.click('dialog button:has-text("儲存")'); p.wait_for_timeout(700); opn(p,'n_foot'); p.wait_for_timeout(1000); p.click('[aria-label="頁面和畫面一樣寬"]'); p.evaluate('PBT.go(0)'); p.wait_for_timeout(300); p.evaluate('PBT.P.scroll.scrollTop=250'); p.wait_for_timeout(500); n0=s(p); p.click('.pj-cls button:has-text("301")'); p.wait_for_timeout(1800); v=s(p); ck('換班留在同一個位置',abs(v['top']-n0['top'])<3 and v['q']==n0['q'],(n0['top'],v['top'],v['q']))
    B.nth(3).click(); p.wait_for_timeout(500); pen(p,[(300,500),(500,500)]); p.wait_for_timeout(400); p.click('.pj-ar[aria-label="下一頁"]'); p.wait_for_timeout(700); p.click('.pj-ar[aria-label="上一頁"]'); p.wait_for_timeout(900); ck('按箭頭來回，筆跡不少',s(p)['q']==n0['q']+1,s(p)); p.click('.pj-cls button:has-text("備課")'); p.wait_for_timeout(1500); ck('備課沒有 301 的筆跡',s(p)['q']==n0['q'],s(p)['q'])
    p.evaluate('PBT.go(4)'); p.wait_for_timeout(700); p.set_viewport_size({'width':820,'height':1100}); p.wait_for_timeout(1000); r=R1(p,4); ck('轉成直拿，還在同一頁',s(p)['i']==4 and abs(r[1])<120,(s(p)['i'],r)); p.screenshot(path='test/out/f12.png')
    b.close()
print(ERR[:3],sum(R),'/',len(R))
