import subprocess
html='<meta charset=utf-8><style>@page{size:A4;margin:20mm}body{font:20px "Noto Sans CJK TC","Noto Serif CJK TC",sans-serif}</style>'+''.join(f'<div style="page-break-after:always"><h1>測試講義 第 {i} 頁</h1><p>設 f(x)=x²−4x+1，求最小值。空間向量、內積與外積。</p></div>' for i in (1,2,3))
open('/home/claude/pdfb/test/zh.html','w',encoding='utf8').write(html)
subprocess.run(['google-chrome','--headless','--no-sandbox','--print-to-pdf=/home/claude/pdfb/test/zh.pdf','--no-pdf-header-footer','/home/claude/pdfb/test/zh.html'],capture_output=True)
