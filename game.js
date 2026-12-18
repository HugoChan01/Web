// ===== Morse core =====
const MORSE={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",0:"-----",1:".----",2:"..---",3:"...--",4:"....-",5:".....",6:"-....",7:"--...",8:"---..",9:"----."};
const REV=Object.fromEntries(Object.entries(MORSE).map(([k,v])=>[v,k]));
const $=id=>document.getElementById(id);
let UNIT=1200/13; // ms per dit, from WPM
function setWpm(w){UNIT=1200/w;$("wpmLbl").textContent=w;localStorage.setItem("morseWpm",w);if($("kGapLbl"))$("kGapLbl").textContent=(UNIT*3/1000).toFixed(1)+"s"}
$("wpm").oninput=e=>setWpm(+e.target.value);
{const w=+localStorage.getItem("morseWpm")||13;$("wpm").value=w;setWpm(w)}
let ctx;const audio=()=>{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume();return ctx};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=c=>(MORSE[c]||"").replace(/\./g,"•").replace(/-/g,"—");

// ===== Synchronized light + sound (single audio clock) =====
let playToken=0,SEGS=[],curOsc=null,keyLamp=0;
function stopMorse(){playToken++;SEGS=[];if(curOsc){try{curOsc.stop()}catch(e){}curOsc=null}}
function playMorse(text){
  stopMorse();const my=playToken,ac=audio();
  const u=UNIT/1000;let t=ac.currentTime+0.08;const segs=[];
  for(const ch of text.toUpperCase()){
    if(ch===" "){t+=u*4;continue}
    for(const s of (MORSE[ch]||"")){const d=s==="."?u:u*3;segs.push([t,t+d]);t+=d+u}
    t+=u*2;
  }
  const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
  o.frequency.value=650;f.type="lowpass";f.frequency.value=1800;
  g.gain.setValueAtTime(0,ac.currentTime);
  for(const [s,e] of segs){g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.18,s+.005);g.gain.setValueAtTime(.18,e);g.gain.linearRampToValueAtTime(0,e+.005)}
  o.connect(f).connect(g).connect(ac.destination);o.start();o.stop(t+.1);curOsc=o;SEGS=segs;
  return new Promise(r=>o.onended=()=>r(my===playToken));
}
const audioNow=()=>ctx?ctx.currentTime-(ctx.outputLatency||ctx.baseLatency||0):0;
function activeSeg(){const t=audioNow();return SEGS.findIndex(([s,e])=>t>=s&&t<=e)}
function lampLevel(){
  let v=keyLamp;if(ctx){const t=audioNow();
  for(const [s,e] of SEGS){if(t<s)break;
    if(t<=e)v=Math.max(v,1-Math.exp(-(t-s)/0.010));
    else if(t<e+0.15)v=Math.max(v,Math.exp(-(t-e)/0.035))}}
  return v>0.02?v*(0.94+Math.random()*0.06):0;
}
function paintLamp(el,v){
  el.style.background=`radial-gradient(circle at 45% 40%, rgba(255,255,240,${.08+v*.92}), rgba(255,220,110,${.08+v*.85}) 45%, rgba(50,42,25,${1-v*.5}) 78%)`;
  el.style.boxShadow=`0 0 ${8+v*70}px ${v*28}px rgba(255,230,140,${v*.75}), inset 0 0 14px rgba(0,0,0,${.85-v*.65})`;
}

// ===== Screens =====
function show(id){stopMorse();document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));if(id==="tutorial")acView("acMenu")}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
const callsign=()=>($("callsign").value.trim().replace(/[^a-z0-9 -]/gi, "").slice(0,12)||"SAILOR").toUpperCase();


// ===== ACADEMY =====
const ORDER="ETIANMSURWDKGOHVFLQZXBCJYP0123456789".split("");
const STAGES=[{name:"Recruit",new:"ETIA"},{name:"Seaman",new:"NMSU"},{name:"Petty Officer",new:"RWDKGO"},
 {name:"Ensign",new:"HVFLQZ"},{name:"Lieutenant",new:"XBCJYP"},{name:"Captain",new:"0123456789"}];
