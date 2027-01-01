exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
Q=lambda p:p.evaluate("(DRAW._.INK.d.q||[]).map(o=>({k:o.k,c:o.c,p:o.p,sk:o.sk||'',uid:o.uid||'',fd:o.fd||0,obs:(o.obs||[]).length,sw:o.sw}))")
st=lambda p,n=0:[o for o in Q(p) if o['k']=='st'][n]
def R(p,n=0): # 貼紙在畫面上的位置（px）：框與橫條高
    return p.evaluate("""n=>{const o=DRAW._.INK.d.q.filter(o=>o.k==='st')[n],r=document.querySelector('#ink').getBoundingClientRect(),k=r.width/DRAW._.VU();const S=Math.min(Math.max(84,Math.min(260,34/k)),(o.p[2]-o.p[0])/3.6)*k;return {x:r.left+o.p[0]*k,y:r.top+o.p[1]*k,x1:r.left+o.p[2]*k,y1:r.top+o.p[3]*k,S}}""",n)
RS=R
def dr(p,a,b_):
    p.mouse.move(*a); p.mouse.down(); p.mouse.move((a[0]+b_[0])/2,(a[1]+b_[1])/2,steps=5); p.mouse.move(*b_,steps=5); p.mouse.up(); p.wait_for_timeout(250)
