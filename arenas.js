// Layout entries are [left, surface, width]. The first two elevated ledges host P7 and P8.
const arenas=[
 {name:'Gale Summit',hint:'Strike the pinwheel to launch nearby fighters.',color:'#ffe594',
 sky:['#31235f','#ce6086','#ffb36c'],layout:[[216,514,848],[266,352,169],[845,352,169],[503,405,274],[547,228,186]],x:640},
 {name:'Cinder Rift',hint:'Hit the vent to erupt beneath your rivals.',color:'#ff9051',
 sky:['#210e29','#922331','#ff682c'],layout:[[137,514,383],[156,220,144],[981,220,144],[760,514,383],[571,514,138],[296,357,204],[780,357,204],[515,280,250]],x:640},
 {name:'Glacier Gate',hint:'Strike the crystal to shatter the central bridge for 5 seconds.',color:'#86faff',
 sky:['#0d1f50','#237eac','#c1ffff'],layout:[[165,514,360],[201,371,265],[901,236,208],[755,514,360],[525,514,230],[523,301,182],[760,403,128]],x:640},
 {name:'Thorn Hollow',hint:'Hit the seed to root nearby enemies in vines.',color:'#a8ff7a',
 sky:['#102839','#216e65','#b5cf65'],layout:[[142,514,403],[168,264,203],[897,386,255],[622,514,516],[405,375,232],[652,243,189],[975,192,144]],x:695},
 {name:'Volt District',hint:'Strike the capacitor to fire electric bolts in both directions.',color:'#ff80ed',
 sky:['#100c36','#522379','#f0559d'],layout:[[181,514,342],[202,373,163],[919,334,182],[550,514,180],[757,514,342],[451,221,120],[711,205,122],[517,370,246]],x:580}
]
let mapIndex=0,ledges=[],stage
// Expand the outer lanes; preserve jump distances over breakable tiles and gaps.
let wing=0,stageLayout=[],leftKO,rightKO
function platform(index){
 const [x,y,w]=stageLayout[index]
 return [x,y,w,x,index]
}
function resetStage(){
 const a=arenas[mapIndex]
 wing=Math.max(0,seats().length-3)*80
 leftKO=-65-wing;rightKO=1345+wing
 stageLayout=a.layout.map(([x,y,w],i)=>{
  if(y===514){
   const left=x<300?wing:0,right=x+w>980?wing:0
   return [x-left,y,w+left+right]
  }
  if(i===1||i===2){
   const extra=wing*.24
   return [x+(i===1?-.53:.53)*wing-extra/2,y,w+extra]
  }
  return [x,y,w]
 })
 if(wing>=240){
  const heights=[[218,220],[377,377],[211,390],[390,223],[216,190],[232,233],[418,418],[228,228],[183,184],[226,406],[350,350],[201,201],[220,220],[225,225],[232,232],[360,360],[210,210],[277,277],[330,330]]
  const w=wing*.46,[left,right]=heights[mapIndex]
  stageLayout.push([121-wing,left,w],[1159+wing-w,right,w])
 }
 ledges=stageLayout.map((_,i)=>platform(i))
 broken.clear();hazards=[];water=999
 stage={x:a.x,y:477,cool:0,age:-1,team:-1,seen:new Set()}
}
function spawnPoint(i){
 const sign=i%2?1:-1
 const upper=ledges.find(l=>l[4]===i-5)
 if(i>=6&&upper)return {x:upper[0]+upper[2]/2,y:upper[1]}
 const offset=[wing>=160?175:246,370+wing,258+wing*.76,320+wing*.51][Math.floor(i/2)]
 const target=640+sign*offset
 const floors=ledges.filter(l=>stageLayout[l[4]][1]===514)
 const options=floors.map(([x,y,w])=>({x:Math.max(x+32,Math.min(x+w-32,target)),y}))
 return options.sort((a,b)=>Math.abs(a.x-target)-Math.abs(b.x-target))[0]
}
function triggerStage(p){
 if(stage.cool)return
 Object.assign(stage,{cool:mapIndex===2?450:300,age:0,team:p.team,seen:new Set()})
 burst(stage.x,stage.y,arenas[mapIndex].color,24)
 fx("zap");shake=7
}
function stageStep(){
 const s=stage
 if(s.cool&&!--s.cool)s.age=-1
 if(s.age>=0)s.age++
 if(mapIndex===2){
  if(s.age===24){
   ledges=ledges.filter(l=>l[4]!==4)
   drops=drops.filter(a=>a.floor!==484||a.x<525||a.x>755)
   for(let x=530;x<755;x+=36)burst(x,514,'#9cfaff',10)
  }
  if(s.age===324)ledges.push(platform(4))
 }
 if(!s.cool){
  for(const p of players){
   if(!p.lives||!active(p)||ranged.includes(action(p).kind))continue
   if(p.zones.some(a=>contact(a,s.x,s.y,21)))triggerStage(p)
  }
  for(const a of shots)if(!a.delay&&!a.rest&&Math.hypot(a.x-s.x,a.y-s.y)<=a.r+18)triggerStage(a.owner)
 }
 if(s.age<0||s.age>90||mapIndex===2)return
 for(const q of players){
  if(!q.lives||q.safe||q.dash||s.seen.has(q)||(mapIndex!==0&&q.team===s.team))continue
  const dx=q.x-s.x,d=Math.abs(dx),h=514-q.y
  if((mapIndex===0||mapIndex>=5)&&d<100&&h>=-10&&h<235){
   q.vy=-18;q.jumps=1;q.ground=false
  }else if(mapIndex===1&&s.age>=20&&d<94&&h>=-10&&h<244){
   q.damage+=18;q.vy=-16;q.vx=Math.sign(dx)*8;q.stun=18
  }else if(mapIndex===3&&s.age>=10&&d<204&&Math.abs(h)<55){
   q.vx=q.vy=0;q.stun=40;q.slow=110;q.damage+=9
  }else if(mapIndex===4&&Math.abs(d-s.age*10)<34&&Math.abs(h)<51){
   q.damage+=15;q.vx=Math.sign(dx)*14;q.vy=-8;q.stun=20
  }else continue
  q.attack=0;s.seen.add(q);impact(q,arenas[mapIndex].color,Math.sign(dx),true)
 }
}
function backdrop(){
 const a=arenas[mapIndex],g=c.createLinearGradient(0,0,0,640)
 a.sky.forEach((v,i)=>g.addColorStop(i/2,v));box(0,0,1280,720,g)
 const tick=time*.018
 if(mapIndex===6){
  for(let i=0;i<190;i++){
   const x=(i*739.47+time*(.04+i%3*.07))%1280,y=i*157.9%700
   dot(x,y,i%9===0?1.8:.85,'#dceafa')
  }
  const halo=c.createRadialGradient(360,405,25,360,405,450)
  halo.addColorStop(0,'#4f51a388');halo.addColorStop(1,'#4d43b000')
  box(0,0,1280,720,halo)
 }else if(mapIndex===4){
  dot(924,273,102,'#ff9a9277')
  for(let i=0;i<26;i++){
   const x=i*52,y=235+Math.sin(i*51)*86+90
   box(x,y,48,640,'#23184c')
   if(i%3===0)box(x+22,y-74,3,80,'#ff87ed')
   for(let j=0;j<12;j++)if((i+j)%3)box(x+7,y+10+j*18,32,4,j%2?'#aa50a3':'#4984b7')
  }
  for(let i=0;i<90;i++){
   let x=i*197%1300,y=(i*73+time*6)%670
   limb(x,y,x-5,y+14,1,'#b0faff66')
  }
 }else if(mapIndex===3){
  for(let i=0;i<14;i++){
   let x=i*105
   limb(x,0,x+58,670,48,'#123e42aa')
   for(let j=0;j<5;j++)dot(x+j*28,80+Math.sin(i+j)*47,98,'#15483e')
   let end=145+Math.sin(i*8)*90
   limb(x,0,x+12*Math.sin(tick+i),end,6,'#132f36')
   dot(x+12*Math.sin(tick+i),end,8,a.color)
  }
  for(let i=0;i<35;i++)dot(38*i,635+24*Math.sin(i),60,'#143c37')
 }else{
  dot(640,287,127,a.color+'33');dot(640,287,102,mapIndex===2?'#defcff':'#ffdda0')
  for(let j=0;j<2;j++)for(let i=-1;i<10;i++){
   let x=i*173+j*65,y=310+j*100+Math.sin(i*24+j)*76
   poly(j?'#251a43aa':'#47346777',x-270,660,x,y,x+260,660)
   if(mapIndex===2)poly('#dafbffbb',x-60,y+78,x,y,x+64,y+85,x+7,y+53,x-18,y+75)
   if(mapIndex===0)for(let n=0;n<4;n++)poly('#261b4344',x+n*14-20,y+n*21+34,x+n*14,y+n*21-21,x+n*14+20,y+n*21+34)
  }
  if(mapIndex===1){
   poly('#421931',167,620,555,261,730,261,1120,620)
   for(let j=0;j<6;j++){let x=563+j*31;limb(x,266,x+(j-3)*71,579,9,'#ff6536')}
   limb(555,262,730,262,13,a.color)
   for(let i=0;i<70;i++)dot(i*19,635+Math.sin(tick*3+i*.6)*7,24,'#fb5627')
  }
 }
 for(let i=0;i<74;i++){
  let y=(i*157+time*(mapIndex===2?1.4:-.8))%690
  dot((i*317+time*.3)%1280,(y+690)%690,1+i%3,a.color+'88')
 }
}
function stageArt(){
 const s=stage,b=arenas[mapIndex].color,t=s.age
 for(const [x,y,w] of ledges){
  if(w<1)continue
  drawSurface(x,y,w,b)
 }
 c.save();c.translate(s.x,514)
 if(t>=0&&t<91){
  if(mapIndex===0||mapIndex===1){
   const warn=mapIndex===1&&t<20
   box(-92,-(warn?8:238),184,warn?8:238,b+'44')
   for(let i=0;i<13;i++){
    let y=warn?0:-(t*7+i*29)%215
    limb(-85+i*14,y,-78+i*14,y-24,5,b+'bb')
   }
  }
  if(mapIndex===3)for(let i=-5;i<=5;i++){
   let x=i*38,y=-Math.min(76,t*5)+Math.sin(t*.13+i)*11
   limb(x,0,x+10,y,7,b);poly(b,x+7,y+20,x-11,y,x+10,y+9)
  }
  if(mapIndex===4)for(let d of [-1,1])for(let j=0;j<5;j++)limb(d*(t*10-j*12),-37+j%2*14,d*(t*10-j*12-12),-23-j%2*14,5,b)
 }
 if(mapIndex===2&&t>=24&&t<324){
  label('ICE   '+Math.ceil((324-t)/60),0,40,16,b);c.restore();return
 }
 c.translate(0,-37)
 if(s.cool){label(Math.ceil(s.cool/60)+'s',0,24,14,b);c.globalAlpha=.38}
 else dot(0,0,28+3*Math.sin(time*.1),b+'44')
 dot(0,0,21,ink)
 if(mapIndex===0){c.rotate(time*.045);for(let i=0;i<4;i++){c.rotate(Math.PI/2);poly(b,0,0,0,-18,12,-10)}}
 if(mapIndex===1)poly(b,0,-19,13,6,6,15,-10,11,-14,-4,-4,0)
 if(mapIndex===2)poly(b,0,-19,13,0,0,19,-13,0)
 if(mapIndex===3){dot(-5,1,8,b);poly(b,0,6,2,-12,14,-13,10,-1)}
 if(mapIndex>=5){
  c.rotate(time*.035)
  for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);poly(b,0,-17,7,-5,-7,-5)}
 }
 if(mapIndex===4)poly(b,5,-19,-13,3,-2,3,-5,19,14,-4,3,-4)
 c.restore()
}
arenas.push(
 {name:'Corsair Bay',hint:'Rocking deck • Dodge cannon fire and rising water',color:'#ffd679',sky:['#10274d','#5687a7','#ffa264'],layout:[[120,514,1040],[157,399,242],[905,399,218],[509,356,262],[548,205,184]],x:640},
 {name:'Orbit Lab',hint:'Zero gravity / Fly with WASD or arrows. Release to coast.',color:'#74fff5',sky:['#070825','#262457','#734d93'],layout:[[136,514,312],[319,278,151],[811,278,151],[832,514,312],[559,514,162],[491,78,298],[514,681,252],[44,189,132],[1104,189,132]],x:640},
 {name:'Lost Temple',hint:'Heavy hits break tiles • Avoid the spikes',color:'#ffe6a2',sky:['#43244f','#bb6451','#edd395'],layout:[[156,514,314],[216,378,210],[854,378,210],[810,514,314],[470,514,170],[640,514,170],[172,239,286],[822,239,286],[521,342,238]],x:640},
 {name:'Magma Crown',hint:'Watch for falling rocks and rising lava',color:'#ff9c54',sky:['#180c1a','#a62427','#fe8422'],layout:[[153,514,316],[197,326,149],[941,326,149],[811,514,316],[541,514,198],[390,392,156],[734,392,156],[554,242,172]],x:640},
 {name:'Midnight Express',hint:'Jump between cars • Duck below passing signals',color:'#ffb85b',sky:['#161736','#5d5483','#fe9570'],layout:[[118,514,337],[226,371,196],[915,272,211],[825,514,337],[503,514,274],[574,352,139],[405,197,192]],x:640}
)
let hazards=[],broken=new Map(),water=730
function mapTick(){
 const t=roundTime
 for(const [l,until] of broken)if(t>=until){ledges.push(l);broken.delete(l)}
 for(const l of [...ledges]){
  const idx=l[4]
  let dx=0,dy=0
  if(mapIndex===0&&idx===4)dx=l[3]+Math.sin(t*.015)*115-l[0]
  if(mapIndex===4&&idx===6)dy=360+Math.sin(t*.018)*57-l[1]
  if(mapIndex===9&&[0,3,4].includes(idx))dx=l[3]+Math.sin(t*.021+idx)*26-l[0]
  if(mapIndex===9&&idx===5)dx=l[3]+Math.cos(t*.017)*122-l[0]
  if(mapIndex===12){
   dx=l[3]+Math.sin(t*.018)*77-l[0];dy=stageLayout[idx][1]+Math.sin(t*.032+idx*.26)*24-l[1]
  }
  if(mapIndex===5)dy=stageLayout[idx][1]+13*Math.sin(t*.033)+(idx===1?1:idx===2?-1:0)*11*Math.cos(t*.033)-l[1]
  if(mapIndex===6&&(idx===1||idx===2)){
   const a=t*.022+(idx===1?0:Math.PI)
   dx=l[3]+100*Math.cos(a)-l[0];dy=280+84*Math.sin(a)-l[1]
  }
  const [x,y,w]=l
  for(const p of players){
   if(!p.lives)continue
   if(p.ground&&Math.abs(p.y-y)<1&&p.x>=x-8&&p.x<=x+w+8){p.x+=dx;p.y+=dy}
   if(!training&&active(p)&&p.heavy&&p.attack===action(p).end+action(p).span&&((mapIndex===7&&idx>=4)||(mapIndex>=5&&idx>0&&y<440))&&p.x>=x&&p.x<=x+w&&Math.abs(p.y-y)<8){
    broken.set(l,t+240);drops=drops.filter(a=>Math.abs(a.floor+30-y)>1||a.x<x||a.x>x+w);ledges=ledges.filter(a=>a!==l);burst(p.x,y,arenas[mapIndex].color,25);fx('stone')
   }
  }
  for(const a of shots)if(a.rest&&Math.abs(a.y+14-y)<1&&a.x>=x&&a.x<=x+w){a.x+=dx;a.y+=dy}
  for(const a of drops)if(a.x>=x&&a.x<=x+w&&Math.abs(a.floor+30-y)<1){
   a.x+=dx;a.floor+=dy
  }
  l[0]+=dx;l[1]+=dy
 }
 if(mapIndex<5&&mapIndex!==1)return
 water=mapIndex===1?690-255*Math.pow(Math.max(0,Math.sin(t*.009)),6):mapIndex===5?605+78*Math.sin(t*.011):mapIndex===8?562+87*Math.cos(t*.012):999
 if(mapIndex===5&&t%190===0)hazards.push({x:30-wing,y:466,vx:8+wing/100,vy:0,r:17})
 if(mapIndex===8&&t%68===0)hazards.push({x:230-wing+Math.random()*(815+2*wing),y:0,vx:0,vy:5,r:23})
 if(mapIndex===9&&t%200===0)hazards.push({x:1330+wing,y:285,vx:-8-wing/100,vy:0,r:38})
 if(mapIndex===7&&t%170===0)hazards.push({x:640,y:562,vx:0,vy:-2,r:33})
 for(const a of hazards){a.x+=a.vx;a.y+=a.vy}
 hazards=hazards.filter(a=>a.x>leftKO-15&&a.x<rightKO+55&&a.y<730&&(mapIndex!==7||a.y>427))
 for(const p of players)if(p.lives&&!p.safe&&!p.dash&&!p.hazard){
  const a=hazards.find(v=>Math.hypot(v.x-p.x,v.y-p.y+38)<v.r+23)
  if(a||p.y>water){
   p.hazard=50;p.damage+=mapIndex===5&&!a?3:12;p.vy=-13;p.vx=a?.vx||0;p.ground=false
   impact(p,arenas[mapIndex].color,1,true);fx('stone')
  }
 }
}
function scenery(){
 const t=roundTime
 landmark(t)
 if(mapIndex===5){
  for(let x of [270-wing*.52,640,1002+wing*.52]){const y=x===640?80:216
   limb(x,y,x,521,12,'#492e42')
   c.beginPath();c.moveTo(x,y+25);c.quadraticCurveTo(x+150,y+125,x+106,y+210)
   c.lineTo(x,y+195);c.quadraticCurveTo(x+25,y+111,x,y+25);c.fillStyle='#ffedc4';c.fill()
   poly('#c73c5e',x,y,x+65,y+10+Math.sin(t*.1)*6,x,y+24)}
  poly('#532e34',118-wing,514,1162+wing,514,997+wing,668,301-wing,668)
  for(let x=226-wing;x<1060+wing;x+=95){dot(x,567,20,'#ae643e');dot(x,567,14,ink)}
 }else if(mapIndex===6){
  dot(903,310,166,'#827ce8');dot(956,271,144,'#383268')
  c.beginPath();c.ellipse(902,310,263,44,-.3,0,7);c.strokeStyle='#e4dfff88';c.lineWidth=15;c.stroke()
 }else if(mapIndex===7){
  for(let x=80-wing;x<1280+wing;x+=210){box(x,176,61,435,'#633846');box(x-12,164,87,35,'#926058');box(x+10,205,9,380,'#bc8064')}
  poly('#593246',20-wing,169,640,0,1260+wing,169)
 }else if(mapIndex===8){
  poly('#421d32',-wing,655,532,235,751,235,1280+wing,655)
  for(let i=0;i<8;i++)limb(550+25*i,238,590+Math.sin(i*7)*270,607,9,'#ff5229')
 }else if(mapIndex===9){
  for(let i=0;i<Math.ceil((1679+2*wing)/73);i++){
   let x=(i*73-t*4%(1679+2*wing)+1679+2*wing)%(1679+2*wing)-100-wing
   box(x,210+60*Math.sin(i),53,440,'#272341')
   for(let j=0;j<9;j++)box(x+9,290+j*28,22,8,'#eab679')
  }
  for(const [x,y,w] of ledges)if(y>490){
   box(x,y,w,107,'#672e41')
   for(let n=15;n<w-28;n+=45)box(x+n,y+37,30,38,'#f7c66d')
  }
 }
}
function dangerArt(){
 if(mapIndex<5&&mapIndex!==1)return
 if(water<720){
  box(-300-wing,water,1900+2*wing,1100-water,mapIndex===5?'#136586bd':'#e6401fdf')
  for(let i=-20;i<55;i++)dot(i*38,water+15+6*Math.sin(i+time*.08),22,mapIndex===5?'#58c8d4':'#ff742d')
 }
 for(const a of hazards){
  if(mapIndex===7)poly('#ffc951',a.x-29,a.y+48,a.x,a.y-31,a.x+29,a.y+48)
  else if(mapIndex===9){box(a.x-25,a.y-100,50,135,ink);dot(a.x,a.y,20,'#ff4052')}
  else{dot(a.x,a.y,a.r+4,'#ffa96b');dot(a.x,a.y,a.r,ink)}
 }
}


