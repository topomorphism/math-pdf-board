exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
import time as _t
OLD={'v':None}
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); conn(p); p.wait_for_selector('.top'); G['README.md']=b'x'
    stale=json.dumps({'tree':[{'path':k,'type':'blob','sha':bs(v),'size':len(v)} for k,v in G.items()]})
    add(p,['test/zh.pdf','test/a4.pdf']); p.wait_for_timeout(1500)
    c.route('https://api.github.com/**/git/trees/**',lambda r:r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=stale) if r.request.method!='OPTIONS' else r.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*,authorization,x-github-api-version'}))
    p.evaluate('PB.refresh()'); p.wait_for_timeout(500); ck('讀到舊清單時檔案還在',p.evaluate('PB.files().then(f=>f.length)')==2); b.close()
print(sum(R),'/',len(R))