STAGES.forEach((st,i)=>st.pool=STAGES.slice(0,i+1).map(x=>x.new).join("").split(""));
const MNEMO={E:"One quick flash",T:"One long beam",I:"Two quick flashes",A:"A-PART: short then long",N:"NA-vy: long then short",M:"Two long beams",S:"SOS starts with three shorts",U:"U-nder-WAY",O:"Three long — O as in Ocean",R:"ro-TA-tion",W:"the WIND WAVE",D:"DOCK-ing-in",K:"KEEL-a-KEEL",G:"GUN-BOATS-ahoy"};
const save=JSON.parse(localStorage.getItem("morseAcademy")||'{"unlocked":0,"rec":null,"best":{}}');
const persist=()=>localStorage.setItem("morseAcademy",JSON.stringify(save));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

function acView(id){
  stopMorse();kReset();if(document.activeElement)document.activeElement.blur(); // avoid SPACE re-clicking hidden buttons
  document.querySelectorAll(".acv").forEach(v=>v.classList.toggle("on",v.id===id));
  if(id==="acMenu")$("acProgress").textContent=`Unlocked ${save.unlocked+1}/${STAGES.length}`;
  if(id==="acStages")renderStages();
  if(id==="acTest")tsReset();
  if(id==="acChart")renderChart(bookTab);
  if(id==="acKey")$("kGapLbl").textContent=(UNIT*3/1000).toFixed(1)+"s";
}
document.querySelectorAll("[data-ac]").forEach(b=>b.addEventListener("click",()=>acView(b.dataset.ac)));
async function signal(text,statusEl){
  const tok=playToken;if(statusEl)statusEl.textContent="Stand by…";
  await sleep(700);if(tok!==playToken)return;
  if(statusEl)statusEl.textContent="📡 Receiving";
  const ok=await playMorse(text);if(ok&&statusEl)statusEl.textContent="";
}

