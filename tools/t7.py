exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
pdfs=lambda:sorted(k for k in G if k.startswith('pdf/'))
names=lambda p:p.locator('.file b').all_inner_texts()
cnt=lambda p:p.inner_text('.pj-count')
def menu(p,n): p.locator('.fw',has=p.locator(f'.file b:text-is("{n}")')).locator('.dots').click(); p.wait_for_selector('dialog')
sv=lambda p:(p.click('dialog button[type=submit]'),p.wait_for_selector('dialog',state='detached'),p.wait_for_timeout(500))
with sync_playwright() as pw:
    # 舊版留下的檔案：沒有學期、班級沒有學期
    G['README.md']=b'x'; G['pdf/高三複習/舊講義.pdf']=open('test/n_foot.pdf','rb').read(); G['classes.json']=json.dumps({'t':5,'list':[{'id':'c1','name':'301'}],'gone':[]}).encode()
    b,c=boot(pw); p=page(c); conn(p); p.wait_for_selector('.file'); ck('舊檔案在 115-1',names(p)==['舊講義'] and p.locator('.nv:has-text("高三複習")').count()==1 and p.locator('.nv:has-text("301")').count()==1)
    add(p,['test/zh.pdf','test/a4.pdf','test/n_alt.pdf'],'空間向量'); p.wait_for_timeout(3500); ck('放進學期和資料夾',[x for x in pdfs()]==['pdf/115-1/空間向量/a4.pdf','pdf/115-1/空間向量/n_alt.pdf','pdf/115-1/空間向量/zh.pdf','pdf/高三複習/舊講義.pdf'],pdfs())
    p.wait_for_timeout(1500); ck('封面',p.locator('.cv img').count()>=3,p.locator('.cv img').count())
    opn(p,'zh'); tool(p,'pen'); pen(p,[(400,300),(600,330)]); p.wait_for_timeout(700); p.click('text=離開'); p.wait_for_timeout(600)
    menu(p,'zh'); p.screenshot(path='test/out/h_edit.png'); p.fill('dialog [name=name]','空間/向量 講義'); p.click('dialog .ck:has-text("301")'); p.fill('dialog [name=newcls]','302'); sv(p); ck('改名馬上看到','空間 向量 講義' in names(p),names(p)); p.wait_for_timeout(3500); ck('線上也改名，舊的不留','pdf/115-1/空間向量/空間 向量 講義.pdf' in G and 'pdf/115-1/空間向量/zh.pdf' not in G,pdfs()); 
    opn(p,'空間 向量 講義'); ck('改名後筆跡在',p.evaluate('DRAW._.INK.d.q.length')==1); ck('只列指定的班',p.locator('.pj-cls button').all_inner_texts()==['備課','301','302','＋'],p.locator('.pj-cls button').all_inner_texts()); p.click('text=離開'); p.wait_for_timeout(500)
    p.click('.nv:has-text("301")'); p.wait_for_timeout(400); ck('301 只看到自己的',names(p)==['空間 向量 講義']); p.click('text=挑選講義'); p.click('dialog .ck:has-text("n_alt")'); sv(p); ck('挑選講義',len(names(p))==2)
    opn(p,'n_alt'); ck('從 301 開就是 301',p.inner_text('.pj-cls [aria-pressed=true]')=='301'); [ (p.click('[aria-label="下一頁"]'),p.wait_for_timeout(200)) for _ in range(3)]; p.click('text=離開'); p.wait_for_timeout(700); ck('繼續上次','第 15 頁' in p.inner_text('.cont') and 'n_alt' in p.inner_text('.cont'),p.inner_text('.cont')); p.screenshot(path='test/out/h_cls.png')
    p.click('.cont'); p.wait_for_selector('.pj .pg canvas'); p.wait_for_timeout(500); ck('接到上次那頁',cnt(p)=='15／17',cnt(p)); ncls(p,'303'); p.click('.pj-cls >> text=303'); p.wait_for_timeout(700); p.click('[aria-label="上一頁"]'); p.wait_for_timeout(300); p.click('.pj-cls >> text=301'); p.wait_for_timeout(800); ck('各班各記頁數',cnt(p)=='15／17',cnt(p)); p.click('.pj-cls >> text=303'); p.wait_for_timeout(800); ck('303 是自己的頁',cnt(p)=='14／17',cnt(p)); p.click('text=離開'); p.wait_for_timeout(500)
    # 資料夾
    def nd(p,n): p.locator('.side .lk').nth(1).click(); p.click('text=＋ 再加一個'); p.locator('dialog input').last.fill(n); p.click('dialog button[type=submit]'); p.wait_for_timeout(500)
    nd(p,'機率'); p.click('.nv:has-text("機率")'); p.wait_for_timeout(300); ck('空資料夾留著',p.inner_text('h2').strip()=='機率' and '是空的' in p.inner_text('.empty')); nd(p,'機率'); ck('不能同名','同名' in p.inner_text('dialog .err')); p.click('dialog >> text=取消'); ck('資料夾旁也是管理',p.locator('.side .lk').all_inner_texts()==['管理','管理'],p.locator('.side .lk').all_inner_texts())
    p.locator('.side .lk').nth(1).click(); p.locator('dialog .crow',has=p.locator('input')).nth(1).locator('button').click(); ck('有檔案不能移除','還有' in p.inner_text('dialog .err'),p.inner_text('dialog .err')); p.click('dialog >> text=取消')
    p.click('.nv:has-text("空間向量")'); p.wait_for_timeout(300); p.click('.mh >> text=刪除'); ck('有檔案不能刪','還有 PDF' in p.inner_text('.toast')); p.click('.mh >> text=改名'); p.fill('dialog [name=name]','向量'); sv(p); p.wait_for_timeout(3500); ck('資料夾改名，線上一起搬',sum(k.startswith('pdf/115-1/向量/') for k in G)==3 and not any('空間向量/' in k for k in G),pdfs())
    # 搬到 115-2、沿用班級
    menu(p,'a4'); p.select_option('dialog [name=term]','115-2'); p.select_option('dialog [name=dir]','+'); p.fill('dialog [aria-label="新資料夾的名稱"]','下學期'); sv(p); p.click('.terms >> text=115-2'); p.wait_for_timeout(400); ck('搬到 115-2',names(p)==['a4']); ck('舊班級兩學期都有，新班級只在 115-1',p.locator('.side .nl').first.inner_text().split()[0]=='301' and '302' not in p.locator('.side .nl').first.inner_text()); p.click('.lk:has-text("管理")'); p.click('text=沿用 302'); sv(p); ck('沿用 302','302' in p.locator('.side .nl').first.inner_text()); p.screenshot(path='test/out/h_all.png')
    # 斷網改名、刪除，連線後補做
    NET['on']=False; menu(p,'a4'); p.fill('dialog [name=name]','離線改'); sv(p); ck('斷網也能改名',names(p)==['離線改']); p.click('.terms >> text=115-1'); p.wait_for_timeout(300); menu(p,'n_alt'); p.click('dialog >> text=刪除 PDF'); p.click('dialog >> nth=1 >> text=刪除 >> nth=-1'); p.wait_for_timeout(600); ck('刪除馬上消失','n_alt' not in names(p)); NET['on']=True; p.wait_for_timeout(5000); ck('連線後補做','pdf/115-2/下學期/離線改.pdf' in G and not any('n_alt' in k for k in G),pdfs())
    ck('刪除後筆跡檔留著',any(k.startswith('ink/') for k in G)); ck('狀態',p.inner_text('.st')=='已存到線上',p.inner_text('.st'))
    # 另一台
    b2,c2=boot(pw); q=page(c2); conn(q); q.wait_for_selector('.file'); ck('另一台相同',sorted(names(q))==sorted(['舊講義','空間 向量 講義']) and q.locator('.nv').all_inner_texts()==p.locator('.nv').all_inner_texts(),(names(q),q.locator('.nv').all_inner_texts()))
    nd(q,'乙台'); nd(p,'甲台'); p.wait_for_timeout(5000); q.wait_for_timeout(3000); L=json.loads(G['lib.json'])['items']; ck('兩台一起改不互蓋','dir|115-1|乙台' in L and 'dir|115-1|甲台' in L)
    add(p,['test/n_alt.pdf']); p.wait_for_timeout(600); opn(p,'n_alt'); ck('重新加入，進度還在',p.evaluate("PB.libGet().then(l=>Object.keys(l).filter(k=>k.startsWith('pg|'+PBT.P.id)).length)")>=2); p.click('text=離開'); p.wait_for_timeout(400)
    p.click('text=新增學期') if p.locator('text=新增學期').count() else p.click('[aria-label="新增學期"]'); p.fill('dialog [name=name]','116-1'); sv(p); ck('新增學期',p.inner_text('.terms [aria-pressed=true]')=='116-1')
    p.click('.terms >> text=115-1'); p.set_viewport_size({'width':800,'height':1200}); p.wait_for_timeout(500); p.screenshot(path='test/out/h_port.png'); p.set_viewport_size({'width':390,'height':800}); p.wait_for_timeout(400); p.screenshot(path='test/out/h_ph.png'); ck('手機不超寬',p.evaluate('document.documentElement.scrollWidth')<=390); b.close(); b2.close()
print('ERR',ERR[:6],sum(R),'/',len(R))
