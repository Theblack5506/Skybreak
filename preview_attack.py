from pathlib import Path
import asyncio,subprocess,tempfile,base64,json
from aiohttp import ClientSession
async def check():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        proc=subprocess.Popen([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless=new','--no-first-run','--enable-unsafe-swiftshader','--remote-debugging-port=9366','--user-data-dir='+folder,'about:blank'],stderr=subprocess.DEVNULL)
        try:
            async with ClientSession() as http:
                await asyncio.sleep(3)
                pages=await (await http.get('http://localhost:9366/json')).json()
                ws=await http.ws_connect(next(p['webSocketDebuggerUrl'] for p in pages if p['type']=='page'),max_msg_size=10000000)
                async def call(method,**params):
                    await ws.send_json(dict(id=1,method=method,params=params))
                    while True:
                        x=await ws.receive_json()
                        if x.get('id'):return x.get('result',x)
                        if x.get('method')=='Runtime.exceptionThrown': print(str(x)[:500])
                await call('Runtime.enable')
                await call('Page.navigate',url=Path(__file__).with_name('index.html').resolve().as_uri())
                await asyncio.sleep(1)
                result=await call('Runtime.evaluate',expression='''(()=>{
                 box(0,0,1280,720,'#343050')
                 for(let h=0;h<9;h++)for(let j=0;j<4;j++){
                  let p=players[0];p.hero=h;p.held=nativeWeapon(h);p.heavy=true
                  const m=action(p);p.attack=m.end+m.span-Math.round(j*(m.span-1)/3)
                  p.x=40+(h%3)*425+j*103;p.y=200+Math.floor(h/3)*230
                  c.save();c.translate(p.x,p.y);c.scale(.58,.58);fighter({...p,x:0,y:0});c.restore()
                  box(p.x-25,p.y,100,2,white)
                 }
                 return canvas.toDataURL()
                })()''',returnByValue=True)
                Path('chaos/poses.png').write_bytes(base64.b64decode(result['result']['value'].split(',')[1]))
        finally:
            proc.terminate()
            proc.wait()
asyncio.run(check())