// ---- Stage select ----
function renderStages(){
  $("stageGrid").innerHTML=STAGES.map((st,i)=>{const locked=i>save.unlocked,best=save.best[i];
    return `<button class="tile ${locked?"locked":""} ${save.rec===i?"rec":""}" data-st="${i}" ${locked?"disabled":""}>
      ${locked?"🔒":save.rec===i?"⭐":best>=80?"✅":"⚓"}<b>${i+1}. ${st.name}</b>
      <small>${st.new.split("").join(" ")}</small><small>${best!=null?"Best: "+best+"%":locked?"Locked":"Not attempted"}</small></button>`}).join("");
  $("stageGrid").querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>openLesson(+b.dataset.st));
}
// ---- Lesson ----
let LS={};
const lsPart=p=>["lsIntro","lsLearn","lsDrillIntro","lsDrill","lsDone"].forEach(id=>$(id).hidden=id!==p);
function openLesson(i){
  acView("acLesson");LS={stage:i,st:STAGES[i]};
  $("lsTitle").textContent=`Stage ${i+1}: ${LS.st.name}`;
  $("lsBrief").innerHTML=`New signals this stage: <b>${LS.st.new.split("").join("  ")}</b><br>First meet each signal at your own pace, then a 15-signal drill mixing in everything learned so far.`;
  $("lsBar").style.width="0";lsPart("lsIntro");
}
$("lsStart").onclick=()=>{audio();LS.learnIdx=0;lsPart("lsLearn");showLearn()};
function showLearn(){
  const ch=LS.st.new[LS.learnIdx];
  $("lsLearnStep").textContent=`Signal ${LS.learnIdx+1} of ${LS.st.new.length} — press Play as many times as you like.`;
  $("lsLetter").textContent=ch;$("lsCode").textContent=fmt(ch);
  $("lsMnemonic").textContent=MNEMO[ch]?"Memory aid: "+MNEMO[ch]:"";
  $("lsNextLetter").textContent=LS.learnIdx<LS.st.new.length-1?"Next signal ▶":"I'm ready ▶";
  $("lsBar").style.width=(LS.learnIdx/LS.st.new.length*30)+"%";
}
$("lsPlayLetter").onclick=()=>playMorse(LS.st.new[LS.learnIdx]);
$("lsNextLetter").onclick=()=>{stopMorse();if(++LS.learnIdx<LS.st.new.length)showLearn();else{lsPart("lsDrillIntro");$("lsBar").style.width="30%"}};
$("lsDrillStart").onclick=()=>{
  const nw=LS.st.new.split(""),all=LS.st.pool,q=[];
  for(let k=0;k<15;k++)q.push(Math.random()<.6||all.length===nw.length?nw[Math.random()*nw.length|0]:all[Math.random()*all.length|0]);
  Object.assign(LS,{q,idx:0,correct:0,missed:{}});lsPart("lsDrill");drillAsk();
};
function drillAsk(){
  LS.answered=false;$("lsQ").textContent=`Signal ${LS.idx+1} of ${LS.q.length}`;
  $("lsInput").value="";$("lsInput").disabled=false;$("lsInput").focus();
  $("lsFeedback").textContent="";$("lsNext").hidden=true;
  $("lsBar").style.width=(30+LS.idx/LS.q.length*70)+"%";signal(LS.q[LS.idx],$("lsStatus"));
}
$("lsReplay").onclick=()=>signal(LS.q[LS.idx],$("lsStatus"));
$("lsInput").addEventListener("input",e=>{
  const v=e.target.value.toUpperCase();if(!v||LS.answered)return;
  LS.answered=true;e.target.disabled=true;stopMorse();$("lsStatus").textContent="";
  const ch=LS.q[LS.idx];
  if(v===ch){LS.correct++;$("lsFeedback").innerHTML=`<span class=ok>✔ Correct — ${ch} ${fmt(ch)}</span>`}
  else{LS.missed[ch]=(LS.missed[ch]||0)+1;$("lsFeedback").innerHTML=`<span class=bad>✘ You typed ${v}. It was <b>${ch}</b> ${fmt(ch)}</span>`;playMorse(ch)}
  $("lsNext").hidden=false;$("lsNext").focus();
});
$("lsNext").onclick=()=>{if(++LS.idx<LS.q.length)drillAsk();else lessonDone()};
function lessonDone(){
  const pct=Math.round(LS.correct/LS.q.length*100),i=LS.stage,pass=pct>=80;
  save.best[i]=Math.max(save.best[i]||0,pct);if(pass&&i<STAGES.length-1)save.unlocked=Math.max(save.unlocked,i+1);persist();
  const miss=Object.keys(LS.missed);
  $("lsResult").innerHTML=`<div class="big small">${pass?"🎖 STAGE PASSED":"⚠ Keep training"}</div>
    <p>Score: <b>${LS.correct}/${LS.q.length} (${pct}%)</b> — need 80% to advance.</p>
    ${miss.length?`<p>Review these: ${miss.map(c=>`<b>${c}</b> ${fmt(c)}`).join(" · ")}</p>`:"<p>Flawless signalling, sailor!</p>"}`;
  $("lsNextStage").hidden=!(pass&&i<STAGES.length-1);$("lsBar").style.width="100%";lsPart("lsDone");
}
$("lsRetry").onclick=()=>openLesson(LS.stage);
$("lsNextStage").onclick=()=>openLesson(LS.stage+1);
$("lsQuit").onclick=()=>acView("acStages");

