import functools,http.server,socketserver,threading,pathlib,os,sys
os.environ["LD_LIBRARY_PATH"]="/workspace/pwlibs:"+os.environ.get("LD_LIBRARY_PATH","")
sys.path.insert(0,'scripts'); import sandbox_browser as sb
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path('.').resolve()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
h=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=str(ROOT)));h.daemon_threads=True
threading.Thread(target=h.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{h.server_address[1]}/index.html"
with sync_playwright() as p:
    b=sb.launch(p); pg=b.new_context(viewport={'width':1400,'height':900}).new_page()
    sb.goto(pg,url); pg.wait_for_timeout(900)
    dots=pg.evaluate("""() => [...document.querySelectorAll('#risk-map circle')].map(c => ({cx:+c.getAttribute('cx'), cy:+c.getAttribute('cy'), t:c.querySelector('title')?.textContent||''}))""")
    for d in sorted(dots, key=lambda x:(x['cy'],x['cx'])): print(round(d['cx']),round(d['cy']),d['t'])
    print('labels', pg.evaluate("""() => [...document.querySelectorAll('#risk-map text.map-label')].map(t=>t.textContent)"""))
    b.close()
