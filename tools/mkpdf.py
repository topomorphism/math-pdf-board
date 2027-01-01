from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
pdfmetrics.registerFont(UnicodeCIDFont('MSung-Light'))
def mk(fn,sizes):
    c=canvas.Canvas(fn)
    for i,(w,h) in enumerate(sizes,1):
        c.setPageSize((w,h)); c.setFont('MSung-Light',26); c.drawString(50,h-60,f'測試講義 第 {i} 頁')
        c.setFont('MSung-Light',14)
        for j in range(8): c.drawString(50,h-110-j*((h-200)/8),f'{j+1}. 設 f(x) = x² − {j+2}x + 1，求最小值。')
        c.setStrokeColorRGB(.8,0,0); c.rect(w*.5-20,h*.5-20,40,40); c.showPage()
    c.save()
mk('test/a4.pdf',[(595,842)]*5); mk('test/mix.pdf',[(960,540),(595,842),(842,595)])
