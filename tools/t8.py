import subprocess
subprocess.run('rm -rf /tmp/oldp && mkdir /tmp/oldp && git -C /home/claude/math-pdf-board archive 749c8c7 | tar x -C /tmp/oldp',shell=True,check=True)
src=open('/home/claude/pdfb/test/t.py',encoding='utf8').read().replace("directory='site',**k","directory=ROOT['d'],**k"); ROOT={'d':'/tmp/oldp'}; exec(src)
with sync_playwright() as pw:
    b,c=boot(pw,service_workers='block'); p=page(c); conn(p); p.wait_for_selector('.top')
    p.click('.top button:has-text("加入 PDF")'); p.set_input_files('dialog input[type=file]',['test/a4.pdf']); p.fill('dialog input[list]','高三複習'); p.click('dialog button[type=submit]'); p.wait_for_selector('dialog',state='detached'); opn(p,'a4'); tool(p,'pen'); pen(p,[(400,300),(600,330)]); p.click('text=＋ 班級'); p.fill('dialog input','301'); p.click('dialog button[type=submit]'); p.wait_for_timeout(400); p.click('.pj-cls >> text=301'); p.wait_for_timeout(700); p.click('[aria-label="下一頁"]'); p.wait_for_timeout(300); p.click('text=離開'); p.wait_for_timeout(3500); print(list(G))
    ROOT['d']='/home/claude/pdfb/site'; p.goto('about:blank'); p.goto(U); p.wait_for_selector('.side'); p.wait_for_timeout(800); ck('升級後檔案、資料夾、班級都在',p.locator('.nv').all_inner_texts()==['301\n1','全部檔案\n1','高三複習\n1'],p.locator('.nv').all_inner_texts()); opn(p,'a4'); ck('筆跡在',p.evaluate('(DRAW._.INK.d.q||[]).length')==1 and p.locator('.pj-cls >> text=301').count()==1); p.click('text=離開'); p.wait_for_timeout(3000); ck('狀態',p.inner_text('.st')=='已存到線上'); b.close()
print(ERR[:4],sum(R),'/',len(R))
