exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
cnt=lambda p:p.inner_text('.pj-count')
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c); conn(p); p.wait_for_selector('.top')
    W={'n_foot':'37／44','n_alt':'12／17','n_cover':'前1／5','n_none':'1／6','n_word':'100／105','n_split':'58／63','n_total':'5／10','n_late':'1／9','zh':'1／3'}
    add(p,[f'test/{k}.pdf' for k in W])
    print(p.locator('.file b').all_inner_texts())
    for k,w in W.items(): opn(p,k); ck(k,cnt(p)==w,cnt(p)); p.click('text=離開'); p.wait_for_timeout(300)
    opn(p,'n_foot'); tool(p,'pen'); pen(p,[(400,300),(600,330)]); r0=rel(p); p.wait_for_timeout(700)
    p.click('.pj-count'); p.wait_for_timeout(1200); p.screenshot(path='test/out/pn.png'); ck('清單頁碼',p.locator('.th').first.inner_text().startswith('37')); p.fill('#pn-first','81'); p.click('.pnset >> text=套用'); p.wait_for_timeout(600); ck('手動改第一頁',cnt(p)=='81／88' and p.locator('.th').nth(1).inner_text()=='82',cnt(p)); ck('筆跡不動',near(rel(p),r0) and p.evaluate('DRAW._.INK.d.q.length')==1)
    p.click('.pj-count'); p.click('[aria-label="下一頁"]'); p.wait_for_timeout(400); ck('下一頁',cnt(p)=='82／88'); p.click('text=＋空白頁'); p.wait_for_timeout(500); ck('空白頁編號',cnt(p)=='82-1／88',cnt(p)); p.click('[aria-label="下一頁"]'); p.wait_for_timeout(400); p.click('.pj-count'); p.wait_for_timeout(300); p.click('text=這一頁當第 1 頁'); p.wait_for_timeout(500); ck('這一頁當第 1 頁',cnt(p)=='1／6',cnt(p)); p.click('text=重新辨認'); p.wait_for_timeout(900); ck('重新辨認',cnt(p)=='39／44',cnt(p))
    p.fill('#pn-first','81'); p.keyboard.press('Enter'); p.wait_for_timeout(500); p.click('.pj-count'); p.click('text=離開'); p.wait_for_timeout(4500)
    b2,c2=boot(pw); q=page(c2); conn(q); q.wait_for_selector('.file'); opn(q,'n_foot'); ck('換裝置保留手動頁碼',cnt(q).endswith('／88'),cnt(q)); b.close(); b2.close()
print(ERR[:5],sum(R),'/',len(R))
