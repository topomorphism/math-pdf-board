from reportlab.pdfgen import canvas
W,H=595,842
def mk(fn,N,f):
    c=canvas.Canvas('/home/claude/pdfb/test/'+fn)
    for i in range(1,N+1):
        c.setFont('Helvetica',14)
        for j in range(5): c.drawString(60,H-90-j*140,f'{(i-1)*5+j+1}. Find x if {i+j}x + {j} = 20')
        c.setFont('Helvetica',10); f(c,i); c.showPage()
    c.save()
mk('n_foot.pdf',8,lambda c,i:c.drawCentredString(W/2,30,f'- {i+36} -'))                       # 37
mk('n_alt.pdf',6,lambda c,i:c.drawString(40 if i%2 else W-60,H-40,str(i+11)))                  # 12 左右交替
mk('n_cover.pdf',7,lambda c,i:i>2 and c.drawCentredString(W/2,30,str(i-2)))                    # 前兩張沒有，第三張是 1
mk('n_none.pdf',6,lambda c,i:None)                                                               # 沒有
mk('n_word.pdf',6,lambda c,i:c.drawString(60,30,f'Unit 3 Vectors 2026   page {i+99}'))         # 100
mk('n_split.pdf',6,lambda c,i:[c.drawString(300+k*5.6,30,d) for k,d in enumerate(str(i+57))])   # 58 數字分開放
mk('n_total.pdf',6,lambda c,i:c.drawRightString(W-40,30,f'{i+4} / 40'))                         # 5
mk('n_late.pdf',9,lambda c,i:i>5 and c.drawCentredString(W/2,30,str(i+20)))                     # 前五頁沒有 -> 1
