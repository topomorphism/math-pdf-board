exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
I=lambda p,k:p.evaluate('k=>DRAW._.ISET[k]',k)
last=lambda p:p.evaluate('DRAW._.INK.d.q.at(-1)')
def sweep(p,key):
    r=p.locator(f'input[data-rg="o:@{key}"]:visible').first; out=[(r.get_attribute('min'),r.get_attribute('max'),r.input_value())]
    for v in range(1,11): r.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}',v); p.wait_for_timeout(60); out.append(I(p,key))
    return out
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); conn(p); p.wait_for_selector('.top'); add(p,['test/zh.pdf']); opn(p,'zh'); B=p.locator('.pens button')
    B.nth(1).click(); p.wait_for_timeout(500); B.nth(1).dblclick(); p.wait_for_timeout(400); s=sweep(p,'sw'); ck('筆 10 級，預設第 5 級',s[0]==('1','10','5') and s[1:]==[4,6.5,9,11,13,15.5,18,21.5,25,32],s); p.screenshot(path='test/out/w1.png'); B.nth(1).click(); p.wait_for_timeout(500)
    pen(p,[(300,300),(700,300)]); ck('畫出來是最粗 32',last(p)['sw']==32,last(p)['sw'])
    B.nth(5).click(); p.wait_for_timeout(500); B.nth(5).dblclick(); p.wait_for_timeout(400); s=sweep(p,'hsw'); ck('螢光筆 10 級，預設第 3 級',s[0]==('1','10','3') and s[1:]==[30,45,60,75,90,105,120,135,150,180],s); B.nth(5).click(); p.wait_for_timeout(500)
    e=p.locator('.tvf [data-k=era]'); e.click(); p.wait_for_timeout(700)
    e.dblclick(); p.wait_for_timeout(500)
    p.screenshot(path='test/out/w2.png')
    s=sweep(p,'ersw'); ck('橡皮擦 10 級，預設第 5 級',s[0]==('1','10','5') and s[-1]==180 and s[1]==30,s)
    # 舊設定（以前的第 10 級、第 2 級）重開後
    n=p.evaluate('''()=>{const k=Object.keys(localStorage).find(k=>k.includes('draw-set'));if(!k)return null;const S=JSON.parse(localStorage[k]);S.ersw=300;S.sw=9;S.hsw=300;S.pk=0;S.pens.forEach((q,j)=>{q.sw=j?70:9;q.hsw=300});localStorage[k]=JSON.stringify(S);return k}'''); print(n)
    p.reload(); p.wait_for_selector('.top'); opn(p,'zh'); p.wait_for_timeout(500)
    v=p.evaluate('[DRAW._.ISET.pens[0].sw,DRAW._.ISET.pens[1].sw,DRAW._.ISET.pens[5].hsw,DRAW._.ISET.ersw]'); ck('舊的太粗設定收到第 10 級',v==[9,32,180,180],v)
    GW='''[DRAW._.ISET.pens.slice(0,5).map(q=>q.sw).join(),DRAW._.ISET.pens[5].hsw,DRAW._.ISET.ersw]'''
    p.evaluate('''()=>{const k=Object.keys(localStorage).find(k=>k.includes('draw-set')),S=JSON.parse(localStorage[k]);delete S.w5;delete S.h3;delete S.npal;delete S.npalM;S.ersw=180;S.sw=18;S.pens.forEach(q=>{q.sw=18;q.hsw=150});localStorage[k]=JSON.stringify(S)}'''); p.reload(); p.wait_for_selector('.top'); opn(p,'zh'); p.wait_for_timeout(500)
    v=p.evaluate(GW); ck('用過舊版的裝置：筆 5、螢光筆 3、橡皮擦 5',v==['13,13,13,13,13',60,90],v)
    B=p.locator('.pens button'); B.nth(1).click(); p.wait_for_timeout(500); B.nth(1).dblclick(); p.wait_for_timeout(400); sweep(p,'sw'); B.nth(1).click(); p.wait_for_timeout(800); p.reload(); p.wait_for_selector('.top'); opn(p,'zh'); p.wait_for_timeout(500); v=p.evaluate(GW); ck('之後自己調的會記住',v[0]=='13,32,13,13,13',v)
    B=p.locator('.pens button'); B.nth(0).click(); p.wait_for_timeout(500); B.nth(0).dblclick(); p.wait_for_timeout(400); K=lambda k:p.evaluate('k=>[...document.querySelectorAll(`.icd [data-k="${k}"]`)].map(e=>e.getAttribute("aria-label").split("，")[0])',k); v=K('pnc'); ck('筆的第 6 色是亮黃色',len(v)==6 and v[-1]=='亮黃色',v); p.screenshot(path='test/out/w3.png')
    ck('畫圖的第 6 色不變',p.evaluate('DRAW._.ISET.pal.length')==6 and p.evaluate('DRAW._.ISET.pal[5]!==DRAW._.ISET.npal[5]'))
    p.locator('.icd [data-k=pnc]').nth(5).click(); p.wait_for_timeout(200); B.nth(0).click(); p.wait_for_timeout(500); pen(p,[(300,600),(700,600)]); ck('用黃色寫得出來',last(p)['c']==p.evaluate('DRAW._.ISET.npal[5]'),last(p)['c'])
    b.close()
print(ERR[:3],sum(R),'/',len(R))
