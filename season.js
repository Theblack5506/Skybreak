modes.push('Boss Raid','Juggernaut','Capture the Flag','Infection','Weapon Roulette')
arenas.push({name:'Skyfall City',hint:'Warning lights mark collapsing rooftops. Smash towers with heavy attacks.',color:'#5bffec',sky:['#172453','#4268ac','#ffab87'],layout:[[503,514,274],[195,343,205],[880,343,205],[118,514,337],[825,514,337],[470,240,340],[551,368,178]],x:640})
let raid,flags,scoreFlag,rocks,duel,bestClip,clipScore,ending,cityWarning
const hillX=()=>640+(245+wing*.5)*Math.sin(roundTime*.009)
const raidOn=()=>rule===5&&!training&&!warm
function seasonStart(){
 scoreFlag=[0,0];rocks=[];duel=null;bestClip=[];clipScore=-1;ending=null;cityWarning=null
 flags=[0,1].map(team=>({team,...spawnPoint(team),carrier:null}))
 let hp=230+115*players.length
 raid={x:640,y:450,hp,max:hp,target:640,attack:0}
 for(const p of players){
  p.hang=0;p.edgeCD=0
  if(training||warm)continue
  if(rule===5)p.team=0
  if(rule===6||rule===8){
   p.team=Number(p.i===0)
   if(p.team){p.form=900;p.boss=true;p.lives=rule===6?Math.max(3,players.length):3}
  }
 }
}
function seasonKO(p){
 if(training||warm)return
 let quality=p.damage+(p.source?.combo||0)*25+(p.source?80:0)
 if(quality>clipScore&&historyFrames.length){clipScore=quality;bestClip=historyFrames.slice()}
 for(const f of flags)if(f.carrier===p)f.carrier=null
 if(rule===8&&p.team===0){
  p.team=1;p.form=900;p.boss=true;p.lives=4;callout(p,'INFECTED')
 }
}
function recoverEdge(p){
 if(p.edgeCD)p.edgeCD--
 if(p.hang){
  if(--p.hang&&ledges.includes(p.anchor)&&!p.stun&&!keys.has(p.k[10])&&!keys.has(p.k[2])){
   p.x=p.anchor[0]+(p.side>0?p.anchor[2]:0)+p.side*12;p.y=p.anchor[1]+49;p.vx=p.vy=0;return true
  }
  p.hang=0;p.edgeCD=40
 }
 if(!p.edgeCD&&!p.ground&&!p.stun&&p.vy>1&&!gravityDir()&&![6,10].includes(mapIndex)&&!keys.has(p.k[10])){
  for(const l of ledges)for(const side of [-1,1]){
   const dx=(p.x-l[0]-(side>0?l[2]:0))*side
   if(dx>8&&dx<32&&p.y-l[1]>27&&p.y-l[1]<51&&keys.has(p.k[side>0?0:1])){
    p.anchor=l;p.side=side;p.hang=52;p.jumps=1;p.vy=0;return true
   }
  }
 }
 return false
}
function catchGear(a){
 const p=players.find(p=>p.lives&&p!==a.owner&&!p.lost&&!p.stun&&!p.attack&&(p.parry||keys.has(p.k[9]))&&Math.hypot(p.x-a.x,p.y-35-a.y)<55)
 if(!p)return false
 a.owner.lost=false;a.owner.bare=true;a.life=0
 p.gear=540;p.item=a.w-8;p.bare=false;callout(p,'STOLEN');syncRoom();return true
}
function powerLock(p){
 if(teamPower(p))return true
 const q=players.find(q=>q.lives&&q.team!==p.team&&time-q.lastUlt<18&&Math.abs(q.x-p.x)<440)
 p.lastUlt=time
 if(!q||duel)return false
 shots=shots.filter(a=>a.owner!==q||a.id===undefined)
 duel={pair:[p,q],n:65,points:[0,0]};fx('zap');return true
}
function seasonTick(){
 const t=roundTime,live=players.filter(p=>p.lives)
 if(duel){
  const {pair,points}=duel
  pair.forEach((p,i)=>{p.safe=3;p.vx=p.vy=0;if(p.bot&&t%9===0)points[i]++})
  if(!--duel.n||pair.some(p=>!p.lives)){
   pair.forEach((p,i)=>{if(points[i]<=points[1-i]){p.damage+=25;p.stun=26;p.vy=-12;p.vx=Math.sign(p.x-pair[1-i].x)*21;burst(p.x,p.y,p.color,26)}})
   duel=null
  }
 }
 if(training||warm)return
 if(rule===9&&t%900===1){
  shots=shots.filter(a=>!a.thrown)
  for(const p of live){p.lost=p.bare=false;p.item=Math.floor(Math.random()*12)-8;p.gear=901;callout(p,weaponTitle(p))}
  syncRoom()
 }
 if(rule===7)for(const f of flags){
  if(!f.carrier)f.carrier=live.find(p=>p.team!==f.team&&Math.hypot(p.x-f.x,p.y-f.y)<57)
  const p=f.carrier
  if(p&&p.lives){
   const home=flags[p.team]
   if(Math.hypot(p.x-home.x,p.y-home.y)<62){
    f.carrier=null;p.stats.points+=600;callout(p,'CAPTURE');fx('zap')
    if(++scoreFlag[p.team]>=3)ending=p.team
   }
  }
 }
 if(raidOn()||mapIndex===12){
  raid.x=640+Math.sin(t*.014)*(295+wing*.6);raid.y=445+Math.sin(t*.041)*46
  const period=raid.hp<raid.max/2?100:160
  if(t%period===1&&live.length){raid.target=live[Math.floor(t/period)%live.length].x;raid.attack=55}
  if(raid.attack&&!--raid.attack){
   for(const p of live)if(Math.abs(p.x-raid.target)<83&&!p.safe&&!p.dash){p.damage+=18;p.vx=(p.x<raid.target?-1:1)*(12+p.damage*.08);p.vy=-13;p.stun=23}
   shake=13;fx('blast')
  }
  if(raidOn()){
   const hit=(p,n)=>{raid.hp=Math.max(0,raid.hp-n);p.stats.damage+=n;p.meter=Math.min(100,p.meter+n);burst(raid.x,raid.y-60,p.color,8)}
   for(const p of live)if(active(p)&&Math.abs(p.x-raid.x)<range(p)+75&&Math.abs(p.y-raid.y)<154&&p.raidHit!==p.stats.attempts){p.raidHit=p.stats.attempts;hit(p,action(p).damage*(p.form?2:1))}
   for(const a of shots)if(!a.rest&&!a.delay&&!a.raidHit&&Math.hypot(a.x-raid.x,a.y-raid.y+65)<88+a.r){a.raidHit=true;hit(a.owner,a.damage||12)}
   if(!raid.hp||!live.length)ending=raid.hp?1:0
  }
 }
 if(mapIndex===13){
  if(t%240===150){const roofs=ledges.filter(l=>l[4]>0&&l[4]<7);cityWarning=roofs[Math.floor(t/240)%roofs.length]}
  if(t%240===0&&cityWarning){breakLedge(cityWarning);cityWarning=null}
  for(const a of rocks){a.y+=a.vy+=.45
   for(const p of live)if(!p.safe&&!p.hazard&&Math.hypot(a.x-p.x,a.y-p.y+38)<33){p.damage+=9;p.stun=12;p.hazard=32;p.vy=-7}}
  rocks=rocks.filter(a=>a.y<740)
 }
}
function weaponTitle(p){return loot[p.item]||arms[p.item>=4?p.item+5:p.item+8]||'Whip'}
function seasonArt(){
 const t=roundTime
 if(mapIndex===13)for(const l of ledges){
  let [x,y,w]=l
  box(x,y+12,w,740,ink)
  for(let i=14;i<w-12;i+=26)for(let j=34;j<700-y;j+=33)box(x+i,y+j,10,15,l===cityWarning?'#ff414f':(i+j)%3?'#345783':'#6cebdc')
 }
 if(mapIndex===13)for(const [x,y,w] of ledges)drawSurface(x,y,w,arenas[13].color)
 for(const a of rocks)box(a.x-8,a.y-8,16,16,'#ff9960')
 if(rule===3&&!warm&&!training){let x=hillX();box(x-110,416,220,98,'#ffe24a44');limb(x-110,510,x+110,510,7,'#ffe275')}
 if(rule===7&&!training&&!warm)for(const f of flags){
  let {x,y}=f.carrier||f
  if(f.carrier)y-=65
  dot(f.x,f.y,18,teamColors[f.team]);limb(x,y,x,y-87,5,white)
  poly(teamColors[f.team],x,y-87,x+51,y-69,x,y-51)
 }
 if((raidOn()||mapIndex===12)&&!training&&!warm){
  const {x,y,attack,target}=raid
  if(attack){box(target-83,-90,166,900,'#ff303055');label('!',target,240,45,white)}
  c.save();c.translate(x,y-71)
  for(const d of [-1,1]){
   poly('#ffb76a',d*30,-44,d*99,-123,d*74,-20)
   for(let i=0;i<6;i++)dot(d*(70+i*16),i*10+Math.sin(t*.06+i)*18,29-i*2,'#3d254f')
  }
  dot(0,0,85,'#291937');dot(0,-10,68,'#82365b')
  for(const d of [-1,1]){limb(16*d,-4,53*d,-26,14,attack?'#ff5444':'#ffec93');poly(white,d*22,28,d*40,26,d*31,57)}
  limb(-40,24,40,24,8,ink);c.restore()
 }
 if(duel){const [a,b]=duel.pair;limb(a.x,a.y-40,b.x,b.y-40,15,'#ffce69');label('TAP ATTACK   '+duel.points.join(' / '),(a.x+b.x)/2,240,21)}
}
function seasonHUD(){
 if(training||warm||mode!=='fight')return
 const msg=raidOn()?'RAID    '+raid.hp+' / '+raid.max:rule===7?'FLAGS    '+scoreFlag.join(' : ')+'    FIRST TO 3':rule===9?'ROULETTE    '+Math.ceil((900-(roundTime-1)%900)/60)+'s':rule===8?'SURVIVORS    '+players.filter(p=>p.lives&&!p.team).length:''
 if(msg){box(463,160,354,28,ink);label(msg,640,181,17,'#ffda87')}
 if(roundTime<84){
  const w=Math.min(215,1210/players.length)
  players.forEach((p,i)=>{
   const x=640+(i-(players.length-1)/2)*w,y=390+Math.max(0,16+i*3-roundTime)*12
   c.save();c.globalAlpha=Math.min(1,(84-roundTime)/20)
   box(x-w*.47,y-104,w*.94,149,ink);box(x-w*.47,y-104,w*.94,4,p.color)
   fighter({...p,x,y,attack:0,ground:true,flash:0,safe:0});label(alias(p.i),x,y+26,17,p.color);c.restore()
  })
 }
}
let ranks={}
try{
 const s=JSON.parse(localStorage.getItem('chaos-season')||localStorage.getItem('skybreak-season')||'{}')
 if(s.profiles)profiles.splice(0,8,...s.profiles)
 if(s.styles)costumes.splice(0,8,...s.styles)
 ranks=s.ranks||{}
}catch{}
function storeSeason(){
 try{localStorage.setItem('chaos-season',JSON.stringify({profiles,styles:costumes,ranks}))}catch{}
}
function career(i){return ranks['@'+alias(i)]||{wins:0,games:0,ko:0,damage:0,mvp:0,combo:0}}
function unlocks(i){const a=career(i);return Number(a.games>=1)+Number(a.wins>=3)}
function saveRanks(side){
 for(const p of players)if(!p.bot){
  const a=career(p.i)
  a.games++;a.wins+=Number(side===p.team);a.ko+=p.stats.ko;a.damage+=p.stats.damage
  a.mvp+=Number(best===p);a.combo=Math.max(a.combo,p.stats.combo);ranks['@'+alias(p.i)]=a
 }
 storeSeason()
}
const ranking=document.createElement('dialog')
document.body.append(ranking)
function showRanks(){
 ranking.innerHTML='<h2>CHAOS / Local legends</h2><p>Play a round to earn Solar gold. Win three for Polar crystal. Cycle skins with X or slash.</p><table style="width:100%;text-align:left;line-height:2"><thead><tr><th>Player</th><th>Wins</th><th>Games</th><th>KOs</th><th>Damage</th><th>MVP</th><th>Medals</th></tr></thead><tbody></tbody></table><p>Medals reward a win, a three-hit combo, ten KOs and an MVP.</p><button>Return to lobby</button>'
 for(const [key,a] of Object.entries(ranks).sort((a,b)=>b[1].wins-a[1].wins||b[1].ko-a[1].ko)){
  const row=ranking.querySelector('tbody').insertRow()
  for(const value of [key.slice(1),a.wins,a.games,a.ko,a.damage,a.mvp,[a.wins&&'Victor',a.combo>=3&&'Chain',a.ko>=10&&'Hunter',a.mvp&&'Star'].filter(Boolean).join(' / ')])row.insertCell().textContent=value
 }
 ranking.querySelector('button').onclick=()=>ranking.close();ranking.showModal()
}
function medalArt(){
 const t=performance.now()*.002
 for(let j=0;j<18;j++)dot(190+Math.cos(j*7+t)*78,615+Math.sin(j*7+t)*70,2+j%3,'#ffd668')
 label('MVP',190,555,16,'#ffd668')
}
function finishTint(p,b){
 if(p.legend)return '#ffe154'
 if(p.style<5)return b
 c.shadowColor=p.color;c.shadowBlur=14
 return p.style===5?'#ffdc69':'#eaffff'
}
function evolveArt(p,t){
 const h=p.hero
 if(h===3)for(let j=0;j<6;j++)poly('#ff7037',-33+j*9,-55,-41+j*9,-98+Math.sin(j+t*.15)*10,-21+j*9,-56)
 if(h===0)for(const d of [-1,1])for(let j=0;j<3;j++)poly('#d6fbff',d*(24+j*6),-30,d*(42+j*7),-5,d*(32+j*6),-28)
 if(h===1)for(let j=0;j<6;j++)dot(-40-j*9,-30+Math.sin(t*.16+j)*12,11-j,'#ff862f')
 if(h===6)for(const d of [-1,1])for(let j=0;j<5;j++)limb(d*(18+j*13),-55+j%2*15,d*(31+j*13),-55+(j+1)%2*15,3,'#afffff')
 if(h===7){limb(-46,0,-32,-104,5,'#c184ff');poly('#efe2ff',-34,-105,5,-115,34,-87,-5,-99,-36,-94)}
}
function nightSky(){
 const night=(1-Math.cos(roundTime*.0018))*.5
 box(0,0,1280,720,'rgba(6,9,49,'+night*.65+')')
 c.save();c.globalAlpha=night
 for(let j=1;j<70;j++)dot(j*413%1280,j*137%402,1+j%2,white)
 dot(1030,208,34,'#fff9de');c.restore()
 for(const p of players)if(p.lives&&(p.form||p.attack)){
  const x=640+(p.x-camera.x)*camera.z,y=360+(p.y-camera.y)*camera.z
  const g=c.createRadialGradient(x,y,0,x,y,160)
  g.addColorStop(0,p.color+'77');g.addColorStop(1,p.color+'00');box(x-160,y-160,320,320,g)
 }
}
const track=new Audio('/battle.wav')
track.loop=true;track.volume=.16
let cueBuffer,starting=false
fetch('/cues.wav').then(r=>r.arrayBuffer()).then(async bytes=>{
 if(window.OfflineAudioContext)cueBuffer=await new OfflineAudioContext(1,1,48000).decodeAudioData(bytes)
}).catch(()=>{})
function cue(n,speed){
 if(!sound||muted||!cueBuffer)return
 const a=sound.createBufferSource(),g=sound.createGain()
 const voice=n>=3,t=sound.currentTime
 a.buffer=cueBuffer
 const rate=speed*[1,.59,1.55,.45,1.26,1.68][n]
 a.playbackRate.setValueAtTime(rate,t)
 a.playbackRate.exponentialRampToValueAtTime(rate*(voice?.54:.85),t+.38)
 const filter=sound.createBiquadFilter()
 filter.type=voice?'bandpass':'lowpass';filter.frequency.value=[6200,650,9800,430,1680,4800][n]
 g.gain.value=voice?.53:.18
 a.connect(filter).connect(g).connect(sound.destination)
 a.start(0,voice||n===2?2.48:0,voice?.96:.38)
}
function musicTick(){
 if(mode!=='fight'||muted||!sound){if(!track.paused)track.pause();return}
 if(track.paused&&!starting&&!track.error){starting=true;track.play().catch(()=>{}).finally(()=>setTimeout(()=>starting=false,1500))}
 const urgent=players.some(p=>p.lives===1||p.damage>115)||raidOn()&&raid.hp<raid.max/3
 const rate=urgent?1.12:1;if(track.playbackRate!==rate){track.playbackRate=rate;track.volume=urgent?.24:.16}
}
