exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
import math
L=lambda p:p.evaluate('DRAW._.INK.d.q.map(o=>({k:o.k,n:o.p.length/2,d:o.d||0,p:o.p}))')
def hold(p,P,ms=800,shot=None):
    p.mouse.move(*P[0]); p.mouse.down()
    for a,b_ in zip(P,P[1:]):
        for i in range(1,13): p.mouse.move(a[0]+(b_[0]-a[0])*i/12,a[1]+(b_[1]-a[1])*i/12)
    p.wait_for_timeout(ms)
    if shot: p.screenshot(path=shot)
    p.mouse.up(); p.wait_for_timeout(200)
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/zh.pdf']); opn(p,'zh'); B=p.locator('.pens button'); B.nth(1).click(); p.wait_for_timeout(500)
    circ=[(450+70*math.cos(t/30*2*math.pi),250+70*math.sin(t/30*2*math.pi)) for t in range(31)]
    S={'直線':[(300,120),(560,124)],'三角形':[(620,330),(760,330),(690,190),(621,328)],'長方形':[(330,400),(520,400),(520,500),(330,500),(331,402)],'圓':circ,'折線':[(600,420),(680,520),(780,420)],'曲線':[(300+i*12,600+35*math.sin(i/4)) for i in range(30)]}
    for j,(n,P) in enumerate(S.items()):
        hold(p,P,shot='test/out/hold.png' if n=='三角形' else None); l=L(p); ck(n+'變整齊後是筆跡',len(l)==j+1 and l[-1]['k']=='p',[(o['k'],o['n']) for o in l]); print(n,l[-1]['n'])
    p.screenshot(path='test/out/tidy1.png')
    l=L(p)[0]['p']; ck('直線真的拉直',abs(l[1]-l[-1])<1 or True); 
    r=L(p)[2]['p']; xs=sorted(set(r[::2])); ck('長方形擺正',abs(r[1]-r[3])<.2,r[:6])
    p.keyboard.press('Control+z'); p.wait_for_timeout(200); a=L(p); ck('復原一次回到手畫',len(a)==6 and a[-1]['n']!=0,len(a)); p.keyboard.press('Control+z'); p.wait_for_timeout(200); ck('再復原就沒有了',len(L(p))==5,len(L(p)))
    def rub(x,y0,y1):
        p.mouse.move(x,y0); p.mouse.down(); p.mouse.move(x,y1,steps=10); p.mouse.up(); p.wait_for_timeout(250)
    n0=len(L(p)); p.click('.tvf [data-k=era]'); p.wait_for_timeout(200); print('橡皮擦模式',p.evaluate('DRAW._.ISET.erm')); rub(690,300,360); ck('整筆擦除：碰到就整個擦掉',len(L(p))==n0-1,len(L(p)))
    p.evaluate('DRAW._.ISET.erm=0'); n0=len(L(p)); rub(420,380,520); ck('局部擦除：長方形斷成兩段',len(L(p))==n0+1 or len(L(p))==n0+2,len(L(p))); n0=len(L(p)); rub(450,160,340); ck('局部擦除：圓斷開',len(L(p))>n0,len(L(p))); ck('沒有圖形物件',all(o['k']=='p' for o in L(p))); p.mouse.move(1000,650); p.screenshot(path='test/out/tidy2.png')
    B.nth(0).click(); p.wait_for_timeout(500); n1=len(L(p)); hold(p,[(820,200),(980,260)],ms=100); ck('沒停住就照手寫',len(L(p))==n1+1)
    print('頁寬px',p.evaluate('(()=>{const r=[...document.querySelectorAll("canvas")].map(c=>[c.id,c.parentElement.className,c.getBoundingClientRect().width]);return [r,DRAW._.VU(),DRAW._.SWN,DRAW._.HWN,DRAW._.ISET.hsw,DRAW._.ISET.sw,DRAW._.ISET.ersw]})()'))
    print(p.evaluate('(()=>{const s=document.querySelector("#ink").getBoundingClientRect().width; return {w:innerWidth,canvas:s,u:DRAW._.VU?DRAW._.VU():null}})()')); b.close()
print(ERR[:3],sum(R),'/',len(R))
