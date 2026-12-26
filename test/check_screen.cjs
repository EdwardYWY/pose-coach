// The exercise screen, in a real browser with two pretend cameras that film the drawn figure.
//  1. nothing to scroll and no button outside the window, on the start screen and during an exercise
//  2. changing the camera: count stays, old camera is off, only the front camera is mirrored, body lines lie on the person
//  3. one camera, a refused or a broken one, two lenses on the same side, a camera that stops by itself, and "Stop" in the middle:
//     a clear message, never two cameras on, and none on behind the start screen
//  4. full screen: works where it can; elsewhere no button, and on an iPhone a tip. "More" opens in browsers without dialogs
// Usage: node test/check_screen.cjs   (about half a minute; exit code 1 if anything fails)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../site'),T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0,async()=>{
  const url=`http://localhost:${srv.address().port}/`,b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});let bad=0;
  const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'ok  ':'FAIL'} ${name}${more?` (${more})`:''}`)};
  const f=await b.newPage();await f.goto(url+'blank');const still=await f.evaluate(async()=>(await import('/figure.js')).stills('squat',[0],[.2,.1,1],300,400,false)[0]);await f.close();
  async function open(o={}){
    const c=await b.newContext({viewport:{width:390,height:844},userAgent:o.ua}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await p.addInitScript(({still,noFull,noDialog})=>{
      localStorage.setItem('posecoach_engine_v1',JSON.stringify({model:'lite',delegate:'CPU',tried:['test']}));
      if(noFull)Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false});
      if(noDialog)delete HTMLDialogElement.prototype.showModal;
      const w=window.__cam={list:[['f','user'],['b','environment']],play:true,fail:null,wait:0,opened:[]},m=navigator.mediaDevices,pic=new Image();pic.src=still;
      m.enumerateDevices=async()=>w.list.map(d=>({kind:'videoinput',deviceId:d[0]}));
      const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return w.play?play.call(this):Promise.reject(new DOMException('no','NotSupportedError'))};
      m.getUserMedia=async({video:v})=>{
        const f=v.facingMode,cam=v.deviceId?w.list.find(d=>d[0]===v.deviceId.exact):f?.exact?w.list.find(d=>d[1]===f.exact):w.list.find(d=>d[1]===f)||w.list[0];if(w.wait)await new Promise(r=>setTimeout(r,w.wait));
        if(!cam)throw new DOMException('none','OverconstrainedError');if(w.fail===cam[1]||w.fail==='all')throw new DOMException('no',w.error||'NotAllowedError');
        if(w.opened.some(x=>x.readyState==='live'))throw new DOMException('busy','NotReadableError');   // like most phones: one at a time
        await pic.decode();const k=document.createElement('canvas');k.width=640;k.height=480;const x=k.getContext('2d');   // the person stands on the left
        const go=()=>{x.fillStyle='#fff';x.fillRect(0,0,640,480);x.drawImage(pic,0,40,300,400);setTimeout(go,60)};go();
        const s=k.captureStream(20),t=s.getVideoTracks()[0];t.getSettings=()=>({facingMode:cam[1],deviceId:cam[0]});w.opened.push(t);return s}},{still,noFull:o.noFull,noDialog:o.noDialog});
    await p.goto(url);await p.waitForFunction(()=>window.__pc?.perf.tried&&document.getElementById('status').textContent==='',null,{timeout:60000});return p}
  const live=p=>p.evaluate(()=>__cam.opened.filter(x=>x.readyState==='live').length);
  // middle of the body lines, from left (0) to right (1)
  const lines=async p=>{const n=await p.evaluate(()=>__pc.perf.frames);await p.waitForFunction(n=>__pc.perf.frames>n+4,n);return p.evaluate(()=>{const c=document.getElementById('cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,s=0;for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+1]>190&&d[i+2]<190){n++;s+=i/4%c.width}return n?s/n/c.width:-1})};
  const cue=p=>p.evaluate(()=>document.getElementById('cue').textContent);
  const start=async p=>{const n=await p.evaluate(()=>__pc.perf.frames);await p.click('#cam');await p.waitForFunction(n=>__pc.perf.frames>n+3,n,{timeout:20000});await p.evaluate(()=>{__pc.S.n=3;document.getElementById('n').textContent=3})};
  const outside=p=>p.evaluate(()=>{const r=[...document.querySelectorAll('button,#cue,#count,#demo,#safe')].filter(e=>e.checkVisibility()).filter(e=>{const b=e.getBoundingClientRect();return b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1}).map(e=>e.id||e.textContent),L=document.getElementById('live'),d=document.documentElement;
    if(d.scrollHeight>innerHeight||d.scrollWidth>innerWidth||L.scrollHeight>L.clientHeight)r.push('scrolls');return r});
  // parts of the exercise screen that lie on each other, or text that runs out of its box
  const mess=p=>p.evaluate(()=>{const e=['count','view','cue','act'].map(x=>document.getElementById(x)),o=[];document.getElementById('live').scrollTo(0,9999);const r=e.map(x=>x.getBoundingClientRect());
    for(let i=0;i<4;i++){if(e[i].scrollWidth>e[i].clientWidth+1||e[i].id==='cue'&&e[i].scrollHeight>e[i].clientHeight+1)o.push(e[i].id+' runs over');for(let j=0;j<i;j++)if(Math.min(r[i].right,r[j].right)-Math.max(r[i].left,r[j].left)>1&&Math.min(r[i].bottom,r[j].bottom)-Math.max(r[i].top,r[j].top)>1)o.push(e[j].id+' on '+e[i].id)}
    const n=document.getElementById('n');if(n.offsetHeight>1.5*parseFloat(getComputedStyle(n).fontSize))o.push('number in two lines');
    const L=document.getElementById('live');if(L.scrollWidth>L.clientWidth)o.push('too wide');L.scrollTo(0,0);if(r[3].height>innerHeight/2||e[3].getBoundingClientRect().bottom>innerHeight+1)o.push('Stop out of sight');return o});
  async function screens(){
    const p=await open(),wrong=[],tight=[];const look=async n=>{for(const [w,h] of [[360,640],[390,844],[640,360],[844,320],[844,390],[1280,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);const o=await outside(p);if(o.length)wrong.push(`${n} ${w}x${h}: ${o}`)}};
    await look('start');
    // zoomed to 200%, upright and sideways: it may scroll, but the example must still be there
    for(const [w,h] of [[195,422],[422,195]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);const d=await p.evaluate(()=>{const r=document.getElementById('demo').getBoundingClientRect();return [r.width,r.height]});if(d[0]<120||d[1]<60)wrong.push(`example only ${d.map(Math.round)} at ${w}x${h}`)}
    await p.setViewportSize({width:390,height:844});await start(p);await p.evaluate(()=>{window.requestAnimationFrame=()=>0});   // hold the picture still
    const texts=await p.evaluate(async()=>{const I=await import('/i18n.js'),out=[],keep=I.lang;for(const l of ['en','zh']){I.setLang(l);for(const k of ['stepBack','noPerson','far','turnSide','viewAngled','lean_squat','kneefwd','valgus','lean_lunge','sag','pike','deeper','deep','plankSteady','plankDown','plankNoBase','calDone','calPlankDone','calCancel','calAgain','oneCam','flipFail','backNoVoice'])out.push(I.t(k));
      out.push(I.t('calHold',10),I.t('calProg',0,5),I.t('videoDoneHold','12:45'),I.t('videoDoneReps',100))}I.setLang(keep);return out});
    for(const [cls,n] of [['hold','12:45'],['','100']]){await p.evaluate(async([c,n])=>{const {t}=await import('/i18n.js');document.getElementById('count').className=c;document.getElementById('n').textContent=n;document.getElementById('unit').textContent=t(c?'goodForm':'doneReps')},[cls,n]);
      for(const [w,h] of [[195,422],[320,480],[360,640],[390,844],[640,360],[844,320],[844,390],[1280,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(60);
        for(const x of texts){await p.evaluate(x=>{document.getElementById('cue').textContent=x},x);const o=[...await mess(p),...(w>=360?await outside(p):[])];if(o.length)tight.push(`${w}x${h} ${n} "${x}": ${o}`)}}}
    ok('everything fits without scrolling',!wrong.length,wrong.join('; '));
    ok(`none of the ${texts.length} messages is covered or has to be scrolled`,!tight.length,[...new Map(tight.map(x=>[x.split(' "')[0]+x.split('": ')[1],x])).values()].join('; '));
    ok('no errors on the page',!p.errs.length,p.errs[0]);await p.context().close()}
  async function change(){
    const p=await open();await start(p);const a=await lines(p);await p.click('#flip');await p.waitForFunction(()=>__cam.opened.length===2);const c=await lines(p);
    ok('only the front camera is mirrored, body lines on the person',a>.6&&a<.9&&c>.1&&c<.4,`front ${a.toFixed(2)}, back ${c.toFixed(2)}`);
    ok('the count stays and the old camera is off',await live(p)===1&&await p.evaluate(()=>__pc.S.n===3&&document.getElementById('n').textContent==='3'&&__cam.opened[0].readyState==='ended'));
    await p.click('#stop');ok('Stop switches the camera off',await live(p)===0);await p.context().close()}
  async function trouble(){
    const p=await open();await start(p);
    for(const error of ['NotAllowedError','NotReadableError']){await p.evaluate(e=>{__cam.fail='environment';__cam.error=e},error);await p.click('#flip');await p.waitForFunction(()=>/did not open/.test(document.getElementById('cue').textContent));const x=await lines(p);
      ok(`${error}: the working camera goes on, count kept`,await live(p)===1&&x>.6&&await p.evaluate(()=>__pc.S.n===3))}
    await p.evaluate(()=>{__cam.fail=null;__cam.list=[['f','user']]});const n=await p.evaluate(()=>__cam.opened.length);await p.click('#flip');await p.waitForFunction(()=>/only one camera/.test(document.getElementById('cue').textContent));
    ok('one camera: a message, and the camera is not touched',await live(p)===1&&await p.evaluate(()=>__cam.opened.length)===n);
    await p.evaluate(()=>{__cam.list=[['f','user'],['b','environment']];__cam.wait=400});await p.click('#flip');await p.waitForTimeout(100);await p.click('#stop');await p.waitForTimeout(900);
    ok('Stop while changing: no camera stays on',await live(p)===0&&await p.isVisible('#cam'));
    await p.evaluate(()=>{__cam.wait=0});await p.click('#cam');await p.waitForSelector('#flip');await p.evaluate(()=>{__cam.fail='all'});await p.click('#flip');await p.waitForSelector('#cam');
    ok('no camera at all any more: back to the start with a message',await live(p)===0&&/camera did not open/.test(await p.textContent('#status')));ok('no errors on the page',!p.errs.length,p.errs[0]);await p.context().close()}
  const said=(p,re)=>p.waitForFunction(re=>new RegExp(re).test(document.getElementById('cue').textContent+document.getElementById('status').textContent),re,{timeout:8000});
  async function faults(){
    const p=await open(),off=async()=>await live(p)===0&&await p.isVisible('#cam');await start(p);
    await p.evaluate(()=>{__pc.S.startCal(performance.now());__cam.fail='environment'});await p.click('#flip');await said(p,'did not open');ok('failed change: recording the good form goes on',await p.evaluate(()=>!!__pc.S.cal));
    await p.evaluate(()=>{__cam.fail=null});await p.click('#flip');await said(p,'record your good form again');ok('changed camera: recording the good form stops, with a message',await p.evaluate(()=>!__pc.S.cal));
    await p.evaluate(()=>{__cam.list=[['b','environment'],['b2','environment']]});await p.click('#flip');await said(p,'did not open');const x=await lines(p);
    ok('a second lens on the same side is not taken for the front camera',x<.4&&await live(p)===1&&await p.textContent('#flip')==='Front camera');
    await p.evaluate(()=>{__cam.play=false});await p.click('#flip');await said(p,'camera did not open');ok('no picture from any camera: all off, back to the start',await off());
    await p.evaluate(()=>{document.getElementById('status').textContent=''});await p.click('#cam');await said(p,'camera did not open');ok('no picture at the start: camera off',await off());
    await p.evaluate(()=>{__cam.play=true;__cam.list=[['f','user'],['b','environment']]});await start(p);await p.evaluate(()=>{const t=__cam.opened.at(-1);t.stop();t.dispatchEvent(new Event('ended'))});await said(p,'camera stopped');ok('camera stops by itself: back to the start with a message',await off());
    await start(p);await p.evaluate(()=>__pc.S.startCal(performance.now()));await p.click('#stop');ok('Stop also ends recording the good form',await p.evaluate(()=>!__pc.S.cal));
    // films: nothing of them may go on after Stop
    const file=b=>({name:'x.webm',mimeType:'video/webm',buffer:b});
    await p.setInputFiles('#file',file(Buffer.from('no video')));await said(p,'cannot be opened');ok('a file that is no video: back to the start with a message',await p.isVisible('#cam'));
    const film=Buffer.from(await p.evaluate(async()=>{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}}),r=new MediaRecorder(s),o=[];r.ondataavailable=e=>o.push(e.data);r.start();await new Promise(k=>setTimeout(k,900));await new Promise(k=>{r.onstop=k;r.stop()});s.getTracks().forEach(t=>t.stop());let x='';for(const c of new Uint8Array(await new Blob(o).arrayBuffer()))x+=String.fromCharCode(c);return btoa(x)}),'base64');
    await p.setInputFiles('#file',file(film));await p.evaluate(()=>document.getElementById('stop').click());await p.waitForTimeout(600);const n=await p.evaluate(()=>__pc.perf.frames);await p.waitForTimeout(400);ok('Stop while a film loads: it does not start later',await p.evaluate(()=>__pc.perf.frames)===n);
    await p.setInputFiles('#file',file(film));await p.waitForFunction(()=>/checked/.test(document.getElementById('status').textContent));await p.click('#stop');
    await p.evaluate(()=>{__cam.wait=500});await p.click('#cal');await p.waitForTimeout(100);await p.evaluate(()=>document.getElementById('stop').click());await p.waitForTimeout(800);ok('Stop while the camera is still asked for: it stays off',await off()&&await p.evaluate(()=>!__pc.S.cal));
    ok('no errors on the page',!p.errs.length,p.errs[0]);await p.context().close()}
  async function oldBrowser(){
    const p=await open({noDialog:true});await p.click('#more');const seen=await p.isVisible('#voice');await p.click('#closePanel');ok('"More" opens and closes without dialogs',seen&&!await p.isVisible('#voice')&&!p.errs.length,p.errs[0]);await p.context().close()}
  async function full(){
    const p=await open();await start(p);await p.click('#full');await p.waitForFunction(()=>document.fullscreenElement);const l=await p.textContent('#full');await p.click('#stop');await p.waitForFunction(()=>!document.fullscreenElement);
    ok('full screen: in with the button, out with Stop',l==='Leave full screen');await p.context().close();
    for(const [name,ua,tip] of [['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',true],['another browser',undefined,false]]){
      const q=await open({ua,noFull:true});await start(q);const btn=await q.isVisible('#full');await q.click('#moreLive');ok(`${name} without full screen: no button${tip?', but a tip':''}`,!btn&&await q.isVisible('#noFull')===tip);await q.context().close()}}
  for(const t of (process.argv[2]?[eval(process.argv[2])]:[screens,change,trouble,faults,oldBrowser,full]))try{await t()}catch(e){ok(t.name,false,e.message.split('\n')[0])}
  await b.close();srv.close();console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0)});