function drawSurface(x,y,w,b){
 c.save();c.translate(x,y)
 const mid=w/2
 switch(mapIndex){
 case 10:case 12:
  oval(mid,21,mid,23,mapIndex===10?'#217d80':'#346843')
  for(let j=14;j<w-10;j+=27)dot(j,14,10,mapIndex===10?'#50b5a1':'#66964e')
  break
 case 0:
  poly(ink,0,0,w,0,w-23,32,w*.72,38,mid,Math.min(w*.35,135),w*.26,40,25,35)
  for(let j=12;j<w-23;j+=46)poly('#67405a',j,8,j+32,8,j+21,26+j%19)
  break
 case 1:case 8:
  poly('#301a2a',0,0,w,0,w-24,51,mid,80,15,46)
  for(let j=0;j<w-20;j+=35){
   const h=16+(j*13)%41
   poly('#100e21',j,6,j+33,6,j+24,h+19,j+9,h)
   limb(j+5,9,j+15,h*.65,2,'#f05132')
  }
  if(mapIndex===8)for(let j=15;j<w-15;j+=52)limb(j,9,j,25+8*Math.sin(j+time*.06),5,'#ffa13c')
  break
 case 2:
  poly('#244473',0,0,w,0,w-18,25,12,27)
  for(let j=0;j<w-13;j+=26)poly(j%4?'#74d4ed':'#4687cb',j,7,j+25,7,j+12,40+j%52)
  break
 case 3:
  poly('#40283e',0,0,w,0,w*.88,27,mid,41,w*.17,31)
  for(let j=9;j<w-12;j+=29){
   dot(j,10,12,'#24633c')
   limb(j,15,j+8*Math.sin(j+time*.035),33+j%62,4,'#448548')
  }
  break
 case 4:case 6:case 11:
  poly('#101531',0,0,w,0,w-15,26,w-35,31,24,31,0,16)
  box(14,8,w-28,11,'#3e456b')
  for(let j=21;j<w-24;j+=32)box(j,12,15,3,b)
  if(mapIndex===6)for(let j of [27,w-27]){
   box(j-11,24,22,12,ink)
   poly('#44dbff99',j-9,34,j+9,34,j,53+Math.sin(j+time*.16)*6)
   dot(j,34,5,white)
  }
  break
 case 5:
  box(0,0,w,18,'#733d37')
  for(let j=6;j<w-8;j+=26)limb(j,3,j,17,3,'#351f30')
  for(let j of [12,w-12])limb(j,4,j+Math.sign(mid-j)*28,34,6,'#4c2930')
  break
 case 7:
  box(0,0,w,24,'#693e42');box(8,24,w-16,9,'#442739')
  for(let j=8;j<w-24;j+=42)box(j,10,29,8,'#b07251')
  for(let j of [20,w-45])box(j,33,25,28,ink)
  break
 case 9:
  box(0,0,w,18,ink);box(8,13,w-16,8,'#ad5140')
  for(let j=22;j<w-15;j+=38)dot(j,11,3,white)
  if(y>490)for(let j of [48,w-48]){dot(j,107,21,ink);dot(j,107,11,'#897385')}
 }
 box(0,0,w,6,b);box(0,6,w,3,b+'77')
 c.restore()
}
function landmark(t){
 c.save()
 c.globalAlpha=.76
 switch(mapIndex){
  case 0:
   for(const d of [-1,1]){
    c.save();c.translate(640+d*(415+wing*.6),265)
    poly('#4c3259',-47,245,-13,0,13,0,47,245)
    c.rotate(t*.009*d)
    for(let j=0;j<4;j++){
     c.rotate(Math.PI/2);limb(0,0,117,0,5,'#603752')
     poly('#ffd197',28,3,117,3,111,31,35,17)
    }
    dot(0,0,16,'#4c3259');dot(0,0,7,'#ffd197');c.restore()
   }
   break
  case 1:
   for(let d of [-1,1]){
    const x=640+d*(310+wing*.4)
    poly('#351b31',x-58,591,x-32,104,x+32,104,x+56,591)
    for(let j=0;j<8;j++)box(x-29,139+j*51,58,7,'#ff7b47')
    for(let j=0;j<5;j++)dot(x+20*Math.sin(j+t*.02),105-(t*.65+j*28)%136,28+j*3,'#45223877')
    for(let j=0;j<12;j++){limb(x,119+j*24,x+12,129+j*24,4,'#a14b46')}
   }
   break
  case 2:
   for(let i=0;i<24;i++){
    const x=-wing+i*(1280+2*wing)/23,y=160+80*Math.cos(i*2+t*.013)
    poly('#83ffe62e',x,y,x+46,y+19,x+140,y+264,x+80,y+271)
   }
   for(let i=0;i<12;i++){
    const x=-wing+i*(1330+wing*2)/11,y=325+95*Math.sin(i*15)
    poly('#356796',x-49,610,x,y,x+46,610)
    poly('#86cde0',x-49,610,x,y,x-11,610)
   }
   break
  case 3:
   for(const d of [-1,1]){
    const x=640+d*(348+wing*.48)
    limb(x,662,x-d*40,84,78,'#133a36')
    for(let j=0;j<6;j++){
     const y=150+j*66,tip=x+Math.cos(j*9)*150
     limb(x-20*d,y+67,tip,y,26,'#173c38')
     dot(tip,y,54,'#246149');dot(tip+40,y-12,41,'#378756')
     dot(tip,y+16,11,'#dae76b')
    }
   }
   break
  case 4:
   for(const d of [-1,1]){
    const x=640+d*(267+wing*.56)
    box(x-46,135,92,519,'#1b1642');box(x-38,149,76,183,'#533173')
    for(let j=0;j<5;j++)poly('#ef79ed',x-26,169+j*32,x+26,184+j*32,x+26,192+j*32,x-26,177+j*32)
    limb(x,135,x,44,6,'#171431');dot(x,41,7,'#fd7381')
   }
   break
  case 6:
   c.translate(640,375);c.rotate(t*.002)
   for(let j=0;j<12;j++){
    c.rotate(Math.PI/6)
    c.beginPath();c.arc(0,0,272,0,.46);c.lineWidth=20;c.strokeStyle='#7772c855';c.stroke()
    limb(246,0,284,0,8,'#9eacdf66')
   }
   break
  case 7:
   for(let x of [337-wing*.55,943+wing*.55]){
    box(x-68,217,136,174,'#4d3044')
    for(let d of [-1,1])poly('#f2b878',x+d*54,255,x+d*11,269,x+d*17,281,x+d*48,274)
    poly('#bd7758',x,256,x-18,310,x+18,310)
    box(x-35,321,70,10,'#251d36')
   }
   break
  case 8:
   for(let i=0;i<21;i++){
    const u=(t*.006+i*.18)%1
    dot(640+Math.sin(i*32)*u*385,252-620*u*(1-u),4+i%7,'#ffb257')
   }
   break
  case 9:
   for(let i=0;i<7;i++){
    const x=(i*480-t*5%3360+3360)%3360-710
    box(x,94,13,497,'#19192f');limb(x,99,x+480,151,6,'#211b37')
    box(x-30,120,74,10,'#454461')
   }
 }
 c.restore()
}
