exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
with sync_playwright() as pw:
    b,c=boot(pw,has_touch=True); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/zh.pdf','test/a4.pdf']); opn(p,'zh'); p.wait_for_timeout(300); ck('提示已收起',p.locator('.toast').count()==0); p.screenshot(path='test/out/zh.png')
    tool(p,'pen'); pen(p,[(400,300),(600,330)]); r0=rel(p); s=c.new_cdp_session(p); w0=pgbox(p)[2]
    T=lambda t,pts:s.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    n0=p.evaluate('DRAW._.INK.d.q.length'); g=pgbox(p); T('touchStart',[(500,400)]); T('touchStart',[(500,400),(700,400)])
    for k in range(1,16): T('touchMove',[(500-k*8,400),(700+k*8,400)]); p.wait_for_timeout(16)
    f=lambda g:((600-g[0])/g[2],(400-g[1])/g[3]); T('touchEnd',[]); p.wait_for_timeout(600); g2=pgbox(p); ck('兩指放大',g2[2]>w0*1.3,(w0,g2[2])); ck('兩指中間的位置不跑掉',near(f(g),f(g2),.02),(f(g),f(g2))); ck('縮放後筆跡不變、沒多畫',near(rel(p),r0) and p.evaluate('DRAW._.INK.d.q.length')==n0,p.evaluate('DRAW._.INK.d.q.length'))
    y0=p.evaluate('document.querySelector(".pj-scroll").scrollTop'); T('touchStart',[(500,500)]); T('touchStart',[(500,500),(600,500)])
    for k in range(1,16): T('touchMove',[(500,500-k*10),(600,500-k*10)]); p.wait_for_timeout(16)
    T('touchEnd',[]); p.wait_for_timeout(400); ck('兩指捲動',p.evaluate('document.querySelector(".pj-scroll").scrollTop')>y0+60 and abs(pgbox(p)[2]-g2[2])<2); ck('捲動後不變',near(rel(p),r0))
    # 觸控單指寫字
    T('touchStart',[(500,300)]); [ (T('touchMove',[(500+k*10,300)]),p.wait_for_timeout(16)) for k in range(12)]; T('touchEnd',[]); p.wait_for_timeout(500); ck('單指寫字',p.evaluate('DRAW._.INK.d.q.length')==n0+1)
    # 剪貼
    p.click('text=滿寬'); p.wait_for_timeout(500); p.evaluate('document.querySelector(".pj-scroll").scrollTop=0'); p.wait_for_timeout(300); p.locator('.tvf button').nth(13).click(); p.wait_for_timeout(300); print(p.locator('.tvf button').nth(13).get_attribute('title')); p.screenshot(path='test/out/clip0.png')
    p.mouse.move(60,90); p.mouse.down(); p.mouse.move(700,330,steps=8); p.mouse.up(); p.wait_for_timeout(700); p.screenshot(path='test/out/clip1.png'); print(p.evaluate('DRAW._.INK.d.q.map(o=>[o.k,(o.html||"").length])')); print(p.locator('.tvb button:visible').all_inner_texts()[:12])
    p.click('text=整頁'); p.wait_for_timeout(500); p.screenshot(path='test/out/clip2.png')
    # 工具：用滑鼠在畫圖選單點、停靠選單時筆跡仍貼齊
    p.click('.tvf button:has-text("畫圖")'); p.wait_for_timeout(600); ck('選單停靠後不變',near(rel(p),r0),rel(p)); p.click('text=線段 >> nth=0'); pen(p,[(420,300),(560,360)]); p.wait_for_timeout(400); p.screenshot(path='test/out/seg.png')
    b.close()
print('ERR',ERR[:8]); print(sum(R),'/',len(R))
