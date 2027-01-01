import sys
W=sys.argv[1]; exec(open('/home/claude/pdfb/test/'+('tp.py' if W=='preview' else 't.py'),encoding='utf8').read())
side=lambda p:[x.replace('\n',' ') for x in p.locator('.side .nl').first.locator('.nv').all_inner_texts()]
sub=lambda p:p.locator('.file .sub').first.inner_text()
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c)
    if W!='preview': conn(p)
    p.wait_for_selector('.top'); p.click('.lk:has-text("新增")'); p.fill('dialog input','301'); 
    for n in ('302','303'): p.click('text=＋ 再加一班'); p.locator('dialog input').last.fill(n)
    p.click('dialog button[type=submit]'); p.wait_for_timeout(500); add(p,['test/a4.pdf']); p.wait_for_timeout(500)
    opn(p,'a4'); p.click('.pj-cls >> text=301'); p.wait_for_timeout(700); tool(p,'pen'); pen(p,[(400,300),(600,330)]); p.click('text=離開'); p.wait_for_timeout(600)
    ck('進去點 301，出來有 301','301' in sub(p) and side(p)[0]=='301 1',(sub(p),side(p)))
    opn(p,'a4'); ck('再進去三班都還點得到',p.locator('.pj-cls button').all_inner_texts()==['備課','301','302','303','＋'],p.locator('.pj-cls button').all_inner_texts()); p.click('.pj-cls >> text=302'); p.wait_for_timeout(700); p.screenshot(path='test/out/cls.png'); p.click('text=離開'); p.wait_for_timeout(600); ck('再加 302','301、302' in sub(p),sub(p))
    # 在 PDF 裡新增班級
    opn(p,'a4'); ncls(p,'304'); p.click('text=離開'); p.wait_for_timeout(600); ck('PDF 裡新增的班級留著',[x[:3] for x in side(p)]==['301','302','303','304'] and '304' in sub(p),(side(p),sub(p)))
    # 取消指定後不會自己跑回來
    p.click('.dots'); p.click('dialog .ck:has-text("304")'); p.click('dialog button[type=submit]'); p.wait_for_timeout(600); ck('取消指定有效','304' not in sub(p),sub(p)); p.reload(); p.wait_for_selector('.file'); p.wait_for_timeout(1500); ck('重新整理後一樣',sub(p).startswith('301、302') and '304' not in sub(p) and len(side(p))==4,(sub(p),side(p)))
    if W!='preview':
        # 上傳班級的同時又新增班級：慢網路
        p.wait_for_timeout(3000); import time as tt
        c.unroute('https://api.github.com/**'); c.route('https://api.github.com/**',lambda r:(tt.sleep(.5),gh(r)))
        p.evaluate("PB.refresh()"); p.wait_for_timeout(200)
        for n in ('305','306'):
            p.click('.lk:has-text("管理")'); p.click('text=＋ 再加一班'); p.locator('dialog input').last.fill(n); p.click('dialog button[type=submit]'); p.wait_for_timeout(1700); p.evaluate("PB.refresh()")
        p.wait_for_timeout(9000); ck('慢網路新增班級不遺漏',len(side(p))==6 and len(json.loads(G['classes.json'])['list'])==6,(side(p),len(json.loads(G['classes.json'])['list'])))
    b.close()
print(ERR[:3],sum(R),'/',len(R))