OKS=[]
def ok(n,v,x=''): OKS.append(bool(v)); print('OK ' if v else '!! ',n,x if not v else '')
with sync_playwright() as pw:
    b,c=boot(pw,has_touch=True); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/n_foot.pdf']); opn(p,'n_foot'); p.wait_for_timeout(700)
    ok('頁碼標註',p.locator('.pg .pn').inner_text()=='37',p.locator('.pg .pn').inner_text()); print(p.locator('.pg .pn').bounding_box(),'工具列',p.locator('.pj-bar').bounding_box()['height'])
    t=[x.inner_text() or x.get_attribute('class') for x in p.locator('.tvf .tvt').first.locator(':scope > *').all()]; ok('貼紙按鈕在筆和畫圖中間',t.index('貼紙')==t.index('畫圖')-1 and 'pens' in t[t.index('貼紙')-1],t)
    p.locator('.pens button').nth(1).click(); p.wait_for_timeout(400); pen(p,[(420,260),(620,260)])
    p.click('[data-stk]'); p.mouse.click(520,230); p.wait_for_timeout(300); ok('點一下貼一張，粉黃',[o['k'] for o in Q(p)]==['p','st'] and st(p)['c']==1); r=R(p); print(r)
    pen(p,[(r['x']+40,r['y']+60),(r['x']+200,r['y']+60)]); p.locator('.pens button').nth(5).click(); p.wait_for_timeout(300); pen(p,[(r['x']+40,r['y']+100),(r['x']+200,r['y']+100)]); q=Q(p); ok('寫在上面的屬於貼紙，底下的不屬於',q[2]['sk']==q[1]['uid'] and q[3]['sk']==q[1]['uid'] and not q[0]['sk'],q); p.screenshot(path='test/out/s1.png')
    p0=q[2]['p'][0]-q[1]['p'][0]; dr(p,((r['x']+r['x1'])/2-20,r['y']-r['S']/2),((r['x']+r['x1'])/2+130,r['y']+100)); q=Q(p); s=next(o for o in q if o['k']=='st'); ink=[o for o in q if o['sk']]; r2=R(p); ok('移動，字跟著走',abs(r2['x']-r['x']-150)<2 and abs(ink[0]['p'][0]-s['p'][0]-p0)<3 and len(q)==4,(r,r2))
    w0=s['p'][2]-s['p'][0]; d0=ink[0]['p'][0]-s['p'][0]; dr(p,(r2['x1']-6,r2['y1']-6),(r2['x1']+150,r2['y1']+110)); q=Q(p); s=next(o for o in q if o['k']=='st'); ink=[o for o in q if o['sk']]; f=(s['p'][2]-s['p'][0])/w0; ok('放大，字等比放大',f>1.2 and abs((ink[0]['p'][0]-s['p'][0])/d0-f)<.03 and abs(ink[0]['sw']/13-f)<.05,(f,ink[0])); p.screenshot(path='test/out/s2.png')
    r=R(p); p.mouse.click(r['x1']-r['S']/2,r['y']-r['S']/2); p.wait_for_timeout(200); ok('五種顏色',[x.get_attribute('aria-label') for x in p.locator('.stc button').all()]==['白色','粉黃','粉藍','粉綠','粉紅']); p.screenshot(path='test/out/s3.png'); p.click('.stc [aria-label=粉藍]'); p.wait_for_timeout(200); ok('換成粉藍',st(p)['c']==2)
    p.mouse.click(r['x']+r['S']/2,r['y']-r['S']/2); p.wait_for_timeout(250); q=Q(p); ok('收合，字收起來',len(q)==2 and st(p)['fd']==1 and st(p)['obs']==2,q); p.screenshot(path='test/out/s4.png')
    dr(p,(r['x']+r['S']*.7,r['y']-r['S']/2),(r['x']+r['S']*.7-200,r['y']-r['S']/2+90)); ok('收合時也能移動',abs(R(p)['x']-r['x']+200)<2); r3=R(p); p.mouse.click(r3['x']+r3['S']*.7,r3['y']-r3['S']/2); p.wait_for_timeout(250); q=Q(p); s=st(p); ink=[o for o in q if o['sk']]; ok('打開，字在原來的相對位置',len(ink)==2 and not s['fd'] and abs((ink[0]['p'][0]-s['p'][0])-d0*f)<4,(ink[0]['p'][0]-s['p'][0],d0*f))
    # 橡皮擦：只擦貼紙上的字
    r=R(p); p.evaluate('DRAW._.ISET.erm=1'); p.click('.tvf [data-k=era]'); p.wait_for_timeout(300); u=p.evaluate("(()=>{const o=DRAW._.INK.d.q[0],r=document.querySelector('#ink').getBoundingClientRect(),k=r.width/DRAW._.VU();return [r.left+(o.p[0]+20)*k,r.top+o.p[1]*k]})()"); inside=r['x']<u[0]<r['x1'] and r['y']<u[1]<r['y1']; print('底下那筆被蓋住',inside,u,r)
    y=r['y']+60*f; dr(p,(r['x']+80*f,y-15),(r['x']+80*f,y+15)); q=Q(p); ok('橡皮擦擦掉貼紙上的字，貼紙還在',sum(1 for o in q if o['sk'])==1 and any(o['k']=='st' for o in q) and q[0]['k']=='p' and not q[0]['sk'],q)
    p.click('.tvf [data-t=undo]'); p.wait_for_timeout(200); ok('復原擦掉的字',len(Q(p))==4)
    r=R(p); p.mouse.click(r['x1']-r['S']*1.5,r['y']-r['S']/2); p.wait_for_timeout(250); ok('刪除，連同上面的字',len(Q(p))==1,Q(p)); p.click('.tvf [data-t=undo]'); p.wait_for_timeout(250); ok('刪除可以復原',len(Q(p))==4)
    # 拖出大小、小貼紙、疊放
    p.click('[data-stk]'); dr(p,(800,500),(1100,640)); r=R(p,1); ok('拖出大小',abs(r['x']-800)<3 and abs(r['x1']-1100)<3,r); ok('貼完就是筆',p.evaluate('DRAW._.T.tool')=='pen')
    # 換頁、重開還在；操作模式也能移動
    p.wait_for_timeout(700); p.evaluate('PBT.go(1)'); p.wait_for_timeout(500); p.evaluate('PBT.go(0)'); p.wait_for_timeout(600); ok('換頁回來還在',len(Q(p))==5 and [o['k'] for o in Q(p)].count('st')==2)
    p.click('.pj-top button:has-text("離開")'); p.wait_for_timeout(900); opn(p,'n_foot'); p.wait_for_timeout(1000); ok('重開還在',len(Q(p))==5); r=R(p,1); ok('工具是操作',p.evaluate('DRAW._.T.tool')=='hand'); cd=c.new_cdp_session(p)
    def td(a,b_):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':a[0],'y':a[1]}]})
        for j in range(1,11): cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':a[0]+(b_[0]-a[0])*j/10,'y':a[1]+(b_[1]-a[1])*j/10}]}); p.wait_for_timeout(16)
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(400)
    td(((r['x']+r['x1'])/2-30,r['y']-r['S']/2),((r['x']+r['x1'])/2-130,r['y']-r['S']/2-150)); r5=R(p,1); ok('操作模式用手指移動，頁面不捲',abs(r5['x']-r['x']+100)<3 and abs(r5['y']-r['y']+150)<3 and p.evaluate('PBT.P.scroll.scrollTop')==0 and p.evaluate('PBT.P.i')==0,(r,r5,p.evaluate('PBT.P.scroll.scrollTop')))
    # 連頁：在別頁的貼紙直接拖、收合；頁碼標註
    p.click('.pj-sg button:has-text("連頁")'); p.wait_for_timeout(1200); r=R(p,1); p.evaluate('PBT.P.scroll.scrollTop=150'); p.wait_for_timeout(400); nb=p.locator('.pg .pn').first.bounding_box(); sb=p.evaluate('PBT.P.scroll.getBoundingClientRect().top'); ok('捲動時頁碼停在上方',0<nb['y']-sb<30,(nb,sb)); p.screenshot(path='test/out/s5.png')
    p.evaluate('PBT.turn(1)'); p.wait_for_timeout(500); ok('目前是第 2 頁',p.evaluate('PBT.P.a')==1); p.click('.tvf [data-k=hand]'); y=r['y']-150; xm=(R and (r['x']+r['x1'])/2-30); dr(p,(xm,y-r['S']/2),(xm-100,y-r['S']/2+80)); p.wait_for_timeout(400); r6=R(p,1); ok('拖別頁的貼紙',p.evaluate('PBT.P.a')==0 and abs(r6['x']-r['x']+100)<3 and abs(r6['y']-y-80)<3,(r,r6,p.evaluate('PBT.P.a')))
    p.evaluate('PBT.turn(1)'); p.wait_for_timeout(500); p.mouse.click(r6['x']+r6['S']/2,r6['y']-r6['S']/2); p.wait_for_timeout(500); ok('別頁的貼紙點收合',p.evaluate('PBT.P.a')==0 and st(p,1)['fd']==1)
    p.evaluate('PBT.go(1)'); p.wait_for_timeout(600); p.evaluate('PBT.P.scroll.scrollTop-=350'); p.wait_for_timeout(900); p.screenshot(path='test/out/s6.png'); p.click('[data-stk]'); p.mouse.click(600,700); p.wait_for_timeout(600); ok('連頁時貼在點到的那一頁',p.evaluate('PBT.P.a')==1 and [o['k'] for o in Q(p)]==['st'],Q(p)); p.screenshot(path='test/out/s7.png')
    p.click('.tvf [data-t=board]'); p.wait_for_timeout(500); p.click('[data-stk]'); p.mouse.click(900,300); p.wait_for_timeout(300); ok('白板也能貼',p.evaluate("Object.entries(DRAW._.INK.d).some(([k,v])=>k!=='q'&&v.some(o=>o.k==='st'))")); p.screenshot(path='test/out/s8.png')
    b.close()
print(ERR[:3],sum(OKS),'/',len(OKS))
