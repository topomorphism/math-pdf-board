exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); p.screenshot(path='test/out/lock.png'); ck('沒金鑰只有輸入畫面',p.locator('button').count()==1 and p.locator('.file,.top').count()==0,p.locator('button').count())
    conn(p,'testkey','me/pub'); ck('拒絕公開專案','公開' in p.inner_text('.err')); conn(p,'bad'); ck('金鑰錯誤說明','金鑰' in p.inner_text('.err')); ck('錯的金鑰進不去',p.locator('.top').count()==0); conn(p); p.wait_for_selector('.top'); ck('金鑰對了就進得去',True)
    add(p,['test/a4.pdf','test/mix.pdf'],'高三複習'); p.wait_for_timeout(500); ck('加入 PDF',p.locator('.file').count()==2); p.screenshot(path='test/out/home1.png')
    opn(p,'a4'); p.wait_for_timeout(700); p.screenshot(path='test/out/a4.png')
    x,y,w,h=pgbox(p); ck('直式預設滿寬',w>1200,(x,y,w,h)); tool(p,'pen'); p.wait_for_timeout(200)
    pen(p,[(400,300),(600,300),(600,400)]); r0=rel(p); print(r0)
    p.click('text=整頁'); p.wait_for_timeout(500); ck('整頁後筆跡位置不變',near(rel(p),r0),rel(p)); p.screenshot(path='test/out/fit.png')
    p.click('[aria-label="放大"]'); p.click('[aria-label="放大"]'); p.wait_for_timeout(500); ck('放大後不變',near(rel(p),r0),rel(p))
    p.click('text=滿寬'); p.evaluate('document.querySelector(".pj-scroll").scrollTop=300'); p.wait_for_timeout(400); ck('捲動後不變',near(rel(p),r0),rel(p)); 
    x,y,w,h=pgbox(p); pen(p,[(500,500),(700,520)]); r1=rel(p,1); ck('捲動後寫字落在筆尖',abs(r1[0]-(500-x)/w)<.01,r1)
    p.set_viewport_size({'width':800,'height':1200}); p.wait_for_timeout(600); ck('直拿後不變',near(rel(p),r0) and near(rel(p,1),r1),rel(p)); p.screenshot(path='test/out/portrait.png'); p.set_viewport_size({'width':1280,'height':800}); p.wait_for_timeout(500); ck('橫拿回來不變',near(rel(p),r0))
    p.click('.pj-bar [data-t="board"]'); p.wait_for_timeout(600); ck('半邊白板',p.evaluate('DRAW.half')); 
    pen(p,[(900,300),(1100,400)]); p.wait_for_timeout(300); p.screenshot(path='test/out/half.png')
    p.click('[aria-label="下一頁"]'); p.wait_for_timeout(700); ck('換頁白板留著且是空的',p.evaluate('DRAW.half&&!(DRAW._.INK.d["q:b"]||[]).length')); p.click('[aria-label="上一頁"]'); p.wait_for_timeout(700); ck('回來白板筆跡在',p.evaluate('(DRAW._.INK.d["q:b"]||[]).length')==1)
    p.click('.pj-bar [data-t="board"]'); p.wait_for_timeout(600); ck('關白板後不變',near(rel(p),r0),rel(p))
    p.click('text=＋空白頁'); p.wait_for_timeout(700); ck('插入空白頁 1-1',p.inner_text('.pj-count').startswith('1-1')); pen(p,[(400,300),(700,350)]); p.screenshot(path='test/out/blank.png')
    p.click('.pj-count'); p.wait_for_timeout(1500); p.screenshot(path='test/out/list.png'); ck('頁面清單',p.locator('.th').count()==6 and p.locator('.th .ink').count()==2,p.locator('.th .ink').count()); p.keyboard.press('Escape')
    # 畫圖功能
    p.click('[aria-label="上一頁"]'); p.wait_for_timeout(500)
    for i,k in enumerate(['tri','uc','cube','fn','venn','dice' ][:5]):
        try: p.evaluate('k=>{DRAW._.tTool("draw");DRAW._.iFinishAt(k,640,1500)}',k); p.wait_for_timeout(300)
        except Exception as e: print('shape',k,str(e)[:200])
    n=p.evaluate('DRAW._.INK.d.q.length'); print('objs',n,p.evaluate('DRAW._.INK.d.q.map(o=>o.k)')); p.screenshot(path='test/out/shape.png'); a=[rel(p,i) for i in range(n)]
    p.click('text=整頁'); p.wait_for_timeout(500); z=[rel(p,i) for i in range(n)]; ck('圖形跟著縮放',all(near(q,s,.012) for q,s in zip(a,z)),[(q,s) for q,s in zip(a,z) if not near(q,s,.012)]); p.screenshot(path='test/out/shape_fit.png')
    # 班級
    ncls(p,'301'); ncls(p,'302')
    p.click('.pj-cls >> text=301'); p.wait_for_timeout(900); ck('301 帶入備課',p.evaluate('DRAW._.INK.d.q.length')==n and near(rel(p),r0)); 
    p.evaluate('DRAW._.tTool("pen")'); pen(p,[(600,200),(640,260)]); p.wait_for_timeout(700); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); ck('302 沒有 301 的字',p.evaluate('DRAW._.INK.d.q.length')==n); p.click('.pj-cls >> text=301'); p.wait_for_timeout(900); ck('301 的字還在',p.evaluate('DRAW._.INK.d.q.length')==n+1); p.click('.pj-cls >> text=備課'); p.wait_for_timeout(900); ck('備課沒被改',p.evaluate('DRAW._.INK.d.q.length')==n)
    p.click('.pj-cls >> text=302'); p.wait_for_timeout(700); p.click('text=更多'); p.click('.pj-menu >> text=清除'); p.click('dialog >> text=全部清除'); p.wait_for_timeout(800); ck('清除 302',p.evaluate('(DRAW._.INK.d.q||[]).length')==0 and p.evaluate('PBT.P.pages.length')==5)
    p.click('text=更多'); p.click('.pj-menu >> text=重新帶入'); p.click('dialog >> text=重新帶入 >> nth=-1'); p.wait_for_timeout(800); ck('重新帶入',p.evaluate('DRAW._.INK.d.q.length')==n and p.evaluate('PBT.P.pages.length')==6)
    # 離開再開、混合頁
    p.click('text=離開'); p.wait_for_timeout(500); opn(p,'a4'); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); ck('重開後 302、筆跡在',p.evaluate('DRAW._.INK.d.q.length')==n and near(rel(p),r0)); p.click('text=離開'); p.wait_for_timeout(300); opn(p,'mix'); p.screenshot(path='test/out/mix.png'); p.click('text=離開')
    # 連線
    p.wait_for_timeout(4000)
    ck('連線後全部上傳',p.inner_text('.st')=='已存到線上' and len(G)==7,(p.inner_text('.st'),list(G))); 
    # 自動存、斷網
    opn(p,'a4'); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); m=len(LOG); tool(p,'pen'); pen(p,[(700,500),(740,560)]); p.wait_for_timeout(800); ck('先顯示還沒上傳',p.inner_text('.pj .st')=='還沒上傳',p.inner_text('.pj .st')); p.wait_for_timeout(3500); ck('停筆後自動存',len(LOG)>m and p.inner_text('.pj .st')=='已存到線上',LOG[m:])
    NET['on']=False; pen(p,[(760,500),(790,560)]); p.wait_for_timeout(3000); ck('斷網狀態','沒有網路' in p.inner_text('.pj .st'),p.inner_text('.pj .st')); m=len(LOG); p.screenshot(path='test/out/off.png'); NET['on']=True; p.wait_for_timeout(4000); ck('連線後補存',len(LOG)>m and p.inner_text('.pj .st')=='已存到線上')
    N=p.evaluate('DRAW._.INK.d.q.length'); p.click('text=離開'); p.wait_for_timeout(500)
    # 新平板
    b2,c2=boot(pw); q=page(c2); conn(q); q.wait_for_timeout(1500); ck('新平板看到檔案',q.locator('.file').count()==2); opn(q,'a4'); q.wait_for_timeout(500); q.click('.pj-cls >> text=302'); q.wait_for_timeout(1200); ck('新平板筆跡回來',q.evaluate('DRAW._.INK.d.q.length')==N and near(rel(q),r0),q.evaluate('DRAW._.INK.d.q.length'))
    # 兩邊都改 → 衝突
    tool(q,'pen'); pen(q,[(300,500),(340,560)]); q.wait_for_timeout(4000); ck('新平板存好',q.inner_text('.pj .st')=='已存到線上')
    NET['on']=False; opn(p,'a4'); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); tool(p,'pen'); pen(p,[(800,300),(900,310)]); pen(p,[(800,340),(900,350)]); p.wait_for_timeout(2500); NET['on']=True; p.wait_for_selector('dialog',timeout=9000); p.screenshot(path='test/out/conflict.png'); p.click('dialog >> text=用平板的'); p.wait_for_timeout(4000); ck('衝突選平板',p.evaluate('DRAW._.INK.d.q.length')==N+2 and p.inner_text('.pj .st')=='已存到線上',(p.evaluate('DRAW._.INK.d.q.length'),N,p.inner_text('.pj .st')))
    f=[k for k in G if '/c' in k and k.startswith('ink')]; print(f,[len(G[k]) for k in f]); ck('沒選的有備份',p.evaluate('PB.kv.get("bak").then(b=>b.length)')==1)
    q.click('.pj-cls >> text=301'); q.wait_for_timeout(1000); q.evaluate('PB.refresh()'); q.wait_for_timeout(500); q.click('.pj-cls >> text=302'); q.wait_for_timeout(1500); ck('另一台拿到新的',q.evaluate('DRAW._.INK.d.q.length')==N+2)
    # 離線重開
    p.click('text=離開'); p.wait_for_timeout(1500); NET['on']=False; c.set_offline(True); srvoff=True; p.reload(); p.wait_for_selector('.file',timeout=15000); opn(p,'a4'); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); ck('離線重開可看可寫',p.evaluate('DRAW._.INK.d.q.length')==N+2); c.set_offline(False); NET['on']=True
    p.click('text=離開'); p.wait_for_timeout(600); p.click('text=線上儲存'); p.click('dialog button:has-text("中斷連線")'); p.wait_for_timeout(1500); ck('中斷後鎖住',p.locator('.lock').count()==1 and p.locator('.file').count()==0); conn(p); p.wait_for_selector('.file'); opn(p,'a4'); p.click('.pj-cls >> text=302'); p.wait_for_timeout(900); ck('重新連線筆跡還在',p.evaluate('DRAW._.INK.d.q.length')==N+2)
    b.close(); b2.close()
print('ERR',ERR[:8]); print(sum(R),'/',len(R))
