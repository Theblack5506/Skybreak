from aiohttp import web
from pathlib import Path
import secrets, time, socket, webbrowser, json, sys
sys.path.insert(0,str(Path(__file__).parent/"vendor"))
import segno, io
root=Path(__file__).parent
phones={}
pin=''
claims={}
def admitted(request):
    return not pin or secrets.compare_digest(request.query.get('code','').encode(),pin.encode())

host=None
locked=False
reserved=set()
try:
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
        s.connect(('192.0.2.1',80))
        ip=s.getsockname()[0]
except OSError:
    ip=socket.gethostbyname(socket.gethostname())
url=f'http://{ip}:8765'
viewers=set()
async def qr(request):
    code=segno.make_qr(url+('/watch' if 'watch' in request.query else ''))
    out=io.BytesIO()
    code.save(out,kind='png',scale=8,border=4)
    return web.Response(body=out.getvalue(),content_type='image/png')
async def watch(request):
    return web.FileResponse(root/'watch.html')
async def stream(request):
    sock=web.WebSocketResponse(heartbeat=15)
    await sock.prepare(request)
    if not admitted(request):
        await sock.close(code=4001)
        return sock
    viewers.add(sock)
    try:
        if host: await host.send_json(dict(viewers=len(viewers)))
        async for msg in sock:
            pass
    finally:
        viewers.discard(sock)
        if host: await host.send_json(dict(viewers=len(viewers)))
    return sock
async def page(r):
    return web.FileResponse(root/('index.html' if r.remote=='127.0.0.1' else 'pad.html'))
async def socket_handler(r):
    global host,locked,reserved,pin
    ws=web.WebSocketResponse(heartbeat=10)
    await ws.prepare(r)
    if r.remote=='127.0.0.1' and r.path=='/host':
        if host is not None:
            await ws.close()
            return ws
        host=ws
        cinema=False
        try:
            await ws.send_json(dict(url=url,ids=list(phones),viewers=len(viewers)))
            async for m in ws:
                if m.type == web.WSMsgType.BINARY:
                    for viewer in list(viewers)+(list(phones.values()) if cinema else []):
                        if not viewer.closed and len(m.data)<450000:
                            try:
                                await viewer.send_bytes(m.data)
                            except ConnectionError:
                                viewers.discard(viewer)
                    continue
                if m.type != web.WSMsgType.TEXT:
                    continue
                state=json.loads(m.data)
                if 'haptic' in state:
                    pad=phones.get(state['haptic'])
                    if pad: await pad.send_json({'pulse':state['pulse']})
                    continue
                if 'kick' in state:
                    seat=state['kick']
                    claims.pop(seat,None)
                    if seat in phones: await phones[seat].close(code=4003)
                    continue
                newpin=state.pop('pin','')
                if newpin!=pin:
                    pin=newpin
                    if pin:
                        for viewer in list(viewers): await viewer.close(code=4001)
                locked=state.get('series',False) or state['mode'] in ('fight','paused') and not state.get('warm')
                cinema=state.get('cinema',False) and state['mode']=='ready'
                reserved=set(state.get('reserved',[]))
                for pad in list(phones.values()):
                    if not pad.closed:
                        await pad.send_json(state)
        finally:
            host=None
            pin=""
            claims.clear()
            reserved.clear()
            locked=False
            for pad in list(phones.values()): await pad.close()
    else:
        token=r.query.get('token','')
        if not admitted(r):
            await ws.close(code=4001)
            return ws
        for seat,(_,expiry) in list(claims.items()):
            if seat not in phones and expiry<time.monotonic(): claims.pop(seat,None)
        i=next((n for n,(key,_) in claims.items() if token and key==token and n not in phones and n not in reserved),None)
        if i is None and not locked:
            i=next((n for n in range(2,8) if n not in phones and n not in reserved and n not in claims),None)
        if host is None or i is None:
            await ws.send_str('Room unavailable. Reload in the lobby.')
            await ws.close()
            return ws
        if len(token)==36: claims[i]=(token,float('inf'))
        phones[i]=ws
        try:
            await ws.send_str(f'PLAYER {i+1}')
            await host.send_json(dict(ids=list(phones)))
            async for m in ws:
                if host and not locked and isinstance(m.data,str) and m.data.startswith('vote:') and m.data[5:] in map(str,range(19)):
                    await host.send_json(dict(i=i,vote=int(m.data[5:])))
                elif host and not locked and isinstance(m.data,str) and m.data.startswith('name:'):
                    await host.send_json(dict(i=i,profile=m.data[5:35]))
                elif host and isinstance(m.data,str) and m.data in {str(i) for i in range(17)}:
                    await host.send_json(dict(i=i,key=int(m.data),down=True))
                elif host and isinstance(m.data,str) and m.data in {'u'+str(i) for i in range(17)}:
                    await host.send_json(dict(i=i,key=int(m.data[1:]),down=False))
        finally:
            phones.pop(i,None)
            if i in claims: claims[i]=(claims[i][0],time.monotonic()+45)
            if host: await host.send_json(dict(ids=list(phones)))
    return ws
app=web.Application()
app.router.add_get('/',page)
app.router.add_get('/join.png',qr)
app.router.add_get('/watch',watch)
app.router.add_get('/stream',stream)
async def arena_script(request):
    return web.FileResponse(root/request.match_info['script'],headers={'Content-Type':'application/javascript'})
async def battle_audio(request):
    return web.FileResponse(root/request.match_info['clip'])
app.router.add_get(r'/{clip:(?:battle|cues)\.wav}',battle_audio)
app.router.add_get(r'/{script:(?:arenas|combat|expansion|league|wild|season|party)\.js}',arena_script)
for path in ['/host','/pad']:app.router.add_get(path,socket_handler)
if __name__=='__main__':
    print('Phones:',url)
    web.run_app(app,host='0.0.0.0',port=8765,print=lambda msg:webbrowser.open('http://127.0.0.1:8765'))
