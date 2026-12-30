from pathlib import Path
import asyncio,subprocess,tempfile,base64,json
from aiohttp import ClientSession
from aiohttp.test_utils import TestServer
import server
async def check():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        proc=subprocess.Popen([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless=new','--no-first-run','--enable-unsafe-swiftshader','--remote-debugging-port=9366','--user-data-dir='+folder,'about:blank'],stderr=subprocess.DEVNULL)
        try:
            async with TestServer(server.app) as game, ClientSession() as http:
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
                await call('Page.navigate',url=str(game.make_url('/')))
                await asyncio.sleep(1)
                await call('Runtime.evaluate',expression="chooseArena(6)")
                async with http.ws_connect(str(game.make_url('/pad'))) as pad:
                    assert await pad.receive_str()=='PLAYER 3'
                    state=await pad.receive_json(timeout=4)
                    assert state['arena']['name']=='Orbit Lab'
                    await pad.send_str('{"mapIndex":0}')
                    await pad.send_str('1')
                    assert (await pad.receive_json(timeout=4))['arena']==state['arena']
                    await call('Runtime.evaluate',expression="onkeydown({code:'Digit1',controller:true});onkeydown({code:'BracketRight'})")
                    latest=await pad.receive_json(timeout=4)
                    assert latest['arena']['name']=='Skyfall City' and latest['arena']['src']!=state['arena']['src']
                await asyncio.sleep(.2)
                html=Path('chaos/pad.html').read_text('utf8').replace('location.host', 'parent.location.host')
                await call('Runtime.evaluate',expression="window.mobile=document.createElement('iframe');mobile.width=390;mobile.height=780;mobile.srcdoc="+json.dumps(html)+";document.body.append(mobile)")
                await asyncio.sleep(.7)
                for index in range(19):
                    result=await call('Runtime.evaluate',expression=f"chooseArena({index});arenaPreview().info.name")
                    await asyncio.sleep(.15)
                    screen=await call('Runtime.evaluate',expression="mobile.contentDocument.querySelector('#pick strong').textContent")
                    assert screen['result']['value']==result['result']['value'],(screen,result)
                ready=await call('Runtime.evaluate',expression="mobile.contentDocument.querySelector('#pick img').naturalWidth")
                assert ready['result']['value']==512,ready
                await call('Runtime.evaluate',expression="onkeydown({code:'Space'})")
                await asyncio.sleep(1)
                live=await call('Runtime.evaluate',expression="mobile.contentDocument.querySelector('#cinema').naturalWidth")
                assert live['result']['value']==1280,live
                await call('Runtime.evaluate',expression="onkeydown({code:'Space'})")
                await call('Runtime.evaluate',expression='mobile.remove()')
                await asyncio.sleep(.3)
                async with http.ws_connect(str(game.make_url('/stream'))) as guest:
                    jpg=await guest.receive(timeout=5)
                    assert jpg.data[:2]==bytes([255,216])
                await call('Emulation.setDeviceMetricsOverride',width=1280,height=720,deviceScaleFactor=1,mobile=False)
                await call('Runtime.evaluate',expression='fill=6;reset();editSetup();ui("cup").click()')
                await asyncio.sleep(.3)
                images=await call('Runtime.evaluate',expression='[...dialog.querySelectorAll("img")].every(i=>i.naturalWidth>100)')
                assert images['result']['value']
                screen=await call('Page.captureScreenshot',format='png')
                Path('chaos/setup-preview.png').write_bytes(base64.b64decode(screen['data']))
                await call('Runtime.evaluate',expression='dialog.close()')
                for name,setup in [('lobby',"fill=6;mapIndex=8;reset()"),('party',"choices.splice(0,8,9,10,11,12,13,14,15,16);mapPage=1;mapIndex=15;reset()"),('battle',"choices.splice(0,8,0,1,2,3,4,5,6,7);mapPage=0;"+"mapIndex=5;mode='fight';reset();players.forEach(p=>{p.form=900});step()"),('orbit',"mapIndex=6;reset();keys.add('KeyW');keys.add('ArrowUp');for(let j=0;j<23;j++)step();keys.clear()"),('raid',"mapIndex=13;rule=5;reset();roundTime=160;step()"),('summary',"rule=0;reset();"+"players.slice(1).forEach(p=>p.lives=0);step()")]:
                    result=await call('Runtime.evaluate',expression=setup+';draw();canvas.toDataURL()',returnByValue=True)
                    Path('chaos/'+name+'-preview.png').write_bytes(base64.b64decode(result['result']['value'].split(',')[1]))
                sheet=await call('Runtime.evaluate',expression='''(()=>{
                  const sheet=document.createElement('canvas')
                  sheet.width=1200;sheet.height=3380
                  const ctx=sheet.getContext('2d')
                  mode='fight';fill=6
                  for(mapIndex=0;mapIndex<19;mapIndex++){
                   reset();roundTime=140;mapTick();draw()
                   ctx.drawImage(canvas,mapIndex%2*600,Math.floor(mapIndex/2)*338,600,338)
                  }
                  mapIndex=0;return sheet.toDataURL()
                })()''',returnByValue=True)
                Path('chaos/arena-lineup.png').write_bytes(base64.b64decode(sheet['result']['value'].split(',')[1]))
                await call('Runtime.evaluate',expression='ws.close()')
        finally:
            proc.terminate()
            proc.wait()
asyncio.run(check())






