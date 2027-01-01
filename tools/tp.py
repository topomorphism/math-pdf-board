import json,base64,hashlib,sys,time,threading,http.server,functools,re,os
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/pdfb')
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='site'); H.log_message=lambda *a:None
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.wasm':'application/wasm'}
    def __init__(s,*a,**k): super().__init__(*a,directory='preview',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),S); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://localhost:{srv.server_port}/'
G={}; SN={}; CM={}; LOG=[]; NET={'on':True}
bs=lambda b: hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
def gh(route):
    r=route.request; p=r.url.replace('https://api.github.com',''); cors={'access-control-allow-origin':'*','access-control-allow-headers':'*,authorization,x-github-api-version,content-type','access-control-allow-methods':'*'}
    if not NET['on']: return route.abort()
    if r.method=='OPTIONS': return route.fulfill(status=204,headers=cors)
    J=lambda o,st=200: route.fulfill(status=st,headers={**cors,'content-type':'application/json'},body=json.dumps(o))
    if r.headers.get('authorization')!='Bearer testkey': return J({'message':'Bad credentials'},401)
    if p=='/repos/me/data': return J({'full_name':'me/data','private':True,'permissions':{'push':True},'default_branch':'main'})
    if p=='/repos/me/pub': return J({'full_name':'me/pub','private':False,'permissions':{'push':True}})
    snap=lambda d:hashlib.sha1(json.dumps({k:bs(v) for k,v in sorted(d.items())}).encode()).hexdigest()
    if p.endswith('/git/ref/heads/main'): h=snap(G); SN[h]=dict(G); return J({'object':{'sha':h}})
    if '/git/commits/' in p and r.method=='GET': return J({'tree':{'sha':p.split('/')[-1]}})
    if p.endswith('/git/trees') and r.method=='POST':
        d=json.loads(r.post_data); N=dict(SN[d['base_tree']]); B={bs(v):v for v in N.values()}
        for e in d['tree']:
            if e['sha'] is None:
                if e['path'] not in N: return J({'message':'bad path'},422)
                del N[e['path']]
            else: N[e['path']]=B[e['sha']]
        h=snap(N); SN[h]=N; return J({'sha':h},201)
    if p.endswith('/git/commits') and r.method=='POST': d=json.loads(r.post_data); CM[d['tree']]=d['parents'][0]; return J({'sha':d['tree']},201)
    if p.endswith('/git/refs/heads/main') and r.method=='PATCH':
        h=json.loads(r.post_data)['sha']
        if CM[h]!=snap(G): return J({'message':'not fast forward'},422)
        G.clear(); G.update(SN[h]); LOG.append('move'); return J({})
    if '/git/trees/' in p: return J({'tree':[{'path':k,'type':'blob','sha':bs(v),'size':len(v)} for k,v in G.items()]}) if G else J({'message':'Git Repository is empty.'},409)
    if '/git/blobs/' in p:
        for v in G.values():
            if bs(v)==p.split('/')[-1]: return route.fulfill(status=200,headers=cors,body=v)
        return J({},404)
    if '/contents/' in p and r.method=='PUT':
        from urllib.parse import unquote
        k=unquote(p.split('/contents/')[1]); d=json.loads(r.post_data); cur=bs(G[k]) if k in G else None
        if cur and d.get('sha')!=cur: return J({'message':'conflict'},409 if d.get('sha') else 422)
        G[k]=base64.b64decode(d['content']); LOG.append(k); return J({'content':{'sha':bs(G[k])}},200 if cur else 201)
    J({},404)
R=[]
def ck(n,c,x=''): R.append(bool(c)); print('OK ' if c else '!! ',n,x if not c or x else '',flush=True)
def boot(pw,**k):
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server']); c=b.new_context(**{'viewport':{'width':1280,'height':800},'device_scale_factor':1.5,**k}); c.route('https://api.github.com/**',gh); c.route(re.compile('fonts.g'),lambda r:r.abort()); c.add_init_script('window.PB_MS=1500;window.PB_RETRY=1500'); return b,c
ERR=[]
def page(c):
    p=c.new_page(); p.on('pageerror',lambda e:(ERR.append(str(e)),print('PAGEERROR',e))); p.on('console',lambda m:(ERR.append(m.text),print('CON',m.text[:300])) if m.type=='error' and 'ERR_FAILED' not in m.text and '409' not in m.text and '401' not in m.text and '422' not in m.text else None); p.goto(U); p.wait_for_selector('.top, .lock'); return p
def conn(p,key='testkey',repo='me/data'): p.fill('[name=repo]',repo); p.fill('[name=key]',key); p.click('form button[type=submit]'); p.wait_for_timeout(700)
def add(p,files,folder=''):
    p.click('.top button:has-text("加入 PDF")'); p.set_input_files('dialog input[type=file]',files)
    if folder:
        if p.locator(f'dialog select[name=dir] option[value="/{folder}"]').count(): p.select_option('dialog select[name=dir]','/'+folder)
        else: p.select_option('dialog select[name=dir]','+'); p.fill('dialog [aria-label="新資料夾的名稱"]',folder)
    p.click('dialog button[type=submit]'); p.wait_for_selector('dialog',state='detached')
def ncls(p,n): p.click('.pj-cls button:last-child'); p.fill('dialog [name=newcls]',n); p.click('dialog button[type=submit]'); p.wait_for_selector('dialog',state='detached'); p.wait_for_timeout(300)
def opn(p,n): p.click(f'.file:has-text("{n}") >> nth=0'); p.wait_for_selector('.pj .pg canvas',timeout=40000); p.wait_for_timeout(500)
def pen(p,pts):
    p.mouse.move(*pts[0]); p.mouse.down(); [p.mouse.move(*q,steps=4) for q in pts[1:]]; p.mouse.up(); p.wait_for_timeout(120)
pgbox=lambda p:p.evaluate('(()=>{const r=document.querySelector(".pg").getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()')
# 第一條筆跡在頁面上的相對位置（0~1）
rel=lambda p,i=0:p.evaluate('''i=>{const d=DRAW._,o=d.INK.d.q[i],r=document.querySelector(".pg").getBoundingClientRect(),c=d.H.cv.getBoundingClientRect(),k=c.width/d.VU();let b=d.T.board;const g=d.iBox(o);return [(c.left+g[0]*k-r.left)/r.width,(c.top+g[1]*k-r.top)/r.height,(c.left+g[2]*k-r.left)/r.width,(c.top+g[3]*k-r.top)/r.height]}''',i)
near=lambda a,b,e=.004:all(abs(x-y)<e for x,y in zip(a,b))
tool=lambda p,k:p.evaluate('k=>DRAW._.tTool(k)',k)