// ---- Placement test ----
let TS={};
function tsReset(){$("tsIntro").hidden=false;$("tsRun").hidden=true;$("tsDone").hidden=true}
$("tsStart").onclick=()=>{
  audio();const q=[];STAGES.forEach((st,i)=>shuffle(st.new.split("")).slice(0,4).forEach(c=>q.push({c,stage:i})));
  Object.assign(TS,{q,idx:0,score:STAGES.map(()=>0)});$("tsIntro").hidden=true;$("tsRun").hidden=false;tsAsk();
};
function tsAsk(){
  TS.replays=2;TS.locked=false;$("tsReplays").textContent=2;
  $("tsQ").textContent=`Signal ${TS.idx+1} of ${TS.q.length}`;$("tsBar").style.width=(TS.idx/TS.q.length*100)+"%";
  $("tsInput").value="";$("tsInput").focus();signal(TS.q[TS.idx].c,$("tsStatus"));
}
$("tsReplay").onclick=()=>{if(TS.replays>0){TS.replays--;$("tsReplays").textContent=TS.replays;signal(TS.q[TS.idx].c,$("tsStatus"))}};
function tsAnswer(v){
  if(TS.locked)return;TS.locked=true;stopMorse();
  const it=TS.q[TS.idx];if(v===it.c)TS.score[it.stage]++;
  setTimeout(()=>{if(++TS.idx<TS.q.length)tsAsk();else tsFinish()},350);
}
$("tsInput").addEventListener("input",e=>{const v=e.target.value.toUpperCase();if(v)tsAnswer(v)});
$("tsSkip").onclick=()=>tsAnswer("");
function tsFinish(){
  let rec=TS.score.findIndex(s=>s<3);if(rec<0)rec=STAGES.length-1;
  save.rec=rec;save.unlocked=Math.max(save.unlocked,rec);persist();TS.rec=rec;
  $("tsRun").hidden=true;$("tsDone").hidden=false;
  $("tsResult").innerHTML=`<div class="big small">Rank assigned: ${STAGES[rec].name}</div>
    <table style="width:100%">${STAGES.map((st,i)=>`<tr><td>${i+1}. ${st.name}</td><td>${"🟢".repeat(TS.score[i])}${"⚪".repeat(4-TS.score[i])}</td><td>${TS.score[i]}/4</td></tr>`).join("")}</table>
    <p>Recommended start: <b>Stage ${rec+1} — ${STAGES[rec].name}</b>. Stages 1–${rec+1} are now unlocked.</p>`;
}
$("tsGo").onclick=()=>openLesson(TS.rec);

