const party={pin:'',stocks:3,fire:false,locks:false,confirmAll:false}
const confirms=new Set(),votes={},effects=Array(8).fill(0)
const readyRoom=()=>!party.confirmAll||players.every(p=>p.bot||confirms.has(p.i))
const foe=(p,q)=>p!==q&&(p.team!==q.team||party.fire&&!raidOn())
function haptic(p,pulse){
 if(ids.includes(p.i)&&ws?.readyState===1)ws.send(JSON.stringify({haptic:p.i,pulse}))
}
function partyRoster(){
 const data=[
 ['KONG','Gorilla','Gauntlets','Giant grab','Chest beat','Quake','Hurl','Silverback','rise','slam',90,139],
 ['SILK','Spider','Web chains','Web trap','Zip line','Brood','Climb','Widow','hook','snare',124,180],
 ['REEF','Shark','Saw blade','Dive','Breach','Feeding','Ambush','Megalodon','cut','rush',96,132],
 ['FLARE','Phoenix','Flame bow','Firebird','Ascend','Sunfall','Rebirth','Solar wing','bullet','scatter',78,100],
 ['DUNE','Scorpion','Poison spear','Tail sting','Skewer','Toxic wave','Venom','Emperor','stab','sweep',142,155],
 ['AXIOM','Robot','Rocket fists','Missile','Thrusters','Salvo','Lock on','Colossus','bolt','rush',88,121],
 ['PRISM','Chameleon','Twin daggers','Vanish','Tongue','Mirage','Blend','Spectrum','twin','slide',83,105],
 ['MOSS','Turtle','Shield hammer','Reflect','Shell spin','Fortress','Guard','Bastion','cleave','slam',110,139]]
 data.forEach(([name,s,a,b,d,u,t,f,k,l,r,v],i)=>{
  names.push(name);species.push(s);arms.push(a);powers.push(b);secondary.push(d);ultimate.push(u);traits.push(t);forms.push(f);talents.push(b+' +')
  moves.push([move(a,3+i%5,k==='twin'?10:6,9,r,8+i%5,6,5,k),move(u,10+i%6,8,16,v,16+i%6,11,9,l)])
  bare.push([move(['Knuckle','Fangs','Bite','Peck','Pincer','Jab','Claw','Bash'][i],4,5,8,76,9,5,5,'bite'),move(['Pound','Lunge','Chomp','Wing','Stinger','Ram','Kick','Spin'][i],9,7,12,96,15,9,8,['slam','rush','bite','rise','stab','rush','slide','spin'][i])])
 })
 attributes.push([9,4,8,4],[4,8,4,9],[8,6,6,5],[6,7,4,8],[7,6,6,6],[8,5,8,4],[5,9,3,8],[7,3,10,5])
}
function newWeapon(i,b,r,t){
 limb(0,0,r,0,7,ink);limb(0,0,r,0,3,b)
 if(i===0||i===5){box(r-25,-15,31,30,b);for(let j=-12;j<=12;j+=8)dot(r+4,j,5,white);if(i===5)poly('#ff932d',r-22,-8,r-46,0,r-22,8)}
 if(i===1)for(let j=0;j<12;j++){dot(r*j/11,Math.sin(j+t*.2)*4,6,white);dot(r*j/11,Math.sin(j+t*.2)*4,3,ink)}
 if(i===2){c.save();c.translate(r-10,0);c.rotate(t*.35);for(let j=0;j<10;j++){c.rotate(.628);poly(white,0,0,25,-7,13,6)}dot(0,0,13,b);dot(0,0,6,ink);c.restore()}
 if(i===3){limb(0,0,24,-33,3,white);limb(0,0,24,33,3,white);for(let d of [-1,1])limb(24,d*33,39,0,6,'#ff993a');poly('#ffd668',r+9,0,r-10,-8,r-10,8)}
 if(i===4)poly('#bcff54',r+10,0,r-19,-11,r-9,0,r-19,11)
 if(i===6)for(let d of [-1,1])poly(white,0,d*4,r,d*18,14,d*13)
 if(i===7){dot(7,0,19,'#40846c');dot(7,0,12,b);box(r-17,-24,25,48,white);box(r-14,-17,19,34,b)}
}
function newcomer(p,t,run,swing){
 const i=p.hero-9,b=p.color,s=Math.sin(t*.15),x=run*6*Math.sin(p.phase),m=action(p)
 c.translate(0,-36+Math.abs(x)*.6+s*2)
 if(p.celebrate){
  const beat=Math.sin(p.celebrate*3)
  c.rotate([beat*.25,.2,beat*.32,-.18,.14,beat*.11,-.3,beat*.5][i])
  for(let j=0;j<5;j++){
   const a=p.celebrate+j*1.26
   dot(49*Math.cos(a),42*Math.sin(a),3+i%3,['#fea','#fff','#59ceff','#ff8040','#beff61','#bde','#f9e','#75c88a'][i])
  }
 }
 if(i===1||i===4)for(const d of [-1,1])for(let j=0;j<4;j++){
  const a=d*(21+j*7);limb(0,0,a,-14+j*6,5,b);limb(a,-14+j*6,a+d*9,31+Math.sin(p.phase+j)*run*7,4,white)}
 else if(i!==2&&i!==3)for(const d of [-1,1])limb(8*d,5,d*(14+x),30,13,b)
 if(i===0)for(const d of [-1,1]){dot(23*d,-6,18,b);limb(29*d,-5,34*d,22+x*d,19,ink);dot(34*d,22+x*d,11,b)}
 if(i===2){poly(b,-14,-6,-57,-27+s*9,-46,0,-55,19,-9,9);poly(b,-15,-13,-7,-49,13,-9)}
 if(i===3)for(const d of [-1,1])for(let j=0;j<5;j++)poly(j%2?b:'#ff922d',0,3,d*(65-j*6),-52+j*16+s*21,d*14,17)
 if(i===4||i===6){
  for(let j=0;j<14;j++){const a=j*.31;dot(-15-25*Math.sin(a),18-24*(1-Math.cos(a)),9-j*.28,b)}
  if(i===4&&p.sting){limb(0,-24,51,-44,10,b);poly('#ccff43',51,-50,86,-26,48,-34)}
  if(i===4)poly('#c9ff59',2,-24,26,-27,7,-10)
 }
 if(i===7){dot(-9,1,31,'#356645');for(let j=0;j<5;j++)dot(-12+16*Math.cos(j*1.26),16*Math.sin(j*1.26),9,'#8eba59')}
 if(i===5){box(-20,-24,40,48,'#60728c');box(-14,-17,28,29,b);limb(0,-19,0,-53,4,white);dot(0,-55,6,'#f45c66')}
 else dot(0,0,i===0?27:20,b)
 c.save();c.translate(10,-21)
 if(i===5){box(-22,-18,44,34,b);box(-18,-10,36,14,ink)}
 else dot(0,0,i===6?22:19,b)
 if(i===0)dot(5,7,14,'#98624d')
 if(i===3||i===7)poly('#ffcd54',10,0,34,6,11,12)
 if(i===2){poly(ink,0,5,28,5,14,17);for(let j=0;j<4;j++)poly(white,j*6,5,j*6+6,5,j*6+3,12)}
 for(const d of [-1,1]){dot(d*8,-4,i===6?10:6,white);dot(d*8+2,-4,4,ink);if(i===1)dot(d*15,-12,4,white)}
 c.restore()
 const angle=(p.aim==='up'?-1:p.aim==='down'?.85:0)+(p.attack?active(p)?(swing-.5)*[.5,.8,1.6,.15,.24,.1,1.3,1.8][i]:-.8:-.32)
 c.rotate(angle);limb(4,0,31,0,12,ink);c.translate(31,0)
 const r=(m.reach-31)*(p.attack?1:.68),w=equipped(p)
 trace(0,0,r,0,12)
 if(p.bare){limb(0,0,p.attack?r:6,0,14,b);dot(p.attack?r:6,0,10,white)}
 else if(w>=12)newWeapon(w-12,finishTint(p,b),r,t)
 else if(w===11)whip(p,b,r,1,swing,1)
 else weapon(w,b,r)
}
function salvo(p,vx,vy,r,damage,kind,life=48){
 shots.push({owner:p,id:30,x:p.x,y:p.y-38,vx,vy,r,damage,push:9,lift:7,life,kind,b:p.color,seen:new Set()})
}
function creatureSkill(p,n){
 const key=slots[n]||'traitCD'
 if(p[key]||p.attack)return
 p[key]=delays[n]||300
 if(n===2&&powerLock(p))return
 const i=p.hero-9,q=closeEnemy(p,500),d=p.d
 callout(p,n===3?traits[p.hero]:abilities(p)[n]);burst(p.x,p.y-45,p.color,18)
 if(n===2){
  for(let j=-3;j<=3;j++)salvo(p,d*10,j*2,22,15,['quake','web','bite','burn','poison','guided','blur','shell'][i])
  if(i===7)for(const a of players)if(a.team===p.team)a.reflect=200
  return
 }
 if(n===1){
  if(i===1||i===6){if(q){if(i===1)p.x=q.x-45*d;else{q.x=p.x+d*56;q.stun=27}}}
  else if([2,3,5].includes(i)){p.vy=-18;p.ground=false}
  else if(i===0){p.safe=54;shake=12}
  else p.dash=14
  salvo(p,0,0,92,13,i===4?'poison':'bash',10);return
 }
 if(i===0){if(q&&Math.abs(q.x-p.x)<145){q.x=p.x+d*35;grapple(p);if(p.holding!=null)grapple(p)}else p.dash=14}
 if(i===1){p.climb=160;salvo(p,d*10,0,23,10,'web')}
 if(i===2){p.dive=36;p.safe=36;p.phaseTime=0;p.targetX=q?.x??p.x+150*d}
 if(i===3){if(n===3){p.damage=Math.max(0,p.damage-24);p.wings=130}else salvo(p,13*d,0,24,16,'burn')}
 if(i===4){p.sting=22;salvo(p,9*d,-1,21,13,'poison',24)}
 if(i===5)salvo(p,7*d,0,16,16,'guided',80)
 if(i===6){p.hiddenTime=145;p.safe=24}
 if(i===7){p.reflect=150;p.safe=32}
}
modes.push('Hide and Seek','Dodgeball','Fight Football','Random Lives','Protect the King','Battle Royale')
;[
 ['Black Hole','Escape the singularity. Jump to resist its pull.','#c08bff',['#090524','#40256a','#191634'],[[174,355,230],[876,355,230],[537,205,206],[450,420,130],[700,420,130]]],
 ['Pirate Battle','Jump over cannon fire between the ships.','#ffce6b',['#112552','#348ec4','#f7a365'],[[225,325,210],[845,325,210],[530,425,220]]],
 ['Haunted Manor','Avoid moving walls and vanishing balconies.','#8af7bc',['#15132a','#393260','#57858c'],[[180,300,262],[838,300,262],[490,389,300],[514,195,252]]],
 ['Cyber Highway','Jump over speeding vehicles.','#ff7fda',['#170a42','#7b308a','#ff6462'],[[229,370,225],[826,370,225],[531,257,218]]],
 ['Space Station','Strike the central switch to toggle gravity.','#93efff',['#0a1435','#214c82','#6c98e4'],[[176,255,226],[878,255,226],[476,346,328],[529,126,222]]]
].forEach(([name,hint,color,sky,upper],i)=>arenas.push({name,hint,color,sky,x:640,layout:i===1?[[136,514,410],...upper.slice(0,2),[734,514,410],[565,514,150],...upper.slice(2)]:[[130,514,1020],...upper]}))
let ball,goals,kings,props,zero,ring,fullMap=false,mapPage=0
function newBall(){return {x:640,y:274,vx:0,vy:0,last:null,hold:0}}
function partyStart(){
 ball=newBall();goals=[0,0];zero=false;ring=670+wing
 props=[0,1,2].map((kind,i)=>({kind,...spawnPoint(i+2),cool:0}))
 kings=[0,1].map(team=>players.find(p=>p.team===team))
 if(training||warm)return
 for(const p of players){
  if(rule===10){p.team=Number(p.i===0);p.lives=p.team?3:1}
  if(rule===13)shuffleLife(p)
  if(rule===14&&kings.includes(p))p.lives=2
  if(rule===15){p.team=p.i;p.lives=1}
 }
}
function shuffleLife(p){
 p.hero=(p.hero+1+Math.floor(Math.random()*(names.length-1)))%names.length
 p.name=names[p.hero];p.form=0
}
function partyKO(p){
 if(training||warm)return
 if(rule===13&&p.lives>1)shuffleLife(p)
 if(rule===14&&kings.includes(p)&&p.lives===1)ending=1-p.team
}
function teamPower(p){
 const ally=players.find(q=>q!==p&&q.lives&&q.team===p.team&&time-q.partnerAt<35&&Math.abs(q.x-p.x)<420)
 p.partnerAt=time
 if(!ally)return false
 for(const a of [p,ally]){
  a.partnerAt=-999;a.safe=55;callout(a,'TEAM NOVA')
  for(let j=0;j<10;j++)salvo(a,11*Math.cos(j*.628),11*Math.sin(j*.628),24,13,'nova',32)
 }
 shake=18;return true
}
function throwProp(p){
 const o=props.find(a=>!a.cool&&Math.hypot(a.x-p.x,a.y-p.y)<74)
 if(!o)return false
 o.cool=420;salvo(p,13*p.d,-3,19,17,'debris',55);callout(p,['ROCK','BARREL','RUBBLE'][o.kind]);return true
}
function sport(live){
 const b=ball,football=rule===12,limit=520+wing
 if(b.hold)b.hold--
 b.x+=b.vx;b.y+=b.vy+=.38;b.vx*=.996
 if(b.y>496){b.y=496;b.vy=-Math.abs(b.vy)*.71}
 if(b.y<105){b.y=105;b.vy=4}
 if(Math.abs(b.x-640)>limit){
  if(football&&b.y>330){
   const side=b.x>640?0:1
   if(++goals[side]>=3)ending=side
   burst(b.x,b.y,teamColors[side],45);ball=newBall();fx('blast');return
  }
  b.vx*=-1;b.x=640+Math.sign(b.x-640)*limit
 }
 for(const p of live){
  const dist=Math.hypot(p.x-b.x,p.y-35-b.y)
  if(dist<112&&active(p)&&!b.hold){
   b.last=p;b.hold=8;b.vx=p.d*(p.heavy?21:15);b.vy=p.aim==='up'?-14:-6;fx('hit');break
  }
  if(dist>49||b.hold||p.dash)continue
  if(!football&&b.last&&b.last.team!==p.team&&Math.abs(b.vx)>5&&!p.safe){
   p.lives--;b.last.stats.ko++;burst(p.x,p.y,p.color,25)
   if(p.lives)spawn(p)
   ball=newBall();break
  }
  b.vx=9*p.d;b.vy=-5;b.last=p;b.hold=8
 }
}
function partyStep(){
 const t=roundTime,live=players.filter(p=>p.lives)
 for(const o of props)if(o.cool)o.cool--
 for(const a of shots){
  if(a.kind==='debris')a.vy+=.19
  if(a.kind==='guided'){
   const q=closeEnemy(a.owner,920)
   if(q){const z=Math.hypot(q.x-a.x,q.y-35-a.y)||1;a.vx=.88*a.vx+(q.x-a.x)/z;a.vy=.88*a.vy+(q.y-35-a.y)/z}
  }
 }
 for(const p of live){
  if(p.sting)p.sting--
  if(p.hiddenTime)p.hiddenTime--
  if(p.dive){p.x+=(p.targetX-p.x)*.12;p.vy=0;if(!--p.dive){p.vy=-16;salvo(p,0,-4,86,21,'bite',15)}}
  if(p.legend&&!p.gear)p.legend=false
  if(p.bot&&p.disconnected&&time>=p.expiry){p.lives=0;continue}
  if(mapIndex===14){
   const dx=640-p.x,dy=355-p.y,r=Math.hypot(dx,dy)||1
   p.x+=dx/r*2.6;p.vy+=dy/r*.59
   if(r<49&&!p.hazard){p.damage+=18;p.hazard=50;p.vy=-16;p.stun=12}
  }
  if(mapIndex===16)for(let d of [-1,1]){
   const wall=640+d*(290+155*Math.sin(t*.021))
   if(Math.abs(p.x-wall)<24&&p.y>347)p.x=wall+24*(Math.sign(p.x-wall)||d)
  }
  if(mapIndex===18&&active(p)&&Math.abs(p.x-640)<93&&Math.abs(p.y-495)<96&&!stage.switchCD){
   zero=!zero;stage.switchCD=90;callout(p,zero?'ZERO G':'GRAVITY');syncRoom()
  }
 }
 if(stage.switchCD)stage.switchCD--
 if(mapIndex===16&&t%240===160)for(const l of [...ledges])if(l[4]===1||l[4]===2)breakLedge(l)
 if((mapIndex===15||mapIndex===17)&&t%160===80){
  const d=t%320===80?1:-1
  hazards.push({x:d>0?leftKO+25:rightKO-25,y:476,vx:d*(mapIndex===15?10:17),vy:0,r:23})
 }
 if(training||warm)return
 if(rule===10){
  if(t>=3600)ending=0
  for(const p of live)if(!p.team){
   p.hiddenTime=Math.abs(p.vx)<.4&&!p.attack?3:0
   if(live.some(q=>q.team&&active(q)&&Math.hypot(p.x-q.x,p.y-q.y)<85))p.y=900
  }
 }
 if(rule===11||rule===12)sport(live)
 if(rule===15){
  ring=Math.max(75,670+wing-t*.19)
  for(const p of live)if(Math.abs(p.x-640)>ring){p.damage+=2;if(p.damage>=200)p.y=900}
 }
}
function partyArt(){
 const t=roundTime
 if(mapIndex===14){for(let j=9;j>=0;j--)dot(640,355,49+j*6,'#b278ff33');dot(640,355,47,'#090623')
 for(let j=0;j<24;j++){let a=j*1.62+t*.05,r=60+j*3;dot(640+Math.cos(a)*r,355+Math.sin(a)*r*.8,3,'#fff2ff')}}
 if(mapIndex===15)for(let d of [-1,1]){
  const x=640+d*(305+wing*.6)
  poly('#733d38',x-205,520,x+205,520,x+135,611,x-123,611)
  limb(x,514,x,174,10,ink);poly('#fff0c6',x,179,x+d*110,305,x,288)
  dot(x-124*d,493,23,ink);limb(x-124*d,486,x-165*d,477,19,ink)
 }
 if(mapIndex===16)for(let d of [-1,1]){
  const x=640+d*(290+155*Math.sin(t*.021))
  box(x-13,329,26,185,ink);for(let j=0;j<5;j++)box(x-9,333+j*35,18,28,'#709080')
 }
 if(mapIndex===17){box(-500,524,2600,78,'#282441');for(let j=0;j<34;j++)box(-500+j*80-t*5%80,558,45,6,white)}
 if(mapIndex===18){dot(640,474,28,ink);dot(640,474,20,zero?'#ff9658':'#68eeff');label(zero?'0G':'1G',640,480,15,ink)}
 for(const a of hazards)if(mapIndex===17){box(a.x-54,a.y-14,108,34,'#ff4383');box(a.x-24,a.y-35,42,22,'#64faff');for(let d of [-1,1])dot(a.x+d*34,a.y+19,14,ink)}
 for(const o of props)if(!o.cool){
  if(!o.kind)poly('#8097af',o.x-15,o.y,o.x-16,o.y-15,o.x+3,o.y-24,o.x+17,o.y)
  else{box(o.x-13,o.y-27,26,27,o.kind===1?'#b46d43':'#758399');for(let j of [6,21])box(o.x-15,o.y-j,30,4,ink)}
 }
 if(training||warm)return
 if(rule===11||rule===12){
  if(rule===12)for(let d of [-1,1])limb(640+d*(520+wing),330,640+d*(520+wing),514,11,teamColors[d===1?1:0])
  dot(ball.x,ball.y,21,ink);dot(ball.x,ball.y,17,rule===12?white:'#ff6745');dot(ball.x,ball.y,8,ink)
 }
 if(rule===15)for(let d of [-1,1])limb(640+d*ring,0,640+d*ring,790,10,'#ff424e')
}
function partyHUD(){
 const msg=rule===10?'HIDE   '+Math.ceil((3600-roundTime)/60)+'s':rule===11?'DODGEBALL   /   STRIKE THE BALL':rule===12?'FIRST TO 3    '+goals.join(' : '):rule===14?'PROTECT THE CROWN':rule===15?'STAY INSIDE THE RING':''
 if(msg&&!training&&!warm){box(454,160,372,28,ink);label(msg,640,181,17)}
}
function partyFX(p){
 const n=effects[p.i],b=['',p.color,'#ffbd50','#d093ff'][n]
 if(p.damage>=120){poly(ink,p.x-23,p.y-43,p.x-10,p.y-31,p.x-18,p.y-20);limb(p.x-20,p.y-44,p.x-11,p.y-32,2,white)}
 if(n)for(let j=0;j<7;j++){const a=j*.9+time*.05;dot(p.x+Math.cos(a)*43,p.y-43+Math.sin(a)*51,n+1,b)}
 if(p.damage>60)for(let j=0;j<Math.min(5,p.damage/35);j++){
  const x=p.x-14+j*6;limb(x,p.y-52,x-6,p.y-40,2,'#6a1929');limb(x-6,p.y-40,x,p.y-34,2,white)
 }
 if(rule===14&&kings.includes(p))label('♛',p.x,p.y-151,26,'#ffe866')
 if(p.legend)label('LEGEND',p.x,p.y-102,14,'#ffdc60')
}
function theater(){
 const old=roundTime
 try{
  roundTime=time;backdrop();c.save()
  c.translate(640,360);const z=1200/(1280+2*wing)+Math.sin(time*.017)*.025
  c.scale(z,z);c.translate(-640,-360)
  scenery();worldArt();stageArt();wallArt();dangerArt();seasonArt();partyArt();c.restore()
  box(0,0,1280,87,'#12102cda');label(arenas[mapIndex].name,640,54,36,arenas[mapIndex].color)
  box(0,618,1280,102,'#12102cda');label(arenas[mapIndex].hint,640,656,21)
  label('HOST   /   Left and right to choose     •     Space to return',640,693,17,'#77fcea')
 }finally{roundTime=old}
}

