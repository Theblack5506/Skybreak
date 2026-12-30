const modes=['Teams','Free for all','Survival','King of the Hill','Boss battle']
const forms=['Berserker','Ancient Dragon','Cosmic Overlord','Lava Titan','Kraken','Blade Predator','Thunder Leviathan','Shadow Reaper','Tri-Hydra']
const talents=['Frenzy','Firestorm','Warp','Shockwave','Undertow','Blade storm','Thunder','Soul drain','Venom spray']
let rule=0,fill=0,level=1,warm=false,roundTime=0,hill=[0,0],playback=0,historyFrames=[],best=null
const costumes=Array(8).fill(0),colors=['','#ffce58','#77ffab','#ff80da','#a18bff']
const pads=new Map()
let sound=null,muted=false
function unlock(){
 if(!sound&&window.AudioContext)sound=new AudioContext()
 if(sound?.state==='suspended')sound.resume()
}
window.addEventListener('keydown',unlock)
window.addEventListener('pointerdown',unlock)
function fx(type){
 if(!sound||muted||sound.state!=='running')return
 const [freq,duration,volume]=({swing:[1100,.12,.055],hit:[240,.18,.16],blast:[95,.58,.24],wind:[500,.8,.027],zap:[1900,.16,.045],stone:[160,.35,.13]})[type]
 const t=sound.currentTime,g=sound.createGain(),f=sound.createBiquadFilter()
 const buf=sound.createBuffer(1,Math.ceil(duration*sound.sampleRate),sound.sampleRate)
 const a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const noise=sound.createBufferSource();noise.buffer=buf
 f.type='lowpass';f.frequency.setValueAtTime(freq*5,t);f.frequency.exponentialRampToValueAtTime(freq,t+duration)
 g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 noise.connect(f).connect(g).connect(sound.destination);noise.start()
 if(type==='wind'||type==='swing')return
 const o=sound.createOscillator();o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(40,t+duration)
 o.connect(g);o.start();o.stop(t+duration)
}
function humanIds(){return [...new Set([0,1,...ids,...pads.values()])].sort((a,b)=>a-b)}
function seats(){
 const h=humanIds()
 let count=training?0:Math.min(8-h.length,rule===4?1:rule===2?Math.max(1,fill):fill)
 for(let i=2;i<8&&count;i++)if(!h.includes(i)){h.push(i);count--}
 return h
}
function configure(p){
 p.bot=!humanIds().includes(p.i)
 p.boss=false;p.form=0;p.meter=0;p.style=costumes[p.i]<=4+unlocks(p.i)?costumes[p.i]:0
 p.color=p.style===5?'#ffae41':p.style===6?'#85ffff':colors[p.style]||p.color
 p.stats={damage:0,ko:0,hits:0,attempts:0,combo:0,points:0}
 if(training||warm)return
 if(rule===1)p.team=p.i
 if(rule===2||rule===4){
  p.team=p.bot||humanIds().length===8&&p.i===7?1:0
  if(rule===4&&p.team===1){p.boss=true;p.hero=3;p.name='TITAN';p.lives=5;p.form=900}
  if(rule===2){p.lives=p.team===1?5:1}
 }
}
function teamText(p){return [1,15].includes(rule)&&!training&&!warm?'P'+(p.i+1):teamNames[p.team]}
function teamInk(p){return [1,15].includes(rule)&&!training&&!warm?p.color:teamColors[p.team]}
function earned(p,q,amount){
 if(!p||p===q||amount<=0)return
 haptic(q,45);q.source=p;q.hurtAt=time
 p.stats.damage+=amount;p.stats.combo=Math.max(p.stats.combo,p.combo)
 if(p.stats.attempts>0&&p.hitNumber!==p.stats.attempts){p.stats.hits++;p.hitNumber=p.stats.attempts}
 if(!p.form)p.meter=Math.min(100,p.meter+amount*1.3)
 if(!q.form)q.meter=Math.min(100,q.meter+amount*.5)
 if(p.form&&p.hero===7)p.damage=Math.max(0,p.damage-4)
}
function transform(p){
 if(p.meter<100||p.form)return
 cue(3+[0,0,1,0,1,2,1,1,2][p.hero%9],.68+p.hero*.085);p.form=900;p.meter=0;p.power=p.skill=p.ult=0
 burst(p.x,p.y-45,p.color,35);fx('blast');syncRoom()
}
function awakened(p){
 if(p.power||p.attack)return
 p.power=120
 const h=p.hero
 if(h===2){p.x=Math.max(100-wing,Math.min(1180+wing,p.x+p.d*190));p.safe=25}
 if(h===0)p.dash=13
 for(let n=-2;n<=2;n++){
  const radius=[32,19,48,36,28,14,25,31,16][h]
  const speed=[13,10,5,9,7,16,8,6,12][h]
  shots.push({owner:p,x:p.x,y:p.y-38,r:radius,vx:speed*p.d,vy:n*(h===3?.4:2.6),h,b:p.color,life:24,seen:new Set(),awakened:true})
 }
 fx('zap')
}
function formScale(p){return p.boss?1.6:p.form?1.22:1}
function silhouette(p,t){
 const b=p.color,h=p.hero
 if(p.form){
  evolveArt(p,t)
  if(h===7){poly('#332247',-33,-23,-25,-87,0,-115,28,-87,35,-23,0,-8)}
  if(h===3)for(let j=0;j<4;j++)poly('#c2d7ef',-27,-30-j*12,-41,-42-j*12,-11,-41-j*12)
  if(h===5)for(const d of [-1,1])poly('#daff78',0,-15,d*54,-76,d*36,-24)
  if(h===0)for(let i=0;i<5;i++)poly('#aaffff',-8,-66-i*3,-21-i*6,-99+4*i,14,-71)
  dot(0,-45,54+4*Math.sin(t*.11),b+'33')
  for(let j=0;j<9;j++)dot(Math.sin(t*.05+j*4)*48,-(t+j*12)%106,2+j%3,b)
  if(h===8)for(let d of [-1,1]){
   const x=d*36,y=-77+Math.sin(t*.1+d)*8
   limb(0,-18,x,y,17,'#267b65');dot(x,y,17,b);dot(x+6,y-2,5,ink)
   poly(white,x+4,y+8,x+8,y+21,x+11,y+8)
  }
  if(h===4)for(let i=-3;i<=3;i++)limb(0,-25,i*17,-54+Math.sin(t*.07+i)*34,10,b)
  if(h===2||h===7)for(let i=0;i<5;i++)dot(Math.cos(t*.06+i*1.26)*44,-63+Math.sin(t*.06+i*1.26)*37,6,b)
  if(h===0||h===3||h===5)for(let i=0;i<5;i++)poly(b,-18,-20-i*10,-55-i*2,-36-i*12,-17,-39-i*9)
  if(h===1||h===6)for(let d of [-1,1])poly(b,0,-30,86*d,-105+Math.sin(t*.13)*16,64*d,-25,42*d,-48)
 }
}
function crown(p,t){
 const b=p.color
 if(p.style===1||p.boss)poly('#ffd16a',-17,-19,-22,-39,-7,-29,0,-43,8,-29,21,-39,17,-19)
 if(p.style===2)for(let d of [-1,1])limb(12*d,-12,25*d,-33,6,'#e6ffe4')
 if(p.style===3)limb(-19,-3,21,-6,6,'#fb66ca')
 if(p.style===4){dot(-18,-4,9,b);limb(-21,-4,-21,9,5,white);dot(-21,10,4,b)}
 if(p.stun)for(let d of [-1,1])limb(4,-3,4+d*6,2,3,ink)
 else if(p.attack)limb(-8,-12,6,-8,3,ink)
}
function cpu(p){
 for(const key of p.k)keys.delete(key)
 if(!p.lives||p.stun||p.heldBy!=null)return
 const q=raidOn()?raid:players.filter(a=>a.lives&&a.team!==p.team).sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0]
 if(!q)return
 const dx=q.x-p.x,goal=p.y>535?640:[11,12].includes(rule)?ball.x:rule===3?hillX():rule===7?flags[flags[1-p.team].carrier===p?p.team:1-p.team].x:q.x
 if(Math.abs(goal-p.x)>56)keys.add(p.k[goal>p.x?1:0])
 if([6,10].includes(mapIndex))pilot(p,q)
 else if((p.y>530||p.y-q.y>95||mapIndex===2&&stage.age>=24&&stage.age<324&&Math.abs(p.x-640)<175)&&p.jumps&&p.vy>=0){p.vy=-14;p.ground=false;p.jumps--}
 if(p.form===0&&p.meter>=100)transform(p)
 if(p.attack||p.dash||p.heldBy!=null)return
 if(p.holding!=null){grapple(p);return}
 if(level===2&&Math.abs(dx)<65&&time%91===0)grapple(p)
 if(level&&!p.traitCD&&time%251===0)assist(p)
 p.d=Math.sign(dx)||p.d
 if(!p.power&&level&&Math.abs(dx)<300&&(time+p.i*7)%69===0){p.stats.attempts++;cast(p)}
 if(Math.abs(dx)<118&&(time+p.i*7)%[46,25,13][level]===0)startMove(p,Math.random()<.4)
 if(level===2&&q.attack&&!p.cool&&Math.abs(dx)<95&&time%8===0){p.dash=9;p.cool=60}
}
function matchTick(){
 roundTime++
 if(roundTime%500===5)fx('wind')
 for(const p of players){
  if(p.form&&!p.boss&&!--p.form)syncRoom()
  if(warm||training)p.meter=100
  if(p.bot)cpu(p)
 }
 if(rule===3&&!warm&&!training){
  const inside=players.filter(p=>p.lives&&Math.abs(p.x-hillX())<110&&Math.abs(p.y-514)<80)
  if(inside.length&&inside.every(p=>p.team===inside[0].team)){
   hill[inside[0].team]++;for(const p of inside)p.stats.points++
  }
 }
}
function finishMatch(alive){
 if(training||warm)return false
 const hillTeam=hill.findIndex(v=>v>=1200)
 if((raidOn()||rule===7||rule===12)&&ending===null)return false
 if(ending===null&&hillTeam<0&&new Set(alive.map(p=>p.team)).size>1)return false
 winner=raidOn()?(ending?'RAID FAILED':'TITAN SLAIN'):ending!==null?teamNames[ending]+' WINS':rule===8?(alive[0]?.team?'INFECTED WIN':'SURVIVORS WIN'):hillTeam>=0?teamNames[hillTeam]+' WINS':!alive.length?'DRAW':rule===4?(alive[0].boss?'TITAN WINS':'BOSS DEFEATED'):rule===2?(alive[0].team===1?'SWARM WINS':'SURVIVED'):teamText(alive[0])+' WINS'
 const score=p=>p.stats.ko*100+p.stats.damage+p.stats.points/6
 best=players.slice().sort((a,b)=>score(b)-score(a))[0]
 const side=ending??(hillTeam>=0?hillTeam:alive[0]?.team)
 saveRanks(side)
 if(series?.duel&&alive.length)winner=alias(alive[0].i)+' WINS'
 seriesResult(side);mode='over';syncRoom();return true
}
function record(){
 if(training||warm)return
 historyFrames.push({time,roundTime,stage:{...stage},ledges:ledges.map(l=>l.slice()),hazards:hazards.map(a=>({...a})),water,shots:shots.map(a=>({...a})),drops:drops.map(a=>({...a})),actors:players.filter(p=>p.lives).map(p=>({...p,trail:[],zones:[],targets:null})),sparks:dust.slice(-30).map(a=>({...a}))})
 if(historyFrames.length>125)historyFrames.shift()
}
function results(){
 if(playback){
  const frame=(bestClip.length?bestClip:historyFrames)[Math.floor((performance.now()-playback)*.022)]
  if(frame){
   const saved=[time,roundTime,stage,ledges,hazards,water,shots,drops]
   ;({time,roundTime,stage,ledges,hazards,water,shots,drops}=frame)
   backdrop();c.save();c.translate(640,365);const zoom=Math.min(1,1190/(1140+2*wing));c.rotate(.065*Math.sin(Math.PI*(performance.now()-playback)/5700));c.scale(zoom,zoom);c.translate(-640,-365);scenery();stageArt();dangerArt();drawGear();for(const p of frame.actors)fighter(p)
   for(const a of frame.sparks)dot(a.x,a.y,3,a.color)
   c.restore();label('SLOW MOTION    /    R TO EXIT',640,65,21);[time,roundTime,stage,ledges,hazards,water,shots,drops]=saved;return
  }
  playback=0
 }
 box(0,0,1280,720,'#131026')
 label(winner,640,70,40,'#ffe594')
 label('MVP   '+alias(best.i)+'   '+best.name,640,112,22,best.color)
 const heads=['FIGHTER','DAMAGE','KOs','ACCURACY','BEST COMBO','HILL']
 heads.forEach((h,i)=>label(h,165+i*184,176,16,'#96aed3'))
 players.forEach((p,j)=>{
  const s=p.stats,y=211+j*46
  box(70,y-25,1140,39,j%2?'#241f40':'#1c1936')
  ;[alias(p.i),s.damage,s.ko,Math.round(100*s.hits/Math.max(s.attempts,1))+'%',s.combo,Math.floor(s.points/60)+'s'].forEach((v,i)=>label(v,165+i*184,y,18,p.color))
 })
 celebrate(best);medalArt()
 scoreboard()
 label('R   Best KO         ENTER   '+(series&&!series.done?'Next round':'Lobby'),660,653,21)
 if(series&&!series.done)label('ESC    End series',660,688,15)
}
function lobbyInput(code){
 if(code==='KeyI'){rule=(rule+1)%modes.length;tourney=false}
 else if(code==='KeyO')fill=(fill+1)%7
 else if(code==='KeyL')level=(level+1)%3
 else if(code==='KeyZ'){training=boxes=false;warm=true;mode='fight';keys.clear()}
 else return false
 reset();syncRoom();return true
}
function pollPads(){
 if(dialog.open||!navigator.getGamepads)return
 for(const pad of navigator.getGamepads()){
  if(!pad||pad.mapping!=='standard')continue
  if(!pads.has(pad.index)){
   if(mode!=='ready'||!pad.buttons.some(b=>b.pressed))continue
   const slot=[0,1,2,3,4,5,6,7].find(i=>!ids.includes(i)&&![...pads.values()].includes(i))
   if(slot===undefined)continue
   pads.set(pad.index,slot);reset();syncRoom()
  }
  const seat=pads.get(pad.index),p=players.find(x=>x.i===seat)
  if(!p){if(pad.buttons[9]?.pressed&&mode==="over")onkeydown({code:"Enter"});continue}
  const state=[14,15,0,2,3,1,4,5,7,10,13,12,6,11,8,9].map(i=>!!pad.buttons[i]?.pressed)
  state[0]||=pad.axes[0]<-.45;state[1]||=pad.axes[0]>.45
  state[10]||=pad.axes[1]>.55;state[11]||=pad.axes[1]<-.55
  state.push(state[3]&&state[4],state[6]&&state[7])
  if(state[16])state[3]=state[4]=false
  if(state[17])state[6]=state[7]=false
  const before=pads['last'+pad.index]||[]
  state.forEach((v,i)=>{
   if(v===!!before[i])return
   const code=i===15?'Enter':p.k[i>15?i-1:i]
   if(v){unlock();onkeydown({code,controller:true})}else keys.delete(code)
  })
  pads['last'+pad.index]=state
 }
}
window.addEventListener('gamepaddisconnected',e=>{
 const slot=pads.get(e.gamepad.index)
 players.find(p=>p.i===slot)?.k.forEach(k=>keys.delete(k))
 pads.delete(e.gamepad.index);delete pads['last'+e.gamepad.index]
 if(mode==='ready'){reset();syncRoom()}
})
function details(p,t){
 const h=p.hero,b=p.color
 // Small facial accents stay attached to the head joint.
 if(h===0){
  poly('#20304a',-20,-25,-10,-17,-16,-11);poly(white,-20,-3,-29,3,-15,4,-26,10,-9,11)
  limb(8,8,21,7,2,ink);poly(white,17,7,19,14,21,7)
 }else if(h===1){
  for(let j=0;j<3;j++)dot(-13+j*6,3+j%2*4,2,'#632039')
  if(p.attack)poly('#ff9b36',26,9,40,2,35,10,45,15,26,13)
 }else if(h===2){
  c.beginPath();c.ellipse(0,-27,30,6,Math.sin(t*.08)*.2,0,7);c.strokeStyle='#e4ff89';c.lineWidth=2;c.stroke()
  dot(-4,-11,3,white)
 }else if(h===3){
  for(let i=0;i<3;i++)poly(b,-20+i*9,-15,-26+i*9,-28,-11+i*9,-19)
  limb(-10,2,-1,8,2,'#8fdb86');limb(-14,5,-5,11,2,'#8fdb86')
 }else if(h===4){
  for(let i=0;i<3;i++)dot(-8+i*7,-17-i%2*6,2,white)
 }else if(h===5){
  for(let i of [-1,1])limb(i*5,4,i*(12+Math.sin(t*.18)*3),12,3,'#bde77b')
 }else if(h===6){
  for(let i of [-1,1])for(let j=0;j<3;j++)dot(i*(19+j*4),-10-j*2,1.6,white)
 }else if(h===7){
  for(let j=0;j<3;j++)dot(-25-j*5,-14+8*Math.sin(j+t*.1),4-j,b+'aa')
 }else{
  for(let j=0;j<3;j++)poly(b,-16+j*6,-9,-13+j*6,-14,-10+j*6,-9)
 }
}
function celebrate(p){
 const defeated=players.find(q=>q!==p&&!q.lives)
 if(defeated){
  c.save();c.translate(1100,682);c.rotate(-.38)
  fighter({...defeated,x:0,y:0,attack:0,stun:10,d:-1,bare:true,ground:true,flash:0,safe:0,land:5});c.restore()
  label('OUT',1100,575,15,defeated.color)
 }
 const t=performance.now()*.005
 c.save();c.translate(190,694-Math.abs(Math.sin(t*(1+p.hero%4)))*12);c.rotate(Math.sin(t*2+p.hero)*.12)
 fighter({...p,x:0,y:-Math.abs(Math.sin(t))*9,d:1,attack:0,stun:0,flash:0,safe:0,bare:true,ground:true,land:0,celebrate:t})
 c.restore()
}
function animateVictory(p){
 const t=p.celebrate
 if(!t)return
 const sign=p.style%2?-1:1
 for(const d of [-1,1]){
  const x=d*23,y=-9-Math.sin(t)*3
  const end=d===sign||p.style===2?-49:-7
  limb(8*d,-15,x,y,11,ink);limb(x,y,d*32,end,10,p.color);dot(d*32,end,7,white)
 }
}
function oval(x,y,rx,ry,b,angle=0){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=b;c.fill()
}
function anatomy(p,t,run,stride){
 const b=p.color,h=p.hero,wave=Math.sin(t*.105)
 if(h===0){
  c.save();c.translate(-12,-23);c.rotate(.14*wave+stride*run*.22)
  poly(ink,0,9,-32,13,-54,1,-70,-27,-44,-19,-24,-25,-13,-11,0,-9)
  poly(b,0,5,-34,8,-50,-2,-65,-22,-45,-15,-25,-20,-12,-7)
  poly(white,-65,-22,-44,-15,-35,-17,-44,-8,-32,2,-51,-3)
  c.restore()
 }else if(h===1){
  for(let d of [-1,1]){
   c.save();c.translate(-11,-38);c.scale(d===1?.62:1,1);c.rotate(.19*wave+(d===1?.37:0))
   const tip=-51+wave*16
   c.beginPath();c.moveTo(0,4);c.lineTo(-36,-37);c.lineTo(-72,tip)
   c.quadraticCurveTo(-55,-20,-77,8);c.quadraticCurveTo(-54,-8,-49,13)
   c.quadraticCurveTo(-26,-4,-22,15);c.closePath();c.fillStyle=ink;c.fill()
   poly('#b33942',-8,2,-35,-31,-65,tip+6,-66,-2,-51,-10,-45,4,-29,-9,-22,7)
   for(const [x,y] of [[-71,tip],[-49,9],[-22,9]])limb(-35,-34,x,y,3,b)
   limb(-35,-34,-4,5,5,b);poly(white,-40,-34,-32,-44,-31,-29);c.restore()
  }
 }else if(h===2){
  c.save();c.translate(0,-14+wave*3)
  oval(0,6,38,11,ink);oval(0,1,37,9,b);oval(0,-2,26,6,'#5a4fa0')
  for(let j=-2;j<=2;j++)dot(j*13,5,2.8,white)
  for(let j of [-1,1])poly('#77fff299',j*24,9,j*13,9,j*17,17+wave*4)
  c.restore()
 }else if(h===3){
  c.save();c.translate(-5,-26);c.rotate(.13*stride*run+.05*wave)
  poly('#184436',9,-22,-30,-15,-56,-7,-93,-33,-70,0,-36,16,14,13)
  poly('#4e9261',0,-16,-32,-10,-54,-4,-86,-25,-62,2,-34,10,0,6)
  for(let i=0;i<5;i++)poly(b,-10-i*10,-15+i*2,-22-i*10,-29+i*4,-25-i*10,-11+i*2)
  c.restore()
 }else if(h===4){
  for(let j=-3;j<=3;j++){
   let x=j*4,y=-33
   for(let i=1;i<=8;i++){
    const u=i/8,nx=j*4+j*u*9+u*10*Math.sin(t*.12+j+u*4),ny=-33+u*(27-3*Math.abs(j))+5*u*Math.sin(j+t*.1)
    limb(x,y,nx,ny,13-i,ink);limb(x,y,nx,ny,10-i,b)
    if(i%2===0)dot(nx,ny+1.5,1.2,white)
    x=nx;y=ny
   }
  }
 }else if(h===5){
  for(let j of [-1,1]){
   c.save();c.translate(-11,-29);c.rotate(.12*wave+j*.17)
   oval(-20,-8,28,8,j===1?b:'#569653',.41)
   limb(0,0,-35,-26,5,ink);poly(b,-38,-29,-50,2,-32,-8,-29,-22)
   c.restore()
  }
 }else if(h===6){
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   const y=-42-15*wave
   c.beginPath();c.moveTo(0,-53);c.quadraticCurveTo(37,-45,78,y)
   c.quadraticCurveTo(42,-11,0,-8);c.closePath();c.fillStyle=b;c.fill()
   poly('#274b79',14,-43,65,y+3,14,-20)
   for(let i=0;i<3;i++)dot(21+i*10,-33-i*wave*3,2.8,white)
   c.restore()
  }
  limb(-8,-16,-52,-6+wave*5,5,ink);limb(-52,-6+wave*5,-85,-15+wave*10,3,b)
 }else if(h===7){
  c.beginPath();c.moveTo(-21,-52);c.lineTo(20,-49);c.quadraticCurveTo(31,-24,14,-10)
  for(let j=1;j>=-2;j--)c.quadraticCurveTo(j*12,-23,j*14-6,-4+wave*4)
  c.quadraticCurveTo(-20,-28,-21,-52);c.fillStyle=b;c.fill()
  for(let j=0;j<4;j++)dot(-34-j*8,-17+Math.cos(t*.1+j)*10,5-j,b+'aa')
 }
}
function chest(p,b,t){
 const h=p.hero
 if(h===0){
  poly(ink,-23,-20,17,-22,14,11,-16,11)
  poly(white,-28,-23,-16,-22,-7,-28,17,-21,9,-7,-1,5,-9,-6,-19,-1,-17,-13,-28,-9)
  dot(1,-11,5,b)
 }else if(h===1||h===3){
  oval(-3,-7,h===3?24:19,21,h===3?'#428455':'#8a3346')
  oval(5,-6,12,17,'#ffce88')
  for(let j=0;j<3;j++)limb(-4,-13+7*j,14,-11+7*j,2,'#b6734e')
 }else if(h===2){
  oval(0,-8,17,15,'#61569d');oval(0,-7,12,8,ink);dot(0,-7,5,b)
 }else if(h===4){
  oval(-1,-9,22,16,b);oval(-1,-13,20,8,ink)
 }else if(h===5){
  for(let j=0;j<3;j++){oval(0,-14+9*j,14-j*2,8,ink);oval(1,-15+9*j,11-j*2,5,b)}
 }else if(h===6){
  oval(0,-8,19,16,ink);poly(white,-14,-14,0,3,14,-14,0,-8)
 }else{
  poly(ink,-20,-20,21,-20,16,4,5,0,-6,9,-15,2)
  dot(0,-8,7,b);dot(3,-11,5,ink)
 }
}