// ===== KEY PRACTICE (rebuilt) =====
// Fixes: pointer capture + touch-action (mobile long-press no longer cancels), focus blur
// (SPACE no longer re-clicks buttons), timing follows WPM, auto letter/word gaps, live dit/dah meter.
let challengeToken=0;
let K={down:0,buf:"",text:"",letterT:null,wordT:null,osc:null,gain:null,mode:"free",target:""};
const tg=$("telegraph");
function kPress(){
  if(K.down)return;stopMorse();clearTimeout(K.letterT);clearTimeout(K.wordT);
  const ac=audio();K.down=performance.now();tg.classList.add("down");
  K.osc=ac.createOscillator();K.gain=ac.createGain();const n=ac.currentTime;
  K.gain.gain.setValueAtTime(0,n);K.gain.gain.linearRampToValueAtTime(.18,n+.005);
  K.osc.frequency.value=650;K.osc.connect(K.gain).connect(ac.destination);K.osc.start();keyLamp=1;
}
function kRelease(){
  if(!K.down)return;const d=performance.now()-K.down;K.down=0;tg.classList.remove("down");keyLamp=0;
  const n=ctx.currentTime;K.gain.gain.cancelScheduledValues(n);K.gain.gain.setValueAtTime(K.gain.gain.value,n);K.gain.gain.linearRampToValueAtTime(0,n+.006);K.osc.stop(n+.02);
  if(d<25)return; // ignore bounce
  K.buf+=d<UNIT*2?".":"-";$("keyOut").textContent=fmt2(K.buf);
  K.letterT=setTimeout(kEndLetter,UNIT*3);
}
const fmt2=s=>s.replace(/\./g,"•").replace(/-/g,"—")||"\u00a0";
function kEndLetter(){
  if(!K.buf)return;const ch=REV[K.buf]||"?";K.text+=ch;
  if(K.mode==="chal")kCheck(ch,K.buf);
  K.buf="";$("keyOut").textContent="\u00a0";$("keyDecoded").textContent=K.text;
  K.wordT=setTimeout(()=>{if(K.text&&!K.text.endsWith(" ")){K.text+=" ";$("keyDecoded").textContent=K.text}},UNIT*4);
}
function kReset(){if(K.down)kRelease();clearTimeout(K.letterT);clearTimeout(K.wordT);K.buf="";if($("keyOut"))$("keyOut").textContent="\u00a0"}
function keyFrame(){
  const w=K.down?Math.min(1,(performance.now()-K.down)/(UNIT*4)):0;
  $("kMeter").style.width=(w*100)+"%";$("kMeter").classList.toggle("dah",K.down&&performance.now()-K.down>=UNIT*2);
  $("kMark").style.left="50%"; // dit/dah threshold = 2 units of a 4-unit bar
}
tg.addEventListener("pointerdown",e=>{e.preventDefault();tg.setPointerCapture(e.pointerId);kPress()});
tg.addEventListener("pointerup",kRelease);tg.addEventListener("pointercancel",kRelease);
tg.addEventListener("lostpointercapture",kRelease);tg.addEventListener("contextmenu",e=>e.preventDefault());
const keyActive=()=>$("tutorial").classList.contains("active")&&$("acKey").classList.contains("on")&&document.activeElement.tagName!=="INPUT";
document.addEventListener("keydown",e=>{
  if(e.code==="Space"&&keyActive()){e.preventDefault();if(!e.repeat)kPress()}
  if(e.key==="Enter"&&$("acLesson").classList.contains("on")&&!$("lsNext").hidden&&document.activeElement!==$("lsNext")){e.preventDefault();$("lsNext").click()}
});
document.addEventListener("keyup",e=>{if(e.code==="Space"&&K.down){e.preventDefault();kRelease()}});
window.addEventListener("blur",kRelease);
$("keyClear").onclick=()=>{challengeToken++;kReset();K.text="";$("keyDecoded").textContent="";$("kChalFb").textContent=""};
$("keyBack").onclick=()=>{K.text=K.text.replace(/\s+$/,"").slice(0,-1);$("keyDecoded").textContent=K.text};
function kMode(m){challengeToken++;K.mode=m;$("kmFree").classList.toggle("sel",m==="free");$("kmChal").classList.toggle("sel",m==="chal");$("kChal").hidden=m!=="chal";$("keyClear").click();if(m==="chal")kNewTarget()}
$("kmFree").onclick=()=>kMode("free");$("kmChal").onclick=()=>kMode("chal");
function kNewTarget(){challengeToken++;
  const set=($("kChalSet").value.toUpperCase().replace(/[^A-Z0-9]/g,"")||"ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("");
  K.target=set[Math.random()*set.length|0];$("kTarget").textContent=K.target;$("kTargetCode").textContent=fmt(K.target);
  $("kChalFb").textContent="";
}
$("kNewTarget").onclick=kNewTarget;
function kCheck(ch,raw){
  if(ch===K.target){$("kChalFb").innerHTML=`<span class=ok>✔ Perfect ${ch} ${fmt(ch)} — next target!</span>`;{const token=challengeToken;setTimeout(()=>{if(token!==challengeToken)return;kNewTarget();K.text="";$("keyDecoded").textContent=""},900)}}
  else $("kChalFb").innerHTML=`<span class=bad>✘ You sent ${fmt2(raw)} (${ch}). Target ${K.target} is ${fmt(K.target)}</span>`;
}

// ===== SIGNAL BOOK (rebuilt) =====
// Fixes: sticky lamp stays visible while scrolling, selected key highlights,
// each dit/dah lights up in sync with the lamp, Stop button, letters/digits tabs.
let bookTab="L",bookCur=null;
function renderChart(tab){
  bookTab=tab;$("cbLet").classList.toggle("sel",tab==="L");$("cbNum").classList.toggle("sel",tab==="N");
  const keys=Object.keys(MORSE).filter(k=>tab==="L"?/[A-Z]/.test(k):/[0-9]/.test(k)).sort();
  $("chart").innerHTML=keys.map(c=>`<button type="button" data-c="${c}"><b>${c}</b>${fmt(c)}</button>`).join("");
}
$("chart").addEventListener("click",e=>{
  const b=e.target.closest("button[data-c]");if(!b)return;const c=b.dataset.c;bookCur=c;
  $("chart").querySelectorAll(".playing").forEach(x=>x.classList.remove("playing"));b.classList.add("playing");
  $("cbLetter").textContent=c;
  $("cbCode").innerHTML=[...MORSE[c]].map(s=>`<span class="el">${s==="."?"•":"—"}</span>`).join(" ");
  playMorse(c).then(()=>b.classList.remove("playing"));
});
$("cbLet").onclick=()=>{stopMorse();renderChart("L")};$("cbNum").onclick=()=>{stopMorse();renderChart("N")};
$("cbStop").onclick=()=>{stopMorse();$("chart").querySelectorAll(".playing").forEach(x=>x.classList.remove("playing"))};
function bookFrame(){
  if(!$("acChart").classList.contains("on"))return;
  const i=activeSeg();$("cbCode").querySelectorAll(".el").forEach((el,k)=>el.classList.toggle("lit",k===i));
}

// ===== Question bank =====
const WORDS=["SOS","SHIP","PORT","FLEET","NAVY","SUB","RADAR","SONAR","ANCHOR","DECK","HULL","FIRE","CODE","WAVE","TIDE","MAST","BOW","STERN"];
const MSGS=["ENEMY NORTH","DIVE NOW","HOLD FIRE","RADAR UP","ALL CLEAR","SHIP SUNK"];
function makeQ(level){const r=a=>a[Math.random()*a.length|0];
  if(level==1)return r(ORDER.slice(0,26))+r(ORDER.slice(0,26));if(level==2)return r(WORDS);return r(MSGS)}

// ===== Multiplayer via PeerJS =====
let peer,conns=[],isHost=false,players={},hostConn=null,myId=null;
const rid=()=>"MORSE-"+Math.random().toString(36).slice(2,7).toUpperCase();
function renderPlayers(){renderSafeList("playerList",Object.values(players).map(p=>`⚓ ${p.name}`))}
function renderSafeList(id,rows){const list=$(id);list.replaceChildren();for(const row of rows){const li=document.createElement("li");li.textContent=row;list.appendChild(li)}}
const safeName=name=>String(name||"SAILOR").replace(/[^a-z0-9 -]/gi, "").slice(0,12)||"SAILOR";
function broadcast(m){conns.forEach(c=>c.open&&c.send(m))}
$("hostBtn").onclick=()=>{
  const code=rid();peer=new Peer(code);isHost=true;G.solo=false;
  peer.on("open",id=>{myId=id;players={[id]:{name:callsign(),score:0}};renderPlayers();
    $("roomInfo").innerHTML=`Room code: <b>${code.replace("MORSE-","")}</b> — share it with your crew`;
    ["roundsWrap","levelWrap","startBtn"].forEach(i=>$(i).hidden=false)});
  peer.on("connection",c=>{conns.push(c);c.on("data",m=>hostHandle(c,m));c.on("close",()=>{delete players[c.peer];renderPlayers();broadcast({t:"players",players})})});
  peer.on("error",e=>$("roomInfo").textContent="Error: "+e.type);
};
$("joinBtn").onclick=()=>{
  const code="MORSE-"+$("joinCode").value.trim().toUpperCase();peer=new Peer();isHost=false;
  peer.on("open",id=>{myId=id;hostConn=peer.connect(code);
    hostConn.on("open",()=>{hostConn.send({t:"join",name:callsign()});$("roomInfo").textContent="Aboard! Waiting for host..."});
    hostConn.on("data",clientHandle)});
  peer.on("error",e=>$("roomInfo").textContent="Error: "+e.type);
};
function hostHandle(c,m){
  if(m.t==="join"){players[c.peer]={name:safeName(m.name),score:0};renderPlayers();broadcast({t:"players",players})}
  if(m.t==="answer"&&m.round===G.round)judge(c.peer,m.a);
}
function clientHandle(m){
  if(m.t==="players"){players=m.players;renderPlayers();renderScores()}
  if(m.t==="round")startRound(m);if(m.t==="hit")onHit(m);if(m.t==="end")endGame(m.players);
}
function send(m){if(m.t==="answer")m.round=cur.round;if(isHost)hostHandle({peer:myId},m);else if(hostConn?.open)hostConn.send(m)}

// ===== Game logic =====
let G={round:0,total:10,level:1,q:"",answered:{},start:0,timer:null,nextTimer:null,active:false,deadline:0,solo:false,hp:100};
function clearRoundTimers(){clearTimeout(G.timer);clearTimeout(G.nextTimer);G.active=false}
function queueNext(delay){clearTimeout(G.nextTimer);const round=G.round;G.nextTimer=setTimeout(()=>{if(G.round===round)hostNext()},delay)}
$("startBtn").onclick=()=>{clearRoundTimers();G.total=Math.min(30,Math.max(3,+$("rounds").value||10));G.level=+$("level").value;G.round=0;
  Object.values(players).forEach(p=>p.score=0);broadcast({t:"players",players});hostNext()};
$("soloBtn").onclick=()=>{clearRoundTimers();audio();isHost=true;G.solo=true;myId="me";players={me:{name:callsign(),score:0}};conns=[];G.total=10;G.level=1;G.round=0;G.hp=100;$("hp").textContent="🏰 Base hull: 100";hostNext()};
function hostNext(){
  clearRoundTimers();
  if(G.round>=G.total){const m={t:"end",players};broadcast(m);endGame(players);return}
  G.round++;if(G.solo&&G.round>3)G.level=G.round>7?3:2;
  G.q=makeQ(G.level);G.answered={};G.active=true;
  const duration=8000+G.q.length*2500;G.start=Date.now();G.deadline=G.start+duration;
  const m={t:"round",round:G.round,total:G.total,q:G.q,time:duration};broadcast(m);startRound(m);
}
function judge(pid,a){
  if(!G.active||Date.now()>=G.deadline||G.answered[pid]||!players[pid])return;
  if(typeof a!=="string"||a.trim().toUpperCase()!==G.q){sendTo(pid,{t:"hit",ok:false,pid});return}
  const rank=Object.keys(G.answered).length;G.answered[pid]=1;
  const pts=Math.max(10,100-rank*25-Math.floor((Date.now()-G.start)/200));
  players[pid].score+=pts;const m={t:"hit",ok:true,pid,name:players[pid].name,pts,players};broadcast(m);onHit(m);
  if(Object.keys(G.answered).length===Object.keys(players).length){clearTimeout(G.timer);G.active=false;queueNext(1500)}
}
function sendTo(pid,m){if(pid===myId)onHit(m);else conns.find(c=>c.peer===pid)?.send(m)}
let ship={x:0,sunk:false,speed:1},cur={};
function startRound(m){
  show("game");cur=m;G.start=Date.now();ship={x:-80,sunk:false,speed:860/(m.time/16)};
  $("roundInfo").textContent=`Wave ${m.round}/${m.total}`;$("answer").value="";$("answer").disabled=false;$("answer").focus();
  $("gameFeedback").textContent="📡 Incoming signal...";renderScores();
  const loop=()=>playMorse(m.q).then(ok=>{if(ok&&!ship.sunk&&cur===m)setTimeout(()=>{if(!ship.sunk&&cur===m)loop()},700)});
  setTimeout(()=>{if(cur===m)loop()},800);
  if(isHost){clearTimeout(G.timer);G.timer=setTimeout(()=>{
    if(!G.active)return;G.active=false;
    if(G.solo&&!G.answered.me){G.hp-=20;$("hp").textContent="🏰 Base hull: "+G.hp;if(G.hp<=0)G.round=G.total}
    const t={t:"hit",ok:false,timeout:true,q:G.q};broadcast(t);onHit(t);queueNext(1800)},m.time)}
}
function onHit(m){
  if(m.timeout){stopMorse();$("answer").disabled=true;$("gameFeedback").innerHTML=`<span class=bad>💥 Ship broke through! Signal was "${m.q}" (${[...m.q].map(c=>fmt(c)||"/").join(" ")})</span>`;return}
  if(!m.ok){$("gameFeedback").innerHTML=`<span class=bad>✘ Torpedo missed — wrong code, try again!</span>`;return}
  if(m.players)players=m.players;renderScores();
  if(m.pid===myId){ship.sunk=true;stopMorse();$("answer").disabled=true;$("gameFeedback").innerHTML=`<span class=ok>🎯 DIRECT HIT! +${m.pts}</span>`}
  else {const line=document.createElement("div");line.textContent=`⚓ ${safeName(m.name)} hit the target (+${Number(m.pts)||0})`;$("gameFeedback").appendChild(line)}
}
$("answer").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.value.trim()){send({t:"answer",a:e.target.value});e.target.select()}});
function renderScores(){renderSafeList("scoreboard",Object.values(players).sort((a,b)=>b.score-a.score).map(p=>`${p.name}: ${p.score}`))}
function endGame(ps){stopMorse();clearRoundTimers();show("result");
  renderSafeList("finalBoard",Object.values(ps).sort((a,b)=>b.score-a.score).map((p,i)=>`${["🥇","🥈","🥉"][i]||"⚓"} ${p.name} — ${p.score}`));G.solo=false}

