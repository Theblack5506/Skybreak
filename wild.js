let flames=[],focus=null,announcements=[],revives=[1,1],sudden=0,storm=null
const traits=['Hunt','Flame trail','Deflect','Crush','Grapple','Wall climb','Static','Possess','Constrict']
function freshWild(){
 finale=null
 barricades=[1,4,7,8].includes(mapIndex)?[-1,1].map(d=>({x:640+d*(330+wing),y:514,until:0})):[]
 flames=[];focus=null;announcements=[];revives=[1,1];sudden=0;storm=null
}
function callout(p,msg){
 announcements.push({x:p.x,y:p.y-88,b:p.color,msg,life:44})
}
function closeEnemy(p,r){
 return players.filter(q=>q!==p&&q.lives&&foe(p,q)&&!q.safe&&(!q.dash||q.parry)&&Math.hypot(p.x-q.x,p.y-q.y)<r)
 .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
}
function counter(q,p){
 q.parry=0;q.dash=0;q.safe=12;p.stun=q.hero===5?32:21;p.attack=0;p.vx=(Math.sign(p.x-q.x)||1)*10
 if(q.hero===5){p.damage+=7;earned(q,p,7)}
 callout(q,'PARRY');impact(p,q.color,-p.d,true);fx('zap')
}
function grapple(p){
 if(p.holding!=null){
  const q=players.find(q=>q.i===p.holding)
  p.holding=null
  if(!q?.lives)return
  q.heldBy=null;q.safe=0;q.stun=24;q.ground=false;q.attack=0
  q.vx=p.d*(13+q.damage*.13);q.vy=keys.has(p.k[10])?13:keys.has(p.k[11])?-19:-9
  q.damage+=12;earned(p,q,12);impact(q,p.color,p.d,true)
  if(p.hero===8)q.poison=121
  callout(p,'THROW');return
 }
 if(p.grabCD||p.attack||p.stun||p.heldBy!=null)return
 const q=closeEnemy(p,p.hero===4?109:69)
 p.grabCD=50
 if(!q||q.heldBy!=null||q.holding!=null)return
 if(q.parry){counter(q,p);return}
 p.stats.attempts++;p.holding=q.i;p.grip=p.hero===8?40:25
 q.heldBy=p.i;q.attack=q.stun=0;q.vx=q.vy=0
 if(p.hero===8){q.damage+=8;earned(p,q,8)}
 callout(p,p.hero===8?'CONSTRICT':'GRAB')
}
function assist(p){
 if(p.traitCD||p.stun)return
 const out=players.find(q=>!q.lives&&q.team===p.team&&!q.disconnected)
 if(out&&revives[p.team]&&p.lives>1&&!series?.duel){
  revives[p.team]--;p.lives--;out.lives=1;spawn(out);out.x=p.x;out.y=p.y-40
  callout(p,'REVIVE');syncRoom();return
 }
 if(p.hero>=9)return creatureSkill(p,3)
 const q=closeEnemy(p,310)
 switch(p.hero){
 case 0:p.hunt=240;break
 case 1:p.vy=-13;p.wings=100;break
 case 2:p.reflect=90;break
 case 3:p.vy=p.ground?-13:20;p.ground=false;p.crush=90;break
 case 4:{
  const l=ledges.filter(l=>l[1]<p.y-30).sort((a,b)=>Math.abs(a[0]+a[2]/2-p.x)-Math.abs(b[0]+b[2]/2-p.x))[0]
  if(!l)return
  p.anchor={x:l[0]+l[2]/2,y:l[1]};p.swingTime=72;p.vy=-8;p.ground=false;break}
 case 5:p.climb=170;break
 case 6:p.staticTime=125;break
 case 7:if(q){q.possessed=72;q.master=p.i;q.attack=0}p.phaseTime=55;p.safe=45;break
 case 8:if(!q||Math.abs(p.x-q.x)>68)return
  grapple(p);break
 }
 p.traitCD=360;callout(p,traits[p.hero].toUpperCase())
}
function breakLedge(l){
 if(!l||broken.has(l)||(stageLayout[l[4]][1]===514&&(mapIndex!==13||l[4]===0)))return
 if(mapIndex===13)for(let j=0;j<9;j++)rocks.push({x:l[0]+l[2]*j/9,y:l[1],vy:-Math.random()*10})
 broken.set(l,roundTime+235);ledges=ledges.filter(v=>v!==l)
 drops=drops.filter(a=>a.floor!==l[1]-30||a.x<l[0]||a.x>l[0]+l[2])
 for(let n=0;n<6;n++)burst(l[0]+l[2]*n/6,l[1],arenas[mapIndex].color,5)
 fx('stone')
}
function wildTick(){
 announcements=announcements.filter(a=>--a.life>0)
 flames=flames.filter(a=>--a.life>0)
 if(focus&&--focus.life<=0)focus=null
 if(!training&&!warm&&roundTime>7200){
  sudden=Math.min(1,(roundTime-7200)/2100)
  for(const l of ledges){
   if(stageLayout[l[4]][1]!==514)continue
   const x=l[3],w=stageLayout[l[4]][2],r=(550+wing)*(1-sudden)+95
   l[0]=Math.max(x,640-r);l[2]=Math.max(0,Math.min(x+w,640+r)-l[0])
  }
 }
 for(const p of players){
  if(!p.lives)continue
  for(const k of ['traitCD','grabCD','hunt','wings','reflect','crush','swingTime','climb','staticTime','possessed','phaseTime','burn','portalCD','tagCD'])if(p[k])p[k]--
  if(p.holding!=null){
   const q=players.find(a=>a.i===p.holding)
   if(!q?.lives||p.stun){if(q)q.heldBy=null;p.holding=null}
   else if(!--p.grip)grapple(p)
  }
  if(p.heldBy!=null&&!players.some(a=>a.lives&&a.i===p.heldBy&&a.holding===p.i))p.heldBy=null
  if(p.hero===0)p.prey=players.find(q=>q.lives&&p.team!==q.team&&q.damage>=55)
  if(p.wings&&roundTime%6===0)flames.push({x:p.x,y:p.y,life:95,owner:p.i})
  if(p.staticTime&&time%24===0){
   const q=closeEnemy(p,146)
   if(q){q.damage+=5;earned(p,q,5);q.stun=7;impact(q,p.color,p.d,false)}
  }
  for(const a of flames){
   const src=players.find(q=>q.i===a.owner)
   if(src&&p.team!==src.team&&!p.burn&&!p.safe&&Math.hypot(p.x-a.x,p.y-a.y)<46){
    p.damage+=6;p.burn=30;earned(src,p,6)
   }
  }
 }
}
function moveTrait(p,dir){
 if(p.possessed){
  const m=players.find(q=>q.i===p.master&&q.lives)
  if(m){dir=Number(keys.has(m.k[1]))-Number(keys.has(m.k[0]));p.vy=m.vy}
 }
 if(p.stun)return dir
 if(p.hero===0&&(p.hunt||p.prey&&Math.sign(p.prey.x-p.x)===dir))p.vx+=dir*1.15
 if(p.wings&&keys.has(p.k[2]))p.vy=Math.max(-7,p.vy-1.4)
 if(p.swingTime){
  const dx=p.anchor.x-p.x,dy=p.anchor.y-p.y
  p.vx+=dx*.015;p.vy+=dy*.018-.24
  if(Math.hypot(dx,dy)<36){p.swingTime=0;p.vy=-10}
 }
 if(p.climb&&keys.has(p.k[2])&&ledges.some(([x,y,w])=>Math.min(Math.abs(x-p.x),Math.abs(x+w-p.x))<32&&p.y>y&&p.y<y+140))p.vy=-8
 return dir
}
function clash(){
 for(let i=0;i<players.length;i++){
  const p=players[i]
  if(!p.lives||!active(p)||p.bare)continue
  for(const q of players.slice(i+1)){
   if(!active(p)||!q.lives||q.team===p.team||q.bare||!active(q)||q.d===p.d)continue
   if(!p.zones.some(a=>q.zones.some(b=>[0,.25,.5,.75,1].some(t=>contact(a,b.x+t*(b.u-b.x),b.y+t*(b.v-b.y),b.r)))))continue
   for(const f of [p,q]){f.attack=0;f.stun=11;f.vx=-f.d*8;f.vy=-4;f.zones=[]}
   burst((p.x+q.x)/2,p.y-36,'#ffdf84',25);callout(p,'CLASH');fx('zap');hitPause=4
  }
 }
}
function wildHit(p,q,m){
 if(q.hero===3){q.vx*=.75;q.vy*=.8}
 if(!p.ground&&!p.heavy){
  p.cancel=16;p.vy=-4;q.vy=-5;q.vx*=.52;p.vx=q.vx
  callout(p,'AIR '+p.combo)
 }
 if(q.tag!=null&&q.tag!==p.i&&time-q.tagTime<50&&players.some(f=>f.i===q.tag&&f.team===p.team)&&!q.tagCD){
  q.damage+=8;q.vx*=1.2;q.tagCD=55;earned(p,q,8);callout(p,'TEAM LINK')
 }
 q.tag=p.i;q.tagTime=time
 if(m.damage>=15||q.damage>100)focus={x:q.x,y:q.y-40,life:15,b:p.color}
 if(q.damage>=115&&m.damage>=15){slowFrames=19;callout(p,forms[p.hero].toUpperCase());burst(q.x,q.y-38,p.color,30)}
}
function traitArt(p){
 if(p.damage>50){
  const n=Math.min(5,Math.floor(p.damage/25))
  for(let j=0;j<n;j++)dot(p.x+14*Math.sin(j*13+time*.12),p.y-57-(time+j*13)%50,2+j,'#ff674488')
 }
 if(p.swingTime)limb(p.x,p.y-37,p.anchor.x,p.anchor.y,8,p.color)
 if(p.reflect||p.staticTime||p.phaseTime){
  c.beginPath();c.arc(p.x,p.y-35,p.staticTime?146:64,0,7);c.lineWidth=3;c.strokeStyle=p.color;c.stroke()
 }
 if(p.holding!=null){
  limb(p.x,p.y-43,p.x+p.d*43,p.y-39,13,p.color)
  if(p.hero===8)for(let j=0;j<3;j++){
   c.beginPath();c.ellipse(p.x+p.d*43,p.y-32-j*11,28,9,.15,0,7);c.strokeStyle=p.color;c.lineWidth=6;c.stroke()
  }
 }
 if(p.prey&&p.hunt)label('◇',p.prey.x,p.prey.y-104,25,p.color)
 if(p.possessed)label('HEX',p.x,p.y-92,15,'#ddbafa')
}
function paintWild(){
 for(const a of flames)poly('#ff812eaa',a.x-13,a.y,a.x+Math.sin(time*.3)*9,a.y-38,a.x+12,a.y)
 for(const a of announcements)label(a.msg,a.x,a.y-(44-a.life),17,a.b)
}
arenas.push(
 {name:'Abyssal Reef',hint:'Swim with WASD or arrows. Bubble currents lift you.',color:'#55ffdb',sky:['#126589','#0c495e','#071833'],layout:[[156,514,350],[245,275,196],[840,275,196],[774,514,350],[548,514,184],[500,133,280],[527,670,226]],x:640},
 {name:'Gyro Vault',hint:'Gravity turns clockwise every 8 seconds. Jump away from the glowing wall.',color:'#e3b0ff',sky:['#131438','#392762','#192846'],layout:[[160,514,960],[224,355,195],[860,355,195],[523,224,234]],x:640},
 {name:'World Turtle',hint:'Fight on a swimming giant. Jump between its shell and flippers.',color:'#acfa89',sky:['#265580','#68a6b7','#fcab76'],layout:[[160,514,960],[236,372,210],[830,372,210],[522,295,236]],x:640})
