// ===== Morse core =====
const MORSE={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",0:"-----",1:".----",2:"..---",3:"...--",4:"....-",5:".....",6:"-....",7:"--...",8:"---..",9:"----."};
const REV=Object.fromEntries(Object.entries(MORSE).map(([k,v])=>[v,k]));
const UNIT=90; // ms per dit
let ctx;const audio=()=>ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let playToken=0;
async function playMorse(text,lampEl,onLamp){
  const my=++playToken;const ac=audio();
  for(const ch of text.toUpperCase()){
    if(ch===" "){await sleep(UNIT*7);continue}
    for(const s of (MORSE[ch]||"")){
      if(my!==playToken)return;
      const d=s==="."?UNIT:UNIT*3;
      const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=650;g.gain.value=.15;
      o.connect(g).connect(ac.destination);o.start();lampEl&&lampEl.classList.add("on");onLamp&&onLamp(true);
      await sleep(d);o.stop();lampEl&&lampEl.classList.remove("on");onLamp&&onLamp(false);await sleep(UNIT);
    }
    await sleep(UNIT*2);
  }
}
// ===== Screens =====
const $=id=>document.getElementById(id);
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));if(id==="tutorial")tutStart()}
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>show(b.dataset.go));
const callsign=()=>($("callsign").value.trim()||"SAILOR").toUpperCase();

// ===== Tutorial (Koch method: introduce letters gradually) =====
const ORDER="ETIANMSURWDKGOHVFLQZXBCJYP0123456789".split("");
const STAGES=[[0,4],[0,8],[0,14],[0,20],[0,26],[0,36]];
let tut={stage:0,cur:null,streak:0};
function tutPool(){return ORDER.slice(...STAGES[tut.stage])}
function tutStart(){tut.streak=0;tutNext()}
function tutNext(){
  const pool=tutPool();$("tutStage").textContent=`Stage ${tut.stage+1}/${STAGES.length}`;
  $("tutBrief").textContent=`Recruit, learn the signals: ${pool.join(" ")}. Get 8 in a row to be promoted.`;
  tut.cur=pool[Math.floor(Math.random()*pool.length)];
  const fresh=tut.streak<2&&pool.slice(-4).includes(tut.cur); // show newest letters at first
  $("tutLetter").textContent=fresh?tut.cur:"?";$("tutCode").textContent=fresh?MORSE[tut.cur]:"";
  $("tutInput").value="";$("tutBar").style.width=(tut.streak/8*100)+"%";
  playMorse(tut.cur,$("tutLamp"));
}
$("tutPlay").onclick=()=>playMorse(tut.cur,$("tutLamp"));
$("tutShow").onclick=()=>{$("tutLetter").textContent=tut.cur;$("tutCode").textContent=MORSE[tut.cur];tut.streak=0};
$("tutInput").oninput=e=>{
  const v=e.target.value.toUpperCase();if(!v)return;
  if(v===tut.cur){tut.streak++;$("tutFeedback").innerHTML=`<span class=ok>✔ Correct! ${tut.cur} = ${MORSE[tut.cur]}</span>`;
    if(tut.streak>=8&&tut.stage<STAGES.length-1){tut.stage++;tut.streak=0;$("tutFeedback").innerHTML+=" 🎖 PROMOTED!"}}
  else{tut.streak=0;$("tutFeedback").innerHTML=`<span class=bad>✘ That was ${tut.cur} (${MORSE[tut.cur]})</span>`}
  setTimeout(tutNext,900);
};
// Telegraph key
let keyDown=0,keyBuf="",gapT;
function kDown(){if(keyDown)return;keyDown=performance.now();clearTimeout(gapT);$("telegraph").classList.add("down");
  const ac=audio();window._o=ac.createOscillator();const g=ac.createGain();g.gain.value=.15;_o.frequency.value=650;_o.connect(g).connect(ac.destination);_o.start()}
function kUp(){if(!keyDown)return;const d=performance.now()-keyDown;keyDown=0;_o.stop();$("telegraph").classList.remove("down");
  keyBuf+=d<UNIT*2?".":"-";$("keyOut").textContent=keyBuf;
  gapT=setTimeout(()=>{$("keyDecoded").textContent+=REV[keyBuf]||"?";keyBuf="";$("keyOut").textContent=""},UNIT*5)}
$("telegraph").addEventListener("pointerdown",kDown);$("telegraph").addEventListener("pointerup",kUp);$("telegraph").addEventListener("pointerleave",kUp);
document.addEventListener("keydown",e=>{if(e.code==="Space"&&$("tutorial").classList.contains("active")&&document.activeElement!==$("tutInput")){e.preventDefault();kDown()}});
document.addEventListener("keyup",e=>{if(e.code==="Space")kUp()});

