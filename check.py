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
                result=await call('Runtime.evaluate',expression="""(()=>{
                if(ws?.readyState!==1||!url)throw Error('host connection');const press=code=>{onkeydown({code});onkeyup({code})}
                draw();press('KeyW');press('Enter');if(mode!=='ready')throw Error('empty team');press('KeyW');press('KeyD');if(players[0].hero!==1)throw Error('select');press('KeyA');keys.clear();press('Enter');players[1].x=460;press('KeyF')
                for(let i=0;i<6;i++)step()
                if(players[1].damage!==9)throw Error('hit')
                for(let i=0;i<3;i++){players[1].y=820;step()}
                if(mode!=='over'||winner!=='BLUE WINS')throw Error('KO')
                ids=[2,3,4,5,6,7];press('Enter');draw();press('pad7-2');if(players[7].team!==0)throw Error('switch');press('pad7-2');press('Enter');draw();if(players.length!==8)throw Error('roster');press('pad7-2');step();if(players[7].vy>=0)throw Error('jump');for(let p of players.slice(0,7)){p.lives=1;p.y=820}step();if(winner!=='RED WINS')throw Error('winner');press('Enter');press('pad7-1');if(players[7].hero!==8)throw Error('phone select');press('pad7-0');keys.clear();press('Enter');for(let p of players){for(let heavy of [true,false]){p.heavy=heavy;for(p.attack=heavy?37:19;p.attack>0;p.attack--)fighter(p)}}draw();
                for(let p of players){press(p.k[6]);if(p.power!==360)throw Error('power '+p.i);draw()}
                reset();players[2].x=440;press('KeyF');for(let i=0;i<6;i++)step()
                if(players[2].damage)throw Error('friendly fire')
                reset();clockTicks=179;step();if(drops.length!==1)throw Error('spawn')
                let a=drops[0],p=players[0];p.x=a.x;p.y=a.floor+30;a.y=a.floor;gearStep()
                if(p.gear!==480||drops.length)throw Error('pickup')
                for(let i=0;i<3;i++){p.item=i;draw()}
                p.gear=1;step();if(p.gear)throw Error('expiry')
                ids=[];keys.clear()
                function trial(id,heavy,dist){
                 reset();mode='fight'
                 let [p,q]=players;p.hero=id%8;p.x=470;q.x=p.x+dist
                 if(id>=8){p.gear=480;p.item=id-8}
                 press(heavy?'KeyG':'KeyF')
                 const m=action(p)
                 for(let i=0;i<m.wind+10;i++){step();if(i===m.wind)draw()}
                 return q
                }
                for(let i=0;i<11;i++)for(let heavy of [false,true]){
                 let q=trial(i,heavy,60)
                 if(!q.damage)throw Error(moves[i][+heavy].name+' missed')
                }
                if(trial(5,true,100).vx>=0)throw Error('pull')
                if(!trial(3,true,-100).damage||trial(0,false,-60).damage)throw Error('area')
                if(!trial(4,false,120).damage||trial(0,false,120).damage)throw Error('bolt')
                if(trial(5,false,60).damage!==12)throw Error('twin')
                if(!trial(0,true,90).freeze)throw Error('ice')
                if(trial(8,true,60).vx<15)throw Error('bat')
                for(let id=0;id<16;id++){
                 ids=[2];reset();let [p,q,ally]=players
                 p.hero=id%8;p.damage=60;ally.damage=60;ally.x=430;q.x=id===0?415:450
                 let slot=id<8?1:2,code=p.k[6+slot]
                 press(code);let count=shots.length;press(code)
                 if(p[slots[slot]]!==delays[slot]||shots.length!==count)throw Error('timer '+id)
                 draw();for(let j=0;j<35;j++)step();draw()
                 if([0,1,3,4,5,6,8,9,10,11,12,13,14].includes(id)&&!q.damage)throw Error('miss '+id)
                 if(id===2&&p.x!==450||id===7&&!p.safe||id===15&&ally.damage!==40)throw Error('effect '+id)
                 if(ally.damage>60)throw Error('friendly damage')
                }
                ids=[];choices[0]=8;reset();draw()
                press('KeyW')
                for(let tick=1;tick<=58;tick++){
                 step();draw()
                 let v=players[0],pose=cobraJump(v)
                 if(tick===10&&pose.stretch<.99||tick===35&&pose.stretch>0||tick===58&&(!v.ground||pose.coil!==0))throw Error('cobra jump '+tick)
                }
                press('KeyW');step();press('KeyW')
                if(cobraJump(players[0]).coil!==1)throw Error('double jump')
                for(let heavy of [false,true]){
                 reset();let [p,q]=players;q.x=p.x+(heavy?200:160);press(heavy?'KeyG':'KeyF')
                 for(let i=0;i<action(p).wind;i++){step();draw()}
                 if(!q.flash||!impacts.length||!q.damage||(heavy&&q.vx>=0))throw Error('whip')
                }
                for(let i=6;i<=8;i++){
                 reset();players[1].x=490;press(players[0].k[i]);for(let j=0;j<9;j++){step();draw()}
                 if(i===6&&!players[1].poison||i===7&&players[0].y>=514||i===8&&!players[1].damage)throw Error('viper skill')
                }
                for(let i=0;i<9;i++)for(let heavy of [false,true]){
                 choices[0]=i;reset();let [p,q]=players;q.x=p.x+50
                 if(!p.bare)press('KeyB')
                 drops=[{x:p.x,y:p.y-30,floor:p.y-30,type:0,life:50}]
                 press(heavy?'KeyG':'KeyF')
                 let m=action(p)
                 for(let n=0;n<m.total;n++){step();if(n===m.wind)draw()}
                 if(!q.damage||p.gear||!p.bare)throw Error('bare '+i)
                 press('KeyB');if(p.bare)throw Error('equip')
                }
                choices[0]=3;reset();players[1].x=500;press('KeyT');step()
                if(!players[1].damage)throw Error('stomp')
                reset();players[1].x=500;press('ArrowUp');press('KeyT');step()
                if(players[1].damage)throw Error('air dodge')
                reset();press('KeyW');step();press('KeyT');step()
                if(players[0].stomping||!shots.some(a=>a.h===3))throw Error('landing stomp')
                choices[0]=0
                for(let i=0;i<5;i++){
                 mode='ready';ids=[2,3,4,5,6,7];press('Digit'+(i+1));draw();press('Enter');draw()
                 if(mapIndex!==i||players.some(p=>!ledges.some(([x,y,w])=>p.y===y&&p.x>=x&&p.x<=x+w)))throw Error('spawn '+i)
                 let [p,q]=players;p.x=stage.x-64;q.x=stage.x+55;press('KeyF')
                 for(let n=0;n<33;n++){step();draw()}
                 if(!stage.cool)throw Error('trigger '+i)
                 if(i===0&&q.y>=514||i===1&&!q.damage||i===3&&!q.slow||i===4&&!q.damage)throw Error('stage effect '+i)
                 if(i===2){
                  if(ledges.some(l=>l[4]===4)||q.y<=514)throw Error('bridge')
                  for(let j=0;j<330;j++)stageStep()
                  if(!ledges.some(l=>l[4]===4)||ledges.length!==stageLayout.length)throw Error('restore')
                 }
                }
                reset()
                for(let w=0;w<=10;w++)for(let heavy of [false,true]){
                 const p=players[0];p.held=w;p.heavy=heavy
                 for(p.attack=moves[w][+heavy].total;p.attack>0;p.attack--){
                  for(let lean of [-.55,0,.65]){
                   const pose=weaponPose(p,lean,0)
                   if(!(pose.hand>=30&&Math.cos(pose.angle)>.45&&Math.cos(pose.angle+lean)>.39))throw Error('backward swing '+w)
                  }
                  fighter(p)
                 }
                }
                ids=[];mapIndex=0;choices[0]=0;choices[1]=1;keys.clear()
                const advance=n=>{for(let j=0;j<n;j++)step()}
                reset();onkeydown({code:'KeyG'});advance(38)
                if(players[0].charge<25||active(players[0]))throw Error('hold')
                onkeyup({code:'KeyG'});step();if(!active(players[0]))throw Error('release')
                reset();players[1].x=446;press('KeyF');advance(4);press('KeyG')
                if(!players[0].heavy||!players[0].attack)throw Error('chain')
                reset();press('KeyV');step();draw()
                if(!players[0].lost||!players[0].bare)throw Error('throw')
                advance(45);let item=shots.find(a=>a.thrown)
                if(!item?.rest)throw Error('landed weapon')
                players[0].x=item.x;players[0].y=item.y+14;step()
                if(players[0].bare||players[0].lost)throw Error('retrieve')
                reset();Object.assign(players[0],{x:206,y:552,jumps:0,ground:false});press('KeyW')
                if(players[0].vy>=0||players[0].vx>=0)throw Error('wall')
                reset();press('KeyW');advance(12);onkeydown({code:'KeyE'});press('KeyG');advance(8);keys.clear()
                if(!players[0].recovered||players[0].vy>=0)throw Error('recovery')
                reset();press('KeyW');advance(10);onkeydown({code:'KeyS'});press('KeyG');advance(8);keys.clear()
                if(players[0].vy<=0)throw Error('dive')
                mode='ready';press('KeyQ');draw();press('KeyQ');press('KeyN');press('Enter');press('KeyC')
                const bx=players[1].x;advance(20);draw()
                if(!training||!boxes||players[1].x>=bx)throw Error('bot')
                press('Escape');press('Enter');reset()
                for(let i=5;i<10;i++){
                 mode='ready';press('Digit'+(i+1)%10);fill=6;reset();draw();press('Enter')
                 if(players.length!==8||mapIndex!==i)throw Error('new map')
                 for(let j=0;j<310&&mode==='fight';j++){step();if(j%45===0)draw()}
                 if(players.some(p=>!Number.isFinite(p.x+p.y)))throw Error('map physics')
                }
                ids=[];fill=0;rule=0;mapIndex=0;mode='ready';reset();press('KeyX');press('KeyZ');advance(3);draw()
                if(!warm||!players[0].style)throw Error('warm')
                press('Escape');press('Enter')
                for(let i=0;i<9;i++){
                 choices[0]=i;reset();let p=players[0];p.meter=100;press('KeyC');press('KeyT');draw()
                 if(p.form!==900||!shots.length)throw Error('transform '+i)
                 p.form=1;matchTick();if(p.form)throw Error('form timer')
                }
                for(rule=1;rule<=4;rule++){
                 reset();mode='fight';draw()
                 if(rule===1&&players[0].team===players[1].team)throw Error('ffa')
                 if(rule===2&&players[0].lives!==1)throw Error('survival')
                 if(rule===4&&!players.some(p=>p.boss))throw Error('boss')
                 advance(5)
                 if(rule===3){hill[0]=1199;players[0].x=640}
                 else for(const p of players)if(p.team!==players[0].team){p.y=900;p.lives=1}
                 step();draw()
                 if(mode!=='over'||!best)throw Error('results '+rule)
                 press('KeyR');draw();if(!playback)throw Error('replay')
                 press('Enter')
                }
                rule=0;mode='ready';choices[0]=0;reset()
                const fake={index:0,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
                Object.defineProperty(navigator,'getGamepads',{value:()=>[fake],configurable:true})
                fake.buttons[15].pressed=true;pollPads()
                if(pads.get(0)!==0||players[0].hero!==1)throw Error('gamepad join')
                fake.buttons[15].pressed=false;fake.buttons[9].pressed=true;pollPads()
                fake.buttons[2].pressed=true;pollPads()
                if(mode!=='fight'||!players[0].attack)throw Error('gamepad input')
                pads.clear();delete navigator.getGamepads;keys.clear()
                for(let size=2;size<=8;size++)for(mapIndex=0;mapIndex<19;mapIndex++){
                 fill=size-2;reset();draw()
                 if(players.length!==size)throw Error('count')
                 for(const p of players){
                  if(!ledges.some(([x,y,w])=>Math.abs(y-p.y)<1&&p.x>x&&p.x<x+w))throw Error('unsupported '+size+'/'+mapIndex)
                  if(players.some(q=>q!==p&&Math.hypot(p.x-q.x,p.y-q.y)<100))throw Error('spacing '+size+'/'+mapIndex)
                  if(Math.abs(p.x-camera.x)*camera.z>605)throw Error('camera')
                 }
                 if(size===8){
                  if(ledges.length!==arenas[mapIndex].layout.length+2)throw Error('extra platforms')
                  players[0].x=-180;players[1].x=1460;step();draw()
                  if(players[0].lives!==3||players[1].lives!==3)throw Error('old bounds')
                 }
                }
                fill=0;mapIndex=6;reset();keys.clear()
                const pilot1=players[0]
                Object.assign(pilot1,{x:460,y:342,ground:false,vy:0})
                advance(28);if(pilot1.y!==342)throw Error('gravity')
                onkeydown({code:'KeyW'});onkeydown({code:'KeyD'});advance(10);draw()
                if(pilot1.y>=342||pilot1.x<=460||pilot1.jumps!==1)throw Error('jet thrust')
                keys.clear();const beforeY=pilot1.y;advance(3)
                if(pilot1.y>=beforeY)throw Error('drift')
                Object.assign(pilot1,{x:248,y:514,vx:0,vy:0,ground:true})
                onkeydown({code:'KeyS'});advance(8);keys.clear()
                if(pilot1.y<=514)throw Error('jet down')
                mapIndex=0;mode='ready';choices[0]=0;reset();press('Tab')
                if(!dialog.open)throw Error('setup dialog')
                ui('rosterEdit').firstChild.children[1].value='Rex';ui('playnow').click()
                if(alias(0)!=='Rex')throw Error('profile')
                press('Enter');reset();players[1].x=435;press('KeyZ');step()
                if(players[1].heldBy!==0)throw Error('grab')
                press('KeyZ');if(players[1].damage!==12)throw Error('throw')
                reset();players[1].x=493;press('KeyO');press('KeyF');advance(4)
                if(!players[0].stun)throw Error('perfect parry')
                reset();players[1].hero=0;players[1].x=494;press('KeyF');press('KeyK');advance(4)
                if(!players.every(p=>p.stun))throw Error('clash')
                fill=1;reset();players[2].lives=0;press('KeyQ')
                if(players[2].lives!==1||players[0].lives!==2)throw Error('revive')
                for(let id=0;id<9;id++){
                 reset();players[0].hero=id;players[1].x=439;press('KeyQ');advance(6);draw()
                 if(!players[0].traitCD)throw Error('trait '+id)
                }
                fill=0;mapIndex=4;reset();players[0].x=220;players[0].y=394;step()
                if(players[0].x<900)throw Error('portal')
                roundTime=7300;step();if(!sudden)throw Error('sudden death')
                for(mapIndex=10;mapIndex<19;mapIndex++){
                 reset();roundTime=478;advance(10);draw()
                 if(mapIndex===11&&players[0].vx>=0)throw Error('gravity rotation')
                 if(mapIndex===12&&ledges[0][0]===ledges[0][3])throw Error('turtle')
                }
                mapIndex=0
                for(const count of [3,5,8]){
                 mode='ready';fill=count-2;tourney=true;bestOf=3;reset();press('Enter')
                 for(let n=0;n<(count-1)*2;n++){
                  if(players.length!==2)throw Error('duel')
                  players[1].lives=0;step();draw()
                  if(mode!=='over')throw Error('tournament score')
                  if(n<(count-1)*2-1)press('Enter')
                 }
                 if(!series.done||series.bracket.length!==count-1)throw Error('bracket')
                 press('Enter')
                }
                tourney=false;fill=0;bestOf=5;reset();press('Enter')
                for(let j=0;j<3;j++){players[1].lives=0;step();if(j<2)press('Enter')}
                if(!series.done)throw Error('best of five')
                press('Enter');bestOf=1;press('Enter');reset()
                for(let i=0;i<9;i++){
                 const [src,v]=players;src.hero=i;v.source=src;v.hurtAt=time;v.lives=1
                 finisher(v,600,444);finale.at-=700
                 if(!finishScene())throw Error('cinematic')
                }
                choices[0]=0;fill=1;reset()
                let [p1,p2,p3]=players;p1.ground=false
                strike(p1,p2,moves[0][0],1);strike(p3,p2,moves[0][0],1)
                if(!p2.tagCD||!p1.cancel||p1.vy!==-4)throw Error('team and air link')
                mapIndex=1;reset();let wall=barricades[0];Object.assign(players[0],{x:wall.x,y:wall.y,vx:11,stun:8});wallTick()
                if(!wall.until)throw Error('wall smash')
                roundTime=840;worldEvents();if(!storm)throw Error('storm')
                mapIndex=13;fill=6;rule=5;reset();step();draw()
                if(players.length!==8||players.some(p=>p.team)||mode!=='fight')throw Error('raid start')
                raid.hp=0;step();if(winner!=='TITAN SLAIN')throw Error('raid end')
                rule=6;mode='fight';reset();if(!players[0].boss||players.slice(1).some(p=>p.team))throw Error('juggernaut')
                fill=0;rule=7;reset()
                for(let j=0;j<3;j++){Object.assign(players[0],{x:flags[1].x,y:flags[1].y});seasonTick();Object.assign(players[0],{x:flags[0].x,y:flags[0].y});seasonTick()}
                if(ending!==0)throw Error('flags')
                rule=8;reset();players[1].y=900;step();if(!players[1].team||mode!=='over')throw Error('infection')
                mode='fight';rule=9;reset();step();if(players.some(p=>!p.gear))throw Error('roulette')
                roundTime=149;step();roundTime=239;step();draw();if(!rocks.length)throw Error('collapse')
                rule=0;mapIndex=0;fill=0;reset()
                players[1].x=players[0].x+170
                powerLock(players[0]);powerLock(players[1]);if(!duel)throw Error('duel')
                press('KeyF');if(!duel.points[duel.pair.indexOf(players[0])])throw Error('duel input')
                if(!localStorage.getItem('skybreak-season'))throw Error('save')
                showRanks();ranking.close();reset()
                for(const fighter of players){for(let i=0;i<12;i++){
                 fighter.gear=400;fighter.item=i-8;fighter.bare=false;fighter.attack=0;startMove(fighter,true);fighter.attack=action(fighter).end+2;sampleAttack(fighter);draw()
                }}
                for(let h=9;h<17;h++){
                 reset();const [p,q]=players;p.hero=h;p.name=names[h];q.x=p.x+63
                 for(const bareHand of [false,true])for(const heavy of [false,true]){
                  p.bare=bareHand;p.attack=0;startMove(p,heavy);p.attack=action(p).end+2;sampleAttack(p);draw()
                  if(!Number.isFinite(factor(p,1))||!Number.isFinite(body(p)[0][2]))throw Error('body '+h)
                 }
                 p.attack=0;for(let n=0;n<4;n++)creatureSkill(p,n)
                 step();draw();fullMap=true;theater();fullMap=false
                }
                for(rule=10;rule<=15;rule++){
                 reset();mode='fight';step();draw()
                 if(rule===12){goals[0]=2;ball.x=1200;ball.y=400}
                 else if(rule===10)roundTime=3599
                 else {players[1].lives=1;players[1].y=920}
                 step();if(mode!=='over')throw Error('mode '+rule)
                }
                rule=0;mode='ready';reset();party.confirmAll=true;press('Enter')
                if(mode!=='ready')throw Error('ready gate')
                press('KeyF');press('KeyK');press('Enter');if(mode!=='fight')throw Error('ready start')
                party.confirmAll=false
                reset();ws.close();return [mode,players[1].lives,players[1].damage]})()""",returnByValue=True)
                print(result)
                assert result['result']['value']==['fight',3,0]
                await call('Page.reload')
                await asyncio.sleep(1)
                saved=await call('Runtime.evaluate',expression="Object.keys(ranks).length>0 && track.readyState>=2 && !!cueBuffer")
                assert saved['result']['value'],saved
        finally:
            proc.terminate()
            proc.wait()
asyncio.run(check())