function gravityDir(){return mapIndex===11?Math.floor(roundTime/480)%4:0}
function gravityWall(p){
 const g=gravityDir()
 if(!g)return
 const lo=160-wing,hi=1120+wing
 if(p.y<46||p.y>610||p.x<lo-90||p.x>hi+90)return
 if(g===2&&p.y<=138&&p.vy<0&&!p.stun){p.y=138;p.vy=0;p.ground=true;p.jumps=2}
 if(!p.stun&&(g===1&&p.x<=lo&&p.vx<0||g===3&&p.x>=hi&&p.vx>0)){p.x=g===1?lo:hi;p.vx=0;p.ground=true;p.jumps=2}
}
function rotateMove(p,dir){
 const g=gravityDir()
 if(g===2){p.vx=p.vx*.69+dir*2.1;p.vy=Math.max(-19,p.vy-.66)}
 else{
  p.vx=Math.max(-18,Math.min(18,p.vx+(g===1?-.66:.66)))
  p.vy=p.vy*.73+2.25*(Number(keys.has(p.k[10]))-Number(keys.has(p.k[11])))
 }
 if(dir)p.d=dir
}
function worldEvents(){
 const t=roundTime
 if(!warm&&!training&&mapIndex!==6&&mapIndex!==10&&t%1260===840){
  const q=players.find(p=>p.lives)
  if(q)storm={x:q.x,life:86}
 }
 if(storm){
  if(--storm.life===16){
   fx('blast');shake=10
   for(const q of players)if(q.lives&&!q.safe&&!q.dash&&Math.abs(q.x-storm.x)<55){
    q.damage+=14;q.vy=-12;q.stun=18;impact(q,'#cffbff',1,false)
   }
  }
  if(!storm.life)storm=null
 }
 for(const p of players)if(p.lives){
  if(mapIndex===10&&Math.abs(p.x-640)<65&&p.y>235&&!keys.has(p.k[10]))p.vy-=.68
  if([2,4,6,10].includes(mapIndex)&&!p.portalCD)for(const d of [-1,1]){
   if(Math.hypot(p.x-(640+d*(420+wing)),p.y-394)<46){
    p.x=640-d*(390+wing);p.portalCD=65;p.vx=d*7;fx('zap');break
   }
  }
  if(sudden&&(Math.abs(p.x-640)>100+(1-sudden)*(550+wing)||sudden===1&&t%90===0)){
   p.damage+=2;p.vx-=Math.sign(p.x-640)*.3
   if(p.damage>250)p.y=900
  }
 }
}
function worldArt(){
 const t=roundTime
 if(mapIndex===10){
  for(let i=0;i<60;i++){
   const x=(i*163+Math.sin(t*.03+i)*13)%(1320+wing*2)-wing
   c.beginPath();c.arc(x,750-(t*1.5+i*103)%835,3+i%10,0,7);c.strokeStyle='#9ef8ff88';c.lineWidth=2;c.stroke()
  }
  for(let i=-5;i<23;i++){
   const x=i*76
   limb(x,760,x+Math.sin(t*.03+i)*52,625+i%3*14,11,'#207d78')
   dot(x+Math.sin(t*.03+i)*52,625+i%3*14,10,'#ff8383')
  }
 }else if(mapIndex===11){
  const g=gravityDir()
  for(let i=0;i<4;i++){
   const a=160-wing,b=1120+wing
   const corners=[[b,531],[a,531],[a,60],[b,60]]
   limb(...corners[i],...corners[(i+1)%4],9,i===g?'#ffdf7a':'#925ac566')
  }
  label(['↓','←','↑','→'][g]+'  '+Math.ceil((480-t%480)/60),640,307,47,'#e3b0ff')
 }else if(mapIndex===12){
  const y=ledges[0][1],x=ledges[0][0]+ledges[0][2]/2
  oval(x,y+100,510+wing,151,'#287571')
  for(let i=-1;i<=1;i+=2)oval(x+i*(330+wing),y+129,137,49,'#49a879',i*Math.sin(t*.05)*.35)
  oval(x+495+wing,y+23,96,68,'#65b981');dot(x+531+wing,y+3,17,white);dot(x+537+wing,y,9,ink)
  for(let j=-4;j<=4;j++)oval(x+j*(91+wing/5),y+62,54+wing/12,46,'#3a8e59')
 }
 if([2,4,6,10].includes(mapIndex))for(const d of [-1,1]){
  const x=640+d*(420+wing)
  oval(x,355,27,51,'#261646')
  for(let i=0;i<14;i++)dot(x+27*Math.cos(t*.07+i*.45),355+50*Math.sin(t*.07+i*.45),4,d===1?'#ffc065':'#70ffff')
 }
 if(t%1260>740&&mapIndex!==6&&mapIndex!==10)for(let i=0;i<78;i++){
  const x=(i*139+t*2)%(1500+2*wing)-wing,y=(i*211+t*11)%820-80
  limb(x,y,x-6,y+21,2,'#c8edff77')
 }
 if(storm){
  box(storm.x-55,-200,110,1000,'#ffee7944')
  label('!',storm.x,255,36)
  if(storm.life<=16)for(let i=0;i<12;i++)limb(storm.x+Math.sin(i)*22,i*56,storm.x+Math.sin(i+1)*22,(i+1)*56,8,white)
 }
}
function finisher(p,x,y){
 const h=p.source?.hero??p.hero,b=p.source?.color||p.color
 if(p.lives===1&&p.source&&time-p.hurtAt<300)finale={at:performance.now(),victim:{...p},attacker:{...p.source}}
 koEffects.push({x,y,b,at:performance.now(),name:alias(p.i),h})
 slowFrames=22;shake=17
}
function finisherArt(a,t){
 const r=30+t*125
 for(let i=0;i<9;i++){
  c.rotate(2*Math.PI/9)
  switch(a.h){
   case 0:for(let j=-1;j<=1;j++)limb(r*.6,j*8,r*1.45,j*9-35,3,a.b);break
   case 1:poly('#ff913e',r*.6,-16,r*1.6,0,r*.6,16);break
   case 2:c.beginPath();c.ellipse(0,0,r,19,t*3,0,7);c.strokeStyle=a.b;c.stroke();break
   case 3:box(r,-10,23,20,'#ae8053');break
   case 4:limb(r*.5,0,r,Math.sin(t*9)*28,11,a.b);dot(r,0,7,white);break
   case 5:poly(a.b,r,0,r*1.45,-39,r,15);break
   case 6:limb(0,0,r,9,4,a.b);limb(r,9,r*.8,27,3,white);break
   case 7:dot(r,0,24*(1-t),a.b);break
   case 8:dot(r,0,13,'#8dff61');dot(r,0,6,ink);break
  }
 }
}
let finale=null,barricades=[]
function finishScene(){
 if(!finale)return false
 const elapsed=(performance.now()-finale.at)/1350
 if(elapsed>=1)return false
 const {attacker:a,victim:v}=finale,h=a.hero
 const strike=Math.min(1,Math.max(0,(elapsed-.25)/.23)),launch=Math.max(0,(elapsed-.45)/.55)
 const x=400+strike*115
 c.save();box(0,0,1280,720,ink)
 const glow=c.createRadialGradient(648,350,0,648,350,650)
 glow.addColorStop(0,a.color+'aa');glow.addColorStop(1,ink);box(0,0,1280,720,glow)
 for(let i=0;i<48;i++){
  const y=i*14,x0=(i*341+elapsed*990)%1600-260
  limb(x0,y,x0+95+i%8*21,y,2,a.color+'66')
 }
 c.translate(x,458);c.scale(2.45,2.45)
 const m=moves[nativeWeapon(h)][1]
 fighter({...a,x:0,y:0,d:1,held:nativeWeapon(h),bare:false,gear:0,attack:m.total-Math.floor((m.wind+m.span)*strike),heavy:true,stun:0,flash:0,dash:0,safe:0,ground:true})
 c.restore()
 c.save();c.translate(750+launch*620,448-launch*257);c.rotate(launch*4);c.scale(2,2)
 fighter({...v,x:0,y:0,d:-1,stun:launch?9:0,attack:0,flash:0,safe:0,ground:true})
 c.restore()
 if(elapsed>.43){
  c.save();c.translate(695,341);c.globalAlpha=1-launch;finisherArt({h,b:a.color},launch);c.restore()
 }
 box(0,0,1280,94,'#0a0918');box(0,601,1280,119,'#0a0918')
 label(alias(a.i)+'   /   '+a.name,640,61,26,a.color)
 label((h>=9?ultimate[h]:['FROST FANG','DRAGONFALL','WARP STRIKE','TITAN CRUSH','ABYSSAL TIDE','RAZOR BLOOM','SKY BREAK','PHANTOM MOON','VIPER COIL'][h]),640,671,42)
 return true
}
function reaction(p,t){
 const h=p.hero,b=p.color
 if(p.damage>65){
  for(let d of [-1,1])limb(-14,3+d*2,-7,5+d*2,1.7,'#ae414b')
 }
 if(p.stun){
  for(let x of [-5,11]){
   limb(x-3,-8,x+3,-2,2,ink);limb(x+3,-8,x-3,-2,2,ink)
  }
 }else if(p.combo>1||p.celebrate){
  c.beginPath();c.arc(7,3,6,.3,2.6);c.strokeStyle=ink;c.lineWidth=2;c.stroke()
 }
 if(h===0||h===1||h===3)for(let n=0;n<3;n++)dot(-17+n*4,3+Math.sin(n)*4,1.4,white)
 if(h===2||h===7)for(let n of [-1,1])dot(n*18,7,2.8,'#ff8aa4')
 if(h===5||h===4)for(let d of [-1,1])limb(7*d,-15,18*d,-21+Math.sin(t*.15)*2,2,b)
}
function wallTick(){
 for(const wall of barricades){
  if(wall.until>roundTime)continue
  for(const p of players){
   if(!p.lives||Math.abs(p.x-wall.x)>24||p.y<wall.y-79||p.y>wall.y+56)continue
   if(p.stun&&Math.abs(p.vx)>5){
    wall.until=roundTime+480;p.damage+=9;impact(p,'#ffbf75',Math.sign(p.vx),true)
    burst(wall.x,wall.y-28,'#ffb973',24);fx('stone');break
   }
  }
 }
}
function wallArt(){
 for(const a of barricades)if(a.until<=roundTime){
  for(let j=0;j<5;j++){
   box(a.x-12,a.y-18*j-18,24,16,'#372448')
   box(a.x-10,a.y-18*j-16,20,10,'#c67f64')
   limb(a.x-4,a.y-18*j-16,a.x+5,a.y-18*j-7,2,'#794843')
  }
 }
}