// ===== Canvas: night harbor =====
const cv=$("sea"),c2=cv.getContext("2d");let t=0;
function draw(){t++;const W=cv.width,H=cv.height;
  c2.fillStyle="#061a2e";c2.fillRect(0,0,W,H);
  c2.fillStyle="#fff";for(let i=0;i<40;i++)c2.fillRect((i*97)%W,(i*53)%140,2,2);
  c2.fillStyle="#0a3d62";c2.fillRect(0,200,W,H-200);
  c2.strokeStyle="#1e6091";for(let y=210;y<H;y+=18){c2.beginPath();for(let x=0;x<W;x+=10)c2.lineTo(x,y+Math.sin((x+t*2+y)/30)*3);c2.stroke()}
  c2.fillStyle="#555";c2.fillRect(W-120,150,120,60);c2.fillStyle="#777";c2.fillRect(W-90,100,30,50);
  c2.fillStyle="#ffd166";c2.fillText("NAVAL BASE",W-110,175);
  const inGame=$("game").classList.contains("active");
  if(inGame&&!ship.sunk)ship.x=Math.min(ship.x+ship.speed,W-200);
  const sy=195+Math.sin(t/20)*3;
  if(!ship.sunk){
    c2.fillStyle="#3b3b3b";c2.beginPath();c2.moveTo(ship.x,sy);c2.lineTo(ship.x+110,sy);c2.lineTo(ship.x+95,sy+20);c2.lineTo(ship.x+12,sy+20);c2.fill();
    c2.fillRect(ship.x+40,sy-25,30,25);c2.fillRect(ship.x+52,sy-45,4,20);
    const L=inGame?lampLevel():0,lx=ship.x+54,ly=sy-50;
    c2.fillStyle="#222";c2.fillRect(lx-7,ly-6,14,12);
    if(L>0){c2.save();c2.globalCompositeOperation="lighter";
      const beam=c2.createLinearGradient(lx,ly,W-60,ly);beam.addColorStop(0,`rgba(255,240,170,${.35*L})`);beam.addColorStop(1,"rgba(255,240,170,0)");
      c2.fillStyle=beam;c2.beginPath();c2.moveTo(lx+5,ly-4);c2.lineTo(W-60,ly-40);c2.lineTo(W-60,ly+40);c2.lineTo(lx+5,ly+4);c2.fill();
      const r=60*L+5,gl=c2.createRadialGradient(lx,ly,0,lx,ly,r);gl.addColorStop(0,`rgba(255,255,235,${L})`);gl.addColorStop(.25,`rgba(255,225,130,${.7*L})`);gl.addColorStop(1,"rgba(255,200,80,0)");
      c2.fillStyle=gl;c2.beginPath();c2.arc(lx,ly,r,0,7);c2.fill();
      c2.fillStyle=`rgba(255,235,150,${.18*L})`;c2.fillRect(ship.x-20,sy+22,150,6);c2.restore()}
    c2.fillStyle=L>0?`rgb(255,${240+15*L|0},${180+60*L|0})`:"#3a3a3a";c2.beginPath();c2.arc(lx,ly,5,0,7);c2.fill();
  } else {c2.fillStyle="orange";for(let i=0;i<8;i++){c2.beginPath();c2.arc(ship.x+55+Math.sin(t+i)*30,sy-Math.random()*30,8,0,7);c2.fill()}}
  if(cur.time&&inGame)$("timer").textContent="⏱ "+Math.max(0,(cur.time-(Date.now()-G.start))/1000).toFixed(1)+"s";
  requestAnimationFrame(draw)}
draw();

// UI frame loop — started last so every function/variable above exists
(function frame(){
  const v=lampLevel();document.querySelectorAll(".acv.on .lamp").forEach(el=>paintLamp(el,v));
  bookFrame();keyFrame();requestAnimationFrame(frame)})();
