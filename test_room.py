import asyncio,server
from aiohttp.test_utils import TestClient,TestServer
async def test():
 async with TestClient(TestServer(server.app)) as client:
  js=await client.get('/arenas.js')
  assert js.status==200 and 'function stageStep' in await js.text()
  combat=await client.get('/combat.js')
  assert combat.status==200 and 'function sampleAttack' in await combat.text()
  for suffix in ('','?watch'):
   qr=await client.get('/join.png'+suffix)
   assert qr.status==200 and (await qr.read()).startswith(b'\x89PNG')
  h=await client.ws_connect('/host')
  await h.receive_json()
  stream=await client.ws_connect('/stream')
  assert (await h.receive_json())['viewers']==1
  await h.send_bytes(b'jpeg')
  assert (await stream.receive()).data==b'jpeg'
  await stream.close()
  assert (await h.receive_json())['viewers']==0
  pads=[]
  for i in range(2,8):
   p=await client.ws_connect('/pad')
   pads.append(p)
   assert await p.receive_str()==f'PLAYER {i+1}'
   assert len((await h.receive_json())['ids'])==i-1
   await p.send_str('name:Test|4')
   assert await h.receive_json()==dict(i=i,profile='Test|4')
   for key in range(17):
    for down in (True,False):
     await p.send_str(('' if down else 'u')+str(key))
     assert await h.receive_json()==dict(i=i,key=key,down=down)
  state=dict(mode='ready',roster=[dict(i=2,team='BLUE')])
  await h.send_json(state)
  for pad in pads:
   assert await pad.receive_json()==state
  extra=await client.ws_connect('/pad')
  assert 'unavailable' in await extra.receive_str()
  await pads[0].close()
  await h.receive_json()
  await h.send_json(dict(state,pin='4621'))
  for pad in pads[1:]: assert await pad.receive_json()==state
  for path in ['/pad','/stream']:
   denied=await client.ws_connect(path+'?code=1111')
   assert (await denied.receive()).data==4001
  path='/pad?code=4621&token='+'a'*36
  phone=await client.ws_connect(path)
  assert await phone.receive_str()=='PLAYER 3'
  await h.receive_json()
  await phone.send_str('vote:18')
  assert await h.receive_json()==dict(i=2,vote=18)
  await h.send_json(dict(haptic=2,pulse=20))
  assert await phone.receive_json()==dict(pulse=20)
  await h.send_json(dict(state,pin='4621',mode='fight'))
  await phone.receive_json()
  await phone.close()
  await h.receive_json()
  phone=await client.ws_connect(path)
  assert await phone.receive_str()=='PLAYER 3'
  await h.receive_json()
  await h.send_json(dict(kick=2))
  assert (await phone.receive()).data==4003
  print('Six controllers, room code, vote, haptics, reconnect and kick passed')
asyncio.run(test())