// ===== Question bank (the "disguised" recall) =====
const WORDS=["SOS","SHIP","PORT","FLEET","NAVY","SUB","RADAR","SONAR","ANCHOR","DECK","HULL","FIRE","CODE","WAVE","TIDE","MAST","BOW","STERN"];
const MSGS=["ENEMY NORTH","DIVE NOW","HOLD FIRE","RADAR UP","ALL CLEAR","SHIP SUNK"];
function makeQ(level){const r=a=>a[Math.floor(Math.random()*a.length)];
  if(level==1)return r(ORDER.slice(0,26))+r(ORDER.slice(0,26));
  if(level==2)return r(WORDS);return r(MSGS)}

// ===== Multiplayer via PeerJS (works on static GitHub Pages) =====
let peer,conns=[],isHost=false,players={},hostConn=null,myId=null;
function rid(){return "MORSE-"+Math.random().toString(36).slice(2,7).toUpperCase()}
function renderPlayers(){$("playerList").innerHTML=Object.values(players).map(p=>`<li>⚓ ${p.name}</li>`).join("")}
function broadcast(m){conns.forEach(c=>c.open&&c.send(m))}
$("hostBtn").onclick=()=>{
  const code=rid();peer=new Peer(code);isHost=true;
  peer.on("open",id=>{myId=id;players[id]={name:callsign(),score:0};renderPlayers();
    $("roomInfo").innerHTML=`Room code: <b>${code.replace("MORSE-","")}</b> — share it with your crew`;
    ["roundsWrap","levelWrap","startBtn"].forEach(i=>$(i).hidden=false)});
  peer.on("connection",c=>{conns.push(c);c.on("data",m=>hostHandle(c,m));c.on("close",()=>{delete players[c.peer];renderPlayers();broadcast({t:"players",players})})});
  peer.on("error",e=>$("roomInfo").textContent="Error: "+e.type);
};
$("joinBtn").onclick=()=>{
  const code="MORSE-"+$("joinCode").value.trim().toUpperCase();peer=new Peer();
  peer.on("open",id=>{myId=id;hostConn=peer.connect(code);
    hostConn.on("open",()=>{hostConn.send({t:"join",name:callsign()});$("roomInfo").textContent="Aboard! Waiting for host..."});
    hostConn.on("data",clientHandle)});
  peer.on("error",e=>$("roomInfo").textContent="Error: "+e.type);
};
function hostHandle(c,m){
  if(m.t==="join"){players[c.peer]={name:m.name,score:0};renderPlayers();broadcast({t:"players",players})}
  if(m.t==="answer")judge(c.peer,m.a);
}
function clientHandle(m){
  if(m.t==="players"){players=m.players;renderPlayers();renderScores()}
  if(m.t==="round")startRound(m);
  if(m.t==="hit")onHit(m);
  if(m.t==="end")endGame(m.players);
}
function send(m){isHost?hostHandle({peer:myId},m):hostConn.send(m)}

// ===== Game logic (host authoritative) =====
let G={round:0,total:10,level:1,q:"",answered:{},start:0,timer:null,solo:false,hp:100};
$("startBtn").onclick=()=>{G.total=Math.min(30,Math.max(3,+$("rounds").value||10));G.level=+$("level").value;G.round=0;
  Object.values(players).forEach(p=>p.score=0);broadcast({t:"players",players});hostNext()};
$("soloBtn").onclick=()=>{isHost=true;G.solo=true;myId="me";players={me:{name:callsign(),score:0}};conns=[];G.total=10;G.level=1;G.round=0;G.hp=100;hostNext()};
function hostNext(){
  if(G.round>=G.total){const m={t:"end",players};broadcast(m);endGame(players);return}
  G.round++;G.q=makeQ(G.level);G.answered={};
  if(G.solo&&G.round>3)G.level=G.round>7?3:2; // solo escalates
  const m={t:"round",round:G.round,total:G.total,q:G.q,time:8000+G.q.length*2500};broadcast(m);startRound(m);
}
function judge(pid,a){
  if(G.answered[pid])return;
  const ok=a.trim().toUpperCase()===G.q;
  if(!ok){sendTo(pid,{t:"hit",ok:false,pid});return}
  const rank=Object.keys(G.answered).length;G.answered[pid]=1;
  const pts=Math.max(10,100-rank*25-Math.floor((Date.now()-G.start)/200));
  players[pid].score+=pts;const m={t:"hit",ok:true,pid,name:players[pid].name,pts,players};broadcast(m);onHit(m);
  if(Object.keys(G.answered).length===Object.keys(players).length){clearTimeout(G.timer);setTimeout(hostNext,1500)}
}
function sendTo(pid,m){if(pid===myId)onHit(m);else conns.find(c=>c.peer===pid)?.send(m)}

