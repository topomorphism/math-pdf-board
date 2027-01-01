exec(open('/home/claude/pdfb/test/t.py',encoding='utf8').read())
with sync_playwright() as pw:
    b,c=boot(pw); p=page(c)
    p.click('.top button:has-text("加入 PDF")'); p.set_input_files('dialog input[type=file]',['test/a4.pdf']); p.click('dialog button[type=submit]'); p.wait_for_timeout(1500)
    print(p.locator('dialog').count(), p.locator('.err').all_inner_texts()); print(p.evaluate('PB.files()')); print(p.evaluate('PB.kv.get("up")')); print(p.inner_text('main')); b.close()
