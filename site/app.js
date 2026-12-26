// The page: camera, drawing, buttons, saved records. The exercise logic is in coach.js, all text in i18n.js.
import {FilesetResolver, PoseLandmarker} from './vision_bundle.mjs';
import {EX, Session, CAL_N, CAL_SEC} from './coach.js';
import {t, setLang, lang, LANGS} from './i18n.js';
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
const video=document.createElement('video');
video.playsInline=true;video.muted=true;video.setAttribute('playsinline','');
const r0=x=>Math.round(x);
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const exName=k=>t(EX[k]?.name||k);

/* language: English by default, the choice is remembered on this phone */
const LKEY='posecoach_lang';
try{setLang(localStorage.getItem(LKEY)||'en')}catch(e){setLang('en')}
function applyLang(){
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=t('title');
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  document.querySelectorAll('[data-th]').forEach(el=>el.innerHTML=t(el.dataset.th));
  document.querySelectorAll('[data-ta]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.ta)));
  $('lang').textContent=t('langBtn');$('lang').lang=lang==='zh'?'en':'zh';
  $('evidence').innerHTML=t('evidence');
  $('voice').textContent=voiceOn?t('voiceOn'):t('voiceOff');
  $('recBtn').textContent=rec?t('stopRecVideo'):t('recVideo');
  viewButtons();
  $('play').textContent=video.ended?t('replay'):video.paused?t('resume'):t('pause');
  $('rate').textContent=t('speed',video.playbackRate===1?'1×':'0.5×');
  if(!lm&&$('status').firstChild?.nodeType===3)$('status').firstChild.textContent=t('loading');
}

/* personal baseline, kept in this browser */
const BKEY='posecoach_baseline_v1';
/* keep only the known fields, and only real numbers: this text can be pasted in by hand, and it ends up on the page */
function cleanBase(o){
  const out={},num=x=>typeof x==='number'&&isFinite(x);
  for(const k of ['squat_side','squat_front','lunge','plank']){
    const b=o?.[k];if(!b||!num(b.n))continue;
    const c=out[k]={};for(const f of ['k','t','s','v','d'])if(b[f]&&num(b[f].m)&&num(b[f].s))c[f]={m:b[f].m,s:b[f].s};
    c.n=b.n;c.date=String(b.date||'').replace(/[<>&"']/g,'').slice(0,30);
  }
  return out;
}
let BASE={};try{BASE=cleanBase(JSON.parse(localStorage.getItem(BKEY)))}catch(e){}
const saveBase=()=>{try{localStorage.setItem(BKEY,JSON.stringify(BASE))}catch(e){}};

let exKey='squat',lm=null,running=false,mode=null,facing='user',stream=null,voiceOn=true,wake=null,S=null,said={},rec=null,chunks=[];
function resetState(){saveHist();S=new Session(exKey,BASE,new Date().toLocaleDateString());S.sid=String(Date.now());S.when=new Date().toLocaleString();said={};noteEnd=0;$('n').textContent=EX[exKey].hold?'0:00':'0';renderLog();setCue('','')}
/* practice history, kept on this phone */
const HKEY='posecoach_hist_v1';
const loadHist=()=>{try{const h=JSON.parse(localStorage.getItem(HKEY));return Array.isArray(h)?h:[]}catch(e){return []}};
function saveHist(){
  if(!S||S.saved)return;const hold=EX[S.exKey].hold;if(hold?S.goodHold<5:!S.n)return;S.saved=true;
  const h=loadHist();h.unshift({d:new Date().toLocaleString(),ex:S.exKey,n:S.n,warn:S.reps.filter(r=>r.alerts.length).length,good:Math.round(S.goodHold),all:Math.round(S.hold),hold});
  try{localStorage.setItem(HKEY,JSON.stringify(h.slice(0,200)))}catch(e){}renderHist();
}
function renderHist(){   // as plain text, never as HTML: it comes from saved data
  const h=loadHist().slice(0,10).map(x=>t('hist',x.d,exName(x.ex),x.hold,fmt(x.good),x.n,x.warn));
  $('hist').replaceChildren(...(h.length?h:[t('histEmpty')]).map(x=>{const li=document.createElement('li');li.textContent=x;return li}));
}
addEventListener('pagehide',()=>saveHist());
/* every rep with its measurements and the coach's verdict, kept on this phone (for accuracy checks and later tuning) */
const RKEY='posecoach_reps_v1';
let repsMem=null;   // parsed once; the saved history keeps growing, so do not parse it again after every rep
const loadReps=()=>{if(!repsMem)try{repsMem=JSON.parse(localStorage.getItem(RKEY)||'{}')||{}}catch(e){repsMem={}}return repsMem};
addEventListener('storage',e=>{if(e.key===RKEY||e.key===null)repsMem=null});   // changed in another tab
function saveReps(){
  if(!S||EX[S.exKey].hold||!S.reps.length)return;const all=loadReps();
  all[S.sid]=S.reps.map(r=>({when:S.when,ex:S.exKey,i:r.i,view:r.view,k:r.k!=null?Math.round(r.k):null,t:r.t!=null?Math.round(r.t):null,s:r.s!=null?Math.round(r.s):null,v:r.v!=null?+r.v.toFixed(2):null,alerts:r.ids||[],msgs:r.alerts,info:r.info,coach:r.coach,base:r.base}));
  try{localStorage.setItem(RKEY,JSON.stringify(all))}catch(e){}
}
const allReps=()=>Object.values(loadReps()).flat();

function say(text,key,gap=4000){
  if(!voiceOn||!('speechSynthesis' in window))return;
  const now=performance.now();if(key&&said[key]&&now-said[key]<gap)return;if(key)said[key]=now;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=LANGS[lang].voice;u.rate=lang==='zh'?1.05:1;speechSynthesis.speak(u)}catch(e){}
}
let voiceUnlocked=false;
function unlockVoice(){if(voiceUnlocked||!('speechSynthesis' in window))return;voiceUnlocked=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
const setText=(id,x)=>{const el=$(id);x=String(x);if(el.textContent!==x)el.textContent=x};   // no layout work when nothing changed
function setCue(text,cls){const c=$('cue');setText('cue',text);if(c.className!==(cls||''))c.className=cls||''}

/* a message about the phone itself: it stays for some seconds, so the next correction does not wipe it away at once */
let noteEnd=0;
function tell(text){setCue(text,'bad');noteEnd=performance.now()+6000}

function analyze(res,now){
  const pose=res.landmarks&&res.landmarks[0];
  const o=S.step(pose||null,cv.width,cv.height,now);
  if(o.view==='angled'&&!o.cls&&!S.n&&!S.goodHold)o.cue=t('viewAngled');   // before the first rep: say how to stand
  if((o.cue!=null||o.rep)&&now>noteEnd)setCue(o.cue||'',o.cue?o.cls:'');
  if(o.say)say(...o.say);
  if(o.calDone){saveBase();renderGuide()}
  if(EX[exKey].hold)setText('n',fmt(S.goodHold));else if(o.rep){$('n').textContent=S.n;saveReps()}
  if(o.changed)renderLog();
}

/* drawing */
const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[27,31],[28,30],[30,32],[28,32]];
function draw(res){
  const W=cv.width,H=cv.height,mir=mode==='cam'&&facing==='user';
  ctx.save();if(mir){ctx.translate(W,0);ctx.scale(-1,1)}
  ctx.drawImage(video,0,0,W,H);
  const p=res&&res.landmarks&&res.landmarks[0];
  if(p){
    const lw=Math.max(3,W/180);
    ctx.lineWidth=lw;ctx.lineCap='round';ctx.strokeStyle=S.cal?'#4aa8ff':S.live?'#ff5a36':'#22e39a';
    for(const [a,c] of BONES){if((p[a].visibility??1)<0.4||(p[c].visibility??1)<0.4)continue;ctx.beginPath();ctx.moveTo(p[a].x*W,p[a].y*H);ctx.lineTo(p[c].x*W,p[c].y*H);ctx.stroke()}
    ctx.fillStyle='#fff';
    for(let i=11;i<33;i++){if((p[i].visibility??1)<0.4)continue;ctx.beginPath();ctx.arc(p[i].x*W,p[i].y*H,lw*1.1,0,7);ctx.fill()}
  }
  ctx.restore();
}

/* 3D demo figure (loaded separately so the page still works without WebGL) */
let demo=null;
const dark=()=>matchMedia('(prefers-color-scheme: dark)').matches;
import('./figure.js').then(async F=>{
  if(!F.supported())throw new Error('no 3D');
  const {loadPerson}=await import('./person.js');
  demo=F.createDemo($('demo'),true,loadPerson());demo.set(exKey);demo.label(t('phoneView'));if(!$('stage').hidden)demo.start();
}).catch(e=>{   // no 3D on this phone: a still picture of the exercise
  console.warn(e);const i=new Image();i.alt='';i.style.cssText='width:100%;height:100%;object-fit:contain;padding:12%';$('demo').replaceChildren(i);
  demo={set(k){i.src=`icons/${k}-dark.webp`},label(){},start(){},stop(){}};demo.set(exKey);
});

/* status line; keeps the progress bar in it while the files are still loading */
const note=x=>{if($('prog'))$('status').firstChild.textContent=x;else $('status').textContent=x};

/* loop & sources */
let lastVT=-1;
/* speed: time every detection. If the phone is slow, time each option (model x GPU/CPU)
   on the live picture once and keep the fastest; prefer the full model when it is fast enough. */
const perf={ms:[],frames:0,model:'full',delegate:'',switching:false,tried:null};
function trackSpeed(ms){
  perf.frames++;perf.ms.push(ms);if(perf.ms.length>30)perf.ms.shift();
  if(perf.switching||perf.tried||perf.ms.length<20)return;
  const med=[...perf.ms].sort((a,b)=>a-b)[perf.ms.length>>1];
  if(med<=SLOW_MS)return;
  perf.switching=true;$('status').textContent=t('slowPhone');
  pickFastest(video,med).then(saveEngine).then(tidy).catch(e=>console.error(e)).finally(()=>{perf.switching=false;perf.ms=[];if($('status').textContent===t('slowPhone'))$('status').textContent=''});
}
async function timeIt(m,input){let best=1e9;for(let i=0;i<4;i++){const a=performance.now();m.detectForVideo(input,performance.now());const d=performance.now()-a;if(i)best=Math.min(best,d)}return best}
async function pickFastest(input,curMs){
  const opts=[['full','CPU'],['lite','GPU'],['lite','CPU']].filter(([m,d])=>!(m===perf.model&&d===perf.delegate));
  const res=[{m:lm,model:perf.model,delegate:perf.delegate,ms:curMs}];
  const took=d=>res.find(x=>x.model==='full'&&x.delegate===d)?.ms;
  for(const [model,d] of opts){
    if(model==='lite'&&took(d)>2*took(d==='GPU'?'CPU':'GPU'))continue;   // full was more than twice as slow this way, so lite will be the slower one too
    try{const m=await createModel(model,d),ms=await timeIt(m,input);res.push({m,model,delegate:d,ms});if(model==='full'&&ms<=SLOW_MS)break}catch(e){}
  }   // stop early: the full model is fast enough
  perf.tried=res.map(x=>`${x.model}/${x.delegate} ${Math.round(x.ms)}ms`);
  const okFull=res.filter(x=>x.model==='full'&&x.ms<=SLOW_MS).sort((a,b)=>a.ms-b.ms)[0];
  const best=okFull||res.sort((a,b)=>a.ms-b.ms)[0];
  for(const x of res)if(x!==best&&x.m!==lm)try{x.m.close()}catch(e){}
  if(best.m!==lm){const old=lm;lm=best.m;perf.model=best.model;perf.delegate=best.delegate;try{old.close()}catch(e){}$('status').textContent=t('fastModel')}
}
const SLOW_MS=80;   // slower than ~12 detections per second
function loop(mine){   // mine: the run it belongs to, so an old loop ends when a new one starts
  if(!running||run!==mine)return;
  if(video.readyState>=2&&video.currentTime!==lastVT&&lm){
    lastVT=video.currentTime;
    if(cv.width!==video.videoWidth||cv.height!==video.videoHeight){stopRec();cv.width=video.videoWidth;cv.height=video.videoHeight}
    const now=performance.now();
    let res=null;const d0=performance.now();try{res=lm.detectForVideo(video,now)}catch(e){console.error(e)}trackSpeed(performance.now()-d0);
    draw(res);analyze(res||{},now);
    if(mode==='file'&&video.duration)$('seek').value=Math.round(1000*video.currentTime/video.duration);
  }
  requestAnimationFrame(()=>loop(mine));
}
/* older browsers do not know dialogs: there it is a plain box over the page */
function morePanel(on){const p=$('panel');if(p.hasAttribute('open')===on)return;if(p.showModal)on?p.showModal():p.close();else p.toggleAttribute('open',on)}
/* two screens: start (example, buttons) and exercise (picture, count, one message) */
function screen(on){
  document.body.classList.toggle('on',on);document.querySelector('main').hidden=on;$('live').hidden=!on;
  if(on){demo&&demo.stop();morePanel(false);$('vctl').hidden=mode!=='file';$('recBtn').disabled=mode!=='cam'||!window.MediaRecorder;viewButtons()}
  else{leaveFull();demo&&demo.start()}
}
/* Full screen. An iPhone cannot do this for a web page, so there is no button there, only a tip under "More". */
const canFull=!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
$('full').hidden=!canFull;
$('noFull').hidden=canFull||!/iPhone/.test(navigator.userAgent)||/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
const leaveFull=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
document.addEventListener('fullscreenchange',viewButtons);
function viewButtons(){
  $('full').textContent=t(document.fullscreenElement?'leaveFull':'full');
  $('flip').hidden=mode!=='cam';$('flip').textContent=t(facing==='user'?'toBack':'toFront');
}
let run=0;   // goes up with every stop, so a camera that opens too late can tell nobody is waiting for it
const release=s=>s?.getTracks().forEach(x=>x.stop());
function stopAll(){run++;S?.cancelCal();saveHist();running=false;stopRec();video.onloadeddata=video.onended=video.onerror=null;release(stream);stream=null;video.pause();letSleep()}

/* keep the screen on. The browser drops this when the page is hidden, so ask again when it comes back */
let wakeAsk=0;   // only the newest request may keep its lock; an answer that comes too late is given back at once
function letSleep(){wakeAsk++;try{wake?.release()}catch(e){}wake=null}
async function keepAwake(){letSleep();const n=wakeAsk;try{const w=await navigator.wakeLock?.request('screen');if(n===wakeAsk)wake=w;else w?.release()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&running&&mode==='cam')keepAwake()});

let opening=false;   // a second tap while the camera opens must not open it twice: "Stop" would only switch one off
/* Opens a camera and waits for its first picture. Gives false when "Stop" came first (then nothing stays on), throws when it does not work. */
async function openCam(v,mine){
  const s=await navigator.mediaDevices.getUserMedia({video:{...v,width:{ideal:640},height:{ideal:480}},audio:false});
  if(run!==mine){release(s);return false}
  stream=s;video.srcObject=s;
  try{await video.play()}catch(e){release(s);if(run!==mine)return false;stream=null;throw e}
  if(run!==mine){release(s);return false}
  s.getVideoTracks()[0].onended=()=>{if(stream===s)toStart(t('camLost'))};   // permission taken back, or another app took the camera
  return true;
}
const camNow=()=>stream.getVideoTracks()[0].getSettings();
function toStart(text){stopAll();saveReps();screen(false);$('status').textContent=text}
async function startCam(){
  unlockVoice();
  if(!lm){note(t('modelWait'));return false}
  if(opening)return false;
  opening=true;stopAll();const mine=run;
  try{if(!await openCam({facingMode:facing},mine))return false}
  catch(e){if(run===mine)toStart(t('camFail',e&&e.name||t('unknown')));return false}
  finally{opening=false}
  facing=camNow().facingMode||facing;   // a device may give the other one
  mode='cam';$('status').textContent='';screen(true);resetState();setCue(t('stepBack'),'');
  running=true;keepAwake();loop(mine);return true;
}
/* The other camera, during an exercise. Most phones cannot open both at once, so the old one is closed first and opened again if the new one fails.
   Only the drawing is mirrored (front camera), never what the coach measures, so left and right stay the person's own. */
async function flip(){
  if(opening||!running||mode!=='cam')return;
  opening=true;const mine=run,t0=performance.now(),had=facing,want=had==='user'?'environment':'user',id=camNow().deviceId;
  try{
    const cams=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput');if(run!==mine)return;
    if(cams.length===1){tell(t('oneCam'));return}
    // some devices do not say which way a camera looks: then try the ones that were not in use, but never take a second one of the same side
    const tries=[{facingMode:{exact:want}},...cams.filter(d=>id&&d.deviceId&&d.deviceId!==id).map(d=>({deviceId:{exact:d.deviceId}}))];
    let ok=false;release(stream);stream=null;
    for(const v of tries){
      try{if(!await openCam(v,mine))return;if((camNow().facingMode||want)===want){ok=true;break}release(stream);stream=null}
      catch(e){if(e?.name!=='OverconstrainedError')break}
    }
    if(!ok)try{if(!await openCam(id?{deviceId:{exact:id}}:{facingMode:had},mine))return}
      catch(e){if(run===mine)toStart(t('camFail',e&&e.name||t('unknown')));return}
    if(ok)facing=want;
    const cal=S.cal,now=performance.now();S.moved(now);viewButtons();
    if(ok)S.cancelCal();else if(cal)cal.start+=now-t0;   // same camera again: recording the good form goes on
    if(!ok)tell(t('flipFail'));else if(cal)tell(t('calAgain'));else if(want==='environment'&&!voiceOn)tell(t('backNoVoice'));else setCue('','');
  }finally{opening=false}
}
const urls={};   // the latest address of each kind; the one before it is released
const newURL=(kind,blob)=>{if(urls[kind])URL.revokeObjectURL(urls[kind]);return urls[kind]=URL.createObjectURL(blob)};
function startFile(f){
  unlockVoice();
  if(!lm){note(t('modelWait'));return}
  if(opening)return;
  stopAll();const mine=run;mode='file';$('status').textContent='';screen(true);resetState();
  video.onerror=()=>toStart(t('fileFail'));
  video.onloadeddata=()=>{video.onloadeddata=null;video.play().catch(()=>{});running=true;loop(mine)};
  video.onended=()=>{$('play').textContent=t('replay');$('status').textContent=EX[exKey].hold?t('videoDoneHold',fmt(S.goodHold)):t('videoDoneReps',S.n);renderLog();setCue($('status').textContent,'good')};
  $('play').textContent=t('pause');
  video.srcObject=null;video.src=newURL('video',f);
}

/* recording for coach */
function startRec(){
  try{
    const types=['video/mp4','video/webm;codecs=vp9','video/webm'];const type=types.find(x=>MediaRecorder.isTypeSupported(x))||'';
    rec=new MediaRecorder(cv.captureStream(30),type?{mimeType:type}:{});chunks=[];
    rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    rec.onstop=()=>{const blob=new Blob(chunks,{type:rec.mimeType||'video/webm'}),ext=(rec.mimeType||'').includes('mp4')?'mp4':'webm';
      const a=document.createElement('a');a.href=newURL('rec',blob);chunks=[];a.download=`${t('recFile')}-${Date.now()}.${ext}`;a.textContent=t('recLink',(blob.size/1048576).toFixed(1));
      $('rec').replaceChildren(t('recReady'),a,t('recAfter'));rec=null};
    rec.start(1000);$('recBtn').textContent=t('stopRecVideo');$('recBtn').setAttribute('aria-pressed','true');$('rec').textContent='';$('recOn').hidden=false;
  }catch(e){$('rec').textContent=t('recUnsupported')}
}
function stopRec(){$('recOn').hidden=true;if(rec&&rec.state!=='inactive')rec.stop();$('recBtn').textContent=t('recVideo');$('recBtn').setAttribute('aria-pressed','false')}

/* UI */
function renderTabs(){
  const th=dark()?'dark':'light';
  $('ex').innerHTML=Object.keys(EX).map(k=>{const on=k===exKey,src=`icons/${k}-${on?'dark':th}.webp`;   // made by test/make_icons.cjs
    return `<button data-k="${k}" aria-pressed="${on}"><img src="${src}" alt=""><span>${exName(k)}</span></button>`}).join('');
}
function baseText(k){
  const b=BASE[k];if(!b)return null;
  return t('stdSaved',b.n);   // the numbers stay in the backup data for the coach, not on screen
}
function renderGuide(){
  const E=EX[exKey],I=t('info')[exKey];
  const keys=exKey==='squat'?[['squat_side',t('side')],['squat_front',t('front')]]:[[exKey,'']];
  const bl=keys.map(([k,lab])=>{const b=baseText(k);return `<li>${lab?lab+': ':''}${b?`${b} <span class="muted">${BASE[k].date||''}</span> <button class="sm" data-clear="${k}">${t('del')}</button>`:`<span class="muted">${t('notYet')}</span>`}</li>`}).join('');
  $('guide').innerHTML=`<h2>${t('placeTitle',exName(exKey))}</h2><ul>${I.setup.map(x=>`<li>${x}</li>`).join('')}</ul>
  <h3>${t('checksTitle')}</h3><ul>${I.checks.map(x=>`<li>${x}</li>`).join('')}</ul><p class="muted">${I.cant}</p>
  <h3>${t('myStd')}</h3><ul id="base">${bl}</ul>
  <p class="muted">${t('calHow',E.hold,CAL_N,CAL_SEC)}</p>
  <details><summary class="muted">${t('backup')}</summary><textarea id="bjson" aria-label="${t('stdData')}"></textarea><div class="row"><button class="sm" id="bexp">${t('showStd')}</button><button class="sm" id="bimp">${t('importStd')}</button><button class="sm" id="bcopy">${t('copyBtn')}</button></div></details>`;
  $('cal').hidden=keys.some(([k])=>BASE[k]);
  $('emptyTip').innerHTML=I.place;$('count').className=E.hold?'hold':'';$('unit').textContent=E.hold?t('goodForm'):t('doneReps');
}
function renderLog(){
  const E=EX[exKey];
  if(E.hold){
    $('sum').innerHTML=`<div><b>${fmt(S.goodHold)}</b><span>${t('goodForm')}</span></div><div><b>${fmt(S.hold)}</b><span>${t('totalHold')}</span></div>`+(S.badSec?`<div><b>${fmt(S.badSec)}</b><span>${t('warnedTime')}</span></div>`:'');
    $('reps').innerHTML=`<li class="muted">${t('plankLogNote')}</li>`;$('acc').hidden=true;return}
  $('sum').innerHTML=`<div><b>${S.n}</b><span>${t('doneReps')}</span></div><div><b>${S.reps.filter(r=>r.alerts.length).length}</b><span>${t('warnedReps')}</span></div>`;
  if(!S.reps.length){$('reps').innerHTML=`<li class="muted">${t('repsEmpty')}</li>`;renderAcc();return}
  $('reps').innerHTML=S.reps.slice(0,60).map(r=>`<li><b>${t('repN',r.i)}</b> <span class="muted">${t(r.view==='front'?'filmedFront':'filmedSide')}</span><br>
    ${r.alerts.length?r.alerts.map(x=>`<span class="tag">${t(x)}</span>`).join(''):`<span class="tag ok">${t('noWarn')}</span>`}${r.info.map(x=>`<span class="tag info">${t(x)}</span>`).join('')}
    <span class="coach">${t('coach')}<button class="sm yes" data-i="${r.i}" data-c="ok" aria-pressed="${r.coach==='ok'}">${t('right')}</button><button class="sm no" data-i="${r.i}" data-c="bad" aria-pressed="${r.coach==='bad'}">${t('problem')}</button></span></li>`).join('');
  renderAcc();
}
function renderAcc(){
  const lab=allReps().filter(r=>r.ex===exKey&&r.coach).map(r=>({alerts:r.alerts,coach:r.coach}));
  if(!lab.length){$('acc').hidden=true;return}
  let tp=0,fp=0,fn=0,tn=0;for(const r of lab){const a=r.alerts.length>0,bad=r.coach==='bad';if(a&&bad)tp++;else if(a)fp++;else if(bad)fn++;else tn++}
  const pct=(x,y)=>y?Math.round(100*x/y)+'%':'-';
  $('acc').hidden=false;
  $('acc').innerHTML=`<b>${t('accTitle',exName(exKey),lab.length)}</b><br>${t('accLine',tp,fp,fn,tn)}<br>${t('accRates',pct(tp,tp+fp),pct(tp,tp+fn),pct(tp+tn,lab.length))}<br><span class="muted">${t('accNote')}</span>`;
}
function csv(){
  const rows=allReps().map(r=>[r.when,exName(r.ex),r.i,t(r.view),r.k??'',r.t??'',r.s??'',r.v??'',(r.msgs||r.alerts).map(x=>t(x)).join(' '),(r.info||[]).map(x=>t(x)).join(' '),r.coach==='ok'?t('csvOk'):r.coach==='bad'?t('csvBad'):'',r.base?t('csvMine'):t('csvGeneric')]);
  return [t('csvHead'),...rows];
}
function renderAll(){applyLang();demo&&demo.label(t('phoneView'));renderTabs();renderGuide();renderLog();renderHist()}
$('lang').addEventListener('click',()=>{setLang(lang==='en'?'zh':'en');try{localStorage.setItem(LKEY,lang)}catch(e){}try{speechSynthesis.cancel()}catch(e){}renderAll()});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',renderTabs);
$('ex').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;exKey=k;demo&&demo.set(k);renderTabs();renderGuide();resetState()});
$('cam').addEventListener('click',startCam);
$('stop').addEventListener('click',()=>{const done=mode==='cam'&&(S.n||S.goodHold);stopAll();saveReps();screen(false);if(done)$('status').textContent=t('stoppedStatus')});
$('flip').addEventListener('click',flip);
$('full').addEventListener('click',()=>document.fullscreenElement?leaveFull():document.documentElement.requestFullscreen().catch(()=>{$('full').hidden=true}));   // refused: no button that does nothing
for(const id of ['more','moreLive'])$(id).addEventListener('click',()=>morePanel(true));
$('closePanel').addEventListener('click',()=>morePanel(false));
$('up').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',e=>{const f=e.target.files[0];if(f)startFile(f);e.target.value=''});
$('voice').addEventListener('click',()=>{voiceOn=!voiceOn;$('voice').setAttribute('aria-pressed',voiceOn);$('voice').textContent=voiceOn?t('voiceOn'):t('voiceOff');if(!voiceOn)try{speechSynthesis.cancel()}catch(e){}});
$('reset').addEventListener('click',()=>{resetState();morePanel(false);if(mode==='file'){video.currentTime=0;video.play();$('play').textContent=t('pause')}});
async function calibrate(){
  unlockVoice();
  if(S.cal){S.cancelCal();morePanel(false);setCue(t('calCancel'),'');return}
  if(!running&&!await startCam())return;
  morePanel(false);
  S.startCal(performance.now());
  const msg=EX[exKey].hold?t('calStartHold',CAL_SEC):t('calStartReps',CAL_N);
  setCue(EX[exKey].hold?t('calHold',CAL_SEC):t('calProg',0,CAL_N),'cal');say(msg);
}
$('cal').addEventListener('click',calibrate);$('recal').addEventListener('click',calibrate);
$('recBtn').addEventListener('click',()=>rec?stopRec():startRec());
$('play').addEventListener('click',()=>{if(video.paused||video.ended){if(video.ended)resetState();video.play();$('play').textContent=t('pause')}else{video.pause();$('play').textContent=t('resume')}});
$('seek').addEventListener('input',e=>{if(video.duration)video.currentTime=video.duration*e.target.value/1000});
$('rate').addEventListener('click',()=>{video.playbackRate=video.playbackRate===1?0.5:1;$('rate').textContent=t('speed',video.playbackRate===1?'1×':'0.5×')});
$('reps').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(!b)return;const r=S.reps.find(x=>x.i===+b.dataset.i);if(!r)return;r.coach=r.coach===b.dataset.c?null:b.dataset.c;saveReps();renderLog()});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(csv().map(r=>r.join('\t')).join('\n'));$('copy').textContent=t('copied')}catch(e){$('copy').textContent=t('copyFail')}setTimeout(()=>$('copy').textContent=t('copy'),2500)});
$('dl').addEventListener('click',()=>{const body='\ufeff'+csv().map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=newURL('csv',new Blob([body],{type:'text/csv'}));a.download=t('csvFile');document.body.append(a);a.click();a.remove()});
$('guide').addEventListener('click',async e=>{
  const c=e.target.closest('[data-clear]');if(c){delete BASE[c.dataset.clear];saveBase();renderGuide();return}
  if(e.target.id==='bexp'){$('bjson').value=JSON.stringify(BASE)}
  if(e.target.id==='bimp'){try{const o=cleanBase(JSON.parse($('bjson').value));if(!Object.keys(o).length)throw 0;for(const k in BASE)delete BASE[k];Object.assign(BASE,o);saveBase();renderGuide()}catch(err){$('bjson').value=t('badFormat')}}
  if(e.target.id==='bcopy'){try{await navigator.clipboard.writeText($('bjson').value||JSON.stringify(BASE));e.target.textContent=t('copiedShort')}catch(err){}}
});

