// Strength, speed, defense and agility. Five is neutral.
const attributes=[[5,8,5,7],[8,4,6,5],[5,7,4,8],[9,3,9,3],[6,4,6,7],[5,8,3,9],[4,7,4,9],[4,6,5,8],[6,6,5,7]]
const factor=(p,i)=>1+(attributes[p.hero][i]-5)*.045
let training=false,boxes=false,botMode=0,slowFrames=0,koEffects=[]
let camera={x:640,y:360,z:1}
const probe=document.createElement('canvas').getContext('2d')
probe.canvas.width=probe.canvas.height=1
let tracing=null
// Record capsules in world space before camera zoom, including the arm and body transforms.
function trace(x,y,u,v,r){
 if(!tracing)return
 const m=c.getTransform()
 tracing.push({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f,u:m.a*u+m.c*v+m.e,v:m.b*u+m.d*v+m.f,r})
}
function contact(a,x,y,r){
 const dx=a.u-a.x,dy=a.v-a.y
 const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<=a.r+r
}
function sampleAttack(p){
 p.zones=[]
 if(!active(p)||ranged.includes(action(p).kind))return
 const saved=c
 tracing=p.zones;c=probe
 try{fighter(p)}finally{c=saved;tracing=null}
 const k=action(p).kind
 if(['spin','sweep','slam'].includes(k)){
  const r=range(p)
  p.zones.push({x:p.x-r,y:p.y-27,u:p.x+r,v:p.y-27,r:k==='slam'?22:32})
 }
}
function body(p){
 const size=formScale(p)*[1,1.1,.9,1.17,1,.95,1,1,.95,1.2,.94,1,1,.98,1.09,.9,1.14][p.hero]
 return [[p.x,p.y-24*formScale(p),18*size],[p.x+p.d*(p.dash?25:0),p.y-58*formScale(p),22*size]]
}
function connects(p,q){
 return p.zones.some(a=>body(q).some(b=>contact(a,...b)))
}
function startMove(p,heavy){
 const horizontal=Number(keys.has(p.k[1]))-Number(keys.has(p.k[0]))
 if(horizontal)p.d=horizontal
 p.aim=keys.has(p.k[10])?'down':keys.has(p.k[11])?'up':horizontal?'side':'neutral'
 p.air=!p.ground
 if(p.air&&heavy&&p.aim==='up'&&p.recovered)return
 haptic(p,18);p.stats.attempts++;fx("swing");cue(equipped(p)===11?2:heavy?1:0,.8+(equipped(p)+1)*.045);p.charge=0;p.heavy=heavy;p.held=equipped(p);p.attack=action(p).total
 p.targets=new Set();p.safe=0;p.cancel=0
}
function moveTick(p){
 if(p.cancel)p.cancel--
 if(p.comboTime&&! --p.comboTime)p.combo=0
 if(p.wallLock)p.wallLock--
 if(p.parry)p.parry--
 if(p.throwPose)p.throwPose--
 if(!p.attack)return
 const m=action(p)
 if(p.heavy&&p.ground&&keys.has(p.k[4])&&p.attack===m.end+m.span+1&&p.charge<60){
  p.attack++;p.charge++
 }
 if(p.attack!==m.end+m.span+1)return
 if(p.aim==='side')p.vx=p.d*(p.air?12:9)
 if(p.air&&p.aim==='down'){p.vy=p.heavy?19:10;p.vx*=.5}
 if(p.air&&p.aim==='up'&&p.heavy){p.vy=-17;p.recovered=true}
}
function wallJump(p){
 if(p.ground||p.wallLock)return false
 for(const [x,y,w] of ledges)for(const side of [-1,1]){
  const edge=side<0?x:x+w
  if((p.x-edge)*side>=0&&Math.abs(p.x-edge)<32&&p.y>y&&p.y<y+102){
   p.vy=-15;p.vx=side*13;p.d=side;p.wallLock=16;p.jumps=1;p.recovered=false
   burst(edge,p.y-15,p.color,10);return true
  }
 }
 return false
}
function toss(p){
 if(p.bare||p.attack||p.lost)return
 const w=equipped(p)
 p.stats.attempts++;p.lost=true;p.bare=true;p.throwPose=14;p.safe=0
 shots.push({x:p.x+25*p.d,y:p.y-40,vx:p.d*13,vy:keys.has(p.k[11])?-10:keys.has(p.k[10])?6:-4,
  owner:p,stock:p.stock,w,gear:p.gear,r:17,b:p.color,life:130,seen:new Set(),thrown:true})
 p.gear=0;syncRoom()
}
function returnWeapon(a){
 const p=a.owner
 if(!p.lost)return
 p.lost=false;p.bare=false;p.gear=a.gear;p.item=a.w-8
 burst(p.x,p.y-36,p.color,8);syncRoom()
}
function thrownTick(a){
 if(!a.owner.lost||a.owner.stock!==a.stock){a.life=0;return}
 if(a.rest){
  if(Math.hypot(a.owner.x-a.x,a.owner.y-28-a.y)<49||a.life<=2){returnWeapon(a);a.life=0}
  return
 }
 if(mapIndex!==6)a.vy+=.48
 for(const [x,y,w] of ledges)if(a.x>x&&a.x<x+w&&a.y+14<=y&&a.y+14+a.vy>=y){
  a.y=y-14;a.rest=true;a.vx=a.vy=0;a.life=300;break
 }
 if(a.y>745||a.x<leftKO+20||a.x>rightKO-20||a.life<=2){returnWeapon(a);a.life=0}
}
function botTick(){
 if(!training)return
 const [q,p]=players
 for(const key of p.k)keys.delete(key)
 if(!botMode||p.stun)return
 const dist=q.x-p.x
 if(Math.abs(dist)>62)keys.add(p.k[dist>0?1:0])
 if([6,10].includes(mapIndex))pilot(p,q)
 else if(p.y>535&&p.jumps){p.vy=-14;p.jumps--}
 if(time%32===0&&Math.abs(dist)<125&&!p.attack){p.d=Math.sign(dist)||1;startMove(p,time%96===0)}
}
function knockout(p){
 for(let j=0;j<effects[p.i];j++)burst(Math.max(50,Math.min(1230,p.x)),Math.max(130,Math.min(580,p.y)),[p.color,'#ffd761','#8d93ff'][j],32)
 const x=Math.max(30-wing,Math.min(1250+wing,p.x)),y=Math.max(70,Math.min(600,p.y))
 finisher(p,x,y)
}
function worldCamera(){
 const live=players.filter(p=>p.lives)
 if(live.length){
  const xs=live.map(p=>p.x),ys=live.map(p=>p.y-58)
  const min=Math.min(...xs),max=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  const z=Math.max(.4,Math.min(1.32,1190/(max-min+315),470/(bottom-top+210)))
  camera.z=Math.min(z,camera.z+(z-camera.z)*.075)
  if(focus&&live.length<=4){
   camera.x+=(focus.x-camera.x)*.045;camera.y+=(focus.y-camera.y)*.045
   camera.z=Math.min(camera.z+.009,1200/(max-min+260),495/(bottom-top+200),1.45)
  }
  camera.x+=((min+max)/2-camera.x)*.09
  const half=595/camera.z-125
  camera.x=Math.max(max-half,Math.min(min+half,camera.x))
  camera.y+=((top+bottom)/2-15-camera.y)*.09
  if([6,10,11].includes(mapIndex)){
   const halfHeight=226/camera.z-75
   camera.y=Math.max(bottom-halfHeight,Math.min(top+halfHeight,camera.y))
  }
 }
 c.translate(640,374);c.scale(camera.z,camera.z);c.translate(-camera.x,-camera.y)
}
function overlays(p){
 if(boxes){
  for(const b of body(p))dot(...b,'#52ff9f66')
  if(p.attack)for(const a of p.zones)limb(a.x,a.y,a.u,a.v,a.r*2,'#ff386faa')
 }
 if(p.charge&&p.attack&&!active(p)&&p.attack>action(p).end){
  box(p.x-32,p.y-110,64,6,ink);box(p.x-32,p.y-110,64*p.charge/60,6,'#ffdb63')
 }
 if(p.combo>1)label(p.combo+' HIT',p.x,p.y-154,18,'#ffe390')
 if(p.parry)dot(p.x,p.y-40,48,'#ffee9077')
}
function finishFX(){
 const now=performance.now()
 koEffects=koEffects.filter(a=>now-a.at<850)
 for(const a of koEffects){
  const t=(now-a.at)/850
  c.save();c.globalAlpha=1-t;c.translate(a.x,a.y)
  finisherArt(a,t)
  label(a.name+' KO',0,0,32);c.restore()
 }
}
function guide(){
 box(60,27,1160,666,'#100e24fc')
 label('COMBAT GUIDE',640,79,30)
 label('Keyboard 1    /    Keyboard 2',640,112,18,'#82e9f1')
 const lines=[
 'Move  A D / arrows     Jump  W / Up     Dodge  R / O',
 'Light  F / K     Heavy  G / L     Hold heavy on the ground to charge.',
 'Aim up  E / P     Aim down  S / Down     Hold a direction before attacking.',
 'In the air, up + heavy recovers once. Down + heavy dives. Jump beside a wall to rebound.',
 'After a light hit, press another attack or a skill to chain it. Dodge a melee hit as Rose to counter.',
 'Skills  T Y H / I U J     Unarmed  B / M     Throw  V / comma     Walk over your weapon to retrieve it.',
 'N toggles training in the lobby. C changes the bot, X shows collision shapes, F3 resets, Esc exits. F2 transforms.'
 ]
 lines.forEach((line,i)=>label(line,640,153+i*32,18))
 label('Strength    /    Speed    /    Defense    /    Agility',640,402,20,'#ffda92')
 attributes.slice(0,9).forEach((v,i)=>label(names[i]+'     '+v.join('    '),270+i%3*370,453+Math.floor(i/3)*46,19))
 label('C / period   Transform at full gold meter     X / slash   Style in lobby     Backtick   Sound',640,577,17)
 label('Gamepad   A jump   X/Y attacks   B dodge   X+Y grab   LB+RB trait   LT throw   R3 transform',640,606,16)
 label('Z / N   Grab then throw     Q / ;   Trait or donate a life     Dodge just before impact to parry',640,636,16)
 label('Hold toward a ledge to catch it. Hold equip to steal a throw. Tap attack to win an ultimate clash.',640,128,14)
 label('TAB   Names, QR and tournament     V   Ranks     Q   Close',640,672,18,'#82e9f1')
}
function fly(p,horizontal){
 // No gravity or auto-leveling. Thrusters ramp up and coast with light damping.
 const vertical=Number(keys.has(p.k[10]))-Number(keys.has(p.k[2])||keys.has(p.k[11]))
 p.jetX=0;p.jetY=0
 if(p.stun){p.vx*=.989;p.vy*=.989;return}
 if(horizontal&&!p.attack&&!p.dash)p.d=horizontal
 if(p.dash){p.vx=p.d*14;p.vy=0;p.jetX=p.d;return}
 const n=Math.max(1,Math.hypot(horizontal,vertical))
 p.jetX=horizontal/n;p.jetY=vertical/n
 const accel=.72*factor(p,1)
 p.vx=p.vx*.968+accel*p.jetX
 p.vy=p.vy*.968+accel*p.jetY
 const speed=Math.hypot(p.vx,p.vy)
 if(speed>9){
  const scale=Math.max(9,speed*.935)/speed
  p.vx*=scale;p.vy*=scale
 }
 if(Math.abs(p.vx)<.035)p.vx=0
 if(Math.abs(p.vy)<.035)p.vy=0
}
function jetPack(p,t){
 const dx=(p.jetX||0)*p.d,dy=p.jetY||0
 c.save();c.translate(-18,-34)
 box(-11,-15,19,31,'#111833');box(-8,-13,13,23,'#91adcc');box(-7,-7,10,7,p.color)
 if(dx||dy){
  c.rotate(Math.atan2(-dy,-dx))
  const len=34+6*Math.sin(t*.7)
  for(const side of [-1,1]){
   const y=side*8
   box(2,y-5,10,10,ink)
   poly('#319fff99',10,y-7,10,y+7,len+17,y)
   poly('#4afaff',10,y-5,10,y+5,len,y)
   poly(white,10,y-3,10,y+3,len*.72,y)
  }
 }
 c.restore()
}
function pilot(p,q){
 const targetX=rule===3&&!training?hillX():q.x
 const targetY=rule===3&&!training?475:q.y
 const dx=targetX-p.x-p.vx*11,dy=targetY-p.y-p.vy*10
 for(const i of [0,1,2,10,11])keys.delete(p.k[i])
 if(Math.abs(dx)>45)keys.add(p.k[dx>0?1:0])
 if(Math.abs(dy)>19)keys.add(p.k[dy>0?10:2])
}
