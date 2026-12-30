const profiles=Array.from({length:8},(_,i)=>({name:'P'+(i+1),icon:i}))
const badges=['★','◆','☀','♛','♞','♥','☾','⚡']
let viewers=0,streamBusy=false,lastStream=0,series=null,bestOf=1,tourney=false
const alias=i=>profiles[i].name
const dialog=document.createElement('dialog')
dialog.innerHTML=`<style>
dialog{background:#15142d;color:#fff4dc;border:1px solid #7a7196;border-radius:18px;width:min(90vw,860px);font:600 15px system-ui;padding:24px}
dialog::backdrop{background:#09071ad9}dialog h2{margin:0 0 12px;color:#72efe4}dialog section{display:flex;gap:14px;justify-content:space-between;flex-wrap:wrap}dialog input,dialog select,dialog button{background:#302b4d;color:white;border:1px solid #686482;border-radius:7px;font:inherit;padding:7px;margin:4px}dialog button{cursor:pointer}dialog button:hover{background:#564d85}dialog img{display:block;width:152px;border-radius:8px;margin:10px auto}dialog aside{text-align:center}dialog input{width:112px}dialog small{color:#cbc8e0}#playnow{background:#ffe299;color:#17142e}
</style><h2>SKYBREAK / Match setup</h2>
<section><div><div id="rosterEdit"></div>
<button id="balance">Balance teams</button><button id="shuffle">Shuffle teams</button><br>
<label>Series <select id="rounds"><option value="1">Single match</option><option value="3">Best of 3</option><option value="5">Best of 5</option></select></label>
<label><input style="width:auto" type="checkbox" id="cup">1v1 tournament</label>
</div><aside>Join as player<img src="/join.png"><small>Same Wi-Fi</small></aside><aside>Watch live<img src="/join.png?watch"><small>No player slot needed</small></aside></section>
<div id="rules"><label>Private code <input id="pin" inputmode="numeric" maxlength="4" placeholder="Open"></label><label><input type="checkbox" id="locks">Lock teams</label><label><input type="checkbox" id="fire">Friendly fire</label><label><input type="checkbox" id="confirmAll">Require ready</label><label>Lives <select id="stocks"><option>2</option><option>3</option><option>5</option></select></label></div><style>#rules input[type=checkbox]{width:auto}#rules input{width:65px}#rules{font-size:13px}</style><p id="ladder"></p><small>Choose bots and fighters in the lobby. Tournament entrants keep their seats. Tied rounds are replayed.</small>
<p><button id="playnow">Save and return</button><button id="cancelSetup">Cancel</button></p>`
document.body.append(dialog)
const ui=id=>dialog.querySelector('#'+id)
function profile(i,value){
 const [name,icon]=value.split('|')
 profiles[i]={name:name.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,10)||'P'+(i+1),icon:Math.abs(parseInt(icon)||0)%8}
}
function editSetup(){
 ui('pin').value=party.pin;ui('stocks').value=party.stocks
 for(const key of ['locks','fire','confirmAll'])ui(key).checked=party[key]
 const root=ui('rosterEdit');root.replaceChildren()
 for(const p of players){
  const row=document.createElement('div');row.dataset.id=p.i
  row.innerHTML='<small>P'+(p.i+1)+'</small> <input maxlength="10" aria-label="Name"><select aria-label="Avatar">'+badges.map(v=>'<option>'+v+'</option>').join('')+'</select><select aria-label="Team"><option>Blue</option><option>Red</option></select>'
  row.children[1].value=alias(p.i);row.children[2].selectedIndex=profiles[p.i].icon;row.children[3].selectedIndex=teams[p.i]
  if(ids.includes(p.i)){
   const kick=document.createElement('button');kick.textContent='Kick'
   kick.onclick=()=>ws.send(JSON.stringify({kick:p.i}));row.append(kick)
  }
  root.append(row)
 }
 ui('rounds').value=bestOf;ui('cup').checked=tourney
 const preview=()=>{
  const rows=[...root.children]
  ui('ladder').textContent=ui('cup').checked?'Round 1   '+rows.filter((_,i)=>i%2===0).map((r,i)=>r.children[1].value+' vs '+(rows[2*i+1]?.children[1].value||'bye')).join('    /    '):'Balanced teams differ by at most one player.'
 }
 root.oninput=ui('cup').onchange=preview;preview()
 ui('balance').onclick=ui('shuffle').onclick=e=>{
  const rows=[...root.children]
  if(e.target===ui('shuffle'))for(let i=rows.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
  else rows.sort((a,b)=>a.children[3].selectedIndex-b.children[3].selectedIndex)
  rows.forEach((r,i)=>r.children[3].selectedIndex=e.target===ui('shuffle')?i%2:Number(i>=Math.ceil(rows.length/2)))
 }
 ui('playnow').onclick=()=>{
  if(ui('pin').value&&!/^[0-9]{4}$/.test(ui('pin').value)){ui('pin').focus();ui('ladder').textContent='Enter four digits or leave the code empty.';return}
  party.pin=ui('pin').value;party.stocks=+ui('stocks').value
  for(const key of ['locks','fire','confirmAll'])party[key]=ui(key).checked
  for(const r of root.children){
   const i=+r.dataset.id;profile(i,r.children[1].value+'|'+r.children[2].selectedIndex);teams[i]=r.children[3].selectedIndex
  }
  bestOf=+ui('rounds').value;tourney=ui('cup').checked
  if(tourney){rule=0;training=boxes=false}
  confirms.clear();storeSeason();dialog.close();reset();syncRoom()
 }
 ui('cancelSetup').onclick=()=>dialog.close()
 dialog.showModal()
}
function beginSeries(){
 if(training||warm||(!tourney&&bestOf===1))return
 const list=players.map(p=>p.i)
 series={list,queue:list.slice(),next:[],score:{},round:1,done:false,bracket:[],duel:null}
 if(tourney)series.duel=series.queue.splice(0,2)
}
function seriesResult(winning){
 if(!series)return
 const s=series
 if(winning==null)return
 s.score[winning]=(s.score[winning]||0)+1
 if(s.score[winning]<=bestOf/2)return
 if(!tourney){s.done=true;return}
 const champ=s.duel[winning]
 s.bracket.push(s.duel.map(alias).join(' v ')+' → '+alias(champ))
 s.next.push(champ)
 if(s.queue.length===1)s.next.push(s.queue.shift())
 if(!s.queue.length){
  if(s.next.length===1){s.done=true;winner=alias(champ)+' • CHAMPION';return}
  s.round++;s.queue=s.next;s.next=[]
 }
 s.pending=s.queue.splice(0,2)
}
function advanceSeries(){
 if(!series||series.done){series=null;return false}
 if(series.pending){series.duel=series.pending;series.pending=null;series.score={}}
 keys.clear();mode='fight';reset();syncRoom();return true
}
function scoreboard(){
 if(!series)return
 const s=series
 const score=Object.entries(s.score).map(([id,n])=>(s.duel?alias(s.duel[id]):[1,15].includes(rule)?alias(+id):teamNames[id])+' '+n).join('    ')
 label((tourney?'BRACKET '+s.round+'    ':'')+'BEST OF '+bestOf+'    '+score,640,568,17,'#ffda88')
 if(s.duel){
  const next=s.pending||s.duel
  label(s.done?'Tournament complete':'Up next   '+next.map(alias).join(' vs '),640,600,19)
  const log=s.bracket.slice(-5)
  log.forEach((v,i)=>label(v,640,331+i*35,17,'#9eeaea'))
 }
}
function publish(t){
 if((!viewers&&!(fullMap&&mode==='ready'&&ids.length))||streamBusy||t-lastStream<100||ws?.readyState!==1||ws.bufferedAmount>240000)return
 lastStream=t;streamBusy=true
 canvas.toBlob(blob=>{streamBusy=false;if(blob&&ws.readyState===1)ws.send(blob)},'image/jpeg',.66)
}