resetState();renderAll();
window.__pc={get S(){return S},get BASE(){return BASE},get lang(){return lang},perf};

/* model load. early.js has already started the downloads and knows the files and their sizes */
const E=window.__early,parts={},tasks={};let fileset=null;
const got={};   // bytes so far, per file
function showProgress(){
  if(lm)return;let have=0,all=0;for(const k in got){have+=got[k];all+=E.files[k][1]}
  if($('prog'))$('prog').style.width=100*have/all+'%';note(t('loadingMB',(have/1048576).toFixed(1)));
}
function part(k){return parts[k]??=readPart(k).catch(e=>{delete parts[k];throw e})}
async function readPart(k){
  const size=E.files[k][1],buf=new Uint8Array(size),first=E.started[k];delete E.started[k];let why;
  for(const get of [()=>first||E.open(k),()=>E.open(k,'reload')])try{   // second try: straight from the network, in case the saved copy is damaged
    const r=await get();if(!r.ok){why=r.status;continue}
    const rd=r.body.getReader();let n=0;
    for(;;){const {done,value}=await rd.read();if(done)break;if(n+value.length<=size)buf.set(value,n);n+=value.length;got[k]=n;showProgress()}
    if(n===size)return buf;why=n;
  }catch(e){why=e.message}
  throw new Error(t('dlFail',why));
}
async function task(model){
  if(!tasks[model]){const [person,rest]=await Promise.all([part('person'),part(model)]);tasks[model]=E.join(person,rest);delete parts[model]}
  return tasks[model];
}
/* choice made: give the memory of the downloaded files back */
function tidy(){for(const o of [parts,tasks])for(const k in o)delete o[k]}
/* the engine is compiled once and shared: the speed test starts it up to four times */
let engine;
async function shareEngine(){
  engine??=E.started.engine||null;
  const mod=engine&&await engine.catch(()=>null);
  if(!mod){engine=null;return null}   // old browser or failed download: the library loads it by itself
  let fail;const failed=new Promise((_,no)=>fail=no);failed.catch(()=>{});
  self.Module={instantiateWasm(imports,done){WebAssembly.instantiate(mod,imports).then(done).catch(fail);return {}}};
  return {failed};   // wrapped, or the caller's await would wait for it
}
async function createModel(model,delegate){
  const buf=await task(model);
  if(!lm)note(t('starting'));
  fileset||=await FilesetResolver.forVisionTasks(new URL('wasm',location.href).href);
  const shared=await shareEngine();
  const made=PoseLandmarker.createFromOptions(fileset,{baseOptions:{modelAssetBuffer:buf,delegate},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:0.5,minPosePresenceConfidence:0.5,minTrackingConfidence:0.5});
  try{return await(shared?Promise.race([made,shared.failed]):made)}
  catch(e){engine=null;throw e}   // next try goes the library's own way
  finally{self.Module=undefined}
}
async function loadModel(){
  try{const m=await createModel('full','GPU');perf.delegate='GPU';return m}
  catch(e){perf.delegate='CPU';return createModel('full','CPU')}
}
/* the fastest setting found on this phone is remembered, so the speed test runs only once */
const EKEY='posecoach_engine_v1';
function saveEngine(){try{localStorage.setItem(EKEY,JSON.stringify({model:perf.model,delegate:perf.delegate,tried:perf.tried}))}catch(e){}}
(async()=>{
  try{
    let saved=null;try{saved=JSON.parse(localStorage.getItem(EKEY)||'null')}catch(e){}
    if(['full','lite'].includes(saved?.model)&&['GPU','CPU'].includes(saved.delegate)){try{lm=await createModel(saved.model,saved.delegate);perf.model=saved.model;perf.delegate=saved.delegate;perf.tried=saved.tried||['saved']}catch(e){lm=null}}
    if(!lm){
      lm=await loadModel();perf.model='full';
      // time detection on a picture of the 3D figure (no real photo needed)
      let card=null;try{const F=await import('./figure.js');if(F.supported())card=F.poseCard()}catch(e){}
      if(card){$('status').textContent=t('speedCheck');const ms=await timeIt(lm,card);
        if(ms>SLOW_MS)await pickFastest(card,ms);else perf.tried=[`full/${perf.delegate} ${Math.round(ms)}ms`];saveEngine()}
    }
    $('status').textContent='';
    if(perf.tried)tidy();
  }
  catch(e){console.error(e);$('status').textContent=t('loadFail',e.message||e)}
})();