// ===== Client-side round & rendering =====
let ship={x:0,lamp:false,sunk:false,speed:1},cur={};
function startRound(m){
  show("game");cur=m;G.start=Date.now();ship={x:-80,lamp:false,sunk:false,speed:860/(m.time/16)};
  $("roundInfo").textContent=`Wave ${m.round}/${m.total}`;$("answer").value="";$("answer").disabled=false;$("answer").focus();
  $("gameFeedback").textContent="📡 Incoming signal...";renderScores();
  const loop=()=>playMorse(m.q,null,on=>ship.lamp=on).then(()=>{if(!ship.sunk&&cur===m)setTimeout(loop,700)});loop();
  if(isHost){clearTimeout(G.timer);G.timer=setTimeout(()=>{
    if(G.solo&&!G.answered.me){G.hp-=20;$("hp").textContent="🏰 Base hull: "+G.hp;if(G.hp<=0)G.round=G.total}
    broadcast({t:"hit",ok:false,timeout:true,q:G.q});onHit({ok:false,timeout:true,q:G.q});setTimeout(hostNext,1800)},m.time)}
}
function onHit(m){
  if(m.timeout){playToken++;$("answer").disabled=true;$("gameFeedback").innerHTML=`<span class=bad>💥 Ship broke through! Signal was "${m.q}" (${[...m.q].map(c=>MORSE[c]||"/").join(" ")})</span>`;return}
  if(!m.ok){$("gameFeedback").innerHTML=`<span class=bad>✘ Torpedo missed — wrong code, try again!</span>`;return}
  if(m.players)players=m.players;renderScores();
  if(m.pid===myId){ship.sunk=true;playToken++;$("answer").disabled=true;$("gameFeedback").innerHTML=`<span class=ok>🎯 DIRECT HIT! +${m.pts}</span>`}
  else $("gameFeedback").innerHTML+=`<br>⚓ ${m.name} hit the target (+${m.pts})`;
}
$("answer").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.value.trim())send({t:"answer",a:e.target.value}),e.target.select()});
function renderScores(){$("scoreboard").innerHTML=Object.values(players).sort((a,b)=>b.score-a.score).map(p=>`<li>${p.name}: ${p.score}</li>`).join("")}
function endGame(ps){playToken++;clearTimeout(G.timer);show("result");
  $("finalBoard").innerHTML=Object.values(ps).sort((a,b)=>b.score-a.score).map((p,i)=>`<li>${["🥇","🥈","🥉"][i]||"⚓"} ${p.name} — ${p.score}</li>`).join("");G.solo=false}

// ===== Canvas: naval base scene =====
const cv=$("sea"),c2=cv.getContext("2d");let t=0;
function draw(){t++;const W=cv.width,H=cv.height;
  c2.fillStyle="#061a2e";c2.fillRect(0,0,W,H);
  c2.fillStyle="#fff";for(let i=0;i<40;i++)c2.fillRect((i*97)%W,(i*53)%140,2,2);
  c2.fillStyle="#0a3d62";c2.fillRect(0,200,W,H-200);
  c2.strokeStyle="#1e6091";for(let y=210;y<H;y+=18){c2.beginPath();for(let x=0;x<W;x+=10)c2.lineTo(x,y+Math.sin((x+t*2+y)/30)*3);c2.stroke()}
  // base
  c2.fillStyle="#555";c2.fillRect(W-120,150,120,60);c2.fillStyle="#777";c2.fillRect(W-90,100,30,50);
  c2.fillStyle="#ffd166";c2.fillText("NAVAL BASE",W-110,175);
  if($("game").classList.contains("active")&&!ship.sunk)ship.x=Math.min(ship.x+ship.speed,W-200);
  // enemy ship
  const sy=195+Math.sin(t/20)*3;
  if(!ship.sunk){c2.fillStyle="#3b3b3b";c2.beginPath();c2.moveTo(ship.x,sy);c2.lineTo(ship.x+110,sy);c2.lineTo(ship.x+95,sy+20);c2.lineTo(ship.x+12,sy+20);c2.fill();
    c2.fillRect(ship.x+40,sy-25,30,25);c2.fillRect(ship.x+52,sy-45,4,20);
    c2.fillStyle=ship.lamp?"#fff7b0":"#333";c2.beginPath();c2.arc(ship.x+54,sy-50,ship.lamp?9:5,0,7);c2.fill();
    if(ship.lamp){c2.fillStyle="rgba(255,240,150,.25)";c2.beginPath();c2.arc(ship.x+54,sy-50,30,0,7);c2.fill()}}
  else{c2.fillStyle="orange";for(let i=0;i<8;i++){c2.beginPath();c2.arc(ship.x+55+Math.sin(t+i)*30,sy-Math.random()*30,8,0,7);c2.fill()}}
  if(cur.time&&$("game").classList.contains("active"))$("timer").textContent="⏱ "+Math.max(0,((cur.time-(Date.now()-G.start))/1000)).toFixed(1)+"s";
  requestAnimationFrame(draw)}
draw();
